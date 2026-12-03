/* ==========================================================================
   BUMILUV — Centralized Client-Side Store (localStorage + RBAC + Sync)
   ========================================================================== */
(function (global) {
  var DB_KEY = 'bumiluv_db_v1';
  var SESSION_KEY = 'bumiluv_session_v1';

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
    var rawDb = localStorage.getItem(DB_KEY);
    if (!rawDb) {
      db = global.BumiluvSeed.createInitialSeedData();
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } else {
      db = safeParse(rawDb, null);
      if (!db || !Array.isArray(db.users)) {
        db = global.BumiluvSeed.createInitialSeedData();
        localStorage.setItem(DB_KEY, JSON.stringify(db));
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
        console.error('Store listener error:', err);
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

  // Sync across browser tabs in real time
  window.addEventListener('storage', function (e) {
    if (e.key === DB_KEY && e.newValue) {
      var updated = safeParse(e.newValue, null);
      if (updated && Array.isArray(updated.users)) {
        db = updated;
        notify();
      }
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
    return global.BumiluvSeed.isoDateOffset(0);
  }

  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  }

  // Enforce Initials-Only Privacy Policy
  function validateInitials(input) {
    var cleaned = (input || '').trim();
    if (!cleaned) {
      return { valid: false, message: 'Inisial wajib diisi (contoh: Ny. A.S. atau Tn. B.R.).' };
    }
    if (cleaned.length > 16) {
      return {
        valid: false,
        message: 'Terlalu panjang. DILARANG menggunakan nama lengkap — gunakan inisial singkat saja (maks. 16 karakter, misal: Ny. A.S.).'
      };
    }
    // Strip common prefixes (Ny., Tn., Bd., Dr., Adm.) then check remaining words
    var stripped = cleaned.replace(/^(ny|tn|bd|dr|adm)\.?\s*/i, '').trim();
    var words = stripped.split(/\s+/).filter(Boolean);
    var hasLongFullWord = words.some(function (w) {
      var lettersOnly = w.replace(/[^a-zA-Z]/g, '');
      return lettersOnly.length > 3;
    });
    if (hasLongFullWord) {
      return {
        valid: false,
        message: 'Privasi Data: Jangan masukkan nama asli. Gunakan format inisial seperti "Ny. A.S." atau "A.S.".'
      };
    }
    return { valid: true, value: cleaned };
  }

  function calculateHpl(hphtIso) {
    if (!hphtIso) return '-';
    var d = new Date(hphtIso + 'T00:00:00');
    if (isNaN(d.getTime())) return '-';
    d.setDate(d.getDate() + 280);
    return d.toISOString().slice(0, 10);
  }

  function calculateGestationalWeeks(hphtIso, fallbackWeeks) {
    if (!hphtIso) return fallbackWeeks || 20;
    var start = new Date(hphtIso + 'T00:00:00');
    if (isNaN(start.getTime())) return fallbackWeeks || 20;
    var diffDays = Math.floor((Date.now() - start.getTime()) / (1000 * 60 * 60 * 24));
    var weeks = Math.max(1, Math.min(42, Math.floor(diffDays / 7)));
    return weeks;
  }

  function getTrimester(weeks) {
    if (weeks <= 13) return 'Trimester 1';
    if (weeks <= 27) return 'Trimester 2';
    return 'Trimester 3';
  }

  function getCurrentUser() {
    if (!session.userId) return null;
    return db.users.find(function (u) { return u.id === session.userId; }) || null;
  }

  function getUsersByRole(role) {
    return db.users.filter(function (u) { return u.role === role; });
  }

  function getUserById(id) {
    return db.users.find(function (u) { return u.id === id; }) || null;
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

  // Authentication & Registration
  function login(identifier, pin) {
    var key = (identifier || '').trim().toLowerCase();
    var p = (pin || '').trim();
    if (!key || !p) {
      return { ok: false, message: 'Masukkan Inisial atau ID Unik beserta PIN.' };
    }
    var user = db.users.find(function (u) {
      return u.id.toLowerCase() === key || u.initial.toLowerCase() === key;
    });
    if (!user) {
      return { ok: false, message: 'Akun tidak ditemukan. Periksa Inisial / ID Unik Anda.' };
    }
    if (user.pin !== p) {
      return { ok: false, message: 'PIN / Password tidak sesuai.' };
    }
    if (!user.active) {
      return {
        ok: false,
        message: 'Akun Tenaga Kesehatan Anda sedang dinonaktifkan oleh Admin. Hubungi Pemilik Sistem.'
      };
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

  function registerBumil(payload) {
    var checkInit = validateInitials(payload.initial);
    if (!checkInit.valid) return { ok: false, message: checkInit.message };

    var pin = (payload.pin || '').trim();
    if (pin.length < 4) return { ok: false, message: 'PIN minimal 4 karakter.' };

    var hpht = payload.hpht || global.BumiluvSeed.isoDateOffset(-140);
    var heightCm = Number(payload.heightCm) || 158;
    var bumils = getUsersByRole('bumil');
    var nextNum = String(bumils.length + 1).padStart(2, '0');
    var newId = 'BML-2026-' + nextNum;
    while (getUserById(newId)) {
      newId = 'BML-2026-' + Math.floor(10 + Math.random() * 89);
    }

    var alphaCode = checkInit.value.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 2) || 'BM';
    var pairingCode = 'KEL-' + alphaCode + Math.floor(10 + Math.random() * 89);

    var nakesList = getUsersByRole('nakes').filter(function (n) { return n.active; });
    var assignedNakesId = nakesList.length ? nakesList[0].id : 'NKS-001';

    var newUser = {
      id: newId,
      role: 'bumil',
      initial: checkInit.value,
      pin: pin,
      active: true,
      pairingCode: pairingCode,
      assignedNakesId: assignedNakesId,
      hpht: hpht,
      heightCm: heightCm,
      createdAt: todayIso()
    };

    db.users.push(newUser);

    // Seed default ANC K1-K6 schedule for new Bumil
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
      db.ancVisits.push({
        id: uid('anc'),
        bumilId: newId,
        visitCode: k.code,
        trimester: k.trim,
        scheduledWeek: k.week,
        date: d.toISOString().slice(0, 10),
        status: 'Terjadwal',
        nakesInitial: 'Bd. R.K.',
        checklist10T: [],
        vitals: {},
        note: 'Jadwal otomatis ' + k.code + ' (' + k.trim + ').'
      });
    });

    // Seed default vitamin reminders
    db.reminders.push(
      {
        id: uid('rem'),
        bumilId: newId,
        name: 'Tablet Tambah Darah (TTD)',
        dose: '1 tablet',
        time: '21:00',
        note: 'Minum malam hari dengan air putih.',
        active: true
      },
      {
        id: uid('rem'),
        bumilId: newId,
        name: 'Asam Folat / Multivitamin',
        dose: '1 tablet',
        time: '08:00',
        note: 'Diminum setelah sarapan.',
        active: true
      }
    );

    session.userId = newId;
    persistDb();
    persistSession();
    return { ok: true, user: newUser };
  }

  function registerSuami(payload) {
    var checkInit = validateInitials(payload.initial);
    if (!checkInit.valid) return { ok: false, message: checkInit.message };

    var pin = (payload.pin || '').trim();
    if (pin.length < 4) return { ok: false, message: 'PIN minimal 4 karakter.' };

    var code = (payload.pairingCode || '').trim().toUpperCase();
    var wife = db.users.find(function (u) {
      return u.role === 'bumil' && (u.pairingCode || '').toUpperCase() === code;
    });
    if (!wife) {
      return { ok: false, message: 'Kode Koneksi Keluarga tidak ditemukan. Pastikan kode dari akun Istri benar.' };
    }

    var suamiCount = getUsersByRole('suami').length + 1;
    var newId = 'SMI-2026-' + String(suamiCount).padStart(2, '0');
    while (getUserById(newId)) {
      newId = 'SMI-2026-' + Math.floor(10 + Math.random() * 89);
    }

    var newUser = {
      id: newId,
      role: 'suami',
      initial: checkInit.value,
      pin: pin,
      active: true,
      linkedPairingCode: wife.pairingCode,
      linkedBumilId: wife.id,
      createdAt: todayIso()
    };

    db.users.push(newUser);
    session.userId = newId;
    persistDb();
    persistSession();
    return { ok: true, user: newUser, wife: wife };
  }

  // Admin-Only Nakes Management
  function createNakesAccount(payload) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'admin') {
      return { ok: false, message: 'Akses ditolak. Hanya Admin yang dapat membuat akun Nakes.' };
    }
    var checkInit = validateInitials(payload.initial);
    if (!checkInit.valid) return { ok: false, message: checkInit.message };

    var pin = (payload.pin || '').trim();
    if (pin.length < 4) return { ok: false, message: 'PIN minimal 4 karakter.' };

    var nakesList = getUsersByRole('nakes');
    var nextId = 'NKS-' + String(nakesList.length + 1).padStart(3, '0');
    while (getUserById(nextId)) {
      nextId = 'NKS-' + Math.floor(100 + Math.random() * 899);
    }

    var created = {
      id: nextId,
      role: 'nakes',
      initial: checkInit.value,
      pin: pin,
      active: true,
      specialty: (payload.specialty || 'Bidan / Tenaga Kesehatan KIA').trim(),
      createdBy: cur.id,
      createdAt: todayIso()
    };
    db.users.push(created);
    persistDb();
    return { ok: true, user: created };
  }

  function toggleNakesStatus(nakesId) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    var target = getUserById(nakesId);
    if (!target || target.role !== 'nakes') return { ok: false, message: 'Akun Nakes tidak ditemukan.' };
    target.active = !target.active;
    persistDb();
    return { ok: true, user: target };
  }

  function resetNakesPin(nakesId, newPin) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'admin') return { ok: false, message: 'Hanya Admin.' };
    var p = (newPin || '').trim();
    if (p.length < 4) return { ok: false, message: 'PIN baru minimal 4 karakter.' };
    var target = getUserById(nakesId);
    if (!target || target.role !== 'nakes') return { ok: false, message: 'Akun Nakes tidak ditemukan.' };
    target.pin = p;
    persistDb();
    return { ok: true, user: target };
  }

  // Profile Updates
  function updatePin(oldPin, newPin) {
    var cur = getCurrentUser();
    if (!cur) return { ok: false, message: 'Sesi tidak ditemukan.' };
    if (cur.pin !== (oldPin || '').trim()) return { ok: false, message: 'PIN lama tidak cocok.' };
    if ((newPin || '').trim().length < 4) return { ok: false, message: 'PIN baru minimal 4 karakter.' };
    cur.pin = newPin.trim();
    persistDb();
    return { ok: true };
  }

  function updateBumilHpht(hpht, heightCm) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil') return { ok: false, message: 'Hanya akun Ibu Hamil.' };
    if (hpht) cur.hpht = hpht;
    if (heightCm) cur.heightCm = Number(heightCm);
    persistDb();
    return { ok: true };
  }

  // Patient Data Getters
  function getHealthLogs(bumilId) {
    return db.healthLogs
      .filter(function (l) { return l.bumilId === bumilId; })
      .sort(function (a, b) { return a.date.localeCompare(b.date); });
  }

  function getPsychLogs(bumilId) {
    return db.psychLogs
      .filter(function (l) { return l.bumilId === bumilId; })
      .sort(function (a, b) { return a.date.localeCompare(b.date); });
  }

  function getHusbandNotes(bumilId) {
    return db.husbandNotes
      .filter(function (n) { return n.bumilId === bumilId; })
      .sort(function (a, b) { return b.createdAt.localeCompare(a.createdAt); });
  }

  function getNakesFeedback(bumilId) {
    return db.nakesFeedback
      .filter(function (n) { return n.bumilId === bumilId; })
      .sort(function (a, b) { return b.createdAt.localeCompare(a.createdAt); });
  }

  function getAncVisits(bumilId) {
    return db.ancVisits
      .filter(function (a) { return a.bumilId === bumilId; })
      .sort(function (a, b) { return a.scheduledWeek - b.scheduledWeek; });
  }

  function getKickSessions(bumilId) {
    return db.kickSessions
      .filter(function (k) { return k.bumilId === bumilId; })
      .sort(function (a, b) { return b.date.localeCompare(a.date); });
  }

  function getHydrationLogs(bumilId) {
    return db.hydrationRestLogs
      .filter(function (h) { return h.bumilId === bumilId; })
      .sort(function (a, b) { return b.date.localeCompare(a.date); });
  }

  function getScreenings(bumilId) {
    return db.screenings
      .filter(function (s) { return s.bumilId === bumilId; })
      .sort(function (a, b) { return b.createdAt.localeCompare(a.createdAt); });
  }

  function getReminders(bumilId) {
    return db.reminders.filter(function (r) { return r.bumilId === bumilId && r.active; });
  }

  function isReminderTakenOn(reminderId, dateIso) {
    return db.reminderChecks.some(function (c) {
      return c.reminderId === reminderId && c.date === dateIso;
    });
  }

  function getAdherenceStats(bumilId) {
    var rems = getReminders(bumilId);
    var today = todayIso();
    if (!rems.length) return { todayTaken: 0, todayTotal: 0, todayPct: 0, weekPct: 0 };

    var todayTaken = rems.filter(function (r) { return isReminderTakenOn(r.id, today); }).length;
    var todayPct = Math.round((todayTaken / rems.length) * 100);

    var totalSlots = rems.length * 7;
    var totalChecked = 0;
    for (var d = 0; d < 7; d++) {
      var dateStr = global.BumiluvSeed.isoDateOffset(-d);
      rems.forEach(function (r) {
        if (isReminderTakenOn(r.id, dateStr)) totalChecked++;
      });
    }
    var weekPct = Math.round((totalChecked / totalSlots) * 100);
    return {
      todayTaken: todayTaken,
      todayTotal: rems.length,
      todayPct: todayPct,
      weekPct: weekPct
    };
  }

  // Non-diagnostic priority assessment for Nakes & Suami awareness
  function getPatientPriority(bumilId) {
    var pLogs = getPsychLogs(bumilId);
    var hLogs = getHealthLogs(bumilId);
    var scrs = getScreenings(bumilId);

    var latestPsych = pLogs.length ? pLogs[pLogs.length - 1] : null;
    var latestHealth = hLogs.length ? hLogs[hLogs.length - 1] : null;
    var latestScr = scrs.length ? scrs[0] : null;

    var reasons = [];
    if (latestPsych && (latestPsych.stressLevel >= 4 || latestPsych.moodScore <= 2)) {
      reasons.push('Skor psikologis menurun (stres ' + latestPsych.stressLevel + '/5)');
    }
    if (latestHealth && (latestHealth.bpSys >= 135 || latestHealth.bpDia >= 85 || latestHealth.severity === 'Berat')) {
      reasons.push('Catatan tekanan darah/keluhan fisik perlu pantauan');
    }
    if (latestHealth && latestHealth.hb && latestHealth.hb < 11) {
      reasons.push('Hb tercatat ' + latestHealth.hb + ' g/dL (perlu edukasi TTD)');
    }
    if (latestScr && latestScr.badgeTone === 'coral') {
      reasons.push('Hasil skrining edukatif menyarankan konsultasi Nakes');
    }

    if (reasons.length >= 2 || (latestScr && latestScr.badgeTone === 'coral')) {
      return {
        level: 'high',
        label: 'Prioritas Pendampingan Edukatif',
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
      reasons: ['Parameter fisik dan kesejahteraan psikologis terpantau baik.']
    };
  }

  // Mutations
  function addHealthLog(bumilId, entry) {
    var cur = getCurrentUser();
    if (!cur || (cur.role !== 'bumil' && cur.role !== 'nakes')) return { ok: false };
    var user = getUserById(bumilId);
    var weeks = Number(entry.gestationalWeeks) || calculateGestationalWeeks(user ? user.hpht : null, 20);
    db.healthLogs.push({
      id: uid('hl'),
      bumilId: bumilId,
      date: entry.date || todayIso(),
      createdAt: new Date().toISOString(),
      source: cur.role === 'nakes' ? 'ANC Nakes (' + cur.initial + ')' : 'Input Mandiri Bumil',
      gestationalWeeks: weeks,
      weightKg: Number(entry.weightKg) || 0,
      bpSys: Number(entry.bpSys) || 0,
      bpDia: Number(entry.bpDia) || 0,
      tfuCm: Number(entry.tfuCm) || 0,
      djjBpm: Number(entry.djjBpm) || 0,
      lilaCm: Number(entry.lilaCm) || 0,
      hb: Number(entry.hb) || 0,
      complaints: Array.isArray(entry.complaints) ? entry.complaints : [],
      severity: entry.severity || 'Ringan',
      feelingNote: (entry.feelingNote || '').trim()
    });
    persistDb();
    return { ok: true };
  }

  function addPsychLog(bumilId, entry) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil') return { ok: false };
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

  function addHusbandNote(bumilId, payload) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'suami') return { ok: false };
    db.husbandNotes.push({
      id: uid('hn'),
      bumilId: bumilId,
      suamiId: cur.id,
      suamiInitial: cur.initial,
      date: todayIso(),
      createdAt: new Date().toISOString(),
      observation: (payload.observation || '').trim(),
      supportGiven: (payload.supportGiven || '').trim()
    });
    persistDb();
    return { ok: true };
  }

  function addNakesFeedback(bumilId, payload) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'nakes') return { ok: false };
    db.nakesFeedback.push({
      id: uid('nf'),
      bumilId: bumilId,
      nakesId: cur.id,
      nakesInitial: cur.initial,
      date: todayIso(),
      createdAt: new Date().toISOString(),
      category: payload.category || 'Pemantauan Rutin',
      message: (payload.message || '').trim()
    });
    persistDb();
    return { ok: true };
  }

  function saveAncVisit(bumilId, payload) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'nakes') return { ok: false, message: 'Hanya Nakes yang dapat mencatat ANC Terpadu.' };

    var existing = payload.id
      ? db.ancVisits.find(function (a) { return a.id === payload.id && a.bumilId === bumilId; })
      : null;

    var trimMap = { K1: 'Trimester 1', K2: 'Trimester 2', K3: 'Trimester 2', K4: 'Trimester 3', K5: 'Trimester 3', K6: 'Trimester 3' };
    var visitData = {
      id: existing ? existing.id : uid('anc'),
      bumilId: bumilId,
      visitCode: payload.visitCode || 'K4',
      trimester: trimMap[payload.visitCode] || 'Trimester 2',
      scheduledWeek: Number(payload.scheduledWeek) || 24,
      date: payload.date || todayIso(),
      status: payload.status || 'Selesai',
      nakesInitial: cur.initial,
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
      note: (payload.note || '').trim()
    };

    if (existing) {
      Object.assign(existing, visitData);
    } else {
      db.ancVisits.push(visitData);
    }

    // Sync ANC objective vitals into Bumil's Health Dashboard automatically if completed with vitals
    if (visitData.status === 'Selesai' && (visitData.vitals.weightKg > 0 || visitData.vitals.bpSys > 0)) {
      db.healthLogs.push({
        id: uid('hl'),
        bumilId: bumilId,
        date: visitData.date,
        createdAt: new Date().toISOString(),
        source: 'ANC Terpadu ' + visitData.visitCode + ' (' + cur.initial + ')',
        gestationalWeeks: visitData.scheduledWeek,
        weightKg: visitData.vitals.weightKg,
        bpSys: visitData.vitals.bpSys,
        bpDia: visitData.vitals.bpDia,
        tfuCm: visitData.vitals.tfuCm,
        djjBpm: visitData.vitals.djjBpm,
        lilaCm: visitData.vitals.lilaCm,
        hb: visitData.vitals.hb,
        complaints: [],
        severity: 'Ringan',
        feelingNote: 'Hasil ANC Terpadu ' + visitData.visitCode + ': ' + visitData.note
      });
    }

    persistDb();
    return { ok: true };
  }

  function addKickSession(bumilId, payload) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil') return { ok: false };
    db.kickSessions.push({
      id: uid('ks'),
      bumilId: bumilId,
      date: todayIso(),
      startTime: payload.startTime || new Date().toTimeString().slice(0, 5),
      durationMin: Math.max(1, Number(payload.durationMin) || 1),
      kicks: Number(payload.kicks) || 0,
      note: (payload.note || '').trim()
    });
    persistDb();
    return { ok: true };
  }

  function saveHydrationRest(bumilId, payload) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil') return { ok: false };
    var today = todayIso();
    var existing = db.hydrationRestLogs.find(function (h) {
      return h.bumilId === bumilId && h.date === today;
    });
    if (existing) {
      if (payload.glasses !== undefined) existing.glasses = Math.max(0, Number(payload.glasses));
      if (payload.sleepHours !== undefined) existing.sleepHours = Number(payload.sleepHours);
      if (payload.napMinutes !== undefined) existing.napMinutes = Number(payload.napMinutes);
    } else {
      db.hydrationRestLogs.push({
        id: uid('hr'),
        bumilId: bumilId,
        date: today,
        glasses: Number(payload.glasses) || 0,
        targetGlasses: 8,
        sleepHours: Number(payload.sleepHours) || 7,
        napMinutes: Number(payload.napMinutes) || 0
      });
    }
    persistDb();
    return { ok: true };
  }

  function addScreeningResult(bumilId, entry) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil') return { ok: false };
    var rec = {
      id: uid('scr'),
      bumilId: bumilId,
      type: entry.type,
      typeLabel: entry.typeLabel,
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

  function toggleReminderCheck(bumilId, reminderId) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil') return { ok: false };
    var today = todayIso();
    var idx = db.reminderChecks.findIndex(function (c) {
      return c.reminderId === reminderId && c.date === today;
    });
    if (idx >= 0) {
      db.reminderChecks.splice(idx, 1);
    } else {
      db.reminderChecks.push({
        id: uid('rc'),
        reminderId: reminderId,
        bumilId: bumilId,
        date: today,
        takenAt: new Date().toTimeString().slice(0, 5)
      });
    }
    persistDb();
    return { ok: true };
  }

  function addReminder(bumilId, payload) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil') return { ok: false };
    db.reminders.push({
      id: uid('rem'),
      bumilId: bumilId,
      name: (payload.name || '').trim(),
      dose: (payload.dose || '1 tablet').trim(),
      time: payload.time || '20:00',
      note: (payload.note || '').trim(),
      active: true
    });
    persistDb();
    return { ok: true };
  }

  function deleteReminder(bumilId, reminderId) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'bumil') return { ok: false };
    db.reminders = db.reminders.filter(function (r) {
      return !(r.id === reminderId && r.bumilId === bumilId);
    });
    persistDb();
    return { ok: true };
  }

  // Video Edukasi CRUD (STRICTLY Nakes only)
  function getVideos() {
    return db.videos.slice().reverse();
  }

  function addVideo(payload) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'nakes') {
      return { ok: false, message: 'Akses ditolak. Hanya Tenaga Kesehatan yang dapat menambah video.' };
    }
    db.videos.push({
      id: uid('vid'),
      title: (payload.title || '').trim(),
      category: payload.category || 'Umum',
      duration: (payload.duration || '05:00').trim(),
      description: (payload.description || '').trim(),
      url: (payload.url || 'sim://video-edukasi').trim(),
      addedBy: cur.initial,
      createdAt: todayIso()
    });
    persistDb();
    return { ok: true };
  }

  function updateVideo(videoId, payload) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'nakes') return { ok: false };
    var v = db.videos.find(function (item) { return item.id === videoId; });
    if (!v) return { ok: false };
    v.title = (payload.title || v.title).trim();
    v.category = payload.category || v.category;
    v.duration = (payload.duration || v.duration).trim();
    v.description = (payload.description || v.description).trim();
    v.url = (payload.url || v.url).trim();
    persistDb();
    return { ok: true };
  }

  function deleteVideo(videoId) {
    var cur = getCurrentUser();
    if (!cur || cur.role !== 'nakes') return { ok: false };
    db.videos = db.videos.filter(function (v) { return v.id !== videoId; });
    persistDb();
    return { ok: true };
  }

  function saveQuizResult(score, total) {
    var cur = getCurrentUser();
    if (!cur) return { ok: false };
    db.quizResults.push({
      id: uid('qr'),
      userId: cur.id,
      userInitial: cur.initial,
      role: cur.role,
      bumilId: cur.role === 'bumil' ? cur.id : (cur.linkedBumilId || null),
      score: score,
      total: total,
      date: todayIso(),
      createdAt: new Date().toISOString()
    });
    persistDb();
    return { ok: true };
  }

  function getQuizResultsForBumil(bumilId) {
    return db.quizResults
      .filter(function (q) { return q.bumilId === bumilId; })
      .sort(function (a, b) { return b.createdAt.localeCompare(a.createdAt); });
  }

  function getChatHistory(userId) {
    return (db.chatHistory && db.chatHistory[userId]) ? db.chatHistory[userId] : [];
  }

  function appendChatMessages(userId, messages) {
    db.chatHistory = db.chatHistory || {};
    db.chatHistory[userId] = (db.chatHistory[userId] || []).concat(messages);
    persistDb();
  }

  function clearChatHistory(userId) {
    db.chatHistory = db.chatHistory || {};
    db.chatHistory[userId] = [];
    persistDb();
  }

  function resetSimulationData() {
    db = global.BumiluvSeed.createInitialSeedData();
    session.userId = null;
    session.selectedPatientId = null;
    localStorage.setItem(DB_KEY, JSON.stringify(db));
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    notify();
  }

  function getSystemSummary() {
    return {
      totalBumil: getUsersByRole('bumil').length,
      totalSuami: getUsersByRole('suami').length,
      totalNakes: getUsersByRole('nakes').length,
      activeNakes: getUsersByRole('nakes').filter(function (n) { return n.active; }).length,
      totalHealthLogs: db.healthLogs.length,
      totalPsychLogs: db.psychLogs.length,
      totalScreenings: db.screenings.length,
      totalVideos: db.videos.length
    };
  }

  load();

  global.BumiluvStore = {
    subscribe: subscribe,
    esc: esc,
    todayIso: todayIso,
    validateInitials: validateInitials,
    calculateHpl: calculateHpl,
    calculateGestationalWeeks: calculateGestationalWeeks,
    getTrimester: getTrimester,
    getCurrentUser: getCurrentUser,
    getUsersByRole: getUsersByRole,
    getUserById: getUserById,
    getEffectiveBumilId: getEffectiveBumilId,
    setSelectedPatientId: setSelectedPatientId,
    login: login,
    logout: logout,
    registerBumil: registerBumil,
    registerSuami: registerSuami,
    createNakesAccount: createNakesAccount,
    toggleNakesStatus: toggleNakesStatus,
    resetNakesPin: resetNakesPin,
    updatePin: updatePin,
    updateBumilHpht: updateBumilHpht,
    getHealthLogs: getHealthLogs,
    getPsychLogs: getPsychLogs,
    getHusbandNotes: getHusbandNotes,
    getNakesFeedback: getNakesFeedback,
    getAncVisits: getAncVisits,
    getKickSessions: getKickSessions,
    getHydrationLogs: getHydrationLogs,
    getScreenings: getScreenings,
    getReminders: getReminders,
    isReminderTakenOn: isReminderTakenOn,
    getAdherenceStats: getAdherenceStats,
    getPatientPriority: getPatientPriority,
    addHealthLog: addHealthLog,
    addPsychLog: addPsychLog,
    addHusbandNote: addHusbandNote,
    addNakesFeedback: addNakesFeedback,
    saveAncVisit: saveAncVisit,
    addKickSession: addKickSession,
    saveHydrationRest: saveHydrationRest,
    addScreeningResult: addScreeningResult,
    toggleReminderCheck: toggleReminderCheck,
    addReminder: addReminder,
    deleteReminder: deleteReminder,
    getVideos: getVideos,
    addVideo: addVideo,
    updateVideo: updateVideo,
    deleteVideo: deleteVideo,
    saveQuizResult: saveQuizResult,
    getQuizResultsForBumil: getQuizResultsForBumil,
    getChatHistory: getChatHistory,
    appendChatMessages: appendChatMessages,
    clearChatHistory: clearChatHistory,
    resetSimulationData: resetSimulationData,
    getSystemSummary: getSystemSummary
  };
})(window);
