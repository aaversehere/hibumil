/* ==========================================================================
   HiBumil — Modul Perkembangan Janin
   Input: Tanggal, Usia Kehamilan (Minggu), HPL, Berat Janin (gram), Catatan
   Dilengkapi grafik SVG pertumbuhan berat janin & riwayat perkembangan.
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
    var currentWeeks = store.calculateGestationalWeeks(bumil.hpht);
    var hpl = store.calculateHpl(bumil.hpht);
    var ref = global.HiBumilSeed.getFetalWeightRef(currentWeeks);
    var logs = store.getFetusLogs(bumilId);
    var lastLog = logs.length ? logs[logs.length - 1] : null;

    var formHtml = '';
    if (isPasien) {
      formHtml =
        '<div class="card">' +
        '  <div class="card-header">' +
        '    <div>' +
        '      <h2 class="card-title">Catat Perkembangan Janin</h2>' +
        '      <p class="card-subtitle">Simpan perkiraan berat janin (dari USG/pemeriksaan) dan catatan gerakan janin.</p>' +
        '    </div>' +
        '  </div>' +
        '  <form id="form-fetus">' +
        '    <div class="form-grid">' +
        '      <div class="form-group">' +
        '        <label class="form-label" for="fet-date">Tanggal</label>' +
        '        <input class="form-control" id="fet-date" type="date" value="' + esc(store.todayIso()) + '" required />' +
        '      </div>' +
        '      <div class="form-group">' +
        '        <label class="form-label" for="fet-week">Usia Kehamilan (Minggu)</label>' +
        '        <input class="form-control" id="fet-week" type="number" min="4" max="42" value="' + currentWeeks + '" required />' +
        '      </div>' +
        '      <div class="form-group">' +
        '        <label class="form-label" for="fet-hpl">HPL (Hari Perkiraan Lahir)</label>' +
        '        <input class="form-control" id="fet-hpl" type="text" value="' + esc(hpl) + '" readonly style="background:var(--cream-surface);" />' +
        '      </div>' +
        '      <div class="form-group">' +
        '        <label class="form-label" for="fet-weight">Berat Janin (gram)</label>' +
        '        <input class="form-control" id="fet-weight" type="number" min="1" max="6000" step="1" placeholder="Contoh: ' + ref.typical + '" required />' +
        '        <span class="form-hint">Estimasi normal minggu ' + currentWeeks + ': ~' + ref.min + '–' + ref.max + ' gram.</span>' +
        '      </div>' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="fet-note">Catatan Janin (gerak janin, hasil USG, posisi, dll.)</label>' +
        '      <textarea class="form-control" id="fet-note" placeholder="Contoh: Gerakan janin aktif, posisi kepala di bawah, air ketuban cukup..."></textarea>' +
        '    </div>' +
        '    <button type="submit" class="btn btn-primary">Simpan Catatan Janin</button>' +
        '  </form>' +
        '</div>';
    }

    var chartHtml = ui.renderLineChart({
      labels: logs.map(function (l) { return 'Mgg ' + l.gestationalWeek; }),
      unit: ' g',
      series: [{ name: 'Berat Janin (gram)', color: '#D96B8A', values: logs.map(function (l) { return l.weightGrams; }) }]
    });

    var rowsHtml = logs.slice().reverse().map(function (l) {
      var wRef = global.HiBumilSeed.getFetalWeightRef(l.gestationalWeek);
      var statusBadge = l.weightGrams < wRef.min
        ? '<span class="badge badge-amber">Di bawah kisaran</span>'
        : l.weightGrams > wRef.max
        ? '<span class="badge badge-amber">Di atas kisaran</span>'
        : '<span class="badge badge-sage">Sesuai kisaran</span>';

      return (
        '<tr>' +
        '  <td><strong>' + esc(l.date) + '</strong></td>' +
        '  <td><strong>Minggu ' + l.gestationalWeek + '</strong></td>' +
        '  <td>' + esc(l.hpl || hpl) + '</td>' +
        '  <td><strong>' + l.weightGrams + ' gram</strong><br>' + statusBadge + ' <span style="font-size:11px;color:var(--text-muted);">(' + wRef.min + '–' + wRef.max + ' g)</span></td>' +
        '  <td>' + esc(l.note || '-') + '</td>' +
        (isPasien ? '<td><button type="button" class="btn btn-outline btn-sm" data-del-fetus="' + esc(l.id) + '">Hapus</button></td>' : '') +
        '</tr>'
      );
    }).join('');

    container.innerHTML =
      '<div class="stack-md">' +
      nurseStrip +
      '  <div class="grid-4">' +
      '    <div class="kpi-card"><span class="kpi-label">Usia Kehamilan Saat Ini</span><span class="kpi-value">' + currentWeeks + ' Minggu</span><span class="kpi-note">' + esc(store.getTrimester(currentWeeks)) + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Perkiraan HPL</span><span class="kpi-value">' + esc(hpl) + '</span><span class="kpi-note">Dihitung dari HPHT</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Berat Janin Terakhir</span><span class="kpi-value">' + (lastLog ? (lastLog.weightGrams + ' g') : 'Belum Ada') + '</span><span class="kpi-note">' + (lastLog ? ('Minggu ' + lastLog.gestationalWeek + ' • ' + esc(lastLog.date)) : 'Menunggu pencatatan') + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Referensi Normal (Mgg ' + currentWeeks + ')</span><span class="kpi-value">' + ref.min + '–' + ref.max + ' g</span><span class="kpi-note">Rata-rata ~' + ref.typical + ' g</span></div>' +
      '  </div>' +
      '  <div class="alert alert-info"><span><strong>Info Perkembangan Minggu ke-' + currentWeeks + ':</strong> ' + esc(ref.note) + '</span></div>' +
      formHtml +
      '  <div class="card">' +
      '    <div class="card-header"><h3 class="card-title">Grafik Pertumbuhan Berat Janin (gram)</h3></div>' +
      chartHtml +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <h3 class="card-title">Riwayat Perkembangan Janin — ' + esc(bumil.name) + '</h3>' +
      (!isPasien ? '<span class="badge badge-cream">Mode Lihat (Read-Only)</span>' : '') +
      '    </div>' +
      '    <div class="table-wrap">' +
      '      <table class="data-table">' +
      '        <thead><tr><th>Tanggal</th><th>Usia Hamil</th><th>HPL</th><th>Berat Janin</th><th>Catatan Janin</th>' + (isPasien ? '<th>Aksi</th>' : '') + '</tr></thead>' +
      '        <tbody>' + (rowsHtml || '<tr><td colspan="' + (isPasien ? 6 : 5) + '" style="color:var(--text-muted);">Belum ada riwayat perkembangan janin tercatat.</td></tr>') + '</tbody>' +
      '      </table>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    if (isPasien) {
      var form = document.getElementById('form-fetus');
      if (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var res = store.addFetusLog(bumilId, {
            date: document.getElementById('fet-date').value,
            gestationalWeek: document.getElementById('fet-week').value,
            hpl: hpl,
            weightGrams: document.getElementById('fet-weight').value,
            note: document.getElementById('fet-note').value
          });
          if (!res.ok) ui.showToast(res.message);
          else ui.showToast('Catatan perkembangan janin berhasil disimpan!');
        });
      }
      container.querySelectorAll('[data-del-fetus]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          store.deleteFetusLog(bumilId, btn.getAttribute('data-del-fetus'));
          ui.showToast('Catatan janin dihapus.');
        });
      });
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.fetus = { render: render };
})(window);
