/* ==========================================================================
   HiBumil — Profil Lengkap
   Menampilkan & mengelola: Inisial, Usia Kehamilan, Peran, Relasi Akun
   Pendamping, HPHT (Hari Pertama Haid Terakhir), dan Fasilitas Kesehatan.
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
        '<div class="card-pink">' +
        '  <div class="card-header"><h2 class="card-title">Relasi Akun Pendamping &amp; Data Kehamilan</h2></div>' +
        '  <div class="grid-2" style="margin-bottom:16px;">' +
        '    <div class="card" style="border-color:var(--pink-soft);">' +
        '      <div style="font-size:11.5px;color:var(--text-muted);font-weight:800;">KODE KONEKSI PENDAMPING (SUAMI)</div>' +
        '      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px;flex-wrap:wrap;">' +
        '        <span style="font-size:24px;font-weight:900;color:var(--rose-deep);letter-spacing:0.06em;">' + esc(user.pairingCode) + '</span>' +
        '        <button type="button" id="copy-pairing-code" class="btn btn-primary btn-sm">Salin Kode</button>' +
        '      </div>' +
        '      <div style="font-size:12.5px;color:var(--text-secondary);margin-top:8px;">Bagikan kode ini ke suami agar bisa melihat seluruh perkembangan kehamilan Anda.</div>' +
        '    </div>' +
        '    <div class="card">' +
        '      <div style="font-size:11.5px;color:var(--text-muted);font-weight:800;">STATUS RELASI AKUN PENDAMPING</div>' +
        '      <div style="margin-top:8px;font-size:13.8px;">' +
        (husbands.length
          ? husbands.map(function (h) {
              return '<div style="margin-bottom:5px;"><strong>' + esc(h.initial ? (h.initial + ' • ') : '') + esc(h.name) + '</strong> (<code>@' + esc(h.username) + '</code>) <span class="badge badge-sage">Terhubung</span></div>';
            }).join('')
          : '<span class="badge badge-amber">Belum ada akun Suami yang terhubung</span>') +
        '      </div>' +
        '      <div style="font-size:12.5px;color:var(--text-secondary);margin-top:8px;">Pemantauan Tenaga Kesehatan: <span class="badge badge-sage">Aktif di Panel Petugas</span></div>' +
        '    </div>' +
        '  </div>' +
        '  <form id="form-update-profile" class="form-grid">' +
        '    <div class="form-group"><label class="form-label" for="prof-initial">Inisial</label><input class="form-control" id="prof-initial" type="text" maxlength="10" value="' + esc(user.initial || '') + '" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="prof-facility">Fasilitas Kesehatan</label><input class="form-control" id="prof-facility" type="text" value="' + esc(user.healthFacility || global.HiBumilSeed.DEFAULT_FACILITY) + '" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="prof-hpht">HPHT (Hari Pertama Haid Terakhir)</label><input class="form-control" id="prof-hpht" type="date" value="' + esc(user.hpht || '') + '" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="prof-height">Tinggi Badan (cm)</label><input class="form-control" id="prof-height" type="number" min="130" max="195" value="' + esc(user.heightCm || 158) + '" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="prof-age">Usia Ibu (Tahun)</label><input class="form-control" id="prof-age" type="number" min="15" max="55" value="' + esc(user.age || '') + '" /></div>' +
        '    <div class="form-group" style="display:flex;align-items:flex-end;"><button type="submit" class="btn btn-primary" style="width:100%;">Simpan Perubahan Profil</button></div>' +
        '  </form>' +
        '  <div style="font-size:12.5px;color:var(--text-secondary);margin-top:8px;">Saat HPHT diperbarui, tanggal jadwal kunjungan ANC K1–K6 yang belum selesai otomatis ikut dihitung ulang.</div>' +
        '</div>';
    } else if (user.role === 'suami') {
      companionCardHtml =
        '<div class="card">' +
        '  <div class="card-header"><h2 class="card-title">Relasi Akun Pendamping (Ibu Hamil)</h2></div>' +
        '  <div class="card-cream" style="margin-bottom:14px;">' +
        '    <div><strong>Status Relasi:</strong> ' + (bumilRef ? '<span class="badge badge-sage">Terhubung</span>' : '<span class="badge badge-amber">Belum Terhubung</span>') + '</div>' +
        '    <div style="margin-top:6px;"><strong>Nama Istri:</strong> ' + (bumilRef ? esc(bumilRef.name) + ' (' + esc(bumilRef.initial || '-') + ') &bull; ' + gestWeeks + ' minggu' : '-') + '</div>' +
        '    <div style="margin-top:6px;"><strong>HPHT Istri:</strong> ' + esc(bumilRef && bumilRef.hpht ? bumilRef.hpht : '-') + ' &bull; <strong>HPL:</strong> ' + esc(hpl) + '</div>' +
        '    <div style="margin-top:6px;"><strong>Fasilitas Kesehatan:</strong> ' + esc((bumilRef && bumilRef.healthFacility) || user.healthFacility || global.HiBumilSeed.DEFAULT_FACILITY) + '</div>' +
        '  </div>' +
        '  <form id="form-profile-link-wife" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;">' +
        '    <div class="form-group" style="margin-bottom:0;flex:1;min-width:220px;">' +
        '      <label class="form-label" for="prof-wife-code">' + (bumilRef ? 'Perbarui Kode Koneksi Istri' : 'Masukkan Kode Koneksi dari Istri') + '</label>' +
        '      <input class="form-control" id="prof-wife-code" type="text" value="' + esc(user.linkedPairingCode || '') + '" placeholder="Contoh: HB-YU4829" required />' +
        '    </div>' +
        '    <button type="submit" class="btn btn-primary">Simpan Kode Koneksi</button>' +
        '  </form>' +
        '</div>';
    } else {
      var totalPatients = store.getUsersByRole('bumil').length;
      companionCardHtml =
        '<div class="card">' +
        '  <div class="card-header"><div><h2 class="card-title">Profil Fasilitas &amp; Panel Petugas</h2><p class="card-subtitle">Kelola identitas fasilitas kesehatan Anda atau export rekapitulasi pasien ke Excel.</p></div></div>' +
        '  <form id="form-update-profile" class="form-grid" style="margin-bottom:14px;">' +
        '    <div class="form-group"><label class="form-label" for="prof-initial">Inisial</label><input class="form-control" id="prof-initial" type="text" maxlength="10" value="' + esc(user.initial || '') + '" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="prof-facility">Fasilitas Kesehatan</label><input class="form-control" id="prof-facility" type="text" value="' + esc(user.healthFacility || global.HiBumilSeed.DEFAULT_FACILITY) + '" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="prof-unit">Unit / Profesi</label><input class="form-control" id="prof-unit" type="text" value="' + esc(user.unit || 'Poli KIA') + '" required /></div>' +
        '    <div class="form-group" style="display:flex;align-items:flex-end;"><button type="submit" class="btn btn-primary" style="width:100%;">Simpan Profil Petugas</button></div>' +
        '  </form>' +
        '  <div class="card-cream" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">' +
        '    <div><strong>Total Ibu Hamil Terpantau:</strong> ' + totalPatients + ' pasien</div>' +
        '    <div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '      <button type="button" id="profile-goto-staff" class="btn btn-soft btn-sm">Buka Panel Petugas</button>' +
        '      <button type="button" id="profile-export-excel" class="btn btn-excel btn-sm">Convert Semua ke Excel (.xls)</button>' +
        '    </div>' +
        '  </div>' +
        '</div>';
    }

    container.innerHTML =
      '<div class="stack-md">' +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <div>' +
      '        <h2 class="card-title">Ringkasan Identitas &amp; Profil Akun</h2>' +
      '        <p class="card-subtitle">Data utama sesuai standar profil HiBumil.</p>' +
      '      </div>' +
      '      <span class="badge badge-pink">' + esc(roleLabel) + '</span>' +
      '    </div>' +
      '    <div class="grid-3">' +
      '      <div class="card-cream"><div style="font-size:11.5px;color:var(--text-muted);font-weight:700;">INISIAL &amp; NAMA</div><div style="font-size:17px;font-weight:800;">' + esc(user.initial || '-') + ' &bull; ' + esc(user.name) + '</div><div class="user-id">@' + esc(user.username) + ' (' + esc(user.id) + ')</div></div>' +
      '      <div class="card-cream"><div style="font-size:11.5px;color:var(--text-muted);font-weight:700;">USIA KEHAMILAN</div><div style="font-size:17px;font-weight:800;">' + (gestWeeks ? (gestWeeks + ' Minggu (' + esc(store.getTrimester(gestWeeks)) + ')') : '-') + '</div><div class="user-id">HPL: ' + esc(hpl) + '</div></div>' +
      '      <div class="card-cream"><div style="font-size:11.5px;color:var(--text-muted);font-weight:700;">PERAN</div><div style="font-size:17px;font-weight:800;">' + esc(roleLabel) + '</div><div class="user-id">' + (user.role === 'nakes' ? esc(user.unit || '') : 'Tersinkronisasi') + '</div></div>' +
      '      <div class="card-cream"><div style="font-size:11.5px;color:var(--text-muted);font-weight:700;">RELASI AKUN PENDAMPING</div><div style="font-size:15px;font-weight:800;">' +
      (user.role === 'bumil'
        ? (store.getHusbandsForBumil(user.id).length ? store.getHusbandsForBumil(user.id).map(function (h) { return esc(h.name); }).join(', ') : 'Belum tertaut (' + esc(user.pairingCode) + ')')
        : (user.role === 'suami' ? (bumilRef ? esc(bumilRef.name) : 'Belum tertaut') : store.getUsersByRole('bumil').length + ' Ibu Hamil')) +
      '      </div></div>' +
      '      <div class="card-cream"><div style="font-size:11.5px;color:var(--text-muted);font-weight:700;">HPHT</div><div style="font-size:17px;font-weight:800;">' + esc(bumilRef && bumilRef.hpht ? bumilRef.hpht : '-') + '</div><div class="user-id">Hari Pertama Haid Terakhir</div></div>' +
      '      <div class="card-cream"><div style="font-size:11.5px;color:var(--text-muted);font-weight:700;">FASILITAS KESEHATAN</div><div style="font-size:15.5px;font-weight:800;">' + esc((bumilRef && bumilRef.healthFacility) || user.healthFacility || global.HiBumilSeed.DEFAULT_FACILITY) + '</div></div>' +
      '    </div>' +
      '  </div>' +
      companionCardHtml +
      ui.renderHotlineCard({ urgent: false, title: 'Hotline ' + global.HiBumilSeed.HOTLINE.name }) +
      '  <div class="grid-2">' +
      '    <div class="card">' +
      '      <div class="card-header"><h2 class="card-title">Ubah Password / PIN</h2></div>' +
      '      <form id="form-change-pin">' +
      '        <div class="form-group"><label class="form-label" for="old-pin">Password / PIN Saat Ini</label><input class="form-control" id="old-pin" type="password" required /></div>' +
      '        <div class="form-group"><label class="form-label" for="new-pin">Password / PIN Baru (min. 4 karakter)</label><input class="form-control" id="new-pin" type="password" minlength="4" required /></div>' +
      '        <button type="submit" class="btn btn-primary">Simpan Password / PIN Baru</button>' +
      '      </form>' +
      '    </div>' +
      '    <div class="card-cream">' +
      '      <div class="card-header"><h2 class="card-title">Keluar Akun</h2></div>' +
      '      <p style="font-size:13.5px;color:var(--text-secondary);margin-top:0;">Keluar dari akun <strong>' + esc(user.name) + '</strong> untuk berpindah akun di halaman Login.</p>' +
      '      <button type="button" id="profile-logout-btn" class="btn btn-danger">Logout dari Akun Ini</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    var copyBtn = document.getElementById('copy-pairing-code');
    if (copyBtn && user.pairingCode) {
      copyBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(user.pairingCode).then(function () {
            ui.showToast('Kode Koneksi ' + user.pairingCode + ' disalin!');
          });
        } else {
          ui.showToast('Kode Koneksi: ' + user.pairingCode);
        }
      });
    }

    var profForm = document.getElementById('form-update-profile');
    if (profForm) {
      profForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var payload = {
          initial: document.getElementById('prof-initial').value,
          healthFacility: document.getElementById('prof-facility').value
        };
        if (user.role === 'bumil') {
          payload.hpht = document.getElementById('prof-hpht').value;
          payload.heightCm = document.getElementById('prof-height').value;
          payload.age = document.getElementById('prof-age').value;
        }
        if (user.role === 'nakes') {
          payload.unit = document.getElementById('prof-unit').value;
        }
        store.updateProfile(payload);
        ui.showToast('Perubahan profil berhasil disimpan!');
      });
    }

    var linkWifeForm = document.getElementById('form-profile-link-wife');
    if (linkWifeForm) {
      linkWifeForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.linkSuamiToWife(document.getElementById('prof-wife-code').value);
        if (!res.ok) ui.showToast(res.message);
        else ui.showToast('Berhasil terhubung dengan ' + res.wife.name + '!');
      });
    }

    var gotoStaff = document.getElementById('profile-goto-staff');
    if (gotoStaff) gotoStaff.addEventListener('click', function () { global.HiBumilApp.navigate('staff'); });

    var excelBtn = document.getElementById('profile-export-excel');
    if (excelBtn && user.role === 'nakes') {
      excelBtn.addEventListener('click', function () {
        var res = store.exportPatientsToExcel(null);
        if (!res.ok) ui.showToast(res.message);
        else ui.showToast('Data ' + res.count + ' pasien berhasil diconvert ke ' + res.filename);
      });
    }

    var pinForm = document.getElementById('form-change-pin');
    if (pinForm) {
      pinForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.updatePin(document.getElementById('old-pin').value, document.getElementById('new-pin').value);
        if (!res.ok) ui.showToast(res.message);
        else { ui.showToast('Password / PIN berhasil diperbarui.'); pinForm.reset(); }
      });
    }

    var logoutBtn = document.getElementById('profile-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        store.logout();
        ui.showToast('Anda telah keluar dari akun.');
      });
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.profile = { render: render };
})(window);
