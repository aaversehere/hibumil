/* ==========================================================================
   HiBumil — Modul Psikologi (2 Fitur Utama)
   1. Cek-in Suasana Hati (Mood hari ini, Hal yang ingin dibagikan,
      Apakah kamu ingin dukungan seseorang?)
   2. Skrining Stres Kehamilan Setiap 2 Minggu Sekali (Hasil skor & riwayat)
   ========================================================================== */
(function (global) {
  var MOODS = [
    { name: 'Senang', emoji: '😊' },
    { name: 'Tenang', emoji: '😌' },
    { name: 'Biasa Saja', emoji: '🙂' },
    { name: 'Lelah', emoji: '😮‍💨' },
    { name: 'Cemas', emoji: '😟' },
    { name: 'Sedih', emoji: '😢' }
  ];

  var SUPPORT_TARGETS = ['Suami', 'Keluarga', 'Tenaga Kesehatan', 'Suami & Tenaga Kesehatan'];

  var activeTab = 'checkin'; // 'checkin' | 'screening'
  var selectedMood = 'Tenang';
  var needsSupport = false;
  var supportTarget = 'Suami';

  function evaluateStressScore(score, maxScore) {
    // PSS-10 standard thresholds (0–13 rendah/ringan, 14–26 sedang, 27–40 berat/tinggi)
    var ratio = maxScore ? (score / maxScore) : 0;
    if (score >= 27 || ratio >= 0.675) {
      return {
        category: 'Stres Tinggi',
        badgeTone: 'coral',
        advice: 'Skor menunjukkan tingkat stres tinggi. Sangat disarankan berbagi perasaan dengan suami/keluarga dan berkonsultasi dengan tenaga kesehatan di UPTD Puskesmas KarangSetra.'
      };
    }
    if (score >= 14 || ratio >= 0.35) {
      return {
        category: 'Stres Sedang',
        badgeTone: 'amber',
        advice: 'Ibu mengalami beban stres sedang. Luangkan waktu istirahat, latihan napas dalam, dan ceritakan hal yang membebani kepada orang terdekat.'
      };
    }
    return {
      category: 'Stres Rendah / Ringan',
      badgeTone: 'sage',
      advice: 'Kondisi stres Ibu terpantau rendah dan cukup terkendali. Pertahankan pola istirahat, aktivitas ringan, serta komunikasi hangat bersama pasangan.'
    };
  }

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
    var pLogs = store.getPsychLogs(bumilId);
    var screenings = store.getScreenings(bumilId);
    var scrSched = store.getScreeningScheduleStatus(bumilId);
    var latestPsych = pLogs.length ? pLogs[pLogs.length - 1] : null;
    var latestScr = screenings.length ? screenings[0] : null;

    var supportFlagHtml = '';
    if (latestPsych && latestPsych.needsSupport) {
      supportFlagHtml =
        '<div class="support-flag-banner">' +
        '  <div>' +
        '    <strong>💛 ' + esc(bumil.name) + ' Membutuhkan Dukungan (' + esc(latestPsych.date) + ')</strong>' +
        '    <div style="font-size:13px;">Mood: <strong>' + esc(latestPsych.mood) + '</strong> &bull; Ingin dukungan dari: <strong>' + esc(latestPsych.supportTarget || 'Orang terdekat') + '</strong>' +
        (latestPsych.shareNote ? ' &bull; <em>&ldquo;' + esc(latestPsych.shareNote) + '&rdquo;</em>' : '') +
        '    </div>' +
        '  </div>' +
        '</div>';
    }

    var tabBarHtml =
      '<div class="tab-bar">' +
      '  <button type="button" class="tab-btn ' + (activeTab === 'checkin' ? 'active' : '') + '" data-psy-tab="checkin">1. Cek-in Suasana Hati</button>' +
      '  <button type="button" class="tab-btn ' + (activeTab === 'screening' ? 'active' : '') + '" data-psy-tab="screening">2. Skrining Stres Kehamilan (2 Mingguan)' + (scrSched.isDue && isPasien ? ' • Waktunya!' : '') + '</button>' +
      '</div>';

    var patientFormSection = '';
    if (isPasien) {
      if (activeTab === 'checkin') {
        var moodBtns = MOODS.map(function (m) {
          return (
            '<button type="button" class="mood-btn ' + (selectedMood === m.name ? 'selected' : '') + '" data-mood="' + esc(m.name) + '">' +
            '  <span class="mood-emoji">' + m.emoji + '</span>' +
            '  <span>' + esc(m.name) + '</span>' +
            '</button>'
          );
        }).join('');

        var targetOptions = SUPPORT_TARGETS.map(function (t) {
          return '<button type="button" class="toggle-choice-btn ' + (supportTarget === t ? 'active-amber' : '') + '" data-sup-target="' + esc(t) + '">' + esc(t) + '</button>';
        }).join('');

        patientFormSection =
          '<div class="card">' +
          '  <div class="card-header">' +
          '    <div>' +
          '      <h2 class="card-title">1. Cek-in Suasana Hati Hari Ini</h2>' +
          '      <p class="card-subtitle">Suami &amp; Tenaga Kesehatan dapat membaca cek-in ini agar bisa memberi dukungan yang tepat.</p>' +
          '    </div>' +
          '  </div>' +
          tabBarHtml +
          '  <form id="form-mood-checkin">' +
          '    <div class="form-group">' +
          '      <label class="form-label">Mood hari ini</label>' +
          '      <div class="mood-options">' + moodBtns + '</div>' +
          '    </div>' +
          '    <div class="form-group">' +
          '      <label class="form-label" for="psy-share">Hal yang ingin dibagikan</label>' +
          '      <textarea class="form-control" id="psy-share" placeholder="Ceritakan perasaan, pikiran, atau hal yang sedang dialami Ibu hari ini..." required></textarea>' +
          '    </div>' +
          '    <div class="form-group">' +
          '      <label class="form-label">Apakah kamu ingin dukungan seseorang?</label>' +
          '      <div class="toggle-choice-row">' +
          '        <button type="button" class="toggle-choice-btn ' + (needsSupport ? 'active-amber' : '') + '" data-sup-toggle="yes">Ya, saya ingin dukungan</button>' +
          '        <button type="button" class="toggle-choice-btn ' + (!needsSupport ? 'active' : '') + '" data-sup-toggle="no">Tidak, saya merasa cukup baik</button>' +
          '      </div>' +
          '    </div>' +
          (needsSupport
            ? '<div class="form-group card-cream">' +
              '  <label class="form-label">Dukungan dari siapa yang Ibu harapkan?</label>' +
              '  <div class="toggle-choice-row">' + targetOptions + '</div>' +
              '</div>'
            : '') +
          '    <button type="submit" class="btn btn-primary">Simpan Cek-in Suasana Hati</button>' +
          '  </form>' +
          '</div>';
      } else {
        var questions = global.HiBumilSeed.STRESS_SCREENING_QUESTIONS || [];
        var options = global.HiBumilSeed.STRESS_SCREENING_OPTIONS || [];
        var qHtml = questions.map(function (q, idx) {
          var radios = options.map(function (o, oIdx) {
            return (
              '<label class="chip-check">' +
              '  <input type="radio" name="' + esc(q.id) + '" value="' + o.value + '" ' + (oIdx === 1 ? 'checked' : '') + ' />' +
              '  <span>' + esc(o.label) + '</span>' +
              '</label>'
            );
          }).join('');
          return (
            '<div class="card-cream" style="margin-bottom:10px;">' +
            '  <div style="font-weight:700;font-size:13.8px;margin-bottom:8px;">' + (idx + 1) + '. ' + esc(q.text) + '</div>' +
            '  <div class="chip-group">' + radios + '</div>' +
            '</div>'
          );
        }).join('');

        var schedNote = scrSched.hasEverScreened
          ? (scrSched.isDue
              ? '<div class="alert alert-warn" style="margin-bottom:12px;"><span>Sudah waktunya skrining stres 2 mingguan berikutnya! (Terakhir: ' + esc(scrSched.lastDate) + ')</span></div>'
              : '<div class="alert alert-info" style="margin-bottom:12px;"><span>Skrining terakhir: <strong>' + esc(scrSched.lastDate) + '</strong> &bull; Jadwal skrining 2 minggu berikutnya: <strong>' + esc(scrSched.nextDueDate) + '</strong> (' + scrSched.daysRemaining + ' hari lagi). Ibu tetap dapat mengisi ulang jika diperlukan.</span></div>')
          : '<div class="alert alert-info" style="margin-bottom:12px;"><span>Ibu belum pernah mengisi skrining stres kehamilan. Silakan isi kuesioner perdana di bawah ini (diulang setiap 2 minggu sekali).</span></div>';

        patientFormSection =
          '<div class="card">' +
          '  <div class="card-header">' +
          '    <div>' +
          '      <h2 class="card-title">2. Skrining Stres Kehamilan (Setiap 2 Minggu Sekali)</h2>' +
          '      <p class="card-subtitle">Kuesioner sementara (adaptasi PSS-10, skor 0–40) — siap diganti jika file kuesioner khusus dikirimkan.</p>' +
          '    </div>' +
          '  </div>' +
          tabBarHtml +
          schedNote +
          '  <form id="form-stress-screening">' +
          qHtml +
          '    <button type="submit" class="btn btn-primary btn-lg">Hitung &amp; Simpan Hasil Skor Skrining</button>' +
          '  </form>' +
          '</div>';
      }
    }

    var trendChart = ui.renderLineChart({
      labels: screenings.slice().reverse().map(function (s) { return s.date.slice(5); }),
      yMin: 0,
      yMax: 40,
      series: [{ name: 'Skor Stres (0–40)', color: '#B84A6A', values: screenings.slice().reverse().map(function (s) { return s.score; }) }]
    });

    var screeningRows = screenings.map(function (s) {
      return (
        '<div class="card-cream" style="margin-bottom:8px;">' +
        '  <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:4px;">' +
        '    <strong>' + esc(s.date) + ' &bull; Skor ' + s.score + '/' + s.maxScore + '</strong>' +
        '    <span class="badge badge-' + esc(s.badgeTone) + '">' + esc(s.category) + '</span>' +
        '  </div>' +
        '  <div style="font-size:13px;color:var(--text-secondary);">' + esc(s.advice) + '</div>' +
        '</div>'
      );
    }).join('');

    var checkinRows = pLogs.slice().reverse().map(function (p) {
      return (
        '<tr>' +
        '  <td><strong>' + esc(p.date) + '</strong></td>' +
        '  <td><span class="badge ' + (p.moodScore <= 2 ? 'badge-coral' : 'badge-sage') + '">' + esc(p.mood) + '</span></td>' +
        '  <td>' + esc(p.shareNote || p.note || '-') + '</td>' +
        '  <td>' + (p.needsSupport ? '<span class="badge badge-amber">Ya (' + esc(p.supportTarget || 'Pendamping') + ')</span>' : '<span class="badge badge-cream">Tidak</span>') + '</td>' +
        '</tr>'
      );
    }).join('');

    container.innerHTML =
      '<div class="stack-md">' +
      nurseStrip +
      supportFlagHtml +
      '  <div class="grid-4">' +
      '    <div class="kpi-card"><span class="kpi-label">Mood Terakhir</span><span class="kpi-value">' + (latestPsych ? esc(latestPsych.mood) : 'Belum Ada') + '</span><span class="kpi-note">' + (latestPsych ? esc(latestPsych.date) : 'Menunggu cek-in') + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Permintaan Dukungan</span><span class="kpi-value">' + (latestPsych && latestPsych.needsSupport ? 'Ya' : 'Tidak') + '</span><span class="kpi-note">' + (latestPsych && latestPsych.needsSupport ? esc(latestPsych.supportTarget) : 'Tidak ada permintaan aktif') + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Skor Stres Terakhir</span><span class="kpi-value">' + (latestScr ? (latestScr.score + '/' + latestScr.maxScore) : 'Belum Ada') + '</span><span class="kpi-note">' + (latestScr ? esc(latestScr.category) : 'Belum pernah skrining') + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Jadwal Skrining 2 Mgg</span><span class="kpi-value">' + (scrSched.isDue ? 'Siap Diisi' : scrSched.daysRemaining + ' Hari') + '</span><span class="kpi-note">Target: ' + esc(scrSched.nextDueDate) + '</span></div>' +
      '  </div>' +
      (latestScr && latestScr.badgeTone === 'coral'
        ? ui.renderHotlineCard({
            urgent: true,
            title: 'Skor Stres Tinggi Terdeteksi (' + latestScr.score + '/' + latestScr.maxScore + ')',
            desc: 'Jika Ibu merasa sangat terbebani, cemas berat, atau butuh tempat bicara profesional, hubungi UPTD Puskesmas KarangSetra.'
          })
        : '') +
      patientFormSection +
      '  <div class="grid-2">' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Grafik Tren Skor Stres (2 Mingguan)</h3></div>' + trendChart + '</div>' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Riwayat Hasil Skor Skrining Stres</h3></div>' +
      (screeningRows || '<p style="margin:0;color:var(--text-muted);font-size:13px;">Belum ada hasil skrining stres kehamilan.</p>') +
      '    </div>' +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <h3 class="card-title">Riwayat Cek-in Suasana Hati — ' + esc(bumil.name) + '</h3>' +
      (!isPasien ? '<span class="badge badge-cream">Mode Lihat (Read-Only)</span>' : '') +
      '    </div>' +
      '    <div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Mood</th><th>Hal yang Dibagikan</th><th>Ingin Dukungan?</th></tr></thead><tbody>' +
      (checkinRows || '<tr><td colspan="4" style="color:var(--text-muted);">Belum ada riwayat cek-in suasana hati.</td></tr>') +
      '    </tbody></table></div>' +
      '  </div>' +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    if (isPasien) {
      container.querySelectorAll('[data-psy-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeTab = btn.getAttribute('data-psy-tab');
          render(container);
        });
      });

      function preserveShareNoteAndRender() {
        var el = document.getElementById('psy-share');
        var val = el ? el.value : '';
        render(container);
        var restored = document.getElementById('psy-share');
        if (restored && val) restored.value = val;
      }

      container.querySelectorAll('[data-mood]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          selectedMood = btn.getAttribute('data-mood');
          preserveShareNoteAndRender();
        });
      });

      container.querySelectorAll('[data-sup-toggle]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          needsSupport = btn.getAttribute('data-sup-toggle') === 'yes';
          preserveShareNoteAndRender();
        });
      });

      container.querySelectorAll('[data-sup-target]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          supportTarget = btn.getAttribute('data-sup-target');
          preserveShareNoteAndRender();
        });
      });

      var checkinForm = document.getElementById('form-mood-checkin');
      if (checkinForm) {
        checkinForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var res = store.addPsychLog(bumilId, {
            mood: selectedMood,
            shareNote: document.getElementById('psy-share').value,
            needsSupport: needsSupport,
            supportTarget: supportTarget
          });
          if (res.ok) {
            ui.showToast(needsSupport ? 'Cek-in tersimpan & permintaan dukungan ditampilkan untuk ' + supportTarget + '.' : 'Cek-in suasana hati berhasil disimpan!');
            needsSupport = false;
          }
        });
      }

      var scrForm = document.getElementById('form-stress-screening');
      if (scrForm) {
        scrForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var qs = global.HiBumilSeed.STRESS_SCREENING_QUESTIONS || [];
          var total = 0;
          var maxScore = qs.length * 4;
          var answers = {};
          qs.forEach(function (q) {
            var checked = scrForm.querySelector('input[name="' + q.id + '"]:checked');
            var rawVal = checked ? Number(checked.value) : 0;
            answers[q.id] = rawVal;
            total += q.reverse ? (4 - rawVal) : rawVal;
          });
          var evalRes = evaluateStressScore(total, maxScore);
          store.addScreeningResult(bumilId, {
            type: 'stres_2minggu',
            typeLabel: 'Skrining Stres Kehamilan (2 Mingguan)',
            score: total,
            maxScore: maxScore,
            category: evalRes.category,
            badgeTone: evalRes.badgeTone,
            advice: evalRes.advice,
            answers: answers
          });
          ui.showToast('Skor skrining stres tersimpan: ' + total + '/' + maxScore + ' (' + evalRes.category + ').');
        });
      }
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.psychology = { render: render };
})(window);
