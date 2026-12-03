/* ==========================================================================
   BUMILUV — Jadwal ANC (K1-K6) & ANC Terpadu 10T View
   ========================================================================== */
(function (global) {
  function render(container) {
    var store = global.BumiluvStore;
    var ui = global.BumiluvUI;
    var esc = store.esc;
    var items10T = global.BumiluvSeed.ANC_10T_ITEMS;
    var user = store.getCurrentUser();
    if (!user) return;

    var bumilId = store.getEffectiveBumilId();
    var bumil = bumilId ? store.getUserById(bumilId) : null;
    if (!bumil) {
      container.innerHTML = '<div class="alert alert-warn">Belum ada data Ibu Hamil terhubung.</div>';
      return;
    }

    var visits = store.getAncVisits(bumilId);
    var completedCount = visits.filter(function (v) { return v.status === 'Selesai'; }).length;
    var pct = visits.length ? Math.round((completedCount / Math.max(6, visits.length)) * 100) : 0;

    var nakesStrip = user.role === 'nakes' ? ui.renderPatientSelectorStrip() : '';

    var cardsHtml = visits
      .map(function (v) {
        var badgeCls = v.status === 'Selesai' ? 'badge-sage' : v.status === 'Terjadwal' ? 'badge-pink' : 'badge-cream';
        var done10T = (v.checklist10T || []).length;
        var checklistBadges = items10T
          .map(function (it) {
            var checked = (v.checklist10T || []).indexOf(it.key) >= 0;
            return '<span class="badge ' + (checked ? 'badge-sage' : 'badge-cream') + '" style="margin:2px;">' + (checked ? '✓ ' : '○ ') + esc(it.label) + '</span>';
          })
          .join('');

        var vitals = v.vitals || {};
        var vitalsStr = (vitals.weightKg || vitals.bpSys)
          ? 'BB: ' + (vitals.weightKg || '-') + ' kg &bull; TD: ' + (vitals.bpSys || '-') + '/' + (vitals.bpDia || '-') + ' mmHg &bull; LILA: ' + (vitals.lilaCm || '-') + ' cm &bull; TFU: ' + (vitals.tfuCm || '-') + ' cm &bull; DJJ: ' + (vitals.djjBpm || '-') + ' bpm &bull; Hb: ' + (vitals.hb || '-') + ' g/dL'
          : 'Belum ada pengukuran objektif.';

        var editBtn = user.role === 'nakes'
          ? '<button type="button" class="btn btn-soft btn-sm" data-edit-anc="' + esc(v.id) + '">Catat / Perbarui ANC 10T</button>'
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
          '      <p class="card-subtitle">Tanggal: ' + esc(v.date) + ' &bull; Petugas: ' + esc(v.nakesInitial || 'Nakes') + ' &bull; Komponen 10T: ' + done10T + '/10</p>' +
          '    </div>' +
          editBtn +
          '  </div>' +
          '  <div class="card-cream" style="margin-bottom:10px;font-size:13px;">' +
          '    <strong>Hasil Objektif:</strong> ' + vitalsStr +
          '    <div style="margin-top:4px;"><strong>Catatan Konseling:</strong> ' + esc(v.note || '-') + '</div>' +
          '  </div>' +
          '  <div style="display:flex;flex-wrap:wrap;gap:2px;">' + checklistBadges + '</div>' +
          '</div>'
        );
      })
      .join('');

    var nakesHeaderAction = user.role === 'nakes'
      ? '<button type="button" id="btn-add-anc" class="btn btn-primary">+ Tambah Catatan ANC Terpadu</button>'
      : '<span class="badge badge-cream">Pembaruan ANC Terpadu dicatat oleh Nakes</span>';

    container.innerHTML =
      '<div class="stack-md">' +
      nakesStrip +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <div>' +
      '        <h2 class="card-title">Jadwal Kunjungan ANC (K1–K6) &amp; Layanan 10T &mdash; ' + esc(bumil.initial) + '</h2>' +
      '        <p class="card-subtitle">Kunjungan selesai: ' + completedCount + ' dari 6 standar minimal (K1–K6).</p>' +
      '      </div>' +
      nakesHeaderAction +
      '    </div>' +
      '    <div class="progress-track"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
      '  </div>' +
      cardsHtml +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    if (user.role === 'nakes') {
      var addBtn = document.getElementById('btn-add-anc');
      if (addBtn) {
        addBtn.addEventListener('click', function () {
          openAncModal(bumilId, null);
        });
      }
      container.querySelectorAll('[data-edit-anc]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var vId = btn.getAttribute('data-edit-anc');
          var found = visits.find(function (v) { return v.id === vId; });
          openAncModal(bumilId, found || null);
        });
      });
    }
  }

  function openAncModal(bumilId, visit) {
    var store = global.BumiluvStore;
    var ui = global.BumiluvUI;
    var esc = store.esc;
    var items10T = global.BumiluvSeed.ANC_10T_ITEMS;

    var v = visit || {
      id: null,
      visitCode: 'K4',
      scheduledWeek: 28,
      date: store.todayIso(),
      status: 'Selesai',
      checklist10T: ['bb_tb', 'td', 'lila', 'tfu', 'presentasi_djj', 'ttd', 'konseling'],
      vitals: {},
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
      '    <div class="form-group"><label class="form-label">Kunjungan</label>' +
      '      <select class="form-control" id="anc-code">' +
      ['K1', 'K2', 'K3', 'K4', 'K5', 'K6'].map(function (c) {
        return '<option value="' + c + '" ' + (v.visitCode === c ? 'selected' : '') + '>' + c + '</option>';
      }).join('') +
      '      </select>' +
      '    </div>' +
      '    <div class="form-group"><label class="form-label">Status Kunjungan</label>' +
      '      <select class="form-control" id="anc-status">' +
      ['Selesai', 'Terjadwal', 'Mendatang'].map(function (s) {
        return '<option value="' + s + '" ' + (v.status === s ? 'selected' : '') + '>' + s + '</option>';
      }).join('') +
      '      </select>' +
      '    </div>' +
      '    <div class="form-group"><label class="form-label">Tanggal Kunjungan</label><input class="form-control" id="anc-date" type="date" value="' + esc(v.date) + '" required /></div>' +
      '    <div class="form-group"><label class="form-label">Usia Kehamilan (minggu)</label><input class="form-control" id="anc-week" type="number" min="1" max="42" value="' + (v.scheduledWeek || 24) + '" required /></div>' +
      '    <div class="form-group"><label class="form-label">Berat Badan (kg)</label><input class="form-control" id="anc-bb" type="number" step="0.1" value="' + (vitals.weightKg || '') + '" placeholder="59.0" /></div>' +
      '    <div class="form-group"><label class="form-label">TD Sistolik / Diastolik</label>' +
      '      <div style="display:flex;gap:6px;"><input class="form-control" id="anc-sys" type="number" value="' + (vitals.bpSys || '') + '" placeholder="115" /><input class="form-control" id="anc-dia" type="number" value="' + (vitals.bpDia || '') + '" placeholder="75" /></div>' +
      '    </div>' +
      '    <div class="form-group"><label class="form-label">LILA (cm) &amp; TFU (cm)</label>' +
      '      <div style="display:flex;gap:6px;"><input class="form-control" id="anc-lila" type="number" step="0.1" value="' + (vitals.lilaCm || '') + '" placeholder="LILA" /><input class="form-control" id="anc-tfu" type="number" step="0.5" value="' + (vitals.tfuCm || '') + '" placeholder="TFU" /></div>' +
      '    </div>' +
      '    <div class="form-group"><label class="form-label">DJJ (bpm) &amp; Hb (g/dL)</label>' +
      '      <div style="display:flex;gap:6px;"><input class="form-control" id="anc-djj" type="number" value="' + (vitals.djjBpm || '') + '" placeholder="DJJ" /><input class="form-control" id="anc-hb" type="number" step="0.1" value="' + (vitals.hb || '') + '" placeholder="Hb" /></div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="form-group">' +
      '    <label class="form-label">Checklist Komponen ANC Terpadu (10T)</label>' +
      '    <div class="chip-group">' + checklistHtml + '</div>' +
      '  </div>' +
      '  <div class="form-group">' +
      '    <label class="form-label">Catatan Temu Wicara / Edukasi Non-Diagnostik</label>' +
      '    <textarea class="form-control" id="anc-note" placeholder="Ringkasan konseling, jadwal kontrol berikutnya, edukasi TTD...">' + esc(v.note || '') + '</textarea>' +
      '  </div>' +
      '  <button type="submit" class="btn btn-primary" style="width:100%;">Simpan ANC Terpadu</button>' +
      '</form>';

    ui.openModal((visit ? 'Perbarui ' : 'Tambah ') + 'Catatan ANC Terpadu', bodyHtml, function (slot) {
      var form = slot.querySelector('#modal-anc-form');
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
          weightKg: document.getElementById('anc-bb').value,
          bpSys: document.getElementById('anc-sys').value,
          bpDia: document.getElementById('anc-dia').value,
          lilaCm: document.getElementById('anc-lila').value,
          tfuCm: document.getElementById('anc-tfu').value,
          djjBpm: document.getElementById('anc-djj').value,
          hb: document.getElementById('anc-hb').value,
          checklist10T: checked10T,
          note: document.getElementById('anc-note').value
        });
        ui.closeModal();
        ui.showToast('Catatan ANC Terpadu tersimpan & tersinkronisasi ke Bumil & Suami.');
      });
    });
  }

  global.BumiluvViews = global.BumiluvViews || {};
  global.BumiluvViews.anc = { render: render };
})(window);
