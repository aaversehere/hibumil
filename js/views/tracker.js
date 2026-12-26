/* ==========================================================================
   HiBumil — Tracker Keluhan Fisik & Deteksi Tanda Bahaya
   ========================================================================== */
(function (global) {
  function render(container) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;
    var user = store.getCurrentUser();
    if (!user) return;

    if (user.role === 'suami' && !user.linkedBumilId) {
      container.innerHTML =
        '<div class="stack-md">' +
        '  <div class="alert alert-warn">Tautkan Kode Koneksi istri terlebih dahulu di Beranda atau Profil.</div>' +
        ui.renderHotlineCard({ urgent: false }) +
        '</div>';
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
    var symList = global.HiBumilSeed.PHYSICAL_SYMPTOMS;
    var dangerList = global.HiBumilSeed.DANGER_SIGNS;
    var symMap = {};
    symList.forEach(function (s) { symMap[s.key] = s.label; });
    var dangerMap = {};
    dangerList.forEach(function (d) { dangerMap[d.key] = d.label; });

    var logs = store.getSymptomLogs(bumilId);
    var latestDanger = store.getLatestDangerLog(bumilId);

    var patientFormHtml = '';
    if (isPasien) {
      var symChips = symList.map(function (s) {
        return '<label class="symptom-chip"><input type="checkbox" name="phys_sym" value="' + esc(s.key) + '" /><span>' + esc(s.label) + '</span></label>';
      }).join('');
      var dangerChips = dangerList.map(function (d) {
        return '<label class="danger-chip"><input type="checkbox" name="danger_sign" value="' + esc(d.key) + '" /><span>' + esc(d.label) + '</span></label>';
      }).join('');

      patientFormHtml =
        '<div class="card">' +
        '  <div class="card-header"><h2 class="card-title">Catat Keluhan Harian</h2></div>' +
        '  <form id="form-tracker">' +
        '    <div class="form-group" style="max-width:220px;">' +
        '      <label class="form-label" for="trk-date">Tanggal</label>' +
        '      <input class="form-control" id="trk-date" type="date" value="' + esc(store.todayIso()) + '" required />' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label">Keluhan Fisik Umum</label>' +
        '      <div class="symptom-chip-grid">' + symChips + '</div>' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="trk-other">Keluhan Lainnya</label>' +
        '      <input class="form-control" id="trk-other" type="text" placeholder="Opsional" />' +
        '    </div>' +
        '    <div class="form-group" style="margin-top:14px;">' +
        '      <label class="form-label" style="color:var(--danger-solid);">Tanda Bahaya Kehamilan</label>' +
        '      <div class="symptom-chip-grid">' + dangerChips + '</div>' +
        '    </div>' +
        '    <div id="live-danger-alert" class="hidden" style="margin-bottom:14px;">' +
        ui.renderHotlineCard({ urgent: true, title: 'Segera Hubungi Hotline' }) +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="trk-note">Catatan</label>' +
        '      <textarea class="form-control" id="trk-note" placeholder="Keterangan tambahan (opsional)"></textarea>' +
        '    </div>' +
        '    <button type="submit" class="btn btn-primary">Simpan Keluhan</button>' +
        '  </form>' +
        '</div>';
    }

    var historyRows = logs.map(function (l) {
      var physLabels = (l.symptoms || []).map(function (k) { return '<span class="badge badge-pink" style="margin:1px;">' + esc(symMap[k] || k) + '</span>'; }).join('');
      if (l.otherSymptom) physLabels += '<span class="badge badge-cream" style="margin:1px;">' + esc(l.otherSymptom) + '</span>';
      var dangerLabels = (l.dangerSigns || []).map(function (k) { return '<span class="badge badge-coral" style="margin:1px;">' + esc(dangerMap[k] || k) + '</span>'; }).join('');
      return (
        '<tr>' +
        '  <td style="white-space:nowrap;"><strong>' + esc(l.date) + '</strong></td>' +
        '  <td>' + (physLabels || '-') + '</td>' +
        '  <td>' + (dangerLabels || '<span class="badge badge-sage">Aman</span>') + '</td>' +
        '  <td>' + esc(l.note || '-') + '</td>' +
        '</tr>'
      );
    }).join('');

    container.innerHTML =
      '<div class="stack-md">' +
      nurseStrip +
      (latestDanger
        ? ui.renderHotlineCard({
            urgent: true,
            title: 'Tanda Bahaya Terakhir (' + latestDanger.date + ')',
            desc: latestDanger.dangerSigns.map(function (k) { return dangerMap[k] || k; }).join(', ')
          })
        : ui.renderHotlineCard({ urgent: false })) +
      patientFormHtml +
      '  <div class="card">' +
      '    <div class="card-header"><h3 class="card-title">Riwayat Keluhan</h3><span class="badge badge-cream">' + logs.length + ' catatan</span></div>' +
      '    <div class="table-wrap">' +
      '      <table class="data-table">' +
      '        <thead><tr><th>Tanggal</th><th>Keluhan</th><th>Tanda Bahaya</th><th>Catatan</th></tr></thead>' +
      '        <tbody>' + (historyRows || '<tr><td colspan="4" style="color:var(--text-muted);">Belum ada catatan keluhan.</td></tr>') + '</tbody>' +
      '      </table>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    if (isPasien) {
      var form = document.getElementById('form-tracker');
      var liveAlert = document.getElementById('live-danger-alert');
      if (form) {
        form.querySelectorAll('input[name="danger_sign"]').forEach(function (cb) {
          cb.addEventListener('change', function () {
            var count = form.querySelectorAll('input[name="danger_sign"]:checked').length;
            if (liveAlert) liveAlert.classList.toggle('hidden', count === 0);
          });
        });

        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var syms = Array.prototype.slice.call(form.querySelectorAll('input[name="phys_sym"]:checked')).map(function (el) { return el.value; });
          var dangers = Array.prototype.slice.call(form.querySelectorAll('input[name="danger_sign"]:checked')).map(function (el) { return el.value; });
          var other = document.getElementById('trk-other').value;
          var note = document.getElementById('trk-note').value;
          if (!syms.length && !dangers.length && !other.trim() && !note.trim()) {
            ui.showToast('Pilih minimal satu keluhan atau isi catatan.');
            return;
          }
          var res = store.addSymptomLog(bumilId, {
            date: document.getElementById('trk-date').value,
            symptoms: syms,
            otherSymptom: other,
            dangerSigns: dangers,
            note: note
          });
          if (res.ok) ui.showToast(res.hasDanger ? 'Tanda bahaya tercatat. Hubungi 0859-5603-9062.' : 'Keluhan tersimpan.');
        });
      }
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.tracker = { render: render };
})(window);
