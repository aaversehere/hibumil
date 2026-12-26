/* ==========================================================================
   HiBumil — Psikologi (1. Cek-in Suasana Hati, 2. Skrining Stres 2 Mingguan)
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

  var SUPPORT_TARGETS = ['Suami', 'Keluarga', 'Tenaga Kesehatan'];
  var activeTab = 'checkin';
  var selectedMood = 'Tenang';
  var needsSupport = false;
  var supportTarget = 'Suami';

  function evaluateStressScore(score, maxScore) {
    var ratio = maxScore ? (score / maxScore) : 0;
    if (score >= 27 || ratio >= 0.675) {
      return {
        category: 'Stres Tinggi',
        badgeTone: 'coral',
        advice: 'Disarankan berbagi dengan orang terdekat dan berkonsultasi dengan tenaga kesehatan.'
      };
    }
    if (score >= 14 || ratio >= 0.35) {
      return {
        category: 'Stres Sedang',
        badgeTone: 'amber',
        advice: 'Luangkan waktu istirahat, latihan napas dalam, dan komunikasikan hal yang membebani.'
      };
    }
    return {
      category: 'Stres Rendah',
      badgeTone: 'sage',
      advice: 'Kondisi stres terkendali. Pertahankan pola istirahat dan komunikasi hangat.'
    };
  }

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
    var pLogs = store.getPsychLogs(bumilId);
    var screenings = store.getScreenings(bumilId);
    var scrSched = store.getScreeningScheduleStatus(bumilId);
    var latestPsych = pLogs.length ? pLogs[pLogs.length - 1] : null;
    var latestScr = screenings.length ? screenings[0] : null;

    var supportFlagHtml = latestPsych && latestPsych.needsSupport
      ? '<div class="support-flag-banner"><div><strong>Butuh Dukungan:</strong> ' + esc(bumil.name) + ' merasa ' + esc(latestPsych.mood) + ' dan ingin dukungan dari <strong>' + esc(latestPsych.supportTarget || 'pendamping') + '</strong>.</div></div>'
      : '';

    var tabBarHtml =
      '<div class="tab-bar">' +
      '  <button type="button" class="tab-btn ' + (activeTab === 'checkin' ? 'active' : '') + '" data-psy-tab="checkin">Cek-in Suasana Hati</button>' +
      '  <button type="button" class="tab-btn ' + (activeTab === 'screening' ? 'active' : '') + '" data-psy-tab="screening">Skrining Stres (2 Mingguan)</button>' +
      '</div>';

    var patientFormSection = '';
    if (isPasien) {
      if (activeTab === 'checkin') {
        var moodBtns = MOODS.map(function (m) {
          return '<button type="button" class="mood-btn ' + (selectedMood === m.name ? 'selected' : '') + '" data-mood="' + esc(m.name) + '"><span class="mood-emoji">' + m.emoji + '</span><span>' + esc(m.name) + '</span></button>';
        }).join('');
        var targetBtns = SUPPORT_TARGETS.map(function (t) {
          return '<button type="button" class="toggle-choice-btn ' + (supportTarget === t ? 'active-amber' : '') + '" data-sup-target="' + esc(t) + '">' + esc(t) + '</button>';
        }).join('');

        patientFormSection =
          '<div class="card">' +
          tabBarHtml +
          '  <form id="form-mood-checkin">' +
          '    <div class="form-group"><label class="form-label">Mood hari ini</label><div class="mood-options">' + moodBtns + '</div></div>' +
          '    <div class="form-group"><label class="form-label" for="psy-share">Hal yang ingin dibagikan</label><textarea class="form-control" id="psy-share" placeholder="Ceritakan perasaan hari ini..." required></textarea></div>' +
          '    <div class="form-group"><label class="form-label">Apakah kamu ingin dukungan seseorang?</label>' +
          '      <div class="toggle-choice-row">' +
          '        <button type="button" class="toggle-choice-btn ' + (needsSupport ? 'active-amber' : '') + '" data-sup-toggle="yes">Ya</button>' +
          '        <button type="button" class="toggle-choice-btn ' + (!needsSupport ? 'active' : '') + '" data-sup-toggle="no">Tidak</button>' +
          '      </div>' +
          '    </div>' +
          (needsSupport ? '<div class="form-group"><label class="form-label">Dari siapa?</label><div class="toggle-choice-row">' + targetBtns + '</div></div>' : '') +
          '    <button type="submit" class="btn btn-primary">Simpan Cek-in</button>' +
          '  </form>' +
          '</div>';
      } else {
        var qs = global.HiBumilSeed.STRESS_SCREENING_QUESTIONS || [];
        var opts = global.HiBumilSeed.STRESS_SCREENING_OPTIONS || [];
        var qHtml = qs.map(function (q, idx) {
          var radios = opts.map(function (o, oIdx) {
            return '<label class="chip-check"><input type="radio" name="' + esc(q.id) + '" value="' + o.value + '" ' + (oIdx === 1 ? 'checked' : '') + ' /><span>' + esc(o.label) + '</span></label>';
          }).join('');
          return '<div class="card-subtle" style="margin-bottom:8px;"><div style="font-weight:600;font-size:13.2px;margin-bottom:8px;">' + (idx + 1) + '. ' + esc(q.text) + '</div><div class="chip-group">' + radios + '</div></div>';
        }).join('');

        var schedMsg = scrSched.hasEverScreened
          ? (scrSched.isDue ? 'Jadwal skrining 2 minggu berikutnya sudah tiba.' : 'Terakhir ' + scrSched.lastDate + ' • berikutnya ' + scrSched.nextDueDate + ' (' + scrSched.daysRemaining + ' hari lagi).')
          : 'Skrining dilakukan setiap 2 minggu sekali.';

        patientFormSection =
          '<div class="card">' +
          tabBarHtml +
          '  <div class="alert ' + (scrSched.isDue ? 'alert-warn' : 'alert-info') + '" style="margin-bottom:12px;">' + esc(schedMsg) + '</div>' +
          '  <form id="form-stress-screening">' + qHtml +
          '    <button type="submit" class="btn btn-primary btn-lg" style="margin-top:6px;">Simpan Hasil Skrining</button>' +
          '  </form>' +
          '</div>';
      }
    }

    var trendChart = ui.renderLineChart({
      labels: screenings.slice().reverse().map(function (s) { return s.date.slice(5); }),
      yMin: 0, yMax: 40,
      series: [{ name: 'Skor Stres', color: '#B84A6A', values: screenings.slice().reverse().map(function (s) { return s.score; }) }]
    });

    var screeningRows = screenings.map(function (s) {
      return (
        '<div class="card-subtle" style="margin-bottom:8px;">' +
        '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px;">' +
        '    <strong>' + esc(s.date) + ' &bull; ' + s.score + '/' + s.maxScore + '</strong>' +
        '    <span class="badge badge-' + esc(s.badgeTone) + '">' + esc(s.category) + '</span>' +
        '  </div>' +
        '  <div style="font-size:12.5px;color:var(--text-secondary);">' + esc(s.advice) + '</div>' +
        '</div>'
      );
    }).join('');

    var checkinRows = pLogs.slice().reverse().map(function (p) {
      return (
        '<tr>' +
        '  <td style="white-space:nowrap;"><strong>' + esc(p.date) + '</strong></td>' +
        '  <td><span class="badge ' + (p.moodScore <= 2 ? 'badge-coral' : 'badge-sage') + '">' + esc(p.mood) + '</span></td>' +
        '  <td>' + esc(p.shareNote || p.note || '-') + '</td>' +
        '  <td>' + (p.needsSupport ? '<span class="badge badge-amber">' + esc(p.supportTarget || 'Ya') + '</span>' : '<span style="color:var(--text-muted);">-</span>') + '</td>' +
        '</tr>'
      );
    }).join('');

    container.innerHTML =
      '<div class="stack-md">' +
      nurseStrip +
      supportFlagHtml +
      '  <div class="grid-4">' +
      '    <div class="kpi-card"><span class="kpi-label">Mood Terakhir</span><span class="kpi-value">' + (latestPsych ? esc(latestPsych.mood) : '-') + '</span><span class="kpi-note">' + (latestPsych ? esc(latestPsych.date.slice(5)) : 'Belum cek-in') + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Dukungan</span><span class="kpi-value">' + (latestPsych && latestPsych.needsSupport ? 'Ya' : 'Tidak') + '</span><span class="kpi-note">' + (latestPsych && latestPsych.needsSupport ? esc(latestPsych.supportTarget) : '-') + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Skor Stres</span><span class="kpi-value accent">' + (latestScr ? latestScr.score + '/40' : '-') + '</span><span class="kpi-note">' + (latestScr ? esc(latestScr.category) : 'Belum skrining') + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Jadwal 2 Mgg</span><span class="kpi-value">' + (scrSched.isDue ? 'Siap' : scrSched.daysRemaining + ' hr') + '</span><span class="kpi-note">' + esc(scrSched.nextDueDate.slice(5)) + '</span></div>' +
      '  </div>' +
      (latestScr && latestScr.badgeTone === 'coral'
        ? ui.renderHotlineCard({ urgent: true, title: 'Skor Stres Tinggi (' + latestScr.score + '/40)' })
        : '') +
      patientFormSection +
      '  <div class="grid-2">' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Tren Skor Stres</h3></div>' + trendChart + '</div>' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Riwayat Skrining</h3></div>' +
      (screeningRows || '<p style="margin:0;color:var(--text-muted);font-size:13px;">Belum ada hasil skrining.</p>') +
      '    </div>' +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header"><h3 class="card-title">Riwayat Cek-in Suasana Hati</h3></div>' +
      '    <div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Mood</th><th>Hal Dibagikan</th><th>Dukungan</th></tr></thead><tbody>' +
      (checkinRows || '<tr><td colspan="4" style="color:var(--text-muted);">Belum ada riwayat cek-in.</td></tr>') +
      '    </tbody></table></div>' +
      '  </div>' +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    if (isPasien) {
      container.querySelectorAll('[data-psy-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () { activeTab = btn.getAttribute('data-psy-tab'); render(container); });
      });

      function rerenderKeepNote() {
        var el = document.getElementById('psy-share');
        var val = el ? el.value : '';
        render(container);
        var restored = document.getElementById('psy-share');
        if (restored && val) restored.value = val;
      }

      container.querySelectorAll('[data-mood]').forEach(function (btn) {
        btn.addEventListener('click', function () { selectedMood = btn.getAttribute('data-mood'); rerenderKeepNote(); });
      });
      container.querySelectorAll('[data-sup-toggle]').forEach(function (btn) {
        btn.addEventListener('click', function () { needsSupport = btn.getAttribute('data-sup-toggle') === 'yes'; rerenderKeepNote(); });
      });
      container.querySelectorAll('[data-sup-target]').forEach(function (btn) {
        btn.addEventListener('click', function () { supportTarget = btn.getAttribute('data-sup-target'); rerenderKeepNote(); });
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
          if (res.ok) { ui.showToast('Cek-in tersimpan.'); needsSupport = false; }
        });
      }

      var scrForm = document.getElementById('form-stress-screening');
      if (scrForm) {
        scrForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var qsList = global.HiBumilSeed.STRESS_SCREENING_QUESTIONS || [];
          var total = 0;
          var maxScore = qsList.length * 4;
          var answers = {};
          qsList.forEach(function (q) {
            var checked = scrForm.querySelector('input[name="' + q.id + '"]:checked');
            var raw = checked ? Number(checked.value) : 0;
            answers[q.id] = raw;
            total += q.reverse ? (4 - raw) : raw;
          });
          var ev = evaluateStressScore(total, maxScore);
          store.addScreeningResult(bumilId, {
            type: 'stres_2minggu', typeLabel: 'Skrining Stres Kehamilan',
            score: total, maxScore: maxScore, category: ev.category,
            badgeTone: ev.badgeTone, advice: ev.advice, answers: answers
          });
          ui.showToast('Skor tersimpan: ' + total + '/' + maxScore + ' (' + ev.category + ').');
        });
      }
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.psychology = { render: render };
})(window);
