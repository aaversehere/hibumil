/* ==========================================================================
   HiBumil — Main Application Router & Strict 3-Panel Navigation Shell
   Panels: Panel Pasien ('bumil'), Panel Suami ('suami'), Panel Perawat ('perawat')
   ========================================================================== */
(function (global) {
  var currentRoute = null;
  var mobileMenuOpen = false;
  var lastUserId = null;

  var ICONS = {
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
    psychology: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    anc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 16l2 2 4-4"/></svg>',
    education: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    profile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    excel: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/></svg>',
    menu: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>'
  };

  function getRoleRoutes(role) {
    if (role === 'bumil') {
      // Panel Pasien: Hanya mengisi Psikologis, ANC, & Edukasi (+ Profil/Kode Koneksi)
      return ['psychology', 'anc', 'education', 'profile'];
    }
    if (role === 'suami') {
      // Panel Suami: Hanya melihat perkembangan hamil istrinya
      return ['dashboard', 'psychology', 'anc', 'education', 'profile'];
    }
    // Panel Perawat: Hanya memonitoring perkembangan ibu (+ Convert Excel)
    return ['dashboard', 'psychology', 'anc', 'education', 'profile'];
  }

  function getDefaultRoute(role) {
    return role === 'bumil' ? 'psychology' : 'dashboard';
  }

  function getRouteMeta(route, role) {
    if (role === 'bumil') {
      var pasienMeta = {
        psychology: {
          navLabel: 'Psikologis',
          shortLabel: 'Psikologis',
          title: 'Panel Pasien — Pengisian Psikologis Ibu',
          subtitle: 'Isi jurnal suasana hati harian & kuesioner kesejahteraan psikologis kehamilan'
        },
        anc: {
          navLabel: 'Pemeriksaan ANC',
          shortLabel: 'ANC',
          title: 'Panel Pasien — Pengisian Pemeriksaan ANC',
          subtitle: 'Isi riwayat kunjungan ANC (K1–K6), tanda vital, dan komponen 10T'
        },
        education: {
          navLabel: 'Edukasi Kehamilan',
          shortLabel: 'Edukasi',
          title: 'Panel Pasien — Edukasi & Kuis Kehamilan',
          subtitle: 'Pelajari artikel & video panduan serta isi kuis pemahaman kehamilan'
        },
        profile: {
          navLabel: 'Profil & Kode Koneksi',
          shortLabel: 'Kode Suami',
          title: 'Panel Pasien — Profil & Kode Koneksi Suami',
          subtitle: 'Bagikan Kode Koneksi kepada suami & kelola informasi dasar kehamilan'
        }
      };
      return pasienMeta[route] || pasienMeta.psychology;
    }

    if (role === 'suami') {
      var suamiMeta = {
        dashboard: {
          navLabel: 'Perkembangan Istri',
          shortLabel: 'Ringkasan',
          title: 'Panel Suami — Perkembangan Kehamilan Istri',
          subtitle: 'Pantauan lengkap usia kehamilan, tanda vital ANC, psikologis & edukasi istri (Read-Only)'
        },
        psychology: {
          navLabel: 'Psikologis Istri',
          shortLabel: 'Psikologis',
          title: 'Panel Suami — Perkembangan Psikologis Istri',
          subtitle: 'Lihat suasana hati, tingkat stres, dan hasil skrining psikologis istri'
        },
        anc: {
          navLabel: 'Pemeriksaan ANC Istri',
          shortLabel: 'ANC',
          title: 'Panel Suami — Riwayat ANC Istri',
          subtitle: 'Lihat progres kunjungan ANC K1–K6 dan pemeriksaan tanda vital istri'
        },
        education: {
          navLabel: 'Progres Edukasi Istri',
          shortLabel: 'Edukasi',
          title: 'Panel Suami — Progres Edukasi Istri',
          subtitle: 'Lihat materi yang telah dipelajari serta capaian kuis edukasi istri'
        },
        profile: {
          navLabel: 'Profil & Koneksi',
          shortLabel: 'Profil',
          title: 'Panel Suami — Profil & Status Koneksi Istri',
          subtitle: 'Informasi akun suami dan kode koneksi pasangan'
        }
      };
      return suamiMeta[route] || suamiMeta.dashboard;
    }

    var perawatMeta = {
      dashboard: {
        navLabel: 'Monitoring Ibu',
        shortLabel: 'Monitoring',
        title: 'Panel Perawat — Monitoring Perkembangan Ibu',
        subtitle: 'Pemantauan perkembangan seluruh ibu hamil & konversi laporan ke Excel'
      },
      psychology: {
        navLabel: 'Monitoring Psikologis',
        shortLabel: 'Psikologis',
        title: 'Panel Perawat — Monitoring Psikologis Ibu',
        subtitle: 'Pemantauan tren suasana hati, stres, dan skrining psikologis pasien (Read-Only)'
      },
      anc: {
        navLabel: 'Monitoring ANC',
        shortLabel: 'ANC',
        title: 'Panel Perawat — Monitoring Pemeriksaan ANC',
        subtitle: 'Pemantauan capaian kunjungan K1–K6, tanda vital, dan komponen 10T pasien (Read-Only)'
      },
      education: {
        navLabel: 'Monitoring Edukasi',
        shortLabel: 'Edukasi',
        title: 'Panel Perawat — Monitoring Edukasi Ibu',
        subtitle: 'Pemantauan penyelesaian materi edukasi dan hasil kuis pasien (Read-Only)'
      },
      profile: {
        navLabel: 'Profil Perawat',
        shortLabel: 'Profil',
        title: 'Panel Perawat — Profil & Akun',
        subtitle: 'Informasi akun perawat dan ekspor rekapitulasi data pasien'
      }
    };
    return perawatMeta[route] || perawatMeta.dashboard;
  }

  function getRoleBadgeInfo(role) {
    if (role === 'perawat') return { label: 'Panel Perawat', cls: 'badge-sage' };
    if (role === 'suami') return { label: 'Panel Suami', cls: 'badge-amber' };
    return { label: 'Panel Pasien', cls: 'badge-pink' };
  }

  function navigate(route) {
    var user = global.HiBumilStore.getCurrentUser();
    if (!user) return;
    var allowed = getRoleRoutes(user.role);
    if (allowed.indexOf(route) < 0) {
      route = getDefaultRoute(user.role);
    }
    currentRoute = route;
    mobileMenuOpen = false;
    if (window.location.hash !== '#' + route) {
      history.replaceState(null, '', '#' + route);
    }
    renderApp();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function resolveInitialRoute(user) {
    var allowed = getRoleRoutes(user.role);
    var hashRoute = (window.location.hash || '').replace(/^#/, '').trim();
    if (hashRoute && allowed.indexOf(hashRoute) >= 0) {
      return hashRoute;
    }
    if (currentRoute && allowed.indexOf(currentRoute) >= 0) {
      return currentRoute;
    }
    return getDefaultRoute(user.role);
  }

  function getNavBadge(routeKey, user) {
    var store = global.HiBumilStore;
    if (routeKey === 'dashboard' && user.role === 'perawat') {
      var totalPatients = store.getUsersByRole('bumil').length;
      if (totalPatients > 0) {
        return '<span class="nav-badge">' + totalPatients + '</span>';
      }
    }
    return '';
  }

  function renderApp() {
    var root = document.getElementById('app-root');
    if (!root) return;

    var store = global.HiBumilStore;
    var esc = store.esc;
    var user = store.getCurrentUser();

    if (!user) {
      lastUserId = null;
      currentRoute = null;
      if (global.HiBumilViews && global.HiBumilViews.auth) {
        global.HiBumilViews.auth.render(root);
      }
      return;
    }

    if (lastUserId !== user.id) {
      lastUserId = user.id;
      currentRoute = resolveInitialRoute(user);
    } else {
      var allowedCheck = getRoleRoutes(user.role);
      if (!currentRoute || allowedCheck.indexOf(currentRoute) < 0) {
        currentRoute = getDefaultRoute(user.role);
      }
    }

    var allowedRoutes = getRoleRoutes(user.role);
    var roleInfo = getRoleBadgeInfo(user.role);
    var activeMeta = getRouteMeta(currentRoute, user.role);

    var navItemsHtml = allowedRoutes
      .map(function (key) {
        var meta = getRouteMeta(key, user.role);
        var isActive = key === currentRoute;
        return (
          '<button type="button" class="nav-item ' + (isActive ? 'active' : '') + '" data-nav="' + esc(key) + '">' +
          (ICONS[key] || '') +
          '  <span>' + esc(meta.navLabel) + '</span>' +
          getNavBadge(key, user) +
          '</button>'
        );
      })
      .join('');

    var mobileNavHtml = allowedRoutes
      .map(function (key) {
        var meta = getRouteMeta(key, user.role);
        return (
          '<button type="button" class="mobile-nav-btn ' + (key === currentRoute ? 'active' : '') + '" data-nav="' + esc(key) + '">' +
          (ICONS[key] || '') +
          '  <span>' + esc(meta.shortLabel) + '</span>' +
          '</button>'
        );
      })
      .join('');

    var subConnectionInfo = '';
    if (user.role === 'bumil') {
      subConnectionInfo =
        '<div style="margin-top:8px;padding:7px 9px;background:var(--pink-mist);border:1px dashed var(--pink-soft);border-radius:10px;">' +
        '  <div style="font-size:10.5px;font-weight:700;color:var(--text-secondary);">KODE KONEKSI SUAMI</div>' +
        '  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:2px;">' +
        '    <strong style="font-size:13.5px;color:var(--rose-deep);letter-spacing:0.04em;">' + esc(user.pairingCode) + '</strong>' +
        '    <button type="button" id="sidebar-copy-code" class="btn btn-outline btn-sm" style="padding:2px 8px;font-size:11px;">Salin</button>' +
        '  </div>' +
        '</div>';
    } else if (user.role === 'suami') {
      var wife = store.getUserById(user.linkedBumilId);
      subConnectionInfo =
        '<div style="font-size:11.5px;color:var(--text-secondary);margin-top:6px;">Istri Terhubung: <strong>' +
        esc(wife ? wife.name : 'Belum Tertaut') +
        '</strong></div>';
    } else if (user.role === 'perawat') {
      subConnectionInfo =
        '<div style="font-size:11.5px;color:var(--text-secondary);margin-top:6px;">' +
        esc(user.unit || 'Monitoring Perkembangan Ibu') +
        '</div>';
    }

    var topbarNurseExcelBtn = user.role === 'perawat'
      ? '<button type="button" id="topbar-export-excel" class="btn btn-excel btn-sm" style="display:inline-flex;align-items:center;gap:6px;">' +
        ICONS.excel +
        '<span>Convert Excel (.xls)</span></button>'
      : '';

    root.innerHTML =
      '<div class="app-shell">' +
      '  <div class="sidebar-overlay ' + (mobileMenuOpen ? 'open' : '') + '" id="sidebar-overlay"></div>' +
      '  <aside class="sidebar ' + (mobileMenuOpen ? 'open' : '') + '" aria-label="Navigasi Utama">' +
      '    <div class="sidebar-brand">' +
      '      <div class="brand-logo">HB</div>' +
      '      <div>' +
      '        <h2 class="brand-title">HiBumil</h2>' +
      '        <span class="brand-subtitle">Pendampingan Kehamilan Ibu</span>' +
      '      </div>' +
      '    </div>' +
      '    <div class="sidebar-user-card">' +
      '      <div class="sidebar-user-top">' +
      '        <span class="user-initial">' + esc(user.name) + '</span>' +
      '        <span class="badge ' + roleInfo.cls + '">' + esc(roleInfo.label) + '</span>' +
      '      </div>' +
      '      <div class="user-id" style="margin-top:2px;">@' + esc(user.username || user.id) + ' &bull; ' + esc(user.id) + '</div>' +
      subConnectionInfo +
      '    </div>' +
      '    <nav class="sidebar-nav">' +
      '      <div class="nav-section-label">Menu ' + esc(roleInfo.label) + '</div>' +
      navItemsHtml +
      '    </nav>' +
      '    <div class="sidebar-footer">' +
      '      <button type="button" id="sidebar-logout-btn" class="btn btn-outline btn-sm" style="width:100%;">Keluar Akun (Logout)</button>' +
      '    </div>' +
      '  </aside>' +
      '  <div class="main-content">' +
      '    <header class="topbar">' +
      '      <div class="topbar-left">' +
      '        <button type="button" class="mobile-menu-btn" id="mobile-menu-toggle" aria-label="Buka Menu">' + ICONS.menu + ' <span>Menu</span></button>' +
      '        <div class="topbar-title-group">' +
      '          <h1>' + esc(activeMeta.title) + '</h1>' +
      '          <div class="topbar-subtitle">' + esc(activeMeta.subtitle) + '</div>' +
      '        </div>' +
      '      </div>' +
      '      <div class="topbar-actions">' +
      topbarNurseExcelBtn +
      '        <span class="badge ' + roleInfo.cls + '">' + esc(roleInfo.label) + '</span>' +
      '      </div>' +
      '    </header>' +
      '    <main class="page-body" id="view-container"></main>' +
      '  </div>' +
      '  <nav class="mobile-bottom-nav" aria-label="Navigasi Bawah">' + mobileNavHtml + '</nav>' +
      '</div>';

    root.querySelectorAll('[data-nav]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        navigate(btn.getAttribute('data-nav'));
      });
    });

    var copyCodeBtn = document.getElementById('sidebar-copy-code');
    if (copyCodeBtn && user.pairingCode) {
      copyCodeBtn.addEventListener('click', function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(user.pairingCode).then(function () {
            global.HiBumilUI.showToast('Kode Koneksi Suami (' + user.pairingCode + ') disalin!');
          });
        } else {
          global.HiBumilUI.showToast('Kode Koneksi Suami: ' + user.pairingCode);
        }
      });
    }

    var topbarExcelBtn = document.getElementById('topbar-export-excel');
    if (topbarExcelBtn && user.role === 'perawat') {
      topbarExcelBtn.addEventListener('click', function () {
        var res = store.exportPatientsToExcel(null);
        if (!res.ok) {
          global.HiBumilUI.showToast(res.message);
        } else {
          global.HiBumilUI.showToast('Data ' + res.count + ' pasien diconvert ke Excel (' + res.filename + ').');
        }
      });
    }

    var menuToggle = document.getElementById('mobile-menu-toggle');
    if (menuToggle) {
      menuToggle.addEventListener('click', function () {
        mobileMenuOpen = !mobileMenuOpen;
        renderApp();
      });
    }

    var overlay = document.getElementById('sidebar-overlay');
    if (overlay) {
      overlay.addEventListener('click', function () {
        mobileMenuOpen = false;
        renderApp();
      });
    }

    var logoutBtn = document.getElementById('sidebar-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        global.HiBumilUI.closeModal();
        store.logout();
        global.HiBumilUI.showToast('Anda keluar dari akun ' + user.name + '.');
      });
    }

    var viewContainer = document.getElementById('view-container');
    var viewModule = global.HiBumilViews && global.HiBumilViews[currentRoute];
    if (viewContainer && viewModule && typeof viewModule.render === 'function') {
      viewModule.render(viewContainer);
    } else if (viewContainer) {
      viewContainer.innerHTML = '<div class="alert alert-warn">Halaman sedang dimuat...</div>';
    }
  }

  window.addEventListener('hashchange', function () {
    var user = global.HiBumilStore.getCurrentUser();
    if (!user) return;
    var hashRoute = (window.location.hash || '').replace(/^#/, '').trim();
    if (hashRoute && hashRoute !== currentRoute) {
      var allowed = getRoleRoutes(user.role);
      if (allowed.indexOf(hashRoute) >= 0) {
        currentRoute = hashRoute;
        renderApp();
      }
    }
  });

  global.HiBumilStore.subscribe(function () {
    renderApp();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderApp);
  } else {
    renderApp();
  }

  global.HiBumilApp = {
    navigate: navigate,
    render: renderApp
  };
})(window);
