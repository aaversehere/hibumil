/* ==========================================================================
   HiBumil — IndexedDB Video Storage Helper & Google Drive/URL Embed Parser
   Allows Tenaga Kesehatan to upload large MP4/WebM files without hitting
   the 5MB localStorage limit.
   ========================================================================== */
(function (global) {
  var IDB_NAME = 'hibumil_video_blobs_v1';
  var IDB_STORE = 'videos';
  var IDB_VERSION = 1;
  var urlCache = {};
  var dbPromise = null;

  function openDb() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!global.indexedDB) {
        reject(new Error('Browser tidak mendukung IndexedDB untuk penyimpanan video lokal.'));
        return;
      }
      var req = global.indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = function (e) {
        var database = e.target.result;
        if (!database.objectStoreNames.contains(IDB_STORE)) {
          database.createObjectStore(IDB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = function (e) {
        resolve(e.target.result);
      };
      req.onerror = function (e) {
        dbPromise = null;
        reject(e.target.error || new Error('Gagal membuka penyimpanan video browser.'));
      };
    });
    return dbPromise;
  }

  function saveVideoBlob(id, fileBlob) {
    return openDb().then(function (database) {
      return new Promise(function (resolve, reject) {
        var tx = database.transaction([IDB_STORE], 'readwrite');
        var store = tx.objectStore(IDB_STORE);
        var record = {
          id: id,
          blob: fileBlob,
          mimeType: fileBlob.type || 'video/mp4',
          name: fileBlob.name || (id + '.mp4'),
          size: fileBlob.size || 0,
          savedAt: new Date().toISOString()
        };
        var req = store.put(record);
        req.onsuccess = function () {
          if (urlCache[id]) {
            try { URL.revokeObjectURL(urlCache[id]); } catch (e) {}
            delete urlCache[id];
          }
          resolve();
        };
        req.onerror = function (e) {
          reject(e.target.error || new Error('Gagal menyimpan file video.'));
        };
      });
    });
  }

  function getVideoObjectUrl(id) {
    if (!id) return Promise.resolve(null);
    if (urlCache[id]) return Promise.resolve(urlCache[id]);
    return openDb()
      .then(function (database) {
        return new Promise(function (resolve, reject) {
          var tx = database.transaction([IDB_STORE], 'readonly');
          var store = tx.objectStore(IDB_STORE);
          var req = store.get(id);
          req.onsuccess = function (e) {
            var rec = e.target.result;
            if (!rec || !rec.blob) {
              resolve(null);
              return;
            }
            var objUrl = URL.createObjectURL(rec.blob);
            urlCache[id] = objUrl;
            resolve(objUrl);
          };
          req.onerror = function () {
            resolve(null);
          };
        });
      })
      .catch(function () {
        return null;
      });
  }

  function deleteVideoBlob(id) {
    if (urlCache[id]) {
      try { URL.revokeObjectURL(urlCache[id]); } catch (e) {}
      delete urlCache[id];
    }
    return openDb()
      .then(function (database) {
        return new Promise(function (resolve) {
          var tx = database.transaction([IDB_STORE], 'readwrite');
          var store = tx.objectStore(IDB_STORE);
          var req = store.delete(id);
          req.onsuccess = function () { resolve(); };
          req.onerror = function () { resolve(); };
        });
      })
      .catch(function () {});
  }

  function parseEmbedUrl(rawUrl) {
    var url = (rawUrl || '').trim();
    if (!url) return { kind: 'video', src: '' };

    // Google Drive links
    var gdFileMatch = url.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (gdFileMatch && gdFileMatch[1]) {
      return {
        kind: 'iframe',
        provider: 'Google Drive',
        embedUrl: 'https://drive.google.com/file/d/' + gdFileMatch[1] + '/preview'
      };
    }
    var gdIdMatch = url.match(/drive\.google\.com\/(?:open|uc)\?(?:.*&)?id=([a-zA-Z0-9_-]+)/);
    if (gdIdMatch && gdIdMatch[1]) {
      return {
        kind: 'iframe',
        provider: 'Google Drive',
        embedUrl: 'https://drive.google.com/file/d/' + gdIdMatch[1] + '/preview'
      };
    }
    var gdFolderMatch = url.match(/drive\.google\.com\/drive\/folders\/([a-zA-Z0-9_-]+)/);
    if (gdFolderMatch && gdFolderMatch[1]) {
      return {
        kind: 'external',
        provider: 'Google Drive Folder',
        src: url
      };
    }

    // YouTube links
    var ytWatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{6,})/);
    if (ytWatch && ytWatch[1]) {
      return {
        kind: 'iframe',
        provider: 'YouTube',
        embedUrl: 'https://www.youtube.com/embed/' + ytWatch[1]
      };
    }

    // Direct MP4/WebM or other URL
    return {
      kind: 'video',
      provider: 'URL Video',
      src: url
    };
  }

  global.HiBumilVideoStore = {
    saveVideoBlob: saveVideoBlob,
    getVideoObjectUrl: getVideoObjectUrl,
    deleteVideoBlob: deleteVideoBlob,
    parseEmbedUrl: parseEmbedUrl
  };
})(window);
