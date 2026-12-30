/* app.js — نواة تطبيق موزع عاشور (جميع الأقسام الـ 9 + القواعد المحاسبية + واتساب + المزامنة) */
(function () {
  'use strict';

  const DB = window.DistDB;
  const WA = window.WAEngine;
  const Sync = window.CloudSync;

  let state = null;
  let route = 'home';
  let cart = [];
  let posSearch = '';
  let posCategory = 'الكل';
  let salesFilter = 'all';
  let prodSearch = '';
  let custSearch = '';
  let invFilter = 'all';
  let pinBuffer = '';
  let pinLocked = false;
  let queueCount = 0;

  const ICONS = {
    pos: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg>',
    sales: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>',
    customers: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    centers: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg>',
    products: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
    reports: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    daily: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    inventory: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
    settings: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>'
  };

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cur() {
    return (state && state.settings && state.settings.currency) || 'ل.س';
  }

  function money(n) {
    return `<span class="num">${WA.formatNum(n)}</span> ${esc(cur())}`;
  }

  function isToday(ts) {
    const d = new Date(ts || 0);
    const now = new Date();
    return d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
  }

  function toast(msg, type = 'gold', actionBtn = null) {
    const wrap = document.getElementById('toastWrap');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span>${esc(msg)}</span>`;
    if (actionBtn) {
      const b = document.createElement('button');
      b.className = 'btn btn-gold btn-sm';
      b.textContent = actionBtn.label;
      b.onclick = () => { actionBtn.onClick(); el.remove(); };
      el.appendChild(b);
    }
    wrap.appendChild(el);
    setTimeout(() => { el.remove(); }, actionBtn ? 6500 : 3200);
  }

  function openModal(title, bodyHTML, onMount) {
    const root = document.getElementById('modalRoot');
    root.innerHTML = `
      <div class="modal-backdrop" id="modalBackdrop">
        <div class="modal-sheet" role="dialog" aria-modal="true">
          <div class="sheet-handle"></div>
          <div class="sheet-head">
            <h3 class="sheet-title">${esc(title)}</h3>
            <button class="icon-btn no-print" id="modalCloseBtn" aria-label="إغلاق">✕</button>
          </div>
          <div id="modalBody">${bodyHTML}</div>
        </div>
      </div>
    `;
    const close = () => { root.innerHTML = ''; };
    document.getElementById('modalCloseBtn').onclick = close;
    document.getElementById('modalBackdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modalBackdrop') close();
    });
    if (typeof onMount === 'function') onMount(close, document.getElementById('modalBody'));
  }

  function closeModal() {
    const root = document.getElementById('modalRoot');
    if (root) root.innerHTML = '';
  }

  async function persist(auditEntry = null, queueItems = []) {
    if (auditEntry) {
      const entry = Object.assign({
        id: DB.genId('AUD'),
        createdAt: Date.now(),
        updatedAt: Date.now()
      }, auditEntry);
      state.auditLog.unshift(entry);
      if (state.auditLog.length > 600) state.auditLog.length = 600;
      await DB.enqueueSync('auditLog', entry.id, entry);
    }
    for (const q of queueItems) {
      await DB.enqueueSync(q.collection, q.docId, q.payload);
    }
    await DB.saveState(state);
    queueCount = (await DB.getSyncQueue()).length;
    updateHeader();
    if (Sync.isConnected() && navigator.onLine && queueCount > 0) {
      Sync.flushQueue(state).then(async () => {
        queueCount = (await DB.getSyncQueue()).length;
        updateHeader();
      }).catch(() => {});
    }
  }

  function updateHeader() {
    document.getElementById('topBusinessName').textContent = state.settings.businessName || 'موزع عاشور';
    const subMap = {
      home: 'لوحة التوزيع السريعة',
      pos: 'الكاشير السريع',
      sales: 'سجل المبيعات وصندوق واتساب',
      customers: 'إدارة الزبائن والذمم',
      centers: 'المراكز والمشتريات',
      products: 'دليل المنتجات والأسعار',
      reports: 'التقارير وسجل التدقيق',
      daily: 'تقرير الملخص لليوم',
      inventory: 'المخزون والجرد الفعلي',
      settings: 'الإعدادات والمزامنة والأمان'
    };
    document.getElementById('topSubTitle').textContent = subMap[route] || '';

    const pill = document.getElementById('syncPillBtn');
    const txt = document.getElementById('syncPillText');
    pill.className = 'sync-pill';
    if (!navigator.onLine) {
      pill.classList.add('offline');
      txt.textContent = queueCount > 0 ? `أوفلاين (${queueCount})` : 'أوفلاين';
    } else if (Sync.isConnected()) {
      pill.classList.add('online');
      txt.textContent = queueCount > 0 ? `معلّق (${queueCount})` : 'متصل';
    } else {
      txt.textContent = queueCount > 0 ? `محلي (${queueCount})` : 'محلي';
    }

    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.nav === route);
    });
  }

  function navigate(nextRoute) {
    route = nextRoute;
    window.scrollTo({ top: 0, behavior: 'instant' });
    render();
  }

  function headerHTML(title, subtitle, rightHTML = '') {
    return `
      <div class="view-header">
        <div class="view-title-group">
          <button class="icon-btn" data-go="home" title="الرئيسية">${ICONS.back}</button>
          <div>
            <h1 class="view-title">${esc(title)}</h1>
            ${subtitle ? `<p class="view-sub">${esc(subtitle)}</p>` : ''}
          </div>
        </div>
        <div>${rightHTML}</div>
      </div>
    `;
  }

  function computeDailyStats() {
    const activeToday = state.sales.filter((s) => s.status !== 'void' && isToday(s.createdAt));
    const voidToday = state.sales.filter((s) => s.status === 'void' && isToday(s.voidedAt || s.createdAt));
    const paymentsToday = state.payments.filter((p) => p.type === 'customer' && isToday(p.createdAt));
    const purchasesToday = state.purchases.filter((p) => p.status !== 'void' && isToday(p.createdAt));

    const salesTotal = activeToday.reduce((a, s) => a + Number(s.total || 0), 0);
    const salesPaid = activeToday.reduce((a, s) => a + Number(s.paid || 0), 0);
    const salesCredit = activeToday.reduce((a, s) => a + Number(s.remaining || 0), 0);
    const collectedDebt = paymentsToday.reduce((a, p) => a + Number(p.amount || 0), 0);
    const purchaseTotal = purchasesToday.reduce((a, p) => a + Number(p.total || 0), 0);
    const voidTotal = voidToday.reduce((a, s) => a + Number(s.total || 0), 0);

    let estProfit = 0;
    activeToday.forEach((inv) => {
      const disc = Number(inv.discount || 0);
      let invGross = 0;
      (inv.items || []).forEach((it) => {
        invGross += (Number(it.price || 0) - Number(it.cost || 0)) * Number(it.qty || 0);
      });
      estProfit += invGross - disc;
    });

    const waSent = activeToday.filter((s) => s.wa && ['sent', 'delivered', 'read', 'opened'].includes(s.wa.status)).length;
    const waPending = state.sales.filter((s) => s.status !== 'void' && (!s.wa || ['pending', 'queued', 'failed'].includes(s.wa.status))).length;

    return {
      invoicesCount: activeToday.length,
      voidCount: voidToday.length,
      salesTotal,
      salesPaid,
      salesCredit,
      collectedDebt,
      purchaseTotal,
      voidTotal,
      estProfit,
      waSent,
      waPending
    };
  }

  /* =====================================================================
   * 1) الرئيسية (Grid الـ 9 أقسام)
   * ===================================================================== */
  function renderHome(root) {
    const d = computeDailyStats();
    const totalCustDebt = state.customers.reduce((a, c) => a + Number(c.balance || 0), 0);
    const lowStockCount = state.products.filter((p) => Number(p.stock || 0) <= Number(p.minStock || state.settings.lowStockThreshold || 5)).length;

    const tiles = [
      { id: 'pos', name: 'الكاشير', icon: ICONS.pos, featured: true, badge: cart.length ? String(cart.reduce((a, c) => a + c.qty, 0)) : '' },
      { id: 'sales', name: 'المبيعات', icon: ICONS.sales, badge: d.waPending ? String(d.waPending) : '', badgeCls: 'rose' },
      { id: 'customers', name: 'الزبائن', icon: ICONS.customers, badge: state.customers.length ? String(state.customers.length) : '' },
      { id: 'centers', name: 'المراكز', icon: ICONS.centers },
      { id: 'products', name: 'المنتجات', icon: ICONS.products },
      { id: 'reports', name: 'التقارير', icon: ICONS.reports },
      { id: 'daily', name: 'ملخص اليوم', icon: ICONS.daily },
      { id: 'inventory', name: 'المخزون', icon: ICONS.inventory, badge: lowStockCount ? String(lowStockCount) : '', badgeCls: 'rose' },
      { id: 'settings', name: 'الإعدادات', icon: ICONS.settings }
    ];

    root.innerHTML = `
      <section class="hero-card">
        <div class="hero-top">
          <div>
            <div class="hero-label">مبيعات اليوم (${d.invoicesCount} فاتورة)</div>
            <div class="hero-val">${WA.formatNum(d.salesTotal)}<span class="hero-cur">${esc(cur())}</span></div>
          </div>
          <button class="btn btn-gold btn-sm" data-go="pos">+ فاتورة سريعة</button>
        </div>
        <div class="kpi-grid">
          <div class="kpi-mini">
            <div class="kpi-mini-label">التحصيل اليوم</div>
            <div class="kpi-mini-val green num">${WA.formatNum(d.salesPaid + d.collectedDebt)}</div>
          </div>
          <div class="kpi-mini">
            <div class="kpi-mini-label">ذمم الزبائن</div>
            <div class="kpi-mini-val rose num">${WA.formatNum(totalCustDebt)}</div>
          </div>
          <div class="kpi-mini">
            <div class="kpi-mini-label">واتساب معلّق</div>
            <div class="kpi-mini-val amber num">${d.waPending}</div>
          </div>
        </div>
      </section>

      <div class="section-label">
        <span>الأقسام الرئيسية</span>
        <span class="badge badge-gold">أوفلاين أولاً</span>
      </div>

      <div class="grid-9">
        ${tiles.map((t) => `
          <button class="tile ${t.featured ? 'featured' : ''}" data-go="${t.id}">
            ${t.badge ? `<span class="tile-badge ${t.badgeCls || ''}">${esc(t.badge)}</span>` : ''}
            <div class="tile-icon">${t.icon}</div>
            <div class="tile-name">${esc(t.name)}</div>
          </button>
        `).join('')}
      </div>
    `;
  }

  /* =====================================================================
   * 2) الكاشير (POS) + حفظ محلي + إرسال واتساب تلقائي
   * ===================================================================== */
  function renderPOS(root) {
    const categories = ['الكل', ...new Set(state.products.map((p) => p.category || 'عام').filter(Boolean))];
    const q = posSearch.trim().toLowerCase();
    const list = state.products.filter((p) => {
      const catOk = posCategory === 'الكل' || (p.category || 'عام') === posCategory;
      const qOk = !q || String(p.name).toLowerCase().includes(q) || String(p.sku || '').toLowerCase().includes(q);
      return catOk && qOk;
    });

    const cartMap = new Map(cart.map((c) => [c.productId, c.qty]));

    root.innerHTML = `
      ${headerHTML('الكاشير السريع', 'اختر الأصناف لإصدار فاتورة مبيعات فورية', cart.length ? `<button class="btn btn-rose btn-sm" id="clearCartBtn">تفريغ</button>` : '')}
      <div class="card" style="padding:10px">
        <input class="input" id="posSearchInput" type="search" placeholder="ابحث باسم الصنف أو الباركود..." value="${esc(posSearch)}" />
      </div>
      <div class="chips-row">
        ${categories.map((c) => `<button class="chip ${posCategory === c ? 'active' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}
      </div>
      <div class="pos-prod-grid">
        ${list.length ? list.map((p) => {
          const inQty = cartMap.get(p.id) || 0;
          const out = Number(p.stock || 0) <= 0;
          return `
            <button class="pos-prod ${inQty ? 'in-cart' : ''} ${out ? 'out' : ''}" data-add-prod="${esc(p.id)}">
              <div class="row-between" style="width:100%">
                <span class="badge ${out ? 'badge-rose' : 'badge-gold'}">متاح: ${p.stock}</span>
                ${inQty ? `<span class="badge badge-green">في السلة: ${inQty}</span>` : ''}
              </div>
              <div class="pos-prod-name">${esc(p.name)}</div>
              <div class="pos-prod-price">${money(p.salePrice)}</div>
              <div class="pos-prod-stock">${esc(p.unit || 'قطعة')} • ${esc(p.category || 'عام')}</div>
            </button>
          `;
        }).join('') : `<div class="empty-state" style="grid-column:1/-1">لا توجد أصناف مطابقة للبحث.</div>`}
      </div>
    `;

    document.getElementById('posSearchInput').oninput = (e) => {
      posSearch = e.target.value;
      const pos = e.target.selectionStart;
      renderPOS(root);
      const nextInput = document.getElementById('posSearchInput');
      if (nextInput) { nextInput.focus(); nextInput.setSelectionRange(pos, pos); }
    };
    const clearBtn = document.getElementById('clearCartBtn');
    if (clearBtn) clearBtn.onclick = () => { cart = []; renderPOS(root); renderStickyCart(); };

    root.querySelectorAll('[data-cat]').forEach((b) => {
      b.onclick = () => { posCategory = b.dataset.cat; renderPOS(root); };
    });
    root.querySelectorAll('[data-add-prod]').forEach((b) => {
      b.onclick = () => addToCart(b.dataset.addProd);
    });
  }

  function addToCart(productId) {
    const prod = state.products.find((p) => p.id === productId);
    if (!prod) return;
    if (Number(prod.stock || 0) <= 0) {
      return toast(`الكمية غير متوفرة للصنف: ${prod.name}`, 'rose');
    }
    const existing = cart.find((c) => c.productId === productId);
    if (existing) {
      if (existing.qty >= Number(prod.stock)) {
        return toast(`الحد الأقصى المتوفر في المخزون هو ${prod.stock}`, 'rose');
      }
      existing.qty += 1;
    } else {
      cart.push({
        productId: prod.id,
        name: prod.name,
        price: Number(prod.salePrice || 0),
        cost: Number(prod.costPrice || 0),
        qty: 1
      });
    }
    renderPOS(document.getElementById('appRoot'));
    renderStickyCart();
  }

  function renderStickyCart() {
    const bar = document.getElementById('stickyCartBar');
    if (route !== 'pos' || !cart.length) {
      bar.classList.add('hidden');
      return;
    }
    const qtySum = cart.reduce((a, c) => a + c.qty, 0);
    const total = cart.reduce((a, c) => a + c.qty * c.price, 0);
    bar.classList.remove('hidden');
    bar.innerHTML = `
      <div>
        <div style="font-size:12px;color:var(--text-muted)">${qtySum} صنف في السلة</div>
        <div style="font-size:17px;font-weight:800;color:var(--gold-light)">${money(total)}</div>
      </div>
      <button class="btn btn-gold" id="openCheckoutBtn">إتمام الفاتورة ←</button>
    `;
    document.getElementById('openCheckoutBtn').onclick = openCheckoutModal;
  }

  function openCheckoutModal() {
    if (!cart.length) return;
    const subtotal = cart.reduce((a, c) => a + c.qty * c.price, 0);
    const custOpts = `<option value="">زبون نقدي (بدون ذمة)</option>` +
      state.customers.map((c) => `<option value="${esc(c.id)}">${esc(c.name)} ${c.balance > 0 ? `(ذمة: ${WA.formatNum(c.balance)})` : ''}</option>`).join('');

    const html = `
      <div class="stack-md">
        <div class="stack-sm" id="cartItemsWrap">
          ${cart.map((it, idx) => `
            <div class="item-card" style="padding:10px">
              <div class="row-between">
                <div style="min-width:0">
                  <div class="item-title" style="font-size:14px">${esc(it.name)}</div>
                  <div class="item-meta">السعر المجمّد: ${money(it.price)}</div>
                </div>
                <div class="qty-ctrl">
                  <button data-cdec="${idx}">−</button>
                  <span>${it.qty}</span>
                  <button data-cinc="${idx}">+</button>
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <div class="field">
          <label>الزبون</label>
          <select class="select" id="chkCustomer">${custOpts}</select>
        </div>

        <div class="field">
          <label>رقم هاتف واتساب (تلقائي من الزبون أو سريع للبيع النقدي)</label>
          <input class="input" id="chkPhone" type="tel" dir="ltr" placeholder="0933123456" />
        </div>

        <div class="form-grid-2">
          <div class="field">
            <label>الخصم (${esc(cur())})</label>
            <input class="input num" id="chkDiscount" type="number" min="0" value="0" />
          </div>
          <div class="field">
            <label>المدفوع (${esc(cur())})</label>
            <input class="input num" id="chkPaid" type="number" min="0" value="${subtotal}" />
          </div>
        </div>

        <div class="row-wrap">
          <button class="btn btn-green btn-sm" id="quickCashBtn">دفع كامل</button>
          <button class="btn btn-rose btn-sm" id="quickCreditBtn">آجل كامل</button>
        </div>

        <div class="card gold-border" style="margin:0;background:#0B1220">
          <div class="row-between"><span>الإجمالي النهائي:</span><strong id="chkTotalLbl" style="color:var(--gold-light);font-size:18px">${money(subtotal)}</strong></div>
          <div class="row-between" style="margin-top:6px"><span>المتبقي (ذمة على الزبون):</span><strong id="chkRemLbl" style="color:var(--rose)">${money(0)}</strong></div>
        </div>

        <div class="switch-row">
          <div>
            <div style="font-size:13.5px;font-weight:700">إرسال الفاتورة تلقائياً عبر واتساب</div>
            <div style="font-size:11.5px;color:var(--text-muted)">${state.settings.wa.mode === 'cloud' ? 'إرسال صامت عبر الخادم (Cloud API)' : 'فتح تطبيق واتساب مباشرة (مجاني وأوفلاين)'}</div>
          </div>
          <label class="switch">
            <input type="checkbox" id="chkSendWa" ${state.settings.wa.autoOpenOnSave ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>

        <button class="btn btn-gold btn-block" id="confirmSaleBtn">تأكيد وحفظ الفاتورة</button>
      </div>
    `;

    openModal('إتمام فاتورة المبيعات', html, (close, body) => {
      const custSel = body.querySelector('#chkCustomer');
      const phoneIn = body.querySelector('#chkPhone');
      const discIn = body.querySelector('#chkDiscount');
      const paidIn = body.querySelector('#chkPaid');
      const totalLbl = body.querySelector('#chkTotalLbl');
      const remLbl = body.querySelector('#chkRemLbl');

      const recalc = () => {
        const sub = cart.reduce((a, c) => a + c.qty * c.price, 0);
        const disc = Math.max(0, Number(discIn.value || 0));
        const total = Math.max(0, sub - disc);
        const paid = Math.max(0, Number(paidIn.value || 0));
        const rem = Math.max(0, total - paid);
        totalLbl.innerHTML = money(total);
        remLbl.innerHTML = money(rem);
        return { sub, disc, total, paid: Math.min(paid, total), rem };
      };

      custSel.onchange = () => {
        const c = state.customers.find((x) => x.id === custSel.value);
        phoneIn.value = c ? (c.phone || '') : '';
      };
      discIn.oninput = recalc;
      paidIn.oninput = recalc;
      body.querySelector('#quickCashBtn').onclick = () => {
        const sub = cart.reduce((a, c) => a + c.qty * c.price, 0);
        const disc = Math.max(0, Number(discIn.value || 0));
        paidIn.value = Math.max(0, sub - disc);
        recalc();
      };
      body.querySelector('#quickCreditBtn').onclick = () => {
        if (!custSel.value) return toast('اختر زبوناً مسجلاً للبيع الآجل', 'rose');
        paidIn.value = 0;
        recalc();
      };

      body.querySelectorAll('[data-cdec]').forEach((b) => {
        b.onclick = () => {
          const idx = Number(b.dataset.cdec);
          if (!cart[idx]) return;
          cart[idx].qty -= 1;
          if (cart[idx].qty <= 0) cart.splice(idx, 1);
          close();
          renderPOS(document.getElementById('appRoot'));
          renderStickyCart();
          if (cart.length) openCheckoutModal();
        };
      });
      body.querySelectorAll('[data-cinc]').forEach((b) => {
        b.onclick = () => {
          const idx = Number(b.dataset.cinc);
          const it = cart[idx];
          const prod = it && state.products.find((p) => p.id === it.productId);
          if (it && prod && it.qty < Number(prod.stock)) {
            it.qty += 1;
            close();
            renderPOS(document.getElementById('appRoot'));
            renderStickyCart();
            openCheckoutModal();
          } else {
            toast('الكمية غير متوفرة في المخزون', 'rose');
          }
        };
      });

      body.querySelector('#confirmSaleBtn').onclick = async () => {
        const calc = recalc();
        const cust = state.customers.find((x) => x.id === custSel.value) || null;
        if (calc.rem > 0 && !cust) {
          return toast('البيع الآجل أو الجزئي يتطلب اختيار زبون مسجل', 'rose');
        }
        const wantWa = body.querySelector('#chkSendWa').checked;
        await confirmSale({
          customer: cust,
          phone: phoneIn.value.trim() || (cust ? cust.phone : ''),
          discount: calc.disc,
          total: calc.total,
          paid: calc.paid,
          remaining: calc.rem,
          sendWa: wantWa
        });
        close();
      };
    });
  }

  async function confirmSale({ customer, phone, discount, total, paid, remaining, sendWa }) {
    const now = Date.now();
    const invId = DB.numericCode('INV');
    const qItems = [];

    // 1. خصم المخزون وتجميد سعر البيع والتكلفة داخل الفاتورة
    const frozenItems = cart.map((it) => {
      const prod = state.products.find((p) => p.id === it.productId);
      if (prod) {
        prod.stock = Math.max(0, Number(prod.stock || 0) - Number(it.qty || 0));
        prod.updatedAt = now;
        qItems.push({ collection: 'products', docId: prod.id, payload: prod });
      }
      return {
        productId: it.productId,
        name: it.name,
        qty: Number(it.qty),
        price: Number(it.price), // سعر البيع المجمّد
        cost: Number(prod ? prod.costPrice : it.cost) // آخر تكلفة مجمّدة لحساب الربح بدقة
      };
    });

    // 2. تحديث دين الزبون عند البيع الآجل أو الجزئي
    if (customer && remaining > 0) {
      customer.balance = Number(customer.balance || 0) + remaining;
      customer.updatedAt = now;
      qItems.push({ collection: 'customers', docId: customer.id, payload: customer });
    }

    // 3. بناء حمولة الفاتورة مع حالة واتساب
    const waMode = state.settings.wa.mode || 'link';
    const waStatus = sendWa ? (waMode === 'cloud' ? 'queued' : 'pending') : 'pending';

    const invoice = {
      id: invId,
      customerId: customer ? customer.id : '',
      customerName: customer ? customer.name : 'زبون نقدي',
      customerPhone: phone || '',
      items: frozenItems,
      discount: Number(discount || 0),
      total: Number(total || 0),
      paid: Number(paid || 0),
      remaining: Number(remaining || 0),
      currency: cur(),
      status: 'active',
      voidReason: '',
      wa: {
        autoSend: Boolean(sendWa && waMode === 'cloud'),
        status: waStatus,
        attempts: 0,
        messageId: null,
        lastError: null,
        sentAt: null
      },
      createdAt: now,
      updatedAt: now
    };

    state.sales.unshift(invoice);
    qItems.push({ collection: 'sales', docId: invoice.id, payload: invoice });

    await persist({
      type: 'sale',
      action: 'إنشاء فاتورة مبيعات',
      refId: invoice.id,
      details: `${invoice.customerName} — الإجمالي ${WA.formatNum(invoice.total)} ${cur()} (مدفوع: ${WA.formatNum(invoice.paid)})`
    }, qItems);

    cart = [];
    renderStickyCart();

    // 4. تشغيل قناة إرسال واتساب
    if (sendWa && waMode === 'link') {
      const res = WA.openWhatsAppLink(invoice, state.settings);
      invoice.wa.status = res.opened ? 'opened' : 'pending';
      invoice.updatedAt = Date.now();
      await persist(null, [{ collection: 'sales', docId: invoice.id, payload: invoice }]);
      if (!res.opened) {
        toast(`تم حفظ الفاتورة ${invId}`, 'green', {
          label: 'فتح واتساب',
          onClick: () => window.open(res.url, '_blank', 'noopener,noreferrer')
        });
      } else {
        toast(`تم حفظ الفاتورة ${invId} وفتح واتساب`, 'green');
      }
    } else if (sendWa && waMode === 'cloud') {
      toast(`تم حفظ الفاتورة ${invId} ودفعها لطابور الإرسال السحابي`, 'green');
    } else {
      toast(`تم حفظ الفاتورة ${invId} بنجاح`, 'green');
    }

    render();
    openReceiptModal(invoice);
  }

  function openReceiptModal(invoice) {
    const waMeta = WA.statusMeta(invoice.wa && invoice.wa.status);
    const html = `
      <div class="stack-md">
        <div class="receipt-box" id="printableReceipt">
          <div style="text-align:center;margin-bottom:10px">
            <div style="font-size:19px;font-weight:800;color:var(--gold-light)">${esc(state.settings.businessName)}</div>
            <div style="font-size:12px;color:var(--text-muted)">${esc(invoice.id)} • ${WA.formatDateTime(invoice.createdAt)}</div>
            <div style="margin-top:6px"><span class="badge ${waMeta.cls}">${waMeta.icon} ${esc(waMeta.label)}</span></div>
            ${invoice.status === 'void' ? `<div style="margin-top:6px"><span class="badge badge-rose">ملغاة / مرتجع: ${esc(invoice.voidReason)}</span></div>` : ''}
          </div>
          <div class="divider"></div>
          <div style="margin-bottom:8px"><strong>الزبون:</strong> ${esc(invoice.customerName)} ${invoice.customerPhone ? `<span class="num">(${esc(invoice.customerPhone)})</span>` : ''}</div>
          ${(invoice.items || []).map((it) => `
            <div class="receipt-line">
              <span>${esc(it.name)} <small style="color:var(--text-muted)">(${it.qty} × ${WA.formatNum(it.price)})</small></span>
              <strong class="num">${WA.formatNum(it.qty * it.price)}</strong>
            </div>
          `).join('')}
          <div style="margin-top:10px">
            ${invoice.discount > 0 ? `<div class="row-between"><span>الخصم</span><span>${money(invoice.discount)}</span></div>` : ''}
            <div class="row-between" style="font-size:16px;color:var(--gold-light);margin-top:4px"><strong>الإجمالي</strong><strong>${money(invoice.total)}</strong></div>
            <div class="row-between" style="color:var(--green)"><span>المدفوع</span><span>${money(invoice.paid)}</span></div>
            <div class="row-between" style="color:${invoice.remaining > 0 ? 'var(--rose)' : 'var(--text-muted)'}"><span>المتبقي</span><span>${money(invoice.remaining)}</span></div>
          </div>
        </div>

        <div class="form-grid-2 no-print">
          <button class="btn btn-green" id="recWaBtn">إرسال عبر واتساب</button>
          <button class="btn btn-gold" id="recImgBtn">تحميل صورة PNG</button>
        </div>
        <button class="btn btn-soft btn-block no-print" id="recPrintBtn">طباعة / حفظ كـ PDF</button>
      </div>
    `;

    openModal(`إيصال ${invoice.id}`, html, (_, body) => {
      body.querySelector('#recWaBtn').onclick = async () => {
        const res = WA.openWhatsAppLink(invoice, state.settings);
        invoice.wa = Object.assign({}, invoice.wa, { status: 'opened' });
        invoice.updatedAt = Date.now();
        await persist(null, [{ collection: 'sales', docId: invoice.id, payload: invoice }]);
        if (!res.opened) toast('تم تجهيز رابط واتساب', 'gold');
        render();
      };
      body.querySelector('#recImgBtn').onclick = async () => {
        await WA.downloadReceiptImage(invoice, state.settings);
        toast('تم تحميل صورة الإيصال بنجاح', 'green');
      };
      body.querySelector('#recPrintBtn').onclick = () => window.print();
    });
  }

  /* =====================================================================
   * 3) المبيعات + صندوق واتساب + المرتجعات (Void بدون حذف نهائي)
   * ===================================================================== */
  function renderSales(root) {
    const filtered = state.sales.filter((s) => {
      if (salesFilter === 'active') return s.status !== 'void';
      if (salesFilter === 'void') return s.status === 'void';
      if (salesFilter === 'wa_pending') return s.status !== 'void' && (!s.wa || ['pending', 'queued', 'failed'].includes(s.wa.status));
      return true;
    });

    root.innerHTML = `
      ${headerHTML('سجل المبيعات', 'متابعة الفواتير، حالة واتساب، والمرتجعات')}
      <div class="chips-row">
        <button class="chip ${salesFilter === 'all' ? 'active' : ''}" data-sf="all">الكل (${state.sales.length})</button>
        <button class="chip ${salesFilter === 'active' ? 'active' : ''}" data-sf="active">الفعّالة</button>
        <button class="chip ${salesFilter === 'wa_pending' ? 'active' : ''}" data-sf="wa_pending">واتساب معلّق</button>
        <button class="chip ${salesFilter === 'void' ? 'active' : ''}" data-sf="void">المرتجعات</button>
      </div>
      <div class="stack-sm">
        ${filtered.length ? filtered.map((inv) => {
          const wa = WA.statusMeta(inv.wa && inv.wa.status);
          const isVoid = inv.status === 'void';
          return `
            <div class="item-card ${isVoid ? 'voided' : ''}">
              <div class="item-head">
                <div>
                  <div class="item-title">${esc(inv.customerName)} <span class="badge badge-gold num">${esc(inv.id)}</span></div>
                  <div class="item-meta">${WA.formatDateTime(inv.createdAt)} • ${(inv.items || []).length} أصناف</div>
                </div>
                <div style="text-align:left">
                  <div style="font-weight:800;color:var(--gold-light)">${money(inv.total)}</div>
                  ${inv.remaining > 0 ? `<div style="font-size:11.5px;color:var(--rose)">ذمة: ${WA.formatNum(inv.remaining)}</div>` : `<div style="font-size:11.5px;color:var(--green)">مدفوعة</div>`}
                </div>
              </div>
              <div class="row-wrap">
                <span class="badge ${wa.cls}">${wa.icon} واتساب: ${esc(wa.short)}</span>
                ${isVoid ? `<span class="badge badge-rose">مرتجع: ${esc(inv.voidReason)}</span>` : ''}
                ${inv.wa && inv.wa.lastError ? `<span class="badge badge-rose">${esc(inv.wa.lastError.slice(0, 38))}</span>` : ''}
              </div>
              <div class="row-wrap">
                <button class="btn btn-soft btn-sm" data-rec="${esc(inv.id)}">الإيصال / PDF</button>
                <button class="btn btn-green btn-sm" data-wa="${esc(inv.id)}">إرسال واتساب</button>
                ${!isVoid && state.settings.wa.mode === 'cloud' && inv.wa && ['failed', 'pending'].includes(inv.wa.status)
                  ? `<button class="btn btn-outline btn-sm" data-retry="${esc(inv.id)}">إعادة سحابي</button>` : ''}
                ${!isVoid ? `<button class="btn btn-rose btn-sm" data-void="${esc(inv.id)}">إرجاع (Void)</button>` : ''}
              </div>
            </div>
          `;
        }).join('') : `<div class="empty-state">لا توجد فواتير في هذا التصنيف.</div>`}
      </div>
    `;

    root.querySelectorAll('[data-sf]').forEach((b) => { b.onclick = () => { salesFilter = b.dataset.sf; renderSales(root); }; });
    root.querySelectorAll('[data-rec]').forEach((b) => {
      b.onclick = () => {
        const inv = state.sales.find((x) => x.id === b.dataset.rec);
        if (inv) openReceiptModal(inv);
      };
    });
    root.querySelectorAll('[data-wa]').forEach((b) => {
      b.onclick = async () => {
        const inv = state.sales.find((x) => x.id === b.dataset.wa);
        if (!inv) return;
        WA.openWhatsAppLink(inv, state.settings);
        inv.wa = Object.assign({}, inv.wa, { status: 'opened' });
        inv.updatedAt = Date.now();
        await persist(null, [{ collection: 'sales', docId: inv.id, payload: inv }]);
        renderSales(root);
      };
    });
    root.querySelectorAll('[data-retry]').forEach((b) => {
      b.onclick = async () => {
        const inv = state.sales.find((x) => x.id === b.dataset.retry);
        if (!inv) return;
        inv.wa = Object.assign({}, inv.wa, {
          autoSend: true,
          status: 'queued',
          lastError: null,
          attempts: Number((inv.wa && inv.wa.attempts) || 0)
        });
        inv.updatedAt = Date.now();
        await persist({
          type: 'wa_retry',
          action: 'إعادة إرسال فاتورة واتساب',
          refId: inv.id,
          details: `تمت إعادة دفع الفاتورة ${inv.id} إلى طابور Cloud API`
        }, [{ collection: 'sales', docId: inv.id, payload: inv }]);
        toast('تمت إعادة جدولة الإرسال السحابي', 'green');
        renderSales(root);
      };
    });
    root.querySelectorAll('[data-void]').forEach((b) => {
      b.onclick = () => openVoidSaleModal(b.dataset.void);
    });
  }

  function openVoidSaleModal(invId) {
    const inv = state.sales.find((x) => x.id === invId);
    if (!inv || inv.status === 'void') return;
    openModal(`إرجاع / إلغاء ${inv.id}`, `
      <div class="stack-md">
        <div class="card" style="background:rgba(244,63,94,0.08);border-color:rgba(244,63,94,0.35);margin:0">
          لن تُحذف الفاتورة نهائياً تطبيقاً لقاعدة التدقيق، بل ستتحول إلى حالة <strong>void</strong> مع إعادة الكميات للمخزون وعكس ذمة الزبون تلقائياً.
        </div>
        <div class="field">
          <label>سبب الإرجاع (إلزامي)</label>
          <textarea class="textarea" id="voidReasonIn" placeholder="مثال: خطأ في الكمية / إرجاع بضاعة من الزبون..."></textarea>
        </div>
        <button class="btn btn-rose btn-block" id="doVoidBtn">تأكيد الإرجاع واستعادة المخزون</button>
      </div>
    `, (close, body) => {
      body.querySelector('#doVoidBtn').onclick = async () => {
        const reason = body.querySelector('#voidReasonIn').value.trim();
        if (!reason) return toast('يجب كتابة سبب الإرجاع أولاً', 'rose');
        const now = Date.now();
        const qItems = [];

        inv.status = 'void';
        inv.voidReason = reason;
        inv.voidedAt = now;
        inv.updatedAt = now;
        qItems.push({ collection: 'sales', docId: inv.id, payload: inv });

        // إعادة الكميات للمخزون
        (inv.items || []).forEach((it) => {
          const prod = state.products.find((p) => p.id === it.productId);
          if (prod) {
            prod.stock = Number(prod.stock || 0) + Number(it.qty || 0);
            prod.updatedAt = now;
            qItems.push({ collection: 'products', docId: prod.id, payload: prod });
          }
        });

        // عكس ذمة الزبون بدقة
        if (inv.customerId && Number(inv.remaining || 0) > 0) {
          const cust = state.customers.find((c) => c.id === inv.customerId);
          if (cust) {
            cust.balance = Math.max(0, Number(cust.balance || 0) - Number(inv.remaining || 0));
            cust.updatedAt = now;
            qItems.push({ collection: 'customers', docId: cust.id, payload: cust });
          }
        }

        await persist({
          type: 'void',
          action: 'إرجاع فاتورة مبيعات (Void)',
          refId: inv.id,
          details: `السبب: ${reason} — تم استعادة الكميات والذمة`
        }, qItems);

        close();
        toast(`تم إرجاع الفاتورة ${inv.id} واستعادة المخزون والذمة`, 'green');
        render();
      };
    });
  }

  /* =====================================================================
   * 4) الزبائن والذمم والتحصيل
   * ===================================================================== */
  function renderCustomers(root) {
    const q = custSearch.trim().toLowerCase();
    const list = state.customers.filter((c) => !q || c.name.toLowerCase().includes(q) || String(c.phone || '').includes(q));
    const totalDebt = state.customers.reduce((a, c) => a + Number(c.balance || 0), 0);

    root.innerHTML = `
      ${headerHTML('الزبائن والذمم', `إجمالي الذمم: ${WA.formatNum(totalDebt)} ${cur()}`, `<button class="btn btn-gold btn-sm" id="addCustBtn">+ زبون</button>`)}
      <div class="card" style="padding:10px">
        <input class="input" id="custSearchIn" type="search" placeholder="ابحث باسم الزبون أو رقم الهاتف..." value="${esc(custSearch)}" />
      </div>
      <div class="stack-sm">
        ${list.length ? list.map((c) => `
          <div class="item-card">
            <div class="item-head">
              <div>
                <div class="item-title">${esc(c.name)}</div>
                <div class="item-meta"><span class="num">${esc(c.phone || 'بدون رقم')}</span> • ${esc(c.address || 'بدون عنوان')}</div>
              </div>
              <div style="text-align:left">
                <div style="font-size:11px;color:var(--text-muted)">الذمة المستحقة</div>
                <div style="font-weight:800;color:${c.balance > 0 ? 'var(--rose)' : 'var(--green)'}">${money(c.balance || 0)}</div>
              </div>
            </div>
            <div class="row-wrap">
              ${c.balance > 0 ? `<button class="btn btn-green btn-sm" data-pay-cust="${esc(c.id)}">تحصيل دفعة</button>` : ''}
              <button class="btn btn-soft btn-sm" data-edit-cust="${esc(c.id)}">تعديل</button>
              ${c.phone ? `<a class="btn btn-outline btn-sm" style="text-decoration:none" target="_blank" rel="noopener" href="${WA.buildWhatsAppLink(c.phone, `مرحباً ${c.name}، تذكير ودي بأن رصيدكم الحالي لدى ${state.settings.businessName} هو ${WA.formatNum(c.balance)} ${cur()}`, state.settings.countryCode)}">واتساب</a>` : ''}
            </div>
          </div>
        `).join('') : `<div class="empty-state">لا يوجد زبائن.</div>`}
      </div>
    `;

    document.getElementById('addCustBtn').onclick = () => openCustomerModal(null);
    document.getElementById('custSearchIn').oninput = (e) => {
      custSearch = e.target.value;
      const p = e.target.selectionStart;
      renderCustomers(root);
      const n = document.getElementById('custSearchIn');
      if (n) { n.focus(); n.setSelectionRange(p, p); }
    };
    root.querySelectorAll('[data-edit-cust]').forEach((b) => {
      b.onclick = () => openCustomerModal(state.customers.find((c) => c.id === b.dataset.editCust));
    });
    root.querySelectorAll('[data-pay-cust]').forEach((b) => {
      b.onclick = () => openPaymentModal('customer', state.customers.find((c) => c.id === b.dataset.payCust));
    });
  }

  function openCustomerModal(existing) {
    const isEdit = Boolean(existing);
    openModal(isEdit ? 'تعديل بيانات الزبون' : 'إضافة زبون جديد', `
      <div class="stack-md">
        <div class="field"><label>اسم الزبون / المحل *</label><input class="input" id="cName" value="${esc(existing ? existing.name : '')}" /></div>
        <div class="field"><label>رقم واتساب</label><input class="input" id="cPhone" dir="ltr" placeholder="0933123456" value="${esc(existing ? existing.phone : '')}" /></div>
        <div class="field"><label>العنوان / المنطقة</label><input class="input" id="cAddr" value="${esc(existing ? existing.address : '')}" /></div>
        <div class="field"><label>ملاحظات</label><textarea class="textarea" id="cNotes">${esc(existing ? existing.notes : '')}</textarea></div>
        <button class="btn btn-gold btn-block" id="saveCustBtn">${isEdit ? 'حفظ التعديلات' : 'إضافة الزبون'}</button>
      </div>
    `, (close, body) => {
      body.querySelector('#saveCustBtn').onclick = async () => {
        const name = body.querySelector('#cName').value.trim();
        if (!name) return toast('اسم الزبون مطلوب', 'rose');
        const now = Date.now();
        let rec;
        if (isEdit) {
          rec = existing;
          rec.name = name;
          rec.phone = body.querySelector('#cPhone').value.trim();
          rec.address = body.querySelector('#cAddr').value.trim();
          rec.notes = body.querySelector('#cNotes').value.trim();
          rec.updatedAt = now;
        } else {
          rec = {
            id: DB.genId('CUS'),
            name,
            phone: body.querySelector('#cPhone').value.trim(),
            address: body.querySelector('#cAddr').value.trim(),
            notes: body.querySelector('#cNotes').value.trim(),
            balance: 0,
            createdAt: now,
            updatedAt: now
          };
          state.customers.unshift(rec);
        }
        await persist({
          type: 'customer',
          action: isEdit ? 'تعديل زبون' : 'إضافة زبون جديد',
          refId: rec.id,
          details: rec.name
        }, [{ collection: 'customers', docId: rec.id, payload: rec }]);
        close();
        toast(isEdit ? 'تم تحديث بيانات الزبون' : 'تمت إضافة الزبون', 'green');
        render();
      };
    });
  }

  function openPaymentModal(type, party) {
    if (!party) return;
    const isCust = type === 'customer';
    openModal(isCust ? `تحصيل دفعة من ${party.name}` : `سداد دفعة إلى ${party.name}`, `
      <div class="stack-md">
        <div class="card" style="margin:0;background:#0B1220">
          الرصيد المستحق الحالي: <strong style="color:var(--rose)">${money(party.balance || 0)}</strong>
        </div>
        <div class="field">
          <label>قيمة الدفعة (${esc(cur())})</label>
          <input class="input num" id="payAmount" type="number" min="1" max="${party.balance}" value="${party.balance}" />
        </div>
        <div class="field"><label>ملاحظة</label><input class="input" id="payNote" placeholder="نقداً / حوالة..." /></div>
        <button class="btn btn-green btn-block" id="savePayBtn">تأكيد الدفعة (${isCust ? 'سند قبض' : 'سند صرف'})</button>
      </div>
    `, (close, body) => {
      body.querySelector('#savePayBtn').onclick = async () => {
        const amt = Number(body.querySelector('#payAmount').value || 0);
        if (amt <= 0) return toast('أدخل مبلغاً صحيحاً', 'rose');
        const now = Date.now();
        const payId = DB.numericCode('PAY');
        const pay = {
          id: payId,
          type,
          partyId: party.id,
          partyName: party.name,
          amount: amt,
          note: body.querySelector('#payNote').value.trim(),
          createdAt: now,
          updatedAt: now
        };
        party.balance = Math.max(0, Number(party.balance || 0) - amt);
        party.updatedAt = now;
        state.payments.unshift(pay);

        await persist({
          type: 'payment',
          action: isCust ? 'تحصيل دفعة زبون' : 'سداد دفعة لمركز',
          refId: pay.id,
          details: `${party.name} — ${WA.formatNum(amt)} ${cur()}`
        }, [
          { collection: 'payments', docId: pay.id, payload: pay },
          { collection: isCust ? 'customers' : 'centers', docId: party.id, payload: party }
        ]);
        close();
        toast(`تم تسجيل السند ${payId} بنجاح`, 'green');
        render();
      };
    });
  }

  /* =====================================================================
   * 5) المراكز والمشتريات (ربط إجباري بالمركز قبل الحفظ)
   * ===================================================================== */
  function renderCenters(root) {
    const totalDue = state.centers.reduce((a, c) => a + Number(c.balance || 0), 0);
    root.innerHTML = `
      ${headerHTML('المراكز والمشتريات', `المستحق للمراكز: ${WA.formatNum(totalDue)} ${cur()}`, `<button class="btn btn-gold btn-sm" id="addCenterBtn">+ مركز</button>`)}
      <button class="btn btn-gold btn-block" id="newPurchaseBtn" style="margin-bottom:12px">+ فاتورة مشتريات جديدة (رفع مخزون)</button>

      <div class="section-label"><span>المراكز والمورّدون (${state.centers.length})</span></div>
      <div class="stack-sm" style="margin-bottom:16px">
        ${state.centers.length ? state.centers.map((c) => `
          <div class="item-card">
            <div class="item-head">
              <div>
                <div class="item-title">${esc(c.name)}</div>
                <div class="item-meta"><span class="num">${esc(c.phone || '')}</span> ${esc(c.address || '')}</div>
              </div>
              <div style="text-align:left">
                <div style="font-size:11px;color:var(--text-muted)">مستحق للمركز</div>
                <div style="font-weight:800;color:${c.balance > 0 ? 'var(--rose)' : 'var(--green)'}">${money(c.balance || 0)}</div>
              </div>
            </div>
            <div class="row-wrap">
              ${c.balance > 0 ? `<button class="btn btn-green btn-sm" data-pay-ctr="${esc(c.id)}">سداد دفعة</button>` : ''}
              <button class="btn btn-soft btn-sm" data-pur-ctr="${esc(c.id)}">شراء من هذا المركز</button>
            </div>
          </div>
        `).join('') : `<div class="empty-state">أضف مركزاً أولاً لتسجيل المشتريات.</div>`}
      </div>

      <div class="section-label"><span>آخر فواتير المشتريات (${state.purchases.length})</span></div>
      <div class="stack-sm">
        ${state.purchases.length ? state.purchases.slice(0, 20).map((p) => `
          <div class="item-card">
            <div class="item-head">
              <div>
                <div class="item-title">${esc(p.centerName)} <span class="badge badge-gold num">${esc(p.id)}</span></div>
                <div class="item-meta">${WA.formatDateTime(p.createdAt)} • ${p.productName} (${p.qty} × ${WA.formatNum(p.unitCost)})</div>
              </div>
              <div style="text-align:left">
                <div style="font-weight:800;color:var(--gold-light)">${money(p.total)}</div>
                ${p.remaining > 0 ? `<div style="font-size:11px;color:var(--rose)">متبقي: ${WA.formatNum(p.remaining)}</div>` : `<div style="font-size:11px;color:var(--green)">مسددة</div>`}
              </div>
            </div>
          </div>
        `).join('') : `<div class="empty-state">لا توجد مشتريات مسجلة بعد.</div>`}
      </div>
    `;

    document.getElementById('addCenterBtn').onclick = openCenterModal;
    document.getElementById('newPurchaseBtn').onclick = () => openPurchaseModal('');
    root.querySelectorAll('[data-pay-ctr]').forEach((b) => {
      b.onclick = () => openPaymentModal('center', state.centers.find((c) => c.id === b.dataset.payCtr));
    });
    root.querySelectorAll('[data-pur-ctr]').forEach((b) => {
      b.onclick = () => openPurchaseModal(b.dataset.purCtr);
    });
  }

  function openCenterModal() {
    openModal('إضافة مركز / مورّد جديد', `
      <div class="stack-md">
        <div class="field"><label>اسم المركز *</label><input class="input" id="ctrName" /></div>
        <div class="field"><label>رقم الهاتف</label><input class="input" id="ctrPhone" dir="ltr" /></div>
        <div class="field"><label>العنوان</label><input class="input" id="ctrAddr" /></div>
        <button class="btn btn-gold btn-block" id="saveCtrBtn">حفظ المركز</button>
      </div>
    `, (close, body) => {
      body.querySelector('#saveCtrBtn').onclick = async () => {
        const name = body.querySelector('#ctrName').value.trim();
        if (!name) return toast('اسم المركز مطلوب', 'rose');
        const now = Date.now();
        const rec = {
          id: DB.genId('CTR'),
          name,
          phone: body.querySelector('#ctrPhone').value.trim(),
          address: body.querySelector('#ctrAddr').value.trim(),
          balance: 0,
          createdAt: now,
          updatedAt: now
        };
        state.centers.unshift(rec);
        await persist({ type: 'center', action: 'إضافة مركز', refId: rec.id, details: rec.name }, [{ collection: 'centers', docId: rec.id, payload: rec }]);
        close();
        toast('تمت إضافة المركز بنجاح', 'green');
        render();
      };
    });
  }

  function openPurchaseModal(preCenterId) {
    if (!state.centers.length) return toast('يجب إضافة مركز أولاً قبل تسجيل المشتريات', 'rose');
    if (!state.products.length) return toast('أضف منتجاً واحداً على الأقل أولاً', 'rose');
    const ctrOpts = `<option value="">— اختر المركز (إجباري) —</option>` +
      state.centers.map((c) => `<option value="${esc(c.id)}" ${preCenterId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');
    const prodOpts = state.products.map((p) => `<option value="${esc(p.id)}">${esc(p.name)} (المخزون: ${p.stock})</option>`).join('');

    openModal('فاتورة مشتريات جديدة', `
      <div class="stack-md">
        <div class="field"><label>المركز / المورّد (ربط إجباري) *</label><select class="select" id="purCenter">${ctrOpts}</select></div>
        <div class="field"><label>المنتج *</label><select class="select" id="purProd">${prodOpts}</select></div>
        <div class="form-grid-2">
          <div class="field"><label>الكمية المشتراة</label><input class="input num" id="purQty" type="number" min="1" value="10" /></div>
          <div class="field"><label>سعر التكلفة للقطعة</label><input class="input num" id="purCost" type="number" min="0" value="${state.products[0].costPrice || 0}" /></div>
        </div>
        <div class="field"><label>المدفوع للمركز (${esc(cur())})</label><input class="input num" id="purPaid" type="number" min="0" value="0" /></div>
        <div class="card gold-border" style="margin:0;background:#0B1220">
          <div class="row-between"><span>الإجمالي:</span><strong id="purTotalLbl" style="color:var(--gold-light)">${money(0)}</strong></div>
          <div class="row-between" style="margin-top:4px"><span>المستحق الجديد للمركز:</span><strong id="purRemLbl" style="color:var(--rose)">${money(0)}</strong></div>
        </div>
        <button class="btn btn-gold btn-block" id="savePurBtn">حفظ الشراء ورفع المخزون</button>
      </div>
    `, (close, body) => {
      const pSel = body.querySelector('#purProd');
      const qIn = body.querySelector('#purQty');
      const cIn = body.querySelector('#purCost');
      const paidIn = body.querySelector('#purPaid');

      const recalc = () => {
        const total = Math.max(0, Number(qIn.value || 0) * Number(cIn.value || 0));
        const paid = Math.max(0, Number(paidIn.value || 0));
        const rem = Math.max(0, total - paid);
        body.querySelector('#purTotalLbl').innerHTML = money(total);
        body.querySelector('#purRemLbl').innerHTML = money(rem);
        return { total, paid: Math.min(paid, total), rem };
      };
      pSel.onchange = () => {
        const pr = state.products.find((x) => x.id === pSel.value);
        if (pr) cIn.value = pr.costPrice || 0;
        recalc();
      };
      qIn.oninput = recalc; cIn.oninput = recalc; paidIn.oninput = recalc;
      recalc();

      body.querySelector('#savePurBtn').onclick = async () => {
        const ctr = state.centers.find((x) => x.id === body.querySelector('#purCenter').value);
        if (!ctr) return toast('قاعدة محاسبية: يجب ربط فاتورة الشراء بمركز قبل الحفظ', 'rose');
        const prod = state.products.find((x) => x.id === pSel.value);
        const qty = Number(qIn.value || 0);
        const unitCost = Number(cIn.value || 0);
        if (!prod || qty <= 0) return toast('تأكد من اختيار الصنف وكتابة كمية صحيحة', 'rose');

        const calc = recalc();
        const now = Date.now();
        const purId = DB.numericCode('PUR');

        // 1. رفع المخزون وتحديث آخر تكلفة
        prod.stock = Number(prod.stock || 0) + qty;
        prod.costPrice = unitCost;
        prod.centerId = ctr.id;
        prod.updatedAt = now;

        // 2. تسجيل المستحق للمركز
        if (calc.rem > 0) {
          ctr.balance = Number(ctr.balance || 0) + calc.rem;
          ctr.updatedAt = now;
        }

        const pur = {
          id: purId,
          centerId: ctr.id,
          centerName: ctr.name,
          productId: prod.id,
          productName: prod.name,
          qty,
          unitCost,
          total: calc.total,
          paid: calc.paid,
          remaining: calc.rem,
          status: 'active',
          createdAt: now,
          updatedAt: now
        };
        state.purchases.unshift(pur);

        await persist({
          type: 'purchase',
          action: 'فاتورة مشتريات',
          refId: purId,
          details: `${ctr.name} — ${prod.name} (${qty} × ${WA.formatNum(unitCost)})`
        }, [
          { collection: 'purchases', docId: pur.id, payload: pur },
          { collection: 'products', docId: prod.id, payload: prod },
          { collection: 'centers', docId: ctr.id, payload: ctr }
        ]);
        close();
        toast(`تم تسجيل الشراء ${purId} ورفع المخزون`, 'green');
        render();
      };
    });
  }

  /* =====================================================================
   * 6) المنتجات والأسعار
   * ===================================================================== */
  function renderProducts(root) {
    const q = prodSearch.trim().toLowerCase();
    const list = state.products.filter((p) => !q || p.name.toLowerCase().includes(q) || String(p.sku || '').toLowerCase().includes(q));
    root.innerHTML = `
      ${headerHTML('المنتجات والأسعار', `${state.products.length} صنف مسجل`, `<button class="btn btn-gold btn-sm" id="addProdBtn">+ صنف</button>`)}
      <div class="card" style="padding:10px">
        <input class="input" id="prodSearchIn" type="search" placeholder="ابحث بالاسم أو الباركود..." value="${esc(prodSearch)}" />
      </div>
      <div class="stack-sm">
        ${list.map((p) => {
          const margin = Number(p.salePrice || 0) - Number(p.costPrice || 0);
          return `
            <div class="item-card">
              <div class="item-head">
                <div>
                  <div class="item-title">${esc(p.name)}</div>
                  <div class="item-meta">${esc(p.category || 'عام')} • ${esc(p.unit || 'قطعة')} ${p.sku ? `• SKU: ${esc(p.sku)}` : ''}</div>
                </div>
                <span class="badge ${p.stock <= (p.minStock || state.settings.lowStockThreshold) ? 'badge-rose' : 'badge-green'}">المخزون: ${p.stock}</span>
              </div>
              <div class="row-between">
                <div class="row-wrap" style="font-size:12.5px">
                  <span>التكلفة: <strong>${WA.formatNum(p.costPrice)}</strong></span>
                  <span>البيع: <strong style="color:var(--gold-light)">${WA.formatNum(p.salePrice)}</strong></span>
                  <span style="color:${margin >= 0 ? 'var(--green)' : 'var(--rose)'}">الربح: ${WA.formatNum(margin)}</span>
                </div>
                <button class="btn btn-soft btn-sm" data-edit-prod="${esc(p.id)}">تعديل</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    document.getElementById('addProdBtn').onclick = () => openProductModal(null);
    document.getElementById('prodSearchIn').oninput = (e) => {
      prodSearch = e.target.value;
      const p = e.target.selectionStart;
      renderProducts(root);
      const n = document.getElementById('prodSearchIn');
      if (n) { n.focus(); n.setSelectionRange(p, p); }
    };
    root.querySelectorAll('[data-edit-prod]').forEach((b) => {
      b.onclick = () => openProductModal(state.products.find((p) => p.id === b.dataset.editProd));
    });
  }

  function openProductModal(existing) {
    const isEdit = Boolean(existing);
    openModal(isEdit ? 'تعديل منتج' : 'إضافة منتج جديد', `
      <div class="stack-md">
        <div class="field"><label>اسم المنتج *</label><input class="input" id="pName" value="${esc(existing ? existing.name : '')}" /></div>
        <div class="form-grid-2">
          <div class="field"><label>التصنيف</label><input class="input" id="pCat" value="${esc(existing ? existing.category : 'عام')}" /></div>
          <div class="field"><label>الوحدة</label><input class="input" id="pUnit" value="${esc(existing ? existing.unit : 'قطعة')}" /></div>
        </div>
        <div class="form-grid-2">
          <div class="field"><label>آخر تكلفة</label><input class="input num" id="pCost" type="number" min="0" value="${existing ? existing.costPrice : 0}" /></div>
          <div class="field"><label>سعر البيع</label><input class="input num" id="pSale" type="number" min="0" value="${existing ? existing.salePrice : 0}" /></div>
        </div>
        <div class="form-grid-2">
          <div class="field"><label>الكمية الحالية</label><input class="input num" id="pStock" type="number" min="0" value="${existing ? existing.stock : 0}" /></div>
          <div class="field"><label>حد التنبيه</label><input class="input num" id="pMin" type="number" min="0" value="${existing ? existing.minStock : 5}" /></div>
        </div>
        <div class="field"><label>رمز / باركود (اختياري)</label><input class="input num" id="pSku" value="${esc(existing ? existing.sku : '')}" /></div>
        <button class="btn btn-gold btn-block" id="saveProdBtn">${isEdit ? 'حفظ التعديلات' : 'إضافة المنتج'}</button>
      </div>
    `, (close, body) => {
      body.querySelector('#saveProdBtn').onclick = async () => {
        const name = body.querySelector('#pName').value.trim();
        if (!name) return toast('اسم المنتج مطلوب', 'rose');
        const now = Date.now();
        let rec;
        if (isEdit) {
          rec = existing;
          Object.assign(rec, {
            name,
            category: body.querySelector('#pCat').value.trim() || 'عام',
            unit: body.querySelector('#pUnit').value.trim() || 'قطعة',
            costPrice: Number(body.querySelector('#pCost').value || 0),
            salePrice: Number(body.querySelector('#pSale').value || 0),
            stock: Number(body.querySelector('#pStock').value || 0),
            minStock: Number(body.querySelector('#pMin').value || 5),
            sku: body.querySelector('#pSku').value.trim(),
            updatedAt: now
          });
        } else {
          rec = {
            id: DB.genId('PRD'),
            name,
            category: body.querySelector('#pCat').value.trim() || 'عام',
            unit: body.querySelector('#pUnit').value.trim() || 'قطعة',
            costPrice: Number(body.querySelector('#pCost').value || 0),
            salePrice: Number(body.querySelector('#pSale').value || 0),
            stock: Number(body.querySelector('#pStock').value || 0),
            minStock: Number(body.querySelector('#pMin').value || 5),
            sku: body.querySelector('#pSku').value.trim(),
            centerId: state.centers[0] ? state.centers[0].id : '',
            createdAt: now,
            updatedAt: now
          };
          state.products.unshift(rec);
        }
        await persist({ type: 'product', action: isEdit ? 'تعديل منتج' : 'إضافة منتج', refId: rec.id, details: rec.name }, [{ collection: 'products', docId: rec.id, payload: rec }]);
        close();
        toast(isEdit ? 'تم تحديث المنتج' : 'تمت إضافة المنتج', 'green');
        render();
      };
    });
  }

  /* =====================================================================
   * 7) التقارير وسجل التدقيق (Audit Log)
   * ===================================================================== */
  function renderReports(root) {
    const activeSales = state.sales.filter((s) => s.status !== 'void');
    const totalSales = activeSales.reduce((a, s) => a + Number(s.total || 0), 0);
    const totalPurchases = state.purchases.reduce((a, p) => a + Number(p.total || 0), 0);
    const totalCustDebt = state.customers.reduce((a, c) => a + Number(c.balance || 0), 0);
    const totalCtrDue = state.centers.reduce((a, c) => a + Number(c.balance || 0), 0);
    let totalProfit = 0;
    const prodAgg = new Map();

    activeSales.forEach((inv) => {
      let gross = 0;
      (inv.items || []).forEach((it) => {
        gross += (Number(it.price || 0) - Number(it.cost || 0)) * Number(it.qty || 0);
        const curAgg = prodAgg.get(it.name) || { qty: 0, rev: 0 };
        curAgg.qty += Number(it.qty || 0);
        curAgg.rev += Number(it.qty || 0) * Number(it.price || 0);
        prodAgg.set(it.name, curAgg);
      });
      totalProfit += gross - Number(inv.discount || 0);
    });

    const topProducts = Array.from(prodAgg.entries()).sort((a, b) => b[1].rev - a[1].rev).slice(0, 5);

    root.innerHTML = `
      ${headerHTML('التقارير وسجل التدقيق', 'تحليل الأداء المالي وتتبع العمليات')}
      <div class="stat-grid">
        <div class="stat-box"><div class="lbl">إجمالي المبيعات</div><div class="val">${WA.formatNum(totalSales)}</div></div>
        <div class="stat-box"><div class="lbl">صافي الربح التقديري</div><div class="val green">${WA.formatNum(totalProfit)}</div></div>
        <div class="stat-box"><div class="lbl">ذمم الزبائن</div><div class="val rose">${WA.formatNum(totalCustDebt)}</div></div>
        <div class="stat-box"><div class="lbl">مستحق للمراكز</div><div class="val sky">${WA.formatNum(totalCtrDue)}</div></div>
      </div>

      <div class="card">
        <h3 class="card-title">الأصناف الأكثر مبيعاً <span>إجمالي المشتريات: ${WA.formatNum(totalPurchases)}</span></h3>
        ${topProducts.length ? topProducts.map(([name, info], i) => `
          <div class="receipt-line">
            <span>${i + 1}. ${esc(name)} <small style="color:var(--text-muted)">(${info.qty} قطعة)</small></span>
            <strong style="color:var(--gold-light)">${money(info.rev)}</strong>
          </div>
        `).join('') : `<div class="empty-state" style="padding:16px">لا توجد مبيعات كافية بعد.</div>`}
      </div>

      <div class="card">
        <h3 class="card-title">سجل التدقيق الأمني (Audit Log) <span class="badge badge-gold">${state.auditLog.length}</span></h3>
        <div class="stack-sm">
          ${state.auditLog.slice(0, 25).map((a) => `
            <div style="padding:8px 0;border-bottom:1px solid var(--line);font-size:12.5px">
              <div class="row-between">
                <strong>${esc(a.action)}</strong>
                <span class="badge badge-sky num">${esc(a.refId || '')}</span>
              </div>
              <div style="color:var(--text-muted);margin-top:2px">${esc(a.details || '')} • ${WA.formatDateTime(a.createdAt)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  /* =====================================================================
   * 8) تقرير الملخص لليوم
   * ===================================================================== */
  function renderDaily(root) {
    const d = computeDailyStats();
    const summaryText = [
      `📊 *ملخص يوم ${DB.todayISO()} — ${state.settings.businessName}*`,
      `━━━━━━━━━━━━━━`,
      `عدد الفواتير الفعّالة: ${d.invoicesCount}`,
      `إجمالي المبيعات: ${WA.formatNum(d.salesTotal)} ${cur()}`,
      `المقبوض من المبيعات: ${WA.formatNum(d.salesPaid)} ${cur()}`,
      `المبيعات الآجلة: ${WA.formatNum(d.salesCredit)} ${cur()}`,
      `تحصيل ذمم سابقة: ${WA.formatNum(d.collectedDebt)} ${cur()}`,
      `إجمالي النقد الداخل: ${WA.formatNum(d.salesPaid + d.collectedDebt)} ${cur()}`,
      `المشتريات اليوم: ${WA.formatNum(d.purchaseTotal)} ${cur()}`,
      `المرتجعات (${d.voidCount}): ${WA.formatNum(d.voidTotal)} ${cur()}`,
      `الربح التقديري: ${WA.formatNum(d.estProfit)} ${cur()}`,
      `فواتير واتساب المرسلة اليوم: ${d.waSent}`
    ].join('\n');

    root.innerHTML = `
      ${headerHTML('تقرير الملخص لليوم', DB.todayISO())}
      <div class="stat-grid">
        <div class="stat-box"><div class="lbl">مبيعات اليوم</div><div class="val">${WA.formatNum(d.salesTotal)}</div></div>
        <div class="stat-box"><div class="lbl">النقد الداخل اليوم</div><div class="val green">${WA.formatNum(d.salesPaid + d.collectedDebt)}</div></div>
        <div class="stat-box"><div class="lbl">الآجل اليوم</div><div class="val rose">${WA.formatNum(d.salesCredit)}</div></div>
        <div class="stat-box"><div class="lbl">الربح التقديري</div><div class="val sky">${WA.formatNum(d.estProfit)}</div></div>
      </div>
      <div class="card gold-border">
        <div class="receipt-line"><span>عدد الفواتير الفعّالة</span><strong class="num">${d.invoicesCount}</strong></div>
        <div class="receipt-line"><span>تحصيل ذمم سابقة</span><strong>${money(d.collectedDebt)}</strong></div>
        <div class="receipt-line"><span>المشتريات اليوم</span><strong>${money(d.purchaseTotal)}</strong></div>
        <div class="receipt-line"><span>المرتجعات (Void)</span><strong style="color:var(--rose)">${d.voidCount} (${money(d.voidTotal)})</strong></div>
        <div class="receipt-line" style="border:none"><span>فواتير واتساب المُرسلة / المفتوحة</span><strong class="num">${d.waSent}</strong></div>
      </div>
      <button class="btn btn-green btn-block" id="shareDailyWaBtn">مشاركة ملخص اليوم عبر واتساب</button>
    `;

    document.getElementById('shareDailyWaBtn').onclick = () => {
      window.open(WA.buildWhatsAppLink(state.settings.phone || '', summaryText, state.settings.countryCode), '_blank', 'noopener,noreferrer');
    };
  }

  /* =====================================================================
   * 9) المخزون والجرد الفعلي
   * ===================================================================== */
  function renderInventory(root) {
    const low = (p) => Number(p.stock || 0) <= Number(p.minStock || state.settings.lowStockThreshold || 5);
    const list = state.products.filter((p) => invFilter === 'low' ? low(p) : true);
    const valCost = state.products.reduce((a, p) => a + Number(p.stock || 0) * Number(p.costPrice || 0), 0);
    const valSale = state.products.reduce((a, p) => a + Number(p.stock || 0) * Number(p.salePrice || 0), 0);

    root.innerHTML = `
      ${headerHTML('المخزون والجرد', 'مراقبة الكميات وتنفيذ تسويات الجرد')}
      <div class="stat-grid" style="grid-template-columns:repeat(2,1fr)">
        <div class="stat-box"><div class="lbl">قيمة المخزون بالتكلفة</div><div class="val">${WA.formatNum(valCost)}</div></div>
        <div class="stat-box"><div class="lbl">قيمة المخزون بسعر البيع</div><div class="val green">${WA.formatNum(valSale)}</div></div>
      </div>
      <div class="chips-row">
        <button class="chip ${invFilter === 'all' ? 'active' : ''}" data-if="all">كل الأصناف (${state.products.length})</button>
        <button class="chip ${invFilter === 'low' ? 'active' : ''}" data-if="low">منخفضة / نافدة (${state.products.filter(low).length})</button>
      </div>
      <div class="stack-sm">
        ${list.map((p) => `
          <div class="item-card">
            <div class="item-head">
              <div>
                <div class="item-title">${esc(p.name)}</div>
                <div class="item-meta">حد التنبيه: ${p.minStock || 5} • التكلفة: ${WA.formatNum(p.costPrice)}</div>
              </div>
              <span class="badge ${low(p) ? 'badge-rose' : 'badge-green'}">${p.stock} ${esc(p.unit || 'قطعة')}</span>
            </div>
            <button class="btn btn-outline btn-sm" data-adj="${esc(p.id)}">جرد / تسوية كمية</button>
          </div>
        `).join('')}
      </div>
    `;

    root.querySelectorAll('[data-if]').forEach((b) => { b.onclick = () => { invFilter = b.dataset.if; renderInventory(root); }; });
    root.querySelectorAll('[data-adj]').forEach((b) => {
      b.onclick = () => openStockAdjustModal(state.products.find((p) => p.id === b.dataset.adj));
    });
  }

  function openStockAdjustModal(prod) {
    if (!prod) return;
    openModal(`جرد: ${prod.name}`, `
      <div class="stack-md">
        <div class="card" style="margin:0;background:#0B1220">الكمية المسجلة حالياً: <strong>${prod.stock}</strong> ${esc(prod.unit || 'قطعة')}</div>
        <div class="field"><label>الكمية الفعلية الجديدة</label><input class="input num" id="adjQty" type="number" min="0" value="${prod.stock}" /></div>
        <div class="field"><label>سبب التسوية (إلزامي للتدقيق)</label><input class="input" id="adjReason" placeholder="جرد دوري / تلف / فرق عد..." /></div>
        <button class="btn btn-gold btn-block" id="saveAdjBtn">اعتماد الجرد وتسجيله</button>
      </div>
    `, (close, body) => {
      body.querySelector('#saveAdjBtn').onclick = async () => {
        const nextQty = Number(body.querySelector('#adjQty').value);
        const reason = body.querySelector('#adjReason').value.trim();
        if (!reason) return toast('اكتب سبب تسوية الجرد لتوثيقه في سجل التدقيق', 'rose');
        const oldQty = Number(prod.stock || 0);
        const now = Date.now();
        prod.stock = Math.max(0, nextQty);
        prod.updatedAt = now;
        const adj = {
          id: DB.genId('ADJ'),
          productId: prod.id,
          productName: prod.name,
          oldQty,
          newQty: prod.stock,
          diff: prod.stock - oldQty,
          reason,
          createdAt: now,
          updatedAt: now
        };
        state.stockAdjustments.unshift(adj);
        await persist({
          type: 'inventory',
          action: 'تسوية جرد مخزون',
          refId: adj.id,
          details: `${prod.name}: من ${oldQty} إلى ${prod.stock} (${reason})`
        }, [
          { collection: 'stockAdjustments', docId: adj.id, payload: adj },
          { collection: 'products', docId: prod.id, payload: prod }
        ]);
        close();
        toast('تم تحديث المخزون وتوثيق الجرد', 'green');
        render();
      };
    });
  }

  /* =====================================================================
   * 10) الإعدادات (الهوية + قالب واتساب + PIN + Firebase + نسخ احتياطي JSON)
   * ===================================================================== */
  function renderSettings(root) {
    const s = state.settings;
    const fbJson = s.firebaseConfig ? JSON.stringify(s.firebaseConfig, null, 2) : '';

    root.innerHTML = `
      ${headerHTML('الإعدادات والمزامنة', 'التحكم الكامل بهوية التطبيق والأمان')}

      <div class="card">
        <h3 class="card-title">هوية النشاط التجاري</h3>
        <div class="stack-sm">
          <div class="field"><label>اسم الموزع / المؤسسة</label><input class="input" id="setBiz" value="${esc(s.businessName)}" /></div>
          <div class="form-grid-2">
            <div class="field"><label>العملة</label><input class="input" id="setCur" value="${esc(s.currency)}" /></div>
            <div class="field"><label>رمز الدولة للواتساب</label><input class="input num" id="setCc" value="${esc(s.countryCode)}" /></div>
          </div>
          <div class="field"><label>رقم هاتفك (لمشاركة الملخص اليومي)</label><input class="input" id="setPhone" dir="ltr" value="${esc(s.phone)}" /></div>
        </div>
      </div>

      <div class="card gold-border">
        <h3 class="card-title">إعدادات إرسال واتساب</h3>
        <div class="stack-sm">
          <div class="field">
            <label>وضع الإرسال</label>
            <select class="select" id="setWaMode">
              <option value="link" ${s.wa.mode === 'link' ? 'selected' : ''}>مجاني / أوفلاين (فتح رابط wa.me تلقائياً)</option>
              <option value="cloud" ${s.wa.mode === 'cloud' ? 'selected' : ''}>سحابي صامت (Firebase Functions + WhatsApp Cloud API)</option>
            </select>
          </div>
          <div class="switch-row">
            <span>فتح / إرسال تلقائي فور حفظ الفاتورة</span>
            <label class="switch"><input type="checkbox" id="setWaAuto" ${s.wa.autoOpenOnSave ? 'checked' : ''} /><span class="slider"></span></label>
          </div>
          <div class="field"><label>ترويسة الإيصال</label><input class="input" id="setWaHead" value="${esc(s.wa.header)}" /></div>
          <div class="field"><label>تذييل الإيصال</label><input class="input" id="setWaFoot" value="${esc(s.wa.footer)}" /></div>
          <button class="btn btn-gold btn-block" id="saveGeneralSettingsBtn">حفظ الإعدادات والقالب</button>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">قفل الأمان (PIN) <span class="badge ${s.pinEnabled ? 'badge-green' : 'badge-amber'}">${s.pinEnabled ? 'مفعّل' : 'غير مفعّل'}</span></h3>
        <div class="row-wrap">
          <button class="btn btn-outline btn-sm" id="setupPinBtn">${s.pinEnabled ? 'تغيير رمز PIN' : 'تفعيل قفل PIN'}</button>
          ${s.pinEnabled ? `<button class="btn btn-rose btn-sm" id="disablePinBtn">إيقاف القفل</button>` : ''}
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">الربط السحابي (Firebase Firestore)</h3>
        <p style="font-size:12px;color:var(--text-muted);margin:0 0 8px">الصق كائن إعدادات <code>firebaseConfig</code> كـ JSON للربط السحابي الاختياري. التطبيق يعمل بكامل قوته محلياً حتى بدونه.</p>
        <div class="field">
          <textarea class="textarea" id="fbConfigIn" dir="ltr" placeholder='{"apiKey":"...","authDomain":"...","projectId":"..."}'>${esc(fbJson)}</textarea>
        </div>
        <div class="row-wrap" style="margin-top:8px">
          <button class="btn btn-gold btn-sm" id="connectFbBtn">حفظ واتصال</button>
          <button class="btn btn-soft btn-sm" id="syncNowBtn">مزامنة الآن</button>
          ${s.firebaseConfig ? `<button class="btn btn-rose btn-sm" id="disconnectFbBtn">فصل السحابة</button>` : ''}
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">النسخ الاحتياطي (JSON)</h3>
        <div class="row-wrap">
          <button class="btn btn-green btn-sm" id="exportJsonBtn">تصدير نسخة JSON</button>
          <label class="btn btn-outline btn-sm" style="cursor:pointer">
            استيراد نسخة JSON
            <input type="file" id="importJsonIn" accept="application/json,.json" hidden />
          </label>
        </div>
      </div>
    `;

    document.getElementById('saveGeneralSettingsBtn').onclick = async () => {
      s.businessName = document.getElementById('setBiz').value.trim() || 'موزع عاشور';
      s.currency = document.getElementById('setCur').value.trim() || 'ل.س';
      s.countryCode = document.getElementById('setCc').value.replace(/\D/g, '') || '963';
      s.phone = document.getElementById('setPhone').value.trim();
      s.wa.mode = document.getElementById('setWaMode').value;
      s.wa.autoOpenOnSave = document.getElementById('setWaAuto').checked;
      s.wa.header = document.getElementById('setWaHead').value;
      s.wa.footer = document.getElementById('setWaFoot').value;
      await persist({ type: 'settings', action: 'تحديث الإعدادات', refId: 'SET', details: 'تم تحديث هوية التطبيق وقالب واتساب' });
      toast('تم حفظ الإعدادات بنجاح', 'green');
    };

    document.getElementById('setupPinBtn').onclick = () => openSetPinModal();
    const disBtn = document.getElementById('disablePinBtn');
    if (disBtn) disBtn.onclick = async () => {
      s.pinEnabled = false;
      s.pinHash = null;
      await persist({ type: 'security', action: 'إيقاف قفل PIN', refId: 'PIN', details: 'تم تعطيل قفل الشاشة' });
      toast('تم إيقاف قفل PIN', 'gold');
      renderSettings(root);
    };

    document.getElementById('connectFbBtn').onclick = async () => {
      try {
        const cfg = Sync.parseConfigInput(document.getElementById('fbConfigIn').value);
        if (!cfg) return toast('أدخل JSON إعدادات Firebase أولاً', 'rose');
        s.firebaseConfig = cfg;
        s.syncEnabled = true;
        await DB.saveState(state);
        const ok = await Sync.init(cfg, syncCallbacks());
        if (ok) {
          toast('تم الاتصال بـ Firebase بنجاح', 'green');
          await Sync.syncNow(state);
          render();
        } else {
          toast('تم حفظ الإعدادات لكن تعذر الاتصال حالياً', 'rose');
        }
      } catch (err) {
        toast(err.message || 'صيغة JSON غير صالحة', 'rose');
      }
    };

    document.getElementById('syncNowBtn').onclick = async () => {
      const res = await Sync.syncNow(state);
      if (res.ok) {
        toast(`تمت المزامنة: رفع ${res.pushed} / جلب ${res.pulled}`, 'green');
        render();
      } else {
        toast('الاتصال السحابي غير مفعّل أو لا يوجد إنترنت', 'rose');
      }
    };

    const discBtn = document.getElementById('disconnectFbBtn');
    if (discBtn) discBtn.onclick = async () => {
      await Sync.signOut();
      s.firebaseConfig = null;
      s.syncEnabled = false;
      await DB.saveState(state);
      toast('تم فصل الربط السحابي (بياناتك المحلية محفوظة)', 'gold');
      render();
    };

    document.getElementById('exportJsonBtn').onclick = () => {
      DB.exportJSON(state);
      toast('تم تصدير النسخة الاحتياطية JSON', 'green');
    };

    document.getElementById('importJsonIn').onchange = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        await DB.createAutoBackup(state, 'قبل الاستيراد');
        state = DB.parseImportedJSON(text);
        await DB.saveState(state);
        toast('تم استيراد النسخة الاحتياطية بنجاح', 'green');
        render();
      } catch (err) {
        toast(err.message || 'فشل استيراد الملف', 'rose');
      }
    };
  }

  function openSetPinModal() {
    openModal('تعيين رمز PIN (4 أرقام)', `
      <div class="stack-md">
        <div class="field"><label>أدخل رمزاً من 4 أرقام</label><input class="input num" id="newPinIn" type="password" inputmode="numeric" maxlength="4" placeholder="••••" /></div>
        <button class="btn btn-gold btn-block" id="savePinBtn">حفظ وتفعيل القفل</button>
      </div>
    `, (close, body) => {
      body.querySelector('#savePinBtn').onclick = async () => {
        const pin = body.querySelector('#newPinIn').value.trim();
        if (!/^\d{4}$/.test(pin)) return toast('يجب إدخال 4 أرقام بالضبط', 'rose');
        state.settings.pinHash = await DB.hashPin(pin);
        state.settings.pinEnabled = true;
        await persist({ type: 'security', action: 'تعيين قفل PIN', refId: 'PIN', details: 'تم تفعيل رمز حماية للشاشة' });
        close();
        toast('تم تفعيل قفل PIN بنجاح', 'green');
        render();
      };
    });
  }

  function showPinLock() {
    if (!state.settings.pinEnabled || !state.settings.pinHash) {
      return openSetPinModal();
    }
    pinLocked = true;
    pinBuffer = '';
    renderPinOverlay();
  }

  function renderPinOverlay() {
    const ov = document.getElementById('pinOverlay');
    if (!pinLocked) { ov.classList.add('hidden'); return; }
    ov.classList.remove('hidden');
    ov.innerHTML = `
      <img src="./icon.svg" alt="" style="width:62px;height:62px;border-radius:18px;margin-bottom:10px" />
      <h2 style="margin:0;color:var(--gold-light)">${esc(state.settings.businessName)}</h2>
      <p style="margin:6px 0 0;color:var(--text-muted);font-size:13px">أدخل رمز PIN لفتح التطبيق</p>
      <div class="pin-dots">
        ${[0, 1, 2, 3].map((i) => `<span class="pin-dot ${pinBuffer.length > i ? 'filled' : ''}"></span>`).join('')}
      </div>
      <div class="pin-pad">
        ${['1','2','3','4','5','6','7','8','9','C','0','⌫'].map((k) => `<button class="pin-key" data-pk="${k}">${k}</button>`).join('')}
      </div>
    `;
    ov.querySelectorAll('[data-pk]').forEach((b) => {
      b.onclick = async () => {
        const k = b.dataset.pk;
        if (k === 'C') pinBuffer = '';
        else if (k === '⌫') pinBuffer = pinBuffer.slice(0, -1);
        else if (pinBuffer.length < 4) pinBuffer += k;

        if (pinBuffer.length === 4) {
          const h = await DB.hashPin(pinBuffer);
          if (h === state.settings.pinHash) {
            pinLocked = false;
            ov.classList.add('hidden');
            return;
          } else {
            pinBuffer = '';
            toast('رمز PIN غير صحيح', 'rose');
          }
        }
        renderPinOverlay();
      };
    });
  }

  function syncCallbacks() {
    return {
      status: () => updateHeader(),
      waUpdate: async (invoiceId, waData) => {
        const inv = state.sales.find((s) => s.id === invoiceId);
        if (!inv) return;
        const prev = inv.wa && inv.wa.status;
        if (prev !== waData.status) {
          inv.wa = Object.assign({}, inv.wa, waData);
          await DB.saveState(state);
          if (waData.status === 'sent') {
            toast(`تم إرسال فاتورة ${invoiceId} عبر واتساب`, 'green');
          } else if (waData.status === 'delivered') {
            toast(`تم تسليم فاتورة ${invoiceId} للزبون`, 'green');
          }
          if (route === 'sales' || route === 'home') render();
        }
      },
      remoteMerge: (count) => {
        toast(`تم جلب ${count} تحديثات من السحابة`, 'green');
        render();
      }
    };
  }

  function render() {
    const root = document.getElementById('appRoot');
    updateHeader();
    switch (route) {
      case 'pos': renderPOS(root); break;
      case 'sales': renderSales(root); break;
      case 'customers': renderCustomers(root); break;
      case 'centers': renderCenters(root); break;
      case 'products': renderProducts(root); break;
      case 'reports': renderReports(root); break;
      case 'daily': renderDaily(root); break;
      case 'inventory': renderInventory(root); break;
      case 'settings': renderSettings(root); break;
      default: renderHome(root); break;
    }
    root.querySelectorAll('[data-go]').forEach((b) => {
      b.onclick = () => navigate(b.dataset.go);
    });
    renderStickyCart();
  }

  async function boot() {
    state = await DB.loadState();
    queueCount = (await DB.getSyncQueue()).length;

    document.getElementById('brandHomeBtn').onclick = () => navigate('home');
    document.getElementById('lockBtn').onclick = showPinLock;
    document.getElementById('syncPillBtn').onclick = async () => {
      if (!Sync.isConnected()) return navigate('settings');
      const res = await Sync.syncNow(state);
      if (res.ok) toast(`محدّث: ${res.pushed} رفع / ${res.pulled} جلب`, 'green');
    };
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.onclick = () => navigate(btn.dataset.nav);
    });

    window.addEventListener('online', async () => {
      updateHeader();
      if (Sync.isConnected()) {
        await Sync.syncNow(state);
        render();
      }
    });
    window.addEventListener('offline', () => updateHeader());

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }

    if (state.settings.pinEnabled && state.settings.pinHash) {
      pinLocked = true;
      renderPinOverlay();
    }

    render();

    if (state.settings.syncEnabled && state.settings.firebaseConfig) {
      Sync.init(state.settings.firebaseConfig, syncCallbacks()).then((ok) => {
        if (ok && navigator.onLine) Sync.syncNow(state).then(() => render());
      });
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
