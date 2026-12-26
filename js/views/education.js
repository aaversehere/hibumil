/* ==========================================================================
   HiBumil — Modul Edukasi (Video Edukasi Baru + Upload Video Nakes + Artikel + Kuis)
   • Ibu Hamil: Nonton video, baca artikel, tandai selesai, kerjakan kuis
   • Suami: Edukasi sama seperti Ibu Hamil (nonton video & baca artikel)
   • Tenaga Kesehatan: Bisa TAMBAHKAN file video edukasi (Upload MP4/WebM ke
     IndexedDB atau Link Google Drive/YouTube) & hapus video tambahan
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
        '<div class="video-player-wrap" data-idb-wrap="' + esc(v.blobId) + '">' +
        '  <video class="edu-video-element" controls playsinline preload="metadata" data-idb-video="' + esc(v.blobId) + '"></video>' +
        '  <div class="idb-loading-hint" style="font-size:12px;color:#fff;padding:6px 10px;text-align:center;">Memuat video...</div>' +
        '</div>'
      );
    }

    if (v.sourceType === 'url' && v.videoUrl) {
      var parsed = vs ? vs.parseEmbedUrl(v.videoUrl) : { kind: 'video', src: v.videoUrl };
      if (parsed.kind === 'iframe') {
        return (
          '<div class="video-embed-frame">' +
          '  <iframe src="' + esc(parsed.embedUrl) + '" allow="autoplay; encrypted-media; fullscreen" allowfullscreen loading="lazy" title="' + esc(v.title) + '"></iframe>' +
          '</div>'
        );
      }
      if (parsed.kind === 'external') {
        return (
          '<div class="card-cream" style="text-align:center;margin-bottom:10px;padding:18px;">' +
          '  <div style="font-weight:700;margin-bottom:8px;">Tautan Folder Google Drive</div>' +
          '  <a class="btn btn-primary btn-sm" href="' + esc(parsed.src) + '" target="_blank" rel="noopener">Buka Folder Video di Google Drive</a>' +
          '</div>'
        );
      }
      return (
        '<div class="video-player-wrap">' +
        '  <video class="edu-video-element" controls playsinline preload="metadata">' +
        '    <source src="' + esc(parsed.src) + '" />' +
        '  </video>' +
        '</div>'
      );
    }

    return (
      '<div class="video-player-wrap">' +
      '  <video class="edu-video-element" controls playsinline preload="metadata">' +
      '    <source src="' + esc(v.videoSrc || '') + '" type="video/mp4" />' +
      '    Browser Anda tidak mendukung pemutar video HTML5.' +
      '  </video>' +
      '</div>'
    );
  }

  function hydrateIndexedDbVideos(rootEl) {
    var vs = global.HiBumilVideoStore;
    if (!vs || !rootEl) return;
    rootEl.querySelectorAll('video[data-idb-video]').forEach(function (vidEl) {
      var blobId = vidEl.getAttribute('data-idb-video');
      var wrap = vidEl.parentNode;
      var hint = wrap ? wrap.querySelector('.idb-loading-hint') : null;
      vs.getVideoObjectUrl(blobId).then(function (objUrl) {
        if (!objUrl) {
          if (hint) hint.textContent = 'File video tidak ditemukan di perangkat ini.';
          return;
        }
        vidEl.src = objUrl;
        if (hint && hint.parentNode) hint.parentNode.removeChild(hint);
      });
    });
  }

  function openAddVideoModal() {
    var store = global.HiBumilStore;
    var ui = global.HiBumilUI;
    var mode = 'file';

    var bodyHtml =
      '<form id="modal-add-video-form">' +
      '  <div class="tab-bar" style="margin-bottom:12px;">' +
      '    <button type="button" class="tab-btn active" data-vid-src-mode="file">Upload File Video (MP4/WebM)</button>' +
      '    <button type="button" class="tab-btn" data-vid-src-mode="url">Link Google Drive / URL</button>' +
      '  </div>' +
      '  <div class="form-group"><label class="form-label">Judul Video Edukasi</label><input class="form-control" id="nv-title" type="text" placeholder="Contoh: Video 3 • Persiapan Menyusui & Laktasi" required /></div>' +
      '  <div class="form-grid">' +
      '    <div class="form-group"><label class="form-label">Kategori</label><input class="form-control" id="nv-cat" type="text" value="Edukasi Kehamilan" required /></div>' +
      '    <div class="form-group"><label class="form-label">Durasi (Opsional)</label><input class="form-control" id="nv-dur" type="text" placeholder="Contoh: 02:15" /></div>' +
      '  </div>' +
      '  <div id="nv-file-group" class="form-group">' +
      '    <label class="form-label">Pilih File Video (.mp4 / .webm)</label>' +
      '    <input class="form-control" id="nv-file" type="file" accept="video/mp4,video/webm,video/*" />' +
      '    <span class="form-hint">File disimpan di IndexedDB browser sehingga mendukung ukuran video besar tanpa batas localStorage.</span>' +
      '  </div>' +
      '  <div id="nv-url-group" class="form-group hidden">' +
      '    <label class="form-label">Link Google Drive / YouTube / URL MP4</label>' +
      '    <input class="form-control" id="nv-url" type="url" placeholder="https://drive.google.com/file/d/.../view" />' +
      '    <span class="form-hint">Untuk Google Drive, pastikan akses file diatur ke "Anyone with the link can view".</span>' +
      '  </div>' +
      '  <div class="form-group"><label class="form-label">Deskripsi Singkat</label><textarea class="form-control" id="nv-desc" placeholder="Ringkasan materi yang dibahas pada video..."></textarea></div>' +
      '  <div id="nv-err" class="alert alert-danger hidden" style="margin-bottom:10px;"></div>' +
      '  <button type="submit" id="nv-submit-btn" class="btn btn-primary" style="width:100%;">Simpan Video Edukasi</button>' +
      '</form>';

    ui.openModal('Tambah Video Edukasi (Tenaga Kesehatan)', bodyHtml, function (slot) {
      var fileGroup = slot.querySelector('#nv-file-group');
      var urlGroup = slot.querySelector('#nv-url-group');
      var errBox = slot.querySelector('#nv-err');
      var submitBtn = slot.querySelector('#nv-submit-btn');

      slot.querySelectorAll('[data-vid-src-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          mode = btn.getAttribute('data-vid-src-mode');
          slot.querySelectorAll('[data-vid-src-mode]').forEach(function (b) { b.classList.remove('active'); });
          btn.classList.add('active');
          if (mode === 'file') {
            fileGroup.classList.remove('hidden');
            urlGroup.classList.add('hidden');
          } else {
            fileGroup.classList.add('hidden');
            urlGroup.classList.remove('hidden');
          }
        });
      });

      slot.querySelector('#modal-add-video-form').addEventListener('submit', function (e) {
        e.preventDefault();
        errBox.classList.add('hidden');
        var title = slot.querySelector('#nv-title').value.trim();
        var cat = slot.querySelector('#nv-cat').value.trim();
        var dur = slot.querySelector('#nv-dur').value.trim() || 'Video Nakes';
        var desc = slot.querySelector('#nv-desc').value.trim();

        if (mode === 'file') {
          var fileInput = slot.querySelector('#nv-file');
          var file = fileInput && fileInput.files && fileInput.files[0];
          if (!file) {
            errBox.textContent = 'Pilih file video (.mp4 / .webm) terlebih dahulu.';
            errBox.classList.remove('hidden');
            return;
          }
          var blobId = 'blob-' + Date.now().toString(36);
          submitBtn.disabled = true;
          submitBtn.textContent = 'Menyimpan file video...';
          global.HiBumilVideoStore.saveVideoBlob(blobId, file)
            .then(function () {
              var res = store.addCustomVideo({
                title: title, category: cat, duration: dur, description: desc,
                sourceType: 'indexeddb', blobId: blobId
              });
              if (!res.ok) {
                errBox.textContent = res.message;
                errBox.classList.remove('hidden');
                submitBtn.disabled = false;
                submitBtn.textContent = 'Simpan Video Edukasi';
                return;
              }
              ui.closeModal();
              ui.showToast('Video edukasi berhasil diunggah & tampil untuk semua pengguna!');
            })
            .catch(function (err) {
              errBox.textContent = 'Gagal menyimpan file video: ' + (err && err.message ? err.message : 'Error tidak diketahui');
              errBox.classList.remove('hidden');
              submitBtn.disabled = false;
              submitBtn.textContent = 'Simpan Video Edukasi';
            });
        } else {
          var urlVal = slot.querySelector('#nv-url').value.trim();
          if (!urlVal) {
            errBox.textContent = 'Masukkan Link Google Drive, YouTube, atau URL video MP4.';
            errBox.classList.remove('hidden');
            return;
          }
          var resUrl = store.addCustomVideo({
            title: title, category: cat, duration: dur, description: desc,
            sourceType: 'url', videoUrl: urlVal
          });
          if (!resUrl.ok) {
            errBox.textContent = resUrl.message;
            errBox.classList.remove('hidden');
            return;
          }
          ui.closeModal();
          ui.showToast('Link video edukasi berhasil ditambahkan!');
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
    var isSuami = user.role === 'suami';
    var nurseStrip = isNakes ? ui.renderPatientSelectorStrip() : '';

    var bumilId = store.getEffectiveBumilId();
    var bumil = bumilId ? store.getUserById(bumilId) : null;
    var allVideos = store.getAllVideos();

    var eduStats = bumil
      ? store.getEducationStats(bumil.id)
      : {
          doneArticles: 0,
          totalArticles: (global.HiBumilSeed.ARTICLES || []).length,
          doneVideos: 0,
          totalVideos: allVideos.length,
          doneTotal: 0,
          totalItems: (global.HiBumilSeed.ARTICLES || []).length + allVideos.length,
          pct: 0,
          quizCount: 0,
          latestQuiz: null
        };

    var unlinkedSuamiNotice = isSuami && !bumil
      ? '<div class="alert alert-info"><span><strong>Edukasi Terbuka untuk Suami:</strong> Anda tetap dapat menonton semua video &amp; membaca artikel meski belum menautkan Kode Koneksi istri.</span></div>'
      : '';

    var nakesHeaderAction = isNakes
      ? '<button type="button" id="btn-nakes-add-video" class="btn btn-primary btn-sm">+ Tambah Video Edukasi</button>'
      : (bumil ? '<span class="badge ' + (eduStats.pct >= 60 ? 'badge-sage' : 'badge-pink') + '">' + eduStats.pct + '% Selesai</span>' : '<span class="badge badge-amber">Suami</span>');

    var subtitleHtml = bumil
      ? 'Video: <strong>' + eduStats.doneVideos + '/' + eduStats.totalVideos + '</strong> &bull; Artikel: <strong>' + eduStats.doneArticles + '/' + eduStats.totalArticles + '</strong> &bull; Kuis: <strong>' + eduStats.quizCount + ' kali</strong>' +
        (eduStats.latestQuiz ? ' (Terakhir ' + eduStats.latestQuiz.score + '/' + eduStats.latestQuiz.total + ')' : '')
      : 'Menampilkan <strong>' + allVideos.length + ' video edukasi</strong> &amp; <strong>' + eduStats.totalArticles + ' artikel panduan</strong>.';

    var progressCard =
      '<div class="card">' +
      '  <div class="card-header" style="margin-bottom:10px;">' +
      '    <div>' +
      '      <h2 class="card-title">' + (isNakes ? 'Edukasi &amp; Kelola Video Kehamilan' : (bumil ? 'Edukasi Kehamilan &mdash; ' + esc(bumil.name) : 'Ruang Edukasi Suami')) + '</h2>' +
      '      <p class="card-subtitle">' + subtitleHtml + '</p>' +
      '    </div>' +
      nakesHeaderAction +
      '  </div>' +
      (bumil ? '<div class="progress-track" style="margin-bottom:14px;"><div class="progress-fill" style="width:' + eduStats.pct + '%;"></div></div>' : '') +
      '  <div class="tab-bar" style="margin-bottom:0;">' +
      '    <button type="button" class="tab-btn ' + (currentTab === 'videos' ? 'active' : '') + '" data-edu-tab="videos">Video Edukasi (' + (bumil ? eduStats.doneVideos + '/' + eduStats.totalVideos : allVideos.length) + ')</button>' +
      '    <button type="button" class="tab-btn ' + (currentTab === 'articles' ? 'active' : '') + '" data-edu-tab="articles">Artikel Panduan (' + (bumil ? eduStats.doneArticles + '/' + eduStats.totalArticles : eduStats.totalArticles) + ')</button>' +
      '    <button type="button" class="tab-btn ' + (currentTab === 'quiz' ? 'active' : '') + '" data-edu-tab="quiz">Kuis Edukasi</button>' +
      '  </div>' +
      '</div>';

    var bodyHtml = '';
    if (currentTab === 'videos') {
      bodyHtml = renderVideosSection(allVideos, bumil ? bumil.id : null, isPasien, isNakes);
    } else if (currentTab === 'articles') {
      bodyHtml = renderArticlesSection(bumil ? bumil.id : null, isPasien);
    } else {
      bodyHtml = renderQuizSection(bumil, isPasien);
    }

    container.innerHTML =
      '<div class="stack-md">' +
      nurseStrip +
      unlinkedSuamiNotice +
      progressCard +
      bodyHtml +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    var addVidBtn = document.getElementById('btn-nakes-add-video');
    if (addVidBtn) addVidBtn.addEventListener('click', openAddVideoModal);

    container.querySelectorAll('[data-edu-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        currentTab = btn.getAttribute('data-edu-tab');
        render(container);
      });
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
      var statusOrAction = '';
      if (isPasien && bumilId) {
        statusOrAction =
          '<button type="button" class="btn ' + (done ? 'btn-soft' : 'btn-primary') + ' btn-sm" data-toggle-edu-vid="' + esc(v.id) + '" data-title="' + esc(v.title) + '">' +
          (done ? '✓ Sudah Ditonton' : 'Tandai Selesai Ditonton') +
          '</button>';
      } else if (bumilId) {
        statusOrAction = '<span class="badge ' + (done ? 'badge-sage' : 'badge-cream') + '">' + (done ? '✓ Ditonton Ibu' : 'Belum Ditonton') + '</span>';
      }

      var deleteBtn = isNakes && v.isCustom
        ? '<button type="button" class="btn btn-outline btn-sm" style="color:#A22443;border-color:#F0A3B7;" data-del-custom-vid="' + esc(v.id) + '">Hapus Video</button>'
        : '';

      var pts = Array.isArray(v.points) && v.points.length
        ? '<ul style="margin:0 0 12px;padding-left:18px;font-size:13px;display:flex;flex-direction:column;gap:4px;">' +
          v.points.slice(0, 2).map(function (pt) { return '<li>' + esc(pt) + '</li>'; }).join('') +
          '</ul>'
        : '';

      return (
        '<div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">' +
        '  <div>' +
        '    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">' +
        '      <span class="badge ' + (v.isCustom ? 'badge-sage' : 'badge-pink') + '">' + esc(v.category) + '</span>' +
        '      <span style="font-size:11.8px;font-weight:700;color:var(--text-muted);">▶ ' + esc(v.duration) + ' &bull; ' + esc(v.sourceLabel) + '</span>' +
        '    </div>' +
        renderVideoPlayerHtml(v) +
        '    <h3 class="card-title" style="margin-bottom:6px;">' + esc(v.title) + '</h3>' +
        '    <p style="font-size:13.3px;color:var(--text-secondary);margin:0 0 8px;">' + esc(v.description || '-') + '</p>' +
        pts +
        '  </div>' +
        '  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;justify-content:space-between;">' +
        '    <div style="display:flex;gap:6px;flex-wrap:wrap;">' +
        '      <button type="button" class="btn btn-outline btn-sm" data-play-vid="' + esc(v.id) + '">Poin Lengkap</button>' +
        deleteBtn +
        '    </div>' +
        statusOrAction +
        '  </div>' +
        '</div>'
      );
    }).join('');

    var slotNotice =
      '<div class="alert alert-info">' +
      '  <span><strong>Video Resmi Saat Ini (' + videos.length + ' Video):</strong> Menampilkan 2 video resmi terbaru (Baby Blues &amp; Senam Ibu Hamil)' +
      (videos.length > 2 ? ' serta ' + (videos.length - 2) + ' video tambahan dari Tenaga Kesehatan' : '') +
      '. ' + (isNakes ? 'Gunakan tombol <strong>+ Tambah Video Edukasi</strong> di atas untuk mengunggah file video MP4/WebM atau menambahkan link Google Drive.' : '2 slot video resmi berikutnya akan ditambahkan segera.') +
      '</span></div>';

    return '<div class="stack-md">' + slotNotice + '<div class="grid-2">' + cards + '</div></div>';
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
          ? '<div class="card-cream"><div style="font-weight:800;margin-bottom:8px;">Poin Penting Video:</div><ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:6px;font-size:13.5px;">' +
            v.points.map(function (pt) { return '<li>' + esc(pt) + '</li>'; }).join('') +
            '</ul></div>'
          : '';
        ui.openModal(
          v.title,
          '<div class="stack-sm">' +
          '  <div style="display:flex;gap:8px;flex-wrap:wrap;"><span class="badge badge-pink">' + esc(v.category) + '</span><span style="font-size:12.5px;color:var(--text-muted);">' + esc(v.duration) + ' &bull; ' + esc(v.sourceLabel) + '</span></div>' +
          renderVideoPlayerHtml(v) +
          '  <p style="margin:4px 0;font-size:13.5px;color:var(--text-secondary);">' + esc(v.description || '') + '</p>' +
          ptsHtml +
          '</div>',
          function (slot) { hydrateIndexedDbVideos(slot); }
        );
      });
    });

    if (isPasien && bumilId) {
      container.querySelectorAll('[data-toggle-edu-vid]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var res = store.toggleEducationItem(bumilId, 'video', btn.getAttribute('data-toggle-edu-vid'), btn.getAttribute('data-title'));
          if (res.ok) ui.showToast(res.completed ? 'Video ditandai selesai ditonton!' : 'Status video dibatalkan.');
        });
      });
    }

    if (isNakes) {
      container.querySelectorAll('[data-del-custom-vid]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var res = store.deleteCustomVideo(btn.getAttribute('data-del-custom-vid'));
          if (!res.ok) ui.showToast(res.message);
          else ui.showToast('Video tambahan berhasil dihapus.');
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
      var badgeCls = art.category.indexOf('Bahaya') >= 0 ? 'badge-coral' : art.category.indexOf('Psikologis') >= 0 ? 'badge-lavender' : art.category.indexOf('Keluarga') >= 0 ? 'badge-amber' : 'badge-pink';
      var actionHtml = isPasien && bumilId
        ? '<button type="button" class="btn ' + (done ? 'btn-soft' : 'btn-primary') + ' btn-sm" data-toggle-edu-art="' + esc(art.id) + '" data-title="' + esc(art.title) + '">' + (done ? '✓ Sudah Dipelajari' : 'Tandai Selesai') + '</button>'
        : (bumilId ? '<span class="badge ' + (done ? 'badge-sage' : 'badge-cream') + '">' + (done ? '✓ Dipelajari Ibu' : 'Belum Dipelajari') + '</span>' : '');

      return (
        '<div class="card" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">' +
        '  <div>' +
        '    <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:8px;"><span class="badge ' + badgeCls + '">' + esc(art.category) + '</span><span style="font-size:12px;color:var(--text-muted);">⏱ ' + esc(art.readTime) + '</span></div>' +
        '    <h3 class="card-title" style="margin-bottom:6px;">' + esc(art.title) + '</h3>' +
        '    <p style="margin:0 0 10px;font-size:13.5px;color:var(--text-secondary);">' + esc(art.summary) + '</p>' +
        '    <ul style="margin:0;padding-left:18px;font-size:13px;display:flex;flex-direction:column;gap:4px;">' +
        art.points.slice(0, 2).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') +
        '    </ul>' +
        '  </div>' +
        '  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;"><button type="button" class="btn btn-outline btn-sm" data-read-art="' + esc(art.id) + '">Baca Lengkap</button>' + actionHtml + '</div>' +
        '</div>'
      );
    }).join('');

    return '<div class="stack-md"><div style="display:flex;flex-wrap:wrap;gap:8px;">' + filterBtns + '</div><div class="grid-2">' + cards + '</div></div>';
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
        var art = articles.find(function (a) { return a.id === btn.getAttribute('data-read-art'); });
        if (!art) return;
        ui.openModal(
          art.title,
          '<div class="stack-sm">' +
          '  <span class="badge badge-pink">' + esc(art.category) + ' • ' + esc(art.readTime) + '</span>' +
          '  <p style="font-size:14px;color:var(--text-secondary);">' + esc(art.summary) + '</p>' +
          '  <div class="card-cream"><ul style="margin:0;padding-left:18px;display:flex;flex-direction:column;gap:8px;">' +
          art.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') +
          '  </ul></div>' +
          '</div>'
        );
      });
    });

    if (isPasien && bumilId) {
      container.querySelectorAll('[data-toggle-edu-art]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var res = store.toggleEducationItem(bumilId, 'article', btn.getAttribute('data-toggle-edu-art'), btn.getAttribute('data-title'));
          if (res.ok) ui.showToast(res.completed ? 'Artikel ditandai selesai dipelajari!' : 'Status artikel dibatalkan.');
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
      '  <div class="card-header"><h3 class="card-title">Riwayat Nilai Kuis Edukasi' + (bumil ? ' (' + esc(bumil.name) + ')' : '') + '</h3></div>' +
      (pastResults.length
        ? '<div class="table-wrap"><table class="data-table"><thead><tr><th>Tanggal</th><th>Nama Ibu</th><th>Skor</th></tr></thead><tbody>' +
          pastResults.map(function (r) {
            var pct = Math.round((r.score / r.total) * 100);
            return '<tr><td>' + esc(r.date) + '</td><td><strong>' + esc(r.userName) + '</strong></td><td><span class="badge ' + (pct >= 75 ? 'badge-sage' : 'badge-amber') + '">' + r.score + '/' + r.total + ' (' + pct + '%)</span></td></tr>';
          }).join('') +
          '</tbody></table></div>'
        : '<p style="margin:0;color:var(--text-muted);font-size:13.5px;">Belum ada kuis edukasi yang dikerjakan.</p>') +
      '</div>';

    if (!isPasien) return '<div class="stack-md">' + historyHtml + '</div>';

    if (!quizState.started) {
      return (
        '<div class="stack-md">' +
        '  <div class="card-pink">' +
        '    <h3 class="card-title" style="margin-bottom:6px;">Kuis Pemahaman Kehamilan (' + questions.length + ' Pertanyaan)</h3>' +
        '    <p style="font-size:13.8px;color:var(--text-secondary);margin:0 0 14px;">Uji pemahaman seputar ANC 10T, konsumsi TTD, tanda bahaya, baby blues, dan senam ibu hamil.</p>' +
        '    <button type="button" id="btn-start-quiz" class="btn btn-primary">Mulai Kuis Edukasi</button>' +
        '  </div>' +
        historyHtml +
        '</div>'
      );
    }

    if (quizState.submitted) {
      var pctScore = Math.round((quizState.lastScore / questions.length) * 100);
      var reviews = questions.map(function (q, idx) {
        var isRight = quizState.answers[q.id] === q.correctIndex;
        return (
          '<div class="card-cream" style="margin-bottom:10px;">' +
          '  <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px;"><strong>' + (idx + 1) + '. ' + esc(q.question) + '</strong><span class="badge ' + (isRight ? 'badge-sage' : 'badge-coral') + '">' + (isRight ? 'Benar' : 'Kurang Tepat') + '</span></div>' +
          '  <div style="font-size:13px;">Jawaban tepat: <strong>' + esc(q.options[q.correctIndex]) + '</strong></div>' +
          '  <div style="font-size:12.5px;color:var(--text-secondary);">' + esc(q.explanation) + '</div>' +
          '</div>'
        );
      }).join('');
      return '<div class="stack-md"><div class="card"><div class="card-header"><div><h3 class="card-title">Skor: ' + quizState.lastScore + '/' + questions.length + ' (' + pctScore + '%)</h3></div><button type="button" id="btn-retry-quiz" class="btn btn-primary btn-sm">Ulangi Kuis</button></div>' + reviews + '</div>' + historyHtml + '</div>';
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
      '  <div style="display:flex;justify-content:space-between;margin-bottom:8px;"><span class="badge badge-pink">' + esc(q.topic) + '</span><span style="font-size:13px;font-weight:700;">Soal ' + (quizState.currentIdx + 1) + '/' + questions.length + '</span></div>' +
      '  <div class="progress-track" style="margin-bottom:14px;"><div class="progress-fill" style="width:' + pct + '%;"></div></div>' +
      '  <h3 class="card-title" style="margin-bottom:12px;">' + esc(q.question) + '</h3>' +
      '  <div>' + optsHtml + '</div>' +
      (answered ? '<div class="alert ' + (sel === q.correctIndex ? 'alert-success' : 'alert-warn') + '" style="margin-top:12px;"><span><strong>' + (sel === q.correctIndex ? 'Benar!' : 'Pembahasan:') + '</strong> ' + esc(q.explanation) + '</span></div>' : '') +
      '  <div style="display:flex;justify-content:space-between;margin-top:16px;"><button type="button" id="btn-cancel-quiz" class="btn btn-outline btn-sm">Batal</button>' +
      (answered ? (quizState.currentIdx < questions.length - 1 ? '<button type="button" id="btn-next-q" class="btn btn-primary">Soal Berikutnya &rarr;</button>' : '<button type="button" id="btn-finish-quiz" class="btn btn-primary">Simpan Skor</button>') : '') +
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
      ui.showToast('Skor kuis disimpan: ' + score + '/' + questions.length);
      render(container);
    });
  }

  global.HiBumilViews = global.HiBumilViews || {};
  global.HiBumilViews.education = { render: render };
})(window);
