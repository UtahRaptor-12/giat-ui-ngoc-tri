// Mục 2: Decoupled Cloud Photo Storage (Cloudflare R2 Worker / Cloudinary / Custom Endpoint + Offline Local Fallback)

export const DEFAULT_PHOTO_STORAGE = {
  mode: 'local', // 'local' | 'r2_worker' | 'cloudinary' | 'custom'
  endpointUrl: '',
  cloudName: '',
  uploadPreset: ''
};

export const STORAGE_KEY_PHOTO_SECRET = 'giatui_pro_photo_secret_v9';

export function isCloudPhotoUrl(src) {
  return /^https?:\/\//i.test(String(src || '').trim());
}

export function isDataUrlPhoto(src) {
  return /^data:image\//i.test(String(src || '').trim());
}

export function normalizePhotoStorageConfig(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const validModes = ['local', 'r2_worker', 'cloudinary', 'custom'];
  return {
    mode: validModes.includes(src.mode) ? src.mode : 'local',
    endpointUrl: String(src.endpointUrl || '').trim().replace(/\/+$/, ''),
    cloudName: String(src.cloudName || '').trim(),
    uploadPreset: String(src.uploadPreset || '').trim()
  };
}

export function isCloudPhotoConfigured(cfg) {
  const c = normalizePhotoStorageConfig(cfg);
  if (c.mode === 'cloudinary') return Boolean(c.cloudName && c.uploadPreset);
  if (c.mode === 'r2_worker' || c.mode === 'custom') return /^https?:\/\//i.test(c.endpointUrl);
  return false;
}

/**
 * Strips heavy inline base64 dataURLs before syncing to JSON/RTDB/localStorage-slim,
 * while PRESERVING lightweight HTTPS cloud photo URLs so all devices display synced photos!
 */
export function stripHeavyBase64PhotosForSync(list) {
  return (Array.isArray(list) ? list : []).map(o => {
    const copy = { ...o };
    if (Array.isArray(o.photos)) {
      const cloudOnly = o.photos.filter(isCloudPhotoUrl);
      if (cloudOnly.length > 0) copy.photos = cloudOnly;
      else delete copy.photos;
    } else {
      delete copy.photos;
    }
    if (Array.isArray(o.afterPhotos)) {
      const cloudAfter = o.afterPhotos.filter(isCloudPhotoUrl);
      if (cloudAfter.length > 0) copy.afterPhotos = cloudAfter;
      else delete copy.afterPhotos;
    } else {
      delete copy.afterPhotos;
    }
    return copy;
  });
}

export function compressImageToDataUrl(file, maxDim = 640, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        if (w > h && w > maxDim) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else if (h >= w && h > maxDim) {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function dataUrlToBlob(dataUrl) {
  const parts = String(dataUrl || '').split(',');
  const mimeMatch = parts[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const bin = atob(parts[1] || '');
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}

export async function uploadBlobToCloudStorage(blob, meta, photoCfg, secretToken = '') {
  const cfg = normalizePhotoStorageConfig(photoCfg);
  if (!isCloudPhotoConfigured(cfg)) {
    return { ok: false, error: 'Chưa cấu hình dịch vụ lưu trữ ảnh đám mây' };
  }
  const safeOrder = String((meta && meta.orderId) || 'order').replace(/[^a-zA-Z0-9_-]/g, '');
  const safeTag = String((meta && meta.tag) || 'before').replace(/[^a-zA-Z0-9_-]/g, '');
  const filename = `${safeOrder}_${safeTag}_${Date.now()}.jpg`;

  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => { try { ctrl.abort(); } catch (_) {} }, 18000) : null;
  try {
    if (cfg.mode === 'cloudinary') {
      const fd = new FormData();
      fd.append('file', blob, filename);
      fd.append('upload_preset', cfg.uploadPreset);
      fd.append('folder', 'giatui_ngoctri');
      const res = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/image/upload`, {
        method: 'POST',
        body: fd,
        signal: ctrl ? ctrl.signal : undefined
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.secure_url) {
        return { ok: false, error: (json.error && json.error.message) || `HTTP ${res.status}` };
      }
      return { ok: true, url: json.secure_url };
    }

    // Cloudflare R2 Worker or Custom Upload Endpoint
    const fd = new FormData();
    fd.append('file', blob, filename);
    fd.append('orderId', safeOrder);
    fd.append('tag', safeTag);
    const headers = {};
    if (secretToken) headers['Authorization'] = `Bearer ${secretToken}`;
    const res = await fetch(cfg.endpointUrl, {
      method: 'POST',
      headers,
      body: fd,
      signal: ctrl ? ctrl.signal : undefined
    });
    const json = await res.json().catch(() => ({}));
    const url = json.url || json.secure_url || (json.data && json.data.url);
    if (!res.ok || !isCloudPhotoUrl(url)) {
      return { ok: false, error: json.error || `HTTP ${res.status}` };
    }
    return { ok: true, url };
  } catch (err) {
    return { ok: false, error: (err && err.message) || 'Lỗi mạng khi tải ảnh' };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function processAndStorePhoto(file, { orderId = 'order', tag = 'before', photoCfg, secretToken = '' } = {}) {
  const useCloud = isCloudPhotoConfigured(photoCfg) && (typeof navigator === 'undefined' || navigator.onLine);
  const maxDim = useCloud ? 960 : 640;
  const quality = useCloud ? 0.78 : 0.72;
  const dataUrl = await compressImageToDataUrl(file, maxDim, quality);

  if (useCloud) {
    const blob = dataUrlToBlob(dataUrl);
    const up = await uploadBlobToCloudStorage(blob, { orderId, tag }, photoCfg, secretToken);
    if (up.ok && up.url) {
      return { src: up.url, uploaded: true };
    }
    // Fallback cleanly to local compressed dataUrl so staff workflow is never blocked
    const localDataUrl = await compressImageToDataUrl(file, 640, 0.72);
    return { src: localDataUrl, uploaded: false, error: up.error };
  }
  return { src: dataUrl, uploaded: false };
}

export async function migrateOrdersLocalPhotosToCloud(ordersList, photoCfg, secretToken = '', onProgress = null) {
  if (!isCloudPhotoConfigured(photoCfg)) {
    return { uploaded: 0, failed: 0, skipped: 0, error: 'Chưa cấu hình dịch vụ lưu trữ ảnh đám mây.' };
  }
  let uploaded = 0;
  let failed = 0;
  let skipped = 0;
  for (const o of ordersList || []) {
    if (!o) continue;
    let touched = false;
    for (const field of ['photos', 'afterPhotos']) {
      if (!Array.isArray(o[field])) continue;
      for (let i = 0; i < o[field].length; i++) {
        const src = o[field][i];
        if (!isDataUrlPhoto(src)) {
          skipped++;
          continue;
        }
        try {
          const blob = dataUrlToBlob(src);
          const up = await uploadBlobToCloudStorage(
            blob,
            { orderId: o.id, tag: field === 'afterPhotos' ? 'after' : 'before' },
            photoCfg,
            secretToken
          );
          if (up.ok && up.url) {
            o[field][i] = up.url;
            uploaded++;
            touched = true;
          } else {
            failed++;
          }
        } catch (_) {
          failed++;
        }
        if (typeof onProgress === 'function') onProgress({ uploaded, failed, skipped });
      }
    }
    if (touched) {
      o.updatedAt = new Date().toISOString();
    }
  }
  return { uploaded, failed, skipped };
}
