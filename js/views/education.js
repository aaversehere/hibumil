/* ==========================================================================
   HiBumil — Modul Edukasi Kehamilan (Video Edukasi MP4, Artikel & Kuis)
   • Panel Pasien ('bumil'): Menonton Video Edukasi, membaca Artikel, mencentang progres & mengisi Kuis
   • Panel Suami ('suami'): Menonton Video Edukasi & melihat progres edukasi istri (Read-Only)
   • Panel Perawat ('perawat'): Read-Only memonitoring progres edukasi & hasil kuis ibu
   ========================================================================== */
(function (global) {
  var currentTab = 'videos'; // Default to 'videos' so Video Edukasi is front and center
  var selectedCategory = 'Semua';

  var quizState = {
    started: false,
    currentIdx: 0,
    answers: {},
    submitted: false,
    lastScore: 0
  };

  function pauseOtherVideos(activeVideoEl) {
    document.querySelectorAll('video.edu-video-element').forEach(function (vid) {
      if (vid !== activeVideoEl && !vid.paused) {
        vid.pause();
      }
    });
  }

  function render(container) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;
    var user = store.getCurrentUser();
    if (!user) return;

    var isPasien = user.role === 'bumil';
    var isSuami = user.role === 'suami';
    var nurseStrip = user.role === 'perawat' ? ui.renderPatientSelectorStrip() : '';

    var bumilId = store.getEffectiveBumilId();
    var bumil = bumilId ? store.getUserById(bumilId) : null;

    if (user.role === 'perawat' && !bumil) {
      container.innerHTML = '<div class="alert alert-info"><span>Belum ada pasien Ibu Hamil terdaftar untuk dimonitoring.</span></div>';
      return;
    }

    var eduStats = bumil
      ? store.getEducationStats(bumil.id)
      : {
          doneArticles: 0,
          totalArticles: (global.HiBumilSeed.ARTICLES || []).length,
          doneVideos: 0,
          totalVideos: (global.HiBumilSeed.VIDEOS || []).length,
          doneTotal: 0,
          totalItems: (global.HiBumilSeed.ARTICLES || []).length + (global.HiBumilSeed.VIDEOS || []).length,
          pct: 0,
          quizCount: 0,
          latestQuiz: null
        };

    var unlinkedSuamiNotice = isSuami && !bumil
      ? '<div class="alert alert-info"><span><strong>Video Edukasi Siap Ditonton:</strong> Anda sudah dapat menonton seluruh Video Edukasi &amp; membaca panduan kehamilan. Tautkan <strong>Kode Koneksi</strong> dari istri di menu <em>Perkembangan Istri</em> untuk ikut melihat progres belajar istri Anda.</span></div>'
      : '';

    var headerTitle = bumil
      ? 'Edukasi &amp; Video Kehamilan &mdash; ' + esc(bumil.name)
      : 'Ruang Video &amp; Panduan Edukasi Suami';

    var subtitleHtml = bumil
      ? 'Video dipelajari: <strong>' + eduStats.doneVideos + '/' + eduStats.totalVideos + '</strong> &bull; ' +
        'Artikel dipelajari: <strong>' + eduStats.doneArticles + '/' + eduStats.totalArticles + '</strong> &bull; ' +
        'Kuis diselesaikan: <strong>' + eduStats.quizCount + ' kali</strong>' +
        (eduStats.latestQuiz ? ' (Skor terakhir: ' + eduStats.latestQuiz.score + '/' + eduStats.latestQuiz.total + ')' : '')
      : 'Tonton video edukasi resmi HiBumil untuk mendampingi kesehatan fisik, pencegahan anemia, dan persiapan laktasi istri.';

    var progressCardHtml =
      '<div class="card">' +
      '  <div class="card-header" style="margin-bottom:10px;">' +
      '    <div>' +
      '      <h2 class="card-title">' + headerTitle + '</h2>' +
      '      <p class="card-subtitle">' + subtitleHtml + '</p>' +
      '    </div>' +
      (bumil
        ? '<span class="badge ' + (eduStats.pct >= 60 ? 'badge-sage' : 'badge-pink') + '">' + eduStats.pct + '% Selesai</span>'
        : '<span class="badge badge-amber">Panel Suami</span>') +
      '  </div>' +
      (bumil
        ? '<div class="progress-track" style="margin-bottom:14px;"><div class="progress-fill" style="width:' + eduStats.pct + '%;"></div></div>'
        : '') +
      '  <div class="tab-bar" style="margin-bottom:0;">' +
      '    <button type="button" class="tab-btn ' + (currentTab === 'videos' ? 'active' : '') + '" data-edu-tab="videos">Video Edukasi (' + (bumil ? eduStats.doneVideos + '/' + eduStats.totalVideos : eduStats.totalVideos) + ')</button>' +
      '    <button type="button" class="tab-btn ' + (currentTab === 'articles' ? 'active' : '') + '" data-edu-tab="articles">Artikel Panduan (' + (bumil ? eduStats.doneArticles + '/' + eduStats.totalArticles : eduStats.totalArticles) + ')</button>' +
      '    <button type="button" class="tab-btn ' + (currentTab === 'quiz' ? 'active' : '') + '" data-edu-tab="quiz">Kuis Edukasi Kehamilan</button>' +
      '  </div>' +
      '</div>';

    var contentHtml = '';
    if (currentTab === 'videos') {
      contentHtml = renderVideosSection(bumil ? bumil.id : null, isPasien);
    } else if (currentTab === 'articles') {
      contentHtml = renderArticlesSection(bumil ? bumil.id : null, isPasien);
    } else {
      contentHtml = renderQuizSection(user, bumil, isPasien);
    }

    container.innerHTML =
      '<div class="stack-md">' +
      nurseStrip +
      unlinkedSuamiNotice +
      progressCardHtml +
      contentHtml +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    container.querySelectorAll('[data-edu-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentTab = btn.getAttribute('data-edu-tab');
        render(container);
      });
    });

    if (currentTab === 'videos') {
      bindVideosEvents(container, bumil ? bumil.id : null, isPasien);
    } else if (currentTab === 'articles') {
      bindArticlesEvents(container, bumil ? bumil.id : null, isPasien);
    } else {
      bindQuizEvents(container, isPasien);
    }
  }

  function renderVideosSection(bumilId, isPasien) {
    var store = global.HiBumilStore;
    var esc = store.esc;
    var videos = global.HiBumilSeed.VIDEOS || [];

    var videoCards = videos
      .map(function (v) {
        var done = bumilId ? store.isEducationItemCompleted(bumilId, 'video', v.id) : false;
        var statusOrActionHtml = '';
        if (isPasien && bumilId) {
          statusOrActionHtml =
            '<button type="button" class="btn ' + (done ? 'btn-soft' : 'btn-primary') + ' btn-sm" data-toggle-edu-vid="' + esc(v.id) + '" data-title="' + esc(v.title) + '">' +
            (done ? '✓ Sudah Ditonton' : 'Tandai Selesai Ditonton') +
            '</button>';
        } else if (bumilId) {
          statusOrActionHtml =
            '<span class="badge ' + (done ? 'badge-sage' : 'badge-cream') + '">' +
            (done ? '✓ Sudah Ditonton Ibu' : 'Belum Ditonton Ibu') +
            '</span>';
        }

        var pointsPreview = Array.isArray(v.points) && v.points.length
          ? '<ul style="margin:0 0 12px;padding-left:18px;font-size:13px;color:var(--text-main);display:flex;flex-direction:column;gap:4px;">' +
            v.points.slice(0, 2).map(function (pt) { return '<li>' + esc(pt) + '</li>'; }).join('') +
            '</ul>'
          : '';

        return (
          '<div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">' +
          '  <div>' +
          '    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
          '      <span class="badge badge-pink">' + esc(v.category) + '</span>' +
          '      <span style="font-size:12px;font-weight:700;color:var(--text-muted);">▶ Durasi ' + esc(v.duration) + ' &bull; ' + esc(v.sourceLabel) + '</span>' +
          '    </div>' +
          '    <div class="video-player-wrap">' +
          '      <video class="edu-video-element" controls playsinline preload="metadata" data-vid-player="' + esc(v.id) + '">' +
          '        <source src="' + esc(v.videoSrc) + '" type="video/mp4" />' +
          '        Browser Anda tidak mendukung pemutar video HTML5.' +
          '      </video>' +
          '    </div>' +
          '    <h3 class="card-title" style="margin-bottom:6px;">' + esc(v.title) + '</h3>' +
          '    <p style="font-size:13.5px;color:var(--text-secondary);margin:0 0 10px;">' + esc(v.description) + '</p>' +
          pointsPreview +
          '  </div>' +
          '  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;">' +
          '    <button type="button" class="btn btn-outline btn-sm" data-play-vid="' + esc(v.id) + '">Buka Pemutar &amp; Poin Lengkap</button>' +
          statusOrActionHtml +
          '  </div>' +
          '</div>'
        );
      })
      .join('');

    return '<div class="grid-2">' + videoCards + '</div>';
  }

  function bindVideosEvents(container, bumilId, isPasien) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;
    var videos = global.HiBumilSeed.VIDEOS || [];

    container.querySelectorAll('video.edu-video-element').forEach(function (vidEl) {
      vidEl.addEventListener('play', function () {
        pauseOtherVideos(vidEl);
      });
    });

    container.querySelectorAll('[data-play-vid]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var v = videos.find(function (item) { return item.id === btn.getAttribute('data-play-vid'); });
        if (!v) return;
        pauseOtherVideos(null);

        var pointsHtml = Array.isArray(v.points) && v.points.length
          ? '<div class="card-cream">' +
            '  <div style="font-weight:800;margin-bottom:8px;">Poin Penting Video Edukasi:</div>' +
            '  <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:7px;font-size:13.5px;">' +
            v.points.map(function (pt) { return '<li>' + esc(pt) + '</li>'; }).join('') +
            '  </ul>' +
            '</div>'
          : '';

        ui.openModal(
          v.title,
          '<div class="stack-sm">' +
          '  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '    <span class="badge badge-pink">' + esc(v.category) + '</span>' +
          '    <span style="font-size:12.5px;color:var(--text-muted);">Durasi: ' + esc(v.duration) + ' &bull; ' + esc(v.sourceLabel) + '</span>' +
          '  </div>' +
          '  <div class="video-player-wrap" style="margin-bottom:4px;">' +
          '    <video class="edu-video-element" controls autoplay playsinline preload="metadata">' +
          '      <source src="' + esc(v.videoSrc) + '" type="video/mp4" />' +
          '      Browser Anda tidak mendukung pemutar video HTML5.' +
          '    </video>' +
          '  </div>' +
          '  <p style="margin:4px 0;font-size:13.8px;color:var(--text-secondary);">' + esc(v.description) + '</p>' +
          pointsHtml +
          '</div>'
        );
      });
    });

    if (isPasien && bumilId) {
      container.querySelectorAll('[data-toggle-edu-vid]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-toggle-edu-vid');
          var title = btn.getAttribute('data-title');
          var res = store.toggleEducationItem(bumilId, 'video', id, title);
          if (res.ok) {
            ui.showToast(res.completed ? 'Video ditandai selesai ditonton!' : 'Status video dibatalkan.');
          }
        });
      });
    }
  }

  function renderArticlesSection(bumilId, isPasien) {
    var store = global.HiBumilStore;
    var esc = store.esc;
    var articles = global.HiBumilSeed.ARTICLES || [];
    var categories = ['Semua'];
    articles.forEach(function (a) {
      if (categories.indexOf(a.category) < 0) categories.push(a.category);
    });

    var filterBtns = categories
      .map(function (cat) {
        return (
          '<button type="button" class="btn ' + (selectedCategory === cat ? 'btn-soft' : 'btn-outline') + ' btn-sm" data-art-cat="' + esc(cat) + '">' +
          esc(cat) +
          '</button>'
        );
      })
      .join('');

    var filtered = selectedCategory === 'Semua'
      ? articles
      : articles.filter(function (a) { return a.category === selectedCategory; });

    var cards = filtered
      .map(function (art) {
        var done = bumilId ? store.isEducationItemCompleted(bumilId, 'article', art.id) : false;
        var badgeCls = art.category.indexOf('Bahaya') >= 0
          ? 'badge-coral'
          : art.category.indexOf('Psikologis') >= 0
          ? 'badge-lavender'
          : art.category.indexOf('Keluarga') >= 0
          ? 'badge-amber'
          : 'badge-pink';

        var actionHtml = '';
        if (isPasien && bumilId) {
          actionHtml =
            '<button type="button" class="btn ' + (done ? 'btn-soft' : 'btn-primary') + ' btn-sm" data-toggle-edu-art="' + esc(art.id) + '" data-title="' + esc(art.title) + '">' +
            (done ? '✓ Sudah Dipelajari' : 'Tandai Selesai Dipelajari') +
            '</button>';
        } else if (bumilId) {
          actionHtml =
            '<span class="badge ' + (done ? 'badge-sage' : 'badge-cream') + '">' + (done ? '✓ Sudah Dipelajari Ibu' : 'Belum Dipelajari') + '</span>';
        }

        return (
          '<div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">' +
          '  <div>' +
          '    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">' +
          '      <span class="badge ' + badgeCls + '">' + esc(art.category) + '</span>' +
          '      <span style="font-size:12px;color:var(--text-muted);">⏱ ' + esc(art.readTime) + '</span>' +
          '    </div>' +
          '    <h3 class="card-title" style="margin-bottom:6px;">' + esc(art.title) + '</h3>' +
          '    <p style="margin:0 0 10px;font-size:13.5px;color:var(--text-secondary);">' + esc(art.summary) + '</p>' +
          '    <ul style="margin:0;padding-left:18px;font-size:13px;color:var(--text-main);display:flex;flex-direction:column;gap:5px;">' +
          art.points.slice(0, 2).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') +
          '    </ul>' +
          '  </div>' +
          '  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
          '    <button type="button" class="btn btn-outline btn-sm" data-read-art="' + esc(art.id) + '">Baca Lengkap</button>' +
          actionHtml +
          '  </div>' +
          '</div>'
        );
      })
      .join('');

    return (
      '<div class="stack-md">' +
      '  <div style="display:flex;flex-wrap:wrap;gap:8px;">' + filterBtns + '</div>' +
      '  <div class="grid-2">' + cards + '</div>' +
      '</div>'
    );
  }

  function bindArticlesEvents(container, bumilId, isPasien) {
    var store = global.HiBumilStore;
    var esc = store.esc;
    var ui = global.HiBumilUI;
    var articles = global.HiBumilSeed.ARTICLES || [];

    container.querySelectorAll('[data-art-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        selectedCategory = btn.getAttribute('data-art-cat');
        render(container);
      });
    });

    container.querySelectorAll('[data-read-art]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-read-art');
        var art = articles.find(function (a) { return a.id === id; });
        if (!art) return;
        var body =
          '<div class="stack-sm">' +
          '  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">' +
          '    <span class="badge badge-pink">' + esc(art.category) + '</span>' +
          '    <span style="font-size:12.5px;color:var(--text-muted);">Waktu baca: ' + esc(art.readTime) + '</span>' +
          '  </div>' +
          '  <p style="font-size:14px;color:var(--text-secondary);margin:4px 0;">' + esc(art.summary) + '</p>' +
          '  <div class="card-cream">' +
          '    <div style="font-weight:800;margin-bottom:8px;">Poin Panduan Utama:</div>' +
          '    <ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:8px;font-size:13.8px;">' +
          art.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') +
          '    </ul>' +
          '  </div>' +
          '</div>';
        ui.openModal(art.title, body);
      });
    });

    if (isPasien && bumilId) {
      container.querySelectorAll('[data-toggle-edu-art]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var id = btn.getAttribute('data-toggle-edu-art');
          var title = btn.getAttribute('data-title');
          var res = store.toggleEducationItem(bumilId, 'article', id, title);
          if (res.ok) {
            ui.showToast(res.completed ? 'Artikel ditandai selesai dipelajari!' : 'Status artikel dibatalkan.');
          }
        });
      });
    }
  }

  function renderQuizSection(user, bumil, isPasien) {
    var store = global.HiBumilStore;
    var esc = store.esc;
    var questions = global.HiBumilSeed.QUIZ_QUESTIONS || [];
    var pastResults = bumil ? store.getQuizResultsForBumil(bumil.id) : [];

    var historyHtml =
      '<div class="card">' +
      '  <div class="card-header"><h3 class="card-title">Riwayat Nilai Kuis Edukasi' + (bumil ? ' (' + esc(bumil.name) + ')' : '') + '</h3></div>' +
      (pastResults.length
        ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Nama Ibu</th><th>Skor Pemahaman</th></tr></thead><tbody>' +
          pastResults.map(function (r) {
            var pct = Math.round((r.score / r.total) * 100);
            return (
              '<tr>' +
              '  <td>' + esc(r.date) + '</td>' +
              '  <td><strong>' + esc(r.userName || (bumil ? bumil.name : '-')) + '</strong></td>' +
              '  <td><span class="badge ' + (pct >= 75 ? 'badge-sage' : 'badge-amber') + '">' + r.score + ' / ' + r.total + ' (' + pct + '%)</span></td>' +
              '</tr>'
            );
          }).join('') +
          '</tbody></table></div>'
        : '<p style="margin:0;color:var(--text-muted);font-size:13.5px;">' +
          (bumil ? 'Belum ada kuis edukasi yang dikerjakan oleh ibu.' : 'Tautkan Kode Koneksi Istri untuk melihat riwayat nilai kuis edukasi istri.') +
          '</p>') +
      '</div>';

    if (!isPasien) {
      return '<div class="stack-md">' + historyHtml + '</div>';
    }

    if (!quizState.started) {
      return (
        '<div class="stack-md">' +
        '  <div class="card-pink">' +
        '    <h3 class="card-title" style="margin-bottom:6px;">Kuis Pemahaman Edukasi Kehamilan (' + questions.length + ' Pertanyaan)</h3>' +
        '    <p style="font-size:13.8px;color:var(--text-secondary);margin:0 0 14px;">Isi kuis edukasi seputar pemeriksaan ANC 10T, konsumsi zat besi/TTD, tanda bahaya kehamilan, dan kesehatan psikologis ibu.</p>' +
        '    <button type="button" id="btn-start-quiz" class="btn btn-primary">Mulai Isi Kuis Edukasi</button>' +
        '  </div>' +
        historyHtml +
        '</div>'
      );
    }

    if (quizState.submitted) {
      var pctScore = Math.round((quizState.lastScore / questions.length) * 100);
      var reviewItems = questions
        .map(function (q, idx) {
          var chosen = quizState.answers[q.id];
          var isRight = chosen === q.correctIndex;
          return (
            '<div class="card-cream" style="margin-bottom:10px;">' +
            '  <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px;">' +
            '    <strong>' + (idx + 1) + '. ' + esc(q.question) + '</strong>' +
            '    <span class="badge ' + (isRight ? 'badge-sage' : 'badge-coral') + '">' + (isRight ? 'Benar' : 'Kurang Tepat') + '</span>' +
            '  </div>' +
            '  <div style="font-size:13px;margin-bottom:4px;">Jawaban tepat: <strong>' + esc(q.options[q.correctIndex]) + '</strong></div>' +
            '  <div style="font-size:12.5px;color:var(--text-secondary);">' + esc(q.explanation) + '</div>' +
            '</div>'
          );
        })
        .join('');

      return (
        '<div class="stack-md">' +
        '  <div class="card">' +
        '    <div class="card-header">' +
        '      <div>' +
        '        <h3 class="card-title">Skor Kuis Edukasi Ibu: ' + quizState.lastScore + ' / ' + questions.length + ' (' + pctScore + '%)</h3>' +
        '        <p class="card-subtitle">Skor telah tersimpan dan dapat dilihat pada laporan perkembangan Anda.</p>' +
        '      </div>' +
        '      <button type="button" id="btn-retry-quiz" class="btn btn-primary btn-sm">Kerjakan Ulang</button>' +
        '    </div>' +
        reviewItems +
        '  </div>' +
        historyHtml +
        '</div>'
      );
    }

    var q = questions[quizState.currentIdx];
    var selectedAns = quizState.answers[q.id];
    var answered = selectedAns !== undefined;
    var progressPct = Math.round(((quizState.currentIdx + 1) / questions.length) * 100);

    var optsHtml = q.options
      .map(function (opt, idx) {
        var cls = 'quiz-opt';
        if (answered) {
          if (idx === q.correctIndex) cls += ' correct';
          else if (idx === selectedAns) cls += ' wrong';
        }
        return (
          '<button type="button" class="' + cls + '" data-quiz-opt="' + idx + '" ' + (answered ? 'disabled' : '') + '>' +
          '  <span class="badge badge-cream">' + String.fromCharCode(65 + idx) + '</span>' +
          '  <span>' + esc(opt) + '</span>' +
          '</button>'
        );
      })
      .join('');

    var explanationBox = answered
      ? '<div class="alert ' + (selectedAns === q.correctIndex ? 'alert-success' : 'alert-warn') + '" style="margin-top:12px;">' +
        '  <div><strong>' + (selectedAns === q.correctIndex ? 'Jawaban Tepat!' : 'Pembahasan:') + '</strong> ' + esc(q.explanation) + '</div>' +
        '</div>'
      : '';

    var navBtn = answered
      ? (quizState.currentIdx < questions.length - 1
          ? '<button type="button" id="btn-next-q" class="btn btn-primary">Soal Berikutnya &rarr;</button>'
          : '<button type="button" id="btn-finish-quiz" class="btn btn-primary">Selesai &amp; Simpan Skor</button>')
      : '<span style="font-size:12.5px;color:var(--text-muted);">Pilih salah satu jawaban di atas.</span>';

    return (
      '<div class="stack-md">' +
      '  <div class="card">' +
      '    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">' +
      '      <span class="badge badge-pink">Topik: ' + esc(q.topic) + '</span>' +
      '      <span style="font-size:13px;font-weight:700;color:var(--text-secondary);">Soal ' + (quizState.currentIdx + 1) + ' dari ' + questions.length + '</span>' +
      '    </div>' +
      '    <div class="progress-track" style="margin-bottom:16px;"><div class="progress-fill" style="width:' + progressPct + '%;"></div></div>' +
      '    <h3 class="card-title" style="margin-bottom:14px;">' + esc(q.question) + '</h3>' +
      '    <div>' + optsHtml + '</div>' +
      explanationBox +
      '    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:16px;">' +
      '      <button type="button" id="btn-cancel-quiz" class="btn btn-outline btn-sm">Batal</button>' +
      navBtn +
      '    </div>' +
      '  </div>' +
      '</div>'
    );
  }

  function bindQuizEvents(container, isPasien) {
    if (!isPasien) return;
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var questions = global.HiBumilSeed.QUIZ_QUESTIONS || [];

    var startBtn = document.getElementById('btn-start-quiz');
    if (startBtn) {
      startBtn.addEventListener('click', function () {
        quizState = { started: true, currentIdx: 0, answers: {}, submitted: false, lastScore: 0 };
        render(container);
      });
    }

    var retryBtn = document.getElementById('btn-retry-quiz');
    if (retryBtn) {
      retryBtn.addEventListener('click', function () {
        quizState = { started: true, currentIdx: 0, answers: {}, submitted: false, lastScore: 0 };
        render(container);
      });
    }

    var cancelBtn = document.getElementById('btn-cancel-quiz');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', function () {
        quizState = { started: false, currentIdx: 0, answers: {}, submitted: false, lastScore: 0 };
        render(container);
      });
    }

    container.querySelectorAll('[data-quiz-opt]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var q = questions[quizState.currentIdx];
        quizState.answers[q.id] = Number(btn.getAttribute('data-quiz-opt'));
        render(container);
      });
    });

    var nextBtn = document.getElementById('btn-next-q');
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        quizState.currentIdx += 1;
        render(container);
      });
    }

    var finishBtn = document.getElementById('btn-finish-quiz');
    if (finishBtn) {
      finishBtn.addEventListener('click', function () {
        var score = 0;
        questions.forEach(function (q) {
          if (quizState.answers[q.id] === q.correctIndex) score++;
        });
        quizState.lastScore = score;
        quizState.submitted = true;
        store.saveQuizResult(score, questions.length);
        ui.showToast('Skor kuis edukasi (' + score + '/' + questions.length + ') disimpan!');
        render(container);
      });
    }
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.education = { render: render };
})(window);
