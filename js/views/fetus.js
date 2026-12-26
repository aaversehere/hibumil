/* ==========================================================================
   HiBumil — Perkembangan Janin
   ========================================================================== */
(function (global) {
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
    var currentWeeks = store.calculateGestationalWeeks(bumil.hpht);
    var hpl = store.calculateHpl(bumil.hpht);
    var ref = global.HiBumilSeed.getFetalWeightRef(currentWeeks);
    var logs = store.getFetusLogs(bumilId);
    var lastLog = logs.length ? logs[logs.length - 1] : null;

    var formHtml = isPasien
      ? '<div class="card">' +
        '  <div class="card-header"><h2 class="card-title">Catat Perkembangan Janin</h2></div>' +
        '  <form id="form-fetus">' +
        '    <div class="form-grid">' +
        '      <div class="form-group"><label class="form-label" for="fet-date">Tanggal</label><input class="form-control" id="fet-date" type="date" value="' + esc(store.todayIso()) + '" required /></div>' +
        '      <div class="form-group"><label class="form-label" for="fet-week">Usia Kehamilan (Minggu)</label><input class="form-control" id="fet-week" type="number" min="4" max="42" value="' + currentWeeks + '" required /></div>' +
        '      <div class="form-group"><label class="form-label" for="fet-hpl">HPL</label><input class="form-control" id="fet-hpl" type="text" value="' + esc(hpl) + '" readonly style="background:var(--bg-canvas);" /></div>' +
        '      <div class="form-group"><label class="form-label" for="fet-weight">Berat Janin (gram)</label><input class="form-control" id="fet-weight" type="number" min="1" max="6000" step="1" placeholder="Contoh: ' + ref.typical + '" required /><span class="form-hint">Kisaran minggu ' + currentWeeks + ': ' + ref.min + '–' + ref.max + ' g.</span></div>' +
        '    </div>' +
        '    <div class="form-group"><label class="form-label" for="fet-note">Catatan Janin</label><textarea class="form-control" id="fet-note" placeholder="Gerakan janin, posisi, atau hasil USG"></textarea></div>' +
        '    <button type="submit" class="btn btn-primary">Simpan Catatan Janin</button>' +
        '  </form>' +
        '</div>'
      : '';

    var chartHtml = ui.renderLineChart({
      labels: logs.map(function (l) { return 'M' + l.gestationalWeek; }),
      unit: ' g',
      series: [{ name: 'Berat Janin (g)', color: '#B84A6A', values: logs.map(function (l) { return l.weightGrams; }) }]
    });

    var rowsHtml = logs.slice().reverse().map(function (l) {
      var wRef = global.HiBumilSeed.getFetalWeightRef(l.gestationalWeek);
      var statusBadge = l.weightGrams < wRef.min
        ? '<span class="badge badge-amber">Di bawah kisaran</span>'
        : l.weightGrams > wRef.max
        ? '<span class="badge badge-amber">Di atas kisaran</span>'
        : '<span class="badge badge-sage">Sesuai</span>';
      return (
        '<tr>' +
        '  <td style="white-space:nowrap;"><strong>' + esc(l.date) + '</strong></td>' +
        '  <td>Mgg ' + l.gestationalWeek + '</td>' +
        '  <td style="white-space:nowrap;">' + esc(l.hpl || hpl) + '</td>' +
        '  <td><strong>' + l.weightGrams + ' g</strong> ' + statusBadge + '</td>' +
        '  <td>' + esc(l.note || '-') + '</td>' +
        (isPasien ? '<td><button type="button" class="btn btn-outline btn-sm" data-del-fetus="' + esc(l.id) + '">Hapus</button></td>' : '') +
        '</tr>'
      );
    }).join('');

    container.innerHTML =
      '<div class="stack-md">' +
      nurseStrip +
      '  <div class="grid-4">' +
      '    <div class="kpi-card"><span class="kpi-label">Usia Hamil</span><span class="kpi-value accent">' + currentWeeks + ' mgg</span><span class="kpi-note">' + esc(store.getTrimester(currentWeeks)) + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">HPL</span><span class="kpi-value" style="font-size:16px;">' + esc(hpl) + '</span><span class="kpi-note">Dari HPHT</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Berat Terakhir</span><span class="kpi-value">' + (lastLog ? lastLog.weightGrams + ' g' : '-') + '</span><span class="kpi-note">' + (lastLog ? 'Mgg ' + lastLog.gestationalWeek : 'Belum dicatat') + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Kisaran Normal</span><span class="kpi-value" style="font-size:16px;">' + ref.min + '–' + ref.max + ' g</span><span class="kpi-note">Minggu ' + currentWeeks + '</span></div>' +
      '  </div>' +
      formHtml +
      '  <div class="card"><div class="card-header"><h3 class="card-title">Grafik Berat Janin</h3></div>' + chartHtml + '</div>' +
      '  <div class="card">' +
      '    <div class="card-header"><h3 class="card-title">Riwayat Perkembangan Janin</h3><span class="badge badge-cream">' + logs.length + ' catatan</span></div>' +
      '    <div class="table-wrap">' +
      '      <table class="data-table">' +
      '        <thead><tr><th>Tanggal</th><th>Usia</th><th>HPL</th><th>Berat</th><th>Catatan</th>' + (isPasien ? '<th>Aksi</th>' : '') + '</tr></thead>' +
      '        <tbody>' + (rowsHtml || '<tr><td colspan="' + (isPasien ? 6 : 5) + '" style="color:var(--text-muted);">Belum ada catatan perkembangan janin.</td></tr>') + '</tbody>' +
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
          ui.showToast(res.ok ? 'Catatan janin tersimpan.' : res.message);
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
