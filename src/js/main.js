import {
  hashStaffPin,
  verifyStaffPin,
  normalizeStaffAccountSecurity,
  sanitizeStaffAccountsForCloud,
  isPinHashed,
  RECOMMENDED_FIREBASE_RULES
} from './modules/pin-crypto.js';
import {
  DEFAULT_PHOTO_STORAGE,
  STORAGE_KEY_PHOTO_SECRET,
  normalizePhotoStorageConfig,
  isCloudPhotoConfigured,
  isCloudPhotoUrl,
  stripHeavyBase64PhotosForSync,
  compressImageToDataUrl,
  processAndStorePhoto,
  migrateOrdersLocalPhotosToCloud
} from './modules/photo-cloud.js';
import {
  DEFAULT_SERVICE_CATALOG,
  SERVICE_COLOR_CLASSES,
  SERVICE_PRESET_SUGGESTIONS,
  normalizeServiceCatalog,
  buildPricesMapFromCatalog,
  isKgService,
  getAllServiceNames,
  getOrderServiceWeight,
  setOrderServiceWeight,
  formatServiceOrderItemText,
  calculatePriceBreakdown,
  renderReceiveServiceGridHtml
} from './modules/services-pricing.js';
import {
  getPaymentMethodLabel,
  normalizePaymentMethod,
  filterOrdersByRange,
  computeRevenueMetrics,
  buildRevenueChartSeries,
  buildCustomerAndDebtInsights,
  buildDebtReminderText,
  buildBulkDebtSummaryText
} from './modules/revenue-debt.js';

    (function () {
      'use strict';

      // ============================================================
      // 1. CONSTANTS, SUPER ADMIN & DEFAULTS
      // ============================================================
      const APP_VERSION = 'v9.2.0';
      function safeLucideIcons() {
        try {
          if (window.lucide && typeof window.lucide.createIcons === 'function') {
            window.lucide.createIcons();
          }
        } catch (e) {}
      }
      const SUPER_ADMIN_EMAIL = 'ngocduy200199@gmail.com';
      const DEFAULT_CLOUD_API_URL = ''; // Tự động điền khi Admin bấm "Tải index.html gắn sẵn Cloud"
      const DEFAULT_GOOGLE_CLIENT_ID = '857683148680-bsm7slq2a3t9q3ho0e8qhq2kfqfvd555.apps.googleusercontent.com';
      const DRIVE_DB_FILENAME = 'GiatUiPro_Database.json';
      const DRIVE_STATS_FILENAME = 'GiatUiPro_ThongKe_DoanhThu.csv';

      const STORAGE_KEY_ORDERS = 'giatui_pro_orders_v1';
      const STORAGE_KEY_SETTINGS = 'giatui_pro_settings_v1';
      const STORAGE_KEY_SETTINGS_BACKUP = 'giatui_pro_settings_backup_v1';
      const STORAGE_KEY_ACCOUNTS = 'giatui_pro_accounts_v3';
      const STORAGE_KEY_WAGES = 'giatui_pro_wages_v5';
      const STORAGE_KEY_SESSION = 'giatui_pro_session_v3';
      const STORAGE_KEY_DELETED_IDS = 'giatui_pro_deleted_ids_v7';
      const STORAGE_KEY_DELETED_WAGES = 'giatui_pro_deleted_wages_v8';
      const STORAGE_KEY_DELETED_ACCOUNTS = 'giatui_pro_deleted_accounts_v8';
      const STORAGE_KEY_GH_CONFIG = 'giatui_pro_gh_config_v7';
      const STORAGE_KEY_RTDB_CONFIG = 'giatui_pro_rtdb_config_v8';
      const ITEM_TYPES = ['Quần áo', 'Mền', 'Ga gối', 'Mùng'];

      const BANK_NAMES = {
        MB: 'MB Bank', VCB: 'Vietcombank', TCB: 'Techcombank', ACB: 'ACB',
        BIDV: 'BIDV', ICB: 'VietinBank', VPB: 'VPBank', TPB: 'TPBank',
        STB: 'Sacombank', VBA: 'Agribank', VIB: 'VIB', SHB: 'SHB',
        HDB: 'HDBank', OCB: 'OCB', MSB: 'MSB'
      };

      const DEFAULT_SETTINGS = {
        shopName: 'Tiệm giặt ủi Ngọc Trí',
        shopPhone: '0909 888 666',
        shopAddress: '503 Lê Đại Hành, P Thống Nhất, Gia Lai',
        bankId: 'MB',
        bankAcc: '0909888666',
        bankOwner: 'TIEM GIAT UI NGOC TRI',
        smsTemplate: '[{ten_tiem}] Chào anh/chị {ten_khach}, đơn giặt mã {ma_don} ({so_luong} món) đã giặt xong và sẵn sàng giao. Tổng tiền: {so_tien}. Liên hệ: {sdt_tiem}.',
        adminEmail: SUPER_ADMIN_EMAIL,
        googleClientId: DEFAULT_GOOGLE_CLIENT_ID,
        cloudScriptUrl: DEFAULT_CLOUD_API_URL,
        appsScriptEditorUrl: '',
        sheetUrl: '',
        driveAutoSync: true,
        _updatedAt: '',
        orderIdFormat: {
          prefix: 'GU',
          datePart: 'YYMMDD',
          separator: '-',
          seqDigits: 3,
          resetDaily: true
        },
        prices: { 'Quần áo': 20000, 'Mền': 45000, 'Ga gối': 35000, 'Mùng': 25000 },
        wageRates: { receiveOrder: 3000, receiveWithPhoto: 2000, foldClothes: 5000 },
        labelTemplates: {
          widthMm: 60,
          heightMm: 40,
          theme: 'classic',
          fontScale: 1,
          showBorder: true,
          shopTitle: 'LƯU SỔ TIỆM',
          custTitle: 'PHIẾU KHÁCH GIỮ',
          custFooter: 'Quét QR xem tình trạng & tiền',
          showAddress: true,
          lunarAlways: false,
          calendarMode: 'solar',
          nameSizeScale: 1,
          qtySizeScale: 1,
          metaSizeScale: 1,
          qrSizeScale: 1,
          nameWeight: 900,
          qtyWeight: 900,
          metaWeight: 700,
          nameUppercase: false,
          itemBadgeStyle: 'solid',
          showPhone: true,
          showItem: true,
          showQty: true,
          showDue: true,
          showReceived: true,
          showOrderId: true,
          showDivider: true,
          showStapleZone: true,
          staplePosition: 'top-left',
          stapleOffsetX: 0,
          stapleOffsetY: 0,
          fullShowPhone: true,
          fullShowItems: true,
          fullShowDue: true,
          fullShowReceived: true,
          fullShowDivider: true,
          fullShowFooter: true,
          qrPosition: 'right',
          infoAlign: 'left',
          infoValign: 'top',
          qrOffsetX: 0,
          qrOffsetY: 0,
          infoOffsetX: 0,
          infoOffsetY: 0,
          fieldOrder: ['name', 'phone', 'item', 'qty', 'due', 'received']
        },
        features: {
          autoPrice: false,
          enablePhotos: true,
          quickContact: true,
          adminOnlyDelete: false
        },
        warehouseShelves: [
          { id: 'shelf_a', name: 'Kệ A', levels: 4, color: 'sky', note: 'Quần áo thường' },
          { id: 'shelf_b', name: 'Kệ B', levels: 4, color: 'emerald', note: 'Mền / Ga gối' },
          { id: 'shelf_c', name: 'Kệ C', levels: 4, color: 'amber', note: 'Đơn lấy gấp' },
          { id: 'shelf_d', name: 'Kệ D', levels: 4, color: 'violet', note: 'Đồ lớn / Khác' }
        ],
        photoStorage: { ...DEFAULT_PHOTO_STORAGE },
        serviceCatalog: DEFAULT_SERVICE_CATALOG.map(s => ({ ...s }))
      };

      function getServiceCatalog() {
        return normalizeServiceCatalog(settings && settings.serviceCatalog, settings && settings.prices);
      }
      function getItemTypeNames(order = null) {
        return getAllServiceNames(getServiceCatalog(), order);
      }
      function getPhotoSecretToken() {
        try { return String(localStorage.getItem(STORAGE_KEY_PHOTO_SECRET) || '').trim(); } catch (_) { return ''; }
      }
      function setPhotoSecretToken(tok) {
        try {
          const clean = String(tok || '').trim();
          if (clean) localStorage.setItem(STORAGE_KEY_PHOTO_SECRET, clean);
          else localStorage.removeItem(STORAGE_KEY_PHOTO_SECRET);
        } catch (_) {}
      }

      // Không tạo nhân viên mặc định — chỉ những tài khoản do Admin cấp mới được đăng nhập nhận đồ
      const DEFAULT_STAFF_ACCOUNTS = [];
      const LEGACY_DEFAULT_STAFF_EMAIL = 'nv.nhando@gmail.com';
      function stripLegacyDefaultStaff(list) {
        return (list || []).filter(a => !(a && a.id === 'acc_1' && String(a.email || '').toLowerCase() === LEGACY_DEFAULT_STAFF_EMAIL));
      }

      // ============================================================
      // 2. SAFE STORAGE HELPERS
      // ============================================================
      function safeGetStorage(key) {
        try {
          const raw = localStorage.getItem(key);
          return raw ? JSON.parse(raw) : null;
        } catch (e) { return null; }
      }

      // === FULL-DATA PERSISTENT VAULT (IndexedDB 100MB+ + Cookie + localStorage) — Fixes iOS 5MB quota & eviction ===
      const VAULT_MIRROR_KEYS = new Set([
        STORAGE_KEY_ORDERS,
        STORAGE_KEY_SETTINGS,
        STORAGE_KEY_ACCOUNTS,
        STORAGE_KEY_WAGES,
        STORAGE_KEY_DELETED_IDS,
        STORAGE_KEY_DELETED_WAGES,
        STORAGE_KEY_DELETED_ACCOUNTS,
        STORAGE_KEY_GH_CONFIG,
        STORAGE_KEY_RTDB_CONFIG
      ]);

      let _vaultDbPromise = null;
      let _vaultWriteChain = Promise.resolve();
      let vaultHydrated = false;
      let vaultHydrationPromise = null;

      function openPersistentVaultDb() {
        if (_vaultDbPromise) return _vaultDbPromise;
        _vaultDbPromise = new Promise((resolve, reject) => {
          try {
            if (typeof indexedDB === 'undefined') {
              _vaultDbPromise = null;
              reject(new Error('IndexedDB unavailable'));
              return;
            }
            const req = indexedDB.open('GiatUiPro_PersistentVault_DB', 1);
            req.onupgradeneeded = ev => {
              const db = ev.target.result;
              if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv', { keyPath: 'k' });
            };
            req.onsuccess = ev => {
              const db = ev.target.result;
              db.onclose = () => { _vaultDbPromise = null; };
              db.onversionchange = () => { try { db.close(); } catch (e) {} _vaultDbPromise = null; };
              resolve(db);
            };
            req.onerror = ev => { _vaultDbPromise = null; reject(ev.target.error); };
            req.onblocked = () => { _vaultDbPromise = null; reject(new Error('IndexedDB blocked')); };
          } catch (e) { _vaultDbPromise = null; reject(e); }
        });
        return _vaultDbPromise;
      }
      function putVaultKeyIDB(k, v) {
        const snapshot = v;
        const job = _vaultWriteChain.then(async () => {
          try {
            const db = await openPersistentVaultDb();
            await new Promise((res, rej) => {
              const tx = db.transaction('kv', 'readwrite');
              tx.objectStore('kv').put({ k, v: snapshot, savedAt: Date.now() });
              tx.oncomplete = () => res();
              tx.onerror = () => rej(tx.error);
              tx.onabort = () => rej(tx.error || new Error('IDB abort'));
            });
            return true;
          } catch (e) { return false; }
        });
        _vaultWriteChain = job.catch(() => false);
        return job;
      }
      async function getVaultKeyIDB(k) {
        try {
          const db = await openPersistentVaultDb();
          return await new Promise(res => {
            const tx = db.transaction('kv', 'readonly');
            const req = tx.objectStore('kv').get(k);
            req.onsuccess = () => res(req.result ? req.result.v : null);
            req.onerror = () => res(null);
          });
        } catch (e) { return null; }
      }
      async function saveSettingsToVaultIDB(st) { return putVaultKeyIDB('shop_settings', st); }
      async function loadSettingsFromVaultIDB() { return getVaultKeyIDB('shop_settings'); }

      async function flushAllDataToVaultIDB() {
        // Never overwrite Vault with unhydrated empty/default state before initial hydration finishes
        if (!vaultHydrated && vaultHydrationPromise) {
          try { await vaultHydrationPromise; } catch (e) {}
        }
        const jobs = [];
        if (isCustomizedShopSettings(settings)) {
          jobs.push(putVaultKeyIDB('shop_settings', settings));
          jobs.push(putVaultKeyIDB(STORAGE_KEY_SETTINGS, settings));
        }
        if (vaultHydrated || (Array.isArray(orders) && orders.length > 0)) {
          jobs.push(putVaultKeyIDB(STORAGE_KEY_ORDERS, orders));
        }
        if (vaultHydrated || (Array.isArray(staffAccounts) && staffAccounts.length > 0)) {
          jobs.push(putVaultKeyIDB(STORAGE_KEY_ACCOUNTS, staffAccounts));
        }
        if (vaultHydrated || (Array.isArray(wageLogs) && wageLogs.length > 0)) {
          jobs.push(putVaultKeyIDB(STORAGE_KEY_WAGES, wageLogs));
        }
        if (vaultHydrated || (deletedOrderIds && Object.keys(deletedOrderIds).length > 0)) {
          jobs.push(putVaultKeyIDB(STORAGE_KEY_DELETED_IDS, deletedOrderIds));
        }
        if (vaultHydrated || (deletedWageIds && Object.keys(deletedWageIds).length > 0)) {
          jobs.push(putVaultKeyIDB(STORAGE_KEY_DELETED_WAGES, deletedWageIds));
        }
        if (vaultHydrated || (deletedAccountEmails && Object.keys(deletedAccountEmails).length > 0)) {
          jobs.push(putVaultKeyIDB(STORAGE_KEY_DELETED_ACCOUNTS, deletedAccountEmails));
        }
        const ghSaved = safeGetStorage(STORAGE_KEY_GH_CONFIG);
        if (ghSaved && ghSaved.token) {
          jobs.push(putVaultKeyIDB(STORAGE_KEY_GH_CONFIG, ghSaved));
        }
        const rtdbSaved = safeGetStorage(STORAGE_KEY_RTDB_CONFIG);
        if (rtdbSaved && rtdbSaved.url) {
          jobs.push(putVaultKeyIDB(STORAGE_KEY_RTDB_CONFIG, rtdbSaved));
        }
        await Promise.all(jobs);
        await _vaultWriteChain;
      }

      function safeSetStorage(key, val, options = {}) {
        // Always write to IndexedDB Vault first for core app stores (immune to iOS 5MB localStorage photo quota!)
        if (!options.skipVault && VAULT_MIRROR_KEYS.has(key)) {
          putVaultKeyIDB(key, val);
          if (key === STORAGE_KEY_SETTINGS) putVaultKeyIDB('shop_settings', val);
        }
        try {
          localStorage.setItem(key, JSON.stringify(val));
          return true;
        } catch (e) {
          // If orders with heavy photos hit iOS 5MB localStorage limit, store lightweight copy in localStorage
          // while FULL orders + all photos remain safely stored in IndexedDB Vault!
          if (key === STORAGE_KEY_ORDERS && Array.isArray(val)) {
            try {
              const slimOrders = stripHeavyBase64PhotosForSync(val);
              localStorage.setItem(key, JSON.stringify(slimOrders));
              return true;
            } catch (e2) {}
          }
          if (!window.__giatUiQuotaWarned) {
            window.__giatUiQuotaWarned = true;
            showToast('Bộ nhớ nhanh (5MB) đã đầy — dữ liệu vẫn được bảo vệ trong IndexedDB. Nên xuất gói .ZIP sao lưu định kỳ.', 'info');
          }
          if (VAULT_MIRROR_KEYS.has(key)) return true;
          return false;
        }
      }

      const SHOP_COOKIE_NAME = 'giatui_shop_cfg_v1';
      function readShopSettingsCookie() {
        try {
          const m = document.cookie.match(new RegExp('(?:^|; )' + SHOP_COOKIE_NAME + '=([^;]*)'));
          if (!m || !m[1]) return null;
          return JSON.parse(decodeURIComponent(m[1]));
        } catch (e) { return null; }
      }
      function writeShopSettingsCookie(st) {
        try {
          const slim = {
            shopName: st.shopName,
            shopPhone: st.shopPhone,
            shopAddress: st.shopAddress,
            bankId: st.bankId,
            bankAcc: st.bankAcc,
            bankOwner: st.bankOwner,
            orderIdFormat: st.orderIdFormat,
            _updatedAt: st._updatedAt || new Date().toISOString()
          };
          const val = encodeURIComponent(JSON.stringify(slim));
          if (val.length < 3600) {
            document.cookie = `${SHOP_COOKIE_NAME}=${val}; path=/; max-age=31536000; SameSite=Lax`;
          }
        } catch (e) {}
      }

      function safeRemoveStorage(key) {
        try { localStorage.removeItem(key); } catch (e) {}
      }

      // ============================================================
      // 3. STATE INITIALIZATION
      // ============================================================
      function isCustomizedShopSettings(st) {
        if (!st || typeof st !== 'object') return false;
        return Boolean(
          (st.shopPhone && st.shopPhone !== DEFAULT_SETTINGS.shopPhone) ||
          (st.bankAcc && st.bankAcc !== DEFAULT_SETTINGS.bankAcc) ||
          (st.bankOwner && st.bankOwner !== DEFAULT_SETTINGS.bankOwner && st.bankOwner !== 'TIEM GIAT UI SACH THOM') ||
          (st.shopName && st.shopName !== DEFAULT_SETTINGS.shopName && st.shopName !== 'Tiệm Giặt Ủi Sạch Thơm') ||
          (st.shopAddress && st.shopAddress !== DEFAULT_SETTINGS.shopAddress && st.shopAddress !== '123 Lê Lợi, Quận 1, TP. Hồ Chí Minh') ||
          (st.bankId && st.bankId !== DEFAULT_SETTINGS.bankId) ||
          (st.smsTemplate && st.smsTemplate !== DEFAULT_SETTINGS.smsTemplate) ||
          Boolean(st._updatedAt)
        );
      }

      const primaryStored = safeGetStorage(STORAGE_KEY_SETTINGS);
      const backupStored = safeGetStorage(STORAGE_KEY_SETTINGS_BACKUP);
      const cookieStored = readShopSettingsCookie();
      function pickBestStoredSettings(cands) {
        const valid = cands.filter(c => c && typeof c === 'object');
        if (!valid.length) return {};
        const custom = valid.filter(isCustomizedShopSettings);
        const pool = custom.length ? custom : valid;
        pool.sort((a, b) => (Date.parse(b._updatedAt || 0) || 0) - (Date.parse(a._updatedAt || 0) || 0));
        // Merge from oldest to newest so no sub-object (like warehouseShelves or labelTemplates) is dropped
        return pool.reverse().reduce((acc, cur) => ({
          ...acc,
          ...cur,
          orderIdFormat: { ...(acc.orderIdFormat || {}), ...(cur.orderIdFormat || {}) },
          prices: { ...(acc.prices || {}), ...(cur.prices || {}) },
          wageRates: { ...(acc.wageRates || {}), ...(cur.wageRates || {}) },
          labelTemplates: { ...(acc.labelTemplates || {}), ...(cur.labelTemplates || {}) },
          features: { ...(acc.features || {}), ...(cur.features || {}) },
          warehouseShelves: Array.isArray(cur.warehouseShelves) && cur.warehouseShelves.length ? cur.warehouseShelves : acc.warehouseShelves
        }), {});
      }
      const storedSettings = pickBestStoredSettings([primaryStored, backupStored, cookieStored]);

      let settings = {
        ...DEFAULT_SETTINGS,
        ...storedSettings,
        adminEmail: SUPER_ADMIN_EMAIL,
        cloudScriptUrl: ((storedSettings.cloudScriptUrl || '').trim().replace('ICZeJ5B17PbOcfj', 'ICZeJ5Bl7PbOcfj')) || DEFAULT_CLOUD_API_URL,
        googleClientId: (storedSettings.googleClientId || '').trim() || DEFAULT_GOOGLE_CLIENT_ID,
        orderIdFormat: { ...DEFAULT_SETTINGS.orderIdFormat, ...(storedSettings.orderIdFormat || {}) },
        prices: { ...DEFAULT_SETTINGS.prices, ...(storedSettings.prices || {}) },
        wageRates: { ...DEFAULT_SETTINGS.wageRates, ...(storedSettings.wageRates || {}) },
        labelTemplates: { ...DEFAULT_SETTINGS.labelTemplates, ...(storedSettings.labelTemplates || {}) },
        features: { ...DEFAULT_SETTINGS.features, ...(storedSettings.features || {}) },
        photoStorage: normalizePhotoStorageConfig(storedSettings.photoStorage),
        serviceCatalog: normalizeServiceCatalog(storedSettings.serviceCatalog, { ...DEFAULT_SETTINGS.prices, ...(storedSettings.prices || {}) })
      };
      settings.prices = { ...settings.prices, ...buildPricesMapFromCatalog(settings.serviceCatalog) };
      if (settings.shopName === 'Tiệm Giặt Ủi Sạch Thơm') settings.shopName = DEFAULT_SETTINGS.shopName;
      if (settings.shopAddress === '123 Lê Lợi, Quận 1, TP. Hồ Chí Minh') settings.shopAddress = DEFAULT_SETTINGS.shopAddress;
      if (settings.bankOwner === 'TIEM GIAT UI SACH THOM') settings.bankOwner = DEFAULT_SETTINGS.bankOwner;

      function saveSettingsSafe(markUpdated = true) {
        if (markUpdated) {
          settings._updatedAt = new Date().toISOString();
          settings._rev = (Number(settings._rev) || 0) + 1;
        }
        // Always persist to Cookie & IndexedDB FIRST (immune to localStorage photo quota)
        writeShopSettingsCookie(settings);
        saveSettingsToVaultIDB(settings);
        safeSetStorage(STORAGE_KEY_SETTINGS, settings);
        safeSetStorage(STORAGE_KEY_SETTINGS_BACKUP, settings);
      }
      // Keep triple backup synchronized on startup
      if (isCustomizedShopSettings(settings)) {
        saveSettingsSafe(false);
      }
      // Async restore from IndexedDB Vault if browser cleared localStorage during update
      async function hydrateSettingsFromVaultIDB() {
        // Ask iOS/iPadOS to protect PWA storage from eviction
        try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}

        let anyRestored = false;
        const [idbSt1, idbSt2, idbOrders, idbAccounts, idbWages, idbDel, idbDelW, idbDelA, idbGh, idbRtdb] = await Promise.all([
          getVaultKeyIDB('shop_settings'),
          getVaultKeyIDB(STORAGE_KEY_SETTINGS),
          getVaultKeyIDB(STORAGE_KEY_ORDERS),
          getVaultKeyIDB(STORAGE_KEY_ACCOUNTS),
          getVaultKeyIDB(STORAGE_KEY_WAGES),
          getVaultKeyIDB(STORAGE_KEY_DELETED_IDS),
          getVaultKeyIDB(STORAGE_KEY_DELETED_WAGES),
          getVaultKeyIDB(STORAGE_KEY_DELETED_ACCOUNTS),
          getVaultKeyIDB(STORAGE_KEY_GH_CONFIG),
          getVaultKeyIDB(STORAGE_KEY_RTDB_CONFIG)
        ]);

        // 0. Restore/merge Deleted Order Tombstones first so deleted orders never resurrect
        if (idbDel && typeof idbDel === 'object' && Object.keys(idbDel).length) {
          const prevDelCount = Object.keys(deletedOrderIds || {}).length;
          deletedOrderIds = pruneOldDeletedIds({ ...(deletedOrderIds || {}), ...idbDel });
          if (Object.keys(deletedOrderIds).length !== prevDelCount) {
            safeSetStorage(STORAGE_KEY_DELETED_IDS, deletedOrderIds, { skipVault: true });
          }
          putVaultKeyIDB(STORAGE_KEY_DELETED_IDS, deletedOrderIds);
        } else if (deletedOrderIds && Object.keys(deletedOrderIds).length) {
          putVaultKeyIDB(STORAGE_KEY_DELETED_IDS, deletedOrderIds);
        }
        if (idbDelW && typeof idbDelW === 'object' && Object.keys(idbDelW).length) {
          deletedWageIds = pruneOldDeletedIds({ ...(deletedWageIds || {}), ...idbDelW });
          safeSetStorage(STORAGE_KEY_DELETED_WAGES, deletedWageIds, { skipVault: true });
          putVaultKeyIDB(STORAGE_KEY_DELETED_WAGES, deletedWageIds);
        }
        if (idbDelA && typeof idbDelA === 'object' && Object.keys(idbDelA).length) {
          deletedAccountEmails = pruneOldDeletedIds({ ...(deletedAccountEmails || {}), ...idbDelA });
          safeSetStorage(STORAGE_KEY_DELETED_ACCOUNTS, deletedAccountEmails, { skipVault: true });
          putVaultKeyIDB(STORAGE_KEY_DELETED_ACCOUNTS, deletedAccountEmails);
        }

        // 0b. Restore GitHub Auto-Push config (including Token) if localStorage was cleared
        const localGh = safeGetStorage(STORAGE_KEY_GH_CONFIG);
        if ((!localGh || !localGh.token) && idbGh && idbGh.token) {
          safeSetStorage(STORAGE_KEY_GH_CONFIG, idbGh, { skipVault: true });
          refreshGitHubStatusUI();
        } else if (localGh && localGh.token) {
          putVaultKeyIDB(STORAGE_KEY_GH_CONFIG, localGh);
        }
        // 0c. Restore Firebase Realtime config (<1s sync) if localStorage was cleared
        const localRtdb = safeGetStorage(STORAGE_KEY_RTDB_CONFIG);
        if ((!localRtdb || !localRtdb.url) && idbRtdb && idbRtdb.url) {
          safeSetStorage(STORAGE_KEY_RTDB_CONFIG, idbRtdb, { skipVault: true });
          refreshRtdbStatusUI();
        } else if (localRtdb && localRtdb.url) {
          putVaultKeyIDB(STORAGE_KEY_RTDB_CONFIG, localRtdb);
        }

        // 1. Restore/merge Settings
        const idbSt = pickBestStoredSettings([idbSt1, idbSt2]);
        if (idbSt && Object.keys(idbSt).length) {
          const localTs = Date.parse(settings._updatedAt || 0) || 0;
          const idbTs = Date.parse(idbSt._updatedAt || 0) || 0;
          const shouldRestore = (!isCustomizedShopSettings(settings) && isCustomizedShopSettings(idbSt)) || (idbTs > localTs);
          if (shouldRestore) {
            settings = {
              ...DEFAULT_SETTINGS,
              ...settings,
              ...idbSt,
              adminEmail: SUPER_ADMIN_EMAIL,
              googleClientId: (idbSt.googleClientId || settings.googleClientId || '').trim() || DEFAULT_GOOGLE_CLIENT_ID,
              orderIdFormat: { ...DEFAULT_SETTINGS.orderIdFormat, ...(settings.orderIdFormat || {}), ...(idbSt.orderIdFormat || {}) },
              prices: { ...DEFAULT_SETTINGS.prices, ...(settings.prices || {}), ...(idbSt.prices || {}) },
              wageRates: { ...DEFAULT_SETTINGS.wageRates, ...(settings.wageRates || {}), ...(idbSt.wageRates || {}) },
              labelTemplates: { ...DEFAULT_SETTINGS.labelTemplates, ...(settings.labelTemplates || {}), ...(idbSt.labelTemplates || {}) },
              features: { ...DEFAULT_SETTINGS.features, ...(settings.features || {}), ...(idbSt.features || {}) },
              warehouseShelves: Array.isArray(idbSt.warehouseShelves) && idbSt.warehouseShelves.length ? idbSt.warehouseShelves : getWarehouseShelves(),
              photoStorage: normalizePhotoStorageConfig(idbSt.photoStorage || settings.photoStorage),
              serviceCatalog: normalizeServiceCatalog(idbSt.serviceCatalog || settings.serviceCatalog, { ...DEFAULT_SETTINGS.prices, ...(settings.prices || {}), ...(idbSt.prices || {}) })
            };
            settings.prices = { ...settings.prices, ...buildPricesMapFromCatalog(settings.serviceCatalog) };
            safeSetStorage(STORAGE_KEY_SETTINGS, settings);
            safeSetStorage(STORAGE_KEY_SETTINGS_BACKUP, settings);
            writeShopSettingsCookie(settings);
            anyRestored = true;
          } else if (isCustomizedShopSettings(settings) && localTs >= idbTs) {
            putVaultKeyIDB('shop_settings', settings);
            putVaultKeyIDB(STORAGE_KEY_SETTINGS, settings);
          }
        } else if (isCustomizedShopSettings(settings)) {
          putVaultKeyIDB('shop_settings', settings);
          putVaultKeyIDB(STORAGE_KEY_SETTINGS, settings);
        }

        // 2. Restore/merge Orders (including full photos when localStorage hit 5MB limit or was evicted!)
        if (Array.isArray(idbOrders) && idbOrders.length) {
          const prevCount = orders.length;
          const prevPhotoCount = orders.reduce((s, o) => s + (Array.isArray(o.photos) ? o.photos.length : 0) + (Array.isArray(o.afterPhotos) ? o.afterPhotos.length : 0), 0);
          const mergedOrders = mergeOrdersList(orders, idbOrders, idbDel || {});
          const newPhotoCount = mergedOrders.reduce((s, o) => s + (Array.isArray(o.photos) ? o.photos.length : 0) + (Array.isArray(o.afterPhotos) ? o.afterPhotos.length : 0), 0);
          const changedOrders = mergedOrders.length !== prevCount || newPhotoCount !== prevPhotoCount ||
            mergedOrders.some((o, idx) => !orders[idx] || orders[idx].id !== o.id || (orders[idx].updatedAt || '') !== (o.updatedAt || ''));
          orders = mergedOrders;
          if (changedOrders) {
            safeSetStorage(STORAGE_KEY_ORDERS, orders);
            if (!orders.some(o => o.id === selectedOrderId && o.status !== 'delivered')) selectedOrderId = getFirstActiveOrderId();
            anyRestored = true;
          } else {
            putVaultKeyIDB(STORAGE_KEY_ORDERS, orders);
          }
        } else if (orders.length) {
          putVaultKeyIDB(STORAGE_KEY_ORDERS, orders);
        }

        // 3. Restore/merge Staff Accounts (only Admin-created accounts; strip legacy default, hash PINs & honor deletedAccountEmails tombstones)
        const filterDeletedAccounts = (list) => stripLegacyDefaultStaff(list).filter(a => {
          if (!a || !a.email) return false;
          const k = a.email.toLowerCase();
          const delTs = deletedAccountEmails && deletedAccountEmails[k];
          const accTs = Date.parse(a.updatedAt || a.createdAt || 0) || 0;
          return !delTs || accTs > delTs;
        }).map(a => normalizeStaffAccountSecurity({ ...a, role: 'receive_only' }));
        if (Array.isArray(idbAccounts) && idbAccounts.length) {
          if (!hadStoredAccountsInLS) {
            staffAccounts = filterDeletedAccounts(idbAccounts);
            safeSetStorage(STORAGE_KEY_ACCOUNTS, staffAccounts);
            anyRestored = true;
          } else {
            const prevAccJson = JSON.stringify(staffAccounts);
            const accMap = new Map(staffAccounts.map(a => [a.email.toLowerCase(), a]));
            idbAccounts.forEach(a => {
              if (!a || !a.email) return;
              const k = a.email.toLowerCase();
              const existing = accMap.get(k);
              const inTs = Date.parse(a.updatedAt || a.createdAt || 0) || 0;
              const locTs = existing ? (Date.parse(existing.updatedAt || existing.createdAt || 0) || 0) : -1;
              if (!existing || inTs > locTs) {
                accMap.set(k, normalizeStaffAccountSecurity({ ...a, role: 'receive_only' }));
              }
            });
            const nextAccs = filterDeletedAccounts(Array.from(accMap.values()));
            if (JSON.stringify(nextAccs) !== prevAccJson) {
              staffAccounts = nextAccs;
              safeSetStorage(STORAGE_KEY_ACCOUNTS, staffAccounts);
              anyRestored = true;
            }
          }
        } else if (staffAccounts.length) {
          staffAccounts = filterDeletedAccounts(staffAccounts);
          safeSetStorage(STORAGE_KEY_ACCOUNTS, staffAccounts);
        }

        // 4. Restore/merge Wage Logs
        if (Array.isArray(idbWages) && idbWages.length) {
          const prevW = wageLogs.length;
          wageLogs = mergeWageLogsList(wageLogs, idbWages);
          if (wageLogs.length !== prevW || !hadStoredWagesInLS) {
            safeSetStorage(STORAGE_KEY_WAGES, wageLogs);
            anyRestored = true;
          }
        } else if (wageLogs.length) {
          putVaultKeyIDB(STORAGE_KEY_WAGES, wageLogs);
        } else if (!hadStoredWagesInLS) {
          safeSetStorage(STORAGE_KEY_WAGES, wageLogs, { skipVault: true });
        }

        vaultHydrated = true;

        if (anyRestored) {
          applyShopBranding();
          applyFeatureFlags();
          updateActiveBadges();
          populateCustomerDatalist();
          if (currentTab === 'receive') { renderRecentReceived(); updateLiveLabelPreview(); }
          else if (currentTab === 'deliver') renderDeliverTab();
          else if (currentTab === 'warehouse') switchWarehouseHubTab(currentWarehouseHubTab);
          else if (currentTab === 'settings') renderSettingsTab();
          else if (currentTab === 'my-wages') renderMyWagesTab();
          const b = document.getElementById('iphone-empty-sync-banner');
          if (b && (orders.length > 0 || isCustomizedShopSettings(settings))) b.classList.add('hidden');
        }
      }

      let deletedOrderIds = safeGetStorage(STORAGE_KEY_DELETED_IDS) || {};
      let deletedWageIds = safeGetStorage(STORAGE_KEY_DELETED_WAGES) || {};
      let deletedAccountEmails = safeGetStorage(STORAGE_KEY_DELETED_ACCOUNTS) || {};

      let staffAccounts = safeGetStorage(STORAGE_KEY_ACCOUNTS);
      const hadStoredAccountsInLS = Array.isArray(staffAccounts);
      if (!hadStoredAccountsInLS) {
        staffAccounts = [];
        // Do NOT overwrite IndexedDB Vault before hydrateSettingsFromVaultIDB() finishes!
        safeSetStorage(STORAGE_KEY_ACCOUNTS, staffAccounts, { skipVault: true });
      } else {
        const cleaned = stripLegacyDefaultStaff(staffAccounts).map(a => normalizeStaffAccountSecurity({ ...a, role: 'receive_only' }));
        if (cleaned.length !== staffAccounts.length) {
          deletedAccountEmails[LEGACY_DEFAULT_STAFF_EMAIL] = Date.now();
          safeSetStorage(STORAGE_KEY_DELETED_ACCOUNTS, deletedAccountEmails, { skipVault: true });
        }
        staffAccounts = cleaned;
        safeSetStorage(STORAGE_KEY_ACCOUNTS, staffAccounts, { skipVault: true });
      }

      const STORAGE_KEY_SAVED_LOGIN = 'giatui_pro_saved_login_v7';
      let currentSessionIsPersistent = false;
      function loadActiveSession() {
        const persistent = safeGetStorage(STORAGE_KEY_SESSION);
        if (persistent) {
          currentSessionIsPersistent = true;
          return persistent;
        }
        try {
          const temp = sessionStorage.getItem(STORAGE_KEY_SESSION);
          currentSessionIsPersistent = false;
          return temp ? JSON.parse(temp) : null;
        } catch (e) { return null; }
      }
      let currentSession = loadActiveSession();
      if (currentSession && currentSession.email && currentSession.email.toLowerCase() !== SUPER_ADMIN_EMAIL) {
        currentSession.role = 'receive_only';
        if (currentSessionIsPersistent) {
          safeSetStorage(STORAGE_KEY_SESSION, currentSession);
        } else {
          try { sessionStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(currentSession)); } catch (e) {}
        }
      }
      // Pure local + GitHub architecture (zero Google Drive / Google Sheets)

      const CURRENT_SCHEMA_VERSION = 2;
      const STORAGE_KEY_SCHEMA = 'giatui_pro_schema_v1';
      const STORAGE_KEY_PRE_MIGRATION_BACKUP = 'giatui_pro_pre_migration_backup_v1';
      const STORAGE_KEY_PENDING_SYNC = 'giatui_pro_pending_sync_v1';

      function normalizeOrderRecordSchema(o) {
        if (!o || typeof o !== 'object' || !o.id) return null;
        const safeItems = (o.items && typeof o.items === 'object' && !Array.isArray(o.items)) ? o.items : {};
        const totalQtyNum = Number(o.totalQty);
        const computedQty = Object.values(safeItems).reduce((s, v) => s + (Math.max(0, Number(v) || 0)), 0);
        const amountNum = Number(o.amount);
        const kgNum = Number(o.clothesKg);
        const validStatuses = ['pending', 'washing', 'ready', 'delivered'];
        const safeWeights = (o.serviceWeights && typeof o.serviceWeights === 'object' && !Array.isArray(o.serviceWeights)) ? o.serviceWeights : {};
        return {
          ...o,
          customerName: String(o.customerName || '').trim(),
          customerPhone: String(o.customerPhone || '').trim(),
          items: safeItems,
          totalQty: Number.isFinite(totalQtyNum) && totalQtyNum >= 0 ? totalQtyNum : computedQty,
          amount: Number.isFinite(amountNum) && amountNum >= 0 ? Math.round(amountNum) : 0,
          clothesKg: Number.isFinite(kgNum) && kgNum > 0 ? Math.round(kgNum * 100) / 100 : 0,
          serviceWeights: safeWeights,
          paymentMethod: normalizePaymentMethod(o.paymentMethod),
          duePeriod: (o.duePeriod === 'morning' || o.duePeriod === 'afternoon' || o.duePeriod === 'evening') ? o.duePeriod : 'afternoon',
          status: validStatuses.includes(o.status) ? o.status : 'pending',
          paid: Boolean(o.paid),
          updatedAt: o.updatedAt || o.deliveredAt || o.receivedAt || new Date().toISOString()
        };
      }

      function runSchemaMigrationIfNeeded() {
        try {
          const prevSchema = Number(safeGetStorage(STORAGE_KEY_SCHEMA) || 0) || 0;
          if (prevSchema >= CURRENT_SCHEMA_VERSION) return false;
          // Auto-backup snapshot before migrating schema
          try {
            const snap = {
              fromSchema: prevSchema,
              toSchema: CURRENT_SCHEMA_VERSION,
              backedUpAt: new Date().toISOString(),
              orderCount: Array.isArray(orders) ? orders.length : 0,
              settings: settings || {}
            };
            localStorage.setItem(STORAGE_KEY_PRE_MIGRATION_BACKUP, JSON.stringify(snap));
          } catch (_) {}
          if (Array.isArray(orders)) {
            orders = orders.map(normalizeOrderRecordSchema).filter(Boolean);
            safeSetStorage(STORAGE_KEY_ORDERS, orders);
          }
          try { localStorage.setItem(STORAGE_KEY_SCHEMA, String(CURRENT_SCHEMA_VERSION)); } catch (_) {}
          return true;
        } catch (e) {
          console.warn('Schema migration warning:', e);
          return false;
        }
      }

      let orders = safeGetStorage(STORAGE_KEY_ORDERS);
      let wageLogs = safeGetStorage(STORAGE_KEY_WAGES);
      const hadStoredWagesInLS = Array.isArray(wageLogs);
      if (!hadStoredWagesInLS) {
        wageLogs = [];
        // Do NOT overwrite IndexedDB Vault with [] before hydrateSettingsFromVaultIDB() finishes!
      }

      function getTodayISO(offsetDays = 0) {
        const d = new Date();
        d.setDate(d.getDate() + offsetDays);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }

      function getISODateOnly(isoStr) {
        if (!isoStr) return getTodayISO(0);
        if (/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return isoStr;
        const d = new Date(isoStr);
        if (isNaN(d.getTime())) return getTodayISO(0);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      }

      const VN_WEEKDAYS = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
      const VN_WEEKDAYS_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

      // Accurate Vietnamese Lunar Calendar (Hồ Ngọc Đức algorithm, GMT+7)
      function jdFromDate(dd, mm, yy) {
        const a = Math.floor((14 - mm) / 12);
        const y = yy + 4800 - a;
        const m = mm + 12 * a - 3;
        let jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
        if (jd < 2299161) jd = dd + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
        return jd;
      }
      function getNewMoonDay(k, timeZone) {
        const T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = Math.PI / 180;
        let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
        Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
        const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
        const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
        const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
        let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M)
          - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr) - 0.0004 * Math.sin(dr * 3 * Mpr)
          + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr)) - 0.0074 * Math.sin(dr * (M - Mpr))
          + 0.0004 * Math.sin(dr * (2 * F + M)) - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr))
          + 0.0010 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
        const deltat = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2;
        return Math.floor(Jd1 + C1 - deltat + 0.5 + timeZone / 24);
      }
      function getSunLongitude(jdn, timeZone) {
        const T = (jdn - 2451545.5 - timeZone / 24) / 36525, T2 = T * T, dr = Math.PI / 180;
        const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
        const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
        let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M) + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
        let L = (L0 + DL) * dr;
        L -= Math.PI * 2 * Math.floor(L / (Math.PI * 2));
        return Math.floor(L / Math.PI * 6);
      }
      function getLunarMonth11(yy, timeZone) {
        const off = jdFromDate(31, 12, yy) - 2415021;
        const k = Math.floor(off / 29.530588853);
        let nm = getNewMoonDay(k, timeZone);
        if (getSunLongitude(nm, timeZone) >= 9) nm = getNewMoonDay(k - 1, timeZone);
        return nm;
      }
      function getLeapMonthOffset(a11, timeZone) {
        const k = Math.floor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
        let last = 0, i = 1, arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
        do { last = arc; i++; arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone); } while (arc !== last && i < 14);
        return i - 1;
      }
      function solarToLunarVN(dd, mm, yy) {
        const tz = 7;
        const dayNumber = jdFromDate(dd, mm, yy);
        const k = Math.floor((dayNumber - 2415021.076998695) / 29.530588853);
        let monthStart = getNewMoonDay(k + 1, tz);
        if (monthStart > dayNumber) monthStart = getNewMoonDay(k, tz);
        let a11 = getLunarMonth11(yy, tz), b11 = a11, lunarYear;
        if (a11 >= monthStart) { lunarYear = yy; a11 = getLunarMonth11(yy - 1, tz); }
        else { lunarYear = yy + 1; b11 = getLunarMonth11(yy + 1, tz); }
        const lunarDay = dayNumber - monthStart + 1;
        const diff = Math.floor((monthStart - a11) / 29);
        let lunarMonth = diff + 11;
        if (b11 - a11 > 365) {
          const leapOff = getLeapMonthOffset(a11, tz);
          if (diff >= leapOff) lunarMonth = diff + 10;
        }
        if (lunarMonth > 12) lunarMonth -= 12;
        if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
        return { day: lunarDay, month: lunarMonth, year: lunarYear };
      }

      // v9.1.5: Chế độ hiển thị Dương lịch / Song song / Chỉ Âm lịch + tự động ghi "23 Tết, 24 Tết..." từ 23/12 ÂL
      function getCalendarDisplayMode() {
        const tpl = settings && settings.labelTemplates;
        if (tpl && ['solar', 'both', 'lunar'].includes(tpl.calendarMode)) return tpl.calendarMode;
        return (tpl && tpl.lunarAlways) ? 'both' : 'solar';
      }

      function formatLunarDayText(dateObj) {
        if (!dateObj || isNaN(dateObj.getTime())) return '';
        const l = solarToLunarVN(dateObj.getDate(), dateObj.getMonth() + 1, dateObj.getFullYear());
        if (l.month === 12 && l.day >= 23) {
          return `${l.day} Tết`;
        }
        return `${String(l.day).padStart(2, '0')}/${String(l.month).padStart(2, '0')} ÂL`;
      }

      function getLunarDisplayTag(dateObj) {
        if (!dateObj || isNaN(dateObj.getTime())) return '';
        const l = solarToLunarVN(dateObj.getDate(), dateObj.getMonth() + 1, dateObj.getFullYear());
        const mode = getCalendarDisplayMode();
        const isTetSeason = (l.month === 12 && l.day >= 23);
        if (isTetSeason) return `${l.day} Tết`;
        if (mode === 'both' || mode === 'lunar') {
          return `${String(l.day).padStart(2, '0')}/${String(l.month).padStart(2, '0')} ÂL`;
        }
        return '';
      }

      function formatDateTimeVN(isoStr) {
        const d = new Date(isoStr);
        if (isNaN(d.getTime())) return isoStr || '';
        const wd = VN_WEEKDAYS[d.getDay()];
        const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        const mode = getCalendarDisplayMode();
        if (mode === 'lunar') {
          return `${wd}, ${formatLunarDayText(d)} ${hm}`;
        }
        const base = `${wd}, ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${hm}`;
        const lunar = getLunarDisplayTag(d);
        return lunar ? `${base} (${lunar})` : base;
      }

      function formatCompactCreatedVN(isoStr) {
        const d = new Date(isoStr);
        if (isNaN(d.getTime())) return '';
        const wd = VN_WEEKDAYS_SHORT[d.getDay()];
        const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        const mode = getCalendarDisplayMode();
        if (mode === 'lunar') {
          return `${wd} ${formatLunarDayText(d)} ${hm}`;
        }
        const base = `${wd} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${hm}`;
        const lunar = getLunarDisplayTag(d);
        return lunar ? `${base} (${lunar})` : base;
      }

      function formatDueDateWithWeekday(dateStr) {
        if (!dateStr) return '';
        const parts = dateStr.split('-');
        if (parts.length !== 3) return dateStr;
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        const wd = isNaN(d.getTime()) ? '' : VN_WEEKDAYS_SHORT[d.getDay()] + ' ';
        const mode = getCalendarDisplayMode();
        if (mode === 'lunar' && !isNaN(d.getTime())) {
          return `${wd}${formatLunarDayText(d)}`;
        }
        const base = `${wd}${parts[2]}/${parts[1]}/${parts[0]}`;
        const lunar = isNaN(d.getTime()) ? '' : getLunarDisplayTag(d);
        return lunar ? `${base} (${lunar})` : base;
      }

      function formatShortTimeVN(isoStr) {
        const d = new Date(isoStr);
        if (isNaN(d.getTime())) return '';
        const hm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        if (getCalendarDisplayMode() === 'lunar') {
          return `${formatLunarDayText(d)} ${hm}`;
        }
        const base = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${hm}`;
        const lunar = getLunarDisplayTag(d);
        return lunar ? `${base} (${lunar})` : base;
      }

      function formatDateVN(dateStr) {
        if (!dateStr) return '';
        const parts = dateStr.split('-');
        if (parts.length !== 3) return dateStr;
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        const mode = getCalendarDisplayMode();
        if (mode === 'lunar' && !isNaN(d.getTime())) {
          return formatLunarDayText(d);
        }
        const base = `${parts[2]}/${parts[1]}/${parts[0]}`;
        const lunar = isNaN(d.getTime()) ? '' : getLunarDisplayTag(d);
        return lunar ? `${base} (${lunar})` : base;
      }

      function getFriendlyDayLabel(dateISO) {
        const today = getTodayISO(0);
        const tomorrow = getTodayISO(1);
        const yesterday = getTodayISO(-1);
        const vn = formatDateVN(dateISO);
        if (dateISO === today) return `Hôm nay • ${vn}`;
        if (dateISO === tomorrow) return `Ngày mai • ${vn}`;
        if (dateISO === yesterday) return `Hôm qua • ${vn}`;
        return `Ngày ${vn}`;
      }

      function formatVND(num) {
        return (Number(num) || 0).toLocaleString('vi-VN') + ' đ';
      }

      function removeVietnameseTones(str) {
        return (str || '')
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/đ/g, 'd')
          .replace(/Đ/g, 'D')
          .replace(/[^a-zA-Z0-9\s-]/g, '')
          .trim();
      }

      function getOrderIdFormatConfig() {
        const cfg = (settings && settings.orderIdFormat) || {};
        return {
          prefix: typeof cfg.prefix === 'string' ? cfg.prefix.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) : 'GU',
          datePart: cfg.datePart || 'YYMMDD',
          separator: typeof cfg.separator === 'string' ? cfg.separator : '-',
          seqDigits: Math.min(5, Math.max(2, parseInt(cfg.seqDigits, 10) || 3)),
          resetDaily: cfg.resetDaily !== false
        };
      }

      function buildOrderIdPrefix(cfg, dateObj = new Date()) {
        const d = dateObj;
        const yyyy = String(d.getFullYear());
        const yy = yyyy.slice(-2);
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        let dateStr = '';
        if (cfg.datePart === 'YYMMDD') dateStr = yy + mm + dd;
        else if (cfg.datePart === 'DDMMYY') dateStr = dd + mm + yy;
        else if (cfg.datePart === 'DDMM') dateStr = dd + mm;
        else if (cfg.datePart === 'YYYYMMDD') dateStr = yyyy + mm + dd;
        const parts = [];
        if (cfg.prefix) parts.push(cfg.prefix);
        if (dateStr) parts.push(dateStr);
        const base = parts.join(cfg.separator);
        return base ? (base + cfg.separator) : '';
      }

      function generateOrderId(customCfg = null) {
        const cfg = customCfg || getOrderIdFormatConfig();
        const prefix = buildOrderIdPrefix(cfg, new Date());
        let maxSeq = 0;
        const list = Array.isArray(orders) ? orders : [];
        const allIds = new Set();
        for (const o of list) {
          if (o && o.id) allIds.add(String(o.id));
        }
        if (deletedOrderIds && typeof deletedOrderIds === 'object') {
          for (const k of Object.keys(deletedOrderIds)) {
            if (k) allIds.add(String(k));
          }
        }
        if (cfg.resetDaily) {
          for (const oid of allIds) {
            if (oid.startsWith(prefix)) {
              const tail = oid.slice(prefix.length);
              const n = parseInt(tail, 10);
              if (!isNaN(n) && n > maxSeq) maxSeq = n;
            }
          }
        } else {
          for (const oid of allIds) {
            const m = oid.match(/(\d+)$/);
            if (m) {
              const n = parseInt(m[1], 10);
              if (!isNaN(n) && n > maxSeq) maxSeq = n;
            }
          }
        }
        let nextSeq = maxSeq + 1;
        let candidate = prefix + String(nextSeq).padStart(cfg.seqDigits, '0');
        while (allIds.has(candidate)) {
          nextSeq++;
          candidate = prefix + String(nextSeq).padStart(cfg.seqDigits, '0');
        }
        return candidate;
      }

      const STORAGE_KEY_EMERGENCY_BACKUP = 'giatui_pro_emergency_backup_v1';
      if (!Array.isArray(orders)) {
        const emergency = safeGetStorage(STORAGE_KEY_EMERGENCY_BACKUP);
        if (emergency && Array.isArray(emergency.orders) && emergency.orders.length) {
          orders = emergency.orders;
          safeSetStorage(STORAGE_KEY_ORDERS, orders, { skipVault: true });
        } else {
          // Không tự tạo đơn mẫu giả khi đã có đồng bộ Cloud để tránh ghi đè dữ liệu thật trên Google Sheet
          orders = [];
        }
      }
      function saveEmergencyBackupSnapshot() {
        try {
          if (Array.isArray(orders) && orders.length > 0) {
            safeSetStorage(STORAGE_KEY_EMERGENCY_BACKUP, {
              savedAt: new Date().toISOString(),
              orders: stripPhotosForSync(orders),
              settings,
              staffAccounts,
              wageLogs
            });
          }
        } catch (e) {}
      }

      let currentTab = 'receive';
      let currentAdminSubTab = 'revenue';
      let deliverFilter = 'all';
      let deliverGroupMode = 'dueDate';
      let deliverSearchQuery = '';
      let adminTableQuery = '';
      function getFirstActiveOrderId() {
        const firstActive = (orders || []).find(o => o && o.status !== 'delivered');
        return firstActive ? firstActive.id : null;
      }
      let selectedOrderId = getFirstActiveOrderId();
      let pendingPhotos = [];
      let modalPrintOrderId = null;
      let confirmCallback = null;

      let cameraStream = null;
      let scanRafId = null;
      let revenueChartInstance = null;
      let itemChartInstance = null;

      // ============================================================
      // 4. ROLE & PERMISSION HELPERS
      // ============================================================
      function isAuthenticated() {
        if (!currentSession || !currentSession.email) return false;
        const email = currentSession.email.toLowerCase();
        if (email === SUPER_ADMIN_EMAIL) return true;
        const acc = staffAccounts.find(a => a.email.toLowerCase() === email);
        return Boolean(acc && acc.active);
      }

      let activeTrackOrderId = null;
      let activeTrackIsInternalPreview = false;

      function openCustomerTrackingView(orderId, isInternalPreview = false) {
        activeTrackOrderId = orderId;
        const isPublicQRRoute = /^#track=/i.test(window.location.hash || '');
        activeTrackIsInternalPreview = Boolean(isInternalPreview) && !isPublicQRRoute && isAuthenticated();

        const trackScreen = document.getElementById('customer-track-screen');
        const gate = document.getElementById('auth-gate-screen');
        const shell = document.getElementById('app-shell');
        if (gate) gate.classList.add('hidden');
        if (shell) shell.classList.add('hidden');
        if (trackScreen) trackScreen.classList.remove('hidden');

        // Strictly hide any "return to app" button whenever accessed by a customer scanning QR
        const intFootNow = document.getElementById('track-internal-footer');
        const pubFootNow = document.getElementById('track-public-footer');
        if (intFootNow && pubFootNow) {
          intFootNow.classList.toggle('hidden', !activeTrackIsInternalPreview);
          pubFootNow.classList.toggle('hidden', activeTrackIsInternalPreview);
        }

        // Photo-safe merge from local storage (never overwrite RAM photos with slim localStorage)
        const latestOrders = safeGetStorage(STORAGE_KEY_ORDERS);
        if (Array.isArray(latestOrders) && latestOrders.length) {
          orders = mergeOrdersList(orders, latestOrders, deletedOrderIds || {});
        }

        const order = orders.find(o => String(o.id || '').toUpperCase() === String(orderId || '').toUpperCase());
        document.getElementById('track-shop-name').textContent = settings.shopName;
        document.getElementById('track-shop-info').textContent = `${settings.shopAddress} • Hotline: ${settings.shopPhone}`;
        document.getElementById('track-order-id').textContent = orderId || '---';

        const notFoundEl = document.getElementById('track-not-found');
        const contentEl = document.getElementById('track-content');

        // Fetch live order status from Firebase Realtime (<0.5s) AND cloud shop-sync.json when customer scans QR!
        const shouldFetchRemote = !openCustomerTrackingView._skipRemote && /^https?:$/i.test(window.location.protocol);
        if (shouldFetchRemote) {
          if (!order && notFoundEl && contentEl) {
            notFoundEl.classList.remove('hidden');
            contentEl.classList.add('hidden');
            const nfH2 = notFoundEl.querySelector('h2');
            const nfP = notFoundEl.querySelector('p');
            if (nfH2) nfH2.textContent = 'Đang tải thông tin đơn hàng...';
            if (nfP) nfP.textContent = 'Vui lòng chờ giây lát để đồng bộ trạng thái mới nhất từ tiệm.';
          }
          (async () => {
            try {
              const p1 = pullPublicRtdbForCustomerTracking().catch(() => false);
              const p2 = pullCloudShopSyncIfNewer(true).catch(() => false);
              const [r1, r2] = await Promise.all([p1, p2]);
              let r3 = false;
              const foundNow = orders.some(o => String(o.id || '').toUpperCase() === String(orderId || '').toUpperCase());
              if (!foundNow && _discoveredRtdbPublic && _discoveredRtdbPublic.url) {
                r3 = await pullPublicRtdbForCustomerTracking().catch(() => false);
              }
              if (activeTrackOrderId === orderId && (r1 || r2 || r3 || !order)) {
                openCustomerTrackingView._skipRemote = true;
                openCustomerTrackingView(orderId, activeTrackIsInternalPreview);
                openCustomerTrackingView._skipRemote = false;
              }
            } catch (e) {}
          })();
          if (!order) {
            safeLucideIcons();
            return;
          }
        }

        if (!order) {
          notFoundEl.classList.remove('hidden');
          contentEl.classList.add('hidden');
          const nfH2 = notFoundEl.querySelector('h2');
          const nfP = notFoundEl.querySelector('p');
          if (nfH2) nfH2.textContent = 'Không tìm thấy mã đơn này';
          if (nfP) nfP.textContent = 'Vui lòng kiểm tra lại mã QR hoặc liên hệ trực tiếp cửa tiệm.';
          safeLucideIcons();
          return;
        }

        notFoundEl.classList.add('hidden');
        contentEl.classList.remove('hidden');

        // Khách quét QR không thấy "Chưa giặt" (pending & washing đều hiện chung là "Đang giặt")
        const statusMap = {
          pending: { label: 'Đang giặt', cls: 'bg-amber-100 text-amber-800', step: 1 },
          washing: { label: 'Đang giặt', cls: 'bg-amber-100 text-amber-800', step: 1 },
          ready: { label: 'Đã giặt xong — Sẵn sàng lấy', cls: 'bg-sky-100 text-sky-800', step: 2 },
          delivered: { label: 'Đã giao khách', cls: 'bg-emerald-100 text-emerald-800', step: 3 }
        };
        const st = statusMap[order.status] || statusMap.washing;
        const pill = document.getElementById('track-status-pill');
        pill.textContent = st.label;
        pill.className = `px-3 py-1 rounded-full text-xs font-extrabold ${st.cls}`;

        const activeStepCls = {
          1: 'p-2 rounded-xl text-center border-2 border-amber-500 bg-amber-50 text-amber-900 text-[11px] font-extrabold shadow-xs scale-[1.03] transition-all',
          2: 'p-2 rounded-xl text-center border-2 border-sky-500 bg-sky-50 text-sky-900 text-[11px] font-extrabold shadow-xs scale-[1.03] transition-all',
          3: 'p-2 rounded-xl text-center border-2 border-emerald-500 bg-emerald-50 text-emerald-900 text-[11px] font-extrabold shadow-xs scale-[1.03] transition-all'
        };
        [1, 2, 3].forEach(n => {
          const el = document.getElementById(`track-step-${n}`);
          if (!el) return;
          if (n === st.step) {
            el.className = activeStepCls[n];
          } else {
            el.className = 'p-2 rounded-xl text-center border border-slate-200 bg-slate-50/70 text-slate-400 text-[11px] font-semibold opacity-35 grayscale transition-all';
          }
        });

        const itemsStr = getItemTypeNames(order).filter(k => (order.items[k] || 0) > 0).map(k => `${k} ×${order.items[k]}`).join(', ');
        document.getElementById('track-customer-name').textContent = order.customerName;
        document.getElementById('track-customer-phone').textContent = order.customerPhone;
        document.getElementById('track-items').textContent = `${itemsStr} (Tổng ${order.totalQty} món)`;
        document.getElementById('track-received-at').textContent = formatDateTimeVN(order.receivedAt);
        document.getElementById('track-due-date').textContent = formatDueDateTimeVN(order);

        const noteRow = document.getElementById('track-note-row');
        if (order.note) {
          document.getElementById('track-note').textContent = order.note;
          noteRow.classList.remove('hidden');
        } else {
          noteRow.classList.add('hidden');
        }

        const hasPrice = Number(order.amount) > 0;
        document.getElementById('track-amount').textContent = hasPrice ? formatVND(order.amount) : 'Tiệm chưa cập nhật';
        const paidBadge = document.getElementById('track-paid-badge');
        if (hasPrice) {
          paidBadge.classList.remove('hidden');
          paidBadge.textContent = order.paid ? 'Đã thanh toán' : 'Chưa thanh toán';
          paidBadge.className = order.paid
            ? 'ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800'
            : 'ml-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800';
        } else {
          paidBadge.classList.add('hidden');
        }
        const intFoot = document.getElementById('track-internal-footer');
        const pubFoot = document.getElementById('track-public-footer');
        if (intFoot && pubFoot) {
          intFoot.classList.toggle('hidden', !activeTrackIsInternalPreview);
          pubFoot.classList.toggle('hidden', activeTrackIsInternalPreview);
        }

        // Trang khách quét QR không hiện mã QR thanh toán (chỉ hiện số tiền)
        const qrBox = document.getElementById('track-vietqr-box');
        const qrImg = document.getElementById('track-vietqr-img');
        if (qrImg) qrImg.src = '';
        if (qrBox) qrBox.classList.add('hidden');

        document.getElementById('track-call-shop').href = `tel:${(settings.shopPhone || '').replace(/\s+/g, '')}`;
        safeLucideIcons();
      }

      function closeCustomerTrackingView() {
        if (!activeTrackIsInternalPreview) return;
        activeTrackOrderId = null;
        activeTrackIsInternalPreview = false;
        const trackScreen = document.getElementById('customer-track-screen');
        if (trackScreen) trackScreen.classList.add('hidden');
        try {
          if (window.location.hash && window.location.hash.startsWith('#track=')) {
            history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        } catch (e) {}
        updateAuthGate();
      }

      function checkHashTrackingRoute() {
        const h = window.location.hash || '';
        const pm = h.match(/^#pair=([^&]+)/i);
        if (pm && pm[1]) {
          let pairRaw = pm[1];
          try { pairRaw = decodeURIComponent(pairRaw); } catch (e) {}
          try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (e) {}
          decodeAndApplyIphoneSyncCode('GIATUI-PAIR:' + pairRaw);
          return true;
        }
        const m = h.match(/^#track=([^&]+)/i);
        if (m && m[1]) {
          const fbM = h.match(/[&?]fb=([^&]+)/i);
          const rmM = h.match(/[&?]rm=([^&]+)/i);
          if (fbM && fbM[1]) {
            let fbHost = fbM[1];
            try { fbHost = decodeURIComponent(fbHost); } catch (e) {}
            const fbUrl = /^https?:\/\//i.test(fbHost) ? normalizeRtdbUrl(fbHost) : normalizeRtdbUrl('https://' + fbHost);
            let rmVal = DEFAULT_RTDB_CONFIG.room;
            if (rmM && rmM[1]) {
              try { rmVal = sanitizeRtdbRoom(decodeURIComponent(rmM[1])); } catch (e) {}
            }
            if (fbUrl) _discoveredRtdbPublic = { url: fbUrl, room: rmVal };
          }
          openCustomerTrackingView(decodeURIComponent(m[1]));
          return true;
        }
        return false;
      }

      let lastGoogleOAuthDriveScope = true;

      function switchGatePage(page) {
        const pSel = document.getElementById('gate-page-select');
        const pUsr = document.getElementById('gate-page-user');
        const pAdm = document.getElementById('gate-page-admin');
        if (pSel) pSel.classList.toggle('hidden', page !== 'select');
        if (pUsr) pUsr.classList.toggle('hidden', page !== 'user');
        if (pAdm) pAdm.classList.toggle('hidden', page !== 'admin');
        if (window.lucide) safeLucideIcons();
      }

      function showGateAuthAlert(title, message, requestDriveScope = true) {
        lastGoogleOAuthDriveScope = Boolean(requestDriveScope);
        const box = document.getElementById('gate-auth-alert');
        const tEl = document.getElementById('gate-auth-alert-title');
        const mEl = document.getElementById('gate-auth-alert-msg');
        if (tEl) tEl.textContent = title || 'Email chưa được cấp quyền';
        if (mEl) mEl.textContent = message || 'Vui lòng đăng nhập bằng email khác đã được cấp quyền.';
        if (box) box.classList.remove('hidden');
        if (window.lucide) safeLucideIcons();
      }

      function hideGateAuthAlert() {
        const box = document.getElementById('gate-auth-alert');
        if (box) box.classList.add('hidden');
      }

      function returnToLoginForUnauthorized(title, message, targetPage = 'select', requestDriveScope = true) {
        currentSession = null;
                safeRemoveStorage(STORAGE_KEY_SESSION);
        try { sessionStorage.removeItem(STORAGE_KEY_SESSION); } catch (e) {}
        hideGateAuthAlert();
        closeLoginModal();
        updateAuthGate();
        applyRolePermissionsUI();
        applyFeatureFlags();
        switchGatePage(targetPage || 'select');
        showGateAuthAlert(title, message, requestDriveScope);
        showToast(message, 'error');
      }

      function updateAuthGate() {
        if (activeTrackOrderId) return;
        const hadSessionEmail = currentSession && currentSession.email ? currentSession.email : '';
        const authed = isAuthenticated();
        // Do not wipe a staff session before IndexedDB Vault finishes hydrating staffAccounts
        if (!authed && hadSessionEmail && vaultHydrated) {
          currentSession = null;
          safeRemoveStorage(STORAGE_KEY_SESSION);
          try { sessionStorage.removeItem(STORAGE_KEY_SESSION); } catch (e) {}
        }
        const gate = document.getElementById('auth-gate-screen');
        const shell = document.getElementById('app-shell');
        if (gate) gate.classList.toggle('hidden', authed);
        if (shell) shell.classList.toggle('hidden', !authed);
        const setupBox = document.getElementById('gate-oauth-setup-box');
        if (setupBox && (settings.googleClientId || '').trim()) {
          setupBox.classList.add('hidden');
        }
        const gateShop = document.getElementById('gate-shop-name');
        if (gateShop) gateShop.textContent = settings.shopName || 'Tiệm giặt ủi Ngọc Trí';
        const gateAddr = document.getElementById('gate-shop-address');
        if (gateAddr) gateAddr.textContent = settings.shopAddress || '503 Lê Đại Hành, P Thống Nhất, Gia Lai';
        if (!authed && hadSessionEmail && vaultHydrated) {
          switchGatePage('select');
          showGateAuthAlert(
            'Tài khoản chưa được cấp quyền',
            `Email ${hadSessionEmail} chưa được cấp quyền hoặc đã bị thu hồi quyền. Vui lòng đăng nhập bằng email khác.`,
            true
          );
        }
      }

      function getCurrentRole() {
        if (!currentSession || !currentSession.email) return 'unauthenticated';
        if (currentSession.email.toLowerCase() === SUPER_ADMIN_EMAIL) return 'admin';
        const acc = staffAccounts.find(a => a.email.toLowerCase() === currentSession.email.toLowerCase());
        if (!acc || !acc.active) return 'unauthenticated';
        return 'receive_only';
      }

      function isSuperAdmin() {
        return getCurrentRole() === 'admin';
      }

      function canDeliver() {
        return isSuperAdmin();
      }

      function getRoleLabel(role) {
        if (role === 'admin') return 'Super Admin Google';
        if (role === 'receive_only') return 'Chỉ nhận đồ';
        return 'Khách (chưa đăng nhập)';
      }

      function applyRolePermissionsUI() {
        const role = getCurrentRole();
        const allowDeliver = canDeliver();
        const admin = isSuperAdmin();

        // Hide "Lương của tôi" tab for Admin (Admin không nhận lương)
        const wageNavEls = [
          document.getElementById('nav-desktop-wages'),
          document.getElementById('nav-mobile-wages')
        ];
        wageNavEls.forEach(el => { if (el) el.classList.toggle('hidden', admin); });

        // Symmetric 5-slot mobile bottom nav with centered QR:
        // Admin: Nhận đồ | Giao đồ | [QR] | Kho | Admin
        // User:  Nhận đồ | Kho     | [QR] | Lương | Thoát
        const deliverEls = [
          document.getElementById('nav-desktop-deliver'),
          document.getElementById('nav-mobile-deliver'),
          document.getElementById('nav-desktop-admin'),
          document.getElementById('nav-mobile-admin'),
          document.getElementById('btn-go-deliver-from-recent'),
          document.getElementById('btn-modal-go-deliver')
        ];
        deliverEls.forEach(el => { if (el) el.classList.toggle('hidden', !allowDeliver); });
        const navMobWhAdmin = document.getElementById('nav-mobile-warehouse');
        const navMobWhUser = document.getElementById('nav-mobile-warehouse-user');
        const navMobUserLogout = document.getElementById('nav-mobile-user-logout');
        if (navMobWhAdmin) navMobWhAdmin.classList.toggle('hidden', !allowDeliver);
        if (navMobWhUser) navMobWhUser.classList.toggle('hidden', allowDeliver);
        if (navMobUserLogout) navMobUserLogout.classList.toggle('hidden', admin);

        // Hide Kho Dữ Liệu sub-button, Add Shelf & Scan QR button from non-admin staff (User read-only Warehouse)
        const btnWhHubDb = document.getElementById('btn-wh-hub-database');
        if (btnWhHubDb) btnWhHubDb.classList.toggle('hidden', !admin);
        const btnWhAddSh = document.getElementById('btn-wh-toggle-add-shelf');
        if (btnWhAddSh) btnWhAddSh.classList.toggle('hidden', !admin);
        const btnWhScanQr = document.getElementById('btn-wh-scan-qr');
        if (btnWhScanQr) btnWhScanQr.classList.toggle('hidden', !admin);

        // Bottom account bar & nav dots
        const desktopDot = document.getElementById('desktop-admin-dot');
        const mobileDot = document.getElementById('mobile-admin-dot');
        const banner = document.getElementById('staff-role-banner');
        const bannerText = document.getElementById('staff-role-banner-text');
        const bName = document.getElementById('bottom-auth-name');
        const bEmail = document.getElementById('bottom-auth-email');
        const bRole = document.getElementById('bottom-auth-role-badge');
        const bAvatar = document.getElementById('bottom-auth-avatar');
        const bLogout = document.getElementById('btn-bottom-logout');

        if (admin) {
          if (desktopDot) desktopDot.classList.remove('hidden');
          if (mobileDot) mobileDot.classList.remove('hidden');
          if (banner) banner.classList.add('hidden');
          if (bName) bName.textContent = (currentSession && currentSession.name) || 'Admin Chính';
          if (bEmail) bEmail.textContent = SUPER_ADMIN_EMAIL;
          if (bRole) {
            bRole.textContent = 'Admin (Toàn quyền)';
            bRole.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700';
          }
          if (bAvatar) bAvatar.className = 'w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0';
          if (bLogout) { bLogout.classList.remove('hidden'); const sp = bLogout.querySelector('span'); if (sp) sp.textContent = 'Đăng xuất'; }
        } else if (currentSession && currentSession.email) {
          if (desktopDot) desktopDot.classList.add('hidden');
          if (mobileDot) mobileDot.classList.add('hidden');
          if (banner) banner.classList.add('hidden');
          if (bLogout) {
            const isImp = currentSession.method === 'impersonate' || currentSession.authMethod === 'impersonate';
            const sp = bLogout.querySelector('span');
            if (sp) sp.textContent = isImp ? 'Thoát thử quyền' : 'Đăng xuất';
          }
          if (bName) bName.textContent = currentSession.name || currentSession.email.split('@')[0];
          if (bEmail) bEmail.textContent = currentSession.email;
          if (bRole) {
            bRole.textContent = getRoleLabel(role);
            bRole.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700';
          }
          if (bAvatar) bAvatar.className = 'w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0';
          if (bLogout) bLogout.classList.remove('hidden');
        } else {
          if (desktopDot) desktopDot.classList.add('hidden');
          if (mobileDot) mobileDot.classList.add('hidden');
          if (banner) banner.classList.add('hidden');
          if (bName) bName.textContent = 'Chưa đăng nhập';
          if (bEmail) bEmail.textContent = 'Chọn tài khoản Google để đồng bộ';
          if (bRole) {
            bRole.textContent = 'Khách';
            bRole.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600';
          }
          if (bLogout) bLogout.classList.add('hidden');
        }

        // If user is receive_only and somehow on deliver/settings, redirect to receive
        if ((!allowDeliver && currentTab === 'deliver') || (!admin && currentTab === 'settings')) {
          switchTab('receive');
        }


      }

      // ============================================================
      // 5. TOAST, CONFIRM & UTILITIES
      // ============================================================
      function showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const el = document.createElement('div');
        const styles = {
          success: 'bg-emerald-600 text-white',
          info: 'bg-sky-600 text-white',
          error: 'bg-rose-600 text-white'
        };
        el.className = `pointer-events-auto px-4 py-3 rounded-xl shadow-lg text-sm font-semibold flex items-center gap-2.5 transition-all duration-300 ${styles[type] || styles.info}`;
        el.innerHTML = `<span class="flex-1">${escapeHtml(message)}</span>`;
        container.appendChild(el);
        setTimeout(() => {
          el.style.opacity = '0';
          el.style.transform = 'translateY(-8px)';
          setTimeout(() => el.remove(), 300);
        }, 3200);
      }

      function openConfirm(title, message, onOk) {
        document.getElementById('confirm-title').textContent = title;
        document.getElementById('confirm-message').textContent = message;
        confirmCallback = onOk;
        document.getElementById('modal-confirm').classList.remove('hidden');
      }

      function closeConfirm() {
        document.getElementById('modal-confirm').classList.add('hidden');
        confirmCallback = null;
      }

      function escapeHtml(str) {
        return String(str || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }

      async function copyToClipboard(text) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          try {
            await navigator.clipboard.writeText(text);
            return true;
          } catch (e) {}
        }
        return fallbackCopy(text);
      }

      function fallbackCopy(text) {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;top:0;left:0;width:2em;height:2em;padding:0;border:none;outline:none;box-shadow:none;background:transparent;opacity:0.01;font-size:16px;';
          document.body.appendChild(ta);
          ta.focus();
          ta.select();
          try { ta.setSelectionRange(0, text.length); } catch (e) {}
          const ok = document.execCommand('copy');
          document.body.removeChild(ta);
          return Boolean(ok);
        } catch (e) {
          return false;
        }
      }

      // ============================================================
      // 6. GOOGLE OAUTH2 & GOOGLE DRIVE API V3 (ADMIN STORAGE)
      // ============================================================
      let _gisLoadPromise = null;
      function loadGISScript() {
        if (window.google && window.google.accounts && window.google.accounts.oauth2) {
          return Promise.resolve();
        }
        if (_gisLoadPromise) return _gisLoadPromise;
        _gisLoadPromise = new Promise((resolve, reject) => {
          const existing = document.getElementById('gis-script-tag');
          if (existing) {
            existing.addEventListener('load', () => resolve(), { once: true });
            existing.addEventListener('error', (err) => { _gisLoadPromise = null; reject(err); }, { once: true });
            return;
          }
          const sc = document.createElement('script');
          sc.id = 'gis-script-tag';
          sc.src = 'https://accounts.google.com/gsi/client';
          sc.async = true;
          sc.onload = () => resolve();
          sc.onerror = (err) => { _gisLoadPromise = null; reject(err); };
          document.head.appendChild(sc);
        });
        return _gisLoadPromise;
      }

      async function triggerRealGoogleOAuth(isAdminLogin = true) {
        let clientId = (settings.googleClientId || DEFAULT_GOOGLE_CLIENT_ID || '').trim();
        if (!clientId) {
          const setupBox = document.getElementById('gate-oauth-setup-box');
          if (setupBox) {
            setupBox.classList.remove('hidden');
            const inp = document.getElementById('gate-oauth-client-id');
            if (inp) inp.focus();
          }
          showToast('Hãy dán Google OAuth Client ID để bật đăng nhập bằng Google.', 'info');
          return;
        }
        lastGoogleOAuthDriveScope = Boolean(isAdminLogin);
        hideGateAuthAlert();
        try {
          await loadGISScript();
          const tokenClient = window.google.accounts.oauth2.initTokenClient({
            client_id: clientId,
            scope: 'openid email profile',
            error_callback: err => {
              const errType = (err && err.type) || 'oauth_error';
              returnToLoginForUnauthorized(
                errType === 'popup_closed' ? 'Chưa hoàn tất đăng nhập Google' : 'Lỗi ủy quyền Google',
                errType === 'popup_closed'
                  ? 'Cửa sổ Google đã đóng hoặc tài khoản bị chặn quyền truy cập. Bấm "Chọn email Google khác" để thử lại.'
                  : 'Không thể đăng nhập bằng Google (' + errType + '). Vui lòng chọn email khác.',
                'select',
                isAdminLogin
              );
            },
            callback: async tokenResp => {
              if (tokenResp.error) {
                returnToLoginForUnauthorized(
                  'Email chưa được cấp quyền truy cập',
                  'Đăng nhập Google bị từ chối (' + tokenResp.error + '). Vui lòng đăng nhập bằng email khác.',
                  'select',
                  isAdminLogin
                );
                return;
              }
              const accessToken = tokenResp.access_token;
              try {
                const uRes = await fetchWithTimeout('https://www.googleapis.com/oauth2/v3/userinfo', {
                  headers: { Authorization: 'Bearer ' + accessToken }
                }, 12000);
                const profile = await uRes.json();
                const email = (profile.email || '').toLowerCase();

                if (email === SUPER_ADMIN_EMAIL) {
                  hideGateAuthAlert();
                  completeAccountLogin(email, profile.name || 'Admin Chính', 'admin', 'google_oauth');
                  showToast('Đăng nhập Admin Google thành công!', 'success');
                } else {
                  const staff = staffAccounts.find(a => a.email.toLowerCase() === email);
                  if (staff && staff.active) {
                    hideGateAuthAlert();
                    completeAccountLogin(email, staff.name || profile.name, 'receive_only', 'google_oauth');
                  } else {
                    try {
                      if (window.google && window.google.accounts && window.google.accounts.oauth2 && window.google.accounts.oauth2.revoke) {
                        window.google.accounts.oauth2.revoke(accessToken, () => {});
                      }
                    } catch (e) {}
                    returnToLoginForUnauthorized(
                      (staff && !staff.active) ? 'Tài khoản đang bị khóa' : 'Email chưa được cấp quyền',
                      (staff && !staff.active)
                        ? `Email ${email} hiện đang bị Admin khóa. Vui lòng chọn email khác để đăng nhập.`
                        : `Email ${email} chưa được Admin cấp quyền truy cập. Vui lòng chọn email khác để đăng nhập.`,
                      'select',
                      isAdminLogin
                    );
                  }
                }
              } catch (err) {
                returnToLoginForUnauthorized(
                  'Lỗi xác thực tài khoản Google',
                  'Không thể lấy thông tin email Google. Vui lòng thử lại hoặc chọn email khác.',
                  'select',
                  isAdminLogin
                );
              }
            }
          });
          tokenClient.requestAccessToken({ prompt: 'select_account' });
        } catch (err) {
          returnToLoginForUnauthorized(
            'Không thể kết nối Google Sign-In',
            'Không tải được dịch vụ đăng nhập Google. Vui lòng kiểm tra mạng và thử lại.',
            'select',
            isAdminLogin
          );
        }
      }

      // ============================================================
      // 6B. ĐỒNG BỘ CỤC BỘ SIÊU NHANH, CẬP NHẬT 1 CHẠM & ĐẨY GITHUB
      // ============================================================
      // STORAGE_KEY_DELETED_IDS & deletedOrderIds initialized in Section 1/3
      let syncBroadcastChannel = null;
      try {
        if (typeof BroadcastChannel !== 'undefined') syncBroadcastChannel = new BroadcastChannel('giatui_ngoc_tri_sync');
      } catch (e) {}

      function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
        const opts = ctrl ? { ...options, signal: ctrl.signal } : options;
        return fetch(url, opts).finally(() => { if (timer) clearTimeout(timer); });
      }

      function pruneOldDeletedIds(map) {
        const out = {};
        const cutoff = Date.now() - 30 * 86400 * 1000;
        for (const [k, v] of Object.entries(map || {})) {
          if (Number(v) > cutoff) out[k] = Number(v);
        }
        return out;
      }

      function markOrderDeletedLocally(orderId) {
        if (!orderId) return;
        deletedOrderIds[orderId] = Date.now();
        deletedOrderIds = pruneOldDeletedIds(deletedOrderIds);
        safeSetStorage(STORAGE_KEY_DELETED_IDS, deletedOrderIds);
      }

      function broadcastLocalChange() {
        try {
          if (syncBroadcastChannel) syncBroadcastChannel.postMessage({ type: 'data_updated', at: Date.now() });
        } catch (e) {}
      }

      function stripPhotosForSync(list) {
        return stripHeavyBase64PhotosForSync(list);
      }

      function mergeWageLogsList(localList, incomingList, remoteDeletedWagesMap) {
        const mergedDelW = pruneOldDeletedIds({ ...(deletedWageIds || {}), ...(remoteDeletedWagesMap || {}) });
        deletedWageIds = mergedDelW;
        safeSetStorage(STORAGE_KEY_DELETED_WAGES, deletedWageIds);
        const map = new Map();
        (localList || []).forEach(w => { if (w && w.id) map.set(w.id, w); });
        (incomingList || []).forEach(w => { if (w && w.id && !map.has(w.id)) map.set(w.id, w); });
        return Array.from(map.values())
          .filter(w => !mergedDelW[w.id])
          .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      }

      function mergeOrdersList(localList, incomingList, remoteDeletedMap) {
        const mergedDeleted = pruneOldDeletedIds({ ...(deletedOrderIds || {}), ...(remoteDeletedMap || {}) });
        deletedOrderIds = mergedDeleted;
        safeSetStorage(STORAGE_KEY_DELETED_IDS, deletedOrderIds);
        const map = new Map();
        const getTs = o => new Date(o.updatedAt || o.deliveredAt || o.receivedAt || 0).getTime() || 0;
        const mergePhotoArrays = (loArr, coArr, coIsNewer) => {
          const hasLo = Array.isArray(loArr);
          const hasCo = Array.isArray(coArr);
          // If one side was photo-stripped (undefined, e.g., shop-sync.json or slim localStorage), keep the side that has photos
          if (hasLo && !hasCo) return loArr.slice();
          if (!hasLo && hasCo) return coArr.slice();
          if (!hasLo && !hasCo) return [];
          // Both sides have explicit arrays: if one side is strictly newer, preserve older photos when newer side has an empty array (e.g. from a photo-less device) unless explicitly cleared
          if (coIsNewer) return coArr.length ? coArr.slice() : (loArr.length ? loArr.slice() : []);
          return Array.from(new Set([...loArr, ...coArr]));
        };
        (localList || []).forEach(o => { if (o && o.id) map.set(o.id, o); });
        (incomingList || []).forEach(co => {
          if (!co || !co.id) return;
          const lo = map.get(co.id);
          if (!lo) {
            map.set(co.id, co);
          } else {
            const coTs = getTs(co);
            const loTs = getTs(lo);
            const coIsNewer = coTs > loTs;
            const loIsNewer = loTs > coTs;
            const mergedPhotos = (loIsNewer && Array.isArray(lo.photos) && lo.photos.length > 0)
              ? lo.photos.slice()
              : mergePhotoArrays(lo.photos, co.photos, coIsNewer);
            const mergedAfterPhotos = (loIsNewer && Array.isArray(lo.afterPhotos) && lo.afterPhotos.length > 0)
              ? lo.afterPhotos.slice()
              : mergePhotoArrays(lo.afterPhotos, co.afterPhotos, coIsNewer);
            // Never spread older record into newer record, otherwise deleted keys like shelfLocation would resurrect!
            if (coIsNewer) {
              map.set(co.id, { ...co, photos: mergedPhotos, afterPhotos: mergedAfterPhotos });
            } else {
              map.set(co.id, { ...lo, photos: mergedPhotos, afterPhotos: mergedAfterPhotos });
            }
          }
        });
        return Array.from(map.values())
          .filter(o => {
            const delTs = mergedDeleted[o.id];
            return !delTs || getTs(o) > delTs;
          })
          .sort((a, b) => new Date(b.receivedAt || 0) - new Date(a.receivedAt || 0));
      }

      const CLIENT_INSTANCE_ID = 'dev_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
      let _autoCloudPushTimer = null;
      let _autoRtdbPushTimer = null;
      const _savedPendingSync = safeGetStorage(STORAGE_KEY_PENDING_SYNC) || {};
      let _hasPendingCloudPush = Boolean(_savedPendingSync.cloud);
      let _hasPendingRtdbPush = Boolean(_savedPendingSync.rtdb);
      function persistPendingSyncState() {
        try {
          localStorage.setItem(STORAGE_KEY_PENDING_SYNC, JSON.stringify({
            cloud: Boolean(_hasPendingCloudPush),
            rtdb: Boolean(_hasPendingRtdbPush),
            updatedAt: Date.now()
          }));
        } catch (_) {}
      }
      let _lastCloudSyncAt = '';
      let _lastCloudSyncSource = '';
      let _lastCloudSyncError = '';
      let _rtdbEventSource = null;
      let _rtdbReconnectTimer = null;
      let _rtdbReconnectAttempt = 0;
      let _rtdbConnected = false;
      let _rtdbPushInFlight = false;
      let _rtdbPushQueued = false;
      let _rtdbInitialHydrated = false;
      function getUtf8ByteLength(str) {
        try { return new TextEncoder().encode(String(str || '')).length; }
        catch (e) { return String(str || '').length * 3; }
      }

      let _discoveredRtdbPublic = null;
      const DEFAULT_RTDB_CONFIG = {
        url: '',
        room: 'ngoctri_main',
        auth: '',
        enabled: true,
        autoProvision: true
      };

      function normalizeRtdbUrl(raw) {
        let u = String(raw || '').trim();
        if (!u) return '';
        if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
        u = u.replace(/\.json(\?.*)?$/i, '').replace(/\/+$/, '');
        try {
          const parsed = new URL(u);
          return parsed.origin;
        } catch (e) {
          return u;
        }
      }

      function sanitizeRtdbRoom(raw) {
        const s = String(raw || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_');
        return s || DEFAULT_RTDB_CONFIG.room;
      }

      function loadRtdbConfig() {
        const saved = safeGetStorage(STORAGE_KEY_RTDB_CONFIG) || {};
        return {
          url: normalizeRtdbUrl(saved.url || DEFAULT_RTDB_CONFIG.url || ''),
          room: sanitizeRtdbRoom(saved.room || DEFAULT_RTDB_CONFIG.room),
          auth: String(saved.auth || '').trim(),
          enabled: saved.enabled !== false,
          autoProvision: saved.autoProvision !== false
        };
      }

      function saveRtdbConfig(cfg) {
        const clean = {
          url: normalizeRtdbUrl(cfg && cfg.url),
          room: sanitizeRtdbRoom(cfg && cfg.room),
          auth: String((cfg && cfg.auth) || '').trim(),
          enabled: !cfg || cfg.enabled !== false,
          autoProvision: !cfg || cfg.autoProvision !== false
        };
        safeSetStorage(STORAGE_KEY_RTDB_CONFIG, clean);
        _rtdbInitialHydrated = false;
        refreshRtdbStatusUI(clean);
        restartFirebaseRealtimeStream();
        return clean;
      }

      function buildRtdbEndpoint(cfg) {
        const c = cfg || loadRtdbConfig();
        if (!c || !c.url || !c.enabled) return '';
        const base = `${c.url}/giatui_sync/${encodeURIComponent(c.room || 'ngoctri_main')}.json`;
        return c.auth ? `${base}?auth=${encodeURIComponent(c.auth)}` : base;
      }

      function refreshRtdbStatusUI(cfgOverride) {
        const cfg = cfgOverride || loadRtdbConfig();
        const urlEl = document.getElementById('rtdb-url-input');
        const roomEl = document.getElementById('rtdb-room-input');
        const authEl = document.getElementById('rtdb-auth-input');
        const autoProvEl = document.getElementById('rtdb-auto-provision-toggle');
        const pill = document.getElementById('rtdb-status-pill');
        if (urlEl && !urlEl.matches(':focus')) urlEl.value = cfg.url;
        if (roomEl && !roomEl.matches(':focus')) roomEl.value = cfg.room;
        if (authEl && !authEl.matches(':focus')) authEl.value = cfg.auth;
        if (autoProvEl) autoProvEl.checked = cfg.autoProvision !== false;
        if (pill) {
          if (cfg.url && _rtdbConnected) {
            pill.textContent = '⚡ Live <1s';
            pill.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white';
          } else if (cfg.url) {
            pill.textContent = 'Đang kết nối...';
            pill.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-800';
          } else {
            pill.textContent = 'Chưa bật';
            pill.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800';
          }
        }
        updateSyncConnectionStatusUI();
      }

      function unwrapRtdbPayload(rawObj) {
        if (!rawObj || typeof rawObj !== 'object') return null;
        if (typeof rawObj.payloadJson === 'string' && rawObj.payloadJson.trim()) {
          try {
            const inner = JSON.parse(rawObj.payloadJson);
            if (inner && inner.app === 'GiatUiPro') {
              if (rawObj.senderId && !inner.senderId) inner.senderId = rawObj.senderId;
              return inner;
            }
          } catch (e) {}
        }
        return (rawObj.app === 'GiatUiPro') ? rawObj : null;
      }

      function validateRtdbUrlOrError(urlStr) {
        if (!urlStr) return 'Chưa nhập Firebase Database URL.';
        if (/console\.firebase\.google\.com/i.test(urlStr)) {
          return 'Bạn đang dán nhầm link trang quản trị (console.firebase.google.com)! Hãy copy link Database dạng https://...firebasedatabase.app ở tab Data.';
        }
        if (!/(firebasedatabase\.app|firebaseio\.com)/i.test(urlStr)) {
          return 'Link chưa đúng định dạng Firebase Realtime Database (phải có đuôi .firebasedatabase.app hoặc .firebaseio.com).';
        }
        return '';
      }

      async function pullShopSyncFromFirebaseRTDB(silent = true) {
        const cfg = loadRtdbConfig();
        const urlErr = validateRtdbUrlOrError(cfg.url);
        if (urlErr) {
          if (!silent && cfg.url) showToast(urlErr, 'error');
          return false;
        }
        const endpoint = buildRtdbEndpoint(cfg);
        if (!endpoint || !navigator.onLine) return false;
        try {
          const sep = endpoint.includes('?') ? '&' : '?';
          const res = await fetchWithTimeout(`${endpoint}${sep}_t=${Date.now()}`, { cache: 'no-store' }, 8000);
          if (!res.ok) {
            const bodyTxt = await res.text().catch(() => '');
            const errTxt = `Firebase HTTP ${res.status}${bodyTxt ? ' (' + bodyTxt.slice(0, 80) + ')' : ''}`;
            _lastCloudSyncError = res.status === 401 || res.status === 403
              ? 'Firebase chặn quyền đọc/ghi (401/403) — hãy vào tab Rules mở quyền cho giatui_sync rồi bấm Publish'
              : (res.status === 404 ? 'Không tìm thấy Database (404) — kiểm tra lại đúng link .firebasedatabase.app' : errTxt);
            refreshRtdbStatusUI(cfg);
            if (!silent) showToast(_lastCloudSyncError, 'error');
            return false;
          }
          const rawData = await res.json();
          _rtdbInitialHydrated = true;
          const data = unwrapRtdbPayload(rawData);
          if (!data || data.app !== 'GiatUiPro') {
            return false;
          }
          const applied = applyIncomingSyncPayload(data, silent);
          _lastCloudSyncAt = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          _lastCloudSyncSource = 'Firebase Realtime (<1s)';
          _lastCloudSyncError = '';
          refreshRtdbStatusUI(cfg);
          if (!silent) {
            showToast(applied ? `⚡ Đã đồng bộ Realtime (${orders.length} đơn)!` : `⚡ Dữ liệu Realtime đã mới nhất (${orders.length} đơn).`, 'success');
          }
          return applied;
        } catch (e) {
          _lastCloudSyncError = 'Không kết nối được Firebase: ' + (e && e.message ? e.message : 'Lỗi mạng');
          refreshRtdbStatusUI(cfg);
          if (!silent) showToast(_lastCloudSyncError, 'error');
          return false;
        }
      }

      async function pushShopSyncToFirebaseRTDB(silent = true, allowKeepalive = false, versionOverride = '') {
        const cfg = loadRtdbConfig();
        const urlErr = validateRtdbUrlOrError(cfg.url);
        if (urlErr) {
          _lastCloudSyncError = urlErr;
          refreshRtdbStatusUI(cfg);
          if (!silent) showToast(urlErr, 'error');
          return false;
        }
        const endpoint = buildRtdbEndpoint(cfg);
        if (!endpoint || !navigator.onLine) return false;
        if (_rtdbPushInFlight) {
          _rtdbPushQueued = true;
          _hasPendingRtdbPush = true; persistPendingSyncState();
          return false;
        }
        clearTimeout(_autoRtdbPushTimer);
        _rtdbPushInFlight = true;
        _rtdbPushQueued = false;
        try {
          // On first push of a session, pull-merge first so a fresh device never overwrites existing cloud orders
          if (!_rtdbInitialHydrated) {
            await pullShopSyncFromFirebaseRTDB(true).catch(() => {});
            _rtdbInitialHydrated = true;
          }
          const effectiveVer = (versionOverride && String(versionOverride).trim()) || APP_VERSION;
          const payload = buildCompactTransferPayload(true, effectiveVer);
          // Wrap inside safe envelope (payloadJson string) so Firebase RTDB NEVER rejects keys containing '.', '/', '#', '$', '[', ']' (like email keys in deletedAccountEmails) and NEVER strips empty arrays!
          const envelope = {
            app: 'GiatUiPro',
            version: effectiveVer,
            senderId: CLIENT_INSTANCE_ID,
            syncedAt: payload.syncedAt,
            orderCount: Array.isArray(payload.orders) ? payload.orders.length : 0,
            payloadJson: JSON.stringify(payload)
          };
          const bodyStr = JSON.stringify(envelope);
          const fetchOpts = {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: bodyStr
          };
          if (allowKeepalive && getUtf8ByteLength(bodyStr) < 58000) fetchOpts.keepalive = true;
          const res = await fetchWithTimeout(endpoint, fetchOpts, 12000);
          if (!res.ok) {
            const errBody = await res.text().catch(() => '');
            const msg = res.status === 401 || res.status === 403
              ? 'Firebase chặn quyền ghi (401/403) — vào Firebase tab Rules mở read/write cho giatui_sync rồi bấm Publish!'
              : (res.status === 404
                ? 'Không tìm thấy Database (404) — kiểm tra lại đúng link .firebasedatabase.app!'
                : `Firebase PUT HTTP ${res.status}${errBody ? ': ' + errBody.slice(0, 100) : ''}`);
            throw new Error(msg);
          }
          if (!_rtdbPushQueued) { _hasPendingRtdbPush = false; persistPendingSyncState(); }
          _lastCloudSyncAt = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          _lastCloudSyncSource = 'Firebase Realtime (<1s)';
          _lastCloudSyncError = '';
          refreshRtdbStatusUI(cfg);
          if (!silent) showToast(`⚡ Đã đẩy Realtime (<1s) thành công (${orders.length} đơn)!`, 'success');
          return true;
        } catch (err) {
          _lastCloudSyncError = err.message || 'Lỗi đẩy Firebase';
          refreshRtdbStatusUI(cfg);
          if (!silent) showToast('Lỗi đẩy Realtime: ' + err.message, 'error');
          return false;
        } finally {
          _rtdbPushInFlight = false;
          if (_rtdbPushQueued) {
            _rtdbPushQueued = false;
            scheduleAutoRtdbPush(120);
          }
        }
      }

      function stopFirebaseRealtimeStream() {
        if (_rtdbReconnectTimer) { clearTimeout(_rtdbReconnectTimer); _rtdbReconnectTimer = null; }
        if (_rtdbEventSource) {
          try { _rtdbEventSource.close(); } catch (e) {}
          _rtdbEventSource = null;
        }
        _rtdbConnected = false;
      }

      function applyAutoProvisionedRtdbIfLoggedIn(rtdbPub) {
        if (rtdbPub && rtdbPub.url) {
          _discoveredRtdbPublic = {
            url: normalizeRtdbUrl(rtdbPub.url),
            room: sanitizeRtdbRoom(rtdbPub.room || DEFAULT_RTDB_CONFIG.room)
          };
        }
        if (!currentSession || !currentSession.email || !_discoveredRtdbPublic || !_discoveredRtdbPublic.url) return false;
        const cur = loadRtdbConfig();
        if (!cur.url || (cur.url === _discoveredRtdbPublic.url && cur.room !== _discoveredRtdbPublic.room)) {
          saveRtdbConfig({
            url: _discoveredRtdbPublic.url,
            room: _discoveredRtdbPublic.room,
            auth: cur.auth || '',
            enabled: true,
            autoProvision: true
          });
          pullShopSyncFromFirebaseRTDB(true);
          return true;
        }
        return false;
      }

      async function pullPublicRtdbForCustomerTracking() {
        const localCfg = loadRtdbConfig();
        const url = (_discoveredRtdbPublic && _discoveredRtdbPublic.url) || (localCfg && localCfg.url) || '';
        const room = (_discoveredRtdbPublic && _discoveredRtdbPublic.room) || (localCfg && localCfg.room) || DEFAULT_RTDB_CONFIG.room;
        if (!url || !navigator.onLine) return false;
        const endpoint = buildRtdbEndpoint({ url, room, auth: (localCfg && localCfg.auth) || '', enabled: true });
        if (!endpoint) return false;
        try {
          const res = await fetchWithTimeout(`${endpoint}${endpoint.includes('?') ? '&' : '?'}_t=${Date.now()}`, { cache: 'no-store' }, 9000);
          if (!res.ok) return false;
          const raw = await res.json();
          const data = unwrapRtdbPayload(raw);
          if (!data || data.app !== 'GiatUiPro') return false;
          return applyIncomingSyncPayload(data, true);
        } catch (e) {
          return false;
        }
      }

      function startFirebaseRealtimeStream() {
        stopFirebaseRealtimeStream();
        const cfg = loadRtdbConfig();
        const endpoint = buildRtdbEndpoint(cfg);
        if (!currentSession || !currentSession.email || !endpoint || typeof EventSource === 'undefined' || !navigator.onLine) {
          refreshRtdbStatusUI(cfg);
          return;
        }
        try {
          const es = new EventSource(endpoint);
          _rtdbEventSource = es;

          es.onopen = () => {
            _rtdbConnected = true;
            _rtdbReconnectAttempt = 0;
            _lastCloudSyncError = '';
            refreshRtdbStatusUI(cfg);
          };

          const handleIncomingStreamEvent = (ev) => {
            try {
              if (!ev || !ev.data || ev.data === 'null') return;
              const msg = JSON.parse(ev.data);
              const rawNode = msg && msg.path === '/' ? msg.data : msg;
              const payload = unwrapRtdbPayload(rawNode);
              _rtdbConnected = true;
              _rtdbInitialHydrated = true;
              if (!payload || payload.app !== 'GiatUiPro') {
                refreshRtdbStatusUI(cfg);
                return;
              }
              const sender = (rawNode && rawNode.senderId) || payload.senderId;
              if (sender && sender === CLIENT_INSTANCE_ID) {
                refreshRtdbStatusUI(cfg);
                return;
              }
              const applied = applyIncomingSyncPayload(payload, true);
              _lastCloudSyncAt = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
              _lastCloudSyncSource = 'Firebase Realtime (<1s)';
              _lastCloudSyncError = '';
              refreshRtdbStatusUI(cfg);
              if (applied) {
                setHeaderSyncSpinning(true);
                setTimeout(() => setHeaderSyncSpinning(false), 600);
              }
            } catch (e) {}
          };

          es.addEventListener('put', handleIncomingStreamEvent);
          es.addEventListener('patch', () => { pullShopSyncFromFirebaseRTDB(true); });
          es.addEventListener('keep-alive', () => {
            if (!_rtdbConnected) { _rtdbConnected = true; refreshRtdbStatusUI(cfg); }
          });
          es.addEventListener('cancel', () => {
            _rtdbConnected = false;
            _lastCloudSyncError = 'Firebase ngắt luồng (kiểm tra Rules read)';
            refreshRtdbStatusUI(cfg);
          });
          es.addEventListener('auth_revoked', () => {
            _rtdbConnected = false;
            _lastCloudSyncError = 'Mã bảo mật Firebase đã hết hạn';
            refreshRtdbStatusUI(cfg);
          });
          es.onerror = () => {
            _rtdbConnected = false;
            refreshRtdbStatusUI(cfg);
            try { es.close(); } catch (e) {}
            if (_rtdbEventSource === es) _rtdbEventSource = null;
            if (document.visibilityState === 'visible' && navigator.onLine) {
              _rtdbReconnectAttempt = Math.min(_rtdbReconnectAttempt + 1, 5);
              const delay = _rtdbReconnectAttempt <= 1 ? 1500 : (_rtdbReconnectAttempt <= 3 ? 4000 : 10000);
              clearTimeout(_rtdbReconnectTimer);
              _rtdbReconnectTimer = setTimeout(() => {
                if (document.visibilityState === 'visible' && navigator.onLine) startFirebaseRealtimeStream();
              }, delay);
            }
          };
        } catch (e) {
          _rtdbConnected = false;
          refreshRtdbStatusUI(cfg);
        }
      }

      function restartFirebaseRealtimeStream() {
        if (document.visibilityState === 'hidden') return;
        startFirebaseRealtimeStream();
      }

      function scheduleAutoRtdbPush(delayMs = 150) {
        try {
          const cfg = loadRtdbConfig();
          if (!cfg.url || !cfg.enabled) return;
          _hasPendingRtdbPush = true; persistPendingSyncState();
          if (!navigator.onLine) return;
          clearTimeout(_autoRtdbPushTimer);
          _autoRtdbPushTimer = setTimeout(() => {
            pushShopSyncToFirebaseRTDB(true, false).catch(() => {});
          }, delayMs);
        } catch (e) {}
      }

      function scheduleAutoCloudSync(delayMs = 800) {
        try {
          _hasPendingCloudPush = true; persistPendingSyncState();
          const cfg = loadGitHubConfig();
          if (!cfg.token || !cfg.repo || !cfg.autoPush || !navigator.onLine) return;
          clearTimeout(_autoCloudPushTimer);
          _autoCloudPushTimer = setTimeout(() => {
            pushShopSyncToGitHub(true).catch(() => {});
          }, delayMs);
        } catch (e) {}
      }
      function maybeAutoSyncDrive() {
        saveEmergencyBackupSnapshot();
        broadcastLocalChange();
        scheduleAutoRtdbPush(150);
        scheduleAutoCloudSync(800);
      }
      function flushPendingCloudPushOnBackground() {
        try {
          if (_hasPendingRtdbPush && !_rtdbPushInFlight) {
            clearTimeout(_autoRtdbPushTimer);
            pushShopSyncToFirebaseRTDB(true, true).catch(() => {});
          }
          if (!_hasPendingCloudPush || shopSyncPushInFlight) return;
          const cfg = loadGitHubConfig();
          if (!cfg.token || !cfg.repo || !cfg.autoPush || !navigator.onLine) return;
          clearTimeout(_autoCloudPushTimer);
          pushShopSyncToGitHub(true).catch(() => {});
        } catch (e) {}
      }
      function scheduleDebouncedSync() { maybeAutoSyncDrive(); }
      function getCloudApiUrl() { return ''; }
      async function pushDatabaseToDrive() { maybeAutoSyncDrive(); return true; }
      async function pullDatabaseFromDrive() { return true; }

      // IndexedDB OTA Bundle storage
      function openOtaDb() {
        return new Promise((resolve, reject) => {
          const req = indexedDB.open('GiatUiPro_OTA_DB', 2);
          req.onupgradeneeded = ev => {
            const db = ev.target.result;
            if (!db.objectStoreNames.contains('bundles')) db.createObjectStore('bundles', { keyPath: 'id' });
            if (!db.objectStoreNames.contains('version_snapshots')) db.createObjectStore('version_snapshots', { keyPath: 'id' });
          };
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(new Error('Không mở được bộ nhớ cập nhật cục bộ'));
        });
      }

      function buildPortalRtdbEndpoint(node, cfgOverride) {
        const c = cfgOverride || loadRtdbConfig();
        if (!c || !c.url || !c.enabled) return '';
        const base = `${c.url}/giatui_portal/${encodeURIComponent(c.room || 'ngoctri_main')}/${node}.json`;
        return c.auth ? `${base}?auth=${encodeURIComponent(c.auth)}` : base;
      }

      async function publishPortalShellToRTDB(version, htmlContent, filename, targetRole = 'all') {
        const cfg = loadRtdbConfig();
        if (!cfg || !cfg.url || !cfg.enabled || !navigator.onLine) return false;
        const shellUrl = buildPortalRtdbEndpoint('portal_shell', cfg);
        const metaUrl = buildPortalRtdbEndpoint('portal_meta', cfg);
        if (!shellUrl || !metaUrl) return false;
        const updatedAt = new Date().toISOString();
        const shellRes = await fetchWithTimeout(shellUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            version,
            updatedAt,
            filename: filename || 'portal.html',
            targetRole: targetRole || 'all',
            sizeBytes: htmlContent.length,
            htmlContent
          })
        }, 25000);
        if (!shellRes || !shellRes.ok) {
          throw new Error('Firebase RTDB không nhận được portal_shell (HTTP ' + (shellRes ? shellRes.status : 0) + ')');
        }
        const metaRes = await fetchWithTimeout(metaUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            version,
            updatedAt,
            filename: filename || 'portal.html',
            targetRole: targetRole || 'all',
            sizeBytes: htmlContent.length
          })
        }, 10000);
        if (!metaRes || !metaRes.ok) {
          throw new Error('Firebase RTDB không nhận được portal_meta (HTTP ' + (metaRes ? metaRes.status : 0) + ')');
        }
        return { updatedAt, version, targetRole };
      }

      async function captureCurrentPortalHtml() {
        try {
          const cached = await getOtaBundleLocal();
          if (cached && cached.html && cached.html.length > 40000) return cached.html;
        } catch (_) {}
        try {
          if (/^https?:$/i.test(window.location.protocol)) {
            const res = await fetchWithTimeout('./portal.html?t=' + Date.now(), { cache: 'no-store' }, 6000);
            if (res && res.ok) {
              const t = await res.text();
              if (t && t.length > 40000) return t;
            }
          }
        } catch (_) {}
        return '<!DOCTYPE html>\n' + document.documentElement.outerHTML;
      }

      async function savePortalVersionSnapshot(label, htmlOverride, versionOverride) {
        try {
          const html = htmlOverride || (await captureCurrentPortalHtml());
          if (!html || html.length < 20000) return null;
          const db = await openOtaDb();
          const snap = {
            id: 'snap_' + Date.now(),
            version: versionOverride || APP_VERSION,
            label: label || ('Sao lưu trước cập nhật (' + APP_VERSION + ')'),
            savedAt: new Date().toISOString(),
            sizeBytes: html.length,
            html
          };
          await new Promise((resolve, reject) => {
            const tx = db.transaction('version_snapshots', 'readwrite');
            tx.objectStore('version_snapshots').put(snap);
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(new Error('Không lưu được snapshot phiên bản'));
          });
          // Trim to latest 5 snapshots
          const all = await listPortalVersionSnapshots();
          if (all.length > 5) {
            const toDel = all.slice(5);
            const tx2 = db.transaction('version_snapshots', 'readwrite');
            toDel.forEach(item => tx2.objectStore('version_snapshots').delete(item.id));
          }
          await renderPortalVersionSnapshotsUI();
          return snap;
        } catch (e) {
          console.warn('savePortalVersionSnapshot error:', e);
          return null;
        }
      }

      async function listPortalVersionSnapshots() {
        try {
          const db = await openOtaDb();
          return await new Promise((resolve) => {
            const tx = db.transaction('version_snapshots', 'readonly');
            const req = tx.objectStore('version_snapshots').getAll();
            req.onsuccess = () => {
              const arr = Array.isArray(req.result) ? req.result : [];
              arr.sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')));
              resolve(arr);
            };
            req.onerror = () => resolve([]);
          });
        } catch (_) { return []; }
      }

      async function deletePortalVersionSnapshot(snapId) {
        try {
          const db = await openOtaDb();
          await new Promise((resolve) => {
            const tx = db.transaction('version_snapshots', 'readwrite');
            tx.objectStore('version_snapshots').delete(snapId);
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
          });
          await renderPortalVersionSnapshotsUI();
          showToast('Đã xóa bản sao lưu phiên bản.', 'info');
        } catch (_) {}
      }

      async function restorePortalVersionSnapshot(snapId) {
        try {
          const all = await listPortalVersionSnapshots();
          const snap = all.find(s => s.id === snapId);
          if (!snap || !snap.html) {
            showToast('Không tìm thấy dữ liệu bản sao lưu này.', 'error');
            return;
          }
          if (!confirm(`Khôi phục lại phiên bản ${snap.version} (${new Date(snap.savedAt).toLocaleString('vi-VN')})? Dữ liệu đơn hàng & cài đặt được giữ nguyên 100%.`)) {
            return;
          }
          await saveOtaBundleLocal(snap.version, snap.html, 'restored-' + snap.version + '.html', true);
          const targetRole = document.getElementById('ota-target-role-select')?.value || 'all';
          try {
            await publishPortalShellToRTDB(snap.version, snap.html, 'restored-' + snap.version + '.html', targetRole);
          } catch (_) {}
          await clearSwCachesAndUpdate();
          showToast(`Đã khôi phục ${snap.version}! Đang khởi động lại...`, 'success');
          setTimeout(() => {
            window.location.replace(window.location.origin + window.location.pathname + (window.location.search || '') + (window.location.hash || ''));
          }, 400);
        } catch (e) {
          showToast('Lỗi khôi phục phiên bản: ' + e.message, 'error');
        }
      }

      async function renderPortalVersionSnapshotsUI() {
        const listEl = document.getElementById('ota-snapshots-list');
        const cntEl = document.getElementById('ota-snapshots-count');
        const srcPill = document.getElementById('autoloader-source-pill');
        const modeBadge = document.getElementById('dual-pwa-mode-badge');
        if (srcPill) {
          const srcMap = {
            'rtdb-cache-hit': 'RTDB Cache (<30ms)',
            'rtdb-cloud-fresh': 'RTDB Cloud Live',
            'local-cache': 'OTA Cục bộ',
            'hosting-portal': 'Cloudflare Pages',
            'safe-mode-hosting': 'Safe Mode Gốc',
            'offline-cache-fallback': 'Offline Cache'
          };
          srcPill.textContent = srcMap[window.__GIATUI_BOOT_SOURCE__] || 'Auto-Loader v9';
        }
        if (modeBadge) {
          const isAdmMode = Boolean(window.__GIATUI_ADMIN_MODE__ || new URLSearchParams(window.location.search || '').get('mode') === 'admin');
          modeBadge.textContent = isAdmMode ? 'Đang ở App Admin' : 'Đang ở App Chung';
          modeBadge.className = isAdmMode
            ? 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500 text-slate-950'
            : 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700';
        }
        const snaps = await listPortalVersionSnapshots();
        if (cntEl) cntEl.textContent = `${snaps.length} bản`;
        if (!listEl) return;
        if (!snaps.length) {
          listEl.innerHTML = '<div class="text-slate-400 italic py-2 text-center">Chưa có bản sao lưu phiên bản nào.</div>';
          return;
        }
        listEl.innerHTML = snaps.map(s => {
          const kb = Math.round((s.sizeBytes || (s.html ? s.html.length : 0)) / 1024);
          const dt = s.savedAt ? new Date(s.savedAt).toLocaleString('vi-VN') : '';
          return `
            <div class="p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="font-extrabold text-slate-900 truncate">${escapeHtml(s.version || 'v?')} <span class="font-normal text-slate-500">(${kb} KB)</span></div>
                <div class="text-[10px] text-slate-500 truncate">${escapeHtml(s.label || '')} • ${escapeHtml(dt)}</div>
              </div>
              <div class="flex items-center gap-1 shrink-0">
                <button type="button" data-restore-snap="${escapeHtml(s.id)}" class="px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px]">Khôi phục</button>
                <button type="button" data-delete-snap="${escapeHtml(s.id)}" class="px-1.5 py-1 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[10px]">Xóa</button>
              </div>
            </div>
          `;
        }).join('');
        listEl.querySelectorAll('[data-restore-snap]').forEach(btn => {
          btn.addEventListener('click', () => restorePortalVersionSnapshot(btn.getAttribute('data-restore-snap')));
        });
        listEl.querySelectorAll('[data-delete-snap]').forEach(btn => {
          btn.addEventListener('click', () => deletePortalVersionSnapshot(btn.getAttribute('data-delete-snap')));
        });
      }

      async function saveOtaBundleLocal(version, htmlText, filename, forceOverride = false) {
        const db = await openOtaDb();
        return new Promise((resolve, reject) => {
          const tx = db.transaction('bundles', 'readwrite');
          tx.objectStore('bundles').put({
            id: 'active_update',
            version,
            html: htmlText,
            filename: filename || 'index.html',
            forceOverride: Boolean(forceOverride),
            updatedAt: new Date().toISOString()
          });
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(new Error('Lỗi lưu bản cập nhật'));
        });
      }

      async function getOtaBundleLocal() {
        try {
          const db = await openOtaDb();
          return new Promise(resolve => {
            const tx = db.transaction('bundles', 'readonly');
            const req = tx.objectStore('bundles').get('active_update');
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => resolve(null);
          });
        } catch (e) { return null; }
      }

      async function clearOtaBundleLocal() {
        const db = await openOtaDb();
        return new Promise((resolve, reject) => {
          const tx = db.transaction('bundles', 'readwrite');
          tx.objectStore('bundles').delete('active_update');
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(new Error('Lỗi xóa bản cập nhật'));
        });
      }

      // GitHub Auto-Push (Admin 1-click push to ngocduy200199-max/giat-ui-ngoc-tri)
      const DEFAULT_GH_CONFIG = {
        repo: 'ngocduy200199-max/giat-ui-ngoc-tri',
        branch: 'main',
        token: '',
        autoPush: true
      };

      function loadGitHubConfig() {
        const saved = safeGetStorage(STORAGE_KEY_GH_CONFIG) || {};
        return {
          repo: (saved.repo || DEFAULT_GH_CONFIG.repo).trim(),
          branch: (saved.branch || DEFAULT_GH_CONFIG.branch).trim() || 'main',
          token: (saved.token || '').trim(),
          autoPush: saved.autoPush !== false
        };
      }

      function saveGitHubConfig(cfg) {
        safeSetStorage(STORAGE_KEY_GH_CONFIG, {
          repo: (cfg.repo || DEFAULT_GH_CONFIG.repo).trim(),
          branch: (cfg.branch || DEFAULT_GH_CONFIG.branch).trim() || 'main',
          token: (cfg.token || '').trim(),
          autoPush: cfg.autoPush !== false
        });
        refreshGitHubStatusUI();
      }

      function refreshGitHubStatusUI() {
        const cfg = loadGitHubConfig();
        const repoEl = document.getElementById('gh-repo-input');
        const brEl = document.getElementById('gh-branch-input');
        const tokEl = document.getElementById('gh-token-input');
        const autoEl = document.getElementById('gh-auto-push-toggle');
        const pill = document.getElementById('gh-status-pill');
        if (repoEl && !repoEl.matches(':focus')) repoEl.value = cfg.repo;
        if (brEl && !brEl.matches(':focus')) brEl.value = cfg.branch;
        if (tokEl && !tokEl.matches(':focus')) tokEl.value = cfg.token;
        if (autoEl) autoEl.checked = cfg.autoPush;
        if (pill) {
          if (cfg.token) {
            pill.textContent = cfg.autoPush ? 'Tự động đẩy (Sẵn sàng)' : 'Đã gắn Token (Thủ công)';
            pill.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700';
          } else {
            pill.textContent = 'Chưa gắn Token';
            pill.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600';
          }
        }
        updateSyncConnectionStatusUI(cfg);
      }

      function updateSyncConnectionStatusUI(cfgOverride) {
        const cfg = cfgOverride || loadGitHubConfig();
        const rtdb = loadRtdbConfig();
        const hasRtdb = Boolean(rtdb && rtdb.url && rtdb.enabled);
        const hasGh = Boolean(cfg && cfg.token && cfg.repo);
        const isLinked = hasRtdb || hasGh;
        const hdrBtn = document.getElementById('btn-header-sync-now');
        const hdrDot = document.getElementById('header-sync-dot');
        const hdrLbl = document.getElementById('header-sync-label');
        if (hdrBtn && hdrDot) {
          if (hasRtdb && _rtdbConnected) {
            hdrBtn.className = 'px-2.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all';
            hdrDot.className = 'w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0';
            if (hdrLbl) hdrLbl.textContent = 'Live';
            hdrBtn.title = `⚡ Đang kết nối Thời Gian Thực <1 giây (${rtdb.room}) — Bấm để đồng bộ ngay`;
          } else if (isLinked) {
            hdrBtn.className = 'px-2.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all';
            hdrDot.className = 'w-2 h-2 rounded-full bg-emerald-500 shrink-0';
            if (hdrLbl) hdrLbl.textContent = 'Đồng bộ';
            hdrBtn.title = `Đã ghép nối 2 chiều — Bấm để đồng bộ ngay`;
          } else {
            hdrBtn.className = 'px-2.5 py-2 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold flex items-center gap-1.5 shadow-2xs transition-all';
            hdrDot.className = 'w-2 h-2 rounded-full bg-amber-500 shrink-0';
            if (hdrLbl) hdrLbl.textContent = 'Đồng bộ';
            hdrBtn.title = 'Chưa ghép nối 2 chiều — Bấm để tải từ máy chủ hoặc ghép nối';
          }
        }

        const badge = document.getElementById('iphone-sync-conn-badge');
        const statusBox = document.getElementById('iphone-sync-connection-status');
        const qrSec = document.getElementById('iphone-pair-qr-section');
        if (badge) {
          if (hasRtdb && _rtdbConnected) {
            badge.textContent = '⚡ Realtime <1 giây';
            badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white';
          } else if (isLinked) {
            badge.textContent = 'Đã ghép nối 2 chiều';
            badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800';
          } else {
            badge.textContent = 'Chưa ghép nối';
            badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800';
          }
        }
        if (statusBox) {
          const lastSyncTxt = _lastCloudSyncAt ? ` • Gần nhất: <strong>${escapeHtml(_lastCloudSyncAt)}</strong> (${escapeHtml(_lastCloudSyncSource || 'Cloud')})` : '';
          const errTxt = _lastCloudSyncError ? `<div class="mt-1 text-rose-600 font-semibold">Lỗi gần nhất: ${escapeHtml(_lastCloudSyncError)}</div>` : '';
          if (hasRtdb) {
            const liveState = _rtdbConnected ? '⚡ Đang kết nối Realtime (&lt;1 giây)' : '⏳ Đang nối lại luồng Realtime...';
            statusBox.innerHTML = `<span class="text-emerald-800 font-bold">${liveState}</span> • Phòng: <code>${escapeHtml(rtdb.room)}</code>${hasGh ? ' + sao lưu GitHub' : ''} • Hiện có <strong>${orders.length}</strong> đơn${lastSyncTxt}.${errTxt}`;
          } else if (hasGh) {
            statusBox.innerHTML = `<span class="text-emerald-800 font-bold">✅ Đã ghép nối 2 chiều GitHub (5 giây)</span> với <code>${escapeHtml(cfg.repo)}</code> • Hiện có <strong>${orders.length}</strong> đơn${lastSyncTxt}.${errTxt}`;
          } else {
            statusBox.innerHTML = `<span class="text-amber-800 font-bold">⚠️ Máy này chưa ghép nối 2 chiều.</span> Hãy bấm <strong>Quét QR Ghép Nối</strong> hoặc <strong>Dán Mã</strong> từ máy Admin (chỉ làm 1 lần). • Hiện có <strong>${orders.length}</strong> đơn${lastSyncTxt}.${errTxt}`;
          }
        }
        if (qrSec) {
          if (isLinked) {
            qrSec.classList.remove('hidden');
            const qrBox = document.getElementById('iphone-pair-qr-box');
            const pairKey = `${rtdb.url}|${rtdb.room}|${rtdb.auth}|${cfg.token}`;
            if (qrBox && qrBox.dataset.renderedKey !== pairKey) {
              const pairCode = buildPairingCode();
              if (pairCode) {
                renderQRIntoElement(qrBox, pairCode, 160);
                qrBox.dataset.renderedKey = pairKey;
              }
            }
          } else {
            qrSec.classList.add('hidden');
          }
        }
      }

      function utf8ToBase64(str) {
        const bytes = new TextEncoder().encode(str);
        let binary = '';
        const chunkSize = 0x8000;
        for (let i = 0; i < bytes.length; i += chunkSize) {
          binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
        }
        return btoa(binary);
      }

      async function pushSingleFileToGitHub(cfg, filePath, contentText, commitMessage, maxRetries = 2) {
        const apiUrl = `https://api.github.com/repos/${cfg.repo}/contents/${filePath}`;
        const headers = {
          'Authorization': `Bearer ${cfg.token}`,
          'Accept': 'application/vnd.github+json',
          'Content-Type': 'application/json'
        };
        let lastErr = null;
        for (let attempt = 0; attempt <= maxRetries; attempt++) {
          let sha = null;
          try {
            const getRes = await fetchWithTimeout(
              `${apiUrl}?ref=${encodeURIComponent(cfg.branch)}&_t=${Date.now()}`,
              { cache: 'no-store', headers },
              15000
            );
            if (getRes.ok) {
              const getData = await getRes.json();
              if (getData && getData.sha) sha = getData.sha;
            }
          } catch (e) {}

          const payload = {
            message: commitMessage,
            content: utf8ToBase64(contentText),
            branch: cfg.branch
          };
          if (sha) payload.sha = sha;

          const serializedBody = JSON.stringify(payload);
          const putOpts = {
            method: 'PUT',
            cache: 'no-store',
            headers,
            body: serializedBody
          };
          if (getUtf8ByteLength(serializedBody) < 58000) putOpts.keepalive = true;
          try {
            const putRes = await fetchWithTimeout(apiUrl, putOpts, 45000);
            const putData = await putRes.json().catch(() => ({}));
            if (putRes.ok) return putData;
            const err = new Error((putData && putData.message) || `GitHub HTTP ${putRes.status}`);
            err.status = putRes.status;
            lastErr = err;
            // Retry on 409/422 SHA mismatch or 5xx transient errors
            if ((putRes.status === 409 || putRes.status === 422 || putRes.status >= 500) && attempt < maxRetries) {
              await new Promise(r => setTimeout(r, 450 * (attempt + 1)));
              continue;
            }
            throw err;
          } catch (err) {
            lastErr = err;
            if (attempt < maxRetries && (!err.status || err.status === 409 || err.status === 422 || err.status >= 500)) {
              await new Promise(r => setTimeout(r, 450 * (attempt + 1)));
              continue;
            }
            throw err;
          }
        }
        throw lastErr || new Error('Lỗi đẩy file lên GitHub');
      }

      async function pushBundleToGitHub(filesMap, versionLabel) {
        const cfg = loadGitHubConfig();
        if (!cfg.token || !cfg.repo) return { skipped: true };
        const entries = Object.entries(filesMap).sort(([a], [b]) => {
          if (a === 'version.json') return 1;
          if (b === 'version.json') return -1;
          if (a === 'index.html') return -1;
          if (b === 'index.html') return 1;
          return 0;
        });
        const pushed = [];
        for (const [filePath, textContent] of entries) {
          if (!textContent) continue;
          try {
            await pushSingleFileToGitHub(cfg, filePath, textContent, `Auto-update ${versionLabel} (${filePath}) from Admin`);
            pushed.push(filePath);
          } catch (err) {
            // Non-critical files (like shop-sync.json racing with background sync) must NOT block index.html / version.json release
            if (filePath === 'shop-sync.json' || filePath === 'manifest.json') {
              console.warn(`Non-fatal GitHub push skip for ${filePath}:`, err);
              continue;
            }
            throw err;
          }
        }
        return { ok: true, pushed };
      }


      // ============================================================
      // IPHONE PWA SYNC & CLOUD AUTO-UPDATE (v8.5.0)
      // ============================================================
      function buildCompactTransferPayload(forCloud = false, versionOverride = '') {
        // Strip heavy base64 photos while keeping lightweight Cloud URLs (R2/Cloudinary).
        // Sanitize staffAccounts so plaintext PINs are NEVER pushed to shop-sync.json or RTDB!
        const orderSrc = forCloud ? orders : orders.slice(0, 150);
        const lightOrders = stripHeavyBase64PhotosForSync(orderSrc);
        const safeStaffAccounts = sanitizeStaffAccountsForCloud(staffAccounts);
        const payload = {
          app: 'GiatUiPro',
          version: (versionOverride && String(versionOverride).trim()) || APP_VERSION,
          syncedAt: new Date().toISOString(),
          settings,
          staffAccounts: safeStaffAccounts,
          orders: lightOrders,
          wageLogs: forCloud ? wageLogs : wageLogs.slice(0, 200),
          deletedOrderIds,
          deletedWageIds,
          deletedAccountEmails
        };
        const rtdbNow = loadRtdbConfig();
        if (rtdbNow && rtdbNow.url && rtdbNow.enabled && rtdbNow.autoProvision !== false) {
          payload.rtdbPublic = { url: rtdbNow.url, room: rtdbNow.room };
        }
        if (!forCloud) {
          const gh = loadGitHubConfig();
          if (gh && gh.token) {
            payload.ghConfig = { repo: gh.repo, branch: gh.branch, token: gh.token, autoPush: gh.autoPush };
          }
          if (rtdbNow && rtdbNow.url) {
            payload.rtdbConfig = { url: rtdbNow.url, room: rtdbNow.room, auth: rtdbNow.auth, enabled: rtdbNow.enabled, autoProvision: rtdbNow.autoProvision };
          }
        }
        return payload;
      }

      function decodeBase64Utf8(b64) {
        const clean = String(b64 || '').replace(/\s+/g, '');
        const bin = atob(clean);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new TextDecoder().decode(bytes);
      }

      async function fetchShopSyncFromGitHubAPI(cfg) {
        if (!cfg || !cfg.token || !cfg.repo) return null;
        const headers = {
          'Authorization': `Bearer ${cfg.token}`,
          'Accept': 'application/vnd.github+json'
        };
        const apiUrl = `https://api.github.com/repos/${cfg.repo}/contents/shop-sync.json?ref=${encodeURIComponent(cfg.branch)}&_t=${Date.now()}`;
        const res = await fetchWithTimeout(apiUrl, { cache: 'no-store', headers }, 12000);
        if (!res.ok) return null;
        const meta = await res.json();
        if (!meta) return null;
        if (meta.content && meta.encoding !== 'none') {
          try { return JSON.parse(decodeBase64Utf8(meta.content)); } catch (_) {}
        }
        // Fallback for shop-sync.json > 1MB (GitHub Contents API returns empty content + encoding:"none")
        if (meta.sha) {
          try {
            const blobRes = await fetchWithTimeout(
              `https://api.github.com/repos/${cfg.repo}/git/blobs/${encodeURIComponent(meta.sha)}?_t=${Date.now()}`,
              { cache: 'no-store', headers },
              18000
            );
            if (blobRes.ok) {
              const blobMeta = await blobRes.json();
              if (blobMeta && blobMeta.content) return JSON.parse(decodeBase64Utf8(blobMeta.content));
            }
          } catch (_) {}
        }
        if (meta.download_url) {
          try {
            const rawRes = await fetchWithTimeout(`${meta.download_url}${meta.download_url.includes('?') ? '&' : '?'}_t=${Date.now()}`, { cache: 'no-store' }, 15000);
            if (rawRes.ok) return await rawRes.json();
          } catch (_) {}
        }
        return null;
      }

      function applyIncomingSyncPayload(data, silent = false) {
        if (!data || typeof data !== 'object') return false;
        let changed = false;

        // Instant cross-device version sync: if another device is running a newer version, immediately watch & auto-update
        if (data.version && typeof data.version === 'string') {
          const inVer = data.version.trim();
          const vCmp = (typeof window.__giatUiCompareVer === 'function')
            ? window.__giatUiCompareVer(inVer, APP_VERSION)
            : (inVer && inVer !== APP_VERSION ? 1 : 0);
          if (vCmp > 0) {
            startFastRemoteUpdateWatch(inVer);
          }
        }

        if (data.settings && typeof data.settings === 'object') {
          const localRev = Number(settings._rev) || 0;
          const inRev = Number(data.settings._rev) || 0;
          const localTs = Date.parse(settings._updatedAt || 0) || 0;
          const inTs = Date.parse(data.settings._updatedAt || data.syncedAt || 0) || 0;
          const shouldApplySettings = (!isCustomizedShopSettings(settings) && isCustomizedShopSettings(data.settings))
            || (inRev > localRev)
            || (inRev === localRev && inTs > localTs);
          if (shouldApplySettings) {
            const mergedPrices = { ...DEFAULT_SETTINGS.prices, ...(settings.prices || {}), ...(data.settings.prices || {}) };
            const mergedCatalog = normalizeServiceCatalog(data.settings.serviceCatalog || settings.serviceCatalog, mergedPrices);
            const nextSettings = {
              ...DEFAULT_SETTINGS,
              ...settings,
              ...data.settings,
              adminEmail: SUPER_ADMIN_EMAIL,
              googleClientId: (data.settings.googleClientId || settings.googleClientId || '').trim() || DEFAULT_GOOGLE_CLIENT_ID,
              orderIdFormat: { ...DEFAULT_SETTINGS.orderIdFormat, ...(settings.orderIdFormat || {}), ...(data.settings.orderIdFormat || {}) },
              labelTemplates: { ...DEFAULT_SETTINGS.labelTemplates, ...(settings.labelTemplates || {}), ...(data.settings.labelTemplates || {}) },
              prices: { ...mergedPrices, ...buildPricesMapFromCatalog(mergedCatalog) },
              wageRates: { ...DEFAULT_SETTINGS.wageRates, ...(settings.wageRates || {}), ...(data.settings.wageRates || {}) },
              features: { ...DEFAULT_SETTINGS.features, ...(settings.features || {}), ...(data.settings.features || {}) },
              warehouseShelves: Array.isArray(data.settings.warehouseShelves) && data.settings.warehouseShelves.length ? data.settings.warehouseShelves : getWarehouseShelves(),
              photoStorage: normalizePhotoStorageConfig(data.settings.photoStorage || settings.photoStorage),
              serviceCatalog: mergedCatalog
            };
            if (JSON.stringify(nextSettings) !== JSON.stringify(settings)) {
              settings = nextSettings;
              saveSettingsSafe(false);
              changed = true;
            }
          }
        }

        if (data.rtdbPublic && data.rtdbPublic.url) {
          applyAutoProvisionedRtdbIfLoggedIn(data.rtdbPublic);
        }

        if (data.deletedAccountEmails && typeof data.deletedAccountEmails === 'object') {
          deletedAccountEmails = pruneOldDeletedIds({ ...(deletedAccountEmails || {}), ...data.deletedAccountEmails });
          safeSetStorage(STORAGE_KEY_DELETED_ACCOUNTS, deletedAccountEmails);
        }
        const hasIncomingAccounts = Array.isArray(data.staffAccounts) && data.staffAccounts.length > 0;
        const hasDeletedAccounts = deletedAccountEmails && Object.keys(deletedAccountEmails).length > 0;
        if (hasIncomingAccounts || hasDeletedAccounts) {
          const prevAccJson = JSON.stringify(staffAccounts);
          const accMap = new Map(staffAccounts.map(a => [a.email.toLowerCase(), a]));
          (data.staffAccounts || []).forEach(a => {
            if (!a || !a.email) return;
            const k = a.email.toLowerCase();
            const existing = accMap.get(k);
            const inTs = Date.parse(a.updatedAt || a.createdAt || data.syncedAt || 0) || 0;
            const locTs = existing ? (Date.parse(existing.updatedAt || existing.createdAt || 0) || 0) : -1;
            const normalized = normalizeStaffAccountSecurity({ ...a, role: 'receive_only' });
            if (!existing || inTs > locTs || (!silent && inTs >= locTs && JSON.stringify(existing) !== JSON.stringify(normalized))) {
              accMap.set(k, normalized);
            }
          });
          const filteredAccs = stripLegacyDefaultStaff(Array.from(accMap.values())).filter(a => {
            const k = (a.email || '').toLowerCase();
            const delTs = deletedAccountEmails[k];
            const accTs = Date.parse(a.updatedAt || a.createdAt || 0) || 0;
            return !delTs || accTs > delTs;
          }).map(normalizeStaffAccountSecurity);
          if (JSON.stringify(filteredAccs) !== prevAccJson) {
            staffAccounts = filteredAccs;
            safeSetStorage(STORAGE_KEY_ACCOUNTS, staffAccounts);
            changed = true;
          }
          // Real-time auto-revoke: if current logged-in staff account was deleted by Admin, immediately disconnect & log out!
          if (currentSession && currentSession.role !== 'admin' && currentSession.email) {
            const curEmail = currentSession.email.toLowerCase();
            const isDeleted = Boolean(deletedAccountEmails && deletedAccountEmails[curEmail]);
            const activeAcc = staffAccounts.find(a => (a.email || '').toLowerCase() === curEmail);
            if ((isDeleted && !activeAcc) || (activeAcc && activeAcc.active === false)) {
              stopFirebaseRealtimeStream();
              logoutCurrentAccount();
              showToast('Tài khoản nhân viên này đã bị Admin thu hồi quyền truy cập.', 'error');
              return true;
            }
          }
        }

        const hasIncomingOrders = Array.isArray(data.orders) && data.orders.length > 0;
        const hasIncomingDeleted = data.deletedOrderIds && typeof data.deletedOrderIds === 'object' && Object.keys(data.deletedOrderIds).length > 0;
        if (hasIncomingOrders || hasIncomingDeleted) {
          const makeOrderSig = o => `${o.id}|${o.updatedAt || ''}|${o.status || ''}|${o.totalQty || 0}|${o.clothesKg || 0}|${JSON.stringify(o.serviceWeights || {})}|${JSON.stringify(o.items || {})}|${Array.isArray(o.photos) ? o.photos.length : 0}|${Array.isArray(o.afterPhotos) ? o.afterPhotos.length : 0}|${o.customerName || ''}|${o.customerPhone || ''}|${o.dueDate || ''}|${o.duePeriod || ''}|${o.amount || 0}|${o.paid ? 1 : 0}|${o.paymentMethod || 'cash'}|${o.notifiedAt || ''}|${o.note || ''}|${o.shelfLocation ? o.shelfLocation.shelfId + ':' + o.shelfLocation.level : ''}`;
          const prevSig = orders.map(makeOrderSig).join('||');
          const mergedOrders = mergeOrdersList(orders, data.orders || [], data.deletedOrderIds || {});
          const nextSig = mergedOrders.map(makeOrderSig).join('||');
          if (nextSig !== prevSig) {
            orders = mergedOrders;
            safeSetStorage(STORAGE_KEY_ORDERS, orders);
            if (!orders.some(o => o.id === selectedOrderId && o.status !== 'delivered')) {
              selectedOrderId = getFirstActiveOrderId();
            }
            changed = true;
          }
        }

        const hasIncomingWages = Array.isArray(data.wageLogs) && data.wageLogs.length > 0;
        const hasIncomingDelWages = data.deletedWageIds && typeof data.deletedWageIds === 'object' && Object.keys(data.deletedWageIds).length > 0;
        if (hasIncomingWages || hasIncomingDelWages) {
          const prevWIds = wageLogs.map(w => w.id).join(',');
          const mergedWages = mergeWageLogsList(wageLogs, data.wageLogs || [], data.deletedWageIds || {});
          const nextWIds = mergedWages.map(w => w.id).join(',');
          if (nextWIds !== prevWIds) {
            wageLogs = mergedWages;
            safeSetStorage(STORAGE_KEY_WAGES, wageLogs);
            changed = true;
          }
        }

        if (changed) {
          saveEmergencyBackupSnapshot();
          applyShopBranding();
          applyFeatureFlags();
          updateActiveBadges();
          populateCustomerDatalist();
          // Avoid wiping unsaved typing in Settings forms during silent background sync
          const activeEl = document.activeElement;
          const isEditingForm = Boolean(silent && activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT'));
          if (currentTab === 'deliver') renderDeliverTab();
          else if (currentTab === 'warehouse') switchWarehouseHubTab(currentWarehouseHubTab);
          else if (currentTab === 'settings' && !isEditingForm) renderSettingsTab();
          else if (currentTab === 'receive') { renderRecentReceived(); updateLiveLabelPreview(); }
          else if (currentTab === 'my-wages') renderMyWagesTab();
          const b = document.getElementById('iphone-empty-sync-banner');
          if (b) b.classList.add('hidden');
        }
        return changed;
      }

      function buildPairingCode() {
        const cfg = loadGitHubConfig();
        const rtdb = loadRtdbConfig();
        const hasGh = Boolean(cfg && cfg.token && cfg.repo);
        const hasRtdb = Boolean(rtdb && rtdb.url && rtdb.enabled);
        if (!hasGh && !hasRtdb) return '';
        const pairObj = { app: 'GiatUiProPair' };
        if (hasRtdb) {
          pairObj.rtdbUrl = rtdb.url;
          pairObj.rtdbRoom = rtdb.room;
          if (rtdb.auth) pairObj.rtdbAuth = rtdb.auth;
        }
        if (hasGh) {
          pairObj.repo = cfg.repo;
          pairObj.branch = cfg.branch || 'main';
          pairObj.token = cfg.token;
        }
        return 'GIATUI-PAIR:' + utf8ToBase64(JSON.stringify(pairObj));
      }

      let shopSyncPushInFlight = false;
      let _ghPushQueued = false;
      async function pushShopSyncToGitHub(silent = false) {
        if (shopSyncPushInFlight) {
          _ghPushQueued = true;
          _hasPendingCloudPush = true; persistPendingSyncState();
          return false;
        }
        const cfg = loadGitHubConfig();
        if (!cfg.token || !cfg.repo) {
          if (!silent) showToast('Máy này chưa ghép nối Token ghi máy chủ. Hãy bấm "Quét QR Ghép Nối" hoặc dán mã từ máy Admin!', 'info');
          return false;
        }
        clearTimeout(_autoCloudPushTimer);
        shopSyncPushInFlight = true;
        _ghPushQueued = false;
        setHeaderSyncSpinning(true);
        try {
          if (!silent) showToast('Đang gộp dữ liệu máy chủ & đẩy lên GitHub...', 'info');
          const attemptMergeAndPush = async () => {
            try {
              const remoteData = await fetchShopSyncFromGitHubAPI(cfg);
              if (remoteData && remoteData.app === 'GiatUiPro') {
                applyIncomingSyncPayload(remoteData, true);
              }
            } catch (e) {}
            const payload = buildCompactTransferPayload(true);
            await pushSingleFileToGitHub(cfg, 'shop-sync.json', JSON.stringify(payload), `Sync shop config & data (${APP_VERSION})`);
          };
          try {
            await attemptMergeAndPush();
          } catch (err) {
            if (err && (err.status === 409 || err.status === 422 || /sha/i.test(err.message || ''))) {
              await attemptMergeAndPush();
            } else {
              throw err;
            }
          }
          if (!_ghPushQueued) { _hasPendingCloudPush = false; persistPendingSyncState(); }
          _lastCloudSyncAt = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          _lastCloudSyncSource = 'Đẩy 2 chiều GitHub';
          _lastCloudSyncError = '';
          updateSyncConnectionStatusUI(cfg);
          if (!silent) showToast(`Đã đồng bộ 2 chiều xong (${orders.length} đơn hàng)!`, 'success');
          return true;
        } catch (err) {
          _lastCloudSyncError = err.message || 'Lỗi đẩy dữ liệu';
          updateSyncConnectionStatusUI(cfg);
          if (!silent) showToast('Lỗi đẩy dữ liệu máy chủ: ' + err.message, 'error');
          return false;
        } finally {
          shopSyncPushInFlight = false;
          setHeaderSyncSpinning(false);
          if (_ghPushQueued) {
            _ghPushQueued = false;
            scheduleAutoCloudSync(400);
          }
        }
      }


      let versionCheckInFlight = false;
      let _fastUpdateWatchTimer = null;
      let _fastUpdateWatchTarget = '';
      let _fastUpdateWatchTries = 0;
      let _versionBroadcastChannel = null;

      function compareAppVer(a, b) {
        if (typeof window.__giatUiCompareVer === 'function') {
          return window.__giatUiCompareVer(a, b);
        }
        const pa = String(a || '0').replace(/^[^0-9]*/, '').split('.').map(n => parseInt(n, 10) || 0);
        const pb = String(b || '0').replace(/^[^0-9]*/, '').split('.').map(n => parseInt(n, 10) || 0);
        const len = Math.max(pa.length, pb.length);
        for (let i = 0; i < len; i++) {
          const da = pa[i] || 0, db = pb[i] || 0;
          if (da !== db) return da > db ? 1 : -1;
        }
        return 0;
      }

      let _pendingSafeUpdateAction = null;
      const RELOAD_CB_KEY = 'giatui_reload_cb_v8';

      function isUserActivelyEditingForm() {
        try {
          const inpName = (document.getElementById('inp-name')?.value || '').trim();
          const inpPhone = (document.getElementById('inp-phone')?.value || '').trim();
          const inpNote = (document.getElementById('inp-note')?.value || '').trim();
          if (inpName || inpPhone || inpNote || (Array.isArray(pendingPhotos) && pendingPhotos.length > 0)) return true;
          const busyModals = ['modal-print-labels', 'modal-extra-labels', 'modal-order-quick-info', 'modal-scanner', 'modal-admin-login', 'modal-confirm'];
          for (const mid of busyModals) {
            const el = document.getElementById(mid);
            if (el && !el.classList.contains('hidden')) return true;
          }
          const activeEl = document.activeElement;
          if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT') && activeEl.id !== 'recent-received-search') {
            return true;
          }
        } catch (_) {}
        return false;
      }

      function canAutoReloadSafely() {
        try {
          const raw = sessionStorage.getItem(RELOAD_CB_KEY);
          const rec = raw ? JSON.parse(raw) : { count: 0, firstAt: 0 };
          const now = Date.now();
          if (!rec.firstAt || (now - rec.firstAt) > 90000) {
            sessionStorage.setItem(RELOAD_CB_KEY, JSON.stringify({ count: 1, firstAt: now }));
            return true;
          }
          if ((rec.count || 0) >= 2) return false; // Circuit breaker tripped -> avoid infinite reload loop
          sessionStorage.setItem(RELOAD_CB_KEY, JSON.stringify({ count: (rec.count || 0) + 1, firstAt: rec.firstAt }));
          return true;
        } catch (_) {
          return true;
        }
      }

      function showSafeUpdateBanner(newVer, actionFn, reasonText) {
        _pendingSafeUpdateAction = actionFn;
        const banner = document.getElementById('safe-update-banner');
        const titleEl = document.getElementById('safe-update-banner-title');
        const descEl = document.getElementById('safe-update-banner-desc');
        if (titleEl) titleEl.textContent = newVer ? `Đã có phiên bản mới ${newVer}` : 'Đã có phiên bản phần mềm mới';
        if (descEl) descEl.textContent = reasonText || 'Hoàn tất thao tác hiện tại rồi bấm Cập nhật để nạp bản mới an toàn.';
        if (banner) banner.classList.remove('hidden');
      }

      function requestSafeAppReload(newVer, doReloadFn, forceImmediate = false) {
        if (!forceImmediate && (isUserActivelyEditingForm() || !canAutoReloadSafely())) {
          const reason = isUserActivelyEditingForm()
            ? 'Bạn đang thao tác nhập đơn/mở hộp thoại — lưu xong rồi bấm Cập nhật nhé.'
            : 'Bấm Cập nhật để tải lại bản mới (đã tạm dừng tự tải lại để tránh lặp trang).';
          showSafeUpdateBanner(newVer, doReloadFn, reason);
          return false;
        }
        doReloadFn();
        return true;
      }

      function notifyOtherTabsVersionUpdated(newVer) {
        try {
          if (typeof BroadcastChannel !== 'undefined') {
            if (!_versionBroadcastChannel) _versionBroadcastChannel = new BroadcastChannel('giatui_version_sync');
            _versionBroadcastChannel.postMessage({ type: 'version_updated', version: newVer, at: Date.now() });
          }
        } catch (e) {}
        try {
          localStorage.setItem('giatui_version_signal_v8', JSON.stringify({ version: newVer, at: Date.now() }));
        } catch (e) {}
      }

      let _lastPublicGhVerApiAt = 0;
      let _lastPublicGhSyncApiAt = 0;
      let _ghPublicRateLimitedUntil = 0;

      function canCallPublicGitHubApi(lastAt, forceNow = false) {
        const now = Date.now();
        if (now < _ghPublicRateLimitedUntil) return false;
        if (forceNow) return true;
        return (now - lastAt) >= 120000;
      }

      async function fetchLatestRemoteVersionInfo(forceGhApi = false) {
        const now = Date.now();
        const cfg = loadGitHubConfig();
        const repo = (cfg && cfg.repo) || DEFAULT_GH_CONFIG.repo;
        const branch = (cfg && cfg.branch) || DEFAULT_GH_CONFIG.branch || 'main';
        const candidates = [];

        const tryOrigin = async () => {
          try {
            const res = await fetchWithTimeout(`./version.json?t=${now}`, { cache: 'no-store' }, 8000);
            if (!res || !res.ok) return null;
            const ct = (res.headers.get('content-type') || '').toLowerCase();
            if (ct && !ct.includes('json') && !ct.includes('text/plain')) return null;
            const info = await res.json();
            const ver = info && info.version ? String(info.version).trim() : '';
            return ver ? { version: ver, source: 'origin' } : null;
          } catch (e) { return null; }
        };

        const tryGitHubApi = async () => {
          const hasToken = Boolean(cfg && cfg.token);
          if (!hasToken && !canCallPublicGitHubApi(_lastPublicGhVerApiAt, forceGhApi)) return null;
          if (!hasToken) _lastPublicGhVerApiAt = now;
          try {
            const headers = { 'Accept': 'application/vnd.github+json' };
            if (hasToken) headers['Authorization'] = `Bearer ${cfg.token}`;
            const apiUrl = `https://api.github.com/repos/${repo}/contents/version.json?ref=${encodeURIComponent(branch)}&_t=${now}`;
            const res = await fetchWithTimeout(apiUrl, { cache: 'no-store', headers }, 8000);
            if (res && (res.status === 403 || res.status === 429) && !hasToken) {
              _ghPublicRateLimitedUntil = Date.now() + 600000;
              return null;
            }
            if (!res || !res.ok) return null;
            const meta = await res.json();
            if (!meta || !meta.content) return null;
            const info = JSON.parse(decodeBase64Utf8(meta.content));
            const ver = info && info.version ? String(info.version).trim() : '';
            return ver ? { version: ver, source: 'github-api' } : null;
          } catch (e) { return null; }
        };

        const tryGitHubRaw = async () => {
          try {
            const rawUrl = `https://raw.githubusercontent.com/${repo}/${encodeURIComponent(branch)}/version.json?_t=${now}`;
            const res = await fetchWithTimeout(rawUrl, { cache: 'no-store' }, 8000);
            if (!res || !res.ok) return null;
            const info = await res.json();
            const ver = info && info.version ? String(info.version).trim() : '';
            return ver ? { version: ver, source: 'github-raw' } : null;
          } catch (e) { return null; }
        };

        const results = await Promise.all([tryOrigin(), tryGitHubApi(), tryGitHubRaw()]);
        results.forEach(r => { if (r && r.version) candidates.push(r); });
        if (!candidates.length) return null;
        candidates.sort((a, b) => compareAppVer(b.version, a.version));
        return candidates[0];
      }

      async function fetchVerifiedRemoteIndexHtml(targetVer) {
        const now = Date.now();
        const cfg = loadGitHubConfig();
        const repo = (cfg && cfg.repo) || DEFAULT_GH_CONFIG.repo;
        const branch = (cfg && cfg.branch) || DEFAULT_GH_CONFIG.branch || 'main';
        const baseUrl = window.location.origin + window.location.pathname;

        const validateHtml = (txt, source) => {
          if (!txt || txt.length < 50000 || !/<html/i.test(txt) || !/<\/html>/i.test(txt)) return null;
          const vm = txt.match(/const APP_VERSION\s*=\s*'([^']+)'/);
          const fetchedVer = vm ? vm[1].trim() : '';
          if (!fetchedVer) return null;
          if (compareAppVer(fetchedVer, APP_VERSION) > 0) {
            return { html: txt, version: fetchedVer, source };
          }
          return null;
        };

        // 1. Try current origin (Cloudflare Pages) first
        try {
          const htmlRes = await fetchWithTimeout(`${baseUrl}?v=${encodeURIComponent(targetVer)}&t=${now}`, { cache: 'no-store' }, 12000);
          if (htmlRes && htmlRes.ok) {
            const ok = validateHtml(await htmlRes.text(), 'origin');
            if (ok && compareAppVer(ok.version, targetVer) >= 0) return ok;
          }
        } catch (e) {}

        // 2. Fallback to GitHub API (0-second delay even while Cloudflare Pages is still building!)
        try {
          const headers = { 'Accept': 'application/vnd.github.raw+json' };
          if (cfg && cfg.token) headers['Authorization'] = `Bearer ${cfg.token}`;
          const apiUrl = `https://api.github.com/repos/${repo}/contents/index.html?ref=${encodeURIComponent(branch)}&_t=${now}`;
          const ghRes = await fetchWithTimeout(apiUrl, { cache: 'no-store', headers }, 15000);
          if (ghRes && ghRes.ok) {
            const ok = validateHtml(await ghRes.text(), 'github-api');
            if (ok) return ok;
          }
        } catch (e) {}

        // 3. Fallback to raw.githubusercontent.com
        try {
          const rawUrl = `https://raw.githubusercontent.com/${repo}/${encodeURIComponent(branch)}/index.html?_t=${now}`;
          const rawRes = await fetchWithTimeout(rawUrl, { cache: 'no-store' }, 15000);
          if (rawRes && rawRes.ok) {
            const ok = validateHtml(await rawRes.text(), 'github-raw');
            if (ok) return ok;
          }
        } catch (e) {}

        return null;
      }

      async function clearSwCachesAndUpdate() {
        try {
          if ('caches' in window) {
            const keys = await caches.keys();
            await Promise.all(keys.map(k => caches.delete(k)));
          }
          if ('serviceWorker' in navigator) {
            const regs = await navigator.serviceWorker.getRegistrations();
            for (const r of regs) {
              await r.update().catch(() => {});
              if (r.waiting) r.waiting.postMessage({ type: 'SKIP_WAITING' });
            }
          }
        } catch (e) {}
      }

      function startFastRemoteUpdateWatch(targetVer) {
        if (!targetVer || !/^https?:$/i.test(window.location.protocol)) return;
        if (compareAppVer(targetVer, APP_VERSION) <= 0) return;
        if (_fastUpdateWatchTimer && _fastUpdateWatchTarget === targetVer) return;
        if (_fastUpdateWatchTimer) { clearInterval(_fastUpdateWatchTimer); _fastUpdateWatchTimer = null; }
        _fastUpdateWatchTarget = targetVer;
        _fastUpdateWatchTries = 0;
        checkRemoteVersionAndAutoUpdate(false, targetVer);
        _fastUpdateWatchTimer = setInterval(() => {
          _fastUpdateWatchTries++;
          if (_fastUpdateWatchTries > 30) {
            clearInterval(_fastUpdateWatchTimer);
            _fastUpdateWatchTimer = null;
            return;
          }
          if (navigator.onLine) checkRemoteVersionAndAutoUpdate(false, targetVer);
        }, 5000);
      }

      async function checkRemoteVersionAndAutoUpdate(manual = false, hintVersion = '') {
        if (versionCheckInFlight || !/^https?:$/i.test(window.location.protocol)) {
          if (manual && !/^https?:$/i.test(window.location.protocol)) {
            showToast('Chức năng tự cập nhật chỉ chạy khi mở trên web (Cloudflare Pages).', 'info');
          }
          return false;
        }
        versionCheckInFlight = true;
        try {
          if (vaultHydrationPromise) { try { await vaultHydrationPromise; } catch (e) {} }
          const remoteInfo = await fetchLatestRemoteVersionInfo(manual || Boolean(hintVersion));
          let remoteVer = remoteInfo ? remoteInfo.version : '';
          if (hintVersion && compareAppVer(hintVersion, remoteVer) > 0) {
            remoteVer = String(hintVersion).trim();
          }
          if (!remoteVer) {
            if (manual) showToast('Không kiểm tra được phiên bản từ máy chủ.', 'error');
            return false;
          }
          if (compareAppVer(remoteVer, APP_VERSION) > 0) {
            // Time-windowed cooldown (resets after 2 minutes) so a transient CDN/network hiccup never permanently traps a device
            const guardKey = 'giatui_auto_upgraded_meta_' + remoteVer;
            let meta = { tries: 0, lastAt: 0 };
            try { meta = JSON.parse(sessionStorage.getItem(guardKey) || '{}') || meta; } catch (e) {}
            const now = Date.now();
            if ((now - (meta.lastAt || 0)) > 120000) meta.tries = 0;
            if (!manual && (meta.tries >= 3 || (now - (meta.lastAt || 0)) < 10000)) return false;

            const fetched = await fetchVerifiedRemoteIndexHtml(remoteVer);
            if (!fetched) {
              if (!manual) {
                startFastRemoteUpdateWatch(remoteVer);
                return false;
              }
              showToast(`Phát hiện bản mới ${remoteVer} nhưng máy chủ đang hoàn tất đồng bộ — thử lại sau 10 giây nhé!`, 'info');
              startFastRemoteUpdateWatch(remoteVer);
              return false;
            }

            const finalVer = fetched.version || remoteVer;
            try { sessionStorage.setItem(guardKey, JSON.stringify({ tries: (meta.tries || 0) + 1, lastAt: now })); } catch (e) {}
            if (_fastUpdateWatchTimer) { clearInterval(_fastUpdateWatchTimer); _fastUpdateWatchTimer = null; }
            showToast(`Phát hiện bản mới ${finalVer} — đang bảo toàn dữ liệu & tự động cập nhật...`, 'info');
            saveSettingsSafe(false);
            await flushAllDataToVaultIDB();
            try {
              await saveOtaBundleLocal(finalVer, fetched.html, `auto-${finalVer}-${fetched.source}.html`);
            } catch (e) {}
            await clearSwCachesAndUpdate();
            notifyOtherTabsVersionUpdated(finalVer);
            const baseUrl = window.location.origin + window.location.pathname;
            const targetUrl = `${baseUrl}?v=${encodeURIComponent(finalVer)}&t=${Date.now()}${window.location.hash || ''}`;
            requestSafeAppReload(finalVer, () => window.location.replace(targetUrl), Boolean(manual));
            return true;
          }
          if (manual) {
            showToast(`Thiết bị đang dùng bản mới nhất (${APP_VERSION}).`, 'success');
          }
          return false;
        } catch (e) {
          if (manual) showToast('Lỗi kiểm tra bản mới: ' + (e && e.message ? e.message : 'mất mạng'), 'error');
          return false;
        } finally {
          versionCheckInFlight = false;
        }
      }

      function setHeaderSyncSpinning(spinning) {
        const ic = document.getElementById('header-sync-icon');
        if (ic) ic.classList.toggle('animate-spin', Boolean(spinning));
      }

      async function fetchJsonSafely(url, timeoutMs = 10000, headers = null) {
        try {
          const opts = { cache: 'no-store' };
          if (headers) opts.headers = headers;
          const res = await fetchWithTimeout(url, opts, timeoutMs);
          if (!res.ok) return null;
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          if (ct.includes('text/html')) return null;
          const d = await res.json();
          return (d && d.app === 'GiatUiPro') ? d : null;
        } catch (e) { return null; }
      }

      async function fetchPublicGitHubApiShopSync(repo, branch, forceNow = false) {
        if (!canCallPublicGitHubApi(_lastPublicGhSyncApiAt, forceNow)) return null;
        _lastPublicGhSyncApiAt = Date.now();
        try {
          const apiUrl = `https://api.github.com/repos/${repo}/contents/shop-sync.json?ref=${encodeURIComponent(branch || 'main')}&_t=${Date.now()}`;
          const res = await fetchWithTimeout(apiUrl, {
            cache: 'no-store',
            headers: { 'Accept': 'application/vnd.github+json' }
          }, 9000);
          if (res && (res.status === 403 || res.status === 429)) {
            _ghPublicRateLimitedUntil = Date.now() + 600000;
            return null;
          }
          if (!res.ok) return null;
          const meta = await res.json();
          if (!meta) return null;
          let parsed = null;
          if (meta.content && meta.encoding !== 'none') {
            try { parsed = JSON.parse(decodeBase64Utf8(meta.content)); } catch (_) {}
          }
          if (!parsed && meta.download_url) {
            const dlRes = await fetchWithTimeout(`${meta.download_url}${meta.download_url.includes('?') ? '&' : '?'}_t=${Date.now()}`, { cache: 'no-store' }, 12000);
            if (dlRes.ok) parsed = await dlRes.json().catch(() => null);
          }
          return (parsed && parsed.app === 'GiatUiPro') ? parsed : null;
        } catch (e) { return null; }
      }

      let shopSyncPullInFlight = false;
      async function pullCloudShopSyncIfNewer(silent = true) {
        if (shopSyncPullInFlight || !/^https?:$/i.test(window.location.protocol)) return false;
        shopSyncPullInFlight = true;
        setHeaderSyncSpinning(true);
        try {
          if (vaultHydrationPromise) { try { await vaultHydrationPromise; } catch (e) {} }
          let data = null;
          let srcLabel = 'Cloud';
          const ghCfg = loadGitHubConfig();
          const repo = ghCfg.repo || DEFAULT_GH_CONFIG.repo;
          const branch = ghCfg.branch || DEFAULT_GH_CONFIG.branch || 'main';
          // 1. If GitHub Token is configured on this device, read directly from GitHub API (0s CDN delay, works for private repos too!)
          if (ghCfg.token && repo) {
            try {
              data = await fetchShopSyncFromGitHubAPI({ ...ghCfg, repo, branch });
              if (data) srcLabel = 'GitHub API (0s)';
            } catch (e) {}
          }
          // 2. Otherwise race Public GitHub API (0s delay) + GitHub Raw + Pages ./shop-sync.json, picking whichever has newest syncedAt!
          if (!data) {
            const rawUrl = `https://raw.githubusercontent.com/${repo}/${encodeURIComponent(branch)}/shop-sync.json?t=${Date.now()}`;
            const [pubApiData, localHostData, rawGhData] = await Promise.all([
              fetchPublicGitHubApiShopSync(repo, branch, !silent),
              fetchJsonSafely(`./shop-sync.json?t=${Date.now()}`, 9000),
              fetchJsonSafely(rawUrl, 9000)
            ]);
            const candidates = [
              pubApiData ? { d: pubApiData, src: 'GitHub API công khai (0s)' } : null,
              rawGhData ? { d: rawGhData, src: 'GitHub Raw' } : null,
              localHostData ? { d: localHostData, src: 'Pages CDN' } : null
            ].filter(Boolean);
            if (candidates.length) {
              candidates.sort((a, b) => (Date.parse(b.d.syncedAt || 0) || 0) - (Date.parse(a.d.syncedAt || 0) || 0));
              data = candidates[0].d;
              srcLabel = candidates[0].src;
            }
          }
          if (!data || data.app !== 'GiatUiPro') {
            _lastCloudSyncError = 'Chưa tải được shop-sync.json (repo riêng tư hoặc chưa đẩy từ Admin)';
            updateSyncConnectionStatusUI(ghCfg);
            if (!silent) showToast('Chưa tải được dữ liệu từ máy chủ — hãy bấm "Quét QR Ghép Nối" từ máy Admin (hoặc Đẩy lên máy chủ từ Admin).', 'info');
            return false;
          }
          const applied = applyIncomingSyncPayload(data, silent);
          _lastCloudSyncAt = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
          _lastCloudSyncSource = srcLabel;
          _lastCloudSyncError = '';
          updateSyncConnectionStatusUI(ghCfg);
          if (!silent) {
            const pairHint = !ghCfg.token ? ' (Lưu ý: iPhone chưa ghép nối Token nên chưa tự đẩy đơn lên PC)' : '';
            showToast((applied ? `Đã tải & gộp dữ liệu mới nhất (${orders.length} đơn)!` : `Dữ liệu trên máy đã mới nhất (${orders.length} đơn).`) + pairHint, applied ? 'success' : 'info');
          }
          return applied;
        } catch (e) {
          _lastCloudSyncError = (e && e.message) || 'Lỗi kết nối máy chủ';
          updateSyncConnectionStatusUI();
          if (!silent) showToast('Không thể kết nối máy chủ để tải dữ liệu.', 'error');
          return false;
        } finally {
          shopSyncPullInFlight = false;
          setHeaderSyncSpinning(false);
        }
      }

      function extractBase64PayloadAfterPrefix(rawStr, prefixRegex) {
        const idx = rawStr.search(prefixRegex);
        let candidate = idx >= 0 ? rawStr.slice(idx).replace(prefixRegex, '').trim() : rawStr.trim();
        const b64Lines = [];
        for (const line of candidate.split(/[\r\n]+/)) {
          const t = line.trim();
          if (!t) { if (b64Lines.length) break; else continue; }
          if (/^[A-Za-z0-9+/=]+$/.test(t)) b64Lines.push(t);
          else break;
        }
        return b64Lines.join('');
      }

      async function decodeAndApplyIphoneSyncCode(raw) {
        const rawStr = String(raw || '').trim();
        if (!rawStr) { showToast('Mã ghép nối / chuyển dữ liệu đang trống.', 'error'); return false; }

        // A. Short Pairing Code: GIATUI-PAIR:<b64> or #pair=<b64>
        const isPair = /GIATUI-PAIR:|#pair=/i.test(rawStr);
        if (isPair) {
          const b64 = extractBase64PayloadAfterPrefix(rawStr, /(?:GIATUI-PAIR:|#pair=)\s*/i);
          if (!b64) { showToast('Mã ghép nối đang trống.', 'error'); return false; }
          try {
            const pairData = JSON.parse(decodeBase64Utf8(b64));
            if (!pairData || pairData.app !== 'GiatUiProPair' || (!pairData.token && !pairData.rtdbUrl)) throw new Error('Mã ghép nối không hợp lệ');
            if (pairData.rtdbUrl) {
              saveRtdbConfig({
                url: pairData.rtdbUrl,
                room: pairData.rtdbRoom || DEFAULT_RTDB_CONFIG.room,
                auth: pairData.rtdbAuth || '',
                enabled: true
              });
            }
            if (pairData.token) {
              saveGitHubConfig({
                repo: pairData.repo || DEFAULT_GH_CONFIG.repo,
                branch: pairData.branch || 'main',
                token: pairData.token,
                autoPush: true
              });
            }
            await flushAllDataToVaultIDB().catch(() => {});
            const box = document.getElementById('iphone-sync-paste-box');
            if (box) box.classList.add('hidden');
            const modal = document.getElementById('modal-install-app');
            if (modal) modal.classList.add('hidden');
            showToast(pairData.rtdbUrl ? '⚡ Đã ghép nối Realtime (<1 giây)! Đang tải dữ liệu...' : 'Đã ghép nối 2 chiều thành công! Đang tải dữ liệu...', 'info');
            if (pairData.rtdbUrl) await pullShopSyncFromFirebaseRTDB(false);
            if (pairData.token) await pullCloudShopSyncIfNewer(true);
            return true;
          } catch (err) {
            showToast('Mã ghép nối không đúng định dạng.', 'error');
            return false;
          }
        }

        // B. Full Offline Transfer Code: GIATUI-SYNC:<b64>
        const b64 = extractBase64PayloadAfterPrefix(rawStr, /GIATUI-SYNC:\s*/i);
        if (!b64) { showToast('Mã chuyển dữ liệu đang trống.', 'error'); return false; }
        try {
          const jsonStr = decodeBase64Utf8(b64);
          const data = JSON.parse(jsonStr);
          if (!data || data.app !== 'GiatUiPro') throw new Error('Mã không hợp lệ');
          if (data.ghConfig && data.ghConfig.token) {
            saveGitHubConfig(data.ghConfig);
          }
          if (data.rtdbConfig && data.rtdbConfig.url) {
            saveRtdbConfig(data.rtdbConfig);
          }
          applyIncomingSyncPayload(data, false);
          flushAllDataToVaultIDB().catch(() => {});
          const ghNote = (data.ghConfig && data.ghConfig.token) ? ' Đã kích hoạt tự đồng bộ 2 chiều!' : '';
          showToast('Đã chuyển xong toàn bộ thông tin tiệm, kệ kho & đơn hàng sang App iPhone!' + ghNote, 'success');
          const box = document.getElementById('iphone-sync-paste-box');
          if (box) box.classList.add('hidden');
          const modal = document.getElementById('modal-install-app');
          if (modal) modal.classList.add('hidden');
          return true;
        } catch (err) {
          showToast('Mã chuyển không đúng định dạng — hãy dùng "Chép Mã Ghép Nối Ngắn" hoặc quét QR từ máy Admin.', 'error');
          return false;
        }
      }

      async function testGitHubConnection() {
        const cfg = loadGitHubConfig();
        if (!cfg.token) { showToast('Vui lòng dán GitHub Token rồi bấm Lưu trước.', 'error'); return; }
        try {
          const res = await fetchWithTimeout(`https://api.github.com/repos/${cfg.repo}`, {
            headers: { 'Authorization': `Bearer ${cfg.token}`, 'Accept': 'application/vnd.github+json' }
          }, 10000);
          const d = await res.json();
          if (res.ok && d && d.full_name) {
            if (d.permissions && d.permissions.push) {
              showToast(`Kết nối GitHub thành công (${d.full_name}) — Sẵn sàng tự động đẩy!`, 'success');
            } else {
              showToast(`Kết nối được ${d.full_name} nhưng Token thiếu quyền ghi (repo).`, 'error');
            }
          } else {
            showToast('Lỗi kết nối GitHub: ' + ((d && d.message) || res.status), 'error');
          }
        } catch (err) {
          showToast('Không kết nối được GitHub: ' + err.message, 'error');
        }
      }

      async function pushCurrentRunningAppToGitHub() {
        const cfg = loadGitHubConfig();
        if (!cfg.token) {
          showToast('Hãy mở mục "Cấu hình tự động đẩy ngược lên GitHub" và dán Token 1 lần trước nhé!', 'info');
          return;
        }
        setOtaProgress(true, `Đang đẩy bản ${APP_VERSION} lên GitHub (${cfg.repo})...`);
        try {
          let htmlContent = '';
          const rec = await getOtaBundleLocal();
          if (rec && rec.html && compareAppVer(rec.version, APP_VERSION) >= 0) htmlContent = rec.html;
          else if (/^https?:$/i.test(window.location.protocol)) {
            const cleanBase = window.location.origin + window.location.pathname;
            const resp = await fetchWithTimeout(`${cleanBase}?_t=${Date.now()}`, { cache: 'no-store' }, 12000);
            htmlContent = await resp.text();
          }
          if (!htmlContent || htmlContent.length < 5000 || !/<\/html>/i.test(htmlContent)) {
            throw new Error('Không đọc được mã nguồn index.html hoàn chỉnh.');
          }
          const syncPayloadStr = JSON.stringify(buildCompactTransferPayload(true, APP_VERSION));
          await pushBundleToGitHub({
            'index.html': htmlContent,
            'shop-sync.json': syncPayloadStr,
            'version.json': JSON.stringify({ version: APP_VERSION, build: Date.now() }, null, 2)
          }, APP_VERSION);
          try {
            const rtdbCfg = loadRtdbConfig();
            if (rtdbCfg.url && rtdbCfg.enabled) {
              await pushShopSyncToFirebaseRTDB(true, false, APP_VERSION);
            }
          } catch (e) {}
          notifyOtherTabsVersionUpdated(APP_VERSION);
          showToast(`Đã đẩy ${APP_VERSION} lên GitHub & phát tín hiệu tự cập nhật tới tất cả thiết bị!`, 'success');
        } catch (err) {
          showToast('Lỗi đẩy lên GitHub: ' + err.message, 'error');
        } finally {
          setOtaProgress(false);
        }
      }

      function setOtaStepState(stepNum, state) {
        const el = document.getElementById(`ota-step-${stepNum}`);
        if (!el) return;
        const iconSpan = el.querySelector('span:first-child');
        if (!iconSpan) return;
        if (state === 'active') { iconSpan.textContent = '🔄'; el.className = 'flex items-center gap-1.5 font-bold text-sky-800'; }
        else if (state === 'done') { iconSpan.textContent = '✅'; el.className = 'flex items-center gap-1.5 font-semibold text-emerald-700'; }
        else if (state === 'warn') { iconSpan.textContent = '⚠️'; el.className = 'flex items-center gap-1.5 font-semibold text-amber-700'; }
        else { iconSpan.textContent = '⏳'; el.className = 'flex items-center gap-1.5 text-slate-500'; }
      }

      function setOtaProgress(show, text = '') {
        const box = document.getElementById('ota-progress-banner');
        const txt = document.getElementById('ota-progress-text');
        if (!box) return;
        box.classList.toggle('hidden', !show);
        if (txt && text) txt.textContent = text;
      }

      async function refreshOtaStatusUI() {
        const rec = await getOtaBundleLocal();
        const statusEl = document.getElementById('ota-status-label');
        refreshGitHubStatusUI();
        refreshRtdbStatusUI();
        if (statusEl) {
          statusEl.textContent = rec ? `Bản nâng cấp OTA (${rec.version})` : `Bản chuẩn (${APP_VERSION})`;
        }
      }

      async function handleOtaFileUpload(file) {
        if (!file) return;
        for (let i = 1; i <= 3; i++) setOtaStepState(i, 'pending');
        setOtaStepState(1, 'active');
        setOtaProgress(true, 'Bước 1/3: Đang sao lưu & bảo toàn 100% dữ liệu + cài đặt tiệm...');
        try {
          saveSettingsSafe(false);
          safeSetStorage(STORAGE_KEY_ORDERS, orders);
          safeSetStorage(STORAGE_KEY_ACCOUNTS, staffAccounts);
          safeSetStorage(STORAGE_KEY_WAGES, wageLogs);
          saveEmergencyBackupSnapshot();
          await flushAllDataToVaultIDB();
          setOtaStepState(1, 'done');

          setOtaStepState(2, 'active');
          setOtaProgress(true, 'Bước 2/3: Đang giải nén & đẩy ngược lên GitHub...');
          let htmlContent = '';
          const extraGitHubFiles = {};
          const lower = file.name.toLowerCase();
          if (lower.endsWith('.zip')) {
            if (typeof JSZip === 'undefined') {
              const loadScript = (src) => new Promise((resolve, reject) => {
                const s = document.createElement('script');
                s.src = src;
                s.onload = resolve;
                s.onerror = reject;
                document.head.appendChild(s);
              });
              try {
                await loadScript('https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js');
              } catch (_) {
                try { await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'); } catch (__) {}
              }
              if (typeof JSZip === 'undefined') {
                showToast('Không tải được thư viện giải nén ZIP (kiểm tra mạng hoặc chọn trực tiếp file index.html).', 'error');
                setOtaProgress(false);
                return;
              }
            }
            const zip = await JSZip.loadAsync(file);
            let portalEntry = null, indexEntry = null, fallbackHtmlEntry = null;
            let swEntry = null, manifestEntry = null, manifestAdminEntry = null, headersEntry = null, vercelEntry = null;
            zip.forEach((relPath, entry) => {
              if (entry.dir) return;
              const lp = relPath.toLowerCase();
              if (lp === 'portal.html' || lp.endsWith('/portal.html')) portalEntry = entry;
              else if (lp === 'index.html' || lp.endsWith('/index.html')) indexEntry = entry;
              else if (lp.endsWith('.html') && !fallbackHtmlEntry) fallbackHtmlEntry = entry;
              else if (lp === 'sw.js' || lp.endsWith('/sw.js')) swEntry = entry;
              else if (lp === 'manifest.json' || lp.endsWith('/manifest.json')) manifestEntry = entry;
              else if (lp === 'manifest-admin.json' || lp.endsWith('/manifest-admin.json')) manifestAdminEntry = entry;
              else if (lp === '_headers' || lp.endsWith('/_headers')) headersEntry = entry;
              else if (lp === 'vercel.json' || lp.endsWith('/vercel.json')) vercelEntry = entry;
            });
            const targetEntry = portalEntry || indexEntry || fallbackHtmlEntry;
            if (!targetEntry) {
              showToast('Không tìm thấy file portal.html hoặc index.html bên trong file .ZIP!', 'error');
              setOtaProgress(false);
              return;
            }
            htmlContent = await targetEntry.async('string');
            if (portalEntry && indexEntry) {
              extraGitHubFiles['index.html'] = await indexEntry.async('string');
            }
            if (swEntry) extraGitHubFiles['sw.js'] = await swEntry.async('string');
            if (manifestEntry) extraGitHubFiles['manifest.json'] = await manifestEntry.async('string');
            if (manifestAdminEntry) extraGitHubFiles['manifest-admin.json'] = await manifestAdminEntry.async('string');
            if (headersEntry) extraGitHubFiles['_headers'] = await headersEntry.async('string');
            if (vercelEntry) extraGitHubFiles['vercel.json'] = await vercelEntry.async('string');
          } else if (lower.endsWith('.html')) {
            htmlContent = await file.text();
          } else {
            showToast('Vui lòng chọn file .zip hoặc .html hợp lệ.', 'error');
            setOtaProgress(false);
            return;
          }

          if (!/<html/i.test(htmlContent) || !/<\/html>/i.test(htmlContent)) {
            showToast('File HTML bên trong không hợp lệ!', 'error');
            setOtaProgress(false);
            return;
          }

          const currentClientId = (settings.googleClientId || DEFAULT_GOOGLE_CLIENT_ID || '').trim();
          if (currentClientId) {
            htmlContent = htmlContent.replace(
              /const DEFAULT_GOOGLE_CLIENT_ID = '[^']*';/,
              `const DEFAULT_GOOGLE_CLIENT_ID = '${currentClientId.replace(/'/g, '')}';`
            );
          }

          const verMatch = htmlContent.match(/const APP_VERSION\s*=\s*'([^']+)'/);
          const detectedVer = verMatch ? verMatch[1] : ('ota-' + getTodayISO(0));
          const targetRole = document.getElementById('ota-target-role-select')?.value || 'all';

          // Auto-backup current version before applying update (EduToolsVTS safety pattern)
          await savePortalVersionSnapshot(`Trước khi lên ${detectedVer}`);
          await saveOtaBundleLocal(detectedVer, htmlContent, file.name, true);

          let pushedToRtdbPortal = false;
          if (navigator.onLine) {
            try {
              const rtdbCfg = loadRtdbConfig();
              if (rtdbCfg.url && rtdbCfg.enabled) {
                await publishPortalShellToRTDB(detectedVer, htmlContent, file.name, targetRole);
                pushedToRtdbPortal = true;
                await pushShopSyncToFirebaseRTDB(true, false, detectedVer);
              }
            } catch (rtdbErr) {
              console.warn('RTDB portal_shell publish warning:', rtdbErr);
            }
          }

          const ghCfg = loadGitHubConfig();
          let pushedToGitHub = false;
          if (ghCfg.token && ghCfg.autoPush && navigator.onLine) {
            try {
              const syncPayloadStr = JSON.stringify(buildCompactTransferPayload(true, detectedVer));
              const ghFiles = {
                'portal.html': htmlContent,
                'shop-sync.json': syncPayloadStr,
                'version.json': JSON.stringify({ version: detectedVer, build: Date.now(), architecture: 'autoloader-edutools-v1', entry: 'portal.html' }, null, 2),
                ...extraGitHubFiles
              };
              if (!ghFiles['index.html']) {
                // Keep existing Auto-Loader index.html untouched on GitHub when uploading a standalone HTML
                delete ghFiles['index.html'];
              }
              await pushBundleToGitHub(ghFiles, detectedVer);
              pushedToGitHub = true;
            } catch (ghErr) {
              showToast(`Đã cập nhật máy này lên ${detectedVer} (GitHub lỗi: ${ghErr.message})`, 'info');
            }
          }
          if (pushedToRtdbPortal && pushedToGitHub) {
            showToast(`Đã phát ${detectedVer} lên cả Firebase Auto-Loader & GitHub cho mọi thiết bị!`, 'success');
          } else if (pushedToRtdbPortal) {
            showToast(`Đã phát ${detectedVer} qua Auto-Loader Cloud (mọi máy tự nhận ngay khi mở)!`, 'success');
          } else if (pushedToGitHub) {
            showToast(`Đã cập nhật ${detectedVer} & đẩy đồng bộ lên GitHub!`, 'success');
          } else {
            showToast(`Nâng cấp thành công lên ${detectedVer}!`, 'success');
          }
          setOtaStepState(2, 'done');

          setOtaStepState(3, 'active');
          setOtaProgress(true, `Bước 3/3: Đang khởi động phiên bản ${detectedVer}...`);
          await clearSwCachesAndUpdate();
          notifyOtherTabsVersionUpdated(detectedVer);
          await refreshOtaStatusUI();
          setOtaStepState(3, 'done');
          setTimeout(() => {
            if (/^https?:$/i.test(window.location.protocol)) {
              const baseUrl = window.location.origin + window.location.pathname;
              window.location.replace(`${baseUrl}?v=${encodeURIComponent(detectedVer)}&t=${Date.now()}${window.location.hash || ''}`);
              return;
            }
            window.__GIATUI_OTA_BOOTED__ = true;
            window.__GIATUI_OTA_SUPERSEDED__ = false;
            window.__GIATUI_OTA_JUST_UPDATED__ = true;
            const otaFlag = '<script>window.__GIATUI_OTA_BOOTED__=true;window.__GIATUI_OTA_SUPERSEDED__=false;window.__GIATUI_OTA_JUST_UPDATED__=true;<\/script>';
            const injected = /<head\b[^>]*>/i.test(htmlContent)
              ? htmlContent.replace(/<head\b[^>]*>/i, m => m + otaFlag)
              : (otaFlag + htmlContent);
            document.open();
            document.write(injected);
            document.close();
          }, 400);
        } catch (err) {
          setOtaProgress(false);
          showToast('Lỗi cập nhật file: ' + err.message, 'error');
        }
      }

      // ============================================================
      // 7. LOGIN / LOGOUT FLOWS
      // ============================================================
      function openLoginModal() {
        document.getElementById('login-admin-email').value = '';
        document.getElementById('login-admin-pin').value = '';
        document.getElementById('modal-admin-login').classList.remove('hidden');
      }

      function closeLoginModal() {
        document.getElementById('modal-admin-login').classList.add('hidden');
      }

      function shouldRememberLogin(role) {
        const cb = role === 'admin'
          ? document.getElementById('gate-admin-remember')
          : document.getElementById('gate-user-remember');
        return cb ? Boolean(cb.checked) : true;
      }

      function completeAccountLogin(email, name, role, method) {
        currentSession = {
          email: email.trim().toLowerCase(),
          name: name || email.split('@')[0],
          role,
          method,
          loggedInAt: new Date().toISOString()
        };
        if (shouldRememberLogin(role)) {
          safeSetStorage(STORAGE_KEY_SESSION, currentSession);
          try { sessionStorage.removeItem(STORAGE_KEY_SESSION); } catch (e) {}
        } else {
          safeRemoveStorage(STORAGE_KEY_SESSION);
          try { sessionStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(currentSession)); } catch (e) {}
        }
        closeLoginModal();
        updateAuthGate();
        applyRolePermissionsUI();
        applyFeatureFlags();
        // Auto-activate Firebase Realtime (<1s) on every newly logged-in authorized device!
        if (!applyAutoProvisionedRtdbIfLoggedIn(_discoveredRtdbPublic)) {
          const curRtdb = loadRtdbConfig();
          if (curRtdb.url && curRtdb.enabled) {
            startFirebaseRealtimeStream();
            pullShopSyncFromFirebaseRTDB(true);
          } else {
            pullCloudShopSyncIfNewer(true);
          }
        }

        if (role === 'admin') {
          showToast(`Chào Admin ${currentSession.email}!`, 'success');
          switchTab('settings');
        } else if (role === 'receive_only') {
          showToast(`Đăng nhập NV (${currentSession.name}) — Quyền: Chỉ nhận đồ`, 'info');
          switchTab('receive');
        } else {
          showToast(`Đăng nhập NV (${currentSession.name}) — Quyền: Nhận & Giao đồ`, 'info');
          switchTab('deliver');
        }
      }

      function logoutCurrentAccount() {
        stopFirebaseRealtimeStream();
        currentSession = null;
                safeRemoveStorage(STORAGE_KEY_SESSION);
        try { sessionStorage.removeItem(STORAGE_KEY_SESSION); } catch (e) {}
        hideGateAuthAlert();
        updateAuthGate();
        switchGatePage('select');
        applyRolePermissionsUI();
        applyFeatureFlags();
        showToast('Đã đăng xuất tài khoản.', 'info');
      }

      // ============================================================
      // 8. QR PAYLOAD & GENERATION
      // ============================================================
      function buildOrderTrackUrl(orderId) {
        try {
          if (window.location && /^https?:$/i.test(window.location.protocol)) {
            const base = window.location.origin + window.location.pathname;
            const cUrl = getCloudApiUrl();
            const apiPart = (cUrl && !DEFAULT_CLOUD_API_URL) ? `&api=${encodeURIComponent(cUrl)}` : '';
            const rtdbCfg = loadRtdbConfig();
            let fbPart = '';
            const rawRtdbUrl = (rtdbCfg && rtdbCfg.enabled && rtdbCfg.url) ? rtdbCfg.url : (_discoveredRtdbPublic && _discoveredRtdbPublic.url || '');
            const rawRoom = (rtdbCfg && rtdbCfg.enabled && rtdbCfg.room) ? rtdbCfg.room : (_discoveredRtdbPublic && _discoveredRtdbPublic.room || DEFAULT_RTDB_CONFIG.room);
            if (rawRtdbUrl) {
              try {
                const u = new URL(rawRtdbUrl);
                fbPart = `&fb=${encodeURIComponent(u.host)}`;
                if (rawRoom && rawRoom !== DEFAULT_RTDB_CONFIG.room) {
                  fbPart += `&rm=${encodeURIComponent(rawRoom)}`;
                }
              } catch (e) {}
            }
            return `${base}#track=${encodeURIComponent(orderId)}${apiPart}${fbPart}`;
          }
        } catch (e) {}
        return '';
      }

      function buildOrderQRText(order) {
        const trackUrl = buildOrderTrackUrl(order.id);
        if (trackUrl) {
          // Live clickable URL when hosted on Cloudflare Pages / GitHub Pages / Vercel so iPhone Camera opens live status immediately!
          return trackUrl;
        }
        const statusMap = { pending: 'Dang giat', washing: 'Dang giat', ready: 'Da giat xong', delivered: 'Da giao' };
        const itemsText = getItemTypeNames(order)
          .filter(k => (order.items[k] || 0) > 0)
          .map(k => `${k}:${order.items[k]}`)
          .join(', ');
        return [
          `MA:${order.id}`,
          `TT:${statusMap[order.status] || 'Dang giat'}`,
          `TEN:${order.customerName}`,
          `SDT:${order.customerPhone}`,
          `DO:${itemsText} (Tong ${order.totalQty})`,
          `NHAN:${formatDateTimeVN(order.receivedAt)}`,
          `GIAO:${formatDateVN(order.dueDate)}`
        ].join('\n');
      }

      function renderQRIntoElement(el, text, size = 160) {
        el.innerHTML = '';
        if (typeof QRCode === 'undefined') {
          el.innerHTML = `<div class="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-white rounded"><svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/></svg></div>`;
          return;
        }
        // Render into offscreen container, extract ONE crisp PNG image so canvas & img NEVER double up!
        const tmp = document.createElement('div');
        try {
          new QRCode(tmp, { text, width: size, height: size, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.L });
        } catch (e) {
          new QRCode(tmp, { text: String(text || '').slice(0, 140), width: size, height: size, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.L });
        }
        const canvas = tmp.querySelector('canvas');
        const img = document.createElement('img');
        img.alt = 'QR Code';
        img.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain;background:#ffffff;padding:3px;box-sizing:border-box;';
        if (canvas && canvas.toDataURL) {
          img.src = canvas.toDataURL('image/png');
        } else {
          const fallbackImg = tmp.querySelector('img');
          if (fallbackImg) img.src = fallbackImg.src;
        }
        el.appendChild(img);
      }

      function generateQrDataUrl(text, size = 180) {
        if (typeof QRCode === 'undefined') return '';
        const tmp = document.createElement('div');
        try {
          new QRCode(tmp, { text, width: size, height: size, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.L });
        } catch (e) {
          try {
            new QRCode(tmp, { text: String(text || '').slice(0, 140), width: size, height: size, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.L });
          } catch (_) { return ''; }
        }
        const canvas = tmp.querySelector('canvas');
        if (canvas && canvas.toDataURL) {
          try { return canvas.toDataURL('image/png'); } catch (e) {}
        }
        const fallbackImg = tmp.querySelector('img');
        return fallbackImg ? (fallbackImg.src || '') : '';
      }

      // Vector inline SVG QR for printing: 0ms decode delay, never prints blank in display:none #print-area, razor-sharp at 203/300dpi
      function generateQrMarkupForPrint(text, size = 180) {
        if (typeof QRCode === 'undefined') return '';
        const tmp = document.createElement('div');
        let qrInst = null;
        try {
          qrInst = new QRCode(tmp, { text, width: size, height: size, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.L });
        } catch (e) {
          try {
            qrInst = new QRCode(tmp, { text: String(text || '').slice(0, 140), width: size, height: size, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.L });
          } catch (_) { qrInst = null; }
        }
        try {
          const qrModel = qrInst && qrInst._oQRCode;
          if (qrModel && typeof qrModel.getModuleCount === 'function' && typeof qrModel.isDark === 'function') {
            const count = qrModel.getModuleCount();
            if (count > 0) {
              const pad = 2;
              const vb = count + pad * 2;
              let d = '';
              for (let r = 0; r < count; r++) {
                for (let c = 0; c < count; c++) {
                  if (qrModel.isDark(r, c)) {
                    d += `M${c + pad},${r + pad}h1v1h-1z`;
                  }
                }
              }
              return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vb} ${vb}" shape-rendering="crispEdges" aria-label="QR"><rect width="${vb}" height="${vb}" fill="#ffffff"/><path d="${d}" fill="#000000"/></svg>`;
            }
          }
        } catch (_) {}
        const canvas = tmp.querySelector('canvas');
        if (canvas && canvas.toDataURL) {
          try {
            const dataUrl = canvas.toDataURL('image/png');
            if (dataUrl) return `<img src="${dataUrl}" alt="QR" />`;
          } catch (_) {}
        }
        const fallbackImg = tmp.querySelector('img');
        return (fallbackImg && fallbackImg.src) ? `<img src="${fallbackImg.src}" alt="QR" />` : '';
      }

      // ============================================================
      // 9. FEATURE FLAGS & TAB NAVIGATION
      // ============================================================
      function renderReceiveServiceCards(preserveValues = true) {
        const grid = document.getElementById('item-type-grid');
        if (!grid) return;
        const f = settings.features || DEFAULT_SETTINGS.features;
        const catalog = getServiceCatalog();
        const currentQtys = {};
        const currentWeights = {};
        if (preserveValues) {
          grid.querySelectorAll('.qty-input').forEach(inp => {
            if (inp.dataset.key) currentQtys[inp.dataset.key] = Math.max(0, parseInt(inp.value, 10) || 0);
          });
          grid.querySelectorAll('.recv-kg-input').forEach(inp => {
            const parsed = parseFloat(String(inp.value || '').replace(',', '.'));
            if (inp.dataset.kgKey && Number.isFinite(parsed) && parsed > 0) currentWeights[inp.dataset.kgKey] = parsed;
          });
        }
        grid.innerHTML = renderReceiveServiceGridHtml(catalog, Boolean(f.autoPrice), currentQtys, currentWeights, escapeHtml);
        safeLucideIcons();
      }

      function applyFeatureFlags() {
        const f = settings.features || DEFAULT_SETTINGS.features;

        const photoSec = document.getElementById('receive-photos-section');
        if (photoSec) photoSec.classList.toggle('hidden', !f.enablePhotos);

        const estPill = document.getElementById('form-estimated-pill');
        if (estPill) estPill.classList.toggle('hidden', !f.autoPrice);

        renderReceiveServiceCards(true);

        const delBtn = document.getElementById('btn-delete-order');
        if (delBtn) {
          const canDelete = !f.adminOnlyDelete || isSuperAdmin();
          delBtn.classList.toggle('hidden', !canDelete);
        }

        syncItemCardStyles();
      }

      let currentWarehouseHubTab = 'shelves';

      function switchWarehouseHubTab(sub) {
        if (sub === 'database' && !isSuperAdmin()) sub = 'shelves';
        currentWarehouseHubTab = sub;
        document.querySelectorAll('.wh-hub-panel').forEach(p => p.classList.add('hidden'));
        const panelId = sub === 'database' ? 'admin-sub-database' : 'admin-sub-warehouse';
        const activePanel = document.getElementById(panelId);
        if (activePanel) activePanel.classList.remove('hidden');

        document.querySelectorAll('.wh-hub-btn').forEach(btn => {
          const active = btn.dataset.whHubTab === sub;
          const hiddenCls = btn.classList.contains('hidden') ? ' hidden' : '';
          btn.className = (active
            ? 'wh-hub-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 bg-indigo-600 text-white shadow-xs transition-all'
            : 'wh-hub-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all') + hiddenCls;
        });

        if (sub === 'database') renderAdminDatabaseTab();
        else renderAdminWarehouseTab();
      }

      function switchTab(tabName) {
        if (tabName === 'admin') tabName = 'settings';
        if (tabName === 'settings' && !isSuperAdmin()) {
          showToast('Trang Quản trị chỉ dành cho Admin.', 'error');
          tabName = 'receive';
        }
        if (tabName === 'deliver' && !canDeliver()) {
          showToast('Tài khoản của bạn chỉ được cấp quyền Nhận đồ.', 'error');
          tabName = 'receive';
        }
        if (tabName === 'my-wages' && isSuperAdmin()) {
          tabName = 'settings';
          currentAdminSubTab = 'wages';
        }
        currentTab = tabName;
        document.querySelectorAll('.tab-section').forEach(sec => sec.classList.add('hidden'));
        const activeSec = document.getElementById(`tab-${tabName}`);
        if (activeSec) activeSec.classList.remove('hidden');

        document.querySelectorAll('.nav-tab-btn').forEach(btn => {
          const isActive = btn.dataset.tab === tabName;
          const hiddenCls = btn.classList.contains('hidden') ? ' hidden' : '';
          btn.className = (isActive
            ? 'nav-tab-btn px-3.5 py-2 rounded-lg text-sm font-bold flex items-center gap-1.5 transition-all bg-white text-sky-700 shadow-xs'
            : 'nav-tab-btn px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 transition-all text-slate-600 hover:text-slate-900') + hiddenCls;
        });

        document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
          const isActive = btn.dataset.tab === tabName;
          const hiddenCls = btn.classList.contains('hidden') ? ' hidden' : '';
          btn.className = (isActive
            ? 'mobile-nav-btn relative flex-1 flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-xs font-bold text-sky-600 bg-sky-50 transition-all'
            : 'mobile-nav-btn relative flex-1 flex flex-col items-center justify-center py-1.5 px-2 rounded-xl text-xs font-semibold text-slate-500 transition-all') + hiddenCls;
        });

        if (tabName === 'deliver') { closeMobileDeliverDetail(); renderDeliverTab(); }
        else if (tabName === 'warehouse') { switchWarehouseHubTab(currentWarehouseHubTab); }
        else if (tabName === 'settings') renderSettingsTab();
        else if (tabName === 'my-wages') renderMyWagesTab();
        else if (tabName === 'receive') { renderRecentReceived(); updateLiveLabelPreview(); }
      }

      function updateActiveBadges() {
        const activeCount = orders.filter(o => o.status !== 'delivered').length;
        const dBadge = document.getElementById('desktop-active-badge');
        const mBadge = document.getElementById('mobile-active-badge');
        if (dBadge) dBadge.textContent = activeCount;
        if (mBadge) {
          mBadge.textContent = activeCount;
          mBadge.classList.toggle('hidden', activeCount === 0);
        }
      }

      // ============================================================
      // 10. PART 1: RECEIVE FORM & LIVE PREVIEW
      // ============================================================
      function updateLiveClock() {
        const el = document.getElementById('live-receive-time');
        if (el) el.textContent = formatDateTimeVN(new Date().toISOString());
      }

      function getFormItems() {
        const items = {};
        let total = 0;
        let clothesKg = 0;
        const serviceWeights = {};
        document.querySelectorAll('.qty-input').forEach(inp => {
          const k = inp.dataset.key;
          if (!k) return;
          const v = Math.max(0, parseInt(inp.value, 10) || 0);
          items[k] = v;
          total += v;
        });
        document.querySelectorAll('.recv-kg-input').forEach(inp => {
          const k = inp.dataset.kgKey;
          if (!k) return;
          const parsed = parseFloat(String(inp.value || '').replace(',', '.'));
          if (Number.isFinite(parsed) && parsed > 0) {
            const cleanKg = Math.round(parsed * 100) / 100;
            if (k === 'Quần áo') clothesKg = cleanKg;
            else serviceWeights[k] = cleanKg;
          }
        });
        const bd = calculatePriceBreakdown({ items, clothesKg, serviceWeights }, getServiceCatalog(), settings.prices);
        return { items, total, clothesKg, serviceWeights, estimatedAmount: bd.total };
      }

      function syncItemCardStyles() {
        const { items, total, estimatedAmount } = getFormItems();
        document.querySelectorAll('.item-counter-card').forEach(card => {
          const k = card.dataset.itemKey;
          const val = items[k] || 0;
          if (val > 0) {
            card.classList.remove('border-slate-200', 'bg-white', 'border');
            card.classList.add('border-sky-500', 'bg-sky-50/40', 'border-2');
          } else {
            card.classList.remove('border-sky-500', 'bg-sky-50/40', 'border-2');
            card.classList.add('border-slate-200', 'bg-white', 'border');
          }
        });

        document.getElementById('form-total-qty').textContent = total;
        document.getElementById('form-total-labels').textContent = total > 0 ? total + 2 : 0;
        const estEl = document.getElementById('form-estimated-amt');
        if (estEl) estEl.textContent = formatVND(estimatedAmount);
        updateLiveLabelPreview();
      }

      let liveQrTimer = null;
      function updateLiveLabelPreview() {
        const name = document.getElementById('inp-name').value.trim() || 'Tên khách hàng';
        const phone = document.getElementById('inp-phone').value.trim() || '09xxxxxxxx';
        const dueDate = document.getElementById('inp-due-date').value || getTodayISO(1);
        const note = document.getElementById('inp-note').value.trim();
        const { items, total, clothesKg, serviceWeights } = getFormItems();
        const catalog = getServiceCatalog();
        const draftOrder = { items, clothesKg, serviceWeights };

        const itemsSummary = getItemTypeNames(draftOrder)
          .filter(k => (items[k] || 0) > 0)
          .map(k => {
            if (isKgService(k, catalog)) {
              const kg = getOrderServiceWeight(draftOrder, k);
              return kg > 0 ? `${k} (${kg}kg • ${items[k]} tem)` : `${k} (${items[k]} tem)`;
            }
            return `${k} ×${items[k]}`;
          })
          .join(', ') || 'Chưa chọn đồ';

        document.getElementById('live-label-name').textContent = name;
        document.getElementById('live-label-items').textContent = itemsSummary;
        document.getElementById('live-label-qty').textContent = total;
        document.getElementById('live-label-total').textContent = Math.max(1, total);
        const dueFullVN = formatDueDateWithWeekday(dueDate);
        const duePeriodLbl = getDuePeriodLabel(document.getElementById('inp-due-period')?.value || 'afternoon');
        document.getElementById('live-label-due').textContent = duePeriodLbl ? `${duePeriodLbl} ${dueFullVN}` : dueFullVN;
        const createdEl = document.getElementById('live-label-created');
        if (createdEl) createdEl.textContent = 'Tạo: ' + formatCompactCreatedVN(new Date().toISOString());
        const headerDueEl = document.getElementById('header-due-date-badge');
        if (headerDueEl) headerDueEl.textContent = dueFullVN;
        document.getElementById('preview-label-count-pill').textContent = total > 0 ? `In ${total + 2} tem (${total}+2)` : 'In 0 tem';

        clearTimeout(liveQrTimer);
        liveQrTimer = setTimeout(() => {
          const previewOrder = { id: generateOrderId(), customerName: name, customerPhone: phone, items, totalQty: total, receivedAt: new Date().toISOString(), dueDate, note };
          renderQRIntoElement(document.getElementById('live-label-qr'), buildOrderQRText(previewOrder), 128);
        }, 120);
      }

      function populateCustomerDatalist() {
        const dl = document.getElementById('customer-name-list');
        if (!dl) return;
        const seen = new Set();
        dl.innerHTML = '';
        orders.forEach(o => {
          if (o.customerName && !seen.has(o.customerName)) {
            seen.add(o.customerName);
            const opt = document.createElement('option');
            opt.value = o.customerName;
            dl.appendChild(opt);
          }
        });
      }

      function compressImageFile(file, maxDim = 640, quality = 0.72) {
        return compressImageToDataUrl(file, maxDim, quality);
      }

      function renderPendingPhotos() {
        const wrap = document.getElementById('photo-preview-list');
        wrap.innerHTML = '';
        pendingPhotos.forEach((src, idx) => {
          const isCloud = isCloudPhotoUrl(src);
          const div = document.createElement('div');
          div.className = 'relative w-20 h-20 rounded-xl overflow-hidden border border-slate-200 shadow-2xs';
          div.innerHTML = `
            <img src="${escapeHtml(src)}" alt="Ảnh ${idx + 1}" class="w-full h-full object-cover cursor-pointer" data-zoom="${idx}" />
            ${isCloud ? '<span class="absolute bottom-1 left-1 px-1 py-0.5 rounded bg-sky-600/90 text-white text-[9px] font-extrabold leading-none">Cloud</span>' : ''}
            <button type="button" data-remove-photo="${idx}" class="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs font-bold shadow">×</button>
          `;
          wrap.appendChild(div);
        });
      }

      function resetReceiveForm() {
        document.getElementById('inp-name').value = '';
        document.getElementById('inp-phone').value = '';
        document.getElementById('inp-note').value = '';
        document.getElementById('inp-due-date').value = getTodayISO(1);
        setReceiveDuePeriodUI('afternoon');
        renderReceiveServiceCards(false);
        pendingPhotos = [];
        renderPendingPhotos();
        syncItemCardStyles();
      }

      function updateReceiveTodayStats() {
        const today = getTodayISO(0);
        const todayOrders = orders.filter(o => getISODateOnly(o.receivedAt) === today);
        const uniqueCustomers = new Set(
          todayOrders.map(o => (o.customerPhone || o.customerName || o.id || '').replace(/\s+/g, '').toLowerCase())
        ).size;
        const totalItemsToday = todayOrders.reduce((s, o) => s + (Number(o.totalQty) || 0), 0);
        const cEl = document.getElementById('recv-today-customers');
        const oEl = document.getElementById('recv-today-orders');
        const iEl = document.getElementById('recv-today-items');
        if (cEl) cEl.textContent = uniqueCustomers;
        if (oEl) oEl.textContent = todayOrders.length;
        if (iEl) iEl.textContent = totalItemsToday;
        const cfg = getLabelTemplateConfig();
        const stickyTitle = document.getElementById('receive-sticky-label-title');
        if (stickyTitle) stickyTitle.textContent = `Tem ${cfg.widthMm}×${cfg.heightMm}mm (Cố định)`;
      }

      let recentReceivedSearchQuery = '';
      let extraPrintState = {
        orderId: null,
        mode: 'reprint', // 'reprint' | 'supplement'
        itemType: 'Quần áo',
        itemQty: 1,
        addToOrder: false,
        includeShopStub: false,
        includeCustStub: false
      };

      function renderRecentReceived() {
        updateReceiveTodayStats();
        const wrap = document.getElementById('recent-received-list');
        if (!wrap) return;
        const q = removeVietnameseTones((recentReceivedSearchQuery || '').trim()).toLowerCase();
        const clearBtn = document.getElementById('btn-clear-recent-search');
        if (clearBtn) clearBtn.classList.toggle('hidden', !q);

        // Đơn đã giao tự động ẩn khỏi phần Nhận đồ (không cho in thêm tem)
        let matched = orders.filter(o => o.status !== 'delivered');
        if (q) {
          matched = matched.filter(o => {
            const hay = removeVietnameseTones(`${o.id} ${o.customerName} ${o.customerPhone || ''} ${formatDueDateTimeVN(o)}`).toLowerCase();
            return hay.includes(q);
          });
        }
        const limit = q ? 15 : 6;
        const recent = matched.slice(0, limit);
        if (!recent.length) {
          wrap.innerHTML = `<p class="text-xs text-slate-400 text-center py-4">${q ? 'Không tìm thấy khách đã nhận phù hợp.' : 'Chưa có đơn hàng nào.'}</p>`;
          return;
        }
        wrap.innerHTML = recent.map(o => `
          <div class="p-3 rounded-xl border border-slate-200/80 hover:border-sky-300 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-all">
            <div class="min-w-0 cursor-pointer flex-1" data-view-order-info="${o.id}" title="Bấm xem chi tiết đơn hàng">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-bold text-sm text-slate-900 truncate">${escapeHtml(o.customerName)}</span>
                ${getStatusBadgeHtml(o.status)}
              </div>
              <p class="text-xs text-slate-500 mt-0.5 truncate">${o.id}${o.customerPhone ? ` • ${escapeHtml(o.customerPhone)}` : ''} • SL: <strong>${o.totalQty}</strong> • Lấy: ${formatDueDateTimeVN(o)}</p>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button type="button" data-view-order-info="${o.id}" class="px-2.5 py-1.5 rounded-lg bg-sky-50 border border-sky-200 hover:bg-sky-100 text-sky-700 text-xs font-bold flex items-center gap-1" title="Xem chi tiết khách & đơn">
                <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                <span>Chi tiết</span>
              </button>
              ${o.status !== 'delivered' ? `<button type="button" data-extra-print="${o.id}" class="px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-800 text-xs font-bold flex items-center gap-1" title="In thêm tem">
                <i data-lucide="plus-circle" class="w-3.5 h-3.5"></i>
                <span>In thêm tem</span>
              </button>` : ''}
              <button type="button" data-quick-print="${o.id}" class="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-sky-50 hover:border-sky-300 text-sky-700 text-xs font-bold flex items-center gap-1" title="Xem & in đủ bộ tem">
                <i data-lucide="printer" class="w-3.5 h-3.5"></i>
                <span>In (${(o.totalQty || 1) + 2})</span>
              </button>
            </div>
          </div>
        `).join('') + (matched.length > limit
          ? `<p class="text-[11px] text-slate-400 text-center pt-1">Đang hiện ${limit}/${matched.length} đơn. Nhập tên hoặc SĐT ở ô tìm kiếm phía trên để tìm thêm.</p>`
          : '');
        safeLucideIcons();
      }

      let quickInfoOrderId = null;
      function openOrderQuickInfoModal(orderId) {
        const order = orders.find(o => o.id === orderId);
        if (!order) return;
        if (order.status === 'delivered' && !isSuperAdmin()) {
          showToast('Đơn đã giao nằm trong Kho lưu trữ (chỉ Admin có quyền xem).', 'error');
          return;
        }
        quickInfoOrderId = order.id;
        const modal = document.getElementById('modal-order-quick-info');
        const idEl = document.getElementById('qi-order-id');
        const stEl = document.getElementById('qi-status-wrap');
        const nameEl = document.getElementById('qi-customer-name');
        const bodyEl = document.getElementById('qi-body');
        const btnDeliv = document.getElementById('btn-qi-open-deliver');
        if (!modal || !bodyEl) return;

        if (idEl) idEl.textContent = order.id;
        if (stEl) stEl.innerHTML = getStatusBadgeHtml(order.status);
        if (nameEl) nameEl.textContent = order.customerName || 'Khách hàng';
        if (btnDeliv) btnDeliv.classList.toggle('hidden', !canDeliver() || order.status === 'delivered');
        const btnRestore = document.getElementById('btn-qi-restore-delivered');
        if (btnRestore) btnRestore.classList.toggle('hidden', !(isSuperAdmin() && order.status === 'delivered'));
        const btnDelQi = document.getElementById('btn-qi-delete-order');
        if (btnDelQi) btnDelQi.classList.toggle('hidden', !isSuperAdmin());

        const shelfLbl = getOrderShelfLabel(order);
        const ovDays = getOrderOverdueDays(order, getTodayISO(0));
        const itemsChips = getItemTypeNames(order)
          .filter(k => (order.items && order.items[k] || 0) > 0)
          .map(k => `<span class="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-sky-900 text-xs font-bold">${escapeHtml(formatOrderItemText(order, k))}</span>`)
          .join('');
        const recvPhotos = Array.isArray(order.photos) ? order.photos : [];
        const afterPhotos = Array.isArray(order.afterPhotos) ? order.afterPhotos : [];

        bodyEl.innerHTML = `
          <div class="grid grid-cols-2 gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div>
              <p class="text-[11px] text-slate-400 font-semibold">Số điện thoại</p>
              <p class="font-bold text-slate-900 font-mono mt-0.5">${order.customerPhone ? `<a href="tel:${escapeHtml(order.customerPhone)}" class="text-sky-700 hover:underline">${escapeHtml(order.customerPhone)}</a>` : 'Không có'}</p>
            </div>
            <div>
              <p class="text-[11px] text-slate-400 font-semibold">Vị trí kệ</p>
              <p class="font-bold ${shelfLbl ? 'text-indigo-700' : 'text-slate-500'} mt-0.5">${shelfLbl ? '📍 ' + escapeHtml(shelfLbl) : (order.status === 'delivered' ? 'Đã giao khách' : 'Chưa xếp kệ')}</p>
            </div>
            <div>
              <p class="text-[11px] text-slate-400 font-semibold">Thời gian nhận</p>
              <p class="font-semibold text-slate-800 mt-0.5">${escapeHtml(formatDateTimeVN(order.receivedAt))}</p>
            </div>
            <div>
              <p class="text-[11px] text-slate-400 font-semibold">${order.status === 'delivered' ? 'Thời gian cập nhật đã giao' : 'Hẹn lấy đồ'}</p>
              <p class="font-bold ${order.status === 'delivered' ? 'text-emerald-700' : (ovDays > 0 ? 'text-rose-600' : 'text-sky-700')} mt-0.5">${order.status === 'delivered' ? escapeHtml(formatDateTimeVN(order.deliveredAt || order.updatedAt || order.receivedAt)) : `${escapeHtml(formatDueDateTimeVN(order))}${ovDays > 0 ? ` (Quá ${ovDays} ngày)` : ''}`}</p>
            </div>
            <div>
              <p class="text-[11px] text-slate-400 font-semibold">Tổng số tem / món</p>
              <p class="font-extrabold text-slate-900 mt-0.5">${order.totalQty || 0} tem</p>
            </div>
            <div>
              <p class="text-[11px] text-slate-400 font-semibold">Tiền &amp; Thanh toán</p>
              <p class="font-extrabold mt-0.5 ${order.paid ? 'text-emerald-600' : 'text-amber-700'}">${order.amount > 0 ? formatVND(order.amount) : 'Chưa nhập tiền'} • ${order.paid ? 'Đã TT' : 'Chưa TT'}</p>
            </div>
          </div>

          <div class="space-y-1.5">
            <p class="text-[11px] font-bold uppercase tracking-wide text-slate-500">Chi tiết đồ giặt</p>
            <div class="flex flex-wrap gap-1.5">${itemsChips || '<span class="text-slate-400">Không có thông tin món</span>'}</div>
          </div>

          ${order.note ? `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs"><strong>Ghi chú:</strong> ${escapeHtml(order.note)}</div>` : ''}

          ${recvPhotos.length ? `
            <div class="space-y-1.5">
              <p class="text-[11px] font-bold uppercase tracking-wide text-slate-500">Ảnh nhận đồ (${recvPhotos.length})</p>
              <div class="flex flex-wrap gap-2">
                ${recvPhotos.map((src, i) => `<img src="${escapeHtml(src)}" data-qi-zoom="${escapeHtml(src)}" alt="Ảnh nhận ${i + 1}" class="w-16 h-16 rounded-xl object-cover border border-slate-200 cursor-pointer hover:opacity-90" />`).join('')}
              </div>
            </div>` : ''}

          ${afterPhotos.length ? `
            <div class="space-y-1.5">
              <p class="text-[11px] font-bold uppercase tracking-wide text-slate-500">Ảnh sau khi giặt (${afterPhotos.length})</p>
              <div class="flex flex-wrap gap-2">
                ${afterPhotos.map((src, i) => `<img src="${escapeHtml(src)}" data-qi-zoom="${escapeHtml(src)}" alt="Ảnh sau giặt ${i + 1}" class="w-16 h-16 rounded-xl object-cover border-2 border-sky-300 cursor-pointer hover:opacity-90" />`).join('')}
              </div>
            </div>` : ''}

          <p class="text-[11px] text-slate-400">Người tiếp nhận: <span class="font-mono font-semibold text-slate-600">${escapeHtml(order.createdBy || SUPER_ADMIN_EMAIL)}</span></p>
        `;

        modal.classList.remove('hidden');
        safeLucideIcons();
      }

      function closeOrderQuickInfoModal() {
        const modal = document.getElementById('modal-order-quick-info');
        if (modal) modal.classList.add('hidden');
        quickInfoOrderId = null;
      }

      // ============================================================
      // 11. PRINT 60x40mm LABELS MODAL
      // ============================================================
      function expandOrderToPerItemLabels(order) {
        const entries = [];
        getItemTypeNames(order).forEach(typeName => {
          const qty = Number(order.items && order.items[typeName]) || 0;
          for (let j = 1; j <= qty; j++) {
            entries.push({
              typeName,
              typeIndex: j,
              typeTotal: qty
            });
          }
        });
        if (!entries.length) {
          entries.push({ typeName: 'Đồ giặt', typeIndex: 1, typeTotal: 1 });
        }
        return entries;
      }

      function openPrintLabelsModal(orderId) {
        const order = orders.find(o => o.id === orderId);
        if (!order) return;
        modalPrintOrderId = order.id;
        const labelEntries = expandOrderToPerItemLabels(order);
        const itemCount = labelEntries.length;
        const totalPrintCount = itemCount + 2;
        const dueVN = formatDateVN(order.dueDate);
        const recvVN = formatShortTimeVN(order.receivedAt);
        const safeItems = (order.items && typeof order.items === 'object') ? order.items : {};
        const itemsSummary = getItemTypeNames({ items: safeItems }).filter(k => (safeItems[k] || 0) > 0).map(k => `${k}×${safeItems[k]}`).join(', ');
        document.getElementById('print-fallback-bar')?.classList.add('hidden');

        const _tplSz = getLabelTemplateConfig();
        const modalTitleEl = document.getElementById('modal-print-title');
        if (modalTitleEl) modalTitleEl.textContent = `Bảng In Tem Dán Đồ (${_tplSz.widthMm}×${_tplSz.heightMm}mm)`;
        document.getElementById('modal-print-subtitle').textContent =
          `${order.customerName} (${order.id}) • Tổng ${totalPrintCount} tem (${itemCount} dán đồ + 2 lưu sổ & khách)`;
        document.getElementById('btn-modal-go-deliver').classList.toggle('hidden', !canDeliver() || order.status === 'delivered');
        document.getElementById('ios-share-rescue-bar')?.classList.add('hidden');
        syncSmartPrintUI(totalPrintCount);

        const grid = document.getElementById('modal-labels-grid');
        grid.innerHTML = '';
        const qrPayload = buildOrderQRText(order);

        // 1. N tem dán phân loại từng món đồ
        labelEntries.forEach((entry, idx) => {
          const i = idx + 1;
          const card = document.createElement('div');
          card.className = 'label-60x40-preview';
          const qrId = `modal-qr-${i}`;
          card.innerHTML = `
            <div class="flex-1 min-w-0 flex flex-col justify-center gap-1">
              <div class="font-extrabold text-slate-900 text-sm leading-tight break-words">${escapeHtml(order.customerName)}</div>
              <div class="inline-flex items-center px-2 py-0.5 rounded bg-slate-900 text-white text-[11px] font-extrabold w-fit">
                ${escapeHtml(entry.typeName)} (${entry.typeIndex}/${entry.typeTotal})
              </div>
              <div class="flex items-center flex-wrap gap-1.5 mt-0.5">
                <span class="inline-flex items-center px-1.5 py-0.5 rounded border border-slate-900 text-[10px] font-bold text-slate-900">
                  SL: ${itemCount} (${i}/${itemCount})
                </span>
              </div>
              <div class="text-[10px] font-bold text-rose-600">Giao: ${dueVN}</div>
            </div>
            <div class="w-[84px] h-[84px] sm:w-[92px] sm:h-[92px] bg-white p-1 rounded-lg border border-slate-200 shrink-0 flex items-center justify-center overflow-hidden">
              <div id="${qrId}" class="qr-box w-full h-full"></div>
            </div>
          `;
          grid.appendChild(card);
          renderQRIntoElement(card.querySelector(`#${qrId}`), qrPayload, 140);
        });

        // 2. 2 tem cuối đầy đủ thông tin (Dùng chung dữ liệu chuẩn giữa Xem trước & Bản in 60×40mm)
        const extraCopies = getExtraLabelDefinitions(order, itemCount, itemsSummary);
        extraCopies.forEach((copy, cIdx) => {
          const card = document.createElement('div');
          card.className = 'label-60x40-preview !flex-col !items-stretch !justify-between !p-2.5 border-sky-400 bg-sky-50/20';
          const qrId = `modal-qr-extra-${cIdx}`;
          card.innerHTML = `
            <div class="flex items-center justify-between gap-1.5 pb-1 mb-1 border-b border-slate-300">
              <span class="px-1.5 py-0.5 rounded text-[9px] font-extrabold ${copy.badgeCls}">${escapeHtml(copy.tag)}</span>
              <span class="font-mono font-extrabold text-slate-700 text-[10px]">${escapeHtml(order.id)}</span>
            </div>
            <div class="flex items-center justify-between gap-2 flex-1 min-h-0">
              <div class="flex-1 min-w-0 flex flex-col justify-center gap-0.5 text-[10px] leading-tight">
                <div class="font-extrabold text-slate-900 text-xs truncate">${escapeHtml(order.customerName)}</div>
                <div class="text-slate-700 font-semibold truncate">SĐT: ${escapeHtml(order.customerPhone)}</div>
                <div class="text-sky-800 font-bold line-clamp-2">${escapeHtml(copy.itemsLine)}</div>
                <div class="text-slate-600 truncate">Nhận: ${escapeHtml(copy.createdShort)}</div>
                <div class="text-rose-600 font-bold truncate">Giao: ${escapeHtml(copy.dueFull)}</div>
              </div>
              <div class="w-[78px] flex flex-col items-center justify-center shrink-0 gap-0.5">
                <div class="w-[74px] h-[74px] bg-white p-0.5 rounded-lg border border-slate-200 flex items-center justify-center overflow-hidden">
                  <div id="${qrId}" class="qr-box w-full h-full"></div>
                </div>
                <span class="text-[8px] font-bold text-slate-500 text-center leading-tight">${escapeHtml(copy.caption)}</span>
              </div>
            </div>
            <div class="pt-1 mt-1 border-t border-dashed border-slate-300 text-[9px] text-slate-600 font-medium truncate">${escapeHtml(copy.footerLine)}</div>
          `;
          grid.appendChild(card);
          renderQRIntoElement(card.querySelector(`#${qrId}`), qrPayload, 160);
        });

        document.getElementById('modal-print-labels').classList.remove('hidden');
      }

      function getExtraLabelDefinitions(order, itemCount, itemsSummary) {
        const tpl = settings.labelTemplates || DEFAULT_SETTINGS.labelTemplates;
        const createdShort = formatCompactCreatedVN(order.receivedAt);
        const dueFull = formatDueDateWithWeekdayAndPeriod(order);
        const itemsLine = `${itemsSummary || 'Đồ giặt'} (SL:${itemCount})`;
        const shopFooter = order.note
          ? `GC: ${order.note} • ${settings.shopName}`
          : `${settings.shopName} • ${settings.shopPhone || ''}`;
        const custFooterLine = tpl.showAddress !== false
          ? `${settings.shopName} • ${settings.shopPhone || ''} • ${settings.shopAddress || ''}`
          : `${settings.shopName} • ${settings.shopPhone || ''}`;
        return [
          {
            tag: tpl.shopTitle || 'LƯU SỔ TIỆM',
            badgeCls: 'bg-amber-600 text-white',
            caption: 'Quét tra cứu đơn',
            createdShort,
            dueFull,
            itemsLine,
            footerLine: shopFooter,
            isCust: false
          },
          {
            tag: tpl.custTitle || 'PHIẾU KHÁCH GIỮ',
            badgeCls: 'bg-sky-600 text-white',
            caption: tpl.custFooter || 'Quét xem tình trạng',
            createdShort,
            dueFull,
            itemsLine,
            footerLine: custFooterLine,
            isCust: true
          }
        ];
      }

      function getLabelTemplateConfig() {
        const t = (settings && settings.labelTemplates) || DEFAULT_SETTINGS.labelTemplates;
        const clamp = (v, mn, mx, fb) => { const n = Number(v); return Number.isFinite(n) ? Math.min(mx, Math.max(mn, n)) : fb; };
        return {
          widthMm: clamp(t.widthMm, 35, 120, 60),
          heightMm: clamp(t.heightMm, 25, 100, 40),
          theme: t.theme || 'classic',
          fontScale: clamp(t.fontScale, 0.7, 1.5, 1),
          showBorder: t.showBorder !== false,
          shopTitle: t.shopTitle || 'LƯU SỔ TIỆM',
          custTitle: t.custTitle || 'PHIẾU KHÁCH GIỮ',
          custFooter: t.custFooter || 'Quét QR xem tình trạng & tiền',
          showAddress: t.showAddress !== false,
          lunarAlways: Boolean(t.lunarAlways),
          calendarMode: ['solar', 'both', 'lunar'].includes(t.calendarMode) ? t.calendarMode : (t.lunarAlways ? 'both' : 'solar'),
          btDensity: clamp(t.btDensity, 1, 15, 10),
          btGapMm: clamp(t.btGapMm, 0, 10, 2),
          nameSizeScale: clamp(t.nameSizeScale, 0.7, 1.5, 1),
          qtySizeScale: clamp(t.qtySizeScale, 0.7, 1.5, 1),
          metaSizeScale: clamp(t.metaSizeScale, 0.75, 1.4, 1),
          qrSizeScale: clamp(t.qrSizeScale, 0.75, 1.25, 1),
          nameWeight: [400, 500, 600, 700, 800, 900].includes(Number(t.nameWeight)) ? Number(t.nameWeight) : 900,
          qtyWeight: [400, 500, 600, 700, 800, 900].includes(Number(t.qtyWeight)) ? Number(t.qtyWeight) : 900,
          metaWeight: [400, 500, 600, 700, 800, 900].includes(Number(t.metaWeight)) ? Number(t.metaWeight) : 700,
          nameUppercase: Boolean(t.nameUppercase),
          itemBadgeStyle: ['solid', 'outline', 'plain'].includes(t.itemBadgeStyle) ? t.itemBadgeStyle : 'solid',
          showPhone: t.showPhone !== false,
          showItem: t.showItem !== false,
          showQty: t.showQty !== false,
          showDue: t.showDue !== false,
          showReceived: t.showReceived !== false,
          showOrderId: t.showOrderId !== false,
          showDivider: t.showDivider !== false,
          showStapleZone: t.showStapleZone !== false,
          staplePosition: ['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(t.staplePosition) ? t.staplePosition : 'top-left',
          stapleOffsetX: clamp(t.stapleOffsetX, -30, 30, 0),
          stapleOffsetY: clamp(t.stapleOffsetY, -30, 30, 0),
          fullShowPhone: t.fullShowPhone !== false,
          fullShowItems: t.fullShowItems !== false,
          fullShowDue: t.fullShowDue !== false,
          fullShowReceived: t.fullShowReceived !== false,
          fullShowDivider: t.fullShowDivider !== false,
          fullShowFooter: t.fullShowFooter !== false,
          qrPosition: ['right', 'left', 'top', 'bottom'].includes(t.qrPosition) ? t.qrPosition : 'right',
          infoAlign: ['left', 'center', 'right'].includes(t.infoAlign) ? t.infoAlign : 'left',
          infoValign: ['top', 'middle', 'bottom'].includes(t.infoValign) ? t.infoValign : 'top',
          qrOffsetX: clamp(t.qrOffsetX, -24, 24, 0),
          qrOffsetY: clamp(t.qrOffsetY, -24, 24, 0),
          infoOffsetX: clamp(t.infoOffsetX, -24, 24, 0),
          infoOffsetY: clamp(t.infoOffsetY, -24, 24, 0),
          fieldOrder: (() => {
            const valid = ['name', 'phone', 'item', 'qty', 'due', 'received'];
            const arr = Array.isArray(t.fieldOrder) ? t.fieldOrder.filter(k => valid.includes(k)) : [];
            valid.forEach(k => { if (!arr.includes(k)) arr.push(k); });
            return arr;
          })()
        };
      }

      function readLabelTemplateConfigFromForm() {
        const cur = getLabelTemplateConfig();
        const g = (id) => document.getElementById(id);
        const tplW = g('set-tpl-width');
        if (!tplW) return cur;
        return {
          ...cur,
          widthMm: Math.min(120, Math.max(35, parseInt(tplW.value, 10) || 60)),
          heightMm: Math.min(100, Math.max(25, parseInt(g('set-tpl-height')?.value, 10) || 40)),
          theme: g('set-tpl-theme')?.value || 'classic',
          fontScale: parseFloat(g('set-tpl-font-scale')?.value) || 1,
          showBorder: Boolean(g('set-tpl-show-border')?.checked),
          shopTitle: g('set-tpl-shop-title')?.value.trim() || 'LƯU SỔ TIỆM',
          custTitle: g('set-tpl-cust-title')?.value.trim() || 'PHIẾU KHÁCH GIỮ',
          custFooter: g('set-tpl-cust-footer')?.value.trim() || 'Quét QR xem tình trạng & tiền',
          showAddress: Boolean(g('set-tpl-show-addr')?.checked),
          calendarMode: ['solar', 'both', 'lunar'].includes(g('set-tpl-calendar-mode')?.value) ? g('set-tpl-calendar-mode').value : 'solar',
          lunarAlways: (g('set-tpl-calendar-mode')?.value === 'both'),
          btDensity: Math.min(15, Math.max(1, parseInt(g('set-bt-density')?.value, 10) || 10)),
          btGapMm: (() => { const v = parseInt(g('set-bt-gap')?.value, 10); return Number.isFinite(v) ? Math.min(10, Math.max(0, v)) : 2; })(),
          nameSizeScale: parseFloat(g('set-tpl-name-scale')?.value) || 1,
          qtySizeScale: parseFloat(g('set-tpl-qty-scale')?.value) || 1,
          metaSizeScale: parseFloat(g('set-tpl-meta-scale')?.value) || 1,
          qrSizeScale: parseFloat(g('set-tpl-qr-scale')?.value) || 1,
          nameWeight: parseInt(g('set-tpl-name-weight')?.value, 10) || 900,
          qtyWeight: parseInt(g('set-tpl-qty-weight')?.value, 10) || 900,
          metaWeight: parseInt(g('set-tpl-meta-weight')?.value, 10) || 700,
          nameUppercase: Boolean(g('set-tpl-name-upper')?.checked),
          itemBadgeStyle: g('set-tpl-item-style')?.value || 'solid',
          showPhone: g('set-tpl-show-phone') ? Boolean(g('set-tpl-show-phone').checked) : true,
          showItem: g('set-tpl-show-item') ? Boolean(g('set-tpl-show-item').checked) : true,
          showQty: g('set-tpl-show-qty') ? Boolean(g('set-tpl-show-qty').checked) : true,
          showDue: g('set-tpl-show-due') ? Boolean(g('set-tpl-show-due').checked) : true,
          showReceived: g('set-tpl-show-recv') ? Boolean(g('set-tpl-show-recv').checked) : true,
          showOrderId: g('set-tpl-show-order-id') ? Boolean(g('set-tpl-show-order-id').checked) : true,
          showDivider: g('set-tpl-show-divider') ? Boolean(g('set-tpl-show-divider').checked) : true,
          showStapleZone: g('set-tpl-show-staple') ? Boolean(g('set-tpl-show-staple').checked) : true,
          staplePosition: g('set-tpl-staple-pos')?.value || cur.staplePosition || 'top-left',
          stapleOffsetX: parseInt(g('set-tpl-staple-ox')?.value, 10) || 0,
          stapleOffsetY: parseInt(g('set-tpl-staple-oy')?.value, 10) || 0,
          fullShowPhone: g('set-tpl-full-show-phone') ? Boolean(g('set-tpl-full-show-phone').checked) : true,
          fullShowItems: g('set-tpl-full-show-items') ? Boolean(g('set-tpl-full-show-items').checked) : true,
          fullShowDue: g('set-tpl-full-show-due') ? Boolean(g('set-tpl-full-show-due').checked) : true,
          fullShowReceived: g('set-tpl-full-show-received') ? Boolean(g('set-tpl-full-show-received').checked) : true,
          fullShowDivider: g('set-tpl-full-show-divider') ? Boolean(g('set-tpl-full-show-divider').checked) : true,
          fullShowFooter: g('set-tpl-full-show-footer') ? Boolean(g('set-tpl-full-show-footer').checked) : true,
          qrPosition: g('set-tpl-qr-pos')?.value || cur.qrPosition || 'right',
          infoAlign: g('set-tpl-info-align')?.value || cur.infoAlign || 'left',
          infoValign: g('set-tpl-info-valign')?.value || cur.infoValign || 'top',
          qrOffsetX: parseInt(g('set-tpl-qr-ox')?.value, 10) || 0,
          qrOffsetY: parseInt(g('set-tpl-qr-oy')?.value, 10) || 0,
          infoOffsetX: parseInt(g('set-tpl-info-ox')?.value, 10) || 0,
          infoOffsetY: parseInt(g('set-tpl-info-oy')?.value, 10) || 0,
          fieldOrder: Array.isArray(cur.fieldOrder) ? cur.fieldOrder.slice() : ['name', 'phone', 'item', 'qty', 'due', 'received']
        };
      }

      const LABEL_FIELD_META = {
        name: 'Tên khách',
        phone: 'SĐT',
        item: 'Tên món',
        qty: 'Số lượng',
        due: 'Ngày giao',
        received: 'Giờ nhận'
      };

      function renderLabelFieldOrderControls() {
        const host = document.getElementById('set-tpl-field-order-list');
        if (!host) return;
        const cfg = getLabelTemplateConfig();
        const orderArr = cfg.fieldOrder || ['name', 'phone', 'item', 'qty', 'due', 'received'];
        host.innerHTML = orderArr.map((key, idx) => `
          <div class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 border border-slate-300 text-[11px] font-bold text-slate-800">
            <span>${idx + 1}. ${LABEL_FIELD_META[key] || key}</span>
            <button type="button" data-fo-move="${key}" data-fo-dir="-1" ${idx === 0 ? 'disabled' : ''} class="px-1 rounded hover:bg-sky-100 text-sky-700 disabled:opacity-30" title="Đưa lên">▲</button>
            <button type="button" data-fo-move="${key}" data-fo-dir="1" ${idx === orderArr.length - 1 ? 'disabled' : ''} class="px-1 rounded hover:bg-sky-100 text-sky-700 disabled:opacity-30" title="Đưa xuống">▼</button>
          </div>
        `).join('');
        host.querySelectorAll('[data-fo-move]').forEach(btn => {
          btn.addEventListener('click', () => {
            const key = btn.getAttribute('data-fo-move');
            const dir = parseInt(btn.getAttribute('data-fo-dir'), 10) || 0;
            const curCfg = readLabelTemplateConfigFromForm();
            const arr = curCfg.fieldOrder.slice();
            const i = arr.indexOf(key);
            const j = i + dir;
            if (i < 0 || j < 0 || j >= arr.length) return;
            const tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
            settings.labelTemplates = { ...curCfg, fieldOrder: arr };
            saveSettingsSafe(true);
            renderLabelFieldOrderControls();
            renderAdminLabelLivePreview();
            maybeAutoSyncDrive();
          });
        });
      }

      function renderAdminLabelLivePreview() {
        const prevCanvas = document.getElementById('admin-label-live-preview-canvas');
        if (!prevCanvas) return;
        const cfg = readLabelTemplateConfigFromForm();
        const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = Math.round(v * 100) + '%'; };
        setTxt('val-tpl-name-scale', cfg.nameSizeScale);
        setTxt('val-tpl-qty-scale', cfg.qtySizeScale);
        setTxt('val-tpl-meta-scale', cfg.metaSizeScale);
        setTxt('val-tpl-qr-scale', cfg.qrSizeScale);
        const setRaw = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = (v > 0 ? '+' : '') + v; };
        setRaw('val-tpl-qr-ox', cfg.qrOffsetX);
        setRaw('val-tpl-qr-oy', cfg.qrOffsetY);
        setRaw('val-tpl-info-ox', cfg.infoOffsetX);
        setRaw('val-tpl-info-oy', cfg.infoOffsetY);
        setRaw('val-tpl-staple-ox', cfg.stapleOffsetX);
        setRaw('val-tpl-staple-oy', cfg.stapleOffsetY);
        try {
          const sampleOrder = {
            id: 'NT-261215-001',
            customerName: 'Nguyễn Thị Lan',
            customerPhone: '0905123456',
            items: { 'Quần áo': 2, 'Mền': 1 },
            totalQty: 3,
            dueDate: getTodayISO(1),
            duePeriod: 'morning',
            receivedAt: new Date().toISOString(),
            status: 'pending'
          };
          const sampleEntry = { typeName: 'Quần áo', typeIndex: 1, typeTotal: 2 };
          const qrTxt = buildOrderQRText(sampleOrder);
          const prevKind = window.__adminLabelPreviewKind || 'item';
          let rendered = null;
          if (prevKind === 'shop' || prevKind === 'customer') {
            const prevCopies = getExtraLabelDefinitions(sampleOrder, 3, 'Quần áo×2, Mền×1');
            const chosenCopy = prevKind === 'shop' ? prevCopies[0] : (prevCopies[1] || prevCopies[0]);
            rendered = renderFullCopyLabelCanvas203(sampleOrder, chosenCopy, qrTxt, cfg, 1);
          } else {
            rendered = renderItemLabelCanvas203(sampleOrder, sampleEntry, 0, 3, qrTxt, cfg, 1);
          }
          if (rendered && rendered.canvas) {
            prevCanvas.width = rendered.canvas.width;
            prevCanvas.height = rendered.canvas.height;
            const pctx = prevCanvas.getContext('2d');
            pctx.clearRect(0, 0, prevCanvas.width, prevCanvas.height);
            pctx.drawImage(rendered.canvas, 0, 0);
          }
        } catch (e) {}
      }

      let _isPrintJobActive = false;
      let _lastPrintJobPayload = { html: '', css: '', title: 'In tem - Tiệm giặt ủi Ngọc Trí', fallbackBarId: '' };

      function buildLabelPrintStyleSheet(cfg) {
        const qrItemMm = Math.max(14, Math.min(34, Math.round(cfg.heightMm * 0.68 * (cfg.qrSizeScale || 1))));
        const qrFullMm = Math.max(13, Math.min(30, Math.round(cfg.heightMm * 0.56 * (cfg.qrSizeScale || 1))));
        const borderCss = cfg.showBorder ? (cfg.theme === 'framed' ? '0.6mm solid #000' : '0.3mm solid #000') : 'none';
        const nameSizePt = (cfg.theme === 'compact' ? 15.2 : 14.2) * cfg.fontScale * (cfg.nameSizeScale || 1);
        const qtySizePt = 11.2 * cfg.fontScale * (cfg.qtySizeScale || 1);
        const itemSizePt = 10 * cfg.fontScale * (cfg.qtySizeScale || 1);
        const metaSizePt = 7.8 * cfg.fontScale * (cfg.metaSizeScale || 1);
        const fullNamePt = (cfg.theme === 'compact' ? 11.5 : 10.8) * cfg.fontScale * (cfg.nameSizeScale || 1);
        const fullBodyPt = (cfg.theme === 'compact' ? 6.6 : 6.3) * cfg.fontScale * (cfg.metaSizeScale || 1);
        const itemBadgeCss = cfg.itemBadgeStyle === 'outline'
          ? 'background:#ffffff !important;color:#000000 !important;border:0.35mm solid #000000 !important;'
          : (cfg.itemBadgeStyle === 'plain'
            ? 'background:transparent !important;color:#000000 !important;border:none !important;padding:0 !important;'
            : 'background:#000000 !important;color:#ffffff !important;border:0.3mm solid #000000 !important;');
        const safeHeightMm = Math.max(20, Number((cfg.heightMm - 0.5).toFixed(1)));
        return `
          @page { size: ${cfg.widthMm}mm ${cfg.heightMm}mm; margin: 0; }
          @media print {
            * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; box-sizing: border-box !important; }
            html, body { background: #ffffff !important; margin: 0 !important; padding: 0 !important; width: auto !important; height: auto !important; min-height: 0 !important; max-width: none !important; overflow: visible !important; overflow-x: visible !important; }
            body > *:not(#print-area), #app-shell, #auth-gate-screen, #customer-track-screen, #modal-print-labels, #modal-extra-labels, #modal-admin-login, #modal-scanner, #modal-order-quick-info, #modal-confirm, #toast-container, #safe-update-banner, #ios-print-sheet-screen, .no-print { display: none !important; visibility: hidden !important; }
            #print-area { display: block !important; visibility: visible !important; position: static !important; opacity: 1 !important; width: ${cfg.widthMm}mm !important; margin: 0 !important; padding: 0 !important; background: #ffffff !important; }
            .print-label-60x40, .print-label-full { width: ${cfg.widthMm}mm !important; height: ${safeHeightMm}mm !important; max-height: ${cfg.heightMm}mm !important; border: ${borderCss} !important; }
            .print-label-name { font-size: ${nameSizePt.toFixed(1)}pt !important; font-weight: ${cfg.nameWeight || 900} !important; ${cfg.nameUppercase ? 'text-transform: uppercase !important;' : ''} }
            .print-label-item { font-size: ${itemSizePt.toFixed(1)}pt !important; font-weight: ${cfg.qtyWeight || 900} !important; ${itemBadgeCss} }
            .print-label-qty { font-size: ${qtySizePt.toFixed(1)}pt !important; font-weight: ${cfg.qtyWeight || 900} !important; }
            .print-label-phone, .print-label-due { font-size: ${metaSizePt.toFixed(1)}pt !important; font-weight: ${cfg.metaWeight || 700} !important; }
            .print-label-qr-col { ${cfg.showDivider === false ? 'border-left: none !important; padding-left: 0.4mm !important;' : ''} }
            .print-label-qr, .print-label-qr img, .print-label-qr svg { width: ${qrItemMm}mm !important; height: ${qrItemMm}mm !important; }
            .print-full-left { font-size: ${fullBodyPt.toFixed(1)}pt !important; }
            .print-full-name { font-size: ${fullNamePt.toFixed(1)}pt !important; }
            .print-full-qr-col { width: ${qrFullMm + 1}mm !important; }
            .print-full-qr, .print-full-qr img, .print-full-qr svg { width: ${qrFullMm}mm !important; height: ${qrFullMm}mm !important; }
          }
        `;
      }

      function buildStandalonePrintDocHtml(bodyHtml, dynamicCss, docTitle) {
        const basePrintCss = Array.from(document.querySelectorAll('head style'))
          .filter(s => s.id !== 'dynamic-page-style')
          .map(s => s.textContent || '')
          .join('\n');
        return `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width,initial-scale=1.0" /><title>${escapeHtml(docTitle || 'In tem')}</title><style>${basePrintCss}</style><style>${dynamicCss || ''}</style><style>
          @media screen {
            body { margin: 0; padding: 14px; background: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Inter', sans-serif; }
            .fb-toolbar { position: sticky; top: 0; z-index: 10; background: #0f172a; color: #fff; padding: 10px 14px; border-radius: 12px; margin-bottom: 14px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
            .fb-toolbar button { background: #0284c7; color: #fff; border: 0; padding: 8px 16px; border-radius: 8px; font-weight: 700; font-size: 14px; cursor: pointer; }
            .print-sheet-root { display: flex !important; flex-direction: column; align-items: center; gap: 10px; background: transparent !important; width: auto !important; }
            .print-label-60x40, .print-label-full { background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.12); page-break-after: auto; break-after: auto; }
          }
        </style></head><body><div class="fb-toolbar no-print"><span><strong>${escapeHtml(docTitle || 'Bản in tem')}</strong></span><button type="button" onclick="window.print()">🖨️ In ngay</button></div><div id="print-area" class="print-sheet-root">${bodyHtml}</div></body></html>`;
      }

      function encodePrintSheetHash(payload) {
        try {
          let rawHtml = String(payload.html || '');
          // Deduplicate repeated inline SVG QR across labels so URL hash stays tiny (~2-3KB)
          let qrSvg = '';
          const svgMatch = rawHtml.match(/<svg[\s\S]*?<\/svg>/i);
          if (svgMatch && svgMatch[0]) {
            qrSvg = svgMatch[0];
            rawHtml = rawHtml.split(qrSvg).join('@@QR_SVG@@');
          }
          const compact = JSON.stringify({
            t: String(payload.title || 'In tem - Tiệm giặt ủi Ngọc Trí').slice(0, 120),
            c: String(payload.css || ''),
            h: rawHtml,
            q: qrSvg
          });
          const b64 = utf8ToBase64(compact).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
          return '#print-sheet=' + b64;
        } catch (e) {
          return '';
        }
      }

      function decodePrintSheetHash(hashStr) {
        try {
          const m = String(hashStr || '').match(/^#print-sheet=([A-Za-z0-9\-_]+)$/);
          if (!m) return null;
          let b64 = m[1].replace(/-/g, '+').replace(/_/g, '/');
          while (b64.length % 4) b64 += '=';
          const obj = JSON.parse(decodeBase64Utf8(b64));
          if (!obj || typeof obj.h !== 'string') return null;
          const restoredHtml = obj.q ? obj.h.split('@@QR_SVG@@').join(obj.q) : obj.h;
          return { title: obj.t || 'In tem - Tiệm giặt ủi Ngọc Trí', css: obj.c || '', html: restoredHtml };
        } catch (e) {
          return null;
        }
      }

      function checkHashPrintSheetRoute() {
        const parsed = decodePrintSheetHash(window.location.hash || '');
        if (!parsed) return false;
        const sheetScreen = document.getElementById('ios-print-sheet-screen');
        const appShell = document.getElementById('app-shell');
        const authGate = document.getElementById('auth-gate-screen');
        const trackScreen = document.getElementById('customer-track-screen');
        const printArea = document.getElementById('print-area');
        if (!sheetScreen || !printArea) return false;

        if (appShell) appShell.classList.add('hidden');
        if (authGate) authGate.classList.add('hidden');
        if (trackScreen) trackScreen.classList.add('hidden');
        sheetScreen.classList.remove('hidden');

        document.title = parsed.title;
        const titleEl = document.getElementById('ios-print-sheet-title');
        if (titleEl) titleEl.textContent = parsed.title;

        let dynStyle = document.getElementById('dynamic-page-style');
        if (!dynStyle) {
          dynStyle = document.createElement('style');
          dynStyle.id = 'dynamic-page-style';
          document.head.appendChild(dynStyle);
        }
        dynStyle.textContent = parsed.css;
        if (dynStyle.parentNode === document.head && document.head.lastElementChild !== dynStyle) {
          document.head.appendChild(dynStyle);
        }

        printArea.innerHTML = parsed.html;
        const previewEl = document.getElementById('ios-print-sheet-preview');
        if (previewEl) {
          previewEl.innerHTML = parsed.html;
          previewEl.querySelectorAll('.print-label-60x40, .print-label-full, .print-receipt').forEach(el => {
            el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.12)';
          });
        }

        const btnPrintNow = document.getElementById('btn-ios-sheet-print-now');
        if (btnPrintNow && !btnPrintNow.dataset.bound) {
          btnPrintNow.dataset.bound = '1';
          btnPrintNow.addEventListener('click', () => {
            void printArea.offsetHeight;
            window.print();
          });
        }
        const btnCloseSheet = document.getElementById('btn-ios-sheet-close');
        if (btnCloseSheet && !btnCloseSheet.dataset.bound) {
          btnCloseSheet.dataset.bound = '1';
          btnCloseSheet.addEventListener('click', () => {
            try { window.close(); } catch (_) {}
            // If opened in same tab, go back to main app
            window.location.hash = '';
            window.location.reload();
          });
        }
        return true;
      }

      function openFallbackPrintWindow() {
        const payload = _lastPrintJobPayload;
        if (!payload || !payload.html) {
          showToast('Chưa có dữ liệu tem để in.', 'warning');
          return false;
        }
        const isIOS = /iPad|iPhone|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        // On HTTPS (especially iPhone/iPad Standalone Home Screen PWA), open a REAL same-origin #print-sheet URL
        // so iOS opens SFSafariViewController with FULL AirPrint support (blob: URLs fail across iOS PWA process boundary!)
        if (/^https?:$/i.test(window.location.protocol)) {
          const hashPart = encodePrintSheetHash(payload);
          if (hashPart && hashPart.length < 120000) {
            const targetUrl = window.location.origin + window.location.pathname + hashPart;
            let opened = null;
            try { opened = window.open(targetUrl, '_blank', 'noopener'); } catch (_) {}
            if (!opened) {
              const a = document.createElement('a');
              a.href = targetUrl;
              a.target = '_blank';
              a.rel = 'noopener noreferrer';
              document.body.appendChild(a);
              a.click();
              a.remove();
            }
            return true;
          }
        }
        // Local file:// or oversized payload fallback -> blob HTML tab
        const docHtml = buildStandalonePrintDocHtml(payload.html, payload.css, payload.title);
        try {
          const blob = new Blob([docHtml], { type: 'text/html;charset=utf-8' });
          const blobUrl = URL.createObjectURL(blob);
          const win = window.open(blobUrl, '_blank', 'noopener');
          if (win) {
            setTimeout(() => { try { URL.revokeObjectURL(blobUrl); } catch (_) {} }, 120000);
            return true;
          }
          showToast(isIOS
            ? 'Hãy mở web bằng trình duyệt Safari (không mở từ Màn hình chính) để in AirPrint.'
            : 'Trình duyệt đang chặn mở cửa sổ mới.', 'warning');
          return false;
        } catch (e) {
          showToast('Không thể mở trang in dự phòng: ' + (e && e.message ? e.message : ''), 'error');
          return false;
        }
      }

      function waitForPrintImagesReady(printArea, timeoutMs = 1800) {
        if (!printArea) return null;
        const pendingImgs = Array.from(printArea.querySelectorAll('img')).filter(img => !img.complete || img.naturalWidth === 0);
        if (!pendingImgs.length) return null;
        const waitImgs = Promise.all(pendingImgs.map(img => new Promise(res => {
          const done = () => {
            if (typeof img.decode === 'function') {
              img.decode().catch(() => {}).finally(res);
            } else {
              res();
            }
          };
          if (img.complete) { done(); return; }
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', res, { once: true });
        })));
        const waitFonts = (document.fonts && document.fonts.ready) ? document.fonts.ready.catch(() => {}) : Promise.resolve();
        const cap = new Promise(res => setTimeout(res, timeoutMs));
        return Promise.race([Promise.all([waitImgs, waitFonts]), cap]);
      }

      function invokeSafePrint(printArea, options = {}) {
        if (_isPrintJobActive) return;
        _isPrintJobActive = true;

        const fallbackBarId = options.fallbackBarId || '';
        const fallbackBar = fallbackBarId ? document.getElementById(fallbackBarId) : null;
        if (fallbackBar) fallbackBar.classList.add('hidden');

        // Đảm bảo #dynamic-page-style nằm cuối <head> để thắng CSS Tailwind CDN khi in
        let dynStyle = document.getElementById('dynamic-page-style');
        if (!dynStyle) {
          dynStyle = document.createElement('style');
          dynStyle.id = 'dynamic-page-style';
          document.head.appendChild(dynStyle);
        } else if (dynStyle.parentNode === document.head && document.head.lastElementChild !== dynStyle) {
          document.head.appendChild(dynStyle);
        }

        _lastPrintJobPayload = {
          html: printArea ? printArea.innerHTML : '',
          css: dynStyle ? dynStyle.textContent : '',
          title: options.title || document.title,
          fallbackBarId
        };

        const isIOS = /iPad|iPhone|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        const isStandalone = window.navigator.standalone === true || (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches);

        // 1. iPhone / iPad mở từ Màn hình chính (Home Screen Standalone PWA):
        // Apple WebApp.app chặn/bỏ qua im lặng window.print() -> mở thẳng trang in chuẩn #print-sheet trên Safari AirPrint!
        if (isIOS && isStandalone) {
          _isPrintJobActive = false;
          openFallbackPrintWindow();
          if (fallbackBar) fallbackBar.classList.remove('hidden');
          return;
        }

        let printDialogSeen = false;
        const onBeforePrint = () => {
          printDialogSeen = true;
          if (fallbackBar) fallbackBar.classList.add('hidden');
        };
        function onAfterPrint() {
          printDialogSeen = true;
          unlock();
        }
        function unlock() {
          _isPrintJobActive = false;
          window.removeEventListener('beforeprint', onBeforePrint);
          window.removeEventListener('afterprint', onAfterPrint);
        }
        window.addEventListener('beforeprint', onBeforePrint, { once: true });
        window.addEventListener('afterprint', onAfterPrint, { once: true });
        setTimeout(unlock, 1200);

        const triggerNativePrint = () => {
          if (printArea) { void printArea.offsetHeight; }
          try {
            window.print();
          } catch (e) {
            unlock();
            if (fallbackBar) fallbackBar.classList.remove('hidden');
            showToast('Không thể mở hộp thoại in: ' + (e && e.message ? e.message : 'Trình duyệt từ chối'), 'error');
            return;
          }
          // Trên iPhone/iPad Safari: nếu Safari im lặng không mở hộp thoại sau 650ms, CHỈ hiện thanh nút dự phòng (tuyệt đối KHÔNG gọi in lần 2!)
          if (isIOS && fallbackBar) {
            setTimeout(() => {
              if (!printDialogSeen) {
                fallbackBar.classList.remove('hidden');
                if (fallbackBarId === 'print-fallback-bar') {
                  document.getElementById('modal-print-labels')?.classList.remove('hidden');
                }
              }
            }, 650);
          }
        };

        // 2. Trên iPhone/iPad Safari thường: BẮT BUỘC gọi window.print() ĐỒNG BỘ 100% trong cú chạm tay
        // (nếu chờ Promise bất đồng bộ, iOS Safari sẽ hủy user gesture và chặn im lặng!)
        if (isIOS) {
          triggerNativePrint();
          return;
        }

        // 3. Trên Desktop / Android: nếu có ảnh ngoài chưa tải xong (VietQR), chờ img.decode() tối đa 1.8s rồi gọi in
        const waitPromise = waitForPrintImagesReady(printArea, 1800);
        if (waitPromise) {
          waitPromise.finally(triggerNativePrint);
        } else {
          triggerNativePrint();
        }
      }

      function executePrint60x40(orderId) {
        try {
          const order = orders.find(o => o.id === orderId);
          if (!order) {
            showToast('Không tìm thấy đơn hàng để in tem.', 'error');
            return;
          }
          const safeItems = (order.items && typeof order.items === 'object') ? order.items : {};
          const labelEntries = expandOrderToPerItemLabels(order);
          const itemCount = labelEntries.length;
          const itemsSummary = getItemTypeNames({ items: safeItems }).filter(k => (safeItems[k] || 0) > 0).map(k => `${k}×${safeItems[k]}`).join(', ');
          const qrPayload = buildOrderQRText(order);
          const cfg = getLabelTemplateConfig();

          let dynStyle = document.getElementById('dynamic-page-style');
          if (!dynStyle) {
            dynStyle = document.createElement('style');
            dynStyle.id = 'dynamic-page-style';
            document.head.appendChild(dynStyle);
          }
          dynStyle.textContent = buildLabelPrintStyleSheet(cfg);

          const printArea = document.getElementById('print-area');
          if (!printArea) {
            showToast('Không tìm thấy vùng in trên trang.', 'error');
            return;
          }
          printArea.innerHTML = '';
          const qrMarkup = generateQrMarkupForPrint(qrPayload, 180);

          // 1. N tem dán phân biệt từng món đồ (QR vector SVG không cần chờ giải mã ảnh)
          const frag = document.createDocumentFragment();
          labelEntries.forEach((entry, idx) => {
            const i = idx + 1;
            const label = document.createElement('div');
            label.className = 'print-label-60x40';
            const dispName = cfg.nameUppercase ? String(order.customerName || 'Khách lẻ').toUpperCase() : (order.customerName || 'Khách lẻ');
            const nameLen = dispName.trim().length;
            const smartNameFactor = nameLen <= 10 ? 1 : (nameLen <= 16 ? 0.86 : (nameLen <= 24 ? 0.74 : 0.64));
            const baseNamePt = 13.5 * (cfg.fontScale || 1) * (cfg.nameSizeScale || 1);
            const itemTxt = `${entry.typeName} (${entry.typeIndex}/${entry.typeTotal})`;
            const smartItemFactor = itemTxt.length <= 15 ? 1 : (itemTxt.length <= 24 ? 0.84 : 0.74);
            const baseItemPt = 8.4 * (cfg.fontScale || 1) * (cfg.qtySizeScale || 1);
            const fieldHtmlMap = {
              name: `<div class="print-label-name" style="font-size:${(baseNamePt * smartNameFactor).toFixed(1)}pt;line-height:1.08;">${escapeHtml(dispName)}</div>`,
              phone: (cfg.showPhone && order.customerPhone) ? `<div class="print-label-phone">SĐT: ${escapeHtml(order.customerPhone)}</div>` : '',
              item: cfg.showItem ? `<div class="print-label-item" style="font-size:${(baseItemPt * smartItemFactor).toFixed(1)}pt;">${escapeHtml(itemTxt)}</div>` : '',
              qty: cfg.showQty ? `<div class="print-label-qty">SL: ${itemCount} (Tem ${i}/${itemCount})</div>` : '',
              due: cfg.showDue ? `<div class="print-label-due">Giao: ${escapeHtml(formatDueDateWithWeekdayAndPeriod(order))}</div>` : '',
              received: cfg.showReceived ? `<div style="font-size:${(6 * (cfg.metaSizeScale || 1)).toFixed(1)}pt;color:#111;font-weight:${cfg.metaWeight || 600};">Nhận: ${escapeHtml(formatCompactCreatedVN(order.receivedAt))}</div>` : ''
            };
            const orderedHtml = (cfg.fieldOrder || ['name', 'phone', 'item', 'qty', 'due', 'received']).map(k => fieldHtmlMap[k] || '').join('');
            const flexDir = cfg.qrPosition === 'left' ? 'row-reverse' : (cfg.qrPosition === 'top' ? 'column-reverse' : (cfg.qrPosition === 'bottom' ? 'column' : 'row'));
            const alignItemsCss = cfg.infoAlign === 'center' ? 'center' : (cfg.infoAlign === 'right' ? 'flex-end' : 'flex-start');
            const justifyCss = cfg.infoValign === 'middle' ? 'center' : (cfg.infoValign === 'bottom' ? 'flex-end' : 'flex-start');
            label.style.flexDirection = flexDir;
            const stPos = ['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(cfg.staplePosition) ? cfg.staplePosition : 'top-left';
            const stOxMm = ((Number(cfg.stapleOffsetX) || 0) * 0.125).toFixed(2);
            const stOyMm = ((Number(cfg.stapleOffsetY) || 0) * 0.125).toFixed(2);
            const stPosCss = (stPos.startsWith('bottom') ? 'bottom:1.6mm;' : 'top:1.6mm;') + (stPos.endsWith('right') ? 'right:1.6mm;' : 'left:1.6mm;');
            const stapleDotHtml = cfg.showStapleZone !== false
              ? `<div style="position:absolute;${stPosCss}width:5mm;height:5mm;border:0.35mm solid #000;border-radius:50%;box-sizing:border-box;display:flex;align-items:center;justify-content:center;transform:translate(${stOxMm}mm,${stOyMm}mm);pointer-events:none;z-index:2;"><div style="width:1.1mm;height:1.1mm;border-radius:50%;background:#000;"></div></div>`
              : '';
            const useWrapFloat = (cfg.showStapleZone !== false && stPos.startsWith('top') && cfg.qrPosition !== 'left' && cfg.qrPosition !== 'top');
            const floatSide = stPos.endsWith('right') ? 'right' : 'left';
            const stapleFloatSpacer = useWrapFloat
              ? `<div style="float:${floatSide};width:6.2mm;height:5.6mm;margin-${floatSide === 'left' ? 'right' : 'left'}:1mm;"></div>`
              : '';
            label.style.position = 'relative';
            label.innerHTML = `
              ${stapleDotHtml}
              <div class="print-label-info" style="display:block;text-align:${cfg.infoAlign || 'left'};transform:translate(${Math.round((cfg.infoOffsetX || 0) * 0.25)}mm, ${Math.round((cfg.infoOffsetY || 0) * 0.25)}mm);">
                ${stapleFloatSpacer}
                ${orderedHtml}
              </div>
              <div class="print-label-qr-col" style="transform:translate(${Math.round((cfg.qrOffsetX || 0) * 0.25)}mm, ${Math.round((cfg.qrOffsetY || 0) * 0.25)}mm);${cfg.qrPosition === 'left' ? 'border-left:none;padding-left:0;border-right:' + (cfg.showDivider === false ? 'none' : '0.25mm solid #000') + ';padding-right:1.4mm;' : (cfg.qrPosition === 'top' || cfg.qrPosition === 'bottom' ? 'border-left:none;padding-left:0;' : '')}">
                <div class="print-label-qr">${qrMarkup}</div>
                ${cfg.showOrderId ? `<div class="print-label-qr-id">${escapeHtml(order.id || '')}</div>` : ''}
              </div>
            `;
            frag.appendChild(label);
          });

          // 2. 2 tem cuối đầy đủ thông tin (Lưu tiệm & Gửi khách — áp dụng 100% Trình Tùy Biến Tem Admin v9.1.5)
          const extraCopies = getExtraLabelDefinitions(order, itemCount, itemsSummary);
          extraCopies.forEach((copy) => {
            const label = document.createElement('div');
            label.className = 'print-label-full';
            const fullDispName = cfg.nameUppercase ? String(order.customerName || 'Khách lẻ').toUpperCase() : (order.customerName || 'Khách lẻ');
            let itemsAdded = false;
            const fullOrderedHtml = (cfg.fieldOrder || ['name', 'phone', 'item', 'qty', 'due', 'received']).map(k => {
              if (k === 'name') return `<div class="print-full-name" style="font-weight:${cfg.nameWeight || 900};">${escapeHtml(fullDispName)}</div>`;
              if (k === 'phone' && cfg.fullShowPhone !== false && order.customerPhone) return `<div class="print-full-line" style="font-weight:${cfg.metaWeight || 700};">SĐT: <strong>${escapeHtml(order.customerPhone)}</strong></div>`;
              if ((k === 'item' || k === 'qty') && !itemsAdded && cfg.fullShowItems !== false) {
                itemsAdded = true;
                return `<div class="print-full-items" style="font-size:${(8.2 * cfg.fontScale * (cfg.qtySizeScale || 1)).toFixed(1)}pt;font-weight:${cfg.qtyWeight || 900};">${escapeHtml(copy.itemsLine)}</div>`;
              }
              if (k === 'due' && cfg.fullShowDue !== false) return `<div class="print-full-line" style="font-weight:${cfg.metaWeight || 700};"><strong>Giao: ${escapeHtml(copy.dueFull)}</strong></div>`;
              if (k === 'received' && cfg.fullShowReceived !== false) return `<div class="print-full-line" style="font-weight:${Math.min(cfg.metaWeight || 700, 700)};">Nhận: ${escapeHtml(copy.createdShort)}</div>`;
              return '';
            }).join('');
            const fullFlexDir = cfg.qrPosition === 'left' ? 'row-reverse' : (cfg.qrPosition === 'top' ? 'column-reverse' : (cfg.qrPosition === 'bottom' ? 'column' : 'row'));
            const fullAlignCss = cfg.infoAlign === 'center' ? 'center' : (cfg.infoAlign === 'right' ? 'flex-end' : 'flex-start');
            const fullJustifyCss = cfg.infoValign === 'middle' ? 'center' : (cfg.infoValign === 'bottom' ? 'flex-end' : 'flex-start');
            label.innerHTML = `
              <div class="print-full-header">
                <span class="print-full-tag">${escapeHtml(copy.tag)}</span>
                <span class="print-full-id">${escapeHtml(order.id)}</span>
              </div>
              <div class="print-full-body" style="flex-direction:${fullFlexDir};">
                <div class="print-full-left" style="align-items:${fullAlignCss};justify-content:${fullJustifyCss};text-align:${cfg.infoAlign || 'left'};transform:translate(${Math.round((cfg.infoOffsetX || 0) * 0.25)}mm, ${Math.round((cfg.infoOffsetY || 0) * 0.25)}mm);">
                  ${fullOrderedHtml}
                </div>
                <div class="print-full-qr-col" style="transform:translate(${Math.round((cfg.qrOffsetX || 0) * 0.25)}mm, ${Math.round((cfg.qrOffsetY || 0) * 0.25)}mm);">
                  <div class="print-full-qr">${qrMarkup}</div>
                  <div class="print-full-qr-cap">${escapeHtml(copy.caption)}</div>
                </div>
              </div>
              ${cfg.fullShowFooter !== false ? `<div class="print-full-footer">${escapeHtml(copy.footerLine)}</div>` : ''}
            `;
            frag.appendChild(label);
          });
          printArea.appendChild(frag);

          invokeSafePrint(printArea, {
            title: `In tem ${order.customerName || order.id} (${order.id})`,
            fallbackBarId: 'print-fallback-bar'
          });
        } catch (err) {
          console.error('executePrint60x40 error:', err);
          showToast('Lỗi tạo bản in tem: ' + (err && err.message ? err.message : 'Không xác định'), 'error');
        }
      }


      // ============================================================
      // 11B. IN THÊM TEM LẺ (BỔ SUNG ĐỒ / THẤT LẠC TEM CŨ)
      // ============================================================
      function getExtraLabelTypeOptions() {
        return [...getItemTypeNames(), 'Đồ bổ sung'];
      }

      function openExtraLabelsModal(orderId, defaultMode = 'reprint') {
        const order = orders.find(o => o.id === orderId);
        if (!order) return;
        const _allT = getItemTypeNames(order); const firstType = _allT.find(k => (Number(order.items && order.items[k]) || 0) > 0) || _allT[0];
        extraPrintState = {
          orderId: order.id,
          mode: defaultMode === 'supplement' ? 'supplement' : 'reprint',
          itemType: firstType,
          itemQty: 1,
          addToOrder: defaultMode === 'supplement',
          includeShopStub: false,
          includeCustStub: false
        };

        const itemsSummary = getItemTypeNames(order).filter(k => (order.items && order.items[k] || 0) > 0).map(k => `${k}×${order.items[k]}`).join(', ');
        const subEl = document.getElementById('extra-modal-subtitle');
        if (subEl) {
          subEl.textContent = `${order.customerName} (${order.id}) • Hiện có: ${itemsSummary || 'Đồ giặt'} (Tổng ${order.totalQty || 0})`;
        }

        const qtyInp = document.getElementById('inp-extra-label-qty');
        if (qtyInp) qtyInp.value = String(extraPrintState.itemQty);
        const chkAdd = document.getElementById('chk-extra-add-to-order');
        if (chkAdd) chkAdd.checked = extraPrintState.addToOrder;
        const chkShop = document.getElementById('chk-extra-shop-stub');
        if (chkShop) chkShop.checked = false;
        const chkCust = document.getElementById('chk-extra-cust-stub');
        if (chkCust) chkCust.checked = false;

        renderExtraLabelsControlsAndPreview();
        document.getElementById('extra-print-fallback-bar')?.classList.add('hidden');
        const modal = document.getElementById('modal-extra-labels');
        if (modal) modal.classList.remove('hidden');
        safeLucideIcons();
      }

      function renderExtraLabelsControlsAndPreview() {
        const order = orders.find(o => o.id === extraPrintState.orderId);
        if (!order) return;

        // Mode pill styles
        document.querySelectorAll('.extra-mode-btn').forEach(btn => {
          const active = btn.dataset.extraMode === extraPrintState.mode;
          btn.className = active
            ? 'extra-mode-btn py-2.5 px-3 rounded-xl border-2 border-amber-500 bg-amber-50 text-amber-900 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all'
            : 'extra-mode-btn py-2.5 px-3 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-xs font-bold flex items-center justify-center gap-1.5 transition-all';
        });

        // Item type pills
        const pillsWrap = document.getElementById('extra-item-type-pills');
        if (pillsWrap) {
          pillsWrap.innerHTML = getExtraLabelTypeOptions().map(t => {
            const active = t === extraPrintState.itemType;
            const curQty = (order.items && order.items[t]) ? ` (${order.items[t]})` : '';
            return `<button type="button" data-extra-item-type="${escapeHtml(t)}" class="px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all ${active ? 'bg-slate-900 text-white shadow-2xs' : 'bg-white border border-slate-200 text-slate-700 hover:border-amber-400'}">${escapeHtml(t)}${curQty}</button>`;
          }).join('');
        }

        const itemQty = Math.max(0, Math.min(30, parseInt(extraPrintState.itemQty, 10) || 0));
        extraPrintState.itemQty = itemQty;
        const qtyInp = document.getElementById('inp-extra-label-qty');
        if (qtyInp && qtyInp.value !== String(itemQty)) qtyInp.value = String(itemQty);

        const hintEl = document.getElementById('extra-add-order-hint');
        const currentTotal = Number(order.totalQty) || 0;
        const projectedTotal = (extraPrintState.addToOrder && itemQty > 0) ? (currentTotal + itemQty) : currentTotal;
        if (hintEl) {
          hintEl.textContent = extraPrintState.addToOrder && itemQty > 0
            ? `Sẽ cập nhật tổng SL đơn từ ${currentTotal} → ${projectedTotal} món và tự động đồng bộ.`
            : 'Không thay đổi số lượng đơn gốc (phù hợp khi thất lạc / rách tem cũ).';
        }

        const extraStubsCount = (extraPrintState.includeShopStub ? 1 : 0) + (extraPrintState.includeCustStub ? 1 : 0);
        const totalPrintCount = itemQty + extraStubsCount;
        const cfg = getLabelTemplateConfig();

        const badgeEl = document.getElementById('extra-preview-count-badge');
        if (badgeEl) badgeEl.textContent = `${totalPrintCount} tem (${cfg.widthMm}×${cfg.heightMm}mm)`;
        const _extraMode = getEffectivePrintMode();
        const _extraMeta = getPrintModeMeta(_extraMode);
        const btnTextEl = document.getElementById('btn-execute-extra-print-text');
        if (btnTextEl) {
          btnTextEl.textContent = totalPrintCount > 0
            ? `In thêm ${totalPrintCount} tem (${cfg.widthMm}×${cfg.heightMm}mm) • ${_extraMeta.short}`
            : 'Chọn ít nhất 1 tem để in';
        }
        const execBtn = document.getElementById('btn-execute-extra-print');
        if (execBtn) {
          execBtn.disabled = totalPrintCount <= 0;
          execBtn.className = `flex-1 min-w-[180px] py-3.5 px-4 rounded-xl ${_extraMeta.extraCls} active:scale-[0.99] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition-all disabled:opacity-50`;
        }

        // Build preview cards
        const grid = document.getElementById('extra-labels-preview-grid');
        if (!grid) return;
        grid.innerHTML = '';
        if (totalPrintCount <= 0) {
          grid.innerHTML = `<p class="text-xs text-slate-400 col-span-full py-4 text-center">Hãy chọn số lượng tem dán đồ hoặc tick phiếu cần in thêm.</p>`;
          return;
        }

        const qrPayload = buildOrderQRText(order);
        const dueVN = formatDateVN(order.dueDate);
        const tagLabel = extraPrintState.mode === 'supplement' ? 'BỔ SUNG' : 'IN LẠI';
        const previewOrder = extraPrintState.addToOrder && itemQty > 0
          ? {
              ...order,
              totalQty: projectedTotal,
              items: getItemTypeNames(order).includes(extraPrintState.itemType)
                ? { ...(order.items || {}), [extraPrintState.itemType]: (Number(order.items && order.items[extraPrintState.itemType]) || 0) + itemQty }
                : { ...(order.items || {}) }
            }
          : order;

        // Preview up to 6 item labels in grid (all will print)
        const previewItemLimit = Math.min(itemQty, 6);
        for (let idx = 0; idx < previewItemLimit; idx++) {
          const seqText = extraPrintState.addToOrder
            ? `SL: ${projectedTotal} (Tem ${currentTotal + idx + 1}/${projectedTotal})`
            : `SL: ${Math.max(1, currentTotal)} (${tagLabel} ${idx + 1}/${itemQty})`;
          const card = document.createElement('div');
          card.className = 'label-60x40-preview !scale-95 origin-top';
          const qrId = `extra-prev-qr-${idx}`;
          card.innerHTML = `
            <div class="flex-1 min-w-0 flex flex-col justify-center gap-1">
              <div class="font-extrabold text-slate-900 text-sm leading-tight break-words">${escapeHtml(order.customerName)}</div>
              <div class="inline-flex items-center gap-1 flex-wrap">
                <span class="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-900 text-white text-[10px] font-extrabold">${escapeHtml(extraPrintState.itemType)}</span>
                <span class="inline-flex items-center px-1.5 py-0.5 rounded bg-amber-600 text-white text-[9px] font-extrabold">${tagLabel}</span>
              </div>
              <div class="inline-flex items-center px-1.5 py-0.5 rounded border border-slate-900 text-[10px] font-bold text-slate-900 w-fit">${escapeHtml(seqText)}</div>
              <div class="text-[10px] font-bold text-rose-600">Giao: ${dueVN}</div>
            </div>
            <div class="w-[78px] h-[78px] bg-white p-1 rounded-lg border border-slate-200 shrink-0 flex items-center justify-center overflow-hidden">
              <div id="${qrId}" class="qr-box w-full h-full"></div>
            </div>
          `;
          grid.appendChild(card);
          renderQRIntoElement(card.querySelector(`#${qrId}`), qrPayload, 130);
        }
        if (itemQty > previewItemLimit) {
          const more = document.createElement('div');
          more.className = 'col-span-full text-[11px] font-bold text-slate-500 text-center';
          more.textContent = `... và ${itemQty - previewItemLimit} tem dán đồ nữa (sẽ in đủ ${itemQty} tem)`;
          grid.appendChild(more);
        }

        if (extraPrintState.includeShopStub || extraPrintState.includeCustStub) {
          const itemsSummary = getItemTypeNames(previewOrder).filter(k => (previewOrder.items && previewOrder.items[k] || 0) > 0).map(k => `${k}×${previewOrder.items[k]}`).join(', ');
          const allExtras = getExtraLabelDefinitions(previewOrder, Math.max(1, previewOrder.totalQty || 1), itemsSummary);
          const chosenExtras = allExtras.filter(c => (c.isCust && extraPrintState.includeCustStub) || (!c.isCust && extraPrintState.includeShopStub));
          chosenExtras.forEach((copy, cIdx) => {
            const card = document.createElement('div');
            card.className = 'label-60x40-preview !scale-95 origin-top !flex-col !items-stretch !justify-between !p-2.5 border-sky-400 bg-sky-50/20';
            const qrId = `extra-prev-stub-qr-${cIdx}`;
            card.innerHTML = `
              <div class="flex items-center justify-between gap-1.5 pb-1 mb-1 border-b border-slate-300">
                <span class="px-1.5 py-0.5 rounded text-[9px] font-extrabold ${copy.badgeCls}">${escapeHtml(copy.tag)} (${tagLabel})</span>
                <span class="font-mono font-extrabold text-slate-700 text-[10px]">${escapeHtml(order.id)}</span>
              </div>
              <div class="flex items-center justify-between gap-2 flex-1 min-h-0">
                <div class="flex-1 min-w-0 flex flex-col justify-center gap-0.5 text-[10px] leading-tight">
                  <div class="font-extrabold text-slate-900 text-xs truncate">${escapeHtml(order.customerName)}</div>
                  <div class="text-slate-700 font-semibold truncate">SĐT: ${escapeHtml(order.customerPhone)}</div>
                  <div class="text-sky-800 font-bold line-clamp-2">${escapeHtml(copy.itemsLine)}</div>
                  <div class="text-rose-600 font-bold truncate">Giao: ${escapeHtml(copy.dueFull)}</div>
                </div>
                <div class="w-[68px] h-[68px] bg-white p-0.5 rounded-lg border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                  <div id="${qrId}" class="qr-box w-full h-full"></div>
                </div>
              </div>
              <div class="pt-1 mt-1 border-t border-dashed border-slate-300 text-[9px] text-slate-600 font-medium truncate">${escapeHtml(copy.footerLine)}</div>
            `;
            grid.appendChild(card);
            renderQRIntoElement(card.querySelector(`#${qrId}`), qrPayload, 130);
          });
        }
      }

      function executePrintExtraLabels() {
        const order = orders.find(o => o.id === extraPrintState.orderId);
        if (!order) return;
        const itemQty = Math.max(0, Math.min(30, parseInt(extraPrintState.itemQty, 10) || 0));
        const includeShop = Boolean(extraPrintState.includeShopStub);
        const includeCust = Boolean(extraPrintState.includeCustStub);
        const totalToPrint = itemQty + (includeShop ? 1 : 0) + (includeCust ? 1 : 0);
        if (totalToPrint <= 0) {
          showToast('Vui lòng chọn ít nhất 1 tem để in!', 'warning');
          return;
        }

        const oldTotalQty = Number(order.totalQty) || 0;
        const tagLabel = extraPrintState.mode === 'supplement' ? 'BỔ SUNG' : 'IN LẠI';

        // Nếu tick "Cộng thêm vào đơn gốc" -> cập nhật đơn & đồng bộ
        if (extraPrintState.addToOrder && itemQty > 0) {
          if (!order.items || typeof order.items !== 'object') order.items = {};
          if (getItemTypeNames(order).includes(extraPrintState.itemType)) {
            order.items[extraPrintState.itemType] = (Number(order.items[extraPrintState.itemType]) || 0) + itemQty;
          } else {
            const noteAdd = `Bổ sung +${itemQty} ${extraPrintState.itemType}`;
            order.note = order.note ? `${order.note} | ${noteAdd}` : noteAdd;
          }
          const sumFromTypes = getItemTypeNames(order).reduce((s, k) => s + (Number(order.items[k]) || 0), 0);
          order.totalQty = Math.max(oldTotalQty + itemQty, sumFromTypes);
          order.updatedAt = new Date().toISOString();
          safeSetStorage(STORAGE_KEY_ORDERS, orders);
          updateActiveBadges();
          renderRecentReceived();
          renderDeliverStats();
          if (currentTab === 'deliver') { renderDeliverList(); renderDeliverDetail(); }
          if (currentTab === 'warehouse') switchWarehouseHubTab(currentWarehouseHubTab);
          maybeAutoSyncDrive();
          showToast(`Đã bổ sung +${itemQty} ${extraPrintState.itemType} vào đơn ${order.id} (Tổng SL: ${order.totalQty})!`, 'success');
        }

        const currentTotalQty = Math.max(1, Number(order.totalQty) || 1);
        const itemsSummary = getItemTypeNames(order).filter(k => (order.items && order.items[k] || 0) > 0).map(k => `${k}×${order.items[k]}`).join(', ');
        const qrPayload = buildOrderQRText(order);
        const cfg = getLabelTemplateConfig();
        let dynStyle = document.getElementById('dynamic-page-style');
        if (!dynStyle) {
          dynStyle = document.createElement('style');
          dynStyle.id = 'dynamic-page-style';
          document.head.appendChild(dynStyle);
        }
        dynStyle.textContent = buildLabelPrintStyleSheet(cfg);
        const printArea = document.getElementById('print-area');
        if (!printArea) {
          showToast('Không tìm thấy vùng in trên trang.', 'error');
          return;
        }
        printArea.innerHTML = '';
        const qrImgHtml = generateQrMarkupForPrint(qrPayload, 180);
        const frag = document.createDocumentFragment();

        // 1. In các tem dán đồ thêm (dùng chung 1 ảnh QR PNG siêu nhanh)
        for (let idx = 0; idx < itemQty; idx++) {
          const i = idx + 1;
          const seqText = extraPrintState.addToOrder
            ? `SL: ${currentTotalQty} (Tem ${oldTotalQty + i}/${currentTotalQty})`
            : `SL: ${currentTotalQty} (${tagLabel} ${i}/${itemQty})`;
          const dispName = cfg.nameUppercase ? String(order.customerName || 'Khách lẻ').toUpperCase() : (order.customerName || 'Khách lẻ');
          const nameLen = dispName.trim().length;
          const smartNameFactor = nameLen <= 10 ? 1 : (nameLen <= 16 ? 0.86 : (nameLen <= 24 ? 0.74 : 0.64));
          const baseNamePt = 13.5 * (cfg.fontScale || 1) * (cfg.nameSizeScale || 1);
          const itemTxt = `${extraPrintState.itemType} • ${tagLabel}`;
          const smartItemFactor = itemTxt.length <= 15 ? 1 : (itemTxt.length <= 24 ? 0.84 : 0.74);
          const baseItemPt = 8.4 * (cfg.fontScale || 1) * (cfg.qtySizeScale || 1);
          const label = document.createElement('div');
          label.className = 'print-label-60x40';
          label.innerHTML = `
            <div class="print-label-info">
              <div class="print-label-name" style="font-size:${(baseNamePt * smartNameFactor).toFixed(1)}pt;line-height:1.08;">${escapeHtml(dispName)}</div>
              <div class="print-label-item" style="font-size:${(baseItemPt * smartItemFactor).toFixed(1)}pt;">${escapeHtml(itemTxt)}</div>
              <div class="print-label-qty">${escapeHtml(seqText)}</div>
              <div class="print-label-due">Giao: ${escapeHtml(formatDueDateWithWeekdayAndPeriod(order))}</div>
              <div style="font-size:6.2pt;color:#222;">Nhận: ${escapeHtml(formatCompactCreatedVN(order.receivedAt))}</div>
            </div>
            <div class="print-label-qr">${qrImgHtml}</div>
          `;
          frag.appendChild(label);
        }

        // 2. In thêm phiếu lưu sổ tiệm / phiếu khách giữ nếu được chọn
        if (includeShop || includeCust) {
          const allExtras = getExtraLabelDefinitions(order, currentTotalQty, itemsSummary);
          const chosenExtras = allExtras.filter(c => (c.isCust && includeCust) || (!c.isCust && includeShop));
          chosenExtras.forEach((copy) => {
            const label = document.createElement('div');
            label.className = 'print-label-full';
            label.innerHTML = `
              <div class="print-full-header">
                <span class="print-full-tag">${escapeHtml(copy.tag)} (${tagLabel})</span>
                <span class="print-full-id">${escapeHtml(order.id)}</span>
              </div>
              <div class="print-full-body">
                <div class="print-full-left">
                  <div class="print-full-name">${escapeHtml(order.customerName)}</div>
                  <div class="print-full-line">SĐT: <strong>${escapeHtml(order.customerPhone)}</strong></div>
                  <div class="print-full-items">${escapeHtml(copy.itemsLine)}</div>
                  <div class="print-full-line">Nhận: ${escapeHtml(copy.createdShort)}</div>
                  <div class="print-full-line"><strong>Giao: ${escapeHtml(copy.dueFull)}</strong></div>
                </div>
                <div class="print-full-qr-col">
                  <div class="print-full-qr">${qrImgHtml}</div>
                  <div class="print-full-qr-cap">${escapeHtml(copy.caption)}</div>
                </div>
              </div>
              <div class="print-full-footer">${escapeHtml(copy.footerLine)}</div>
            `;
            frag.appendChild(label);
          });
        }
        printArea.appendChild(frag);

        invokeSafePrint(printArea, {
          title: `In thêm tem ${order.customerName || order.id} (${order.id})`,
          fallbackBarId: 'extra-print-fallback-bar'
        });
      }


      // ============================================================
      // 11B. FLASHLABEL A318 BT THERMAL PRINTER ENGINE + SMART 1-TAP PRINT (v8.8.19)
      // ============================================================
      const A318_DOTS_PER_MM = 8; // 203 DPI (FlashLabel A318 / A318 BT standard)
      const STORAGE_KEY_DEVICE_PRINT_MODE = 'giatui_pro_device_print_mode_v1';
      const STORAGE_KEY_QUICK_PRINT_1TAP = 'giatui_pro_quick_print_1tap_v1';
      const A318_BLE_SERVICE_UUIDS = [
        '000018f0-0000-1000-8000-00805f9b34fb',
        '0000ff00-0000-1000-8000-00805f9b34fb',
        '0000ffe0-0000-1000-8000-00805f9b34fb',
        '0000ae30-0000-1000-8000-00805f9b34fb',
        '49535343-fe7d-4ae5-8fa9-9fafd205e455',
        'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
        '0000fff0-0000-1000-8000-00805f9b34fb',
        'bef8d6c9-9c21-4c9e-b632-bd58c1009f9f'
      ];
      const A318_PREFERRED_CHAR_PREFIXES = [
        '00002af1', '0000ff02', '0000ffe1', '0000ae01', '49535343-8841', 'bef8d6c9'
      ];
      let _btPrinterDevice = null;
      let _btPrinterChar = null;
      let _btDisconnectBoundDevice = null;
      let _isBtPrinting = false;
      let printQueue = Promise.resolve();
      let _pendingIosShareFile = null;
      let _pendingIosShareBlobUrl = '';
      let _pendingIosShareTitle = '';
      let _lastModalLabelCount = 0;

      function isAppleMobileDevice() {
        const ua = navigator.userAgent || '';
        return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      }

      function getSavedDevicePrintMode() {
        try {
          const v = localStorage.getItem(STORAGE_KEY_DEVICE_PRINT_MODE);
          if (['auto', 'flashlabel', 'bt', 'browser'].includes(v)) return v;
        } catch (_) {}
        return 'auto';
      }

      function getEffectivePrintMode() {
        const saved = getSavedDevicePrintMode();
        if (saved !== 'auto') return saved;
        if (isAppleMobileDevice()) return 'flashlabel';
        if (navigator.bluetooth) return 'bt';
        return 'browser';
      }

      function setSavedDevicePrintMode(mode) {
        const valid = ['auto', 'flashlabel', 'bt', 'browser'].includes(mode) ? mode : 'auto';
        try { localStorage.setItem(STORAGE_KEY_DEVICE_PRINT_MODE, valid); } catch (_) {}
        const sel = document.getElementById('set-device-print-mode');
        if (sel) sel.value = valid;
        syncSmartPrintUI(_lastModalLabelCount);
      }

      function isQuickPrint1TapEnabled() {
        try { return localStorage.getItem(STORAGE_KEY_QUICK_PRINT_1TAP) === '1'; } catch (_) { return false; }
      }

      function setQuickPrint1TapEnabled(enabled) {
        try { localStorage.setItem(STORAGE_KEY_QUICK_PRINT_1TAP, enabled ? '1' : '0'); } catch (_) {}
        const chk = document.getElementById('chk-quick-print-1tap');
        if (chk) chk.checked = Boolean(enabled);
      }

      function getPrintModeMeta(mode) {
        if (mode === 'flashlabel') return { short: 'FlashLabel PDF', btnCls: 'bg-violet-600 hover:bg-violet-700', extraCls: 'bg-violet-600 hover:bg-violet-700' };
        if (mode === 'bt') return { short: 'A318 BT', btnCls: 'bg-blue-600 hover:bg-blue-700', extraCls: 'bg-blue-600 hover:bg-blue-700' };
        return { short: 'Trình duyệt / USB', btnCls: 'bg-sky-600 hover:bg-sky-700', extraCls: 'bg-amber-600 hover:bg-amber-700' };
      }

      function syncSmartPrintUI(totalLabelCount) {
        if (typeof totalLabelCount === 'number' && totalLabelCount > 0) _lastModalLabelCount = totalLabelCount;
        const mode = getEffectivePrintMode();
        const meta = getPrintModeMeta(mode);
        const cfg = getLabelTemplateConfig();
        const count = _lastModalLabelCount || 0;

        // Highlight quick-print mode pills across all modals
        document.querySelectorAll('.quick-print-mode-pill').forEach(btn => {
          const active = btn.dataset.quickPrintMode === mode;
          btn.className = 'quick-print-mode-pill px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ' + (
            active
              ? (mode === 'flashlabel' ? 'bg-violet-600 text-white border-violet-600 shadow-2xs'
                : mode === 'bt' ? 'bg-blue-600 text-white border-blue-600 shadow-2xs'
                : 'bg-sky-600 text-white border-sky-600 shadow-2xs')
              : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
          );
        });

        // Update primary button in #modal-print-labels
        const primBtn = document.getElementById('btn-smart-primary-print');
        const primTxt = document.getElementById('btn-trigger-print-text');
        if (primBtn) {
          primBtn.className = `flex-1 min-w-[210px] py-3.5 px-4 rounded-xl ${meta.btnCls} active:scale-[0.99] text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition-all`;
        }
        if (primTxt) {
          primTxt.textContent = count > 0
            ? `In ngay ${count} tem (${cfg.widthMm}×${cfg.heightMm}mm) • ${meta.short}`
            : `In tem ngay • ${meta.short}`;
        }

        // Update Delivery Receipt primary button label
        const recTxt = document.getElementById('btn-print-delivery-ticket-text');
        if (recTxt) {
          recTxt.textContent = mode === 'browser' ? 'In Phiếu Giao Đồ' : `In Phiếu • ${meta.short}`;
        }

        // Update Extra Labels primary button if Extra modal is currently open
        const extraModalEl = document.getElementById('modal-extra-labels');
        if (extraModalEl && !extraModalEl.classList.contains('hidden') && typeof renderExtraLabelsControlsAndPreview === 'function') {
          renderExtraLabelsControlsAndPreview();
        }

        // Sync Settings dropdown & 1-tap checkbox
        const sel = document.getElementById('set-device-print-mode');
        if (sel) sel.value = getSavedDevicePrintMode();
        const chk = document.getElementById('chk-quick-print-1tap');
        if (chk) chk.checked = isQuickPrint1TapEnabled();
      }

      function setPrintProgressUI(active, text, pct = 20) {
        const bar = document.getElementById('print-progress-bar');
        const txt = document.getElementById('print-progress-text');
        const fill = document.getElementById('print-progress-fill');
        if (!bar) return;
        bar.classList.toggle('hidden', !active);
        if (txt && text) txt.textContent = text;
        if (fill) fill.style.width = `${Math.max(5, Math.min(100, pct))}%`;
      }

      function updateBtPrinterStatusUI(connected, name) {
        const badge = document.getElementById('bt-printer-status-badge');
        const modalTxt = document.getElementById('modal-bt-status-text');
        const modalBtn = document.getElementById('btn-modal-bt-quick-status');
        if (badge) {
          if (connected) {
            badge.textContent = '✓ Đã nối: ' + (name || 'A318 BT');
            badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800';
          } else {
            badge.textContent = 'Chưa kết nối BT';
            badge.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700';
          }
        }
        if (modalTxt) {
          modalTxt.textContent = connected ? ('✓ ' + (name || 'A318 BT')) : (isAppleMobileDevice() ? 'Dùng FlashLabel' : 'Nối A318 BT');
        }
        if (modalBtn) {
          modalBtn.className = connected
            ? 'px-2.5 py-1.5 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-300 flex items-center gap-1'
            : 'px-2.5 py-1.5 rounded-full text-[11px] font-bold bg-slate-100 hover:bg-blue-50 text-slate-700 border border-slate-200 flex items-center gap-1';
        }
      }

      function getA318PrinterOptions() {
        const tpl = (settings && settings.labelTemplates) || {};
        const densEl = document.getElementById('set-bt-density');
        const gapEl = document.getElementById('set-bt-gap');
        const rawDensity = tpl.btDensity !== undefined ? tpl.btDensity : (densEl ? densEl.value : 10);
        const rawGap = tpl.btGapMm !== undefined ? tpl.btGapMm : (gapEl ? gapEl.value : 2);
        const density = Number(rawDensity);
        const gapMm = Number(rawGap);
        return {
          density: Number.isFinite(density) ? Math.min(15, Math.max(1, density)) : 10,
          gapMm: Number.isFinite(gapMm) ? Math.min(10, Math.max(0, gapMm)) : 2
        };
      }

      function drawQrMatrixOnCanvas(ctx, qrText, x, y, sizePx) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.floor(x), Math.floor(y), Math.ceil(sizePx), Math.ceil(sizePx));
        if (typeof QRCode === 'undefined') { ctx.restore(); return; }
        const tmp = document.createElement('div');
        let qrInst = null;
        try {
          qrInst = new QRCode(tmp, { text: qrText, width: 128, height: 128, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.M });
        } catch (e) {
          try {
            qrInst = new QRCode(tmp, { text: String(qrText || '').slice(0, 140), width: 128, height: 128, colorDark: '#000000', colorLight: '#ffffff', correctLevel: QRCode.CorrectLevel.L });
          } catch (_) { ctx.restore(); return; }
        }
        const model = qrInst && qrInst._oQRCode;
        if (!model || typeof model.getModuleCount !== 'function') { ctx.restore(); return; }
        const count = model.getModuleCount();
        // v9.0.1: Strict integer module size + 2-module quiet zone for razor-sharp 203 DPI thermal scanning
        const quiet = 2;
        const totalModules = count + quiet * 2;
        const modulePx = Math.max(2, Math.floor(sizePx / totalModules));
        const actualGridPx = modulePx * count;
        const offsetX = Math.floor(x + (sizePx - actualGridPx) / 2);
        const offsetY = Math.floor(y + (sizePx - actualGridPx) / 2);
        ctx.fillStyle = '#000000';
        for (let r = 0; r < count; r++) {
          for (let c = 0; c < count; c++) {
            if (model.isDark(r, c)) {
              ctx.fillRect(offsetX + c * modulePx, offsetY + r * modulePx, modulePx, modulePx);
            }
          }
        }
        ctx.restore();
      }

      function drawWrappedCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 2) {
        const words = String(text || '').trim().split(/\s+/).filter(Boolean);
        if (!words.length) return y;
        let line = '';
        let linesDrawn = 0;
        for (let i = 0; i < words.length; i++) {
          const test = line ? (line + ' ' + words[i]) : words[i];
          if (ctx.measureText(test).width > maxWidth && line) {
            linesDrawn++;
            if (linesDrawn >= maxLines) {
              let ell = line;
              while (ell.length > 2 && ctx.measureText(ell + '…').width > maxWidth) ell = ell.slice(0, -1);
              ctx.fillText(ell + '…', x, y);
              return y + lineHeight;
            }
            ctx.fillText(line, x, y);
            y += lineHeight;
            line = words[i];
          } else {
            line = test;
          }
        }
        if (line) {
          if (ctx.measureText(line).width > maxWidth) {
            let ell = line;
            while (ell.length > 2 && ctx.measureText(ell + '…').width > maxWidth) ell = ell.slice(0, -1);
            ctx.fillText(ell + '…', x, y);
          } else {
            ctx.fillText(line, x, y);
          }
          y += lineHeight;
        }
        return y;
      }

      function renderItemLabelCanvas203(order, entry, idx, itemCount, qrPayload, cfg, scale = 1) {
        const wMm = Math.min(80, Math.max(35, Number(cfg.widthMm) || 60));
        const hMm = Math.min(100, Math.max(25, Number(cfg.heightMm) || 40));
        const wPx = Math.round(wMm * A318_DOTS_PER_MM * scale);
        const hPx = Math.round(hMm * A318_DOTS_PER_MM * scale);
        const canvas = document.createElement('canvas');
        canvas.width = wPx;
        canvas.height = hPx;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, wPx, hPx);

        // Proportional layout scale for 50x30mm .. 80x50mm so text never overlaps or shrinks
        const sizeRatio = Math.min(wMm / 60, hMm / 40);
        const fs = Math.min(1.3, Math.max(0.72, (Number(cfg.fontScale) || 1) * sizeRatio));
        const pad = Math.round(9 * sizeRatio * scale);
        if (cfg.showBorder) {
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = Math.max(2, Math.round(2 * scale));
          ctx.strokeRect(Math.round(4 * scale), Math.round(4 * scale), wPx - Math.round(8 * scale), hPx - Math.round(8 * scale));
        }

        // v9.0.4: Full position, alignment, offset & field-order engine for 203 DPI thermal labels
        const nameScale = Number(cfg.nameSizeScale) || 1;
        const qtyScale = Number(cfg.qtySizeScale) || 1;
        const metaScale = Number(cfg.metaSizeScale) || 1;
        const qrScale = Number(cfg.qrSizeScale) || 1;
        const nameW = Number(cfg.nameWeight) || 900;
        const qtyW = Number(cfg.qtyWeight) || 900;
        const metaW = Number(cfg.metaWeight) || 700;
        const showOrderId = cfg.showOrderId !== false;
        const showDivider = cfg.showDivider !== false;
        const qrPos = ['right', 'left', 'top', 'bottom'].includes(cfg.qrPosition) ? cfg.qrPosition : 'right';
        const infoAlign = ['left', 'center', 'right'].includes(cfg.infoAlign) ? cfg.infoAlign : 'left';
        const infoValign = ['top', 'middle', 'bottom'].includes(cfg.infoValign) ? cfg.infoValign : 'top';
        const qrOx = Math.round((Number(cfg.qrOffsetX) || 0) * scale);
        const qrOy = Math.round((Number(cfg.qrOffsetY) || 0) * scale);
        const infoOx = Math.round((Number(cfg.infoOffsetX) || 0) * scale);
        const infoOy = Math.round((Number(cfg.infoOffsetY) || 0) * scale);
        const fieldOrder = Array.isArray(cfg.fieldOrder) && cfg.fieldOrder.length
          ? cfg.fieldOrder
          : ['name', 'phone', 'item', 'qty', 'due', 'received'];

        const isStacked = (qrPos === 'top' || qrPos === 'bottom');
        const idFontSize = Math.max(10, Math.round(13.5 * fs * metaScale * scale));
        const idBlockH = showOrderId ? (idFontSize + Math.round(4 * scale)) : 0;

        let qrSize, qrX, qrY, infoX, infoY, infoW, infoH;
        const gapPx = Math.round(10 * sizeRatio * scale);

        if (!isStacked) {
          qrSize = Math.round(Math.min(hPx - pad * 2 - idBlockH, wPx * Math.min(0.48, 0.41 * qrScale)));
          if (qrPos === 'left') {
            qrX = Math.max(2, pad + qrOx);
            qrY = Math.max(pad, Math.round((hPx - qrSize - idBlockH) / 2)) + qrOy;
            const divX = Math.max(pad + qrSize + Math.round(gapPx / 2), qrX + qrSize + Math.round(gapPx / 2));
            if (showDivider) {
              ctx.strokeStyle = '#000000';
              ctx.lineWidth = Math.max(1, Math.round(1.5 * scale));
              ctx.beginPath();
              ctx.moveTo(divX, pad);
              ctx.lineTo(divX, hPx - pad);
              ctx.stroke();
            }
            infoX = divX + Math.round(gapPx / 2);
            infoW = Math.max(40, wPx - pad - infoX);
          } else {
            qrX = Math.min(wPx - qrSize - 2, wPx - pad - qrSize + qrOx);
            qrY = Math.max(pad, Math.round((hPx - qrSize - idBlockH) / 2)) + qrOy;
            const divX = Math.min(wPx - pad - qrSize - Math.round(gapPx / 2), qrX - Math.round(gapPx / 2));
            if (showDivider) {
              ctx.strokeStyle = '#000000';
              ctx.lineWidth = Math.max(1, Math.round(1.5 * scale));
              ctx.beginPath();
              ctx.moveTo(divX, pad);
              ctx.lineTo(divX, hPx - pad);
              ctx.stroke();
            }
            infoX = pad;
            infoW = Math.max(40, divX - pad - Math.round(gapPx / 2));
          }
          infoY = pad;
          infoH = hPx - pad * 2;
        } else {
          qrSize = Math.round(Math.min(wPx - pad * 2, hPx * Math.min(0.48, 0.40 * qrScale) - idBlockH));
          qrSize = Math.max(56, qrSize);
          qrX = Math.round((wPx - qrSize) / 2) + qrOx;
          const qrBandH = qrSize + idBlockH;
          if (qrPos === 'top') {
            qrY = pad + qrOy;
            const divY = pad + qrBandH + Math.round(gapPx / 2);
            if (showDivider) {
              ctx.strokeStyle = '#000000';
              ctx.lineWidth = Math.max(1, Math.round(1.5 * scale));
              ctx.beginPath();
              ctx.moveTo(pad, divY);
              ctx.lineTo(wPx - pad, divY);
              ctx.stroke();
            }
            infoX = pad;
            infoW = wPx - pad * 2;
            infoY = divY + Math.round(gapPx / 2);
            infoH = Math.max(30, hPx - pad - infoY);
          } else {
            qrY = hPx - pad - qrBandH + qrOy;
            const divY = hPx - pad - qrBandH - Math.round(gapPx / 2);
            if (showDivider) {
              ctx.strokeStyle = '#000000';
              ctx.lineWidth = Math.max(1, Math.round(1.5 * scale));
              ctx.beginPath();
              ctx.moveTo(pad, divY);
              ctx.lineTo(wPx - pad, divY);
              ctx.stroke();
            }
            infoX = pad;
            infoW = wPx - pad * 2;
            infoY = pad;
            infoH = Math.max(30, divY - pad - Math.round(gapPx / 2));
          }
        }

        // v9.1.5: 5mm-diameter circle with center dot (adjustable corner + X/Y offset) ONLY on Item Label
        const showStapleZone = cfg.showStapleZone !== false;
        const staplePos = ['top-left', 'top-right', 'bottom-left', 'bottom-right'].includes(cfg.staplePosition) ? cfg.staplePosition : 'top-left';
        const stapleOx = Math.round((Number(cfg.stapleOffsetX) || 0) * scale);
        const stapleOy = Math.round((Number(cfg.stapleOffsetY) || 0) * scale);
        if (showStapleZone) {
          // Exact ~5mm diameter at 203 DPI (8 dots/mm -> 40 dots diameter -> radius = 20 dots)
          const stRadius = Math.max(12, Math.round(2.5 * A318_DOTS_PER_MM * scale));
          const stMargin = pad + stRadius + Math.round(3 * scale);
          let stCx = staplePos.endsWith('right') ? (wPx - stMargin) : stMargin;
          let stCy = staplePos.startsWith('bottom') ? (hPx - stMargin) : stMargin;
          stCx = Math.min(wPx - pad - stRadius, Math.max(pad + stRadius, stCx + stapleOx));
          stCy = Math.min(hPx - pad - stRadius, Math.max(pad + stRadius, stCy + stapleOy));
          ctx.save();
          ctx.strokeStyle = '#000000';
          ctx.fillStyle = '#000000';
          ctx.lineWidth = Math.max(1.6, 2 * scale);
          ctx.beginPath();
          ctx.arc(stCx, stCy, stRadius, 0, Math.PI * 2);
          ctx.stroke();
          // Crisp center dot
          ctx.beginPath();
          ctx.arc(stCx, stCy, Math.max(2.5, Math.round(3.4 * scale)), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          // v9.1.5: Wrap text around the 5mm staple circle so Customer Name uses the space beside it!
        }
        const _stGeom = showStapleZone ? (() => {
          const stR = Math.max(12, Math.round(2.5 * A318_DOTS_PER_MM * scale));
          const stM = pad + stR + Math.round(3 * scale);
          let cx = staplePos.endsWith('right') ? (wPx - stM) : stM;
          let cy = staplePos.startsWith('bottom') ? (hPx - stM) : stM;
          cx = Math.min(wPx - pad - stR, Math.max(pad + stR, cx + stapleOx));
          cy = Math.min(hPx - pad - stR, Math.max(pad + stR, cy + stapleOy));
          return { cx, cy, r: stR };
        })() : null;
        // v9.1.5: Safe info bounds accounting for infoOx so text NEVER bleeds across divider into QR
        const effInfoX = Math.max(infoX, infoX + infoOx);
        const effInfoW = Math.max(36, (infoX + infoW) - effInfoX);
        function getLineBoxAtY(yPos, lineH) {
          if (!_stGeom) return { x: effInfoX, w: effInfoW };
          const padGap = Math.round(5 * scale);
          const vOverlap = (yPos < _stGeom.cy + _stGeom.r + padGap) && ((yPos + (lineH || 14)) > _stGeom.cy - _stGeom.r);
          if (!vOverlap) return { x: effInfoX, w: effInfoW };
          if (_stGeom.cx < infoX + infoW * 0.48 && (_stGeom.cx + _stGeom.r + padGap) > effInfoX) {
            const nx = _stGeom.cx + _stGeom.r + padGap;
            return { x: nx, w: Math.max(36, (infoX + infoW) - nx) };
          }
          if (_stGeom.cx > infoX + infoW * 0.52 && (_stGeom.cx - _stGeom.r - padGap) < (effInfoX + effInfoW)) {
            const nw = (_stGeom.cx - _stGeom.r - padGap) - effInfoX;
            return { x: effInfoX, w: Math.max(36, nw) };
          }
          return { x: effInfoX, w: effInfoW };
        }

        // Draw QR + Order ID
        drawQrMatrixOnCanvas(ctx, qrPayload, qrX, qrY, qrSize);
        if (showOrderId) {
          ctx.fillStyle = '#000000';
          ctx.textBaseline = 'top';
          ctx.textAlign = 'left';
          ctx.font = `${metaW} ${idFontSize}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
          const idTxt = String(order.id || '');
          const idTxtW = ctx.measureText(idTxt).width;
          ctx.fillText(idTxt, qrX + Math.max(0, Math.round((qrSize - idTxtW) / 2)), qrY + qrSize + Math.round(2 * scale));
        }

        // Helper: measure & wrap lines for alignment & vertical centering
        function wrapLinesForBox(text, fontStr, maxW, maxLines) {
          ctx.font = fontStr;
          const words = String(text || '').trim().split(/\s+/).filter(Boolean);
          if (!words.length) return [];
          const out = [];
          let line = '';
          for (let i = 0; i < words.length; i++) {
            const test = line ? (line + ' ' + words[i]) : words[i];
            if (ctx.measureText(test).width > maxW && line) {
              if (out.length + 1 >= maxLines) {
                let ell = line;
                while (ell.length > 2 && ctx.measureText(ell + '…').width > maxW) ell = ell.slice(0, -1);
                out.push(ell + '…');
                return out;
              }
              out.push(line);
              line = words[i];
            } else {
              line = test;
            }
          }
          if (line) {
            if (ctx.measureText(line).width > maxW) {
              let ell = line;
              while (ell.length > 2 && ctx.measureText(ell + '…').width > maxW) ell = ell.slice(0, -1);
              out.push(ell + '…');
            } else {
              out.push(line);
            }
          }
          return out;
        }

        // Smart auto-fit text engine: finds largest font size in [minSz..maxSz] that fits cleanly
        // within maxLines without truncation, with balanced 2-line breaks and staple-dot awareness.
        function fitSmartText(text, maxSz, minSz, weight, maxW, maxLines, firstLineW = maxW, lhMult = 1.06) {
          const clean = String(text || '').trim();
          const words = clean.split(/\s+/).filter(Boolean);
          const safeMaxW = Math.max(24, maxW);
          const safeFirstW = Math.max(24, firstLineW);
          const hi = Math.max(minSz, Math.round(maxSz));
          const lo = Math.max(8, Math.round(minSz));
          const makeFont = (s) => `${weight} ${s}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;

          if (!words.length) return { sz: hi, font: makeFont(hi), lines: [], lh: Math.round(hi * lhMult) };

          const tryWrapExact = (sz) => {
            ctx.font = makeFont(sz);
            const lines = [];
            let line = '';
            let limitW = safeFirstW;
            for (let i = 0; i < words.length; i++) {
              const w = words[i];
              if (ctx.measureText(w).width > limitW) {
                // Single word exceeds current line width
                if (line) {
                  lines.push(line);
                  if (lines.length >= maxLines) return null;
                  limitW = safeMaxW;
                  if (ctx.measureText(w).width > limitW) return null;
                  line = w;
                } else {
                  return null;
                }
                continue;
              }
              const test = line ? (line + ' ' + w) : w;
              if (ctx.measureText(test).width > limitW) {
                lines.push(line);
                if (lines.length >= maxLines) return null;
                limitW = safeMaxW;
                if (ctx.measureText(w).width > limitW) return null;
                line = w;
              } else {
                line = test;
              }
            }
            if (line) lines.push(line);
            if (lines.length > maxLines) return null;

            // Balance 2-line wraps visually when both lines share the same width
            if (lines.length === 2 && Math.abs(safeFirstW - safeMaxW) < 4 && words.length >= 3) {
              let bestSplit = -1;
              let bestDiff = Infinity;
              for (let k = 1; k < words.length; k++) {
                const a = words.slice(0, k).join(' ');
                const b = words.slice(k).join(' ');
                const wa = ctx.measureText(a).width;
                const wb = ctx.measureText(b).width;
                if (wa <= safeMaxW && wb <= safeMaxW) {
                  const diff = Math.abs(wa - wb);
                  if (diff < bestDiff) { bestDiff = diff; bestSplit = k; }
                }
              }
              if (bestSplit > 0) {
                return [words.slice(0, bestSplit).join(' '), words.slice(bestSplit).join(' ')];
              }
            }
            return lines;
          };

          const step = Math.max(1, Math.round((hi - lo) / 14));
          for (let sz = hi; sz >= lo; sz -= step) {
            const fitted = tryWrapExact(sz);
            if (fitted) {
              return { sz, font: makeFont(sz), lines: fitted, lh: Math.round(sz * lhMult) };
            }
            if (sz - step < lo && sz > lo) {
              const fittedLo = tryWrapExact(lo);
              if (fittedLo) return { sz: lo, font: makeFont(lo), lines: fittedLo, lh: Math.round(lo * lhMult) };
            }
          }

          // Fallback at minSz with ellipsis
          const fontLo = makeFont(lo);
          let lines;
          if (safeFirstW < safeMaxW - 4 && maxLines > 1) {
            ctx.font = fontLo;
            let l1 = '', wi = 0;
            for (; wi < words.length; wi++) {
              const test = l1 ? (l1 + ' ' + words[wi]) : words[wi];
              if (ctx.measureText(test).width > safeFirstW && l1) break;
              l1 = test;
            }
            if (ctx.measureText(l1).width > safeFirstW) {
              while (l1.length > 2 && ctx.measureText(l1 + '…').width > safeFirstW) l1 = l1.slice(0, -1);
              l1 += '…';
            }
            const restTxt = words.slice(wi).join(' ');
            lines = restTxt ? [l1, ...wrapLinesForBox(restTxt, fontLo, safeMaxW, maxLines - 1)] : [l1];
          } else {
            lines = wrapLinesForBox(clean, fontLo, safeFirstW, maxLines);
          }
          return { sz: lo, font: fontLo, lines, lh: Math.round(lo * lhMult) };
        }

        // Build ordered field blocks with smart auto-fit font & height safeguard
        const vScale = isStacked ? 0.84 : 1;
        function buildItemBlocks(effScale) {
          const outBlocks = [];
          fieldOrder.forEach((fKey) => {
            if (fKey === 'name') {
              const maxSz = Math.max(14, Math.round(35 * fs * nameScale * effScale * scale));
              const minSz = Math.max(11, Math.round(maxSz * 0.54));
              const raw = order.customerName || 'Khách lẻ';
              const txt = cfg.nameUppercase ? String(raw).toUpperCase() : raw;
              const estLh = Math.round(maxSz * 1.05);
              const firstBox = (outBlocks.length === 0 && infoValign === 'top') ? getLineBoxAtY(infoY + infoOy, estLh) : { x: effInfoX, w: effInfoW };
              const maxNameLines = (isStacked || hMm <= 30) ? 2 : (hMm >= 38 ? 3 : 2);
              const fit = fitSmartText(txt, maxSz, minSz, nameW, effInfoW, maxNameLines, firstBox.w, 1.06);
              if (fit.lines.length) outBlocks.push({ type: 'text', font: fit.font, lh: fit.lh, lines: fit.lines, gapAfter: Math.round(2.5 * sizeRatio * scale) });
            } else if (fKey === 'phone' && cfg.showPhone !== false && order.customerPhone) {
              const maxSz = Math.max(10, Math.round(15.5 * fs * metaScale * effScale * scale));
              const minSz = Math.max(9, Math.round(maxSz * 0.74));
              const fit = fitSmartText(`SĐT: ${order.customerPhone}`, maxSz, minSz, metaW, effInfoW, 1, effInfoW, 1.08);
              if (fit.lines.length) outBlocks.push({ type: 'text', font: fit.font, lh: fit.lh, lines: fit.lines, gapAfter: Math.round(2.5 * sizeRatio * scale) });
            } else if (fKey === 'item' && cfg.showItem !== false) {
              const maxSz = Math.max(11, Math.round(21.5 * fs * qtyScale * effScale * scale));
              const minSz = Math.max(9.5, Math.round(maxSz * 0.68));
              const itemLine = entry.customTitle || `${entry.typeName} (${entry.typeIndex}/${entry.typeTotal})`;
              const badgeStyle = cfg.itemBadgeStyle || 'solid';
              if (badgeStyle === 'plain') {
                const fit = fitSmartText(itemLine, maxSz, minSz, qtyW, effInfoW, 2, effInfoW, 1.08);
                if (fit.lines.length) outBlocks.push({ type: 'text', font: fit.font, lh: fit.lh, lines: fit.lines, gapAfter: Math.round(2.5 * sizeRatio * scale) });
              } else {
                const pillPadX = Math.round(6 * scale);
                const pillPadY = Math.round(2.5 * scale);
                const innerMaxW = Math.max(36, effInfoW - pillPadX * 2);
                // Try 1-line smart shrink first; if still too wide, allow 2-line balanced pill
                let fit = fitSmartText(itemLine, maxSz, minSz, qtyW, innerMaxW, 1, innerMaxW, 1.08);
                if (fit.lines.some(l => l.endsWith('…'))) {
                  fit = fitSmartText(itemLine, Math.round(maxSz * 0.88), minSz, qtyW, innerMaxW, 2, innerMaxW, 1.08);
                }
                ctx.font = fit.font;
                const maxLineW = fit.lines.reduce((m, l) => Math.max(m, Math.ceil(ctx.measureText(l).width)), 0);
                const pillW = Math.min(effInfoW, maxLineW + pillPadX * 2);
                const pillH = (fit.lines.length === 1 ? fit.sz : fit.lines.length * fit.lh) + pillPadY * 2;
                outBlocks.push({ type: 'pill', font: fit.font, lh: fit.lh, pillLines: fit.lines, pillW, pillH, pillPadX, pillPadY, badgeStyle, gapAfter: Math.round(3.5 * sizeRatio * scale) });
              }
            } else if (fKey === 'qty' && cfg.showQty !== false) {
              const maxSz = Math.max(12, Math.round(25 * fs * qtyScale * effScale * scale));
              const minSz = Math.max(10, Math.round(maxSz * 0.72));
              const qtyLine = entry.customQtyLine || `SL: ${itemCount} (${idx + 1}/${itemCount})`;
              const fit = fitSmartText(qtyLine, maxSz, minSz, qtyW, effInfoW, 1, effInfoW, 1.06);
              if (fit.lines.length) outBlocks.push({ type: 'text', font: fit.font, lh: fit.lh, lines: fit.lines, gapAfter: Math.round(2 * sizeRatio * scale) });
            } else if (fKey === 'due' && cfg.showDue !== false) {
              const maxSz = Math.max(10, Math.round(15 * fs * metaScale * effScale * scale));
              const minSz = Math.max(9, Math.round(maxSz * 0.76));
              const fit = fitSmartText(`Giao: ${formatDueDateWithWeekdayAndPeriod(order)}`, maxSz, minSz, metaW, effInfoW, 2, effInfoW, 1.08);
              if (fit.lines.length) outBlocks.push({ type: 'text', font: fit.font, lh: fit.lh, lines: fit.lines, gapAfter: Math.round(2 * sizeRatio * scale) });
            } else if (fKey === 'received' && cfg.showReceived !== false) {
              const maxSz = Math.max(9.5, Math.round(12.5 * fs * metaScale * effScale * scale));
              const minSz = Math.max(8.5, Math.round(maxSz * 0.78));
              const fit = fitSmartText(`Nhận: ${formatCompactCreatedVN(order.receivedAt)}`, maxSz, minSz, Math.min(metaW, 700), effInfoW, 1, effInfoW, 1.08);
              if (fit.lines.length) outBlocks.push({ type: 'text', font: fit.font, lh: fit.lh, lines: fit.lines, gapAfter: 0 });
            }
          });
          return outBlocks;
        }
        const calcBlocksH = (arr) => arr.reduce((acc, b, bi) => {
          const bh = b.type === 'pill' ? b.pillH : (b.lines.length * b.lh);
          return acc + bh + (bi < arr.length - 1 ? b.gapAfter : 0);
        }, 0);
        let curEffScale = vScale;
        let blocks = buildItemBlocks(curEffScale);
        let totalContentH = calcBlocksH(blocks);
        for (let pass = 0; pass < 3 && totalContentH > infoH && infoH > 24; pass++) {
          const fitRatio = Math.max(0.62, (infoH - Math.round(2 * scale)) / totalContentH);
          curEffScale *= fitRatio;
          blocks = buildItemBlocks(curEffScale);
          totalContentH = calcBlocksH(blocks);
        }

        let curY = infoY;
        if (infoValign === 'middle') curY = infoY + Math.max(0, Math.round((infoH - totalContentH) / 2));
        else if (infoValign === 'bottom') curY = infoY + Math.max(0, infoH - totalContentH);
        curY += infoOy;
        const baseInfoX = infoX + infoOx;
        const maxBottomY = infoY + infoH + Math.round(4 * scale);

        ctx.save();
        ctx.beginPath();
        ctx.rect(infoX, infoY, infoW, infoH + Math.round(4 * scale));
        ctx.clip();
        ctx.textBaseline = 'top';
        blocks.forEach((b) => {
          const bh = b.type === 'pill' ? b.pillH : (b.lines.length * b.lh);
          if (curY + Math.min(bh, 14) > maxBottomY) return;
          ctx.font = b.font;
          if (b.type === 'pill') {
            const lb = getLineBoxAtY(curY, b.pillH);
            const lBaseX = lb.x;
            let px = lBaseX;
            if (infoAlign === 'center') px = lBaseX + Math.round((lb.w - b.pillW) / 2);
            else if (infoAlign === 'right') px = lBaseX + (lb.w - b.pillW);
            ctx.textAlign = 'left';
            const pLines = b.pillLines || [];
            if (b.badgeStyle === 'outline') {
              ctx.strokeStyle = '#000000';
              ctx.lineWidth = Math.max(1.5, Math.round(2 * scale));
              ctx.strokeRect(px, curY, b.pillW, b.pillH);
              ctx.fillStyle = '#000000';
              pLines.forEach((pl, pi) => ctx.fillText(pl, px + b.pillPadX, curY + b.pillPadY + pi * b.lh));
            } else {
              ctx.fillStyle = '#000000';
              ctx.fillRect(px, curY, b.pillW, b.pillH);
              ctx.fillStyle = '#ffffff';
              pLines.forEach((pl, pi) => ctx.fillText(pl, px + b.pillPadX, curY + b.pillPadY + pi * b.lh));
              ctx.fillStyle = '#000000';
            }
            curY += b.pillH + b.gapAfter;
          } else {
            ctx.fillStyle = '#000000';
            ctx.textAlign = infoAlign;
            b.lines.forEach((ln) => {
              if (curY + b.lh <= maxBottomY + Math.round(4 * scale)) {
                const lb = getLineBoxAtY(curY, b.lh);
                const lBaseX = lb.x;
                const drawX = infoAlign === 'center' ? (lBaseX + Math.round(lb.w / 2)) : (infoAlign === 'right' ? (lBaseX + lb.w) : lBaseX);
                ctx.fillText(ln, drawX, curY, lb.w);
                curY += b.lh;
              }
            });
            curY += b.gapAfter;
          }
        });
        ctx.restore();
        ctx.textAlign = 'left';

        return { canvas, widthMm: wMm, heightMm: hMm };
      }

      function renderFullCopyLabelCanvas203(order, copy, qrPayload, cfg, scale = 1, tagSuffix = '') {
        const wMm = Math.min(80, Math.max(35, Number(cfg.widthMm) || 60));
        const hMm = Math.min(100, Math.max(25, Number(cfg.heightMm) || 40));
        const wPx = Math.round(wMm * A318_DOTS_PER_MM * scale);
        const hPx = Math.round(hMm * A318_DOTS_PER_MM * scale);
        const canvas = document.createElement('canvas');
        canvas.width = wPx;
        canvas.height = hPx;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, wPx, hPx);

        const sizeRatio = Math.min(wMm / 60, hMm / 40);
        const fs = Math.min(1.25, Math.max(0.72, (Number(cfg.fontScale) || 1) * sizeRatio));
        const pad = Math.round(9 * sizeRatio * scale);
        if (cfg.showBorder) {
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = Math.max(2, Math.round(2 * scale));
          ctx.strokeRect(Math.round(4 * scale), Math.round(4 * scale), wPx - Math.round(8 * scale), hPx - Math.round(8 * scale));
        }

        // Compact header bar (tag + order ID)
        const hdrH = Math.round(23 * sizeRatio * scale);
        ctx.fillStyle = '#000000';
        ctx.fillRect(pad, pad, wPx - pad * 2, hdrH);
        ctx.fillStyle = '#ffffff';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.font = `800 ${Math.max(10, Math.round(14 * fs * scale))}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
        const tagTxt = tagSuffix ? `${copy.tag} (${tagSuffix})` : copy.tag;
        ctx.fillText(tagTxt, pad + Math.round(6 * scale), pad + hdrH / 2);
        const idW = ctx.measureText(order.id || '').width;
        ctx.fillText(order.id || '', wPx - pad - Math.round(6 * scale) - idW, pad + hdrH / 2);

        const bodyTop = pad + hdrH + Math.round(4 * sizeRatio * scale);
        const showFullFooter = cfg.fullShowFooter !== false;
        const footerH = showFullFooter ? Math.round(17 * sizeRatio * scale) : 0;
        const bodyBottom = hPx - pad - footerH - Math.round(2 * scale);
        const bodyH = Math.max(40, bodyBottom - bodyTop);

        // v9.1.5: Apply full Admin Label Customizer settings to BOTH Shop Copy & Customer Copy!
        const nameScale = Number(cfg.nameSizeScale) || 1;
        const qtyScale = Number(cfg.qtySizeScale) || 1;
        const metaScale = Number(cfg.metaSizeScale) || 1;
        const qrScale = Number(cfg.qrSizeScale) || 1;
        const nameW = Number(cfg.nameWeight) || 900;
        const qtyW = Number(cfg.qtyWeight) || 900;
        const metaW = Number(cfg.metaWeight) || 700;
        const showDivider = cfg.fullShowDivider !== false;
        const qrPos = ['right', 'left', 'top', 'bottom'].includes(cfg.qrPosition) ? cfg.qrPosition : 'right';
        const infoAlign = ['left', 'center', 'right'].includes(cfg.infoAlign) ? cfg.infoAlign : 'left';
        const infoValign = ['top', 'middle', 'bottom'].includes(cfg.infoValign) ? cfg.infoValign : 'top';
        const qrOx = Math.round((Number(cfg.qrOffsetX) || 0) * scale);
        const qrOy = Math.round((Number(cfg.qrOffsetY) || 0) * scale);
        const infoOx = Math.round((Number(cfg.infoOffsetX) || 0) * scale);
        const infoOy = Math.round((Number(cfg.infoOffsetY) || 0) * scale);
        const fieldOrder = Array.isArray(cfg.fieldOrder) && cfg.fieldOrder.length
          ? cfg.fieldOrder
          : ['name', 'phone', 'item', 'qty', 'due', 'received'];

        const isStacked = (qrPos === 'top' || qrPos === 'bottom');
        const capFontSz = Math.max(9, Math.round(10.5 * fs * metaScale * scale));
        const capBlockH = copy.caption ? (capFontSz + Math.round(2 * scale)) : 0;
        const gapPx = Math.round(8 * sizeRatio * scale);

        let qrSize, qrX, qrY, infoX, infoY, infoW, infoH;

        if (!isStacked) {
          qrSize = Math.round(Math.min(bodyH - capBlockH, wPx * Math.min(0.46, 0.39 * qrScale)));
          if (qrPos === 'left') {
            qrX = Math.max(2, pad + qrOx);
            qrY = bodyTop + Math.max(0, Math.round((bodyH - qrSize - capBlockH) / 2)) + qrOy;
            const divX = Math.max(pad + qrSize + Math.round(gapPx / 2), qrX + qrSize + Math.round(gapPx / 2));
            if (showDivider) {
              ctx.strokeStyle = '#000000';
              ctx.lineWidth = Math.max(1, Math.round(1.2 * scale));
              ctx.beginPath();
              ctx.moveTo(divX, bodyTop);
              ctx.lineTo(divX, bodyBottom);
              ctx.stroke();
            }
            infoX = divX + Math.round(gapPx / 2);
            infoW = Math.max(40, wPx - pad - infoX);
          } else {
            qrX = Math.min(wPx - qrSize - 2, wPx - pad - qrSize + qrOx);
            qrY = bodyTop + Math.max(0, Math.round((bodyH - qrSize - capBlockH) / 2)) + qrOy;
            const divX = Math.min(wPx - pad - qrSize - Math.round(gapPx / 2), qrX - Math.round(gapPx / 2));
            if (showDivider) {
              ctx.strokeStyle = '#000000';
              ctx.lineWidth = Math.max(1, Math.round(1.2 * scale));
              ctx.beginPath();
              ctx.moveTo(divX, bodyTop);
              ctx.lineTo(divX, bodyBottom);
              ctx.stroke();
            }
            infoX = pad;
            infoW = Math.max(40, divX - pad - Math.round(gapPx / 2));
          }
          infoY = bodyTop;
          infoH = bodyH;
        } else {
          qrSize = Math.max(48, Math.round(Math.min(wPx - pad * 2, bodyH * Math.min(0.50, 0.44 * qrScale) - capBlockH)));
          qrX = Math.round((wPx - qrSize) / 2) + qrOx;
          const qrBandH = qrSize + capBlockH;
          if (qrPos === 'top') {
            qrY = bodyTop + qrOy;
            const divY = bodyTop + qrBandH + Math.round(gapPx / 2);
            if (showDivider) {
              ctx.strokeStyle = '#000000';
              ctx.lineWidth = Math.max(1, Math.round(1.2 * scale));
              ctx.beginPath();
              ctx.moveTo(pad, divY);
              ctx.lineTo(wPx - pad, divY);
              ctx.stroke();
            }
            infoX = pad;
            infoW = wPx - pad * 2;
            infoY = divY + Math.round(gapPx / 2);
            infoH = Math.max(24, bodyBottom - infoY);
          } else {
            qrY = bodyBottom - qrBandH + qrOy;
            const divY = bodyBottom - qrBandH - Math.round(gapPx / 2);
            if (showDivider) {
              ctx.strokeStyle = '#000000';
              ctx.lineWidth = Math.max(1, Math.round(1.2 * scale));
              ctx.beginPath();
              ctx.moveTo(pad, divY);
              ctx.lineTo(wPx - pad, divY);
              ctx.stroke();
            }
            infoX = pad;
            infoW = wPx - pad * 2;
            infoY = bodyTop;
            infoH = Math.max(24, divY - bodyTop - Math.round(gapPx / 2));
          }
        }

        drawQrMatrixOnCanvas(ctx, qrPayload, qrX, qrY, qrSize);
        if (copy.caption) {
          ctx.fillStyle = '#000000';
          ctx.textBaseline = 'top';
          ctx.textAlign = 'left';
          ctx.font = `${Math.min(metaW, 800)} ${capFontSz}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
          const capW = ctx.measureText(copy.caption).width;
          ctx.fillText(copy.caption, qrX + Math.max(0, Math.round((qrSize - capW) / 2)), qrY + qrSize + Math.round(1 * scale));
        }

        function wrapFullLines(text, fontStr, maxW, maxLines) {
          ctx.font = fontStr;
          const words = String(text || '').trim().split(/\s+/).filter(Boolean);
          if (!words.length) return [];
          const out = [];
          let line = '';
          for (let i = 0; i < words.length; i++) {
            const test = line ? (line + ' ' + words[i]) : words[i];
            if (ctx.measureText(test).width > maxW && line) {
              if (out.length + 1 >= maxLines) {
                let ell = line;
                while (ell.length > 2 && ctx.measureText(ell + '…').width > maxW) ell = ell.slice(0, -1);
                out.push(ell + '…');
                return out;
              }
              out.push(line);
              line = words[i];
            } else {
              line = test;
            }
          }
          if (line) {
            if (ctx.measureText(line).width > maxW) {
              let ell = line;
              while (ell.length > 2 && ctx.measureText(ell + '…').width > maxW) ell = ell.slice(0, -1);
              out.push(ell + '…');
            } else {
              out.push(line);
            }
          }
          return out;
        }

        // Build ordered field blocks (v9.1.5: allow multi-line customer name wrapping + auto-fit height)
        const vScale = isStacked ? 0.80 : 1;
        const _wrapFullW = Math.max(36, infoW - Math.max(0, infoOx));
        function buildFullBlocks(effScale) {
          const outBlocks = [];
          let itemsRendered = false;
          fieldOrder.forEach((fKey) => {
            if (fKey === 'name') {
              const sz = Math.max(13, Math.round(30 * fs * nameScale * effScale * scale));
              const font = `${nameW} ${sz}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
              const raw = order.customerName || 'Khách lẻ';
              const txt = cfg.nameUppercase ? String(raw).toUpperCase() : raw;
              const lh = Math.round(sz * 1.04);
              const nameMaxL = isStacked ? 2 : 3;
              const lines = wrapFullLines(txt, font, _wrapFullW, nameMaxL);
              if (lines.length) outBlocks.push({ font, lh, lines, gapAfter: Math.round(1.5 * sizeRatio * scale) });
            } else if (fKey === 'phone' && cfg.fullShowPhone !== false && order.customerPhone) {
              const sz = Math.max(10, Math.round(15.5 * fs * metaScale * effScale * scale));
              const font = `${metaW} ${sz}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
              const lh = Math.round(sz * 1.08);
              const lines = wrapFullLines(`SĐT: ${order.customerPhone}`, font, _wrapFullW, 1);
              if (lines.length) outBlocks.push({ font, lh, lines, gapAfter: Math.round(1.5 * sizeRatio * scale) });
            } else if ((fKey === 'item' || fKey === 'qty') && !itemsRendered && cfg.fullShowItems !== false) {
              itemsRendered = true;
              const sz = Math.max(11, Math.round(19 * fs * qtyScale * effScale * scale));
              const font = `${qtyW} ${sz}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
              const lh = Math.round(sz * 1.08);
              const maxL = (isStacked || hMm <= 32) ? 1 : 2;
              const lines = wrapFullLines(copy.itemsLine || '', font, _wrapFullW, maxL);
              if (lines.length) outBlocks.push({ font, lh, lines, gapAfter: Math.round(2 * sizeRatio * scale) });
            } else if (fKey === 'due' && cfg.fullShowDue !== false) {
              const sz = Math.max(10, Math.round(14.5 * fs * metaScale * effScale * scale));
              const font = `${metaW} ${sz}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
              const lh = Math.round(sz * 1.08);
              const lines = wrapFullLines(`Giao: ${copy.dueFull || ''}`, font, _wrapFullW, 1);
              if (lines.length) outBlocks.push({ font, lh, lines, gapAfter: Math.round(1 * sizeRatio * scale) });
            } else if (fKey === 'received' && cfg.fullShowReceived !== false) {
              const sz = Math.max(9, Math.round(12 * fs * metaScale * effScale * scale));
              const font = `${Math.min(metaW, 700)} ${sz}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
              const lh = Math.round(sz * 1.08);
              const lines = wrapFullLines(`Nhận: ${copy.createdShort || ''}`, font, _wrapFullW, 1);
              if (lines.length) outBlocks.push({ font, lh, lines, gapAfter: 0 });
            }
          });
          return outBlocks;
        }
        let blocks = buildFullBlocks(vScale);
        let totalContentH = blocks.reduce((acc, b, bi) => acc + (b.lines.length * b.lh) + (bi < blocks.length - 1 ? b.gapAfter : 0), 0);
        if (totalContentH > infoH && infoH > 20) {
          const fitRatio = Math.max(0.72, (infoH - Math.round(2 * scale)) / totalContentH);
          blocks = buildFullBlocks(vScale * fitRatio);
          totalContentH = blocks.reduce((acc, b, bi) => acc + (b.lines.length * b.lh) + (bi < blocks.length - 1 ? b.gapAfter : 0), 0);
        }
        let curY = infoY;
        if (infoValign === 'middle') curY = infoY + Math.max(0, Math.round((infoH - totalContentH) / 2));
        else if (infoValign === 'bottom') curY = infoY + Math.max(0, infoH - totalContentH);
        curY += infoOy;

        const effFullX = Math.max(infoX, infoX + infoOx);
        const effFullW = Math.max(36, (infoX + infoW) - effFullX);
        const drawX = infoAlign === 'center' ? (effFullX + Math.round(effFullW / 2)) : (infoAlign === 'right' ? (effFullX + effFullW) : effFullX);
        ctx.save();
        ctx.beginPath();
        ctx.rect(infoX, infoY, infoW, infoH + Math.round(2 * scale));
        ctx.clip();
        ctx.fillStyle = '#000000';
        ctx.textBaseline = 'top';
        ctx.textAlign = infoAlign;
        blocks.forEach((b) => {
          ctx.font = b.font;
          b.lines.forEach((ln) => {
            if (curY + Math.min(b.lh, 12) <= bodyBottom + Math.round(2 * scale)) {
              ctx.fillText(ln, drawX, curY, effFullW);
              curY += b.lh;
            }
          });
          curY += b.gapAfter;
        });
        ctx.restore();
        ctx.textAlign = 'left';

        // Footer
        if (showFullFooter) {
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = Math.max(1, Math.round(1.5 * scale));
        ctx.beginPath();
        ctx.moveTo(pad, hPx - pad - footerH);
        ctx.lineTo(wPx - pad, hPx - pad - footerH);
        ctx.stroke();
        ctx.font = `700 ${Math.max(9, Math.round(11.5 * fs * scale))}px -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
        drawWrappedCanvasText(ctx, copy.footerLine || '', pad, hPx - pad - footerH + Math.round(3 * scale), wPx - pad * 2, Math.round(14 * scale), 1);
        }

        return { canvas, widthMm: wMm, heightMm: hMm };
      }

      function buildOrderLabelCanvases203(order, scale = 1) {
        const cfg = getLabelTemplateConfig();
        const safeItems = (order.items && typeof order.items === 'object') ? order.items : {};
        const labelEntries = expandOrderToPerItemLabels(order);
        const itemCount = labelEntries.length;
        const itemsSummary = getItemTypeNames({ items: safeItems }).filter(k => (safeItems[k] || 0) > 0).map(k => `${k}×${safeItems[k]}`).join(', ');
        const qrPayload = buildOrderQRText(order);
        const pages = [];
        labelEntries.forEach((entry, idx) => {
          pages.push(renderItemLabelCanvas203(order, entry, idx, itemCount, qrPayload, cfg, scale));
        });
        const extraCopies = getExtraLabelDefinitions(order, itemCount, itemsSummary);
        extraCopies.forEach(copy => {
          pages.push(renderFullCopyLabelCanvas203(order, copy, qrPayload, cfg, scale));
        });
        return pages;
      }

      // Non-mutating builder + deferred commit so canceling Bluetooth/Share NEVER corrupts order.items
      function prepareExtraLabelJob203(scale = 1) {
        const order = orders.find(o => o.id === extraPrintState.orderId);
        if (!order) return null;
        const cfg = getLabelTemplateConfig();
        const itemQty = Math.max(0, Math.min(30, parseInt(extraPrintState.itemQty, 10) || 0));
        const includeShop = Boolean(extraPrintState.includeShopStub);
        const includeCust = Boolean(extraPrintState.includeCustStub);
        if (itemQty === 0 && !includeShop && !includeCust) return null;

        const safeItems = (order.items && typeof order.items === 'object') ? order.items : {};
        const oldTotalQty = Number(order.totalQty) || getItemTypeNames({ items: safeItems }).reduce((s, k) => s + (Number(safeItems[k]) || 0), 0);
        const willSupplement = Boolean(extraPrintState.addToOrder && itemQty > 0);
        const tagLabel = extraPrintState.mode === 'supplement' ? 'BỔ SUNG' : 'IN LẠI';

        const projectedItems = { ...safeItems };
        if (willSupplement && getItemTypeNames(order).includes(extraPrintState.itemType)) {
          projectedItems[extraPrintState.itemType] = (Number(projectedItems[extraPrintState.itemType]) || 0) + itemQty;
        }
        const projectedTotalQty = willSupplement ? (oldTotalQty + itemQty) : oldTotalQty;
        const projectedOrder = { ...order, items: projectedItems, totalQty: projectedTotalQty };
        const itemsSummary = getItemTypeNames({ items: projectedItems }).filter(k => (projectedItems[k] || 0) > 0).map(k => `${k}×${projectedItems[k]}`).join(', ');
        const qrPayload = buildOrderQRText(projectedOrder);

        const pages = [];
        for (let idx = 0; idx < itemQty; idx++) {
          const i = idx + 1;
          const seqText = willSupplement
            ? `SL: ${projectedTotalQty} (Tem ${oldTotalQty + i}/${projectedTotalQty})`
            : `SL: ${projectedTotalQty} (${tagLabel} ${i}/${itemQty})`;
          pages.push(renderItemLabelCanvas203(projectedOrder, {
            typeName: extraPrintState.itemType,
            customTitle: `${extraPrintState.itemType} • ${tagLabel}`,
            customQtyLine: seqText
          }, idx, projectedTotalQty, qrPayload, cfg, scale));
        }
        if (includeShop || includeCust) {
          const allExtras = getExtraLabelDefinitions(projectedOrder, projectedTotalQty, itemsSummary);
          const chosenExtras = allExtras.filter(c => (c.isCust && includeCust) || (!c.isCust && includeShop));
          chosenExtras.forEach(copy => {
            pages.push(renderFullCopyLabelCanvas203(projectedOrder, copy, qrPayload, cfg, scale, tagLabel));
          });
        }

        const commitSupplementIfNeeded = () => {
          if (!willSupplement) return;
          if (!order.items || typeof order.items !== 'object') order.items = {};
          if (getItemTypeNames(order).includes(extraPrintState.itemType)) {
            order.items[extraPrintState.itemType] = (Number(order.items[extraPrintState.itemType]) || 0) + itemQty;
          }
          order.totalQty = (Number(order.totalQty) || oldTotalQty) + itemQty;
          const noteAdd = `Bổ sung +${itemQty} ${extraPrintState.itemType}`;
          order.note = order.note ? `${order.note} | ${noteAdd}` : noteAdd;
          order.updatedAt = new Date().toISOString();
          safeSetStorage(STORAGE_KEY_ORDERS, orders);
          updateActiveBadges();
          renderRecentReceived();
          if (currentTab === 'deliver') renderDeliverTab();
          maybeAutoSyncDrive();
          showToast(`Đã bổ sung +${itemQty} ${extraPrintState.itemType} vào đơn ${order.id} (Tổng SL: ${order.totalQty})!`, 'success');
        };

        return { order, pages, commitSupplementIfNeeded };
      }

      function loadImageCorsForCanvas(url, timeoutMs = 2200) {
        return new Promise(resolve => {
          if (!url) return resolve(null);
          const img = new Image();
          img.crossOrigin = 'anonymous';
          let done = false;
          const finish = (res) => { if (!done) { done = true; resolve(res); } };
          const timer = setTimeout(() => finish(null), timeoutMs);
          img.onload = () => { clearTimeout(timer); finish(img); };
          img.onerror = () => { clearTimeout(timer); finish(null); };
          img.src = url;
        });
      }

      async function buildDeliveryReceiptCanvas203(order, scale = 1) {
        const wMm = 75;
        const hMm = 100;
        const wPx = Math.round(wMm * A318_DOTS_PER_MM * scale);
        const hPx = Math.round(hMm * A318_DOTS_PER_MM * scale);
        const padX = Math.round(18 * scale);
        const padTop = Math.round(14 * scale);
        const padBot = Math.round(12 * scale);
        const contentW = wPx - padX * 2;
        const safeItems = (order.items && typeof order.items === 'object') ? order.items : {};
        const activeItems = getItemTypeNames({ items: safeItems }).filter(k => (safeItems[k] || 0) > 0);
        const amt = Math.max(0, Math.round(Number(order && order.amount) || 0));
        const hasBank = Boolean(settings.bankId && settings.bankAcc);

        const canvas = document.createElement('canvas');
        canvas.width = wPx;
        canvas.height = hPx;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, wPx, hPx);
        ctx.fillStyle = '#000000';
        ctx.textBaseline = 'top';

        const fontFam = '-apple-system, "Segoe UI", Roboto, Arial, sans-serif';
        let y = padTop;

        const centerText = (txt, size, weight = 700, extraGap = 4) => {
          ctx.font = `${weight} ${Math.round(size * scale)}px ${fontFam}`;
          const tw = ctx.measureText(txt).width;
          if (tw <= contentW) {
            ctx.fillText(txt, Math.round((wPx - tw) / 2), y);
            y += Math.round((size + extraGap) * scale);
          } else {
            y = drawWrappedCanvasText(ctx, txt, padX, y, contentW, Math.round((size + 4) * scale), 2);
            y += Math.round(extraGap * 0.5 * scale);
          }
        };

        const drawDivider = (solid = false, thickness = 1.6, gapBefore = 4, gapAfter = 7) => {
          y += Math.round(gapBefore * scale);
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = Math.max(1.2, Math.round(thickness * scale));
          ctx.setLineDash(solid ? [] : [Math.round(5 * scale), Math.round(4 * scale)]);
          ctx.beginPath();
          ctx.moveTo(padX, y);
          ctx.lineTo(wPx - padX, y);
          ctx.stroke();
          ctx.setLineDash([]);
          y += Math.round(gapAfter * scale);
        };

        const rowLR = (left, right, size = 17, weight = 600, extraGap = 5, rightWeight = weight) => {
          ctx.font = `${rightWeight} ${Math.round(size * scale)}px ${fontFam}`;
          const rw = ctx.measureText(right).width;
          ctx.font = `${weight} ${Math.round(size * scale)}px ${fontFam}`;
          const leftMaxW = Math.max(60, contentW - rw - Math.round(10 * scale));
          let lTxt = String(left || '');
          while (lTxt.length > 3 && ctx.measureText(lTxt).width > leftMaxW) lTxt = lTxt.slice(0, -1);
          if (lTxt !== String(left || '')) lTxt = lTxt.slice(0, -1) + '…';
          ctx.fillText(lTxt, padX, y);
          ctx.font = `${rightWeight} ${Math.round(size * scale)}px ${fontFam}`;
          ctx.fillText(right, Math.max(padX, wPx - padX - rw), y);
          y += Math.round((size + extraGap) * scale);
        };

        // 1. Circular Monogram Logo (NT)
        const logoR = Math.round(28 * scale);
        const logoCx = Math.round(wPx / 2);
        const logoCy = y + logoR;
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = Math.max(2, Math.round(3 * scale));
        ctx.beginPath();
        ctx.arc(logoCx, logoCy, logoR, 0, Math.PI * 2);
        ctx.stroke();
        const shopWords = String(settings.shopName || 'Ngọc Trí').trim().split(/\s+/).filter(Boolean);
        const mono = shopWords.length >= 2
          ? (shopWords[shopWords.length - 2][0] + shopWords[shopWords.length - 1][0]).toUpperCase()
          : 'NT';
        ctx.font = `900 ${Math.round(24 * scale)}px ${fontFam}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(mono, logoCx, logoCy + Math.round(1 * scale));
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        y += logoR * 2 + Math.round(8 * scale);

        // 2. Shop Name, Address, Phone
        centerText(String(settings.shopName || 'Tiệm Giặt Ủi Ngọc Trí'), 26, 900, 5);
        if (settings.shopAddress) centerText(String(settings.shopAddress), 14, 600, 3);
        if (settings.shopPhone) centerText(`Điện thoại: ${settings.shopPhone}`, 15, 700, 4);

        // Dashed divider + Title
        drawDivider(false, 1.5, 3, 7);
        centerText('PHIẾU THANH TOÁN', 22, 900, 7);

        // 3. Order & Customer Metadata
        const createdDate = order.receivedAt ? new Date(order.receivedAt) : new Date();
        const pad2 = (n) => String(n).padStart(2, '0');
        const dateStr = `${pad2(createdDate.getDate())}/${pad2(createdDate.getMonth() + 1)}/${createdDate.getFullYear()}`;
        const now = new Date();
        const printTimeStr = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()}-${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
        rowLR(`HĐ: ${order.id || ''}`, `Ngày lập: ${dateStr}`, 15, 700, 5, 600);

        const custLine = `KH: ${order.customerName || 'Khách lẻ'}${order.customerPhone ? ' - ĐT: ' + order.customerPhone : ''}`;
        ctx.font = `700 ${Math.round(16 * scale)}px ${fontFam}`;
        y = drawWrappedCanvasText(ctx, custLine, padX, y, contentW, Math.round(20 * scale), 2);
        y += Math.round(2 * scale);

        const shelfLbl = typeof getOrderShelfLabel === 'function' ? getOrderShelfLabel(order) : '';
        const dueCompact = typeof formatDueDateWithWeekdayAndPeriod === 'function' ? formatDueDateWithWeekdayAndPeriod(order) : formatDueDateTimeVN(order);
        if (shelfLbl) {
          rowLR(`Hẹn giao: ${dueCompact}`, `Kệ: ${shelfLbl}`, 14, 600, 6, 800);
        } else {
          ctx.font = `600 ${Math.round(14 * scale)}px ${fontFam}`;
          y = drawWrappedCanvasText(ctx, `Hẹn giao: ${dueCompact}`, padX, y, contentW, Math.round(18 * scale), 1);
          y += Math.round(4 * scale);
        }

        // 4. Items Table (NO per-item prices, matching user request)
        rowLR('Hàng hóa / Dịch vụ', 'SL', 15, 900, 3, 900);
        drawDivider(true, 2, 1, 6);

        const compactItems = activeItems.length > 4;
        const itemFontSz = compactItems ? 14.5 : 16;
        const itemGap = compactItems ? 4 : 6;
        activeItems.forEach((k, idx) => {
          const isClothesKg = (k === 'Quần áo' && Number(order.clothesKg) > 0);
          const lbl = isClothesKg ? `#${idx + 1}. ${k} (${order.clothesKg} kg)` : `#${idx + 1}. ${k}`;
          rowLR(lbl, `${safeItems[k]}`, itemFontSz, 700, itemGap, 800);
        });
        if (!activeItems.length) {
          rowLR('#1. Đồ giặt ủi', `${order.totalQty || 1}`, itemFontSz, 700, itemGap, 800);
        }
        if (order.note) {
          ctx.font = `italic 600 ${Math.round(13.5 * scale)}px ${fontFam}`;
          y = drawWrappedCanvasText(ctx, `Ghi chú: ${order.note}`, padX, y, contentW, Math.round(17 * scale), 2);
          y += Math.round(2 * scale);
        }

        drawDivider(true, 1.5, 3, 7);

        // 5. Print time (left) + Total & Payment status (right-aligned)
        const summaryStartY = y;
        ctx.font = `600 ${Math.round(12.5 * scale)}px ${fontFam}`;
        ctx.fillText(`Giờ in: ${printTimeStr}`, padX, summaryStartY + Math.round(3 * scale));

        const totalTxt = `Tổng cộng: ${amt > 0 ? formatVND(amt) : 'Chưa nhập'}`;
        ctx.font = `900 ${Math.round(20 * scale)}px ${fontFam}`;
        const totW = ctx.measureText(totalTxt).width;
        ctx.fillText(totalTxt, Math.max(padX, wPx - padX - totW), summaryStartY);
        y = summaryStartY + Math.round(25 * scale);

        const payStatusTxt = order.paid ? 'Trạng thái: ĐÃ THANH TOÁN' : 'Trạng thái: Chưa thanh toán';
        ctx.font = `800 ${Math.round(14.5 * scale)}px ${fontFam}`;
        const psW = ctx.measureText(payStatusTxt).width;
        ctx.fillText(payStatusTxt, Math.max(padX, wPx - padX - psW), y);
        y += Math.round(22 * scale);

        // 6. Centered VietQR Block + Footer (dynamically sized to fit cleanly inside 100mm)
        const footerH = Math.round(24 * scale);
        const bankTextH = hasBank ? Math.round((20 + (settings.bankOwner ? 19 : 0) + 22) * scale) : 0;
        const availForQr = hPx - padBot - footerH - bankTextH - y - Math.round(8 * scale);

        if (hasBank && availForQr >= Math.round(90 * scale)) {
          const bankLabel = String(BANK_NAMES[settings.bankId] || settings.bankId || '').toUpperCase();
          centerText(bankLabel, 15, 900, 4);

          const qrSize = Math.min(Math.round(210 * scale), Math.max(Math.round(95 * scale), availForQr));
          try {
            const emvPayload = typeof buildVietQREmvPayload === 'function' ? buildVietQREmvPayload(order) : '';
            if (emvPayload) {
              drawQrMatrixOnCanvas(ctx, emvPayload, Math.round((wPx - qrSize) / 2), y, qrSize);
              y += qrSize + Math.round(6 * scale);
            } else {
              const qrUrl = typeof buildVietQRUrl === 'function' ? buildVietQRUrl(order) : '';
              const qrImg = await loadImageCorsForCanvas(qrUrl, 800);
              if (qrImg) {
                ctx.drawImage(qrImg, Math.round((wPx - qrSize) / 2), y, qrSize, qrSize);
                y += qrSize + Math.round(6 * scale);
              }
            }
          } catch (_) {}

          if (settings.bankOwner) centerText(String(settings.bankOwner).toUpperCase(), 14.5, 800, 2);
          centerText(String(settings.bankAcc || ''), 17, 900, 4);
        }

        // Bottom Thank-you line pinned cleanly near bottom
        const footY = Math.min(hPx - padBot - Math.round(18 * scale), Math.max(y + Math.round(4 * scale), hPx - padBot - Math.round(22 * scale)));
        ctx.font = `800 ${Math.round(14.5 * scale)}px ${fontFam}`;
        const tyTxt = 'Cảm ơn quý khách, hẹn gặp lại!';
        const tyW = ctx.measureText(tyTxt).width;
        ctx.fillText(tyTxt, Math.max(padX, Math.round((wPx - tyW) / 2)), footY);

        return { canvas, widthMm: wMm, heightMm: hMm, isReceipt: true };
      }

      // Offline Zero-Dependency Multi-Page PDF 1.4 Builder (exact mm page size for FlashLabel / FlashLabel Pro)
      function buildExactMmPdfBlobFromCanvases(pages) {
        const encoder = new TextEncoder();
        const chunks = [];
        let offset = 0;
        const pushStr = (s) => { const b = encoder.encode(s); chunks.push(b); offset += b.length; };
        const pushBytes = (b) => { chunks.push(b); offset += b.length; };

        const objects = [];
        const addObj = (parts) => {
          objects.push(parts);
          return objects.length;
        };

        const catalogId = addObj([]); // 1
        const pagesId = addObj([]);   // 2
        const pageIds = [];

        for (let i = 0; i < pages.length; i++) {
          const p = pages[i];
          const wPt = (p.widthMm * 72 / 25.4).toFixed(2);
          const hPt = (p.heightMm * 72 / 25.4).toFixed(2);
          const dataUrl = p.canvas.toDataURL('image/jpeg', 0.92);
          const b64 = dataUrl.split(',')[1] || '';
          const bin = atob(b64);
          const jpgBytes = new Uint8Array(bin.length);
          for (let j = 0; j < bin.length; j++) jpgBytes[j] = bin.charCodeAt(j);

          const imgId = addObj([
            `<< /Type /XObject /Subtype /Image /Width ${p.canvas.width} /Height ${p.canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpgBytes.length} >>\nstream\n`,
            jpgBytes,
            `\nendstream`
          ]);
          const contentStr = `q\n${wPt} 0 0 ${hPt} 0 0 cm\n/Im0 Do\nQ\n`;
          const contentBytes = encoder.encode(contentStr);
          const contentId = addObj([
            `<< /Length ${contentBytes.length} >>\nstream\n`,
            contentBytes,
            `\nendstream`
          ]);
          const pageId = addObj([
            `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${wPt} ${hPt}] /CropBox [0 0 ${wPt} ${hPt}] /Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>`
          ]);
          pageIds.push(pageId);
        }

        objects[catalogId - 1] = [`<< /Type /Catalog /Pages ${pagesId} 0 R >>`];
        objects[pagesId - 1] = [`<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`];

        pushStr('%PDF-1.4\n');
        pushBytes(new Uint8Array([0x25, 0xE2, 0xE3, 0xCF, 0xD3, 0x0A]));
        const offsets = [0];
        for (let i = 0; i < objects.length; i++) {
          offsets.push(offset);
          pushStr(`${i + 1} 0 obj\n`);
          for (const part of objects[i]) {
            if (typeof part === 'string') pushStr(part);
            else pushBytes(part);
          }
          pushStr('\nendobj\n');
        }
        const xrefOffset = offset;
        pushStr(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
        for (let i = 1; i <= objects.length; i++) {
          pushStr(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
        }
        pushStr(`trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);
        return new Blob(chunks, { type: 'application/pdf' });
      }

      async function shareOrDownloadFlashLabelPdf(pages, fileName, titleText) {
        if (!pages || !pages.length) {
          showToast('Chưa có tem nào để xuất in FlashLabel.', 'warning');
          return false;
        }
        const pdfBlob = buildExactMmPdfBlobFromCanvases(pages);
        const safeName = String(fileName || 'Tem-FlashLabel.pdf').replace(/[^a-zA-Z0-9._-]/g, '_');
        const pdfFile = new File([pdfBlob], safeName, { type: 'application/pdf' });
        if (_pendingIosShareBlobUrl) {
          try { URL.revokeObjectURL(_pendingIosShareBlobUrl); } catch (_) {}
        }
        _pendingIosShareBlobUrl = URL.createObjectURL(pdfBlob);
        _pendingIosShareFile = pdfFile;
        _pendingIosShareTitle = titleText || 'In tem FlashLabel A318 BT';
        document.getElementById('ios-share-rescue-bar')?.classList.add('hidden');

        const isIOS = isAppleMobileDevice();
        // v9.1.5: On iOS Safari / Home Screen PWA, share PURE { files: [pdfFile] } without title so FlashLabel appears reliably!
        try {
          const canShareFiles = typeof navigator.share === 'function' && (
            typeof navigator.canShare !== 'function' || navigator.canShare({ files: [pdfFile] })
          );
          if (canShareFiles) {
            await navigator.share(isIOS ? { files: [pdfFile] } : { files: [pdfFile], title: _pendingIosShareTitle });
            showToast(`Đã gửi ${pages.length} trang PDF chuẩn ${pages[0].widthMm}×${pages[0].heightMm}mm sang ứng dụng FlashLabel!`, 'success');
            return true;
          }
        } catch (err) {
          if (err && err.name === 'AbortError') return false;
          // On iPhone/iPad: ANY share failure (NotAllowedError, InvalidStateError, gesture timeout) -> show instant 1-tap rescue bar (NEVER silently fail on <a download>)
          if (isIOS) {
            document.getElementById('ios-share-rescue-bar')?.classList.remove('hidden');
            showToast('Chạm nút "Chia sẻ FlashLabel" hoặc "Mở PDF" ở thanh màu tím bên dưới để in ngay!', 'info');
            return false;
          }
        }
        if (isIOS) {
          // iOS where navigator.canShare({files}) is unavailable: show rescue bar AND try opening PDF directly
          document.getElementById('ios-share-rescue-bar')?.classList.remove('hidden');
          try { window.open(_pendingIosShareBlobUrl, '_blank', 'noopener'); } catch (_) {}
          showToast('Đã tạo file PDF 60×40mm — bấm "Chia sẻ FlashLabel" hoặc "Mở PDF" ở thanh màu tím để in!', 'info');
          return true;
        }
        // Desktop / Android fallback: download PDF directly
        const a = document.createElement('a');
        a.href = _pendingIosShareBlobUrl;
        a.download = safeName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        showToast(`Đã tải file PDF (${pages.length} trang đúng khổ ${pages[0].widthMm}×${pages[0].heightMm}mm) — mở bằng app FlashLabel để in!`, 'success');
        return true;
      }

      // Convert 203 DPI Canvas to TSPL BITMAP command bytes (1-bit thermal bitmap: 0=black, 1=white in TSPL mode 0)
      function encodeCanvasToTsplBytes(canvas, widthMm, heightMm, opts = {}) {
        const w = canvas.width;
        const h = canvas.height;
        const widthBytes = Math.ceil(w / 8);
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const imgData = ctx.getImageData(0, 0, w, h).data;
        const bitmap = new Uint8Array(widthBytes * h);
        bitmap.fill(0xFF); // 1 = white in TSPL BITMAP
        for (let y = 0; y < h; y++) {
          const rowOff = y * widthBytes;
          for (let x = 0; x < w; x++) {
            const pIdx = (y * w + x) * 4;
            const lum = imgData[pIdx] * 0.299 + imgData[pIdx + 1] * 0.587 + imgData[pIdx + 2] * 0.114;
            if (lum < 168) {
              bitmap[rowOff + (x >> 3)] &= ~(0x80 >> (x & 7));
            }
          }
        }
        const density = Number.isFinite(opts.density) ? opts.density : 10;
        const gapMm = Number.isFinite(opts.gapMm) ? opts.gapMm : 2;
        const enc = new TextEncoder();
        const header = enc.encode(
          `SIZE ${widthMm} mm,${heightMm} mm\r\n` +
          `GAP ${gapMm} mm,0 mm\r\n` +
          `DIRECTION 1\r\n` +
          `DENSITY ${density}\r\n` +
          `CLS\r\n` +
          `BITMAP 0,0,${widthBytes},${h},0,`
        );
        const footer = enc.encode(`\r\nPRINT 1,1\r\n`);
        const out = new Uint8Array(header.length + bitmap.length + footer.length);
        out.set(header, 0);
        out.set(bitmap, header.length);
        out.set(footer, header.length + bitmap.length);
        return out;
      }

      async function findWritableBleCharacteristic(server) {
        const services = await server.getPrimaryServices().catch(() => []);
        const candidates = [];
        for (const svc of services) {
          const svcUuid = String(svc.uuid || '').toLowerCase();
          const isKnownSvc = A318_BLE_SERVICE_UUIDS.includes(svcUuid);
          const chars = await svc.getCharacteristics().catch(() => []);
          for (const ch of chars) {
            if (!ch.properties || (!ch.properties.writeWithoutResponse && !ch.properties.write)) continue;
            const cUuid = String(ch.uuid || '').toLowerCase();
            let score = 0;
            if (isKnownSvc) score += 20;
            if (A318_PREFERRED_CHAR_PREFIXES.some(p => cUuid.startsWith(p))) score += 30;
            if (ch.properties.writeWithoutResponse) score += 10;
            candidates.push({ ch, score });
          }
        }
        candidates.sort((a, b) => b.score - a.score);
        return candidates.length ? candidates[0].ch : null;
      }

      async function connectToBlePrinterDevice(device) {
        if (!device || !device.gatt) return null;
        if (_btDisconnectBoundDevice !== device) {
          device.addEventListener('gattserverdisconnected', () => {
            _btPrinterChar = null;
            updateBtPrinterStatusUI(false);
          });
          _btDisconnectBoundDevice = device;
        }
        const server = device.gatt.connected ? device.gatt : await device.gatt.connect();
        const writeChar = await findWritableBleCharacteristic(server);
        if (!writeChar) {
          throw new Error('Không tìm thấy kênh ghi dữ liệu in BLE trên thiết bị đã chọn.');
        }
        _btPrinterDevice = device;
        _btPrinterChar = writeChar;
        updateBtPrinterStatusUI(true, device.name || 'A318 BT');
        return writeChar;
      }

      async function ensureA318BluetoothConnected() {
        if (_btPrinterDevice && _btPrinterDevice.gatt && _btPrinterDevice.gatt.connected && _btPrinterChar) {
          return _btPrinterChar;
        }
        if (!navigator.bluetooth) {
          throw new Error('NO_WEB_BLUETOOTH');
        }
        // 1. Try silent reconnect to previously paired device in current session
        if (_btPrinterDevice && _btPrinterDevice.gatt) {
          try {
            return await connectToBlePrinterDevice(_btPrinterDevice);
          } catch (_) {}
        }
        // 2. Try silent reconnect to already-permitted browser BLE devices (Chrome/Edge)
        if (typeof navigator.bluetooth.getDevices === 'function') {
          try {
            const knownDevices = await navigator.bluetooth.getDevices();
            const printerDev = knownDevices.find(d => /A318|FLASH|LABEL|PRINT|GP-|PT-|MHT/i.test(d.name || '')) || knownDevices[0];
            if (printerDev && printerDev.gatt) {
              return await connectToBlePrinterDevice(printerDev);
            }
          } catch (_) {}
        }
        // 3. Open browser Bluetooth device picker
        const device = await navigator.bluetooth.requestDevice({
          acceptAllDevices: true,
          optionalServices: A318_BLE_SERVICE_UUIDS
        });
        return await connectToBlePrinterDevice(device);
      }

      async function writeBytesToBlePrinter(ch, bytes) {
        let chunkSize = 100;
        let off = 0;
        const sendSlice = async (slice) => {
          if (ch.properties && ch.properties.writeWithoutResponse && typeof ch.writeValueWithoutResponse === 'function') {
            await ch.writeValueWithoutResponse(slice);
          } else if (typeof ch.writeValueWithResponse === 'function') {
            await ch.writeValueWithResponse(slice);
          } else {
            await ch.writeValue(slice);
          }
        };
        while (off < bytes.length) {
          const slice = bytes.subarray(off, Math.min(off + chunkSize, bytes.length));
          let timeoutId;
          try {
            await Promise.race([
              sendSlice(slice),
              new Promise((_, reject) => {
                timeoutId = setTimeout(() => {
                  const err = new Error('Hết thời gian chờ gửi dữ liệu Bluetooth.');
                  err.code = 'BLE_WRITE_TIMEOUT';
                  reject(err);
                }, 10000);
              })
            ]);
            off += slice.length;
            await new Promise(r => setTimeout(r, chunkSize <= 20 ? 8 : 12));
          } catch (err) {
            if (timeoutId) clearTimeout(timeoutId);
            if (err && err.code === 'BLE_WRITE_TIMEOUT') {
              if (_btPrinterDevice && _btPrinterDevice.gatt && _btPrinterDevice.gatt.connected) {
                _btPrinterDevice.gatt.disconnect();
              }
              _btPrinterChar = null;
              updateBtPrinterStatusUI(false);
              throw err;
            }
            // Adaptive MTU fallback: step down to 20-byte BLE standard payload without losing data
            if (chunkSize > 20) {
              chunkSize = 20;
              await new Promise(r => setTimeout(r, 30));
              continue;
            }
            throw err;
          } finally {
            if (timeoutId) clearTimeout(timeoutId);
          }
        }
      }

      function enqueueBluetoothPrintJob(job) {
        const queuedJob = printQueue.then(job, job);
        printQueue = queuedJob.catch(() => {});
        return queuedJob;
      }

      async function printCanvasesViaBluetoothA318(pages, buildHiResFallbackPages, browserFallback) {
        if (!pages || !pages.length) {
          showToast('Chưa có tem nào để in.', 'warning');
          return false;
        }
        // Fast-path: iPhone/iPad Safari lacks Web Bluetooth -> immediately route to crisp 2x FlashLabel PDF
        if (!navigator.bluetooth) {
          showToast('iPhone/iPad không hỗ trợ Web Bluetooth — đang xuất PDF siêu nét sang app FlashLabel!', 'info');
          const hiPages = typeof buildHiResFallbackPages === 'function' ? await buildHiResFallbackPages() : pages;
          return await shareOrDownloadFlashLabelPdf(hiPages, `Tem-A318BT-${getTodayISO(0)}.pdf`, 'In tem FlashLabel A318 BT');
        }
        if (_isBtPrinting) showToast('Lệnh in đã được xếp hàng, sẽ chạy tuần tự sau lệnh trước.', 'info');
        return await enqueueBluetoothPrintJob(async () => {
          _isBtPrinting = true;
          try {
            setPrintProgressUI(true, 'Đang kết nối máy in Bluetooth FlashLabel A318 BT...', 12);
            let ch;
            try {
              ch = await ensureA318BluetoothConnected();
            } catch (err) {
              updateBtPrinterStatusUI(false);
              if (typeof browserFallback === 'function') {
                setPrintProgressUI(false);
                showToast('Không kết nối được Bluetooth — đang chuyển sang in bằng trình duyệt.', 'info');
                return Boolean(await browserFallback());
              }
              throw err;
            }
            const baseOpts = getA318PrinterOptions();
            for (let i = 0; i < pages.length; i++) {
              const p = pages[i];
              const pct = Math.round(15 + ((i + 1) / pages.length) * 82);
              setPrintProgressUI(true, `Đang in ${p.isReceipt ? 'phiếu giao đồ' : `tem ${i + 1}/${pages.length}`} trên A318 BT...`, pct);
              if (!_btPrinterDevice || !_btPrinterDevice.gatt || !_btPrinterDevice.gatt.connected || !_btPrinterChar) {
                updateBtPrinterStatusUI(false);
                try {
                  ch = await ensureA318BluetoothConnected();
                } catch (err) {
                  if (i === 0 && typeof browserFallback === 'function') {
                    setPrintProgressUI(false);
                    showToast('Mất kết nối Bluetooth — đang chuyển sang in bằng trình duyệt.', 'info');
                    return Boolean(await browserFallback());
                  }
                  throw new Error('Mất kết nối máy in Bluetooth và không thể kết nối lại: ' + (err && err.message ? err.message : 'Lỗi không xác định'));
                }
              }
              const opts = p.isReceipt ? { ...baseOpts, gapMm: 0 } : baseOpts;
              const tspl = encodeCanvasToTsplBytes(p.canvas, p.widthMm, p.heightMm, opts);
              await writeBytesToBlePrinter(ch, tspl);
              if (i < pages.length - 1) await new Promise(r => setTimeout(r, 180));
            }
            setPrintProgressUI(false);
            showToast(`Đã in thành công ${pages.length} ${pages[0].isReceipt ? 'phiếu' : 'tem'} trên máy FlashLabel A318 BT!`, 'success');
            return true;
          } catch (err) {
            setPrintProgressUI(false);
            showToast('Lỗi in Bluetooth A318 BT: ' + (err && err.message ? err.message : 'Không kết nối được'), 'error');
            return false;
          } finally {
            _isBtPrinting = false;
          }
        });
      }

      async function executePrintOrderFlashLabelPdf(orderId) {
        const order = orders.find(o => o.id === orderId);
        if (!order) { showToast('Không tìm thấy đơn hàng.', 'error'); return false; }
        const pages = buildOrderLabelCanvases203(order, 2); // 2x (406 DPI) for ultra-crisp PDF in FlashLabel app
        return await shareOrDownloadFlashLabelPdf(pages, `Tem-${order.id}.pdf`, `In tem ${order.customerName} (${order.id})`);
      }

      async function executePrintOrderBluetoothA318(orderId) {
        const order = orders.find(o => o.id === orderId);
        if (!order) { showToast('Không tìm thấy đơn hàng.', 'error'); return false; }
        const pages = buildOrderLabelCanvases203(order, 1); // exact 203 DPI (8 dots/mm)
        return await printCanvasesViaBluetoothA318(pages, () => buildOrderLabelCanvases203(order, 2), () => {
          executePrint60x40(orderId);
          return true;
        });
      }

      async function executeSmartPrintOrder(orderId) {
        const mode = getEffectivePrintMode();
        if (mode === 'flashlabel') return await executePrintOrderFlashLabelPdf(orderId);
        if (mode === 'bt') return await executePrintOrderBluetoothA318(orderId);
        executePrint60x40(orderId);
        return true;
      }

      async function executePrintExtraFlashLabelPdf() {
        const job = prepareExtraLabelJob203(2);
        if (!job || !job.pages.length) { showToast('Vui lòng chọn ít nhất 1 tem để in.', 'error'); return false; }
        const ok = await shareOrDownloadFlashLabelPdf(job.pages, `TemThem-${extraPrintState.orderId || 'A318'}.pdf`, 'In thêm tem FlashLabel A318 BT');
        if (ok) job.commitSupplementIfNeeded();
        return ok;
      }

      async function executePrintExtraBluetoothA318() {
        const job = prepareExtraLabelJob203(1);
        if (!job || !job.pages.length) { showToast('Vui lòng chọn ít nhất 1 tem để in.', 'error'); return false; }
        const ok = await printCanvasesViaBluetoothA318(job.pages, () => {
          const hi = prepareExtraLabelJob203(2);
          return hi ? hi.pages : job.pages;
        }, () => {
          executePrintExtraLabels();
          return true;
        });
        if (ok) job.commitSupplementIfNeeded();
        return ok;
      }

      async function executeSmartPrintExtra() {
        const mode = getEffectivePrintMode();
        if (mode === 'flashlabel') return await executePrintExtraFlashLabelPdf();
        if (mode === 'bt') return await executePrintExtraBluetoothA318();
        executePrintExtraLabels();
        return true;
      }

      async function executePrintReceiptFlashLabelPdf(orderId) {
        const order = orders.find(o => o.id === orderId);
        if (!order) { showToast('Không tìm thấy đơn hàng.', 'error'); return false; }
        const page = await buildDeliveryReceiptCanvas203(order, 2);
        return await shareOrDownloadFlashLabelPdf([page], `PhieuGiao-${order.id}.pdf`, `Phiếu giao đồ ${order.id}`);
      }

      async function executePrintReceiptBluetoothA318(orderId) {
        const order = orders.find(o => o.id === orderId);
        if (!order) { showToast('Không tìm thấy đơn hàng.', 'error'); return false; }
        const page = await buildDeliveryReceiptCanvas203(order, 1);
        return await printCanvasesViaBluetoothA318([page], async () => [await buildDeliveryReceiptCanvas203(order, 2)], () => {
          executePrintDeliveryReceipt(orderId);
          return true;
        });
      }

      async function executeSmartPrintReceipt(orderId) {
        const mode = getEffectivePrintMode();
        if (mode === 'flashlabel') return await executePrintReceiptFlashLabelPdf(orderId);
        if (mode === 'bt') return await executePrintReceiptBluetoothA318(orderId);
        executePrintDeliveryReceipt(orderId);
        return true;
      }

      async function executeTestPrintA318BT() {
        const cfg = getLabelTemplateConfig();
        const sampleOrder = {
          id: 'TEST-A318BT',
          customerName: settings.shopName || 'TIỆM GIẶT ỦI NGỌC TRÍ',
          customerPhone: settings.shopPhone || '0900.000.000',
          items: { 'Quần áo': 1 },
          totalQty: 1,
          receivedAt: new Date().toISOString(),
          dueDate: getTodayISO(0),
          duePeriod: 'afternoon'
        };
        const makeSample = (sc) => renderItemLabelCanvas203(sampleOrder, {
          typeName: 'IN THỬ A318 BT',
          customTitle: `IN THỬ A318 BT (${cfg.widthMm}×${cfg.heightMm}mm)`,
          customQtyLine: 'Đầu in 203 DPI • Kết nối OK!'
        }, 0, 1, 'TEST-A318BT', cfg, sc);
        await printCanvasesViaBluetoothA318([makeSample(1)], () => [makeSample(2)]);
      }

      // ============================================================
      // 12. PART 2: DELIVER TAB (GROUPED BY DAY + QUICK CONTACT)
      // ============================================================
      function getDuePeriodLabel(period) {
        if (period === 'morning') return 'Sáng';
        if (period === 'afternoon') return 'Chiều';
        if (period === 'evening') return 'Tối';
        return '';
      }

      function getDuePeriodRank(period) {
        if (period === 'morning') return 1;
        if (period === 'afternoon') return 2;
        if (period === 'evening') return 3;
        return 2;
      }

      function formatDueDateTimeVN(orderOrDate, explicitPeriod) {
        let dStr = '', per = '';
        if (orderOrDate && typeof orderOrDate === 'object') {
          dStr = orderOrDate.dueDate || '';
          per = orderOrDate.duePeriod || '';
        } else {
          dStr = orderOrDate || '';
          per = explicitPeriod || '';
        }
        const datePart = formatDateVN(dStr);
        const pLabel = getDuePeriodLabel(per);
        return pLabel ? `${pLabel} ${datePart}` : datePart;
      }

      function formatDueDateWithWeekdayAndPeriod(order) {
        if (!order) return '';
        const base = formatDueDateWithWeekday(order.dueDate);
        const pLabel = getDuePeriodLabel(order.duePeriod);
        return pLabel ? `${pLabel} ${base}` : base;
      }

      function isOrderSameDayUrgent(order, todayISO) {
        if (!order) return false;
        if (order.status !== 'pending' && order.status !== 'washing') return false;
        const d = getISODateOnly(order.dueDate);
        return Boolean(d && d <= todayISO);
      }

      function getOrderOverdueDays(order, todayISO) {
        if (!order || order.status === 'delivered' || !order.dueDate) return 0;
        const dueIso = getISODateOnly(order.dueDate);
        const refIso = todayISO || getTodayISO(0);
        if (!dueIso || dueIso >= refIso) return 0;
        const [dy, dm, dd] = dueIso.split('-').map(Number);
        const [ty, tm, td] = refIso.split('-').map(Number);
        const dueMs = new Date(dy, (dm || 1) - 1, dd || 1).getTime();
        const todayMs = new Date(ty, (tm || 1) - 1, td || 1).getTime();
        const diffDays = Math.round((todayMs - dueMs) / 86400000);
        return diffDays > 0 ? diffDays : 0;
      }

      function setReceiveDuePeriodUI(period) {
        const val = (period === 'morning' || period === 'evening') ? period : 'afternoon';
        const inp = document.getElementById('inp-due-period');
        if (inp) inp.value = val;
        document.querySelectorAll('.due-period-btn').forEach(btn => {
          const active = btn.dataset.duePeriod === val;
          btn.className = active
            ? 'due-period-btn text-xs px-2.5 py-1 rounded-md bg-sky-600 text-white font-bold shadow-2xs transition-all'
            : 'due-period-btn text-xs px-2.5 py-1 rounded-md text-slate-600 hover:text-slate-900 font-semibold transition-all';
        });
      }

      function getStatusBadgeHtml(status) {
        if (status === 'pending') return `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-200 text-slate-800 shrink-0">Chưa giặt</span>`;
        if (status === 'washing') return `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 shrink-0">Đang giặt</span>`;
        if (status === 'ready') return `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-sky-100 text-sky-800 shrink-0">Giặt xong</span>`;
        return `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 shrink-0">Đã giao</span>`;
      }

      function renderDeliverStats() {
        const todayISO = getTodayISO(0);
        const pendingOrders = orders.filter(o => o.status === 'pending');
        const washingOrders = orders.filter(o => o.status === 'washing');
        const readyOrders = orders.filter(o => o.status === 'ready');
        const deliveredOrders = orders.filter(o => o.status === 'delivered');

        const activeCount = pendingOrders.length + washingOrders.length + readyOrders.length;
        const elTot = document.getElementById('stat-total');
        const elPen = document.getElementById('stat-pending');
        const elWas = document.getElementById('stat-washing');
        const elRdy = document.getElementById('stat-ready');
        const elDel = document.getElementById('stat-delivered');
        const archiveCard = document.getElementById('btn-deliver-open-archive');
        if (elTot) elTot.textContent = activeCount;
        if (elPen) elPen.textContent = pendingOrders.length;
        if (elWas) elWas.textContent = washingOrders.length;
        if (elRdy) elRdy.textContent = readyOrders.length;
        if (elDel) elDel.textContent = deliveredOrders.length;
        if (archiveCard) archiveCard.classList.toggle('hidden', !isSuperAdmin());
        const statsGrid = document.getElementById('deliver-stats-grid');
        if (statsGrid) {
          statsGrid.classList.toggle('grid-cols-5', isSuperAdmin());
          statsGrid.classList.toggle('grid-cols-4', !isSuperAdmin());
        }

        // Cập nhật thông báo ưu tiên đơn lấy trong hôm nay
        const urgPending = pendingOrders.filter(o => isOrderSameDayUrgent(o, todayISO));
        const urgWashing = washingOrders.filter(o => isOrderSameDayUrgent(o, todayISO));
        const urgTotal = urgPending.length + urgWashing.length;
        const urgBanner = document.getElementById('deliver-urgent-banner');
        const urgTitle = document.getElementById('deliver-urgent-title');
        const urgSub = document.getElementById('deliver-urgent-sub');
        const urgCount = document.getElementById('deliver-urgent-count');
        if (urgBanner) {
          if (urgTotal > 0) {
            urgBanner.classList.remove('hidden');
            if (urgTitle) urgTitle.textContent = `Ưu tiên giặt trước: Có ${urgTotal} đơn cần lấy trong hôm nay!`;
            if (urgSub) urgSub.textContent = `${urgPending.length} đơn Chưa giặt • ${urgWashing.length} đơn Đang giặt (đã tô đỏ nổi bật)`;
            if (urgCount) urgCount.textContent = String(urgTotal);
          } else {
            urgBanner.classList.add('hidden');
          }
        }

        // Đề xuất thông báo liên hệ khách đã quá ngày hẹn giao nhưng chưa lấy
        const overdueUnclaimed = orders
          .filter(o => o.status !== 'delivered' && getOrderOverdueDays(o, todayISO) > 0)
          .map(o => ({ order: o, days: getOrderOverdueDays(o, todayISO) }))
          .sort((a, b) => b.days - a.days);
        const ovBanner = document.getElementById('deliver-overdue-banner');
        const ovTitle = document.getElementById('deliver-overdue-title');
        const ovSub = document.getElementById('deliver-overdue-sub');
        const ovCount = document.getElementById('deliver-overdue-count');
        const ovList = document.getElementById('deliver-overdue-list');
        if (ovBanner) {
          if (overdueUnclaimed.length > 0) {
            ovBanner.classList.remove('hidden');
            const maxDays = overdueUnclaimed[0].days;
            const readyOvCount = overdueUnclaimed.filter(x => x.order.status === 'ready').length;
            if (ovTitle) ovTitle.textContent = `Đề xuất liên hệ: Có ${overdueUnclaimed.length} đơn quá ngày hẹn chưa lấy!`;
            if (ovSub) ovSub.textContent = `Lâu nhất quá ${maxDays} ngày${readyOvCount ? ` • ${readyOvCount} đơn đã giặt xong chờ lấy` : ''} — bấm Gọi / Nhắn tin / Zalo để nhắc khách`;
            if (ovCount) ovCount.textContent = String(overdueUnclaimed.length);
            if (ovList) {
              ovList.innerHTML = overdueUnclaimed.slice(0, 6).map(({ order: o, days }) => `
                <div class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white border border-orange-200 shadow-2xs text-xs">
                  <div class="min-w-0">
                    <span class="font-extrabold text-slate-900 truncate">${escapeHtml(o.customerName)}</span>
                    <span class="ml-1 px-1.5 py-0.5 rounded-md bg-orange-100 text-orange-800 text-[10px] font-extrabold">Quá ${days} ngày</span>
                  </div>
                  <div class="flex items-center gap-1 shrink-0">
                    <button type="button" data-overdue-call="${o.id}" class="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[10px] font-extrabold">Gọi</button>
                    <button type="button" data-overdue-sms="${o.id}" class="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 text-[10px] font-extrabold">SMS</button>
                    <button type="button" data-overdue-zalo="${o.id}" class="px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[10px] font-extrabold">Zalo</button>
                  </div>
                </div>
              `).join('') + (overdueUnclaimed.length > 6 ? `<span class="self-center text-[11px] font-bold text-orange-800 px-2">+${overdueUnclaimed.length - 6} đơn khác</span>` : '');
            }
          } else {
            ovBanner.classList.add('hidden');
            if (ovList) ovList.innerHTML = '';
          }
        }
      }

      let deliverDraggingOrderId = null;

      function updateOrderStatusQuick(orderId, newStatus) {
        const o = orders.find(x => x.id === orderId);
        if (!o || o.status === newStatus) return;
        o.status = newStatus;
        const nowIso = new Date().toISOString();
        o.updatedAt = nowIso;
        if (o.status === 'delivered') {
          o.deliveredAt = nowIso;
          o.paid = true;
        } else {
          delete o.deliveredAt;
        }
        let releasedLabel = '';
        if (o.status === 'delivered' && o.shelfLocation && o.shelfLocation.shelfId) {
          releasedLabel = getOrderShelfLabel(o);
          o.lastShelfLocation = { ...o.shelfLocation, releasedAt: nowIso };
          delete o.shelfLocation;
        }
        if (o.status === 'delivered') {
          if (selectedOrderId === o.id) {
            const nextActive = orders.find(x => x.id !== o.id && x.status !== 'delivered');
            selectedOrderId = nextActive ? nextActive.id : null;
          }
          closeMobileDeliverDetail();
        }
        safeSetStorage(STORAGE_KEY_ORDERS, orders);
        updateActiveBadges();
        renderDeliverTab();
        renderRecentReceived();
        renderAdminWarehouseTab();
        if (currentTab === 'warehouse' && currentWarehouseHubTab === 'database') renderAdminDatabaseTab();
        maybeAutoSyncDrive();
        if (o.status === 'ready') {
          const est = calcEstimatedOrderPrice(o);
          showToast(est > 0 ? `Đã chuyển "Giặt xong" • Đề xuất: ${formatVND(est)}` : 'Đã chuyển sang "Giặt xong"', 'info');
        } else if (o.status === 'delivered') {
          showToast(releasedLabel ? `Đã giao & chuyển vào Kho lưu trữ (Admin) • Giải phóng ${releasedLabel}` : `Đã giao "${o.customerName}" & chuyển vào Kho lưu trữ (chỉ Admin xem)`, 'success');
        } else if (o.status === 'pending') {
          showToast(`Đã chuyển "${o.customerName}" sang Chưa giặt`, 'info');
        } else {
          showToast(`Đã chuyển "${o.customerName}" sang Đang giặt`, 'info');
        }
      }

      // v9.1.5: Cho phép Admin lấy ngược đơn hàng đã giao từ Kho lưu trữ về trạng thái Chờ giao (Đã giặt xong)
      function restoreDeliveredOrderByAdmin(orderId, openInDeliver = true) {
        if (!isSuperAdmin()) {
          showToast('Chỉ Admin mới có quyền lấy lại đơn hàng đã giao từ kho.', 'error');
          return false;
        }
        const o = orders.find(x => x.id === orderId);
        if (!o) {
          showToast('Không tìm thấy đơn hàng cần khôi phục.', 'error');
          return false;
        }
        if (o.status !== 'delivered') {
          showToast(`Đơn ${o.id} hiện không ở trạng thái Đã giao.`, 'info');
          return false;
        }
        o.status = 'ready';
        delete o.deliveredAt;
        o.updatedAt = new Date().toISOString();
        safeSetStorage(STORAGE_KEY_ORDERS, orders);
        selectedOrderId = o.id;
        updateActiveBadges();
        renderDeliverTab();
        renderRecentReceived();
        renderAdminWarehouseTab();
        if (typeof renderAdminDatabaseTab === 'function') renderAdminDatabaseTab();
        if (typeof renderAdminOrdersTable === 'function') renderAdminOrdersTable();
        maybeAutoSyncDrive();
        closeOrderQuickInfoModal();
        document.getElementById('modal-qr-delivered-alert')?.classList.add('hidden');
        showToast(`Đã lấy lại đơn ${o.id} (${o.customerName}) về danh sách Chờ giao (Đã giặt xong)!`, 'success');
        if (openInDeliver) {
          deliverFilter = 'all';
          switchTab('deliver');
          setTimeout(() => { try { openMobileDeliverDetail(); } catch (_) {} }, 80);
        }
        return true;
      }

      // v9.1.5: Cho phép Admin xóa đơn trực tiếp từ Kho lưu trữ (có xác nhận + ghi tombstone đồng bộ đám mây)
      function deleteOrderFromArchiveByAdmin(orderId) {
        if (!isSuperAdmin()) {
          showToast('Chỉ Admin mới có quyền xóa đơn hàng trong Kho lưu trữ.', 'error');
          return false;
        }
        const o = orders.find(x => x.id === orderId);
        if (!o) {
          showToast('Không tìm thấy đơn hàng cần xóa.', 'error');
          return false;
        }
        openConfirm(
          'Xóa đơn hàng khỏi Kho lưu trữ?',
          `Bạn có chắc muốn xóa vĩnh viễn đơn ${o.id} của khách "${o.customerName}"? Thao tác này không thể hoàn tác.`,
          () => {
            markOrderDeletedLocally(o.id);
            orders = orders.filter(x => x.id !== o.id);
            safeSetStorage(STORAGE_KEY_ORDERS, orders);
            if (selectedOrderId === o.id) selectedOrderId = getFirstActiveOrderId();
            closeOrderQuickInfoModal();
            document.getElementById('modal-qr-delivered-alert')?.classList.add('hidden');
            updateActiveBadges();
            renderDeliverTab();
            renderRecentReceived();
            renderAdminWarehouseTab();
            if (typeof renderAdminDatabaseTab === 'function') renderAdminDatabaseTab();
            if (typeof renderAdminOrdersTable === 'function') renderAdminOrdersTable();
            maybeAutoSyncDrive();
            showToast(`Đã xóa đơn ${o.id} (${o.customerName}) khỏi Kho lưu trữ.`, 'info');
          }
        );
        return true;
      }

      function formatOrderItemText(order, k) {
        return formatServiceOrderItemText(order, k, getServiceCatalog());
      }

      function getEstimatedPriceBreakdown(order) {
        return calculatePriceBreakdown(order, getServiceCatalog(), settings && settings.prices ? settings.prices : DEFAULT_SETTINGS.prices);
      }

      function calcEstimatedOrderPrice(order) {
        return getEstimatedPriceBreakdown(order).total;
      }

      function renderDeliverOrderCardHtml(o, idx, todayISO, showQuickContact) {
        const isSelected = o.id === selectedOrderId;
        const itemsSummary = getItemTypeNames(o).filter(k => (o.items[k] || 0) > 0).map(k => formatOrderItemText(o, k)).join(', ');
        const urgentSameDay = isOrderSameDayUrgent(o, todayISO);
        const overdueDays = getOrderOverdueDays(o, todayISO);
        const isOverdue = overdueDays > 0;
        const isReadyOverdue = o.status === 'ready' && isOverdue;

        const accentCls = urgentSameDay
          ? 'border-l-rose-600'
          : (isReadyOverdue
            ? 'border-l-orange-500'
            : (o.status === 'delivered'
              ? 'border-l-emerald-500'
              : (o.status === 'ready'
                ? 'border-l-sky-500'
                : (o.status === 'pending' ? 'border-l-slate-600' : 'border-l-amber-500'))));

        const cardSurfaceCls = urgentSameDay
          ? 'bg-rose-50/95 hover:bg-rose-100/80 border-rose-500 ring-1 ring-rose-300 shadow-sm'
          : (isReadyOverdue
            ? 'bg-orange-50/90 hover:bg-orange-100/70 border-orange-400 ring-1 ring-orange-200 shadow-sm'
            : (isSelected
              ? 'bg-sky-50/95 border-sky-500 shadow-md'
              : 'bg-white hover:bg-slate-50/80 border-slate-200/90 shadow-xs'));

        const urgentBannerHtml = urgentSameDay
          ? `<div class="mb-2 px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-between gap-1">
              <span>🔥 ${isOverdue ? `QUÁ HẸN ${overdueDays} NGÀY — GIẶT GẤP & LIÊN HỆ` : 'LẤY TRONG HÔM NAY — GIẶT TRƯỚC'}</span>
              <span>${escapeHtml(formatDueDateTimeVN(o))}</span>
            </div>`
          : (isReadyOverdue
            ? `<div class="mb-2 px-2 py-1 rounded-lg bg-orange-500 text-white text-[10px] font-extrabold flex items-center justify-between gap-1">
                <span>⏰ QUÁ HẸN ${overdueDays} NGÀY — NHẮC KHÁCH LẤY ĐỒ</span>
                <span>${escapeHtml(formatDueDateTimeVN(o))}</span>
              </div>`
            : '');

        const allPhotos = [
          ...(Array.isArray(o.afterPhotos) ? o.afterPhotos : []),
          ...(Array.isArray(o.photos) ? o.photos : [])
        ];
        const photosStripHtml = allPhotos.length
          ? `<div class="mt-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              ${allPhotos.slice(0, 4).map((src, pIdx) => `<img src="${escapeHtml(src)}" data-card-zoom="${escapeHtml(src)}" alt="Ảnh ${pIdx + 1}" class="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0 hover:opacity-90" />`).join('')}
              ${allPhotos.length > 4 ? `<span class="px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-bold shrink-0">+${allPhotos.length - 4}</span>` : ''}
            </div>`
          : '';

        const estBd = o.status === 'ready' ? getEstimatedPriceBreakdown(o) : { total: 0, missingKg: false, clothesKg: 0 };
        const estPrice = estBd.total;
        let priceHtml = '';
        if (o.amount > 0) {
          priceHtml = `<p class="font-extrabold text-sm ${o.paid ? 'text-emerald-600' : 'text-slate-900'}">${formatVND(o.amount)}</p>`;
        } else {
          priceHtml = `<p class="font-bold text-xs text-slate-400">Chưa nhập tiền</p>`;
        }

        const readyEstimateBarHtml = o.status === 'ready'
          ? (estBd.missingKg
            ? `<div class="mt-2 px-2.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2">
                <div class="text-[11px] font-extrabold text-amber-900 truncate">
                  ⚖️ Bấm vào đơn để nhập số kg quần áo${estPrice > 0 ? ` (khác: ${formatVND(estPrice)})` : ''}
                </div>
              </div>`
            : (estPrice > 0
              ? `<div class="mt-2 px-2.5 py-1.5 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-between gap-2">
                  <div class="text-[11px] font-extrabold text-sky-900 truncate">
                    Đề xuất giá: <span class="text-sky-700">${formatVND(estPrice)}</span>${estBd.clothesKg > 0 ? ` <span class="font-semibold text-slate-500">(${estBd.clothesKg} kg)</span>` : ''}
                  </div>
                  ${o.amount !== estPrice ? `<button type="button" data-apply-est="${o.id}" class="px-2 py-0.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[10px] font-extrabold shrink-0">Áp dụng</button>` : `<span class="text-[10px] font-bold text-emerald-700 shrink-0">✓ Đã áp dụng</span>`}
                </div>`
              : ''))
          : '';

        // 4 nút đổi trạng thái nhanh ngay bên ngoài (Chưa giặt | Đang giặt | Giặt xong | Đã giao)
        const quickStatusBtnsHtml = `
          <div class="mt-2 grid grid-cols-4 gap-1">
            <button type="button" data-quick-status="pending" data-order-id="${o.id}" class="py-1.5 px-1 rounded-lg text-[10px] font-extrabold transition-all ${o.status === 'pending' ? 'bg-slate-700 text-white shadow-2xs' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}">Chưa giặt</button>
            <button type="button" data-quick-status="washing" data-order-id="${o.id}" class="py-1.5 px-1 rounded-lg text-[10px] font-extrabold transition-all ${o.status === 'washing' ? 'bg-amber-500 text-white shadow-2xs' : 'bg-slate-100 hover:bg-amber-100 text-slate-600 hover:text-amber-800'}">Đang giặt</button>
            <button type="button" data-quick-status="ready" data-order-id="${o.id}" class="py-1.5 px-1 rounded-lg text-[10px] font-extrabold transition-all ${o.status === 'ready' ? 'bg-sky-600 text-white shadow-2xs' : 'bg-slate-100 hover:bg-sky-100 text-slate-600 hover:text-sky-800'}">Giặt xong</button>
            <button type="button" data-quick-status="delivered" data-order-id="${o.id}" class="py-1.5 px-1 rounded-lg text-[10px] font-extrabold transition-all ${o.status === 'delivered' ? 'bg-emerald-600 text-white shadow-2xs' : 'bg-slate-100 hover:bg-emerald-100 text-slate-600 hover:text-emerald-800'}">Đã giao</button>
          </div>
        `;

        return `
          <div draggable="true" data-deliver-drag-id="${o.id}" data-select-order="${o.id}" class="rounded-2xl p-3 cursor-pointer transition-all border-2 border-l-[5px] ${accentCls} ${cardSurfaceCls}">
            ${urgentBannerHtml}
            <div class="flex items-start justify-between gap-2 pb-2 border-b ${urgentSameDay ? 'border-rose-200' : 'border-slate-100'}">
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="inline-flex items-center justify-center min-w-[20px] h-[20px] px-1 rounded-md ${urgentSameDay ? 'bg-rose-600' : 'bg-slate-900'} text-white text-[10px] font-extrabold">#${idx + 1}</span>
                  <span class="font-extrabold ${urgentSameDay ? 'text-rose-950' : 'text-slate-900'} text-sm truncate">${escapeHtml(o.customerName)}</span>
                  ${o.shelfLocation && o.shelfLocation.shelfId ? `<span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-indigo-100 text-indigo-800 border border-indigo-200 text-[10px] font-extrabold">📍 ${escapeHtml(getOrderShelfLabel(o))}</span>` : ''}
                </div>
                <p class="text-[11px] text-slate-500 mt-0.5 font-mono truncate">${o.id} • ${escapeHtml(o.customerPhone)}</p>
              </div>
              <div class="text-right shrink-0">
                ${priceHtml}
                <span class="inline-block text-[10px] font-extrabold px-2 py-0.5 rounded-md mt-0.5 ${o.paid ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'}">${o.paid ? 'Đã TT' : 'Chưa TT'}</span>
              </div>
            </div>

            <div class="mt-2 grid grid-cols-2 gap-1 text-[11px] ${urgentSameDay ? 'bg-white/90 border-rose-200' : 'bg-slate-50/90 border-slate-200/60'} rounded-lg px-2 py-1.5 border">
              <div class="text-slate-600 truncate">
                <span class="text-slate-400">Giặt:</span> <strong class="text-slate-800">${formatShortTimeVN(o.receivedAt)}</strong>
              </div>
              <div class="text-slate-600 text-right truncate">
                <span class="text-slate-400">Lấy:</span> <strong class="${o.dueDate <= todayISO && o.status !== 'delivered' ? 'text-rose-600' : 'text-sky-700'}">${escapeHtml(formatDueDateTimeVN(o))}</strong>
              </div>
              <div class="col-span-2 text-slate-600 truncate border-t border-slate-200/60 pt-1 mt-0.5">
                ${escapeHtml(itemsSummary)} <strong class="text-slate-800">(${o.totalQty} món)</strong>
              </div>
            </div>

            ${readyEstimateBarHtml}
            ${photosStripHtml}
            ${quickStatusBtnsHtml}

            ${(showQuickContact || isOverdue) ? `
              <div class="mt-2 flex items-center gap-1.5">
                <button type="button" data-card-call="${o.id}" class="flex-1 py-1.5 px-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 text-emerald-700 text-[11px] font-bold flex items-center justify-center gap-1 transition-all">
                  <i data-lucide="phone-call" class="w-3 h-3"></i>
                  <span>Gọi</span>
                </button>
                <button type="button" data-card-sms="${o.id}" class="flex-1 py-1.5 px-2 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200/80 text-sky-700 text-[11px] font-bold flex items-center justify-center gap-1 transition-all">
                  <i data-lucide="message-square" class="w-3 h-3"></i>
                  <span>SMS</span>
                </button>
                <button type="button" data-card-zalo="${o.id}" class="flex-1 py-1.5 px-2 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200/80 text-blue-700 text-[11px] font-bold flex items-center justify-center gap-1 transition-all">
                  <i data-lucide="send" class="w-3 h-3"></i>
                  <span>Zalo</span>
                </button>
              </div>
            ` : ''}
          </div>
        `;
      }

      function renderDeliverList() {
        const listEl = document.getElementById('deliver-order-list');
        if (!listEl) return;

        document.querySelectorAll('.deliver-filter-btn').forEach(btn => {
          const active = btn.dataset.filter === deliverFilter;
          btn.className = active
            ? 'deliver-filter-btn px-2.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all bg-sky-600 text-white shadow-2xs'
            : 'deliver-filter-btn px-2.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all bg-white border border-slate-200 text-slate-600 hover:bg-slate-100';
        });

        document.querySelectorAll('.group-mode-btn').forEach(btn => {
          const active = btn.dataset.groupMode === deliverGroupMode;
          btn.className = active
            ? 'group-mode-btn px-2.5 py-1.5 rounded-md transition-all bg-white text-sky-700 shadow-2xs'
            : 'group-mode-btn px-2.5 py-1.5 rounded-md transition-all text-slate-600 hover:text-slate-900';
        });

        if (deliverFilter === 'delivered') deliverFilter = 'all';
        const q = removeVietnameseTones(deliverSearchQuery).toLowerCase();
        // Đơn Đã giao tự động chuyển sang Kho lưu trữ (chỉ Admin xem), không hiển thị trong mục Giao đồ
        const filtered = orders.filter(o => {
          if (o.status === 'delivered') return false;
          if (deliverFilter !== 'all' && o.status !== deliverFilter) return false;
          if (!q) return true;
          const shelfTxt = getOrderShelfLabel(o);
          const hay = removeVietnameseTones(`${o.id} ${o.customerName} ${o.customerPhone} ${formatDueDateTimeVN(o)} ${shelfTxt}`).toLowerCase();
          return hay.includes(q);
        });

        if (!filtered.length) {
          listEl.innerHTML = `<div class="p-8 text-center text-sm text-slate-400">Không tìm thấy đơn hàng phù hợp.</div>`;
          return;
        }

        // Sắp xếp tăng dần theo thời gian lấy (ngày lấy sớm -> buổi Sáng/Chiều/Tối -> giờ nhận sớm)
        const sortOrders = arr => [...arr].sort((a, b) => {
          if (deliverGroupMode === 'dueDate') {
            const da = getISODateOnly(a.dueDate) || '9999-99-99';
            const db = getISODateOnly(b.dueDate) || '9999-99-99';
            const cmpDate = da.localeCompare(db);
            if (cmpDate !== 0) return cmpDate;
            const cmpPeriod = getDuePeriodRank(a.duePeriod) - getDuePeriodRank(b.duePeriod);
            if (cmpPeriod !== 0) return cmpPeriod;
            return String(a.receivedAt || '').localeCompare(String(b.receivedAt || ''));
          } else {
            const ra = getISODateOnly(a.receivedAt) || '9999-99-99';
            const rb = getISODateOnly(b.receivedAt) || '9999-99-99';
            return ra.localeCompare(rb) || String(a.receivedAt || '').localeCompare(String(b.receivedAt || ''));
          }
        });

        const showQuickContact = settings.features ? settings.features.quickContact !== false : true;
        const todayISO = getTodayISO(0);

        if (deliverFilter === 'all') {
          // Bảng trạng thái 3 cột đang xử lý: Chưa giặt | Đang giặt | Giặt xong (Đã giao tự chuyển vào Kho lưu trữ Admin)
          const cols = [
            { key: 'pending', title: 'Chưa giặt', hdr: 'bg-slate-700 text-white', border: 'border-slate-300', bg: 'bg-slate-100/70' },
            { key: 'washing', title: 'Đang giặt', hdr: 'bg-amber-500 text-white', border: 'border-amber-200', bg: 'bg-amber-50/40' },
            { key: 'ready', title: 'Giặt xong', hdr: 'bg-sky-600 text-white', border: 'border-sky-200', bg: 'bg-sky-50/40' }
          ];
          listEl.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-3 gap-3 items-start">` + cols.map(col => {
            const colOrders = sortOrders(filtered.filter(o => o.status === col.key));
            return `
              <div data-deliver-drop-status="${col.key}" class="rounded-2xl border-2 ${col.border} ${col.bg} overflow-hidden transition-all">
                <div class="${col.hdr} px-3.5 py-2.5 flex items-center justify-between">
                  <span class="font-extrabold text-sm">${col.title}</span>
                  <span class="px-2 py-0.5 rounded-full bg-white/20 text-xs font-extrabold">${colOrders.length}</span>
                </div>
                <div class="p-2.5 space-y-2.5 max-h-[70vh] min-h-[120px] overflow-y-auto">
                  ${colOrders.length
                    ? colOrders.map((o, idx) => renderDeliverOrderCardHtml(o, idx, todayISO, showQuickContact)).join('')
                    : `<p class="text-xs text-slate-400 text-center py-6">Trống</p>`}
                </div>
              </div>
            `;
          }).join('') + `</div>`;
        } else {
          const sorted = sortOrders(filtered);
          listEl.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">${sorted.map((o, idx) => renderDeliverOrderCardHtml(o, idx, todayISO, showQuickContact)).join('')}</div>`;
        }
        safeLucideIcons();
      }

      const BANK_BINS = {
        MB: '970422', VCB: '970436', TCB: '970407', ACB: '970416',
        BIDV: '970418', ICB: '970415', VPB: '970432', TPB: '970423',
        STB: '970403', VBA: '970405', VIB: '970441', SHB: '970443',
        HDB: '970437', OCB: '970448', MSB: '970426'
      };

      function vietQrTlv(id, val) {
        const s = String(val || '');
        return id + String(s.length).padStart(2, '0') + s;
      }

      function vietQrCrc16(str) {
        let crc = 0xFFFF;
        for (let i = 0; i < str.length; i++) {
          crc ^= (str.charCodeAt(i) & 0xFF) << 8;
          for (let j = 0; j < 8; j++) {
            crc = (crc & 0x8000) ? (((crc << 1) ^ 0x1021) & 0xFFFF) : ((crc << 1) & 0xFFFF);
          }
        }
        return crc.toString(16).toUpperCase().padStart(4, '0');
      }

      function buildVietQRMemo(order) {
        const oid = String((order && order.id) || '').replace(/[^A-Za-z0-9-]/g, '').trim();
        const raw = oid ? `Giat ui ${oid}` : 'Thanh toan giat ui';
        return removeVietnameseTones(raw).replace(/[^A-Za-z0-9 -]/g, '').trim().slice(0, 25);
      }

      function buildVietQREmvPayload(order) {
        const bankKey = String(settings.bankId || '').trim().toUpperCase();
        const bin = /^\d{6}$/.test(bankKey) ? bankKey : (BANK_BINS[bankKey] || '');
        const cleanAcc = String(settings.bankAcc || '').replace(/\s+/g, '').trim();
        if (!bin || !cleanAcc) return '';
        const amt = Math.max(0, Math.round(Number(order && order.amount) || 0));
        const memo = buildVietQRMemo(order);
        const merchantAcc = vietQrTlv('00', 'A000000727')
          + vietQrTlv('01', vietQrTlv('00', bin) + vietQrTlv('01', cleanAcc))
          + vietQrTlv('02', 'QRIBFTTA');
        // v9.1.5: If amt > 0 -> dynamic QR (12) with exact Tag 54; if amt === 0 -> static QR (11) without Tag 54 so customer enters amount!
        let payload = vietQrTlv('00', '01')
          + vietQrTlv('01', amt > 0 ? '12' : '11')
          + vietQrTlv('38', merchantAcc)
          + vietQrTlv('53', '704');
        if (amt > 0) payload += vietQrTlv('54', String(amt));
        payload += vietQrTlv('58', 'VN');
        if (memo) payload += vietQrTlv('62', vietQrTlv('08', memo));
        payload += '6304';
        return payload + vietQrCrc16(payload);
      }

      function buildVietQRUrl(order) {
        const amt = Math.max(0, Math.round(Number(order && order.amount) || 0));
        const bankKey = String(settings.bankId || '').trim();
        const cleanAcc = String(settings.bankAcc || '').replace(/\s+/g, '').trim();
        if (!bankKey || !cleanAcc) return '';
        const owner = encodeURIComponent(removeVietnameseTones(settings.bankOwner || settings.shopName || '').toUpperCase().trim());
        const memo = encodeURIComponent(buildVietQRMemo(order));
        const params = [];
        if (amt > 0) params.push(`amount=${amt}`);
        if (memo) params.push(`addInfo=${memo}`);
        if (owner) params.push(`accountName=${owner}`);
        return `https://img.vietqr.io/image/${encodeURIComponent(bankKey)}-${encodeURIComponent(cleanAcc)}-compact2.png?${params.join('&')}`;
      }

      function updatePaymentQRDisplay(order) {
        const amt = Math.max(0, Number(order.amount) || 0);
        const memo = buildVietQRMemo(order);
        document.getElementById('dt-amount-formatted').textContent = amt > 0 ? formatVND(amt) : 'Chưa cập nhật (Khách tự nhập)';
        document.getElementById('dt-bank-name').textContent = BANK_NAMES[settings.bankId] || settings.bankId;
        document.getElementById('dt-bank-acc').textContent = settings.bankAcc || 'Chưa cài đặt';
        document.getElementById('dt-bank-owner').textContent = settings.bankOwner || 'Chưa cài đặt';
        document.getElementById('dt-bank-memo').textContent = memo || 'Mặc định theo ngân hàng';

        const qrImg = document.getElementById('dt-vietqr-img');
        const fallback = document.getElementById('dt-vietqr-fallback');

        // v9.1.5: Always show VietQR when bank is configured (if amt === 0, banking app lets customer input amount)
        if (settings.bankId && settings.bankAcc) {
          const amtCaption = amt > 0 ? formatVND(amt) : 'Khách tự nhập số tiền';
          qrImg.removeAttribute('crossorigin');
          qrImg.onload = () => {
            qrImg.classList.remove('hidden');
            fallback.classList.add('hidden');
          };
          qrImg.onerror = () => {
            // Instant 0ms offline/fallback standard EMVCo NAPAS VietQR so QR NEVER disappears!
            const emv = buildVietQREmvPayload(order);
            if (emv && typeof generateQrMarkupForPrint === 'function') {
              const svgMarkup = generateQrMarkupForPrint(emv, 180);
              if (svgMarkup) {
                qrImg.classList.add('hidden');
                fallback.classList.remove('hidden');
                fallback.innerHTML = `<div class="w-40 h-40 mx-auto bg-white p-1">${svgMarkup.replace('<svg ', '<svg style="width:100%;height:100%;display:block;" ')}</div><p class="text-[11px] font-extrabold text-emerald-700 mt-1">VietQR • ${escapeHtml(amtCaption)}</p>`;
                return;
              }
            }
            qrImg.classList.add('hidden');
            fallback.classList.remove('hidden');
            fallback.innerHTML = `<p class="text-xs font-bold text-slate-700 mb-1">Không tải được ảnh VietQR</p><p class="text-[11px] text-slate-500">CK ${escapeHtml(BANK_NAMES[settings.bankId] || settings.bankId || '')} • STK: <strong>${escapeHtml(settings.bankAcc)}</strong> • <strong>${escapeHtml(amtCaption)}</strong></p>`;
          };
          qrImg.src = buildVietQRUrl(order);
          qrImg.classList.remove('hidden');
          fallback.classList.add('hidden');
        } else {
          qrImg.classList.add('hidden');
          fallback.classList.remove('hidden');
          fallback.innerHTML = `<i data-lucide="qr-code" class="w-10 h-10 text-slate-300 mx-auto mb-1.5"></i><p class="text-xs text-slate-500">Admin chưa cài số tài khoản ngân hàng</p>`;
          safeLucideIcons();
        }
      }

      function renderDeliverDetail() {
        const order = orders.find(o => o.id === selectedOrderId && o.status !== 'delivered');
        const emptyEl = document.getElementById('deliver-empty-state');
        const cardEl = document.getElementById('deliver-detail-card');

        if (!order) {
          selectedOrderId = null;
          emptyEl.classList.remove('hidden');
          cardEl.classList.add('hidden');
          const dsStatus = document.getElementById('deliver-sticky-status');
          if (dsStatus) {
            dsStatus.textContent = 'Trống';
            dsStatus.className = 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-200 text-slate-600';
          }
          const dsSub = document.getElementById('deliver-sticky-sub');
          if (dsSub) dsSub.textContent = 'Không có đơn đang xử lý';
          const dsId = document.getElementById('ds-order-id');
          if (dsId) dsId.textContent = '---';
          const dsName = document.getElementById('ds-customer-name');
          if (dsName) dsName.textContent = 'Chưa chọn đơn';
          const dsItems = document.getElementById('ds-items');
          if (dsItems) dsItems.textContent = '---';
          const dsDue = document.getElementById('ds-due');
          if (dsDue) dsDue.textContent = '---';
          const dsAmt = document.getElementById('ds-amount');
          if (dsAmt) dsAmt.textContent = '---';
          const dsQr = document.getElementById('deliver-sticky-qr');
          if (dsQr) dsQr.innerHTML = '';
          return;
        }

        emptyEl.classList.add('hidden');
        cardEl.classList.remove('hidden');

        document.getElementById('dt-order-id').textContent = order.id;
        document.getElementById('dt-shop-name').textContent = settings.shopName;
        document.getElementById('dt-shop-info').textContent = `${settings.shopAddress} • Hotline: ${settings.shopPhone}`;
        const statusLabels = { pending: 'Chưa giặt', washing: 'Đang giặt', ready: 'Giặt xong', delivered: 'Đã giao' };
        document.getElementById('dt-status-badge').textContent = statusLabels[order.status] || order.status;

        // Update Internal Warehouse Shelf Location Box (Admin & Staff ONLY)
        const shelfLocEl = document.getElementById('dt-shelf-location-text');
        const shelfBoxEl = document.getElementById('dt-shelf-box');
        const btnDtWh = document.getElementById('btn-dt-open-warehouse');
        if (shelfLocEl && shelfBoxEl) {
          const shelfLbl = getOrderShelfLabel(order);
          if (shelfLbl) {
            shelfLocEl.textContent = shelfLbl;
            shelfLocEl.className = 'text-sm font-extrabold text-indigo-900 truncate';
            shelfBoxEl.className = 'rounded-2xl border-2 border-indigo-300 bg-indigo-50/90 px-3.5 py-2.5 flex items-center justify-between gap-2 flex-wrap';
          } else {
            shelfLocEl.textContent = order.status === 'delivered' ? 'Đã giao khách (đã xuất khỏi kệ)' : 'Chưa xếp lên kệ';
            shelfLocEl.className = 'text-sm font-bold text-slate-500 truncate';
            shelfBoxEl.className = 'rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 flex items-center justify-between gap-2 flex-wrap';
          }
        }
        if (btnDtWh) btnDtWh.classList.toggle('hidden', !isSuperAdmin());

        document.querySelectorAll('.status-step-btn').forEach(btn => {
          const st = btn.dataset.setStatus;
          const active = st === order.status;
          let activeCls = 'bg-sky-600 text-white border-sky-600 shadow-xs';
          if (st === 'pending') activeCls = 'bg-slate-700 text-white border-slate-700 shadow-xs';
          if (st === 'washing') activeCls = 'bg-amber-500 text-white border-amber-500 shadow-xs';
          if (st === 'delivered') activeCls = 'bg-emerald-600 text-white border-emerald-600 shadow-xs';
          btn.className = active
            ? `status-step-btn py-2.5 px-2 rounded-xl border text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition-all ${activeCls}`
            : 'status-step-btn py-2.5 px-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-all';
        });

        document.getElementById('dt-customer-name').textContent = order.customerName;
        document.getElementById('dt-customer-phone').textContent = order.customerPhone;
        document.getElementById('dt-received-at').textContent = formatDateTimeVN(order.receivedAt);
        const _dtOvDays = getOrderOverdueDays(order, getTodayISO(0));
        document.getElementById('dt-due-date').textContent = _dtOvDays > 0
          ? `${formatDueDateTimeVN(order)} (Quá hẹn ${_dtOvDays} ngày — nên liên hệ)`
          : formatDueDateTimeVN(order);
        document.getElementById('dt-created-by').textContent = order.createdBy || SUPER_ADMIN_EMAIL;
        document.getElementById('dt-total-qty').textContent = order.totalQty;

        const _svcCatalog = getServiceCatalog();
        document.getElementById('dt-items-list').innerHTML = getItemTypeNames(order)
          .filter(k => (order.items[k] || 0) > 0)
          .map(k => {
            if (isKgService(k, _svcCatalog)) {
              const kg = getOrderServiceWeight(order, k);
              return `<span class="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs font-bold">${escapeHtml(k)}: <span class="text-sky-700 text-sm">${kg > 0 ? `${kg} kg` : 'Cân sau giặt'}</span> <span class="text-slate-500 font-semibold">(${order.items[k]} tem)</span></span>`;
            }
            return `<span class="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-xs font-bold">${escapeHtml(k)}: <span class="text-sky-700 text-sm">${order.items[k]}</span></span>`;
          }).join('');

        const noteWrap = document.getElementById('dt-note-wrap');
        if (order.note) { document.getElementById('dt-note').textContent = order.note; noteWrap.classList.remove('hidden'); }
        else noteWrap.classList.add('hidden');

        const photosWrap = document.getElementById('dt-photos-wrap');
        const photosList = document.getElementById('dt-photos-list');
        if (order.photos && order.photos.length) {
          photosWrap.classList.remove('hidden');
          photosList.innerHTML = order.photos.map((src, idx) => `<img src="${escapeHtml(src)}" alt="Ảnh ${idx + 1}" data-lightbox-src="${escapeHtml(src)}" class="w-18 h-18 sm:w-20 sm:h-20 rounded-xl object-cover border border-slate-200 cursor-pointer hover:opacity-90" />`).join('');
        } else { photosWrap.classList.add('hidden'); photosList.innerHTML = ''; }

        // Render Ảnh sau khi giặt xong
        const afterPhotosList = document.getElementById('dt-after-photos-list');
        if (afterPhotosList) {
          const aps = Array.isArray(order.afterPhotos) ? order.afterPhotos : [];
          if (aps.length) {
            afterPhotosList.innerHTML = aps.map((src, idx) => `
              <div class="relative group">
                <img src="${escapeHtml(src)}" alt="Ảnh sau giặt ${idx + 1}" data-lightbox-src="${escapeHtml(src)}" class="w-18 h-18 sm:w-20 sm:h-20 rounded-xl object-cover border-2 border-sky-300 cursor-pointer hover:opacity-90 shadow-2xs" />
                <button type="button" data-del-after-photo="${idx}" title="Xóa ảnh này" class="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white text-[11px] font-extrabold flex items-center justify-center shadow-xs hover:bg-rose-700">×</button>
              </div>
            `).join('');
          } else {
            afterPhotosList.innerHTML = '';
          }
        }

        document.getElementById('dt-notified-badge').textContent = order.notifiedAt ? `Đã báo lúc ${formatShortTimeVN(order.notifiedAt)}` : 'Chưa gửi thông báo';
        const _dtAmtInp = document.getElementById('dt-amount-input');
        if (_dtAmtInp && document.activeElement !== _dtAmtInp) _dtAmtInp.value = order.amount > 0 ? order.amount : '';
        document.getElementById('dt-paid-toggle').checked = Boolean(order.paid);
        const curPayMethod = normalizePaymentMethod(order.paymentMethod);
        const paidLabel = document.getElementById('dt-paid-label');
        const paidWrap = document.getElementById('dt-paid-btn-wrap');
        if (paidLabel) {
          paidLabel.textContent = order.paid ? `ĐÃ THANH TOÁN (${getPaymentMethodLabel(curPayMethod)})` : 'CHƯA THANH TOÁN — Bấm xác nhận';
        }
        if (paidWrap) {
          paidWrap.className = order.paid
            ? 'w-full py-3.5 px-5 rounded-2xl border-2 cursor-pointer select-none flex items-center justify-center gap-2.5 text-base font-extrabold shadow-md active:scale-[0.99] transition-all bg-emerald-600 border-emerald-700 text-white'
            : 'w-full py-3.5 px-5 rounded-2xl border-2 cursor-pointer select-none flex items-center justify-center gap-2.5 text-base font-extrabold shadow-sm active:scale-[0.99] transition-all bg-amber-50 border-amber-400 text-amber-900';
        }
        document.querySelectorAll('.pay-method-btn').forEach(btn => {
          const isMatch = btn.dataset.payMethod === curPayMethod;
          if (btn.dataset.payMethod === 'transfer') {
            btn.className = isMatch
              ? 'pay-method-btn py-2.5 px-3 rounded-xl border-2 border-indigo-500 bg-indigo-50 text-indigo-800 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all'
              : 'pay-method-btn py-2.5 px-3 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-xs font-bold flex items-center justify-center gap-1.5 transition-all';
          } else {
            btn.className = isMatch
              ? 'pay-method-btn py-2.5 px-3 rounded-xl border-2 border-emerald-500 bg-emerald-50 text-emerald-800 text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all'
              : 'pay-method-btn py-2.5 px-3 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-xs font-bold flex items-center justify-center gap-1.5 transition-all';
          }
        });

        // Tạm tính giá chi tiết từng món + nhập số kg (Quần áo & mọi dịch vụ theo kg khác)
        const readyEstBox = document.getElementById('dt-ready-estimate-box');
        const readyEstVal = document.getElementById('dt-ready-estimate-val');
        const readyEstBreakdown = document.getElementById('dt-ready-estimate-breakdown');
        const kgRow = document.getElementById('dt-clothes-kg-row');
        const kgInp = document.getElementById('dt-clothes-kg-input');
        const extraKgWrap = document.getElementById('dt-extra-kg-rows');
        if (readyEstBox && readyEstVal) {
          const bd = getEstimatedPriceBreakdown(order);
          const showEstBox = order.status !== 'delivered' && (bd.total > 0 || bd.hasKgService);
          if (showEstBox) {
            readyEstVal.textContent = bd.total > 0 ? formatVND(bd.total) : 'Chờ nhập kg';
            if (kgRow && kgInp) {
              if (bd.hasClothes) {
                kgRow.classList.remove('hidden');
                if (document.activeElement !== kgInp) {
                  kgInp.value = Number(order.clothesKg) > 0 ? String(order.clothesKg) : '';
                }
              } else {
                kgRow.classList.add('hidden');
              }
            }
            if (extraKgWrap) {
              const otherKgSvcs = (bd.kgServices || []).filter(s => s.name !== 'Quần áo');
              const activeSvcAttr = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.extraKgSvc : null;
              if (!activeSvcAttr) {
                extraKgWrap.innerHTML = otherKgSvcs.map(s => `
                  <div class="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border border-sky-200">
                    <span class="text-[11px] font-extrabold text-sky-900 shrink-0">⚖️ Số kg ${escapeHtml(s.name)}:</span>
                    <div class="flex items-center gap-1.5">
                      <input type="number" step="0.1" min="0" inputmode="decimal" placeholder="VD: 2.5"
                        data-extra-kg-svc="${escapeHtml(s.name)}" value="${s.qty > 0 ? s.qty : ''}"
                        class="dt-extra-kg-input w-24 h-8 px-2.5 rounded-lg border border-sky-300 focus:border-sky-600 outline-none text-right font-extrabold text-sm text-slate-900 bg-sky-50/40" />
                      <span class="text-xs font-extrabold text-slate-600">kg</span>
                    </div>
                  </div>
                `).join('');
              }
            }
            if (readyEstBreakdown) {
              readyEstBreakdown.innerHTML = bd.lines.map(item => {
                if (item.isKg) {
                  return item.pendingKg
                    ? `<div class="flex items-center justify-between gap-2 text-amber-800">
                        <span class="font-semibold">${escapeHtml(item.name)} <span class="text-amber-600 font-normal">(${formatVND(item.unitPrice)}/kg)</span></span>
                        <span class="font-extrabold">Chưa nhập số kg</span>
                      </div>`
                    : `<div class="flex items-center justify-between gap-2">
                        <span class="font-semibold text-slate-700">${escapeHtml(item.name)} × ${item.qty} kg <span class="text-slate-400 font-normal">(${formatVND(item.unitPrice)}/kg)</span></span>
                        <span class="font-extrabold text-slate-900">= ${formatVND(item.subtotal)}</span>
                      </div>`;
                }
                return `<div class="flex items-center justify-between gap-2">
                  <span class="font-semibold text-slate-700">${escapeHtml(item.name)} ×${item.qty} <span class="text-slate-400 font-normal">(${formatVND(item.unitPrice)})</span></span>
                  <span class="font-extrabold text-slate-900">= ${formatVND(item.subtotal)}</span>
                </div>`;
              }).join('');
            }
            readyEstBox.classList.remove('hidden');
          } else {
            readyEstBox.classList.add('hidden');
            if (kgRow) kgRow.classList.add('hidden');
            if (extraKgWrap) extraKgWrap.innerHTML = '';
            if (readyEstBreakdown) readyEstBreakdown.innerHTML = '';
          }
        }

        const delBtn = document.getElementById('btn-delete-order');
        if (delBtn) delBtn.classList.toggle('hidden', Boolean(settings.features && settings.features.adminOnlyDelete && !isSuperAdmin()));

        // Render Customer Tracking QR directly inside Detail Card (Admin always sees each customer's QR)
        const qrPayload = buildOrderQRText(order);
        const dtQrEl = document.getElementById('dt-customer-qr-box');
        if (dtQrEl) renderQRIntoElement(dtQrEl, qrPayload, 160);

        // Update Sticky Top Delivery Label Bar (pinned at top of Tab 2)
        const cfg = getLabelTemplateConfig();
        const dsTitle = document.getElementById('deliver-sticky-title');
        if (dsTitle) dsTitle.textContent = `Tem giao hàng ${cfg.widthMm}×${cfg.heightMm}mm (Ghim đầu trang)`;
        const dsStatus = document.getElementById('deliver-sticky-status');
        if (dsStatus) {
          dsStatus.textContent = statusLabels[order.status] || order.status;
          dsStatus.className = order.status === 'delivered'
            ? 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800'
            : (order.status === 'ready'
              ? 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-sky-100 text-sky-800'
              : (order.status === 'pending'
                ? 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-slate-200 text-slate-800'
                : 'px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800'));
        }
        const dsSub = document.getElementById('deliver-sticky-sub');
        if (dsSub) dsSub.textContent = `${order.customerName} • SĐT: ${order.customerPhone}`;
        const dsId = document.getElementById('ds-order-id');
        if (dsId) dsId.textContent = order.id;
        const dsName = document.getElementById('ds-customer-name');
        if (dsName) dsName.textContent = order.customerName;
        const dsItems = document.getElementById('ds-items');
        if (dsItems) {
          const sumStr = getItemTypeNames(order).filter(k => (order.items[k] || 0) > 0).map(k => `${k}×${order.items[k]}`).join(', ');
          dsItems.textContent = `${sumStr} (SL:${order.totalQty})`;
        }
        const dsDue = document.getElementById('ds-due');
        if (dsDue) dsDue.textContent = formatDueDateTimeVN(order);
        const dsAmt = document.getElementById('ds-amount');
        if (dsAmt) dsAmt.textContent = order.amount > 0 ? formatVND(order.amount) : 'Chưa nhập tiền';
        const dsQr = document.getElementById('deliver-sticky-qr');
        if (dsQr) renderQRIntoElement(dsQr, qrPayload, 140);

        updatePaymentQRDisplay(order);
        safeLucideIcons();
      }

      function renderDeliverTab() {
        renderDeliverStats();
        renderDeliverList();
        renderDeliverDetail();
      }

      function buildNotificationMessage(order) {
        const tpl = settings.smsTemplate || DEFAULT_SETTINGS.smsTemplate;
        const itemsDetail = getItemTypeNames(order).filter(k => (order.items && order.items[k]) > 0).map(k => `${k} ×${order.items[k]}`).join(', ');
        const est = calcEstimatedOrderPrice(order);
        const amtText = order.amount > 0 ? formatVND(order.amount) : (est > 0 ? `tạm tính ${formatVND(est)}` : 'tính khi giao');
        const trackUrl = buildOrderTrackUrl(order.id) || '';
        return tpl
          .replace(/\{ten_tiem\}/g, settings.shopName || '')
          .replace(/\{sdt_tiem\}/g, settings.shopPhone || '')
          .replace(/\{dia_chi_tiem\}/g, settings.shopAddress || '')
          .replace(/\{ten_khach\}/g, order.customerName || '')
          .replace(/\{sdt_khach\}/g, order.customerPhone || '')
          .replace(/\{ma_don\}/g, order.id || '')
          .replace(/\{so_luong\}/g, String(order.totalQty || 0))
          .replace(/\{chi_tiet_do\}/g, itemsDetail || `${order.totalQty || 0} món`)
          .replace(/\{so_tien\}/g, amtText)
          .replace(/\{ngay_nhan\}/g, formatDateTimeVN(order.receivedAt))
          .replace(/\{ngay_giao\}/g, formatDueDateTimeVN(order))
          .replace(/\{trang_thai\}/g, getOrderStatusLabelVN(order.status))
          .replace(/\{link_tra_cuu\}/g, trackUrl);
      }

      function markOrderNotified(order) {
        const nowIso = new Date().toISOString();
        order.notifiedAt = nowIso;
        order.updatedAt = nowIso;
        safeSetStorage(STORAGE_KEY_ORDERS, orders);
        if (order.id === selectedOrderId) renderDeliverDetail();
        maybeAutoSyncDrive();
      }

      function sanitizePhoneForDial(rawPhone) {
        return String(rawPhone || '').replace(/[^0-9+]/g, '').replace(/(?!^)\+/g, '');
      }

      function openNativeLink(href) {
        const a = document.createElement('a');
        a.href = href;
        a.style.display = 'none';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { try { a.remove(); } catch (e) {} }, 300);
      }

      function triggerQuickSMS(order) {
        const phone = sanitizePhoneForDial(order && order.customerPhone);
        if (!phone) {
          showToast('Khách hàng chưa có số điện thoại hợp lệ.', 'error');
          return;
        }
        const msg = buildNotificationMessage(order);
        markOrderNotified(order);
        const isIOS = /iPad|iPhone|iPod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
        const sep = isIOS ? '&' : '?';
        openNativeLink(`sms:${phone}${sep}body=${encodeURIComponent(msg)}`);
        showToast(`Đã mở SMS cho ${order.customerName}`, 'success');
      }

      function triggerQuickZalo(order) {
        const phone = sanitizePhoneForDial(order && order.customerPhone).replace(/^\+84/, '0');
        if (!phone) {
          showToast('Khách hàng chưa có số điện thoại hợp lệ.', 'error');
          return;
        }
        const msg = buildNotificationMessage(order);
        copyToClipboard(msg);
        markOrderNotified(order);
        window.open(`https://zalo.me/${phone}`, '_blank', 'noopener');
        showToast(`Đã copy tin nhắn & mở Zalo ${order.customerName}!`, 'success');
      }

      function triggerQuickCall(order) {
        const phone = sanitizePhoneForDial(order && order.customerPhone);
        if (!phone) {
          showToast('Khách hàng chưa có số điện thoại hợp lệ.', 'error');
          return;
        }
        openNativeLink(`tel:${phone}`);
      }

      function executePrintDeliveryReceipt(orderId) {
        try {
        const order = orders.find(o => o.id === orderId);
        if (!order) return;

        let dynStyle = document.getElementById('dynamic-page-style');
        if (!dynStyle) {
          dynStyle = document.createElement('style');
          dynStyle.id = 'dynamic-page-style';
          document.head.appendChild(dynStyle);
        }
        dynStyle.textContent = `@page { size: 75mm 100mm; margin: 0; } @media print { * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; box-sizing: border-box !important; } html, body { background: #fff !important; margin: 0 !important; padding: 0 !important; width: 75mm !important; height: 100mm !important; overflow: hidden !important; } body > *:not(#print-area), #app-shell, #auth-gate-screen, #customer-track-screen, #modal-print-labels, #modal-extra-labels, #modal-admin-login, #modal-scanner, #modal-order-quick-info, #modal-confirm, #toast-container, #safe-update-banner, #ios-print-sheet-screen, .no-print { display: none !important; visibility: hidden !important; } #print-area { display: block !important; visibility: visible !important; position: static !important; width: 75mm !important; height: 100mm !important; margin: 0 !important; padding: 0 !important; background: #fff !important; } .print-receipt { width: 75mm !important; height: 100mm !important; padding: 1.6mm 2.5mm 1.5mm !important; display: flex !important; flex-direction: column !important; justify-content: space-between !important; font-family: -apple-system, "Segoe UI", Roboto, Arial, sans-serif !important; font-size: 7.8pt !important; line-height: 1.18 !important; color: #000 !important; overflow: hidden !important; } .print-receipt * { word-break: break-word !important; overflow-wrap: break-word !important; } }`;

        const safeItems = (order.items && typeof order.items === 'object') ? order.items : {};
        const activeItems = getItemTypeNames(order).filter(k => (safeItems[k] || 0) > 0);
        const compactItems = activeItems.length > 3;
        const itemsHtml = activeItems.length
          ? activeItems.map((k, idx) => {
              const label = (k === 'Quần áo' && Number(order.clothesKg) > 0) ? `${k} (${order.clothesKg} kg)` : k;
              return `<div style="display:flex;justify-content:space-between;align-items:baseline;margin:${compactItems ? '0.35mm' : '0.55mm'} 0;font-size:${compactItems ? '7.4pt' : '8pt'};font-weight:700;"><span>#${idx + 1}. ${escapeHtml(label)}</span><span style="white-space:nowrap;margin-left:2mm;font-weight:800;">${safeItems[k]}</span></div>`;
            }).join('')
          : `<div style="display:flex;justify-content:space-between;align-items:baseline;margin:0.55mm 0;font-size:8pt;font-weight:700;"><span>#1. Đồ giặt ủi</span><span style="font-weight:800;">${order.totalQty || 1}</span></div>`;

        const amt = Math.max(0, Math.round(Number(order.amount) || 0));
        const hasBank = Boolean(settings.bankId && settings.bankAcc);
        const qrSzMm = compactItems ? 16.5 : 20;
        let qrMarkupHtml = '';
        if (hasBank) {
          const emv = typeof buildVietQREmvPayload === 'function' ? buildVietQREmvPayload(order) : '';
          if (emv && typeof generateQrMarkupForPrint === 'function') {
            const svg = generateQrMarkupForPrint(emv, 220);
            if (svg) qrMarkupHtml = `<div style="width:${qrSzMm}mm;height:${qrSzMm}mm;margin:0.5mm auto 0.4mm;">${svg.replace('<svg ', `<svg style="width:${qrSzMm}mm;height:${qrSzMm}mm;display:block;" `)}</div>`;
          }
          if (!qrMarkupHtml) {
            const qrUrl = buildVietQRUrl(order);
            if (qrUrl) qrMarkupHtml = `<img src="${qrUrl}" style="width:${qrSzMm}mm;height:${qrSzMm}mm;object-fit:contain;margin:0.5mm auto 0.4mm;display:block;" />`;
          }
        }

        const shopName = settings.shopName || 'Tiệm Giặt Ủi Ngọc Trí';
        const shopWords = String(shopName).trim().split(/\s+/).filter(Boolean);
        const mono = shopWords.length >= 2
          ? (shopWords[shopWords.length - 2][0] + shopWords[shopWords.length - 1][0]).toUpperCase()
          : 'NT';
        const createdDate = order.receivedAt ? new Date(order.receivedAt) : new Date();
        const pad2 = (n) => String(n).padStart(2, '0');
        const dateStr = `${pad2(createdDate.getDate())}/${pad2(createdDate.getMonth() + 1)}/${createdDate.getFullYear()}`;
        const now = new Date();
        const printTimeStr = `${pad2(now.getDate())}/${pad2(now.getMonth() + 1)}/${now.getFullYear()}-${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
        const shelfLbl = typeof getOrderShelfLabel === 'function' ? getOrderShelfLabel(order) : '';
        const dueCompact = typeof formatDueDateWithWeekdayAndPeriod === 'function' ? formatDueDateWithWeekdayAndPeriod(order) : formatDueDateTimeVN(order);
        const bankLabel = String(BANK_NAMES[settings.bankId] || settings.bankId || '').toUpperCase();

        document.getElementById('print-area').innerHTML = `
          <div class="print-receipt">
            <div>
              <div style="text-align:center;">
                <div style="width:6.2mm;height:6.2mm;border:0.45mm solid #000;border-radius:50%;margin:0 auto 0.7mm;display:flex;align-items:center;justify-content:center;font-size:7.6pt;font-weight:900;letter-spacing:-0.3px;">${escapeHtml(mono)}</div>
                <div style="font-size:11pt;font-weight:900;line-height:1.1;">${escapeHtml(shopName)}</div>
                ${settings.shopAddress ? `<div style="font-size:6.6pt;margin-top:0.35mm;">${escapeHtml(settings.shopAddress)}</div>` : ''}
                ${settings.shopPhone ? `<div style="font-size:7.2pt;font-weight:700;margin-top:0.25mm;">Điện thoại: ${escapeHtml(settings.shopPhone)}</div>` : ''}
              </div>
              <div style="border-top:0.35mm dashed #000;margin:1mm 5mm;"></div>
              <div style="text-align:center;font-size:9.8pt;font-weight:900;letter-spacing:0.3px;margin-bottom:0.9mm;">PHIẾU THANH TOÁN</div>

              <div style="display:flex;justify-content:space-between;font-size:7.2pt;margin-bottom:0.4mm;">
                <span><strong>HĐ:</strong> ${escapeHtml(order.id)}</span>
                <span>Ngày lập: ${dateStr}</span>
              </div>
              <div style="font-size:7.8pt;font-weight:700;margin-bottom:0.35mm;">KH: ${escapeHtml(order.customerName || 'Khách lẻ')}${order.customerPhone ? ` - ĐT: ${escapeHtml(order.customerPhone)}` : ''}</div>
              <div style="display:flex;justify-content:space-between;font-size:7pt;margin-bottom:0.9mm;">
                <span>Hẹn giao: ${escapeHtml(dueCompact)}</span>
                ${shelfLbl ? `<span style="font-weight:800;">Kệ: ${escapeHtml(shelfLbl)}</span>` : ''}
              </div>

              <div style="display:flex;justify-content:space-between;font-size:7.4pt;font-weight:900;border-bottom:0.4mm solid #000;padding-bottom:0.45mm;margin-bottom:0.55mm;">
                <span>Hàng hóa / Dịch vụ</span>
                <span>SL</span>
              </div>
              ${itemsHtml}
              ${order.note ? `<div style="margin-top:0.5mm;font-size:6.8pt;font-style:italic;">Ghi chú: ${escapeHtml(order.note)}</div>` : ''}

              <div style="border-top:0.35mm solid #000;margin:0.9mm 0 0.7mm;"></div>
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:2mm;">
                <div style="font-size:6.3pt;padding-top:0.5mm;">Giờ in: ${printTimeStr}</div>
                <div style="text-align:right;">
                  <div style="font-size:9.8pt;font-weight:900;line-height:1.12;">Tổng cộng: ${amt > 0 ? formatVND(amt) : 'Chưa nhập'}</div>
                  <div style="font-size:7.2pt;font-weight:800;margin-top:0.3mm;">${order.paid ? 'Trạng thái: ĐÃ THANH TOÁN' : 'Trạng thái: Chưa thanh toán'}</div>
                </div>
              </div>
            </div>

            ${hasBank ? `
              <div style="text-align:center;margin-top:0.6mm;">
                <div style="font-size:7.4pt;font-weight:900;letter-spacing:0.3px;">${escapeHtml(bankLabel)}</div>
                ${qrMarkupHtml}
                ${settings.bankOwner ? `<div style="font-size:7.1pt;font-weight:800;text-transform:uppercase;line-height:1.12;">${escapeHtml(settings.bankOwner)}</div>` : ''}
                <div style="font-size:8.4pt;font-weight:900;letter-spacing:0.3px;line-height:1.12;">${escapeHtml(settings.bankAcc)}</div>
              </div>
            ` : ''}

            <div style="text-align:center;font-size:7.2pt;font-weight:800;margin-top:0.5mm;">Cảm ơn quý khách, hẹn gặp lại!</div>
          </div>
        `;
        invokeSafePrint(document.getElementById('print-area'), { title: `Phiếu thanh toán ${order.id} (75x100mm)` });
        } catch (err) {
          console.error('executePrintDeliveryReceipt error:', err);
          showToast('Lỗi tạo phiếu in: ' + (err && err.message ? err.message : 'Không xác định'), 'error');
        }
      }

      // ============================================================
      // 13. TAB 3: ADMIN DASHBOARD, STAFF ACCOUNTS & DRIVE
      // ============================================================
      function switchAdminSubTab(subTab) {
        if (subTab === 'warehouse') { switchTab('warehouse'); switchWarehouseHubTab('shelves'); return; }
        if (subTab === 'database') { switchTab('warehouse'); switchWarehouseHubTab('database'); return; }
        if (subTab === 'drive') subTab = 'shop';
        currentAdminSubTab = subTab;
        document.querySelectorAll('.admin-sub-panel').forEach(p => p.classList.add('hidden'));
        const activePanel = document.getElementById(`admin-sub-${subTab}`);
        if (activePanel) activePanel.classList.remove('hidden');

        document.querySelectorAll('.admin-subtab-btn').forEach(btn => {
          const active = btn.dataset.adminSubtab === subTab;
          btn.className = active
            ? 'admin-subtab-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap transition-all bg-sky-600 text-white shadow-xs'
            : 'admin-subtab-btn px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-all bg-white border border-slate-200 text-slate-600 hover:bg-slate-50';
        });

        if (subTab === 'revenue') renderAdminRevenue();
        else if (subTab === 'accounts') renderStaffAccountsList();
        else if (subTab === 'wages') renderAdminWagesTab();
        else if (subTab === 'shop') { refreshOtaStatusUI(); }
      }

      let revenueRangeMode = 'month';
      let revenueCustomStart = '';
      let revenueCustomEnd = '';
      let _lastFilteredRevenueOrders = [];
      let _lastRevenueRangeLabel = '';
      let _lastComputedDebtors = [];

      function renderAdminRevenue() {
        const { list: filtered, bounds } = filterOrdersByRange(
          orders,
          revenueRangeMode,
          revenueCustomStart,
          revenueCustomEnd,
          getTodayISO,
          getISODateOnly
        );
        _lastFilteredRevenueOrders = filtered;
        _lastRevenueRangeLabel = bounds.label;

        const m = computeRevenueMetrics(filtered);
        const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };

        setTxt('rev-active-range-label', bounds.label);
        setTxt('kpi-rev-today-label', revenueRangeMode === 'today' ? 'Doanh thu hôm nay' : 'Doanh thu kỳ lọc');
        setTxt('kpi-rev-today', formatVND(m.totalRevenue));
        setTxt('kpi-orders-today', `${m.totalOrders} đơn`);
        setTxt('kpi-rev-paid', formatVND(m.paidRevenue));
        setTxt('kpi-paid-count', `${m.paidCount} đơn đã thu`);
        setTxt('kpi-rev-cash', formatVND(m.cashRevenue));
        setTxt('kpi-cash-count', `${m.cashCount} đơn tiền mặt`);
        setTxt('kpi-rev-transfer', formatVND(m.transferRevenue));
        setTxt('kpi-transfer-count', `${m.transferCount} đơn VietQR`);
        setTxt('kpi-rev-unpaid', formatVND(m.unpaidRevenue));
        setTxt('kpi-unpaid-count', `${m.unpaidCount} đơn chờ thu`);
        setTxt('kpi-total-items', `${m.totalItems}`);
        setTxt('kpi-total-customers', `${m.uniqueCustomers} khách • ${m.totalKg} kg`);

        document.querySelectorAll('.rev-range-btn').forEach(btn => {
          const active = btn.dataset.revRange === revenueRangeMode;
          btn.className = active
            ? 'rev-range-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 text-white shadow-2xs transition-all'
            : 'rev-range-btn px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 transition-all';
        });
        const customDatesWrap = document.getElementById('rev-custom-dates');
        if (customDatesWrap) customDatesWrap.classList.toggle('hidden', revenueRangeMode !== 'custom');

        renderAdminCharts(filtered, bounds);
        renderDebtorsAndTopCustomers();
        renderStaffProductivityStats(filtered);
        renderAdminOrdersTable(filtered);
      }

      function renderDebtorsAndTopCustomers() {
        const { debtors, topCustomers } = buildCustomerAndDebtInsights(orders);
        _lastComputedDebtors = debtors;

        const badge = document.getElementById('debt-count-badge');
        if (badge) {
          const totalDebt = debtors.reduce((s, d) => s + d.unpaidTotal, 0);
          badge.textContent = debtors.length ? `${debtors.length} khách • ${formatVND(totalDebt)}` : '0 công nợ';
        }

        const debtorsWrap = document.getElementById('admin-debtors-list');
        if (debtorsWrap) {
          if (!debtors.length) {
            debtorsWrap.innerHTML = `<div class="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs font-bold text-emerald-700 text-center">Tuyệt vời! Hiện không có khách hàng nào còn công nợ chưa thu.</div>`;
          } else {
            debtorsWrap.innerHTML = debtors.map((d, idx) => `
              <div class="p-3 rounded-xl border border-amber-200/80 bg-amber-50/40 flex flex-wrap items-center justify-between gap-2">
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="font-bold text-slate-900 text-xs sm:text-sm">${escapeHtml(d.name)}</span>
                    <span class="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-extrabold">${d.unpaidCount} đơn nợ</span>
                  </div>
                  <p class="text-[11px] text-slate-500 font-mono truncate">${escapeHtml(d.phone || 'Chưa có SĐT')} • ${escapeHtml(d.unpaidOrderIds.slice(0, 3).join(', '))}${d.unpaidOrderIds.length > 3 ? '...' : ''}</p>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <strong class="text-sm font-extrabold text-rose-600 mr-1">${formatVND(d.unpaidTotal)}</strong>
                  ${d.phone ? `
                    <a href="tel:${escapeHtml(d.phone.replace(/\s+/g, ''))}" class="p-1.5 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-700" title="Gọi khách"><i data-lucide="phone" class="w-3.5 h-3.5"></i></a>
                    <button type="button" data-debt-zalo="${idx}" class="px-2 py-1 rounded-lg bg-blue-100 hover:bg-blue-200 text-blue-800 text-[11px] font-bold" title="Copy tin & mở Zalo">Zalo</button>
                    <button type="button" data-debt-sms="${idx}" class="px-2 py-1 rounded-lg bg-sky-100 hover:bg-sky-200 text-sky-800 text-[11px] font-bold" title="Gửi SMS nhắc nợ">SMS</button>
                  ` : ''}
                </div>
              </div>
            `).join('');
          }
        }

        const topWrap = document.getElementById('admin-top-customers-list');
        if (topWrap) {
          if (!topCustomers.length) {
            topWrap.innerHTML = `<p class="text-xs text-slate-400 text-center py-6">Chưa có dữ liệu khách hàng.</p>`;
          } else {
            topWrap.innerHTML = topCustomers.map((c, idx) => `
              <div class="p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-6 h-6 rounded-full ${idx < 3 ? 'bg-sky-600 text-white' : 'bg-slate-200 text-slate-700'} text-[11px] font-extrabold flex items-center justify-center shrink-0">${idx + 1}</span>
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <span class="font-bold text-slate-900 text-xs truncate">${escapeHtml(c.name)}</span>
                      ${c.isVip ? '<span class="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[9px] font-extrabold shrink-0">VIP</span>' : ''}
                    </div>
                    <p class="text-[11px] text-slate-500 font-mono truncate">${escapeHtml(c.phone || '—')} • ${c.orderCount} đơn</p>
                  </div>
                </div>
                <div class="text-right shrink-0">
                  <p class="text-xs font-extrabold text-sky-700">${formatVND(c.totalSpent)}</p>
                  ${c.unpaidTotal > 0 ? `<p class="text-[10px] font-bold text-amber-600">Nợ ${formatVND(c.unpaidTotal)}</p>` : `<p class="text-[10px] text-emerald-600 font-semibold">Sạch nợ</p>`}
                </div>
              </div>
            `).join('');
          }
        }
        safeLucideIcons();
      }

      function renderStaffProductivityStats(sourceList = null) {
        const wrap = document.getElementById('admin-staff-stats-grid');
        if (!wrap) return;
        const src = Array.isArray(sourceList) ? sourceList : _lastFilteredRevenueOrders;
        const map = {};
        src.forEach(o => {
          const email = (o.createdBy || SUPER_ADMIN_EMAIL).toLowerCase();
          if (!map[email]) map[email] = { count: 0, qty: 0, amount: 0 };
          map[email].count += 1;
          map[email].qty += Number(o.totalQty) || 0;
          map[email].amount += Number(o.amount) || 0;
        });

        const entries = Object.entries(map);
        if (!entries.length) {
          wrap.innerHTML = `<p class="text-xs text-slate-400">Chưa có dữ liệu thống kê nhân viên trong kỳ này.</p>`;
          return;
        }
        wrap.innerHTML = entries.map(([email, st]) => `
          <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <p class="text-xs font-mono font-bold text-slate-800 truncate">${escapeHtml(email)}</p>
            <div class="flex items-center justify-between mt-2 text-xs">
              <span class="text-slate-500">${st.count} đơn • ${st.qty} món</span>
              <strong class="text-sky-700">${formatVND(st.amount)}</strong>
            </div>
          </div>
        `).join('');
      }

      function renderAdminCharts(sourceList = null, bounds = null) {
        if (typeof Chart === 'undefined') return;
        const src = Array.isArray(sourceList) ? sourceList : _lastFilteredRevenueOrders;
        const series = buildRevenueChartSeries(src, revenueRangeMode, bounds || { startISO: '', endISO: '' }, getTodayISO, getISODateOnly, formatDateVN);

        const ctxRev = document.getElementById('chart-revenue-7d');
        if (ctxRev) {
          if (revenueChartInstance) revenueChartInstance.destroy();
          revenueChartInstance = new Chart(ctxRev, {
            type: 'bar',
            data: {
              labels: series.labels,
              datasets: [
                { label: 'Tiền mặt', data: series.cashVals, backgroundColor: '#0d9488', borderRadius: 4, maxBarThickness: 28, stack: 'rev' },
                { label: 'Chuyển khoản', data: series.transferVals, backgroundColor: '#4f46e5', borderRadius: 4, maxBarThickness: 28, stack: 'rev' },
                { label: 'Chưa thu', data: series.unpaidVals, backgroundColor: '#f59e0b', borderRadius: 4, maxBarThickness: 28, stack: 'rev' }
              ]
            },
            options: {
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { position: 'bottom', labels: { boxWidth: 11, font: { size: 11 } } } },
              scales: {
                x: { stacked: true },
                y: { stacked: true, beginAtZero: true, ticks: { callback: v => (v / 1000) + 'k' } }
              }
            }
          });
        }

        const svcNames = getItemTypeNames();
        const extraNames = new Set(svcNames);
        src.forEach(o => {
          if (o && o.items) Object.keys(o.items).forEach(k => { if (Number(o.items[k]) > 0) extraNames.add(k); });
        });
        const chartLabels = Array.from(extraNames);
        const itemTotals = chartLabels.map(k => src.reduce((s, o) => s + (Number(o.items && o.items[k]) || 0), 0));
        const palette = ['#0284c7', '#6366f1', '#14b8a6', '#f59e0b', '#10b981', '#f43f5e', '#8b5cf6', '#f97316'];
        const ctxItem = document.getElementById('chart-item-breakdown');
        if (ctxItem) {
          if (itemChartInstance) itemChartInstance.destroy();
          itemChartInstance = new Chart(ctxItem, {
            type: 'doughnut',
            data: {
              labels: chartLabels,
              datasets: [{ data: itemTotals, backgroundColor: chartLabels.map((_, i) => palette[i % palette.length]), borderWidth: 0 }]
            },
            options: { responsive: true, maintainAspectRatio: false, cutout: '62%', plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 11 } } } } }
          });
        }
      }

      function renderAdminOrdersTable(sourceList = null) {
        const tbody = document.getElementById('admin-orders-tbody');
        if (!tbody) return;
        const baseList = Array.isArray(sourceList) ? sourceList : _lastFilteredRevenueOrders;
        const q = removeVietnameseTones(adminTableQuery).toLowerCase();
        const list = baseList.filter(o => {
          if (!q) return true;
          const hay = removeVietnameseTones(`${o.id} ${o.customerName} ${o.customerPhone} ${o.createdBy || ''} ${formatDueDateTimeVN(o)}`).toLowerCase();
          return hay.includes(q);
        });

        if (!list.length) {
          tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-slate-400">Không có đơn hàng nào trong kỳ lọc này.</td></tr>`;
          return;
        }

        tbody.innerHTML = list.map(o => {
          const itemsStr = getItemTypeNames(o).filter(k => (o.items && o.items[k] || 0) > 0).map(k => formatOrderItemText(o, k)).join(', ');
          const pmLbl = o.paid ? getPaymentMethodLabel(normalizePaymentMethod(o.paymentMethod)) : 'Chưa TT';
          return `
            <tr data-admin-open-order="${escapeHtml(o.id)}" class="hover:bg-sky-50/60 cursor-pointer transition-all">
              <td class="py-3 px-4 font-mono font-bold text-slate-800 whitespace-nowrap">${escapeHtml(o.id)}</td>
              <td class="py-3 px-4">
                <p class="font-bold text-slate-900">${escapeHtml(o.customerName)}</p>
                <p class="text-[11px] text-slate-500">${escapeHtml(o.customerPhone)}</p>
              </td>
              <td class="py-3 px-4 text-slate-700">${escapeHtml(itemsStr)} <strong class="text-slate-900">(${o.totalQty})</strong></td>
              <td class="py-3 px-4 whitespace-nowrap text-xs">
                <div class="text-slate-600">Giặt: ${formatShortTimeVN(o.receivedAt)}</div>
                <div class="text-sky-700 font-semibold">Lấy: ${formatDueDateTimeVN(o)}</div>
              </td>
              <td class="py-3 px-4 text-[11px] font-mono text-slate-600 whitespace-nowrap">${escapeHtml((o.createdBy || SUPER_ADMIN_EMAIL).split('@')[0])}</td>
              <td class="py-3 px-4 whitespace-nowrap">
                ${getStatusBadgeHtml(o.status)}
                <div class="text-[10px] font-bold mt-1 ${o.paid ? (o.paymentMethod === 'transfer' ? 'text-indigo-600' : 'text-emerald-600') : 'text-amber-600'}">${o.paid ? `Đã TT • ${pmLbl}` : 'Chưa TT'}</div>
              </td>
              <td class="py-3 px-4 text-right font-extrabold text-slate-900 whitespace-nowrap">${formatVND(o.amount)}</td>
            </tr>
          `;
        }).join('');
      }

      function renderStaffAccountsList() {
        const listEl = document.getElementById('staff-accounts-list');
        document.getElementById('staff-count-pill').textContent = `${staffAccounts.length} nhân viên`;

        if (!staffAccounts.length) {
          listEl.innerHTML = `<p class="text-xs text-slate-400 text-center py-6">Chưa có tài khoản nhân viên nào. Hãy thêm ở khung bên trái.</p>`;
          return;
        }

        listEl.innerHTML = staffAccounts.map(acc => {
          const isReceiveOnly = acc.role === 'receive_only';
          const hashed = isPinHashed(acc.pinHash);
          return `
            <div class="p-3.5 rounded-2xl border ${acc.active ? 'border-slate-200 bg-white' : 'border-rose-200 bg-rose-50/40'} space-y-2.5">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-bold text-slate-900 text-sm">${escapeHtml(acc.name)}</span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${isReceiveOnly ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}">
                      ${isReceiveOnly ? 'Chỉ nhận đồ' : 'Nhận & Giao đồ'}
                    </span>
                    ${!acc.active ? `<span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">Đã khóa</span>` : ''}
                  </div>
                  <p class="text-xs font-mono text-slate-600 mt-0.5">${escapeHtml(acc.email)} • <span class="font-sans font-bold ${hashed ? 'text-emerald-700' : 'text-amber-700'}">${hashed ? '🔒 PIN SHA-256' : '⚠️ Chưa mã hóa'}</span></p>
                </div>

                <div class="flex items-center gap-1.5 flex-wrap">
                  <button type="button" data-reset-pin-acc="${acc.id}" class="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold">Đổi PIN</button>
                  <button type="button" data-impersonate-acc="${acc.id}" class="px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 text-[11px] font-bold">Thử quyền</button>
                  <button type="button" data-toggle-acc-active="${acc.id}" class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold">${acc.active ? 'Khóa' : 'Mở khóa'}</button>
                  <button type="button" data-delete-acc="${acc.id}" class="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600" title="Xóa tài khoản">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                </div>
              </div>

              <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                <span class="text-slate-500 font-medium">Phạm vi quyền:</span>
                <span class="px-2.5 py-1 rounded-md text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200/80">Chỉ nhận đồ (Phần 1 + In tem)</span>
              </div>
            </div>
          `;
        }).join('');
        safeLucideIcons();
      }

      function getOrderStatusLabelVN(st) {
        if (st === 'pending') return 'Chưa giặt';
        if (st === 'ready') return 'Đã giặt xong';
        if (st === 'delivered') return 'Đã giao khách';
        return 'Đang giặt';
      }

      function getWageTypeLabelVN(w) {
        if (w.taskType === 'fold_clothes') return 'Xếp đồ';
        if (w.taskType === 'manual_bonus') return 'Thưởng / Cộng lương';
        if (w.taskType === 'manual_shift') return 'Công ca / Phụ cấp';
        if (w.taskType === 'manual_deduct') return 'Khấu trừ / Tạm ứng';
        return w.hasPhoto ? 'Nhận khách (Có chụp hình)' : 'Nhận khách (Không ảnh)';
      }

      function buildOrdersCSVString() {
        const header = ['Mã Đơn', 'Khách Hàng', 'Số Điện Thoại', 'Vị Trí Kệ', 'Quần Áo', 'Mền', 'Ga Gối', 'Mùng', 'Tổng SL', 'Ngày Nhận', 'Ngày Hẹn Trả', 'NV Tiếp Nhận', 'Trạng Thái', 'Số Tiền (VNĐ)', 'Thanh Toán', 'Ghi Chú'];
        const rows = orders.map(o => [
          o.id, o.customerName, o.customerPhone, getOrderShelfLabel(o) || 'Chưa xếp kệ',
          o.items['Quần áo'] || 0, o.items['Mền'] || 0, o.items['Ga gối'] || 0, o.items['Mùng'] || 0,
          o.totalQty, formatDateTimeVN(o.receivedAt), formatDueDateTimeVN(o),
          o.createdBy || SUPER_ADMIN_EMAIL,
          getOrderStatusLabelVN(o.status), o.amount || 0, o.paid ? 'Đã thanh toán' : 'Chưa thanh toán', (o.note || '').replace(/,/g, ';')
        ]);
        return '\uFEFF' + [header.join(','), ...rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
      }

      let currentDbView = 'orders';


      // ============================================================
      // 13B. QUẢN LÝ KHO KỆ (KÉO THẢ + CHẠM XẾP + TÌM QR NỘI BỘ)
      // ============================================================
      let whSelectedOrderId = null;
      let whHighlightedOrderId = null;
      let whDraggingOrderId = null;

      const WH_COLOR_THEMES = {
        sky:     { hdr: 'bg-sky-600 text-white',     badge: 'bg-sky-100 text-sky-800',     plank: '#0284c7' },
        emerald: { hdr: 'bg-emerald-600 text-white', badge: 'bg-emerald-100 text-emerald-800', plank: '#059669' },
        amber:   { hdr: 'bg-amber-500 text-white',   badge: 'bg-amber-100 text-amber-800', plank: '#d97706' },
        violet:  { hdr: 'bg-violet-600 text-white',  badge: 'bg-violet-100 text-violet-800', plank: '#7c3aed' },
        rose:    { hdr: 'bg-rose-600 text-white',    badge: 'bg-rose-100 text-rose-800',   plank: '#e11d48' },
        slate:   { hdr: 'bg-slate-700 text-white',   badge: 'bg-slate-200 text-slate-800', plank: '#475569' }
      };

      function getWarehouseShelves() {
        if (!Array.isArray(settings.warehouseShelves) || !settings.warehouseShelves.length) {
          settings.warehouseShelves = JSON.parse(JSON.stringify(DEFAULT_SETTINGS.warehouseShelves));
          if (vaultHydrated) saveSettingsSafe(false);
        }
        return settings.warehouseShelves;
      }

      function getOrderShelfLabel(order) {
        if (!order || !order.shelfLocation || !order.shelfLocation.shelfId) return '';
        const shelves = getWarehouseShelves();
        const sh = shelves.find(s => s.id === order.shelfLocation.shelfId);
        const name = sh ? sh.name : (order.shelfLocation.shelfName || order.shelfLocation.shelfId);
        const lv = Number(order.shelfLocation.level) || 1;
        return `${name} • Tầng ${lv}`;
      }

      function assignOrderToShelf(orderId, shelfId, level) {
        if (!isSuperAdmin()) { showToast('Bạn chỉ có quyền xem kho, không có quyền xếp kệ.', 'info'); return; }
        const order = orders.find(o => o.id === orderId);
        const shelves = getWarehouseShelves();
        const shelf = shelves.find(s => s.id === shelfId);
        if (!order || !shelf) return;
        const lv = Math.max(1, Math.min(Number(shelf.levels) || 4, Number(level) || 1));
        order.shelfLocation = {
          shelfId: shelf.id,
          shelfName: shelf.name,
          level: lv,
          placedAt: new Date().toISOString(),
          placedBy: currentSession ? currentSession.email : SUPER_ADMIN_EMAIL
        };
        order.updatedAt = new Date().toISOString();
        safeSetStorage(STORAGE_KEY_ORDERS, orders);
        whSelectedOrderId = null;
        whHighlightedOrderId = order.id;
        renderAdminWarehouseTab();
        renderDeliverTab();
        maybeAutoSyncDrive();
        showToast(`Đã xếp đơn ${order.id} (${order.customerName}) vào ${shelf.name} • Tầng ${lv}`, 'success');
      }

      function removeOrderFromShelf(orderId) {
        if (!isSuperAdmin()) { showToast('Bạn chỉ có quyền xem kho, không có quyền gỡ kệ.', 'info'); return; }
        const order = orders.find(o => o.id === orderId);
        if (!order || !order.shelfLocation) return;
        const prev = getOrderShelfLabel(order);
        delete order.shelfLocation;
        order.updatedAt = new Date().toISOString();
        safeSetStorage(STORAGE_KEY_ORDERS, orders);
        whSelectedOrderId = null;
        renderAdminWarehouseTab();
        renderDeliverTab();
        maybeAutoSyncDrive();
        showToast(`Đã gỡ đơn ${order.id} khỏi ${prev}`, 'info');
      }

      function focusWarehouseOrderLookup(order) {
        whHighlightedOrderId = order.id;
        const searchInp = document.getElementById('wh-search-input');
        if (searchInp) searchInp.value = order.id;
        const clearBtn = document.getElementById('btn-wh-clear-search');
        if (clearBtn) clearBtn.classList.remove('hidden');

        renderAdminWarehouseTab();

        const banner = document.getElementById('wh-lookup-banner');
        const textEl = document.getElementById('wh-lookup-banner-text');
        const openBtn = document.getElementById('btn-wh-lookup-open-order');
        if (banner && textEl) {
          const shelfLbl = getOrderShelfLabel(order);
          if (shelfLbl) {
            textEl.innerHTML = `Đơn <strong class="font-mono">${escapeHtml(order.id)}</strong> (${escapeHtml(order.customerName)} — ${escapeHtml(order.customerPhone)}) đang nằm tại: <span class="px-2 py-0.5 rounded-md bg-indigo-600 text-white font-extrabold ml-1">📍 ${escapeHtml(shelfLbl)}</span>`;
          } else {
            textEl.innerHTML = `Đơn <strong class="font-mono">${escapeHtml(order.id)}</strong> (${escapeHtml(order.customerName)}) hiện <strong>chưa xếp lên kệ</strong> (${escapeHtml(getOrderStatusLabelVN(order.status))}).`;
          }
          banner.classList.remove('hidden');
          if (openBtn) { openBtn.dataset.orderId = order.id; openBtn.classList.toggle('hidden', !canDeliver()); }
        }

        setTimeout(() => {
          const targetChip = document.querySelector(`[data-wh-chip-id="${CSS.escape(order.id)}"]`);
          if (targetChip) targetChip.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 120);
      }

      function openShelfFormForEdit(shelfId) {
        if (!isSuperAdmin()) { showToast('Chỉ Admin mới được chỉnh sửa kệ kho.', 'error'); return; }
        const form = document.getElementById('wh-shelf-form');
        const shelves = getWarehouseShelves();
        const sh = shelves.find(s => s.id === shelfId);
        if (!form || !sh) return;
        document.getElementById('wh-edit-shelf-id').value = sh.id;
        document.getElementById('wh-inp-shelf-name').value = sh.name;
        document.getElementById('wh-inp-shelf-levels').value = sh.levels || 4;
        document.getElementById('wh-inp-shelf-color').value = sh.color || 'sky';
        document.getElementById('wh-inp-shelf-note').value = sh.note || '';
        document.getElementById('wh-shelf-form-title').textContent = `Chỉnh sửa ${sh.name}`;
        document.getElementById('wh-shelf-submit-label').textContent = 'Cập nhật kệ';
        form.classList.remove('hidden');
        document.getElementById('wh-inp-shelf-name').focus();
      }

      function deleteWarehouseShelf(shelfId) {
        if (!isSuperAdmin()) { showToast('Chỉ Admin mới được xóa kệ kho.', 'error'); return; }
        const shelves = getWarehouseShelves();
        if (shelves.length <= 1) {
          showToast('Cần giữ lại ít nhất 1 kệ trong kho.', 'error');
          return;
        }
        const sh = shelves.find(s => s.id === shelfId);
        if (!sh) return;
        const onShelf = orders.filter(o => o.shelfLocation && o.shelfLocation.shelfId === shelfId);
        const msg = onShelf.length
          ? `${sh.name} đang có ${onShelf.length} đơn hàng. Xóa kệ sẽ trả các đơn này về khu "Chờ xếp kệ". Tiếp tục?`
          : `Bạn có chắc muốn xóa ${sh.name} khỏi sơ đồ kho?`;
        openConfirm('Xóa kệ kho?', msg, () => {
          onShelf.forEach(o => { delete o.shelfLocation; o.updatedAt = new Date().toISOString(); });
          settings.warehouseShelves = shelves.filter(s => s.id !== shelfId);
          saveSettingsSafe(true);
          safeSetStorage(STORAGE_KEY_ORDERS, orders);
          renderAdminWarehouseTab();
          renderDeliverTab();
          maybeAutoSyncDrive();
          showToast(`Đã xóa ${sh.name}`, 'info');
        });
      }

      function renderAdminWarehouseTab() {
        const shelves = getWarehouseShelves();
        const trayEl = document.getElementById('wh-unassigned-tray');
        const gridEl = document.getElementById('wh-shelves-grid');
        if (!trayEl || !gridEl) return;

        const qRaw = (document.getElementById('wh-search-input')?.value || '').trim();
        const q = removeVietnameseTones(qRaw).toLowerCase();
        const clearBtn = document.getElementById('btn-wh-clear-search');
        if (clearBtn) clearBtn.classList.toggle('hidden', !qRaw);

        const includeWashing = Boolean(document.getElementById('wh-chk-include-washing')?.checked);

        // Orders currently on valid shelves
        const validShelfIds = new Set(shelves.map(s => s.id));
        const placedOrders = orders.filter(o => o.status !== 'delivered' && o.shelfLocation && validShelfIds.has(o.shelfLocation.shelfId));
        const waitingOrders = orders.filter(o => {
          if (o.status === 'delivered') return false;
          if (o.shelfLocation && validShelfIds.has(o.shelfLocation.shelfId)) return false;
          return includeWashing ? (o.status === 'ready' || o.status === 'washing' || o.status === 'pending') : o.status === 'ready';
        });

        // KPI counts
        const kpiSh = document.getElementById('wh-kpi-shelves');
        const kpiWait = document.getElementById('wh-kpi-waiting');
        const kpiPl = document.getElementById('wh-kpi-placed');
        if (kpiSh) kpiSh.textContent = `${shelves.length} kệ`;
        if (kpiWait) kpiWait.textContent = `${orders.filter(o => o.status === 'ready' && !(o.shelfLocation && validShelfIds.has(o.shelfLocation.shelfId))).length} chờ xếp`;
        if (kpiPl) kpiPl.textContent = `${placedOrders.length} trên kệ`;

        // Selected helper bar
        const selBar = document.getElementById('wh-selected-bar');
        const selBarText = document.getElementById('wh-selected-bar-text');
        const selOrder = whSelectedOrderId ? orders.find(o => o.id === whSelectedOrderId) : null;
        if (selBar && selBarText) {
          if (selOrder) {
            selBar.classList.remove('hidden');
            selBarText.textContent = `Đang chọn đơn ${selOrder.id} (${selOrder.customerName}) — chạm vào Tầng bất kỳ trên kệ để xếp vào!`;
          } else {
            selBar.classList.add('hidden');
          }
        }

        // Helper: check if order matches search query
        const matchesOrder = (o) => {
          if (!q) return false;
          const hay = removeVietnameseTones(`${o.id} ${o.customerName} ${o.customerPhone} ${getOrderShelfLabel(o)}`).toLowerCase();
          return hay.includes(q);
        };

        // Render Waiting Tray
        if (!waitingOrders.length) {
          trayEl.innerHTML = `<div class="w-full py-4 text-center text-xs text-slate-400 font-medium">Không có đơn chưa xếp kệ.</div>`;
        } else {
          trayEl.innerHTML = waitingOrders.map(o => {
            const isSel = whSelectedOrderId === o.id;
            const isFound = whHighlightedOrderId === o.id || matchesOrder(o);
            const isPending = o.status === 'pending';
            const isWashing = o.status === 'washing';
            const chipTone = isPending ? 'bg-slate-100 border-slate-300' : (isWashing ? 'bg-amber-50 border-amber-200' : 'bg-sky-50 border-sky-200 hover:border-sky-400');
            const iconTone = isPending ? 'bg-slate-600' : (isWashing ? 'bg-amber-500' : 'bg-sky-600');
            return `
              <div ${isSuperAdmin() ? 'draggable="true"' : ''} data-wh-order-id="${o.id}" data-wh-chip-id="${o.id}"
                class="wh-order-chip flex items-center gap-2 px-3 py-2 rounded-xl border-2 ${isFound ? 'wh-chip-found' : chipTone} ${isSel && isSuperAdmin() ? 'wh-selected-chip' : ''} shadow-2xs">
                ${(Array.isArray(o.afterPhotos) && o.afterPhotos.length)
                  ? `<img src="${escapeHtml(o.afterPhotos[0])}" data-wh-zoom="${escapeHtml(o.afterPhotos[0])}" alt="Ảnh sau giặt" class="w-8 h-8 rounded-lg object-cover border border-sky-300 cursor-pointer shrink-0" title="Xem ảnh" />`
                  : `<div class="w-7 h-7 rounded-lg ${iconTone} text-white flex items-center justify-center shrink-0"><i data-lucide="shopping-bag" class="w-3.5 h-3.5"></i></div>`}
                <div class="min-w-0 leading-tight">
                  <p class="text-xs font-extrabold text-slate-900 truncate max-w-[140px]">${escapeHtml(o.customerName)}</p>
                  <p class="text-[10px] font-mono text-slate-500">${escapeHtml(o.id)} • ${o.totalQty} món</p>
                </div>
                <button type="button" data-wh-info="${o.id}" title="Xem chi tiết đơn" class="p-1.5 rounded-lg bg-white hover:bg-indigo-50 border border-slate-200 text-indigo-700 shrink-0">
                  <i data-lucide="eye" class="w-3.5 h-3.5"></i>
                </button>
                ${isSuperAdmin() ? `<button type="button" data-wh-add-after-photo="${o.id}" title="Thêm ảnh" class="p-1.5 rounded-lg bg-white hover:bg-sky-100 border border-sky-200 text-sky-700 shrink-0">
                  <i data-lucide="camera" class="w-3.5 h-3.5"></i>
                </button>` : ''}
              </div>
            `;
          }).join('');
        }

        // Render Visual Shelves Grid
        gridEl.innerHTML = shelves.map(sh => {
          const theme = WH_COLOR_THEMES[sh.color] || WH_COLOR_THEMES.sky;
          const numLevels = Math.max(1, Math.min(8, Number(sh.levels) || 4));
          const shOrders = placedOrders.filter(o => o.shelfLocation && o.shelfLocation.shelfId === sh.id);
          const shelfNameMatches = q && removeVietnameseTones(`${sh.name} ${sh.note || ''}`).toLowerCase().includes(q);

          let tiersHtml = '';
          for (let lv = numLevels; lv >= 1; lv--) {
            const tierOrders = shOrders.filter(o => (Number(o.shelfLocation.level) || 1) === lv);
            const tierHasMatch = tierOrders.some(o => whHighlightedOrderId === o.id || matchesOrder(o));
            const chipsHtml = tierOrders.length
              ? `<div class="flex flex-wrap gap-1.5 mt-1.5">${tierOrders.map(o => {
                  const isSel = whSelectedOrderId === o.id;
                  const isFound = whHighlightedOrderId === o.id || matchesOrder(o);
                  return `
                    <div ${isSuperAdmin() ? 'draggable="true"' : ''} data-wh-order-id="${o.id}" data-wh-chip-id="${o.id}"
                      class="wh-order-chip group flex items-center gap-1.5 pl-2 pr-1.5 py-1 rounded-lg border ${isFound ? 'wh-chip-found border-2' : 'bg-white border-slate-200 hover:border-indigo-400'} ${isSel && isSuperAdmin() ? 'wh-selected-chip' : ''} shadow-2xs max-w-full">
                      ${(Array.isArray(o.afterPhotos) && o.afterPhotos.length)
                        ? `<img src="${escapeHtml(o.afterPhotos[0])}" data-wh-zoom="${escapeHtml(o.afterPhotos[0])}" alt="Ảnh sau giặt" class="w-7 h-7 rounded-md object-cover border border-sky-300 cursor-pointer shrink-0" title="Xem ảnh" />`
                        : `<span class="text-xs shrink-0">🧺</span>`}
                      <div class="min-w-0 leading-tight">
                        <p class="text-[11px] font-extrabold text-slate-900 truncate max-w-[105px]">${escapeHtml(o.customerName)}</p>
                        <p class="text-[9px] font-mono text-slate-500 truncate">${escapeHtml(o.id)} (${o.totalQty})</p>
                      </div>
                      ${isSuperAdmin() ? `<button type="button" data-wh-add-after-photo="${o.id}" title="Thêm ảnh" class="p-0.5 rounded hover:bg-sky-100 text-sky-600 shrink-0">
                        <i data-lucide="camera" class="w-3 h-3"></i>
                      </button>` : ''}
                      <button type="button" data-wh-info="${o.id}" title="Xem chi tiết đơn" class="p-0.5 rounded hover:bg-indigo-100 text-indigo-600 shrink-0">
                        <i data-lucide="eye" class="w-3 h-3"></i>
                      </button>
                      ${isSuperAdmin() ? `<button type="button" data-wh-remove="${o.id}" title="Gỡ khỏi kệ" class="p-0.5 rounded hover:bg-rose-100 text-slate-400 hover:text-rose-600 shrink-0">
                        <i data-lucide="x" class="w-3 h-3"></i>
                      </button>` : ''}
                    </div>
                  `;
                }).join('')}</div>`
              : `<div class="text-[10px] text-slate-400 text-center py-2 select-none">${(selOrder && isSuperAdmin()) ? 'Chạm để xếp vào tầng này' : 'Trống'}</div>`;

            tiersHtml += `
              <div class="wh-tier-slot ${selOrder ? 'wh-pick-target' : ''} ${tierHasMatch ? 'wh-tier-found' : ''}"
                style="border-bottom-color: ${theme.plank};"
                data-wh-drop-shelf="${sh.id}" data-wh-drop-level="${lv}">
                <div class="flex items-center justify-between gap-1">
                  <span class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-extrabold ${theme.badge}">Tầng ${lv}</span>
                  <span class="text-[10px] font-bold text-slate-400">${tierOrders.length} đơn</span>
                </div>
                ${chipsHtml}
              </div>
            `;
          }

          return `
            <div class="flex flex-col">
              <div class="wh-rack-unit ${shelfNameMatches ? 'ring-2 ring-amber-400' : ''}">
                <!-- Rack Header -->
                <div class="${theme.hdr} px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5">
                      <i data-lucide="archive" class="w-4 h-4 shrink-0 opacity-90"></i>
                      <h4 class="font-extrabold text-sm truncate">${escapeHtml(sh.name)}</h4>
                      <span class="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold">${shOrders.length} đơn</span>
                    </div>
                    <p class="text-[10px] opacity-85 truncate mt-0.5">${numLevels} tầng${sh.note ? ' • ' + escapeHtml(sh.note) : ''}</p>
                  </div>
                  ${isSuperAdmin() ? `<div class="flex items-center gap-1 shrink-0">
                    <button type="button" data-wh-edit-shelf="${sh.id}" title="Sửa kệ" class="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-all">
                      <i data-lucide="pencil" class="w-3.5 h-3.5"></i>
                    </button>
                    <button type="button" data-wh-del-shelf="${sh.id}" title="Xóa kệ" class="p-1.5 rounded-lg bg-white/15 hover:bg-rose-500/80 text-white transition-all">
                      <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                    </button>
                  </div>` : ''}
                </div>
                <!-- Rack Tiers -->
                <div class="wh-rack-body space-y-2">
                  ${tiersHtml}
                </div>
              </div>
              <!-- Rack Feet Illustration -->
              <div class="wh-rack-legs">
                <div class="wh-rack-leg"></div>
                <div class="wh-rack-leg"></div>
              </div>
            </div>
          `;
        }).join('');

        safeLucideIcons();
      }

      function renderAdminDatabaseTab() {
        const container = document.getElementById('db-table-container');
        if (!container) return;

        // Update KPIs
        const totalPhotos = orders.reduce((s, o) => s + (Array.isArray(o.photos) ? o.photos.length : 0) + (Array.isArray(o.afterPhotos) ? o.afterPhotos.length : 0), 0);
        const staffWages = wageLogs.filter(w => (w.staffEmail || '').toLowerCase() !== SUPER_ADMIN_EMAIL);
        const kOrd = document.getElementById('db-kpi-orders');
        const kPho = document.getElementById('db-kpi-photos');
        const kWag = document.getElementById('db-kpi-wages');
        const kSiz = document.getElementById('db-kpi-size');
        if (kOrd) kOrd.textContent = orders.length;
        if (kPho) kPho.textContent = totalPhotos;
        if (kWag) kWag.textContent = staffWages.length;
        if (kSiz) {
          try {
            const bytes = (localStorage.getItem(STORAGE_KEY_ORDERS) || '').length +
                          (localStorage.getItem(STORAGE_KEY_SETTINGS) || '').length +
                          (localStorage.getItem(STORAGE_KEY_ACCOUNTS) || '').length +
                          (localStorage.getItem(STORAGE_KEY_WAGES) || '').length;
            kSiz.textContent = bytes > 1024 * 1024 ? (bytes / (1024 * 1024)).toFixed(2) + ' MB' : (bytes / 1024).toFixed(1) + ' KB';
          } catch (e) { kSiz.textContent = 'N/A'; }
        }

        // Update active sub-view pills
        document.querySelectorAll('.db-view-btn').forEach(btn => {
          const active = btn.dataset.dbView === currentDbView;
          btn.className = active
            ? 'db-view-btn px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-600 text-white whitespace-nowrap transition-all'
            : 'db-view-btn px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-700 hover:bg-slate-200 whitespace-nowrap transition-all';
        });

        const filterEl = document.getElementById('db-status-filter');
        if (filterEl) filterEl.classList.toggle('hidden', currentDbView !== 'orders');

        const q = removeVietnameseTones((document.getElementById('db-search-input')?.value || '').trim()).toLowerCase();
        const stFilter = filterEl ? filterEl.value : 'all';

        if (currentDbView === 'orders') {
          const list = orders.filter(o => {
            if (stFilter === 'has_photo' && (!Array.isArray(o.photos) || o.photos.length === 0) && (!Array.isArray(o.afterPhotos) || o.afterPhotos.length === 0)) return false;
            else if (stFilter !== 'all' && stFilter !== 'has_photo' && o.status !== stFilter) return false;
            if (!q) return true;
            const hay = removeVietnameseTones(`${o.id || ''} ${o.customerName || ''} ${o.customerPhone || ''} ${o.createdBy || ''} ${o.note || ''} ${getOrderShelfLabel(o)}`).toLowerCase();
            return hay.includes(q);
          });
          container.innerHTML = `
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs border-collapse">
                <thead class="bg-sky-50 text-sky-900 font-bold border-b border-sky-200">
                  <tr>
                    <th class="py-3 px-3 whitespace-nowrap">Mã Đơn</th>
                    <th class="py-3 px-3 whitespace-nowrap">Khách Hàng</th>
                    <th class="py-3 px-3 whitespace-nowrap">SĐT</th>
                    <th class="py-3 px-3 whitespace-nowrap">Ảnh Khi Nhận</th>
                    <th class="py-3 px-3 whitespace-nowrap">Ảnh Sau Giặt</th>
                    <th class="py-3 px-3 whitespace-nowrap">Vị Trí Kệ</th>
                    <th class="py-3 px-3 text-center whitespace-nowrap">Quần Áo</th>
                    <th class="py-3 px-3 text-center whitespace-nowrap">Mền</th>
                    <th class="py-3 px-3 text-center whitespace-nowrap">Ga Gối</th>
                    <th class="py-3 px-3 text-center whitespace-nowrap">Mùng</th>
                    <th class="py-3 px-3 text-center whitespace-nowrap">Tổng</th>
                    <th class="py-3 px-3 whitespace-nowrap">Ngày Nhận</th>
                    <th class="py-3 px-3 whitespace-nowrap">Trạng Thái</th>
                    <th class="py-3 px-3 text-right whitespace-nowrap">Số Tiền</th>
                    <th class="py-3 px-3 whitespace-nowrap">Thanh Toán</th>
                    <th class="py-3 px-3 whitespace-nowrap">NV Nhận</th>
                    <th class="py-3 px-3 whitespace-nowrap">Ghi Chú</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${list.length ? list.map(o => {
                    const photos = Array.isArray(o.photos) ? o.photos : [];
                    const afterPhotos = Array.isArray(o.afterPhotos) ? o.afterPhotos : [];
                    const photoHtml = photos.length
                      ? `<div class="flex items-center gap-1">${photos.slice(0, 3).map(src => `<img src="${escapeHtml(src)}" data-db-zoom-photo="${escapeHtml(src)}" alt="Ảnh nhận" class="w-10 h-10 object-cover rounded-lg border border-slate-200 cursor-pointer hover:scale-105 transition-transform" />`).join('')}${photos.length > 3 ? `<span class="text-[10px] font-bold text-sky-700">+${photos.length - 3}</span>` : ''}</div>`
                      : '<span class="text-slate-400 text-[11px]">Không ảnh</span>';
                    const afterPhotoHtml = `<div class="flex items-center gap-1">${afterPhotos.slice(0, 3).map(src => `<img src="${escapeHtml(src)}" data-db-zoom-photo="${escapeHtml(src)}" alt="Ảnh sau giặt" class="w-10 h-10 object-cover rounded-lg border-2 border-sky-300 cursor-pointer hover:scale-105 transition-transform" />`).join('')}${afterPhotos.length > 3 ? `<span class="text-[10px] font-bold text-sky-700">+${afterPhotos.length - 3}</span>` : ''}<button type="button" data-db-add-after-photo="${o.id}" title="Thêm ảnh sau khi giặt xong" class="w-8 h-8 rounded-lg border border-dashed border-sky-400 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-extrabold flex items-center justify-center shrink-0">+</button></div>`;
                    const shelfBadgeDb = getOrderShelfLabel(o)
                      ? `<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-800 whitespace-nowrap">📍 ${escapeHtml(getOrderShelfLabel(o))}</span>`
                      : '<span class="text-slate-400 text-[11px]">—</span>';
                    return `
                    <tr class="hover:bg-slate-50/80">
                      <td class="py-2.5 px-3 font-mono font-bold text-sky-700 whitespace-nowrap"><button type="button" data-db-view-order="${escapeHtml(o.id)}" class="hover:underline text-left">${escapeHtml(o.id)}</button></td>
                      <td class="py-2.5 px-3 font-semibold text-slate-900 whitespace-nowrap">${escapeHtml(o.customerName)}</td>
                      <td class="py-2.5 px-3 font-mono text-slate-700 whitespace-nowrap">${escapeHtml(o.customerPhone)}</td>
                      <td class="py-2.5 px-3 whitespace-nowrap">${photoHtml}</td>
                      <td class="py-2.5 px-3 whitespace-nowrap">${afterPhotoHtml}</td>
                      <td class="py-2.5 px-3 whitespace-nowrap">${shelfBadgeDb}</td>
                      <td class="py-2.5 px-3 text-center">${(o.items && o.items['Quần áo']) || 0}</td>
                      <td class="py-2.5 px-3 text-center">${(o.items && o.items['Mền']) || 0}</td>
                      <td class="py-2.5 px-3 text-center">${(o.items && o.items['Ga gối']) || 0}</td>
                      <td class="py-2.5 px-3 text-center">${(o.items && o.items['Mùng']) || 0}</td>
                      <td class="py-2.5 px-3 text-center font-bold">${o.totalQty || 0}</td>
                      <td class="py-2.5 px-3 whitespace-nowrap text-slate-600">${escapeHtml(formatDateTimeVN(o.receivedAt))}</td>
                      <td class="py-2.5 px-3 whitespace-nowrap">
                        <div class="flex items-center gap-1.5">
                          <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${o.status === 'delivered' ? 'bg-emerald-100 text-emerald-800' : o.status === 'ready' ? 'bg-sky-100 text-sky-800' : o.status === 'pending' ? 'bg-slate-200 text-slate-800' : 'bg-amber-100 text-amber-800'}">${getOrderStatusLabelVN(o.status)}</span>
                          ${(o.status === 'delivered' && isSuperAdmin()) ? `<button type="button" data-db-restore-order="${escapeHtml(o.id)}" title="Lấy ngược đơn này khỏi kho về mục Giao đồ" class="px-2 py-0.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-[10px] font-extrabold transition-all">↩️ Lấy lại</button>` : ''}
                          ${isSuperAdmin() ? `<button type="button" data-db-delete-order="${escapeHtml(o.id)}" title="Xóa vĩnh viễn đơn này khỏi Kho lưu trữ" class="px-2 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-extrabold transition-all">🗑️ Xóa</button>` : ''}
                        </div>
                      </td>
                      <td class="py-2.5 px-3 text-right font-bold whitespace-nowrap">${formatVND(o.amount || 0)}</td>
                      <td class="py-2.5 px-3 whitespace-nowrap">${o.paid ? '<span class="text-emerald-700 font-bold">Đã thanh toán</span>' : '<span class="text-rose-600 font-semibold">Chưa thanh toán</span>'}</td>
                      <td class="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">${escapeHtml((o.createdBy || SUPER_ADMIN_EMAIL).split('@')[0])}</td>
                      <td class="py-2.5 px-3 text-slate-600 max-w-xs truncate">${escapeHtml(o.note || '')}</td>
                    </tr>`;
                  }).join('') : '<tr><td colspan="17" class="py-10 text-center text-slate-400">Chưa có đơn hàng phù hợp.</td></tr>'}
                </tbody>
              </table>
            </div>`;
        } else if (currentDbView === 'stats') {
          const byDay = {};
          orders.forEach(o => {
            const d = o.receivedAt ? getISODateOnly(o.receivedAt) : 'Khác';
            if (!byDay[d]) byDay[d] = { count: 0, qty: 0, total: 0, paid: 0, unpaid: 0 };
            byDay[d].count += 1;
            byDay[d].qty += Number(o.totalQty) || 0;
            const amt = Number(o.amount) || 0;
            byDay[d].total += amt;
            if (o.paid) byDay[d].paid += amt; else byDay[d].unpaid += amt;
          });
          const days = Object.keys(byDay).sort().reverse().filter(d => !q || d.includes(q));
          container.innerHTML = `
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs border-collapse">
                <thead class="bg-emerald-50 text-emerald-900 font-bold border-b border-emerald-200">
                  <tr>
                    <th class="py-3 px-4 whitespace-nowrap">Ngày</th>
                    <th class="py-3 px-4 text-center whitespace-nowrap">Số Đơn</th>
                    <th class="py-3 px-4 text-center whitespace-nowrap">Tổng Số Món</th>
                    <th class="py-3 px-4 text-right whitespace-nowrap">Tổng Doanh Thu</th>
                    <th class="py-3 px-4 text-right whitespace-nowrap">Đã Thu</th>
                    <th class="py-3 px-4 text-right whitespace-nowrap">Chưa Thu</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${days.length ? days.map(d => `
                    <tr class="hover:bg-slate-50">
                      <td class="py-2.5 px-4 font-mono font-bold text-slate-900">${escapeHtml(d)}</td>
                      <td class="py-2.5 px-4 text-center font-bold">${byDay[d].count}</td>
                      <td class="py-2.5 px-4 text-center">${byDay[d].qty}</td>
                      <td class="py-2.5 px-4 text-right font-bold text-slate-900">${formatVND(byDay[d].total)}</td>
                      <td class="py-2.5 px-4 text-right font-bold text-emerald-700">${formatVND(byDay[d].paid)}</td>
                      <td class="py-2.5 px-4 text-right font-bold text-rose-600">${formatVND(byDay[d].unpaid)}</td>
                    </tr>
                  `).join('') : '<tr><td colspan="6" class="py-10 text-center text-slate-400">Chưa có dữ liệu thống kê ngày.</td></tr>'}
                </tbody>
              </table>
            </div>`;
        } else {
          const list = staffWages.filter(w => {
            if (!q) return true;
            return (w.staffName || '').toLowerCase().includes(q) ||
              (w.staffEmail || '').toLowerCase().includes(q) ||
              (w.orderId || '').toLowerCase().includes(q) ||
              (w.note || '').toLowerCase().includes(q) ||
              (w.date || '').includes(q);
          });
          container.innerHTML = `
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs border-collapse">
                <thead class="bg-amber-50 text-amber-900 font-bold border-b border-amber-200">
                  <tr>
                    <th class="py-3 px-3 whitespace-nowrap">Ngày</th>
                    <th class="py-3 px-3 whitespace-nowrap">Tên Nhân Viên</th>
                    <th class="py-3 px-3 whitespace-nowrap">Email</th>
                    <th class="py-3 px-3 whitespace-nowrap">Loại Công Việc</th>
                    <th class="py-3 px-3 whitespace-nowrap">Mã Đơn</th>
                    <th class="py-3 px-3 text-center whitespace-nowrap">Có Ảnh</th>
                    <th class="py-3 px-3 text-right whitespace-nowrap">Thành Tiền</th>
                    <th class="py-3 px-3 whitespace-nowrap">Ghi Chú</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  ${list.length ? list.map(w => `
                    <tr class="hover:bg-slate-50">
                      <td class="py-2.5 px-3 font-mono whitespace-nowrap">${escapeHtml(w.date || '')}</td>
                      <td class="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">${escapeHtml(w.staffName || '')}</td>
                      <td class="py-2.5 px-3 font-mono text-slate-600 whitespace-nowrap">${escapeHtml(w.staffEmail || '')}</td>
                      <td class="py-2.5 px-3 whitespace-nowrap">${escapeHtml(getWageTypeLabelVN(w))}</td>
                      <td class="py-2.5 px-3 font-mono text-sky-700 whitespace-nowrap">${escapeHtml(w.orderId || '—')}</td>
                      <td class="py-2.5 px-3 text-center">${w.hasPhoto ? 'Có' : 'Không'}</td>
                      <td class="py-2.5 px-3 text-right font-bold ${Number(w.totalWage) < 0 ? 'text-rose-600' : 'text-emerald-700'} whitespace-nowrap">${formatVND(w.totalWage || 0)}</td>
                      <td class="py-2.5 px-3 text-slate-600">${escapeHtml(w.note || '')}</td>
                    </tr>
                  `).join('') : '<tr><td colspan="8" class="py-10 text-center text-slate-400">Chưa có dữ liệu lương nhân viên.</td></tr>'}
                </tbody>
              </table>
            </div>`;
        }
      }

      function exportFullExcelWorkbook(filteredListOverride = null, rangeLabelOverride = '') {
        if (typeof XLSX === 'undefined') {
          exportOrdersCSV();
          return;
        }
        try {
          const wb = XLSX.utils.book_new();
          const targetOrders = Array.isArray(filteredListOverride) ? filteredListOverride : orders;
          const periodLabel = rangeLabelOverride || 'Tất cả thời gian';
          const metrics = computeRevenueMetrics(targetOrders);
          const { debtors } = buildCustomerAndDebtInsights(targetOrders);
          const allSvcNames = getItemTypeNames();

          // Sheet 1: Tổng Quan Doanh Thu
          const overviewRows = [
            { 'Hạng Mục': 'Tên cửa tiệm', 'Giá Trị': settings.shopName || 'Tiệm giặt ủi Ngọc Trí' },
            { 'Hạng Mục': 'Kỳ báo cáo', 'Giá Trị': periodLabel },
            { 'Hạng Mục': 'Ngày xuất báo cáo', 'Giá Trị': formatDateTimeVN(new Date().toISOString()) },
            { 'Hạng Mục': 'Tổng số đơn hàng', 'Giá Trị': metrics.totalOrders },
            { 'Hạng Mục': 'Tổng số khách hàng', 'Giá Trị': metrics.uniqueCustomers },
            { 'Hạng Mục': 'Tổng số món / tem', 'Giá Trị': metrics.totalItems },
            { 'Hạng Mục': 'Tổng khối lượng giặt (kg)', 'Giá Trị': metrics.totalKg },
            { 'Hạng Mục': 'Tổng Doanh Thu (VNĐ)', 'Giá Trị': metrics.totalRevenue },
            { 'Hạng Mục': 'Đã thu — Tiền mặt (VNĐ)', 'Giá Trị': metrics.cashRevenue },
            { 'Hạng Mục': 'Số đơn Tiền mặt', 'Giá Trị': metrics.cashCount },
            { 'Hạng Mục': 'Đã thu — Chuyển khoản VietQR (VNĐ)', 'Giá Trị': metrics.transferRevenue },
            { 'Hạng Mục': 'Số đơn Chuyển khoản', 'Giá Trị': metrics.transferCount },
            { 'Hạng Mục': 'Tổng Đã Thu (VNĐ)', 'Giá Trị': metrics.paidRevenue },
            { 'Hạng Mục': 'Chưa Thu / Công Nợ (VNĐ)', 'Giá Trị': metrics.unpaidRevenue },
            { 'Hạng Mục': 'Số đơn Công nợ', 'Giá Trị': metrics.unpaidCount }
          ];
          const wsOverview = XLSX.utils.json_to_sheet(overviewRows);
          wsOverview['!cols'] = [{ wch: 36 }, { wch: 28 }];
          XLSX.utils.book_append_sheet(wb, wsOverview, 'Tổng Quan');

          // Sheet 2: Chi Tiết Đơn Hàng (gồm tất cả dịch vụ linh hoạt & hình thức thanh toán)
          const orderRows = targetOrders.map(o => {
            const row = {
              'Mã Đơn': o.id || '',
              'Khách Hàng': o.customerName || '',
              'Số Điện Thoại': String(o.customerPhone || ''),
              'Quần Áo (tem)': (o.items && o.items['Quần áo']) || 0,
              'Quần Áo (kg)': Number(o.clothesKg) || 0
            };
            allSvcNames.forEach(svcName => {
              if (svcName === 'Quần áo') return;
              row[svcName] = (o.items && o.items[svcName]) || 0;
              if (isKgService(svcName, getServiceCatalog())) {
                row[`${svcName} (kg)`] = getOrderServiceWeight(o, svcName);
              }
            });
            row['Tổng SL'] = o.totalQty || 0;
            row['Ngày Nhận'] = formatDateTimeVN(o.receivedAt);
            row['Ngày Hẹn Trả'] = formatDueDateTimeVN(o);
            row['NV Tiếp Nhận'] = o.createdBy || SUPER_ADMIN_EMAIL;
            row['Trạng Thái'] = getOrderStatusLabelVN(o.status);
            row['Vị Trí Kệ'] = getOrderShelfLabel(o) || '';
            row['Số Tiền (VNĐ)'] = Number(o.amount) || 0;
            row['Thanh Toán'] = o.paid ? 'Đã thanh toán' : 'Chưa thanh toán';
            row['Hình Thức TT'] = o.paid ? getPaymentMethodLabel(normalizePaymentMethod(o.paymentMethod)) : 'Chưa thu';
            row['Số Ảnh'] = (Array.isArray(o.photos) ? o.photos.length : 0) + (Array.isArray(o.afterPhotos) ? o.afterPhotos.length : 0);
            row['Ghi Chú'] = o.note || '';
            return row;
          });
          const wsOrders = XLSX.utils.json_to_sheet(orderRows.length ? orderRows : [{ 'Thông báo': 'Chưa có đơn hàng' }]);
          XLSX.utils.book_append_sheet(wb, wsOrders, 'Đơn Hàng');

          // Sheet 3: Thống Kê Theo Ngày (Tiền mặt vs Chuyển khoản vs Chưa thu)
          const byDay = {};
          targetOrders.forEach(o => {
            const d = o.receivedAt ? getISODateOnly(o.receivedAt) : 'Khác';
            if (!byDay[d]) byDay[d] = { count: 0, qty: 0, total: 0, cash: 0, transfer: 0, unpaid: 0 };
            byDay[d].count += 1;
            byDay[d].qty += Number(o.totalQty) || 0;
            const amt = Number(o.amount) || 0;
            byDay[d].total += amt;
            if (o.paid) {
              if (normalizePaymentMethod(o.paymentMethod) === 'transfer') byDay[d].transfer += amt;
              else byDay[d].cash += amt;
            } else {
              byDay[d].unpaid += amt;
            }
          });
          const statRows = Object.keys(byDay).sort().reverse().map(d => ({
            'Ngày': d,
            'Số Đơn': byDay[d].count,
            'Tổng Số Món': byDay[d].qty,
            'Tổng Doanh Thu (VNĐ)': byDay[d].total,
            'Tiền Mặt (VNĐ)': byDay[d].cash,
            'Chuyển Khoản (VNĐ)': byDay[d].transfer,
            'Chưa Thu / Nợ (VNĐ)': byDay[d].unpaid
          }));
          const wsStats = XLSX.utils.json_to_sheet(statRows.length ? statRows : [{ 'Thông báo': 'Chưa có thống kê' }]);
          XLSX.utils.book_append_sheet(wb, wsStats, 'Thống Kê Ngày');

          // Sheet 4: Công Nợ Khách Hàng
          const debtRows = debtors.map((d, idx) => ({
            'STT': idx + 1,
            'Khách Hàng': d.name,
            'Số Điện Thoại': d.phone || '',
            'Số Đơn Nợ': d.unpaidCount,
            'Danh Sách Mã Đơn': (d.unpaidOrderIds || []).join(', '),
            'Ngày Hẹn Cũ Nhất': d.oldestDueDate ? formatDateVN(d.oldestDueDate) : '',
            'Tổng Công Nợ (VNĐ)': d.unpaidTotal
          }));
          const wsDebt = XLSX.utils.json_to_sheet(debtRows.length ? debtRows : [{ 'Thông báo': 'Không có công nợ chưa thu' }]);
          XLSX.utils.book_append_sheet(wb, wsDebt, 'Công Nợ');

          // Sheet 5: Lương Nhân Viên
          const wageRows = wageLogs.filter(w => (w.staffEmail || '').toLowerCase() !== SUPER_ADMIN_EMAIL).map(w => ({
            'Ngày': w.date || '',
            'Tên Nhân Viên': w.staffName || '',
            'Email Nhân Viên': w.staffEmail || '',
            'Loại Công Việc': getWageTypeLabelVN(w),
            'Mã Đơn': w.orderId || '',
            'Khách Hàng': w.customerName || '',
            'Có Chụp Hình': w.hasPhoto ? 'Có' : 'Không',
            'Thành Tiền (VNĐ)': Number(w.totalWage) || 0,
            'Ghi Chú': w.note || ''
          }));
          const wsWages = XLSX.utils.json_to_sheet(wageRows.length ? wageRows : [{ 'Thông báo': 'Chưa có bản ghi lương' }]);
          XLSX.utils.book_append_sheet(wb, wsWages, 'Lương Nhân Viên');

          XLSX.writeFile(wb, `BaoCao-GiatUi-NgocTri-${getTodayISO(0)}.xlsx`);
          showToast(`Đã xuất file Excel (.XLSX) gồm 5 bảng báo cáo (${periodLabel})!`, 'success');
        } catch (err) {
          console.error('exportFullExcelWorkbook error:', err);
          showToast('Lỗi xuất file Excel: ' + (err && err.message ? err.message : 'Không xác định'), 'error');
        }
      }

      async function exportFullSyncZipWithPhotos() {
        if (typeof JSZip === 'undefined') {
          showToast('Chưa tải được thư viện nén ZIP.', 'error');
          return;
        }
        try {
          const zip = new JSZip();
          const payload = {
            app: 'GiatUiPro',
            version: APP_VERSION,
            admin: SUPER_ADMIN_EMAIL,
            exportedAt: new Date().toISOString(),
            settings,
            staffAccounts: sanitizeStaffAccountsForCloud(staffAccounts),
            orders,
            wageLogs,
            deletedOrderIds,
            deletedWageIds,
            deletedAccountEmails
          };
          zip.file('database.json', JSON.stringify(payload, null, 2));

          // Đóng gói thêm thư mục hinh_anh/ chứa toàn bộ ảnh đã chụp để xem trực tiếp trên máy tính/điện thoại
          const imgFolder = zip.folder('hinh_anh');
          let photoCount = 0;
          orders.forEach(o => {
            const safeId = String(o.id || 'DON').replace(/[^a-zA-Z0-9_-]/g, '');
            if (Array.isArray(o.photos)) {
              o.photos.forEach((src, idx) => {
                if (typeof src === 'string' && src.startsWith('data:image/')) {
                  const m = src.match(/^data:image\/([a-zA-Z0-9]+);base64,(.+)$/);
                  if (m) {
                    const ext = m[1] === 'png' ? 'png' : 'jpg';
                    imgFolder.file(`${safeId}_nhan_${idx + 1}.${ext}`, m[2], { base64: true });
                    photoCount++;
                  }
                }
              });
            }
            if (Array.isArray(o.afterPhotos)) {
              o.afterPhotos.forEach((src, idx) => {
                if (typeof src === 'string' && src.startsWith('data:image/')) {
                  const m = src.match(/^data:image\/([a-zA-Z0-9]+);base64,(.+)$/);
                  if (m) {
                    const ext = m[1] === 'png' ? 'png' : 'jpg';
                    imgFolder.file(`${safeId}_saugiat_${idx + 1}.${ext}`, m[2], { base64: true });
                    photoCount++;
                  }
                }
              });
            }
          });

          const blob = await zip.generateAsync({ type: 'blob' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `DongBo-GiatUi-NgocTri-${getTodayISO(0)}.zip`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 10000);
          showToast(`Đã xuất gói đồng bộ .ZIP (${orders.length} đơn & ${photoCount} ảnh chụp)!`, 'success');
        } catch (err) {
          showToast('Lỗi tạo gói đồng bộ ZIP: ' + err.message, 'error');
        }
      }

      async function importAndMergeSyncPackage(file) {
        if (!file) return;
        try {
          let jsonText = '';
          if (file.name.toLowerCase().endsWith('.zip')) {
            if (typeof JSZip === 'undefined') { showToast('Chưa tải được thư viện giải nén ZIP.', 'error'); return; }
            const zip = await JSZip.loadAsync(file);
            const dbEntry = zip.file('database.json') || Object.values(zip.files).find(f => !f.dir && f.name.toLowerCase().endsWith('.json'));
            if (!dbEntry) { showToast('Không tìm thấy file database.json trong gói ZIP!', 'error'); return; }
            jsonText = await dbEntry.async('string');
          } else {
            jsonText = await file.text();
          }
          let data = null;
          try {
            data = JSON.parse(jsonText);
          } catch (parseErr) {
            showToast('File sao lưu bị lỗi cú pháp JSON (hỏng dữ liệu): ' + (parseErr.message || ''), 'error');
            return;
          }
          if (!data || (!Array.isArray(data.orders) && !data.settings)) {
            showToast('File đồng bộ không đúng định dạng!', 'error');
            return;
          }
          if (Array.isArray(data.orders)) {
            orders = mergeOrdersList(orders, data.orders, data.deletedOrderIds || {});
            safeSetStorage(STORAGE_KEY_ORDERS, orders);
          }
          if (Array.isArray(data.wageLogs) || (data.deletedWageIds && typeof data.deletedWageIds === 'object')) {
            wageLogs = mergeWageLogsList(wageLogs, data.wageLogs || [], data.deletedWageIds || {});
            safeSetStorage(STORAGE_KEY_WAGES, wageLogs);
          }
          if (data.deletedAccountEmails && typeof data.deletedAccountEmails === 'object') {
            deletedAccountEmails = pruneOldDeletedIds({ ...(deletedAccountEmails || {}), ...data.deletedAccountEmails });
            safeSetStorage(STORAGE_KEY_DELETED_ACCOUNTS, deletedAccountEmails);
          }
          if (Array.isArray(data.staffAccounts) && data.staffAccounts.length) {
            const accMap = new Map(staffAccounts.map(a => [a.email.toLowerCase(), a]));
            data.staffAccounts.forEach(a => { if (a && a.email) accMap.set(a.email.toLowerCase(), normalizeStaffAccountSecurity({ ...a, role: 'receive_only' })); });
            staffAccounts = Array.from(accMap.values()).filter(a => {
              const k = (a.email || '').toLowerCase();
              const delTs = deletedAccountEmails[k];
              const accTs = Date.parse(a.updatedAt || a.createdAt || 0) || 0;
              return !delTs || accTs > delTs;
            }).map(normalizeStaffAccountSecurity);
            safeSetStorage(STORAGE_KEY_ACCOUNTS, staffAccounts);
          }
          if (data.settings) {
            const localTs = Date.parse(settings._updatedAt || 0) || 0;
            const inTs = Date.parse(data.settings._updatedAt || 0) || 0;
            if (inTs >= localTs || !isCustomizedShopSettings(settings)) {
              const mergedPrices = { ...DEFAULT_SETTINGS.prices, ...(settings.prices || {}), ...(data.settings.prices || {}) };
              const mergedCatalog = normalizeServiceCatalog(data.settings.serviceCatalog || settings.serviceCatalog, mergedPrices);
              settings = {
                ...DEFAULT_SETTINGS,
                ...settings,
                ...data.settings,
                adminEmail: SUPER_ADMIN_EMAIL,
                orderIdFormat: { ...DEFAULT_SETTINGS.orderIdFormat, ...(settings.orderIdFormat || {}), ...(data.settings.orderIdFormat || {}) },
                labelTemplates: { ...DEFAULT_SETTINGS.labelTemplates, ...(settings.labelTemplates || {}), ...(data.settings.labelTemplates || {}) },
                prices: { ...mergedPrices, ...buildPricesMapFromCatalog(mergedCatalog) },
                wageRates: { ...DEFAULT_SETTINGS.wageRates, ...(settings.wageRates || {}), ...(data.settings.wageRates || {}) },
                features: { ...DEFAULT_SETTINGS.features, ...(settings.features || {}), ...(data.settings.features || {}) },
                warehouseShelves: Array.isArray(data.settings.warehouseShelves) && data.settings.warehouseShelves.length ? data.settings.warehouseShelves : getWarehouseShelves(),
                photoStorage: normalizePhotoStorageConfig(data.settings.photoStorage || settings.photoStorage),
                serviceCatalog: mergedCatalog
              };
              saveSettingsSafe(false);
            }
          }
          await flushAllDataToVaultIDB();
          maybeAutoSyncDrive();
          applyShopBranding();
          applyFeatureFlags();
          updateActiveBadges();
          populateCustomerDatalist();
          renderSettingsTab();
          renderAdminDatabaseTab();
          showToast(`Đã nạp & gộp thành công (${orders.length} đơn hàng kèm ảnh chụp)!`, 'success');
        } catch (err) {
          showToast('Lỗi đọc gói đồng bộ: ' + err.message, 'error');
        }
      }

      function exportOrdersCSV() {
        const csv = buildOrdersCSVString();
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `doanh-thu-giat-ui-${getTodayISO(0)}.csv`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 10000);
        showToast('Đã xuất file Excel/CSV toàn bộ đơn hàng!', 'success');
      }

      function renderServiceCatalogEditor() {
        const wrap = document.getElementById('service-catalog-editor-list');
        if (!wrap) return;
        const catalog = getServiceCatalog();
        wrap.innerHTML = catalog.map((svc, idx) => {
          const palette = SERVICE_COLOR_CLASSES[svc.color] || SERVICE_COLOR_CLASSES.sky;
          const isBuiltIn = Boolean(svc.builtIn);
          return `
            <div class="svc-editor-row p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-wrap sm:flex-nowrap items-center gap-2" data-svc-idx="${idx}">
              <div class="w-8 h-8 rounded-lg ${palette.iconBg} flex items-center justify-center shrink-0">
                <i data-lucide="${escapeHtml(svc.icon || 'sparkles')}" class="w-4 h-4"></i>
              </div>
              <input type="text" value="${escapeHtml(svc.name)}" ${isBuiltIn ? 'readonly' : ''}
                class="svc-ed-name flex-1 min-w-[110px] h-9 px-2.5 rounded-lg border ${isBuiltIn ? 'border-transparent bg-transparent font-extrabold text-slate-900' : 'border-slate-300 bg-white font-bold text-slate-900'} text-xs outline-none" />
              <div class="flex items-center gap-1.5">
                <input type="number" min="0" step="1000" value="${Number(svc.price) || 0}"
                  class="svc-ed-price w-24 h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-right font-extrabold text-xs text-slate-900 outline-none focus:border-sky-500" />
                <select class="svc-ed-mode h-9 px-2 rounded-lg border border-slate-300 bg-white text-[11px] font-bold outline-none" ${svc.name === 'Quần áo' ? 'disabled' : ''}>
                  <option value="qty" ${svc.pricingMode !== 'kg' ? 'selected' : ''}>/ món</option>
                  <option value="kg" ${svc.pricingMode === 'kg' ? 'selected' : ''}>/ kg</option>
                </select>
                <input type="text" value="${escapeHtml(svc.unit || 'món')}" ${svc.pricingMode === 'kg' ? 'readonly' : ''}
                  class="svc-ed-unit w-14 h-9 px-1.5 rounded-lg border border-slate-200 bg-white text-center text-[11px] font-bold text-slate-700 outline-none" />
                ${!isBuiltIn ? `
                  <button type="button" data-del-svc-idx="${idx}" title="Xóa dịch vụ" class="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 shrink-0">
                    <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                  </button>
                ` : '<span class="px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-600 text-[10px] font-bold shrink-0">Mặc định</span>'}
              </div>
            </div>
          `;
        }).join('');

        const presetsWrap = document.getElementById('service-preset-chips');
        if (presetsWrap) {
          const existingNames = new Set(catalog.map(s => s.name.toLowerCase()));
          const avail = SERVICE_PRESET_SUGGESTIONS.filter(p => !existingNames.has(p.name.toLowerCase()));
          presetsWrap.innerHTML = `<span class="text-[10px] font-bold text-slate-500">Gợi ý nhanh:</span>` + (
            avail.length
              ? avail.map((p, i) => `<button type="button" data-preset-svc="${escapeHtml(p.name)}" class="px-2 py-0.5 rounded-lg bg-white hover:bg-sky-100 border border-sky-200 text-sky-800 text-[11px] font-bold transition-all">+ ${escapeHtml(p.name)} (${Math.round(p.price / 1000)}k/${escapeHtml(p.unit)})</button>`).join('')
              : `<span class="text-[10px] text-emerald-700 font-bold">Đã thêm đầy đủ các dịch vụ gợi ý!</span>`
          );
        }
        safeLucideIcons();
      }

      function renderPhotoCloudSettingsUI() {
        const cfg = normalizePhotoStorageConfig(settings && settings.photoStorage);
        const modeEl = document.getElementById('photo-cloud-mode');
        const epEl = document.getElementById('photo-cloud-endpoint');
        const tokEl = document.getElementById('photo-cloud-token');
        const cnEl = document.getElementById('photo-cloud-name');
        const prEl = document.getElementById('photo-cloud-preset');
        const pill = document.getElementById('photo-cloud-status-pill');
        const r2Box = document.getElementById('photo-cloud-r2-fields');
        const cldBox = document.getElementById('photo-cloud-cloudinary-fields');

        if (modeEl) modeEl.value = cfg.mode;
        if (epEl) epEl.value = cfg.endpointUrl || '';
        if (tokEl) tokEl.value = getPhotoSecretToken();
        if (cnEl) cnEl.value = cfg.cloudName || '';
        if (prEl) prEl.value = cfg.uploadPreset || '';

        const activeMode = modeEl ? modeEl.value : cfg.mode;
        if (r2Box) r2Box.classList.toggle('hidden', activeMode !== 'r2_worker' && activeMode !== 'custom');
        if (cldBox) cldBox.classList.toggle('hidden', activeMode !== 'cloudinary');

        if (pill) {
          const configured = isCloudPhotoConfigured(cfg);
          if (configured) {
            pill.textContent = cfg.mode === 'cloudinary' ? 'Cloudinary bật' : 'Cloud R2 bật';
            pill.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700';
          } else {
            pill.textContent = 'Cục bộ';
            pill.className = 'px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600';
          }
        }
      }

      function renderSettingsTab() {
        const lockEl = document.getElementById('admin-lock-screen');
        const dashEl = document.getElementById('admin-dashboard-content');

        if (!isSuperAdmin()) {
          lockEl.classList.remove('hidden');
          dashEl.classList.add('hidden');
          applyRolePermissionsUI();
          return;
        }

        lockEl.classList.add('hidden');
        dashEl.classList.remove('hidden');

        document.getElementById('admin-active-email').textContent = SUPER_ADMIN_EMAIL;
        document.getElementById('admin-avatar-circle').textContent = 'D';

        const f = settings.features || DEFAULT_SETTINGS.features;
        const p = settings.prices || DEFAULT_SETTINGS.prices;
        document.getElementById('feat-auto-price').checked = Boolean(f.autoPrice);
        document.getElementById('feat-enable-photos').checked = Boolean(f.enablePhotos);
        document.getElementById('feat-quick-contact').checked = Boolean(f.quickContact);
        document.getElementById('feat-admin-only-delete').checked = Boolean(f.adminOnlyDelete);

        document.getElementById('price-quanao').value = p['Quần áo'] || 0;
        document.getElementById('price-men').value = p['Mền'] || 0;
        document.getElementById('price-gagoi').value = p['Ga gối'] || 0;
        document.getElementById('price-mung').value = p['Mùng'] || 0;
        renderServiceCatalogEditor();
        renderPhotoCloudSettingsUI();

        document.getElementById('set-shop-name').value = settings.shopName || '';
        document.getElementById('set-shop-phone').value = settings.shopPhone || '';
        document.getElementById('set-shop-address').value = settings.shopAddress || '';
        document.getElementById('set-bank-id').value = settings.bankId || 'MB';
        document.getElementById('set-bank-acc').value = settings.bankAcc || '';
        document.getElementById('set-bank-owner').value = settings.bankOwner || '';
        document.getElementById('set-admin-email').value = SUPER_ADMIN_EMAIL;
        const oidCfg = getOrderIdFormatConfig();
        const oidPrefEl = document.getElementById('set-oid-prefix');
        const oidDateEl = document.getElementById('set-oid-date');
        const oidSepEl = document.getElementById('set-oid-sep');
        const oidDigEl = document.getElementById('set-oid-digits');
        const oidResetEl = document.getElementById('set-oid-reset-daily');
        if (oidPrefEl) oidPrefEl.value = oidCfg.prefix;
        if (oidDateEl) oidDateEl.value = oidCfg.datePart;
        if (oidSepEl) oidSepEl.value = oidCfg.separator;
        if (oidDigEl) oidDigEl.value = String(oidCfg.seqDigits);
        if (oidResetEl) oidResetEl.checked = oidCfg.resetDaily;
        const oidPrevEl = document.getElementById('order-id-format-preview');
        if (oidPrevEl) oidPrevEl.textContent = generateOrderId(oidCfg);

        const tplLoad = getLabelTemplateConfig();
        document.getElementById('set-tpl-width').value = tplLoad.widthMm;
        document.getElementById('set-tpl-height').value = tplLoad.heightMm;
        document.getElementById('set-tpl-theme').value = tplLoad.theme;
        document.getElementById('set-tpl-font-scale').value = String(tplLoad.fontScale);
        document.getElementById('set-tpl-show-border').checked = tplLoad.showBorder;
        document.getElementById('set-tpl-shop-title').value = tplLoad.shopTitle;
        document.getElementById('set-tpl-cust-title').value = tplLoad.custTitle;
        document.getElementById('set-tpl-cust-footer').value = tplLoad.custFooter;
        document.getElementById('set-tpl-show-addr').checked = tplLoad.showAddress;
        const calModeEl = document.getElementById('set-tpl-calendar-mode');
        if (calModeEl) calModeEl.value = tplLoad.calendarMode || (tplLoad.lunarAlways ? 'both' : 'solar');
        const _setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = String(v); };
        const _setChk = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(v); };
        _setVal('set-tpl-name-scale', tplLoad.nameSizeScale);
        _setVal('set-tpl-qty-scale', tplLoad.qtySizeScale);
        _setVal('set-tpl-meta-scale', tplLoad.metaSizeScale);
        _setVal('set-tpl-qr-scale', tplLoad.qrSizeScale);
        _setVal('set-tpl-name-weight', tplLoad.nameWeight);
        _setVal('set-tpl-qty-weight', tplLoad.qtyWeight);
        _setVal('set-tpl-meta-weight', tplLoad.metaWeight);
        _setVal('set-tpl-item-style', tplLoad.itemBadgeStyle);
        _setChk('set-tpl-name-upper', tplLoad.nameUppercase);
        _setChk('set-tpl-show-phone', tplLoad.showPhone);
        _setChk('set-tpl-show-item', tplLoad.showItem);
        _setChk('set-tpl-show-qty', tplLoad.showQty);
        _setChk('set-tpl-show-due', tplLoad.showDue);
        _setChk('set-tpl-show-recv', tplLoad.showReceived);
        _setChk('set-tpl-show-order-id', tplLoad.showOrderId);
        _setChk('set-tpl-show-divider', tplLoad.showDivider);
        _setChk('set-tpl-show-staple', tplLoad.showStapleZone);
        _setVal('set-tpl-staple-pos', tplLoad.staplePosition);
        _setVal('set-tpl-staple-ox', tplLoad.stapleOffsetX);
        _setVal('set-tpl-staple-oy', tplLoad.stapleOffsetY);
        _setChk('set-tpl-full-show-phone', tplLoad.fullShowPhone);
        _setChk('set-tpl-full-show-items', tplLoad.fullShowItems);
        _setChk('set-tpl-full-show-due', tplLoad.fullShowDue);
        _setChk('set-tpl-full-show-received', tplLoad.fullShowReceived);
        _setChk('set-tpl-full-show-divider', tplLoad.fullShowDivider);
        _setChk('set-tpl-full-show-footer', tplLoad.fullShowFooter);
        _setVal('set-tpl-qr-pos', tplLoad.qrPosition);
        _setVal('set-tpl-info-align', tplLoad.infoAlign);
        _setVal('set-tpl-info-valign', tplLoad.infoValign);
        _setVal('set-tpl-qr-ox', tplLoad.qrOffsetX);
        _setVal('set-tpl-qr-oy', tplLoad.qrOffsetY);
        _setVal('set-tpl-info-ox', tplLoad.infoOffsetX);
        _setVal('set-tpl-info-oy', tplLoad.infoOffsetY);
        renderLabelFieldOrderControls();
        renderAdminLabelLivePreview();
        const btDensEl = document.getElementById('set-bt-density');
        const btGapEl = document.getElementById('set-bt-gap');
        if (btDensEl) btDensEl.value = String(tplLoad.btDensity || 10);
        if (btGapEl) btGapEl.value = String(tplLoad.btGapMm !== undefined ? tplLoad.btGapMm : 2);
        document.getElementById('set-sms-template').value = settings.smsTemplate || DEFAULT_SETTINGS.smsTemplate;

        const originEl = document.getElementById('oauth-origin-url');
        if (originEl && window.location && /^https?:$/i.test(window.location.protocol)) {
          originEl.textContent = window.location.origin;
        }
        const cidInp = document.getElementById('drive-client-id-input');
        if (cidInp) cidInp.value = settings.googleClientId || '';
        const oauthPill = document.getElementById('oauth-config-status-pill');
        if (oauthPill) {
          const hasCid = Boolean((settings.googleClientId || '').trim());
          oauthPill.textContent = hasCid ? 'Đã bật OAuth' : 'Chưa gắn Client ID';
          oauthPill.className = hasCid
            ? 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700'
            : 'px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800';
        }

        document.getElementById('storage-order-count').textContent = orders.length;
        try {
          const bytes = (localStorage.getItem(STORAGE_KEY_ORDERS) || '').length +
                        (localStorage.getItem(STORAGE_KEY_SETTINGS) || '').length +
                        (localStorage.getItem(STORAGE_KEY_ACCOUNTS) || '').length;
          document.getElementById('storage-size-kb').textContent = (bytes / 1024).toFixed(1) + ' KB';
        } catch (e) {
          document.getElementById('storage-size-kb').textContent = 'N/A';
        }

        refreshOtaStatusUI();
        switchAdminSubTab(currentAdminSubTab);
        safeLucideIcons();
      }

      function applyShopBranding() {
        document.getElementById('header-shop-name').textContent = settings.shopName || 'Giặt Ủi Pro';
        document.getElementById('app-version-badge').textContent = APP_VERSION;
      }

      // ============================================================
      // 13B. STAFF WAGE TRACKING & ADMIN PAYROLL MANAGEMENT (v5.0.0)
      // ============================================================
      function getWageRates() {
        const wr = (settings && settings.wageRates) || DEFAULT_SETTINGS.wageRates;
        return {
          receiveOrder: Math.max(0, Number(wr.receiveOrder) || 0),
          receiveWithPhoto: Math.max(0, Number(wr.receiveWithPhoto) || 0),
          foldClothes: Math.max(0, Number(wr.foldClothes) || 0)
        };
      }

      function getCurrentStaffIdentity() {
        const email = (currentSession && currentSession.email) ? currentSession.email.toLowerCase() : SUPER_ADMIN_EMAIL;
        const name = (currentSession && currentSession.name) ? currentSession.name : (email === SUPER_ADMIN_EMAIL ? 'Admin Chính' : email.split('@')[0]);
        return { email, name };
      }

      function recordReceiveOrderWage(order) {
        const staff = getCurrentStaffIdentity();
        if (staff.email === SUPER_ADMIN_EMAIL) return;
        const wr = getWageRates();
        const hasPhoto = Array.isArray(order.photos) && order.photos.length > 0;
        const unitWage = wr.receiveOrder;
        const photoBonus = hasPhoto ? wr.receiveWithPhoto : 0;
        const entry = {
          id: 'WG-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5).toUpperCase(),
          date: getISODateOnly(order.receivedAt),
          createdAt: order.receivedAt || new Date().toISOString(),
          staffEmail: staff.email,
          staffName: staff.name,
          taskType: 'receive_order',
          orderId: order.id,
          customerName: order.customerName,
          hasPhoto,
          qty: 1,
          unitWage,
          photoBonus,
          totalWage: unitWage + photoBonus,
          note: hasPhoto ? `Nhận đơn có ${order.photos.length} ảnh đồ` : 'Nhận đơn (không chụp hình)'
        };
        wageLogs.unshift(entry);
        safeSetStorage(STORAGE_KEY_WAGES, wageLogs);
      }

      function recordFoldClothesWage(orderId, qty, note) {
        const staff = getCurrentStaffIdentity();
        if (staff.email === SUPER_ADMIN_EMAIL) return null;
        const wr = getWageRates();
        const cleanQty = Math.max(1, parseInt(qty, 10) || 1);
        const ord = orderId ? orders.find(o => o.id === orderId) : null;
        const nowIso = new Date().toISOString();
        const entry = {
          id: 'WG-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5).toUpperCase(),
          date: getTodayISO(0),
          createdAt: nowIso,
          staffEmail: staff.email,
          staffName: staff.name,
          taskType: 'fold_clothes',
          orderId: ord ? ord.id : '',
          customerName: ord ? ord.customerName : '',
          hasPhoto: false,
          qty: cleanQty,
          unitWage: wr.foldClothes,
          photoBonus: 0,
          totalWage: cleanQty * wr.foldClothes,
          note: note || (ord ? `Xếp đồ đơn ${ord.id}` : 'Xếp đồ')
        };
        wageLogs.unshift(entry);
        safeSetStorage(STORAGE_KEY_WAGES, wageLogs);
        maybeAutoSyncDrive();
        return entry;
      }

      function filterWageLogsByRange(list, rangeMode, customDate) {
        const today = getTodayISO(0);
        const monthPrefix = today.slice(0, 7);
        const sevenDaysAgo = getTodayISO(-6);
        return list.filter(w => {
          const d = w.date || getISODateOnly(w.createdAt);
          if (rangeMode === 'today') return d === today;
          if (rangeMode === '7days') return d >= sevenDaysAgo && d <= today;
          if (rangeMode === 'month') return d.startsWith(monthPrefix);
          if (rangeMode === 'custom') return !customDate || d === customDate;
          return true;
        });
      }

      function getWageTaskBadgeHtml(w) {
        if (w.taskType === 'manual_bonus') {
          return `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">Admin thưởng / Cộng lương</span>`;
        }
        if (w.taskType === 'manual_shift') {
          return `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-teal-100 text-teal-800">Lương ca / Công thêm</span>`;
        }
        if (w.taskType === 'manual_deduct') {
          return `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-100 text-rose-800">Khấu trừ / Ứng lương</span>`;
        }
        if (w.taskType === 'fold_clothes') {
          return `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-indigo-100 text-indigo-800">Xếp đồ ×${w.qty || 1}</span>`;
        }
        if (w.hasPhoto) {
          return `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-sky-100 text-sky-800">Nhận khách • Có chụp hình</span>`;
        }
        return `<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-800">Nhận khách • Không ảnh</span>`;
      }

      function renderMyWagesTab() {
        const staff = getCurrentStaffIdentity();
        const wr = getWageRates();
        const titleEl = document.getElementById('my-wage-staff-title');
        const rateEl = document.getElementById('my-wage-rate-summary');
        const foldBtnTxt = document.getElementById('btn-fold-submit-text');
        if (titleEl) titleEl.textContent = `${staff.name} (${staff.email})`;
        if (rateEl) {
          rateEl.textContent = `Đơn giá: Nhận khách ${formatVND(wr.receiveOrder)} • Có chụp hình +${formatVND(wr.receiveWithPhoto)} • Xếp đồ ${formatVND(wr.foldClothes)}/lượt`;
        }
        if (foldBtnTxt) foldBtnTxt.textContent = `Ghi nhận công Xếp đồ (+${formatVND(wr.foldClothes)}/lượt)`;

        // Populate fold order dropdown with recent 30 orders
        const foldSel = document.getElementById('fold-order-select');
        if (foldSel) {
          const curVal = foldSel.value;
          foldSel.innerHTML = `<option value="">-- Không gắn mã đơn --</option>` +
            orders.slice(0, 30).map(o => `<option value="${o.id}">${o.id} - ${escapeHtml(o.customerName)} (${o.totalQty} món)</option>`).join('');
          if (curVal) foldSel.value = curVal;
        }

        const mine = wageLogs.filter(w => (w.staffEmail || '').toLowerCase() === staff.email);
        const todayLogs = filterWageLogsByRange(mine, 'today', '');
        const monthLogs = filterWageLogsByRange(mine, 'month', '');
        const sumWage = arr => arr.reduce((s, x) => s + (Number(x.totalWage) || 0), 0);

        document.getElementById('my-wage-today').textContent = formatVND(sumWage(todayLogs));
        document.getElementById('my-wage-today-sub').textContent = `${todayLogs.length} công việc hôm nay`;
        document.getElementById('my-wage-month').textContent = formatVND(sumWage(monthLogs));
        document.getElementById('my-wage-month-sub').textContent = `${monthLogs.length} công việc trong tháng`;

        const rangeVal = document.getElementById('my-wage-range').value || 'month';
        const customDate = document.getElementById('my-wage-date-pick').value || '';
        const taskFilter = document.getElementById('my-wage-task-filter').value || 'all';
        document.getElementById('my-wage-date-pick').classList.toggle('hidden', rangeVal !== 'custom');

        let filtered = filterWageLogsByRange(mine, rangeVal, customDate);
        if (taskFilter === 'receive_photo') filtered = filtered.filter(w => w.taskType === 'receive_order' && w.hasPhoto);
        else if (taskFilter === 'receive_nophoto') filtered = filtered.filter(w => w.taskType === 'receive_order' && !w.hasPhoto);
        else if (taskFilter === 'fold_clothes') filtered = filtered.filter(w => w.taskType === 'fold_clothes');

        document.getElementById('my-wage-filtered').textContent = formatVND(sumWage(filtered));
        document.getElementById('my-wage-filtered-sub').textContent = `${filtered.length} công việc phù hợp bộ lọc`;

        // Daily summary table
        const byDay = {};
        filtered.forEach(w => {
          const d = w.date || getISODateOnly(w.createdAt);
          if (!byDay[d]) byDay[d] = { noPhoto: 0, photo: 0, fold: 0, total: 0 };
          if (w.taskType === 'fold_clothes') byDay[d].fold += (Number(w.qty) || 1);
          else if (w.taskType === 'receive_order' && w.hasPhoto) byDay[d].photo += 1;
          else if (w.taskType === 'receive_order') byDay[d].noPhoto += 1;
          byDay[d].total += (Number(w.totalWage) || 0);
        });
        const days = Object.keys(byDay).sort().reverse();
        const dailyTbody = document.getElementById('my-wage-daily-tbody');
        dailyTbody.innerHTML = days.length
          ? days.map(d => `
              <tr class="hover:bg-slate-50">
                <td class="px-2.5 py-2 font-bold text-slate-800">${formatDateVN(d)}</td>
                <td class="px-2 py-2 text-center font-semibold text-amber-700">${byDay[d].noPhoto}</td>
                <td class="px-2 py-2 text-center font-semibold text-sky-700">${byDay[d].photo}</td>
                <td class="px-2 py-2 text-center font-semibold text-indigo-700">${byDay[d].fold}</td>
                <td class="px-2.5 py-2 text-right font-extrabold text-emerald-700">${formatVND(byDay[d].total)}</td>
              </tr>`).join('')
          : `<tr><td colspan="5" class="px-3 py-6 text-center text-slate-400">Chưa có dữ liệu lương trong khoảng thời gian này.</td></tr>`;

        // Detailed task list hidden for User (Admin only)
        const detailEl = document.getElementById('my-wage-detail-list');
        if (detailEl) detailEl.innerHTML = '';
        safeLucideIcons();
      }

      let adminSelectedWageStaffEmail = null;

      function renderAdminWagesTab() {
        const wr = getWageRates();
        document.getElementById('wage-rate-receive').value = wr.receiveOrder;
        document.getElementById('wage-rate-photo').value = wr.receiveWithPhoto;
        document.getElementById('wage-rate-fold').value = wr.foldClothes;

        // Populate staff filter dropdown
        const staffSel = document.getElementById('admin-wage-staff-filter');
        const curStaff = staffSel.value || 'all';
        const knownEmails = new Map();
        staffAccounts.forEach(a => {
          const em = (a.email || '').toLowerCase();
          if (em && em !== SUPER_ADMIN_EMAIL) knownEmails.set(em, a.name || em);
        });
        wageLogs.forEach(w => {
          const em = (w.staffEmail || '').toLowerCase();
          if (em && em !== SUPER_ADMIN_EMAIL) knownEmails.set(em, w.staffName || em);
        });
        staffSel.innerHTML = `<option value="all">Tất cả nhân viên</option>` +
          Array.from(knownEmails.entries()).map(([em, nm]) => `<option value="${escapeHtml(em)}">${escapeHtml(nm)} (${escapeHtml(em)})</option>`).join('');
        staffSel.value = knownEmails.has(curStaff) ? curStaff : 'all';

        // Populate Admin Add Wage staff dropdown & default date
        const addStaffSel = document.getElementById('admin-add-wage-staff');
        if (addStaffSel) {
          const prevAdd = addStaffSel.value;
          addStaffSel.innerHTML = knownEmails.size
            ? Array.from(knownEmails.entries()).map(([em, nm]) => `<option value="${escapeHtml(em)}">${escapeHtml(nm)} (${escapeHtml(em)})</option>`).join('')
            : `<option value="">-- Chưa có tài khoản nhân viên --</option>`;
          if (prevAdd && knownEmails.has(prevAdd)) addStaffSel.value = prevAdd;
        }
        const addDateInp = document.getElementById('admin-add-wage-date');
        if (addDateInp && !addDateInp.value) addDateInp.value = getTodayISO(0);

        const rangeVal = document.getElementById('admin-wage-range-filter').value || 'month';
        const customDate = document.getElementById('admin-wage-date-pick').value || '';
        document.getElementById('admin-wage-date-pick').classList.toggle('hidden', rangeVal !== 'custom');

        const staffOnlyLogs = wageLogs.filter(w => (w.staffEmail || '').toLowerCase() !== SUPER_ADMIN_EMAIL);
        let filtered = filterWageLogsByRange(staffOnlyLogs, rangeVal, customDate);
        if (staffSel.value !== 'all') {
          filtered = filtered.filter(w => (w.staffEmail || '').toLowerCase() === staffSel.value);
        }

        const totalAll = filtered.reduce((s, x) => s + (Number(x.totalWage) || 0), 0);
        document.getElementById('admin-wage-total-pill').textContent = `Tổng: ${formatVND(totalAll)} (${filtered.length} việc)`;

        // Per-staff total wage list (click row to reveal detail)
        const byStaff = {};
        filtered.forEach(w => {
          const em = (w.staffEmail || 'unknown').toLowerCase();
          if (!byStaff[em]) byStaff[em] = { name: w.staffName || em, email: em, count: 0, total: 0 };
          byStaff[em].count += 1;
          byStaff[em].total += (Number(w.totalWage) || 0);
        });
        const staffRows = Object.values(byStaff).sort((a, b) => b.total - a.total);
        document.getElementById('admin-wage-summary-tbody').innerHTML = staffRows.length
          ? staffRows.map(r => {
              const isSel = adminSelectedWageStaffEmail === r.email;
              return `
              <tr data-admin-wage-staff="${escapeHtml(r.email)}" class="cursor-pointer transition-all ${isSel ? 'bg-indigo-50/90' : 'hover:bg-slate-50'}">
                <td class="px-3 py-3">
                  <p class="font-extrabold text-slate-900 text-sm">${escapeHtml(r.name)}</p>
                  <p class="text-[10px] font-mono text-slate-400">${escapeHtml(r.email)}</p>
                </td>
                <td class="px-3 py-3 text-center font-bold text-slate-700">${r.count}</td>
                <td class="px-3 py-3 text-right">
                  <span class="font-extrabold text-emerald-700 text-sm">${formatVND(r.total)}</span>
                  <span class="ml-1.5 inline-block text-[10px] font-bold text-indigo-600">${isSel ? '▲' : '▼'}</span>
                </td>
              </tr>`;
            }).join('')
          : `<tr><td colspan="3" class="px-3 py-6 text-center text-slate-400">Chưa có dữ liệu lương.</td></tr>`;

        // Detailed audit logs panel: ONLY visible when Admin clicks a staff member
        const detailPanel = document.getElementById('admin-wage-detail-panel');
        const detailTitle = document.getElementById('admin-wage-detail-title');
        if (detailPanel) {
          if (adminSelectedWageStaffEmail && byStaff[adminSelectedWageStaffEmail]) {
            const staffInfo = byStaff[adminSelectedWageStaffEmail];
            const staffLogs = filtered.filter(w => (w.staffEmail || '').toLowerCase() === adminSelectedWageStaffEmail);
            detailPanel.classList.remove('hidden');
            if (detailTitle) {
              detailTitle.innerHTML = `<i data-lucide="clipboard-list" class="w-5 h-5 text-indigo-600"></i><span>Chi tiết: ${escapeHtml(staffInfo.name)} (${formatVND(staffInfo.total)})</span>`;
            }
            document.getElementById('admin-wage-logs-tbody').innerHTML = staffLogs.length
              ? staffLogs.map(w => `
                  <tr class="hover:bg-slate-50">
                    <td class="px-3 py-2 font-mono text-[11px] text-slate-600 whitespace-nowrap">${formatShortTimeVN(w.createdAt)}</td>
                    <td class="px-3 py-2 whitespace-nowrap">${getWageTaskBadgeHtml(w)}</td>
                    <td class="px-3 py-2 text-slate-600 max-w-[200px] truncate">${w.orderId ? `<strong>${escapeHtml(w.orderId)}</strong> ` : ''}${escapeHtml(w.note || '')}</td>
                    <td class="px-3 py-2 text-right font-extrabold text-emerald-700 whitespace-nowrap">${formatVND(w.totalWage)}</td>
                    <td class="px-2 py-2 text-right">
                      <button type="button" data-del-wage="${w.id}" class="p-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600" title="Xóa">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
                      </button>
                    </td>
                  </tr>`).join('')
              : `<tr><td colspan="5" class="px-3 py-6 text-center text-slate-400">Chưa có bản ghi nào.</td></tr>`;
          } else {
            detailPanel.classList.add('hidden');
          }
        }
        safeLucideIcons();
      }

      function exportWagesCSV() {
        const header = ['MaBanGhi', 'Ngay', 'Gio', 'EmailNV', 'TenNV', 'LoaiCongViec', 'MaDon', 'KhachHang', 'CoChupHinh', 'SoLuong', 'DonGia', 'ThuongAnh', 'ThanhTien', 'GhiChu'];
        const rows = wageLogs.filter(w => (w.staffEmail || '').toLowerCase() !== SUPER_ADMIN_EMAIL).map(w => {
          const dObj = w.createdAt ? new Date(w.createdAt) : null;
          const localTime = (dObj && !isNaN(dObj.getTime()))
            ? `${String(dObj.getHours()).padStart(2, '0')}:${String(dObj.getMinutes()).padStart(2, '0')}`
            : '';
          return [
            w.id, w.date || '', localTime, w.staffEmail || '', w.staffName || '',
            getWageTypeLabelVN(w),
            w.orderId || '', w.customerName || '', w.hasPhoto ? 'Có' : 'Không',
            w.qty || 1, w.unitWage || 0, w.photoBonus || 0, w.totalWage || 0, (w.note || '').replace(/,/g, ';')
          ];
        });
        const csv = '\uFEFF' + [header.join(','), ...rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = `bang-luong-nhan-vien-${getTodayISO(0)}.csv`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 10000);
        showToast('Đã xuất bảng lương nhân viên (.CSV)!', 'success');
      }

      // ============================================================
      // 14. QR SCANNER
      // ============================================================
      let scannerLookupMode = 'deliver';

      function openScannerModal(modeOrEvent) {
        const mode = (typeof modeOrEvent === 'string') ? modeOrEvent : (canDeliver() ? 'deliver' : 'warehouse');
        scannerLookupMode = mode;
        document.getElementById('modal-scanner').classList.remove('hidden');
        document.getElementById('inp-manual-code').value = '';
        const msgEl = document.getElementById('qr-camera-msg');
        if (msgEl) msgEl.textContent = 'Đang tự động mở camera quét QR...';
        startCameraScanner();
      }

      let _qrTorchOn = false;
      let _qrZoomLevel = 1;
      let _qrFrameTick = 0;

      function stopCamera() {
        if (scanRafId) { cancelAnimationFrame(scanRafId); scanRafId = null; }
        if (cameraStream) { cameraStream.getTracks().forEach(t => t.stop()); cameraStream = null; }
        _qrTorchOn = false;
        _qrZoomLevel = 1;
        const video = document.getElementById('qr-video');
        if (video) {
          video.srcObject = null;
          video.style.transform = '';
          video.classList.add('hidden');
        }
        document.getElementById('qr-scan-frame')?.classList.add('hidden');
        document.getElementById('qr-cam-controls')?.classList.add('hidden');
        document.getElementById('btn-qr-torch')?.classList.add('hidden');
        const tLbl = document.getElementById('qr-torch-label');
        if (tLbl) tLbl.textContent = 'Bật đèn';
        const zLbl = document.getElementById('qr-zoom-label');
        if (zLbl) zLbl.textContent = 'Zoom 1×';
        document.getElementById('qr-camera-placeholder')?.classList.remove('hidden');
      }

      function closeScannerModal() {
        stopCamera();
        document.getElementById('modal-scanner').classList.add('hidden');
      }

      let _qrBarcodeDetector = null;
      let _qrLastScanAt = 0;
      let _qrDetectBusy = false;
      let _cameraStarting = false;
      let _qrLastMissText = '';
      let _qrLastMissAt = 0;

      async function applyQrCameraEnhancements(track, targetZoom = 1, targetTorch = false) {
        if (!track || typeof track.getCapabilities !== 'function' || typeof track.applyConstraints !== 'function') return;
        try {
          const caps = track.getCapabilities() || {};
          const adv = {};
          if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) adv.focusMode = 'continuous';
          if (Array.isArray(caps.exposureMode) && caps.exposureMode.includes('continuous')) adv.exposureMode = 'continuous';
          if (caps.torch) {
            document.getElementById('btn-qr-torch')?.classList.remove('hidden');
            adv.torch = Boolean(targetTorch);
          }
          if (caps.zoom && typeof caps.zoom.min === 'number' && typeof caps.zoom.max === 'number') {
            const clamped = Math.min(caps.zoom.max, Math.max(caps.zoom.min, targetZoom));
            adv.zoom = clamped;
          }
          if (Object.keys(adv).length) {
            await track.applyConstraints({ advanced: [adv] });
          }
        } catch (_) {}
      }

      async function startCameraScanner() {
        if (cameraStream || _cameraStarting) return;
        const msgEl = document.getElementById('qr-camera-msg');
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          if (msgEl) msgEl.textContent = 'Trình duyệt không hỗ trợ mở camera trực tiếp. Hãy dùng nút "Quét từ ảnh chụp".';
          return;
        }
        _cameraStarting = true;
        try {
          let stream = null;
          try {
            stream = await navigator.mediaDevices.getUserMedia({
              video: {
                facingMode: { ideal: 'environment' },
                width: { ideal: 1920, min: 1280 },
                height: { ideal: 1080, min: 720 },
                frameRate: { ideal: 30 }
              },
              audio: false
            });
          } catch (firstErr) {
            try {
              stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
                audio: false
              });
            } catch (secondErr) {
              stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
            }
          }
          // If user closed scanner modal while camera permission was resolving, stop stream immediately to avoid leak
          const modalEl = document.getElementById('modal-scanner');
          if (!modalEl || modalEl.classList.contains('hidden')) {
            if (stream) stream.getTracks().forEach(t => t.stop());
            return;
          }
          cameraStream = stream;
          const video = document.getElementById('qr-video');
          video.srcObject = cameraStream;
          await video.play();
          video.classList.remove('hidden');
          document.getElementById('qr-camera-placeholder').classList.add('hidden');
          document.getElementById('qr-scan-frame').classList.remove('hidden');
          document.getElementById('qr-cam-controls')?.classList.remove('hidden');

          // Enable continuous autofocus + detect torch/zoom capabilities for rapid close-up thermal label scanning
          const vTrack = cameraStream.getVideoTracks()[0];
          _qrTorchOn = false;
          _qrZoomLevel = 1;
          applyQrCameraEnhancements(vTrack, 1, false);

          if (!_qrBarcodeDetector && typeof BarcodeDetector !== 'undefined') {
            try { _qrBarcodeDetector = new BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { _qrBarcodeDetector = null; }
          }
          _qrLastScanAt = 0;
          _qrDetectBusy = false;
          _qrFrameTick = 0;
          scanVideoFrame();
        } catch (err) {
          if (msgEl) msgEl.textContent = 'Không thể mở camera tự động (cần cấp quyền Camera trên Safari/Chrome HTTPS). Bấm "Bật Camera" để thử lại hoặc quét từ ảnh.';
        } finally {
          _cameraStarting = false;
        }
      }

      // v9.1.5: Fast contrast stretch on RGBA buffer to boost faint/glossy thermal QR labels for jsQR
      function boostQrContrastInPlace(data) {
        let minL = 255, maxL = 0;
        for (let i = 0; i < data.length; i += 16) {
          const l = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
          if (l < minL) minL = l;
          if (l > maxL) maxL = l;
        }
        const span = maxL - minL;
        if (span < 18 || span > 210) return;
        const scale = 255 / span;
        for (let i = 0; i < data.length; i += 4) {
          const l = (data[i] * 77 + data[i + 1] * 150 + data[i + 2] * 29) >> 8;
          let v = (l - minL) * scale;
          v = v < 0 ? 0 : (v > 255 ? 255 : v);
          data[i] = data[i + 1] = data[i + 2] = v;
        }
      }

      function decodeVideoWithJsQrHighSensitivity(video, centerCrop) {
        if (typeof jsQR === 'undefined') return null;
        const canvas = document.getElementById('qr-canvas');
        const vw = video.videoWidth;
        const vh = video.videoHeight;
        let sx = 0, sy = 0, sw = vw, sh = vh;
        if (centerCrop) {
          const cropFrac = 0.62;
          const side = Math.min(vw, vh) * cropFrac;
          sw = Math.max(180, Math.round(side));
          sh = Math.max(180, Math.round(side));
          sx = Math.max(0, Math.round((vw - sw) / 2));
          sy = Math.max(0, Math.round((vh - sh) / 2));
        }
        const targetMax = centerCrop ? 680 : 760;
        const scale = Math.min(1, targetMax / Math.max(sw, sh));
        canvas.width = Math.max(160, Math.round(sw * scale));
        canvas.height = Math.max(120, Math.round(sh * scale));
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(video, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        let code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
        if (!code && centerCrop) {
          boostQrContrastInPlace(imageData.data);
          code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
        }
        return code && code.data ? code.data : null;
      }

      function scanVideoFrame() {
        if (!cameraStream) return;
        const now = performance.now();
        const video = document.getElementById('qr-video');
        // v9.1.5: 50ms scan cadence (~20fps) + dual-pass center-crop/contrast jsQR fallback
        if (video && video.readyState >= video.HAVE_CURRENT_DATA && video.videoWidth > 0 && (now - _qrLastScanAt) >= 50 && !_qrDetectBusy) {
          _qrLastScanAt = now;
          _qrFrameTick++;
          if (_qrBarcodeDetector && (_qrFrameTick % 4 !== 0)) {
            _qrDetectBusy = true;
            _qrBarcodeDetector.detect(video).then(codes => {
              _qrDetectBusy = false;
              if (!cameraStream) return;
              if (codes && codes.length && codes[0].rawValue) {
                handleScannedQRData(codes[0].rawValue, true);
              }
            }).catch(() => {
              _qrDetectBusy = false;
              _qrBarcodeDetector = null;
            });
          } else if (typeof jsQR !== 'undefined') {
            // Alternate high-res center ROI crop (sharp on small 60x40mm labels) and full frame
            const useCenterCrop = (_qrFrameTick % 2 === 1);
            const decoded = decodeVideoWithJsQrHighSensitivity(video, useCenterCrop);
            if (decoded && handleScannedQRData(decoded, true)) return;
          }
        }
        scanRafId = requestAnimationFrame(scanVideoFrame);
      }

      function extractOrderKeyFromQR(rawText) {
        let text = String(rawText || '').trim();
        try { text = decodeURIComponent(text); } catch (e) {}
        const trackMatch = text.match(/#track=([^&\s]+)/i);
        if (trackMatch && trackMatch[1]) return trackMatch[1].trim();
        const idParamMatch = text.match(/[?&]id=([^&\s]+)/i);
        if (idParamMatch && idParamMatch[1]) return idParamMatch[1].trim();
        const labelIdMatch = text.match(/(?:MA|ID)\s*[:=]\s*([A-Z0-9][A-Z0-9\-_]{3,24})/i);
        if (labelIdMatch && labelIdMatch[1]) return labelIdMatch[1].trim();
        const prefixOrderMatch = text.match(/[A-Z0-9]{1,10}-\d{6}-\d{2,4}/i);
        if (prefixOrderMatch) return prefixOrderMatch[0].trim();
        return text;
      }

      function handleScannedQRData(rawText, fromCamera = false) {
        let text = String(rawText || '').trim();
        if (/GIATUI-PAIR:|GIATUI-SYNC:|#pair=/i.test(text)) {
          closeScannerModal();
          decodeAndApplyIphoneSyncCode(text);
          return true;
        }
        const extractedId = extractOrderKeyFromQR(text);
        const normKey = extractedId.toUpperCase();
        const normDigits = sanitizePhoneForDial(extractedId);
        if (!normKey) {
          if (!fromCamera) showToast('Vui lòng quét mã QR hoặc nhập mã đơn / SĐT cần tìm.', 'error');
          return false;
        }
        const found = orders.find(o =>
          String(o.id || '').toUpperCase() === normKey ||
          (normDigits.length >= 4 && sanitizePhoneForDial(o.customerPhone).endsWith(normDigits))
        );
        if (found) {
          _qrLastMissText = '';
          _qrLastMissAt = 0;
          try { if (navigator.vibrate) navigator.vibrate(70); } catch (e) {}
          closeScannerModal();
          if (found.status === 'delivered') {
            const delivTimeStr = formatDateTimeVN(found.deliveredAt || found.updatedAt || found.receivedAt);
            const alertModal = document.getElementById('modal-qr-delivered-alert');
            if (alertModal) {
              alertModal.dataset.orderId = found.id;
              const metaEl = document.getElementById('qrd-order-meta');
              if (metaEl) metaEl.textContent = `${found.id} • ${found.customerName || 'Khách hàng'}`;
              const nameEl = document.getElementById('qrd-customer-name');
              if (nameEl) nameEl.textContent = found.customerName || 'Khách hàng';
              const idEl = document.getElementById('qrd-order-id');
              if (idEl) idEl.textContent = found.id;
              const dtEl = document.getElementById('qrd-delivered-at');
              if (dtEl) dtEl.textContent = delivTimeStr;
              const isAdm = isSuperAdmin();
              document.getElementById('btn-qrd-admin-restore')?.classList.toggle('hidden', !isAdm);
              document.getElementById('btn-qrd-admin-archive')?.classList.toggle('hidden', !isAdm);
              alertModal.classList.remove('hidden');
            }
            showToast(`Đơn hàng đã giao, vui lòng kiểm tra lại. (Cập nhật: ${delivTimeStr})`, 'warning');
            return true;
          }
          const shelfLbl = getOrderShelfLabel(found);
          const locSuffix = shelfLbl ? ` • 📍 Vị trí: ${shelfLbl}` : ' • (Chưa xếp kệ)';
          if (scannerLookupMode === 'warehouse' || !canDeliver()) {
            scannerLookupMode = 'deliver';
            switchTab('warehouse');
            switchWarehouseHubTab('shelves');
            focusWarehouseOrderLookup(found);
            openOrderQuickInfoModal(found.id);
            showToast(`Đơn ${found.id} — ${found.customerName}${locSuffix}`, 'success');
            return true;
          }
          scannerLookupMode = 'deliver';
          selectedOrderId = found.id;
          deliverFilter = 'all';
          deliverSearchQuery = '';
          const ds = document.getElementById('deliver-search');
          if (ds) ds.value = '';
          switchTab('deliver');
          showToast(`Đơn ${found.id} — ${found.customerName}${locSuffix}`, 'success');
          setTimeout(() => { openMobileDeliverDetail(); }, 60);
          return true;
        } else {
          const nowMs = Date.now();
          if (!fromCamera || normKey !== _qrLastMissText || (nowMs - _qrLastMissAt) > 2200) {
            _qrLastMissText = normKey;
            _qrLastMissAt = nowMs;
            showToast(`Không tìm thấy đơn nào khớp mã "${extractedId.slice(0, 24)}"`, 'error');
          }
          return false;
        }
      }

      // ============================================================
      // 15. EVENT WIRING
      // ============================================================
      function openMobileDeliverDetail() {
        const detailPanel = document.getElementById('deliver-detail-container');
        if (detailPanel) detailPanel.classList.remove('hidden');
      }

      function closeMobileDeliverDetail() {
        const detailPanel = document.getElementById('deliver-detail-container');
        if (detailPanel) detailPanel.classList.add('hidden');
      }

      function wireEvents() {
        // Mobile back button from Deliver Detail to List
        document.getElementById('btn-mobile-back-to-list').addEventListener('click', closeMobileDeliverDetail);

        // Mobile sticky 60x40 preview collapse/expand toggle
        document.getElementById('btn-toggle-sticky-preview').addEventListener('click', () => {
          const wrap = document.getElementById('sticky-preview-card-wrap');
          const icon = document.getElementById('icon-toggle-sticky');
          if (!wrap) return;
          const isHidden = wrap.classList.toggle('hidden');
          if (icon) icon.style.transform = isHidden ? 'rotate(180deg)' : 'rotate(0deg)';
        });

        // Keep deliver list always visible on resize (detail is modal)
        window.addEventListener('resize', () => {
          const listPanel = document.getElementById('deliver-list-panel');
          if (listPanel) listPanel.classList.remove('hidden');
        });
        document.querySelectorAll('[data-tab]').forEach(btn => {
          btn.addEventListener('click', () => switchTab(btn.dataset.tab));
        });

        // Sync & Bottom Account Bar triggers
        document.getElementById('btn-lock-open-login').addEventListener('click', () => triggerRealGoogleOAuth(true));
        document.getElementById('btn-close-login-modal').addEventListener('click', closeLoginModal);
        document.getElementById('btn-real-google-oauth').addEventListener('click', () => triggerRealGoogleOAuth(true));
        const btnGateStaffGoogle = document.getElementById('btn-gate-staff-google');
        if (btnGateStaffGoogle) {
          btnGateStaffGoogle.addEventListener('click', () => triggerRealGoogleOAuth(false));
        }

        document.getElementById('btn-gate-real-google').addEventListener('click', () => triggerRealGoogleOAuth(true));

        document.getElementById('btn-gate-save-client-id').addEventListener('click', () => {
          const cid = document.getElementById('gate-oauth-client-id').value.trim();
          if (!cid) { showToast('Vui lòng dán Google OAuth Client ID trước.', 'error'); return; }
          settings.googleClientId = cid;
          saveSettingsSafe(true);
                    pushDatabaseToDrive(true);
          document.getElementById('gate-oauth-setup-box').classList.add('hidden');
          triggerRealGoogleOAuth(true);
        });

        document.getElementById('btn-gate-first-setup-admin').addEventListener('click', () => {
          if ((settings.googleClientId || '').trim()) {
            triggerRealGoogleOAuth(true);
            return;
          }
          completeAccountLogin(SUPER_ADMIN_EMAIL, 'Admin Chính', 'admin', 'initial_oauth_setup');
          switchTab('settings');
          switchAdminSubTab('drive');
          showToast('Hãy dán Google OAuth Client ID tại đây để khóa đăng nhập Admin chỉ bằng Google.', 'info');
        });

        async function handleEmailPinLogin(emailRaw, pinRaw) {
          const email = emailRaw.trim().toLowerCase();
          const pin = pinRaw.trim();
          if (email === SUPER_ADMIN_EMAIL) {
            switchGatePage('admin');
            showToast('Tài khoản Admin chỉ đăng nhập bằng Google (không dùng mật khẩu/PIN)!', 'error');
            return;
          }
          const staff = staffAccounts.find(a => a.email.toLowerCase() === email);
          if (!staff) {
            const pinEl = document.getElementById('gate-user-pin');
            const emEl = document.getElementById('gate-user-email');
            if (pinEl) pinEl.value = '';
            returnToLoginForUnauthorized(
              'Email chưa được cấp quyền',
              `Email ${email} chưa được Admin cấp quyền nhân viên. Vui lòng nhập email khác hoặc chọn Google khác.`,
              'user',
              false
            );
            if (emEl) { emEl.focus(); emEl.select(); }
            return;
          }
          if (!staff.active) {
            const pinEl = document.getElementById('gate-user-pin');
            const emEl = document.getElementById('gate-user-email');
            if (pinEl) pinEl.value = '';
            returnToLoginForUnauthorized(
              'Tài khoản đang bị khóa',
              `Email ${email} hiện đang bị Admin khóa. Vui lòng đăng nhập bằng email khác.`,
              'user',
              false
            );
            if (emEl) { emEl.focus(); emEl.select(); }
            return;
          }
          const okPin = await verifyStaffPin(staff, pin);
          if (!okPin) { showToast('Sai mã PIN nhân viên!', 'error'); return; }
          // Auto-upgrade legacy plaintext PIN to SHA-256 hash on successful login
          if (!isPinHashed(staff.pinHash)) {
            staff.pinHash = await hashStaffPin(staff.email, pin);
            delete staff.pin;
            staff.updatedAt = new Date().toISOString();
            safeSetStorage(STORAGE_KEY_ACCOUNTS, staffAccounts);
          }
          completeAccountLogin(staff.email, staff.name, 'receive_only', 'email_pin');
        }

        const btnCloseGateAlert = document.getElementById('btn-close-gate-alert');
        const btnRetryOtherGoogle = document.getElementById('btn-gate-retry-other-google');
        const btnRetryOtherPortal = document.getElementById('btn-gate-retry-other-portal');
        if (btnCloseGateAlert) btnCloseGateAlert.addEventListener('click', hideGateAuthAlert);
        if (btnRetryOtherGoogle) btnRetryOtherGoogle.addEventListener('click', () => triggerRealGoogleOAuth(lastGoogleOAuthDriveScope));
        if (btnRetryOtherPortal) btnRetryOtherPortal.addEventListener('click', () => {
          hideGateAuthAlert();
          switchGatePage('select');
        });
        const btnOpenStaffPage = document.getElementById('btn-open-staff-login-page');
        const btnOpenAdminPage = document.getElementById('btn-open-admin-login-page');
        const btnBackUser = document.getElementById('btn-back-from-user');
        const btnBackAdmin = document.getElementById('btn-back-from-admin');
        if (btnOpenStaffPage) btnOpenStaffPage.addEventListener('click', () => switchGatePage('user'));
        if (btnOpenAdminPage) btnOpenAdminPage.addEventListener('click', () => switchGatePage('admin'));
        if (btnBackUser) btnBackUser.addEventListener('click', () => switchGatePage('select'));
        if (btnBackAdmin) btnBackAdmin.addEventListener('click', () => switchGatePage('select'));

        // Restore saved Staff email (never store or restore plaintext PIN in localStorage)
        const savedLogin = safeGetStorage(STORAGE_KEY_SAVED_LOGIN);
        if (savedLogin && savedLogin.email) {
          const uEmail = document.getElementById('gate-user-email');
          const uRem = document.getElementById('gate-user-remember');
          if (uEmail) uEmail.value = savedLogin.email;
          if (uRem) uRem.checked = true;
          if (savedLogin.pin) {
            safeSetStorage(STORAGE_KEY_SAVED_LOGIN, { email: savedLogin.email, savedAt: savedLogin.savedAt || new Date().toISOString() });
          }
        }
        // Support direct hash #login=staff or #login=admin
        if (/^#login=staff/i.test(window.location.hash || '')) switchGatePage('user');
        else if (/^#login=admin/i.test(window.location.hash || '')) switchGatePage('admin');

        // User (Staff) Login Form with Remember Account support (stores email only, never plaintext PIN)
        document.getElementById('gate-user-form').addEventListener('submit', e => {
          e.preventDefault();
          const email = document.getElementById('gate-user-email').value.trim().toLowerCase();
          const pin = document.getElementById('gate-user-pin').value.trim();
          const remember = Boolean(document.getElementById('gate-user-remember') && document.getElementById('gate-user-remember').checked);
          if (email === SUPER_ADMIN_EMAIL) {
            switchGatePage('admin');
            showToast('Email này là Quản trị viên — đã chuyển sang trang Đăng nhập Admin.', 'info');
            return;
          }
          if (remember) {
            safeSetStorage(STORAGE_KEY_SAVED_LOGIN, { email, savedAt: new Date().toISOString() });
          } else {
            safeRemoveStorage(STORAGE_KEY_SAVED_LOGIN);
          }
          handleEmailPinLogin(email, pin);
        });

        // Windows / Desktop keyboard shortcuts (Esc closes modals, Ctrl+K focuses search)
        document.addEventListener('keydown', e => {
          if (e.key === 'Escape') {
            closeLoginModal();
            closeScannerModal();
            closeConfirm();
            closeLightbox();
            ['modal-print-labels', 'modal-extra-labels', 'modal-install-app'].forEach(mid => {
              const m = document.getElementById(mid);
              if (m) m.classList.add('hidden');
            });
            closeOrderQuickInfoModal();
            closeMobileDeliverDetail();
          } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            if (canDeliver() && isAuthenticated()) {
              e.preventDefault();
              switchTab('deliver');
              setTimeout(() => {
                const inp = document.getElementById('deliver-search');
                if (inp) inp.focus();
              }, 80);
            }
          }
        });

        // Modal Staff Login form submit (Admin is strictly Google-only)
        document.getElementById('admin-login-form').addEventListener('submit', e => {
          e.preventDefault();
          handleEmailPinLogin(
            document.getElementById('login-admin-email').value,
            document.getElementById('login-admin-pin').value
          );
        });

        // Đã xóa bỏ nút đăng nhập nhân viên mặc định — chỉ tài khoản do Admin cấp mới được đăng nhập.

        document.getElementById('btn-admin-export-csv').addEventListener('click', exportOrdersCSV);

        // Staff My-Wages events
        document.getElementById('staff-fold-form').addEventListener('submit', e => {
          e.preventDefault();
          const ordId = document.getElementById('fold-order-select').value;
          const qty = document.getElementById('fold-qty').value;
          const note = document.getElementById('fold-note').value.trim();
          const entry = recordFoldClothesWage(ordId, qty, note);
          if (!entry) {
            showToast('Tài khoản Admin không tự ghi nhận công nhân viên.', 'info');
            return;
          }
          document.getElementById('fold-qty').value = '1';
          document.getElementById('fold-note').value = '';
          renderMyWagesTab();
          showToast(`Đã ghi nhận công Xếp đồ (+${formatVND(entry.totalWage)})!`, 'success');
        });
        document.getElementById('my-wage-range').addEventListener('change', renderMyWagesTab);
        document.getElementById('my-wage-date-pick').addEventListener('change', renderMyWagesTab);
        document.getElementById('my-wage-task-filter').addEventListener('change', renderMyWagesTab);

        // Admin Add Manual Wage / Bonus / Deduction for Staff
        const adminAddWageForm = document.getElementById('admin-add-wage-form');
        if (adminAddWageForm) {
          adminAddWageForm.addEventListener('submit', e => {
            e.preventDefault();
            const staffEmail = (document.getElementById('admin-add-wage-staff').value || '').trim().toLowerCase();
            if (!staffEmail || staffEmail === SUPER_ADMIN_EMAIL) {
              showToast('Vui lòng chọn một tài khoản nhân viên hợp lệ.', 'error');
              return;
            }
            const dateStr = document.getElementById('admin-add-wage-date').value || getTodayISO(0);
            const taskType = document.getElementById('admin-add-wage-type').value || 'manual_bonus';
            const rawAmt = Math.max(0, parseInt(document.getElementById('admin-add-wage-amount').value, 10) || 0);
            if (rawAmt <= 0) {
              showToast('Vui lòng nhập số tiền lớn hơn 0.', 'error');
              return;
            }
            const signedAmt = taskType === 'manual_deduct' ? -rawAmt : rawAmt;
            const noteText = document.getElementById('admin-add-wage-note').value.trim() || (
              taskType === 'manual_deduct' ? 'Khấu trừ / Ứng lương' : (taskType === 'manual_shift' ? 'Lương ca / Công thêm' : 'Admin thưởng / Cộng lương')
            );
            const staffObj = staffAccounts.find(a => (a.email || '').toLowerCase() === staffEmail);
            const staffName = (staffObj && staffObj.name) || staffEmail.split('@')[0];
            const entry = {
              id: 'WG-' + Date.now() + '-' + Math.random().toString(36).slice(2, 5).toUpperCase(),
              date: dateStr,
              createdAt: new Date().toISOString(),
              staffEmail,
              staffName,
              taskType,
              orderId: '',
              customerName: '',
              hasPhoto: false,
              qty: 1,
              unitWage: signedAmt,
              photoBonus: 0,
              totalWage: signedAmt,
              note: noteText
            };
            wageLogs.unshift(entry);
            safeSetStorage(STORAGE_KEY_WAGES, wageLogs);
            document.getElementById('admin-add-wage-amount').value = '';
            document.getElementById('admin-add-wage-note').value = '';
            renderAdminWagesTab();
            maybeAutoSyncDrive();
            showToast(`Đã cập nhật ${signedAmt < 0 ? formatVND(signedAmt) : '+' + formatVND(signedAmt)} vào bảng lương ${staffName}!`, 'success');
          });
        }

        // Admin Wages management events
        document.getElementById('admin-wage-rates-form').addEventListener('submit', e => {
          e.preventDefault();
          settings.wageRates = {
            receiveOrder: Math.max(0, parseInt(document.getElementById('wage-rate-receive').value, 10) || 0),
            receiveWithPhoto: Math.max(0, parseInt(document.getElementById('wage-rate-photo').value, 10) || 0),
            foldClothes: Math.max(0, parseInt(document.getElementById('wage-rate-fold').value, 10) || 0)
          };
          saveSettingsSafe(true);
          maybeAutoSyncDrive();
          renderAdminWagesTab();
          showToast('Đã lưu mức lương từng công việc vào Kho Dữ Liệu!', 'success');
        });
        document.getElementById('admin-wage-staff-filter').addEventListener('change', renderAdminWagesTab);
        document.getElementById('admin-wage-range-filter').addEventListener('change', renderAdminWagesTab);
        document.getElementById('admin-wage-date-pick').addEventListener('change', renderAdminWagesTab);
        document.getElementById('btn-export-wages-csv').addEventListener('click', exportWagesCSV);
        const btnSyncWageXlsx = document.getElementById('btn-sync-wages-sheet');
        if (btnSyncWageXlsx) btnSyncWageXlsx.addEventListener('click', exportFullExcelWorkbook);
        document.getElementById('admin-wage-logs-tbody').addEventListener('click', e => {
          const btn = e.target.closest('[data-del-wage]');
          if (!btn) return;
          const id = btn.dataset.delWage;
          openConfirm('Xóa bản ghi lương?', 'Xóa bản ghi công việc này khỏi bảng lương trong Kho Dữ Liệu?', () => {
            deletedWageIds[id] = Date.now();
            deletedWageIds = pruneOldDeletedIds(deletedWageIds);
            safeSetStorage(STORAGE_KEY_DELETED_WAGES, deletedWageIds);
            wageLogs = wageLogs.filter(w => w.id !== id);
            safeSetStorage(STORAGE_KEY_WAGES, wageLogs);
            maybeAutoSyncDrive();
            renderAdminWagesTab();
            showToast('Đã xóa bản ghi lương.', 'info');
          });
        });
        const btnBannerXlsx = document.getElementById('btn-admin-export-xlsx-banner');
        if (btnBannerXlsx) btnBannerXlsx.addEventListener('click', exportFullExcelWorkbook);

        // Admin subtabs
        document.querySelectorAll('.admin-subtab-btn').forEach(btn => {
          btn.addEventListener('click', () => switchAdminSubTab(btn.dataset.adminSubtab));
        });

        // Staff account creation form (SHA-256 hashed PIN)
        document.getElementById('staff-account-form').addEventListener('submit', async e => {
          e.preventDefault();
          const email = document.getElementById('staff-email').value.trim().toLowerCase();
          const name = document.getElementById('staff-name').value.trim();
          const pin = document.getElementById('staff-pin').value.trim() || '1111';
          const role = 'receive_only';

          if (email === SUPER_ADMIN_EMAIL) {
            showToast('Email này là Super Admin cố định.', 'error');
            return;
          }
          if (staffAccounts.some(a => a.email.toLowerCase() === email)) {
            showToast('Email Google này đã tồn tại trong danh sách.', 'error');
            return;
          }

          const pinHash = await hashStaffPin(email, pin);
          staffAccounts.unshift({
            id: 'acc_' + Date.now(),
            email, name, role, pinHash, active: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          });
          safeSetStorage(STORAGE_KEY_ACCOUNTS, staffAccounts);
          document.getElementById('staff-email').value = '';
          document.getElementById('staff-name').value = '';
          renderStaffAccountsList();
          maybeAutoSyncDrive();
          showToast(`Đã cấp quyền "${getRoleLabel(role)}" cho ${email} (PIN mã hóa SHA-256)!`, 'success');
        });

        // Copy recommended Firebase Security Rules
        document.getElementById('btn-copy-firebase-rules')?.addEventListener('click', async () => {
          const ok = await copyToClipboard(RECOMMENDED_FIREBASE_RULES);
          showToast(ok ? 'Đã sao chép Firebase Security Rules chuẩn vào bộ nhớ tạm!' : 'Không thể sao chép tự động.', ok ? 'success' : 'error');
        });

        // Staff accounts list actions
        document.getElementById('staff-accounts-list').addEventListener('click', async e => {
          const resetPinBtn = e.target.closest('[data-reset-pin-acc]');
          if (resetPinBtn) {
            const acc = staffAccounts.find(a => a.id === resetPinBtn.dataset.resetPinAcc);
            if (acc) {
              const newPin = prompt(`Nhập mã PIN mới cho nhân viên ${acc.name} (${acc.email}):`, '');
              if (newPin !== null && newPin.trim()) {
                acc.pinHash = await hashStaffPin(acc.email, newPin.trim());
                delete acc.pin;
                acc.updatedAt = new Date().toISOString();
                safeSetStorage(STORAGE_KEY_ACCOUNTS, staffAccounts);
                renderStaffAccountsList();
                maybeAutoSyncDrive();
                showToast(`Đã đổi mã PIN (SHA-256) cho ${acc.name}!`, 'success');
              }
            }
            return;
          }
          const impBtn = e.target.closest('[data-impersonate-acc]');
          if (impBtn) {
            const acc = staffAccounts.find(a => a.id === impBtn.dataset.impersonateAcc);
            if (acc) {
              if (!acc.active) { showToast('Tài khoản đang bị khóa, hãy mở khóa trước.', 'error'); return; }
              completeAccountLogin(acc.email, acc.name, 'receive_only', 'impersonate');
            }
            return;
          }
          const toggleBtn = e.target.closest('[data-toggle-acc-active]');
          if (toggleBtn) {
            const acc = staffAccounts.find(a => a.id === toggleBtn.dataset.toggleAccActive);
            if (acc) {
              acc.active = !acc.active;
              acc.updatedAt = new Date().toISOString();
              safeSetStorage(STORAGE_KEY_ACCOUNTS, staffAccounts);
              renderStaffAccountsList();
              maybeAutoSyncDrive();
              showToast(acc.active ? `Đã mở khóa ${acc.email}` : `Đã khóa ${acc.email}`, 'info');
            }
            return;
          }
          const delBtn = e.target.closest('[data-delete-acc]');
          if (delBtn) {
            const acc = staffAccounts.find(a => a.id === delBtn.dataset.deleteAcc);
            if (acc) {
              openConfirm('Xóa tài khoản nhân viên?', `Xóa quyền truy cập của ${acc.email}?`, () => {
                const emailKey = (acc.email || '').toLowerCase();
                if (emailKey) {
                  deletedAccountEmails[emailKey] = Date.now();
                  deletedAccountEmails = pruneOldDeletedIds(deletedAccountEmails);
                  safeSetStorage(STORAGE_KEY_DELETED_ACCOUNTS, deletedAccountEmails);
                }
                staffAccounts = staffAccounts.filter(a => a.id !== acc.id);
                safeSetStorage(STORAGE_KEY_ACCOUNTS, staffAccounts);
                renderStaffAccountsList();
                maybeAutoSyncDrive();
                showToast(`Đã xóa tài khoản ${acc.email}`, 'info');
              });
            }
            return;
          }
          const roleBtn = e.target.closest('[data-set-acc-role]');
          if (roleBtn) {
            const [id, newRole] = roleBtn.dataset.setAccRole.split('|');
            const acc = staffAccounts.find(a => a.id === id);
            if (acc) {
              acc.role = newRole;
              acc.updatedAt = new Date().toISOString();
              safeSetStorage(STORAGE_KEY_ACCOUNTS, staffAccounts);
              renderStaffAccountsList();
              maybeAutoSyncDrive();
              showToast(`Đã đổi quyền ${acc.name} thành "${getRoleLabel(newRole)}"`, 'success');
            }
          }
        });

        // Google OAuth Client ID & Origin copy
        const btnCopyOAuthOrigin = document.getElementById('btn-copy-oauth-origin');
        if (btnCopyOAuthOrigin) {
          btnCopyOAuthOrigin.addEventListener('click', async () => {
            const origin = (window.location && /^https?:$/i.test(window.location.protocol)) ? window.location.origin : 'https://giat-ui-ngoc-tri.pages.dev';
            try {
              await navigator.clipboard.writeText(origin);
              showToast('Đã sao chép Origin: ' + origin, 'success');
            } catch {
              showToast('Hãy copy thủ công: ' + origin, 'info');
            }
          });
        }
        const btnSaveCid = document.getElementById('btn-save-drive-client-id');
        if (btnSaveCid) {
          btnSaveCid.addEventListener('click', () => {
            const cid = (document.getElementById('drive-client-id-input')?.value || '').trim();
            settings.googleClientId = cid;
            saveSettingsSafe(true);
            renderSettingsTab();
            showToast(cid ? 'Đã lưu Google OAuth Client ID!' : 'Đã xóa Google OAuth Client ID.', 'success');
          });
        }

        // Kho Dữ Liệu (Full-page Database tab) bindings
        const btnDbXlsx = document.getElementById('btn-db-export-xlsx');
        const btnDbZip = document.getElementById('btn-db-export-zip');
        const btnDbCsv = document.getElementById('btn-db-export-csv');
        const inpDbImport = document.getElementById('inp-db-import-sync');
        const dbSearchInp = document.getElementById('db-search-input');
        const dbStatusSel = document.getElementById('db-status-filter');
        const dbTableWrap = document.getElementById('db-table-container');
        if (btnDbXlsx) btnDbXlsx.addEventListener('click', exportFullExcelWorkbook);
        if (btnDbZip) btnDbZip.addEventListener('click', exportFullSyncZipWithPhotos);
        if (btnDbCsv) btnDbCsv.addEventListener('click', exportOrdersCSV);
        if (inpDbImport) {
          inpDbImport.addEventListener('change', e => {
            const f = e.target.files && e.target.files[0];
            if (f) importAndMergeSyncPackage(f);
            e.target.value = '';
          });
        }
        if (dbSearchInp) dbSearchInp.addEventListener('input', renderAdminDatabaseTab);
        if (dbStatusSel) dbStatusSel.addEventListener('change', renderAdminDatabaseTab);
        document.querySelectorAll('.db-view-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            currentDbView = btn.dataset.dbView || 'orders';
            renderAdminDatabaseTab();
          });
        });
        if (dbTableWrap) {
          dbTableWrap.addEventListener('click', e => {
            const img = e.target.closest('[data-db-zoom-photo]');
            if (img) { openLightbox(img.dataset.dbZoomPhoto); return; }
            const restoreOrdBtn = e.target.closest('[data-db-restore-order]');
            if (restoreOrdBtn) {
              const oid = restoreOrdBtn.dataset.dbRestoreOrder;
              if (confirm(`Lấy lại đơn ${oid} từ Kho lưu trữ về trạng thái "Đã giặt xong" để xử lý tiếp?`)) {
                restoreDeliveredOrderByAdmin(oid, false);
              }
              return;
            }
            const delOrdBtn = e.target.closest('[data-db-delete-order]');
            if (delOrdBtn) {
              deleteOrderFromArchiveByAdmin(delOrdBtn.dataset.dbDeleteOrder);
              return;
            }
            const viewOrdBtn = e.target.closest('[data-db-view-order]');
            if (viewOrdBtn) { openOrderQuickInfoModal(viewOrdBtn.dataset.dbViewOrder); return; }
          });
        }

        // Admin table search & click
        document.getElementById('admin-table-search').addEventListener('input', e => { adminTableQuery = e.target.value; renderAdminOrdersTable(); });
        document.getElementById('admin-orders-tbody').addEventListener('click', e => {
          const row = e.target.closest('[data-admin-open-order]');
          if (!row) return;
          const oid = row.dataset.adminOpenOrder;
          const ord = orders.find(x => x.id === oid);
          if (ord && ord.status === 'delivered') {
            currentDbView = 'orders';
            const dbFilter = document.getElementById('db-status-filter');
            if (dbFilter) dbFilter.value = 'delivered';
            const dbSearch = document.getElementById('db-search-input');
            if (dbSearch) dbSearch.value = oid;
            switchTab('warehouse');
            switchWarehouseHubTab('database');
            openOrderQuickInfoModal(oid);
            return;
          }
          selectedOrderId = oid;
          switchTab('deliver');
        });

        // Feature toggles
        ['feat-auto-price', 'feat-enable-photos', 'feat-quick-contact', 'feat-admin-only-delete'].forEach(id => {
          document.getElementById(id).addEventListener('change', () => {
            settings.features = {
              autoPrice: document.getElementById('feat-auto-price').checked,
              enablePhotos: document.getElementById('feat-enable-photos').checked,
              quickContact: document.getElementById('feat-quick-contact').checked,
              adminOnlyDelete: document.getElementById('feat-admin-only-delete').checked
            };
            saveSettingsSafe(true);
            applyFeatureFlags();
            maybeAutoSyncDrive();
            showToast('Đã cập nhật tính năng hệ thống!', 'success');
          });
        });

        // Pricing & Dynamic Service Catalog form (Mục 4)
        function readServiceCatalogFromEditor() {
          const curCatalog = getServiceCatalog();
          const rows = Array.from(document.querySelectorAll('#service-catalog-editor-list .svc-editor-row'));
          if (!rows.length) return curCatalog;
          const next = [];
          rows.forEach(row => {
            const idx = parseInt(row.dataset.svcIdx, 10);
            const orig = curCatalog[idx] || {};
            const name = String(row.querySelector('.svc-ed-name')?.value || orig.name || '').trim();
            if (!name) return;
            const price = Math.max(0, parseInt(row.querySelector('.svc-ed-price')?.value, 10) || 0);
            const mode = name === 'Quần áo' ? 'kg' : (row.querySelector('.svc-ed-mode')?.value === 'kg' ? 'kg' : 'qty');
            const unit = mode === 'kg' ? 'kg' : (String(row.querySelector('.svc-ed-unit')?.value || 'món').trim() || 'món');
            next.push({ ...orig, name, price, pricingMode: mode, unit });
          });
          return normalizeServiceCatalog(next, settings.prices);
        }

        document.getElementById('new-svc-mode')?.addEventListener('change', e => {
          const unitEl = document.getElementById('new-svc-unit');
          if (unitEl) {
            if (e.target.value === 'kg') { unitEl.value = 'kg'; unitEl.readOnly = true; }
            else { unitEl.readOnly = false; if (unitEl.value === 'kg') unitEl.value = 'món'; }
          }
        });

        document.getElementById('btn-add-custom-service')?.addEventListener('click', () => {
          const nameEl = document.getElementById('new-svc-name');
          const priceEl = document.getElementById('new-svc-price');
          const modeEl = document.getElementById('new-svc-mode');
          const unitEl = document.getElementById('new-svc-unit');
          const name = String(nameEl?.value || '').trim();
          const price = Math.max(0, parseInt(priceEl?.value, 10) || 0);
          const pricingMode = modeEl?.value === 'kg' ? 'kg' : 'qty';
          const unit = pricingMode === 'kg' ? 'kg' : (String(unitEl?.value || 'món').trim() || 'món');
          if (!name) { showToast('Vui lòng nhập tên dịch vụ mới.', 'error'); return; }
          const cur = readServiceCatalogFromEditor();
          if (cur.some(s => s.name.toLowerCase() === name.toLowerCase())) {
            showToast(`Dịch vụ "${name}" đã tồn tại!`, 'error');
            return;
          }
          const colors = ['emerald', 'violet', 'rose', 'orange', 'sky', 'indigo', 'teal', 'amber'];
          cur.push({
            id: 'svc_' + Date.now(),
            name,
            price,
            unit,
            pricingMode,
            icon: pricingMode === 'kg' ? 'scale' : 'sparkles',
            color: colors[cur.length % colors.length],
            builtIn: false
          });
          settings.serviceCatalog = normalizeServiceCatalog(cur, settings.prices);
          settings.prices = { ...settings.prices, ...buildPricesMapFromCatalog(settings.serviceCatalog) };
          saveSettingsSafe(true);
          if (nameEl) nameEl.value = '';
          if (priceEl) priceEl.value = '';
          renderServiceCatalogEditor();
          applyFeatureFlags();
          maybeAutoSyncDrive();
          showToast(`Đã thêm dịch vụ "${name}" (${formatVND(price)}/${unit})!`, 'success');
        });

        document.getElementById('service-preset-chips')?.addEventListener('click', e => {
          const btn = e.target.closest('[data-preset-svc]');
          if (!btn) return;
          const preset = SERVICE_PRESET_SUGGESTIONS.find(p => p.name === btn.dataset.presetSvc);
          if (!preset) return;
          const cur = readServiceCatalogFromEditor();
          if (cur.some(s => s.name.toLowerCase() === preset.name.toLowerCase())) return;
          cur.push({ id: 'svc_' + Date.now(), ...preset, builtIn: false });
          settings.serviceCatalog = normalizeServiceCatalog(cur, settings.prices);
          settings.prices = { ...settings.prices, ...buildPricesMapFromCatalog(settings.serviceCatalog) };
          saveSettingsSafe(true);
          renderServiceCatalogEditor();
          applyFeatureFlags();
          maybeAutoSyncDrive();
          showToast(`Đã thêm nhanh "${preset.name}"!`, 'success');
        });

        document.getElementById('service-catalog-editor-list')?.addEventListener('click', e => {
          const delBtn = e.target.closest('[data-del-svc-idx]');
          if (!delBtn) return;
          const idx = parseInt(delBtn.dataset.delSvcIdx, 10);
          const cur = readServiceCatalogFromEditor();
          const target = cur[idx];
          if (!target || target.builtIn) return;
          cur.splice(idx, 1);
          settings.serviceCatalog = normalizeServiceCatalog(cur, settings.prices);
          settings.prices = buildPricesMapFromCatalog(settings.serviceCatalog);
          saveSettingsSafe(true);
          renderServiceCatalogEditor();
          applyFeatureFlags();
          maybeAutoSyncDrive();
          showToast(`Đã xóa dịch vụ "${target.name}".`, 'info');
        });

        document.getElementById('pricing-form').addEventListener('submit', e => {
          e.preventDefault();
          const updatedCatalog = readServiceCatalogFromEditor();
          settings.serviceCatalog = updatedCatalog;
          settings.prices = buildPricesMapFromCatalog(updatedCatalog);
          saveSettingsSafe(true);
          renderServiceCatalogEditor();
          applyFeatureFlags();
          maybeAutoSyncDrive();
          showToast('Đã lưu bảng giá & danh mục dịch vụ!', 'success');
        });

        // Revenue Date Range, Debt Reminder & Multi-sheet Excel Export (Mục 3)
        document.getElementById('rev-range-buttons')?.addEventListener('click', e => {
          const btn = e.target.closest('[data-rev-range]');
          if (!btn) return;
          revenueRangeMode = btn.dataset.revRange || 'month';
          if (revenueRangeMode === 'custom') {
            const sEl = document.getElementById('rev-date-start');
            const eEl = document.getElementById('rev-date-end');
            if (sEl && !sEl.value) sEl.value = getTodayISO(0).slice(0, 8) + '01';
            if (eEl && !eEl.value) eEl.value = getTodayISO(0);
            revenueCustomStart = sEl ? sEl.value : '';
            revenueCustomEnd = eEl ? eEl.value : '';
          }
          renderAdminRevenue();
        });
        document.getElementById('rev-date-start')?.addEventListener('change', e => {
          revenueCustomStart = e.target.value;
          revenueRangeMode = 'custom';
          renderAdminRevenue();
        });
        document.getElementById('rev-date-end')?.addEventListener('change', e => {
          revenueCustomEnd = e.target.value;
          revenueRangeMode = 'custom';
          renderAdminRevenue();
        });
        document.getElementById('btn-rev-export-excel')?.addEventListener('click', () => {
          exportFullExcelWorkbook(_lastFilteredRevenueOrders, _lastRevenueRangeLabel);
        });
        document.getElementById('btn-copy-bulk-debt')?.addEventListener('click', async () => {
          const txt = buildBulkDebtSummaryText(_lastComputedDebtors, settings, formatVND);
          const ok = await copyToClipboard(txt);
          showToast(ok ? 'Đã sao chép danh sách công nợ để nhắc khách!' : 'Không thể sao chép tự động.', ok ? 'success' : 'error');
        });
        document.getElementById('admin-debtors-list')?.addEventListener('click', async e => {
          const zaloBtn = e.target.closest('[data-debt-zalo]');
          if (zaloBtn) {
            const d = _lastComputedDebtors[parseInt(zaloBtn.dataset.debtZalo, 10)];
            if (!d) return;
            const msg = buildDebtReminderText(d, settings, formatVND);
            await copyToClipboard(msg);
            const cleanPh = String(d.phone || '').replace(/\D+/g, '');
            showToast(`Đã copy tin nhắc nợ ${d.name} (${formatVND(d.unpaidTotal)}) — đang mở Zalo!`, 'success');
            if (cleanPh) window.open(`https://zalo.me/${cleanPh}`, '_blank', 'noopener');
            return;
          }
          const smsBtn = e.target.closest('[data-debt-sms]');
          if (smsBtn) {
            const d = _lastComputedDebtors[parseInt(smsBtn.dataset.debtSms, 10)];
            if (!d) return;
            const msg = buildDebtReminderText(d, settings, formatVND);
            const cleanPh = String(d.phone || '').replace(/\D+/g, '');
            const sep = /iPad|iPhone|iPod/i.test(navigator.userAgent || '') ? '&' : '?';
            window.location.href = `sms:${cleanPh}${sep}body=${encodeURIComponent(msg)}`;
          }
        });

        // Cloud Photo Storage Config & Migration (Mục 2)
        document.getElementById('photo-cloud-mode')?.addEventListener('change', e => {
          const m = e.target.value;
          document.getElementById('photo-cloud-r2-fields')?.classList.toggle('hidden', m !== 'r2_worker' && m !== 'custom');
          document.getElementById('photo-cloud-cloudinary-fields')?.classList.toggle('hidden', m !== 'cloudinary');
        });
        document.getElementById('btn-save-photo-cloud')?.addEventListener('click', () => {
          const nextCfg = normalizePhotoStorageConfig({
            mode: document.getElementById('photo-cloud-mode')?.value || 'local',
            endpointUrl: document.getElementById('photo-cloud-endpoint')?.value || '',
            cloudName: document.getElementById('photo-cloud-name')?.value || '',
            uploadPreset: document.getElementById('photo-cloud-preset')?.value || ''
          });
          const tok = document.getElementById('photo-cloud-token')?.value || '';
          setPhotoSecretToken(tok);
          settings.photoStorage = nextCfg;
          saveSettingsSafe(true);
          renderPhotoCloudSettingsUI();
          maybeAutoSyncDrive();
          showToast(isCloudPhotoConfigured(nextCfg) ? 'Đã bật lưu trữ ảnh Đám mây! Ảnh mới sẽ tự đẩy lên Cloud & đồng bộ đa thiết bị.' : 'Đã chuyển về chế độ lưu ảnh cục bộ (IndexedDB).', 'success');
        });
        document.getElementById('btn-migrate-photos-cloud')?.addEventListener('click', async () => {
          if (!isCloudPhotoConfigured(settings.photoStorage)) {
            showToast('Hãy chọn chế độ Cloudflare R2 hoặc Cloudinary và bấm "Lưu cấu hình ảnh" trước.', 'error');
            return;
          }
          showToast('Đang tải các ảnh cũ trên máy lên Cloud...', 'info');
          const res = await migrateOrdersLocalPhotosToCloud(orders, settings.photoStorage, getPhotoSecretToken());
          if (res.uploaded > 0) {
            safeSetStorage(STORAGE_KEY_ORDERS, orders);
            maybeAutoSyncDrive();
            showToast(`Đã đẩy ${res.uploaded} ảnh cũ lên Cloud thành công${res.failed ? ` (${res.failed} lỗi)` : ''}!`, 'success');
          } else if (res.failed > 0) {
            showToast(`Không đẩy được ảnh lên Cloud (${res.failed} lỗi). Kiểm tra URL/Token.`, 'error');
          } else {
            showToast('Tất cả ảnh đã ở trên Cloud hoặc chưa có ảnh cục bộ nào.', 'info');
          }
        });

        // Scanner
        document.getElementById('btn-open-scanner-top')?.addEventListener('click', openScannerModal);
        document.getElementById('btn-open-scanner-mobile')?.addEventListener('click', openScannerModal);
        document.getElementById('btn-open-scanner-desktop-center')?.addEventListener('click', openScannerModal);

        // Fix logout & switch account buttons (including Admin impersonate mode!)
        document.getElementById('btn-bottom-logout')?.addEventListener('click', logoutCurrentAccount);
        document.getElementById('btn-bottom-switch-account')?.addEventListener('click', logoutCurrentAccount);
        document.getElementById('nav-mobile-user-logout')?.addEventListener('click', logoutCurrentAccount);

        // SMS Auto-message variable quick-insert buttons
        document.getElementById('sms-var-chips')?.addEventListener('click', e => {
          const btn = e.target.closest('[data-insert-sms-var]');
          if (!btn) return;
          const ta = document.getElementById('set-sms-template');
          if (!ta) return;
          const v = btn.dataset.insertSmsVar;
          const start = typeof ta.selectionStart === 'number' ? ta.selectionStart : ta.value.length;
          const end = typeof ta.selectionEnd === 'number' ? ta.selectionEnd : ta.value.length;
          ta.value = ta.value.slice(0, start) + v + ta.value.slice(end);
          ta.focus();
          try { ta.setSelectionRange(start + v.length, start + v.length); } catch (err) {}
          ta.dispatchEvent(new Event('input', { bubbles: true }));
        });

        // Deliver modal backdrop click to close & quick stat card filter
        document.getElementById('deliver-detail-container')?.addEventListener('click', e => {
          if (e.target.id === 'deliver-detail-container') closeMobileDeliverDetail();
        });
        document.querySelectorAll('.deliver-stat-card').forEach(btn => {
          btn.addEventListener('click', () => {
            const f = btn.dataset.filter || 'all';
            if (f === 'archive' || f === 'delivered') {
              if (!isSuperAdmin()) {
                showToast('Kho lưu trữ đơn đã giao chỉ dành cho Admin.', 'error');
                return;
              }
              currentDbView = 'orders';
              const dbFilter = document.getElementById('db-status-filter');
              if (dbFilter) dbFilter.value = 'delivered';
              switchTab('warehouse');
              switchWarehouseHubTab('database');
              return;
            }
            deliverFilter = f;
            renderDeliverList();
          });
        });

        // Apply ready estimate button inside Deliver Detail Modal
        document.getElementById('btn-apply-ready-estimate')?.addEventListener('click', () => {
          const o = orders.find(x => x.id === selectedOrderId);
          if (!o) return;
          const est = calcEstimatedOrderPrice(o);
          o.amount = est;
          o.updatedAt = new Date().toISOString();
          const inp = document.getElementById('dt-amount-input');
          if (inp) inp.value = est > 0 ? est : '';
          safeSetStorage(STORAGE_KEY_ORDERS, orders);
          updatePaymentQRDisplay(o);
          renderDeliverDetail();
          renderDeliverList();
          maybeAutoSyncDrive();
          showToast(`Đã áp dụng tạm tính: ${formatVND(est)}`, 'success');
        });

        // Admin Wage Detail: click staff row to open detail, click close to hide
        document.getElementById('admin-wage-summary-tbody')?.addEventListener('click', e => {
          const row = e.target.closest('[data-admin-wage-staff]');
          if (!row) return;
          const em = row.dataset.adminWageStaff;
          adminSelectedWageStaffEmail = (adminSelectedWageStaffEmail === em) ? null : em;
          renderAdminWagesTab();
        });
        document.getElementById('btn-close-admin-wage-detail')?.addEventListener('click', () => {
          adminSelectedWageStaffEmail = null;
          renderAdminWagesTab();
        });
        document.getElementById('btn-scan-in-deliver').addEventListener('click', openScannerModal);
        document.getElementById('btn-close-scanner').addEventListener('click', closeScannerModal);
        document.getElementById('btn-start-camera').addEventListener('click', startCameraScanner);

        document.getElementById('inp-qr-image').addEventListener('change', e => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = ev => {
            const img = new Image();
            img.onload = () => {
              const canvas = document.getElementById('qr-canvas');
              canvas.width = img.width; canvas.height = img.height;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0);
              const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
              const code = typeof jsQR !== 'undefined' ? jsQR(imgData.data, imgData.width, imgData.height) : null;
              if (code && code.data) handleScannedQRData(code.data);
              else showToast('Không nhận diện được mã QR trong ảnh này.', 'error');
            };
            img.src = ev.target.result;
          };
          reader.readAsDataURL(file);
          e.target.value = '';
        });

        document.getElementById('btn-demo-scan').addEventListener('click', () => {
          if (!orders.length) { showToast('Chưa có đơn hàng nào để quét thử.', 'error'); return; }
          handleScannedQRData(buildOrderQRText(orders[0]));
        });

        document.getElementById('btn-manual-lookup').addEventListener('click', () => {
          const val = document.getElementById('inp-manual-code').value.trim();
          if (!val) { showToast('Vui lòng nhập mã đơn hoặc số điện thoại.', 'error'); return; }
          handleScannedQRData(val);
        });

        // Receive form controls (event delegation for dynamic Service Catalog + inline Kg inputs)
        const itemTypeGridEl = document.getElementById('item-type-grid');
        if (itemTypeGridEl) {
          itemTypeGridEl.addEventListener('click', e => {
            const plusBtn = e.target.closest('.qty-plus');
            if (plusBtn) {
              const key = plusBtn.dataset.key;
              const inp = Array.from(itemTypeGridEl.querySelectorAll('.qty-input')).find(el => el.dataset.key === key);
              if (inp) {
                inp.value = Math.min(99, (parseInt(inp.value, 10) || 0) + 1);
                syncItemCardStyles();
              }
              return;
            }
            const minusBtn = e.target.closest('.qty-minus');
            if (minusBtn) {
              const key = minusBtn.dataset.key;
              const inp = Array.from(itemTypeGridEl.querySelectorAll('.qty-input')).find(el => el.dataset.key === key);
              if (inp) {
                inp.value = Math.max(0, (parseInt(inp.value, 10) || 0) - 1);
                syncItemCardStyles();
              }
            }
          });
          itemTypeGridEl.addEventListener('input', e => {
            if (e.target && (e.target.classList.contains('qty-input') || e.target.classList.contains('recv-kg-input'))) {
              syncItemCardStyles();
            }
          });
        }

        document.getElementById('inp-name').addEventListener('input', e => {
          const val = e.target.value.trim().toLowerCase();
          const matched = orders.find(o => o.customerName.toLowerCase() === val);
          if (matched && !document.getElementById('inp-phone').value.trim()) {
            document.getElementById('inp-phone').value = matched.customerPhone;
          }
          updateLiveLabelPreview();
        });
        document.getElementById('inp-phone').addEventListener('input', updateLiveLabelPreview);
        document.getElementById('inp-due-date').addEventListener('change', updateLiveLabelPreview);
        document.querySelectorAll('.due-period-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            setReceiveDuePeriodUI(btn.dataset.duePeriod);
            updateLiveLabelPreview();
          });
        });
        document.getElementById('inp-note').addEventListener('input', updateLiveLabelPreview);

        document.querySelectorAll('.quick-date-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            document.getElementById('inp-due-date').value = getTodayISO(parseInt(btn.dataset.quickDays, 10) || 0);
            updateLiveLabelPreview();
          });
        });

        document.getElementById('inp-photos').addEventListener('change', async e => {
          const files = Array.from(e.target.files || []);
          let cloudCount = 0;
          const draftId = generateOrderId();
          for (const f of files) {
            if (pendingPhotos.length >= 4) { showToast('Tối đa 4 ảnh mỗi đơn.', 'info'); break; }
            try {
              const res = await processAndStorePhoto(f, {
                orderId: draftId,
                tag: 'before',
                photoCfg: settings.photoStorage,
                secretToken: getPhotoSecretToken()
              });
              if (res && res.src) {
                pendingPhotos.push(res.src);
                if (res.uploaded) cloudCount++;
              }
            } catch (err) {}
          }
          renderPendingPhotos();
          if (cloudCount > 0) showToast(`Đã tải ${cloudCount} ảnh lên Cloud (đồng bộ đa thiết bị)!`, 'success');
          e.target.value = '';
        });

        document.getElementById('photo-preview-list').addEventListener('click', e => {
          const rmBtn = e.target.closest('[data-remove-photo]');
          if (rmBtn) { pendingPhotos.splice(parseInt(rmBtn.dataset.removePhoto, 10), 1); renderPendingPhotos(); return; }
          const img = e.target.closest('[data-zoom]');
          if (img) openLightbox(img.src);
        });

        document.getElementById('btn-reset-form').addEventListener('click', resetReceiveForm);

        // Submit Receive Form (v9.2.0: Khóa chống bấm đúp + lưu clothesKg/serviceWeights + paymentMethod + autoPrice)
        let _isSubmittingOrder = false;
        let _lastOrderSubmitSig = '';
        let _lastOrderSubmitAt = 0;
        document.getElementById('receive-form').addEventListener('submit', e => {
          e.preventDefault();
          if (_isSubmittingOrder) return;
          const name = document.getElementById('inp-name').value.trim();
          const phone = document.getElementById('inp-phone').value.trim();
          const dueDate = document.getElementById('inp-due-date').value;
          const note = document.getElementById('inp-note').value.trim();
          const { items, total, clothesKg, serviceWeights, estimatedAmount } = getFormItems();

          if (!name || !phone) { showToast('Vui lòng nhập đầy đủ Họ tên và Số điện thoại.', 'error'); return; }
          if (total <= 0) { showToast('Vui lòng chọn ít nhất 1 món đồ giặt.', 'error'); return; }

          const submitSig = `${phone}|${total}|${JSON.stringify(items)}`;
          const nowMs = Date.now();
          if (submitSig === _lastOrderSubmitSig && (nowMs - _lastOrderSubmitAt) < 6000) {
            showToast('Đơn hàng này vừa được lưu — đã tự động chặn tạo trùng!', 'info');
            return;
          }
          _isSubmittingOrder = true;
          _lastOrderSubmitSig = submitSig;
          _lastOrderSubmitAt = nowMs;
          setTimeout(() => { _isSubmittingOrder = false; }, 1200);

          const useAutoPrice = Boolean(settings.features && settings.features.autoPrice);
          const newOrder = {
            id: generateOrderId(),
            customerName: name,
            customerPhone: phone,
            items,
            totalQty: total,
            clothesKg: clothesKg || 0,
            serviceWeights: serviceWeights || {},
            receivedAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            dueDate: dueDate || getTodayISO(1),
            duePeriod: document.getElementById('inp-due-period')?.value || 'afternoon',
            note,
            photos: pendingPhotos.slice(),
            status: 'pending',
            amount: (useAutoPrice && estimatedAmount > 0) ? Math.round(estimatedAmount) : 0,
            paid: false,
            paymentMethod: 'cash',
            notifiedAt: null,
            createdBy: (currentSession && currentSession.email) ? currentSession.email : SUPER_ADMIN_EMAIL
          };

          orders.unshift(newOrder);
          safeSetStorage(STORAGE_KEY_ORDERS, orders);
          selectedOrderId = newOrder.id;
          recordReceiveOrderWage(newOrder);

          updateActiveBadges();
          populateCustomerDatalist();
          renderRecentReceived();
          resetReceiveForm();
          maybeAutoSyncDrive();

          showToast(`Đã nhận đơn ${newOrder.id} & tự động tạo phiếu Giao đồ!`, 'success');
          openPrintLabelsModal(newOrder.id);
          if (isQuickPrint1TapEnabled()) {
            executeSmartPrintOrder(newOrder.id);
          }
        });

        document.getElementById('recent-received-list').addEventListener('click', e => {
          const extraBtn = e.target.closest('[data-extra-print]');
          if (extraBtn) { openExtraLabelsModal(extraBtn.dataset.extraPrint, 'reprint'); return; }
          const printBtn = e.target.closest('[data-quick-print]');
          if (printBtn) {
            if (isQuickPrint1TapEnabled()) {
              modalPrintOrderId = printBtn.dataset.quickPrint;
              executeSmartPrintOrder(printBtn.dataset.quickPrint);
            } else {
              openPrintLabelsModal(printBtn.dataset.quickPrint);
            }
            return;
          }
          const viewBtn = e.target.closest('[data-view-order-info]');
          if (viewBtn) { openOrderQuickInfoModal(viewBtn.dataset.viewOrderInfo); return; }
        });
        const recentSearchInp = document.getElementById('recent-received-search');
        if (recentSearchInp) {
          recentSearchInp.addEventListener('input', e => {
            recentReceivedSearchQuery = e.target.value;
            renderRecentReceived();
          });
        }
        const clearRecentSearchBtn = document.getElementById('btn-clear-recent-search');
        if (clearRecentSearchBtn) {
          clearRecentSearchBtn.addEventListener('click', () => {
            recentReceivedSearchQuery = '';
            if (recentSearchInp) recentSearchInp.value = '';
            renderRecentReceived();
          });
        }
        document.getElementById('btn-go-deliver-from-recent').addEventListener('click', () => switchTab('deliver'));

        // Print 60x40 Modal + Smart 1-Tap Print Controls
        document.getElementById('btn-close-print-modal').addEventListener('click', () => document.getElementById('modal-print-labels').classList.add('hidden'));
        document.getElementById('modal-print-labels')?.addEventListener('click', e => {
          if (e.target.id === 'modal-print-labels') document.getElementById('modal-print-labels').classList.add('hidden');
        });
        document.getElementById('btn-smart-primary-print')?.addEventListener('click', () => { if (modalPrintOrderId) executeSmartPrintOrder(modalPrintOrderId); });
        document.getElementById('btn-trigger-print-60x40').addEventListener('click', () => { if (modalPrintOrderId) executePrint60x40(modalPrintOrderId); });
        document.getElementById('btn-print-flashlabel-pdf')?.addEventListener('click', () => { if (modalPrintOrderId) executePrintOrderFlashLabelPdf(modalPrintOrderId); });
        document.getElementById('btn-print-bt-tspl')?.addEventListener('click', () => { if (modalPrintOrderId) executePrintOrderBluetoothA318(modalPrintOrderId); });
        document.querySelectorAll('.quick-print-mode-pill').forEach(btn => {
          btn.addEventListener('click', () => {
            setSavedDevicePrintMode(btn.dataset.quickPrintMode);
            showToast(`Đã chọn kiểu in mặc định: ${getPrintModeMeta(getEffectivePrintMode()).short}`, 'info');
          });
        });
        document.getElementById('set-device-print-mode')?.addEventListener('change', e => {
          setSavedDevicePrintMode(e.target.value);
          showToast(`Đã lưu kiểu in cho máy này: ${getPrintModeMeta(getEffectivePrintMode()).short}`, 'success');
        });
        document.getElementById('chk-quick-print-1tap')?.addEventListener('change', e => {
          setQuickPrint1TapEnabled(Boolean(e.target.checked));
          showToast(e.target.checked ? 'Đã bật In thẳng 1 chạm!' : 'Đã tắt In thẳng 1 chạm (mở xem trước tem).', 'info');
        });
        document.getElementById('btn-modal-bt-quick-status')?.addEventListener('click', async () => {
          if (!navigator.bluetooth) {
            setSavedDevicePrintMode('flashlabel');
            showToast('Trên iPhone/iPad, chỉ cần bấm nút tím để chia sẻ PDF sang app FlashLabel!', 'info');
            return;
          }
          try {
            showToast('Đang kết nối máy in Bluetooth FlashLabel A318 BT...', 'info');
            await ensureA318BluetoothConnected();
            setSavedDevicePrintMode('bt');
            showToast('Đã kết nối máy in FlashLabel A318 BT — sẵn sàng in 1 chạm!', 'success');
          } catch (err) {
            if (err && err.name !== 'NotFoundError') showToast('Chưa nối được A318 BT: ' + (err.message || ''), 'error');
          }
        });
        document.getElementById('btn-ios-share-rescue-close')?.addEventListener('click', () => {
          document.getElementById('ios-share-rescue-bar')?.classList.add('hidden');
        });
        document.getElementById('btn-ios-share-rescue')?.addEventListener('click', async () => {
          if (!_pendingIosShareFile) return;
          try {
            if (navigator.share) {
              await navigator.share(isAppleMobileDevice()
                ? { files: [_pendingIosShareFile] }
                : { files: [_pendingIosShareFile], title: _pendingIosShareTitle || 'In tem FlashLabel' });
              document.getElementById('ios-share-rescue-bar')?.classList.add('hidden');
              showToast('Đã gửi PDF sang ứng dụng FlashLabel!', 'success');
              return;
            }
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
          // If iOS still blocks Web Share, open PDF directly in new tab so user can tap Share -> FlashLabel
          if (_pendingIosShareBlobUrl) {
            window.open(_pendingIosShareBlobUrl, '_blank', 'noopener');
            showToast('Đang mở file PDF — chạm biểu tượng Chia sẻ (↑) rồi chọn app FlashLabel để in!', 'info');
          }
        });
        document.getElementById('btn-ios-open-pdf-direct')?.addEventListener('click', () => {
          if (!_pendingIosShareBlobUrl) return;
          const opened = window.open(_pendingIosShareBlobUrl, '_blank', 'noopener');
          if (!opened) {
            const a = document.createElement('a');
            a.href = _pendingIosShareBlobUrl;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            document.body.appendChild(a);
            a.click();
            a.remove();
          }
          showToast('Trong trang PDF vừa mở, chạm nút Chia sẻ (↑) → chọn FlashLabel để in!', 'info');
        });
        // Persist density & gap immediately on change so Test Print uses them right away
        document.getElementById('set-bt-density')?.addEventListener('change', e => {
          settings.labelTemplates = { ...(settings.labelTemplates || {}), btDensity: Math.min(15, Math.max(1, parseInt(e.target.value, 10) || 10)) };
          safeSetStorage(STORAGE_KEY_SETTINGS, settings);
        });
        document.getElementById('set-bt-gap')?.addEventListener('change', e => {
          const v = parseInt(e.target.value, 10);
          settings.labelTemplates = { ...(settings.labelTemplates || {}), btGapMm: Number.isFinite(v) ? Math.min(10, Math.max(0, v)) : 2 };
          safeSetStorage(STORAGE_KEY_SETTINGS, settings);
        });
        document.getElementById('btn-fallback-open-print-tab')?.addEventListener('click', openFallbackPrintWindow);
        document.getElementById('btn-fallback-retry-print')?.addEventListener('click', () => { if (modalPrintOrderId) executePrint60x40(modalPrintOrderId); });
        document.getElementById('btn-extra-fallback-open-print-tab')?.addEventListener('click', openFallbackPrintWindow);
        document.getElementById('btn-extra-fallback-retry-print')?.addEventListener('click', executePrintExtraLabels);
        const openExtraFromPrintModalBtn = document.getElementById('btn-modal-open-extra-labels');
        if (openExtraFromPrintModalBtn) {
          openExtraFromPrintModalBtn.addEventListener('click', () => {
            document.getElementById('modal-print-labels').classList.add('hidden');
            if (modalPrintOrderId) openExtraLabelsModal(modalPrintOrderId, 'reprint');
          });
        }

        // Extra Labels Modal (In thêm tem bổ sung / thất lạc)
        document.getElementById('btn-close-extra-modal')?.addEventListener('click', () => document.getElementById('modal-extra-labels').classList.add('hidden'));
        document.getElementById('modal-extra-labels')?.addEventListener('click', e => {
          if (e.target.id === 'modal-extra-labels') document.getElementById('modal-extra-labels').classList.add('hidden');
        });
        document.querySelectorAll('.extra-mode-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            extraPrintState.mode = btn.dataset.extraMode === 'supplement' ? 'supplement' : 'reprint';
            extraPrintState.addToOrder = extraPrintState.mode === 'supplement';
            const chkAdd = document.getElementById('chk-extra-add-to-order');
            if (chkAdd) chkAdd.checked = extraPrintState.addToOrder;
            renderExtraLabelsControlsAndPreview();
          });
        });
        document.getElementById('extra-item-type-pills')?.addEventListener('click', e => {
          const btn = e.target.closest('[data-extra-item-type]');
          if (!btn) return;
          extraPrintState.itemType = btn.dataset.extraItemType;
          renderExtraLabelsControlsAndPreview();
        });
        document.getElementById('btn-extra-qty-minus')?.addEventListener('click', () => {
          extraPrintState.itemQty = Math.max(0, (parseInt(extraPrintState.itemQty, 10) || 0) - 1);
          renderExtraLabelsControlsAndPreview();
        });
        document.getElementById('btn-extra-qty-plus')?.addEventListener('click', () => {
          extraPrintState.itemQty = Math.min(30, (parseInt(extraPrintState.itemQty, 10) || 0) + 1);
          renderExtraLabelsControlsAndPreview();
        });
        document.getElementById('inp-extra-label-qty')?.addEventListener('input', e => {
          extraPrintState.itemQty = Math.max(0, Math.min(30, parseInt(e.target.value, 10) || 0));
          renderExtraLabelsControlsAndPreview();
        });
        document.querySelectorAll('.extra-quick-qty').forEach(btn => {
          btn.addEventListener('click', () => {
            extraPrintState.itemQty = parseInt(btn.dataset.extraQuickQty, 10) || 1;
            renderExtraLabelsControlsAndPreview();
          });
        });
        document.getElementById('chk-extra-add-to-order')?.addEventListener('change', e => {
          extraPrintState.addToOrder = Boolean(e.target.checked);
          renderExtraLabelsControlsAndPreview();
        });
        document.getElementById('chk-extra-shop-stub')?.addEventListener('change', e => {
          extraPrintState.includeShopStub = Boolean(e.target.checked);
          renderExtraLabelsControlsAndPreview();
        });
        document.getElementById('chk-extra-cust-stub')?.addEventListener('change', e => {
          extraPrintState.includeCustStub = Boolean(e.target.checked);
          renderExtraLabelsControlsAndPreview();
        });
        document.getElementById('btn-execute-extra-print')?.addEventListener('click', executeSmartPrintExtra);
        document.getElementById('btn-extra-print-flashlabel-pdf')?.addEventListener('click', executePrintExtraFlashLabelPdf);
        document.getElementById('btn-extra-print-bt-tspl')?.addEventListener('click', executePrintExtraBluetoothA318);
        document.getElementById('btn-extra-open-full-modal')?.addEventListener('click', () => {
          document.getElementById('modal-extra-labels').classList.add('hidden');
          if (extraPrintState.orderId) openPrintLabelsModal(extraPrintState.orderId);
        });
        document.getElementById('btn-modal-preview-track').addEventListener('click', () => {
          document.getElementById('modal-print-labels').classList.add('hidden');
          if (modalPrintOrderId) openCustomerTrackingView(modalPrintOrderId, true);
        });
        document.getElementById('btn-deliver-preview-track').addEventListener('click', () => {
          if (selectedOrderId) openCustomerTrackingView(selectedOrderId, true);
        });
        document.getElementById('btn-track-refresh').addEventListener('click', () => {
          if (activeTrackOrderId) {
            openCustomerTrackingView(activeTrackOrderId, activeTrackIsInternalPreview);
            showToast('Đã cập nhật tình trạng mới nhất!', 'info');
          }
        });
        document.getElementById('btn-track-close-back').addEventListener('click', closeCustomerTrackingView);
        window.addEventListener('hashchange', checkHashTrackingRoute);

        document.getElementById('btn-modal-go-deliver').addEventListener('click', () => {
          document.getElementById('modal-print-labels').classList.add('hidden');
          if (modalPrintOrderId) selectedOrderId = modalPrintOrderId;
          switchTab('deliver');
        });

        // Deliver tab filters & group
        const overdueBannerListEl = document.getElementById('deliver-overdue-list');
        if (overdueBannerListEl) {
          overdueBannerListEl.addEventListener('click', e => {
            const cBtn = e.target.closest('[data-overdue-call]');
            if (cBtn) { const o = orders.find(x => x.id === cBtn.dataset.overdueCall); if (o) triggerQuickCall(o); return; }
            const sBtn = e.target.closest('[data-overdue-sms]');
            if (sBtn) { const o = orders.find(x => x.id === sBtn.dataset.overdueSms); if (o) triggerQuickSMS(o); return; }
            const zBtn = e.target.closest('[data-overdue-zalo]');
            if (zBtn) { const o = orders.find(x => x.id === zBtn.dataset.overdueZalo); if (o) triggerQuickZalo(o); return; }
          });
        }
        document.getElementById('deliver-search').addEventListener('input', e => { deliverSearchQuery = e.target.value; renderDeliverList(); });
        document.querySelectorAll('.deliver-filter-btn').forEach(btn => btn.addEventListener('click', () => { deliverFilter = btn.dataset.filter; renderDeliverList(); }));
        document.querySelectorAll('.group-mode-btn').forEach(btn => btn.addEventListener('click', () => { deliverGroupMode = btn.dataset.groupMode; renderDeliverList(); }));

        const deliverListEl = document.getElementById('deliver-order-list');
        // Desktop Drag & Drop giữa các cột trạng thái
        deliverListEl.addEventListener('dragstart', e => {
          const card = e.target.closest('[data-deliver-drag-id]');
          if (!card) return;
          deliverDraggingOrderId = card.dataset.deliverDragId;
          card.classList.add('opacity-50');
          if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', deliverDraggingOrderId);
          }
        });
        deliverListEl.addEventListener('dragend', e => {
          const card = e.target.closest('[data-deliver-drag-id]');
          if (card) card.classList.remove('opacity-50');
          deliverDraggingOrderId = null;
          deliverListEl.querySelectorAll('[data-deliver-drop-status]').forEach(col => col.classList.remove('ring-2', 'ring-sky-500'));
        });
        deliverListEl.addEventListener('dragover', e => {
          const col = e.target.closest('[data-deliver-drop-status]');
          if (!col) return;
          e.preventDefault();
          if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
          col.classList.add('ring-2', 'ring-sky-500');
        });
        deliverListEl.addEventListener('dragleave', e => {
          const col = e.target.closest('[data-deliver-drop-status]');
          if (col && !col.contains(e.relatedTarget)) col.classList.remove('ring-2', 'ring-sky-500');
        });
        deliverListEl.addEventListener('drop', e => {
          const col = e.target.closest('[data-deliver-drop-status]');
          if (!col) return;
          e.preventDefault();
          col.classList.remove('ring-2', 'ring-sky-500');
          const oid = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || deliverDraggingOrderId;
          const targetStatus = col.dataset.deliverDropStatus;
          if (oid && targetStatus) updateOrderStatusQuick(oid, targetStatus);
        });

        deliverListEl.addEventListener('click', e => {
          const qStatusBtn = e.target.closest('[data-quick-status]');
          if (qStatusBtn) {
            e.stopPropagation();
            updateOrderStatusQuick(qStatusBtn.dataset.orderId, qStatusBtn.dataset.quickStatus);
            return;
          }
          const applyEstBtn = e.target.closest('[data-apply-est]');
          if (applyEstBtn) {
            e.stopPropagation();
            const o = orders.find(x => x.id === applyEstBtn.dataset.applyEst);
            if (o) {
              const est = calcEstimatedOrderPrice(o);
              o.amount = est;
              o.updatedAt = new Date().toISOString();
              safeSetStorage(STORAGE_KEY_ORDERS, orders);
              renderDeliverTab();
              maybeAutoSyncDrive();
              showToast(`Đã áp dụng giá đề xuất: ${formatVND(est)}`, 'success');
            }
            return;
          }
          const zoomImg = e.target.closest('[data-card-zoom]');
          if (zoomImg) { e.stopPropagation(); openLightbox(zoomImg.dataset.cardZoom); return; }
          const callBtn = e.target.closest('[data-card-call]');
          if (callBtn) { e.stopPropagation(); const o = orders.find(x => x.id === callBtn.dataset.cardCall); if (o) triggerQuickCall(o); return; }
          const smsBtn = e.target.closest('[data-card-sms]');
          if (smsBtn) { e.stopPropagation(); const o = orders.find(x => x.id === smsBtn.dataset.cardSms); if (o) triggerQuickSMS(o); return; }
          const zaloBtn = e.target.closest('[data-card-zalo]');
          if (zaloBtn) { e.stopPropagation(); const o = orders.find(x => x.id === zaloBtn.dataset.cardZalo); if (o) triggerQuickZalo(o); return; }
          const printBtn = e.target.closest('[data-card-print]');
          if (printBtn) {
            e.stopPropagation();
            if (isQuickPrint1TapEnabled()) {
              modalPrintOrderId = printBtn.dataset.cardPrint;
              executeSmartPrintOrder(printBtn.dataset.cardPrint);
            } else {
              openPrintLabelsModal(printBtn.dataset.cardPrint);
            }
            return;
          }
          const item = e.target.closest('[data-select-order]');
          if (!item) return;
          selectedOrderId = item.dataset.selectOrder;
          renderDeliverList();
          renderDeliverDetail();
          openMobileDeliverDetail();
        });

        document.querySelectorAll('.status-step-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            if (selectedOrderId) updateOrderStatusQuick(selectedOrderId, btn.dataset.setStatus);
          });
        });

        document.getElementById('dt-photos-list').addEventListener('click', e => {
          const img = e.target.closest('[data-lightbox-src]');
          if (img) openLightbox(img.dataset.lightboxSrc);
        });
        document.getElementById('btn-close-lightbox').addEventListener('click', closeLightbox);
        document.getElementById('modal-lightbox').addEventListener('click', e => { if (e.target.id === 'modal-lightbox') closeLightbox(); });

        document.getElementById('btn-notify-sms').addEventListener('click', () => { const o = orders.find(x => x.id === selectedOrderId); if (o) triggerQuickSMS(o); });
        document.getElementById('btn-notify-zalo').addEventListener('click', () => { const o = orders.find(x => x.id === selectedOrderId); if (o) triggerQuickZalo(o); });
        document.getElementById('btn-notify-call').addEventListener('click', () => { const o = orders.find(x => x.id === selectedOrderId); if (o) triggerQuickCall(o); });
        document.getElementById('btn-notify-copy').addEventListener('click', () => {
          const o = orders.find(x => x.id === selectedOrderId);
          if (!o) return;
          copyToClipboard(buildNotificationMessage(o));
          markOrderNotified(o);
          showToast('Đã sao chép nội dung tin nhắn báo khách!', 'success');
        });

        const btnDtExtraPrint = document.getElementById('btn-dt-extra-print');
        if (btnDtExtraPrint) {
          btnDtExtraPrint.addEventListener('click', () => {
            if (!selectedOrderId) return;
            openExtraLabelsModal(selectedOrderId, 'reprint');
          });
        }

        document.getElementById('btn-close-quick-info')?.addEventListener('click', closeOrderQuickInfoModal);
        document.getElementById('btn-qi-close-footer')?.addEventListener('click', closeOrderQuickInfoModal);
        document.getElementById('modal-order-quick-info')?.addEventListener('click', e => {
          if (e.target.id === 'modal-order-quick-info') closeOrderQuickInfoModal();
          const zImg = e.target.closest('[data-qi-zoom]');
          if (zImg) openLightbox(zImg.dataset.qiZoom);
        });
        document.getElementById('btn-qi-open-deliver')?.addEventListener('click', () => {
          if (!quickInfoOrderId || !canDeliver()) return;
          const oid = quickInfoOrderId;
          closeOrderQuickInfoModal();
          selectedOrderId = oid;
          deliverFilter = 'all';
          switchTab('deliver');
          setTimeout(() => { openMobileDeliverDetail(); }, 80);
        });
        document.getElementById('btn-qi-restore-delivered')?.addEventListener('click', () => {
          if (!quickInfoOrderId || !isSuperAdmin()) return;
          if (confirm(`Lấy lại đơn ${quickInfoOrderId} từ Kho lưu trữ về trạng thái "Đã giặt xong" để xử lý tiếp?`)) {
            restoreDeliveredOrderByAdmin(quickInfoOrderId, true);
          }
        });
        document.getElementById('btn-qi-delete-order')?.addEventListener('click', () => {
          if (!quickInfoOrderId || !isSuperAdmin()) return;
          deleteOrderFromArchiveByAdmin(quickInfoOrderId);
        });
        // v9.1.5: Delivered QR Alert modal buttons
        const closeQrdAlert = () => document.getElementById('modal-qr-delivered-alert')?.classList.add('hidden');
        document.getElementById('btn-qrd-close')?.addEventListener('click', closeQrdAlert);
        document.getElementById('btn-qrd-close-x')?.addEventListener('click', closeQrdAlert);
        document.getElementById('btn-qrd-scan-again')?.addEventListener('click', () => {
          closeQrdAlert();
          openScannerModal(scannerLookupMode || 'deliver');
        });
        document.getElementById('btn-qrd-admin-restore')?.addEventListener('click', () => {
          const oid = document.getElementById('modal-qr-delivered-alert')?.dataset.orderId;
          if (!oid || !isSuperAdmin()) return;
          if (confirm(`Lấy lại đơn ${oid} từ Kho lưu trữ về trạng thái "Đã giặt xong" để xử lý tiếp?`)) {
            restoreDeliveredOrderByAdmin(oid, true);
          }
        });
        document.getElementById('btn-qrd-admin-archive')?.addEventListener('click', () => {
          const oid = document.getElementById('modal-qr-delivered-alert')?.dataset.orderId;
          closeQrdAlert();
          if (!oid || !isSuperAdmin()) return;
          currentDbView = 'orders';
          const dbFilter = document.getElementById('db-status-filter');
          if (dbFilter) dbFilter.value = 'delivered';
          const dbSearch = document.getElementById('db-search-input');
          if (dbSearch) dbSearch.value = oid;
          switchTab('warehouse');
          switchWarehouseHubTab('database');
          openOrderQuickInfoModal(oid);
        });
        // v9.1.5: QR Camera Torch & Zoom controls
        document.getElementById('btn-qr-torch')?.addEventListener('click', async () => {
          if (!cameraStream) return;
          const track = cameraStream.getVideoTracks()[0];
          _qrTorchOn = !_qrTorchOn;
          await applyQrCameraEnhancements(track, _qrZoomLevel, _qrTorchOn);
          const lbl = document.getElementById('qr-torch-label');
          if (lbl) lbl.textContent = _qrTorchOn ? 'Tắt đèn' : 'Bật đèn';
        });
        document.getElementById('btn-qr-zoom')?.addEventListener('click', async () => {
          if (!cameraStream) return;
          const track = cameraStream.getVideoTracks()[0];
          const steps = [1, 1.6, 2.2];
          const nextIdx = (steps.indexOf(_qrZoomLevel) + 1) % steps.length;
          _qrZoomLevel = steps[nextIdx];
          const lbl = document.getElementById('qr-zoom-label');
          if (lbl) lbl.textContent = `Zoom ${_qrZoomLevel}×`;
          let appliedHardwareZoom = false;
          if (track && typeof track.getCapabilities === 'function') {
            try {
              const caps = track.getCapabilities() || {};
              if (caps.zoom && typeof caps.zoom.max === 'number' && caps.zoom.max > 1.05) {
                await applyQrCameraEnhancements(track, _qrZoomLevel, _qrTorchOn);
                appliedHardwareZoom = true;
              }
            } catch (_) {}
          }
          const video = document.getElementById('qr-video');
          if (video) {
            video.style.transform = appliedHardwareZoom ? '' : (_qrZoomLevel > 1 ? `scale(${_qrZoomLevel})` : '');
          }
        });

        const dtClothesKgInp = document.getElementById('dt-clothes-kg-input');
        if (dtClothesKgInp) {
          dtClothesKgInp.addEventListener('input', e => {
            const o = orders.find(x => x.id === selectedOrderId);
            if (!o) return;
            const raw = String(e.target.value || '').replace(',', '.');
            const parsed = parseFloat(raw);
            o.clothesKg = (!isNaN(parsed) && parsed > 0) ? Math.round(parsed * 100) / 100 : 0;
            o.updatedAt = new Date().toISOString();
            safeSetStorage(STORAGE_KEY_ORDERS, orders);
            renderDeliverDetail();
            renderDeliverList();
            scheduleDebouncedSync();
          });
        }
        document.getElementById('dt-extra-kg-rows')?.addEventListener('input', e => {
          const inp = e.target && e.target.closest('.dt-extra-kg-input');
          if (!inp) return;
          const svcName = inp.dataset.extraKgSvc;
          const o = orders.find(x => x.id === selectedOrderId);
          if (!o || !svcName) return;
          const parsed = parseFloat(String(inp.value || '').replace(',', '.'));
          setOrderServiceWeight(o, svcName, Number.isFinite(parsed) && parsed > 0 ? parsed : 0);
          o.updatedAt = new Date().toISOString();
          safeSetStorage(STORAGE_KEY_ORDERS, orders);
          renderDeliverDetail();
          renderDeliverList();
          scheduleDebouncedSync();
        });

        document.getElementById('dt-amount-input').addEventListener('input', e => {
          const o = orders.find(x => x.id === selectedOrderId);
          if (!o) return;
          o.amount = Math.max(0, parseInt(e.target.value, 10) || 0);
          o.updatedAt = new Date().toISOString();
          const dsAmt = document.getElementById('ds-amount');
          if (dsAmt) dsAmt.textContent = o.amount > 0 ? formatVND(o.amount) : 'Chưa nhập tiền';
          safeSetStorage(STORAGE_KEY_ORDERS, orders);
          updatePaymentQRDisplay(o);
          renderDeliverList();
          scheduleDebouncedSync();
        });
        document.querySelectorAll('.quick-amt-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const o = orders.find(x => x.id === selectedOrderId);
            if (!o) return;
            o.amount = (Number(o.amount) || 0) + (parseInt(btn.dataset.addAmount, 10) || 0);
            o.updatedAt = new Date().toISOString();
            document.getElementById('dt-amount-input').value = o.amount;
            const dsAmt = document.getElementById('ds-amount');
            if (dsAmt) dsAmt.textContent = o.amount > 0 ? formatVND(o.amount) : 'Chưa nhập tiền';
            safeSetStorage(STORAGE_KEY_ORDERS, orders);
            updatePaymentQRDisplay(o);
            renderDeliverList();
            scheduleDebouncedSync();
          });
        });
        document.getElementById('btn-apply-admin-pricing').addEventListener('click', () => {
          const o = orders.find(x => x.id === selectedOrderId);
          if (!o) return;
          const bd = getEstimatedPriceBreakdown(o);
          const calc = bd.total;
          o.amount = calc;
          o.updatedAt = new Date().toISOString();
          const amtInp = document.getElementById('dt-amount-input');
          if (amtInp) amtInp.value = calc > 0 ? calc : '';
          const dsAmt = document.getElementById('ds-amount');
          if (dsAmt) dsAmt.textContent = calc > 0 ? formatVND(calc) : 'Chưa nhập tiền';
          safeSetStorage(STORAGE_KEY_ORDERS, orders);
          updatePaymentQRDisplay(o);
          renderDeliverDetail();
          renderDeliverList();
          maybeAutoSyncDrive();
          if (bd.missingKg) {
            showToast(`Đã áp dụng ${formatVND(calc)} (Lưu ý: chưa nhập số kg cho dịch vụ cân ký).`, 'info');
          } else {
            showToast(`Đã áp dụng bảng giá Admin: ${formatVND(calc)}`, 'success');
          }
        });
        document.getElementById('btn-clear-amount').addEventListener('click', () => {
          const o = orders.find(x => x.id === selectedOrderId);
          if (!o) return;
          o.amount = 0;
          o.updatedAt = new Date().toISOString();
          document.getElementById('dt-amount-input').value = '';
          const dsAmt = document.getElementById('ds-amount');
          if (dsAmt) dsAmt.textContent = 'Chưa nhập tiền';
          safeSetStorage(STORAGE_KEY_ORDERS, orders);
          updatePaymentQRDisplay(o);
          renderDeliverList();
          scheduleDebouncedSync();
        });
        document.getElementById('dt-paid-toggle').addEventListener('change', e => {
          const o = orders.find(x => x.id === selectedOrderId);
          if (!o) return;
          o.paid = e.target.checked;
          if (!o.paymentMethod) o.paymentMethod = 'cash';
          o.updatedAt = new Date().toISOString();
          safeSetStorage(STORAGE_KEY_ORDERS, orders);
          renderDeliverDetail();
          renderDeliverList();
          maybeAutoSyncDrive();
          showToast(o.paid ? `Đã đánh dấu ĐÃ THANH TOÁN (${getPaymentMethodLabel(o.paymentMethod)})` : 'Đã chuyển sang Chưa thanh toán', 'info');
        });
        document.getElementById('dt-payment-method-group')?.addEventListener('click', e => {
          const btn = e.target.closest('[data-pay-method]');
          if (!btn) return;
          const o = orders.find(x => x.id === selectedOrderId);
          if (!o) return;
          o.paymentMethod = normalizePaymentMethod(btn.dataset.payMethod);
          o.updatedAt = new Date().toISOString();
          safeSetStorage(STORAGE_KEY_ORDERS, orders);
          renderDeliverDetail();
          renderDeliverList();
          maybeAutoSyncDrive();
          showToast(`Hình thức thanh toán: ${getPaymentMethodLabel(o.paymentMethod)}`, 'info');
        });

        document.getElementById('btn-print-delivery-ticket').addEventListener('click', () => { if (selectedOrderId) executeSmartPrintReceipt(selectedOrderId); });
        document.getElementById('btn-receipt-flashlabel-pdf')?.addEventListener('click', () => { if (selectedOrderId) executePrintReceiptFlashLabelPdf(selectedOrderId); });
        document.getElementById('btn-receipt-bt-tspl')?.addEventListener('click', () => { if (selectedOrderId) executePrintReceiptBluetoothA318(selectedOrderId); });
        document.getElementById('btn-test-bt-a318')?.addEventListener('click', executeTestPrintA318BT);
        document.getElementById('btn-reprint-60x40').addEventListener('click', () => { if (selectedOrderId) { if (isQuickPrint1TapEnabled()) executeSmartPrintOrder(selectedOrderId); else openPrintLabelsModal(selectedOrderId); } });
        document.getElementById('btn-sticky-print-label').addEventListener('click', () => {
          const activeOrd = selectedOrderId ? orders.find(x => x.id === selectedOrderId && x.status !== 'delivered') : null;
          if (!activeOrd) { showToast('Hãy chọn 1 khách hàng đang xử lý trước.', 'info'); return; }
          if (isQuickPrint1TapEnabled()) executeSmartPrintOrder(activeOrd.id); else openPrintLabelsModal(activeOrd.id);
        });
        document.getElementById('btn-sticky-print-receipt').addEventListener('click', () => {
          const activeOrd = selectedOrderId ? orders.find(x => x.id === selectedOrderId && x.status !== 'delivered') : null;
          if (!activeOrd) { showToast('Hãy chọn 1 khách hàng đang xử lý trước.', 'info'); return; }
          executeSmartPrintReceipt(activeOrd.id);
        });
        syncSmartPrintUI();
        updateBtPrinterStatusUI(false);
        const toggleDeliverStickyBtn = document.getElementById('btn-toggle-deliver-sticky');
        if (toggleDeliverStickyBtn) {
          toggleDeliverStickyBtn.addEventListener('click', () => {
            const wrap = document.getElementById('deliver-sticky-card-wrap');
            const icon = document.getElementById('icon-toggle-deliver-sticky');
            if (wrap) wrap.classList.toggle('hidden');
            if (icon) icon.classList.toggle('rotate-180');
          });
        }
        document.querySelectorAll('[data-label-preset]').forEach(btn => {
          btn.addEventListener('click', () => {
            const [w, h] = btn.dataset.labelPreset.split('x').map(Number);
            document.getElementById('set-tpl-width').value = w;
            document.getElementById('set-tpl-height').value = h;
            showToast(`Đã chọn khổ tem ${w}×${h}mm — bấm "Lưu cài đặt" để áp dụng.`, 'info');
          });
        });
        document.getElementById('btn-delete-order').addEventListener('click', () => {
          if (settings.features && settings.features.adminOnlyDelete && !isSuperAdmin()) {
            showToast('Chỉ Admin mới có quyền xóa đơn hàng.', 'error');
            return;
          }
          const o = orders.find(x => x.id === selectedOrderId);
          if (!o) return;
          openConfirm('Xóa đơn hàng?', `Bạn có chắc muốn xóa đơn ${o.id} của khách "${o.customerName}"?`, () => {
            markOrderDeletedLocally(o.id);
            orders = orders.filter(x => x.id !== o.id);
            safeSetStorage(STORAGE_KEY_ORDERS, orders);
            selectedOrderId = getFirstActiveOrderId();
            closeMobileDeliverDetail();
            updateActiveBadges();
            renderDeliverTab();
            renderRecentReceived();
            renderAdminWarehouseTab();
            if (currentTab === 'warehouse' && currentWarehouseHubTab === 'database') renderAdminDatabaseTab();
            maybeAutoSyncDrive();
            showToast(`Đã xóa đơn ${o.id}`, 'info');
          });
        });

        document.getElementById('btn-confirm-cancel').addEventListener('click', closeConfirm);
        document.getElementById('btn-confirm-ok').addEventListener('click', () => {
          const cb = confirmCallback;
          closeConfirm();
          if (typeof cb === 'function') cb();
        });

        // Live preview for Order ID format editor
        function updateOrderIdFormatPreview() {
          const prevEl = document.getElementById('order-id-format-preview');
          if (!prevEl) return;
          const draftCfg = {
            prefix: (document.getElementById('set-oid-prefix')?.value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10),
            datePart: document.getElementById('set-oid-date')?.value || 'YYMMDD',
            separator: document.getElementById('set-oid-sep')?.value ?? '-',
            seqDigits: Math.min(5, Math.max(2, parseInt(document.getElementById('set-oid-digits')?.value, 10) || 3)),
            resetDaily: Boolean(document.getElementById('set-oid-reset-daily')?.checked)
          };
          prevEl.textContent = generateOrderId(draftCfg);
        }
        ['set-oid-prefix', 'set-oid-date', 'set-oid-sep', 'set-oid-digits', 'set-oid-reset-daily'].forEach(id => {
          const el = document.getElementById(id);
          if (el) {
            el.addEventListener('input', updateOrderIdFormatPreview);
            el.addEventListener('change', updateOrderIdFormatPreview);
          }
        });

        // Jump straight to Kho Dữ Liệu tab from Admin banner
        const btnOpenDvBanner = document.getElementById('btn-admin-open-data-viewer');
        if (btnOpenDvBanner) btnOpenDvBanner.addEventListener('click', () => switchAdminSubTab('database'));


        // === WAREHOUSE HUB SWITCHER & AFTER-WASH PHOTOS (v8.2.0) ===
        document.querySelectorAll('.wh-hub-btn').forEach(btn => {
          btn.addEventListener('click', () => switchWarehouseHubTab(btn.dataset.whHubTab));
        });

        let pendingAfterPhotoOrderId = null;
        function triggerAddAfterWashPhoto(orderId, useCamera = true) {
          if (!orderId) return;
          pendingAfterPhotoOrderId = orderId;
          const inp = document.getElementById(useCamera ? 'inp-after-photos-camera' : 'inp-after-photos-gallery');
          if (inp) inp.click();
        }
        async function handleAfterWashPhotoFiles(files) {
          if (!pendingAfterPhotoOrderId || !files || !files.length) return;
          const order = orders.find(o => o.id === pendingAfterPhotoOrderId);
          if (!order) return;
          if (!Array.isArray(order.afterPhotos)) order.afterPhotos = [];
          let added = 0;
          let uploadedCloud = 0;
          for (const f of Array.from(files)) {
            if (order.afterPhotos.length >= 6) {
              showToast('Mỗi đơn lưu tối đa 6 ảnh sau giặt để tiết kiệm bộ nhớ.', 'info');
              break;
            }
            try {
              const res = await processAndStorePhoto(f, {
                orderId: order.id,
                tag: 'after',
                photoCfg: settings.photoStorage,
                secretToken: getPhotoSecretToken()
              });
              if (res && res.src) {
                order.afterPhotos.push(res.src);
                added++;
                if (res.uploaded) uploadedCloud++;
              }
            } catch (err) {}
          }
          if (added > 0) {
            order.updatedAt = new Date().toISOString();
            safeSetStorage(STORAGE_KEY_ORDERS, orders);
            renderDeliverDetail();
            renderAdminWarehouseTab();
            renderAdminDatabaseTab();
            maybeAutoSyncDrive();
            showToast(`Đã thêm ${added} ảnh sau giặt${uploadedCloud ? ` (${uploadedCloud} ảnh lên Cloud)` : ''} cho đơn ${order.id}!`, 'success');
          }
          pendingAfterPhotoOrderId = null;
        }
        const inpAfterCam = document.getElementById('inp-after-photos-camera');
        const inpAfterGal = document.getElementById('inp-after-photos-gallery');
        if (inpAfterCam) inpAfterCam.addEventListener('change', async e => { await handleAfterWashPhotoFiles(e.target.files); e.target.value = ''; });
        if (inpAfterGal) inpAfterGal.addEventListener('change', async e => { await handleAfterWashPhotoFiles(e.target.files); e.target.value = ''; });

        const btnDtSnapAfter = document.getElementById('btn-dt-snap-after-photo');
        const btnDtPickAfter = document.getElementById('btn-dt-pick-after-photo');
        if (btnDtSnapAfter) btnDtSnapAfter.addEventListener('click', () => triggerAddAfterWashPhoto(selectedOrderId, true));
        if (btnDtPickAfter) btnDtPickAfter.addEventListener('click', () => triggerAddAfterWashPhoto(selectedOrderId, false));

        const dtAfterList = document.getElementById('dt-after-photos-list');
        if (dtAfterList) {
          dtAfterList.addEventListener('click', e => {
            const delBtn = e.target.closest('[data-del-after-photo]');
            if (delBtn) {
              const o = orders.find(x => x.id === selectedOrderId);
              const idx = parseInt(delBtn.dataset.delAfterPhoto, 10);
              if (o && Array.isArray(o.afterPhotos) && idx >= 0 && idx < o.afterPhotos.length) {
                o.afterPhotos.splice(idx, 1);
                o.updatedAt = new Date().toISOString();
                safeSetStorage(STORAGE_KEY_ORDERS, orders);
                renderDeliverDetail();
                renderAdminWarehouseTab();
                renderAdminDatabaseTab();
                maybeAutoSyncDrive();
                showToast('Đã xóa ảnh sau giặt.', 'info');
              }
              return;
            }
            const img = e.target.closest('[data-lightbox-src]');
            if (img) openLightbox(img.dataset.lightboxSrc);
          });
        }

        // Handle "+" add after-wash photo inside Kho Dữ Liệu table
        const dbTbl = document.getElementById('db-table-container');
        if (dbTbl) {
          dbTbl.addEventListener('click', e => {
            const addBtn = e.target.closest('[data-db-add-after-photo]');
            if (addBtn) triggerAddAfterWashPhoto(addBtn.dataset.dbAddAfterPhoto, false);
          });
        }

        // Auto-save shop settings on input & change (debounced 600ms) so edits never get lost even if user forgets to click Save
        let shopAutoSaveTimer = null;
        const shopFormEl = document.getElementById('settings-form');
        if (shopFormEl) {
          const triggerShopAutoSave = () => {
            clearTimeout(shopAutoSaveTimer);
            shopAutoSaveTimer = setTimeout(() => {
              const sn = document.getElementById('set-shop-name')?.value.trim();
              const sp = document.getElementById('set-shop-phone')?.value.trim();
              if (!sn && !sp) return;
              settings.shopName = sn || settings.shopName;
              settings.shopPhone = sp || settings.shopPhone;
              settings.shopAddress = document.getElementById('set-shop-address')?.value.trim() ?? settings.shopAddress;
              settings.bankId = document.getElementById('set-bank-id')?.value || settings.bankId;
              settings.bankAcc = document.getElementById('set-bank-acc')?.value.trim() ?? settings.bankAcc;
              settings.bankOwner = (document.getElementById('set-bank-owner')?.value.trim() || '').toUpperCase();
              settings.orderIdFormat = {
                prefix: (document.getElementById('set-oid-prefix')?.value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10),
                datePart: document.getElementById('set-oid-date')?.value || 'YYMMDD',
                separator: document.getElementById('set-oid-sep')?.value ?? '-',
                seqDigits: Math.min(5, Math.max(2, parseInt(document.getElementById('set-oid-digits')?.value, 10) || 3)),
                resetDaily: Boolean(document.getElementById('set-oid-reset-daily')?.checked)
              };
              if (document.getElementById('set-tpl-width')) {
                settings.labelTemplates = readLabelTemplateConfigFromForm();
                renderAdminLabelLivePreview();
              }
              settings.smsTemplate = document.getElementById('set-sms-template')?.value.trim() || settings.smsTemplate;
              saveSettingsSafe(true);
              applyShopBranding();
              maybeAutoSyncDrive();
            }, 600);
          };
          shopFormEl.addEventListener('input', (ev) => {
            if (ev && ev.target && String(ev.target.id || '').startsWith('set-tpl-')) renderAdminLabelLivePreview();
            triggerShopAutoSave();
          });
          shopFormEl.addEventListener('change', (ev) => {
            if (ev && ev.target && String(ev.target.id || '').startsWith('set-tpl-')) {
              if (ev.target.id === 'set-tpl-calendar-mode') {
                settings.labelTemplates = readLabelTemplateConfigFromForm();
                try { updateLiveLabelPreview(); renderRecentReceived(); renderDeliverTab(); } catch (_) {}
              }
              renderAdminLabelLivePreview();
            }
            triggerShopAutoSave();
          });
          document.querySelectorAll('[data-admin-preview-kind]').forEach(btn => {
            btn.addEventListener('click', () => {
              const kind = btn.getAttribute('data-admin-preview-kind') || 'item';
              window.__adminLabelPreviewKind = kind;
              document.querySelectorAll('[data-admin-preview-kind]').forEach(b => {
                const active = b.getAttribute('data-admin-preview-kind') === kind;
                b.className = active
                  ? 'px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-sky-600 text-white shadow-2xs transition-all'
                  : 'px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 transition-all';
              });
              renderAdminLabelLivePreview();
            });
          });
                    document.getElementById('btn-reset-label-customizer')?.addEventListener('click', () => {
            settings.labelTemplates = { ...DEFAULT_SETTINGS.labelTemplates, btDensity: settings.labelTemplates?.btDensity || 10, btGapMm: settings.labelTemplates?.btGapMm ?? 2 };
            saveSettingsSafe(true);
            renderSettingsTab();
            showToast('Đã đặt lại cấu hình mẫu tem về mặc định!', 'info');
          });
        }

        // === WAREHOUSE SHELF MANAGEMENT EVENTS (v8.1.0) ===
        const btnOpenWhBanner = document.getElementById('btn-admin-open-warehouse-banner');
        if (btnOpenWhBanner) btnOpenWhBanner.addEventListener('click', () => switchAdminSubTab('warehouse'));

        const btnDtOpenWh = document.getElementById('btn-dt-open-warehouse');
        if (btnDtOpenWh) {
          btnDtOpenWh.addEventListener('click', () => {
            const o = orders.find(x => x.id === selectedOrderId);
            closeMobileDeliverDetail();
            switchTab('warehouse');
            switchWarehouseHubTab('shelves');
            if (o) focusWarehouseOrderLookup(o);
          });
        }

        const whSearchInp = document.getElementById('wh-search-input');
        if (whSearchInp) {
          whSearchInp.addEventListener('input', () => {
            whHighlightedOrderId = null;
            renderAdminWarehouseTab();
          });
        }
        const btnWhClearSearch = document.getElementById('btn-wh-clear-search');
        if (btnWhClearSearch) {
          btnWhClearSearch.addEventListener('click', () => {
            if (whSearchInp) whSearchInp.value = '';
            whHighlightedOrderId = null;
            const b = document.getElementById('wh-lookup-banner');
            if (b) b.classList.add('hidden');
            renderAdminWarehouseTab();
          });
        }

        const btnWhScanQr = document.getElementById('btn-wh-scan-qr');
        if (btnWhScanQr) btnWhScanQr.addEventListener('click', () => openScannerModal('warehouse'));

        const btnWhLookupClose = document.getElementById('btn-wh-lookup-close');
        if (btnWhLookupClose) {
          btnWhLookupClose.addEventListener('click', () => {
            const b = document.getElementById('wh-lookup-banner');
            if (b) b.classList.add('hidden');
            whHighlightedOrderId = null;
            renderAdminWarehouseTab();
          });
        }
        const btnWhLookupOpenOrder = document.getElementById('btn-wh-lookup-open-order');
        if (btnWhLookupOpenOrder) {
          btnWhLookupOpenOrder.addEventListener('click', () => {
            const oid = btnWhLookupOpenOrder.dataset.orderId;
            if (!oid) return;
            selectedOrderId = oid;
            deliverFilter = 'all';
            deliverSearchQuery = '';
            const ds = document.getElementById('deliver-search');
            if (ds) ds.value = '';
            switchTab('deliver');
            setTimeout(() => { openMobileDeliverDetail(); }, 80);
          });
        }

        const whChkWashing = document.getElementById('wh-chk-include-washing');
        if (whChkWashing) whChkWashing.addEventListener('change', renderAdminWarehouseTab);

        const btnWhCancelPick = document.getElementById('btn-wh-cancel-pick');
        if (btnWhCancelPick) {
          btnWhCancelPick.addEventListener('click', () => {
            whSelectedOrderId = null;
            renderAdminWarehouseTab();
          });
        }

        // Toggle Add Shelf Form
        const btnWhToggleAdd = document.getElementById('btn-wh-toggle-add-shelf');
        const whShelfForm = document.getElementById('wh-shelf-form');
        const btnWhCancelForm = document.getElementById('btn-wh-cancel-shelf-form');
        if (btnWhToggleAdd && whShelfForm) {
          btnWhToggleAdd.addEventListener('click', () => {
            const isHidden = whShelfForm.classList.contains('hidden');
            if (isHidden) {
              const shelves = getWarehouseShelves();
              const nextLetter = String.fromCharCode(65 + (shelves.length % 26));
              document.getElementById('wh-edit-shelf-id').value = '';
              document.getElementById('wh-inp-shelf-name').value = `Kệ ${nextLetter}`;
              document.getElementById('wh-inp-shelf-levels').value = '4';
              document.getElementById('wh-inp-shelf-color').value = ['sky','emerald','amber','violet','rose','slate'][shelves.length % 6];
              document.getElementById('wh-inp-shelf-note').value = '';
              document.getElementById('wh-shelf-form-title').textContent = 'Thêm kệ kho mới';
              document.getElementById('wh-shelf-submit-label').textContent = 'Lưu kệ mới';
              whShelfForm.classList.remove('hidden');
              document.getElementById('wh-inp-shelf-name').focus();
            } else {
              whShelfForm.classList.add('hidden');
            }
          });
        }
        if (btnWhCancelForm && whShelfForm) {
          btnWhCancelForm.addEventListener('click', () => whShelfForm.classList.add('hidden'));
        }
        if (whShelfForm) {
          whShelfForm.addEventListener('submit', e => {
            e.preventDefault();
            const editId = document.getElementById('wh-edit-shelf-id').value.trim();
            const name = document.getElementById('wh-inp-shelf-name').value.trim();
            const levels = Math.max(1, Math.min(8, parseInt(document.getElementById('wh-inp-shelf-levels').value, 10) || 4));
            const color = document.getElementById('wh-inp-shelf-color').value || 'sky';
            const note = document.getElementById('wh-inp-shelf-note').value.trim();
            if (!name) return;
            const shelves = getWarehouseShelves();
            if (editId) {
              const sh = shelves.find(s => s.id === editId);
              if (sh) {
                sh.name = name;
                sh.levels = levels;
                sh.color = color;
                sh.note = note;
                // Clamp any orders placed higher than new level count
                orders.forEach(o => {
                  if (o.shelfLocation && o.shelfLocation.shelfId === editId) {
                    o.shelfLocation.shelfName = name;
                    if (o.shelfLocation.level > levels) o.shelfLocation.level = levels;
                    o.updatedAt = new Date().toISOString();
                  }
                });
                safeSetStorage(STORAGE_KEY_ORDERS, orders);
                showToast(`Đã cập nhật ${name} (${levels} tầng)`, 'success');
              }
            } else {
              shelves.push({ id: 'shelf_' + Date.now(), name, levels, color, note });
              showToast(`Đã thêm ${name} (${levels} tầng) vào sơ đồ kho!`, 'success');
            }
            settings.warehouseShelves = shelves;
            saveSettingsSafe(true);
            maybeAutoSyncDrive();
            whShelfForm.classList.add('hidden');
            renderAdminWarehouseTab();
            renderDeliverTab();
          });
        }

        // Event delegation for Drag-and-Drop + Tap-to-place + Edit/Delete Shelf inside #admin-sub-warehouse
        const whPanel = document.getElementById('admin-sub-warehouse');
        if (whPanel) {
          whPanel.addEventListener('dragstart', e => {
            const chip = e.target.closest('[data-wh-order-id]');
            if (!chip) return;
            whDraggingOrderId = chip.dataset.whOrderId;
            chip.classList.add('wh-dragging');
            if (e.dataTransfer) {
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', whDraggingOrderId);
            }
          });

          whPanel.addEventListener('dragend', e => {
            const chip = e.target.closest('[data-wh-order-id]');
            if (chip) chip.classList.remove('wh-dragging');
            whDraggingOrderId = null;
            whPanel.querySelectorAll('.wh-drop-over').forEach(el => el.classList.remove('wh-drop-over'));
          });

          whPanel.addEventListener('dragover', e => {
            const tier = e.target.closest('[data-wh-drop-shelf]');
            const unZone = e.target.closest('#wh-unassigned-zone');
            if (tier || unZone) {
              e.preventDefault();
              if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
              if (tier) tier.classList.add('wh-drop-over');
              if (unZone) unZone.classList.add('bg-sky-50');
            }
          });

          whPanel.addEventListener('dragleave', e => {
            const tier = e.target.closest('[data-wh-drop-shelf]');
            if (tier && !tier.contains(e.relatedTarget)) tier.classList.remove('wh-drop-over');
            const unZone = e.target.closest('#wh-unassigned-zone');
            if (unZone && !unZone.contains(e.relatedTarget)) unZone.classList.remove('bg-sky-50');
          });

          whPanel.addEventListener('drop', e => {
            const tier = e.target.closest('[data-wh-drop-shelf]');
            const unZone = e.target.closest('#wh-unassigned-zone');
            if (!tier && !unZone) return;
            e.preventDefault();
            whPanel.querySelectorAll('.wh-drop-over').forEach(el => el.classList.remove('wh-drop-over'));
            const uz = document.getElementById('wh-unassigned-zone');
            if (uz) uz.classList.remove('bg-sky-50');
            const oid = (e.dataTransfer && e.dataTransfer.getData('text/plain')) || whDraggingOrderId;
            if (!oid) return;
            if (tier) {
              assignOrderToShelf(oid, tier.dataset.whDropShelf, Number(tier.dataset.whDropLevel));
            } else if (unZone) {
              removeOrderFromShelf(oid);
            }
          });

          // Mobile Touch: Tap = open order details, Long-press (~300ms) + drag = move order onto shelf tier
          let whTouchTimer = null;
          let whTouchActive = false;
          let whTouchOid = null;
          let whTouchChip = null;
          let whTouchGhost = null;
          let whTouchBanner = null;
          let whTouchStartX = 0;
          let whTouchStartY = 0;
          let whTouchLastX = 0;
          let whTouchLastY = 0;
          let whTouchScrollRaf = null;
          let suppressNextWhClick = false;

          const clearWhTouchHighlights = () => {
            whPanel.querySelectorAll('.wh-drop-over').forEach(el => el.classList.remove('wh-drop-over'));
            const uz = document.getElementById('wh-unassigned-zone');
            if (uz) uz.classList.remove('bg-sky-50');
          };

          const cleanupWhTouchDrag = () => {
            if (whTouchTimer) { clearTimeout(whTouchTimer); whTouchTimer = null; }
            if (whTouchScrollRaf) { cancelAnimationFrame(whTouchScrollRaf); whTouchScrollRaf = null; }
            if (whTouchChip) { whTouchChip.classList.remove('wh-dragging'); whTouchChip = null; }
            if (whTouchGhost) { whTouchGhost.remove(); whTouchGhost = null; }
            if (whTouchBanner) { whTouchBanner.remove(); whTouchBanner = null; }
            clearWhTouchHighlights();
            whTouchActive = false;
            whTouchOid = null;
          };

          const updateWhTouchTarget = (clientX, clientY) => {
            clearWhTouchHighlights();
            const el = document.elementFromPoint(clientX, clientY);
            if (!el) return null;
            const tier = el.closest('[data-wh-drop-shelf]');
            if (tier) {
              tier.classList.add('wh-drop-over');
              return { type: 'tier', el: tier };
            }
            const unZone = el.closest('#wh-unassigned-zone');
            if (unZone) {
              unZone.classList.add('bg-sky-50');
              return { type: 'unassigned', el: unZone };
            }
            return null;
          };

          const runWhAutoScroll = () => {
            if (!whTouchActive) { whTouchScrollRaf = null; return; }
            const edge = 75;
            const vh = window.innerHeight || 700;
            let dy = 0;
            if (whTouchLastY < edge) dy = -Math.ceil(((edge - whTouchLastY) / edge) * 14);
            else if (whTouchLastY > vh - edge) dy = Math.ceil(((whTouchLastY - (vh - edge)) / edge) * 14);
            if (dy !== 0) {
              window.scrollBy(0, dy);
              updateWhTouchTarget(whTouchLastX, whTouchLastY);
            }
            whTouchScrollRaf = requestAnimationFrame(runWhAutoScroll);
          };

          whPanel.addEventListener('touchstart', e => {
            if (!isSuperAdmin()) return;
            if (!e.touches || e.touches.length !== 1) { cleanupWhTouchDrag(); return; }
            // Ignore interactive buttons/images inside the chip
            if (e.target.closest('button, a, input, [data-wh-zoom], [data-wh-remove], [data-wh-info], [data-wh-add-after-photo], [data-wh-inspect]')) return;
            const chip = e.target.closest('[data-wh-order-id]');
            if (!chip) return;

            cleanupWhTouchDrag();
            const t = e.touches[0];
            whTouchStartX = whTouchLastX = t.clientX;
            whTouchStartY = whTouchLastY = t.clientY;
            whTouchOid = chip.dataset.whOrderId;
            whTouchChip = chip;

            whTouchTimer = setTimeout(() => {
              whTouchTimer = null;
              if (!whTouchChip || !whTouchOid) return;
              whTouchActive = true;
              suppressNextWhClick = true;
              try { if (navigator.vibrate) navigator.vibrate(25); } catch {}
              whTouchChip.classList.add('wh-dragging');

              // Create floating ghost clone
              const ghost = whTouchChip.cloneNode(true);
              ghost.classList.remove('wh-dragging', 'wh-selected-chip', 'wh-chip-found');
              ghost.classList.add('wh-touch-ghost');
              ghost.style.left = `${whTouchLastX}px`;
              ghost.style.top = `${whTouchLastY}px`;
              document.body.appendChild(ghost);
              whTouchGhost = ghost;

              // Create top guidance banner
              const ord = orders.find(o => o.id === whTouchOid);
              const banner = document.createElement('div');
              banner.className = 'wh-touch-drag-banner';
              banner.textContent = `Đang kéo: ${ord ? ord.customerName : whTouchOid} — thả vào tầng kệ để xếp`;
              document.body.appendChild(banner);
              whTouchBanner = banner;

              updateWhTouchTarget(whTouchLastX, whTouchLastY);
              whTouchScrollRaf = requestAnimationFrame(runWhAutoScroll);
            }, 300);
          }, { passive: true });

          whPanel.addEventListener('touchmove', e => {
            if (!whTouchTimer && !whTouchActive) return;
            if (!e.touches || e.touches.length !== 1) { cleanupWhTouchDrag(); return; }
            const t = e.touches[0];
            whTouchLastX = t.clientX;
            whTouchLastY = t.clientY;

            if (!whTouchActive) {
              // Cancel long-press if user moves finger to scroll
              if (Math.hypot(t.clientX - whTouchStartX, t.clientY - whTouchStartY) > 10) {
                cleanupWhTouchDrag();
              }
              return;
            }

            e.preventDefault();
            if (whTouchGhost) {
              whTouchGhost.style.left = `${t.clientX}px`;
              whTouchGhost.style.top = `${t.clientY}px`;
            }
            updateWhTouchTarget(t.clientX, t.clientY);
          }, { passive: false });

          const finishWhTouchDrag = (e) => {
            if (!whTouchActive) {
              cleanupWhTouchDrag();
              return;
            }
            e.preventDefault();
            const touch = (e.changedTouches && e.changedTouches[0]) || null;
            const dropX = touch ? touch.clientX : whTouchLastX;
            const dropY = touch ? touch.clientY : whTouchLastY;
            const oid = whTouchOid;
            const target = updateWhTouchTarget(dropX, dropY);
            cleanupWhTouchDrag();

            if (oid && target) {
              if (target.type === 'tier') {
                assignOrderToShelf(oid, target.el.dataset.whDropShelf, Number(target.el.dataset.whDropLevel));
              } else if (target.type === 'unassigned') {
                removeOrderFromShelf(oid);
              }
            }
            setTimeout(() => { suppressNextWhClick = false; }, 350);
          };

          whPanel.addEventListener('touchend', finishWhTouchDrag, { passive: false });
          whPanel.addEventListener('touchcancel', () => {
            cleanupWhTouchDrag();
            setTimeout(() => { suppressNextWhClick = false; }, 200);
          });

          whPanel.addEventListener('click', e => {
            const btnEdit = e.target.closest('[data-wh-edit-shelf]');
            if (btnEdit) { openShelfFormForEdit(btnEdit.dataset.whEditShelf); return; }

            const btnDel = e.target.closest('[data-wh-del-shelf]');
            if (btnDel) { deleteWarehouseShelf(btnDel.dataset.whDelShelf); return; }

            const btnRem = e.target.closest('[data-wh-remove]');
            if (btnRem) { e.stopPropagation(); removeOrderFromShelf(btnRem.dataset.whRemove); return; }

            const zoomImg = e.target.closest('[data-wh-zoom]');
            if (zoomImg) { e.stopPropagation(); openLightbox(zoomImg.dataset.whZoom); return; }

            const btnAddAfter = e.target.closest('[data-wh-add-after-photo]');
            if (btnAddAfter) { e.stopPropagation(); triggerAddAfterWashPhoto(btnAddAfter.dataset.whAddAfterPhoto, true); return; }

            const btnInsp = e.target.closest('[data-wh-inspect]');
            if (btnInsp) {
              e.stopPropagation();
              selectedOrderId = btnInsp.dataset.whInspect;
              deliverFilter = 'all';
              switchTab('deliver');
              setTimeout(() => { openMobileDeliverDetail(); }, 80);
              return;
            }

            const btnInfo = e.target.closest('[data-wh-info]');
            if (btnInfo) {
              e.stopPropagation();
              openOrderQuickInfoModal(btnInfo.dataset.whInfo);
              return;
            }

            const chip = e.target.closest('[data-wh-order-id]');
            if (chip) {
              if (suppressNextWhClick) return;
              const oid = chip.dataset.whOrderId;
              openOrderQuickInfoModal(oid);
              return;
            }

            const tier = e.target.closest('[data-wh-drop-shelf]');
            if (tier && whSelectedOrderId) {
              assignOrderToShelf(whSelectedOrderId, tier.dataset.whDropShelf, Number(tier.dataset.whDropLevel));
              return;
            }
          });
        }

        // Shop settings form (always stamps _updatedAt, dual-saves backup & pushes immediately to Drive)
        document.getElementById('settings-form').addEventListener('submit', e => {
          e.preventDefault();
          settings = {
            ...settings,
            shopName: document.getElementById('set-shop-name').value.trim() || DEFAULT_SETTINGS.shopName,
            shopPhone: document.getElementById('set-shop-phone').value.trim() || DEFAULT_SETTINGS.shopPhone,
            shopAddress: document.getElementById('set-shop-address').value.trim(),
            bankId: document.getElementById('set-bank-id').value,
            bankAcc: document.getElementById('set-bank-acc').value.trim(),
            bankOwner: document.getElementById('set-bank-owner').value.trim().toUpperCase(),
            adminEmail: SUPER_ADMIN_EMAIL,
            orderIdFormat: {
              prefix: (document.getElementById('set-oid-prefix')?.value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10),
              datePart: document.getElementById('set-oid-date')?.value || 'YYMMDD',
              separator: document.getElementById('set-oid-sep')?.value ?? '-',
              seqDigits: Math.min(5, Math.max(2, parseInt(document.getElementById('set-oid-digits')?.value, 10) || 3)),
              resetDaily: Boolean(document.getElementById('set-oid-reset-daily')?.checked)
            },
            labelTemplates: readLabelTemplateConfigFromForm(),
            smsTemplate: document.getElementById('set-sms-template').value.trim() || DEFAULT_SETTINGS.smsTemplate
          };
          saveSettingsSafe(true);
          applyShopBranding();
          maybeAutoSyncDrive();
          if (loadRtdbConfig().url) pushShopSyncToFirebaseRTDB(true, false);
          showToast('Đã lưu & đồng bộ cài đặt cửa tiệm, VietQR & định dạng mã đơn!', 'success');
          if (loadGitHubConfig().token) pushShopSyncToGitHub(true);
        });

        // Direct Admin OTA Update buttons (ZIP/HTML -> Google Drive -> All devices)
        const inpOtaFile = document.getElementById('inp-ota-file');
        if (inpOtaFile) {
          inpOtaFile.addEventListener('change', e => {
            const f = e.target.files && e.target.files[0];
            if (f) handleOtaFileUpload(f);
            e.target.value = '';
          });
        }
        document.getElementById('btn-rtdb-save-config')?.addEventListener('click', async () => {
          const urlVal = document.getElementById('rtdb-url-input')?.value || '';
          const roomVal = document.getElementById('rtdb-room-input')?.value || DEFAULT_RTDB_CONFIG.room;
          const authVal = document.getElementById('rtdb-auth-input')?.value || '';
          const autoProv = document.getElementById('rtdb-auto-provision-toggle')?.checked !== false;
          const saved = saveRtdbConfig({ url: urlVal, room: roomVal, auth: authVal, enabled: true, autoProvision: autoProv });
          await flushAllDataToVaultIDB().catch(() => {});
          if (saved.url) {
            showToast('⚡ Đã lưu & bật đồng bộ Thời Gian Thực (<1 giây)! Đang phát cấu hình...', 'info');
            await pullShopSyncFromFirebaseRTDB(true);
            await pushShopSyncToFirebaseRTDB(false, false);
            if (autoProv && loadGitHubConfig().token) {
              pushShopSyncToGitHub(true).catch(() => {});
            }
          } else {
            stopFirebaseRealtimeStream();
            showToast('Đã tắt đồng bộ Realtime (URL đang trống).', 'info');
          }
        });
        document.getElementById('btn-rtdb-test-conn')?.addEventListener('click', async () => {
          const urlVal = document.getElementById('rtdb-url-input')?.value || '';
          const roomVal = document.getElementById('rtdb-room-input')?.value || DEFAULT_RTDB_CONFIG.room;
          const authVal = document.getElementById('rtdb-auth-input')?.value || '';
          if (!urlVal.trim()) { showToast('Vui lòng dán Firebase Database URL trước!', 'error'); return; }
          const autoProv = document.getElementById('rtdb-auto-provision-toggle')?.checked !== false;
          saveRtdbConfig({ url: urlVal, room: roomVal, auth: authVal, enabled: true, autoProvision: autoProv });
          showToast('Đang kiểm tra kết nối Firebase Realtime...', 'info');
          await pullShopSyncFromFirebaseRTDB(true);
          const ok = await pushShopSyncToFirebaseRTDB(false, false);
          if (ok) startFirebaseRealtimeStream();
        });

        const btnGhSave = document.getElementById('btn-gh-save-config');
        if (btnGhSave) {
          btnGhSave.addEventListener('click', () => {
            saveGitHubConfig({
              repo: document.getElementById('gh-repo-input')?.value || DEFAULT_GH_CONFIG.repo,
              branch: document.getElementById('gh-branch-input')?.value || 'main',
              token: document.getElementById('gh-token-input')?.value || '',
              autoPush: Boolean(document.getElementById('gh-auto-push-toggle')?.checked)
            });
            showToast('Đã lưu cấu hình tự động đẩy GitHub trên máy Admin!', 'success');
          });
        }
        const btnGhTest = document.getElementById('btn-gh-test-conn');
        if (btnGhTest) btnGhTest.addEventListener('click', testGitHubConnection);
        const btnCheckRemoteUpd = document.getElementById('btn-check-remote-update');
        if (btnCheckRemoteUpd) btnCheckRemoteUpd.addEventListener('click', () => checkRemoteVersionAndAutoUpdate(true));
        const btnGhPushCurrent = document.getElementById('btn-gh-push-current');
        if (btnGhPushCurrent) btnGhPushCurrent.addEventListener('click', pushCurrentRunningAppToGitHub);
        const btnOtaReset = document.getElementById('btn-ota-reset');
        if (btnOtaReset) {
          btnOtaReset.addEventListener('click', () => {
            openConfirm('Gỡ bản cập nhật OTA?', 'Ứng dụng sẽ quay về bản gốc đang lưu trên GitHub Pages (dữ liệu đơn hàng và lương vẫn giữ nguyên).', async () => {
              await clearOtaBundleLocal();
              showToast('Đã gỡ bản OTA, đang tải lại bản gốc...', 'info');
              setTimeout(() => window.location.reload(), 600);
            });
          });
        }



        // Export / Import JSON & Clear all
        document.getElementById('btn-export-json').addEventListener('click', () => {
          const payload = { app: 'GiatUiPro', version: APP_VERSION, admin: SUPER_ADMIN_EMAIL, exportedAt: new Date().toISOString(), settings, staffAccounts, orders, wageLogs, deletedOrderIds, deletedWageIds, deletedAccountEmails };
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url; a.download = `giat-ui-backup-${getTodayISO(0)}.json`;
          document.body.appendChild(a); a.click(); document.body.removeChild(a);
          setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 10000);
          showToast('Đã tải xuống file sao lưu dữ liệu (.json)!', 'success');
        });

        document.getElementById('inp-import-json').addEventListener('change', e => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = ev => {
            try {
              const data = JSON.parse(ev.target.result);
              if (!Array.isArray(data.orders)) throw new Error('File không đúng định dạng sao lưu.');
              orders = data.orders;
              if (data.deletedOrderIds && typeof data.deletedOrderIds === 'object') {
                deletedOrderIds = pruneOldDeletedIds(data.deletedOrderIds);
                safeSetStorage(STORAGE_KEY_DELETED_IDS, deletedOrderIds);
              }
              if (data.deletedWageIds && typeof data.deletedWageIds === 'object') {
                deletedWageIds = pruneOldDeletedIds(data.deletedWageIds);
                safeSetStorage(STORAGE_KEY_DELETED_WAGES, deletedWageIds);
              }
              if (data.deletedAccountEmails && typeof data.deletedAccountEmails === 'object') {
                deletedAccountEmails = pruneOldDeletedIds(data.deletedAccountEmails);
                safeSetStorage(STORAGE_KEY_DELETED_ACCOUNTS, deletedAccountEmails);
              }
              if (Array.isArray(data.staffAccounts)) {
                staffAccounts = data.staffAccounts.map(a => ({ ...a, role: 'receive_only' }));
                safeSetStorage(STORAGE_KEY_ACCOUNTS, staffAccounts);
              }
              if (Array.isArray(data.wageLogs)) {
                wageLogs = data.wageLogs;
                safeSetStorage(STORAGE_KEY_WAGES, wageLogs);
              }
              if (data.settings) {
                settings = {
                  ...DEFAULT_SETTINGS,
                  ...settings,
                  ...data.settings,
                  adminEmail: SUPER_ADMIN_EMAIL,
                  orderIdFormat: { ...DEFAULT_SETTINGS.orderIdFormat, ...(settings.orderIdFormat || {}), ...(data.settings.orderIdFormat || {}) },
                  labelTemplates: { ...DEFAULT_SETTINGS.labelTemplates, ...(settings.labelTemplates || {}), ...(data.settings.labelTemplates || {}) },
                  prices: { ...DEFAULT_SETTINGS.prices, ...(settings.prices || {}), ...(data.settings.prices || {}) },
                  wageRates: { ...DEFAULT_SETTINGS.wageRates, ...(settings.wageRates || {}), ...(data.settings.wageRates || {}) },
                  features: { ...DEFAULT_SETTINGS.features, ...(settings.features || {}), ...(data.settings.features || {}) },
                  warehouseShelves: Array.isArray(data.settings.warehouseShelves) && data.settings.warehouseShelves.length ? data.settings.warehouseShelves : getWarehouseShelves()
                };
                saveSettingsSafe(true);
              }
              safeSetStorage(STORAGE_KEY_ORDERS, orders);
              selectedOrderId = getFirstActiveOrderId();
              flushAllDataToVaultIDB();
              maybeAutoSyncDrive();
              applyShopBranding();
              applyFeatureFlags();
              updateActiveBadges();
              populateCustomerDatalist();
              renderSettingsTab();
              showToast(`Đã khôi phục thành công ${orders.length} đơn hàng!`, 'success');
            } catch (err) {
              showToast('Lỗi đọc file sao lưu: ' + err.message, 'error');
            }
          };
          reader.readAsText(file);
          e.target.value = '';
        });

        document.getElementById('btn-clear-all-data').addEventListener('click', () => {
          openConfirm('Xóa toàn bộ đơn hàng?', 'Tất cả đơn hàng đã lưu sẽ bị xóa sạch (cài đặt và tài khoản nhân viên vẫn giữ nguyên).', () => {
            const nowTs = Date.now();
            orders.forEach(o => { if (o && o.id) deletedOrderIds[o.id] = nowTs; });
            deletedOrderIds = pruneOldDeletedIds(deletedOrderIds);
            safeSetStorage(STORAGE_KEY_DELETED_IDS, deletedOrderIds);
            orders = [];
            selectedOrderId = null;
            safeSetStorage(STORAGE_KEY_ORDERS, orders);
            safeRemoveStorage(STORAGE_KEY_EMERGENCY_BACKUP);
            closeMobileDeliverDetail();
            updateActiveBadges();
            renderSettingsTab();
            renderRecentReceived();
            renderDeliverTab();
            renderAdminWarehouseTab();
            flushAllDataToVaultIDB().catch(() => {});
            maybeAutoSyncDrive();
            showToast('Đã xóa toàn bộ đơn hàng.', 'info');
          });
        });
      }

      function openLightbox(src) {
        document.getElementById('lightbox-img').src = src;
        document.getElementById('modal-lightbox').classList.remove('hidden');
      }

      function closeLightbox() {
        document.getElementById('modal-lightbox').classList.add('hidden');
        document.getElementById('lightbox-img').src = '';
      }

      // ============================================================
      // 16. INIT
      // ============================================================
      function init() {
        // Fast-path: #print-sheet= route on iOS Safari AirPrint opens immediately with zero background hydration overhead
        if (checkHashPrintSheetRoute()) return;
        // Thu hồi phiên cũ nếu từng đăng nhập bằng tài khoản nhân viên mặc định hoặc nút thử nhanh
        if (currentSession && currentSession.role !== 'admin') {
          const curEm = String(currentSession.email || '').toLowerCase();
          const hasValidStaff = staffAccounts.some(a => String(a.email || '').toLowerCase() === curEm && a.active !== false);
          if (currentSession.method === 'quick_demo' || (curEm === LEGACY_DEFAULT_STAFF_EMAIL && !hasValidStaff)) {
            currentSession = null;
            safeRemoveStorage(STORAGE_KEY_SESSION);
          }
        }
        applyShopBranding();
        vaultHydrationPromise = hydrateSettingsFromVaultIDB().catch(() => { vaultHydrated = true; });
        document.getElementById('inp-due-date').value = getTodayISO(1);
        updateLiveClock();
        setInterval(updateLiveClock, 15000);

        populateCustomerDatalist();
        updateActiveBadges();
        updateAuthGate();
        applyRolePermissionsUI();
        applyFeatureFlags();
        wireEvents();
        updateSyncConnectionStatusUI();
        const initHash = (window.location.hash || '').toLowerCase();
        if (initHash === '#deliver' && canDeliver()) switchTab('deliver');
        else switchTab('receive');
        checkHashTrackingRoute();
        loadGISScript().catch(() => {});
        // Register PWA Service Worker with no-cache updates + automatic foreground refresh for iPhone Home Screen App
        let swRegRef = null;
        let swReloadedOnce = false;
        const hadSwControllerAtBoot = Boolean('serviceWorker' in navigator && navigator.serviceWorker.controller);
        if ('serviceWorker' in navigator && /^https?:$/i.test(window.location.protocol)) {
          navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
            .then(reg => {
              swRegRef = reg;
              reg.update().catch(() => {});
            })
            .catch(() => {});
          navigator.serviceWorker.addEventListener('controllerchange', async () => {
            // Only reload when upgrading from an existing SW, never on first-ever install
            if (!hadSwControllerAtBoot || swReloadedOnce) return;
            swReloadedOnce = true;
            try {
              saveSettingsSafe(false);
              await flushAllDataToVaultIDB();
            } catch (e) {}
            requestSafeAppReload('', () => window.location.reload(), false);
          });
        }

        // Safe Update Banner buttons
        document.getElementById('btn-safe-update-now')?.addEventListener('click', () => {
          document.getElementById('safe-update-banner')?.classList.add('hidden');
          if (typeof _pendingSafeUpdateAction === 'function') {
            _pendingSafeUpdateAction();
          } else {
            window.location.reload();
          }
        });
        document.getElementById('btn-safe-update-later')?.addEventListener('click', () => {
          document.getElementById('safe-update-banner')?.classList.add('hidden');
        });

        // Built-in Self-Test Diagnostics (Console: window.runGiatUiSelfTest() & Admin button)
        window.runGiatUiSelfTest = async function runGiatUiSelfTest() {
          const checks = [];
          const pushChk = (name, ok, detail) => checks.push({ name, status: ok ? 'PASS' : 'WARN', detail });

          // 1. Version consistency
          let remoteVerTxt = 'offline/local';
          let verMatch = true;
          try {
            if (/^https?:$/i.test(window.location.protocol)) {
              const r = await fetchWithTimeout(`./version.json?t=${Date.now()}`, { cache: 'no-store' }, 5000);
              if (r && r.ok) {
                const j = await r.json();
                remoteVerTxt = j && j.version ? j.version : 'unknown';
                verMatch = remoteVerTxt === APP_VERSION;
              }
            }
          } catch (_) {}
          pushChk('Phiên bản (APP vs version.json)', verMatch, `App=${APP_VERSION} | Server=${remoteVerTxt}`);

          // 2. Service Worker
          let swDetail = 'Không hỗ trợ/chạy file://';
          let swOk = true;
          if ('serviceWorker' in navigator && /^https?:$/i.test(window.location.protocol)) {
            const regs = await navigator.serviceWorker.getRegistrations().catch(() => []);
            swOk = regs.length > 0;
            swDetail = swOk ? `Đã đăng ký (${regs.length}) | Controller=${Boolean(navigator.serviceWorker.controller)}` : 'Chưa đăng ký SW';
          }
          pushChk('Service Worker PWA', swOk, swDetail);

          // 3. Storage & Schema Migration
          let lsBytes = 0;
          try {
            for (let i = 0; i < localStorage.length; i++) {
              const k = localStorage.key(i);
              lsBytes += (k.length + (localStorage.getItem(k) || '').length) * 2;
            }
          } catch (_) {}
          const lsPct = Math.round((lsBytes / (5 * 1024 * 1024)) * 100);
          const schemaVer = Number(safeGetStorage(STORAGE_KEY_SCHEMA) || 0);
          pushChk('Bộ nhớ & Schema', lsPct < 85 && schemaVer >= CURRENT_SCHEMA_VERSION, `localStorage=${(lsBytes / 1024).toFixed(0)}KB (~${lsPct}%) | Schema=v${schemaVer}`);

          // 4. Data integrity
          const badOrders = (orders || []).filter(o => !o || !o.id || typeof o.items !== 'object' || Number.isNaN(Number(o.amount || 0)));
          pushChk('Toàn vẹn dữ liệu đơn', badOrders.length === 0, `${orders.length} đơn hợp lệ | Lỗi=${badOrders.length}`);

          // 5. Sync status
          const rtdb = loadRtdbConfig();
          const gh = loadGitHubConfig();
          pushChk('Đồng bộ & Hàng đợi Offline', navigator.onLine, `Online=${navigator.onLine} | RTDB=${Boolean(rtdb.url && rtdb.enabled)} | GH_Token=${Boolean(gh.token)} | Pending(RTDB=${_hasPendingRtdbPush}, GH=${_hasPendingCloudPush})`);

          // 6. Print module & DOM sanity
          const printAreaOk = Boolean(document.getElementById('print-area')) && typeof QRCode !== 'undefined';
          const dupIdCount = (() => {
            const seen = new Set(); let d = 0;
            document.querySelectorAll('[id]').forEach(el => { if (seen.has(el.id)) d++; else seen.add(el.id); });
            return d;
          })();
          pushChk('Module In & DOM', printAreaOk && dupIdCount === 0, `printArea=${Boolean(document.getElementById('print-area'))} | QR=${typeof QRCode !== 'undefined'} | Trùng ID=${dupIdCount}`);

          // 7. EduToolsVTS Auto-Loader & Dual PWA architecture check
          let adminMfOk = true;
          let portalFileOk = true;
          if (/^https?:$/i.test(window.location.protocol)) {
            try {
              const rMf = await fetchWithTimeout('./manifest-admin.json?t=' + Date.now(), { cache: 'no-store' }, 4000);
              adminMfOk = Boolean(rMf && rMf.ok);
            } catch (_) { adminMfOk = false; }
            try {
              const rPt = await fetchWithTimeout('./portal.html?t=' + Date.now(), { method: 'HEAD', cache: 'no-store' }, 4000);
              portalFileOk = Boolean(rPt && rPt.ok);
            } catch (_) { portalFileOk = false; }
          }
          const snapList = await listPortalVersionSnapshots();
          pushChk(
            'Auto-Loader & Dual PWA',
            adminMfOk && portalFileOk,
            `Boot=${window.__GIATUI_BOOT_SOURCE__ || 'direct'} | portal.html=${portalFileOk} | manifest-admin=${adminMfOk} | Snapshots=${snapList.length}`
          );

          console.table(checks);
          return checks;
        };

        document.getElementById('btn-run-self-test')?.addEventListener('click', async () => {
          const box = document.getElementById('self-test-result-box');
          if (box) {
            box.classList.remove('hidden');
            box.innerHTML = '<div class="text-sky-300">⏳ Đang chạy kiểm tra 7 hạng mục hệ thống...</div>';
          }
          const results = await window.runGiatUiSelfTest();
          if (box) {
            box.innerHTML = results.map(r => {
              const badge = r.status === 'PASS' ? '<span class="text-emerald-400 font-bold">[OK]</span>' : '<span class="text-amber-400 font-bold">[CẢNH BÁO]</span>';
              return `<div>${badge} <span class="text-white font-semibold">${escapeHtml(r.name)}:</span> <span class="text-slate-300">${escapeHtml(r.detail)}</span></div>`;
            }).join('');
          }
          const failCnt = results.filter(r => r.status !== 'PASS').length;
          showToast(failCnt === 0 ? 'Self-Test: 7/7 hạng mục ĐẠT CHUẨN!' : `Self-Test hoàn tất: có ${failCnt} mục cần lưu ý.`, failCnt === 0 ? 'success' : 'info');
        });

        // Run Schema Migration & Auto-Backup on boot + flush any persisted offline queue
        runSchemaMigrationIfNeeded();

        // Auto-check version.json + start Firebase Realtime (<1s) + pull cloud shop-sync.json AFTER Vault hydration finishes
        vaultHydrationPromise.finally(() => {
          runSchemaMigrationIfNeeded();
          updateAuthGate();
          applyRolePermissionsUI();
          refreshRtdbStatusUI();
          startFirebaseRealtimeStream();
          if (_hasPendingRtdbPush && navigator.onLine) pushShopSyncToFirebaseRTDB(true, false).catch(() => {});
          if (_hasPendingCloudPush && navigator.onLine && loadGitHubConfig().token) pushShopSyncToGitHub(true).catch(() => {});
          pullShopSyncFromFirebaseRTDB(true);
          checkRemoteVersionAndAutoUpdate(false);
          pullCloudShopSyncIfNewer(true);
        });
        window.addEventListener('online', () => {
          if (swRegRef) swRegRef.update().catch(() => {});
          checkRemoteVersionAndAutoUpdate(false);
          startFirebaseRealtimeStream();
          pullShopSyncFromFirebaseRTDB(true);
          if (_hasPendingRtdbPush) pushShopSyncToFirebaseRTDB(true, false).catch(() => {});
          if (_hasPendingCloudPush && loadGitHubConfig().token) pushShopSyncToGitHub(true).catch(() => {});
        });
        // Cross-tab instant version sync on same PC/iPad
        const handleCrossTabVersionSignal = async (incomingVer) => {
          if (!incomingVer || compareAppVer(incomingVer, APP_VERSION) <= 0) return;
          try {
            saveSettingsSafe(false);
            await flushAllDataToVaultIDB();
          } catch (e) {}
          const baseUrl = window.location.origin + window.location.pathname;
          const targetUrl = `${baseUrl}?v=${encodeURIComponent(incomingVer)}&t=${Date.now()}${window.location.hash || ''}`;
          requestSafeAppReload(incomingVer, () => window.location.replace(targetUrl), false);
        };
        try {
          if (typeof BroadcastChannel !== 'undefined') {
            _versionBroadcastChannel = new BroadcastChannel('giatui_version_sync');
            _versionBroadcastChannel.onmessage = (ev) => {
              if (ev && ev.data && ev.data.type === 'version_updated') {
                handleCrossTabVersionSignal(ev.data.version);
              }
            };
          }
        } catch (e) {}
        window.addEventListener('storage', (ev) => {
          if (ev && ev.key === 'giatui_version_signal_v8' && ev.newValue) {
            try {
              const sig = JSON.parse(ev.newValue);
              if (sig && sig.version) handleCrossTabVersionSignal(sig.version);
            } catch (e) {}
          }
        });
        // Live instant background sync polling: 5s when 2-way Token is linked (5,000 req/hr limit), 15s otherwise, plus 30s version auto-check
        let _bgPollTick = 0;
        setInterval(() => {
          if (document.visibilityState !== 'visible' || !navigator.onLine) return;
          _bgPollTick++;
          const hasTok = Boolean(loadGitHubConfig().token);
          if ((hasTok || _bgPollTick % 3 === 0) && !shopSyncPushInFlight && !shopSyncPullInFlight && !_hasPendingCloudPush) {
            pullCloudShopSyncIfNewer(true);
          }
          if (_bgPollTick % 6 === 0) {
            if (swRegRef) swRegRef.update().catch(() => {});
            checkRemoteVersionAndAutoUpdate(false);
          }
        }, 5000);
        let lastResumeCheckAt = Date.now();
        const onAppResume = () => {
          const now = Date.now();
          if (now - lastResumeCheckAt < 1500) return;
          lastResumeCheckAt = now;
          if (swRegRef) swRegRef.update().catch(() => {});
          checkRemoteVersionAndAutoUpdate(false);
          const rtdb = loadRtdbConfig();
          if (rtdb.url && rtdb.enabled) {
            if (!_rtdbEventSource || _rtdbEventSource.readyState !== 1) startFirebaseRealtimeStream();
            if (!_hasPendingRtdbPush) pullShopSyncFromFirebaseRTDB(true);
          }
          if (!_hasPendingCloudPush) pullCloudShopSyncIfNewer(true);
        };
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') onAppResume();
          else if (document.visibilityState === 'hidden') flushPendingCloudPushOnBackground();
        });
        window.addEventListener('pagehide', flushPendingCloudPushOnBackground);
        window.addEventListener('pageshow', (ev) => { if (ev.persisted) onAppResume(); });
        window.addEventListener('focus', onAppResume);

        // Auto-Loader handoff: wire snapshot UI, ?mode=admin auto-gate, and Dual PWA Admin install
        let deferredInstallPrompt = window.__giatuiDeferredPrompt || null;
        renderPortalVersionSnapshotsUI();
        document.getElementById('btn-save-version-snapshot')?.addEventListener('click', async () => {
          const snap = await savePortalVersionSnapshot('Lưu thủ công bởi Admin');
          if (snap) showToast(`Đã lưu bản chụp dự phòng ${snap.version}!`, 'success');
          else showToast('Không thể lưu bản chụp lúc này.', 'error');
        });
        document.getElementById('btn-install-admin-pwa')?.addEventListener('click', async () => {
          const isAdmMode = new URLSearchParams(window.location.search || '').get('mode') === 'admin';
          if (!isAdmMode) {
            if (confirm('Ứng dụng sẽ chuyển sang địa chỉ cổng Admin (?mode=admin) để cài biểu tượng "Giặt Ủi Admin" riêng biệt. Tiếp tục?')) {
              window.location.href = './?mode=admin';
            }
            return;
          }
          const promptObj = deferredInstallPrompt || window.__giatuiDeferredPrompt;
          if (promptObj) {
            try {
              promptObj.prompt();
              await promptObj.userChoice;
              deferredInstallPrompt = null;
              window.__giatuiDeferredPrompt = null;
              return;
            } catch (_) {}
          }
          const m = document.getElementById('modal-install-app');
          if (m) m.classList.remove('hidden');
          showToast('Trên iPhone/iPad: bấm Chia sẻ (⬆️) → Thêm vào Màn hình chính để cài icon "Giặt Ủi Admin".', 'info');
        });
        if ((window.__GIATUI_ADMIN_MODE__ || new URLSearchParams(window.location.search || '').get('mode') === 'admin') && !isAuthenticated()) {
          switchGatePage('admin');
        }

        // PWA Install Prompt & Standalone detection (inherits early prompt captured by Auto-Loader index.html)
        if (deferredInstallPrompt) {
          const earlyBtn = document.getElementById('btn-trigger-native-install');
          if (earlyBtn) earlyBtn.classList.remove('hidden');
        }
        const isStandaloneApp = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
        const btnInstallHeader = document.getElementById('btn-header-install-app');
        const installLabel = document.getElementById('header-install-label');
        const btnNativeInstall = document.getElementById('btn-trigger-native-install');
        const installModal = document.getElementById('modal-install-app');

        if (isStandaloneApp && btnInstallHeader) {
          if (installLabel) installLabel.textContent = 'App Mode';
          btnInstallHeader.className = 'px-2.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center gap-1.5 shadow-2xs';
        }

        window.addEventListener('beforeinstallprompt', (e) => {
          e.preventDefault();
          deferredInstallPrompt = e;
          if (btnNativeInstall) btnNativeInstall.classList.remove('hidden');
        });

        window.addEventListener('appinstalled', () => {
          deferredInstallPrompt = null;
          if (installModal) installModal.classList.add('hidden');
          if (installLabel) installLabel.textContent = 'App Mode';
          showToast('Đã cài đặt App Giặt Ủi Ngọc Trí thành công!', 'success');
        });

        if (btnInstallHeader) {
          btnInstallHeader.addEventListener('click', () => {
            updateSyncConnectionStatusUI();
            if (installModal) installModal.classList.remove('hidden');
            safeLucideIcons();
          });
        }
        const btnCloseInstall = document.getElementById('btn-close-install-modal');
        if (btnCloseInstall) {
          btnCloseInstall.addEventListener('click', () => installModal.classList.add('hidden'));
        }

        // Show friendly first-run sync banner ONLY when running in empty iPhone/iPad Standalone App
        const iphoneBanner = document.getElementById('iphone-empty-sync-banner');
        if (iphoneBanner && isStandaloneApp && orders.length === 0 && !isCustomizedShopSettings(settings)) {
          iphoneBanner.classList.remove('hidden');
        }
        const btnDismissIphoneBanner = document.getElementById('btn-dismiss-iphone-sync-banner');
        if (btnDismissIphoneBanner && iphoneBanner) {
          btnDismissIphoneBanner.addEventListener('click', () => iphoneBanner.classList.add('hidden'));
        }

        const handleCopySyncCode = async () => {
          try {
            const payload = buildCompactTransferPayload(false);
            const code = 'GIATUI-SYNC:' + utf8ToBase64(JSON.stringify(payload));
            const copied = await copyToClipboard(code);
            if (copied) {
              showToast('Đã chép Mã Chuyển! Giờ mở App iPhone → bấm "Dán vào App iPhone".', 'success');
            } else {
              // iOS Safari fallback: show code directly in selectable box so user can tap Copy!
              const pasteBox = document.getElementById('iphone-sync-paste-box');
              const pasteInp = document.getElementById('inp-iphone-sync-code');
              if (installModal) installModal.classList.remove('hidden');
              if (pasteBox) pasteBox.classList.remove('hidden');
              if (pasteInp) {
                pasteInp.value = code;
                pasteInp.focus();
                pasteInp.select();
                try { pasteInp.setSelectionRange(0, code.length); } catch (e2) {}
              }
              showToast('iPhone chặn chép tự động — hãy bấm "Sao chép" trên đoạn mã đã bôi đen bên dưới!', 'info');
            }
          } catch (e) {
            showToast('Không thể tạo mã chuyển: ' + e.message, 'error');
          }
        };
        const handleCopyPairCode = async () => {
          const code = buildPairingCode();
          if (!code) {
            showToast('Máy này chưa có GitHub Token — hãy dán Token trong Admin → Cửa tiệm & Cập nhật trước.', 'info');
            return;
          }
          const copied = await copyToClipboard(code);
          if (copied) {
            showToast('Đã chép Mã Ghép Nối Ngắn! Mở App iPhone → bấm "Dán Mã vào iPhone".', 'success');
          } else {
            const pasteBox = document.getElementById('iphone-sync-paste-box');
            const pasteInp = document.getElementById('inp-iphone-sync-code');
            if (installModal) installModal.classList.remove('hidden');
            if (pasteBox) pasteBox.classList.remove('hidden');
            if (pasteInp) {
              pasteInp.value = code;
              pasteInp.focus();
              pasteInp.select();
              try { pasteInp.setSelectionRange(0, code.length); } catch (e2) {}
            }
            showToast('Hãy bấm "Sao chép" đoạn mã ngắn đã bôi đen bên dưới!', 'info');
          }
        };

        const handlePasteSyncCode = async () => {
          const pasteBox = document.getElementById('iphone-sync-paste-box');
          const pasteInp = document.getElementById('inp-iphone-sync-code');
          if (navigator.clipboard && navigator.clipboard.readText) {
            try {
              const clip = await navigator.clipboard.readText();
              if (clip && /GIATUI-PAIR:|GIATUI-SYNC:|#pair=/i.test(clip)) {
                await decodeAndApplyIphoneSyncCode(clip);
                return;
              }
            } catch (e) {}
          }
          updateSyncConnectionStatusUI();
          if (installModal) installModal.classList.remove('hidden');
          if (pasteBox) pasteBox.classList.remove('hidden');
          if (pasteInp) pasteInp.focus();
          showToast('Hãy dán mã GIATUI-PAIR:... (hoặc GIATUI-SYNC:...) vào ô rồi bấm "Áp dụng dữ liệu ngay".', 'info');
        };

        const btnCopyPairCode = document.getElementById('btn-copy-pair-code');
        if (btnCopyPairCode) btnCopyPairCode.addEventListener('click', handleCopyPairCode);
        const btnScanPairQr = document.getElementById('btn-scan-pair-qr');
        if (btnScanPairQr) {
          btnScanPairQr.addEventListener('click', () => {
            if (installModal) installModal.classList.add('hidden');
            openScannerModal('pair');
          });
        }
        const btnCopyCode = document.getElementById('btn-copy-iphone-sync-code');
        if (btnCopyCode) btnCopyCode.addEventListener('click', handleCopySyncCode);
        const btnPasteCode = document.getElementById('btn-paste-iphone-sync-code');
        if (btnPasteCode) btnPasteCode.addEventListener('click', handlePasteSyncCode);
        const btnBannerPaste = document.getElementById('btn-banner-paste-sync-code');
        if (btnBannerPaste) btnBannerPaste.addEventListener('click', handlePasteSyncCode);
        const btnApplyCode = document.getElementById('btn-apply-iphone-sync-code');
        if (btnApplyCode) {
          btnApplyCode.addEventListener('click', () => {
            decodeAndApplyIphoneSyncCode(document.getElementById('inp-iphone-sync-code')?.value || '');
          });
        }
        const inpGlobalImport = document.getElementById('inp-global-import-sync');
        if (inpGlobalImport) {
          inpGlobalImport.addEventListener('change', e => {
            const f = e.target.files && e.target.files[0];
            if (f) importAndMergeSyncPackage(f);
            e.target.value = '';
          });
        }
        const btnBannerZip = document.getElementById('btn-banner-import-zip');
        if (btnBannerZip) {
          btnBannerZip.addEventListener('click', () => {
            const inpZip = document.getElementById('inp-global-import-sync') || document.getElementById('inp-db-import-sync');
            if (inpZip) inpZip.click();
          });
        }
        const btnBannerPull = document.getElementById('btn-banner-pull-cloud');
        if (btnBannerPull) btnBannerPull.addEventListener('click', () => pullCloudShopSyncIfNewer(false));
        const btnCloudPush = document.getElementById('btn-cloud-push-sync');
        if (btnCloudPush) btnCloudPush.addEventListener('click', () => pushShopSyncToGitHub(false));
        const btnCloudPull = document.getElementById('btn-cloud-pull-sync');
        if (btnCloudPull) btnCloudPull.addEventListener('click', () => pullCloudShopSyncIfNewer(false));

        // 1-tap Header Sync button (prioritizes Firebase Realtime <1s, plus GitHub 2-way if configured)
        const btnHeaderSync = document.getElementById('btn-header-sync-now');
        if (btnHeaderSync) {
          btnHeaderSync.addEventListener('click', async () => {
            const rtdb = loadRtdbConfig();
            const cfg = loadGitHubConfig();
            setHeaderSyncSpinning(true);
            try {
              if (rtdb.url && rtdb.enabled) {
                if (!_rtdbEventSource || _rtdbEventSource.readyState !== 1) startFirebaseRealtimeStream();
                await pullShopSyncFromFirebaseRTDB(true);
                await pushShopSyncToFirebaseRTDB(false, false);
                if (cfg.token && cfg.repo) pushShopSyncToGitHub(true).catch(() => {});
              } else if (cfg.token && cfg.repo) {
                await pushShopSyncToGitHub(false);
              } else {
                await pullCloudShopSyncIfNewer(false);
              }
            } finally {
              setHeaderSyncSpinning(false);
            }
          });
        }

        // Auth Gate iPhone sync buttons (available even before logging in)
        const btnGatePull = document.getElementById('btn-gate-pull-cloud');
        if (btnGatePull) btnGatePull.addEventListener('click', () => pullCloudShopSyncIfNewer(false));
        const btnGatePaste = document.getElementById('btn-gate-paste-code');
        if (btnGatePaste) btnGatePaste.addEventListener('click', handlePasteSyncCode);

        const btnForceRefresh = document.getElementById('btn-pwa-force-refresh');
        if (btnForceRefresh) {
          btnForceRefresh.addEventListener('click', async () => {
            showToast('Đang xóa bộ nhớ đệm cũ & tải bản mới nhất (giữ nguyên 100% dữ liệu)...', 'info');
            try {
              saveSettingsSafe(false);
              await flushAllDataToVaultIDB();
              await pullCloudShopSyncIfNewer(true);
              if ('caches' in window) {
                const keys = await caches.keys();
                await Promise.all(keys.map(k => caches.delete(k)));
              }
              if ('serviceWorker' in navigator) {
                const regs = await navigator.serviceWorker.getRegistrations();
                await Promise.all(regs.map(r => r.update().catch(() => {})));
              }
            } catch (e) {}
            window.location.replace(window.location.pathname + '?v=' + Date.now() + window.location.hash);
          });
        }
        if (btnNativeInstall) {
          btnNativeInstall.addEventListener('click', async () => {
            if (!deferredInstallPrompt) return;
            deferredInstallPrompt.prompt();
            await deferredInstallPrompt.userChoice;
            deferredInstallPrompt = null;
            btnNativeInstall.classList.add('hidden');
          });
        }

        // Instant sync across multiple tabs/windows on the same PC or iPad (photo-safe merge + full state reload)
        const reloadFromLocalStorage = () => {
          const latestDel = safeGetStorage(STORAGE_KEY_DELETED_IDS) || {};
          const latestDelW = safeGetStorage(STORAGE_KEY_DELETED_WAGES) || {};
          const latestDelA = safeGetStorage(STORAGE_KEY_DELETED_ACCOUNTS) || {};
          const latestO = safeGetStorage(STORAGE_KEY_ORDERS);
          const latestW = safeGetStorage(STORAGE_KEY_WAGES);
          const latestAcc = safeGetStorage(STORAGE_KEY_ACCOUNTS);
          const latestSt = safeGetStorage(STORAGE_KEY_SETTINGS);

          if (latestDel && typeof latestDel === 'object') {
            deletedOrderIds = pruneOldDeletedIds({ ...(deletedOrderIds || {}), ...latestDel });
          }
          if (latestDelW && typeof latestDelW === 'object') {
            deletedWageIds = pruneOldDeletedIds({ ...(deletedWageIds || {}), ...latestDelW });
          }
          if (latestDelA && typeof latestDelA === 'object') {
            deletedAccountEmails = pruneOldDeletedIds({ ...(deletedAccountEmails || {}), ...latestDelA });
          }
          if (Array.isArray(latestO)) {
            // Merge instead of raw overwrite so slim localStorage (photo-stripped on iOS 5MB limit) never wipes photos in RAM!
            orders = mergeOrdersList(orders, latestO, deletedOrderIds);
            // Also drop any order removed in the other tab even if not in latestO
            const latestIdSet = new Set(latestO.map(o => o && o.id).filter(Boolean));
            orders = orders.filter(o => latestIdSet.has(o.id) || !deletedOrderIds[o.id]);
            if (!orders.some(o => o.id === selectedOrderId && o.status !== 'delivered')) {
              selectedOrderId = getFirstActiveOrderId();
            }
          }
          if (Array.isArray(latestW)) wageLogs = latestW;
          if (Array.isArray(latestAcc)) staffAccounts = latestAcc.map(a => ({ ...a, role: 'receive_only' }));
          if (latestSt && typeof latestSt === 'object') {
            const localTs = Date.parse(settings._updatedAt || 0) || 0;
            const inTs = Date.parse(latestSt._updatedAt || 0) || 0;
            if (inTs > localTs) {
              settings = {
                ...DEFAULT_SETTINGS,
                ...settings,
                ...latestSt,
                adminEmail: SUPER_ADMIN_EMAIL,
                orderIdFormat: { ...DEFAULT_SETTINGS.orderIdFormat, ...(latestSt.orderIdFormat || {}) },
                prices: { ...DEFAULT_SETTINGS.prices, ...(latestSt.prices || {}) },
                wageRates: { ...DEFAULT_SETTINGS.wageRates, ...(latestSt.wageRates || {}) },
                labelTemplates: { ...DEFAULT_SETTINGS.labelTemplates, ...(latestSt.labelTemplates || {}) },
                features: { ...DEFAULT_SETTINGS.features, ...(latestSt.features || {}) },
                warehouseShelves: Array.isArray(latestSt.warehouseShelves) && latestSt.warehouseShelves.length ? latestSt.warehouseShelves : getWarehouseShelves()
              };
              applyShopBranding();
              applyFeatureFlags();
            }
          }
          updateActiveBadges();
          populateCustomerDatalist();
          const activeEl = document.activeElement;
          const isEditingForm = Boolean(activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT'));
          if (currentTab === 'deliver') renderDeliverTab();
          else if (currentTab === 'warehouse') switchWarehouseHubTab(currentWarehouseHubTab);
          else if (currentTab === 'my-wages') renderMyWagesTab();
          else if (currentTab === 'settings' && !isEditingForm) renderSettingsTab();
          else renderRecentReceived();
        };
        if (syncBroadcastChannel) {
          syncBroadcastChannel.onmessage = () => reloadFromLocalStorage();
        }
        window.addEventListener('storage', (ev) => {
          if ([STORAGE_KEY_ORDERS, STORAGE_KEY_WAGES, STORAGE_KEY_SETTINGS, STORAGE_KEY_ACCOUNTS, STORAGE_KEY_DELETED_IDS, STORAGE_KEY_DELETED_WAGES, STORAGE_KEY_DELETED_ACCOUNTS].includes(ev.key)) {
            reloadFromLocalStorage();
          }
        });

        safeLucideIcons();
      }

      let _giatUiInitCalled = false;
      function _bootGiatUiOnce() {
        if (_giatUiInitCalled) return;
        _giatUiInitCalled = true;
        init();
      }
      if (document.readyState === 'loading') {
        window.addEventListener('DOMContentLoaded', _bootGiatUiOnce, { once: true });
      } else {
        _bootGiatUiOnce();
      }
    })();
