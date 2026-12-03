/* ==========================================================================
   BUMILUV — Admin Panel View (Kelola Kredensial Tenaga Kesehatan & Sistem)
   ========================================================================== */
(function (global) {
  function render(container) {
    var store = global.BumiluvStore;
    var esc = store.esc;
    var user = store.getCurrentUser();

    if (!user || user.role !== 'admin') {
      container.innerHTML = '<div class="alert alert-danger">Akses ditolak. Halaman ini khusus Admin Sistem.</div>';
      return;
    }

    var summary = store.getSystemSummary();
    var nakesList = store.getUsersByRole('nakes');

    var rowsHtml = nakesList
      .map(function (n) {
        return (
          '<tr>' +
          '  <td><code>' + esc(n.id) + '</code></td>' +
          '  <td><strong>' + esc(n.initial) + '</strong></td>' +
          '  <td>' + esc(n.specialty || '-') + '</td>' +
          '  <td><span class="badge ' + (n.active ? 'badge-sage' : 'badge-coral') + '">' + (n.active ? 'Aktif' : 'Nonaktif') + '</span></td>' +
          '  <td>' + esc(n.createdAt || '-') + '</td>' +
          '  <td>' +
          '    <div style="display:flex;gap:6px;flex-wrap:wrap;">' +
          '      <button type="button" class="btn btn-soft btn-sm" data-share-nakes="' + esc(n.id) + '">Bagikan Kredensial</button>' +
          '      <button type="button" class="btn btn-outline btn-sm" data-reset-pin="' + esc(n.id) + '">Reset PIN</button>' +
          '      <button type="button" class="btn ' + (n.active ? 'btn-danger' : 'btn-primary') + ' btn-sm" data-toggle-nakes="' + esc(n.id) + '">' +
          (n.active ? 'Nonaktifkan' : 'Aktifkan') +
          '      </button>' +
          '    </div>' +
          '  </td>' +
          '</tr>'
        );
      })
      .join('');

    container.innerHTML =
      '<div class="stack-md">' +
      '  <div class="alert alert-info">' +
      '    <span><strong>Otoritas Admin Sistem:</strong> Hanya Admin yang berhak membuat, mengaktifkan/menonaktifkan, dan membagikan kredensial akun <strong>Tenaga Kesehatan (Nakes)</strong>. Akun Nakes tidak memiliki pendaftaran publik.</span>' +
      '  </div>' +
      '  <div class="grid-4">' +
      '    <div class="kpi-card"><span class="kpi-label">Akun Nakes Aktif</span><span class="kpi-value">' + summary.activeNakes + ' / ' + summary.totalNakes + '</span><span class="kpi-note">Terisolasi dari registrasi publik</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Ibu Hamil Terdaftar</span><span class="kpi-value">' + summary.totalBumil + '</span><span class="kpi-note">Identitas inisial &amp; ID unik</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Suami Terhubung</span><span class="kpi-value">' + summary.totalSuami + '</span><span class="kpi-note">Pairing kode keluarga</span></div>' +
      '    <div class="kpi-card"><span class="kpi-label">Total Log Simulasi</span><span class="kpi-value">' + (summary.totalHealthLogs + summary.totalPsychLogs) + '</span><span class="kpi-note">' + summary.totalVideos + ' video edukasi aktif</span></div>' +
      '  </div>' +
      '  <div class="grid-2">' +
      '    <div class="card">' +
      '      <div class="card-header">' +
      '        <div>' +
      '          <h2 class="card-title">Buat Akun Tenaga Kesehatan (Nakes)</h2>' +
      '          <p class="card-subtitle">Gunakan inisial Nakes untuk menjaga kepatuhan privasi.</p>' +
      '        </div>' +
      '      </div>' +
      '      <form id="form-create-nakes">' +
      '        <div class="form-group">' +
      '          <label class="form-label" for="nakes-initial">Inisial Nakes</label>' +
      '          <input class="form-control" id="nakes-initial" type="text" maxlength="16" placeholder="Contoh: Bd. S.W. atau Dr. A.P." required />' +
      '        </div>' +
      '        <div class="form-group">' +
      '          <label class="form-label" for="nakes-specialty">Peran / Profesi Simulasi</label>' +
      '          <input class="form-control" id="nakes-specialty" type="text" placeholder="Contoh: Bidan KIA / Dokter Umum" required />' +
      '        </div>' +
      '        <div class="form-group">' +
      '          <label class="form-label" for="nakes-pin">PIN Awal (min. 4 karakter)</label>' +
      '          <input class="form-control" id="nakes-pin" type="text" minlength="4" value="1234" required />' +
      '        </div>' +
      '        <button type="submit" class="btn btn-primary">Buat &amp; Terbitkan Kredensial Nakes</button>' +
      '      </form>' +
      '    </div>' +
      '    <div class="card-cream">' +
      '      <div class="card-header">' +
      '        <div>' +
      '          <h2 class="card-title">Kontrol Simulasi &amp; Kepatuhan</h2>' +
      '          <p class="card-subtitle">Pengelolaan database lokal browser (<code>localStorage</code>).</p>' +
      '        </div>' +
      '      </div>' +
      '      <p style="font-size:13.5px;color:var(--text-secondary);margin-top:0;">Seluruh data tersimpan lokal di browser tanpa API eksternal. Gunakan tombol di bawah jika ingin mengembalikan data demo awal.</p>' +
      '      <div style="display:flex;gap:10px;flex-wrap:wrap;">' +
      '        <button type="button" id="admin-reset-sim" class="btn btn-danger">Reset Semua Data Simulasi</button>' +
      '      </div>' +
      '    </div>' +
      '  </div>' +
      '  <div class="card">' +
      '    <div class="card-header">' +
      '      <div>' +
      '        <h2 class="card-title">Daftar Akun Tenaga Kesehatan (Nakes)</h2>' +
      '        <p class="card-subtitle">Kelola status akses dan bagikan kredensial resmi kepada Nakes.</p>' +
      '      </div>' +
      '    </div>' +
      '    <div class="table-wrap">' +
      '      <table class="data-table">' +
      '        <thead><tr><th>ID Unik</th><th>Inisial</th><th>Profesi</th><th>Status</th><th>Dibuat</th><th>Aksi Admin</th></tr></thead>' +
      '        <tbody>' + rowsHtml + '</tbody>' +
      '      </table>' +
      '    </div>' +
      '  </div>' +
      '</div>';

    var form = document.getElementById('form-create-nakes');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var res = store.createNakesAccount({
          initial: document.getElementById('nakes-initial').value,
          specialty: document.getElementById('nakes-specialty').value,
          pin: document.getElementById('nakes-pin').value
        });
        if (!res.ok) {
          global.BumiluvUI.showToast(res.message);
          return;
        }
        global.BumiluvUI.showToast('Akun Nakes ' + res.user.id + ' berhasil dibuat.');
        showCredentialsModal(res.user);
      });
    }

    container.querySelectorAll('[data-toggle-nakes]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var res = store.toggleNakesStatus(btn.getAttribute('data-toggle-nakes'));
        if (res.ok) {
          global.BumiluvUI.showToast('Status ' + res.user.initial + ' kini ' + (res.user.active ? 'Aktif' : 'Nonaktif') + '.');
        }
      });
    });

    container.querySelectorAll('[data-share-nakes]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var n = store.getUserById(btn.getAttribute('data-share-nakes'));
        if (n) showCredentialsModal(n);
      });
    });

    container.querySelectorAll('[data-reset-pin]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-reset-pin');
        var n = store.getUserById(id);
        if (!n) return;
        global.BumiluvUI.openModal(
          'Reset PIN Nakes — ' + n.initial,
          '<form id="modal-reset-pin-form">' +
          '  <div class="form-group">' +
          '    <label class="form-label">PIN Baru (min. 4 karakter)</label>' +
          '    <input class="form-control" id="new-nakes-pin" type="text" minlength="4" value="2026" required />' +
          '  </div>' +
          '  <button type="submit" class="btn btn-primary">Simpan PIN Baru</button>' +
          '</form>',
          function () {
            document.getElementById('modal-reset-pin-form').addEventListener('submit', function (ev) {
              ev.preventDefault();
              var newPin = document.getElementById('new-nakes-pin').value;
              var res = store.resetNakesPin(id, newPin);
              if (res.ok) {
                global.BumiluvUI.closeModal();
                global.BumiluvUI.showToast('PIN Nakes ' + n.id + ' diperbarui.');
              }
            });
          }
        );
      });
    });

    var resetSimBtn = document.getElementById('admin-reset-sim');
    if (resetSimBtn) {
      resetSimBtn.addEventListener('click', function () {
        store.resetSimulationData();
        global.BumiluvUI.showToast('Seluruh data simulasi direset ke kondisi awal.');
      });
    }
  }

  function showCredentialsModal(nakesUser) {
    var esc = global.BumiluvStore.esc;
    var credText =
      'KREDENSIAL NAKES BUMILUV (SIMULASI)\n' +
      'ID Unik : ' + nakesUser.id + '\n' +
      'Inisial : ' + nakesUser.initial + '\n' +
      'PIN     : ' + nakesUser.pin + '\n' +
      'Status  : ' + (nakesUser.active ? 'Aktif' : 'Nonaktif');

    global.BumiluvUI.openModal(
      'Bagikan Kredensial Nakes',
      '<div class="stack-sm">' +
      '  <div class="card-cream">' +
      '    <div><strong>ID Unik:</strong> <code>' + esc(nakesUser.id) + '</code></div>' +
      '    <div><strong>Inisial:</strong> ' + esc(nakesUser.initial) + '</div>' +
      '    <div><strong>Profesi:</strong> ' + esc(nakesUser.specialty || '-') + '</div>' +
      '    <div><strong>PIN Login:</strong> <code>' + esc(nakesUser.pin) + '</code></div>' +
      '  </div>' +
      '  <p style="font-size:13px;color:var(--text-secondary);margin:0;">Berikan kredensial ini secara internal kepada Tenaga Kesehatan terkait untuk login ke Portal Nakes.</p>' +
      '  <button type="button" class="btn btn-primary" id="copy-nakes-cred">Salin Teks Kredensial</button>' +
      '</div>',
      function () {
        var btn = document.getElementById('copy-nakes-cred');
        if (btn) {
          btn.addEventListener('click', function () {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              navigator.clipboard.writeText(credText).then(function () {
                global.BumiluvUI.showToast('Kredensial disalin ke clipboard!');
              });
            } else {
              global.BumiluvUI.showToast('Silakan salin manual: ' + nakesUser.id + ' / PIN ' + nakesUser.pin);
            }
          });
        }
      }
    );
  }

  global.BumiluvViews = global.BumiluvViews || {};
  global.BumiluvViews.admin = { render: render };
})(window);
