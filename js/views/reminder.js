/* ==========================================================================
   HiBumil — Reminder (Jadwal ANC K1–K6 & Pengingat Minum Obat)
   ========================================================================== */
(function (global) {
  function countdownLabel(days) {
    if (days === null || days === undefined) return '-';
    if (days < 0) return 'Terlewat ' + Math.abs(days) + ' hr';
    if (days === 0) return 'Hari ini';
    return 'H-' + days;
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
    var visits = store.getAncVisits(bumilId);
    var nextAnc = store.getNextAncVisit(bumilId);
    var medSummary = store.getMedTodaySummary(bumilId);
    var compliance7 = store.getMedComplianceHistory(bumilId, 7);

    var ancCards = visits.map(function (v) {
      var days = store.diffDaysFromToday(v.date);
      var isDone = v.status === 'Selesai';
      var isNext = nextAnc && nextAnc.id === v.id;
      var statusCls = isDone ? 'badge-sage' : (days !== null && days < 0 ? 'badge-coral' : (isNext ? 'badge-pink' : 'badge-cream'));
      var statusTxt = isDone ? 'Selesai' : countdownLabel(days);

      return (
        '<div class="med-item ' + (isDone ? 'taken' : (isNext ? 'next-highlight' : '')) + '">' +
        '  <div style="min-width:0;">' +
        '    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
        '      <span class="badge badge-pink">' + esc(v.visitCode) + '</span>' +
        '      <strong style="font-size:13.5px;">' + esc(v.trimester) + ' &bull; Mgg ' + v.scheduledWeek + '</strong>' +
        '      <span class="badge ' + statusCls + '">' + esc(statusTxt) + '</span>' +
        '    </div>' +
        '    <div style="font-size:12px;color:var(--text-muted);margin-top:3px;">' + esc(v.date) + '</div>' +
        '  </div>' +
        (isPasien && !isDone
          ? '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
            '  <input type="date" class="form-control" style="padding:5px 8px;font-size:12.5px;width:auto;" value="' + esc(v.date) + '" data-anc-date-edit="' + esc(v.id) + '" />' +
            '  <button type="button" class="btn btn-primary btn-sm" data-goto-anc="1">Isi ANC</button>' +
            '</div>'
          : '') +
        '</div>'
      );
    }).join('');

    var medItemsHtml = medSummary.items.length
      ? medSummary.items.map(function (m) {
          return (
            '<div class="med-item ' + (m.takenToday ? 'taken' : '') + '">' +
            '  <div style="min-width:0;">' +
            '    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
            '      <span class="med-time-pill">' + esc(m.time) + '</span>' +
            '      <strong style="font-size:13.5px;">' + esc(m.name) + '</strong>' +
            '      <span style="font-size:12px;color:var(--text-muted);">' + esc(m.dose) + '</span>' +
            '    </div>' +
            (m.note ? '<div style="font-size:12px;color:var(--text-muted);margin-top:2px;">' + esc(m.note) + '</div>' : '') +
            '  </div>' +
            '  <div style="display:flex;gap:6px;align-items:center;">' +
            (isPasien
              ? '<button type="button" class="btn ' + (m.takenToday ? 'btn-soft' : 'btn-primary') + ' btn-sm" data-toggle-med="' + esc(m.id) + '">' + (m.takenToday ? 'Selesai' : 'Diminum') + '</button>' +
                '<button type="button" class="btn btn-outline btn-sm" data-del-med="' + esc(m.id) + '">Hapus</button>'
              : '<span class="badge ' + (m.takenToday ? 'badge-sage' : 'badge-amber') + '">' + (m.takenToday ? 'Sudah' : 'Belum') + '</span>') +
            '  </div>' +
            '</div>'
          );
        }).join('')
      : '<p style="margin:0;color:var(--text-muted);font-size:13px;">Belum ada jadwal obat.</p>';

    var addMedForm = isPasien
      ? '<form id="form-add-med" class="card-subtle" style="margin-top:12px;">' +
        '  <div style="font-weight:700;font-size:13.5px;margin-bottom:10px;">Tambah Pengingat Obat</div>' +
        '  <div class="form-grid">' +
        '    <div class="form-group"><label class="form-label">Nama Obat</label><input class="form-control" id="med-name" type="text" placeholder="Vitamin D3" required /></div>' +
        '    <div class="form-group"><label class="form-label">Dosis</label><input class="form-control" id="med-dose" type="text" placeholder="1 kapsul" required /></div>' +
        '    <div class="form-group"><label class="form-label">Jam</label><input class="form-control" id="med-time" type="time" value="08:00" required /></div>' +
        '    <div class="form-group"><label class="form-label">Catatan</label><input class="form-control" id="med-note" type="text" placeholder="Sesudah makan" /></div>' +
        '  </div>' +
        '  <button type="submit" class="btn btn-primary btn-sm">Tambah Obat</button>' +
        '</form>'
      : '';

    var compStrip = compliance7.map(function (d) {
      var bg = d.pct >= 100 ? 'var(--sage-bg)' : d.pct > 0 ? 'var(--amber-bg)' : 'var(--bg-canvas)';
      var color = d.pct >= 100 ? 'var(--sage-text)' : d.pct > 0 ? 'var(--amber-text)' : 'var(--text-muted)';
      return (
        '<div style="flex:1;min-width:44px;padding:6px 4px;border-radius:8px;background:' + bg + ';color:' + color + ';text-align:center;border:1px solid var(--border);">' +
        '  <div style="font-size:10.5px;">' + esc(d.date.slice(8)) + '</div>' +
        '  <div style="font-size:12px;font-weight:700;">' + d.taken + '/' + d.total + '</div>' +
        '</div>'
      );
    }).join('');

    container.innerHTML =
      '<div class="stack-md">' +
      nurseStrip +
      '  <div class="grid-2">' +
      '    <div class="kpi-card"><span class="kpi-label">ANC Berikutnya</span><span class="kpi-value accent">' + (nextAnc ? esc(nextAnc.visitCode) : '6/6') + '</span><span class="kpi-note">' + (nextAnc ? esc(nextAnc.date) + ' • ' + esc(countdownLabel(store.diffDaysFromToday(nextAnc.date))) : 'Selesai') + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Obat Hari Ini</span><span class="kpi-value">' + medSummary.taken + '/' + medSummary.total + '</span><span class="kpi-note">' + medSummary.pct + '% selesai</span></div>' +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header"><h2 class="card-title">Kunjungan ANC (K1–K6)</h2></div>' +
      ancCards +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header"><h2 class="card-title">Pengingat Minum Obat</h2><span class="badge badge-cream">7 hari terakhir</span></div>' +
      '    <div style="display:flex;gap:5px;margin-bottom:12px;overflow-x:auto;">' + compStrip + '</div>' +
      medItemsHtml +
      addMedForm +
      '  </div>' +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    if (isPasien) {
      container.querySelectorAll('[data-anc-date-edit]').forEach(function (input) {
        input.addEventListener('change', function () {
          var res = store.updateAncScheduleDate(bumilId, input.getAttribute('data-anc-date-edit'), input.value);
          ui.showToast(res.ok ? 'Tanggal ANC diperbarui.' : res.message);
        });
      });
      container.querySelectorAll('[data-goto-anc]').forEach(function (btn) {
        btn.addEventListener('click', function () { global.HiBumilApp.navigate('anc'); });
      });
      container.querySelectorAll('[data-toggle-med]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var res = store.toggleMedTaken(bumilId, btn.getAttribute('data-toggle-med'), store.todayIso());
          if (res.ok) ui.showToast(res.taken ? 'Obat ditandai diminum.' : 'Status dibatalkan.');
        });
      });
      container.querySelectorAll('[data-del-med]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          store.deleteMedReminder(bumilId, btn.getAttribute('data-del-med'));
          ui.showToast('Pengingat obat dihapus.');
        });
      });
      var addForm = document.getElementById('form-add-med');
      if (addForm) {
        addForm.addEventListener('submit', function (e) {
          e.preventDefault();
          var res = store.addMedReminder(bumilId, {
            name: document.getElementById('med-name').value,
            dose: document.getElementById('med-dose').value,
            time: document.getElementById('med-time').value,
            frequency: '1x sehari',
            note: document.getElementById('med-note').value
          });
          ui.showToast(res.ok ? 'Pengingat obat ditambahkan.' : res.message);
        });
      }
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.reminder = { render: render };
})(window);
