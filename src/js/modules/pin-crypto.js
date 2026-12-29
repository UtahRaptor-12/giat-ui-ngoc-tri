// Mục 1: SHA-256 Staff PIN Hashing & Safe Cloud Sanitization (with sync pure-JS fallback)

const PIN_SALT_PREFIX = 'GiatUiNgocTri:v1:';

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

function utf8ToBytes(str) {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
  const s = unescape(encodeURIComponent(str));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

export function sha256HexSync(message) {
  const bytes = utf8ToBytes(String(message || ''));
  const bitLen = bytes.length * 8;
  const withOne = bytes.length + 1;
  const padLen = ((withOne + 8 + 63) >> 6) << 6;
  const buf = new Uint8Array(padLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const dv = new DataView(buf.buffer);
  dv.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
  dv.setUint32(padLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for (let off = 0; off < padLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
      const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ ((~e) & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map(v => v.toString(16).padStart(8, '0'))
    .join('');
}

export async function sha256Hex(message) {
  try {
    if (typeof crypto !== 'undefined' && crypto.subtle && typeof crypto.subtle.digest === 'function') {
      const hashBuf = await crypto.subtle.digest('SHA-256', utf8ToBytes(String(message || '')));
      return Array.from(new Uint8Array(hashBuf))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch (_) {}
  return sha256HexSync(message);
}

export function isPinHashed(val) {
  return /^sha256:[0-9a-f]{64}$/i.test(String(val || '').trim());
}

export function hashStaffPinSync(email, pin) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPin = String(pin || '').trim();
  return 'sha256:' + sha256HexSync(`${PIN_SALT_PREFIX}${cleanEmail}:${cleanPin}`);
}

export async function hashStaffPin(email, pin) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPin = String(pin || '').trim();
  const hex = await sha256Hex(`${PIN_SALT_PREFIX}${cleanEmail}:${cleanPin}`);
  return 'sha256:' + hex;
}

function timingSafeEqual(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyStaffPin(staffAccount, inputPin) {
  if (!staffAccount || !staffAccount.email) return false;
  const pin = String(inputPin || '').trim();
  if (!pin) return false;
  if (isPinHashed(staffAccount.pinHash)) {
    const computed = await hashStaffPin(staffAccount.email, pin);
    return timingSafeEqual(computed.toLowerCase(), String(staffAccount.pinHash).toLowerCase());
  }
  if (staffAccount.pin !== undefined && staffAccount.pin !== null && String(staffAccount.pin).trim() !== '') {
    return timingSafeEqual(pin, String(staffAccount.pin).trim());
  }
  return false;
}

export function normalizeStaffAccountSecurity(acc) {
  if (!acc || typeof acc !== 'object') return acc;
  const copy = { ...acc };
  if (!isPinHashed(copy.pinHash) && copy.pin !== undefined && copy.pin !== null && String(copy.pin).trim() !== '') {
    copy.pinHash = hashStaffPinSync(copy.email, copy.pin);
  }
  delete copy.pin;
  return copy;
}

export function sanitizeStaffAccountsForCloud(list) {
  return (Array.isArray(list) ? list : []).map(normalizeStaffAccountSecurity);
}

export const RECOMMENDED_FIREBASE_RULES = JSON.stringify({
  rules: {
    '.read': false,
    '.write': false,
    giatui_sync: {
      '$room': {
        '.read': 'auth != null',
        '.write': 'auth != null && (auth.token.email === "ngocduy200199@gmail.com" || root.child("giatui_staff_allowlist").child(auth.uid).exists())'
      }
    },
    giatui_public_track: {
      '$room': {
        '$orderId': {
          '.read': true,
          '.write': 'auth != null'
        }
      }
    },
    giatui_portal: {
      '$room': {
        '.read': true,
        '.write': 'auth != null && auth.token.email === "ngocduy200199@gmail.com"'
      }
    }
  }
}, null, 2);
