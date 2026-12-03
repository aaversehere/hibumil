/* ==========================================================================
   BUMILUV — Dashboard Pencatatan Kesehatan (Objektif & Subjektif) & Nakes Terpadu
   ========================================================================== */
(function (global) {
  var COMPLAINT_OPTIONS = [
    'Mual / Muntah',
    'Pusing / Kunang-kunang',
    'Kaki Bengkak',
    'Nyeri Punggung',
    'Cepat Lelah',
    'Sulit Tidur',
    'Kontraksi Ringan',
    'Nyeri Ulu Hati'
  ];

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

    var weeks = store.calculateGestationalWeeks(bumil.hpht, bumil.gestationalWeeksOverride);
    var hpl = store.calculateHpl(bumil.hpht);
    var hLogs = store.getHealthLogs(bumilId);
    var pLogs = store.getPsychLogs(bumilId);
    var hNotes = store.getHusbandNotes(bumilId);
    var nFeedback = store.getNakesFeedback(bumilId);
    var adherence = store.getAdherenceStats(bumilId);
    var priority = store.getPatientPriority(bumilId);
    var ancList = store.getAncVisits(bumilId);

    var latestH = hLogs.length ? hLogs[hLogs.length - 1] : null;
    var latestP = pLogs.length ? pLogs[pLogs.length - 1] : null;
    var nextAnc = ancList.find(function (a) { return a.status !== 'Selesai'; }) || ancList[ancList.length - 1];

    // Nakes Integrated Triage Table
    var nakesTriageHtml = '';
    if (user.role === 'nakes') {
      var allBumils = store.getUsersByRole('bumil');
      var triageRows = allBumils
        .map(function (b) {
          var bWeeks = store.calculateGestationalWeeks(b.hpht, b.gestationalWeeksOverride);
          var bH = store.getHealthLogs(b.id);
          var bP = store.getPsychLogs(b.id);
          var bAdh = store.getAdherenceStats(b.id);
          var bPrio = store.getPatientPriority(b.id);
          var lH = bH.length ? bH[bH.length - 1] : null;
          var lP = bP.length ? bP[bP.length - 1] : null;
          var isSel = b.id === bumilId;

          return (
            '<tr style="' + (isSel ? 'background:var(--pink-mist);' : '') + '">' +
            '  <td><strong>' + esc(b.initial) + '</strong><br><span class="user-id">' + esc(b.id) + '</span></td>' +
            '  <td>' + bWeeks + ' mgg<br><span style="font-size:12px;color:var(--text-muted);">' + esc(store.getTrimester(bWeeks)) + '</span></td>' +
            '  <td>' + (lH ? lH.weightKg + ' kg &bull; ' + lH.bpSys + '/' + lH.bpDia + ' mmHg' : '-') + '</td>' +
            '  <td>' + (lP ? esc(lP.mood) + ' (Stres ' + lP.stressLevel + '/5)' : '-') + '</td>' +
            '  <td>' + bAdh.todayPct + '% hari ini</td>' +
            '  <td><span class="badge badge-' + bPrio.badge + '">' + esc(bPrio.label) + '</span></td>' +
            '  <td><button type="button" class="btn ' + (isSel ? 'btn-primary' : 'btn-outline') + ' btn-sm" data-select-patient="' + esc(b.id) + '">' + (isSel ? 'Sedang Dibuka' : 'Buka Rekam') + '</button></td>' +
            '</tr>'
          );
        })
        .join('');

      nakesTriageHtml =
        ui.renderPatientSelectorStrip() +
        '<div class="card">' +
        '  <div class="card-header">' +
        '    <div>' +
        '      <h2 class="card-title">Ringkasan Semua Ibu Hamil Terhubung (Otomatis Real-Time)</h2>' +
        '      <p class="card-subtitle">Data dari Bumil dan observasi Suami otomatis terakumulasi di portal Nakes.</p>' +
        '    </div>' +
        '  </div>' +
        '  <div class="table-wrap">' +
        '    <table class="data-table">' +
        '      <thead><tr><th>Pasien</th><th>Usia Hamil</th><th>Objektif Terakhir</th><th>Psikologis</th><th>Kepatuhan TTD</th><th>Status Edukatif</th><th>Aksi</th></tr></thead>' +
        '      <tbody>' + triageRows + '</tbody>' +
        '    </table>' +
        '  </div>' +
        '</div>';
    }

    // Charts
    var labels = hLogs.map(function (l) { return l.date.slice(5); });
    var weightChart = ui.renderLineChart({
      labels: labels,
      unit: ' kg',
      series: [{ name: 'Berat Badan (kg)', color: '#D96B8A', values: hLogs.map(function (l) { return l.weightKg; }) }]
    });
    var bpChart = ui.renderLineChart({
      labels: labels,
      unit: '',
      yMin: 55,
      yMax: 155,
      series: [
        { name: 'Sistolik (mmHg)', color: '#B84A6A', values: hLogs.map(function (l) { return l.bpSys; }) },
        { name: 'Diastolik (mmHg)', color: '#6E9A84', values: hLogs.map(function (l) { return l.bpDia; }) }
      ]
    });

    // Role-specific Action Panel (Bumil Input vs Suami Observation vs Nakes Feedback)
    var actionPanelHtml = '';
    if (user.role === 'bumil') {
      var complaintChips = COMPLAINT_OPTIONS.map(function (c) {
        return '<label class="chip-check"><input type="checkbox" name="complaint" value="' + esc(c) + '" /><span>' + esc(c) + '</span></label>';
      }).join('');

      actionPanelHtml =
        '<div class="card">' +
        '  <div class="card-header">' +
        '    <div>' +
        '      <h2 class="card-title">Catat Kesehatan Harian (Objektif &amp; Subjektif)</h2>' +
        '      <p class="card-subtitle">Tersinkronisasi langsung ke akun Suami dan Rekam Medis Simulasi Nakes.</p>' +
        '    </div>' +
        '  </div>' +
        '  <form id="form-health-log">' +
        '    <div class="form-grid">' +
        '      <div class="form-group"><label class="form-label" for="hl-weeks">Usia Kehamilan (minggu)</label><input class="form-control" id="hl-weeks" type="number" min="1" max="42" value="' + weeks + '" required /></div>' +
        '      <div class="form-group"><label class="form-label" for="hl-weight">Berat Badan (kg)</label><input class="form-control" id="hl-weight" type="number" step="0.1" min="30" max="150" value="' + (latestH ? latestH.weightKg : 58) + '" required /></div>' +
        '      <div class="form-group"><label class="form-label" for="hl-sys">Tekanan Darah Sistolik (mmHg)</label><input class="form-control" id="hl-sys" type="number" min="70" max="220" value="' + (latestH ? latestH.bpSys : 115) + '" required /></div>' +
        '      <div class="form-group"><label class="form-label" for="hl-dia">Tekanan Darah Diastolik (mmHg)</label><input class="form-control" id="hl-dia" type="number" min="40" max="140" value="' + (latestH ? latestH.bpDia : 75) + '" required /></div>' +
        '      <div class="form-group"><label class="form-label" for="hl-tfu">TFU (cm, opsional)</label><input class="form-control" id="hl-tfu" type="number" step="0.5" value="' + (latestH && latestH.tfuCm ? latestH.tfuCm : '') + '" placeholder="Dari buku KIA" /></div>' +
        '      <div class="form-group"><label class="form-label" for="hl-djj">DJJ (bpm, opsional)</label><input class="form-control" id="hl-djj" type="number" value="' + (latestH && latestH.djjBpm ? latestH.djjBpm : '') + '" placeholder="Misal: 145" /></div>' +
        '      <div class="form-group"><label class="form-label" for="hl-lila">LILA (cm, opsional)</label><input class="form-control" id="hl-lila" type="number" step="0.1" value="' + (latestH && latestH.lilaCm ? latestH.lilaCm : '') + '" placeholder="Misal: 25.5" /></div>' +
        '      <div class="form-group"><label class="form-label" for="hl-hb">Hb (g/dL, opsional)</label><input class="form-control" id="hl-hb" type="number" step="0.1" value="' + (latestH && latestH.hb ? latestH.hb : '') + '" placeholder="Misal: 11.8" /></div>' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label">Keluhan Fisik Subjektif Hari Ini</label>' +
        '      <div class="chip-group">' + complaintChips + '</div>' +
        '    </div>' +
        '    <div class="form-grid">' +
        '      <div class="form-group">' +
        '        <label class="form-label" for="hl-severity">Tingkat Kenyamanan / Keluhan</label>' +
        '        <select class="form-control" id="hl-severity">' +
        '          <option value="Tidak Ada">Tidak Ada Keluhan</option>' +
        '          <option value="Ringan" selected>Ringan</option>' +
        '          <option value="Sedang">Sedang (Perlu Dipantau)</option>' +
        '          <option value="Berat">Berat (Disarankan Konsultasi Nakes)</option>' +
        '        </select>' +
        '      </div>' +
        '      <div class="form-group">' +
        '        <label class="form-label" for="hl-note">Catatan Perasaan / Kondisi Harian</label>' +
        '        <input class="form-control" id="hl-note" type="text" placeholder="Ceritakan kondisi tubuh & perasaan hari ini..." />' +
        '      </div>' +
        '    </div>' +
        '    <button type="submit" class="btn btn-primary">Simpan Catatan Kesehatan</button>' +
        '  </form>' +
        '</div>';
    } else if (user.role === 'suami') {
      actionPanelHtml =
        '<div class="card-pink">' +
        '  <div class="card-header">' +
        '    <div>' +
        '      <h2 class="card-title">Input Observasi &amp; Dukungan Suami Siaga</h2>' +
        '      <p class="card-subtitle">Catatan Anda langsung terbaca oleh <strong>' + esc(bumil.initial) + '</strong> dan <strong>Nakes</strong>.</p>' +
        '    </div>' +
        '  </div>' +
        '  <form id="form-husband-note">' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="hn-obs">Observasi Kondisi Fisik &amp; Emosi Istri Hari Ini</label>' +
        '      <textarea class="form-control" id="hn-obs" placeholder="Contoh: Istri terlihat lebih tenang hari ini, nafsu makan membaik, kaki sedikit pegal sore..." required></textarea>' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="hn-sup">Dukungan Praktis yang Sudah Diberikan</label>' +
        '      <input class="form-control" id="hn-sup" type="text" placeholder="Contoh: Menyiapkan TTD malam hari, menemani jalan santai 15 menit" required />' +
        '    </div>' +
        '    <button type="submit" class="btn btn-primary">Kirim Catatan Dukungan Suami</button>' +
        '  </form>' +
        '</div>';
    } else if (user.role === 'nakes') {
      actionPanelHtml =
        '<div class="card-pink">' +
        '  <div class="card-header">' +
        '    <div>' +
        '      <h2 class="card-title">Beri Catatan Edukasi &amp; Umpan Balik Non-Diagnostik</h2>' +
        '      <p class="card-subtitle">Untuk pasien <strong>' + esc(bumil.initial) + '</strong> (<code>' + esc(bumil.id) + '</code>) &mdash; dilarang menuliskan diagnosis medis.</p>' +
        '    </div>' +
        '  </div>' +
        '  <form id="form-nakes-feedback">' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="nf-cat">Kategori Pendampingan Edukatif</label>' +
        '      <select class="form-control" id="nf-cat">' +
        '        <option value="Pemantauan Rutin">Pemantauan Rutin</option>' +
        '        <option value="Edukasi Nutrisi & TTD">Edukasi Nutrisi &amp; TTD</option>' +
        '        <option value="Dukungan Kesejahteraan Psikologis">Dukungan Kesejahteraan Psikologis</option>' +
        '        <option value="Prioritas Pendampingan Edukatif">Prioritas Pendampingan Edukatif</option>' +
        '      </select>' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="nf-msg">Pesan Edukasi / Saran Tindak Lanjut Non-Klinis</label>' +
        '      <textarea class="form-control" id="nf-msg" placeholder="Tuliskan saran pemantauan mandiri, anjuran jadwal kontrol ANC, atau edukasi pasangan..." required></textarea>' +
        '    </div>' +
        '    <button type="submit" class="btn btn-primary">Kirim Catatan ke Bumil &amp; Suami</button>' +
        '  </form>' +
        '</div>';
    }

    // Recent Logs Table
    var logRows = hLogs
      .slice()
      .reverse()
      .slice(0, 6)
      .map(function (l) {
        return (
          '<tr>' +
          '  <td>' + esc(l.date) + '<br><span class="badge badge-cream">' + esc(l.source) + '</span></td>' +
          '  <td><strong>' + l.gestationalWeeks + ' mgg</strong><br>BB: ' + l.weightKg + ' kg &bull; TD: ' + l.bpSys + '/' + l.bpDia + '<br>' +
          '  <span style="font-size:12px;color:var(--text-muted);">TFU: ' + (l.tfuCm || '-') + ' cm &bull; DJJ: ' + (l.djjBpm || '-') + ' bpm &bull; LILA: ' + (l.lilaCm || '-') + ' cm &bull; Hb: ' + (l.hb || '-') + '</span></td>' +
          '  <td>' + (l.complaints && l.complaints.length ? l.complaints.map(function (c) { return '<span class="badge badge-pink" style="margin:2px;">' + esc(c) + '</span>'; }).join('') : '<span class="badge badge-sage">Tidak ada</span>') +
          '    <div style="font-size:12.5px;color:var(--text-secondary);margin-top:4px;">' + esc(l.feelingNote || '-') + '</div></td>' +
          '</tr>'
        );
      })
      .join('');

    // Notes from Nakes & Husband
    var feedbackListHtml = nFeedback.length
      ? nFeedback.slice(0, 3).map(function (f) {
          return (
            '<div class="card-cream" style="margin-bottom:8px;">' +
            '  <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:4px;">' +
            '    <strong>' + esc(f.nakesInitial) + '</strong>' +
            '    <span class="badge badge-sage">' + esc(f.category) + ' &bull; ' + esc(f.date) + '</span>' +
            '  </div>' +
            '  <div style="font-size:13.5px;">' + esc(f.message) + '</div>' +
            '</div>'
          );
        }).join('')
      : '<p style="font-size:13px;color:var(--text-muted);">Belum ada catatan edukasi Nakes.</p>';

    var husbandNotesHtml = hNotes.length
      ? hNotes.slice(0, 3).map(function (n) {
          return (
            '<div class="card-cream" style="margin-bottom:8px;">' +
            '  <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px;">' +
            '    <strong>' + esc(n.suamiInitial) + '</strong>' +
            '    <span class="badge badge-amber">' + esc(n.date) + '</span>' +
            '  </div>' +
            '  <div style="font-size:13.5px;"><strong>Observasi:</strong> ' + esc(n.observation) + '</div>' +
            '  <div style="font-size:13px;color:var(--rose-deep);margin-top:3px;"><strong>Dukungan:</strong> ' + esc(n.supportGiven) + '</div>' +
            '</div>'
          );
        }).join('')
      : '<p style="font-size:13px;color:var(--text-muted);">Belum ada catatan observasi Suami.</p>';

    container.innerHTML =
      '<div class="stack-md">' +
      nakesTriageHtml +
      '  <div class="alert ' + (priority.level === 'high' ? 'alert-danger' : priority.level === 'medium' ? 'alert-warn' : 'alert-success') + '">' +
      '    <div>' +
      '      <strong>Status Pemantauan ' + esc(bumil.initial) + ' (' + esc(bumil.id) + '): ' + esc(priority.label) + '</strong>' +
      '      <div style="font-size:12.5px;margin-top:2px;">' + priority.reasons.map(esc).join(' &bull; ') + ' (Indikator edukatif non-diagnostik)</div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="grid-4">' +
      '    <div class="kpi-card"><span class="kpi-label">Usia Kehamilan</span><span class="kpi-value">' + weeks + ' Minggu</span><span class="kpi-note">' + esc(store.getTrimester(weeks)) + ' &bull; HPL: ' + esc(hpl) + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Objektif Terakhir</span><span class="kpi-value">' + (latestH ? latestH.weightKg + ' kg' : '-') + '</span><span class="kpi-note">TD: ' + (latestH ? latestH.bpSys + '/' + latestH.bpDia + ' mmHg' : '-') + ' &bull; DJJ: ' + (latestH && latestH.djjBpm ? latestH.djjBpm + ' bpm' : '-') + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Kondisi Psikologis</span><span class="kpi-value">' + (latestP ? esc(latestP.mood) : '-') + '</span><span class="kpi-note">Stres: ' + (latestP ? latestP.stressLevel + '/5' : '-') + ' &bull; Tidur: ' + (latestP ? latestP.sleepQuality + '/5' : '-') + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Kepatuhan Vitamin</span><span class="kpi-value">' + adherence.todayPct + '%</span><span class="kpi-note">' + adherence.todayTaken + '/' + adherence.todayTotal + ' hari ini &bull; ANC: ' + (nextAnc ? esc(nextAnc.visitCode) + ' (' + esc(nextAnc.date) + ')' : '-') + '</span></div>' +
      '  </div>' +
      actionPanelHtml +
      '  <div class="grid-2">' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Grafik Tren Berat Badan</h3></div>' + weightChart + '</div>' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Grafik Tren Tekanan Darah</h3></div>' + bpChart + '</div>' +
      '  </div>' +
      '  <div class="grid-2">' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Catatan Edukasi Nakes</h3></div>' + feedbackListHtml + '</div>' +
      '    <div class="card"><div class="card-header"><h3 class="card-title">Observasi &amp; Dukungan Suami</h3></div>' + husbandNotesHtml + '</div>' +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header"><h3 class="card-title">Riwayat Pemantauan Kesehatan Terbaru</h3></div>' +
      '    <div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal &amp; Sumber</th><th>Data Objektif</th><th>Keluhan &amp; Catatan Subjektif</th></tr></thead><tbody>' + logRows + '</tbody></table></div>' +
      '  </div>' +
      '</div>';

    ui.bindPatientSelectorStrip(container);
    container.querySelectorAll('table [data-select-patient]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.setSelectedPatientId(btn.getAttribute('data-select-patient'));
      });
    });

    var hlForm = document.getElementById('form-health-log');
    if (hlForm) {
      hlForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var checked = Array.prototype.slice
          .call(hlForm.querySelectorAll('input[name="complaint"]:checked'))
          .map(function (el) { return el.value; });
        store.addHealthLog(bumilId, {
          gestationalWeeks: document.getElementById('hl-weeks').value,
          weightKg: document.getElementById('hl-weight').value,
          bpSys: document.getElementById('hl-sys').value,
          bpDia: document.getElementById('hl-dia').value,
          tfuCm: document.getElementById('hl-tfu').value,
          djjBpm: document.getElementById('hl-djj').value,
          lilaCm: document.getElementById('hl-lila').value,
          hb: document.getElementById('hl-hb').value,
          complaints: checked,
          severity: document.getElementById('hl-severity').value,
          feelingNote: document.getElementById('hl-note').value
        });
        ui.showToast('Catatan kesehatan tersimpan & tersinkronisasi ke Suami & Nakes.');
      });
    }

    var hnForm = document.getElementById('form-husband-note');
    if (hnForm) {
      hnForm.addEventListener('submit', function (e) {
        e.preventDefault();
        store.addHusbandNote(bumilId, {
          observation: document.getElementById('hn-obs').value,
          supportGiven: document.getElementById('hn-sup').value
        });
        ui.showToast('Catatan dukungan Suami terkirim ke Istri & Nakes.');
      });
    }

    var nfForm = document.getElementById('form-nakes-feedback');
    if (nfForm) {
      nfForm.addEventListener('submit', function (e) {
        e.preventDefault();
        store.addNakesFeedback(bumilId, {
          category: document.getElementById('nf-cat').value,
          message: document.getElementById('nf-msg').value
        });
        ui.showToast('Catatan edukasi Nakes terkirim ke Bumil & Suami.');
      });
    }
  }

  global.BumiluvViews = global.BumiluvViews || {};
  global.BumiluvViews.dashboard = { render: render };
})(window);
