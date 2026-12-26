/* ==========================================================================
   HiBumil — Beranda (Dashboard Utama untuk Ibu Hamil, Suami & Tenaga Kesehatan)
   Menampilkan 4 indikator inti:
   1. Usia kehamilan & HPL
   2. ANC berikutnya
   3. Pengingat minum obat
   4. Skor stres terakhir
   ========================================================================== */
(function (global) {
  function formatCountdown(days) {
    if (days === null || days === undefined) return '-';
    if (days < 0) return 'Terlewat ' + Math.abs(days) + ' hari';
    if (days === 0) return 'Hari ini!';
    if (days === 1) return 'Besok (H-1)';
    return 'H-' + days + ' (' + days + ' hari lagi)';
  }

  function render(container) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;
    var user = store.getCurrentUser();
    if (!user) return;

    // Suami belum tertaut
    if (user.role === 'suami' && !user.linkedBumilId) {
      container.innerHTML =
        '<div class="stack-md">' +
        '  <div class="card-pink">' +
        '    <div class="card-header">' +
        '      <div>' +
        '        <h2 class="card-title">Hubungkan dengan Akun Ibu Hamil</h2>' +
        '        <p class="card-subtitle">Masukkan <strong>Kode Koneksi</strong> dari menu Profil akun istri Anda untuk melihat seluruh perkembangan kehamilannya.</p>' +
        '      </div>' +
        '      <span class="badge badge-amber">Belum Terhubung</span>' +
        '    </div>' +
        '    <form id="form-link-wife" style="max-width:460px;">' +
        '      <div class="form-group">' +
        '        <label class="form-label" for="link-wife-code">Kode Koneksi dari Istri</label>' +
        '        <input class="form-control" id="link-wife-code" type="text" placeholder="Contoh: HB-YU4829" required />' +
        '      </div>' +
        '      <div id="link-wife-err" class="alert alert-danger hidden" style="margin-bottom:12px;"></div>' +
        '      <button type="submit" class="btn btn-primary">Hubungkan Akun</button>' +
        '    </form>' +
        '  </div>' +
        '  <div class="card">' +
        '    <h3 class="card-title" style="margin-bottom:10px;">Menu Tersedia Sebelum Terhubung</h3>' +
        '    <div class="quick-nav-grid">' +
        '      <button type="button" class="quick-nav-card" data-goto-route="education"><span class="quick-nav-title">Edukasi Kehamilan</span><span class="quick-nav-desc">Tonton video &amp; baca artikel</span></button>' +
        '      <button type="button" class="quick-nav-card" data-goto-route="chatbot"><span class="quick-nav-title">Chatbot HiBumil</span><span class="quick-nav-desc">Tanya jawab &amp; hotline</span></button>' +
        '    </div>' +
        '  </div>' +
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
            ui.showToast('Berhasil terhubung dengan ' + res.wife.name + '!');
          }
        });
      }
      container.querySelectorAll('[data-goto-route]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          global.HiBumilApp.navigate(btn.getAttribute('data-goto-route'));
        });
      });
      return;
    }

    var bumilId = store.getEffectiveBumilId();
    var bumil = bumilId ? store.getUserById(bumilId) : null;
    if (!bumil) {
      container.innerHTML =
        '<div class="alert alert-info"><span>Belum ada pasien Ibu Hamil terdaftar. Silakan kembali ke <strong>Panel Petugas</strong>.</span></div>';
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
    var scrSched = store.getScreeningScheduleStatus(bumilId);
    var pLogs = store.getPsychLogs(bumilId);
    var latestPsych = pLogs.length ? pLogs[pLogs.length - 1] : null;
    var latestDanger = store.getLatestDangerLog(bumilId);
    var ancDoneList = store.getCompletedAncVisits(bumilId);
    var fetusLogs = store.getFetusLogs(bumilId);
    var lastFetus = fetusLogs.length ? fetusLogs[fetusLogs.length - 1] : null;
    var eduStats = store.getEducationStats(bumilId);

    // Urgent alert if danger signs recorded
    var dangerBannerHtml = '';
    if (latestDanger && latestDanger.dangerSigns.length) {
      var dangerMap = {};
      global.HiBumilSeed.DANGER_SIGNS.forEach(function (d) { dangerMap[d.key] = d.label; });
      var dNames = latestDanger.dangerSigns.map(function (k) { return dangerMap[k] || k; }).join(', ');
      dangerBannerHtml = ui.renderHotlineCard({
        urgent: true,
        title: 'Tanda Bahaya Terakhir Tercatat (' + latestDanger.date + ')',
        desc: 'Gejala yang dilaporkan ' + bumil.name + ': ' + dNames + '. Segera konsultasikan ke layanan kesehatan.'
      });
    }

    // Support request banner if mother requested support
    var supportBannerHtml = '';
    if (latestPsych && latestPsych.needsSupport) {
      supportBannerHtml =
        '<div class="support-flag-banner">' +
        '  <div>' +
        '    <strong>💛 Permintaan Dukungan Psikologis (' + esc(latestPsych.date) + ')</strong>' +
        '    <div style="font-size:13px;">' + esc(bumil.name) + ' sedang merasa <strong>' + esc(latestPsych.mood) + '</strong> dan menyampaikan ingin dukungan dari <strong>' + esc(latestPsych.supportTarget || 'orang terdekat') + '</strong>.' +
        (latestPsych.shareNote ? ' <em>&ldquo;' + esc(latestPsych.shareNote) + '&rdquo;</em>' : '') +
        '    </div>' +
        '  </div>' +
        '  <button type="button" class="btn btn-soft btn-sm" data-goto-route="psychology">Buka Psikologi</button>' +
        '</div>';
    }

    // Medication Checklist Card
    var medRowsHtml = medSummary.items.length
      ? medSummary.items.map(function (m) {
          var actionEl = isPasien
            ? '<button type="button" class="btn ' + (m.takenToday ? 'btn-soft' : 'btn-primary') + ' btn-sm" data-toggle-med-home="' + esc(m.id) + '">' +
              (m.takenToday ? '✓ Sudah Diminum' : 'Tandai Diminum') +
              '</button>'
            : '<span class="badge ' + (m.takenToday ? 'badge-sage' : 'badge-amber') + '">' + (m.takenToday ? '✓ Sudah Diminum' : 'Belum Diminum') + '</span>';
          return (
            '<div class="med-item ' + (m.takenToday ? 'taken' : '') + '">' +
            '  <div>' +
            '    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '      <span class="med-time-pill">⏰ ' + esc(m.time) + '</span>' +
            '      <strong>' + esc(m.name) + '</strong>' +
            '      <span style="font-size:12px;color:var(--text-secondary);">' + esc(m.dose) + '</span>' +
            '    </div>' +
            (m.note ? '<div style="font-size:12px;color:var(--text-muted);margin-top:2px;">' + esc(m.note) + '</div>' : '') +
            '  </div>' +
            actionEl +
            '</div>'
          );
        }).join('')
      : '<div style="font-size:13px;color:var(--text-muted);">Belum ada jadwal obat ditambahkan.</div>';

    // Charts
    var ancLabels = ancDoneList.map(function (a) { return a.visitCode + ' (' + a.scheduledWeek + 'm)'; });
    var weightChart = ui.renderLineChart({
      labels: ancLabels,
      unit: ' kg',
      series: [{ name: 'Berat Badan ANC (kg)', color: '#D96B8A', values: ancDoneList.map(function (a) { return a.vitals.weightKg; }) }]
    });
    var stressChart = ui.renderLineChart({
      labels: screenings.slice().reverse().map(function (s) { return s.date.slice(5); }),
      yMin: 0,
      yMax: 40,
      series: [{ name: 'Skor Stres (0–40)', color: '#B84A6A', values: screenings.slice().reverse().map(function (s) { return s.score; }) }]
    });

    var roleBanner = user.role === 'suami'
      ? '<div class="alert alert-info"><span><strong>Mode Pantau Suami:</strong> Terhubung dengan istri <strong>' + esc(bumil.name) + '</strong> (' + esc(bumil.initial || '-') + ') &bull; Kode Koneksi: <code>' + esc(bumil.pairingCode) + '</code>. Semua data ditampilkan otomatis (Read-Only).</span></div>'
      : '';

    container.innerHTML =
      '<div class="stack-md">' +
      nurseStrip +
      roleBanner +
      dangerBannerHtml +
      supportBannerHtml +
      '  <div class="card-pink" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">' +
      '    <div>' +
      '      <div style="font-size:11.5px;font-weight:800;color:var(--rose-deep);text-transform:uppercase;letter-spacing:0.05em;">' +
      (isPasien ? 'Halo, ' + esc(bumil.name) + '!' : 'Ringkasan Kehamilan • ' + esc(bumil.name) + ' (' + esc(bumil.initial || '-') + ')') +
      '      </div>' +
      '      <div style="font-size:19px;font-weight:900;margin-top:2px;">Minggu ke-' + weeks + ' &bull; ' + esc(store.getTrimester(weeks)) + '</div>' +
      '      <div style="font-size:13px;color:var(--text-secondary);">HPL: <strong>' + esc(hpl) + '</strong> &bull; Faskes: <strong>' + esc(bumil.healthFacility || global.HiBumilSeed.DEFAULT_FACILITY) + '</strong>' +
      (lastFetus ? ' &bull; Berat Janin terakhir: <strong>' + lastFetus.weightGrams + ' g</strong>' : '') +
      '      </div>' +
      '    </div>' +
      '    <div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      '      <button type="button" class="btn btn-primary btn-sm" data-goto-route="tracker">Tracker Keluhan</button>' +
      '      <button type="button" class="btn btn-outline btn-sm" data-goto-route="chatbot">Tanya Chatbot</button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="grid-4">' +
      '    <div class="kpi-card">' +
      '      <span class="kpi-label">1. Usia Kehamilan</span>' +
      '      <span class="kpi-value">' + weeks + ' Minggu</span>' +
      '      <span class="kpi-note">' + esc(store.getTrimester(weeks)) + ' &bull; HPL: ' + esc(hpl) + '</span>' +
      '    </div>' +
      '    <div class="kpi-card">' +
      '      <span class="kpi-label">2. ANC Berikutnya</span>' +
      '      <span class="kpi-value">' + (nextAnc ? esc(nextAnc.visitCode) : 'Selesai 6/6') + '</span>' +
      '      <span class="kpi-note">' + (nextAnc ? esc(nextAnc.date) + ' • ' + esc(formatCountdown(nextAncDays)) : 'Seluruh K1–K6 terpenuhi') + '</span>' +
      '    </div>' +
      '    <div class="kpi-card">' +
      '      <span class="kpi-label">3. Pengingat Minum Obat</span>' +
      '      <span class="kpi-value">' + medSummary.taken + ' / ' + medSummary.total + '</span>' +
      '      <span class="kpi-note">' + (medSummary.remaining > 0 ? medSummary.remaining + ' obat belum diminum hari ini' : 'Semua obat hari ini sudah diminum ✓') + '</span>' +
      '    </div>' +
      '    <div class="kpi-card">' +
      '      <span class="kpi-label">4. Skor Stres Terakhir</span>' +
      '      <span class="kpi-value">' + (latestScr ? (latestScr.score + '/' + latestScr.maxScore) : 'Belum Ada') + '</span>' +
      '      <span class="kpi-note">' + (latestScr ? esc(latestScr.category) + ' • ' + esc(latestScr.date) : (scrSched.isDue ? 'Jadwal skrining 2 mingguan siap diisi' : '')) + '</span>' +
      '    </div>' +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <div>' +
      '        <h3 class="card-title">Checklist Pengingat Minum Obat Hari Ini</h3>' +
      '        <p class="card-subtitle">' + (isPasien ? 'Centang langsung obat/suplemen yang sudah diminum hari ini.' : 'Status kepatuhan minum obat ibu hari ini (Read-Only).') + '</p>' +
      '      </div>' +
      '      <button type="button" class="btn btn-soft btn-sm" data-goto-route="reminder">Kelola Reminder</button>' +
      '    </div>' +
      medRowsHtml +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header"><h3 class="card-title">Akses Cepat Modul HiBumil</h3></div>' +
      '    <div class="quick-nav-grid">' +
      '      <button type="button" class="quick-nav-card" data-goto-route="tracker"><span class="quick-nav-title">Tracker</span><span class="quick-nav-desc">Keluhan &amp; Hotline</span></button>' +
      '      <button type="button" class="quick-nav-card" data-goto-route="fetus"><span class="quick-nav-title">Janin</span><span class="quick-nav-desc">' + (lastFetus ? lastFetus.weightGrams + ' g terakhir' : 'Catat berat janin') + '</span></button>' +
      '      <button type="button" class="quick-nav-card" data-goto-route="anc"><span class="quick-nav-title">ANC 10T</span><span class="quick-nav-desc">Pemeriksaan T1–T10</span></button>' +
      '      <button type="button" class="quick-nav-card" data-goto-route="psychology"><span class="quick-nav-title">Psikologi</span><span class="quick-nav-desc">' + (latestPsych ? esc(latestPsych.mood) : 'Cek-in &amp; skrining') + '</span></button>' +
      '      <button type="button" class="quick-nav-card" data-goto-route="reminder"><span class="quick-nav-title">Reminder</span><span class="quick-nav-desc">K1–K6 &amp; Obat</span></button>' +
      '      <button type="button" class="quick-nav-card" data-goto-route="education"><span class="quick-nav-title">Edukasi</span><span class="quick-nav-desc">Progres ' + eduStats.pct + '%</span></button>' +
      '      <button type="button" class="quick-nav-card" data-goto-route="chatbot"><span class="quick-nav-title">Chatbot</span><span class="quick-nav-desc">Tanya jawab cepat</span></button>' +
      '      <button type="button" class="quick-nav-card" data-goto-route="profile"><span class="quick-nav-title">Profil</span><span class="quick-nav-desc">HPHT &amp; koneksi</span></button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="grid-2">' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Tren Berat Badan Ibu (ANC 10T)</h3></div>' + weightChart + '</div>' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Tren Skor Stres Kehamilan (2 Mingguan)</h3></div>' + stressChart + '</div>' +
      '  </div>' +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    container.querySelectorAll('[data-goto-route]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        global.HiBumilApp.navigate(btn.getAttribute('data-goto-route'));
      });
    });

    if (isPasien) {
      container.querySelectorAll('[data-toggle-med-home]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var res = store.toggleMedTaken(bumilId, btn.getAttribute('data-toggle-med-home'), store.todayIso());
          if (res.ok) ui.showToast(res.taken ? 'Obat ditandai sudah diminum hari ini!' : 'Status minum obat dibatalkan.');
        });
      });
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.dashboard = { render: render };
})(window);
