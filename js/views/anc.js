/* ==========================================================================
   HiBumil — Modul Pemeriksaan ANC (K1–K6 & Standar 10T)
   • Panel Pasien ('bumil'): Mengisi & memperbarui riwayat pemeriksaan ANC
   • Panel Suami & Perawat: Read-Only melihat perkembangan ANC ibu
   ========================================================================== */
(function (global) {
  function render(container) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;
    var items10T = global.HiBumilSeed.ANC_10T_ITEMS;
    var user = store.getCurrentUser();
    if (!user) return;

    if (user.role === 'suami' && !user.linkedBumilId) {
      container.innerHTML =
        '<div class="alert alert-warn"><span>Akun Suami belum terhubung dengan akun Istri. Silakan masukkan Kode Koneksi di menu <strong>Perkembangan Istri</strong>.</span></div>';
      return;
    }

    var bumilId = store.getEffectiveBumilId();
    var bumil = bumilId ? store.getUserById(bumilId) : null;
    if (!bumil) {
      container.innerHTML = '<div class="alert alert-info"><span>Belum ada pasien Ibu Hamil terdaftar untuk dimonitoring.</span></div>';
      return;
    }

    var isPasien = user.role === 'bumil';
    var nurseStrip = user.role === 'perawat' ? ui.renderPatientSelectorStrip() : '';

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
      yMax: 160,
      series: [
        { name: 'Sistolik (mmHg)', color: '#B84A6A', values: completedVisits.map(function (a) { return a.vitals.bpSys; }) },
        { name: 'Diastolik (mmHg)', color: '#6E9A84', values: completedVisits.map(function (a) { return a.vitals.bpDia; }) }
      ]
    });

    var cardsHtml = visits
      .map(function (v) {
        var badgeCls = v.status === 'Selesai' ? 'badge-sage' : 'badge-cream';
        var done10T = (v.checklist10T || []).length;
        var checklistBadges = items10T
          .map(function (it) {
            var checked = (v.checklist10T || []).indexOf(it.key) >= 0;
            return '<span class="badge ' + (checked ? 'badge-sage' : 'badge-cream') + '" style="margin:2px;">' + (checked ? '✓ ' : '○ ') + esc(it.label) + '</span>';
          })
          .join('');

        var vitals = v.vitals || {};
        var hasVitals = vitals.weightKg || vitals.bpSys || vitals.lilaCm || vitals.tfuCm || vitals.djjBpm || vitals.hb;
        var vitalsStr = hasVitals
          ? 'BB: <strong>' + (vitals.weightKg || '-') + ' kg</strong> &bull; TD: <strong>' + (vitals.bpSys || '-') + '/' + (vitals.bpDia || '-') + ' mmHg</strong> &bull; LILA: ' + (vitals.lilaCm || '-') + ' cm &bull; TFU: ' + (vitals.tfuCm || '-') + ' cm &bull; DJJ: ' + (vitals.djjBpm || '-') + ' bpm &bull; Hb: ' + (vitals.hb || '-') + ' g/dL'
          : 'Belum diisi.';

        var editBtn = isPasien
          ? '<button type="button" class="btn ' + (v.status === 'Selesai' ? 'btn-soft' : 'btn-primary') + ' btn-sm" data-edit-anc="' + esc(v.id) + '">' +
            (v.status === 'Selesai' ? 'Perbarui Data ANC' : 'Isi Pemeriksaan ANC') +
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
          '      <p class="card-subtitle">Tanggal: ' + esc(v.date) + (v.locationName ? ' &bull; Lokasi: ' + esc(v.locationName) : '') + ' &bull; Komponen 10T: ' + done10T + '/10</p>' +
          '    </div>' +
          editBtn +
          '  </div>' +
          '  <div class="card-cream" style="margin-bottom:10px;font-size:13px;">' +
          '    <div><strong>Tanda Vital &amp; Pengukuran:</strong> ' + vitalsStr + '</div>' +
          '    <div style="margin-top:4px;"><strong>Keluhan Ibu:</strong> ' + esc(v.complaints || '-') + '</div>' +
          '    <div style="margin-top:4px;"><strong>Catatan Pemeriksaan / Konseling:</strong> ' + esc(v.note || '-') + '</div>' +
          '  </div>' +
          '  <div style="display:flex;flex-wrap:wrap;gap:2px;">' + checklistBadges + '</div>' +
          '</div>'
        );
      })
      .join('');

    var headerAction = isPasien
      ? '<button type="button" id="btn-add-anc" class="btn btn-primary">+ Tambah Kunjungan ANC</button>'
      : '<span class="badge badge-cream">Mode Lihat Perkembangan (Read-Only)</span>';

    container.innerHTML =
      '<div class="stack-md">' +
      nurseStrip +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <div>' +
      '        <h2 class="card-title">Pemeriksaan ANC Terpadu (K1–K6) &amp; 10T &mdash; ' + esc(bumil.name) + '</h2>' +
      '        <p class="card-subtitle">Kunjungan ANC tercatat selesai: <strong>' + completedCount + ' dari 6</strong> standar minimal selama kehamilan.</p>' +
      '      </div>' +
      headerAction +
      '    </div>' +
      '    <div class="progress-track"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
      '  </div>' +
      '  <div class="grid-2">' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Grafik Berat Badan Ibu (ANC)</h3></div>' + weightChart + '</div>' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Grafik Tekanan Darah Ibu (ANC)</h3></div>' + bpChart + '</div>' +
      '  </div>' +
      cardsHtml +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    if (isPasien) {
      var addBtn = document.getElementById('btn-add-anc');
      if (addBtn) {
        addBtn.addEventListener('click', function () {
          openAncModal(bumilId, null, bumil);
        });
      }
      container.querySelectorAll('[data-edit-anc]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var vId = btn.getAttribute('data-edit-anc');
          var found = visits.find(function (v) { return v.id === vId; });
          openAncModal(bumilId, found || null, bumil);
        });
      });
    }
  }

  function openAncModal(bumilId, visit, bumil) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;
    var items10T = global.HiBumilSeed.ANC_10T_ITEMS;

    var defaultWeeks = store.calculateGestationalWeeks(bumil ? bumil.hpht : null);
    var v = visit || {
      id: null,
      visitCode: 'K1',
      scheduledWeek: defaultWeeks,
      date: store.todayIso(),
      status: 'Selesai',
      locationName: '',
      checklist10T: ['bb_tb', 'td', 'lila', 'tfu', 'presentasi_djj', 'ttd', 'konseling'],
      vitals: {},
      complaints: '',
      note: ''
    };
    var vitals = v.vitals || {};

    var checklistHtml = items10T
      .map(function (it) {
        var isChecked = (v.checklist10T || []).indexOf(it.key) >= 0;
        return (
          '<label class="chip-check">' +
          '  <input type="checkbox" name="anc10t" value="' + esc(it.key) + '" ' + (isChecked ? 'checked' : '') + ' />' +
          '  <span>' + esc(it.label) + '</span>' +
          '</label>'
        );
      })
      .join('');

    var bodyHtml =
      '<form id="modal-anc-form">' +
      '  <div class="form-grid">' +
      '    <div class="form-group"><label class="form-label">Kode Kunjungan ANC</label>' +
      '      <select class="form-control" id="anc-code">' +
      ['K1', 'K2', 'K3', 'K4', 'K5', 'K6'].map(function (c) {
        return '<option value="' + c + '" ' + (v.visitCode === c ? 'selected' : '') + '>' + c + '</option>';
      }).join('') +
      '      </select>' +
      '    </div>' +
      '    <div class="form-group"><label class="form-label">Status Kunjungan</label>' +
      '      <select class="form-control" id="anc-status">' +
      ['Selesai', 'Terjadwal'].map(function (s) {
        return '<option value="' + s + '" ' + (s === 'Terjadwal' && !visit ? '' : (v.status === s || (!visit && s === 'Selesai') ? 'selected' : '')) + '>' + s + '</option>';
      }).join('') +
      '      </select>' +
      '    </div>' +
      '    <div class="form-group"><label class="form-label">Tanggal Pemeriksaan</label><input class="form-control" id="anc-date" type="date" value="' + esc(v.date || store.todayIso()) + '" required /></div>' +
      '    <div class="form-group"><label class="form-label">Usia Kehamilan (minggu)</label><input class="form-control" id="anc-week" type="number" min="1" max="42" value="' + (v.scheduledWeek || defaultWeeks) + '" required /></div>' +
      '    <div class="form-group full"><label class="form-label">Tempat Pemeriksaan (Puskesmas / Bidan / RS)</label><input class="form-control" id="anc-loc" type="text" value="' + esc(v.locationName || '') + '" placeholder="Contoh: Puskesmas Melati / Praktik Bidan" /></div>' +
      '    <div class="form-group"><label class="form-label">Berat Badan (kg)</label><input class="form-control" id="anc-bb" type="number" step="0.1" min="30" max="160" value="' + (vitals.weightKg || '') + '" placeholder="Contoh: 58.5" required /></div>' +
      '    <div class="form-group"><label class="form-label">Tekanan Darah (Sistolik / Diastolik)</label>' +
      '      <div style="display:flex;gap:6px;"><input class="form-control" id="anc-sys" type="number" min="70" max="230" value="' + (vitals.bpSys || '') + '" placeholder="115" required /><input class="form-control" id="anc-dia" type="number" min="40" max="150" value="' + (vitals.bpDia || '') + '" placeholder="75" required /></div>' +
      '    </div>' +
      '    <div class="form-group"><label class="form-label">LILA (cm) &amp; TFU (cm)</label>' +
      '      <div style="display:flex;gap:6px;"><input class="form-control" id="anc-lila" type="number" step="0.1" value="' + (vitals.lilaCm || '') + '" placeholder="LILA (25.0)" /><input class="form-control" id="anc-tfu" type="number" step="0.5" value="' + (vitals.tfuCm || '') + '" placeholder="TFU (24)" /></div>' +
      '    </div>' +
      '    <div class="form-group"><label class="form-label">DJJ (bpm) &amp; Hb (g/dL)</label>' +
      '      <div style="display:flex;gap:6px;"><input class="form-control" id="anc-djj" type="number" value="' + (vitals.djjBpm || '') + '" placeholder="DJJ (144)" /><input class="form-control" id="anc-hb" type="number" step="0.1" value="' + (vitals.hb || '') + '" placeholder="Hb (11.8)" /></div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="form-group">' +
      '    <label class="form-label">Komponen Pemeriksaan 10T yang Diterima</label>' +
      '    <div class="chip-group">' + checklistHtml + '</div>' +
      '  </div>' +
      '  <div class="form-group">' +
      '    <label class="form-label">Keluhan Fisik Saat Pemeriksaan</label>' +
      '    <input class="form-control" id="anc-complaints" type="text" value="' + esc(v.complaints || '') + '" placeholder="Contoh: Mual ringan / Nyeri punggung / Tidak ada keluhan" />' +
      '  </div>' +
      '  <div class="form-group">' +
      '    <label class="form-label">Catatan Hasil Pemeriksaan / Pesan Tenaga Kesehatan</label>' +
      '    <textarea class="form-control" id="anc-note" placeholder="Tuliskan catatan hasil pemeriksaan dari buku KIA...">' + esc(v.note || '') + '</textarea>' +
      '  </div>' +
      '  <button type="submit" class="btn btn-primary" style="width:100%;">Simpan Pemeriksaan ANC</button>' +
      '</form>';

    ui.openModal((visit ? 'Isi / Perbarui ' : 'Tambah ') + 'Pemeriksaan ANC (' + (v.visitCode || '') + ')', bodyHtml, function (slot) {
      var form = slot.querySelector('#modal-anc-form');
      if (visit && visit.status === 'Terjadwal') {
        var statusSelect = slot.querySelector('#anc-status');
        if (statusSelect) statusSelect.value = 'Selesai';
      }
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var checked10T = Array.prototype.slice
          .call(form.querySelectorAll('input[name="anc10t"]:checked'))
          .map(function (el) { return el.value; });

        store.saveAncVisit(bumilId, {
          id: v.id,
          visitCode: document.getElementById('anc-code').value,
          status: document.getElementById('anc-status').value,
          date: document.getElementById('anc-date').value,
          scheduledWeek: document.getElementById('anc-week').value,
          locationName: document.getElementById('anc-loc').value,
          weightKg: document.getElementById('anc-bb').value,
          bpSys: document.getElementById('anc-sys').value,
          bpDia: document.getElementById('anc-dia').value,
          lilaCm: document.getElementById('anc-lila').value,
          tfuCm: document.getElementById('anc-tfu').value,
          djjBpm: document.getElementById('anc-djj').value,
          hb: document.getElementById('anc-hb').value,
          checklist10T: checked10T,
          complaints: document.getElementById('anc-complaints').value,
          note: document.getElementById('anc-note').value
        });
        ui.closeModal();
        ui.showToast('Data pemeriksaan ANC berhasil disimpan!');
      });
    });
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.anc = { render: render };
})(window);
