/* ==========================================================================
   HiBumil — Asisten Chatbot (Clean Mobile & Laptop Layout)
   ========================================================================== */
(function (global) {
  var QUICK_REPLIES = [
    'Tanda Bahaya',
    'Mual & Sembelit',
    'Jadwal ANC 10T',
    'Cara Minum TTD',
    'Stres & Baby Blues',
    'Berat Janin',
    'Hotline Puskesmas'
  ];

  function buildBotReply(inputText, bumil) {
    var q = (inputText || '').toLowerCase();
    var store = global.HiBumilStore;
    var hl = global.HiBumilSeed.HOTLINE;
    var weeks = bumil ? store.calculateGestationalWeeks(bumil.hpht) : null;
    var hpl = bumil ? store.calculateHpl(bumil.hpht) : null;

    if (/(darah|perdarahan|pendarahan|bahaya|ketuban|pecah|kejang|pandangan kabur|sakit kepala hebat|bengkak mendadak|demam tinggi|gerak.*berkurang|tidak gerak|muntah terus|sesak|nyeri hebat|hotline|puskesmas|darurat|nomor|telp|wa)/.test(q)) {
      return {
        showHotline: true,
        text: 'Jika muncul perdarahan, sakit kepala hebat/pandangan kabur, bengkak mendadak, demam tinggi (>38°C), keluar air ketuban, nyeri perut hebat, muntah terus-menerus, atau gerak janin berkurang drastis, segera hubungi ' + hl.name + ' (' + hl.phoneDisplay + ') atau datang ke fasilitas kesehatan terdekat.'
      };
    }

    if (/(mual|muntah|nafsu makan|sembelit|bab|ulu hati|begah|kram|maag|asam lambung|punggung)/.test(q)) {
      return {
        showHotline: false,
        text:
          'Mual/muntah ringan: makan porsi kecil tiap 2–3 jam, hindari makanan pedas/berlemak, minum air hangat.\n' +
          'Ulu hati panas: beri jeda 2 jam sebelum berbaring.\n' +
          'Sembelit: perbanyak air putih (8–10 gelas/hari) dan serat.\n' +
          'Kram ringan/nyeri punggung: istirahat cukup dan tidur miring ke kiri.\n\n' +
          'Catat di menu Tracker. Bila memburuk, hubungi ' + hl.name + ' (' + hl.phoneDisplay + ').'
      };
    }

    if (/(anc|10t|k1|k2|k3|k4|k5|k6|jadwal|periksa|kunjungan|lila|tfu|djj|imunisasi|hb)/.test(q) && !/cara minum/.test(q)) {
      var nextAnc = bumil ? store.getNextAncVisit(bumil.id) : null;
      return {
        showHotline: false,
        text:
          'Standar kunjungan ANC minimal 6x (K1–K6): 1x Trimester 1, 2x Trimester 2, dan 3x Trimester 3.\n' +
          'Komponen 10T: TB/BB, Tekanan Darah, LILA (≥23,5 cm), TFU, DJJ (120–160 x/mnt), Imunisasi TT, TTD, Tes Lab Hb (≥11 g/dL), Tata Laksana, dan Konseling.' +
          (nextAnc ? '\n\nJadwal berikutnya: ' + nextAnc.visitCode + ' (' + nextAnc.date + ').' : '')
      };
    }

    if (/(ttd|tambah darah|obat|vitamin|asam folat|kalsium|anemia|zat besi|cara minum|pusing)/.test(q)) {
      return {
        showHotline: false,
        text:
          'Minum minimal 90 tablet TTD selama kehamilan (1x sehari).\n' +
          'Konsumsi dengan air putih atau sumber Vitamin C. Hindari teh, kopi, dan susu bersamaan dengan TTD.\n' +
          'Beri jarak minimal 2 jam dari suplemen kalsium. Bila mual, minum setelah makan malam.'
      };
    }

    if (/(stres|stress|cemas|sedih|menangis|lelah|baby blues|depresi|psikologi|mood|emosi|suami|dukungan|tidur)/.test(q)) {
      return {
        showHotline: false,
        text:
          'Isi Cek-in Suasana Hati di menu Psikologi agar suami dan tenaga kesehatan tahu saat Ibu butuh dukungan. Lakukan skrining stres setiap 2 minggu.\n' +
          'Baby blues umumnya membaik dalam ~2 minggu. Bila kesedihan/kecemasan menetap >2 minggu atau makin berat, segera konsultasi ke tenaga kesehatan.'
      };
    }

    if (/(janin|berat|bayi|hpl|usia|minggu|trimester|usg|gerak)/.test(q)) {
      var ref = weeks ? global.HiBumilSeed.getFetalWeightRef(weeks) : global.HiBumilSeed.getFetalWeightRef(20);
      return {
        showHotline: false,
        text:
          (weeks ? 'Usia kehamilan saat ini: ' + weeks + ' minggu (' + store.getTrimester(weeks) + '), HPL ' + hpl + '.\n' : '') +
          'Kisaran berat janin normal minggu ' + ref.week + ': ' + ref.min + '–' + ref.max + ' gram.'
      };
    }

    if (/(senam|olahraga|gerak|aktivitas|jalan|peregangan)/.test(q)) {
      return {
        showHotline: false,
        text:
          'Panduan gerakan ringan tersedia di Video 2 (Senam Ibu Hamil) pada menu Edukasi. Hentikan latihan segera bila muncul perdarahan, nyeri hebat, pusing berat, atau sesak.'
      };
    }

    return {
      showHotline: false,
      text: 'Saya dapat membantu info seputar tanda bahaya, keluhan fisik, jadwal ANC 10T, cara minum TTD, berat janin, stres/baby blues, dan senam ibu hamil. Pilih topik cepat di bawah.'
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

    if (!logs.length) {
      var weeks = bumil ? store.calculateGestationalWeeks(bumil.hpht) : null;
      var greet = user.role === 'bumil'
        ? ('Halo ' + user.name + (weeks ? ' (usia hamil ' + weeks + ' mgg)' : '') + '. Ada yang bisa dibantu seputar kehamilan hari ini?')
        : ('Halo ' + user.name + (bumil ? '. Memantau data ' + bumil.name + ' (' + weeks + ' mgg).' : '.') + ' Ada yang ingin ditanyakan?');
      store.addChatMessage(user.id, 'bot', greet, { showHotline: false });
      return;
    }

    var msgsHtml = logs.map(function (m) {
      return (
        '<div class="chat-row ' + (m.sender === 'user' ? 'user' : 'bot') + '">' +
        '  <div class="chat-bubble">' + esc(m.text) + '</div>' +
        (m.showHotline ? '<div style="margin-top:8px;width:100%;max-width:420px;">' + ui.renderHotlineCard({ urgent: true, title: 'Hotline Darurat' }) + '</div>' : '') +
        '  <div class="chat-time">' + esc(m.time || '') + '</div>' +
        '</div>'
      );
    }).join('');

    var chipsHtml = QUICK_REPLIES.map(function (label) {
      return '<button type="button" class="chat-chip" data-chat-quick="' + esc(label) + '">' + esc(label) + '</button>';
    }).join('');

    container.innerHTML =
      '<div class="chat-shell">' +
      '  <div class="chat-header">' +
      '    <div>' +
      '      <div style="font-weight:700;font-size:14.5px;">Asisten HiBumil</div>' +
      '      <div style="font-size:11.5px;color:var(--text-muted);">Bukan pengganti pemeriksaan medis langsung</div>' +
      '    </div>' +
      '    <button type="button" id="chat-clear-btn" class="btn btn-outline btn-sm">Bersihkan</button>' +
      '  </div>' +
      '  <div class="chat-messages" id="chat-scroll-box">' + msgsHtml + '</div>' +
      '  <div class="chat-quick-replies">' + chipsHtml + '</div>' +
      '  <form class="chat-input-bar" id="chat-form">' +
      '    <input type="text" id="chat-input" class="form-control" placeholder="Tulis pertanyaan..." autocomplete="off" required />' +
      '    <button type="submit" class="btn btn-primary btn-sm">Kirim</button>' +
      '  </form>' +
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
      btn.addEventListener('click', function () { sendUserText(btn.getAttribute('data-chat-quick')); });
    });

    var clearBtn = document.getElementById('chat-clear-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        store.clearChatLogs(user.id);
        ui.showToast('Chat dibersihkan.');
      });
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.chatbot = { render: render };
})(window);
