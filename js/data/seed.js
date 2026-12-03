/* ==========================================================================
   BUMILUV — Simulation Seed Data (Strict Privacy: Initials & Unique IDs Only)
   ========================================================================== */
(function (global) {
  function isoDateOffset(daysOffset) {
    var d = new Date();
    d.setDate(d.getDate() + daysOffset);
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function isoTimestampOffset(daysOffset, hour) {
    var d = new Date();
    d.setDate(d.getDate() + daysOffset);
    d.setHours(hour || 9, 15, 0, 0);
    return d.toISOString();
  }

  var ANC_10T_ITEMS = [
    { key: 'bb_tb', label: 'Penimbangan BB & Pengukuran TB' },
    { key: 'td', label: 'Pengukuran Tekanan Darah' },
    { key: 'lila', label: 'Pengukuran Lingkar Lengan Atas (LILA)' },
    { key: 'tfu', label: 'Pengukuran Tinggi Fundus Uteri (TFU)' },
    { key: 'presentasi_djj', label: 'Penentuan Presentasi Janin & DJJ' },
    { key: 'tt', label: 'Skrining Status & Imunisasi TT' },
    { key: 'ttd', label: 'Pemberian Tablet Tambah Darah (TTD)' },
    { key: 'lab', label: 'Tes Laboratorium Rutin (Hb, Gol. Darah, Urin)' },
    { key: 'tatalaksana', label: 'Tindak Lanjut Edukatif / Rujukan Terencana' },
    { key: 'konseling', label: 'Temu Wicara / Konseling Ibu & Pasangan' }
  ];

  var ARTICLES = [
    {
      id: 'art-1',
      category: 'Trimester 1',
      title: 'Mengelola Mual Muntah Ringan & Adaptasi Awal Kehamilan',
      summary: 'Strategi makan porsi kecil namun sering serta pemenuhan cairan pada minggu 1–12.',
      readTime: '3 menit',
      points: [
        'Konsumsi makanan porsi kecil setiap 2–3 jam (biskuit tawar atau roti panggang sebelum bangun tidur).',
        'Hindari makanan berlemak tinggi, terlalu pedas, atau beraroma menyengat.',
        'Minum air putih sedikit demi sedikit secara berkala; air jahe hangat dapat membantu rasa nyaman.',
        'Jika mual muntah berlangsung terus-menerus hingga sulit makan/minum, segera konsultasikan ke Bidan atau Dokter.'
      ]
    },
    {
      id: 'art-2',
      category: 'Trimester 2',
      title: 'Nutrisi Penunjang Pertumbuhan Janin & Pencegahan Kurang Darah',
      summary: 'Kebutuhan zat besi, asam folat, kalsium, dan protein seimbang pada usia kehamilan 13–27 minggu.',
      readTime: '4 menit',
      points: [
        'Konsumsi makanan kaya zat besi (daging tanpa lemak, hati matang, bayam, kacang-kacangan) dan Vitamin C untuk membantu penyerapan.',
        'Minum Tablet Tambah Darah (TTD) sesuai anjuran Nakes, hindari minum bersamaan dengan teh, kopi, atau susu.',
        'Penuhi kebutuhan kalsium (susu ibu hamil, ikan teri/salmon matang, tahu/tempe) untuk tulang ibu dan janin.',
        'Pantau kenaikan berat badan secara bertahap bersama tenaga kesehatan saat kunjungan ANC.'
      ]
    },
    {
      id: 'art-3',
      category: 'Trimester 3',
      title: 'Persiapan Persalinan, Pemantauan Gerak Janin & Posisi Istirahat',
      summary: 'Hal penting pada minggu 28–40 untuk kenyamanan ibu dan kesiapan keluarga.',
      readTime: '4 menit',
      points: [
        'Biasakan tidur miring ke kiri untuk membantu aliran darah menuju plasenta lebih optimal.',
        'Lakukan pemantauan gerak janin harian (target umum minimal 10 gerakan dalam 2 jam saat sesi hitung fokus).',
        'Siapkan tas persalinan, buku KIA, dan rencana transportasi bersama suami sejak minggu ke-34.',
        'Lakukan latihan pernapasan relaksasi untuk menjaga ketenangan menjelang persalinan.'
      ]
    },
    {
      id: 'art-4',
      category: 'Tanda Bahaya Kehamilan',
      title: 'Kenali Tanda Bahaya Kehamilan yang Memerlukan Evaluasi Nakes Segera',
      summary: 'Panduan kewaspadaan dini non-diagnostik bagi Ibu Hamil dan Suami.',
      readTime: '3 menit',
      points: [
        'Perdarahan dari jalan lahir pada usia kehamilan berapa pun.',
        'Sakit kepala hebat yang menetap, pandangan kabur, atau bengkak mendadak pada wajah dan tangan.',
        'Demam tinggi, nyeri perut hebat, atau keluar cairan ketuban sebelum waktunya.',
        'Gerakan janin terasa berkurang drastis atau tidak terasa sama sekali setelah usia 20 minggu.'
      ]
    },
    {
      id: 'art-5',
      category: 'Kesehatan Mental Ibu',
      title: 'Menjaga Keseimbangan Emosi & Mengelola Kecemasan Selama Hamil',
      summary: 'Perubahan hormon dan fisik memengaruhi emosi; dukungan hangat membantu kesejahteraan ibu.',
      readTime: '4 menit',
      points: [
        'Fluktuasi emosi, sensitif, atau rasa lelah batin adalah hal yang dapat terjadi selama kehamilan dan layak diperhatikan.',
        'Lakukan teknik napas dalam 4-4-6 saat merasa cemas, kurangi paparan berita yang memicu khawatir berlebihan.',
        'Komunikasikan perasaan kepada pasangan tanpa rasa bersalah dan catat suasana hati setiap hari.',
        'Apabila rasa sedih, cemas, atau sulit tidur berlangsung terus >2 minggu, diskusikan dengan Bidan/Dokter/Psikolog.'
      ]
    },
    {
      id: 'art-6',
      category: 'Peran Suami Siaga',
      title: 'Panduan Praktis Suami Siaga: Mendukung Fisik & Psikologis Istri',
      summary: 'Langkah nyata pasangan dalam mendampingi ANC, kepatuhan vitamin, dan ketenangan emosional.',
      readTime: '3 menit',
      points: [
        'Dengarkan keluhan istri dengan empati tanpa menghakimi atau meremehkan rasa lelahnya.',
        'Bantu mengingatkan jadwal minum TTD/vitamin malam hari dan siapkan segelas air putih.',
        'Dampingi istri saat kunjungan ANC Terpadu dan catat pesan penting dari tenaga kesehatan.',
        'Ambil alih sebagian pekerjaan rumah fisik agar ibu hamil cukup waktu istirahat.'
      ]
    }
  ];

  var VIDEOS = [
    {
      id: 'vid-1',
      title: 'Senam Ibu Hamil Ringan & Pernapasan Relaksasi',
      category: 'Trimester 2 & 3',
      duration: '08:20',
      description: 'Panduan peregangan lembut dan teknik pernapasan untuk meredakan pegal punggung serta membantu relaksasi emosi.',
      url: 'https://www.youtube.com/watch?v=B_1nD8X9xY0',
      addedBy: 'Bd. R.K.',
      createdAt: isoDateOffset(-10)
    },
    {
      id: 'vid-2',
      title: 'Mengenal 10T dalam Pemeriksaan ANC Terpadu',
      category: 'Trimester 1',
      duration: '05:45',
      description: 'Penjelasan ringkas mengenai 10 komponen pemeriksaan kehamilan terpadu agar ibu dan suami siap sebelum ke fasilitas kesehatan.',
      url: 'https://www.youtube.com/watch?v=2g811Eo7K8U',
      addedBy: 'Bd. R.K.',
      createdAt: isoDateOffset(-7)
    },
    {
      id: 'vid-3',
      title: 'Peran Suami Siaga Mendukung Kesehatan Mental Ibu Hamil',
      category: 'Kesehatan Mental & Suami Siaga',
      duration: '06:15',
      description: 'Tips komunikasi empatik dan dukungan harian pasangan untuk menjaga suasana hati ibu tetap tenang.',
      url: 'sim://suami-siaga-mental-care',
      addedBy: 'Dr. M.H.',
      createdAt: isoDateOffset(-4)
    }
  ];

  var QUIZ_QUESTIONS = [
    {
      id: 'q-1',
      topic: 'ANC Terpadu',
      question: 'Berapa kali jumlah kunjungan pemeriksaan kehamilan (ANC) minimal yang dianjurkan selama kehamilan normal (K1–K6)?',
      options: ['Minimal 2 kali', 'Minimal 4 kali', 'Minimal 6 kali (K1–K6)', 'Hanya saat menjelang lahiran'],
      correctIndex: 2,
      explanation: 'Standar ANC terbaru menganjurkan minimal 6 kali kunjungan (K1–K6): 1x di Trimester 1, 2x di Trimester 2, dan 3x di Trimester 3.'
    },
    {
      id: 'q-2',
      topic: 'Suplemen & Vitamin',
      question: 'Minuman apa yang sebaiknya DIHINDARI bersamaan dengan Tablet Tambah Darah (TTD) karena dapat menghambat penyerapan zat besi?',
      options: ['Air putih', 'Jus jeruk tanpa gula', 'Teh atau kopi', 'Air mineral hangat'],
      correctIndex: 2,
      explanation: 'Kandungan tanin/kafein pada teh dan kopi dapat menghambat penyerapan zat besi. Sebaiknya TTD diminum dengan air putih atau sumber Vitamin C.'
    },
    {
      id: 'q-3',
      topic: 'Tanda Bahaya',
      question: 'Manakah kondisi berikut yang termasuk tanda kewaspadaan kehamilan sehingga ibu disarankan segera menghubungi Nakes?',
      options: [
        'Nafsu makan meningkat ringan di trimester 2',
        'Sakit kepala hebat disertai pandangan kabur atau bengkak wajah mendadak',
        'Gerakan janin aktif terasa di malam hari',
        'Frekuensi buang air kecil sedikit meningkat'
      ],
      correctIndex: 1,
      explanation: 'Sakit kepala hebat, gangguan penglihatan, dan pembengkakan mendadak merupakan tanda bahaya yang wajib segera dievaluasi oleh tenaga kesehatan.'
    },
    {
      id: 'q-4',
      topic: 'Tracker Janin',
      question: 'Pada usia kehamilan trimester 3, berapa patokan umum gerakan janin saat dilakukan pemantauan aktif (Kick Counter)?',
      options: [
        'Minimal 10 gerakan dalam waktu maksimal 2 jam',
        'Minimal 1 gerakan dalam 12 jam',
        'Gerakan hanya perlu dicek seminggu sekali',
        'Maksimal 3 gerakan per hari'
      ],
      correctIndex: 0,
      explanation: 'Patokan edukatif yang umum digunakan adalah minimal 10 kali gerakan janin dalam kurun waktu 2 jam saat ibu dalam posisi tenang/miring kiri.'
    },
    {
      id: 'q-5',
      topic: 'Kesehatan Mental',
      question: 'Apa langkah awal yang tepat ketika ibu hamil merasa cemas berlebihan atau suasana hati menurun selama beberapa hari?',
      options: [
        'Memendam perasaan sendiri agar tidak merepotkan pasangan',
        'Mendiagnosis diri sendiri dari internet tanpa konsultasi',
        'Mencatat kondisi psikologis, bercerita pada pasangan, dan berkonsultasi dengan Nakes bila berlanjut',
        'Menghentikan minum vitamin kehamilan'
      ],
      correctIndex: 2,
      explanation: 'Keterbukaan dengan pasangan dan pemantauan bersama tenaga kesehatan membantu ibu mendapat dukungan emosional dan edukasi yang aman.'
    },
    {
      id: 'q-6',
      topic: 'Peran Suami Siaga',
      question: 'Bentuk dukungan konkret Suami Siaga yang paling membantu kestabilan fisik dan psikologis istri adalah:',
      options: [
        'Menyerahkan seluruh pemantauan kepada istri karena dianggap urusan ibu',
        'Memantau reminder TTD, mendampingi ANC, mendengarkan keluhan, dan membantu tugas fisik rumah',
        'Melarang istri beraktivitas ringan sama sekali tanpa alasan medis',
        'Membandingkan kehamilan istri dengan kehamilan orang lain'
      ],
      correctIndex: 1,
      explanation: 'Keterlibatan aktif suami dalam dukungan emosional, pengingat suplemen, dan pendampingan ANC berdampak positif pada kesejahteraan ibu.'
    },
    {
      id: 'q-7',
      topic: 'Privasi & Simulasi',
      question: 'Dalam aplikasi simulasi BUMILUV, mengapa identitas ibu hamil dan pasangan hanya menggunakan Inisial & Kode Unik?',
      options: [
        'Untuk melindungi privasi data pribadi tanpa menyimpan nama asli pasien',
        'Agar lebih sulit dicari oleh tenaga kesehatan',
        'Karena aplikasi tidak mendukung huruf panjang',
        'Hanya untuk keperluan hiasan tampilan'
      ],
      correctIndex: 0,
      explanation: 'Prinsip minimisasi data menjaga kerahasiaan identitas pasien dalam simulasi edukatif dengan cukup memakai inisial dan kode pairing.'
    },
    {
      id: 'q-8',
      topic: 'Istirahat & Posisi',
      question: 'Posisi tidur yang dianjurkan pada kehamilan trimester 2 dan 3 untuk membantu aliran darah ke janin adalah:',
      options: [
        'Telentang lurus sepanjang malam',
        'Miring ke kiri dengan bantal penyangga di antara lutut',
        'Tengkurap dengan bantal keras',
        'Duduk tegak terus-menerus'
      ],
      correctIndex: 1,
      explanation: 'Posisi miring ke kiri mengurangi tekanan rahim pada pembuluh darah besar sehingga aliran darah dan oksigen ke plasenta lebih baik.'
    }
  ];

  function createInitialSeedData() {
    var hpht1 = isoDateOffset(-26 * 7); // ~26 weeks pregnant
    var hpht2 = isoDateOffset(-31 * 7); // ~31 weeks pregnant

    return {
      meta: {
        version: '1.0.0',
        lastUpdated: new Date().toISOString()
      },
      users: [
        {
          id: 'ADM-001',
          role: 'admin',
          initial: 'Adm. S.P.',
          pin: '1234',
          active: true,
          specialty: 'Pemilik & Pengelola Sistem',
          createdAt: isoDateOffset(-30)
        },
        {
          id: 'NKS-001',
          role: 'nakes',
          initial: 'Bd. R.K.',
          pin: '1234',
          active: true,
          specialty: 'Bidan Koordinator KIA',
          createdBy: 'ADM-001',
          createdAt: isoDateOffset(-25)
        },
        {
          id: 'NKS-002',
          role: 'nakes',
          initial: 'Dr. M.H.',
          pin: '1234',
          active: true,
          specialty: 'Dokter Umum Layanan Primer',
          createdBy: 'ADM-001',
          createdAt: isoDateOffset(-20)
        },
        {
          id: 'BML-2026-01',
          role: 'bumil',
          initial: 'Ny. A.S.',
          pin: '1234',
          active: true,
          pairingCode: 'KEL-AS26',
          assignedNakesId: 'NKS-001',
          hpht: hpht1,
          gestationalWeeksOverride: 26,
          heightCm: 158,
          createdAt: isoDateOffset(-20)
        },
        {
          id: 'SMI-2026-01',
          role: 'suami',
          initial: 'Tn. B.R.',
          pin: '1234',
          active: true,
          linkedPairingCode: 'KEL-AS26',
          linkedBumilId: 'BML-2026-01',
          createdAt: isoDateOffset(-19)
        },
        {
          id: 'BML-2026-02',
          role: 'bumil',
          initial: 'Ny. D.P.',
          pin: '1234',
          active: true,
          pairingCode: 'KEL-DP31',
          assignedNakesId: 'NKS-001',
          hpht: hpht2,
          gestationalWeeksOverride: 31,
          heightCm: 155,
          createdAt: isoDateOffset(-15)
        }
      ],
      healthLogs: [
        {
          id: 'hl-1',
          bumilId: 'BML-2026-01',
          date: isoDateOffset(-14),
          createdAt: isoTimestampOffset(-14, 9),
          source: 'ANC Nakes',
          gestationalWeeks: 24,
          weightKg: 58.2,
          bpSys: 112,
          bpDia: 72,
          tfuCm: 23,
          djjBpm: 144,
          lilaCm: 25.5,
          hb: 11.8,
          complaints: ['Cepat Lelah'],
          severity: 'Ringan',
          feelingNote: 'Semangat setelah melihat hasil USG janin aktif.'
        },
        {
          id: 'hl-2',
          bumilId: 'BML-2026-01',
          date: isoDateOffset(-7),
          createdAt: isoTimestampOffset(-7, 10),
          source: 'Input Mandiri Bumil',
          gestationalWeeks: 25,
          weightKg: 58.9,
          bpSys: 115,
          bpDia: 75,
          tfuCm: 24,
          djjBpm: 146,
          lilaCm: 25.5,
          hb: 11.8,
          complaints: ['Nyeri Punggung'],
          severity: 'Ringan',
          feelingNote: 'Punggung agak pegal saat duduk lama, membaik setelah peregangan.'
        },
        {
          id: 'hl-3',
          bumilId: 'BML-2026-01',
          date: isoDateOffset(-1),
          createdAt: isoTimestampOffset(-1, 8),
          source: 'Input Mandiri Bumil',
          gestationalWeeks: 26,
          weightKg: 59.4,
          bpSys: 118,
          bpDia: 76,
          tfuCm: 25,
          djjBpm: 148,
          lilaCm: 25.6,
          hb: 11.9,
          complaints: ['Nyeri Punggung', 'Cepat Lelah'],
          severity: 'Ringan',
          feelingNote: 'Tidur cukup nyenyak dengan bantal penyangga.'
        },
        {
          id: 'hl-4',
          bumilId: 'BML-2026-02',
          date: isoDateOffset(-5),
          createdAt: isoTimestampOffset(-5, 11),
          source: 'ANC Nakes',
          gestationalWeeks: 30,
          weightKg: 64.5,
          bpSys: 132,
          bpDia: 84,
          tfuCm: 29,
          djjBpm: 142,
          lilaCm: 24.8,
          hb: 10.6,
          complaints: ['Pusing', 'Kaki Bengkak', 'Sulit Tidur'],
          severity: 'Sedang',
          feelingNote: 'Merasa mudah pusing di sore hari dan cemas menghadapi persalinan.'
        },
        {
          id: 'hl-5',
          bumilId: 'BML-2026-02',
          date: isoDateOffset(0),
          createdAt: isoTimestampOffset(0, 8),
          source: 'Input Mandiri Bumil',
          gestationalWeeks: 31,
          weightKg: 65.1,
          bpSys: 134,
          bpDia: 86,
          tfuCm: 30,
          djjBpm: 145,
          lilaCm: 24.8,
          hb: 10.6,
          complaints: ['Pusing', 'Kaki Bengkak', 'Sulit Tidur'],
          severity: 'Sedang',
          feelingNote: 'Masih agak sulit tidur nyenyak semalam dan kaki terasa pegal.'
        }
      ],
      psychLogs: [
        {
          id: 'pl-1',
          bumilId: 'BML-2026-01',
          date: isoDateOffset(-4),
          createdAt: isoTimestampOffset(-4, 19),
          mood: 'Tenang',
          moodScore: 4,
          stressLevel: 2,
          sleepQuality: 4,
          partnerSupport: 5,
          note: 'Suami menemani jalan sore 20 menit, hati terasa tenang.'
        },
        {
          id: 'pl-2',
          bumilId: 'BML-2026-01',
          date: isoDateOffset(-2),
          createdAt: isoTimestampOffset(-2, 20),
          mood: 'Lelah',
          moodScore: 3,
          stressLevel: 3,
          sleepQuality: 3,
          partnerSupport: 4,
          note: 'Agak capek karena aktivitas pekerjaan rumah.'
        },
        {
          id: 'pl-3',
          bumilId: 'BML-2026-01',
          date: isoDateOffset(0),
          createdAt: isoTimestampOffset(0, 9),
          mood: 'Senang',
          moodScore: 5,
          stressLevel: 2,
          sleepQuality: 4,
          partnerSupport: 5,
          note: 'Gerakan janin terasa aktif pagi ini, merasa lebih siap dan positif.'
        },
        {
          id: 'pl-4',
          bumilId: 'BML-2026-02',
          date: isoDateOffset(-3),
          createdAt: isoTimestampOffset(-3, 21),
          mood: 'Cemas',
          moodScore: 2,
          stressLevel: 4,
          sleepQuality: 2,
          partnerSupport: 3,
          note: 'Sering kepikiran proses persalinan dan kurang tidur.'
        },
        {
          id: 'pl-5',
          bumilId: 'BML-2026-02',
          date: isoDateOffset(0),
          createdAt: isoTimestampOffset(0, 8),
          mood: 'Cemas',
          moodScore: 2,
          stressLevel: 4,
          sleepQuality: 2,
          partnerSupport: 3,
          note: 'Merasa cepat kewalahan dan butuh teman bicara.'
        }
      ],
      husbandNotes: [
        {
          id: 'hn-1',
          bumilId: 'BML-2026-01',
          suamiId: 'SMI-2026-01',
          suamiInitial: 'Tn. B.R.',
          date: isoDateOffset(-1),
          createdAt: isoTimestampOffset(-1, 20),
          observation: 'Istri tampak lebih ceria setelah makan malam, hanya sedikit mengeluh punggung pegal.',
          supportGiven: 'Membantu pijat punggung ringan 10 menit dan menyiapkan TTD dengan air putih.'
        }
      ],
      nakesFeedback: [
        {
          id: 'nf-1',
          bumilId: 'BML-2026-01',
          nakesId: 'NKS-001',
          nakesInitial: 'Bd. R.K.',
          date: isoDateOffset(-1),
          createdAt: isoTimestampOffset(-1, 14),
          category: 'Pemantauan Rutin',
          message: 'Tren berat badan dan tekanan darah Ny. A.S. terpantau stabil. Lanjutkan konsumsi TTD malam hari dan latihan peregangan ringan untuk nyeri punggung.'
        },
        {
          id: 'nf-2',
          bumilId: 'BML-2026-02',
          nakesId: 'NKS-001',
          nakesInitial: 'Bd. R.K.',
          date: isoDateOffset(0),
          createdAt: isoTimestampOffset(0, 10),
          category: 'Prioritas Pendampingan Edukatif',
          message: 'Terpantau skor kecemasan meningkat & keluhan pusing/bengkak ringan. Disarankan Ny. D.P. menjadwalkan temu wicara ANC lebih awal dengan Bidan serta memperbanyak istirahat miring kiri.'
        }
      ],
      ancVisits: [
        {
          id: 'anc-1',
          bumilId: 'BML-2026-01',
          visitCode: 'K1',
          trimester: 'Trimester 1',
          scheduledWeek: 10,
          date: isoDateOffset(-112),
          status: 'Selesai',
          nakesInitial: 'Bd. R.K.',
          checklist10T: ['bb_tb', 'td', 'lila', 'tt', 'ttd', 'lab', 'konseling'],
          vitals: { weightKg: 54.5, bpSys: 110, bpDia: 70, lilaCm: 25.3, tfuCm: 0, djjBpm: 0, hb: 12.1 },
          note: 'Kunjungan awal K1 berjalan baik. Edukasi asam folat & pola makan porsi kecil.'
        },
        {
          id: 'anc-2',
          bumilId: 'BML-2026-01',
          visitCode: 'K2',
          trimester: 'Trimester 2',
          scheduledWeek: 18,
          date: isoDateOffset(-56),
          status: 'Selesai',
          nakesInitial: 'Bd. R.K.',
          checklist10T: ['bb_tb', 'td', 'lila', 'tfu', 'presentasi_djj', 'ttd', 'konseling'],
          vitals: { weightKg: 56.4, bpSys: 112, bpDia: 72, lilaCm: 25.4, tfuCm: 17, djjBpm: 146, hb: 11.9 },
          note: 'DJJ terdengar jelas dan teratur. Edukasi nutrisi zat besi & kalsium.'
        },
        {
          id: 'anc-3',
          bumilId: 'BML-2026-01',
          visitCode: 'K3',
          trimester: 'Trimester 2',
          scheduledWeek: 24,
          date: isoDateOffset(-14),
          status: 'Selesai',
          nakesInitial: 'Bd. R.K.',
          checklist10T: ['bb_tb', 'td', 'lila', 'tfu', 'presentasi_djj', 'tt', 'ttd', 'lab', 'konseling'],
          vitals: { weightKg: 58.2, bpSys: 112, bpDia: 72, lilaCm: 25.5, tfuCm: 23, djjBpm: 144, hb: 11.8 },
          note: 'ANC Terpadu K3 lengkap. Diberikan TTD lanjutan 30 tablet dan konseling peran suami.'
        },
        {
          id: 'anc-4',
          bumilId: 'BML-2026-01',
          visitCode: 'K4',
          trimester: 'Trimester 3',
          scheduledWeek: 28,
          date: isoDateOffset(14),
          status: 'Terjadwal',
          nakesInitial: 'Bd. R.K.',
          checklist10T: [],
          vitals: {},
          note: 'Jadwal K4 persiapan Trimester 3 dan evaluasi gerak janin.'
        },
        {
          id: 'anc-5',
          bumilId: 'BML-2026-01',
          visitCode: 'K5',
          trimester: 'Trimester 3',
          scheduledWeek: 32,
          date: isoDateOffset(42),
          status: 'Mendatang',
          nakesInitial: 'Bd. R.K.',
          checklist10T: [],
          vitals: {},
          note: 'Rencana cek Hb ulang & persiapan persalinan.'
        },
        {
          id: 'anc-6',
          bumilId: 'BML-2026-01',
          visitCode: 'K6',
          trimester: 'Trimester 3',
          scheduledWeek: 36,
          date: isoDateOffset(70),
          status: 'Mendatang',
          nakesInitial: 'Dr. M.H.',
          checklist10T: [],
          vitals: {},
          note: 'Evaluasi presentasi janin & kesiapan rujukan/persalinan bersama dokter.'
        },
        {
          id: 'anc-7',
          bumilId: 'BML-2026-02',
          visitCode: 'K4',
          trimester: 'Trimester 3',
          scheduledWeek: 30,
          date: isoDateOffset(-5),
          status: 'Selesai',
          nakesInitial: 'Bd. R.K.',
          checklist10T: ['bb_tb', 'td', 'lila', 'tfu', 'presentasi_djj', 'ttd', 'lab', 'tatalaksana', 'konseling'],
          vitals: { weightKg: 64.5, bpSys: 132, bpDia: 84, lilaCm: 24.8, tfuCm: 29, djjBpm: 142, hb: 10.6 },
          note: 'Perlu pemantauan tekanan darah, Hb 10.6 g/dL, dan dukungan psikologis. Dijadwalkan kontrol lebih cepat.'
        },
        {
          id: 'anc-8',
          bumilId: 'BML-2026-02',
          visitCode: 'K5',
          trimester: 'Trimester 3',
          scheduledWeek: 32,
          date: isoDateOffset(5),
          status: 'Terjadwal',
          nakesInitial: 'Bd. R.K.',
          checklist10T: [],
          vitals: {},
          note: 'Kontrol ulang tekanan darah, Hb, dan konseling kesejahteraan emosional.'
        }
      ],
      kickSessions: [
        {
          id: 'ks-1',
          bumilId: 'BML-2026-01',
          date: isoDateOffset(-1),
          startTime: '20:10',
          durationMin: 38,
          kicks: 10,
          note: 'Aktif setelah makan malam'
        },
        {
          id: 'ks-2',
          bumilId: 'BML-2026-01',
          date: isoDateOffset(-2),
          startTime: '19:45',
          durationMin: 44,
          kicks: 10,
          note: 'Gerakan terasa jelas saat miring kiri'
        }
      ],
      hydrationRestLogs: [
        {
          id: 'hr-1',
          bumilId: 'BML-2026-01',
          date: isoDateOffset(0),
          glasses: 6,
          targetGlasses: 8,
          sleepHours: 7.5,
          napMinutes: 30
        },
        {
          id: 'hr-2',
          bumilId: 'BML-2026-01',
          date: isoDateOffset(-1),
          glasses: 8,
          targetGlasses: 8,
          sleepHours: 8,
          napMinutes: 45
        }
      ],
      screenings: [
        {
          id: 'scr-1',
          bumilId: 'BML-2026-01',
          type: 'fisik',
          typeLabel: 'Skrining Risiko Fisik Dasar (Non-Diagnostik)',
          date: isoDateOffset(-3),
          createdAt: isoTimestampOffset(-3, 10),
          score: 2,
          maxScore: 14,
          category: 'Terpantau Baik',
          badgeTone: 'sage',
          advice: 'Tidak teridentifikasi keluhan fisik berat pada isian simulasi. Tetap jaga hidrasi, konsumsi TTD teratur, dan ikuti jadwal ANC K4.'
        },
        {
          id: 'scr-2',
          bumilId: 'BML-2026-01',
          type: 'psikologis',
          typeLabel: 'Skrining Kesejahteraan Psikologis (Non-Diagnostik)',
          date: isoDateOffset(-2),
          createdAt: isoTimestampOffset(-2, 11),
          score: 4,
          maxScore: 18,
          category: 'Terpantau Baik',
          badgeTone: 'sage',
          advice: 'Kesejahteraan emosional terlihat stabil dengan dukungan pasangan yang baik. Pertahankan komunikasi hangat dan waktu istirahat.'
        },
        {
          id: 'scr-3',
          bumilId: 'BML-2026-02',
          type: 'psikologis',
          typeLabel: 'Skrining Kesejahteraan Psikologis (Non-Diagnostik)',
          date: isoDateOffset(-1),
          createdAt: isoTimestampOffset(-1, 15),
          score: 12,
          maxScore: 18,
          category: 'Disarankan Konsultasi Nakes',
          badgeTone: 'coral',
          advice: 'Skor menunjukkan beban emosional dan gangguan tidur perlu perhatian. Hasil ini BUKAN diagnosis; disarankan berdiskusi dengan Bidan/Dokter saat kunjungan ANC.'
        }
      ],
      reminders: [
        {
          id: 'rem-1',
          bumilId: 'BML-2026-01',
          name: 'Tablet Tambah Darah (TTD)',
          dose: '1 tablet (60 mg Besi Elemental)',
          time: '21:00',
          note: 'Minum sebelum tidur dengan air putih/jeruk. Hindari teh/kopi.',
          active: true
        },
        {
          id: 'rem-2',
          bumilId: 'BML-2026-01',
          name: 'Asam Folat',
          dose: '1 tablet (400 mcg)',
          time: '08:00',
          note: 'Diminum pagi hari setelah sarapan.',
          active: true
        },
        {
          id: 'rem-3',
          bumilId: 'BML-2026-01',
          name: 'Kalsium Laktat',
          dose: '1 tablet (500 mg)',
          time: '13:00',
          note: 'Diberi jeda minimal 2 jam dari konsumsi TTD.',
          active: true
        },
        {
          id: 'rem-4',
          bumilId: 'BML-2026-02',
          name: 'Tablet Tambah Darah (TTD)',
          dose: '1 tablet (60 mg)',
          time: '21:00',
          note: 'Prioritas kepatuhan untuk mendukung kadar Hb.',
          active: true
        },
        {
          id: 'rem-5',
          bumilId: 'BML-2026-02',
          name: 'Kalsium',
          dose: '1 tablet (500 mg)',
          time: '12:30',
          note: 'Diminum setelah makan siang.',
          active: true
        }
      ],
      reminderChecks: [
        { id: 'rc-1', reminderId: 'rem-1', bumilId: 'BML-2026-01', date: isoDateOffset(-2), takenAt: '21:10' },
        { id: 'rc-2', reminderId: 'rem-2', bumilId: 'BML-2026-01', date: isoDateOffset(-2), takenAt: '08:15' },
        { id: 'rc-3', reminderId: 'rem-3', bumilId: 'BML-2026-01', date: isoDateOffset(-2), takenAt: '13:20' },
        { id: 'rc-4', reminderId: 'rem-1', bumilId: 'BML-2026-01', date: isoDateOffset(-1), takenAt: '21:05' },
        { id: 'rc-5', reminderId: 'rem-2', bumilId: 'BML-2026-01', date: isoDateOffset(-1), takenAt: '08:05' },
        { id: 'rc-6', reminderId: 'rem-3', bumilId: 'BML-2026-01', date: isoDateOffset(-1), takenAt: '13:00' },
        { id: 'rc-7', reminderId: 'rem-2', bumilId: 'BML-2026-01', date: isoDateOffset(0), takenAt: '08:12' },
        { id: 'rc-8', reminderId: 'rem-4', bumilId: 'BML-2026-02', date: isoDateOffset(-1), takenAt: '21:30' }
      ],
      videos: VIDEOS,
      quizResults: [
        {
          id: 'qr-1',
          userId: 'BML-2026-01',
          userInitial: 'Ny. A.S.',
          role: 'bumil',
          bumilId: 'BML-2026-01',
          score: 7,
          total: 8,
          date: isoDateOffset(-3),
          createdAt: isoTimestampOffset(-3, 16)
        }
      ],
      chatHistory: {}
    };
  }

  global.BumiluvSeed = {
    ANC_10T_ITEMS: ANC_10T_ITEMS,
    ARTICLES: ARTICLES,
    QUIZ_QUESTIONS: QUIZ_QUESTIONS,
    createInitialSeedData: createInitialSeedData,
    isoDateOffset: isoDateOffset
  };
})(window);
