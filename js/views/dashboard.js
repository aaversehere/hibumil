/* ==========================================================================
   HiBumil — Dashboard Perkembangan Kehamilan
   • Panel Suami: Melihat perkembangan kehamilan istri (via Kode Koneksi) + Video Edukasi
   • Panel Perawat: Memonitoring seluruh ibu hamil + Convert Data Pasien ke Excel
   ========================================================================== */
(function (global) {
  var nurseSearchQuery = '';

  function renderHusbandVideosCard(bumilId) {
    var store = global.HiBumilStore;
    var esc = store.esc;
    var videos = global.HiBumilSeed.VIDEOS || [];
    if (!videos.length) return '';

    var cardsHtml = videos
      .map(function (v) {
        var doneByWife = bumilId ? store.isEducationItemCompleted(bumilId, 'video', v.id) : false;
        return (
          '<div class="card-cream" style="display:flex;flex-direction:column;justify-content:space-between;gap:8px;">' +
          '  <div>' +
          '    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:8px;">' +
          '      <span class="badge badge-pink">' + esc(v.category) + '</span>' +
          '      <span style="font-size:11.5px;font-weight:700;color:var(--text-muted);">▶ ' + esc(v.duration) + '</span>' +
          '    </div>' +
          '    <div class="video-player-wrap" style="margin-bottom:8px;">' +
          '      <video class="edu-video-element" controls playsinline preload="metadata">' +
          '        <source src="' + esc(v.videoSrc) + '" type="video/mp4" />' +
          '      </video>' +
          '    </div>' +
          '    <div style="font-weight:800;font-size:14.5px;margin-bottom:4px;">' + esc(v.title) + '</div>' +
          '    <p style="margin:0;font-size:13px;color:var(--text-secondary);">' + esc(v.description) + '</p>' +
          '  </div>' +
          (bumilId
            ? '  <div style="margin-top:4px;"><span class="badge ' + (doneByWife ? 'badge-sage' : 'badge-white') + '">' +
              (doneByWife ? '✓ Sudah Ditonton Istri' : 'Belum Ditonton Istri') +
              '</span></div>'
            : '') +
          '</div>'
        );
      })
      .join('');

    return (
      '<div class="card">' +
      '  <div class="card-header">' +
      '    <div>' +
      '      <h3 class="card-title">Video Edukasi Kehamilan &amp; Persiapan Laktasi</h3>' +
      '      <p class="card-subtitle">Tonton panduan edukasi resmi HiBumil bersama pasangan untuk mendampingi masa kehamilan dan menyusui.</p>' +
      '    </div>' +
      '    <button type="button" class="btn btn-soft btn-sm" data-goto-route="education">Buka Ruang Edukasi</button>' +
      '  </div>' +
      '  <div class="grid-2">' + cardsHtml + '</div>' +
      '</div>'
    );
  }

  function bindExclusiveVideoPlay(container) {
    container.querySelectorAll('video.edu-video-element').forEach(function (vidEl) {
      vidEl.addEventListener('play', function () {
        document.querySelectorAll('video.edu-video-element').forEach(function (other) {
          if (other !== vidEl && !other.paused) {
            other.pause();
          }
        });
      });
    });
  }

  function render(container) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;
    var user = store.getCurrentUser();
    if (!user) return;

    // 1. Handling Panel Suami when not yet linked to a wife's pairing code
    if (user.role === 'suami' && !user.linkedBumilId) {
      container.innerHTML =
        '<div class="stack-md">' +
        '  <div class="card-pink">' +
        '    <div class="card-header">' +
        '      <div>' +
        '        <h2 class="card-title">Hubungkan dengan Akun Istri</h2>' +
        '        <p class="card-subtitle">Masukkan <strong>Kode Koneksi</strong> yang terdapat pada Panel Pasien milik istri Anda untuk mulai melihat perkembangan kehamilannya.</p>' +
        '      </div>' +
        '      <span class="badge badge-amber">Belum Terhubung</span>' +
        '    </div>' +
        '    <form id="form-link-wife" style="max-width:460px;">' +
        '      <div class="form-group">' +
        '        <label class="form-label" for="link-wife-code">Kode Koneksi dari Istri</label>' +
        '        <input class="form-control" id="link-wife-code" type="text" placeholder="Contoh: HB-YU4829" required />' +
        '      </div>' +
        '      <div id="link-wife-err" class="alert alert-danger hidden" style="margin-bottom:12px;"></div>' +
        '      <button type="submit" class="btn btn-primary">Hubungkan &amp; Lihat Perkembangan Istri</button>' +
        '    </form>' +
        '  </div>' +
        renderHusbandVideosCard(null) +
        '</div>';

      var linkForm = document.getElementById('form-link-wife');
      if (linkForm) {
        linkForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var codeVal = document.getElementById('link-wife-code').value;
          var res = store.linkSuamiToWife(codeVal);
          if (!res.ok) {
            var errEl = document.getElementById('link-wife-err');
            if (errEl) {
              errEl.textContent = res.message;
              errEl.classList.remove('hidden');
            }
          } else {
            ui.showToast('Berhasil terhubung dengan ' + res.wife.name + '!');
          }
        });
      }

      bindExclusiveVideoPlay(container);
      container.querySelectorAll('[data-goto-route]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          global.HiBumilApp.navigate(btn.getAttribute('data-goto-route'));
        });
      });
      return;
    }

    // 2. Handling Panel Perawat when zero patients have signed up yet
    if (user.role === 'perawat') {
      var allBumils = store.getUsersByRole('bumil');
      if (!allBumils.length) {
        container.innerHTML =
          '<div class="stack-md">' +
          '  <div class="card">' +
          '    <div class="card-header">' +
          '      <div>' +
          '        <h2 class="card-title">Monitoring Perkembangan Ibu Hamil</h2>' +
          '        <p class="card-subtitle">Panel Perawat siap memonitoring data Psikologis, ANC, dan Edukasi pasien secara real-time.</p>' +
          '      </div>' +
          '      <span class="badge badge-sage">0 Pasien Terdaftar</span>' +
          '    </div>' +
          '    <div class="card-cream" style="text-align:center;padding:28px 18px;">' +
          '      <div style="font-weight:800;font-size:16px;margin-bottom:6px;">Belum Ada Pasien Ibu Hamil Terdaftar</div>' +
          '      <p style="margin:0;color:var(--text-secondary);font-size:13.5px;">Data pasien akan otomatis muncul di tabel monitoring dan dapat diconvert ke Excel segera setelah pasien melakukan Sign Up dan mengisi perkembangannya.</p>' +
          '    </div>' +
          '  </div>' +
          '</div>';
        return;
      }
    }

    var bumilId = store.getEffectiveBumilId();
    var bumil = bumilId ? store.getUserById(bumilId) : null;
    if (!bumil) {
      container.innerHTML = '<div class="alert alert-warn">Data pasien Ibu Hamil tidak ditemukan.</div>';
      return;
    }

    // Build Nurse Overview Table + Excel Export Header (Strictly ONLY for 'perawat')
    var nurseOverviewHtml = '';
    if (user.role === 'perawat') {
      var allPatients = store.getUsersByRole('bumil');
      var attentionCount = allPatients.filter(function (b) {
        var lv = store.getPatientPriority(b.id).level;
        return lv === 'high' || lv === 'medium';
      }).length;
      var totalAncDoneAll = 0;
      var sumEduPct = 0;
      allPatients.forEach(function (b) {
        totalAncDoneAll += store.getAncVisits(b.id).filter(function (a) { return a.status === 'Selesai'; }).length;
        sumEduPct += store.getEducationStats(b.id).pct;
      });
      var avgEduPct = allPatients.length ? Math.round(sumEduPct / allPatients.length) : 0;

      var qLower = (nurseSearchQuery || '').trim().toLowerCase();
      var filteredPatients = qLower
        ? allPatients.filter(function (b) {
            return (
              b.name.toLowerCase().indexOf(qLower) >= 0 ||
              b.id.toLowerCase().indexOf(qLower) >= 0 ||
              (b.username || '').toLowerCase().indexOf(qLower) >= 0
            );
          })
        : allPatients;

      var tableRows = filteredPatients
        .map(function (b) {
          var bWeeks = store.calculateGestationalWeeks(b.hpht);
          var bHpl = store.calculateHpl(b.hpht);
          var bAncAll = store.getAncVisits(b.id);
          var bAncDone = bAncAll.filter(function (a) { return a.status === 'Selesai'; }).length;
          var bAncVitals = store.getCompletedAncVisits(b.id);
          var lastV = bAncVitals.length ? bAncVitals[bAncVitals.length - 1].vitals : null;
          var bPsych = store.getPsychLogs(b.id);
          var lastP = bPsych.length ? bPsych[bPsych.length - 1] : null;
          var bEdu = store.getEducationStats(b.id);
          var bPrio = store.getPatientPriority(b.id);
          var isSelected = b.id === bumilId;

          return (
            '<tr style="' + (isSelected ? 'background:var(--pink-mist);' : '') + '">' +
            '  <td><strong>' + esc(b.name) + '</strong><br><span class="user-id">' + esc(b.id) + '</span></td>' +
            '  <td><strong>' + bWeeks + ' mgg</strong> (' + esc(store.getTrimester(bWeeks)) + ')<br><span style="font-size:12px;color:var(--text-muted);">HPL: ' + esc(bHpl) + '</span></td>' +
            '  <td><strong>' + bAncDone + '/6 Kunjungan</strong><br><span style="font-size:12px;color:var(--text-secondary);">' +
            (lastV && (lastV.weightKg || lastV.bpSys)
              ? 'BB: ' + (lastV.weightKg || '-') + ' kg &bull; TD: ' + (lastV.bpSys || '-') + '/' + (lastV.bpDia || '-')
              : 'Belum ada vital ANC') +
            '</span></td>' +
            '  <td>' + (lastP ? '<strong>' + esc(lastP.mood) + '</strong><br><span style="font-size:12px;color:var(--text-secondary);">Stres ' + lastP.stressLevel + '/5</span>' : '<span style="color:var(--text-muted);">Belum diisi</span>') + '</td>' +
            '  <td><strong>' + bEdu.pct + '% Materi</strong><br><span style="font-size:12px;color:var(--text-secondary);">' +
            (bEdu.latestQuiz ? 'Kuis: ' + bEdu.latestQuiz.score + '/' + bEdu.latestQuiz.total : 'Belum kuis') +
            '</span></td>' +
            '  <td><span class="badge badge-' + bPrio.badge + '">' + esc(bPrio.label) + '</span></td>' +
            '  <td>' +
            '    <div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '      <button type="button" class="btn ' + (isSelected ? 'btn-primary' : 'btn-outline') + ' btn-sm" data-select-patient="' + esc(b.id) + '">' + (isSelected ? 'Sedang Dipantau' : 'Pantau Ibu') + '</button>' +
            '      <button type="button" class="btn btn-excel btn-sm" data-export-excel-single="' + esc(b.id) + '" title="Convert data ' + esc(b.name) + ' ke Excel">Excel</button>' +
            '    </div>' +
            '  </td>' +
            '</tr>'
          );
        })
        .join('');

      nurseOverviewHtml =
        '<div class="grid-4">' +
        '  <div class="kpi-card"><span class="kpi-label">Total Ibu Hamil</span><span class="kpi-value">' + allPatients.length + ' Pasien</span><span class="kpi-note">Terdaftar di HiBumil</span></div>' +
        '  <div class="kpi-card"><span class="kpi-label">Perlu Pemantauan</span><span class="kpi-value">' + attentionCount + ' Ibu</span><span class="kpi-note">Indikator ANC / Psikologis</span></div>' +
        '  <div class="kpi-card"><span class="kpi-label">Total ANC Tercatat</span><span class="kpi-value">' + totalAncDoneAll + ' Kunjungan</span><span class="kpi-note">Akumulasi seluruh pasien</span></div>' +
        '  <div class="kpi-card"><span class="kpi-label">Rata-Rata Edukasi</span><span class="kpi-value">' + avgEduPct + '%</span><span class="kpi-note">Penyelesaian materi ibu</span></div>' +
        '</div>' +
        '<div class="card">' +
        '  <div class="card-header">' +
        '    <div>' +
        '      <h2 class="card-title">Daftar Monitoring Perkembangan Seluruh Ibu Hamil</h2>' +
        '      <p class="card-subtitle">Panel Perawat bersifat Read-Only Monitoring &amp; mendukung konversi data pasien menjadi laporan Excel (<code>.xls</code>).</p>' +
        '    </div>' +
        '    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
        '      <input type="search" id="nurse-patient-search" class="form-control" style="max-width:220px;padding:7px 12px;font-size:13px;" value="' + esc(nurseSearchQuery) + '" placeholder="Cari nama / ID pasien..." />' +
        '      <button type="button" class="btn btn-excel btn-sm" data-export-excel-all="1">Convert Semua Pasien ke Excel (.xls)</button>' +
        '    </div>' +
        '  </div>' +
        '  <div class="table-wrap">' +
        '    <table class="data-table">' +
        '      <thead><tr><th>Pasien</th><th>Usia Hamil &amp; HPL</th><th>Perkembangan ANC</th><th>Kondisi Psikologis</th><th>Progres Edukasi</th><th>Status Monitoring</th><th>Aksi Perawat</th></tr></thead>' +
        '      <tbody>' + (tableRows || '<tr><td colspan="7" style="color:var(--text-muted);">Tidak ada pasien yang cocok dengan pencarian.</td></tr>') + '</tbody>' +
        '    </table>' +
        '  </div>' +
        '</div>';
    }

    // Selected Mother's Detailed Read-Only Summary (Shared structure for Husband & Nurse)
    var weeks = store.calculateGestationalWeeks(bumil.hpht);
    var hpl = store.calculateHpl(bumil.hpht);
    var ancAll = store.getAncVisits(bumilId);
    var ancDoneCount = ancAll.filter(function (a) { return a.status === 'Selesai'; }).length;
    var ancCompleted = store.getCompletedAncVisits(bumilId);
    var latestAnc = ancCompleted.length ? ancCompleted[ancCompleted.length - 1] : null;
    var pLogs = store.getPsychLogs(bumilId);
    var latestP = pLogs.length ? pLogs[pLogs.length - 1] : null;
    var eduStats = store.getEducationStats(bumilId);
    var priority = store.getPatientPriority(bumilId);

    var roleContextBanner = user.role === 'suami'
      ? '<div class="alert alert-info">' +
        '  <div><strong>Mode Pantau Suami:</strong> Anda terhubung dengan istri Anda, <strong>' + esc(bumil.name) + '</strong> (Kode Koneksi: <code>' + esc(bumil.pairingCode) + '</code>). Halaman ini menampilkan seluruh perkembangan kehamilan yang diisi oleh istri Anda secara otomatis.</div>' +
        '</div>'
      : '';

    var husbandVideoSectionHtml = user.role === 'suami' ? renderHusbandVideosCard(bumilId) : '';

    var ancLabels = ancCompleted.map(function (a) { return a.visitCode + ' (' + a.scheduledWeek + 'm)'; });
    var weightChart = ui.renderLineChart({
      labels: ancLabels,
      unit: ' kg',
      series: [{ name: 'Berat Badan ANC (kg)', color: '#D96B8A', values: ancCompleted.map(function (a) { return a.vitals.weightKg; }) }]
    });
    var bpChart = ui.renderLineChart({
      labels: ancLabels,
      yMin: 55,
      yMax: 160,
      series: [
        { name: 'TD Sistolik (mmHg)', color: '#B84A6A', values: ancCompleted.map(function (a) { return a.vitals.bpSys; }) },
        { name: 'TD Diastolik (mmHg)', color: '#6E9A84', values: ancCompleted.map(function (a) { return a.vitals.bpDia; }) }
      ]
    });
    var psychChart = ui.renderLineChart({
      labels: pLogs.map(function (p) { return p.date.slice(5); }),
      yMin: 1,
      yMax: 5,
      series: [
        { name: 'Skor Mood (1-5)', color: '#2D8A5B', values: pLogs.map(function (p) { return p.moodScore; }) },
        { name: 'Tingkat Stres (1-5)', color: '#D96B8A', values: pLogs.map(function (p) { return p.stressLevel; }) }
      ]
    });

    var recentAncRows = ancAll
      .filter(function (a) { return a.status === 'Selesai'; })
      .slice()
      .reverse()
      .slice(0, 4)
      .map(function (a) {
        var vt = a.vitals || {};
        return (
          '<tr>' +
          '  <td><span class="badge badge-pink">' + esc(a.visitCode) + '</span><br><span style="font-size:12px;color:var(--text-muted);">' + esc(a.date) + '</span></td>' +
          '  <td><strong>' + a.scheduledWeek + ' mgg</strong><br>BB: ' + (vt.weightKg || '-') + ' kg &bull; TD: ' + (vt.bpSys || '-') + '/' + (vt.bpDia || '-') + ' mmHg<br>' +
          '    <span style="font-size:12px;color:var(--text-muted);">TFU: ' + (vt.tfuCm || '-') + ' cm &bull; DJJ: ' + (vt.djjBpm || '-') + ' bpm &bull; Hb: ' + (vt.hb || '-') + ' g/dL</span></td>' +
          '  <td>' + esc(a.complaints || '-') + '<div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">' + esc(a.note || '') + '</div></td>' +
          '</tr>'
        );
      })
      .join('');

    var recentPsychRows = pLogs
      .slice()
      .reverse()
      .slice(0, 4)
      .map(function (p) {
        return (
          '<tr>' +
          '  <td>' + esc(p.date) + '</td>' +
          '  <td><span class="badge ' + (p.moodScore <= 2 ? 'badge-coral' : 'badge-sage') + '">' + esc(p.mood) + '</span></td>' +
          '  <td>Stres: <strong>' + p.stressLevel + '/5</strong> &bull; Tidur: ' + p.sleepQuality + '/5</td>' +
          '  <td>' + esc(p.note || '-') + '</td>' +
          '</tr>'
        );
      })
      .join('');

    var statusAlertCls = priority.level === 'high' ? 'alert-danger' : priority.level === 'medium' ? 'alert-warn' : priority.level === 'low' ? 'alert-success' : 'alert-info';

    container.innerHTML =
      '<div class="stack-md">' +
      roleContextBanner +
      nurseOverviewHtml +
      '  <div class="alert ' + statusAlertCls + '">' +
      '    <div style="display:flex;justify-content:space-between;align-items:center;width:100%;flex-wrap:wrap;gap:10px;">' +
      '      <div>' +
      '        <strong>Ringkasan Perkembangan Ibu: ' + esc(bumil.name) + ' (' + esc(bumil.id) + ') &mdash; ' + esc(priority.label) + '</strong>' +
      '        <div style="font-size:12.5px;margin-top:2px;">' + priority.reasons.map(esc).join(' &bull; ') + '</div>' +
      '      </div>' +
      (user.role === 'perawat'
        ? '<button type="button" class="btn btn-excel btn-sm" data-export-excel-single="' + esc(bumil.id) + '">Convert Data ' + esc(bumil.name) + ' ke Excel (.xls)</button>'
        : '') +
      '    </div>' +
      '  </div>' +
      '  <div class="grid-4">' +
      '    <div class="kpi-card"><span class="kpi-label">Usia Kehamilan</span><span class="kpi-value">' + weeks + ' Minggu</span><span class="kpi-note">' + esc(store.getTrimester(weeks)) + ' &bull; HPL: ' + esc(hpl) + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Pemeriksaan ANC</span><span class="kpi-value">' + ancDoneCount + ' / 6</span><span class="kpi-note">' +
      (latestAnc && latestAnc.vitals ? 'BB: ' + (latestAnc.vitals.weightKg || '-') + ' kg &bull; TD: ' + (latestAnc.vitals.bpSys || '-') + '/' + (latestAnc.vitals.bpDia || '-') : 'Belum ada pemeriksaan selesai') +
      '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Kondisi Psikologis</span><span class="kpi-value">' + (latestP ? esc(latestP.mood) : 'Belum Diisi') + '</span><span class="kpi-note">' +
      (latestP ? 'Stres: ' + latestP.stressLevel + '/5 &bull; Tidur: ' + latestP.sleepQuality + '/5' : 'Menunggu isian ibu') +
      '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Progres Edukasi</span><span class="kpi-value">' + eduStats.pct + '%</span><span class="kpi-note">' + eduStats.doneVideos + '/' + eduStats.totalVideos + ' video &bull; ' + eduStats.doneArticles + '/' + eduStats.totalArticles + ' artikel</span></div>' +
      '  </div>' +
      husbandVideoSectionHtml +
      '  <div class="grid-2">' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Tren Berat Badan Kehamilan (ANC)</h3></div>' + weightChart + '</div>' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Tren Tekanan Darah (ANC)</h3></div>' + bpChart + '</div>' +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header"><h3 class="card-title">Tren Psikologis &amp; Tingkat Stres Ibu</h3></div>' +
      psychChart +
      '  </div>' +
      '  <div class="grid-2">' +
      '    <div class="card">' +
      '      <div class="card-header">' +
      '        <h3 class="card-title">Pemeriksaan ANC Selesai Terbaru</h3>' +
      '        <button type="button" class="btn btn-soft btn-sm" data-goto-route="anc">Lihat Semua ANC</button>' +
      '      </div>' +
      '      <div class="table-wrap"><table class="data-table"><thead><tr><th>Kunjungan</th><th>Tanda Vital</th><th>Keluhan &amp; Catatan</th></tr></thead><tbody>' +
      (recentAncRows || '<tr><td colspan="3" style="color:var(--text-muted);">Belum ada kunjungan ANC yang diselesaikan oleh ibu.</td></tr>') +
      '      </tbody></table></div>' +
      '    </div>' +
      '    <div class="card">' +
      '      <div class="card-header">' +
      '        <h3 class="card-title">Catatan Psikologis Ibu Terbaru</h3>' +
      '        <button type="button" class="btn btn-soft btn-sm" data-goto-route="psychology">Lihat Semua Psikologis</button>' +
      '      </div>' +
      '      <div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Mood</th><th>Indikator</th><th>Catatan</th></tr></thead><tbody>' +
      (recentPsychRows || '<tr><td colspan="4" style="color:var(--text-muted);">Belum ada catatan psikologis yang diisi oleh ibu.</td></tr>') +
      '      </tbody></table></div>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    ui.bindPatientSelectorStrip(container);
    bindExclusiveVideoPlay(container);

    var searchInput = document.getElementById('nurse-patient-search');
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        nurseSearchQuery = e.target.value;
        var pos = e.target.selectionStart;
        render(container);
        var restored = document.getElementById('nurse-patient-search');
        if (restored) {
          restored.focus();
          try { restored.setSelectionRange(pos, pos); } catch (err) {}
        }
      });
    }

    container.querySelectorAll('[data-goto-route]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        global.HiBumilApp.navigate(btn.getAttribute('data-goto-route'));
      });
    });
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.dashboard = { render: render };
})(window);
