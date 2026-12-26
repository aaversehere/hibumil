/* ==========================================================================
   HiBumil — Clean Responsive Auth View (Sign Up & Login)
   ========================================================================== */
(function (global) {
  var currentTab = 'signup';
  var selectedRole = 'bumil';
  var prefillLoginId = '';
  var signupSuccessBanner = '';
  var initializedDefaultTab = false;

  function render(container) {
    var store = global.HiBumilStore;
    var esc = store.esc;
    var hl = global.HiBumilSeed.HOTLINE;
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
      '<div class="role-selector-grid" role="radiogroup" aria-label="Pilih peran">' +
      '  <button type="button" class="role-select-btn ' + (selectedRole === 'bumil' ? 'active' : '') + '" data-select-role="bumil">Ibu Hamil</button>' +
      '  <button type="button" class="role-select-btn ' + (selectedRole === 'suami' ? 'active' : '') + '" data-select-role="suami">Suami</button>' +
      '  <button type="button" class="role-select-btn ' + (selectedRole === 'nakes' ? 'active' : '') + '" data-select-role="nakes">Tenaga Kes.</button>' +
      '</div>';

    var formHtml = '';
    if (currentTab === 'login') {
      formHtml =
        (signupSuccessBanner
          ? '<div class="alert alert-success" style="margin-bottom:14px;"><span>' + signupSuccessBanner + '</span></div>'
          : '') +
        '<form id="form-login">' +
        '  <div class="form-group">' +
        '    <label class="form-label" for="login-id">Username atau ID Akun</label>' +
        '    <input class="form-control" id="login-id" type="text" value="' + esc(prefillLoginId) + '" placeholder="Masukkan username" autocomplete="username" required />' +
        '  </div>' +
        '  <div class="form-group">' +
        '    <label class="form-label" for="login-pin">Password / PIN</label>' +
        '    <input class="form-control" id="login-pin" type="password" placeholder="Masukkan Password / PIN" autocomplete="current-password" required />' +
        '  </div>' +
        '  <div id="auth-error" class="alert alert-danger hidden" style="margin-bottom:12px;"></div>' +
        '  <button type="submit" class="btn btn-primary btn-lg apk-submit-btn">Masuk</button>' +
        '  <p class="apk-footnote">Belum punya akun? Pilih tab <strong>Daftar</strong> di atas.</p>' +
        '</form>';
    } else if (selectedRole === 'bumil') {
      formHtml =
        roleSelectorHtml +
        '<form id="form-reg-pasien">' +
        '  <div class="form-grid">' +
        '    <div class="form-group"><label class="form-label" for="pasien-name">Nama Lengkap</label><input class="form-control" id="pasien-name" type="text" placeholder="Ny. Yuni" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="pasien-initial">Inisial</label><input class="form-control" id="pasien-initial" type="text" maxlength="10" placeholder="YN" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="pasien-username">Username</label><input class="form-control" id="pasien-username" type="text" placeholder="yuni2026" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="pasien-hpht">HPHT</label><input class="form-control" id="pasien-hpht" type="date" value="' + esc(global.HiBumilSeed.isoDateOffset(-112)) + '" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="pasien-height">Tinggi Badan (cm)</label><input class="form-control" id="pasien-height" type="number" min="130" max="195" placeholder="158" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="pasien-age">Usia (Tahun)</label><input class="form-control" id="pasien-age" type="number" min="15" max="55" placeholder="27" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="pasien-facility">Fasilitas Kesehatan</label><input class="form-control" id="pasien-facility" type="text" value="' + esc(defaultFacility) + '" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="pasien-pin">Password / PIN</label><input class="form-control" id="pasien-pin" type="password" minlength="4" placeholder="Min. 4 karakter" required /></div>' +
        '  </div>' +
        '  <div id="auth-error" class="alert alert-danger hidden" style="margin-bottom:12px;"></div>' +
        '  <button type="submit" class="btn btn-primary btn-lg apk-submit-btn">Daftar Ibu Hamil</button>' +
        '</form>';
    } else if (selectedRole === 'suami') {
      formHtml =
        roleSelectorHtml +
        '<form id="form-reg-suami">' +
        '  <div class="form-grid">' +
        '    <div class="form-group"><label class="form-label" for="suami-name">Nama Lengkap</label><input class="form-control" id="suami-name" type="text" placeholder="Tn. Andi" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="suami-initial">Inisial</label><input class="form-control" id="suami-initial" type="text" maxlength="10" placeholder="AD" required /></div>' +
        '  </div>' +
        '  <div class="form-group"><label class="form-label" for="suami-username">Username</label><input class="form-control" id="suami-username" type="text" placeholder="andi2026" required /></div>' +
        '  <div class="form-group"><label class="form-label" for="suami-code">Kode Koneksi Istri (Opsional)</label><input class="form-control" id="suami-code" type="text" placeholder="HB-YU4829" /><span class="form-hint">Dapat diisi nanti dari menu Profil.</span></div>' +
        '  <div class="form-group"><label class="form-label" for="suami-pin">Password / PIN</label><input class="form-control" id="suami-pin" type="password" minlength="4" placeholder="Min. 4 karakter" required /></div>' +
        '  <div id="auth-error" class="alert alert-danger hidden" style="margin-bottom:12px;"></div>' +
        '  <button type="submit" class="btn btn-primary btn-lg apk-submit-btn">Daftar Suami</button>' +
        '</form>';
    } else {
      formHtml =
        roleSelectorHtml +
        '<form id="form-reg-nakes">' +
        '  <div class="form-grid">' +
        '    <div class="form-group"><label class="form-label" for="nakes-name">Nama Lengkap</label><input class="form-control" id="nakes-name" type="text" placeholder="Ns. Sari, S.Kep." required /></div>' +
        '    <div class="form-group"><label class="form-label" for="nakes-initial">Inisial</label><input class="form-control" id="nakes-initial" type="text" maxlength="10" placeholder="SR" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="nakes-username">Username</label><input class="form-control" id="nakes-username" type="text" placeholder="ners_sari" required /></div>' +
        '    <div class="form-group"><label class="form-label" for="nakes-unit">Unit / Profesi</label><input class="form-control" id="nakes-unit" type="text" placeholder="Poli KIA / Bidan" required /></div>' +
        '  </div>' +
        '  <div class="form-group"><label class="form-label" for="nakes-facility">Fasilitas Kesehatan</label><input class="form-control" id="nakes-facility" type="text" value="' + esc(defaultFacility) + '" required /></div>' +
        '  <div class="form-group"><label class="form-label" for="nakes-pin">Password / PIN</label><input class="form-control" id="nakes-pin" type="password" minlength="4" placeholder="Min. 4 karakter" required /></div>' +
        '  <div id="auth-error" class="alert alert-danger hidden" style="margin-bottom:12px;"></div>' +
        '  <button type="submit" class="btn btn-primary btn-lg apk-submit-btn">Daftar Tenaga Kesehatan</button>' +
        '</form>';
    }

    container.innerHTML =
      '<div class="apk-auth-screen">' +
      '  <section class="apk-auth-showcase">' +
      '    <div class="apk-showcase-inner">' +
      '      <div class="apk-brand-lockup">' +
      '        <div class="apk-app-icon">HB</div>' +
      '        <h1 class="apk-hero-title">HiBumil</h1>' +
      '      </div>' +
      '      <p class="apk-hero-tagline">Pemantauan kehamilan terpadu untuk Ibu Hamil, Suami, dan Tenaga Kesehatan.</p>' +
      '      <div class="apk-hotline-note">' +
      '        <strong>Hotline Darurat</strong>' +
      '        ' + esc(hl.name) + ' &bull; ' + esc(hl.phoneDisplay) +
      '      </div>' +
      '    </div>' +
      '  </section>' +
      '  <section class="apk-auth-sheet">' +
      '    <div class="apk-sheet-card">' +
      '      <div class="apk-sheet-head">' +
      '        <h2>' + (currentTab === 'login' ? 'Masuk ke HiBumil' : 'Buat Akun Baru') + '</h2>' +
      '        <p>' + (currentTab === 'login' ? 'Gunakan username dan Password/PIN Anda.' : 'Daftar terlebih dahulu sebelum masuk.') + '</p>' +
      '      </div>' +
      '      <div class="auth-tabs" role="tablist">' +
      '        <button type="button" class="auth-tab ' + (currentTab === 'signup' ? 'active' : '') + '" data-auth-tab="signup">Daftar</button>' +
      '        <button type="button" class="auth-tab ' + (currentTab === 'login' ? 'active' : '') + '" data-auth-tab="login">Masuk</button>' +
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
      if (box) { box.textContent = msg; box.classList.remove('hidden'); }
    }

    var loginForm = document.getElementById('form-login');
    if (loginForm) {
      loginForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.login(document.getElementById('login-id').value, document.getElementById('login-pin').value);
        if (!res.ok) showErr(res.message);
        else {
          signupSuccessBanner = '';
          prefillLoginId = '';
          global.HiBumilUI.showToast('Selamat datang, ' + res.user.name + '.');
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
          signupSuccessBanner = 'Akun terdaftar (<code>' + esc(res.user.username) + '</code>). Silakan masuk.';
          currentTab = 'login';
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
          signupSuccessBanner = 'Akun Suami terdaftar (<code>' + esc(res.user.username) + '</code>). Silakan masuk.';
          currentTab = 'login';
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
          signupSuccessBanner = 'Akun Nakes terdaftar (<code>' + esc(res.user.username) + '</code>). Silakan masuk.';
          currentTab = 'login';
          render(container);
        }
      });
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.auth = { render: render };
})(window);
