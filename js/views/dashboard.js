/* ==========================================================================
   HiBumil — Beranda (Clean, Focused 4 KPIs + Today's Meds + 2 Trend Charts)
   ========================================================================== */
(function (global) {
  function formatCountdown(days) {
    if (days === null || days === undefined) return '-';
    if (days < 0) return 'Terlewat ' + Math.abs(days) + ' hari';
    if (days === 0) return 'Hari ini';
    return 'H-' + days;
  }

  function render(container) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;
    var user = store.getCurrentUser();
    if (!user) return;

    if (user.role === 'suami' && !user.linkedBumilId) {
      container.innerHTML =
        '<div class="card">' +
        '  <div class="card-header">' +
        '    <div>' +
        '      <h2 class="card-title">Hubungkan Akun Istri</h2>' +
        '      <p class="card-subtitle">Masukkan Kode Koneksi dari menu Profil akun istri.</p>' +
        '    </div>' +
        '  </div>' +
        '  <form id="form-link-wife" style="max-width:400px;">' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="link-wife-code">Kode Koneksi</label>' +
        '      <input class="form-control" id="link-wife-code" type="text" placeholder="HB-YU4829" required />' +
        '    </div>' +
        '    <div id="link-wife-err" class="alert alert-danger hidden" style="margin-bottom:10px;"></div>' +
        '    <button type="submit" class="btn btn-primary">Hubungkan</button>' +
        '  </form>' +
        '</div>';

      var linkForm = document.getElementById('form-link-wife');
      if (linkForm) {
        linkForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var res = store.linkSuamiToWife(document.getElementById('link-wife-code').value);
          if (!res.ok) {
            var errEl = document.getElementById('link-wife-err');
            if (errEl) { errEl.textContent = res.message; errEl.classList.remove('hidden'); }
          } else {
            ui.showToast('Terhubung dengan ' + res.wife.name + '.');
          }
        });
      }
      return;
    }

    var bumilId = store.getEffectiveBumilId();
    var bumil = bumilId ? store.getUserById(bumilId) : null;
    if (!bumil) {
      container.innerHTML = '<div class="alert alert-info">Belum ada data ibu hamil terdaftar.</div>';
      return;
    }

    var isPasien = user.role === 'bumil';
    var nurseStrip = user.role === 'nakes' ? ui.renderPatientSelectorStrip() : '';

    var weeks = store.calculateGestationalWeeks(bumil.hpht);
    var hpl = store.calculateHpl(bumil.hpht);
    var nextAnc = store.getNextAncVisit(bumilId);
    var nextAncDays = nextAnc ? store.diffDaysFromToday(nextAnc.date) : null;
    var medSummary = store.getMedTodaySummary(bumilId);
    var screenings = store.getScreenings(bumilId);
    var latestScr = screenings.length ? screenings[0] : null;
    var pLogs = store.getPsychLogs(bumilId);
    var latestPsych = pLogs.length ? pLogs[pLogs.length - 1] : null;
    var latestDanger = store.getLatestDangerLog(bumilId);
    var ancDoneList = store.getCompletedAncVisits(bumilId);

    var dangerBanner = '';
    if (latestDanger && latestDanger.dangerSigns.length) {
      var dMap = {};
      global.HiBumilSeed.DANGER_SIGNS.forEach(function (d) { dMap[d.key] = d.label; });
      dangerBanner = ui.renderHotlineCard({
        urgent: true,
        title: 'Tanda Bahaya Tercatat (' + latestDanger.date + ')',
        desc: latestDanger.dangerSigns.map(function (k) { return dMap[k] || k; }).join(', ')
      });
    }

    var supportBanner = '';
    if (latestPsych && latestPsych.needsSupport) {
      supportBanner =
        '<div class="support-flag-banner">' +
        '  <div>' +
        '    <strong>Butuh Dukungan:</strong> ' + esc(bumil.name) + ' merasa ' + esc(latestPsych.mood) +
        ' dan ingin dukungan dari <strong>' + esc(latestPsych.supportTarget || 'pendamping') + '</strong>.' +
        '  </div>' +
        '  <button type="button" class="btn btn-outline btn-sm" data-goto-route="psychology">Lihat</button>' +
        '</div>';
    }

    var medRowsHtml = medSummary.items.length
      ? medSummary.items.map(function (m) {
          var actionEl = isPasien
            ? '<button type="button" class="btn ' + (m.takenToday ? 'btn-soft' : 'btn-primary') + ' btn-sm" data-toggle-med-home="' + esc(m.id) + '">' +
              (m.takenToday ? 'Selesai' : 'Tandai Diminum') +
              '</button>'
            : '<span class="badge ' + (m.takenToday ? 'badge-sage' : 'badge-amber') + '">' + (m.takenToday ? 'Sudah Diminum' : 'Belum') + '</span>';
          return (
            '<div class="med-item ' + (m.takenToday ? 'taken' : '') + '">' +
            '  <div style="min-width:0;">' +
            '    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '      <span class="med-time-pill">' + esc(m.time) + '</span>' +
            '      <strong style="font-size:13.5px;">' + esc(m.name) + '</strong>' +
            '      <span style="font-size:12px;color:var(--text-muted);">' + esc(m.dose) + '</span>' +
            '    </div>' +
            '  </div>' +
            actionEl +
            '</div>'
          );
        }).join('')
      : '<div style="font-size:13px;color:var(--text-muted);">Belum ada jadwal obat.</div>';

    var ancLabels = ancDoneList.map(function (a) { return a.visitCode; });
    var weightChart = ui.renderLineChart({
      labels: ancLabels,
      unit: ' kg',
      series: [{ name: 'Berat Badan (kg)', color: '#B84A6A', values: ancDoneList.map(function (a) { return a.vitals.weightKg; }) }]
    });
    var stressChart = ui.renderLineChart({
      labels: screenings.slice().reverse().map(function (s) { return s.date.slice(5); }),
      yMin: 0,
      yMax: 40,
      series: [{ name: 'Skor Stres', color: '#5E4E51', values: screenings.slice().reverse().map(function (s) { return s.score; }) }]
    });

    container.innerHTML =
      '<div class="stack-md">' +
      nurseStrip +
      dangerBanner +
      supportBanner +
      '  <div class="summary-strip">' +
      '    <div>' +
      '      <div style="font-weight:700;font-size:16px;">' + esc(bumil.name) + ' <span class="user-id">(' + esc(bumil.initial || bumil.id) + ')</span></div>' +
      '      <div style="font-size:12.8px;color:var(--text-muted);">' + esc(bumil.healthFacility || global.HiBumilSeed.DEFAULT_FACILITY) + ' &bull; HPL ' + esc(hpl) + '</div>' +
      '    </div>' +
      '    <span class="badge badge-pink">' + weeks + ' Minggu &bull; ' + esc(store.getTrimester(weeks)) + '</span>' +
      '  </div>' +
      '  <div class="grid-4">' +
      '    <div class="kpi-card">' +
      '      <span class="kpi-label">Usia Kehamilan</span>' +
      '      <span class="kpi-value accent">' + weeks + ' mgg</span>' +
      '      <span class="kpi-note">' + esc(store.getTrimester(weeks)) + '</span>' +
      '    </div>' +
      '    <div class="kpi-card">' +
      '      <span class="kpi-label">ANC Berikutnya</span>' +
      '      <span class="kpi-value">' + (nextAnc ? esc(nextAnc.visitCode) : '6/6') + '</span>' +
      '      <span class="kpi-note">' + (nextAnc ? esc(formatCountdown(nextAncDays)) + ' • ' + esc(nextAnc.date.slice(5)) : 'Selesai') + '</span>' +
      '    </div>' +
      '    <div class="kpi-card">' +
      '      <span class="kpi-label">Minum Obat</span>' +
      '      <span class="kpi-value">' + medSummary.taken + '/' + medSummary.total + '</span>' +
      '      <span class="kpi-note">' + (medSummary.remaining > 0 ? medSummary.remaining + ' tersisa' : 'Lengkap hari ini') + '</span>' +
      '    </div>' +
      '    <div class="kpi-card">' +
      '      <span class="kpi-label">Skor Stres</span>' +
      '      <span class="kpi-value">' + (latestScr ? latestScr.score + '/40' : '-') + '</span>' +
      '      <span class="kpi-note">' + (latestScr ? esc(latestScr.category) : 'Belum skrining') + '</span>' +
      '    </div>' +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <h3 class="card-title">Pengingat Minum Obat Hari Ini</h3>' +
      '      <button type="button" class="btn btn-outline btn-sm" data-goto-route="reminder">Kelola</button>' +
      '    </div>' +
      medRowsHtml +
      '  </div>' +
      '  <div class="grid-2">' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Berat Badan (ANC)</h3></div>' + weightChart + '</div>' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Skor Stres (2 Mingguan)</h3></div>' + stressChart + '</div>' +
      '  </div>' +
      '</div>';

    ui.bindPatientSelectorStrip(container);
    container.querySelectorAll('[data-goto-route]').forEach(function (btn) {
      btn.addEventListener('click', function () { global.HiBumilApp.navigate(btn.getAttribute('data-goto-route')); });
    });

    if (isPasien) {
      container.querySelectorAll('[data-toggle-med-home]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var res = store.toggleMedTaken(bumilId, btn.getAttribute('data-toggle-med-home'), store.todayIso());
          if (res.ok) ui.showToast(res.taken ? 'Obat ditandai diminum.' : 'Status obat dibatalkan.');
        });
      });
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.dashboard = { render: render };
})(window);
