/* ==========================================================================
   BUMILUV — Pemantauan Kondisi Psikologis Ibu Hamil (Terhubung Bumil-Suami-Nakes)
   ========================================================================== */
(function (global) {
  var MOODS = [
    { name: 'Senang', emoji: '😊' },
    { name: 'Tenang', emoji: '😌' },
    { name: 'Biasa Saja', emoji: '🙂' },
    { name: 'Lelah', emoji: '😮‍💨' },
    { name: 'Cemas', emoji: '😟' }
  ];

  var selectedMood = 'Tenang';
  var stressVal = 2;
  var sleepVal = 4;
  var supportVal = 4;

  function getHusbandTips(latestPsych) {
    if (!latestPsych) {
      return [
        'Tanyakan perasaan istri dengan lembut setiap malam sebelum tidur.',
        'Bantu tugas rumah tangga fisik agar istri memiliki waktu istirahat cukup.'
      ];
    }
    if (latestPsych.stressLevel >= 4 || latestPsych.moodScore <= 2) {
      return [
        'Prioritas Empati: Dengarkan cerita istri tanpa menyela atau langsung menghakimi.',
        'Ajak istri melakukan teknik napas pelan 4-4-6 bersama selama 3 menit.',
        'Kurangi beban aktivitas rumah dan bantu siapkan teh hangat bebas kafein / air putih.',
        'Dampingi istri untuk menjadwalkan temu wicara bersama Bidan/Nakes jika cemas berlanjut.'
      ];
    }
    if (latestPsych.sleepQuality <= 2) {
      return [
        'Bantu tata bantal penyangga untuk posisi tidur miring ke kiri.',
        'Lakukan pijatan lembut di bahu atau betis istri 10 menit sebelum tidur.'
      ];
    }
    return [
      'Apresiasi hal-hal kecil yang sudah dijalani istri hari ini.',
      'Ajak jalan santai sore atau dengarkan musik menenangkan bersama.',
      'Tetap ingatkan jadwal minum TTD malam hari dengan penuh kasih.'
    ];
  }

  function render(container) {
    var store = global.BumiluvStore;
    var ui = global.BumiluvUI;
    var esc = store.esc;
    var user = store.getCurrentUser();
    if (!user) return;

    var bumilId = store.getEffectiveBumilId();
    var bumil = bumilId ? store.getUserById(bumilId) : null;
    if (!bumil) {
      container.innerHTML = '<div class="alert alert-warn">Belum ada data Ibu Hamil terhubung.</div>';
      return;
    }

    var pLogs = store.getPsychLogs(bumilId);
    var latest = pLogs.length ? pLogs[pLogs.length - 1] : null;
    var needsSupport = latest && (latest.stressLevel >= 4 || latest.moodScore <= 2);

    var nakesStrip = user.role === 'nakes' ? ui.renderPatientSelectorStrip() : '';

    var alertBanner = '';
    if (needsSupport) {
      alertBanner =
        '<div class="alert alert-danger">' +
        '  <div>' +
        '    <strong>Penanda Prioritas Pendampingan Edukatif:</strong> Suasana hati <strong>' + esc(bumil.initial) + '</strong> terpantau menurun (Mood: ' + esc(latest.mood) + ', Stres: ' + latest.stressLevel + '/5).' +
        '    <div style="font-size:12.5px;margin-top:2px;">Bukan diagnosis psikologis. Disarankan dukungan emosional pasangan dan konseling edukatif bersama Bidan/Dokter.</div>' +
        '  </div>' +
        '</div>';
    } else {
      alertBanner =
        '<div class="alert alert-success">' +
        '  <span><strong>Kesejahteraan Emosional Terpantau Stabil:</strong> Kondisi psikologis ' + esc(bumil.initial) + ' terhubung real-time antara Bumil, Suami, dan Nakes.</span>' +
        '</div>';
    }

    // Bumil Check-in Form
    var bumilFormHtml = '';
    if (user.role === 'bumil') {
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

      bumilFormHtml =
        '<div class="card">' +
        '  <div class="card-header">' +
        '    <div>' +
        '      <h2 class="card-title">Mood Check-In &amp; Kondisi Psikologis Harian</h2>' +
        '      <p class="card-subtitle">Data langsung terlihat oleh Suami (untuk dukungan) &amp; Nakes (untuk pendampingan).</p>' +
        '    </div>' +
        '  </div>' +
        '  <form id="form-psych-log">' +
        '    <div class="form-group">' +
        '      <label class="form-label">Bagaimana suasana hati Anda hari ini?</label>' +
        '      <div class="mood-options">' + moodBtns + '</div>' +
        '    </div>' +
        '    <div class="grid-3">' +
        '      <div class="form-group"><label class="form-label">Tingkat Stres / Cemas (1–5)</label>' + renderScale('stress', stressVal, 'Sangat Tenang', 'Sangat Cemas') + '</div>' +
        '      <div class="form-group"><label class="form-label">Kualitas Tidur (1–5)</label>' + renderScale('sleep', sleepVal, 'Kurang Nyenyak', 'Sangat Nyenyak') + '</div>' +
        '      <div class="form-group"><label class="form-label">Dukungan Pasangan (1–5)</label>' + renderScale('support', supportVal, 'Kurang Terasa', 'Sangat Mendukung') + '</div>' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="psych-note">Catatan Perasaan / Pikiran Hari Ini</label>' +
        '      <textarea class="form-control" id="psych-note" placeholder="Tuliskan apa yang sedang dirasakan atau dibutuhkan hari ini..."></textarea>' +
        '    </div>' +
        '    <button type="submit" class="btn btn-primary">Simpan Log Psikologis</button>' +
        '  </form>' +
        '</div>';
    }

    // Husband Tips Card (highlighted for Suami, also informative for Bumil & Nakes)
    var tips = getHusbandTips(latest);
    var tipsHtml =
      '<div class="card-pink">' +
      '  <div class="card-header">' +
      '    <div>' +
      '      <h3 class="card-title">Tips Dukungan Praktis untuk Suami Siaga</h3>' +
      '      <p class="card-subtitle">Disesuaikan otomatis dengan kondisi emosional terkini ' + esc(bumil.initial) + '.</p>' +
      '    </div>' +
      '    <span class="badge badge-pink">Koneksi Keluarga</span>' +
      '  </div>' +
      '  <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:7px;font-size:13.8px;">' +
      tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') +
      '  </ul>' +
      '</div>';

    // Nakes quick feedback card on Psych view
    var nakesPsychAction = '';
    if (user.role === 'nakes') {
      nakesPsychAction =
        '<div class="card">' +
        '  <div class="card-header"><h3 class="card-title">Tindak Lanjut Edukatif Psikologis (Nakes)</h3></div>' +
        '  <form id="form-nakes-psych-fb">' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="npf-msg">Pesan Pendampingan Non-Diagnostik untuk ' + esc(bumil.initial) + ' &amp; Pasangan</label>' +
        '      <textarea class="form-control" id="npf-msg" placeholder="Contoh: Jadwalkan sesi temu wicara santai atau latihan relaksasi napas bersama suami..." required></textarea>' +
        '    </div>' +
        '    <button type="submit" class="btn btn-primary btn-sm">Kirim Catatan Pendampingan</button>' +
        '  </form>' +
        '</div>';
    }

    // SVG Chart for Mood & Stress
    var chartHtml = ui.renderLineChart({
      labels: pLogs.map(function (p) { return p.date.slice(5); }),
      yMin: 1,
      yMax: 5,
      series: [
        { name: 'Skor Mood (1-5)', color: '#2D8A5B', values: pLogs.map(function (p) { return p.moodScore; }) },
        { name: 'Tingkat Stres (1-5)', color: '#D96B8A', values: pLogs.map(function (p) { return p.stressLevel; }) }
      ]
    });

    var historyRows = pLogs
      .slice()
      .reverse()
      .map(function (p) {
        return (
          '<tr>' +
          '  <td>' + esc(p.date) + '</td>' +
          '  <td><span class="badge ' + (p.moodScore <= 2 ? 'badge-coral' : 'badge-sage') + '">' + esc(p.mood) + ' (' + p.moodScore + '/5)</span></td>' +
          '  <td>Stres: <strong>' + p.stressLevel + '/5</strong><br>Tidur: ' + p.sleepQuality + '/5 &bull; Dukungan: ' + p.partnerSupport + '/5</td>' +
          '  <td>' + esc(p.note || '-') + '</td>' +
          '</tr>'
        );
      })
      .join('');

    container.innerHTML =
      '<div class="stack-md">' +
      nakesStrip +
      alertBanner +
      bumilFormHtml +
      '  <div class="grid-2">' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Tren Suasana Hati &amp; Tingkat Stres</h3></div>' + chartHtml + '</div>' +
      tipsHtml +
      '  </div>' +
      nakesPsychAction +
      '  <div class="card">' +
      '    <div class="card-header"><h3 class="card-title">Riwayat Pemantauan Psikologis</h3></div>' +
      '    <div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Suasana Hati</th><th>Indikator Skala</th><th>Catatan Perasaan</th></tr></thead><tbody>' + historyRows + '</tbody></table></div>' +
      '  </div>' +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    container.querySelectorAll('[data-mood]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedMood = btn.getAttribute('data-mood');
        render(container);
      });
    });

    container.querySelectorAll('[data-scale]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var g = btn.getAttribute('data-scale');
        var v = Number(btn.getAttribute('data-val'));
        if (g === 'stress') stressVal = v;
        if (g === 'sleep') sleepVal = v;
        if (g === 'support') supportVal = v;
        render(container);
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
        ui.showToast('Log psikologis tersimpan & tersinkron ke Suami & Nakes.');
      });
    }

    var npfForm = document.getElementById('form-nakes-psych-fb');
    if (npfForm) {
      npfForm.addEventListener('submit', function (e) {
        e.preventDefault();
        store.addNakesFeedback(bumilId, {
          category: 'Dukungan Kesejahteraan Psikologis',
          message: document.getElementById('npf-msg').value
        });
        ui.showToast('Catatan pendampingan psikologis terkirim.');
      });
    }
  }

  global.BumiluvViews = global.BumiluvViews || {};
  global.BumiluvViews.psychology = { render: render };
})(window);
