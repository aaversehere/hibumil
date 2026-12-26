/* ==========================================================================
   HiBumil — Edukasi (Video, Artikel, Kuis + Upload Video Tenaga Kesehatan)
   ========================================================================== */
(function (global) {
  var currentTab = 'videos';
  var selectedCategory = 'Semua';
  var quizState = { started: false, currentIdx: 0, answers: {}, submitted: false, lastScore: 0 };

  function pauseOtherVideos(activeVideoEl) {
    document.querySelectorAll('video.edu-video-element').forEach(function (vid) {
      if (vid !== activeVideoEl && !vid.paused) vid.pause();
    });
  }

  function renderVideoPlayerHtml(v) {
    var esc = global.HiBumilStore.esc;
    var vs = global.HiBumilVideoStore;

    if (v.sourceType === 'indexeddb' && v.blobId) {
      return (
        '<div class="video-player-wrap">' +
        '  <video class="edu-video-element" controls playsinline preload="metadata" data-idb-video="' + esc(v.blobId) + '"></video>' +
        '</div>'
      );
    }

    if (v.sourceType === 'url' && v.videoUrl) {
      var parsed = vs ? vs.parseEmbedUrl(v.videoUrl) : { kind: 'video', src: v.videoUrl };
      if (parsed.kind === 'iframe') {
        return '<div class="video-embed-frame"><iframe src="' + esc(parsed.embedUrl) + '" allow="autoplay; encrypted-media; fullscreen" allowfullscreen loading="lazy" title="' + esc(v.title) + '"></iframe></div>';
      }
      if (parsed.kind === 'external') {
        return '<div class="card-subtle" style="text-align:center;margin-bottom:10px;"><a class="btn btn-primary btn-sm" href="' + esc(parsed.src) + '" target="_blank" rel="noopener">Buka Folder Google Drive</a></div>';
      }
      return '<div class="video-player-wrap"><video class="edu-video-element" controls playsinline preload="metadata"><source src="' + esc(parsed.src) + '" /></video></div>';
    }

    return '<div class="video-player-wrap"><video class="edu-video-element" controls playsinline preload="metadata"><source src="' + esc(v.videoSrc || '') + '" type="video/mp4" /></video></div>';
  }

  function hydrateIndexedDbVideos(rootEl) {
    var vs = global.HiBumilVideoStore;
    if (!vs || !rootEl) return;
    rootEl.querySelectorAll('video[data-idb-video]').forEach(function (vidEl) {
      vs.getVideoObjectUrl(vidEl.getAttribute('data-idb-video')).then(function (objUrl) {
        if (objUrl) vidEl.src = objUrl;
      });
    });
  }

  function openAddVideoModal() {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var mode = 'file';

    var bodyHtml =
      '<form id="modal-add-video-form">' +
      '  <div class="tab-bar">' +
      '    <button type="button" class="tab-btn active" data-vid-src-mode="file">Upload File (MP4/WebM)</button>' +
      '    <button type="button" class="tab-btn" data-vid-src-mode="url">Link Google Drive / URL</button>' +
      '  </div>' +
      '  <div class="form-group"><label class="form-label">Judul Video</label><input class="form-control" id="nv-title" type="text" required /></div>' +
      '  <div class="form-grid">' +
      '    <div class="form-group"><label class="form-label">Kategori</label><input class="form-control" id="nv-cat" type="text" value="Edukasi" required /></div>' +
      '    <div class="form-group"><label class="form-label">Durasi</label><input class="form-control" id="nv-dur" type="text" placeholder="02:15" /></div>' +
      '  </div>' +
      '  <div id="nv-file-group" class="form-group"><label class="form-label">File Video</label><input class="form-control" id="nv-file" type="file" accept="video/mp4,video/webm,video/*" /></div>' +
      '  <div id="nv-url-group" class="form-group hidden"><label class="form-label">URL Video / Google Drive</label><input class="form-control" id="nv-url" type="url" placeholder="https://drive.google.com/file/d/.../view" /></div>' +
      '  <div class="form-group"><label class="form-label">Deskripsi</label><textarea class="form-control" id="nv-desc"></textarea></div>' +
      '  <div id="nv-err" class="alert alert-danger hidden" style="margin-bottom:10px;"></div>' +
      '  <button type="submit" id="nv-submit-btn" class="btn btn-primary" style="width:100%;">Simpan Video</button>' +
      '</form>';

    ui.openModal('Tambah Video Edukasi', bodyHtml, function (slot) {
      var fileGroup = slot.querySelector('#nv-file-group');
      var urlGroup = slot.querySelector('#nv-url-group');
      var errBox = slot.querySelector('#nv-err');
      var submitBtn = slot.querySelector('#nv-submit-btn');

      slot.querySelectorAll('[data-vid-src-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          mode = btn.getAttribute('data-vid-src-mode');
          slot.querySelectorAll('[data-vid-src-mode]').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          fileGroup.classList.toggle('hidden', mode !== 'file');
          urlGroup.classList.toggle('hidden', mode !== 'url');
        });
      });

      slot.querySelector('#modal-add-video-form').addEventListener('submit', function (e) {
        e.preventDefault();
        errBox.classList.add('hidden');
        var title = slot.querySelector('#nv-title').value.trim();
        var cat = slot.querySelector('#nv-cat').value.trim();
        var dur = slot.querySelector('#nv-dur').value.trim() || '-';
        var desc = slot.querySelector('#nv-desc').value.trim();

        if (mode === 'file') {
          var file = slot.querySelector('#nv-file').files[0];
          if (!file) { errBox.textContent = 'Pilih file video terlebih dahulu.'; errBox.classList.remove('hidden'); return; }
          var blobId = 'blob-' + Date.now().toString(36);
          submitBtn.disabled = true;
          submitBtn.textContent = 'Menyimpan...';
          global.HiBumilVideoStore.saveVideoBlob(blobId, file)
            .then(function () {
              var res = store.addCustomVideo({ title: title, category: cat, duration: dur, description: desc, sourceType: 'indexeddb', blobId: blobId });
              if (!res.ok) { errBox.textContent = res.message; errBox.classList.remove('hidden'); submitBtn.disabled = false; submitBtn.textContent = 'Simpan Video'; return; }
              ui.closeModal();
              ui.showToast('Video berhasil ditambahkan.');
            })
            .catch(function (err) {
              errBox.textContent = err && err.message ? err.message : 'Gagal menyimpan file video.';
              errBox.classList.remove('hidden');
              submitBtn.disabled = false;
              submitBtn.textContent = 'Simpan Video';
            });
        } else {
          var urlVal = slot.querySelector('#nv-url').value.trim();
          if (!urlVal) { errBox.textContent = 'Masukkan URL video.'; errBox.classList.remove('hidden'); return; }
          var resUrl = store.addCustomVideo({ title: title, category: cat, duration: dur, description: desc, sourceType: 'url', videoUrl: urlVal });
          if (!resUrl.ok) { errBox.textContent = resUrl.message; errBox.classList.remove('hidden'); return; }
          ui.closeModal();
          ui.showToast('Video berhasil ditambahkan.');
        }
      });
    });
  }

  function render(container) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;
    var user = store.getCurrentUser();
    if (!user) return;

    var isPasien = user.role === 'bumil';
    var isNakes = user.role === 'nakes';
    var nurseStrip = isNakes ? ui.renderPatientSelectorStrip() : '';
    var bumilId = store.getEffectiveBumilId();
    var bumil = bumilId ? store.getUserById(bumilId) : null;
    var allVideos = store.getAllVideos();

    var eduStats = bumil
      ? store.getEducationStats(bumil.id)
      : { doneArticles: 0, totalArticles: (global.HiBumilSeed.ARTICLES || []).length, doneVideos: 0, totalVideos: allVideos.length, pct: 0, quizCount: 0, latestQuiz: null };

    var headerAction = isNakes
      ? '<button type="button" id="btn-nakes-add-video" class="btn btn-primary btn-sm">+ Tambah Video</button>'
      : (bumil ? '<span class="badge badge-pink">' + eduStats.pct + '% selesai</span>' : '');

    var progressCard =
      '<div class="card">' +
      '  <div class="card-header" style="margin-bottom:10px;">' +
      '    <div>' +
      '      <h2 class="card-title">Materi Edukasi</h2>' +
      '      <p class="card-subtitle">' + (bumil ? eduStats.doneVideos + '/' + eduStats.totalVideos + ' video &bull; ' + eduStats.doneArticles + '/' + eduStats.totalArticles + ' artikel' : allVideos.length + ' video &bull; ' + eduStats.totalArticles + ' artikel') + '</p>' +
      '    </div>' +
      headerAction +
      '  </div>' +
      (bumil ? '<div class="progress-track" style="margin-bottom:12px;"><div class="progress-fill" style="width:' + eduStats.pct + '%;"></div></div>' : '') +
      '  <div class="tab-bar" style="margin-bottom:0;">' +
      '    <button type="button" class="tab-btn ' + (currentTab === 'videos' ? 'active' : '') + '" data-edu-tab="videos">Video (' + allVideos.length + ')</button>' +
      '    <button type="button" class="tab-btn ' + (currentTab === 'articles' ? 'active' : '') + '" data-edu-tab="articles">Artikel (' + eduStats.totalArticles + ')</button>' +
      '    <button type="button" class="tab-btn ' + (currentTab === 'quiz' ? 'active' : '') + '" data-edu-tab="quiz">Kuis</button>' +
      '  </div>' +
      '</div>';

    var bodyHtml = currentTab === 'videos'
      ? renderVideosSection(allVideos, bumil ? bumil.id : null, isPasien, isNakes)
      : currentTab === 'articles'
      ? renderArticlesSection(bumil ? bumil.id : null, isPasien)
      : renderQuizSection(bumil, isPasien);

    container.innerHTML = '<div class="stack-md">' + nurseStrip + progressCard + bodyHtml + '</div>';
    ui.bindPatientSelectorStrip(container);

    var addVidBtn = document.getElementById('btn-nakes-add-video');
    if (addVidBtn) addVidBtn.addEventListener('click', openAddVideoModal);

    container.querySelectorAll('[data-edu-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () { currentTab = btn.getAttribute('data-edu-tab'); render(container); });
    });

    if (currentTab === 'videos') {
      hydrateIndexedDbVideos(container);
      bindVideosEvents(container, allVideos, bumil ? bumil.id : null, isPasien, isNakes);
    } else if (currentTab === 'articles') {
      bindArticlesEvents(container, bumil ? bumil.id : null, isPasien);
    } else {
      bindQuizEvents(container, isPasien);
    }
  }

  function renderVideosSection(videos, bumilId, isPasien, isNakes) {
    var store = global.HiBumilStore;
    var esc = store.esc;

    var cards = videos.map(function (v) {
      var done = bumilId ? store.isEducationItemCompleted(bumilId, 'video', v.id) : false;
      var action = isPasien && bumilId
        ? '<button type="button" class="btn ' + (done ? 'btn-soft' : 'btn-primary') + ' btn-sm" data-toggle-edu-vid="' + esc(v.id) + '" data-title="' + esc(v.title) + '">' + (done ? 'Selesai' : 'Tandai Selesai') + '</button>'
        : (bumilId ? '<span class="badge ' + (done ? 'badge-sage' : 'badge-cream') + '">' + (done ? 'Ditonton' : 'Belum') + '</span>' : '');

      var delBtn = isNakes && v.isCustom
        ? '<button type="button" class="btn btn-outline btn-sm" style="color:var(--danger-solid);" data-del-custom-vid="' + esc(v.id) + '">Hapus</button>'
        : '';

      return (
        '<div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">' +
        '  <div>' +
        '    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap;">' +
        '      <span class="badge ' + (v.isCustom ? 'badge-sage' : 'badge-pink') + '">' + esc(v.category) + '</span>' +
        '      <span style="font-size:11.5px;color:var(--text-muted);">' + esc(v.duration) + '</span>' +
        '    </div>' +
        renderVideoPlayerHtml(v) +
        '    <h3 class="card-title" style="margin-bottom:4px;font-size:14.8px;">' + esc(v.title) + '</h3>' +
        '    <p style="font-size:12.8px;color:var(--text-secondary);margin:0;">' + esc(v.description || '') + '</p>' +
        '  </div>' +
        '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '    <div style="display:flex;gap:6px;"><button type="button" class="btn btn-outline btn-sm" data-play-vid="' + esc(v.id) + '">Detail</button>' + delBtn + '</div>' +
        action +
        '  </div>' +
        '</div>'
      );
    }).join('');

    return '<div class="grid-2">' + cards + '</div>';
  }

  function bindVideosEvents(container, videos, bumilId, isPasien, isNakes) {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var esc = store.esc;

    container.querySelectorAll('video.edu-video-element').forEach(function (vidEl) {
      vidEl.addEventListener('play', function () { pauseOtherVideos(vidEl); });
    });

    container.querySelectorAll('[data-play-vid]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var v = videos.find(function (item) { return item.id === btn.getAttribute('data-play-vid'); });
        if (!v) return;
        pauseOtherVideos(null);
        var ptsHtml = Array.isArray(v.points) && v.points.length
          ? '<ul style="margin:0;padding-left:18px;font-size:13.2px;display:flex;flex-direction:column;gap:6px;">' +
            v.points.map(function (pt) { return '<li>' + esc(pt) + '</li>'; }).join('') +
            '</ul>'
          : '';
        ui.openModal(
          v.title,
          '<div class="stack-sm">' + renderVideoPlayerHtml(v) + '<p style="margin:0;font-size:13.2px;color:var(--text-secondary);">' + esc(v.description || '') + '</p>' + ptsHtml + '</div>',
          function (slot) { hydrateIndexedDbVideos(slot); }
        );
      });
    });

    if (isPasien && bumilId) {
      container.querySelectorAll('[data-toggle-edu-vid]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var res = store.toggleEducationItem(bumilId, 'video', btn.getAttribute('data-toggle-edu-vid'), btn.getAttribute('data-title'));
          if (res.ok) ui.showToast(res.completed ? 'Ditandai selesai.' : 'Dibatalkan.');
        });
      });
    }

    if (isNakes) {
      container.querySelectorAll('[data-del-custom-vid]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var res = store.deleteCustomVideo(btn.getAttribute('data-del-custom-vid'));
          ui.showToast(res.ok ? 'Video dihapus.' : res.message);
        });
      });
    }
  }

  function renderArticlesSection(bumilId, isPasien) {
    var store = global.HiBumilStore;
    var esc = store.esc;
    var articles = global.HiBumilSeed.ARTICLES || [];
    var categories = ['Semua'];
    articles.forEach(function (a) { if (categories.indexOf(a.category) < 0) categories.push(a.category); });

    var filterBtns = categories.map(function (cat) {
      return '<button type="button" class="btn ' + (selectedCategory === cat ? 'btn-soft' : 'btn-outline') + ' btn-sm" data-art-cat="' + esc(cat) + '">' + esc(cat) + '</button>';
    }).join('');

    var filtered = selectedCategory === 'Semua' ? articles : articles.filter(function (a) { return a.category === selectedCategory; });

    var cards = filtered.map(function (art) {
      var done = bumilId ? store.isEducationItemCompleted(bumilId, 'article', art.id) : false;
      var action = isPasien && bumilId
        ? '<button type="button" class="btn ' + (done ? 'btn-soft' : 'btn-primary') + ' btn-sm" data-toggle-edu-art="' + esc(art.id) + '" data-title="' + esc(art.title) + '">' + (done ? 'Selesai' : 'Tandai') + '</button>'
        : (bumilId ? '<span class="badge ' + (done ? 'badge-sage' : 'badge-cream') + '">' + (done ? 'Dibaca' : 'Belum') + '</span>' : '');
      return (
        '<div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">' +
        '  <div>' +
        '    <div style="display:flex;justify-content:space-between;gap:6px;margin-bottom:6px;"><span class="badge badge-pink">' + esc(art.category) + '</span><span style="font-size:11.5px;color:var(--text-muted);">' + esc(art.readTime) + '</span></div>' +
        '    <h3 class="card-title" style="margin-bottom:4px;font-size:14.8px;">' + esc(art.title) + '</h3>' +
        '    <p style="margin:0;font-size:12.8px;color:var(--text-secondary);">' + esc(art.summary) + '</p>' +
        '  </div>' +
        '  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;"><button type="button" class="btn btn-outline btn-sm" data-read-art="' + esc(art.id) + '">Baca</button>' + action + '</div>' +
        '</div>'
      );
    }).join('');

    return '<div class="stack-md"><div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;">' + filterBtns + '</div><div class="grid-2">' + cards + '</div></div>';
  }

  function bindArticlesEvents(container, bumilId, isPasien) {
    var store = global.HiBumilStore;
    var esc = store.esc;
    var ui = global.HiBumilUI;
    var articles = global.HiBumilSeed.ARTICLES || [];

    container.querySelectorAll('[data-art-cat]').forEach(function (btn) {
      btn.addEventListener('click', function () { selectedCategory = btn.getAttribute('data-art-cat'); render(container); });
    });
    container.querySelectorAll('[data-read-art]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var art = articles.find(function (a) { return a.id === btn.getAttribute('data-read-art'); });
        if (!art) return;
        ui.openModal(
          art.title,
          '<div class="stack-sm"><span class="badge badge-pink">' + esc(art.category) + '</span><p style="margin:0;font-size:13.5px;color:var(--text-secondary);">' + esc(art.summary) + '</p><ul style="margin:0;padding-left:18px;font-size:13.5px;display:flex;flex-direction:column;gap:7px;">' +
          art.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') +
          '</ul></div>'
        );
      });
    });
    if (isPasien && bumilId) {
      container.querySelectorAll('[data-toggle-edu-art]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var res = store.toggleEducationItem(bumilId, 'article', btn.getAttribute('data-toggle-edu-art'), btn.getAttribute('data-title'));
          if (res.ok) ui.showToast(res.completed ? 'Ditandai selesai.' : 'Dibatalkan.');
        });
      });
    }
  }

  function renderQuizSection(bumil, isPasien) {
    var store = global.HiBumilStore;
    var esc = store.esc;
    var questions = global.HiBumilSeed.QUIZ_QUESTIONS || [];
    var pastResults = bumil ? store.getQuizResultsForBumil(bumil.id) : [];

    var historyHtml =
      '<div class="card">' +
      '  <div class="card-header"><h3 class="card-title">Riwayat Nilai Kuis</h3></div>' +
      (pastResults.length
        ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Nama</th><th>Skor</th></tr></thead><tbody>' +
          pastResults.map(function (r) {
            var pct = Math.round((r.score / r.total) * 100);
            return '<tr><td>' + esc(r.date) + '</td><td>' + esc(r.userName) + '</td><td><span class="badge ' + (pct >= 75 ? 'badge-sage' : 'badge-amber') + '">' + r.score + '/' + r.total + '</span></td></tr>';
          }).join('') +
          '</tbody></table></div>'
        : '<p style="margin:0;color:var(--text-muted);font-size:13px;">Belum ada hasil kuis.</p>') +
      '</div>';

    if (!isPasien) return '<div class="stack-md">' + historyHtml + '</div>';

    if (!quizState.started) {
      return (
        '<div class="stack-md">' +
        '  <div class="card"><h3 class="card-title" style="margin-bottom:6px;">Kuis Kehamilan (' + questions.length + ' soal)</h3><p style="font-size:13.2px;color:var(--text-secondary);margin:0 0 12px;">Evaluasi pemahaman ANC 10T, TTD, tanda bahaya, baby blues, dan senam ibu hamil.</p><button type="button" id="btn-start-quiz" class="btn btn-primary btn-sm">Mulai Kuis</button></div>' +
        historyHtml +
        '</div>'
      );
    }

    if (quizState.submitted) {
      var reviews = questions.map(function (q, idx) {
        var isRight = quizState.answers[q.id] === q.correctIndex;
        return '<div class="card-subtle" style="margin-bottom:8px;"><div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:3px;"><strong>' + (idx + 1) + '. ' + esc(q.question) + '</strong><span class="badge ' + (isRight ? 'badge-sage' : 'badge-coral') + '">' + (isRight ? 'Benar' : 'Salah') + '</span></div><div style="font-size:12.5px;color:var(--text-secondary);">' + esc(q.explanation) + '</div></div>';
      }).join('');
      return '<div class="stack-md"><div class="card"><div class="card-header"><h3 class="card-title">Skor: ' + quizState.lastScore + '/' + questions.length + '</h3><button type="button" id="btn-retry-quiz" class="btn btn-primary btn-sm">Ulangi</button></div>' + reviews + '</div>' + historyHtml + '</div>';
    }

    var q = questions[quizState.currentIdx];
    var sel = quizState.answers[q.id];
    var answered = sel !== undefined;
    var pct = Math.round(((quizState.currentIdx + 1) / questions.length) * 100);
    var optsHtml = q.options.map(function (opt, idx) {
      var cls = 'quiz-opt';
      if (answered) { if (idx === q.correctIndex) cls += ' correct'; else if (idx === sel) cls += ' wrong'; }
      return '<button type="button" class="' + cls + '" data-quiz-opt="' + idx + '" ' + (answered ? 'disabled' : '') + '><span class="badge badge-cream">' + String.fromCharCode(65 + idx) + '</span><span>' + esc(opt) + '</span></button>';
    }).join('');

    return (
      '<div class="card">' +
      '  <div style="display:flex;justify-content:space-between;margin-bottom:8px;"><span class="badge badge-pink">' + esc(q.topic) + '</span><span style="font-size:12.5px;color:var(--text-muted);">' + (quizState.currentIdx + 1) + '/' + questions.length + '</span></div>' +
      '  <div class="progress-track" style="margin-bottom:14px;"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
      '  <h3 class="card-title" style="margin-bottom:12px;">' + esc(q.question) + '</h3>' +
      optsHtml +
      (answered ? '<div class="alert ' + (sel === q.correctIndex ? 'alert-success' : 'alert-warn') + '" style="margin-top:10px;">' + esc(q.explanation) + '</div>' : '') +
      '  <div style="display:flex;justify-content:space-between;margin-top:14px;"><button type="button" id="btn-cancel-quiz" class="btn btn-outline btn-sm">Batal</button>' +
      (answered ? (quizState.currentIdx < questions.length - 1 ? '<button type="button" id="btn-next-q" class="btn btn-primary btn-sm">Lanjut</button>' : '<button type="button" id="btn-finish-quiz" class="btn btn-primary btn-sm">Simpan</button>') : '') +
      '  </div>' +
      '</div>'
    );
  }

  function bindQuizEvents(container, isPasien) {
    if (!isPasien) return;
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var questions = global.HiBumilSeed.QUIZ_QUESTIONS || [];

    var sBtn = document.getElementById('btn-start-quiz');
    if (sBtn) sBtn.addEventListener('click', function () { quizState = { started: true, currentIdx: 0, answers: {}, submitted: false, lastScore: 0 }; render(container); });
    var rBtn = document.getElementById('btn-retry-quiz');
    if (rBtn) rBtn.addEventListener('click', function () { quizState = { started: true, currentIdx: 0, answers: {}, submitted: false, lastScore: 0 }; render(container); });
    var cBtn = document.getElementById('btn-cancel-quiz');
    if (cBtn) cBtn.addEventListener('click', function () { quizState = { started: false, currentIdx: 0, answers: {}, submitted: false, lastScore: 0 }; render(container); });
    container.querySelectorAll('[data-quiz-opt]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var q = questions[quizState.currentIdx];
        quizState.answers[q.id] = Number(btn.getAttribute('data-quiz-opt'));
        render(container);
      });
    });
    var nBtn = document.getElementById('btn-next-q');
    if (nBtn) nBtn.addEventListener('click', function () { quizState.currentIdx += 1; render(container); });
    var fBtn = document.getElementById('btn-finish-quiz');
    if (fBtn) fBtn.addEventListener('click', function () {
      var score = 0;
      questions.forEach(function (q) { if (quizState.answers[q.id] === q.correctIndex) score++; });
      quizState.lastScore = score;
      quizState.submitted = true;
      store.saveQuizResult(score, questions.length);
      ui.showToast('Skor: ' + score + '/' + questions.length);
      render(container);
    });
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.education = { render: render };
})(window);
