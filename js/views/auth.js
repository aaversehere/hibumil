/* ==========================================================================
   BUMILUV — Auth View (Login, Bumil/Suami Self-Registration & Demo Mode)
   ========================================================================== */
(function (global) {
  var currentTab = 'login'; // 'login' | 'reg-bumil' | 'reg-suami'

  var DEMO_ACCOUNTS = [
    {
      roleLabel: 'Admin Sistem',
      badge: 'badge-lavender',
      initial: 'Adm. S.P.',
      id: 'ADM-001',
      pin: '1234',
      desc: 'Kelola & buat kredensial akun Tenaga Kesehatan (Nakes).'
    },
    {
      roleLabel: 'Tenaga Kesehatan',
      badge: 'badge-sage',
      initial: 'Bd. R.K.',
      id: 'NKS-001',
      pin: '1234',
      desc: 'Pantau semua Bumil & Suami, catat ANC 10T, kelola Video Edukasi.'
    },
    {
      roleLabel: 'Ibu Hamil',
      badge: 'badge-pink',
      initial: 'Ny. A.S.',
      id: 'BML-2026-01',
      pin: '1234',
      desc: 'Kode Keluarga: KEL-AS26 (26 minggu). Catat fisik, psikologis, tracker & vitamin.'
    },
    {
      roleLabel: 'Suami',
      badge: 'badge-amber',
      initial: 'Tn. B.R.',
      id: 'SMI-2026-01',
      pin: '1234',
      desc: 'Terhubung ke Ny. A.S. Pantau kondisi istri & beri catatan dukungan.'
    }
  ];

  function render(container) {
    var store = global.BumiluvStore;
    var esc = store.esc;

    var demoCardsHtml = DEMO_ACCOUNTS.map(function (acc, idx) {
      return (
        '<div class="demo-card">' +
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">' +
        '    <span class="badge ' + acc.badge + '">' + esc(acc.roleLabel) + '</span>' +
        '    <span class="user-id">' + esc(acc.id) + '</span>' +
        '  </div>' +
        '  <div style="font-weight:800;font-size:15px;">' + esc(acc.initial) + ' &bull; PIN: <code>' + esc(acc.pin) + '</code></div>' +
        '  <div class="demo-card-meta">' + esc(acc.desc) + '</div>' +
        '  <div class="demo-card-actions">' +
        '    <button type="button" class="btn btn-outline btn-sm" data-demo-fill="' + idx + '">Quick Fill</button>' +
        '    <button type="button" class="btn btn-primary btn-sm" data-demo-login="' + idx + '">Masuk Cepat</button>' +
        '  </div>' +
        '</div>'
      );
    }).join('');

    var formHtml = '';
    if (currentTab === 'login') {
      formHtml =
        '<form id="form-login">' +
        '  <div class="form-group">' +
        '    <label class="form-label" for="login-id">Inisial atau ID Unik</label>' +
        '    <input class="form-control" id="login-id" type="text" placeholder="Contoh: Ny. A.S. atau BML-2026-01" required />' +
        '    <span class="form-hint">Privasi: Gunakan Inisial atau ID Simulasi, bukan nama asli.</span>' +
        '  </div>' +
        '  <div class="form-group">' +
        '    <label class="form-label" for="login-pin">PIN / Password</label>' +
        '    <input class="form-control" id="login-pin" type="password" placeholder="Masukkan PIN (Demo: 1234)" required />' +
        '  </div>' +
        '  <div id="auth-error" class="alert alert-danger hidden" style="margin-bottom:12px;"></div>' +
        '  <button type="submit" class="btn btn-primary btn-lg" style="width:100%;">Masuk ke BUMILUV</button>' +
        '  <div class="alert alert-info" style="margin-top:14px;">' +
        '    <span><strong>Akses Nakes Terisolasi:</strong> Tenaga Kesehatan tidak memiliki registrasi publik dan hanya dapat masuk menggunakan akun yang dibuat oleh Admin.</span>' +
        '  </div>' +
        '</form>';
    } else if (currentTab === 'reg-bumil') {
      formHtml =
        '<form id="form-reg-bumil">' +
        '  <div class="alert alert-warn" style="margin-bottom:12px;">' +
        '    <span><strong>Perlindungan Privasi:</strong> DILARANG memasukkan nama lengkap. Gunakan inisial saja (misal: <code>Ny. R.M.</code>).</span>' +
        '  </div>' +
        '  <div class="form-group">' +
        '    <label class="form-label" for="bumil-initial">Inisial Ibu Hamil</label>' +
        '    <input class="form-control" id="bumil-initial" type="text" maxlength="16" placeholder="Contoh: Ny. R.M." required />' +
        '  </div>' +
        '  <div class="form-grid">' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="bumil-hpht">HPHT (Hari Pertama Haid Terakhir)</label>' +
        '      <input class="form-control" id="bumil-hpht" type="date" value="' + esc(global.BumiluvSeed.isoDateOffset(-140)) + '" required />' +
        '    </div>' +
        '    <div class="form-group">' +
        '      <label class="form-label" for="bumil-height">Tinggi Badan (cm)</label>' +
        '      <input class="form-control" id="bumil-height" type="number" min="130" max="195" value="158" required />' +
        '    </div>' +
        '  </div>' +
        '  <div class="form-group">' +
        '    <label class="form-label" for="bumil-pin">Buat PIN / Password (min. 4 karakter)</label>' +
        '    <input class="form-control" id="bumil-pin" type="password" minlength="4" placeholder="Contoh: 1234" required />' +
        '  </div>' +
        '  <div id="auth-error" class="alert alert-danger hidden" style="margin-bottom:12px;"></div>' +
        '  <button type="submit" class="btn btn-primary btn-lg" style="width:100%;">Daftar Akun Ibu Hamil</button>' +
        '</form>';
    } else {
      formHtml =
        '<form id="form-reg-suami">' +
        '  <div class="alert alert-warn" style="margin-bottom:12px;">' +
        '    <span><strong>Privasi &amp; Pairing:</strong> Gunakan inisial (misal: <code>Tn. F.A.</code>) dan masukkan Kode Koneksi Keluarga dari akun istri.</span>' +
        '  </div>' +
        '  <div class="form-group">' +
        '    <label class="form-label" for="suami-initial">Inisial Suami</label>' +
        '    <input class="form-control" id="suami-initial" type="text" maxlength="16" placeholder="Contoh: Tn. F.A." required />' +
        '  </div>' +
        '  <div class="form-group">' +
        '    <label class="form-label" for="suami-code">Kode Koneksi Keluarga Istri</label>' +
        '    <input class="form-control" id="suami-code" type="text" placeholder="Contoh: KEL-AS26" required />' +
        '    <span class="form-hint">Kode pairing Demo Ny. A.S. adalah <strong>KEL-AS26</strong>.</span>' +
        '  </div>' +
        '  <div class="form-group">' +
        '    <label class="form-label" for="suami-pin">Buat PIN / Password (min. 4 karakter)</label>' +
        '    <input class="form-control" id="suami-pin" type="password" minlength="4" placeholder="Contoh: 1234" required />' +
        '  </div>' +
        '  <div id="auth-error" class="alert alert-danger hidden" style="margin-bottom:12px;"></div>' +
        '  <button type="submit" class="btn btn-primary btn-lg" style="width:100%;">Daftar &amp; Tautkan Akun Suami</button>' +
        '</form>';
    }

    container.innerHTML =
      '<div class="auth-wrapper">' +
      '  <section class="auth-hero">' +
      '    <div class="auth-hero-header">' +
      '      <div class="brand-logo" style="width:52px;height:52px;font-size:24px;">B</div>' +
      '      <div>' +
      '        <h2 style="margin:0;">BUMILUV</h2>' +
      '        <div style="font-size:13px;color:var(--text-secondary);font-weight:700;">Pemantauan Kehamilan Objektif &amp; Subjektif (Fisik &amp; Psikologis)</div>' +
      '      </div>' +
      '    </div>' +
      '    <p>Platform simulasi edukatif terhubung antara <strong>Ibu Hamil</strong>, <strong>Suami Siaga</strong>, <strong>Tenaga Kesehatan (Nakes)</strong>, dan <strong>Admin Sistem</strong> — berjalan 100% mandiri di browser Anda.</p>' +
      '    <div class="compliance-box">' +
      '      <strong>Kepatuhan Simulasi &amp; Non-Diagnostik:</strong> Tidak menyimpan nama asli pasien (hanya Inisial &amp; ID Unik), tidak menghasilkan diagnosis medis/psikologis, dan tidak menggunakan API eksternal.' +
      '    </div>' +
      '    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
      '      <h3 style="margin:0;font-size:15.5px;">Akun Simulasi Siap Pakai (Demo Mode)</h3>' +
      '      <button type="button" id="btn-reset-demo" class="btn btn-outline btn-sm">Reset Data Simulasi</button>' +
      '    </div>' +
      '    <div class="demo-grid">' + demoCardsHtml + '</div>' +
      '  </section>' +
      '  <section class="auth-panel">' +
      '    <div class="auth-tabs" role="tablist">' +
      '      <button type="button" class="auth-tab ' + (currentTab === 'login' ? 'active' : '') + '" data-auth-tab="login">Masuk</button>' +
      '      <button type="button" class="auth-tab ' + (currentTab === 'reg-bumil' ? 'active' : '') + '" data-auth-tab="reg-bumil">Daftar Bumil</button>' +
      '      <button type="button" class="auth-tab ' + (currentTab === 'reg-suami' ? 'active' : '') + '" data-auth-tab="reg-suami">Daftar Suami</button>' +
      '    </div>' +
      formHtml +
      '  </section>' +
      '</div>';

    // Bind tab switching
    container.querySelectorAll('[data-auth-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentTab = btn.getAttribute('data-auth-tab');
        render(container);
      });
    });

    // Bind Demo Quick Fill & Quick Login
    container.querySelectorAll('[data-demo-fill]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var acc = DEMO_ACCOUNTS[Number(btn.getAttribute('data-demo-fill'))];
        if (currentTab !== 'login') {
          currentTab = 'login';
          render(container);
        }
        var idEl = document.getElementById('login-id');
        var pinEl = document.getElementById('login-pin');
        if (idEl && pinEl) {
          idEl.value = acc.id;
          pinEl.value = acc.pin;
          global.BumiluvUI.showToast('Kredensial ' + acc.initial + ' diisikan. Klik Masuk.');
        }
      });
    });

    container.querySelectorAll('[data-demo-login]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var acc = DEMO_ACCOUNTS[Number(btn.getAttribute('data-demo-login'))];
        var res = store.login(acc.id, acc.pin);
        if (!res.ok) {
          global.BumiluvUI.showToast(res.message);
        } else {
          global.BumiluvUI.showToast('Berhasil masuk sebagai ' + res.user.initial);
        }
      });
    });

    var resetBtn = document.getElementById('btn-reset-demo');
    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        store.resetSimulationData();
        global.BumiluvUI.showToast('Data simulasi dikembalikan ke kondisi awal.');
      });
    }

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
        var idVal = document.getElementById('login-id').value;
        var pinVal = document.getElementById('login-pin').value;
        var res = store.login(idVal, pinVal);
        if (!res.ok) {
          showErr(res.message);
        } else {
          global.BumiluvUI.showToast('Selamat datang, ' + res.user.initial);
        }
      });
    }

    var bumilForm = document.getElementById('form-reg-bumil');
    if (bumilForm) {
      bumilForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.registerBumil({
          initial: document.getElementById('bumil-initial').value,
          hpht: document.getElementById('bumil-hpht').value,
          heightCm: document.getElementById('bumil-height').value,
          pin: document.getElementById('bumil-pin').value
        });
        if (!res.ok) {
          showErr(res.message);
        } else {
          global.BumiluvUI.showToast('Akun Bumil dibuat! Kode Keluarga: ' + res.user.pairingCode);
        }
      });
    }

    var suamiForm = document.getElementById('form-reg-suami');
    if (suamiForm) {
      suamiForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.registerSuami({
          initial: document.getElementById('suami-initial').value,
          pairingCode: document.getElementById('suami-code').value,
          pin: document.getElementById('suami-pin').value
        });
        if (!res.ok) {
          showErr(res.message);
        } else {
          global.BumiluvUI.showToast('Berhasil terhubung dengan ' + res.wife.initial);
        }
      });
    }
  }

  global.BumiluvViews = global.BumiluvViews || {};
  global.BumiluvViews.auth = { render: render };
})(window);
