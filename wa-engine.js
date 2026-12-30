/* wa-engine.js — محرك إرسال فواتير واتساب (wa.me + Cloud Outbox) + تصدير صورة إيصال/PDF */
(function (global) {
  'use strict';

  function normalizePhone(raw, defaultCountryCode = '963') {
    const digits = String(raw || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('00')) return digits.slice(2);
    if (digits.startsWith('0')) return String(defaultCountryCode).replace(/\D/g, '') + digits.slice(1);
    return digits;
  }

  function formatNum(n) {
    const v = Number(n || 0);
    return v.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }

  function formatDateTime(ts) {
    const d = new Date(ts || Date.now());
    const date = d.toLocaleDateString('ar-SY', { year: 'numeric', month: '2-digit', day: '2-digit' });
    const time = d.toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' });
    return `${date} - ${time}`;
  }

  function buildReceiptText(invoice, settings) {
    const s = settings || {};
    const wa = s.wa || {};
    const cur = invoice.currency || s.currency || 'ل.س';
    const lines = [];

    if (wa.header && wa.header.trim()) {
      lines.push(wa.header.trim());
    } else {
      lines.push(`*${s.businessName || 'موزع عاشور'}*`);
    }

    lines.push('━━━━━━━━━━━━━━');
    lines.push(`🧾 فاتورة رقم: ${invoice.id}`);
    lines.push(`📅 التاريخ: ${formatDateTime(invoice.createdAt)}`);
    lines.push(`👤 الزبون: ${invoice.customerName || 'زبون نقدي'}`);
    if (invoice.status === 'void') {
      lines.push(`⚠️ الحالة: ملغاة / مرتجع (${invoice.voidReason || 'بدون سبب'})`);
    }
    lines.push('━━━━━━━━━━━━━━');
    lines.push('*الأصناف:*');

    (invoice.items || []).forEach((it, idx) => {
      const sub = Number(it.qty || 0) * Number(it.price || 0);
      lines.push(`${idx + 1}. ${it.name}`);
      lines.push(`   ${it.qty} × ${formatNum(it.price)} = ${formatNum(sub)} ${cur}`);
    });

    lines.push('━━━━━━━━━━━━━━');
    if (Number(invoice.discount || 0) > 0) {
      lines.push(`الخصم: ${formatNum(invoice.discount)} ${cur}`);
    }
    lines.push(`*الإجمالي: ${formatNum(invoice.total)} ${cur}*`);
    lines.push(`المدفوع: ${formatNum(invoice.paid)} ${cur}`);
    lines.push(`المتبقي (ذمة): ${formatNum(invoice.remaining)} ${cur}`);
    lines.push('━━━━━━━━━━━━━━');

    if (wa.footer && wa.footer.trim()) {
      lines.push(wa.footer.trim());
    }
    return lines.join('\n');
  }

  function buildWhatsAppLink(phone, text, countryCode = '963') {
    const normalized = normalizePhone(phone, countryCode);
    const encoded = encodeURIComponent(text || '');
    if (normalized) {
      return `https://wa.me/${normalized}?text=${encoded}`;
    }
    return `https://wa.me/?text=${encoded}`;
  }

  function openWhatsAppLink(invoice, settings) {
    const cc = (settings && settings.countryCode) || '963';
    const text = buildReceiptText(invoice, settings);
    const url = buildWhatsAppLink(invoice.customerPhone, text, cc);
    let opened = false;
    try {
      const win = window.open(url, '_blank', 'noopener,noreferrer');
      opened = Boolean(win);
    } catch (_) {
      opened = false;
    }
    return { url, text, opened };
  }

  function statusMeta(status) {
    switch (status) {
      case 'sent':
        return { label: 'تم الإرسال سحابياً', short: 'مُرسلة', cls: 'badge-green', icon: '✓' };
      case 'delivered':
        return { label: 'تم التسليم للزبون', short: 'مُسلّمة', cls: 'badge-green', icon: '✓✓' };
      case 'read':
        return { label: 'تمت قراءة الفاتورة', short: 'مقروءة', cls: 'badge-sky', icon: '✓✓' };
      case 'sending':
        return { label: 'جاري الإرسال عبر الخادم', short: 'جاري الإرسال', cls: 'badge-amber', icon: '⏳' };
      case 'queued':
        return { label: 'بانتظار الإرسال السحابي', short: 'في الطابور', cls: 'badge-amber', icon: '◷' };
      case 'opened':
        return { label: 'تم فتح واتساب للإرسال', short: 'فُتح واتساب', cls: 'badge-sky', icon: '↗' };
      case 'failed':
        return { label: 'فشل الإرسال السحابي', short: 'فشل الإرسال', cls: 'badge-rose', icon: '!' };
      default:
        return { label: 'بانتظار الإرسال', short: 'معلّقة', cls: 'badge-gold', icon: '•' };
    }
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function generateReceiptImage(invoice, settings) {
    return new Promise((resolve) => {
      const items = invoice.items || [];
      const cur = invoice.currency || (settings && settings.currency) || 'ل.س';
      const W = 720;
      const headerH = 210;
      const rowH = 54;
      const footerH = 250;
      const H = Math.max(560, headerH + items.length * rowH + footerH);

      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');

      // خلفية كحلية داكنة أنيقة
      ctx.fillStyle = '#0B1220';
      ctx.fillRect(0, 0, W, H);

      // إطار ذهبي رفيع
      drawRoundedRect(ctx, 18, 18, W - 36, H - 36, 22);
      ctx.fillStyle = '#121C30';
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // شريط علوي ذهبي
      ctx.fillStyle = '#D4AF37';
      ctx.fillRect(18, 18, W - 36, 8);

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#F6DC83';
      ctx.font = 'bold 34px Tajawal, Cairo, Arial, sans-serif';
      ctx.fillText((settings && settings.businessName) || 'موزع عاشور', W / 2, 82);

      ctx.fillStyle = '#94A3B8';
      ctx.font = '20px Tajawal, Cairo, Arial, sans-serif';
      ctx.fillText(`فاتورة مبيعات رقم: ${invoice.id}`, W / 2, 120);
      ctx.fillText(formatDateTime(invoice.createdAt), W / 2, 152);

      if (invoice.status === 'void') {
        ctx.fillStyle = '#F43F5E';
        ctx.font = 'bold 22px Tajawal, Cairo, Arial, sans-serif';
        ctx.fillText(`فاتورة ملغاة / مرتجع — ${invoice.voidReason || ''}`, W / 2, 186);
      } else {
        ctx.fillStyle = '#E2E8F0';
        ctx.font = 'bold 22px Tajawal, Cairo, Arial, sans-serif';
        ctx.fillText(`الزبون: ${invoice.customerName || 'زبون نقدي'}`, W / 2, 186);
      }

      // خط فاصل
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.25)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(46, 206);
      ctx.lineTo(W - 46, 206);
      ctx.stroke();

      // جدول الأصناف
      let y = 248;
      ctx.font = 'bold 19px Tajawal, Cairo, Arial, sans-serif';
      ctx.fillStyle = '#D4AF37';
      ctx.textAlign = 'right';
      ctx.fillText('الصنف', W - 52, y);
      ctx.textAlign = 'center';
      ctx.fillText('الكمية × السعر', 260, y);
      ctx.textAlign = 'left';
      ctx.fillText('المجموع', 52, y);

      y += 20;
      items.forEach((it) => {
        y += 38;
        const sub = Number(it.qty || 0) * Number(it.price || 0);
        ctx.fillStyle = '#F1F5F9';
        ctx.font = '20px Tajawal, Cairo, Arial, sans-serif';
        ctx.textAlign = 'right';
        const nm = String(it.name || '').slice(0, 28);
        ctx.fillText(nm, W - 52, y);

        ctx.fillStyle = '#CBD5E1';
        ctx.textAlign = 'center';
        ctx.fillText(`${it.qty} × ${formatNum(it.price)}`, 260, y);

        ctx.fillStyle = '#F6DC83';
        ctx.textAlign = 'left';
        ctx.fillText(`${formatNum(sub)}`, 52, y);

        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.beginPath();
        ctx.moveTo(52, y + 14);
        ctx.lineTo(W - 52, y + 14);
        ctx.stroke();
      });

      // ملخص الحساب
      const sumY = H - 210;
      drawRoundedRect(ctx, 46, sumY, W - 92, 126, 16);
      ctx.fillStyle = 'rgba(11, 18, 32, 0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.35)';
      ctx.stroke();

      ctx.font = 'bold 26px Tajawal, Cairo, Arial, sans-serif';
      ctx.fillStyle = '#F6DC83';
      ctx.textAlign = 'right';
      ctx.fillText('الإجمالي النهائي:', W - 70, sumY + 46);
      ctx.textAlign = 'left';
      ctx.fillText(`${formatNum(invoice.total)} ${cur}`, 70, sumY + 46);

      ctx.font = '21px Tajawal, Cairo, Arial, sans-serif';
      ctx.fillStyle = '#10B981';
      ctx.textAlign = 'right';
      ctx.fillText('المدفوع:', W - 70, sumY + 82);
      ctx.textAlign = 'left';
      ctx.fillText(`${formatNum(invoice.paid)} ${cur}`, 70, sumY + 82);

      ctx.fillStyle = Number(invoice.remaining || 0) > 0 ? '#F43F5E' : '#94A3B8';
      ctx.textAlign = 'right';
      ctx.fillText('المتبقي (ذمة):', W - 70, sumY + 112);
      ctx.textAlign = 'left';
      ctx.fillText(`${formatNum(invoice.remaining)} ${cur}`, 70, sumY + 112);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#94A3B8';
      ctx.font = '18px Tajawal, Cairo, Arial, sans-serif';
      const footer = (settings && settings.wa && settings.wa.footer) || 'شكراً لتعاملكم معنا';
      ctx.fillText(footer.slice(0, 62), W / 2, H - 46);

      resolve(canvas.toDataURL('image/png'));
    });
  }

  async function downloadReceiptImage(invoice, settings) {
    const dataUrl = await generateReceiptImage(invoice, settings);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${invoice.id}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    return dataUrl;
  }

  global.WAEngine = {
    normalizePhone,
    formatNum,
    formatDateTime,
    buildReceiptText,
    buildWhatsAppLink,
    openWhatsAppLink,
    statusMeta,
    generateReceiptImage,
    downloadReceiptImage
  };
})(window);
