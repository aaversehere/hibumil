/* ==========================================================================
   HiBumil — Jadwal ANC 10T (Clean T1–T10 Layout & Bottom-Sheet Form on Mobile)
   ========================================================================== */
(function (global) {
  function renderT10CardGrid(visit) {
    var esc = global.HiBumilStore.esc;
    var t = visit.t10 || {};
    var v = visit.vitals || {};
    var height = t.t1_heightCm || v.heightCm || '';
    var weight = t.t1_weightKg || v.weightKg || '';
    var sys = t.t2_bpSys || v.bpSys || '';
    var dia = t.t2_bpDia || v.bpDia || '';
    var lila = t.t3_lilaCm || v.lilaCm || '';
    var tfu = t.t4_tfuCm || v.tfuCm || '';
    var djj = t.t5_djjBpm || v.djjBpm || '';
    var pres = t.t5_presentation || '';
    var tt = t.t6_ttStatus || '';
    var ttd = t.t7_ttdGiven || '';
    var ttdCount = t.t7_ttdCount || '';
    var hb = t.t8_hb || v.hb || '';
    var labNote = t.t8_labNote || '';
    var mgmt = t.t9_management || '';
    var counseling = t.t10_counseling || visit.note || '';

    var items = [
      { code: 'T1', label: 'TB & BB', val: (height || weight) ? ((height || '-') + ' cm / ' + (weight || '-') + ' kg') : '', warn: false },
      { code: 'T2', label: 'Tekanan Darah', val: (sys || dia) ? (sys + '/' + dia + ' mmHg') : '', warn: (sys >= 140 || dia >= 90) },
      { code: 'T3', label: 'LILA', val: lila ? (lila + ' cm') : '', warn: (lila > 0 && lila < 23.5) },
      { code: 'T4', label: 'TFU', val: tfu ? (tfu + ' cm') : '', warn: false },
      { code: 'T5', label: 'DJJ & Presentasi', val: (djj || pres) ? ((djj ? djj + ' x/mnt' : '-') + (pres ? ' • ' + pres : '')) : '', warn: (djj > 0 && (djj < 120 || djj > 160)) },
      { code: 'T6', label: 'Imunisasi TT', val: tt, warn: false },
      { code: 'T7', label: 'TTD', val: ttd ? (ttd + (ttdCount ? ' (' + ttdCount + ')' : '')) : '', warn: false },
      { code: 'T8', label: 'Lab (Hb)', val: (hb || labNote) ? ((hb ? hb + ' g/dL' : '') + (labNote ? (hb ? ' • ' : '') + labNote : '')) : '', warn: (hb > 0 && hb < 11) },
      { code: 'T9', label: 'Tata Laksana', val: mgmt, warn: false },
      { code: 'T10', label: 'Konseling', val: counseling, warn: false }
    ];

    return '<div class="t10-grid">' + items.map(function (it) {
      var hasVal = Boolean(it.val);
      return (
        '<div class="t10-step ' + (it.warn ? 'warn' : '') + '">' +
        '  <div class="t10-step-head">' +
        '    <span class="t10-code ' + (hasVal ? '' : 'pending') + '">' + it.code + '</span>' +
        '    <span class="t10-label">' + esc(it.label) + '</span>' +
        '  </div>' +
        '  <div class="t10-val" style="' + (hasVal ? '' : 'color:var(--text-muted);font-weight:400;') + '">' +
        (hasVal ? esc(it.val) : '-') +
        '  </div>' +
        '</div>'
      );
    }).join('') + '</div>';
  }

  function render(container) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;
    var user = store.getCurrentUser();
    if (!user) return;

    if (user.role === 'suami' && !user.linkedBumilId) {
      container.innerHTML = '<div class="alert alert-warn">Tautkan Kode Koneksi istri terlebih dahulu di Beranda atau Profil.</div>';
      return;
    }

    var bumilId = store.getEffectiveBumilId();
    var bumil = bumilId ? store.getUserById(bumilId) : null;
    if (!bumil) {
      container.innerHTML = '<div class="alert alert-info">Belum ada data ibu hamil.</div>';
      return;
    }

    var isPasien = user.role === 'bumil';
    var nurseStrip = user.role === 'nakes' ? ui.renderPatientSelectorStrip() : '';
    var visits = store.getAncVisits(bumilId);
    var completedVisits = store.getCompletedAncVisits(bumilId);
    var completedCount = visits.filter(function (v) { return v.status === 'Selesai'; }).length;
    var pct = visits.length ? Math.round((completedCount / Math.max(6, visits.length)) * 100) : 0;

    var ancLabels = completedVisits.map(function (a) { return a.visitCode; });
    var weightChart = ui.renderLineChart({
      labels: ancLabels,
      unit: ' kg',
      series: [{ name: 'Berat Badan (kg)', color: '#B84A6A', values: completedVisits.map(function (a) { return a.vitals.weightKg; }) }]
    });
    var bpChart = ui.renderLineChart({
      labels: ancLabels,
      yMin: 55,
      yMax: 165,
      series: [
        { name: 'Sistolik', color: '#B84A6A', values: completedVisits.map(function (a) { return a.vitals.bpSys; }) },
        { name: 'Diastolik', color: '#1F5C3D', values: completedVisits.map(function (a) { return a.vitals.bpDia; }) }
      ]
    });

    var cardsHtml = visits.map(function (v) {
      var done10T = (v.checklist10T || []).length;
      var editBtn = isPasien
        ? '<button type="button" class="btn ' + (v.status === 'Selesai' ? 'btn-outline' : 'btn-primary') + ' btn-sm" data-edit-anc="' + esc(v.id) + '">' +
          (v.status === 'Selesai' ? 'Edit' : 'Isi 10T') +
          '</button>'
        : '';

      return (
        '<div class="card">' +
        '  <div class="card-header" style="margin-bottom:8px;">' +
        '    <div>' +
        '      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '        <span class="badge badge-pink">' + esc(v.visitCode) + '</span>' +
        '        <h3 class="card-title">' + esc(v.trimester) + ' &bull; Mgg ' + v.scheduledWeek + '</h3>' +
        '        <span class="badge ' + (v.status === 'Selesai' ? 'badge-sage' : 'badge-cream') + '">' + esc(v.status) + '</span>' +
        '      </div>' +
        '      <p class="card-subtitle">' + esc(v.date) + (v.locationName ? ' &bull; ' + esc(v.locationName) : '') + ' &bull; ' + done10T + '/10 T</p>' +
        '    </div>' +
        editBtn +
        '  </div>' +
        (v.complaints ? '<div style="font-size:12.8px;color:var(--text-secondary);margin-bottom:6px;"><strong>Keluhan:</strong> ' + esc(v.complaints) + '</div>' : '') +
        renderT10CardGrid(v) +
        '</div>'
      );
    }).join('');

    container.innerHTML =
      '<div class="stack-md">' +
      nurseStrip +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <div>' +
      '        <h2 class="card-title">Progres Kunjungan ANC 10T</h2>' +
      '        <p class="card-subtitle">' + completedCount + ' dari 6 kunjungan selesai</p>' +
      '      </div>' +
      (isPasien ? '<button type="button" id="btn-add-anc" class="btn btn-primary btn-sm">+ Input ANC 10T</button>' : '') +
      '    </div>' +
      '    <div class="progress-track"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
      '  </div>' +
      '  <div class="grid-2">' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Berat Badan (T1)</h3></div>' + weightChart + '</div>' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Tekanan Darah (T2)</h3></div>' + bpChart + '</div>' +
      '  </div>' +
      cardsHtml +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    if (isPasien) {
      var addBtn = document.getElementById('btn-add-anc');
      if (addBtn) addBtn.addEventListener('click', function () { openAncModal(bumilId, null, bumil); });
      container.querySelectorAll('[data-edit-anc]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var found = visits.find(function (v) { return v.id === btn.getAttribute('data-edit-anc'); });
          openAncModal(bumilId, found || null, bumil);
        });
      });
    }
  }

  function openAncModal(bumilId, visit, bumil) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;

    var defaultWeeks = store.calculateGestationalWeeks(bumil ? bumil.hpht : null);
    var v = visit || {
      id: null, visitCode: 'K1', scheduledWeek: defaultWeeks, date: store.todayIso(),
      status: 'Selesai', locationName: (bumil && bumil.healthFacility) || global.HiBumilSeed.DEFAULT_FACILITY,
      t10: {}, vitals: {}, complaints: '', note: ''
    };
    var t = v.t10 || {};
    var vt = v.vitals || {};

    var bodyHtml =
      '<form id="modal-anc-10t-form">' +
      '  <div class="form-grid">' +
      '    <div class="form-group"><label class="form-label">Tanggal Pemeriksaan</label><input class="form-control" id="anc-date" type="date" value="' + esc(v.date || store.todayIso()) + '" required /></div>' +
      '    <div class="form-group"><label class="form-label">Kunjungan</label>' +
      '      <select class="form-control" id="anc-code">' +
      ['K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'Tambahan'].map(function (c) {
        return '<option value="' + c + '" ' + (v.visitCode === c ? 'selected' : '') + '>' + c + '</option>';
      }).join('') +
      '      </select>' +
      '    </div>' +
      '    <div class="form-group"><label class="form-label">Usia Kehamilan (Minggu)</label><input class="form-control" id="anc-week" type="number" min="1" max="42" value="' + (v.scheduledWeek || defaultWeeks) + '" required /></div>' +
      '    <div class="form-group"><label class="form-label">Status</label>' +
      '      <select class="form-control" id="anc-status"><option value="Selesai" selected>Selesai</option><option value="Terjadwal">Terjadwal</option></select>' +
      '    </div>' +
      '    <div class="form-group full"><label class="form-label">Fasilitas Kesehatan</label><input class="form-control" id="anc-loc" type="text" value="' + esc(v.locationName || global.HiBumilSeed.DEFAULT_FACILITY) + '" /></div>' +
      '  </div>' +
      '  <div class="t10-form-card"><div class="t10-step-head"><span class="t10-code">T1</span><strong>Tinggi &amp; Berat Badan</strong></div>' +
      '    <div class="form-grid">' +
      '      <div class="form-group" style="margin-bottom:0;"><label class="form-label">TB (cm)</label><input class="form-control" id="t1-tb" type="number" step="0.5" min="120" max="200" value="' + esc(t.t1_heightCm || vt.heightCm || (bumil && bumil.heightCm) || '') + '" /></div>' +
      '      <div class="form-group" style="margin-bottom:0;"><label class="form-label">BB (kg)</label><input class="form-control" id="t1-bb" type="number" step="0.1" min="30" max="160" value="' + esc(t.t1_weightKg || vt.weightKg || '') + '" required /></div>' +
      '    </div></div>' +
      '  <div class="t10-form-card"><div class="t10-step-head"><span class="t10-code">T2</span><strong>Tekanan Darah (mmHg)</strong></div>' +
      '    <div class="form-grid">' +
      '      <div class="form-group" style="margin-bottom:0;"><label class="form-label">Sistolik</label><input class="form-control" id="t2-sys" type="number" min="70" max="230" value="' + esc(t.t2_bpSys || vt.bpSys || '') + '" required /></div>' +
      '      <div class="form-group" style="margin-bottom:0;"><label class="form-label">Diastolik</label><input class="form-control" id="t2-dia" type="number" min="40" max="150" value="' + esc(t.t2_bpDia || vt.bpDia || '') + '" required /></div>' +
      '    </div></div>' +
      '  <div class="form-grid">' +
      '    <div class="t10-form-card"><div class="t10-step-head"><span class="t10-code">T3</span><strong>LILA (cm)</strong></div><input class="form-control" id="t3-lila" type="number" step="0.1" min="15" max="50" value="' + esc(t.t3_lilaCm || vt.lilaCm || '') + '" placeholder="Normal >= 23.5" /></div>' +
      '    <div class="t10-form-card"><div class="t10-step-head"><span class="t10-code">T4</span><strong>TFU (cm)</strong></div><input class="form-control" id="t4-tfu" type="number" step="0.5" min="0" max="50" value="' + esc(t.t4_tfuCm || vt.tfuCm || '') + '" placeholder="Contoh: 24" /></div>' +
      '  </div>' +
      '  <div class="t10-form-card"><div class="t10-step-head"><span class="t10-code">T5</span><strong>DJJ (x/menit) &amp; Presentasi</strong></div>' +
      '    <div class="form-grid">' +
      '      <div class="form-group" style="margin-bottom:0;"><label class="form-label">DJJ (x/mnt)</label><input class="form-control" id="t5-djj" type="number" min="60" max="220" value="' + esc(t.t5_djjBpm || vt.djjBpm || '') + '" placeholder="120–160" /></div>' +
      '      <div class="form-group" style="margin-bottom:0;"><label class="form-label">Presentasi</label><input class="form-control" id="t5-pres" type="text" value="' + esc(t.t5_presentation || '') + '" placeholder="Kepala" /></div>' +
      '    </div></div>' +
      '  <div class="t10-form-card"><div class="t10-step-head"><span class="t10-code">T6</span><strong>Skrining Imunisasi Tetanus (TT)</strong></div>' +
      '    <select class="form-control" id="t6-tt">' +
      ['', 'T0 (Belum)', 'T1', 'T2', 'T3', 'T4', 'T5 (Lengkap)', 'Diberikan TT'].map(function (opt) {
        return '<option value="' + esc(opt) + '" ' + ((t.t6_ttStatus || '') === opt ? 'selected' : '') + '>' + (opt || '-- Pilih --') + '</option>';
      }).join('') +
      '    </select></div>' +
      '  <div class="t10-form-card"><div class="t10-step-head"><span class="t10-code">T7</span><strong>Tablet Tambah Darah (TTD)</strong></div>' +
      '    <div class="form-grid">' +
      '      <select class="form-control" id="t7-ttd">' +
      ['Diberikan', 'Belum Diberikan', 'Masih Ada Persediaan'].map(function (opt) {
        return '<option value="' + esc(opt) + '" ' + ((t.t7_ttdGiven || 'Diberikan') === opt ? 'selected' : '') + '>' + opt + '</option>';
      }).join('') +
      '      </select>' +
      '      <input class="form-control" id="t7-count" type="number" min="0" max="180" value="' + esc(t.t7_ttdCount || '') + '" placeholder="Jml tablet (cth: 30)" />' +
      '    </div></div>' +
      '  <div class="t10-form-card"><div class="t10-step-head"><span class="t10-code">T8</span><strong>Tes Lab (Hemoglobin / Hb)</strong></div>' +
      '    <div class="form-grid">' +
      '      <input class="form-control" id="t8-hb" type="number" step="0.1" min="4" max="20" value="' + esc(t.t8_hb || vt.hb || '') + '" placeholder="Hb g/dL" />' +
      '      <input class="form-control" id="t8-lab" type="text" value="' + esc(t.t8_labNote || '') + '" placeholder="Tes lain (opsional)" />' +
      '    </div></div>' +
      '  <div class="t10-form-card"><div class="t10-step-head"><span class="t10-code">T9</span><strong>Tata Laksana / Penanganan Kasus</strong></div>' +
      '    <input class="form-control" id="t9-mgmt" type="text" value="' + esc(t.t9_management || '') + '" placeholder="Tindak lanjut kasus" /></div>' +
      '  <div class="t10-form-card"><div class="t10-step-head"><span class="t10-code">T10</span><strong>Temu Wicara (Konseling)</strong></div>' +
      '    <textarea class="form-control" id="t10-couns" placeholder="Materi konseling">' + esc(t.t10_counseling || v.note || '') + '</textarea></div>' +
      '  <div class="form-group"><label class="form-label">Keluhan (Opsional)</label><input class="form-control" id="anc-complaints" type="text" value="' + esc(v.complaints || '') + '" /></div>' +
      '  <button type="submit" class="btn btn-primary btn-lg" style="width:100%;">Simpan Hasil Pemeriksaan ANC 10T</button>' +
      '</form>';

    ui.openModal('Pemeriksaan ANC 10T — ' + (v.visitCode || ''), bodyHtml, function (slot) {
      slot.querySelector('#modal-anc-10t-form').addEventListener('submit', function (e) {
        e.preventDefault();
        store.saveAncVisit(bumilId, {
          id: v.id,
          visitCode: document.getElementById('anc-code').value,
          status: document.getElementById('anc-status').value,
          date: document.getElementById('anc-date').value,
          scheduledWeek: document.getElementById('anc-week').value,
          locationName: document.getElementById('anc-loc').value,
          t1_heightCm: document.getElementById('t1-tb').value,
          t1_weightKg: document.getElementById('t1-bb').value,
          t2_bpSys: document.getElementById('t2-sys').value,
          t2_bpDia: document.getElementById('t2-dia').value,
          t3_lilaCm: document.getElementById('t3-lila').value,
          t4_tfuCm: document.getElementById('t4-tfu').value,
          t5_djjBpm: document.getElementById('t5-djj').value,
          t5_presentation: document.getElementById('t5-pres').value,
          t6_ttStatus: document.getElementById('t6-tt').value,
          t7_ttdGiven: document.getElementById('t7-ttd').value,
          t7_ttdCount: document.getElementById('t7-count').value,
          t8_hb: document.getElementById('t8-hb').value,
          t8_labNote: document.getElementById('t8-lab').value,
          t9_management: document.getElementById('t9-mgmt').value,
          t10_counseling: document.getElementById('t10-couns').value,
          complaints: document.getElementById('anc-complaints').value
        });
        ui.closeModal();
        ui.showToast('Hasil ANC 10T tersimpan.');
      });
    });
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.anc = { render: render };
})(window);
