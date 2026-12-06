/* ==========================================================================
   HiBumil — Auth View (Zero Demo Accounts • Mandatory Sign Up Before Login)
   Supports 3 Roles: Pasien (Ibu Hamil), Suami, Perawat
   ========================================================================== */
(function (global) {
  var currentTab = 'signup'; // Default to 'signup' when no users exist yet, or 'login'
  var selectedRole = 'bumil'; // 'bumil' | 'suami' | 'perawat'
  var prefillLoginId = '';
  var signupSuccessBanner = '';
  var initializedDefaultTab = false;

  function render(container) {
    var store = global.HiBumilStore;
    var esc = store.esc;

    if (!initializedDefaultTab) {
      var anyUsers =
        store.getUsersByRole('bumil').length +
        store.getUsersByRole('suami').length +
        store.getUsersByRole('perawat').length;
      currentTab = anyUsers > 0 ? 'login' : 'signup';
      initializedDefaultTab = true;
    }

    var roleSelectorHtml =
      '<div class="role-selector-grid" role="radiogroup" aria-label="Pilih Peran Pendaftaran">' +
      '  <button type="button" class="role-select-btn ' + (selectedRole === 'bumil' ? 'active' : '') + '" data-select-role="bumil">' +
      '    <span class="role-select-title">Pasien (Ibu Hamil)</span>' +
      '    <span class="role-select-desc">Isi Psikologis, ANC &amp; Edukasi</span>' +
      '  </button>' +
      '  <button type="button" class="role-select-btn ' + (selectedRole === 'suami' ? 'active' : '') + '" data-select-role="suami">' +
      '    <span class="role-select-title">Suami</span>' +
      '    <span class="role-select-desc">Pantau kehamilan istri</span>' +
      '  </button>' +
      '  <button type="button" class="role-select-btn ' + (selectedRole === 'perawat' ? 'active' : '') + '" data-select-role="perawat">' +
      '    <span class="role-select-title">Perawat</span>' +
      '    <span class="role-select-desc">Monitoring ibu &amp; Excel</span>' +
      '  </button>' +
      '</div>';

    var formHtml = '';
    if (currentTab === 'login') {
      formHtml =
        (signupSuccessBanner
          ? '<div class="alert alert-success" style="margin-bottom:14px;"><span>' + signupSuccessBanner + '</span></div>'
          : '') +
        '<form id="form-login" class="apk-auth-form">' +
        '  <div class="form-group">' +
        '    <label class="form-label" for="login-id">Username atau ID Akun</label>' +
        '    <input class="form-control apk-input" id="login-id" type="text" value="' + esc(prefillLoginId) + '" placeholder="Masukkan username yang sudah didaftarkan" autocomplete="username" required />' +
        '  </div>' +
        '  <div class="form-group">' +
        '    <label class="form-label" for="login-pin">Password / PIN</label>' +
        '    <input class="form-control apk-input" id="login-pin" type="password" placeholder="Masukkan Password / PIN Anda" autocomplete="current-password" required />' +
        '  </div>' +
        '  <div id="auth-error" class="alert alert-danger hidden" style="margin-bottom:12px;"></div>' +
        '  <button type="submit" class="btn btn-primary btn-lg apk-submit-btn">Masuk ke HiBumil</button>' +
        '  <p class="apk-footnote">Belum punya akun? Klik tab <strong>Sign Up (Daftar)</strong> di atas terlebih dahulu.</p>' +
        '</form>';
    } else {
      if (selectedRole === 'bumil') {
        formHtml =
          roleSelectorHtml +
          '<form id="form-reg-pasien" class="apk-auth-form">' +
          '  <div class="form-grid">' +
          '    <div class="form-group">' +
          '      <label class="form-label" for="pasien-name">Nama Ibu Hamil</label>' +
          '      <input class="form-control apk-input" id="pasien-name" type="text" placeholder="Contoh: Ny. Yuni" required />' +
          '    </div>' +
          '    <div class="form-group">' +
          '      <label class="form-label" for="pasien-username">Username Login</label>' +
          '      <input class="form-control apk-input" id="pasien-username" type="text" placeholder="Contoh: yuni2026" required />' +
          '    </div>' +
          '  </div>' +
          '  <div class="form-grid">' +
          '    <div class="form-group">' +
          '      <label class="form-label" for="pasien-hpht">Tanggal HPHT</label>' +
          '      <input class="form-control apk-input" id="pasien-hpht" type="date" value="' + esc(global.HiBumilSeed.isoDateOffset(-84)) + '" required />' +
          '    </div>' +
          '    <div class="form-group">' +
          '      <label class="form-label" for="pasien-height">Tinggi Badan (cm)</label>' +
          '      <input class="form-control apk-input" id="pasien-height" type="number" min="130" max="195" placeholder="Contoh: 158" required />' +
          '    </div>' +
          '  </div>' +
          '  <div class="form-grid">' +
          '    <div class="form-group">' +
          '      <label class="form-label" for="pasien-age">Usia Ibu (Tahun)</label>' +
          '      <input class="form-control apk-input" id="pasien-age" type="number" min="15" max="55" placeholder="Contoh: 27" required />' +
          '    </div>' +
          '    <div class="form-group">' +
          '      <label class="form-label" for="pasien-pin">Buat Password / PIN</label>' +
          '      <input class="form-control apk-input" id="pasien-pin" type="password" minlength="4" placeholder="Minimal 4 karakter" required />' +
          '    </div>' +
          '  </div>' +
          '  <div id="auth-error" class="alert alert-danger hidden" style="margin-bottom:12px;"></div>' +
          '  <button type="submit" class="btn btn-primary btn-lg apk-submit-btn">Sign Up Akun Pasien</button>' +
          '  <p class="apk-footnote">Kode Koneksi untuk Suami akan dibuat otomatis dan dapat dilihat di Panel Pasien setelah Anda Login.</p>' +
          '</form>';
      } else if (selectedRole === 'suami') {
        formHtml =
          roleSelectorHtml +
          '<form id="form-reg-suami" class="apk-auth-form">' +
          '  <div class="form-grid">' +
          '    <div class="form-group">' +
          '      <label class="form-label" for="suami-name">Nama Suami</label>' +
          '      <input class="form-control apk-input" id="suami-name" type="text" placeholder="Contoh: Tn. Andi" required />' +
          '    </div>' +
          '    <div class="form-group">' +
          '      <label class="form-label" for="suami-username">Username Login</label>' +
          '      <input class="form-control apk-input" id="suami-username" type="text" placeholder="Contoh: andi2026" required />' +
          '    </div>' +
          '  </div>' +
          '  <div class="form-group">' +
          '    <label class="form-label" for="suami-code">Kode Koneksi dari Istri (Opsional saat daftar)</label>' +
          '    <input class="form-control apk-input" id="suami-code" type="text" placeholder="Contoh: HB-YU4829 (bisa diisi sekarang atau setelah login)" />' +
          '    <span class="form-hint">Dapatkan Kode Koneksi dari akun Istri di Panel Pasien untuk melihat perkembangan kehamilannya.</span>' +
          '  </div>' +
          '  <div class="form-group">' +
          '    <label class="form-label" for="suami-pin">Buat Password / PIN</label>' +
          '    <input class="form-control apk-input" id="suami-pin" type="password" minlength="4" placeholder="Minimal 4 karakter" required />' +
          '  </div>' +
          '  <div id="auth-error" class="alert alert-danger hidden" style="margin-bottom:12px;"></div>' +
          '  <button type="submit" class="btn btn-primary btn-lg apk-submit-btn">Sign Up Akun Suami</button>' +
          '</form>';
      } else {
        formHtml =
          roleSelectorHtml +
          '<form id="form-reg-perawat" class="apk-auth-form">' +
          '  <div class="form-grid">' +
          '    <div class="form-group">' +
          '      <label class="form-label" for="perawat-name">Nama Perawat</label>' +
          '      <input class="form-control apk-input" id="perawat-name" type="text" placeholder="Contoh: Ns. Sari, S.Kep." required />' +
          '    </div>' +
          '    <div class="form-group">' +
          '      <label class="form-label" for="perawat-username">Username Login</label>' +
          '      <input class="form-control apk-input" id="perawat-username" type="text" placeholder="Contoh: ners_sari" required />' +
          '    </div>' +
          '  </div>' +
          '  <div class="form-group">' +
          '    <label class="form-label" for="perawat-unit">Unit / Ruang Pelayanan</label>' +
          '    <input class="form-control apk-input" id="perawat-unit" type="text" placeholder="Contoh: Poli KIA / Puskesmas / RSIA" required />' +
          '  </div>' +
          '  <div class="form-group">' +
          '    <label class="form-label" for="perawat-pin">Buat Password / PIN</label>' +
          '    <input class="form-control apk-input" id="perawat-pin" type="password" minlength="4" placeholder="Minimal 4 karakter" required />' +
          '  </div>' +
          '  <div id="auth-error" class="alert alert-danger hidden" style="margin-bottom:12px;"></div>' +
          '  <button type="submit" class="btn btn-primary btn-lg apk-submit-btn">Sign Up Akun Perawat</button>' +
          '</form>';
      }
    }

    container.innerHTML =
      '<div class="apk-auth-screen">' +
      '  <section class="apk-auth-showcase">' +
      '    <div class="apk-showcase-inner">' +
      '      <div class="apk-brand-Lockup">' +
      '        <div class="apk-app-icon">HB</div>' +
      '        <div>' +
      '          <span class="apk-kicker">WEB APK &bull; MATERNAL CARE</span>' +
      '          <h1 class="apk-hero-title">HiBumil</h1>' +
      '        </div>' +
      '      </div>' +
      '      <p class="apk-hero-tagline">Platform Pemantauan Kehamilan Terpadu yang menghubungkan Pasien Ibu Hamil, Suami, dan Perawat secara real-time.</p>' +
      '      <div class="apk-feature-pills">' +
      '        <span class="apk-pill">Psikologis Ibu</span>' +
      '        <span class="apk-pill">Pemeriksaan ANC</span>' +
      '        <span class="apk-pill">Edukasi Kehamilan</span>' +
      '        <span class="apk-pill">Koneksi Suami</span>' +
      '        <span class="apk-pill">Monitoring Perawat &amp; Excel</span>' +
      '      </div>' +
      '      <div class="apk-role-overview">' +
      '        <div class="apk-role-item">' +
      '          <div class="apk-role-badge badge-pink">1. Panel Pasien</div>' +
      '          <p>Mengisi kondisi Psikologis, pemeriksaan ANC, dan materi/kuis Edukasi serta membagikan Kode Koneksi untuk Suami.</p>' +
      '        </div>' +
      '        <div class="apk-role-item">' +
      '          <div class="apk-role-badge badge-amber">2. Panel Suami</div>' +
      '          <p>Terhubung dengan Kode Koneksi dari istri untuk melihat seluruh perkembangan kehamilan istri secara real-time.</p>' +
      '        </div>' +
      '        <div class="apk-role-item">' +
      '          <div class="apk-role-badge badge-sage">3. Panel Perawat</div>' +
      '          <p>Memonitoring perkembangan seluruh ibu hamil secara menyeluruh dan mengonversi data pasien ke format Excel.</p>' +
      '        </div>' +
      '      </div>' +
      '    </div>' +
      '  </section>' +
      '  <section class="apk-auth-sheet">' +
      '    <div class="apk-sheet-card">' +
      '      <div class="apk-sheet-handle" aria-hidden="true"></div>' +
      '      <div class="apk-sheet-head">' +
      '        <h2>Selamat Datang di HiBumil</h2>' +
      '        <p>Silakan Sign Up terlebih dahulu, lalu Login menggunakan akun Anda.</p>' +
      '      </div>' +
      '      <div class="auth-tabs" role="tablist">' +
      '        <button type="button" class="auth-tab ' + (currentTab === 'signup' ? 'active' : '') + '" data-auth-tab="signup">Sign Up (Daftar)</button>' +
      '        <button type="button" class="auth-tab ' + (currentTab === 'login' ? 'active' : '') + '" data-auth-tab="login">Login (Masuk)</button>' +
      '      </div>' +
      formHtml +
      '    </div>' +
      '  </section>' +
      '</div>';

    // Tab switching
    container.querySelectorAll('[data-auth-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentTab = btn.getAttribute('data-auth-tab');
        if (currentTab === 'signup') signupSuccessBanner = '';
        render(container);
      });
    });

    // Role selector inside Sign Up
    container.querySelectorAll('[data-select-role]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedRole = btn.getAttribute('data-select-role');
        render(container);
      });
    });

    function showErr(msg) {
      var box = document.getElementById('auth-error');
      if (box) {
        box.textContent = msg;
        box.classList.remove('hidden');
      }
    }

    // Login Handler
    var loginForm = document.getElementById('form-login');
    if (loginForm) {
      loginForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var idVal = document.getElementById('login-id').value;
        var pinVal = document.getElementById('login-pin').value;
        var res = store.login(idVal, pinVal);
        if (!res.ok) {
          showErr(res.message);
        } else {
          signupSuccessBanner = '';
          prefillLoginId = '';
          global.HiBumilUI.showToast('Selamat datang di HiBumil, ' + res.user.name + '!');
        }
      });
    }

    // Sign Up Pasien Handler -> Redirect to Login tab
    var pasienForm = document.getElementById('form-reg-pasien');
    if (pasienForm) {
      pasienForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.registerPasien({
          name: document.getElementById('pasien-name').value,
          username: document.getElementById('pasien-username').value,
          hpht: document.getElementById('pasien-hpht').value,
          heightCm: document.getElementById('pasien-height').value,
          age: document.getElementById('pasien-age').value,
          pin: document.getElementById('pasien-pin').value
        });
        if (!res.ok) {
          showErr(res.message);
        } else {
          prefillLoginId = res.user.username;
          signupSuccessBanner =
            '<strong>Sign Up Pasien Berhasil!</strong> Username: <code>' + esc(res.user.username) + '</code> (ID: <code>' + esc(res.user.id) + '</code>). Silakan masukkan Password/PIN untuk Login.';
          currentTab = 'login';
          global.HiBumilUI.showToast('Pendaftaran Pasien berhasil! Silakan Login.');
          render(container);
        }
      });
    }

    // Sign Up Suami Handler -> Redirect to Login tab
    var suamiForm = document.getElementById('form-reg-suami');
    if (suamiForm) {
      suamiForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.registerSuami({
          name: document.getElementById('suami-name').value,
          username: document.getElementById('suami-username').value,
          pairingCode: document.getElementById('suami-code').value,
          pin: document.getElementById('suami-pin').value
        });
        if (!res.ok) {
          showErr(res.message);
        } else {
          prefillLoginId = res.user.username;
          var linkedText = res.wife ? ' Terhubung dengan istri: <strong>' + esc(res.wife.name) + '</strong>.' : '';
          signupSuccessBanner =
            '<strong>Sign Up Suami Berhasil!</strong> Username: <code>' + esc(res.user.username) + '</code>.' + linkedText + ' Silakan Login untuk masuk ke Panel Suami.';
          currentTab = 'login';
          global.HiBumilUI.showToast('Pendaftaran Suami berhasil! Silakan Login.');
          render(container);
        }
      });
    }

    // Sign Up Perawat Handler -> Redirect to Login tab
    var perawatForm = document.getElementById('form-reg-perawat');
    if (perawatForm) {
      perawatForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.registerPerawat({
          name: document.getElementById('perawat-name').value,
          username: document.getElementById('perawat-username').value,
          unit: document.getElementById('perawat-unit').value,
          pin: document.getElementById('perawat-pin').value
        });
        if (!res.ok) {
          showErr(res.message);
        } else {
          prefillLoginId = res.user.username;
          signupSuccessBanner =
            '<strong>Sign Up Perawat Berhasil!</strong> Username: <code>' + esc(res.user.username) + '</code> (ID: <code>' + esc(res.user.id) + '</code>). Silakan Login untuk masuk ke Panel Perawat.';
          currentTab = 'login';
          global.HiBumilUI.showToast('Pendaftaran Perawat berhasil! Silakan Login.');
          render(container);
        }
      });
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.auth = { render: render };
})(window);
