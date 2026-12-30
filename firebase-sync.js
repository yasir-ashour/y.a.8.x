/* firebase-sync.js — محرك المزامنة السحابية النظيفة (Firestore Delta Sync + Outbox + Live WA Status) */
(function (global) {
  'use strict';

  let _fbApp = null;
  let _auth = null;
  let _firestore = null;
  let _user = null;
  let _waUnsub = null;
  let _syncing = false;
  let _listeners = { status: null, waUpdate: null, remoteMerge: null };

  function emitStatus(status, message) {
    if (typeof _listeners.status === 'function') {
      _listeners.status({ status, message, online: navigator.onLine, uid: _user ? _user.uid : null });
    }
  }

  function hasFirebaseSDK() {
    return typeof global.firebase !== 'undefined' && global.firebase.app && global.firebase.firestore && global.firebase.auth;
  }

  function parseConfigInput(raw) {
    if (!raw) return null;
    if (typeof raw === 'object' && raw.projectId && raw.apiKey) return raw;
    const str = String(raw).trim();
    if (!str) return null;
    const parsed = JSON.parse(str);
    if (!parsed.projectId || !parsed.apiKey) {
      throw new Error('إعدادات Firebase ناقصة: يجب توفر apiKey و projectId على الأقل');
    }
    return parsed;
  }

  async function init(config, callbacks = {}) {
    _listeners = Object.assign(_listeners, callbacks);
    if (!config || !config.projectId || !config.apiKey) {
      emitStatus('local', 'وضع العمل المحلي (بدون ربط سحابي)');
      return false;
    }
    if (!hasFirebaseSDK()) {
      emitStatus('offline', 'تعذر تحميل مكتبة المزامنة — يعمل أوفلاين');
      return false;
    }
    try {
      if (!_fbApp) {
        _fbApp = global.firebase.apps && global.firebase.apps.length
          ? global.firebase.app()
          : global.firebase.initializeApp(config);
      }
      _auth = global.firebase.auth();
      _firestore = global.firebase.firestore();

      if (!_auth.currentUser) {
        // تسجيل دخول مجهول اختياري لتسهيل التشغيل من الهاتف، أو استخدام حساب البريد لاحقاً
        const cred = await _auth.signInAnonymously();
        _user = cred.user;
      } else {
        _user = _auth.currentUser;
      }
      emitStatus('online', 'متصل بالسحابة');
      startWhatsAppStatusListener();
      return true;
    } catch (err) {
      emitStatus('error', err && err.message ? err.message : 'تعذر الاتصال بـ Firebase');
      return false;
    }
  }

  function userCol(colName) {
    if (!_firestore || !_user) return null;
    return _firestore.collection('distributors').doc(_user.uid).collection(colName);
  }

  async function pushQueuedItem(item, state) {
    const col = userCol(item.collection);
    if (!col) throw new Error('غير متصل بالسحابة');
    const nowTs = global.firebase.firestore.FieldValue.serverTimestamp();
    const docData = Object.assign({}, item.payload, {
      _serverTs: nowTs,
      _localUpdatedAt: Number(item.payload.updatedAt) || Date.now(),
      ownerUid: _user.uid
    });
    await col.doc(String(item.docId)).set(docData, { merge: true });

    // إذا كانت فاتورة مبيعات في وضع WhatsApp Cloud API نكتبها أيضاً في /invoices لإطلاق الدالة السحابية
    if (
      item.collection === 'sales' &&
      state && state.settings && state.settings.wa && state.settings.wa.mode === 'cloud' &&
      item.payload.wa && item.payload.wa.status === 'queued'
    ) {
      await _firestore.collection('invoices').doc(String(item.docId)).set({
        ownerUid: _user.uid,
        invoiceId: item.payload.id,
        customerId: item.payload.customerId || '',
        customerName: item.payload.customerName || 'زبون نقدي',
        customerPhone: item.payload.customerPhone || '',
        total: Number(item.payload.total || 0),
        paid: Number(item.payload.paid || 0),
        remaining: Number(item.payload.remaining || 0),
        currency: item.payload.currency || (state.settings.currency || 'ل.س'),
        wa: {
          autoSend: true,
          status: 'queued',
          attempts: Number((item.payload.wa && item.payload.wa.attempts) || 0),
          messageId: null,
          lastError: null,
          sentAt: null
        },
        _serverTs: nowTs
      }, { merge: true });
    }
  }

  async function flushQueue(state) {
    if (!_firestore || !_user || !navigator.onLine || _syncing) {
      return { pushed: 0, remaining: (await global.DistDB.getSyncQueue()).length };
    }
    _syncing = true;
    emitStatus('syncing', 'جاري رفع العمليات المعلّقة...');
    let pushed = 0;
    try {
      const queue = await global.DistDB.getSyncQueue();
      for (const item of queue) {
        try {
          await pushQueuedItem(item, state);
          await global.DistDB.removeSyncQueueItem(item.qid);
          pushed++;
        } catch (err) {
          console.warn('Sync item deferred:', item.qid, err && err.message);
        }
      }
      const left = (await global.DistDB.getSyncQueue()).length;
      emitStatus(left === 0 ? 'online' : 'pending', left === 0 ? 'تمت المزامنة بالكامل' : `${left} عمليات بانتظار الرفع`);
      return { pushed, remaining: left };
    } finally {
      _syncing = false;
    }
  }

  async function pullDeltas(state) {
    if (!_firestore || !_user || !navigator.onLine) return 0;
    let mergedCount = 0;
    const tsMap = state.settings.lastCollectionTs || {};

    for (const colName of global.DistDB.COLLECTIONS) {
      const col = userCol(colName);
      if (!col) continue;
      const lastTs = Number(tsMap[colName] || 0);
      let snap;
      try {
        if (lastTs > 0) {
          snap = await col.where('_serverTs', '>', new Date(lastTs)).get();
        } else {
          snap = await col.limit(500).get();
        }
      } catch (_) {
        continue;
      }
      if (!snap || snap.empty) {
        if (!lastTs) tsMap[colName] = Date.now();
        continue;
      }
      const localList = Array.isArray(state[colName]) ? state[colName] : [];
      const byId = new Map(localList.map((r) => [String(r.id), r]));
      let maxTs = lastTs;

      snap.forEach((doc) => {
        const remote = doc.data() || {};
        const rId = String(remote.id || doc.id);
        const remoteMs = remote._serverTs && remote._serverTs.toMillis ? remote._serverTs.toMillis() : Number(remote._localUpdatedAt || remote.updatedAt || 0);
        if (remoteMs > maxTs) maxTs = remoteMs;

        const existing = byId.get(rId);
        const localMs = existing ? Number(existing.updatedAt || 0) : -1;
        if (!existing || Number(remote.updatedAt || remoteMs) > localMs) {
          const clean = Object.assign({}, remote);
          delete clean._serverTs;
          delete clean._localUpdatedAt;
          delete clean.ownerUid;
          clean.id = rId;
          byId.set(rId, clean);
          mergedCount++;
        }
      });

      state[colName] = Array.from(byId.values()).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
      tsMap[colName] = maxTs || Date.now();
    }

    state.settings.lastCollectionTs = tsMap;
    state.settings.lastSyncAt = Date.now();
    if (mergedCount > 0 && typeof _listeners.remoteMerge === 'function') {
      _listeners.remoteMerge(mergedCount);
    }
    return mergedCount;
  }

  async function syncNow(state) {
    if (!_firestore || !_user) return { ok: false, reason: 'not_configured' };
    if (!navigator.onLine) {
      emitStatus('offline', 'لا يوجد إنترنت — تم الحفظ محلياً');
      return { ok: false, reason: 'offline' };
    }
    const pushRes = await flushQueue(state);
    const pulled = await pullDeltas(state);
    await global.DistDB.saveState(state);
    emitStatus('online', `محدّث (${pushRes.pushed} رفع / ${pulled} جلب)`);
    return { ok: true, pushed: pushRes.pushed, pulled, remaining: pushRes.remaining };
  }

  function startWhatsAppStatusListener() {
    if (_waUnsub) {
      _waUnsub();
      _waUnsub = null;
    }
    if (!_firestore || !_user) return;
    try {
      _waUnsub = _firestore.collection('invoices')
        .where('ownerUid', '==', _user.uid)
        .onSnapshot((snap) => {
          snap.docChanges().forEach((change) => {
            if (change.type === 'modified' || change.type === 'added') {
              const data = change.data() || {};
              if (data.invoiceId && data.wa && typeof _listeners.waUpdate === 'function') {
                _listeners.waUpdate(String(data.invoiceId), data.wa);
              }
            }
          });
        }, () => {});
    } catch (_) {}
  }

  async function signOut() {
    if (_waUnsub) {
      _waUnsub();
      _waUnsub = null;
    }
    if (_auth) {
      try { await _auth.signOut(); } catch (_) {}
    }
    _user = null;
    emitStatus('local', 'وضع العمل المحلي');
  }

  function isConnected() {
    return Boolean(_firestore && _user);
  }

  global.CloudSync = {
    parseConfigInput,
    init,
    flushQueue,
    pullDeltas,
    syncNow,
    signOut,
    isConnected
  };
})(window);
