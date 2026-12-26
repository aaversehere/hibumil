/* ==========================================================================
   HiBumil — Clean Initial Database & Clinical Reference Data (v4)
   Zero Demo Accounts • Zero Pre-populated Patient History
   ========================================================================== */
(function (global) {
  function isoDateOffset(daysOffset) {
    var d = new Date();
    d.setDate(d.getDate() + (daysOffset || 0));
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  var HOTLINE = {
    name: 'UPTD Puskesmas KarangSetra',
    phoneDisplay: '0859-5603-9062',
    phoneTel: '085956039062',
    waNumber: '6285956039062'
  };

  var DEFAULT_FACILITY = 'UPTD Puskesmas KarangSetra';

  var PHYSICAL_SYMPTOMS = [
    { key: 'mual', label: 'Mual' },
    { key: 'muntah_ringan', label: 'Muntah ringan' },
    { key: 'nafsu_makan', label: 'Nafsu makan menurun' },
    { key: 'sembelit', label: 'Sembelit / susah BAB' },
    { key: 'ulu_hati', label: 'Ulu hati panas / begah' },
    { key: 'kram_perut', label: 'Kram perut ringan' },
    { key: 'nyeri_punggung', label: 'Nyeri punggung / pinggang' },
    { key: 'sering_bak', label: 'Sering buang air kecil' },
    { key: 'cepat_lelah', label: 'Cepat lelah / lemas' },
    { key: 'kaki_bengkak', label: 'Kaki bengkak ringan' },
    { key: 'sulit_tidur', label: 'Sulit tidur / insomnia ringan' },
    { key: 'pusing_ringan', label: 'Pusing ringan' }
  ];

  var DANGER_SIGNS = [
    { key: 'perdarahan', label: 'Perdarahan dari jalan lahir' },
    { key: 'sakit_kepala', label: 'Sakit kepala hebat menetap / pandangan kabur' },
    { key: 'bengkak_mendadak', label: 'Bengkak mendadak pada wajah, tangan, atau kaki' },
    { key: 'demam_tinggi', label: 'Demam tinggi (> 38°C)' },
    { key: 'ketuban_pecah', label: 'Keluar air ketuban sebelum waktunya' },
    { key: 'nyeri_hebat', label: 'Nyeri perut hebat / kontraksi sebelum waktunya' },
    { key: 'gerak_janin', label: 'Gerakan janin berkurang drastis atau tidak terasa' },
    { key: 'muntah_hebat', label: 'Muntah terus-menerus hingga tidak bisa makan/minum' }
  ];

  var FETAL_WEIGHT_GUIDE = [
    { week: 12, min: 10, max: 20, typical: 14, note: 'Ukuran sebesar buah jeruk nipis; organ dasar mulai terbentuk.' },
    { week: 14, min: 35, max: 55, typical: 43, note: 'Janin mulai aktif menggerakkan tangan dan menelan cairan ketuban.' },
    { week: 16, min: 80, max: 125, typical: 100, note: 'Ukuran sebesar buah alpukat; tulang dan otot semakin kuat.' },
    { week: 18, min: 150, max: 230, typical: 190, note: 'Gerakan halus janin kadang mulai dirasakan ibu.' },
    { week: 20, min: 250, max: 360, typical: 300, note: 'Ukuran sebesar buah pisang; sistem pendengaran berkembang.' },
    { week: 22, min: 380, max: 500, typical: 430, note: 'Alis, kelopak mata, dan indra peraba makin terbentuk.' },
    { week: 24, min: 520, max: 700, typical: 600, note: 'Paru-paru berkembang dan siklus tidur-bangun mulai teratur.' },
    { week: 26, min: 680, max: 900, typical: 760, note: 'Janin merespons suara dan cahaya dari luar rahim.' },
    { week: 28, min: 850, max: 1200, typical: 1000, note: 'Memasuki Trimester 3; berat janin akan bertambah pesat.' },
    { week: 30, min: 1100, max: 1550, typical: 1320, note: 'Lemak tubuh bawah kulit mulai bertambah untuk kehangatan.' },
    { week: 32, min: 1400, max: 2000, typical: 1700, note: 'Sebagian besar organ sudah matang kecuali paru-paru tahap akhir.' },
    { week: 34, min: 1800, max: 2500, typical: 2150, note: 'Gerak janin terasa kuat; siapkan tas persalinan & buku KIA.' },
    { week: 36, min: 2200, max: 3050, typical: 2600, note: 'Janin umumnya mulai turun mengarah ke panggul.' },
    { week: 38, min: 2650, max: 3500, typical: 3080, note: 'Kehamilan cukup bulan (aterm); paru-paru siap bernapas.' },
    { week: 40, min: 2900, max: 3900, typical: 3400, note: 'Perkiraan waktu lahir; pantau kontraksi dan tanda persalinan.' }
  ];

  function getFetalWeightRef(week) {
    var w = Number(week) || 12;
    if (w < 12) {
      return {
        week: w,
        min: 1,
        max: 14,
        typical: Math.max(1, w),
        note: 'Awal perkembangan embrio–janin; fokus pada asam folat dan nutrisi seimbang.'
      };
    }
    var exact = FETAL_WEIGHT_GUIDE.find(function (item) { return item.week === w; });
    if (exact) return exact;
    if (w >= 40) return FETAL_WEIGHT_GUIDE[FETAL_WEIGHT_GUIDE.length - 1];

    var low = FETAL_WEIGHT_GUIDE[0];
    var high = FETAL_WEIGHT_GUIDE[FETAL_WEIGHT_GUIDE.length - 1];
    for (var i = 0; i < FETAL_WEIGHT_GUIDE.length - 1; i++) {
      if (w > FETAL_WEIGHT_GUIDE[i].week && w < FETAL_WEIGHT_GUIDE[i + 1].week) {
        low = FETAL_WEIGHT_GUIDE[i];
        high = FETAL_WEIGHT_GUIDE[i + 1];
        break;
      }
    }
    var ratio = (w - low.week) / (high.week - low.week);
    return {
      week: w,
      min: Math.round(low.min + (high.min - low.min) * ratio),
      max: Math.round(low.max + (high.max - low.max) * ratio),
      typical: Math.round(low.typical + (high.typical - low.typical) * ratio),
      note: low.note
    };
  }

  var ANC_10T_ITEMS = [
    { code: 'T1', key: 't1', label: 'Tinggi Badan (cm) & Berat Badan (kg)', detail: 'Timbang berat badan dan ukur tinggi badan' },
    { code: 'T2', key: 't2', label: 'Ukur Tekanan Darah (mmHg)', detail: 'Deteksi dini hipertensi/preeklamsia (normal < 140/90)' },
    { code: 'T3', key: 't3', label: 'Nilai Status Gizi — LILA (cm)', detail: 'Normal >= 23,5 cm untuk skrining risiko KEK' },
    { code: 'T4', key: 't4', label: 'Ukur Tinggi Fundus Uteri — TFU (cm)', detail: 'Pemantauan pertumbuhan janin sesuai usia hamil' },
    { code: 'T5', key: 't5', label: 'Denyut Jantung Janin — DJJ (x/menit)', detail: 'Normal 120–160 x/menit & tentukan presentasi janin' },
    { code: 'T6', key: 't6', label: 'Skrining & Imunisasi Tetanus (TT)', detail: 'Cek status imunisasi T0–T5 / pemberian TT' },
    { code: 'T7', key: 't7', label: 'Pemberian Tablet Tambah Darah (TTD)', detail: 'Minimal 90 tablet selama kehamilan' },
    { code: 'T8', key: 't8', label: 'Tes Laboratorium (Hemoglobin / Hb)', detail: 'Normal Hb >= 11,0 g/dL & tes penunjang lain' },
    { code: 'T9', key: 't9', label: 'Tata Laksana / Penanganan Kasus', detail: 'Tindak lanjut sesuai temuan pemeriksaan' },
    { code: 'T10', key: 't10', label: 'Temu Wicara (Konseling)', detail: 'Edukasi gizi, tanda bahaya, KB & persiapan persalinan' }
  ];

  /* --------------------------------------------------------------------------
     KUESIONER SKRINING STRES KEHAMILAN (Setiap 2 Minggu Sekali)
     Modular: Ganti daftar pertanyaan & skala di bawah ini bila file kuesioner
     resmi dari peneliti/puskesmas sudah siap.
     Default sementara: Adaptasi PSS-10 Kehamilan (skor 0–40).
     -------------------------------------------------------------------------- */
  var STRESS_SCREENING_OPTIONS = [
    { label: 'Tidak pernah', value: 0 },
    { label: 'Hampir tidak pernah', value: 1 },
    { label: 'Kadang-kadang', value: 2 },
    { label: 'Cukup sering', value: 3 },
    { label: 'Sangat sering', value: 4 }
  ];

  var STRESS_SCREENING_QUESTIONS = [
    { id: 'ss1', text: 'Dalam 2 minggu terakhir, seberapa sering Ibu merasa kesal karena sesuatu yang terjadi di luar dugaan terkait kehamilan atau aktivitas harian?', reverse: false },
    { id: 'ss2', text: 'Seberapa sering Ibu merasa tidak mampu mengendalikan hal-hal penting dalam hidup atau perubahan selama kehamilan?', reverse: false },
    { id: 'ss3', text: 'Seberapa sering Ibu merasa gugup, cemas, atau tertekan?', reverse: false },
    { id: 'ss4', text: 'Seberapa sering Ibu merasa yakin mampu mengatasi masalah atau ketidaknyamanan kehamilan yang muncul?', reverse: true },
    { id: 'ss5', text: 'Seberapa sering Ibu merasa bahwa segala sesuatu berjalan sesuai harapan dan rencana?', reverse: true },
    { id: 'ss6', text: 'Seberapa sering Ibu merasa tidak sanggup menyelesaikan hal-hal yang harus dilakukan sehari-hari?', reverse: false },
    { id: 'ss7', text: 'Seberapa sering Ibu mampu mengendalikan rasa mudah tersinggung atau emosi yang naik-turun?', reverse: true },
    { id: 'ss8', text: 'Seberapa sering Ibu merasa mampu memegang kendali atas kondisi diri dan persiapan persalinan?', reverse: true },
    { id: 'ss9', text: 'Seberapa sering Ibu merasa marah atau kewalahan karena hal-hal yang berada di luar kendali Ibu?', reverse: false },
    { id: 'ss10', text: 'Seberapa sering Ibu merasa kesulitan terasa menumpuk sehingga sulit untuk diatasinya?', reverse: false }
  ];

  var DEFAULT_MED_REMINDERS = [
    { name: 'Tablet Tambah Darah (TTD)', dose: '1 tablet (60 mg Fe)', time: '20:00', frequency: '1x sehari (malam)', note: 'Minum dengan air putih atau jus jeruk. Hindari teh/kopi/susu.' },
    { name: 'Asam Folat', dose: '1 tablet (400 mcg)', time: '08:00', frequency: '1x sehari (pagi)', note: 'Sesuai anjuran tenaga kesehatan.' },
    { name: 'Kalsium Kehamilan', dose: '1 tablet (500 mg)', time: '13:00', frequency: '1x sehari (siang)', note: 'Beri jarak minimal 2 jam dari TTD.' }
  ];

  /* --------------------------------------------------------------------------
     VIDEO EDUKASI RESMI HIBUMIL
     Saat ini berisi 2 video baru (Baby Blues & Senam Ibu Hamil).
     Slot siap untuk penambahan Video 3 & Video 4 berikutnya + upload Nakes.
     -------------------------------------------------------------------------- */
  var VIDEOS = [
    {
      id: 'vid-baby-blues',
      title: 'Video 1 • Ibu Juga Butuh Dipeluk: Edukasi Baby Blues pada Ibu Postpartum',
      category: 'Kesehatan Psikologis & Dukungan Keluarga',
      duration: '03:25',
      description: 'Edukasi mengenal Baby Blues Syndrome setelah melahirkan, penyebab perubahan hormon & adaptasi peran, 5 bentuk dukungan suami dan keluarga, serta perbedaan Baby Blues dengan Depresi Postpartum.',
      videoSrc: 'assets/videos/Video1_Baby_Blues_Ibu_Juga_Butuh_Dipeluk.mp4',
      sourceType: 'local',
      points: [
        'Baby blues umumnya muncul pada hari-hari pertama setelah persalinan (perubahan hormon, lelah, kurang tidur, adaptasi peran) dan membaik sekitar 2 minggu.',
        '5 bentuk dukungan suami: mendengarkan keluhan, memberi kasih sayang, membantu merawat bayi, membantu pekerjaan rumah, dan memberi waktu istirahat.',
        'Keluarga yang suportif tidak membandingkan atau menghakimi ibu, melainkan menciptakan lingkungan nyaman dan membantu kebutuhan sehari-hari.',
        'Segera konsultasi ke tenaga kesehatan bila gejala menetap > 2 minggu, makin berat, mengganggu aktivitas, atau muncul pikiran menyakiti diri/bayi.'
      ],
      sourceLabel: 'Video Resmi HiBumil'
    },
    {
      id: 'vid-senam-hamil',
      title: 'Video 2 • Senam Ibu Hamil: Gerakan Ringan yang Nyaman untuk Bumil',
      category: 'Aktivitas Fisik & Kebugaran',
      duration: '01:05',
      description: 'Panduan gerakan ringan selama kehamilan mulai dari persiapan tempat aman, pemanasan bahu & napas perlahan, langkah ringan di tempat, peregangan tanpa memantul, hingga pendinginan.',
      videoSrc: 'assets/videos/Video2_Senam_Ibu_Hamil.mp4',
      sourceType: 'local',
      points: [
        'Pastikan kondisi tubuh nyaman, pakaian tidak membatasi gerak, serta tempat aman dan lapang sebelum memulai latihan.',
        'Mulai dengan pemanasan memutar bahu perlahan dan tarik-keluarkan napas tanpa ditahan.',
        'Lakukan langkah ringan di tempat dan peregangan tangan/tubuh perlahan tanpa memantul dan jangan memaksakan gerakan.',
        'Akhiri dengan pendinginan & cukup minum; segera hentikan dan hubungi nakes bila muncul perdarahan, nyeri hebat, pusing berat, atau sesak.'
      ],
      sourceLabel: 'Video Resmi HiBumil'
    }
    // Slot siap ditambah Video 3 & Video 4 di sini ketika file video susulan dikirim.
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
        'Jika mual muntah berlangsung terus-menerus hingga sulit makan/minum, segera hubungi UPTD Puskesmas KarangSetra.'
      ]
    },
    {
      id: 'art-2',
      category: 'Trimester 2',
      title: 'Nutrisi Penunjang Pertumbuhan Janin & Pencegahan Anemia',
      summary: 'Kebutuhan zat besi, asam folat, kalsium, dan protein seimbang pada usia kehamilan 13–27 minggu.',
      readTime: '4 menit',
      points: [
        'Konsumsi makanan kaya zat besi (daging tanpa lemak, hati matang, bayam, kacang-kacangan) dan Vitamin C.',
        'Minum Tablet Tambah Darah (TTD) secara rutin; hindari minum bersamaan dengan teh, kopi, atau susu.',
        'Penuhi kebutuhan kalsium dengan jarak minimal 2 jam dari konsumsi TTD.',
        'Pantau kenaikan berat badan, LILA, Hb, dan tekanan darah secara bertahap pada setiap kunjungan ANC 10T.'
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
        'Perhatikan keaktifan gerak janin setiap hari terutama di atas 28 minggu.',
        'Siapkan perlengkapan persalinan, buku KIA, dan rencana transportasi bersama suami sejak minggu ke-34.',
        'Lakukan latihan pernapasan relaksasi untuk menjaga ketenangan menjelang persalinan.'
      ]
    },
    {
      id: 'art-4',
      category: 'Tanda Bahaya Kehamilan',
      title: 'Kenali Tanda Bahaya Kehamilan & Hotline Puskesmas KarangSetra',
      summary: 'Panduan kewaspadaan dini bagi Ibu Hamil dan Keluarga.',
      readTime: '3 menit',
      points: [
        'Perdarahan dari jalan lahir pada usia kehamilan berapa pun.',
        'Sakit kepala hebat yang menetap, pandangan kabur, atau bengkak mendadak pada wajah dan tangan.',
        'Demam tinggi, nyeri perut hebat, atau keluar cairan ketuban sebelum waktunya.',
        'Gerakan janin berkurang drastis — segera hubungi Hotline UPTD Puskesmas KarangSetra: 0859-5603-9062.'
      ]
    },
    {
      id: 'art-5',
      category: 'Kesehatan Psikologis',
      title: 'Mengelola Stres Kehamilan & Mencegah Baby Blues Sejak Dini',
      summary: 'Pentingnya cek-in suasana hati, skrining stres 2 mingguan, dan dukungan orang terdekat.',
      readTime: '4 menit',
      points: [
        'Fluktuasi emosi, sensitif, atau rasa lelah batin wajar terjadi dan penting dipantau rutin.',
        'Lakukan teknik napas dalam 4-4-6 saat merasa cemas dan jaga waktu istirahat yang cukup.',
        'Gunakan fitur Psikologi HiBumil untuk berbagi perasaan dan memberi tahu bila Ibu membutuhkan dukungan.',
        'Bila stres tinggi atau kesedihan menetap > 2 minggu, segera konsultasikan ke tenaga kesehatan.'
      ]
    },
    {
      id: 'art-6',
      category: 'Dukungan Keluarga',
      title: 'Panduan Suami Mendampingi Kehamilan & Pascapersalinan',
      summary: 'Peran aktif pasangan dalam memahami perubahan fisik, ANC 10T, dan ketenangan psikologis ibu.',
      readTime: '3 menit',
      points: [
        'Pantau perkembangan usia kehamilan, keluhan Tracker, jadwal ANC 10T, dan mood istri melalui akun Suami.',
        'Dengarkan keluhan istri dengan empati tanpa menghakimi atau membandingkan dengan ibu lain.',
        'Dampingi istri saat pemeriksaan ANC 10T dan bantu mengingatkan jadwal minum obat.',
        'Siapkan diri membantu pengasuhan bayi dan pekerjaan rumah agar ibu mendapat istirahat berkualitas.'
      ]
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
      topic: 'Nutrisi & TTD',
      question: 'Minuman apa yang sebaiknya DIHINDARI bersamaan dengan Tablet Tambah Darah (TTD) karena menghambat penyerapan zat besi?',
      options: ['Air putih', 'Jus jeruk tanpa gula', 'Teh atau kopi', 'Air mineral hangat'],
      correctIndex: 2,
      explanation: 'Kandungan tanin/kafein pada teh dan kopi menghambat penyerapan zat besi. Sebaiknya TTD diminum dengan air putih atau sumber Vitamin C.'
    },
    {
      id: 'q-3',
      topic: 'Tanda Bahaya',
      question: 'Manakah kondisi berikut yang termasuk tanda bahaya kehamilan sehingga ibu harus segera menghubungi Hotline Puskesmas KarangSetra?',
      options: [
        'Nafsu makan meningkat di trimester 2',
        'Sakit kepala hebat disertai pandangan kabur atau bengkak wajah mendadak',
        'Gerakan janin aktif terasa di malam hari',
        'Frekuensi buang air kecil sedikit meningkat'
      ],
      correctIndex: 1,
      explanation: 'Sakit kepala hebat, gangguan penglihatan, dan pembengkakan mendadak merupakan tanda bahaya yang wajib segera diperiksa tenaga kesehatan.'
    },
    {
      id: 'q-4',
      topic: 'Kesehatan Psikologis',
      question: 'Berapa lama umumnya kondisi Baby Blues Syndrome berlangsung setelah persalinan sebelum perlu dicurigai sebagai depresi postpartum?',
      options: [
        'Selalu berlangsung lebih dari 6 bulan',
        'Muncul hari-hari pertama dan umumnya membaik dalam sekitar 2 minggu',
        'Hanya berlangsung 1 jam saja',
        'Tidak perlu mendapat dukungan keluarga'
      ],
      correctIndex: 1,
      explanation: 'Baby blues umumnya muncul di hari-hari pertama dan membaik dalam ~2 minggu. Bila menetap > 2 minggu atau makin berat, segera konsultasi ke tenaga kesehatan.'
    },
    {
      id: 'q-5',
      topic: 'Senam Ibu Hamil',
      question: 'Kapan Ibu Hamil harus segera menghentikan latihan senam ringan dan mencari bantuan tenaga kesehatan?',
      options: [
        'Saat tubuh terasa rileks',
        'Setelah melakukan pendinginan',
        'Bila muncul perdarahan, nyeri hebat, pusing berat, atau sesak',
        'Saat sedang bernapas perlahan'
      ],
      correctIndex: 2,
      explanation: 'Perdarahan, nyeri hebat, pusing berat, atau sesak saat berolahraga adalah tanda untuk segera menghentikan latihan dan berkonsultasi ke nakes.'
    },
    {
      id: 'q-6',
      topic: 'Standar 10T ANC',
      question: 'Pemeriksaan LILA (T3) pada kunjungan ANC 10T bertujuan utama untuk menilai:',
      options: [
        'Jenis kelamin janin',
        'Status gizi ibu hamil dan deteksi risiko Kurang Energi Kronis (KEK)',
        'Usia kehamilan dalam hari',
        'Posisi kepala janin'
      ],
      correctIndex: 1,
      explanation: 'Batas normal LILA ibu hamil adalah >= 23,5 cm untuk mendeteksi dini risiko Kurang Energi Kronis (KEK).'
    }
  ];

  function createInitialSeedData() {
    return {
      meta: {
        appName: 'HiBumil',
        version: '4.0.0',
        lastUpdated: new Date().toISOString()
      },
      users: [],
      symptomLogs: [],
      fetusLogs: [],
      ancVisits: [],
      psychLogs: [],
      screenings: [],
      medReminders: [],
      medIntakeLogs: [],
      customVideos: [],
      educationProgress: [],
      quizResults: [],
      chatLogs: []
    };
  }

  global.HiBumilSeed = {
    HOTLINE: HOTLINE,
    DEFAULT_FACILITY: DEFAULT_FACILITY,
    PHYSICAL_SYMPTOMS: PHYSICAL_SYMPTOMS,
    DANGER_SIGNS: DANGER_SIGNS,
    FETAL_WEIGHT_GUIDE: FETAL_WEIGHT_GUIDE,
    getFetalWeightRef: getFetalWeightRef,
    ANC_10T_ITEMS: ANC_10T_ITEMS,
    STRESS_SCREENING_OPTIONS: STRESS_SCREENING_OPTIONS,
    STRESS_SCREENING_QUESTIONS: STRESS_SCREENING_QUESTIONS,
    DEFAULT_MED_REMINDERS: DEFAULT_MED_REMINDERS,
    VIDEOS: VIDEOS,
    ARTICLES: ARTICLES,
    QUIZ_QUESTIONS: QUIZ_QUESTIONS,
    createInitialSeedData: createInitialSeedData,
    isoDateOffset: isoDateOffset
  };
})(window);
