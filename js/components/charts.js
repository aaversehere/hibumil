/* ==========================================================================
   HiBumil — Shared UI Helpers (Toast, Modal, Hotline, SVG Charts, Nakes Strip)
   ========================================================================== */
(function (global) {
  var ICON_PHONE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
  var ICON_WA = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>';

  function showToast(msg) {
    var root = document.getElementById('toast-root');
    if (!root) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3000);
  }

  function openModal(title, bodyHtml, onReady) {
    var backdrop = document.getElementById('modal-root');
    if (!backdrop) return;
    var esc = global.HiBumilStore.esc;
    backdrop.innerHTML =
      '<div class="modal-card" role="dialog" aria-modal="true">' +
      '  <div class="card-header" style="margin-bottom:14px;align-items:center;">' +
      '    <h3 class="card-title">' + esc(title) + '</h3>' +
      '    <button type="button" class="btn btn-outline btn-sm" id="modal-close-btn">Tutup</button>' +
      '  </div>' +
      '  <div id="modal-body-slot">' + bodyHtml + '</div>' +
      '</div>';
    backdrop.classList.remove('hidden');
    backdrop.setAttribute('aria-hidden', 'false');

    var closeBtn = document.getElementById('modal-close-btn');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);
    backdrop.onclick = function (e) {
      if (e.target === backdrop) closeModal();
    };
    if (typeof onReady === 'function') {
      onReady(document.getElementById('modal-body-slot'));
    }
  }

  function closeModal() {
    var backdrop = document.getElementById('modal-root');
    if (!backdrop) return;
    backdrop.classList.add('hidden');
    backdrop.setAttribute('aria-hidden', 'true');
    backdrop.innerHTML = '';
  }

  function renderHotlineCard(opts) {
    var hl = global.HiBumilSeed.HOTLINE;
    var esc = global.HiBumilStore.esc;
    var urgent = Boolean(opts && opts.urgent);
    var title = (opts && opts.title) || (urgent ? 'Segera Hubungi Hotline Darurat' : 'Hotline ' + hl.name);
    var desc = (opts && opts.desc) || (urgent ? 'Tanda bahaya terdeteksi. Segera hubungi layanan kesehatan atau datang ke IGD terdekat.' : 'Layanan konsultasi bila muncul tanda bahaya kehamilan.');
    var waText = encodeURIComponent(
      (opts && opts.waText) || ('Halo ' + hl.name + ', saya membutuhkan konsultasi terkait keluhan kehamilan dari aplikasi HiBumil.')
    );

    return (
      '<div class="hotline-card ' + (urgent ? 'hotline-urgent' : '') + '">' +
      '  <div class="hotline-content">' +
      (urgent ? '    <div class="hotline-kicker">Tanda Bahaya</div>' : '') +
      '    <div class="hotline-title">' + esc(title) + '</div>' +
      '    <p class="hotline-desc">' + esc(desc) + '</p>' +
      '    <div class="hotline-number">' + esc(hl.name) + ' &bull; <span style="white-space:nowrap;">' + esc(hl.phoneDisplay) + '</span></div>' +
      '  </div>' +
      '  <div class="hotline-actions">' +
      '    <a class="btn ' + (urgent ? 'btn-danger' : 'btn-outline') + ' btn-sm" href="tel:' + esc(hl.phoneTel) + '">' + ICON_PHONE + ' Telepon</a>' +
      '    <a class="btn btn-excel btn-sm" href="https://wa.me/' + esc(hl.waNumber) + '?text=' + waText + '" target="_blank" rel="noopener">' + ICON_WA + ' WhatsApp</a>' +
      '  </div>' +
      '</div>'
    );
  }

  function renderLineChart(opts) {
    var labels = opts.labels || [];
    var series = opts.series || [];
    var unit = opts.unit || '';
    var w = 480;
    var h = opts.height || 185;
    var padL = 40;
    var padR = 16;
    var padT = 18;
    var padB = 30;
    var plotW = w - padL - padR;
    var plotH = h - padT - padB;

    var allVals = [];
    series.forEach(function (s) {
      s.values.forEach(function (v) {
        if (typeof v === 'number' && !isNaN(v)) allVals.push(v);
      });
    });

    if (!labels.length || !allVals.length) {
      return '<div class="card-subtle" style="text-align:center;color:var(--text-muted);font-size:13px;">Belum ada data grafik.</div>';
    }

    var dataMin = Math.min.apply(null, allVals);
    var dataMax = Math.max.apply(null, allVals);
    var padRange = Math.max(2, (dataMax - dataMin) * 0.15);
    var minVal = opts.yMin !== undefined ? opts.yMin : Math.floor(dataMin - padRange);
    var maxVal = opts.yMax !== undefined ? opts.yMax : Math.ceil(dataMax + padRange);
    if (minVal < 0 && opts.allowNegative !== true) minVal = 0;
    if (maxVal === minVal) maxVal = minVal + 4;

    function getX(idx) {
      if (labels.length === 1) return padL + plotW / 2;
      return padL + (idx / (labels.length - 1)) * plotW;
    }

    function getY(val) {
      return padT + plotH - ((val - minVal) / (maxVal - minVal)) * plotH;
    }

    var gridSvg = '';
    for (var i = 0; i <= 4; i++) {
      var val = minVal + ((maxVal - minVal) * i) / 4;
      var y = getY(val);
      gridSvg +=
        '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="#EBE3E0" />' +
        '<text x="' + (padL - 6) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-size="10.5" fill="#847477">' +
        (Number.isInteger(val) ? val : val.toFixed(0)) +
        '</text>';
    }

    var xLabelsSvg = labels.map(function (lbl, idx) {
      return '<text x="' + getX(idx).toFixed(1) + '" y="' + (h - 8) + '" text-anchor="middle" font-size="10.5" fill="#5E4E51">' + global.HiBumilStore.esc(lbl) + '</text>';
    }).join('');

    var seriesSvg = '';
    series.forEach(function (s) {
      var pts = [];
      var dots = '';
      s.values.forEach(function (val, idx) {
        if (typeof val !== 'number' || isNaN(val)) return;
        var x = getX(idx);
        var y = getY(val);
        pts.push(x.toFixed(1) + ',' + y.toFixed(1));
        dots +=
          '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4" fill="' + s.color + '" stroke="#FFF" stroke-width="1.6" />' +
          '<text x="' + x.toFixed(1) + '" y="' + (y - 8).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="600" fill="#2A1F21">' + val + unit + '</text>';
      });
      if (pts.length > 1) {
        seriesSvg += '<polyline fill="none" stroke="' + s.color + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="' + pts.join(' ') + '" />';
      }
      seriesSvg += dots;
    });

    var legend = series.map(function (s) {
      return '<span style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;color:var(--text-secondary);">' +
        '<span style="width:8px;height:8px;border-radius:50%;background:' + s.color + ';display:inline-block;"></span>' +
        global.HiBumilStore.esc(s.name) +
        '</span>';
    }).join('');

    return (
      '<div class="chart-box">' +
      '  <div style="display:flex;justify-content:flex-end;gap:12px;margin-bottom:4px;flex-wrap:wrap;">' + legend + '</div>' +
      '  <svg class="svg-chart" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Grafik perkembangan">' +
      gridSvg + xLabelsSvg + seriesSvg +
      '  </svg>' +
      '</div>'
    );
  }

  function renderPatientSelectorStrip() {
    var store = global.HiBumilStore;
    var user = store.getCurrentUser();
    if (!user || user.role !== 'nakes') return '';

    var bumils = store.getUsersByRole('bumil');
    if (!bumils.length) return '';

    var activeId = store.getEffectiveBumilId();
    var pills = bumils.map(function (b) {
      var prio = store.getPatientPriority(b.id);
      var dotColor = prio.badge === 'coral' ? '#C02A4B' : prio.badge === 'amber' ? '#C98212' : prio.badge === 'sage' ? '#1F5C3D' : '#847477';
      return (
        '<button type="button" class="patient-pill ' + (b.id === activeId ? 'active' : '') + '" data-select-patient="' + store.esc(b.id) + '">' +
        '  <span style="width:7px;height:7px;border-radius:50%;background:' + dotColor + ';display:inline-block;"></span>' +
        '  <span>' + store.esc(b.initial || b.name) + '</span>' +
        '</button>'
      );
    }).join('');

    return (
      '<div class="patient-bar">' +
      '  <button type="button" class="btn btn-outline btn-sm" data-goto-staff="1" style="flex-shrink:0;">&larr; Panel Petugas</button>' +
      '  <div class="patient-pills">' + pills + '</div>' +
      '</div>'
    );
  }

  function bindPatientSelectorStrip(container) {
    var store = global.HiBumilStore;
    container.querySelectorAll('[data-select-patient]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.setSelectedPatientId(btn.getAttribute('data-select-patient'));
      });
    });
    container.querySelectorAll('[data-goto-staff]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        global.HiBumilApp.navigate('staff');
      });
    });
  }

  global.HiBumilUI = {
    showToast: showToast,
    openModal: openModal,
    closeModal: closeModal,
    renderHotlineCard: renderHotlineCard,
    renderLineChart: renderLineChart,
    renderPatientSelectorStrip: renderPatientSelectorStrip,
    bindPatientSelectorStrip: bindPatientSelectorStrip
  };
})(window);
