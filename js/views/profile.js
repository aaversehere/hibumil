/* ==========================================================================
   HiBumil — Profil & Pengaturan Koneksi Akun
   • Panel Pasien: Kode Koneksi untuk Suami & Data Dasar Kehamilan
   • Panel Suami: Status Koneksi Istri & Tautkan Kode Koneksi
   • Panel Perawat: Profil Perawat & Convert Rekap Pasien ke Excel (.xls)
   ========================================================================== */
(function (global) {
  function render(container) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;
    var user = store.getCurrentUser();
    if (!user) return;

    var roleLabels = {
      bumil: 'Pasien (Ibu Hamil)',
      suami: 'Suami',
      perawat: 'Perawat'
    };

    var roleSpecificHtml = '';
    if (user.role === 'bumil') {
      var weeks = store.calculateGestationalWeeks(user.hpht);
      var hpl = store.calculateHpl(user.hpht);
      var husbands = store.getHusbandsForBumil(user.id);

      roleSpecificHtml =
        '<div class="card-pink">' +
        '  <div class="card-header"><h2 class="card-title">Kode Koneksi Suami &amp; Data Kehamilan</h2></div>' +
        '  <div class="grid-2" style="margin-bottom:16px;">' +
        '    <div class="card" style="border-color:var(--pink-soft);">' +
        '      <div style="font-size:12px;color:var(--text-muted);font-weight:800;">KODE KONEKSI UNTUK SUAMI</div>' +
        '      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px;flex-wrap:wrap;">' +
        '        <span style="font-size:24px;font-weight:900;color:var(--rose-deep);letter-spacing:0.06em;">' + esc(user.pairingCode) + '</span>' +
        '        <button type="button" id="copy-pairing-code" class="btn btn-primary btn-sm">Salin Kode Koneksi</button>' +
        '      </div>' +
        '      <div style="font-size:12.5px;color:var(--text-secondary);margin-top:8px;">Berikan kode ini kepada suami Anda agar ia dapat melihat perkembangan kehamilan Anda di <strong>Panel Suami</strong>.</div>' +
        '    </div>' +
        '    <div class="card">' +
        '      <div style="font-size:12px;color:var(--text-muted);font-weight:800;">STATUS KONEKSI SUAMI</div>' +
        '      <div style="margin-top:8px;font-size:14px;">' +
        (husbands.length
          ? husbands.map(function (h) {
              return '<div style="margin-bottom:4px;"><strong>' + esc(h.name) + '</strong> (<code>@' + esc(h.username) + '</code>) <span class="badge badge-sage">Terhubung</span></div>';
            }).join('')
          : '<span class="badge badge-amber">Belum ada akun Suami yang menautkan kode ini</span>') +
        '      </div>' +
        '      <div style="font-size:12.5px;color:var(--text-secondary);margin-top:8px;">Monitoring Perawat: <span class="badge badge-sage">Aktif Otomatis</span></div>' +
        '    </div>' +
        '  </div>' +
        '  <form id="form-update-hpht" class="form-grid">' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="prof-hpht">Tanggal HPHT</label>' +
        '      <input class="form-control" id="prof-hpht" type="date" value="' + esc(user.hpht || '') + '" required />' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="prof-height">Tinggi Badan (cm)</label>' +
        '      <input class="form-control" id="prof-height" type="number" min="130" max="195" value="' + esc(user.heightCm || 158) + '" required />' +
        '    </div>' +
        '    <div class="form-group full" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">' +
        '      <div><strong>Usia Kehamilan:</strong> ' + weeks + ' minggu (' + esc(store.getTrimester(weeks)) + ') &bull; <strong>Perkiraan HPL:</strong> ' + esc(hpl) + '</div>' +
        '      <button type="submit" class="btn btn-primary btn-sm">Simpan Perubahan Data Kehamilan</button>' +
        '    </div>' +
        '  </form>' +
        '</div>';
    } else if (user.role === 'suami') {
      var wife = store.getUserById(user.linkedBumilId);
      var wifeWeeks = wife ? store.calculateGestationalWeeks(wife.hpht) : '-';
      roleSpecificHtml =
        '<div class="card">' +
        '  <div class="card-header"><h2 class="card-title">Koneksi dengan Akun Istri</h2></div>' +
        '  <div class="card-cream" style="margin-bottom:14px;">' +
        '    <div><strong>Status Koneksi:</strong> ' + (wife ? '<span class="badge badge-sage">Terhubung</span>' : '<span class="badge badge-amber">Belum Terhubung</span>') + '</div>' +
        '    <div style="margin-top:6px;"><strong>Nama Istri:</strong> ' + (wife ? esc(wife.name) + ' (' + esc(wife.id) + ') &mdash; Hamil ' + wifeWeeks + ' minggu' : '-') + '</div>' +
        '    <div style="margin-top:6px;"><strong>Kode Koneksi Aktif:</strong> <code>' + esc(user.linkedPairingCode || '-') + '</code></div>' +
        '  </div>' +
        '  <form id="form-profile-link-wife" style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;">' +
        '    <div class="form-group" style="margin-bottom:0;flex:1;min-width:220px;">' +
        '      <label class="form-label" for="prof-wife-code">' + (wife ? 'Perbarui Kode Koneksi Istri' : 'Masukkan Kode Koneksi dari Istri') + '</label>' +
        '      <input class="form-control" id="prof-wife-code" type="text" value="' + esc(user.linkedPairingCode || '') + '" placeholder="Contoh: HB-YU4829" required />' +
        '    </div>' +
        '    <button type="submit" class="btn btn-primary">Simpan Kode Koneksi</button>' +
        '  </form>' +
        '</div>';
    } else if (user.role === 'perawat') {
      var totalPatients = store.getUsersByRole('bumil').length;
      roleSpecificHtml =
        '<div class="card">' +
        '  <div class="card-header">' +
        '    <div>' +
        '      <h2 class="card-title">Informasi Monitoring &amp; Konversi Excel Perawat</h2>' +
        '      <p class="card-subtitle">Ekspor seluruh data perkembangan pasien Ibu Hamil menjadi dokumen Microsoft Excel (<code>.xls</code>).</p>' +
        '    </div>' +
        '  </div>' +
        '  <div class="card-cream" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">' +
        '    <div>' +
        '      <div><strong>Unit Pelayanan:</strong> ' + esc(user.unit || 'Poli KIA') + '</div>' +
        '      <div style="margin-top:4px;"><strong>Total Pasien Terpantau:</strong> ' + totalPatients + ' Ibu Hamil</div>' +
        '    </div>' +
        '    <button type="button" id="profile-export-excel" class="btn btn-excel">Convert Semua Data Pasien ke Excel (.xls)</button>' +
        '  </div>' +
        '</div>';
    }

    container.innerHTML =
      '<div class="stack-md">' +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <div>' +
      '        <h2 class="card-title">Informasi Akun HiBumil</h2>' +
      '        <p class="card-subtitle">Detail identitas akun yang Anda daftarkan.</p>' +
      '      </div>' +
      '      <span class="badge badge-pink">' + esc(roleLabels[user.role] || user.role) + '</span>' +
      '    </div>' +
      '    <div class="grid-3">' +
      '      <div class="card-cream"><div style="font-size:12px;color:var(--text-muted);font-weight:700;">NAMA LENGKAP</div><div style="font-size:18px;font-weight:800;">' + esc(user.name) + '</div></div>' +
      '      <div class="card-cream"><div style="font-size:12px;color:var(--text-muted);font-weight:700;">USERNAME &amp; ID</div><div style="font-size:16px;font-weight:800;"><code>@' + esc(user.username) + '</code> &bull; <code>' + esc(user.id) + '</code></div></div>' +
      '      <div class="card-cream"><div style="font-size:12px;color:var(--text-muted);font-weight:700;">TANGGAL DAFTAR</div><div style="font-size:18px;font-weight:800;">' + esc(user.createdAt || '-') + '</div></div>' +
      '    </div>' +
      '  </div>' +
      roleSpecificHtml +
      '  <div class="grid-2">' +
      '    <div class="card">' +
      '      <div class="card-header"><h2 class="card-title">Ubah Password / PIN</h2></div>' +
      '      <form id="form-change-pin">' +
      '        <div class="form-group">' +
      '          <label class="form-label" for="old-pin">Password / PIN Saat Ini</label>' +
      '          <input class="form-control" id="old-pin" type="password" required />' +
      '        </div>' +
      '        <div class="form-group">' +
      '          <label class="form-label" for="new-pin">Password / PIN Baru (min. 4 karakter)</label>' +
      '          <input class="form-control" id="new-pin" type="password" minlength="4" required />' +
      '        </div>' +
      '        <button type="submit" class="btn btn-primary">Simpan Password / PIN Baru</button>' +
      '      </form>' +
      '    </div>' +
      '    <div class="card-cream">' +
      '      <div class="card-header"><h2 class="card-title">Keluar Sesi</h2></div>' +
      '      <p style="font-size:13.5px;color:var(--text-secondary);margin-top:0;">Keluar dari akun <strong>' + esc(user.name) + '</strong> untuk beralih ke akun lain di halaman Login HiBumil.</p>' +
      '      <button type="button" id="profile-logout-btn" class="btn btn-danger">Logout dari Akun Ini</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    var copyBtn = document.getElementById('copy-pairing-code');
    if (copyBtn && user.pairingCode) {
      copyBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(user.pairingCode).then(function () {
            ui.showToast('Kode Koneksi ' + user.pairingCode + ' berhasil disalin!');
          });
        } else {
          ui.showToast('Kode Koneksi: ' + user.pairingCode);
        }
      });
    }

    var hphtForm = document.getElementById('form-update-hpht');
    if (hphtForm) {
      hphtForm.addEventListener('submit', function (e) {
        e.preventDefault();
        store.updateBumilHpht(
          document.getElementById('prof-hpht').value,
          document.getElementById('prof-height').value
        );
        ui.showToast('Data kehamilan berhasil diperbarui.');
      });
    }

    var linkWifeForm = document.getElementById('form-profile-link-wife');
    if (linkWifeForm) {
      linkWifeForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.linkSuamiToWife(document.getElementById('prof-wife-code').value);
        if (!res.ok) {
          ui.showToast(res.message);
        } else {
          ui.showToast('Berhasil terhubung dengan istri: ' + res.wife.name + '!');
        }
      });
    }

    var excelBtn = document.getElementById('profile-export-excel');
    if (excelBtn && user.role === 'perawat') {
      excelBtn.addEventListener('click', function () {
        var res = store.exportPatientsToExcel(null);
        if (!res.ok) {
          ui.showToast(res.message);
        } else {
          ui.showToast('Data ' + res.count + ' pasien berhasil diconvert ke Excel (' + res.filename + ').');
        }
      });
    }

    var pinForm = document.getElementById('form-change-pin');
    if (pinForm) {
      pinForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.updatePin(
          document.getElementById('old-pin').value,
          document.getElementById('new-pin').value
        );
        if (!res.ok) {
          ui.showToast(res.message);
        } else {
          ui.showToast('Password / PIN berhasil diperbarui.');
          pinForm.reset();
        }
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
