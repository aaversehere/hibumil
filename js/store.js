/* ==========================================================================
   HiBumil — Centralized Client-Side Store (v4)
   Roles: 'bumil' (Ibu Hamil), 'suami' (Suami), 'nakes' (Tenaga Kesehatan)
   Modules: Beranda, Tracker, Janin, ANC 10T, Psikologi, Reminder, Edukasi,
            Profil, Chatbot, & Panel Petugas (Excel 6-Sheet Export)
   ========================================================================== */
(function (global) {
  var DB_KEY = 'hibumil_db_v4';
  var SESSION_KEY = 'hibumil_session_v4';

  var LEGACY_KEYS = [
    'bumiluv_db_v1', 'bumiluv_session_v1',
    'hibumil_db_v1', 'hibumil_session_v1',
    'hibumil_db_v2', 'hibumil_session_v2',
    'hibumil_db_v3', 'hibumil_session_v3'
  ];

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

  function ensureArrays() {
    db.users = Array.isArray(db.users) ? db.users : [];
    db.symptomLogs = Array.isArray(db.symptomLogs) ? db.symptomLogs : [];
    db.fetusLogs = Array.isArray(db.fetusLogs) ? db.fetusLogs : [];
    db.ancVisits = Array.isArray(db.ancVisits) ? db.ancVisits : [];
    db.psychLogs = Array.isArray(db.psychLogs) ? db.psychLogs : [];
    db.screenings = Array.isArray(db.screenings) ? db.screenings : [];
    db.medReminders = Array.isArray(db.medReminders) ? db.medReminders : [];
    db.medIntakeLogs = Array.isArray(db.medIntakeLogs) ? db.medIntakeLogs : [];
    db.customVideos = Array.isArray(db.customVideos) ? db.customVideos : [];
    db.educationProgress = Array.isArray(db.educationProgress) ? db.educationProgress : [];
    db.quizResults = Array.isArray(db.quizResults) ? db.quizResults : [];
    db.chatLogs = Array.isArray(db.chatLogs) ? db.chatLogs : [];
  }

  function load() {
    for (var i = 0; i < LEGACY_KEYS.length; i++) {
      try { localStorage.removeItem(LEGACY_KEYS[i]); } catch (e) {}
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
      } else {
        ensureArrays();
      }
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

  // Real-time sync across browser tabs
  window.addEventListener('storage', function (e) {
    if (e.key === DB_KEY && e.newValue) {
      var updated = safeParse(e.newValue, null);
      if (updated && Array.isArray(updated.users)) {
        db = updated;
        ensureArrays();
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

  function addDaysIso(baseIso, days) {
    var d = new Date((baseIso || todayIso()) + 'T00:00:00');
    if (isNaN(d.getTime())) d = new Date();
    d.setDate(d.getDate() + Number(days || 0));
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function diffDaysFromToday(isoDate) {
    if (!isoDate) return null;
    var target = new Date(isoDate + 'T00:00:00');
    var now = new Date(todayIso() + 'T00:00:00');
    if (isNaN(target.getTime())) return null;
    return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  }

  function deriveInitial(name) {
    var parts = (name || '').replace(/^(ny|tn|ns|bd|dr)\.?\s*/i, '').trim().split(/\s+/);
    if (!parts.length || !parts[0]) return 'HB';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  function validateNameAndUsername(nameInput, usernameInput) {
    var name = (nameInput || '').trim();
    var username = (usernameInput || '').trim();
    if (!name || name.length < 2) {
      return { ok: false, message: 'Nama lengkap wajib diisi (minimal 2 karakter).' };
    }
    if (!username || username.length < 3) {
      return { ok: false, message: 'Username wajib diisi (minimal 3 karakter, tanpa spasi).' };
    }
    if (/\s/.test(username)) {
      return { ok: false, message: 'Username tidak boleh mengandung spasi (contoh: yuni2026 atau bidan_sari).' };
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

  function getRoleLabel(role) {
    if (role === 'nakes') return 'Tenaga Kesehatan';
    if (role === 'suami') return 'Suami';
    return 'Ibu Hamil';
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
    if (user.role === 'nakes') {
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
    if (!user || user.role !== 'nakes') return;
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
    if (user.role === 'nakes') {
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

  function createAncSlotsForBumil(bumilId, hphtIso, facility) {
    var kWeeks = [
      { code: 'K1', trim: 'Trimester 1', week: 10 },
      { code: 'K2', trim: 'Trimester 2', week: 18 },
      { code: 'K3', trim: 'Trimester 2', week: 24 },
      { code: 'K4', trim: 'Trimester 3', week: 28 },
      { code: 'K5', trim: 'Trimester 3', week: 32 },
      { code: 'K6', trim: 'Trimester 3', week: 36 }
    ];
    kWeeks.forEach(function (k) {
      db.ancVisits.push({
        id: uid('anc'),
        bumilId: bumilId,
        visitCode: k.code,
        trimester: k.trim,
        scheduledWeek: k.week,
        date: addDaysIso(hphtIso, k.week * 7),
        status: 'Terjadwal',
        locationName: facility || global.HiBumilSeed.DEFAULT_FACILITY,
        t10: {},
        checklist10T: [],
        vitals: {},
        complaints: '',
        note: ''
      });
    });
  }

  function seedDefaultMedRemindersForBumil(bumilId) {
    var defaults = global.HiBumilSeed.DEFAULT_MED_REMINDERS || [];
    defaults.forEach(function (m) {
      db.medReminders.push({
        id: uid('med'),
        bumilId: bumilId,
        name: m.name,
        dose: m.dose,
        time: m.time,
        frequency: m.frequency,
        note: m.note || '',
        createdAt: todayIso()
      });
    });
  }

  function registerPasien(payload) {
    var check = validateNameAndUsername(payload.name, payload.username);
    if (!check.ok) return check;

    var pin = (payload.pin || '').trim();
    if (pin.length < 4) return { ok: false, message: 'Password / PIN minimal 4 karakter.' };

    var hpht = payload.hpht || global.HiBumilSeed.isoDateOffset(-84);
    var heightCm = Number(payload.heightCm) || 158;
    var age = Number(payload.age) || null;
    var initial = (payload.initial || '').trim() || deriveInitial(check.name);
    var healthFacility = (payload.healthFacility || '').trim() || global.HiBumilSeed.DEFAULT_FACILITY;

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
      initial: initial,
      username: check.username,
      pin: pin,
      active: true,
      pairingCode: pairingCode,
      hpht: hpht,
      heightCm: heightCm,
      age: age,
      healthFacility: healthFacility,
      createdAt: todayIso()
    };

    db.users.push(newUser);
    createAncSlotsForBumil(newId, hpht, healthFacility);
    seedDefaultMedRemindersForBumil(newId);

    // Must login explicitly after signup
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
          message: 'Kode Koneksi "' + code + '" tidak ditemukan. Pastikan kode dari akun Ibu Hamil benar (atau kosongkan dulu dan tautkan setelah login).'
        };
      }
    }

    var initial = (payload.initial || '').trim() || deriveInitial(check.name);
    var count = getUsersByRole('suami').length + 1;
    var newId = 'SMI-' + String(count).padStart(3, '0');
    while (getUserById(newId)) {
      newId = 'SMI-' + Math.floor(100 + Math.random() * 900);
    }

    var newUser = {
      id: newId,
      role: 'suami',
      name: check.name,
      initial: initial,
      username: check.username,
      pin: pin,
      active: true,
      linkedPairingCode: wife ? wife.pairingCode : null,
      linkedBumilId: wife ? wife.id : null,
      healthFacility: wife ? wife.healthFacility : global.HiBumilSeed.DEFAULT_FACILITY,
      createdAt: todayIso()
    };

    db.users.push(newUser);
    persistDb();
    return { ok: true, user: newUser, wife: wife };
  }

  function registerNakes(payload) {
    var check = validateNameAndUsername(payload.name, payload.username);
    if (!check.ok) return check;

    var pin = (payload.pin || '').trim();
    if (pin.length < 4) return { ok: false, message: 'Password / PIN minimal 4 karakter.' };

    var initial = (payload.initial || '').trim() || deriveInitial(check.name);
    var healthFacility = (payload.healthFacility || '').trim() || global.HiBumilSeed.DEFAULT_FACILITY;
    var unit = (payload.unit || 'Poli KIA / Kebidanan').trim();

    var count = getUsersByRole('nakes').length + 1;
    var newId = 'NKS-' + String(count).padStart(3, '0');
    while (getUserById(newId)) {
      newId = 'NKS-' + Math.floor(100 + Math.random() * 900);
    }

    var newUser = {
      id: newId,
      role: 'nakes',
      name: check.name,
      initial: initial,
      username: check.username,
      pin: pin,
      active: true,
      healthFacility: healthFacility,
      unit: unit,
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
      return { ok: false, message: 'Masukkan Kode Koneksi dari akun Ibu Hamil istri Anda.' };
    }
    var wife = db.users.find(function (u) {
      return u.role === 'bumil' && (u.pairingCode || '').toUpperCase() === code;
    });
    if (!wife) {
      return { ok: false, message: 'Kode Koneksi tidak ditemukan. Periksa kembali kode di Profil Ibu Hamil.' };
    }
    cur.linkedPairingCode = wife.pairingCode;
    cur.linkedBumilId = wife.id;
    cur.healthFacility = wife.healthFacility || cur.healthFacility;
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

  function updateProfile(payload) {
    var cur = getCurrentUser();
    if (!cur) return { ok: false, message: 'Sesi tidak ditemukan.' };

    if (payload.initial !== undefined && String(payload.initial).trim()) {
      cur.initial = String(payload.initial).trim();
    }
    if (payload.healthFacility !== undefined && String(payload.healthFacility).trim()) {
      cur.healthFacility = String(payload.healthFacility).trim();
    }
    if (cur.role === 'nakes' && payload.unit !== undefined && String(payload.unit).trim()) {
      cur.unit = String(payload.unit).trim();
    }
    if (cur.role === 'bumil') {
      var hphtChanged = false;
      if (payload.hpht && payload.hpht !== cur.hpht) {
        cur.hpht = payload.hpht;
        hphtChanged = true;
      }
      if (payload.heightCm !== undefined && payload.heightCm !== '') {
        cur.heightCm = Number(payload.heightCm) || cur.heightCm;
      }
      if (payload.age !== undefined && payload.age !== '') {
        cur.age = Number(payload.age) || cur.age;
      }
      // Recalculate scheduled ANC dates when HPHT changes
      if (hphtChanged) {
        db.ancVisits.forEach(function (v) {
          if (v.bumilId === cur.id && v.status === 'Terjadwal' && v.scheduledWeek) {
            v.date = addDaysIso(cur.hpht, v.scheduledWeek * 7);
          }
        });
      }
    }
    persistDb();
    return { ok: true };
  }

  // =========================================================================
  // 1. Tracker Keluhan Fisik & Tanda Bahaya
  // =========================================================================
  function getSymptomLogs(bumilId) {
    return db.symptomLogs
      .filter(function (l) { return l.bumilId === bumilId; })
      .sort(function (a, b) {
        return (b.date || '').localeCompare(a.date || '') || (b.createdAt || '').localeCompare(a.createdAt || '');
      });
  }

  function getLatestDangerLog(bumilId) {
    var logs = getSymptomLogs(bumilId);
    for (var i = 0; i < logs.length; i++) {
      if (Array.isArray(logs[i].dangerSigns) && logs[i].dangerSigns.length > 0) {
        return logs[i];
      }
    }
    return null;
  }

  function addSymptomLog(bumilId, payload) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil' || cur.id !== bumilId) {
      return { ok: false, message: 'Hanya Ibu Hamil pemilik akun yang dapat mengisi Tracker keluhan.' };
    }
    var rec = {
      id: uid('sym'),
      bumilId: bumilId,
      date: payload.date || todayIso(),
      symptoms: Array.isArray(payload.symptoms) ? payload.symptoms : [],
      otherSymptom: (payload.otherSymptom || '').trim(),
      dangerSigns: Array.isArray(payload.dangerSigns) ? payload.dangerSigns : [],
      note: (payload.note || '').trim(),
      createdAt: new Date().toISOString()
    };
    db.symptomLogs.push(rec);
    persistDb();
    return { ok: true, record: rec, hasDanger: rec.dangerSigns.length > 0 };
  }

  // =========================================================================
  // 2. Perkembangan Janin
  // =========================================================================
  function getFetusLogs(bumilId) {
    return db.fetusLogs
      .filter(function (l) { return l.bumilId === bumilId; })
      .sort(function (a, b) {
        return (Number(a.gestationalWeek) || 0) - (Number(b.gestationalWeek) || 0) ||
          (a.date || '').localeCompare(b.date || '') ||
          (a.createdAt || '').localeCompare(b.createdAt || '');
      });
  }

  function addFetusLog(bumilId, payload) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil' || cur.id !== bumilId) {
      return { ok: false, message: 'Hanya Ibu Hamil pemilik akun yang dapat menyimpan perkembangan janin.' };
    }
    var weight = Number(payload.weightGrams);
    if (!weight || weight <= 0) {
      return { ok: false, message: 'Masukkan perkiraan berat janin (dalam gram) yang valid.' };
    }
    var rec = {
      id: uid('fet'),
      bumilId: bumilId,
      date: payload.date || todayIso(),
      gestationalWeek: Number(payload.gestationalWeek) || calculateGestationalWeeks(cur.hpht),
      hpl: payload.hpl || calculateHpl(cur.hpht),
      weightGrams: weight,
      note: (payload.note || '').trim(),
      createdAt: new Date().toISOString()
    };
    db.fetusLogs.push(rec);
    persistDb();
    return { ok: true, record: rec };
  }

  function deleteFetusLog(bumilId, logId) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil' || cur.id !== bumilId) {
      return { ok: false, message: 'Hanya Ibu Hamil pemilik akun yang dapat menghapus catatan janin.' };
    }
    var idx = db.fetusLogs.findIndex(function (l) { return l.id === logId && l.bumilId === bumilId; });
    if (idx < 0) return { ok: false, message: 'Catatan tidak ditemukan.' };
    db.fetusLogs.splice(idx, 1);
    persistDb();
    return { ok: true };
  }

  // =========================================================================
  // 3. Pemeriksaan ANC 10T (K1–K6)
  // =========================================================================
  function getAncVisits(bumilId) {
    return db.ancVisits
      .filter(function (a) { return a.bumilId === bumilId; })
      .sort(function (a, b) { return (Number(a.scheduledWeek) || 0) - (Number(b.scheduledWeek) || 0); });
  }

  function getCompletedAncVisits(bumilId) {
    return getAncVisits(bumilId)
      .filter(function (v) {
        return v.status === 'Selesai' && v.vitals && (v.vitals.weightKg > 0 || v.vitals.bpSys > 0);
      })
      .sort(function (a, b) {
        return (a.date || '').localeCompare(b.date || '') || (Number(a.scheduledWeek) || 0) - (Number(b.scheduledWeek) || 0);
      });
  }

  function getNextAncVisit(bumilId) {
    var scheduled = getAncVisits(bumilId).filter(function (v) { return v.status !== 'Selesai'; });
    if (!scheduled.length) return null;
    scheduled.sort(function (a, b) { return (a.date || '').localeCompare(b.date || ''); });
    return scheduled[0];
  }

  function saveAncVisit(bumilId, payload) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil' || cur.id !== bumilId) {
      return { ok: false, message: 'Hanya Ibu Hamil pemilik akun yang dapat menyimpan hasil pemeriksaan ANC 10T.' };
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

    var t10 = {
      t1_heightCm: Number(payload.t1_heightCm) || 0,
      t1_weightKg: Number(payload.t1_weightKg) || 0,
      t2_bpSys: Number(payload.t2_bpSys) || 0,
      t2_bpDia: Number(payload.t2_bpDia) || 0,
      t3_lilaCm: Number(payload.t3_lilaCm) || 0,
      t4_tfuCm: Number(payload.t4_tfuCm) || 0,
      t5_djjBpm: Number(payload.t5_djjBpm) || 0,
      t5_presentation: (payload.t5_presentation || '').trim(),
      t6_ttStatus: (payload.t6_ttStatus || '').trim(),
      t7_ttdGiven: (payload.t7_ttdGiven || '').trim(),
      t7_ttdCount: Number(payload.t7_ttdCount) || 0,
      t8_hb: Number(payload.t8_hb) || 0,
      t8_labNote: (payload.t8_labNote || '').trim(),
      t9_management: (payload.t9_management || '').trim(),
      t10_counseling: (payload.t10_counseling || '').trim()
    };

    var completed10T = [];
    if (t10.t1_heightCm > 0 || t10.t1_weightKg > 0) completed10T.push('t1');
    if (t10.t2_bpSys > 0 && t10.t2_bpDia > 0) completed10T.push('t2');
    if (t10.t3_lilaCm > 0) completed10T.push('t3');
    if (t10.t4_tfuCm > 0) completed10T.push('t4');
    if (t10.t5_djjBpm > 0 || t10.t5_presentation) completed10T.push('t5');
    if (t10.t6_ttStatus) completed10T.push('t6');
    if (t10.t7_ttdGiven) completed10T.push('t7');
    if (t10.t8_hb > 0 || t10.t8_labNote) completed10T.push('t8');
    if (t10.t9_management) completed10T.push('t9');
    if (t10.t10_counseling) completed10T.push('t10');

    var weekNum = Number(payload.scheduledWeek) || calculateGestationalWeeks(cur.hpht);
    var visitCode = payload.visitCode || 'K1';

    var visitData = {
      id: existing ? existing.id : uid('anc'),
      bumilId: bumilId,
      visitCode: visitCode,
      trimester: trimMap[visitCode] || getTrimester(weekNum),
      scheduledWeek: weekNum,
      date: payload.date || todayIso(),
      status: payload.status || 'Selesai',
      locationName: (payload.locationName || cur.healthFacility || global.HiBumilSeed.DEFAULT_FACILITY).trim(),
      t10: t10,
      checklist10T: completed10T,
      vitals: {
        heightCm: t10.t1_heightCm,
        weightKg: t10.t1_weightKg,
        bpSys: t10.t2_bpSys,
        bpDia: t10.t2_bpDia,
        lilaCm: t10.t3_lilaCm,
        tfuCm: t10.t4_tfuCm,
        djjBpm: t10.t5_djjBpm,
        hb: t10.t8_hb
      },
      complaints: (payload.complaints || '').trim(),
      note: (payload.note || t10.t10_counseling || '').trim(),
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

  function updateAncScheduleDate(bumilId, visitId, newDate) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil' || cur.id !== bumilId) {
      return { ok: false, message: 'Hanya Ibu Hamil pemilik akun yang dapat mengubah tanggal jadwal ANC.' };
    }
    var visit = db.ancVisits.find(function (a) { return a.id === visitId && a.bumilId === bumilId; });
    if (!visit) return { ok: false, message: 'Jadwal ANC tidak ditemukan.' };
    if (!newDate) return { ok: false, message: 'Pilih tanggal rencana kunjungan yang valid.' };
    visit.date = newDate;
    persistDb();
    return { ok: true };
  }

  // =========================================================================
  // 4. Psikologi (Cek-in Suasana Hati & Skrining Stres 2 Mingguan)
  // =========================================================================
  function getPsychLogs(bumilId) {
    return db.psychLogs
      .filter(function (l) { return l.bumilId === bumilId; })
      .sort(function (a, b) {
        return (a.date || '').localeCompare(b.date || '') || (a.createdAt || '').localeCompare(b.createdAt || '');
      });
  }

  function getScreenings(bumilId) {
    return db.screenings
      .filter(function (s) { return s.bumilId === bumilId; })
      .sort(function (a, b) { return (b.createdAt || '').localeCompare(a.createdAt || ''); });
  }

  function getScreeningScheduleStatus(bumilId) {
    var scrs = getScreenings(bumilId);
    if (!scrs.length) {
      return {
        hasEverScreened: false,
        lastDate: null,
        nextDueDate: todayIso(),
        daysRemaining: 0,
        isDue: true,
        latest: null
      };
    }
    var latest = scrs[0];
    var nextDue = addDaysIso(latest.date, 14);
    var daysRem = diffDaysFromToday(nextDue);
    return {
      hasEverScreened: true,
      lastDate: latest.date,
      nextDueDate: nextDue,
      daysRemaining: daysRem,
      isDue: daysRem <= 0,
      latest: latest
    };
  }

  function addPsychLog(bumilId, entry) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil' || cur.id !== bumilId) {
      return { ok: false, message: 'Hanya Ibu Hamil pemilik akun yang dapat mengisi cek-in suasana hati.' };
    }
    var moodMap = {
      'Senang': 5,
      'Tenang': 4,
      'Biasa Saja': 3,
      'Lelah': 2,
      'Cemas': 2,
      'Sedih': 1
    };
    var shareNote = (entry.shareNote !== undefined ? entry.shareNote : entry.note) || '';
    var rec = {
      id: uid('pl'),
      bumilId: bumilId,
      date: entry.date || todayIso(),
      createdAt: new Date().toISOString(),
      mood: entry.mood || 'Tenang',
      moodScore: moodMap[entry.mood] || 3,
      shareNote: String(shareNote).trim(),
      note: String(shareNote).trim(),
      needsSupport: Boolean(entry.needsSupport),
      supportTarget: entry.needsSupport ? (entry.supportTarget || 'Suami') : ''
    };
    db.psychLogs.push(rec);
    persistDb();
    return { ok: true, record: rec };
  }

  function addScreeningResult(bumilId, entry) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil' || cur.id !== bumilId) {
      return { ok: false, message: 'Hanya Ibu Hamil pemilik akun yang dapat mengisi skrining stres.' };
    }
    var rec = {
      id: uid('scr'),
      bumilId: bumilId,
      type: entry.type || 'stres_2minggu',
      typeLabel: entry.typeLabel || 'Skrining Stres Kehamilan (2 Mingguan)',
      date: entry.date || todayIso(),
      createdAt: new Date().toISOString(),
      score: Number(entry.score) || 0,
      maxScore: Number(entry.maxScore) || 40,
      category: entry.category || 'Stres Ringan',
      badgeTone: entry.badgeTone || 'sage',
      advice: entry.advice || '',
      answers: entry.answers || null
    };
    db.screenings.push(rec);
    persistDb();
    return { ok: true, record: rec };
  }

  // =========================================================================
  // 5. Reminder Obat
  // =========================================================================
  function getMedReminders(bumilId) {
    return db.medReminders
      .filter(function (m) { return m.bumilId === bumilId; })
      .sort(function (a, b) { return (a.time || '').localeCompare(b.time || ''); });
  }

  function addMedReminder(bumilId, payload) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil' || cur.id !== bumilId) {
      return { ok: false, message: 'Hanya Ibu Hamil pemilik akun yang dapat menambah pengingat obat.' };
    }
    var name = (payload.name || '').trim();
    if (!name) return { ok: false, message: 'Nama obat / suplemen wajib diisi.' };
    var rec = {
      id: uid('med'),
      bumilId: bumilId,
      name: name,
      dose: (payload.dose || '1 tablet').trim(),
      time: (payload.time || '08:00').trim(),
      frequency: (payload.frequency || '1x sehari').trim(),
      note: (payload.note || '').trim(),
      createdAt: todayIso()
    };
    db.medReminders.push(rec);
    persistDb();
    return { ok: true, record: rec };
  }

  function deleteMedReminder(bumilId, remId) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil' || cur.id !== bumilId) {
      return { ok: false, message: 'Hanya Ibu Hamil pemilik akun yang dapat menghapus pengingat obat.' };
    }
    db.medReminders = db.medReminders.filter(function (m) {
      return !(m.id === remId && m.bumilId === bumilId);
    });
    db.medIntakeLogs = db.medIntakeLogs.filter(function (l) {
      return !(l.reminderId === remId && l.bumilId === bumilId);
    });
    persistDb();
    return { ok: true };
  }

  function isMedTaken(bumilId, remId, dateIso) {
    var targetDate = dateIso || todayIso();
    return db.medIntakeLogs.some(function (l) {
      return l.bumilId === bumilId && l.reminderId === remId && l.date === targetDate;
    });
  }

  function toggleMedTaken(bumilId, remId, dateIso) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil' || cur.id !== bumilId) {
      return { ok: false, message: 'Hanya Ibu Hamil pemilik akun yang dapat mencentang minum obat.' };
    }
    var targetDate = dateIso || todayIso();
    var idx = db.medIntakeLogs.findIndex(function (l) {
      return l.bumilId === bumilId && l.reminderId === remId && l.date === targetDate;
    });
    if (idx >= 0) {
      db.medIntakeLogs.splice(idx, 1);
      persistDb();
      return { ok: true, taken: false };
    }
    var rem = db.medReminders.find(function (m) { return m.id === remId; });
    db.medIntakeLogs.push({
      id: uid('mik'),
      bumilId: bumilId,
      reminderId: remId,
      medName: rem ? rem.name : remId,
      date: targetDate,
      takenAt: new Date().toISOString()
    });
    persistDb();
    return { ok: true, taken: true };
  }

  function getMedTodaySummary(bumilId) {
    var rems = getMedReminders(bumilId);
    var tIso = todayIso();
    var takenCount = 0;
    var items = rems.map(function (r) {
      var taken = isMedTaken(bumilId, r.id, tIso);
      if (taken) takenCount++;
      return Object.assign({}, r, { takenToday: taken });
    });
    var total = rems.length;
    return {
      total: total,
      taken: takenCount,
      remaining: Math.max(0, total - takenCount),
      pct: total ? Math.round((takenCount / total) * 100) : 0,
      items: items
    };
  }

  function getMedComplianceHistory(bumilId, days) {
    var numDays = days || 7;
    var rems = getMedReminders(bumilId);
    var history = [];
    for (var i = numDays - 1; i >= 0; i--) {
      var dIso = addDaysIso(todayIso(), -i);
      var taken = 0;
      rems.forEach(function (r) {
        if (isMedTaken(bumilId, r.id, dIso)) taken++;
      });
      history.push({
        date: dIso,
        taken: taken,
        total: rems.length,
        pct: rems.length ? Math.round((taken / rems.length) * 100) : 0
      });
    }
    return history;
  }

  // =========================================================================
  // 6. Edukasi & Upload Video Tenaga Kesehatan
  // =========================================================================
  function getAllVideos() {
    var official = Array.isArray(global.HiBumilSeed.VIDEOS) ? global.HiBumilSeed.VIDEOS.slice() : [];
    var custom = Array.isArray(db.customVideos) ? db.customVideos.slice() : [];
    return official.concat(custom);
  }

  function addCustomVideo(payload) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'nakes') {
      return { ok: false, message: 'Hanya Tenaga Kesehatan yang dapat menambahkan video edukasi.' };
    }
    var title = (payload.title || '').trim();
    if (!title) return { ok: false, message: 'Judul video wajib diisi.' };

    var rec = {
      id: payload.id || uid('vid-nks'),
      title: title,
      category: (payload.category || 'Edukasi Tenaga Kesehatan').trim(),
      duration: (payload.duration || 'Video Tambahan').trim(),
      description: (payload.description || '').trim(),
      sourceType: payload.sourceType || 'url', // 'indexeddb' | 'url'
      blobId: payload.blobId || null,
      videoUrl: (payload.videoUrl || '').trim(),
      points: Array.isArray(payload.points) ? payload.points : [],
      sourceLabel: 'Ditambahkan oleh ' + cur.name,
      addedBy: cur.id,
      addedByName: cur.name,
      isCustom: true,
      createdAt: todayIso()
    };
    db.customVideos.push(rec);
    persistDb();
    return { ok: true, video: rec };
  }

  function deleteCustomVideo(videoId) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'nakes') {
      return { ok: false, message: 'Hanya Tenaga Kesehatan yang dapat menghapus video tambahan.' };
    }
    var idx = db.customVideos.findIndex(function (v) { return v.id === videoId; });
    if (idx < 0) return { ok: false, message: 'Video tidak ditemukan atau merupakan video resmi bawaan.' };
    var removed = db.customVideos[idx];
    db.customVideos.splice(idx, 1);
    db.educationProgress = db.educationProgress.filter(function (p) {
      return !(p.itemType === 'video' && p.itemId === videoId);
    });
    if (removed.sourceType === 'indexeddb' && removed.blobId && global.HiBumilVideoStore) {
      global.HiBumilVideoStore.deleteVideoBlob(removed.blobId);
    }
    persistDb();
    return { ok: true };
  }

  function getEducationProgress(bumilId) {
    return db.educationProgress.filter(function (p) { return p.bumilId === bumilId; });
  }

  function isEducationItemCompleted(bumilId, itemType, itemId) {
    return db.educationProgress.some(function (p) {
      return p.bumilId === bumilId && p.itemType === itemType && p.itemId === itemId;
    });
  }

  function getQuizResultsForBumil(bumilId) {
    return db.quizResults
      .filter(function (q) { return q.bumilId === bumilId; })
      .sort(function (a, b) { return (b.createdAt || '').localeCompare(a.createdAt || ''); });
  }

  function getEducationStats(bumilId) {
    var allVideos = getAllVideos();
    var validVideoIds = allVideos.map(function (v) { return v.id; });
    var totalArticles = (global.HiBumilSeed.ARTICLES || []).length;
    var totalVideos = allVideos.length;
    var totalItems = totalArticles + totalVideos;
    var prog = getEducationProgress(bumilId);
    var doneArticles = prog.filter(function (p) { return p.itemType === 'article'; }).length;
    var doneVideos = prog.filter(function (p) { return p.itemType === 'video' && validVideoIds.indexOf(p.itemId) >= 0; }).length;
    var doneTotal = doneArticles + doneVideos;
    var pct = totalItems ? Math.round((doneTotal / totalItems) * 100) : 0;
    var quizzes = getQuizResultsForBumil(bumilId);
    return {
      doneArticles: doneArticles,
      totalArticles: totalArticles,
      doneVideos: doneVideos,
      totalVideos: totalVideos,
      doneTotal: doneTotal,
      totalItems: totalItems,
      pct: pct,
      quizCount: quizzes.length,
      latestQuiz: quizzes.length ? quizzes[0] : null
    };
  }

  function toggleEducationItem(bumilId, itemType, itemId, itemTitle) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil' || cur.id !== bumilId) {
      return { ok: false, message: 'Hanya Ibu Hamil yang dapat menandai progres edukasi.' };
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
      return { ok: false, message: 'Hanya Ibu Hamil yang dapat menyimpan hasil kuis edukasi.' };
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
  // 7. Chatbot Logs
  // =========================================================================
  function getChatLogs(userId) {
    return db.chatLogs.filter(function (c) { return c.userId === userId; });
  }

  function addChatMessage(userId, sender, text, extra) {
    var msg = {
      id: uid('chat'),
      userId: userId,
      sender: sender, // 'user' | 'bot'
      text: text,
      showHotline: Boolean(extra && extra.showHotline),
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      createdAt: new Date().toISOString()
    };
    db.chatLogs.push(msg);
    // Keep last 80 messages per user to keep storage neat
    var userMsgs = db.chatLogs.filter(function (c) { return c.userId === userId; });
    if (userMsgs.length > 80) {
      var removeId = userMsgs[0].id;
      db.chatLogs = db.chatLogs.filter(function (c) { return c.id !== removeId; });
    }
    persistDb();
    return msg;
  }

  function clearChatLogs(userId) {
    db.chatLogs = db.chatLogs.filter(function (c) { return c.userId !== userId; });
    persistDb();
  }

  // =========================================================================
  // Priority Status Evaluation (Panel Petugas & Dashboard Alerts)
  // =========================================================================
  function getPatientPriority(bumilId) {
    var latestDanger = getLatestDangerLog(bumilId);
    var pLogs = getPsychLogs(bumilId);
    var ancDone = getCompletedAncVisits(bumilId);
    var scrs = getScreenings(bumilId);
    var fLogs = getFetusLogs(bumilId);

    var latestPsych = pLogs.length ? pLogs[pLogs.length - 1] : null;
    var latestAnc = ancDone.length ? ancDone[ancDone.length - 1] : null;
    var latestScr = scrs.length ? scrs[0] : null;

    if (!latestDanger && !latestPsych && !latestAnc && !latestScr && !fLogs.length) {
      return {
        level: 'empty',
        label: 'Belum Ada Data Diisi',
        badge: 'cream',
        needsSupport: false,
        hasDanger: false,
        reasons: ['Ibu hamil belum mengisi perkembangan di Tracker, Janin, ANC 10T, maupun Psikologi.']
      };
    }

    var reasons = [];
    var hasDanger = false;
    var needsSupport = false;

    if (latestDanger && latestDanger.dangerSigns.length) {
      hasDanger = true;
      reasons.push('Tanda bahaya tercatat (' + latestDanger.date + '): ' + latestDanger.dangerSigns.length + ' gejala');
    }
    if (latestPsych && latestPsych.needsSupport) {
      needsSupport = true;
      reasons.push('Ibu membutuhkan dukungan dari ' + (latestPsych.supportTarget || 'pendamping'));
    }
    if (latestScr && latestScr.badgeTone === 'coral') {
      reasons.push('Skor stres kehamilan tinggi (' + latestScr.score + '/' + latestScr.maxScore + ')');
    } else if (latestScr && latestScr.badgeTone === 'amber') {
      reasons.push('Skor stres kehamilan sedang (' + latestScr.score + '/' + latestScr.maxScore + ')');
    }
    if (latestAnc && latestAnc.vitals) {
      if (latestAnc.vitals.bpSys >= 140 || latestAnc.vitals.bpDia >= 90) {
        reasons.push('Tekanan darah tinggi (' + latestAnc.vitals.bpSys + '/' + latestAnc.vitals.bpDia + ' mmHg)');
      }
      if (latestAnc.vitals.hb > 0 && latestAnc.vitals.hb < 11) {
        reasons.push('Hb rendah / risiko anemia (' + latestAnc.vitals.hb + ' g/dL)');
      }
      if (latestAnc.vitals.lilaCm > 0 && latestAnc.vitals.lilaCm < 23.5) {
        reasons.push('LILA < 23,5 cm / risiko KEK (' + latestAnc.vitals.lilaCm + ' cm)');
      }
    }

    var isHigh = hasDanger ||
      (latestScr && latestScr.badgeTone === 'coral') ||
      (latestAnc && latestAnc.vitals && (latestAnc.vitals.bpSys >= 140 || latestAnc.vitals.bpDia >= 90));

    if (isHigh) {
      return {
        level: 'high',
        label: hasDanger ? 'Tanda Bahaya / Prioritas' : 'Perlu Perhatian Khusus',
        badge: 'coral',
        needsSupport: needsSupport,
        hasDanger: hasDanger,
        reasons: reasons
      };
    }
    if (needsSupport || reasons.length >= 1) {
      return {
        level: 'medium',
        label: needsSupport ? 'Butuh Dukungan' : 'Perlu Pemantauan',
        badge: 'amber',
        needsSupport: needsSupport,
        hasDanger: false,
        reasons: reasons
      };
    }
    return {
      level: 'low',
      label: 'Terpantau Stabil',
      badge: 'sage',
      needsSupport: false,
      hasDanger: false,
      reasons: ['Seluruh indikator Tracker, ANC 10T, dan Psikologi terpantau baik.']
    };
  }

  // =========================================================================
  // 8. Export Excel 6-Sheet (.xls SpreadsheetML) — Strictly 'nakes' ONLY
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
    var headerCells = headers.map(function (h) {
      return '<Cell ss:StyleID="sHeader"><Data ss:Type="String">' + xmlEsc(h) + '</Data></Cell>';
    }).join('');
    var bodyRows = rows.map(function (row) {
      var cells = row.map(function (cellVal) {
        if (typeof cellVal === 'number' && !isNaN(cellVal)) {
          return '<Cell ss:StyleID="sCell"><Data ss:Type="Number">' + cellVal + '</Data></Cell>';
        }
        return '<Cell ss:StyleID="sCell"><Data ss:Type="String">' + xmlEsc(cellVal === undefined || cellVal === null || cellVal === '' ? '-' : cellVal) + '</Data></Cell>';
      }).join('');
      return '<Row>' + cells + '</Row>';
    }).join('');
    return '<Worksheet ss:Name="' + xmlEsc(sheetName) + '"><Table><Row ss:Height="24">' + headerCells + '</Row>' + bodyRows + '</Table></Worksheet>';
  }

  function exportPatientsToExcel(targetBumilId) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'nakes') {
      return { ok: false, message: 'Akses ditolak. Fitur konversi Excel khusus untuk Tenaga Kesehatan.' };
    }
    var allBumils = getUsersByRole('bumil');
    var targetList = targetBumilId
      ? allBumils.filter(function (b) { return b.id === targetBumilId; })
      : allBumils;

    if (!targetList.length) {
      return { ok: false, message: 'Belum ada data Ibu Hamil untuk diekspor ke Excel.' };
    }

    var symMap = {};
    global.HiBumilSeed.PHYSICAL_SYMPTOMS.forEach(function (s) { symMap[s.key] = s.label; });
    var dangerMap = {};
    global.HiBumilSeed.DANGER_SIGNS.forEach(function (d) { dangerMap[d.key] = d.label; });

    // Sheet 1: Ringkasan Pasien
    var summaryHeaders = [
      'ID Pasien', 'Inisial', 'Nama Ibu Hamil', 'Username', 'Fasilitas Kesehatan',
      'Usia Ibu (Thn)', 'TB (cm)', 'HPHT', 'Usia Kehamilan (Mgg)', 'Trimester',
      'Perkiraan HPL', 'Kode Koneksi', 'Suami Terhubung', 'Tanda Bahaya Aktif',
      'Berat Janin Terakhir (g)', 'ANC 10T Selesai', 'BB ANC (kg)', 'TD Terakhir',
      'LILA (cm)', 'Hb (g/dL)', 'Mood Terakhir', 'Butuh Dukungan?',
      'Skor Stres 2 Mgg Terakhir', 'Obat Hari Ini', 'Progres Edukasi (%)',
      'Status Monitoring', 'Tanggal Daftar'
    ];
    var summaryRows = targetList.map(function (b) {
      var weeks = calculateGestationalWeeks(b.hpht);
      var husbands = getHusbandsForBumil(b.id);
      var prio = getPatientPriority(b.id);
      var fLogs = getFetusLogs(b.id);
      var lastF = fLogs.length ? fLogs[fLogs.length - 1] : null;
      var ancAll = getAncVisits(b.id);
      var ancDoneCount = ancAll.filter(function (a) { return a.status === 'Selesai'; }).length;
      var ancComp = getCompletedAncVisits(b.id);
      var lv = ancComp.length ? ancComp[ancComp.length - 1].vitals : {};
      var pLogs = getPsychLogs(b.id);
      var lastP = pLogs.length ? pLogs[pLogs.length - 1] : null;
      var scrs = getScreenings(b.id);
      var lastScr = scrs.length ? scrs[0] : null;
      var med = getMedTodaySummary(b.id);
      var edu = getEducationStats(b.id);

      return [
        b.id, b.initial || '-', b.name, b.username || '-', b.healthFacility || '-',
        b.age || '-', b.heightCm || '-', b.hpht || '-', weeks, getTrimester(weeks),
        calculateHpl(b.hpht), b.pairingCode || '-',
        husbands.length ? husbands.map(function (h) { return h.name; }).join(', ') : 'Belum Terhubung',
        prio.hasDanger ? 'YA (Rujuk Hotline)' : 'Tidak',
        lastF ? lastF.weightGrams : '-',
        ancDoneCount + '/6',
        lv.weightKg || '-',
        lv.bpSys ? (lv.bpSys + '/' + lv.bpDia + ' mmHg') : '-',
        lv.lilaCm || '-',
        lv.hb || '-',
        lastP ? lastP.mood : '-',
        lastP && lastP.needsSupport ? ('YA (' + lastP.supportTarget + ')') : 'Tidak',
        lastScr ? (lastScr.score + '/' + lastScr.maxScore + ' - ' + lastScr.category) : '-',
        med.taken + '/' + med.total,
        edu.pct,
        prio.label,
        b.createdAt || '-'
      ];
    });

    // Sheet 2: Tracker Keluhan
    var trHeaders = ['ID Pasien', 'Nama Ibu', 'Tanggal', 'Keluhan Fisik', 'Keluhan Lainnya', 'Tanda Bahaya', 'Catatan'];
    var trRows = [];
    targetList.forEach(function (b) {
      getSymptomLogs(b.id).forEach(function (l) {
        trRows.push([
          b.id, b.name, l.date,
          (l.symptoms || []).map(function (k) { return symMap[k] || k; }).join('; ') || '-',
          l.otherSymptom || '-',
          (l.dangerSigns || []).map(function (k) { return dangerMap[k] || k; }).join('; ') || 'Tidak ada',
          l.note || '-'
        ]);
      });
    });

    // Sheet 3: Perkembangan Janin
    var ftHeaders = ['ID Pasien', 'Nama Ibu', 'Tanggal', 'Usia Kehamilan (Mgg)', 'HPL', 'Berat Janin (gram)', 'Catatan Janin'];
    var ftRows = [];
    targetList.forEach(function (b) {
      getFetusLogs(b.id).forEach(function (f) {
        ftRows.push([b.id, b.name, f.date, f.gestationalWeek, f.hpl, f.weightGrams, f.note || '-']);
      });
    });

    // Sheet 4: Pemeriksaan ANC 10T
    var ancHeaders = [
      'ID Pasien', 'Nama Ibu', 'Kunjungan', 'Trimester', 'Minggu Hamil', 'Tanggal', 'Status', 'Fasilitas',
      'T1 TB (cm)', 'T1 BB (kg)', 'T2 TD (mmHg)', 'T3 LILA (cm)', 'T4 TFU (cm)',
      'T5 DJJ (x/mnt)', 'T5 Presentasi', 'T6 Imunisasi TT', 'T7 Pemberian TTD', 'T7 Jml TTD',
      'T8 Hb (g/dL)', 'T8 Ket. Lab', 'T9 Tata Laksana', 'T10 Temu Wicara/Konseling', 'Keluhan'
    ];
    var ancRows = [];
    targetList.forEach(function (b) {
      getAncVisits(b.id).forEach(function (a) {
        var t = a.t10 || {};
        var vt = a.vitals || {};
        ancRows.push([
          b.id, b.name, a.visitCode, a.trimester, a.scheduledWeek, a.date, a.status, a.locationName || '-',
          t.t1_heightCm || vt.heightCm || '-',
          t.t1_weightKg || vt.weightKg || '-',
          (t.t2_bpSys || vt.bpSys) ? ((t.t2_bpSys || vt.bpSys) + '/' + (t.t2_bpDia || vt.bpDia)) : '-',
          t.t3_lilaCm || vt.lilaCm || '-',
          t.t4_tfuCm || vt.tfuCm || '-',
          t.t5_djjBpm || vt.djjBpm || '-',
          t.t5_presentation || '-',
          t.t6_ttStatus || '-',
          t.t7_ttdGiven || '-',
          t.t7_ttdCount || '-',
          t.t8_hb || vt.hb || '-',
          t.t8_labNote || '-',
          t.t9_management || '-',
          t.t10_counseling || a.note || '-',
          a.complaints || '-'
        ]);
      });
    });

    // Sheet 5: Psikologi & Skrining
    var pyHeaders = ['ID Pasien', 'Nama Ibu', 'Jenis Catatan', 'Tanggal', 'Mood / Kategori', 'Skor', 'Butuh Dukungan?', 'Pihak Dukungan', 'Hal Dibagikan / Saran'];
    var pyRows = [];
    targetList.forEach(function (b) {
      getPsychLogs(b.id).forEach(function (p) {
        pyRows.push([
          b.id, b.name, 'Cek-in Suasana Hati', p.date, p.mood, p.moodScore + '/5',
          p.needsSupport ? 'YA' : 'Tidak', p.supportTarget || '-', p.shareNote || '-'
        ]);
      });
      getScreenings(b.id).forEach(function (s) {
        pyRows.push([
          b.id, b.name, s.typeLabel, s.date, s.category, s.score + '/' + s.maxScore,
          s.badgeTone === 'coral' ? 'YA (Disarankan Konsultasi)' : 'Opsional', '-', s.advice || '-'
        ]);
      });
    });

    // Sheet 6: Reminder & Edukasi
    var edHeaders = ['ID Pasien', 'Nama Ibu', 'Jenis', 'Item / Judul', 'Status / Skor', 'Tanggal'];
    var edRows = [];
    targetList.forEach(function (b) {
      getMedReminders(b.id).forEach(function (m) {
        edRows.push([
          b.id, b.name, 'Reminder Obat', m.name + ' (' + m.dose + ', ' + m.time + ')',
          isMedTaken(b.id, m.id, todayIso()) ? 'Diminum Hari Ini' : 'Belum Diminum Hari Ini',
          todayIso()
        ]);
      });
      getEducationProgress(b.id).forEach(function (ep) {
        edRows.push([b.id, b.name, ep.itemType === 'video' ? 'Video Edukasi' : 'Artikel Edukasi', ep.itemTitle, 'Selesai Dipelajari', ep.date || '-']);
      });
      getQuizResultsForBumil(b.id).forEach(function (qr) {
        edRows.push([b.id, b.name, 'Kuis Edukasi', 'Kuis Pemahaman Kehamilan', qr.score + '/' + qr.total, qr.date || '-']);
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
      '    <Author>' + xmlEsc(cur.name) + ' (Panel Tenaga Kesehatan HiBumil)</Author>\n' +
      '    <Created>' + new Date().toISOString() + '</Created>\n' +
      '  </DocumentProperties>\n' +
      '  <Styles>\n' +
      '    <Style ss:ID="Default" ss:Name="Normal"><Alignment ss:Vertical="Center"/><Font ss:FontName="Calibri" ss:Size="11" ss:Color="#3D2C2E"/></Style>\n' +
      '    <Style ss:ID="sHeader"><Alignment ss:Vertical="Center" ss:Horizontal="Center" ss:WrapText="1"/>' +
      '      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="2" ss:Color="#9E3A58"/><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#9E3A58"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#9E3A58"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#9E3A58"/></Borders>' +
      '      <Font ss:FontName="Calibri" ss:Size="11" ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#B84A6A" ss:Pattern="Solid"/></Style>\n' +
      '    <Style ss:ID="sCell"><Alignment ss:Vertical="Center" ss:WrapText="1"/>' +
      '      <Borders><Border ss:Position="Bottom" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EDDCD0"/><Border ss:Position="Top" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EDDCD0"/><Border ss:Position="Left" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EDDCD0"/><Border ss:Position="Right" ss:LineStyle="Continuous" ss:Weight="1" ss:Color="#EDDCD0"/></Borders></Style>\n' +
      '  </Styles>\n' +
      buildWorksheetXml('Ringkasan Pasien', summaryHeaders, summaryRows) +
      buildWorksheetXml('Tracker Keluhan', trHeaders, trRows.length ? trRows : [['-', '-', '-', 'Belum ada data Tracker', '-', '-', '-']]) +
      buildWorksheetXml('Perkembangan Janin', ftHeaders, ftRows.length ? ftRows : [['-', '-', '-', '-', '-', '-', 'Belum ada catatan janin']]) +
      buildWorksheetXml('Pemeriksaan ANC 10T', ancHeaders, ancRows.length ? ancRows : [['-', '-', '-', '-', '-', '-', 'Belum ada data ANC 10T', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-', '-']]) +
      buildWorksheetXml('Psikologi & Skrining', pyHeaders, pyRows.length ? pyRows : [['-', '-', 'Belum ada catatan psikologi', '-', '-', '-', '-', '-', '-']]) +
      buildWorksheetXml('Reminder & Edukasi', edHeaders, edRows.length ? edRows : [['-', '-', 'Belum ada data', '-', '-', '-']]) +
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
    addDaysIso: addDaysIso,
    diffDaysFromToday: diffDaysFromToday,
    calculateHpl: calculateHpl,
    calculateGestationalWeeks: calculateGestationalWeeks,
    getTrimester: getTrimester,
    getRoleLabel: getRoleLabel,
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
    registerNakes: registerNakes,
    linkSuamiToWife: linkSuamiToWife,
    updatePin: updatePin,
    updateProfile: updateProfile,
    // Tracker
    getSymptomLogs: getSymptomLogs,
    getLatestDangerLog: getLatestDangerLog,
    addSymptomLog: addSymptomLog,
    // Janin
    getFetusLogs: getFetusLogs,
    addFetusLog: addFetusLog,
    deleteFetusLog: deleteFetusLog,
    // ANC 10T
    getAncVisits: getAncVisits,
    getCompletedAncVisits: getCompletedAncVisits,
    getNextAncVisit: getNextAncVisit,
    saveAncVisit: saveAncVisit,
    updateAncScheduleDate: updateAncScheduleDate,
    // Psikologi
    getPsychLogs: getPsychLogs,
    getScreenings: getScreenings,
    getScreeningScheduleStatus: getScreeningScheduleStatus,
    addPsychLog: addPsychLog,
    addScreeningResult: addScreeningResult,
    // Reminder Obat
    getMedReminders: getMedReminders,
    addMedReminder: addMedReminder,
    deleteMedReminder: deleteMedReminder,
    isMedTaken: isMedTaken,
    toggleMedTaken: toggleMedTaken,
    getMedTodaySummary: getMedTodaySummary,
    getMedComplianceHistory: getMedComplianceHistory,
    // Edukasi & Custom Video
    getAllVideos: getAllVideos,
    addCustomVideo: addCustomVideo,
    deleteCustomVideo: deleteCustomVideo,
    getEducationProgress: getEducationProgress,
    isEducationItemCompleted: isEducationItemCompleted,
    getEducationStats: getEducationStats,
    getQuizResultsForBumil: getQuizResultsForBumil,
    toggleEducationItem: toggleEducationItem,
    saveQuizResult: saveQuizResult,
    // Chatbot
    getChatLogs: getChatLogs,
    addChatMessage: addChatMessage,
    clearChatLogs: clearChatLogs,
    // Priority & Export
    getPatientPriority: getPatientPriority,
    exportPatientsToExcel: exportPatientsToExcel
  };
})(window);
