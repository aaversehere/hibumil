/* ==========================================================================
   BUMILUV — Profil Akun View
   ========================================================================== */
(function (global) {
  function render(container) {
    var store = global.BumiluvStore;
    var esc = store.esc;
    var user = store.getCurrentUser();
    if (!user) return;

    var roleLabels = {
      admin: 'Admin (Pemilik Sistem)',
      nakes: 'Tenaga Kesehatan (Nakes)',
      bumil: 'Ibu Hamil (Bumil)',
      suami: 'Suami Siaga'
    };

    var connectionHtml = '';
    if (user.role === 'bumil') {
      var weeks = store.calculateGestationalWeeks(user.hpht, user.gestationalWeeksOverride);
      var hpl = store.calculateHpl(user.hpht);
      var husbands = store.getUsersByRole('suami').filter(function (s) {
        return s.linkedBumilId === user.id;
      });
      var assignedNakes = store.getUserById(user.assignedNakesId);

      connectionHtml =
        '<div class="card">' +
        '  <div class="card-header"><h2 class="card-title">Data Kehamilan &amp; Koneksi Keluarga</h2></div>' +
        '  <div class="grid-2" style="margin-bottom:14px;">' +
        '    <div class="card-cream">' +
        '      <div style="font-size:12px;color:var(--text-muted);font-weight:700;">KODE PAIRING KELUARGA</div>' +
        '      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:6px;">' +
        '        <span style="font-size:22px;font-weight:800;color:var(--rose-deep);letter-spacing:0.06em;">' + esc(user.pairingCode) + '</span>' +
        '        <button type="button" id="copy-pairing-code" class="btn btn-soft btn-sm">Salin Kode</button>' +
        '      </div>' +
        '      <div style="font-size:12px;color:var(--text-secondary);margin-top:6px;">Bagikan kode ini kepada Suami saat mendaftar agar akun terhubung otomatis.</div>' +
        '    </div>' +
        '    <div class="card-cream">' +
        '      <div style="font-size:12px;color:var(--text-muted);font-weight:700;">STATUS KONEKSI TERKAIT</div>' +
        '      <div style="margin-top:6px;font-size:13.5px;">' +
        '        <div><strong>Suami:</strong> ' + (husbands.length ? husbands.map(function (h) { return esc(h.initial) + ' (<code>' + esc(h.id) + '</code>)'; }).join(', ') : '<span class="badge badge-amber">Belum terhubung</span>') + '</div>' +
        '        <div style="margin-top:6px;"><strong>Nakes Pendamping:</strong> ' + (assignedNakes ? esc(assignedNakes.initial) + ' (<span class="badge badge-sage">Terhubung</span>)' : 'Terhubung ke Portal Nakes') + '</div>' +
        '      </div>' +
        '    </div>' +
        '  </div>' +
        '  <form id="form-update-hpht" class="form-grid">' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="prof-hpht">HPHT (Hari Pertama Haid Terakhir)</label>' +
        '      <input class="form-control" id="prof-hpht" type="date" value="' + esc(user.hpht || '') + '" required />' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="prof-height">Tinggi Badan (cm)</label>' +
        '      <input class="form-control" id="prof-height" type="number" min="130" max="195" value="' + esc(user.heightCm || 158) + '" required />' +
        '    </div>' +
        '    <div class="form-group full" style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">' +
        '      <div><strong>Estimasi Usia Kehamilan:</strong> ' + weeks + ' minggu (' + esc(store.getTrimester(weeks)) + ') &bull; <strong>Perkiraan HPL:</strong> ' + esc(hpl) + '</div>' +
        '      <button type="submit" class="btn btn-primary btn-sm">Perbarui HPHT &amp; TB</button>' +
        '    </div>' +
        '  </form>' +
        '</div>';
    } else if (user.role === 'suami') {
      var wife = store.getUserById(user.linkedBumilId);
      var wifeWeeks = wife ? store.calculateGestationalWeeks(wife.hpht, wife.gestationalWeeksOverride) : '-';
      connectionHtml =
        '<div class="card">' +
        '  <div class="card-header"><h2 class="card-title">Status Pairing Pasangan &amp; Nakes</h2></div>' +
        '  <div class="card-cream">' +
        '    <div><strong>Kode Pairing Terdaftar:</strong> <code>' + esc(user.linkedPairingCode) + '</code></div>' +
        '    <div style="margin-top:6px;"><strong>Pasangan (Ibu Hamil):</strong> ' + (wife ? esc(wife.initial) + ' (<code>' + esc(wife.id) + '</code>) &mdash; Usia Kehamilan ' + wifeWeeks + ' minggu' : '-') + '</div>' +
        '    <div style="margin-top:6px;"><strong>Sinkronisasi Nakes:</strong> <span class="badge badge-sage">Aktif</span> (Catatan dukungan suami dapat dibaca oleh Istri &amp; Nakes)</div>' +
        '  </div>' +
        '</div>';
    } else if (user.role === 'nakes') {
      var totalPatients = store.getUsersByRole('bumil').length;
      connectionHtml =
        '<div class="card">' +
        '  <div class="card-header"><h2 class="card-title">Informasi Praktik Simulasi Nakes</h2></div>' +
        '  <div class="card-cream">' +
        '    <div><strong>Peran/Profesi:</strong> ' + esc(user.specialty || 'Tenaga Kesehatan') + '</div>' +
        '    <div style="margin-top:6px;"><strong>Pasien Terhubung:</strong> ' + totalPatients + ' Ibu Hamil aktif dalam Rekam Medis Simulasi Terpadu</div>' +
        '    <div style="margin-top:6px;"><strong>Hak Akses Khusus:</strong> Kelola Video Edukasi, Catat ANC Terpadu 10T, &amp; Beri Catatan Edukasi Non-Diagnostik.</div>' +
        '  </div>' +
        '</div>';
    }

    container.innerHTML =
      '<div class="stack-md">' +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <div>' +
      '        <h2 class="card-title">Identitas Akun Simulasi (Tanpa Nama Asli)</h2>' +
      '        <p class="card-subtitle">Kepatuhan privasi: hanya inisial dan ID unik yang disimpan.</p>' +
      '      </div>' +
      '      <span class="badge badge-pink">' + esc(roleLabels[user.role] || user.role) + '</span>' +
      '    </div>' +
      '    <div class="grid-3">' +
      '      <div class="card-cream"><div style="font-size:12px;color:var(--text-muted);font-weight:700;">INISIAL</div><div style="font-size:20px;font-weight:800;">' + esc(user.initial) + '</div></div>' +
      '      <div class="card-cream"><div style="font-size:12px;color:var(--text-muted);font-weight:700;">ID UNIK</div><div style="font-size:20px;font-weight:800;"><code>' + esc(user.id) + '</code></div></div>' +
      '      <div class="card-cream"><div style="font-size:12px;color:var(--text-muted);font-weight:700;">TERDAFTAR SEJAK</div><div style="font-size:18px;font-weight:800;">' + esc(user.createdAt || '-') + '</div></div>' +
      '    </div>' +
      '  </div>' +
      connectionHtml +
      '  <div class="grid-2">' +
      '    <div class="card">' +
      '      <div class="card-header"><h2 class="card-title">Ganti PIN / Password</h2></div>' +
      '      <form id="form-change-pin">' +
      '        <div class="form-group">' +
      '          <label class="form-label" for="old-pin">PIN Saat Ini</label>' +
      '          <input class="form-control" id="old-pin" type="password" required />' +
      '        </div>' +
      '        <div class="form-group">' +
      '          <label class="form-label" for="new-pin">PIN Baru (min. 4 karakter)</label>' +
      '          <input class="form-control" id="new-pin" type="password" minlength="4" required />' +
      '        </div>' +
      '        <button type="submit" class="btn btn-primary">Simpan PIN Baru</button>' +
      '      </form>' +
      '    </div>' +
      '    <div class="card-cream">' +
      '      <div class="card-header"><h2 class="card-title">Keluar Akun</h2></div>' +
      '      <p style="font-size:13.5px;color:var(--text-secondary);margin-top:0;">Data simulasi tetap tersimpan di browser (<code>localStorage</code>) sehingga Anda dapat beralih role untuk menguji sinkronisasi antar-akun.</p>' +
      '      <button type="button" id="profile-logout-btn" class="btn btn-danger">Keluar dari Akun Ini</button>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    var copyBtn = document.getElementById('copy-pairing-code');
    if (copyBtn && user.pairingCode) {
      copyBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(user.pairingCode).then(function () {
            global.BumiluvUI.showToast('Kode pairing ' + user.pairingCode + ' disalin!');
          });
        } else {
          global.BumiluvUI.showToast('Kode pairing Anda: ' + user.pairingCode);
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
        global.BumiluvUI.showToast('HPHT dan Tinggi Badan diperbarui.');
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
          global.BumiluvUI.showToast(res.message);
        } else {
          global.BumiluvUI.showToast('PIN berhasil diperbarui.');
          pinForm.reset();
        }
      });
    }

    var logoutBtn = document.getElementById('profile-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        store.logout();
        global.BumiluvUI.showToast('Anda telah keluar.');
      });
    }
  }

  global.BumiluvViews = global.BumiluvViews || {};
  global.BumiluvViews.profile = { render: render };
})(window);
