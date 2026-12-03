/* ==========================================================================
   BUMILUV — Tracker Kehamilan (Kick Counter, Berat Badan, Hidrasi & Istirahat)
   ========================================================================== */
(function (global) {
  var kickState = {
    active: false,
    kicks: 0,
    startedAt: null,
    startTimeStr: ''
  };
  var timerInterval = null;

  function formatElapsed(ms) {
    var sec = Math.max(0, Math.floor(ms / 1000));
    var m = String(Math.floor(sec / 60)).padStart(2, '0');
    var s = String(sec % 60).padStart(2, '0');
    return m + ':' + s;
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

    var isBumil = user.role === 'bumil';
    var nakesStrip = user.role === 'nakes' ? ui.renderPatientSelectorStrip() : '';

    var kickSessions = store.getKickSessions(bumilId);
    var hLogs = store.getHealthLogs(bumilId);
    var hydLogs = store.getHydrationLogs(bumilId);
    var today = store.todayIso();
    var todayHyd = hydLogs.find(function (h) { return h.date === today; }) || {
      date: today,
      glasses: 0,
      targetGlasses: 8,
      sleepHours: 7.5,
      napMinutes: 30
    };

    var firstW = hLogs.length ? hLogs[0].weightKg : 0;
    var lastW = hLogs.length ? hLogs[hLogs.length - 1].weightKg : 0;
    var diffW = firstW && lastW ? (lastW - firstW).toFixed(1) : '0.0';

    var weightChart = ui.renderLineChart({
      labels: hLogs.map(function (l) { return 'Mgg ' + l.gestationalWeeks; }),
      unit: ' kg',
      series: [{ name: 'Berat Badan (kg)', color: '#D96B8A', values: hLogs.map(function (l) { return l.weightKg; }) }]
    });

    var kickPct = Math.min(100, Math.round((kickState.kicks / 10) * 100));
    var elapsedText = kickState.startedAt ? formatElapsed(Date.now() - kickState.startedAt) : '00:00';

    var kickPanelHtml = isBumil
      ? '<div style="display:flex;flex-direction:column;align-items:center;gap:14px;padding:8px 0;">' +
        '  <button type="button" id="btn-kick-tap" class="kick-circle-btn">' +
        '    <span class="kick-count-big">' + kickState.kicks + '</span>' +
        '    <span>+1 Gerakan</span>' +
        '  </button>' +
        '  <div style="width:100%;max-width:340px;">' +
        '    <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:700;margin-bottom:4px;">' +
        '      <span>Target Edukatif: ' + kickState.kicks + ' / 10 gerakan</span>' +
        '      <span id="kick-timer-display">Durasi: ' + elapsedText + '</span>' +
        '    </div>' +
        '    <div class="progress-track"><div class="progress-fill" style="width:' + kickPct + '%;"></div></div>' +
        '  </div>' +
        '  <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;width:100%;">' +
        '    <input class="form-control" id="kick-note-input" style="max-width:220px;" type="text" placeholder="Catatan (mis. aktif sore)" />' +
        '    <button type="button" id="btn-kick-save" class="btn btn-primary btn-sm">Simpan Sesi</button>' +
        '    <button type="button" id="btn-kick-reset" class="btn btn-outline btn-sm">Reset</button>' +
        '  </div>' +
        '</div>'
      : '<div class="card-cream"><strong>Ringkasan Gerak Janin ' + esc(bumil.initial) + ':</strong> Total ' + kickSessions.length + ' sesi tercatat. Apabila gerakan janin terasa berkurang drastis, sarankan konsultasi ke Bidan/Dokter.</div>';

    var glassesPct = Math.min(100, Math.round((todayHyd.glasses / (todayHyd.targetGlasses || 8)) * 100));

    var hydControls = isBumil
      ? '<div style="display:flex;align-items:center;gap:10px;margin:10px 0 14px;flex-wrap:wrap;">' +
        '  <button type="button" id="btn-water-minus" class="btn btn-outline btn-sm">-1 Gelas</button>' +
        '  <span style="font-size:20px;font-weight:800;color:var(--rose-deep);">' + todayHyd.glasses + ' / 8 Gelas</span>' +
        '  <button type="button" id="btn-water-plus" class="btn btn-primary btn-sm">+1 Gelas Air</button>' +
        '</div>' +
        '<form id="form-rest-log" class="form-grid">' +
        '  <div class="form-group"><label class="form-label" for="rest-sleep">Tidur Malam (jam)</label><input class="form-control" id="rest-sleep" type="number" step="0.5" min="1" max="15" value="' + todayHyd.sleepHours + '" /></div>' +
        '  <div class="form-group"><label class="form-label" for="rest-nap">Istirahat Siang (menit)</label><input class="form-control" id="rest-nap" type="number" step="5" min="0" max="240" value="' + todayHyd.napMinutes + '" /></div>' +
        '  <div class="form-group full"><button type="submit" class="btn btn-soft btn-sm">Simpan Catatan Istirahat Hari Ini</button></div>' +
        '</form>'
      : '<div class="card-cream">Hidrasi hari ini: <strong>' + todayHyd.glasses + ' / 8 gelas</strong> &bull; Tidur malam: <strong>' + todayHyd.sleepHours + ' jam</strong> &bull; Istirahat siang: <strong>' + todayHyd.napMinutes + ' menit</strong>.</div>';

    var kickRows = kickSessions
      .slice()
      .reverse()
      .map(function (k) {
        return (
          '<tr>' +
          '  <td>' + esc(k.date) + ' (' + esc(k.startTime) + ')</td>' +
          '  <td><strong>' + k.kicks + ' gerakan</strong></td>' +
          '  <td>' + k.durationMin + ' menit</td>' +
          '  <td>' + esc(k.note || '-') + '</td>' +
          '</tr>'
        );
      })
      .join('');

    container.innerHTML =
      '<div class="stack-md">' +
      nakesStrip +
      '  <div class="grid-2">' +
      '    <div class="card">' +
      '      <div class="card-header">' +
      '        <div>' +
      '          <h2 class="card-title">Penghitung Gerak Janin (Kick Counter)</h2>' +
      '          <p class="card-subtitle">Panduan edukatif umum: catat waktu untuk mencapai 10 gerakan (maks. 2 jam).</p>' +
      '        </div>' +
      '      </div>' +
      kickPanelHtml +
      '    </div>' +
      '    <div class="card">' +
      '      <div class="card-header">' +
      '        <div>' +
      '          <h2 class="card-title">Catatan Hidrasi &amp; Istirahat Harian</h2>' +
      '          <p class="card-subtitle">Target hidrasi harian ibu hamil minimal 8–10 gelas air putih.</p>' +
      '        </div>' +
      '      </div>' +
      '      <div class="progress-track" style="margin-bottom:8px;"><div class="progress-fill" style="width:' + glassesPct + '%;"></div></div>' +
      hydControls +
      '    </div>' +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <div>' +
      '        <h2 class="card-title">Grafik Kenaikan Berat Badan</h2>' +
      '        <p class="card-subtitle">Perubahan tercatat pada log simulasi: <strong>' + (Number(diffW) >= 0 ? '+' : '') + diffW + ' kg</strong> (Terakhir: ' + lastW + ' kg). Diskusikan rentang target ideal dengan Nakes saat ANC.</p>' +
      '      </div>' +
      '    </div>' +
      weightChart +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header"><h3 class="card-title">Riwayat Sesi Gerak Janin</h3></div>' +
      '    <div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal &amp; Jam</th><th>Jumlah Gerakan</th><th>Durasi</th><th>Catatan</th></tr></thead><tbody>' +
      (kickRows || '<tr><td colspan="4" style="color:var(--text-muted);">Belum ada sesi gerak janin tercatat.</td></tr>') +
      '    </tbody></table></div>' +
      '  </div>' +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
    if (kickState.active && kickState.startedAt) {
      timerInterval = setInterval(function () {
        var el = document.getElementById('kick-timer-display');
        if (!el) {
          clearInterval(timerInterval);
          timerInterval = null;
          return;
        }
        el.textContent = 'Durasi: ' + formatElapsed(Date.now() - kickState.startedAt);
      }, 1000);
    }

    if (isBumil) {
      var tapBtn = document.getElementById('btn-kick-tap');
      if (tapBtn) {
        tapBtn.addEventListener('click', function () {
          if (!kickState.active) {
            kickState.active = true;
            kickState.startedAt = Date.now();
            kickState.startTimeStr = new Date().toTimeString().slice(0, 5);
          }
          kickState.kicks += 1;
          render(container);
        });
      }

      var saveKickBtn = document.getElementById('btn-kick-save');
      if (saveKickBtn) {
        saveKickBtn.addEventListener('click', function () {
          if (kickState.kicks === 0) {
            ui.showToast('Ketuk tombol +1 Gerakan terlebih dahulu.');
            return;
          }
          var durMin = kickState.startedAt ? Math.max(1, Math.round((Date.now() - kickState.startedAt) / 60000)) : 1;
          var noteEl = document.getElementById('kick-note-input');
          store.addKickSession(bumilId, {
            startTime: kickState.startTimeStr || new Date().toTimeString().slice(0, 5),
            durationMin: durMin,
            kicks: kickState.kicks,
            note: noteEl ? noteEl.value : ''
          });
          kickState = { active: false, kicks: 0, startedAt: null, startTimeStr: '' };
          ui.showToast('Sesi gerak janin berhasil disimpan.');
        });
      }

      var resetKickBtn = document.getElementById('btn-kick-reset');
      if (resetKickBtn) {
        resetKickBtn.addEventListener('click', function () {
          kickState = { active: false, kicks: 0, startedAt: null, startTimeStr: '' };
          render(container);
        });
      }

      var plusBtn = document.getElementById('btn-water-plus');
      if (plusBtn) {
        plusBtn.addEventListener('click', function () {
          store.saveHydrationRest(bumilId, { glasses: todayHyd.glasses + 1 });
        });
      }
      var minusBtn = document.getElementById('btn-water-minus');
      if (minusBtn) {
        minusBtn.addEventListener('click', function () {
          store.saveHydrationRest(bumilId, { glasses: Math.max(0, todayHyd.glasses - 1) });
        });
      }

      var restForm = document.getElementById('form-rest-log');
      if (restForm) {
        restForm.addEventListener('submit', function (e) {
          e.preventDefault();
          store.saveHydrationRest(bumilId, {
            sleepHours: document.getElementById('rest-sleep').value,
            napMinutes: document.getElementById('rest-nap').value
          });
          ui.showToast('Catatan tidur & istirahat disimpan.');
        });
      }
    }
  }

  global.BumiluvViews = global.BumiluvViews || {};
  global.BumiluvViews.tracker = { render: render };
})(window);
