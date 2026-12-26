/* ==========================================================================
   HiBumil — Tracker Keluhan Fisik & Deteksi Tanda Bahaya
   Otomatis menampilkan Hotline UPTD Puskesmas KarangSetra (0859-5603-9062)
   bila terdapat tanda bahaya kehamilan.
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
        '<div class="alert alert-warn"><span>Akun Suami belum terhubung dengan akun Istri. Silakan tautkan Kode Koneksi di <strong>Beranda</strong> atau <strong>Profil</strong>.</span></div>' +
        '<div style="margin-top:12px;">' + ui.renderHotlineCard({ urgent: false }) + '</div>';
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
        return (
          '<label class="symptom-chip">' +
          '  <input type="checkbox" name="phys_sym" value="' + esc(s.key) + '" />' +
          '  <span>' + esc(s.label) + '</span>' +
          '</label>'
        );
      }).join('');

      var dangerChips = dangerList.map(function (d) {
        return (
          '<label class="danger-chip">' +
          '  <input type="checkbox" name="danger_sign" value="' + esc(d.key) + '" />' +
          '  <span>' + esc(d.label) + '</span>' +
          '</label>'
        );
      }).join('');

      patientFormHtml =
        '<div class="card">' +
        '  <div class="card-header">' +
        '    <div>' +
        '      <h2 class="card-title">Catat Keluhan Fisik Harian</h2>' +
        '      <p class="card-subtitle">Centang keluhan yang Ibu rasakan hari ini. Bila ada tanda bahaya, Hotline Puskesmas KarangSetra langsung muncul.</p>' +
        '    </div>' +
        '  </div>' +
        '  <form id="form-tracker">' +
        '    <div class="form-group" style="max-width:240px;">' +
        '      <label class="form-label" for="trk-date">Tanggal Pencatatan</label>' +
        '      <input class="form-control" id="trk-date" type="date" value="' + esc(store.todayIso()) + '" required />' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label">Ceklis Keluhan Fisik Umum</label>' +
        '      <div class="symptom-chip-grid">' + symChips + '</div>' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="trk-other">Keluhan Lainnya (Opsional)</label>' +
        '      <input class="form-control" id="trk-other" type="text" placeholder="Contoh: hidung tersumbat, nyeri betis saat malam..." />' +
        '    </div>' +
        '    <div class="form-group" style="margin-top:16px;">' +
        '      <label class="form-label" style="color:#A22443;">⚠ Ceklis Tanda Bahaya Kehamilan (Hubungi Segera Jika Ada)</label>' +
        '      <div class="symptom-chip-grid">' + dangerChips + '</div>' +
        '    </div>' +
        '    <div id="live-danger-alert" class="hidden" style="margin-bottom:14px;">' +
        ui.renderHotlineCard({
          urgent: true,
          title: 'PERINGATAN: Anda Mencentang Tanda Bahaya!',
          desc: 'Segera hubungi Hotline UPTD Puskesmas KarangSetra di 0859-5603-9062 atau kunjungi IGD/Puskesmas terdekat.'
        }) +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="trk-note">Catatan Tambahan</label>' +
        '      <textarea class="form-control" id="trk-note" placeholder="Sejak kapan dirasakan atau hal yang sudah dilakukan..."></textarea>' +
        '    </div>' +
        '    <button type="submit" class="btn btn-primary">Simpan Catatan Tracker</button>' +
        '  </form>' +
        '</div>';
    }

    var historyRows = logs.map(function (l) {
      var physLabels = (l.symptoms || []).map(function (k) { return '<span class="badge badge-pink" style="margin:2px;">' + esc(symMap[k] || k) + '</span>'; }).join('');
      if (l.otherSymptom) physLabels += '<span class="badge badge-cream" style="margin:2px;">' + esc(l.otherSymptom) + '</span>';
      var dangerLabels = (l.dangerSigns || []).map(function (k) { return '<span class="badge badge-coral" style="margin:2px;">⚠ ' + esc(dangerMap[k] || k) + '</span>'; }).join('');

      return (
        '<tr>' +
        '  <td><strong>' + esc(l.date) + '</strong></td>' +
        '  <td>' + (physLabels || '<span style="color:var(--text-muted);">Tidak ada keluhan</span>') + '</td>' +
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
            title: 'Riwayat Tanda Bahaya Tercatat (' + latestDanger.date + ')',
            desc: 'Terdeteksi tanda bahaya pada laporan ' + bumil.name + ': ' + latestDanger.dangerSigns.map(function (k) { return dangerMap[k] || k; }).join(', ') + '.'
          })
        : ui.renderHotlineCard({
            urgent: false,
            title: 'Hotline UPTD Puskesmas KarangSetra',
            desc: 'Simpan nomor ini. Jika muncul tanda bahaya kehamilan (perdarahan, sakit kepala hebat, gerak janin berkurang, dll.), segera hubungi kami.'
          })) +
      patientFormHtml +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <div>' +
      '        <h3 class="card-title">Riwayat Tracker Keluhan — ' + esc(bumil.name) + '</h3>' +
      '        <p class="card-subtitle">Total catatan: ' + logs.length + ' kali</p>' +
      '      </div>' +
      (!isPasien ? '<span class="badge badge-cream">Mode Lihat (Read-Only)</span>' : '') +
      '    </div>' +
      '    <div class="table-wrap">' +
      '      <table class="data-table">' +
      '        <thead><tr><th>Tanggal</th><th>Keluhan Fisik</th><th>Tanda Bahaya</th><th>Catatan</th></tr></thead>' +
      '        <tbody>' + (historyRows || '<tr><td colspan="4" style="color:var(--text-muted);">Belum ada riwayat keluhan tercatat.</td></tr>') + '</tbody>' +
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
            var checkedCount = form.querySelectorAll('input[name="danger_sign"]:checked').length;
            if (liveAlert) {
              if (checkedCount > 0) liveAlert.classList.remove('hidden');
              else liveAlert.classList.add('hidden');
            }
          });
        });

        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var syms = Array.prototype.slice.call(form.querySelectorAll('input[name="phys_sym"]:checked')).map(function (el) { return el.value; });
          var dangers = Array.prototype.slice.call(form.querySelectorAll('input[name="danger_sign"]:checked')).map(function (el) { return el.value; });
          var other = document.getElementById('trk-other').value;
          var note = document.getElementById('trk-note').value;
          if (!syms.length && !dangers.length && !other.trim() && !note.trim()) {
            ui.showToast('Pilih minimal satu keluhan, tanda bahaya, atau isi catatan.');
            return;
          }
          var res = store.addSymptomLog(bumilId, {
            date: document.getElementById('trk-date').value,
            symptoms: syms,
            otherSymptom: other,
            dangerSigns: dangers,
            note: note
          });
          if (res.ok) {
            if (res.hasDanger) {
              ui.showToast('Tanda bahaya tersimpan! Segera hubungi Hotline 0859-5603-9062.');
            } else {
              ui.showToast('Catatan keluhan Tracker berhasil disimpan!');
            }
          }
        });
      }
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.tracker = { render: render };
})(window);
