/* ==========================================================================
   HiBumil — Panel Petugas (Responsive: Desktop Table + Mobile Patient Cards)
   ========================================================================== */
(function (global) {
  var searchQuery = '';
  var statusFilter = 'all';

  function render(container) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;
    var user = store.getCurrentUser();
    if (!user || user.role !== 'nakes') {
      container.innerHTML = '<div class="alert alert-danger">Halaman ini khusus Tenaga Kesehatan.</div>';
      return;
    }

    var allPatients = store.getUsersByRole('bumil');
    var totalDanger = 0;
    var totalSupport = 0;
    var totalAncDone = 0;

    var enriched = allPatients.map(function (b) {
      var prio = store.getPatientPriority(b.id);
      var weeks = store.calculateGestationalWeeks(b.hpht);
      var hpl = store.calculateHpl(b.hpht);
      var symLogs = store.getSymptomLogs(b.id);
      var lastSym = symLogs.length ? symLogs[0] : null;
      var fLogs = store.getFetusLogs(b.id);
      var lastF = fLogs.length ? fLogs[fLogs.length - 1] : null;
      var ancDone = store.getAncVisits(b.id).filter(function (a) { return a.status === 'Selesai'; }).length;
      var ancComp = store.getCompletedAncVisits(b.id);
      var lastV = ancComp.length ? ancComp[ancComp.length - 1].vitals : null;
      var pLogs = store.getPsychLogs(b.id);
      var lastP = pLogs.length ? pLogs[pLogs.length - 1] : null;
      var scrs = store.getScreenings(b.id);
      var lastScr = scrs.length ? scrs[0] : null;
      var med = store.getMedTodaySummary(b.id);
      var edu = store.getEducationStats(b.id);

      if (prio.hasDanger || prio.level === 'high') totalDanger++;
      if (prio.needsSupport) totalSupport++;
      totalAncDone += ancDone;

      return { b: b, prio: prio, weeks: weeks, hpl: hpl, lastSym: lastSym, lastF: lastF, ancDone: ancDone, lastV: lastV, lastP: lastP, lastScr: lastScr, med: med, edu: edu };
    });

    var q = (searchQuery || '').trim().toLowerCase();
    var filtered = enriched.filter(function (it) {
      if (statusFilter === 'danger' && !(it.prio.hasDanger || it.prio.level === 'high')) return false;
      if (statusFilter === 'support' && !it.prio.needsSupport) return false;
      if (statusFilter === 'stable' && it.prio.level !== 'low') return false;
      if (!q) return true;
      var b = it.b;
      return (
        b.name.toLowerCase().indexOf(q) >= 0 ||
        (b.initial || '').toLowerCase().indexOf(q) >= 0 ||
        b.id.toLowerCase().indexOf(q) >= 0 ||
        (b.healthFacility || '').toLowerCase().indexOf(q) >= 0
      );
    });

    var desktopRows = filtered.map(function (it) {
      var b = it.b;
      var condText = it.lastSym && (it.lastSym.symptoms || []).length
        ? '<div style="font-size:11.5px;color:var(--text-muted);margin-top:3px;">' + (it.lastSym.symptoms || []).length + ' keluhan tercatat</div>'
        : '';

      return (
        '<tr>' +
        '  <td>' +
        '    <div style="font-weight:700;">' + esc(b.name) + ' <span class="user-id">(' + esc(b.initial || b.id) + ')</span></div>' +
        '    <div style="font-size:11.5px;color:var(--text-muted);">' + esc(b.healthFacility || '-') + '</div>' +
        '  </td>' +
        '  <td><strong>' + it.weeks + ' mgg</strong><br><span style="font-size:11.5px;color:var(--text-muted);white-space:nowrap;">HPL ' + esc(it.hpl) + '</span></td>' +
        '  <td><span class="badge badge-' + it.prio.badge + '">' + esc(it.prio.label) + '</span>' + condText + '</td>' +
        '  <td>ANC <strong>' + it.ancDone + '/6</strong>' + (it.lastV && it.lastV.bpSys ? ' &bull; ' + it.lastV.bpSys + '/' + it.lastV.bpDia : '') +
        '<br><span style="font-size:11.5px;color:var(--text-muted);">Janin: ' + (it.lastF ? it.lastF.weightGrams + ' g' : '-') + '</span></td>' +
        '  <td>' + (it.lastScr ? 'Stres <strong>' + it.lastScr.score + '/' + it.lastScr.maxScore + '</strong>' : 'Stres: -') +
        (it.lastP && it.lastP.needsSupport ? ' <span class="badge badge-amber">Dukungan</span>' : '') +
        '<br><span style="font-size:11.5px;color:var(--text-muted);">Obat ' + it.med.taken + '/' + it.med.total + ' &bull; Edu ' + it.edu.pct + '%</span></td>' +
        '  <td>' +
        '    <div style="display:flex;gap:6px;">' +
        '      <button type="button" class="btn btn-primary btn-sm" data-open-patient="' + esc(b.id) + '">Detail</button>' +
        '      <button type="button" class="btn btn-outline btn-sm" data-export-single="' + esc(b.id) + '">Excel</button>' +
        '    </div>' +
        '  </td>' +
        '</tr>'
      );
    }).join('');

    var mobileCards = filtered.map(function (it) {
      var b = it.b;
      return (
        '<div class="staff-patient-card">' +
        '  <div class="staff-card-top">' +
        '    <div style="min-width:0;">' +
        '      <div style="font-weight:700;font-size:14.5px;">' + esc(b.name) + ' <span class="user-id">(' + esc(b.initial || b.id) + ')</span></div>' +
        '      <div style="font-size:11.8px;color:var(--text-muted);">' + esc(b.healthFacility || '-') + '</div>' +
        '    </div>' +
        '    <span class="badge badge-' + it.prio.badge + '">' + esc(it.prio.label) + '</span>' +
        '  </div>' +
        '  <div class="staff-card-metrics">' +
        '    <div class="staff-metric"><span>Usia &amp; HPL</span><strong>' + it.weeks + ' mgg</strong><br><span style="font-size:11px;color:var(--text-muted);white-space:nowrap;">' + esc(it.hpl) + '</span></div>' +
        '    <div class="staff-metric"><span>ANC / Janin</span><strong>' + it.ancDone + '/6 ANC</strong><br><span style="font-size:11px;color:var(--text-muted);">' + (it.lastF ? 'Janin ' + it.lastF.weightGrams + ' g' : '-') + '</span></div>' +
        '    <div class="staff-metric"><span>Mood / Stres</span><strong>' + (it.lastP ? esc(it.lastP.mood) : '-') + '</strong><br><span style="font-size:11px;color:var(--text-muted);">' + (it.lastScr ? 'Stres ' + it.lastScr.score + '/40' : 'Belum skrining') + '</span></div>' +
        '    <div class="staff-metric"><span>Obat / Edukasi</span><strong>Obat ' + it.med.taken + '/' + it.med.total + '</strong><br><span style="font-size:11px;color:var(--text-muted);">Edukasi ' + it.edu.pct + '%</span></div>' +
        '  </div>' +
        '  <div class="staff-card-actions">' +
        '    <button type="button" class="btn btn-primary btn-sm" data-open-patient="' + esc(b.id) + '">Lihat Detail</button>' +
        '    <button type="button" class="btn btn-outline btn-sm" data-export-single="' + esc(b.id) + '">Excel</button>' +
        '  </div>' +
        '</div>'
      );
    }).join('');

    var filterBtns = [
      { key: 'all', label: 'Semua' },
      { key: 'danger', label: 'Prioritas (' + totalDanger + ')' },
      { key: 'support', label: 'Butuh Dukungan (' + totalSupport + ')' },
      { key: 'stable', label: 'Stabil' }
    ].map(function (f) {
      return '<button type="button" class="tab-btn ' + (statusFilter === f.key ? 'active' : '') + '" data-staff-filter="' + f.key + '">' + esc(f.label) + '</button>';
    }).join('');

    var emptyMsg = allPatients.length ? 'Tidak ada data sesuai filter.' : 'Belum ada ibu hamil yang mendaftar.';

    container.innerHTML =
      '<div class="stack-md">' +
      '  <div class="grid-4">' +
      '    <div class="kpi-card"><span class="kpi-label">Total Ibu</span><span class="kpi-value accent">' + allPatients.length + '</span><span class="kpi-note">Terdaftar</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Prioritas</span><span class="kpi-value ' + (totalDanger > 0 ? 'danger' : '') + '">' + totalDanger + '</span><span class="kpi-note">Bahaya / risiko</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Butuh Dukungan</span><span class="kpi-value">' + totalSupport + '</span><span class="kpi-note">Cek-in psikologi</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">ANC Selesai</span><span class="kpi-value">' + totalAncDone + '</span><span class="kpi-note">Total kunjungan</span></div>' +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <div>' +
      '        <h2 class="card-title">Daftar Ibu Hamil</h2>' +
      '        <p class="card-subtitle">' + esc(user.healthFacility || global.HiBumilSeed.DEFAULT_FACILITY) + '</p>' +
      '      </div>' +
      '      <div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      '        <button type="button" id="staff-goto-edu" class="btn btn-soft btn-sm">+ Video Edukasi</button>' +
      '        <button type="button" id="staff-export-all" class="btn btn-excel btn-sm">Export Excel</button>' +
      '      </div>' +
      '    </div>' +
      '    <div class="form-group" style="margin-bottom:10px;">' +
      '      <input type="search" id="staff-search" class="form-control" value="' + esc(searchQuery) + '" placeholder="Cari nama, inisial, ID, atau faskes..." />' +
      '    </div>' +
      '    <div class="tab-bar">' + filterBtns + '</div>' +
      '    <div class="staff-desktop-table table-wrap">' +
      '      <table class="data-table">' +
      '        <thead><tr><th>Ibu Hamil</th><th>Usia &amp; HPL</th><th>Kondisi</th><th>ANC &amp; Janin</th><th>Psikologi &amp; Obat</th><th>Aksi</th></tr></thead>' +
      '        <tbody>' + (desktopRows || '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:20px;">' + emptyMsg + '</td></tr>') + '</tbody>' +
      '      </table>' +
      '    </div>' +
      '    <div class="staff-mobile-list">' +
      (mobileCards || '<div class="card-subtle" style="text-align:center;color:var(--text-muted);">' + emptyMsg + '</div>') +
      '    </div>' +
      '  </div>' +
      '</div>';

    var gotoEdu = document.getElementById('staff-goto-edu');
    if (gotoEdu) gotoEdu.addEventListener('click', function () { global.HiBumilApp.navigate('education'); });

    var expAll = document.getElementById('staff-export-all');
    if (expAll) expAll.addEventListener('click', function () {
      var res = store.exportPatientsToExcel(null);
      ui.showToast(res.ok ? ('Export ' + res.count + ' pasien: ' + res.filename) : res.message);
    });

    container.querySelectorAll('[data-staff-filter]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        statusFilter = btn.getAttribute('data-staff-filter');
        render(container);
      });
    });

    container.querySelectorAll('[data-open-patient]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.setSelectedPatientId(btn.getAttribute('data-open-patient'));
        global.HiBumilApp.navigate('dashboard');
      });
    });

    container.querySelectorAll('[data-export-single]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = store.exportPatientsToExcel(btn.getAttribute('data-export-single'));
        ui.showToast(res.ok ? ('Export: ' + res.filename) : res.message);
      });
    });

    var searchEl = document.getElementById('staff-search');
    if (searchEl) {
      searchEl.addEventListener('input', function (e) {
        searchQuery = e.target.value;
        var pos = e.target.selectionStart;
        render(container);
        var restored = document.getElementById('staff-search');
        if (restored) { restored.focus(); try { restored.setSelectionRange(pos, pos); } catch (err) {} }
      });
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.staff = { render: render };
})(window);
