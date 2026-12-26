/* ==========================================================================
   HiBumil — Jadwal ANC: Pemeriksaan 10T (T1 sampai T10 Lengkap)
   • Ibu Hamil: Input & perbarui hasil pemeriksaan ANC 10T (K1–K6)
   • Suami & Tenaga Kesehatan: Read-Only melihat perkembangan ANC ibu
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
      { code: 'T3', label: 'Status Gizi (LILA)', val: lila ? (lila + ' cm') : '', warn: (lila > 0 && lila < 23.5) },
      { code: 'T4', label: 'TFU', val: tfu ? (tfu + ' cm') : '', warn: false },
      { code: 'T5', label: 'DJJ & Presentasi', val: (djj || pres) ? ((djj ? djj + ' x/mnt' : '-') + (pres ? ' • ' + pres : '')) : '', warn: (djj > 0 && (djj < 120 || djj > 160)) },
      { code: 'T6', label: 'Imunisasi Tetanus (TT)', val: tt, warn: false },
      { code: 'T7', label: 'Tablet Tambah Darah', val: ttd ? (ttd + (ttdCount ? ' (' + ttdCount + ' tab)' : '')) : '', warn: false },
      { code: 'T8', label: 'Tes Lab (Hb)', val: (hb || labNote) ? ((hb ? 'Hb ' + hb + ' g/dL' : '') + (labNote ? (hb ? ' • ' : '') + labNote : '')) : '', warn: (hb > 0 && hb < 11) },
      { code: 'T9', label: 'Tata Laksana Kasus', val: mgmt, warn: false },
      { code: 'T10', label: 'Temu Wicara / Konseling', val: counseling, warn: false }
    ];

    return '<div class="t10-grid">' + items.map(function (it) {
      var hasVal = Boolean(it.val);
      return (
        '<div class="t10-step" style="' + (it.warn ? 'border-color:#D9385A;background:#FFF4F6;' : '') + '">' +
        '  <div class="t10-step-head">' +
        '    <span class="t10-code ' + (hasVal ? '' : 'pending') + '">' + it.code + '</span>' +
        '    <span class="t10-label">' + esc(it.label) + '</span>' +
        '  </div>' +
        '  <div class="t10-val" style="' + (hasVal ? '' : 'color:var(--text-muted);font-weight:500;') + '">' +
        (hasVal ? esc(it.val) : 'Belum diisi') +
        (it.warn ? ' <span class="badge badge-coral" style="font-size:10px;padding:1px 6px;">Perlu Pantau</span>' : '') +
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
      container.innerHTML =
        '<div class="alert alert-warn"><span>Akun Suami belum terhubung dengan akun Istri. Silakan tautkan Kode Koneksi di <strong>Beranda</strong> atau <strong>Profil</strong>.</span></div>';
      return;
    }

    var bumilId = store.getEffectiveBumilId();
    var bumil = bumilId ? store.getUserById(bumilId) : null;
    if (!bumil) {
      container.innerHTML = '<div class="alert alert-info"><span>Belum ada pasien Ibu Hamil terdaftar untuk dipantau.</span></div>';
      return;
    }

    var isPasien = user.role === 'bumil';
    var nurseStrip = user.role === 'nakes' ? ui.renderPatientSelectorStrip() : '';
    var visits = store.getAncVisits(bumilId);
    var completedVisits = store.getCompletedAncVisits(bumilId);
    var completedCount = visits.filter(function (v) { return v.status === 'Selesai'; }).length;
    var pct = visits.length ? Math.round((completedCount / Math.max(6, visits.length)) * 100) : 0;

    var ancLabels = completedVisits.map(function (a) { return a.visitCode + ' (' + a.scheduledWeek + 'm)'; });
    var weightChart = ui.renderLineChart({
      labels: ancLabels,
      unit: ' kg',
      series: [{ name: 'Berat Badan (kg)', color: '#D96B8A', values: completedVisits.map(function (a) { return a.vitals.weightKg; }) }]
    });
    var bpChart = ui.renderLineChart({
      labels: ancLabels,
      yMin: 55,
      yMax: 165,
      series: [
        { name: 'TD Sistolik (mmHg)', color: '#B84A6A', values: completedVisits.map(function (a) { return a.vitals.bpSys; }) },
        { name: 'TD Diastolik (mmHg)', color: '#6E9A84', values: completedVisits.map(function (a) { return a.vitals.bpDia; }) }
      ]
    });

    var cardsHtml = visits.map(function (v) {
      var badgeCls = v.status === 'Selesai' ? 'badge-sage' : 'badge-cream';
      var done10T = (v.checklist10T || []).length;
      var editBtn = isPasien
        ? '<button type="button" class="btn ' + (v.status === 'Selesai' ? 'btn-soft' : 'btn-primary') + ' btn-sm" data-edit-anc="' + esc(v.id) + '">' +
          (v.status === 'Selesai' ? 'Perbarui ANC 10T' : 'Isi Pemeriksaan ANC 10T') +
          '</button>'
        : '';

      return (
        '<div class="card">' +
        '  <div class="card-header">' +
        '    <div>' +
        '      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '        <span class="badge badge-pink">' + esc(v.visitCode) + '</span>' +
        '        <h3 class="card-title">' + esc(v.trimester) + ' (Minggu ke-' + v.scheduledWeek + ')</h3>' +
        '        <span class="badge ' + badgeCls + '">' + esc(v.status) + '</span>' +
        '      </div>' +
        '      <p class="card-subtitle">Tanggal: <strong>' + esc(v.date) + '</strong>' +
        (v.locationName ? ' &bull; ' + esc(v.locationName) : '') +
        ' &bull; Kelengkapan: <strong>' + done10T + '/10 komponen T</strong></p>' +
        '    </div>' +
        editBtn +
        '  </div>' +
        (v.complaints ? '<div style="font-size:13px;margin-bottom:6px;"><strong>Keluhan saat kunjungan:</strong> ' + esc(v.complaints) + '</div>' : '') +
        renderT10CardGrid(v) +
        '</div>'
      );
    }).join('');

    var headerAction = isPasien
      ? '<button type="button" id="btn-add-anc" class="btn btn-primary">+ Tambah Pemeriksaan ANC 10T</button>'
      : '<span class="badge badge-cream">Mode Lihat Perkembangan (Read-Only)</span>';

    container.innerHTML =
      '<div class="stack-md">' +
      nurseStrip +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <div>' +
      '        <h2 class="card-title">Jadwal ANC &amp; Pemeriksaan 10T &mdash; ' + esc(bumil.name) + '</h2>' +
      '        <p class="card-subtitle">Kunjungan ANC selesai: <strong>' + completedCount + ' dari 6</strong> standar minimal K1–K6 (dilengkapi T1–T10).</p>' +
      '      </div>' +
      headerAction +
      '    </div>' +
      '    <div class="progress-track"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
      '  </div>' +
      '  <div class="grid-2">' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Grafik Berat Badan Ibu (T1)</h3></div>' + weightChart + '</div>' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Grafik Tekanan Darah (T2)</h3></div>' + bpChart + '</div>' +
      '  </div>' +
      cardsHtml +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    if (isPasien) {
      var addBtn = document.getElementById('btn-add-anc');
      if (addBtn) addBtn.addEventListener('click', function () {
        openAncModal(bumilId, null, bumil);
      });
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
      id: null,
      visitCode: 'K1',
      scheduledWeek: defaultWeeks,
      date: store.todayIso(),
      status: 'Selesai',
      locationName: (bumil && bumil.healthFacility) || global.HiBumilSeed.DEFAULT_FACILITY,
      t10: {},
      vitals: {},
      complaints: '',
      note: ''
    };
    var t = v.t10 || {};
    var vt = v.vitals || {};
    var curHeight = t.t1_heightCm || vt.heightCm || (bumil && bumil.heightCm) || '';
    var curWeight = t.t1_weightKg || vt.weightKg || '';
    var curSys = t.t2_bpSys || vt.bpSys || '';
    var curDia = t.t2_bpDia || vt.bpDia || '';
    var curLila = t.t3_lilaCm || vt.lilaCm || '';
    var curTfu = t.t4_tfuCm || vt.tfuCm || '';
    var curDjj = t.t5_djjBpm || vt.djjBpm || '';
    var curPres = t.t5_presentation || '';
    var curTT = t.t6_ttStatus || '';
    var curTTD = t.t7_ttdGiven || 'Diberikan';
    var curTTDCount = t.t7_ttdCount || '';
    var curHb = t.t8_hb || vt.hb || '';
    var curLab = t.t8_labNote || '';
    var curMgmt = t.t9_management || '';
    var curCouns = t.t10_counseling || v.note || '';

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
      '    <div class="form-group"><label class="form-label">Status Kunjungan</label>' +
      '      <select class="form-control" id="anc-status">' +
      '        <option value="Selesai" selected>Selesai</option>' +
      '        <option value="Terjadwal" ' + (visit && v.status === 'Terjadwal' ? '' : '') + '>Terjadwal</option>' +
      '      </select>' +
      '    </div>' +
      '    <div class="form-group full"><label class="form-label">Fasilitas Kesehatan</label><input class="form-control" id="anc-loc" type="text" value="' + esc(v.locationName || global.HiBumilSeed.DEFAULT_FACILITY) + '" /></div>' +
      '  </div>' +

      '  <div class="t10-form-card">' +
      '    <div class="t10-step-head"><span class="t10-code">T1</span><strong>Tinggi Badan &amp; Berat Badan</strong></div>' +
      '    <div class="form-grid">' +
      '      <div class="form-group" style="margin-bottom:0;"><label class="form-label">Tinggi Badan (cm)</label><input class="form-control" id="t1-tb" type="number" step="0.5" min="120" max="200" value="' + esc(curHeight) + '" placeholder="Contoh: 158" /></div>' +
      '      <div class="form-group" style="margin-bottom:0;"><label class="form-label">Berat Badan (kg)</label><input class="form-control" id="t1-bb" type="number" step="0.1" min="30" max="160" value="' + esc(curWeight) + '" placeholder="Contoh: 58.5" required /></div>' +
      '    </div>' +
      '  </div>' +

      '  <div class="t10-form-card">' +
      '    <div class="t10-step-head"><span class="t10-code">T2</span><strong>Ukur Tekanan Darah (mmHg)</strong></div>' +
      '    <div class="form-grid">' +
      '      <div class="form-group" style="margin-bottom:0;"><label class="form-label">Sistolik (mmHg)</label><input class="form-control" id="t2-sys" type="number" min="70" max="230" value="' + esc(curSys) + '" placeholder="Contoh: 115" required /></div>' +
      '      <div class="form-group" style="margin-bottom:0;"><label class="form-label">Diastolik (mmHg)</label><input class="form-control" id="t2-dia" type="number" min="40" max="150" value="' + esc(curDia) + '" placeholder="Contoh: 75" required /></div>' +
      '    </div>' +
      '  </div>' +

      '  <div class="form-grid">' +
      '    <div class="t10-form-card">' +
      '      <div class="t10-step-head"><span class="t10-code">T3</span><strong>Nilai Status Gizi — LILA (cm)</strong></div>' +
      '      <input class="form-control" id="t3-lila" type="number" step="0.1" min="15" max="50" value="' + esc(curLila) + '" placeholder="Normal >= 23.5 cm" />' +
      '    </div>' +
      '    <div class="t10-form-card">' +
      '      <div class="t10-step-head"><span class="t10-code">T4</span><strong>Ukur Tinggi Fundus Uteri — TFU (cm)</strong></div>' +
      '      <input class="form-control" id="t4-tfu" type="number" step="0.5" min="0" max="50" value="' + esc(curTfu) + '" placeholder="Contoh: 24" />' +
      '    </div>' +
      '  </div>' +

      '  <div class="t10-form-card">' +
      '    <div class="t10-step-head"><span class="t10-code">T5</span><strong>Denyut Jantung Janin (DJJ) x/menit &amp; Presentasi</strong></div>' +
      '    <div class="form-grid">' +
      '      <div class="form-group" style="margin-bottom:0;"><label class="form-label">DJJ (x/menit)</label><input class="form-control" id="t5-djj" type="number" min="60" max="220" value="' + esc(curDjj) + '" placeholder="Normal 120–160" /></div>' +
      '      <div class="form-group" style="margin-bottom:0;"><label class="form-label">Presentasi Janin</label><input class="form-control" id="t5-pres" type="text" value="' + esc(curPres) + '" placeholder="Contoh: Kepala / Belum teraba" /></div>' +
      '    </div>' +
      '  </div>' +

      '  <div class="t10-form-card">' +
      '    <div class="t10-step-head"><span class="t10-code">T6</span><strong>Skrining Imunisasi Tetanus (TT)</strong></div>' +
      '    <select class="form-control" id="t6-tt">' +
      ['', 'T0 (Belum Pernah)', 'T1', 'T2', 'T3', 'T4', 'T5 (Lengkap)', 'Sudah Skrining / Diberikan TT'].map(function (opt) {
        return '<option value="' + esc(opt) + '" ' + (curTT === opt ? 'selected' : '') + '>' + (opt || '-- Pilih status TT --') + '</option>';
      }).join('') +
      '    </select>' +
      '  </div>' +

      '  <div class="t10-form-card">' +
      '    <div class="t10-step-head"><span class="t10-code">T7</span><strong>Pemberian Tablet Tambah Darah (TTD)</strong></div>' +
      '    <div class="form-grid">' +
      '      <select class="form-control" id="t7-ttd">' +
      ['Diberikan', 'Belum Diberikan', 'Masih Ada Persediaan'].map(function (opt) {
        return '<option value="' + esc(opt) + '" ' + (curTTD === opt ? 'selected' : '') + '>' + opt + '</option>';
      }).join('') +
      '      </select>' +
      '      <input class="form-control" id="t7-count" type="number" min="0" max="180" value="' + esc(curTTDCount) + '" placeholder="Jumlah tablet (cth: 30)" />' +
      '    </div>' +
      '  </div>' +

      '  <div class="t10-form-card">' +
      '    <div class="t10-step-head"><span class="t10-code">T8</span><strong>Tes Laboratorium (Hemoglobin / Hb)</strong></div>' +
      '    <div class="form-grid">' +
      '      <input class="form-control" id="t8-hb" type="number" step="0.1" min="4" max="20" value="' + esc(curHb) + '" placeholder="Kadar Hb g/dL (normal >= 11)" />' +
      '      <input class="form-control" id="t8-lab" type="text" value="' + esc(curLab) + '" placeholder="Tes lain (gol. darah, protein urin, dll.)" />' +
      '    </div>' +
      '  </div>' +

      '  <div class="t10-form-card">' +
      '    <div class="t10-step-head"><span class="t10-code">T9</span><strong>Tata Laksana / Penanganan Kasus</strong></div>' +
      '    <input class="form-control" id="t9-mgmt" type="text" value="' + esc(curMgmt) + '" placeholder="Contoh: Tidak ada kasus khusus / Pemberian vitamin / Rujuk poli..." />' +
      '  </div>' +

      '  <div class="t10-form-card">' +
      '    <div class="t10-step-head"><span class="t10-code">T10</span><strong>Temu Wicara (Konseling)</strong></div>' +
      '    <textarea class="form-control" id="t10-couns" placeholder="Materi konseling dari nakes (gizi, tanda bahaya, KB, persiapan persalinan)...">' + esc(curCouns) + '</textarea>' +
      '  </div>' +

      '  <div class="form-group">' +
      '    <label class="form-label">Keluhan Saat Pemeriksaan (Opsional)</label>' +
      '    <input class="form-control" id="anc-complaints" type="text" value="' + esc(v.complaints || '') + '" placeholder="Contoh: Mual ringan / Nyeri punggung / Tidak ada keluhan" />' +
      '  </div>' +
      '  <button type="submit" class="btn btn-primary btn-lg" style="width:100%;">Simpan Hasil Pemeriksaan ANC 10T</button>' +
      '</form>';

    ui.openModal((visit ? 'Pemeriksaan ANC 10T — ' : 'Tambah Pemeriksaan ANC 10T ') + (v.visitCode || ''), bodyHtml, function (slot) {
      var form = slot.querySelector('#modal-anc-10t-form');
      form.addEventListener('submit', function (e) {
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
        ui.showToast('Hasil pemeriksaan ANC 10T berhasil disimpan!');
      });
    });
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.anc = { render: render };
})(window);
