/* ==========================================================================
   HiBumil — Modul Psikologis Ibu
   • Panel Pasien ('bumil'): Mengisi Jurnal Mood Harian & Skrining Psikologis
   • Panel Suami & Perawat: Read-Only melihat perkembangan psikologis ibu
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

  var PSYCH_SCREENING_QUESTIONS = [
    { id: 'pp1', text: 'Dalam 7 hari terakhir, seberapa sering Anda mampu menikmati aktivitas harian atau merasa gembira?', opts: [{ label: 'Sering / Sebagian besar waktu', pts: 0 }, { label: 'Kadang-kadang', pts: 1 }, { label: 'Jarang sekali', pts: 3 }] },
    { id: 'pp2', text: 'Seberapa sering Anda merasa cemas, khawatir berlebihan, atau gelisah selama kehamilan ini?', opts: [{ label: 'Jarang / Tidak pernah', pts: 0 }, { label: 'Kadang-kadang', pts: 2 }, { label: 'Sering', pts: 3 }] },
    { id: 'pp3', text: 'Seberapa sering Anda merasa kewalahan, mudah menangis, atau terbebani oleh kondisi saat ini?', opts: [{ label: 'Tidak pernah / Jarang', pts: 0 }, { label: 'Beberapa kali', pts: 2 }, { label: 'Hampir setiap hari', pts: 3 }] },
    { id: 'pp4', text: 'Bagaimana kualitas tidur malam Anda akibat pikiran yang gelisah atau suasana hati menurun?', opts: [{ label: 'Cukup nyenyak', pts: 0 }, { label: 'Kadang sulit tidur', pts: 1 }, { label: 'Sering terjaga / sangat terganggu', pts: 3 }] },
    { id: 'pp5', text: 'Apakah Anda merasa mendapatkan dukungan emosional yang cukup dari suami atau keluarga?', opts: [{ label: 'Sangat cukup', pts: 0 }, { label: 'Cukup', pts: 1 }, { label: 'Kurang terasa', pts: 3 }] },
    { id: 'pp6', text: 'Seberapa bersemangat Anda menyambut hari esok dan persiapan persalinan?', opts: [{ label: 'Bersemangat / Optimis', pts: 0 }, { label: 'Biasa saja / Ragu', pts: 1 }, { label: 'Merasa takut / Tidak berdaya', pts: 3 }] }
  ];

  var activeInputTab = 'mood'; // 'mood' | 'screening'
  var selectedMood = 'Tenang';
  var stressVal = 2;
  var sleepVal = 4;
  var supportVal = 4;

  function evaluateScreening(score, maxScore) {
    var ratio = score / maxScore;
    if (ratio >= 0.56) {
      return {
        category: 'Perlu Pendampingan & Konsultasi',
        badgeTone: 'coral',
        advice: 'Skor psikologis menunjukkan beban emosional yang cukup tinggi. Disarankan berdiskusi terbuka dengan suami dan berkonsultasi dengan tenaga kesehatan saat pemeriksaan ANC.'
      };
    }
    if (ratio >= 0.28) {
      return {
        category: 'Perlu Pemantauan & Relaksasi',
        badgeTone: 'amber',
        advice: 'Terdeteksi kelelahan emosional atau kecemasan ringan. Luangkan waktu istirahat, latihan napas relaksasi, dan komunikasikan perasaan kepada suami.'
      };
    }
    return {
      category: 'Kesejahteraan Psikologis Baik',
      badgeTone: 'sage',
      advice: 'Kondisi emosional Ibu terpantau stabil dan positif. Pertahankan pola istirahat serta komunikasi hangat bersama pasangan.'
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
        '<div class="alert alert-warn"><span>Akun Suami belum terhubung dengan akun Istri. Silakan masukkan Kode Koneksi di menu <strong>Perkembangan Istri</strong>.</span></div>';
      return;
    }

    var bumilId = store.getEffectiveBumilId();
    var bumil = bumilId ? store.getUserById(bumilId) : null;
    if (!bumil) {
      container.innerHTML = '<div class="alert alert-info"><span>Belum ada pasien Ibu Hamil terdaftar untuk dimonitoring.</span></div>';
      return;
    }

    var isPasien = user.role === 'bumil';
    var nurseStrip = user.role === 'perawat' ? ui.renderPatientSelectorStrip() : '';

    var pLogs = store.getPsychLogs(bumilId);
    var screenings = store.getScreenings(bumilId);
    var latest = pLogs.length ? pLogs[pLogs.length - 1] : null;
    var needsSupport = latest && (latest.stressLevel >= 4 || latest.moodScore <= 2);

    var patientHeaderCard = '';
    if (isPasien) {
      var weeks = store.calculateGestationalWeeks(bumil.hpht);
      var hpl = store.calculateHpl(bumil.hpht);
      patientHeaderCard =
        '<div class="card-pink" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">' +
        '  <div>' +
        '    <div style="font-size:12px;font-weight:800;color:var(--rose-deep);text-transform:uppercase;">Panel Pasien HiBumil &bull; ' + esc(bumil.name) + '</div>' +
        '    <div style="font-size:15px;font-weight:800;margin-top:2px;">Usia Kehamilan: ' + weeks + ' Minggu (' + esc(store.getTrimester(weeks)) + ') &bull; Perkiraan HPL: ' + esc(hpl) + '</div>' +
        '    <div style="font-size:12.5px;color:var(--text-secondary);margin-top:2px;">Isian Psikologis, ANC, dan Edukasi Anda otomatis dapat dilihat Suami &amp; dimonitoring Perawat.</div>' +
        '  </div>' +
        '  <div style="background:var(--white);padding:8px 14px;border-radius:12px;border:1px solid var(--pink-soft);">' +
        '    <div style="font-size:10.5px;font-weight:700;color:var(--text-muted);">KODE KONEKSI SUAMI</div>' +
        '    <div style="font-size:16px;font-weight:900;color:var(--rose-deep);letter-spacing:0.05em;">' + esc(bumil.pairingCode) + '</div>' +
        '  </div>' +
        '</div>';
    }

    var statusBanner = '';
    if (!latest && !screenings.length) {
      statusBanner =
        '<div class="alert alert-info"><span><strong>Belum Ada Riwayat Psikologis:</strong> ' +
        (isPasien ? 'Silakan isi kondisi suasana hati atau kuesioner psikologis Anda di bawah ini.' : 'Ibu hamil belum mengisi catatan psikologis.') +
        '</span></div>';
    } else if (needsSupport) {
      statusBanner =
        '<div class="alert alert-danger"><div><strong>Perhatian Kondisi Psikologis (' + esc(bumil.name) + '):</strong> Mood terakhir tercatat <strong>' + esc(latest.mood) + '</strong> dengan tingkat stres <strong>' + latest.stressLevel + '/5</strong>. Penting mendapatkan dukungan tenang dan konsultasi saat ANC.</div></div>';
    } else if (latest) {
      statusBanner =
        '<div class="alert alert-success"><span><strong>Kondisi Psikologis Terpantau Stabil (' + esc(bumil.name) + '):</strong> Mood terakhir <strong>' + esc(latest.mood) + '</strong> (Stres ' + latest.stressLevel + '/5, Kualitas Tidur ' + latest.sleepQuality + '/5).</span></div>';
    }

    // Patient Input Section (Strictly ONLY for 'bumil')
    var pasienFormHtml = '';
    if (isPasien) {
      var tabSwitchHtml =
        '<div class="tab-bar">' +
        '  <button type="button" class="tab-btn ' + (activeInputTab === 'mood' ? 'active' : '') + '" data-psych-tab="mood">1. Isi Jurnal Mood Harian</button>' +
        '  <button type="button" class="tab-btn ' + (activeInputTab === 'screening' ? 'active' : '') + '" data-psych-tab="screening">2. Isi Skrining Kesejahteraan Psikologis</button>' +
        '</div>';

      if (activeInputTab === 'mood') {
        var moodBtns = MOODS.map(function (m) {
          return (
            '<button type="button" class="mood-btn ' + (selectedMood === m.name ? 'selected' : '') + '" data-mood="' + esc(m.name) + '">' +
            '  <span class="mood-emoji">' + m.emoji + '</span>' +
            '  <span>' + esc(m.name) + '</span>' +
            '</button>'
          );
        }).join('');

        function renderScale(groupName, currentVal, lowLabel, highLabel) {
          var btns = [1, 2, 3, 4, 5]
            .map(function (n) {
              return '<button type="button" class="scale-btn ' + (currentVal === n ? 'selected' : '') + '" data-scale="' + groupName + '" data-val="' + n + '">' + n + '</button>';
            })
            .join('');
          return (
            '<div class="scale-row">' + btns + '</div>' +
            '<div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--text-muted);margin-top:3px;"><span>1: ' + esc(lowLabel) + '</span><span>5: ' + esc(highLabel) + '</span></div>'
          );
        }

        pasienFormHtml =
          '<div class="card">' +
          '  <div class="card-header">' +
          '    <div>' +
          '      <h2 class="card-title">Pengisian Psikologis Ibu Hamil</h2>' +
          '      <p class="card-subtitle">Catat perasaan, tingkat stres, kualitas tidur, dan skrining emosional Anda secara berkala.</p>' +
          '    </div>' +
          '  </div>' +
          tabSwitchHtml +
          '  <form id="form-psych-log">' +
          '    <div class="form-group">' +
          '      <label class="form-label">Bagaimana suasana hati Ibu hari ini?</label>' +
          '      <div class="mood-options">' + moodBtns + '</div>' +
          '    </div>' +
          '    <div class="grid-3">' +
          '      <div class="form-group"><label class="form-label">Tingkat Stres / Cemas (1–5)</label>' + renderScale('stress', stressVal, 'Sangat Tenang', 'Sangat Cemas') + '</div>' +
          '      <div class="form-group"><label class="form-label">Kualitas Tidur (1–5)</label>' + renderScale('sleep', sleepVal, 'Kurang Nyenyak', 'Sangat Nyenyak') + '</div>' +
          '      <div class="form-group"><label class="form-label">Dukungan Suami (1–5)</label>' + renderScale('support', supportVal, 'Kurang Terasa', 'Sangat Mendukung') + '</div>' +
          '    </div>' +
          '    <div class="form-group">' +
          '      <label class="form-label" for="psych-note">Catatan Perasaan / Keluhan Emosional Hari Ini</label>' +
          '      <textarea class="form-control" id="psych-note" placeholder="Ceritakan apa yang Ibu rasakan hari ini..." required></textarea>' +
          '    </div>' +
          '    <button type="submit" class="btn btn-primary">Simpan Catatan Psikologis</button>' +
          '  </form>' +
          '</div>';
      } else {
        var qHtml = PSYCH_SCREENING_QUESTIONS
          .map(function (q, idx) {
            var radios = q.opts
              .map(function (o, oIdx) {
                return (
                  '<label class="chip-check">' +
                  '  <input type="radio" name="' + q.id + '" value="' + o.pts + '" ' + (oIdx === 0 ? 'checked' : '') + ' />' +
                  '  <span>' + esc(o.label) + '</span>' +
                  '</label>'
                );
              })
              .join('');
            return (
              '<div class="card-cream" style="margin-bottom:10px;">' +
              '  <div style="font-weight:700;font-size:14px;margin-bottom:8px;">' + (idx + 1) + '. ' + esc(q.text) + '</div>' +
              '  <div class="chip-group">' + radios + '</div>' +
              '</div>'
            );
          })
          .join('');

        pasienFormHtml =
          '<div class="card">' +
          '  <div class="card-header">' +
          '    <div>' +
          '      <h2 class="card-title">Kuesioner Skrining Kesejahteraan Psikologis Ibu</h2>' +
          '      <p class="card-subtitle">Jawab 6 pertanyaan refleksi emosional mingguan berikut sesuai kondisi yang dirasakan.</p>' +
          '    </div>' +
          '  </div>' +
          tabSwitchHtml +
          '  <form id="form-psych-screening">' +
          qHtml +
          '    <button type="submit" class="btn btn-primary">Hitung &amp; Simpan Skrining Psikologis</button>' +
          '  </form>' +
          '</div>';
      }
    }

    var chartHtml = ui.renderLineChart({
      labels: pLogs.map(function (p) { return p.date.slice(5); }),
      yMin: 1,
      yMax: 5,
      series: [
        { name: 'Skor Mood (1-5)', color: '#2D8A5B', values: pLogs.map(function (p) { return p.moodScore; }) },
        { name: 'Tingkat Stres (1-5)', color: '#D96B8A', values: pLogs.map(function (p) { return p.stressLevel; }) }
      ]
    });

    var screeningHistoryHtml = screenings.length
      ? screenings
          .slice(0, 4)
          .map(function (s) {
            return (
              '<div class="card-cream" style="margin-bottom:8px;">' +
              '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
              '    <strong>' + esc(s.date) + ' &bull; Skor ' + s.score + '/' + s.maxScore + '</strong>' +
              '    <span class="badge badge-' + esc(s.badgeTone) + '">' + esc(s.category) + '</span>' +
              '  </div>' +
              '  <div style="font-size:13px;color:var(--text-secondary);">' + esc(s.advice) + '</div>' +
              '</div>'
            );
          })
          .join('')
      : '<p style="margin:0;color:var(--text-muted);font-size:13px;">Belum ada hasil kuesioner skrining psikologis.</p>';

    var historyRows = pLogs
      .slice()
      .reverse()
      .map(function (p) {
        return (
          '<tr>' +
          '  <td>' + esc(p.date) + '</td>' +
          '  <td><span class="badge ' + (p.moodScore <= 2 ? 'badge-coral' : 'badge-sage') + '">' + esc(p.mood) + ' (' + p.moodScore + '/5)</span></td>' +
          '  <td>Stres: <strong>' + p.stressLevel + '/5</strong><br>Tidur: ' + p.sleepQuality + '/5 &bull; Dukungan Suami: ' + p.partnerSupport + '/5</td>' +
          '  <td>' + esc(p.note || '-') + '</td>' +
          '</tr>'
        );
      })
      .join('');

    container.innerHTML =
      '<div class="stack-md">' +
      nurseStrip +
      patientHeaderCard +
      statusBanner +
      pasienFormHtml +
      '  <div class="grid-2">' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Grafik Tren Mood &amp; Tingkat Stres</h3></div>' + chartHtml + '</div>' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Riwayat Skrining Psikologis</h3></div>' + screeningHistoryHtml + '</div>' +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header"><h3 class="card-title">Riwayat Jurnal Psikologis Ibu (' + esc(bumil.name) + ')</h3></div>' +
      '    <div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Suasana Hati</th><th>Indikator Harian</th><th>Catatan Perasaan</th></tr></thead><tbody>' +
      (historyRows || '<tr><td colspan="4" style="color:var(--text-muted);">Belum ada riwayat jurnal psikologis tercatat.</td></tr>') +
      '    </tbody></table></div>' +
      '  </div>' +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    if (isPasien) {
      container.querySelectorAll('[data-psych-tab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeInputTab = btn.getAttribute('data-psych-tab');
          render(container);
        });
      });

      container.querySelectorAll('[data-mood]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var noteEl = document.getElementById('psych-note');
          var savedNote = noteEl ? noteEl.value : '';
          selectedMood = btn.getAttribute('data-mood');
          render(container);
          var restored = document.getElementById('psych-note');
          if (restored && savedNote) restored.value = savedNote;
        });
      });

      container.querySelectorAll('[data-scale]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var noteEl = document.getElementById('psych-note');
          var savedNote = noteEl ? noteEl.value : '';
          var g = btn.getAttribute('data-scale');
          var v = Number(btn.getAttribute('data-val'));
          if (g === 'stress') stressVal = v;
          if (g === 'sleep') sleepVal = v;
          if (g === 'support') supportVal = v;
          render(container);
          var restored = document.getElementById('psych-note');
          if (restored && savedNote) restored.value = savedNote;
        });
      });

      var pForm = document.getElementById('form-psych-log');
      if (pForm) {
        pForm.addEventListener('submit', function (e) {
          e.preventDefault();
          store.addPsychLog(bumilId, {
            mood: selectedMood,
            stressLevel: stressVal,
            sleepQuality: sleepVal,
            partnerSupport: supportVal,
            note: document.getElementById('psych-note').value
          });
          ui.showToast('Catatan psikologis berhasil disimpan!');
        });
      }

      var scrForm = document.getElementById('form-psych-screening');
      if (scrForm) {
        scrForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var total = 0;
          var maxScore = 0;
          PSYCH_SCREENING_QUESTIONS.forEach(function (q) {
            var sel = scrForm.querySelector('input[name="' + q.id + '"]:checked');
            total += sel ? Number(sel.value) : 0;
            maxScore += 3;
          });
          var evalRes = evaluateScreening(total, maxScore);
          store.addScreeningResult(bumilId, {
            type: 'psikologis',
            typeLabel: 'Skrining Kesejahteraan Psikologis Ibu',
            score: total,
            maxScore: maxScore,
            category: evalRes.category,
            badgeTone: evalRes.badgeTone,
            advice: evalRes.advice
          });
          ui.showToast('Hasil skrining psikologis berhasil disimpan (' + evalRes.category + ').');
        });
      }
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.psychology = { render: render };
})(window);
