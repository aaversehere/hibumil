/* ==========================================================================
   HiBumil — Centralized Client-Side Store (Clean DB + Strict RBAC + Nurse Excel Export)
   Roles: 'bumil' (Pasien), 'suami' (Suami), 'perawat' (Perawat)
   ========================================================================== */
(function (global) {
  var DB_KEY = 'hibumil_db_v3';
  var SESSION_KEY = 'hibumil_session_v3';

  // Legacy keys to purge automatically for a 100% clean slate
  var LEGACY_KEYS = ['bumiluv_db_v1', 'bumiluv_session_v1', 'hibumil_db_v1', 'hibumil_session_v1', 'hibumil_db_v2', 'hibumil_session_v2'];

  var listeners = [];
  var db = null;
  var session = {
    userId: null,
    selectedPatientId: null
  };

  function safeParse(str, fallback) {
    try {
      return str ? JSON.parse(str) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function load() {
    // Purge legacy BUMILUV storage keys
    for (var i = 0; i < LEGACY_KEYS.length; i++) {
      try {
        localStorage.removeItem(LEGACY_KEYS[i]);
      } catch (e) {}
    }

    var rawDb = localStorage.getItem(DB_KEY);
    if (!rawDb) {
      db = global.HiBumilSeed.createInitialSeedData();
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } else {
      db = safeParse(rawDb, null);
      if (!db || !Array.isArray(db.users)) {
        db = global.HiBumilSeed.createInitialSeedData();
        localStorage.setItem(DB_KEY, JSON.stringify(db));
      }
      db.psychLogs = Array.isArray(db.psychLogs) ? db.psychLogs : [];
      db.screenings = Array.isArray(db.screenings) ? db.screenings : [];
      db.ancVisits = Array.isArray(db.ancVisits) ? db.ancVisits : [];
      db.healthLogs = Array.isArray(db.healthLogs) ? db.healthLogs : [];
      db.educationProgress = Array.isArray(db.educationProgress) ? db.educationProgress : [];
      db.quizResults = Array.isArray(db.quizResults) ? db.quizResults : [];
    }

    var rawSess = localStorage.getItem(SESSION_KEY);
    if (rawSess) {
      var parsedSess = safeParse(rawSess, {});
      session.userId = parsedSess.userId || null;
      session.selectedPatientId = parsedSess.selectedPatientId || null;
    }
  }

  function persistDb() {
    db.meta = db.meta || {};
    db.meta.lastUpdated = new Date().toISOString();
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    notify();
  }

  function persistSession() {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    notify();
  }

  function notify() {
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i]();
      } catch (err) {
        console.error('HiBumil store listener error:', err);
      }
    }
  }

  function subscribe(fn) {
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (item) {
        return item !== fn;
      });
    };
  }

  // Real-time sync across tabs
  window.addEventListener('storage', function (e) {
    if (e.key === DB_KEY && e.newValue) {
      var updated = safeParse(e.newValue, null);
      if (updated && Array.isArray(updated.users)) {
        db = updated;
        notify();
      }
    } else if (e.key === SESSION_KEY && e.newValue) {
      var updatedSess = safeParse(e.newValue, {});
      session.userId = updatedSess.userId || null;
      session.selectedPatientId = updatedSess.selectedPatientId || null;
      notify();
    }
  });

  function esc(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayIso() {
    return global.HiBumilSeed.isoDateOffset(0);
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  }

  function validateNameAndUsername(nameInput, usernameInput) {
    var name = (nameInput || '').trim();
    var username = (usernameInput || '').trim();
    if (!name || name.length < 2) {
      return { ok: false, message: 'Nama lengkap / panggilan wajib diisi (minimal 2 karakter).' };
    }
    if (!username || username.length < 3) {
      return { ok: false, message: 'Username wajib diisi (minimal 3 karakter, tanpa spasi).' };
    }
    if (/\s/.test(username)) {
      return { ok: false, message: 'Username tidak boleh mengandung spasi (contoh: yuni26 atau suster_ani).' };
    }
    var unameLower = username.toLowerCase();
    var exists = db.users.some(function (u) {
      return (u.username || '').toLowerCase() === unameLower || (u.id || '').toLowerCase() === unameLower;
    });
    if (exists) {
      return { ok: false, message: 'Username "' + username + '" sudah terdaftar. Gunakan username lain atau silakan Login.' };
    }
    return { ok: true, name: name, username: username };
  }

  function calculateHpl(hphtIso) {
    if (!hphtIso) return '-';
    var d = new Date(hphtIso + 'T00:00:00');
    if (isNaN(d.getTime())) return '-';
    d.setDate(d.getDate() + 280);
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function calculateGestationalWeeks(hphtIso, fallbackWeeks) {
    if (!hphtIso) return fallbackWeeks || 1;
    var start = new Date(hphtIso + 'T00:00:00');
    if (isNaN(start.getTime())) return fallbackWeeks || 1;
    var diffDays = Math.floor((Date.now() - start.getTime()) / (1000 * 60 * 60 * 24));
    var weeks = Math.max(1, Math.min(42, Math.floor(diffDays / 7) || 1));
    return weeks;
  }

  function getTrimester(weeks) {
    if (weeks <= 13) return 'Trimester 1';
    if (weeks <= 27) return 'Trimester 2';
    return 'Trimester 3';
  }

  function getCurrentUser() {
    if (!session.userId) return null;
    var u = db.users.find(function (item) { return item.id === session.userId; }) || null;
    if (!u || u.active === false) {
      session.userId = null;
      session.selectedPatientId = null;
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      return null;
    }
    return u;
  }

  function getUsersByRole(role) {
    return db.users.filter(function (u) { return u.role === role; });
  }

  function getUserById(id) {
    if (!id) return null;
    return db.users.find(function (u) { return u.id === id; }) || null;
  }

  function getHusbandsForBumil(bumilId) {
    return db.users.filter(function (u) {
      return u.role === 'suami' && u.linkedBumilId === bumilId;
    });
  }

  function getEffectiveBumilId() {
    var user = getCurrentUser();
    if (!user) return null;
    if (user.role === 'bumil') return user.id;
    if (user.role === 'suami') return user.linkedBumilId || null;
    if (user.role === 'perawat') {
      var bumils = getUsersByRole('bumil');
      if (!bumils.length) return null;
      var found = bumils.find(function (b) { return b.id === session.selectedPatientId; });
      if (found) return found.id;
      session.selectedPatientId = bumils[0].id;
      return bumils[0].id;
    }
    return null;
  }

  function setSelectedPatientId(bumilId) {
    var user = getCurrentUser();
    if (!user || user.role !== 'perawat') return;
    session.selectedPatientId = bumilId;
    persistSession();
  }

  // =========================================================================
  // Authentication & Sign Up (MUST Sign Up first, then Login separately)
  // =========================================================================
  function login(identifier, password) {
    var key = (identifier || '').trim().toLowerCase();
    var p = (password || '').trim();
    if (!key || !p) {
      return { ok: false, message: 'Masukkan Username / ID Akun beserta Password/PIN.' };
    }
    var user = db.users.find(function (u) {
      return (
        (u.username && u.username.toLowerCase() === key) ||
        (u.id && u.id.toLowerCase() === key) ||
        (u.name && u.name.toLowerCase() === key)
      );
    });
    if (!user) {
      return { ok: false, message: 'Akun belum terdaftar. Silakan Sign Up (Daftar Akun) terlebih dahulu.' };
    }
    if (user.pin !== p) {
      return { ok: false, message: 'Password / PIN yang dimasukkan tidak sesuai.' };
    }

    session.userId = user.id;
    if (user.role === 'perawat') {
      var bumils = getUsersByRole('bumil');
      session.selectedPatientId = bumils.length ? bumils[0].id : null;
    } else {
      session.selectedPatientId = null;
    }
    persistSession();
    return { ok: true, user: user };
  }

  function logout() {
    session.userId = null;
    session.selectedPatientId = null;
    persistSession();
  }

  function generatePairingCode(nameStr) {
    var letters = (nameStr || '').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 2);
    if (letters.length < 2) letters = (letters + 'BM').slice(0, 2);
    var code = '';
    do {
      code = 'HB-' + letters + Math.floor(1000 + Math.random() * 9000);
    } while (db.users.some(function (u) { return u.pairingCode === code; }));
    return code;
  }

  function registerPasien(payload) {
    var check = validateNameAndUsername(payload.name, payload.username);
    if (!check.ok) return check;

    var pin = (payload.pin || '').trim();
    if (pin.length < 4) return { ok: false, message: 'Password / PIN minimal 4 karakter.' };

    var hpht = payload.hpht || global.HiBumilSeed.isoDateOffset(-84);
    var heightCm = Number(payload.heightCm) || 158;
    var age = Number(payload.age) || null;

    var count = getUsersByRole('bumil').length + 1;
    var newId = 'PSN-' + String(count).padStart(3, '0');
    while (getUserById(newId)) {
      newId = 'PSN-' + Math.floor(100 + Math.random() * 900);
    }

    var pairingCode = generatePairingCode(check.name);

    var newUser = {
      id: newId,
      role: 'bumil',
      name: check.name,
      initial: check.name,
      username: check.username,
      pin: pin,
      active: true,
      pairingCode: pairingCode,
      hpht: hpht,
      heightCm: heightCm,
      age: age,
      createdAt: todayIso()
    };

    db.users.push(newUser);

    // Prepare K1-K6 ANC schedule slots based on HPHT (all initially 'Belum Diisi', zero completed history)
    var kWeeks = [
      { code: 'K1', trim: 'Trimester 1', week: 10 },
      { code: 'K2', trim: 'Trimester 2', week: 18 },
      { code: 'K3', trim: 'Trimester 2', week: 24 },
      { code: 'K4', trim: 'Trimester 3', week: 28 },
      { code: 'K5', trim: 'Trimester 3', week: 32 },
      { code: 'K6', trim: 'Trimester 3', week: 36 }
    ];
    kWeeks.forEach(function (k) {
      var d = new Date(hpht + 'T00:00:00');
      d.setDate(d.getDate() + k.week * 7);
      var y = d.getFullYear();
      var m = String(d.getMonth() + 1).padStart(2, '0');
      var day = String(d.getDate()).padStart(2, '0');
      db.ancVisits.push({
        id: uid('anc'),
        bumilId: newId,
        visitCode: k.code,
        trimester: k.trim,
        scheduledWeek: k.week,
        date: y + '-' + m + '-' + day,
        status: 'Terjadwal',
        checklist10T: [],
        vitals: {},
        complaints: '',
        note: ''
      });
    });

    // IMPORTANT: Do NOT set session.userId on signup — user must Login explicitly!
    persistDb();
    return { ok: true, user: newUser };
  }

  function registerSuami(payload) {
    var check = validateNameAndUsername(payload.name, payload.username);
    if (!check.ok) return check;

    var pin = (payload.pin || '').trim();
    if (pin.length < 4) return { ok: false, message: 'Password / PIN minimal 4 karakter.' };

    var code = (payload.pairingCode || '').trim().toUpperCase();
    var wife = null;
    if (code) {
      wife = db.users.find(function (u) {
        return u.role === 'bumil' && (u.pairingCode || '').toUpperCase() === code;
      });
      if (!wife) {
        return {
          ok: false,
          message: 'Kode Koneksi "' + code + '" tidak ditemukan. Pastikan kode dari Panel Pasien istri benar (atau kosongkan dulu dan tautkan setelah istri mendaftar).'
        };
      }
    }

    var count = getUsersByRole('suami').length + 1;
    var newId = 'SMI-' + String(count).padStart(3, '0');
    while (getUserById(newId)) {
      newId = 'SMI-' + Math.floor(100 + Math.random() * 900);
    }

    var newUser = {
      id: newId,
      role: 'suami',
      name: check.name,
      initial: check.name,
      username: check.username,
      pin: pin,
      active: true,
      linkedPairingCode: wife ? wife.pairingCode : null,
      linkedBumilId: wife ? wife.id : null,
      createdAt: todayIso()
    };

    db.users.push(newUser);
    persistDb();
    return { ok: true, user: newUser, wife: wife };
  }

  function registerPerawat(payload) {
    var check = validateNameAndUsername(payload.name, payload.username);
    if (!check.ok) return check;

    var pin = (payload.pin || '').trim();
    if (pin.length < 4) return { ok: false, message: 'Password / PIN minimal 4 karakter.' };

    var count = getUsersByRole('perawat').length + 1;
    var newId = 'PRW-' + String(count).padStart(3, '0');
    while (getUserById(newId)) {
      newId = 'PRW-' + Math.floor(100 + Math.random() * 900);
    }

    var newUser = {
      id: newId,
      role: 'perawat',
      name: check.name,
      initial: check.name,
      username: check.username,
      pin: pin,
      active: true,
      unit: (payload.unit || 'Poli KIA / Keperawatan Maternitas').trim(),
      createdAt: todayIso()
    };

    db.users.push(newUser);
    persistDb();
    return { ok: true, user: newUser };
  }

  function linkSuamiToWife(pairingCode) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'suami') {
      return { ok: false, message: 'Hanya akun Suami yang dapat menautkan Kode Koneksi Istri.' };
    }
    var code = (pairingCode || '').trim().toUpperCase();
    if (!code) {
      return { ok: false, message: 'Masukkan Kode Koneksi dari Panel Pasien istri Anda.' };
    }
    var wife = db.users.find(function (u) {
      return u.role === 'bumil' && (u.pairingCode || '').toUpperCase() === code;
    });
    if (!wife) {
      return { ok: false, message: 'Kode Koneksi tidak ditemukan. Periksa kembali kode di Panel Pasien istri.' };
    }
    cur.linkedPairingCode = wife.pairingCode;
    cur.linkedBumilId = wife.id;
    persistDb();
    return { ok: true, wife: wife };
  }

  // =========================================================================
  // Profile & Settings
  // =========================================================================
  function updatePin(oldPin, newPin) {
    var cur = getCurrentUser();
    if (!cur) return { ok: false, message: 'Sesi tidak ditemukan.' };
    if (cur.pin !== (oldPin || '').trim()) return { ok: false, message: 'Password / PIN lama tidak cocok.' };
    if ((newPin || '').trim().length < 4) return { ok: false, message: 'Password / PIN baru minimal 4 karakter.' };
    cur.pin = newPin.trim();
    persistDb();
    return { ok: true };
  }

  function updateBumilHpht(hpht, heightCm, age) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil') return { ok: false, message: 'Hanya akun Pasien Ibu Hamil.' };
    if (hpht) cur.hpht = hpht;
    if (heightCm) cur.heightCm = Number(heightCm);
    if (age !== undefined && age !== '') cur.age = Number(age);
    persistDb();
    return { ok: true };
  }

  // =========================================================================
  // Data Getters
  // =========================================================================
  function getPsychLogs(bumilId) {
    return db.psychLogs
      .filter(function (l) { return l.bumilId === bumilId; })
      .sort(function (a, b) {
        return a.date.localeCompare(b.date) || (a.createdAt || '').localeCompare(b.createdAt || '');
      });
  }

  function getScreenings(bumilId) {
    return db.screenings
      .filter(function (s) { return s.bumilId === bumilId; })
      .sort(function (a, b) { return (b.createdAt || '').localeCompare(a.createdAt || ''); });
  }

  function getAncVisits(bumilId) {
    return db.ancVisits
      .filter(function (a) { return a.bumilId === bumilId; })
      .sort(function (a, b) { return a.scheduledWeek - b.scheduledWeek; });
  }

  function getCompletedAncVisits(bumilId) {
    return getAncVisits(bumilId)
      .filter(function (v) {
        return v.status === 'Selesai' && v.vitals && (v.vitals.weightKg > 0 || v.vitals.bpSys > 0);
      })
      .sort(function (a, b) {
        return a.date.localeCompare(b.date) || a.scheduledWeek - b.scheduledWeek;
      });
  }

  function getEducationProgress(bumilId) {
    return db.educationProgress.filter(function (p) { return p.bumilId === bumilId; });
  }

  function isEducationItemCompleted(bumilId, itemType, itemId) {
    return db.educationProgress.some(function (p) {
      return p.bumilId === bumilId && p.itemType === itemType && p.itemId === itemId;
    });
  }

  function getEducationStats(bumilId) {
    var totalArticles = (global.HiBumilSeed.ARTICLES || []).length;
    var totalVideos = (global.HiBumilSeed.VIDEOS || []).length;
    var totalItems = totalArticles + totalVideos;
    var prog = getEducationProgress(bumilId);
    var doneArticles = prog.filter(function (p) { return p.itemType === 'article'; }).length;
    var doneVideos = prog.filter(function (p) { return p.itemType === 'video'; }).length;
    var doneTotal = doneArticles + doneVideos;
    var pct = totalItems ? Math.round((doneTotal / totalItems) * 100) : 0;
    var quizzes = getQuizResultsForBumil(bumilId);
    var latestQuiz = quizzes.length ? quizzes[0] : null;
    return {
      doneArticles: doneArticles,
      totalArticles: totalArticles,
      doneVideos: doneVideos,
      totalVideos: totalVideos,
      doneTotal: doneTotal,
      totalItems: totalItems,
      pct: pct,
      quizCount: quizzes.length,
      latestQuiz: latestQuiz
    };
  }

  function getQuizResultsForBumil(bumilId) {
    return db.quizResults
      .filter(function (q) { return q.bumilId === bumilId; })
      .sort(function (a, b) { return (b.createdAt || '').localeCompare(a.createdAt || ''); });
  }

  // Monitoring status indicator for Husband & Nurse panels
  function getPatientPriority(bumilId) {
    var pLogs = getPsychLogs(bumilId);
    var ancDone = getCompletedAncVisits(bumilId);
    var scrs = getScreenings(bumilId);

    var latestPsych = pLogs.length ? pLogs[pLogs.length - 1] : null;
    var latestAnc = ancDone.length ? ancDone[ancDone.length - 1] : null;
    var latestScr = scrs.length ? scrs[0] : null;

    if (!latestPsych && !latestAnc && !latestScr) {
      return {
        level: 'empty',
        label: 'Belum Ada Data Diisi',
        badge: 'cream',
        reasons: ['Pasien belum mengisi catatan Psikologis maupun ANC.']
      };
    }

    var reasons = [];
    if (latestPsych && (latestPsych.stressLevel >= 4 || latestPsych.moodScore <= 2)) {
      reasons.push('Kondisi psikologis perlu perhatian (Mood: ' + latestPsych.mood + ', Stres ' + latestPsych.stressLevel + '/5)');
    }
    if (latestAnc && latestAnc.vitals) {
      if (latestAnc.vitals.bpSys >= 140 || latestAnc.vitals.bpDia >= 90) {
        reasons.push('Tekanan darah tinggi (' + latestAnc.vitals.bpSys + '/' + latestAnc.vitals.bpDia + ' mmHg)');
      } else if (latestAnc.vitals.bpSys >= 130 || latestAnc.vitals.bpDia >= 85) {
        reasons.push('Tekanan darah perlu dipantau (' + latestAnc.vitals.bpSys + '/' + latestAnc.vitals.bpDia + ' mmHg)');
      }
      if (latestAnc.vitals.hb && latestAnc.vitals.hb < 11) {
        reasons.push('Kadar Hb rendah (' + latestAnc.vitals.hb + ' g/dL)');
      }
      if (latestAnc.vitals.lilaCm && latestAnc.vitals.lilaCm < 23.5) {
        reasons.push('LILA < 23,5 cm (' + latestAnc.vitals.lilaCm + ' cm)');
      }
    }
    if (latestScr && latestScr.badgeTone === 'coral') {
      reasons.push('Skor skrining psikologis memerlukan perhatian pendampingan');
    }

    if (reasons.length >= 2 || (latestScr && latestScr.badgeTone === 'coral') || (latestAnc && latestAnc.vitals && (latestAnc.vitals.bpSys >= 140 || latestAnc.vitals.bpDia >= 90))) {
      return {
        level: 'high',
        label: 'Perlu Perhatian Khusus',
        badge: 'coral',
        reasons: reasons
      };
    }
    if (reasons.length === 1) {
      return {
        level: 'medium',
        label: 'Perlu Pemantauan Berkala',
        badge: 'amber',
        reasons: reasons
      };
    }
    return {
      level: 'low',
      label: 'Terpantau Stabil',
      badge: 'sage',
      reasons: ['Perkembangan ANC dan kondisi psikologis ibu terpantau baik.']
    };
  }

  // =========================================================================
  // Patient-Only Mutations (Strictly 'bumil' role ONLY)
  // =========================================================================
  function addPsychLog(bumilId, entry) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil' || cur.id !== bumilId) {
      return { ok: false, message: 'Hanya Pasien pemilik akun yang dapat mengisi data psikologis.' };
    }
    var moodMap = {
      'Senang': 5,
      'Tenang': 4,
      'Biasa Saja': 3,
      'Lelah': 2,
      'Cemas': 2,
      'Sedih': 1
    };
    db.psychLogs.push({
      id: uid('pl'),
      bumilId: bumilId,
      date: entry.date || todayIso(),
      createdAt: new Date().toISOString(),
      mood: entry.mood || 'Tenang',
      moodScore: moodMap[entry.mood] || 3,
      stressLevel: Number(entry.stressLevel) || 2,
      sleepQuality: Number(entry.sleepQuality) || 3,
      partnerSupport: Number(entry.partnerSupport) || 4,
      note: (entry.note || '').trim()
    });
    persistDb();
    return { ok: true };
  }

  function addScreeningResult(bumilId, entry) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil' || cur.id !== bumilId) {
      return { ok: false, message: 'Hanya Pasien pemilik akun yang dapat mengisi skrining.' };
    }
    var rec = {
      id: uid('scr'),
      bumilId: bumilId,
      type: entry.type || 'psikologis',
      typeLabel: entry.typeLabel || 'Skrining Kesejahteraan Psikologis Ibu',
      date: todayIso(),
      createdAt: new Date().toISOString(),
      score: entry.score,
      maxScore: entry.maxScore,
      category: entry.category,
      badgeTone: entry.badgeTone,
      advice: entry.advice
    };
    db.screenings.push(rec);
    persistDb();
    return { ok: true, record: rec };
  }

  function saveAncVisit(bumilId, payload) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil' || cur.id !== bumilId) {
      return { ok: false, message: 'Hanya Pasien pemilik akun yang dapat mengisi pemeriksaan ANC.' };
    }

    var existing = payload.id
      ? db.ancVisits.find(function (a) { return a.id === payload.id && a.bumilId === bumilId; })
      : null;

    var trimMap = {
      K1: 'Trimester 1',
      K2: 'Trimester 2',
      K3: 'Trimester 2',
      K4: 'Trimester 3',
      K5: 'Trimester 3',
      K6: 'Trimester 3'
    };

    var visitData = {
      id: existing ? existing.id : uid('anc'),
      bumilId: bumilId,
      visitCode: payload.visitCode || 'K1',
      trimester: trimMap[payload.visitCode] || getTrimester(Number(payload.scheduledWeek) || 12),
      scheduledWeek: Number(payload.scheduledWeek) || 12,
      date: payload.date || todayIso(),
      status: payload.status || 'Selesai',
      locationName: (payload.locationName || '').trim(),
      checklist10T: Array.isArray(payload.checklist10T) ? payload.checklist10T : [],
      vitals: {
        weightKg: Number(payload.weightKg) || 0,
        bpSys: Number(payload.bpSys) || 0,
        bpDia: Number(payload.bpDia) || 0,
        lilaCm: Number(payload.lilaCm) || 0,
        tfuCm: Number(payload.tfuCm) || 0,
        djjBpm: Number(payload.djjBpm) || 0,
        hb: Number(payload.hb) || 0
      },
      complaints: (payload.complaints || '').trim(),
      note: (payload.note || '').trim(),
      updatedAt: new Date().toISOString()
    };

    if (existing) {
      Object.assign(existing, visitData);
    } else {
      db.ancVisits.push(visitData);
    }

    persistDb();
    return { ok: true };
  }

  function toggleEducationItem(bumilId, itemType, itemId, itemTitle) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil' || cur.id !== bumilId) {
      return { ok: false, message: 'Hanya Pasien yang dapat mengisi progres edukasi.' };
    }
    var idx = db.educationProgress.findIndex(function (p) {
      return p.bumilId === bumilId && p.itemType === itemType && p.itemId === itemId;
    });
    if (idx >= 0) {
      db.educationProgress.splice(idx, 1);
      persistDb();
      return { ok: true, completed: false };
    }
    db.educationProgress.push({
      id: uid('edu'),
      bumilId: bumilId,
      itemType: itemType,
      itemId: itemId,
      itemTitle: itemTitle || itemId,
      date: todayIso(),
      completedAt: new Date().toISOString()
    });
    persistDb();
    return { ok: true, completed: true };
  }

  function saveQuizResult(score, total) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil') {
      return { ok: false, message: 'Hanya Pasien yang dapat menyimpan hasil kuis edukasi.' };
    }
    db.quizResults.push({
      id: uid('qr'),
      userId: cur.id,
      userName: cur.name,
      bumilId: cur.id,
      score: score,
      total: total,
      date: todayIso(),
      createdAt: new Date().toISOString()
    });
    persistDb();
    return { ok: true };
  }

  // =========================================================================
  // Nurse-Only Excel Export (.xls SpreadsheetML Multi-Worksheet)
  // Strictly restricted to 'perawat' panel ONLY
  // =========================================================================
  function xmlEsc(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  function buildWorksheetXml(sheetName, headers, rows) {
    var headerCells = headers
      .map(function (h) {
        return '<Cell ss:StyleID="sHeader"><Data ss:Type="String">' + xmlEsc(h) + '</Data></Cell>';
      })
      .join('');

    var bodyRows = rows
      .map(function (row) {
        var cells = row
          .map(function (cellVal) {
            if (typeof cellVal === 'number' && !isNaN(cellVal)) {
              return '<Cell ss:StyleID="sCell"><Data ss:Type="Number">' + cellVal + '</Data></Cell>';
            }
            return '<Cell ss:StyleID="sCell"><Data ss:Type="String">' + xmlEsc(cellVal === undefined || cellVal === null ? '-' : cellVal) + '</Data></Cell>';
          })
          .join('');
        return '<Row>' + cells + '</Row>';
      })
      .join('');

    return (
      '<Worksheet ss:Name="' + xmlEsc(sheetName) + '">' +
      '<Table>' +
      '<Row ss:Height="24">' + headerCells + '</Row>' +
      bodyRows +
      '</Table>' +
      '</Worksheet>'
    );
  }

  function exportPatientsToExcel(targetBumilId) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'perawat') {
      return { ok: false, message: 'Akses ditolak. Fitur konversi Excel khusus untuk Panel Perawat.' };
    }

    var allBumils = getUsersByRole('bumil');
    var targetList = targetBumilId
      ? allBumils.filter(function (b) { return b.id === targetBumilId; })
      : allBumils;

    if (!targetList.length) {
      return { ok: false, message: 'Belum ada data pasien Ibu Hamil untuk diekspor ke Excel.' };
    }

    var items10TMap = {};
    (global.HiBumilSeed.ANC_10T_ITEMS || []).forEach(function (it) {
      items10TMap[it.key] = it.label;
    });

    // Sheet 1: Ringkasan Pasien
    var summaryHeaders = [
      'ID Pasien',
      'Nama Ibu Hamil',
      'Username',
      'Usia Ibu (Thn)',
      'Tinggi Badan (cm)',
      'HPHT',
      'Usia Kehamilan (Minggu)',
      'Trimester',
      'Perkiraan HPL',
      'Kode Koneksi Suami',
      'Nama Suami Terhubung',
      'ANC Selesai (dari 6)',
      'BB Terakhir (kg)',
      'Tekanan Darah Terakhir',
      'LILA Terakhir (cm)',
      'TFU Terakhir (cm)',
      'DJJ Terakhir (bpm)',
      'Hb Terakhir (g/dL)',
      'Mood Terakhir',
      'Tingkat Stres (1-5)',
      'Skrining Psikologis Terakhir',
      'Progres Edukasi (%)',
      'Skor Kuis Terakhir',
      'Status Monitoring',
      'Tanggal Daftar'
    ];

    var summaryRows = targetList.map(function (b) {
      var weeks = calculateGestationalWeeks(b.hpht);
      var hpl = calculateHpl(b.hpht);
      var husbands = getHusbandsForBumil(b.id);
      var husbandNames = husbands.length ? husbands.map(function (h) { return h.name; }).join(', ') : 'Belum Terhubung';
      var ancAll = getAncVisits(b.id);
      var ancDoneCount = ancAll.filter(function (a) { return a.status === 'Selesai'; }).length;
      var ancWithVitals = getCompletedAncVisits(b.id);
      var lastAnc = ancWithVitals.length ? ancWithVitals[ancWithVitals.length - 1] : null;
      var v = lastAnc && lastAnc.vitals ? lastAnc.vitals : {};

      var pLogs = getPsychLogs(b.id);
      var lastP = pLogs.length ? pLogs[pLogs.length - 1] : null;
      var scrs = getScreenings(b.id);
      var lastScr = scrs.length ? scrs[0] : null;
      var edu = getEducationStats(b.id);
      var prio = getPatientPriority(b.id);

      return [
        b.id,
        b.name,
        b.username || '-',
        b.age || '-',
        b.heightCm || '-',
        b.hpht || '-',
        weeks,
        getTrimester(weeks),
        hpl,
        b.pairingCode || '-',
        husbandNames,
        ancDoneCount + '/6',
        v.weightKg || '-',
        v.bpSys ? (v.bpSys + '/' + v.bpDia + ' mmHg') : '-',
        v.lilaCm || '-',
        v.tfuCm || '-',
        v.djjBpm || '-',
        v.hb || '-',
        lastP ? lastP.mood : '-',
        lastP ? lastP.stressLevel : '-',
        lastScr ? (lastScr.category + ' (' + lastScr.score + '/' + lastScr.maxScore + ')') : '-',
        edu.pct,
        edu.latestQuiz ? (edu.latestQuiz.score + '/' + edu.latestQuiz.total) : '-',
        prio.label,
        b.createdAt || '-'
      ];
    });

    // Sheet 2: Riwayat Pemeriksaan ANC
    var ancHeaders = [
      'ID Pasien',
      'Nama Ibu Hamil',
      'Kode Kunjungan',
      'Trimester',
      'Minggu Kehamilan',
      'Tanggal Kunjungan',
      'Status',
      'Fasilitas Kesehatan',
      'Berat Badan (kg)',
      'TD Sistolik (mmHg)',
      'TD Diastolik (mmHg)',
      'LILA (cm)',
      'TFU (cm)',
      'DJJ (bpm)',
      'Hb (g/dL)',
      'Jumlah 10T Terpenuhi',
      'Rincian 10T',
      'Keluhan Ibu',
      'Catatan Pemeriksaan'
    ];
    var ancRows = [];
    targetList.forEach(function (b) {
      getAncVisits(b.id).forEach(function (a) {
        var vt = a.vitals || {};
        var list10t = (a.checklist10T || []).map(function (k) { return items10TMap[k] || k; }).join('; ');
        ancRows.push([
          b.id,
          b.name,
          a.visitCode,
          a.trimester,
          a.scheduledWeek,
          a.date,
          a.status,
          a.locationName || '-',
          vt.weightKg || '-',
          vt.bpSys || '-',
          vt.bpDia || '-',
          vt.lilaCm || '-',
          vt.tfuCm || '-',
          vt.djjBpm || '-',
          vt.hb || '-',
          (a.checklist10T || []).length + '/10',
          list10t || '-',
          a.complaints || '-',
          a.note || '-'
        ]);
      });
    });

    // Sheet 3: Riwayat Psikologis & Skrining
    var psychHeaders = [
      'ID Pasien',
      'Nama Ibu Hamil',
      'Jenis Catatan',
      'Tanggal',
      'Mood / Kategori',
      'Skor Mood / Skrining',
      'Tingkat Stres (1-5)',
      'Kualitas Tidur (1-5)',
      'Dukungan Suami (1-5)',
      'Catatan Perasaan / Rekomendasi'
    ];
    var psychRows = [];
    targetList.forEach(function (b) {
      getPsychLogs(b.id).forEach(function (p) {
        psychRows.push([
          b.id,
          b.name,
          'Jurnal Mood Harian',
          p.date,
          p.mood,
          p.moodScore + '/5',
          p.stressLevel,
          p.sleepQuality,
          p.partnerSupport,
          p.note || '-'
        ]);
      });
      getScreenings(b.id).forEach(function (s) {
        psychRows.push([
          b.id,
          b.name,
          s.typeLabel,
          s.date,
          s.category,
          s.score + '/' + s.maxScore,
          '-',
          '-',
          '-',
          s.advice || '-'
        ]);
      });
    });

    // Sheet 4: Progres Edukasi & Kuis
    var eduHeaders = [
      'ID Pasien',
      'Nama Ibu Hamil',
      'Tipe Aktivitas Edukasi',
      'Judul Materi / Kuis',
      'Hasil / Status',
      'Tanggal'
    ];
    var eduRows = [];
    targetList.forEach(function (b) {
      getEducationProgress(b.id).forEach(function (ep) {
        eduRows.push([
          b.id,
          b.name,
          ep.itemType === 'video' ? 'Video Edukasi' : 'Artikel Edukasi',
          ep.itemTitle,
          'Selesai Dipelajari',
          ep.date || '-'
        ]);
      });
      getQuizResultsForBumil(b.id).forEach(function (qr) {
        var pct = Math.round((qr.score / qr.total) * 100);
        eduRows.push([
          b.id,
          b.name,
          'Kuis Pemahaman Kehamilan',
          'Kuis Edukasi Ibu Hamil',
          qr.score + '/' + qr.total + ' (' + pct + '%)',
          qr.date || '-'
        ]);
      });
    });

    var workbookXml =
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<?mso-application progid="Excel.Sheet"?>\n' +
      '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"\n' +
      ' xmlns:o="urn:schemas-microsoft-com:office:office"\n' +
      ' xmlns:x="urn:schemas-microsoft-com:office:excel"\n' +
      ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">\n' +
      '  <DocumentProperties xmlns="urn:schemas-microsoft-com:office:office">\n' +
      '    <Author>' + xmlEsc(cur.name) + ' (Panel Perawat HiBumil)</Author>\n' +
      '    <Created>' + new Date().toISOString() + '</Created>\n' +
      '  </DocumentProperties>\n' +
      '  <Styles>\n' +
      '    <Style ss:ID="Default" ss:Name="Normal">\n' +
      '      <Alignment ss:Vertical="Center"/>\n' +
      '      <Font ss:FontName="Calibri" ss:Size="11" ss:Color="#3D2C2E"/>\n' +
      '    </Style>\n' +
      '    <Style ss:ID="sHeader">\n' +
      '      <Alignment ss:Vertical="Center" ss:Horizontal="Center" ss:WrapText="1"/>\n' +
      '      <Borders>\n' +
      '        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#9E3A58"/>\n' +
      '        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#9E3A58"/>\n' +
      '        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#9E3A58"/>\n' +
      '        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#9E3A58"/>\n' +
      '      </Borders>\n' +
      '      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/>\n' +
      '      <Interior ss:Color="#B84A6A" ss:Pattern="Solid"/>\n' +
      '    </Style>\n' +
      '    <Style ss:ID="sCell">\n' +
      '      <Alignment ss:Vertical="Center" ss:WrapText="1"/>\n' +
      '      <Borders>\n' +
      '        <Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EDDCD0"/>\n' +
      '        <Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EDDCD0"/>\n' +
      '        <Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EDDCD0"/>\n' +
      '        <Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EDDCD0"/>\n' +
      '      </Borders>\n' +
      '    </Style>\n' +
      '  </Styles>\n' +
      buildWorksheetXml('Ringkasan Pasien', summaryHeaders, summaryRows) +
      buildWorksheetXml('Pemeriksaan ANC', ancHeaders, ancRows.length ? ancRows : [['-', '-', '-', '-', '-', '-', 'Belum ada data ANC', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-']]) +
      buildWorksheetXml('Riwayat Psikologis', psychHeaders, psychRows.length ? psychRows : [['-', '-', 'Belum ada catatan psikologis', '-', '-', '-', '-', '-', '-', '-']]) +
      buildWorksheetXml('Progres Edukasi', eduHeaders, eduRows.length ? eduRows : [['-', '-', 'Belum ada aktivitas edukasi', '-', '-', '-']]) +
      '</Workbook>';

    var fileLabel = targetBumilId && targetList[0]
      ? 'HiBumil_Pasien_' + targetList[0].name.replace(/[^A-Za-z0-9]/g, '_') + '_' + todayIso() + '.xls'
      : 'HiBumil_Rekap_Semua_Pasien_' + todayIso() + '.xls';

    var blob = new Blob([workbookXml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = fileLabel;
    document.body.appendChild(link);
    link.click();
    setTimeout(function () {
      if (link.parentNode) link.parentNode.removeChild(link);
      URL.revokeObjectURL(url);
    }, 500);

    return { ok: true, filename: fileLabel, count: targetList.length };
  }

  load();

  global.HiBumilStore = {
    subscribe: subscribe,
    esc: esc,
    todayIso: todayIso,
    calculateHpl: calculateHpl,
    calculateGestationalWeeks: calculateGestationalWeeks,
    getTrimester: getTrimester,
    getCurrentUser: getCurrentUser,
    getUsersByRole: getUsersByRole,
    getUserById: getUserById,
    getHusbandsForBumil: getHusbandsForBumil,
    getEffectiveBumilId: getEffectiveBumilId,
    setSelectedPatientId: setSelectedPatientId,
    login: login,
    logout: logout,
    registerPasien: registerPasien,
    registerSuami: registerSuami,
    registerPerawat: registerPerawat,
    linkSuamiToWife: linkSuamiToWife,
    updatePin: updatePin,
    updateBumilHpht: updateBumilHpht,
    getPsychLogs: getPsychLogs,
    getScreenings: getScreenings,
    getAncVisits: getAncVisits,
    getCompletedAncVisits: getCompletedAncVisits,
    getEducationProgress: getEducationProgress,
    isEducationItemCompleted: isEducationItemCompleted,
    getEducationStats: getEducationStats,
    getQuizResultsForBumil: getQuizResultsForBumil,
    getPatientPriority: getPatientPriority,
    addPsychLog: addPsychLog,
    addScreeningResult: addScreeningResult,
    saveAncVisit: saveAncVisit,
    toggleEducationItem: toggleEducationItem,
    saveQuizResult: saveQuizResult,
    exportPatientsToExcel: exportPatientsToExcel
  };
})(window);
