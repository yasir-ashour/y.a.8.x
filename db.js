/* db.js — طبقة البيانات المحلية (IndexedDB + Outbox + Audit + PIN Security) */
(function (global) {
  'use strict';

  const DB_NAME = 'ashour_distributor_idb';
  const DB_VERSION = 1;
  const STORE_STATE = 'app_state';
  const STORE_QUEUE = 'sync_queue';
  const STORE_BACKUP = 'auto_backups';
  const LS_KEY = 'ashour_dist_state_v1';
  const STATE_DOC_KEY = 'primary';

  const COLLECTIONS = [
    'products',
    'customers',
    'centers',
    'sales',
    'purchases',
    'payments',
    'stockAdjustments',
    'auditLog'
  ];

  let _idb = null;

  function openIDB() {
    if (_idb) return Promise.resolve(_idb);
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in global)) {
        return reject(new Error('IndexedDB غير مدعوم في هذا المتصفح'));
      }
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const database = e.target.result;
        if (!database.objectStoreNames.contains(STORE_STATE)) {
          database.createObjectStore(STORE_STATE);
        }
        if (!database.objectStoreNames.contains(STORE_QUEUE)) {
          database.createObjectStore(STORE_QUEUE, { keyPath: 'qid' });
        }
        if (!database.objectStoreNames.contains(STORE_BACKUP)) {
          database.createObjectStore(STORE_BACKUP, { keyPath: 'id' });
        }
      };
      req.onsuccess = (e) => {
        _idb = e.target.result;
        resolve(_idb);
      };
      req.onerror = () => reject(req.error || new Error('تعذر فتح قاعدة البيانات المحلية'));
    });
  }

  function genId(prefix) {
    const now = Date.now().toString(36).toUpperCase().slice(-5);
    let rand = '';
    if (global.crypto && global.crypto.getRandomValues) {
      const arr = new Uint8Array(3);
      global.crypto.getRandomValues(arr);
      rand = Array.from(arr, (b) => b.toString(36).toUpperCase().padStart(2, '0')).join('').slice(0, 4);
    } else {
      rand = Math.floor(1000 + Math.random() * 9000).toString(36).toUpperCase().slice(0, 4);
    }
    return `${prefix}-${now}${rand}`;
  }

  function numericCode(prefix) {
    const ts = String(Date.now()).slice(-4);
    const rnd = String(Math.floor(10 + Math.random() * 89));
    return `${prefix}-${ts}${rnd}`;
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function defaultSettings() {
    return {
      businessName: 'موزع عاشور',
      distributorName: 'الموزع الرئيسي',
      phone: '',
      currency: 'ل.س',
      countryCode: '963',
      lowStockThreshold: 5,
      wa: {
        mode: 'link', // 'link' (wa.me مجاني أوفلاين) | 'cloud' (WhatsApp Cloud API عبر Cloud Functions)
        autoOpenOnSave: true,
        header: 'مرحباً بكم من موزع عاشور 🌟',
        footer: 'شكراً لتعاملكم معنا — يُرجى الاحتفاظ بالإيصال للرجوع إليه.'
      },
      pinHash: null,
      pinEnabled: false,
      firebaseConfig: null,
      syncEnabled: false,
      lastSyncAt: 0,
      lastCollectionTs: {}
    };
  }

  function seedState() {
    const now = Date.now();
    return {
      version: 1,
      updatedAt: now,
      settings: defaultSettings(),
      centers: [
        {
          id: 'CTR-1001',
          name: 'مركز عاشور الرئيسي',
          phone: '0933000111',
          address: 'المستودع المركزي',
          balance: 0,
          notes: 'المورّد الأساسي للبضاعة',
          createdAt: now,
          updatedAt: now
        }
      ],
      customers: [
        {
          id: 'CUS-1001',
          name: 'سوبرماركت النور',
          phone: '0933123456',
          address: 'الشارع الرئيسي',
          balance: 0,
          notes: 'دفعات أسبوعية',
          createdAt: now,
          updatedAt: now
        },
        {
          id: 'CUS-1002',
          name: 'بقالية الأمل',
          phone: '0944654321',
          address: 'حي الياسمين',
          balance: 0,
          notes: '',
          createdAt: now,
          updatedAt: now
        }
      ],
      products: [
        {
          id: 'PRD-1001',
          sku: '621001',
          name: 'سكر أبيض فاخر 1 كغ',
          category: 'مواد غذائية',
          unit: 'كيس',
          costPrice: 12000,
          salePrice: 14500,
          stock: 40,
          centerId: 'CTR-1001',
          minStock: 8,
          createdAt: now,
          updatedAt: now
        },
        {
          id: 'PRD-1002',
          sku: '621002',
          name: 'زيت دوار الشمس 1 لتر',
          category: 'زيوت',
          unit: 'عبوة',
          costPrice: 22000,
          salePrice: 26000,
          stock: 25,
          centerId: 'CTR-1001',
          minStock: 6,
          createdAt: now,
          updatedAt: now
        },
        {
          id: 'PRD-1003',
          sku: '621003',
          name: 'أرز بسمتي 1 كغ',
          category: 'مواد غذائية',
          unit: 'كيس',
          costPrice: 18500,
          salePrice: 22000,
          stock: 30,
          centerId: 'CTR-1001',
          minStock: 8,
          createdAt: now,
          updatedAt: now
        }
      ],
      sales: [],
      purchases: [],
      payments: [],
      stockAdjustments: [],
      auditLog: [
        {
          id: 'AUD-INIT',
          type: 'system',
          action: 'تهيئة التطبيق',
          refId: 'INIT',
          details: 'تم إنشاء قاعدة البيانات المحلية الأولى بنجاح',
          createdAt: now,
          updatedAt: now
        }
      ]
    };
  }

  function normalizeState(raw) {
    const base = seedState();
    if (!raw || typeof raw !== 'object') return base;
    const mergedSettings = Object.assign({}, defaultSettings(), raw.settings || {});
    mergedSettings.wa = Object.assign({}, defaultSettings().wa, (raw.settings && raw.settings.wa) || {});
    mergedSettings.lastCollectionTs = Object.assign({}, (raw.settings && raw.settings.lastCollectionTs) || {});
    return {
      version: 1,
      updatedAt: Number(raw.updatedAt) || Date.now(),
      settings: mergedSettings,
      centers: Array.isArray(raw.centers) ? raw.centers : [],
      customers: Array.isArray(raw.customers) ? raw.customers : [],
      products: Array.isArray(raw.products) ? raw.products : [],
      sales: Array.isArray(raw.sales) ? raw.sales : [],
      purchases: Array.isArray(raw.purchases) ? raw.purchases : [],
      payments: Array.isArray(raw.payments) ? raw.payments : [],
      stockAdjustments: Array.isArray(raw.stockAdjustments) ? raw.stockAdjustments : [],
      auditLog: Array.isArray(raw.auditLog) ? raw.auditLog : []
    };
  }

  async function loadState() {
    try {
      const idb = await openIDB();
      const val = await new Promise((resolve, reject) => {
        const tx = idb.transaction(STORE_STATE, 'readonly');
        const req = tx.objectStore(STORE_STATE).get(STATE_DOC_KEY);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      if (val) return normalizeState(val);
    } catch (_) {
      // Fallback to localStorage
    }
    try {
      const str = localStorage.getItem(LS_KEY);
      if (str) return normalizeState(JSON.parse(str));
    } catch (_) {}
    const fresh = seedState();
    await saveState(fresh);
    return fresh;
  }

  async function saveState(state) {
    state.updatedAt = Date.now();
    // نسخة سريعة في localStorage للتعافي الفوري
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
    } catch (_) {}
    try {
      const idb = await openIDB();
      await new Promise((resolve, reject) => {
        const tx = idb.transaction(STORE_STATE, 'readwrite');
        tx.objectStore(STORE_STATE).put(state, STATE_DOC_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
    return state;
  }

  async function createAutoBackup(state, label) {
    try {
      const idb = await openIDB();
      const entry = {
        id: 'BKP-' + Date.now(),
        label: label || 'نسخة تلقائية',
        createdAt: Date.now(),
        data: JSON.stringify(state)
      };
      await new Promise((resolve, reject) => {
        const tx = idb.transaction(STORE_BACKUP, 'readwrite');
        tx.objectStore(STORE_BACKUP).put(entry);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  async function enqueueSync(collection, docId, payload) {
    const qid = `${collection}__${docId}`;
    const item = {
      qid,
      collection,
      docId,
      payload: JSON.parse(JSON.stringify(payload)),
      queuedAt: Date.now(),
      attempts: 0
    };
    try {
      const idb = await openIDB();
      await new Promise((resolve, reject) => {
        const tx = idb.transaction(STORE_QUEUE, 'readwrite');
        tx.objectStore(STORE_QUEUE).put(item);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
    return item;
  }

  async function getSyncQueue() {
    try {
      const idb = await openIDB();
      return await new Promise((resolve, reject) => {
        const tx = idb.transaction(STORE_QUEUE, 'readonly');
        const req = tx.objectStore(STORE_QUEUE).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return [];
    }
  }

  async function removeSyncQueueItem(qid) {
    try {
      const idb = await openIDB();
      await new Promise((resolve, reject) => {
        const tx = idb.transaction(STORE_QUEUE, 'readwrite');
        tx.objectStore(STORE_QUEUE).delete(qid);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  async function clearSyncQueue() {
    try {
      const idb = await openIDB();
      await new Promise((resolve, reject) => {
        const tx = idb.transaction(STORE_QUEUE, 'readwrite');
        tx.objectStore(STORE_QUEUE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch (_) {}
  }

  async function hashPin(pin) {
    const clean = String(pin || '').trim();
    if (!global.crypto || !global.crypto.subtle) {
      // Fallback hash for non-HTTPS contexts
      let h = 5381;
      for (let i = 0; i < clean.length; i++) {
        h = ((h << 5) + h) + clean.charCodeAt(i);
      }
      return 'fb_' + (h >>> 0).toString(16);
    }
    const enc = new TextEncoder().encode('ashour_dist_salt_v1:' + clean);
    const buf = await global.crypto.subtle.digest('SHA-256', enc);
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  function exportJSON(state) {
    const payload = {
      app: 'ashour-distributor',
      exportedAt: new Date().toISOString(),
      schemaVersion: 1,
      data: state
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ashour-distributor-backup-${todayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function parseImportedJSON(text) {
    const parsed = JSON.parse(text);
    const candidate = (parsed && parsed.data && typeof parsed.data === 'object') ? parsed.data : parsed;
    if (!candidate || (!Array.isArray(candidate.products) && !Array.isArray(candidate.sales))) {
      throw new Error('ملف النسخة الاحتياطية غير صالح أو لا يخص هذا التطبيق');
    }
    return normalizeState(candidate);
  }

  global.DistDB = {
    COLLECTIONS,
    openIDB,
    genId,
    numericCode,
    todayISO,
    defaultSettings,
    seedState,
    normalizeState,
    loadState,
    saveState,
    createAutoBackup,
    enqueueSync,
    getSyncQueue,
    removeSyncQueueItem,
    clearSyncQueue,
    hashPin,
    exportJSON,
    parseImportedJSON
  };
})(window);
