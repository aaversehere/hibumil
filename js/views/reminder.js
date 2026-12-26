/* ==========================================================================
   HiBumil — Modul Reminder (Kunjungan ANC K1–K6 & Pengingat Minum Obat)
   • Ibu Hamil: Atur tanggal jadwal ANC, tambah/hapus obat, centang diminum
   • Suami & Tenaga Kesehatan: Read-Only memantau kepatuhan obat & jadwal ANC
   ========================================================================== */
(function (global) {
  function countdownLabel(days) {
    if (days === null || days === undefined) return '-';
    if (days < 0) return 'Terlewat ' + Math.abs(days) + ' hari';
    if (days === 0) return 'Hari Ini!';
    return 'H-' + days + ' (' + days + ' hari lagi)';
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
    var visits = store.getAncVisits(bumilId);
    var nextAnc = store.getNextAncVisit(bumilId);
    var medSummary = store.getMedTodaySummary(bumilId);
    var compliance7 = store.getMedComplianceHistory(bumilId, 7);

    var ancCards = visits.map(function (v) {
      var days = store.diffDaysFromToday(v.date);
      var isDone = v.status === 'Selesai';
      var isNext = nextAnc && nextAnc.id === v.id;
      var statusBadge = isDone
        ? '<span class="badge badge-sage">✓ Selesai</span>'
        : (days !== null && days < 0
            ? '<span class="badge badge-coral">' + esc(countdownLabel(days)) + '</span>'
            : '<span class="badge ' + (isNext ? 'badge-pink' : 'badge-cream') + '">' + esc(countdownLabel(days)) + '</span>');

      return (
        '<div class="med-item" style="' + (isNext ? 'border-color:var(--rose-dusty);background:var(--pink-mist);' : (isDone ? 'background:var(--sage-bg);border-color:#B4DCC6;' : '')) + '">' +
        '  <div>' +
        '    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '      <span class="badge badge-pink">' + esc(v.visitCode) + '</span>' +
        '      <strong>' + esc(v.trimester) + ' (Minggu ke-' + v.scheduledWeek + ')</strong>' +
        statusBadge +
        '    </div>' +
        '    <div style="font-size:12.5px;color:var(--text-secondary);margin-top:3px;">Tanggal rencana: <strong>' + esc(v.date) + '</strong> &bull; ' + esc(v.locationName || global.HiBumilSeed.DEFAULT_FACILITY) + '</div>' +
        '  </div>' +
        '  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
        (isPasien && !isDone
          ? '<input type="date" class="form-control" style="padding:5px 8px;font-size:12.5px;width:auto;" value="' + esc(v.date) + '" data-anc-date-edit="' + esc(v.id) + '" />' +
            '<button type="button" class="btn btn-primary btn-sm" data-goto-anc="1">Isi ANC 10T</button>'
          : '') +
        '  </div>' +
        '</div>'
      );
    }).join('');

    var medItemsHtml = medSummary.items.length
      ? medSummary.items.map(function (m) {
          return (
            '<div class="med-item ' + (m.takenToday ? 'taken' : '') + '">' +
            '  <div>' +
            '    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
            '      <span class="med-time-pill">⏰ ' + esc(m.time) + '</span>' +
            '      <strong>' + esc(m.name) + '</strong>' +
            '      <span class="badge badge-cream">' + esc(m.dose) + '</span>' +
            '    </div>' +
            '    <div style="font-size:12.2px;color:var(--text-secondary);margin-top:3px;">' + esc(m.frequency) + (m.note ? ' &bull; ' + esc(m.note) : '') + '</div>' +
            '  </div>' +
            '  <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">' +
            (isPasien
              ? '<button type="button" class="btn ' + (m.takenToday ? 'btn-soft' : 'btn-primary') + ' btn-sm" data-toggle-med="' + esc(m.id) + '">' + (m.takenToday ? '✓ Sudah Diminum' : 'Tandai Diminum') + '</button>' +
                '<button type="button" class="btn btn-outline btn-sm" data-del-med="' + esc(m.id) + '">Hapus</button>'
              : '<span class="badge ' + (m.takenToday ? 'badge-sage' : 'badge-amber') + '">' + (m.takenToday ? '✓ Diminum Hari Ini' : 'Belum Diminum') + '</span>') +
            '  </div>' +
            '</div>'
          );
        }).join('')
      : '<p style="margin:0;color:var(--text-muted);font-size:13px;">Belum ada jadwal pengingat obat.</p>';

    var addMedFormHtml = isPasien
      ? '<form id="form-add-med" class="card-cream" style="margin-top:14px;">' +
        '  <div style="font-weight:800;font-size:14px;margin-bottom:10px;">+ Tambah Pengingat Obat / Suplemen Baru</div>' +
        '  <div class="form-grid">' +
        '    <div class="form-group"><label class="form-label">Nama Obat / Suplemen</label><input class="form-control" id="med-name" type="text" placeholder="Contoh: Vitamin D3" required /></div>' +
        '    <div class="form-group"><label class="form-label">Dosis</label><input class="form-control" id="med-dose" type="text" placeholder="Contoh: 1 kapsul" required /></div>' +
        '    <div class="form-group"><label class="form-label">Jam Minum</label><input class="form-control" id="med-time" type="time" value="08:00" required /></div>' +
        '    <div class="form-group"><label class="form-label">Frekuensi</label><input class="form-control" id="med-freq" type="text" value="1x sehari" /></div>' +
        '    <div class="form-group full"><label class="form-label">Catatan (Opsional)</label><input class="form-control" id="med-note" type="text" placeholder="Contoh: Diminum sesudah makan" /></div>' +
        '  </div>' +
        '  <button type="submit" class="btn btn-primary btn-sm">Simpan Pengingat Obat</button>' +
        '</form>'
      : '';

    var compStrip = compliance7.map(function (d) {
      var bg = d.pct >= 100 ? 'var(--sage-bg)' : d.pct > 0 ? 'var(--amber-bg)' : 'var(--cream-surface)';
      var color = d.pct >= 100 ? 'var(--sage-text)' : d.pct > 0 ? 'var(--amber-text)' : 'var(--text-muted)';
      return (
        '<div style="flex:1;min-width:68px;padding:8px 6px;border-radius:10px;background:' + bg + ';color:' + color + ';text-align:center;border:1px solid var(--cream-border);">' +
        '  <div style="font-size:11px;font-weight:700;">' + esc(d.date.slice(5)) + '</div>' +
        '  <div style="font-size:13px;font-weight:900;">' + d.taken + '/' + d.total + '</div>' +
        '</div>'
      );
    }).join('');

    container.innerHTML =
      '<div class="stack-md">' +
      nurseStrip +
      '  <div class="grid-2">' +
      '    <div class="kpi-card">' +
      '      <span class="kpi-label">Kunjungan ANC Berikutnya</span>' +
      '      <span class="kpi-value">' + (nextAnc ? (esc(nextAnc.visitCode) + ' • ' + esc(nextAnc.date)) : 'Semua Selesai') + '</span>' +
      '      <span class="kpi-note">' + (nextAnc ? esc(countdownLabel(store.diffDaysFromToday(nextAnc.date))) : '6 dari 6 kunjungan telah dilengkapi') + '</span>' +
      '    </div>' +
      '    <div class="kpi-card">' +
      '      <span class="kpi-label">Kepatuhan Obat Hari Ini</span>' +
      '      <span class="kpi-value">' + medSummary.taken + ' / ' + medSummary.total + ' (' + medSummary.pct + '%)</span>' +
      '      <span class="kpi-note">' + (medSummary.remaining > 0 ? medSummary.remaining + ' obat belum diminum hari ini' : 'Semua obat hari ini sudah diminum ✓') + '</span>' +
      '    </div>' +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <div>' +
      '        <h2 class="card-title">1. Reminder Kunjungan ANC (K1–K6)</h2>' +
      '        <p class="card-subtitle">' + (isPasien ? 'Sesuaikan tanggal rencana bila ada perubahan jadwal dari puskesmas/bidan.' : 'Jadwal kunjungan ANC ibu hamil (Read-Only).') + '</p>' +
      '      </div>' +
      '    </div>' +
      ancCards +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <div>' +
      '        <h2 class="card-title">2. Reminder Minum Obat &amp; Suplemen</h2>' +
      '        <p class="card-subtitle">Kepatuhan 7 hari terakhir untuk ' + esc(bumil.name) + '.</p>' +
      '      </div>' +
      (!isPasien ? '<span class="badge badge-cream">Mode Lihat (Read-Only)</span>' : '') +
      '    </div>' +
      '    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:14px;">' + compStrip + '</div>' +
      medItemsHtml +
      addMedFormHtml +
      '  </div>' +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    if (isPasien) {
      container.querySelectorAll('[data-anc-date-edit]').forEach(function (input) {
        input.addEventListener('change', function () {
          var res = store.updateAncScheduleDate(bumilId, input.getAttribute('data-anc-date-edit'), input.value);
          if (!res.ok) ui.showToast(res.message);
          else ui.showToast('Tanggal rencana kunjungan ANC diperbarui.');
        });
      });

      container.querySelectorAll('[data-goto-anc]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          global.HiBumilApp.navigate('anc');
        });
      });

      container.querySelectorAll('[data-toggle-med]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var res = store.toggleMedTaken(bumilId, btn.getAttribute('data-toggle-med'), store.todayIso());
          if (res.ok) ui.showToast(res.taken ? 'Obat ditandai sudah diminum!' : 'Status minum obat dibatalkan.');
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
            frequency: document.getElementById('med-freq').value,
            note: document.getElementById('med-note').value
          });
          if (!res.ok) ui.showToast(res.message);
          else ui.showToast('Pengingat obat baru ditambahkan!');
        });
      }
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.reminder = { render: render };
})(window);
