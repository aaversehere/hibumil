/* ==========================================================================
   HiBumil — Reusable UI Helpers, Modals, Toasts, SVG Charts, Hotline Card
             & Tenaga Kesehatan Patient Selector Strip
   ========================================================================== */
(function (global) {
  function showToast(msg) {
    var root = document.getElementById('toast-root');
    if (!root) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3400);
  }

  function openModal(title, bodyHtml, onReady) {
    var backdrop = document.getElementById('modal-root');
    if (!backdrop) return;
    var esc = global.HiBumilStore.esc;
    backdrop.innerHTML =
      '<div class="modal-card" role="dialog" aria-modal="true">' +
      '  <div class="card-header" style="margin-bottom:14px;">' +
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
    var title = (opts && opts.title) || (urgent ? 'Tanda Bahaya Terdeteksi — Segera Hubungi Hotline!' : 'Hotline Darurat Kehamilan');
    var desc = (opts && opts.desc) || (
      'Jika Ibu mengalami tanda bahaya kehamilan atau keluhan yang mengkhawatirkan, segera hubungi ' +
      hl.name + ' di nomor ' + hl.phoneDisplay + '.'
    );
    var waText = encodeURIComponent(
      (opts && opts.waText) || ('Halo ' + hl.name + ', saya membutuhkan konsultasi darurat terkait keluhan kehamilan di aplikasi HiBumil.')
    );

    return (
      '<div class="hotline-card ' + (urgent ? 'hotline-urgent' : '') + '">' +
      '  <div class="hotline-content">' +
      '    <div class="hotline-kicker">' + (urgent ? 'PERINGATAN DARURAT' : 'LAYANAN KESEHATAN') + '</div>' +
      '    <div class="hotline-title">' + esc(title) + '</div>' +
      '    <p class="hotline-desc">' + esc(desc) + '</p>' +
      '    <div class="hotline-facility"><strong>' + esc(hl.name) + '</strong> &bull; <span class="hotline-number">' + esc(hl.phoneDisplay) + '</span></div>' +
      '  </div>' +
      '  <div class="hotline-actions">' +
      '    <a class="btn btn-danger btn-sm" href="tel:' + esc(hl.phoneTel) + '">📞 Telepon ' + esc(hl.phoneDisplay) + '</a>' +
      '    <a class="btn btn-excel btn-sm" href="https://wa.me/' + esc(hl.waNumber) + '?text=' + waText + '" target="_blank" rel="noopener">💬 WhatsApp Puskesmas</a>' +
      '  </div>' +
      '</div>'
    );
  }

  function renderLineChart(opts) {
    var labels = opts.labels || [];
    var series = opts.series || [];
    var unit = opts.unit || '';
    var w = 520;
    var h = opts.height || 195;
    var padL = 44;
    var padR = 18;
    var padT = 22;
    var padB = 34;
    var plotW = w - padL - padR;
    var plotH = h - padT - padB;

    var allVals = [];
    series.forEach(function (s) {
      s.values.forEach(function (v) {
        if (typeof v === 'number' && !isNaN(v)) allVals.push(v);
      });
    });

    if (!labels.length || !allVals.length) {
      return '<div class="card-cream" style="text-align:center;color:var(--text-muted);font-size:13px;">Belum ada data yang diisi untuk menampilkan grafik perkembangan.</div>';
    }

    var minVal = opts.yMin !== undefined ? opts.yMin : Math.floor(Math.min.apply(null, allVals) - Math.max(2, (Math.max.apply(null, allVals) - Math.min.apply(null, allVals)) * 0.15));
    var maxVal = opts.yMax !== undefined ? opts.yMax : Math.ceil(Math.max.apply(null, allVals) + Math.max(2, (Math.max.apply(null, allVals) - Math.min.apply(null, allVals)) * 0.15));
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
    var steps = 4;
    for (var i = 0; i <= steps; i++) {
      var val = minVal + ((maxVal - minVal) * i) / steps;
      var y = getY(val);
      gridSvg +=
        '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (w - padR) + '" y2="' + y.toFixed(1) + '" stroke="#EDDCD0" stroke-dasharray="3,3" />' +
        '<text x="' + (padL - 7) + '" y="' + (y + 4).toFixed(1) + '" text-anchor="end" font-size="10.5" fill="#8C7275">' +
        (Number.isInteger(val) ? val : val.toFixed(0)) +
        '</text>';
    }

    var xLabelsSvg = labels
      .map(function (lbl, idx) {
        return '<text x="' + getX(idx).toFixed(1) + '" y="' + (h - 10) + '" text-anchor="middle" font-size="10.5" fill="#6B5356">' + global.HiBumilStore.esc(lbl) + '</text>';
      })
      .join('');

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
          '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4.5" fill="' + s.color + '" stroke="#FFF" stroke-width="1.8" />' +
          '<text x="' + x.toFixed(1) + '" y="' + (y - 9).toFixed(1) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#3D2C2E">' + val + unit + '</text>';
      });
      if (pts.length > 1) {
        seriesSvg += '<polyline fill="none" stroke="' + s.color + '" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" points="' + pts.join(' ') + '" />';
      }
      seriesSvg += dots;
    });

    var legend = series
      .map(function (s) {
        return '<span style="display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:var(--text-secondary);">' +
          '<span style="width:10px;height:10px;border-radius:50%;background:' + s.color + ';display:inline-block;"></span>' +
          global.HiBumilStore.esc(s.name) +
          '</span>';
      })
      .join(' &nbsp;&nbsp; ');

    return (
      '<div class="chart-box">' +
      '<div style="display:flex;justify-content:flex-end;gap:12px;margin-bottom:6px;flex-wrap:wrap;">' + legend + '</div>' +
      '<svg class="svg-chart" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="Grafik perkembangan">' +
      gridSvg + xLabelsSvg + seriesSvg +
      '</svg></div>'
    );
  }

  function renderRingProgress(pct, label, subtitle) {
    var clamped = Math.max(0, Math.min(100, pct || 0));
    var r = 34;
    var c = 2 * Math.PI * r;
    var offset = c - (clamped / 100) * c;
    return (
      '<div style="display:flex;align-items:center;gap:14px;">' +
      '  <svg width="86" height="86" viewBox="0 0 86 86">' +
      '    <circle cx="43" cy="43" r="' + r + '" fill="none" stroke="#F9EFE6" stroke-width="9" />' +
      '    <circle cx="43" cy="43" r="' + r + '" fill="none" stroke="#D96B8A" stroke-width="9" stroke-linecap="round" ' +
      '      stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '" transform="rotate(-90 43 43)" />' +
      '    <text x="43" y="48" text-anchor="middle" font-size="16" font-weight="800" fill="#B84A6A">' + clamped + '%</text>' +
      '  </svg>' +
      '  <div>' +
      '    <div style="font-weight:800;font-size:14.5px;">' + global.HiBumilStore.esc(label) + '</div>' +
      '    <div style="font-size:12.5px;color:var(--text-secondary);">' + global.HiBumilStore.esc(subtitle || 'Tersinkronisasi di HiBumil') + '</div>' +
      '  </div>' +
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

    var pills = bumils
      .map(function (b) {
        var prio = store.getPatientPriority(b.id);
        var weeks = store.calculateGestationalWeeks(b.hpht);
        var dotColor = prio.badge === 'coral' ? '#D9385A' : prio.badge === 'amber' ? '#D98A16' : prio.badge === 'sage' ? '#2D8A5B' : '#8C7275';
        return (
          '<button type="button" class="patient-pill ' + (b.id === activeId ? 'active' : '') + '" data-select-patient="' + store.esc(b.id) + '">' +
          '  <span style="width:9px;height:9px;border-radius:50%;background:' + dotColor + ';display:inline-block;"></span>' +
          '  <span>' + store.esc(b.initial ? (b.initial + ' • ') : '') + store.esc(b.name) + ' (' + weeks + ' mgg)</span>' +
          '</button>'
        );
      })
      .join('');

    return (
      '<div class="patient-bar">' +
      '  <div style="display:flex;justify-content:space-between;align-items:center;width:100%;flex-wrap:wrap;gap:10px;margin-bottom:8px;">' +
      '    <div>' +
      '      <div style="font-size:12px;font-weight:800;color:var(--rose-deep);text-transform:uppercase;letter-spacing:0.04em;">Panel Tenaga Kesehatan &mdash; Pilih Pasien Ibu Hamil</div>' +
      '      <div style="font-size:12.5px;color:var(--text-secondary);">Mode Monitoring (Read-Only) &bull; Klik nama ibu untuk melihat perkembangan lengkapnya.</div>' +
      '    </div>' +
      '    <div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      '      <button type="button" class="btn btn-soft btn-sm" data-goto-staff="1">&larr; Panel Petugas</button>' +
      (activeId
        ? '<button type="button" class="btn btn-outline btn-sm" data-export-excel-single="' + store.esc(activeId) + '">Export Pasien (.xls)</button>'
        : '') +
      '      <button type="button" class="btn btn-excel btn-sm" data-export-excel-all="1">Export Semua (.xls)</button>' +
      '    </div>' +
      '  </div>' +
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

    container.querySelectorAll('[data-export-excel-all]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = store.exportPatientsToExcel(null);
        if (!res.ok) showToast(res.message);
        else showToast('Data ' + res.count + ' pasien berhasil diconvert ke Excel (' + res.filename + ').');
      });
    });

    container.querySelectorAll('[data-export-excel-single]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetId = btn.getAttribute('data-export-excel-single');
        var res = store.exportPatientsToExcel(targetId);
        if (!res.ok) showToast(res.message);
        else showToast('Data pasien berhasil diconvert ke Excel (' + res.filename + ').');
      });
    });
  }

  global.HiBumilUI = {
    showToast: showToast,
    openModal: openModal,
    closeModal: closeModal,
    renderHotlineCard: renderHotlineCard,
    renderLineChart: renderLineChart,
    renderRingProgress: renderRingProgress,
    renderPatientSelectorStrip: renderPatientSelectorStrip,
    bindPatientSelectorStrip: bindPatientSelectorStrip
  };
})(window);
