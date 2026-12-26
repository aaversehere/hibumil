/* ==========================================================================
   HiBumil — Chatbot Asisten Kehamilan Lokal Cerdas
   • Sadar konteks usia kehamilan & HPL pengguna
   • Quick-reply chips untuk pertanyaan umum ibu hamil & suami
   • Otomatis mendeteksi tanda bahaya & menampilkan Hotline UPTD Puskesmas
     KarangSetra (0859-5603-9062)
   ========================================================================== */
(function (global) {
  var QUICK_REPLIES = [
    'Tanda Bahaya Kehamilan',
    'Keluhan Mual & Sembelit',
    'Jadwal ANC 10T',
    'Cara Minum TTD',
    'Stres & Baby Blues',
    'Berat Janin Normal',
    'Hotline Puskesmas KarangSetra'
  ];

  function buildBotReply(inputText, bumil) {
    var q = (inputText || '').toLowerCase();
    var store = global.HiBumilStore;
    var hl = global.HiBumilSeed.HOTLINE;
    var weeks = bumil ? store.calculateGestationalWeeks(bumil.hpht) : null;
    var hpl = bumil ? store.calculateHpl(bumil.hpht) : null;

    // 1. Danger signs detection (priority highest)
    if (/(darah|perdarahan|pendarahan|bahaya|ketuban|pecah|kejang|pandangan kabur|sakit kepala hebat|bengkak mendadak|demam tinggi|gerak.*berkurang|tidak gerak|muntah terus|sesak|nyeri hebat|hotline|puskesmas|darurat|nomor|telp|wa)/.test(q)) {
      return {
        showHotline: true,
        text:
          '⚠ PERHATIAN TANDA BAHAYA KEHAMILAN:\n' +
          'Jika Ibu mengalami perdarahan, sakit kepala hebat/pandangan kabur, bengkak mendadak di wajah/tangan, demam tinggi (>38°C), keluar air ketuban sebelum waktunya, nyeri perut hebat, muntah terus-menerus, atau gerak janin berkurang drastis:\n\n' +
          'Segera hubungi ' + hl.name + ' di ' + hl.phoneDisplay + ' atau datang langsung ke IGD/Puskesmas terdekat. Jangan menunda pemeriksaan.'
      };
    }

    // 2. Nausea, heartburn, constipation, mild cramps
    if (/(mual|muntah|nafsu makan|sembelit|bab|ulu hati|begah|kram|maag|asam lambung|punggung)/.test(q)) {
      return {
        showHotline: false,
        text:
          'Untuk keluhan fisik umum kehamilan:\n' +
          '• Mual & muntah ringan: makan porsi kecil tapi sering (setiap 2–3 jam), hindari makanan berlemak/pedas/berbau tajam, coba air jahe hangat.\n' +
          '• Ulu hati panas/begah: jangan langsung berbaring setelah makan (beri jeda 2 jam) dan tinggikan bantal saat tidur.\n' +
          '• Sembelit: perbanyak air putih (8–10 gelas/hari), sayur, buah berserat, serta jalan ringan.\n' +
          '• Kram ringan/nyeri punggung: istirahat cukup, kompres hangat, dan tidur miring ke kiri.\n\n' +
          'Catat keluhan di menu Tracker. Bila keluhan makin berat atau muncul tanda bahaya, segera hubungi ' + hl.name + ' (' + hl.phoneDisplay + ').'
      };
    }

    // 3. ANC 10T
    if (/(anc|10t|k1|k2|k3|k4|k5|k6|jadwal|periksa|kunjungan|lila|tfu|djj|ttd|imunisasi|hb)/.test(q) && !/cara minum/.test(q)) {
      var nextAnc = bumil ? store.getNextAncVisit(bumil.id) : null;
      return {
        showHotline: false,
        text:
          'Pemeriksaan ANC Terpadu menganjurkan minimal 6 kali kunjungan (K1–K6):\n' +
          '• Trimester 1: K1 (1x)\n' +
          '• Trimester 2: K2–K3 (2x)\n' +
          '• Trimester 3: K4–K6 (3x)\n\n' +
          'Standar 10T meliputi: T1 (TB & BB), T2 (Tekanan Darah), T3 (LILA, normal ≥23,5 cm), T4 (TFU), T5 (DJJ 120–160 x/mnt), T6 (Imunisasi TT), T7 (TTD), T8 (Tes Lab Hb ≥11 g/dL), T9 (Tata Laksana), T10 (Konseling).' +
          (nextAnc ? '\n\n📅 Jadwal ANC berikutnya untuk Ibu: ' + nextAnc.visitCode + ' pada ' + nextAnc.date + '.' : '')
      };
    }

    // 4. TTD / Obat / Anemia
    if (/(ttd|tambah darah|obat|vitamin|asam folat|kalsium|anemia|zat besi|cara minum|pusing)/.test(q)) {
      return {
        showHotline: false,
        text:
          'Panduan Konsumsi Obat & Tablet Tambah Darah (TTD):\n' +
          '• Minum minimal 90 tablet TTD selama kehamilan (1x sehari).\n' +
          '• Paling baik diminum dengan air putih atau sumber Vitamin C (seperti jus jeruk) agar penyerapan zat besi maksimal.\n' +
          '• HINDARI minum bersamaan dengan teh, kopi, atau susu.\n' +
          '• Jika terasa mual, minumlah malam hari sebelum tidur setelah makan.\n' +
          '• Beri jarak minimal 2 jam antara Kalsium dan TTD.\n\n' +
          'Gunakan menu Reminder agar tidak terlewat minum obat setiap hari.'
      };
    }

    // 5. Psychology, stress, baby blues
    if (/(stres|stress|cemas|sedih|menangis|lelah|baby blues|depresi|psikologi|mood|emosi|suami|dukungan|tidur)/.test(q)) {
      return {
        showHotline: false,
        text:
          'Kesehatan emosional Ibu sangat penting selama hamil hingga pascapersalinan:\n' +
          '• Lakukan Cek-in Suasana Hati di menu Psikologi agar suami/keluarga tahu saat Ibu butuh dukungan.\n' +
          '• Isi Skrining Stres Kehamilan setiap 2 minggu sekali.\n' +
          '• Coba teknik napas dalam 4-4-6 dan tonton Video 1 "Ibu Juga Butuh Dipeluk" di menu Edukasi.\n' +
          '• Baby blues umumnya membaik dalam ~2 minggu. Bila kesedihan atau kecemasan menetap >2 minggu atau makin berat, segera konsultasi ke tenaga kesehatan.'
      };
    }

    // 6. Fetal weight & growth
    if (/(janin|berat|bayi|hpl|usia|minggu|trimester|usg|gerak)/.test(q)) {
      var ref = weeks ? global.HiBumilSeed.getFetalWeightRef(weeks) : global.HiBumilSeed.getFetalWeightRef(20);
      return {
        showHotline: false,
        text:
          (weeks
            ? 'Saat ini usia kehamilan ' + (bumil.name || 'Ibu') + ' sekitar ' + weeks + ' minggu (' + store.getTrimester(weeks) + '), perkiraan HPL: ' + hpl + '.\n\n'
            : '') +
          'Estimasi berat janin normal pada minggu ke-' + ref.week + ' adalah sekitar ' + ref.min + '–' + ref.max + ' gram (rata-rata ~' + ref.typical + ' g).\n' +
          'Catatan: ' + ref.note + '\n\n' +
          'Ibu dapat menyimpan berat janin dari USG/pemeriksaan di menu Janin untuk melihat grafik pertumbuhannya.'
      };
    }

    // 7. Senam / Exercise
    if (/(senam|olahraga|gerak|aktivitas|jalan|peregangan)/.test(q)) {
      return {
        showHotline: false,
        text:
          'Aktivitas fisik ringan sangat baik selama kehamilan bila diizinkan nakes:\n' +
          '• Tonton Video 2 "Senam Ibu Hamil" di menu Edukasi.\n' +
          '• Mulai dengan pemanasan bahu & napas perlahan, jangan memantul atau memaksakan gerakan.\n' +
          '• Akhiri dengan pendinginan & cukup minum air.\n' +
          '• Segera hentikan jika muncul perdarahan, nyeri hebat, pusing berat, atau sesak.'
      };
    }

    // 8. Default helpful fallback
    return {
      showHotline: false,
      text:
        'Terima kasih atas pertanyaannya! Saat ini saya bisa membantu seputar:\n' +
        '• Tanda bahaya kehamilan & Hotline ' + hl.name + '\n' +
        '• Keluhan fisik (mual, sembelit, begah, kram)\n' +
        '• Jadwal & standar pemeriksaan ANC 10T\n' +
        '• Perkiraan berat janin & HPL\n' +
        '• Cara minum TTD / obat & pengingatnya\n' +
        '• Stres kehamilan, baby blues & dukungan suami\n' +
        '• Senam ibu hamil ringan\n\n' +
        'Silakan ketik pertanyaan atau pilih tombol topik cepat di bawah ini. Untuk diagnosis medis pasti, selalu konsultasikan ke tenaga kesehatan ya.'
    };
  }

  function render(container) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;
    var user = store.getCurrentUser();
    if (!user) return;

    var bumilId = store.getEffectiveBumilId();
    var bumil = bumilId ? store.getUserById(bumilId) : null;
    var logs = store.getChatLogs(user.id);

    // Seed friendly welcome message on first view
    if (!logs.length) {
      var weeks = bumil ? store.calculateGestationalWeeks(bumil.hpht) : null;
      var greet =
        'Halo ' + user.name + '! Saya asisten Chatbot HiBumil.\n' +
        (weeks ? 'Saya melihat usia kehamilan yang terhubung saat ini sekitar ' + weeks + ' minggu. ' : '') +
        'Tanyakan apa saja seputar keluhan kehamilan, jadwal ANC 10T, obat/TTD, berat janin, stres/baby blues, atau tanda bahaya.';
      store.addChatMessage(user.id, 'bot', greet, { showHotline: false });
      return;
    }

    var msgsHtml = logs.map(function (m) {
      return (
        '<div class="chat-row ' + (m.sender === 'user' ? 'user' : 'bot') + '">' +
        '  <div class="chat-bubble">' + esc(m.text) + '</div>' +
        (m.showHotline
          ? '<div style="margin-top:8px;width:100%;max-width:460px;">' + ui.renderHotlineCard({ urgent: true, title: 'Hubungi UPTD Puskesmas KarangSetra', desc: 'Nomor layanan darurat & konsultasi cepat:' }) + '</div>'
          : '') +
        '  <div class="chat-time">' + (m.sender === 'user' ? 'Anda' : 'Chatbot HiBumil') + ' &bull; ' + esc(m.time || '') + '</div>' +
        '</div>'
      );
    }).join('');

    var chipsHtml = QUICK_REPLIES.map(function (label) {
      return '<button type="button" class="chat-chip" data-chat-quick="' + esc(label) + '">' + esc(label) + '</button>';
    }).join('');

    container.innerHTML =
      '<div class="stack-md">' +
      '  <div class="chat-shell">' +
      '    <div class="chat-header">' +
      '      <div style="display:flex;align-items:center;gap:10px;">' +
      '        <div class="brand-logo" style="width:36px;height:36px;font-size:13px;">AI</div>' +
      '        <div>' +
      '          <div style="font-weight:800;font-size:15px;">Chatbot HiBumil</div>' +
      '          <div style="font-size:11.5px;color:var(--text-secondary);">Info cepat kehamilan &bull; Terhubung Hotline ' + esc(global.HiBumilSeed.HOTLINE.name) + '</div>' +
      '        </div>' +
      '      </div>' +
      '      <button type="button" id="chat-clear-btn" class="btn btn-outline btn-sm">Bersihkan Chat</button>' +
      '    </div>' +
      '    <div class="chat-messages" id="chat-scroll-box">' + msgsHtml + '</div>' +
      '    <div class="chat-quick-replies">' + chipsHtml + '</div>' +
      '    <form class="chat-input-bar" id="chat-form">' +
      '      <input type="text" id="chat-input" class="form-control" placeholder="Ketik pertanyaan seputar kehamilan..." autocomplete="off" required />' +
      '      <button type="submit" class="btn btn-primary">Kirim</button>' +
      '    </form>' +
      '  </div>' +
      '  <div style="font-size:12px;color:var(--text-muted);text-align:center;">Chatbot ini memberikan informasi edukasi awal dan bukan pengganti pemeriksaan langsung oleh tenaga kesehatan.</div>' +
      '</div>';

    var scrollBox = document.getElementById('chat-scroll-box');
    if (scrollBox) scrollBox.scrollTop = scrollBox.scrollHeight;

    function sendUserText(rawText) {
      var text = (rawText || '').trim();
      if (!text) return;
      store.addChatMessage(user.id, 'user', text);
      var reply = buildBotReply(text, bumil);
      store.addChatMessage(user.id, 'bot', reply.text, { showHotline: reply.showHotline });
    }

    var form = document.getElementById('chat-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = document.getElementById('chat-input');
        sendUserText(input ? input.value : '');
      });
    }

    container.querySelectorAll('[data-chat-quick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        sendUserText(btn.getAttribute('data-chat-quick'));
      });
    });

    var clearBtn = document.getElementById('chat-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        store.clearChatLogs(user.id);
        ui.showToast('Riwayat chat dibersihkan.');
      });
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.chatbot = { render: render };
})(window);
