/* ==========================================================================
   HiBumil — Clean Initial Database & Educational Reference Content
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

  var ANC_10T_ITEMS = [
    { key: 'bb_tb', label: 'Penimbangan BB & Pengukuran TB' },
    { key: 'td', label: 'Pengukuran Tekanan Darah' },
    { key: 'lila', label: 'Pengukuran Lingkar Lengan Atas (LILA)' },
    { key: 'tfu', label: 'Pengukuran Tinggi Fundus Uteri (TFU)' },
    { key: 'presentasi_djj', label: 'Penentuan Presentasi Janin & DJJ' },
    { key: 'tt', label: 'Skrining Status & Imunisasi TT' },
    { key: 'ttd', label: 'Pemberian Tablet Tambah Darah (TTD)' },
    { key: 'lab', label: 'Tes Laboratorium Rutin (Hb, Gol. Darah, Urin)' },
    { key: 'tatalaksana', label: 'Tatalaksana / Tindak Lanjut Pemeriksaan' },
    { key: 'konseling', label: 'Temu Wicara / Konseling Kehamilan' }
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
        'Jika mual muntah berlangsung terus-menerus hingga sulit makan/minum, segera periksakan ke fasilitas kesehatan.'
      ]
    },
    {
      id: 'art-2',
      category: 'Trimester 2',
      title: 'Nutrisi Penunjang Pertumbuhan Janin & Pencegahan Anemia',
      summary: 'Kebutuhan zat besi, asam folat, kalsium, dan protein seimbang pada usia kehamilan 13–27 minggu.',
      readTime: '4 menit',
      points: [
        'Konsumsi makanan kaya zat besi (daging tanpa lemak, hati matang, bayam, kacang-kacangan) dan Vitamin C untuk membantu penyerapan.',
        'Minum Tablet Tambah Darah (TTD) secara rutin, hindari minum bersamaan dengan teh, kopi, atau susu.',
        'Penuhi kebutuhan kalsium (susu ibu hamil, ikan matang, tahu/tempe) untuk tulang ibu dan janin.',
        'Pantau kenaikan berat badan dan tekanan darah secara bertahap pada setiap kunjungan ANC.'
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
        'Perhatikan keaktifan gerak janin setiap hari terutama pada usia kehamilan di atas 28 minggu.',
        'Siapkan perlengkapan persalinan, buku KIA, dan rencana transportasi bersama suami sejak minggu ke-34.',
        'Lakukan latihan pernapasan relaksasi untuk menjaga ketenangan menjelang persalinan.'
      ]
    },
    {
      id: 'art-4',
      category: 'Tanda Bahaya Kehamilan',
      title: 'Kenali Tanda Bahaya Kehamilan yang Memerlukan Pemeriksaan Segera',
      summary: 'Panduan kewaspadaan dini bagi Ibu Hamil dan Keluarga.',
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
      category: 'Kesehatan Psikologis',
      title: 'Menjaga Keseimbangan Emosi & Mengelola Kecemasan Selama Hamil',
      summary: 'Perubahan hormon dan fisik memengaruhi emosi; dukungan hangat membantu kesejahteraan ibu.',
      readTime: '4 menit',
      points: [
        'Fluktuasi emosi, sensitif, atau rasa lelah batin adalah hal yang dapat terjadi selama kehamilan dan penting dipantau.',
        'Lakukan teknik napas dalam 4-4-6 saat merasa cemas dan jaga waktu istirahat yang cukup.',
        'Komunikasikan perasaan kepada suami secara terbuka dan catat suasana hati secara berkala di menu Psikologis.',
        'Apabila rasa sedih, cemas, atau sulit tidur berlangsung terus >2 minggu, konsultasikan saat pemeriksaan ANC.'
      ]
    },
    {
      id: 'art-6',
      category: 'Dukungan Keluarga',
      title: 'Panduan Suami Mendampingi Perkembangan Kehamilan Istri',
      summary: 'Peran pasangan dalam memahami perubahan fisik, ANC, dan ketenangan psikologis ibu hamil.',
      readTime: '3 menit',
      points: [
        'Pantau perkembangan usia kehamilan, jadwal ANC, dan kondisi emosional istri melalui Panel Suami HiBumil.',
        'Dengarkan keluhan istri dengan empati tanpa menghakimi atau meremehkan rasa lelahnya.',
        'Dampingi istri saat pemeriksaan ANC Terpadu K1–K6.',
        'Bantu pekerjaan rumah fisik agar ibu hamil memiliki waktu istirahat berkualitas.'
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
      sourceLabel: 'Tim Edukasi HiBumil'
    },
    {
      id: 'vid-2',
      title: 'Mengenal Standar 10T dalam Pemeriksaan ANC Terpadu',
      category: 'Pemeriksaan ANC',
      duration: '05:45',
      description: 'Penjelasan ringkas mengenai 10 komponen pemeriksaan kehamilan terpadu (K1–K6) yang penting dilengkapi ibu hamil.',
      url: 'https://www.youtube.com/watch?v=2g811Eo7K8U',
      sourceLabel: 'Tim Edukasi HiBumil'
    },
    {
      id: 'vid-3',
      title: 'Menjaga Kesehatan Mental Ibu Hamil & Dukungan Pasangan',
      category: 'Kesehatan Psikologis',
      duration: '06:15',
      description: 'Tips menjaga suasana hati tetap tenang, mengenali pemicu stres kehamilan, serta komunikasi positif bersama pasangan.',
      url: 'https://www.youtube.com/watch?v=inpok4MKVLM',
      sourceLabel: 'Tim Edukasi HiBumil'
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
      question: 'Manakah kondisi berikut yang termasuk tanda bahaya kehamilan sehingga ibu harus segera memeriksakan diri?',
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
      question: 'Apa langkah tepat ketika ibu hamil merasa cemas berlebihan atau suasana hati menurun selama beberapa hari?',
      options: [
        'Memendam perasaan sendiri agar tidak merepotkan pasangan',
        'Mencatat kondisi psikologis di HiBumil, terbuka pada suami, dan berkonsultasi saat ANC bila berlanjut',
        'Mengurangi waktu tidur malam',
        'Melewatkan jadwal pemeriksaan ANC'
      ],
      correctIndex: 1,
      explanation: 'Pencatatan kondisi psikologis rutin, keterbukaan dengan pasangan, dan konsultasi saat ANC membantu menjaga kesejahteraan ibu.'
    },
    {
      id: 'q-5',
      topic: 'Istirahat & Posisi',
      question: 'Posisi tidur yang dianjurkan pada kehamilan trimester 2 dan 3 untuk mengoptimalkan aliran darah ke plasenta dan janin adalah:',
      options: [
        'Telentang lurus sepanjang malam',
        'Miring ke kiri dengan bantal penyangga di antara lutut',
        'Tengkurap dengan bantal keras',
        'Duduk tegak terus-menerus'
      ],
      correctIndex: 1,
      explanation: 'Posisi miring ke kiri mengurangi tekanan rahim pada pembuluh darah besar sehingga aliran darah dan oksigen ke plasenta lebih optimal.'
    },
    {
      id: 'q-6',
      topic: 'Standar 10T ANC',
      question: 'Pemeriksaan LILA (Lingkar Lengan Atas) pada kunjungan ANC bertujuan utama untuk menilai:',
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
        version: '2.0.0',
        lastUpdated: new Date().toISOString()
      },
      users: [],
      psychLogs: [],
      screenings: [],
      ancVisits: [],
      healthLogs: [],
      educationProgress: [],
      quizResults: []
    };
  }

  global.HiBumilSeed = {
    ANC_10T_ITEMS: ANC_10T_ITEMS,
    ARTICLES: ARTICLES,
    VIDEOS: VIDEOS,
    QUIZ_QUESTIONS: QUIZ_QUESTIONS,
    createInitialSeedData: createInitialSeedData,
    isoDateOffset: isoDateOffset
  };
})(window);
