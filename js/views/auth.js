/* ==========================================================================
   HiBumil — Auth View (Zero Demo Accounts • Mandatory Sign Up Before Login)
   3 Roles: Ibu Hamil ('bumil'), Suami ('suami'), Tenaga Kesehatan ('nakes')
   ========================================================================== */
(function (global) {
  var currentTab = 'signup';
  var selectedRole = 'bumil'; // 'bumil' | 'suami' | 'nakes'
  var prefillLoginId = '';
  var signupSuccessBanner = '';
  var initializedDefaultTab = false;

  function render(container) {
    var store = global.HiBumilStore;
    var esc = store.esc;
    var defaultFacility = global.HiBumilSeed.DEFAULT_FACILITY;

    if (!initializedDefaultTab) {
      var anyUsers =
        store.getUsersByRole('bumil').length +
        store.getUsersByRole('suami').length +
        store.getUsersByRole('nakes').length;
      currentTab = anyUsers > 0 ? 'login' : 'signup';
      initializedDefaultTab = true;
    }

    var roleSelectorHtml =
      '<div class="role-selector-grid" role="radiogroup" aria-label="Pilih Peran Pendaftaran">' +
      '  <button type="button" class="role-select-btn ' + (selectedRole === 'bumil' ? 'active' : '') + '" data-select-role="bumil">' +
      '    <span class="role-select-title">Ibu Hamil</span>' +
      '    <span class="role-select-desc">Akses penuh 9 fitur</span>' +
      '  </button>' +
      '  <button type="button" class="role-select-btn ' + (selectedRole === 'suami' ? 'active' : '') + '" data-select-role="suami">' +
      '    <span class="role-select-title">Suami</span>' +
      '    <span class="role-select-desc">Pantau istri &amp; edukasi</span>' +
      '  </button>' +
      '  <button type="button" class="role-select-btn ' + (selectedRole === 'nakes' ? 'active' : '') + '" data-select-role="nakes">' +
      '    <span class="role-select-title">Tenaga Kesehatan</span>' +
      '    <span class="role-select-desc">Panel petugas &amp; video</span>' +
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
    } else if (selectedRole === 'bumil') {
      formHtml =
        roleSelectorHtml +
        '<form id="form-reg-pasien" class="apk-auth-form">' +
        '  <div class="form-grid">' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="pasien-name">Nama Ibu Hamil</label>' +
        '      <input class="form-control apk-input" id="pasien-name" type="text" placeholder="Contoh: Ny. Yuni" required />' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="pasien-initial">Inisial</label>' +
        '      <input class="form-control apk-input" id="pasien-initial" type="text" maxlength="10" placeholder="Contoh: YN" required />' +
        '    </div>' +
        '  </div>' +
        '  <div class="form-grid">' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="pasien-username">Username Login</label>' +
        '      <input class="form-control apk-input" id="pasien-username" type="text" placeholder="Contoh: yuni2026" required />' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="pasien-hpht">HPHT (Hari Pertama Haid Terakhir)</label>' +
        '      <input class="form-control apk-input" id="pasien-hpht" type="date" value="' + esc(global.HiBumilSeed.isoDateOffset(-112)) + '" required />' +
        '    </div>' +
        '  </div>' +
        '  <div class="form-grid">' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="pasien-height">Tinggi Badan (cm)</label>' +
        '      <input class="form-control apk-input" id="pasien-height" type="number" min="130" max="195" placeholder="Contoh: 158" required />' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="pasien-age">Usia Ibu (Tahun)</label>' +
        '      <input class="form-control apk-input" id="pasien-age" type="number" min="15" max="55" placeholder="Contoh: 27" required />' +
        '    </div>' +
        '  </div>' +
        '  <div class="form-grid">' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="pasien-facility">Fasilitas Kesehatan</label>' +
        '      <input class="form-control apk-input" id="pasien-facility" type="text" value="' + esc(defaultFacility) + '" required />' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="pasien-pin">Buat Password / PIN</label>' +
        '      <input class="form-control apk-input" id="pasien-pin" type="password" minlength="4" placeholder="Minimal 4 karakter" required />' +
        '    </div>' +
        '  </div>' +
        '  <div id="auth-error" class="alert alert-danger hidden" style="margin-bottom:12px;"></div>' +
        '  <button type="submit" class="btn btn-primary btn-lg apk-submit-btn">Sign Up Akun Ibu Hamil</button>' +
        '  <p class="apk-footnote">Kode Koneksi Pendamping (Suami), jadwal ANC 10T (K1–K6), dan pengingat TTD dibuat otomatis.</p>' +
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
        '      <label class="form-label" for="suami-initial">Inisial</label>' +
        '      <input class="form-control apk-input" id="suami-initial" type="text" maxlength="10" placeholder="Contoh: AD" required />' +
        '    </div>' +
        '  </div>' +
        '  <div class="form-group">' +
        '    <label class="form-label" for="suami-username">Username Login</label>' +
        '    <input class="form-control apk-input" id="suami-username" type="text" placeholder="Contoh: andi2026" required />' +
        '  </div>' +
        '  <div class="form-group">' +
        '    <label class="form-label" for="suami-code">Kode Koneksi dari Istri (Opsional saat daftar)</label>' +
        '    <input class="form-control apk-input" id="suami-code" type="text" placeholder="Contoh: HB-YU4829 (bisa diisi setelah login)" />' +
        '    <span class="form-hint">Dapatkan Kode Koneksi dari menu Profil akun Ibu Hamil istri Anda.</span>' +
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
        '<form id="form-reg-nakes" class="apk-auth-form">' +
        '  <div class="form-grid">' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="nakes-name">Nama Tenaga Kesehatan</label>' +
        '      <input class="form-control apk-input" id="nakes-name" type="text" placeholder="Contoh: Ns. Sari, S.Kep." required />' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="nakes-initial">Inisial</label>' +
        '      <input class="form-control apk-input" id="nakes-initial" type="text" maxlength="10" placeholder="Contoh: SR" required />' +
        '    </div>' +
        '  </div>' +
        '  <div class="form-grid">' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="nakes-username">Username Login</label>' +
        '      <input class="form-control apk-input" id="nakes-username" type="text" placeholder="Contoh: ners_sari" required />' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="nakes-unit">Unit / Profesi</label>' +
        '      <input class="form-control apk-input" id="nakes-unit" type="text" placeholder="Contoh: Poli KIA / Bidan / Perawat" required />' +
        '    </div>' +
        '  </div>' +
        '  <div class="form-group">' +
        '    <label class="form-label" for="nakes-facility">Fasilitas Kesehatan</label>' +
        '    <input class="form-control apk-input" id="nakes-facility" type="text" value="' + esc(defaultFacility) + '" required />' +
        '  </div>' +
        '  <div class="form-group">' +
        '    <label class="form-label" for="nakes-pin">Buat Password / PIN</label>' +
        '    <input class="form-control apk-input" id="nakes-pin" type="password" minlength="4" placeholder="Minimal 4 karakter" required />' +
        '  </div>' +
        '  <div id="auth-error" class="alert alert-danger hidden" style="margin-bottom:12px;"></div>' +
        '  <button type="submit" class="btn btn-primary btn-lg apk-submit-btn">Sign Up Akun Tenaga Kesehatan</button>' +
        '</form>';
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
      '      <p class="apk-hero-tagline">Pendampingan kehamilan terpadu untuk <strong>Ibu Hamil</strong>, <strong>Suami</strong>, dan <strong>Tenaga Kesehatan</strong> &mdash; terhubung ke Hotline ' + esc(global.HiBumilSeed.HOTLINE.name) + ' (' + esc(global.HiBumilSeed.HOTLINE.phoneDisplay) + ').</p>' +
      '      <div class="apk-feature-pills">' +
      '        <span class="apk-pill">Beranda</span>' +
      '        <span class="apk-pill">Tracker &amp; Hotline</span>' +
      '        <span class="apk-pill">Janin</span>' +
      '        <span class="apk-pill">ANC 10T</span>' +
      '        <span class="apk-pill">Psikologi</span>' +
      '        <span class="apk-pill">Reminder</span>' +
      '        <span class="apk-pill">Edukasi Video</span>' +
      '        <span class="apk-pill">Chatbot</span>' +
      '      </div>' +
      '      <div class="apk-role-overview">' +
      '        <div class="apk-role-item">' +
      '          <div class="apk-role-badge badge-pink">1. Ibu Hamil</div>' +
      '          <p>Mencatat keluhan, perkembangan janin, ANC 10T, suasana hati &amp; skrining stres 2 mingguan, reminder obat, edukasi, dan chatbot.</p>' +
      '        </div>' +
      '        <div class="apk-role-item">' +
      '          <div class="apk-role-badge badge-amber">2. Suami</div>' +
      '          <p>Melihat seluruh hasil perkembangan istri secara real-time melalui Kode Koneksi, menonton edukasi yang sama, dan memakai chatbot.</p>' +
      '        </div>' +
      '        <div class="apk-role-item">' +
      '          <div class="apk-role-badge badge-sage">3. Tenaga Kesehatan</div>' +
      '          <p>Panel Petugas berisi daftar ibu hamil &amp; perkembangannya, export Excel 6 sheet, serta tambah file video edukasi.</p>' +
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

    container.querySelectorAll('[data-auth-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentTab = btn.getAttribute('data-auth-tab');
        if (currentTab === 'signup') signupSuccessBanner = '';
        render(container);
      });
    });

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

    var loginForm = document.getElementById('form-login');
    if (loginForm) {
      loginForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.login(
          document.getElementById('login-id').value,
          document.getElementById('login-pin').value
        );
        if (!res.ok) showErr(res.message);
        else {
          signupSuccessBanner = '';
          prefillLoginId = '';
          global.HiBumilUI.showToast('Selamat datang di HiBumil, ' + res.user.name + '!');
        }
      });
    }

    var pasienForm = document.getElementById('form-reg-pasien');
    if (pasienForm) {
      pasienForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.registerPasien({
          name: document.getElementById('pasien-name').value,
          initial: document.getElementById('pasien-initial').value,
          username: document.getElementById('pasien-username').value,
          hpht: document.getElementById('pasien-hpht').value,
          heightCm: document.getElementById('pasien-height').value,
          age: document.getElementById('pasien-age').value,
          healthFacility: document.getElementById('pasien-facility').value,
          pin: document.getElementById('pasien-pin').value
        });
        if (!res.ok) showErr(res.message);
        else {
          prefillLoginId = res.user.username;
          signupSuccessBanner =
            '<strong>Sign Up Ibu Hamil Berhasil!</strong> Username: <code>' + esc(res.user.username) + '</code> (ID: <code>' + esc(res.user.id) + '</code>). Silakan Login untuk mulai menggunakan HiBumil.';
          currentTab = 'login';
          global.HiBumilUI.showToast('Pendaftaran Ibu Hamil berhasil! Silakan Login.');
          render(container);
        }
      });
    }

    var suamiForm = document.getElementById('form-reg-suami');
    if (suamiForm) {
      suamiForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.registerSuami({
          name: document.getElementById('suami-name').value,
          initial: document.getElementById('suami-initial').value,
          username: document.getElementById('suami-username').value,
          pairingCode: document.getElementById('suami-code').value,
          pin: document.getElementById('suami-pin').value
        });
        if (!res.ok) showErr(res.message);
        else {
          prefillLoginId = res.user.username;
          var linkedText = res.wife ? ' Terhubung dengan istri: <strong>' + esc(res.wife.name) + '</strong>.' : '';
          signupSuccessBanner =
            '<strong>Sign Up Suami Berhasil!</strong> Username: <code>' + esc(res.user.username) + '</code>.' + linkedText + ' Silakan Login.';
          currentTab = 'login';
          global.HiBumilUI.showToast('Pendaftaran Suami berhasil! Silakan Login.');
          render(container);
        }
      });
    }

    var nakesForm = document.getElementById('form-reg-nakes');
    if (nakesForm) {
      nakesForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.registerNakes({
          name: document.getElementById('nakes-name').value,
          initial: document.getElementById('nakes-initial').value,
          username: document.getElementById('nakes-username').value,
          unit: document.getElementById('nakes-unit').value,
          healthFacility: document.getElementById('nakes-facility').value,
          pin: document.getElementById('nakes-pin').value
        });
        if (!res.ok) showErr(res.message);
        else {
          prefillLoginId = res.user.username;
          signupSuccessBanner =
            '<strong>Sign Up Tenaga Kesehatan Berhasil!</strong> Username: <code>' + esc(res.user.username) + '</code> (ID: <code>' + esc(res.user.id) + '</code>). Silakan Login untuk membuka Panel Petugas.';
          currentTab = 'login';
          global.HiBumilUI.showToast('Pendaftaran Tenaga Kesehatan berhasil! Silakan Login.');
          render(container);
        }
      });
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.auth = { render: render };
})(window);
