/* ==========================================================================
   HiBumil — Clean Application Router & Responsive Navigation Shell
   ========================================================================== */
(function (global) {
  var currentRoute = null;
  var mobileMenuOpen = false;
  var lastUserId = null;

  var ICONS = {
    staff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    tracker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>',
    fetus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7a3 3 0 0 1 2 5.2c-1 .9-1.5 1.8-1.5 3.3"/><circle cx="12" cy="18" r="0.6" fill="currentColor"/></svg>',
    anc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 16l2 2 4-4"/></svg>',
    psychology: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>',
    reminder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    education: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>',
    chatbot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    profile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    menu: '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>'
  };

  function getRoleRoutes(role) {
    if (role === 'nakes') {
      return ['staff', 'dashboard', 'tracker', 'fetus', 'anc', 'psychology', 'reminder', 'education', 'chatbot', 'profile'];
    }
    return ['dashboard', 'tracker', 'fetus', 'anc', 'psychology', 'reminder', 'education', 'chatbot', 'profile'];
  }

  function getDefaultRoute(role) {
    return role === 'nakes' ? 'staff' : 'dashboard';
  }

  function getRouteMeta(route) {
    var map = {
      staff: { navLabel: 'Panel Petugas', shortLabel: 'Petugas', title: 'Panel Petugas', subtitle: 'Daftar ibu hamil terdaftar dan hasil perkembangannya' },
      dashboard: { navLabel: 'Beranda', shortLabel: 'Beranda', title: 'Beranda', subtitle: 'Ringkasan kehamilan, ANC berikutnya, obat, dan skor stres' },
      tracker: { navLabel: 'Tracker', shortLabel: 'Tracker', title: 'Tracker Keluhan', subtitle: 'Keluhan fisik harian dan deteksi tanda bahaya' },
      fetus: { navLabel: 'Janin', shortLabel: 'Janin', title: 'Perkembangan Janin', subtitle: 'Catatan berat janin, usia kehamilan, dan HPL' },
      anc: { navLabel: 'Jadwal ANC 10T', shortLabel: 'ANC 10T', title: 'Jadwal ANC 10T', subtitle: 'Pemeriksaan K1–K6 dengan komponen T1 sampai T10' },
      psychology: { navLabel: 'Psikologi', shortLabel: 'Psikologi', title: 'Psikologi', subtitle: 'Cek-in suasana hati dan skrining stres 2 mingguan' },
      reminder: { navLabel: 'Reminder', shortLabel: 'Reminder', title: 'Reminder', subtitle: 'Jadwal kunjungan ANC K1–K6 dan pengingat minum obat' },
      education: { navLabel: 'Edukasi', shortLabel: 'Edukasi', title: 'Edukasi', subtitle: 'Video edukasi, artikel panduan, dan kuis kehamilan' },
      chatbot: { navLabel: 'Chatbot', shortLabel: 'Chatbot', title: 'Asisten HiBumil', subtitle: 'Tanya jawab kehamilan dan informasi darurat' },
      profile: { navLabel: 'Profil', shortLabel: 'Profil', title: 'Profil', subtitle: 'Identitas akun, HPHT, relasi pendamping, dan fasilitas kesehatan' }
    };
    return map[route] || map.dashboard;
  }

  function getRoleBadgeInfo(role) {
    if (role === 'nakes') return { label: 'Nakes', cls: 'badge-sage' };
    if (role === 'suami') return { label: 'Suami', cls: 'badge-amber' };
    return { label: 'Ibu Hamil', cls: 'badge-pink' };
  }

  function navigate(route) {
    var user = global.HiBumilStore.getCurrentUser();
    if (!user) return;
    var allowed = getRoleRoutes(user.role);
    if (allowed.indexOf(route) < 0) route = getDefaultRoute(user.role);
    currentRoute = route;
    mobileMenuOpen = false;
    if (window.location.hash !== '#' + route) {
      history.replaceState(null, '', '#' + route);
    }
    renderApp();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function resolveInitialRoute(user) {
    var allowed = getRoleRoutes(user.role);
    var hashRoute = (window.location.hash || '').replace(/^#/, '').trim();
    if (hashRoute && allowed.indexOf(hashRoute) >= 0) return hashRoute;
    if (currentRoute && allowed.indexOf(currentRoute) >= 0) return currentRoute;
    return getDefaultRoute(user.role);
  }

  function getNavBadge(routeKey, user) {
    var store = global.HiBumilStore;
    if (routeKey === 'staff' && user.role === 'nakes') {
      var patients = store.getUsersByRole('bumil');
      var urgentCount = patients.filter(function (b) {
        var p = store.getPatientPriority(b.id);
        return p.hasDanger || p.needsSupport || p.level === 'high';
      }).length;
      if (urgentCount > 0) return '<span class="nav-badge nav-badge-danger">' + urgentCount + '</span>';
      if (patients.length > 0) return '<span class="nav-badge">' + patients.length + '</span>';
    }
    if (routeKey === 'reminder' && user.role === 'bumil') {
      var med = store.getMedTodaySummary(user.id);
      if (med.remaining > 0) return '<span class="nav-badge">' + med.remaining + '</span>';
    }
    return '';
  }

  function renderNavGroups(user) {
    var esc = global.HiBumilStore.esc;
    var groups = [
      { label: user.role === 'nakes' ? 'Petugas' : 'Utama', items: user.role === 'nakes' ? ['staff', 'dashboard'] : ['dashboard'] },
      { label: 'Pemantauan', items: ['tracker', 'fetus', 'anc', 'psychology', 'reminder'] },
      { label: 'Lainnya', items: ['education', 'chatbot', 'profile'] }
    ];

    return groups.map(function (g) {
      var buttons = g.items.map(function (key) {
        var meta = getRouteMeta(key);
        var isActive = key === currentRoute;
        return (
          '<button type="button" class="nav-item ' + (isActive ? 'active' : '') + '" data-nav="' + esc(key) + '">' +
          (ICONS[key] || '') +
          '  <span>' + esc(meta.navLabel) + '</span>' +
          getNavBadge(key, user) +
          '</button>'
        );
      }).join('');
      return '<div class="nav-section-label">' + esc(g.label) + '</div>' + buttons;
    }).join('');
  }

  function renderMobileBottomNav(user) {
    var esc = global.HiBumilStore.esc;
    var primary = user.role === 'nakes'
      ? ['staff', 'tracker', 'anc', 'education']
      : ['dashboard', 'tracker', 'anc', 'psychology'];

    var btns = primary.map(function (key) {
      var meta = getRouteMeta(key);
      return (
        '<button type="button" class="mobile-nav-btn ' + (key === currentRoute ? 'active' : '') + '" data-nav="' + esc(key) + '">' +
        (ICONS[key] || '') +
        '  <span>' + esc(meta.shortLabel) + '</span>' +
        '</button>'
      );
    }).join('');

    var isOtherActive = primary.indexOf(currentRoute) < 0;
    return btns +
      '<button type="button" class="mobile-nav-btn ' + (isOtherActive ? 'active' : '') + '" id="mobile-bottom-more">' +
      ICONS.menu +
      '  <span>Menu</span>' +
      '</button>';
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
      currentRoute = getDefaultRoute(user.role);
      if (window.location.hash !== '#' + currentRoute) {
        history.replaceState(null, '', '#' + currentRoute);
      }
    } else {
      var allowedCheck = getRoleRoutes(user.role);
      if (!currentRoute || allowedCheck.indexOf(currentRoute) < 0) {
        currentRoute = getDefaultRoute(user.role);
      }
    }

    var roleInfo = getRoleBadgeInfo(user.role);
    var activeMeta = getRouteMeta(currentRoute);

    var subConnectionInfo = '';
    if (user.role === 'bumil') {
      subConnectionInfo =
        '<div class="sidebar-code-chip">' +
        '  <strong>' + esc(user.pairingCode) + '</strong>' +
        '  <button type="button" id="sidebar-copy-code" class="btn btn-outline btn-sm" style="padding:3px 8px;font-size:11px;">Salin</button>' +
        '</div>';
    } else if (user.role === 'suami') {
      var wife = store.getUserById(user.linkedBumilId);
      subConnectionInfo =
        '<div style="font-size:11.5px;color:var(--text-muted);margin-top:6px;">Istri: ' +
        esc(wife ? wife.name : 'Belum tertaut') +
        '</div>';
    }

    root.innerHTML =
      '<div class="app-shell">' +
      '  <div class="sidebar-overlay ' + (mobileMenuOpen ? 'open' : '') + '" id="sidebar-overlay"></div>' +
      '  <aside class="sidebar ' + (mobileMenuOpen ? 'open' : '') + '" aria-label="Navigasi">' +
      '    <div class="sidebar-brand">' +
      '      <div class="sidebar-brand-left">' +
      '        <div class="brand-logo">HB</div>' +
      '        <div>' +
      '          <h2 class="brand-title">HiBumil</h2>' +
      '          <span class="brand-subtitle">Pemantauan Kehamilan</span>' +
      '        </div>' +
      '      </div>' +
      '      <button type="button" class="sidebar-close-btn" id="mobile-sidebar-close" aria-label="Tutup menu">&times;</button>' +
      '    </div>' +
      '    <div class="sidebar-user-card">' +
      '      <div class="sidebar-user-name">' + esc(user.name) + '</div>' +
      '      <div class="sidebar-user-meta">' +
      '        <span class="user-id">' + esc(user.initial || user.id) + '</span>' +
      '        <span class="badge ' + roleInfo.cls + '">' + esc(roleInfo.label) + '</span>' +
      '      </div>' +
      subConnectionInfo +
      '    </div>' +
      '    <nav class="sidebar-nav">' + renderNavGroups(user) + '</nav>' +
      '    <div class="sidebar-footer">' +
      '      <button type="button" id="sidebar-logout-btn" class="btn btn-outline btn-sm" style="width:100%;">Keluar</button>' +
      '    </div>' +
      '  </aside>' +
      '  <div class="main-content">' +
      '    <header class="topbar">' +
      '      <div class="topbar-left">' +
      '        <button type="button" class="mobile-menu-btn" id="mobile-menu-toggle" aria-label="Menu">' + ICONS.menu + '</button>' +
      '        <div class="topbar-title-group">' +
      '          <h1>' + esc(activeMeta.title) + '</h1>' +
      '          <div class="topbar-subtitle">' + esc(activeMeta.subtitle) + '</div>' +
      '        </div>' +
      '      </div>' +
      '      <div class="topbar-actions">' +
      '        <span class="badge ' + roleInfo.cls + '">' + esc(roleInfo.label) + '</span>' +
      '      </div>' +
      '    </header>' +
      '    <main class="page-body" id="view-container"></main>' +
      '  </div>' +
      '  <nav class="mobile-bottom-nav" aria-label="Navigasi bawah">' + renderMobileBottomNav(user) + '</nav>' +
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
            global.HiBumilUI.showToast('Kode koneksi disalin: ' + user.pairingCode);
          });
        } else {
          global.HiBumilUI.showToast('Kode koneksi: ' + user.pairingCode);
        }
      });
    }

    function toggleDrawer() {
      mobileMenuOpen = !mobileMenuOpen;
      renderApp();
    }

    var menuToggle = document.getElementById('mobile-menu-toggle');
    if (menuToggle) menuToggle.addEventListener('click', toggleDrawer);

    var closeDrawerBtn = document.getElementById('mobile-sidebar-close');
    if (closeDrawerBtn) closeDrawerBtn.addEventListener('click', function () {
      mobileMenuOpen = false;
      renderApp();
    });

    var moreBtn = document.getElementById('mobile-bottom-more');
    if (moreBtn) moreBtn.addEventListener('click', toggleDrawer);

    var overlay = document.getElementById('sidebar-overlay');
    if (overlay) overlay.addEventListener('click', function () {
      mobileMenuOpen = false;
      renderApp();
    });

    var logoutBtn = document.getElementById('sidebar-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        global.HiBumilUI.closeModal();
        history.replaceState(null, '', window.location.pathname);
        store.logout();
        global.HiBumilUI.showToast('Keluar dari akun.');
      });
    }

    var viewContainer = document.getElementById('view-container');
    var viewModule = global.HiBumilViews && global.HiBumilViews[currentRoute];
    if (viewContainer && viewModule && typeof viewModule.render === 'function') {
      viewModule.render(viewContainer);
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
