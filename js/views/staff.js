/* ==========================================================================
   HiBumil — Panel Petugas (Khusus Tenaga Kesehatan)
   Daftar seluruh Ibu Hamil yang terdaftar + hasil perkembangan lengkap
   ========================================================================== */
(function (global) {
  var searchQuery = '';
  var statusFilter = 'all'; // 'all' | 'danger' | 'support' | 'stable'

  function render(container) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;
    var user = store.getCurrentUser();
    if (!user || user.role !== 'nakes') {
      container.innerHTML = '<div class="alert alert-danger">Halaman Panel Petugas khusus untuk akun Tenaga Kesehatan.</div>';
      return;
    }

    var allPatients = store.getUsersByRole('bumil');
    var totalDanger = 0;
    var totalSupport = 0;
    var totalAncDone = 0;
    var sumEdu = 0;

    var enriched = allPatients.map(function (b) {
      var prio = store.getPatientPriority(b.id);
      var weeks = store.calculateGestationalWeeks(b.hpht);
      var hpl = store.calculateHpl(b.hpht);
      var symLogs = store.getSymptomLogs(b.id);
      var lastSym = symLogs.length ? symLogs[0] : null;
      var fLogs = store.getFetusLogs(b.id);
      var lastF = fLogs.length ? fLogs[fLogs.length - 1] : null;
      var ancAll = store.getAncVisits(b.id);
      var ancDone = ancAll.filter(function (a) { return a.status === 'Selesai'; }).length;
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
      sumEdu += edu.pct;

      return {
        b: b, prio: prio, weeks: weeks, hpl: hpl, lastSym: lastSym, lastF: lastF,
        ancDone: ancDone, lastV: lastV, lastP: lastP, lastScr: lastScr, med: med, edu: edu
      };
    });

    var avgEdu = allPatients.length ? Math.round(sumEdu / allPatients.length) : 0;
    var q = (searchQuery || '').trim().toLowerCase();

    var filtered = enriched.filter(function (item) {
      if (statusFilter === 'danger' && !(item.prio.hasDanger || item.prio.level === 'high')) return false;
      if (statusFilter === 'support' && !item.prio.needsSupport) return false;
      if (statusFilter === 'stable' && item.prio.level !== 'low') return false;
      if (!q) return true;
      var b = item.b;
      return (
        b.name.toLowerCase().indexOf(q) >= 0 ||
        (b.initial || '').toLowerCase().indexOf(q) >= 0 ||
        b.id.toLowerCase().indexOf(q) >= 0 ||
        (b.healthFacility || '').toLowerCase().indexOf(q) >= 0
      );
    });

    var rowsHtml = filtered.map(function (it) {
      var b = it.b;
      var dangerBadge = it.prio.hasDanger
        ? '<span class="badge badge-coral">Tanda Bahaya!</span>'
        : (it.lastSym ? '<span class="badge badge-cream">' + (it.lastSym.symptoms || []).length + ' keluhan</span>' : '<span style="color:var(--text-muted);font-size:12px;">Belum diisi</span>');

      var psychCell = (it.lastP
        ? '<strong>' + esc(it.lastP.mood) + '</strong>' + (it.lastP.needsSupport ? ' <span class="badge badge-amber" style="font-size:10px;">Butuh Dukungan</span>' : '')
        : '<span style="color:var(--text-muted);font-size:12px;">Belum cek-in</span>') +
        '<br><span style="font-size:11.8px;color:var(--text-secondary);">' +
        (it.lastScr ? 'Stres: ' + it.lastScr.score + '/' + it.lastScr.maxScore + ' (' + esc(it.lastScr.category) + ')' : 'Belum skrining') +
        '</span>';

      return (
        '<tr>' +
        '  <td>' +
        '    <div style="font-weight:800;">' + esc(b.initial ? (b.initial + ' — ') : '') + esc(b.name) + '</div>' +
        '    <div class="user-id">' + esc(b.id) + ' &bull; ' + esc(b.healthFacility || '-') + '</div>' +
        '  </td>' +
        '  <td><strong>' + it.weeks + ' mgg</strong> (' + esc(store.getTrimester(it.weeks)) + ')<br><span style="font-size:11.5px;color:var(--text-muted);">HPL: ' + esc(it.hpl) + '</span></td>' +
        '  <td>' + dangerBadge + '</td>' +
        '  <td>' + (it.lastF ? '<strong>' + it.lastF.weightGrams + ' g</strong><br><span style="font-size:11.5px;color:var(--text-muted);">mgg ' + it.lastF.gestationalWeek + '</span>' : '<span style="color:var(--text-muted);font-size:12px;">Belum diisi</span>') + '</td>' +
        '  <td><strong>' + it.ancDone + '/6</strong><br><span style="font-size:11.5px;color:var(--text-secondary);">' +
        (it.lastV && (it.lastV.weightKg || it.lastV.bpSys)
          ? 'BB ' + (it.lastV.weightKg || '-') + ' • TD ' + (it.lastV.bpSys || '-') + '/' + (it.lastV.bpDia || '-')
          : 'Belum vital') +
        '</span></td>' +
        '  <td>' + psychCell + '</td>' +
        '  <td><strong>Obat ' + it.med.taken + '/' + it.med.total + '</strong><br><span style="font-size:11.5px;color:var(--text-secondary);">Edukasi ' + it.edu.pct + '%</span></td>' +
        '  <td><span class="badge badge-' + it.prio.badge + '">' + esc(it.prio.label) + '</span></td>' +
        '  <td>' +
        '    <div style="display:flex;gap:5px;flex-wrap:wrap;">' +
        '      <button type="button" class="btn btn-primary btn-sm" data-open-patient="' + esc(b.id) + '">Lihat Detail</button>' +
        '      <button type="button" class="btn btn-excel btn-sm" data-export-single="' + esc(b.id) + '">Excel</button>' +
        '    </div>' +
        '  </td>' +
        '</tr>'
      );
    }).join('');

    var filterBtns = [
      { key: 'all', label: 'Semua (' + allPatients.length + ')' },
      { key: 'danger', label: 'Prioritas / Bahaya (' + totalDanger + ')' },
      { key: 'support', label: 'Butuh Dukungan (' + totalSupport + ')' },
      { key: 'stable', label: 'Stabil' }
    ].map(function (f) {
      return '<button type="button" class="btn ' + (statusFilter === f.key ? 'btn-soft' : 'btn-outline') + ' btn-sm" data-staff-filter="' + f.key + '">' + esc(f.label) + '</button>';
    }).join('');

    container.innerHTML =
      '<div class="stack-md">' +
      '  <div class="grid-4">' +
      '    <div class="kpi-card"><span class="kpi-label">Ibu Hamil Terdaftar</span><span class="kpi-value">' + allPatients.length + ' Ibu</span><span class="kpi-note">Masuk aplikasi HiBumil</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Tanda Bahaya / Prioritas</span><span class="kpi-value" style="color:' + (totalDanger > 0 ? '#A22443' : 'inherit') + ';">' + totalDanger + ' Ibu</span><span class="kpi-note">Perlu tindak lanjut segera</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Butuh Dukungan</span><span class="kpi-value">' + totalSupport + ' Ibu</span><span class="kpi-note">Dari cek-in psikologi</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">ANC 10T &amp; Edukasi</span><span class="kpi-value">' + totalAncDone + ' Kunjungan</span><span class="kpi-note">Rata-rata edukasi ' + avgEdu + '%</span></div>' +
      '  </div>' +
      '  <div class="card-pink" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">' +
      '    <div>' +
      '      <div style="font-weight:800;font-size:15px;">Aksi Cepat Tenaga Kesehatan &bull; ' + esc(user.healthFacility || global.HiBumilSeed.DEFAULT_FACILITY) + '</div>' +
      '      <div style="font-size:13px;color:var(--text-secondary);">Tambahkan video edukasi baru untuk semua Ibu Hamil &amp; Suami, atau export rekapitulasi 6 sheet ke Excel.</div>' +
      '    </div>' +
      '    <div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      '      <button type="button" id="staff-goto-edu" class="btn btn-primary btn-sm">+ Tambah Video Edukasi</button>' +
      '      <button type="button" id="staff-export-all" class="btn btn-excel btn-sm">Convert Semua ke Excel (.xls)</button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <div>' +
      '        <h2 class="card-title">Daftar Ibu Hamil &amp; Hasil Perkembangannya</h2>' +
      '        <p class="card-subtitle">Klik <strong>Lihat Detail</strong> untuk memantau Beranda, Tracker, Janin, ANC 10T, Psikologi, Reminder, dan Edukasi pasien.</p>' +
      '      </div>' +
      '      <input type="search" id="staff-search" class="form-control" style="max-width:250px;padding:7px 12px;font-size:13px;" value="' + esc(searchQuery) + '" placeholder="Cari nama, inisial, ID, faskes..." />' +
      '    </div>' +
      '    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">' + filterBtns + '</div>' +
      '    <div class="table-wrap">' +
      '      <table class="data-table">' +
      '        <thead><tr><th>Ibu Hamil</th><th>Usia &amp; HPL</th><th>Tracker</th><th>Janin</th><th>ANC 10T</th><th>Psikologi</th><th>Obat &amp; Edu</th><th>Status</th><th>Aksi</th></tr></thead>' +
      '        <tbody>' +
      (rowsHtml || '<tr><td colspan="9" style="text-align:center;color:var(--text-muted);padding:24px;">' +
        (allPatients.length ? 'Tidak ada pasien sesuai filter/pencarian.' : 'Belum ada Ibu Hamil yang mendaftar ke aplikasi HiBumil.') +
      '</td></tr>') +
      '        </tbody>' +
      '      </table>' +
      '    </div>' +
      '  </div>' +
      ui.renderHotlineCard({ urgent: false, title: 'Hotline Rujukan ' + global.HiBumilSeed.HOTLINE.name }) +
      '</div>';

    var gotoEduBtn = document.getElementById('staff-goto-edu');
    if (gotoEduBtn) gotoEduBtn.addEventListener('click', function () {
      global.HiBumilApp.navigate('education');
    });

    var exportAllBtn = document.getElementById('staff-export-all');
    if (exportAllBtn) exportAllBtn.addEventListener('click', function () {
      var res = store.exportPatientsToExcel(null);
      if (!res.ok) ui.showToast(res.message);
      else ui.showToast('Berhasil export ' + res.count + ' pasien ke ' + res.filename);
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
        if (!res.ok) ui.showToast(res.message);
        else ui.showToast('Data pasien berhasil diconvert ke ' + res.filename);
      });
    });

    var searchEl = document.getElementById('staff-search');
    if (searchEl) {
      searchEl.addEventListener('input', function (e) {
        searchQuery = e.target.value;
        var pos = e.target.selectionStart;
        render(container);
        var restored = document.getElementById('staff-search');
        if (restored) {
          restored.focus();
          try { restored.setSelectionRange(pos, pos); } catch (err) {}
        }
      });
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.staff = { render: render };
})(window);
