/* ==========================================================================
   HiBumil — Profil (Inisial, Usia Kehamilan, Peran, Relasi, HPHT, Faskes)
   ========================================================================== */
(function (global) {
  function render(container) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;
    var user = store.getCurrentUser();
    if (!user) return;

    var roleLabel = store.getRoleLabel(user.role);
    var bumilRef = user.role === 'bumil'
      ? user
      : (user.role === 'suami' ? store.getUserById(user.linkedBumilId) : null);

    var gestWeeks = bumilRef ? store.calculateGestationalWeeks(bumilRef.hpht) : null;
    var hpl = bumilRef ? store.calculateHpl(bumilRef.hpht) : '-';

    var companionCardHtml = '';
    if (user.role === 'bumil') {
      var husbands = store.getHusbandsForBumil(user.id);
      companionCardHtml =
        '<div class="card">' +
        '  <div class="card-header"><h2 class="card-title">Relasi Pendamping &amp; Data Kehamilan</h2></div>' +
        '  <div class="card-subtle" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:14px;">' +
        '    <div>' +
        '      <div style="font-size:11.5px;color:var(--text-muted);font-weight:600;">KODE KONEKSI SUAMI</div>' +
        '      <div style="font-size:20px;font-weight:800;color:var(--accent);letter-spacing:0.04em;font-family:ui-monospace,monospace;">' + esc(user.pairingCode) + '</div>' +
        (husbands.length ? '<div style="font-size:12px;color:var(--sage-text);margin-top:2px;">Terhubung: ' + husbands.map(function (h) { return esc(h.name); }).join(', ') + '</div>' : '<div style="font-size:12px;color:var(--text-muted);margin-top:2px;">Belum ada akun suami terhubung</div>') +
        '    </div>' +
        '    <button type="button" id="copy-pairing-code" class="btn btn-soft btn-sm">Salin Kode</button>' +
        '  </div>' +
        '  <form id="form-update-profile" class="form-grid">' +
        '    <div class="form-group"><label class="form-label" for="prof-initial">Inisial</label><input class="form-control" id="prof-initial" type="text" maxlength="10" value="' + esc(user.initial || '') + '" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="prof-facility">Fasilitas Kesehatan</label><input class="form-control" id="prof-facility" type="text" value="' + esc(user.healthFacility || global.HiBumilSeed.DEFAULT_FACILITY) + '" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="prof-hpht">HPHT</label><input class="form-control" id="prof-hpht" type="date" value="' + esc(user.hpht || '') + '" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="prof-height">Tinggi Badan (cm)</label><input class="form-control" id="prof-height" type="number" min="130" max="195" value="' + esc(user.heightCm || 158) + '" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="prof-age">Usia (Tahun)</label><input class="form-control" id="prof-age" type="number" min="15" max="55" value="' + esc(user.age || '') + '" /></div>' +
        '    <div class="form-group" style="display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary" style="width:100%;">Simpan Perubahan</button></div>' +
        '  </form>' +
        '</div>';
    } else if (user.role === 'suami') {
      companionCardHtml =
        '<div class="card">' +
        '  <div class="card-header"><h2 class="card-title">Relasi Akun Istri</h2></div>' +
        '  <form id="form-profile-link-wife" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;">' +
        '    <div class="form-group" style="margin-bottom:0;flex:1;min-width:200px;">' +
        '      <label class="form-label" for="prof-wife-code">Kode Koneksi Istri</label>' +
        '      <input class="form-control" id="prof-wife-code" type="text" value="' + esc(user.linkedPairingCode || '') + '" placeholder="HB-YU4829" required />' +
        '    </div>' +
        '    <button type="submit" class="btn btn-primary">Simpan</button>' +
        '  </form>' +
        '</div>';
    } else {
      companionCardHtml =
        '<div class="card">' +
        '  <div class="card-header"><h2 class="card-title">Data Petugas</h2></div>' +
        '  <form id="form-update-profile" class="form-grid">' +
        '    <div class="form-group"><label class="form-label" for="prof-initial">Inisial</label><input class="form-control" id="prof-initial" type="text" maxlength="10" value="' + esc(user.initial || '') + '" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="prof-facility">Fasilitas Kesehatan</label><input class="form-control" id="prof-facility" type="text" value="' + esc(user.healthFacility || global.HiBumilSeed.DEFAULT_FACILITY) + '" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="prof-unit">Unit / Profesi</label><input class="form-control" id="prof-unit" type="text" value="' + esc(user.unit || 'Poli KIA') + '" required /></div>' +
        '    <div class="form-group" style="display:flex;justify-content:flex-end;"><button type="submit" class="btn btn-primary" style="width:100%;">Simpan</button></div>' +
        '  </form>' +
        '  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">' +
        '    <button type="button" id="profile-goto-staff" class="btn btn-outline btn-sm">Panel Petugas</button>' +
        '    <button type="button" id="profile-export-excel" class="btn btn-excel btn-sm">Export Excel</button>' +
        '  </div>' +
        '</div>';
    }

    container.innerHTML =
      '<div class="stack-md">' +
      '  <div class="grid-3">' +
      '    <div class="kpi-card"><span class="kpi-label">Inisial</span><span class="kpi-value">' + esc(user.initial || '-') + '</span><span class="kpi-note">' + esc(user.name) + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Usia Kehamilan</span><span class="kpi-value accent">' + (gestWeeks ? gestWeeks + ' mgg' : '-') + '</span><span class="kpi-note">' + (gestWeeks ? esc(store.getTrimester(gestWeeks)) + ' • HPL ' + esc(hpl) : '-') + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Peran</span><span class="kpi-value" style="font-size:17px;">' + esc(roleLabel) + '</span><span class="kpi-note">@' + esc(user.username) + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Akun Pendamping</span><span class="kpi-value" style="font-size:15px;">' +
      (user.role === 'bumil'
        ? (store.getHusbandsForBumil(user.id).length ? store.getHusbandsForBumil(user.id).map(function (h) { return esc(h.name); }).join(', ') : 'Belum tertaut')
        : (user.role === 'suami' ? (bumilRef ? esc(bumilRef.name) : 'Belum tertaut') : store.getUsersByRole('bumil').length + ' Ibu Hamil')) +
      '    </span><span class="kpi-note">' + (user.role === 'bumil' ? esc(user.pairingCode) : (bumilRef ? esc(bumilRef.pairingCode) : '-')) + '</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">HPHT</span><span class="kpi-value" style="font-size:16px;">' + esc(bumilRef && bumilRef.hpht ? bumilRef.hpht : '-') + '</span><span class="kpi-note">Haid pertama terakhir</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Fasilitas Kesehatan</span><span class="kpi-value" style="font-size:14.5px;">' + esc((bumilRef && bumilRef.healthFacility) || user.healthFacility || global.HiBumilSeed.DEFAULT_FACILITY) + '</span><span class="kpi-note">' + esc(user.id) + '</span></div>' +
      '  </div>' +
      companionCardHtml +
      '  <div class="grid-2">' +
      '    <div class="card">' +
      '      <div class="card-header"><h2 class="card-title">Ubah Password / PIN</h2></div>' +
      '      <form id="form-change-pin">' +
      '        <div class="form-group"><label class="form-label" for="old-pin">PIN Saat Ini</label><input class="form-control" id="old-pin" type="password" required /></div>' +
      '        <div class="form-group"><label class="form-label" for="new-pin">PIN Baru</label><input class="form-control" id="new-pin" type="password" minlength="4" required /></div>' +
      '        <button type="submit" class="btn btn-primary btn-sm">Simpan PIN</button>' +
      '      </form>' +
      '    </div>' +
      '    <div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">' +
      '      <div><h2 class="card-title" style="margin-bottom:4px;">Keluar Akun</h2><p style="font-size:13px;color:var(--text-muted);margin:0;">Keluar dari sesi ' + esc(user.name) + '.</p></div>' +
      '      <button type="button" id="profile-logout-btn" class="btn btn-danger btn-sm" style="align-self:flex-start;">Logout</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    var copyBtn = document.getElementById('copy-pairing-code');
    if (copyBtn && user.pairingCode) {
      copyBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(user.pairingCode).then(function () { ui.showToast('Kode disalin: ' + user.pairingCode); });
        } else {
          ui.showToast('Kode: ' + user.pairingCode);
        }
      });
    }

    var profForm = document.getElementById('form-update-profile');
    if (profForm) {
      profForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var payload = { initial: document.getElementById('prof-initial').value, healthFacility: document.getElementById('prof-facility').value };
        if (user.role === 'bumil') {
          payload.hpht = document.getElementById('prof-hpht').value;
          payload.heightCm = document.getElementById('prof-height').value;
          payload.age = document.getElementById('prof-age').value;
        }
        if (user.role === 'nakes') payload.unit = document.getElementById('prof-unit').value;
        store.updateProfile(payload);
        ui.showToast('Profil diperbarui.');
      });
    }

    var linkWifeForm = document.getElementById('form-profile-link-wife');
    if (linkWifeForm) {
      linkWifeForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.linkSuamiToWife(document.getElementById('prof-wife-code').value);
        ui.showToast(res.ok ? ('Terhubung dengan ' + res.wife.name + '.') : res.message);
      });
    }

    var gotoStaff = document.getElementById('profile-goto-staff');
    if (gotoStaff) gotoStaff.addEventListener('click', function () { global.HiBumilApp.navigate('staff'); });

    var excelBtn = document.getElementById('profile-export-excel');
    if (excelBtn && user.role === 'nakes') {
      excelBtn.addEventListener('click', function () {
        var res = store.exportPatientsToExcel(null);
        ui.showToast(res.ok ? ('Export: ' + res.filename) : res.message);
      });
    }

    var pinForm = document.getElementById('form-change-pin');
    if (pinForm) {
      pinForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.updatePin(document.getElementById('old-pin').value, document.getElementById('new-pin').value);
        ui.showToast(res.ok ? 'PIN diperbarui.' : res.message);
        if (res.ok) pinForm.reset();
      });
    }

    var logoutBtn = document.getElementById('profile-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () { store.logout(); ui.showToast('Keluar dari akun.'); });
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.profile = { render: render };
})(window);
