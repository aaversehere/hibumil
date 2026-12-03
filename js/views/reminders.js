/* ==========================================================================
   BUMILUV — Reminder Obat & Vitamin View
   ========================================================================== */
(function (global) {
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
    var reminders = store.getReminders(bumilId);
    var stats = store.getAdherenceStats(bumilId);
    var today = store.todayIso();

    var listHtml = reminders.length
      ? reminders
          .map(function (r) {
            var taken = store.isReminderTakenOn(r.id, today);
            var actionHtml = isBumil
              ? '<div style="display:flex;gap:8px;align-items:center;">' +
                '  <button type="button" class="btn ' + (taken ? 'btn-soft' : 'btn-primary') + ' btn-sm" data-toggle-rem="' + esc(r.id) + '">' +
                (taken ? '✓ Sudah Diminum' : 'Tandai Sudah Diminum') +
                '  </button>' +
                '  <button type="button" class="btn btn-outline btn-sm" data-del-rem="' + esc(r.id) + '" title="Hapus Pengingat">Hapus</button>' +
                '</div>'
              : '<span class="badge ' + (taken ? 'badge-sage' : 'badge-amber') + '">' + (taken ? '✓ Sudah Diminum Hari Ini' : 'Belum Diceklis Hari Ini') + '</span>';

            return (
              '<div class="card" style="border-left:4px solid ' + (taken ? '#2D8A5B' : 'var(--rose-dusty)') + ';">' +
              '  <div class="card-header" style="margin-bottom:6px;">' +
              '    <div>' +
              '      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
              '        <span class="badge badge-pink">Pukul ' + esc(r.time) + '</span>' +
              '        <h3 class="card-title">' + esc(r.name) + '</h3>' +
              '      </div>' +
              '      <p class="card-subtitle">Dosis simulasi: ' + esc(r.dose) + '</p>' +
              '    </div>' +
              actionHtml +
              '  </div>' +
              '  <div style="font-size:13px;color:var(--text-secondary);">' + esc(r.note || 'Konsumsi sesuai anjuran Bidan/Dokter.') + '</div>' +
              '</div>'
            );
          })
          .join('')
      : '<div class="card"><p style="color:var(--text-muted);margin:0;">Belum ada jadwal pengingat vitamin.</p></div>';

    var addFormHtml = isBumil
      ? '<div class="card">' +
        '  <div class="card-header"><h3 class="card-title">Tambah Pengingat Vitamin / Suplemen</h3></div>' +
        '  <form id="form-add-rem" class="form-grid">' +
        '    <div class="form-group"><label class="form-label" for="rem-name">Nama Vitamin / Suplemen</label><input class="form-control" id="rem-name" type="text" placeholder="Contoh: Vitamin D3" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="rem-dose">Dosis / Takaran</label><input class="form-control" id="rem-dose" type="text" placeholder="Contoh: 1 kapsul" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="rem-time">Jam Pengingat</label><input class="form-control" id="rem-time" type="time" value="09:00" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="rem-note">Catatan Konsumsi</label><input class="form-control" id="rem-note" type="text" placeholder="Contoh: Setelah sarapan pagi" /></div>' +
        '    <div class="form-group full"><button type="submit" class="btn btn-primary">Tambah Pengingat</button></div>' +
        '  </form>' +
        '</div>'
      : '';

    var roleBanner = user.role === 'suami'
      ? '<div class="alert alert-info"><span><strong>Peran Suami Siaga:</strong> Pantau kepatuhan minum TTD &amp; vitamin <strong>' + esc(bumil.initial) + '</strong>. Bantu ingatkan dan siapkan air putih sesuai jam minum.</span></div>'
      : '';

    container.innerHTML =
      '<div class="stack-md">' +
      nakesStrip +
      roleBanner +
      '  <div class="grid-2">' +
      '    <div class="card">' +
      ui.renderRingProgress(stats.todayPct, 'Kepatuhan Hari Ini (' + stats.todayTaken + '/' + stats.todayTotal + ' item)') +
      '    </div>' +
      '    <div class="card">' +
      '      <div style="font-weight:800;font-size:14.5px;margin-bottom:6px;">Rata-Rata Kepatuhan 7 Hari Terakhir</div>' +
      '      <div style="font-size:26px;font-weight:800;color:var(--rose-deep);margin-bottom:8px;">' + stats.weekPct + '%</div>' +
      '      <div class="progress-track"><div class="progress-fill" style="width:' + stats.weekPct + '%;"></div></div>' +
      '      <div style="font-size:12px;color:var(--text-muted);margin-top:6px;">Terpantau otomatis oleh Bumil, Suami, &amp; Nakes.</div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="stack-sm">' + listHtml + '</div>' +
      addFormHtml +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    if (isBumil) {
      container.querySelectorAll('[data-toggle-rem]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          store.toggleReminderCheck(bumilId, btn.getAttribute('data-toggle-rem'));
          ui.showToast('Status konsumsi suplemen diperbarui.');
        });
      });

      container.querySelectorAll('[data-del-rem]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          store.deleteReminder(bumilId, btn.getAttribute('data-del-rem'));
          ui.showToast('Pengingat dihapus.');
        });
      });

      var addForm = document.getElementById('form-add-rem');
      if (addForm) {
        addForm.addEventListener('submit', function (e) {
          e.preventDefault();
          store.addReminder(bumilId, {
            name: document.getElementById('rem-name').value,
            dose: document.getElementById('rem-dose').value,
            time: document.getElementById('rem-time').value,
            note: document.getElementById('rem-note').value
          });
          ui.showToast('Pengingat baru ditambahkan.');
        });
      }
    }
  }

  global.BumiluvViews = global.BumiluvViews || {};
  global.BumiluvViews.reminders = { render: render };
})(window);
