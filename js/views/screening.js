/* ==========================================================================
   BUMILUV — Skrining Ibu (Non-Diagnostik: Fisik Dasar & Kesejahteraan Psikologis)
   ========================================================================== */
(function (global) {
  var activeTab = 'fisik'; // 'fisik' | 'psikologis'

  var PHYSICAL_QUESTIONS = [
    { id: 'pf1', text: 'Apakah mengalami sakit kepala hebat menetap atau pandangan kabur dalam 3 hari terakhir?', opts: [{ label: 'Tidak', pts: 0 }, { label: 'Kadang ringan', pts: 1 }, { label: 'Sering / Mengganggu', pts: 3 }] },
    { id: 'pf2', text: 'Apakah terdapat pembengkakan mendadak pada wajah, jari tangan, atau kaki yang tidak membaik setelah istirahat?', opts: [{ label: 'Tidak', pts: 0 }, { label: 'Bengkak ringan di kaki saja', pts: 1 }, { label: 'Ya, bengkak cukup jelas', pts: 3 }] },
    { id: 'pf3', text: 'Apakah mengalami keluarnya bercak darah atau cairan tidak biasa dari jalan lahir?', opts: [{ label: 'Tidak', pts: 0 }, { label: 'Flek sangat sedikit', pts: 2 }, { label: 'Ya, ada perdarahan/cairan', pts: 4 }] },
    { id: 'pf4', text: 'Bagaimana pola gerakan janin dibandingkan hari-hari sebelumnya (jika usia >20 minggu)?', opts: [{ label: 'Aktif seperti biasa / <20 minggu', pts: 0 }, { label: 'Sedikit berkurang', pts: 1 }, { label: 'Terasa sangat berkurang', pts: 3 }] },
    { id: 'pf5', text: 'Apakah mengalami mual muntah berat hingga tidak mampu makan atau minum selama >24 jam?', opts: [{ label: 'Tidak', pts: 0 }, { label: 'Mual ringan masih bisa makan', pts: 1 }, { label: 'Ya, sulit masuk makanan/minuman', pts: 3 }] },
    { id: 'pf6', text: 'Apakah mengalami demam tinggi atau nyeri perut bawah yang menetap?', opts: [{ label: 'Tidak', pts: 0 }, { label: 'Tidak nyaman ringan', pts: 1 }, { label: 'Ya, cukup mengganggu', pts: 3 }] }
  ];

  var PSYCH_QUESTIONS = [
    { id: 'pp1', text: 'Dalam 7 hari terakhir, seberapa sering Anda mampu menikmati aktivitas harian atau merasa gembira?', opts: [{ label: 'Sering / Sebagian besar waktu', pts: 0 }, { label: 'Kadang-kadang', pts: 1 }, { label: 'Jarang sekali', pts: 3 }] },
    { id: 'pp2', text: 'Seberapa sering Anda merasa cemas, khawatir berlebihan, atau gelisah tanpa sebab yang jelas?', opts: [{ label: 'Jarang / Tidak pernah', pts: 0 }, { label: 'Kadang-kadang', pts: 2 }, { label: 'Sering', pts: 3 }] },
    { id: 'pp3', text: 'Seberapa sering Anda merasa kewalahan, mudah menangis, atau terbebani oleh kondisi saat ini?', opts: [{ label: 'Tidak pernah / Jarang', pts: 0 }, { label: 'Beberapa kali', pts: 2 }, { label: 'Hampir setiap hari', pts: 3 }] },
    { id: 'pp4', text: 'Bagaimana kualitas tidur malam Anda akibat pikiran yang gelisah atau suasana hati menurun?', opts: [{ label: 'Cukup nyenyak', pts: 0 }, { label: 'Kadang sulit tidur', pts: 1 }, { label: 'Sering terjaga / sangat terganggu', pts: 3 }] },
    { id: 'pp5', text: 'Apakah Anda merasa mendapatkan dukungan emosional yang cukup dari pasangan atau keluarga?', opts: [{ label: 'Sangat cukup', pts: 0 }, { label: 'Cukup', pts: 1 }, { label: 'Kurang terasa', pts: 3 }] },
    { id: 'pp6', text: 'Seberapa bersemangat Anda menyambut hari esok dan persiapan persalinan?', opts: [{ label: 'Bersemangat / Optimis', pts: 0 }, { label: 'Biasa saja / Ragu', pts: 1 }, { label: 'Merasa takut / Tidak berdaya', pts: 3 }] }
  ];

  function evaluateResult(type, score, maxScore) {
    var ratio = score / maxScore;
    if (type === 'fisik') {
      if (score >= 6) {
        return {
          category: 'Disarankan Konsultasi Nakes Segera',
          badgeTone: 'coral',
          advice: 'Terdapat beberapa keluhan fisik dengan skor kewaspadaan tinggi. Ringkasan ini BUKAN diagnosis medis. Disarankan segera menghubungi Bidan/Dokter atau datang ke fasilitas kesehatan.'
        };
      }
      if (score >= 3) {
        return {
          category: 'Perlu Pemantauan Mandiri & Nakes',
          badgeTone: 'amber',
          advice: 'Terdapat keluhan ringan-sedang yang perlu dipantau. Perbanyak istirahat, pantau gerak janin, dan sampaikan catatan ini saat kunjungan ANC.'
        };
      }
      return {
        category: 'Terpantau Baik',
        badgeTone: 'sage',
        advice: 'Skor skrining risiko fisik dasar tergolong rendah. Tetap pertahankan pola makan bergizi, hidrasi cukup, dan jadwal ANC rutin.'
      };
    }

    if (ratio >= 0.56) {
      return {
        category: 'Disarankan Konsultasi Nakes',
        badgeTone: 'coral',
        advice: 'Skor kesejahteraan psikologis menunjukkan beban emosional perlu pendampingan. Hasil ini BUKAN diagnosis psikologis; disarankan berdiskusi dengan Bidan/Dokter/Psikolog serta melibatkan dukungan pasangan.'
      };
    }
    if (ratio >= 0.28) {
      return {
        category: 'Perlu Pemantauan & Dukungan Keluarga',
        badgeTone: 'amber',
        advice: 'Terdeteksi tanda kelelahan emosional atau kecemasan ringan. Luangkan waktu relaksasi, bercerita kepada pasangan, dan lanjutkan check-in mood harian.'
      };
    }
    return {
      category: 'Terpantau Baik',
      badgeTone: 'sage',
      advice: 'Kesejahteraan psikologis Anda terpantau baik. Teruskan komunikasi terbuka bersama pasangan dan aktivitas menenangkan.'
    };
  }

  function render(container) {
    var store = global.BumiluvStore;
    var ui = global.BumiluvUI;
    var esc = store.esc;
    var user = store.getCurrentUser();
    if (!user) return;

    var bumilId = store.getEffectiveBumilId();
    var bumil = bumilId ? store.getUserById(bumilId) : null;
    if (!bumil) {
      container.innerHTML = '<div class="alert alert-warn">Belum ada data Ibu Hamil terhubung.</div>';
      return;
    }

    var screenings = store.getScreenings(bumilId);
    var isBumil = user.role === 'bumil';
    var nakesStrip = user.role === 'nakes' ? ui.renderPatientSelectorStrip() : '';

    var formHtml = '';
    if (isBumil) {
      var qList = activeTab === 'fisik' ? PHYSICAL_QUESTIONS : PSYCH_QUESTIONS;
      var qHtml = qList
        .map(function (q, idx) {
          var radios = q.opts
            .map(function (o, oIdx) {
              return (
                '<label class="chip-check">' +
                '  <input type="radio" name="' + q.id + '" value="' + o.pts + '" ' + (oIdx === 0 ? 'checked' : '') + ' />' +
                '  <span>' + esc(o.label) + '</span>' +
                '</label>'
              );
            })
            .join('');
          return (
            '<div class="card-cream" style="margin-bottom:10px;">' +
            '  <div style="font-weight:700;font-size:14px;margin-bottom:8px;">' + (idx + 1) + '. ' + esc(q.text) + '</div>' +
            '  <div class="chip-group">' + radios + '</div>' +
            '</div>'
          );
        })
        .join('');

      formHtml =
        '<div class="card">' +
        '  <div class="card-header">' +
        '    <div>' +
        '      <h2 class="card-title">Kuesioner Skrining Terstruktur (Non-Diagnostik)</h2>' +
        '      <p class="card-subtitle">Hasil otomatis masuk ke Rekam Medis Simulasi Nakes dan ringkasan dukungan Suami.</p>' +
        '    </div>' +
        '  </div>' +
        '  <div class="tab-bar">' +
        '    <button type="button" class="tab-btn ' + (activeTab === 'fisik' ? 'active' : '') + '" data-scr-tab="fisik">Skrining Risiko Fisik Dasar</button>' +
        '    <button type="button" class="tab-btn ' + (activeTab === 'psikologis' ? 'active' : '') + '" data-scr-tab="psikologis">Skrining Kesejahteraan Psikologis</button>' +
        '  </div>' +
        '  <form id="form-screening">' +
        qHtml +
        '    <button type="submit" class="btn btn-primary btn-lg">Hitung Skor &amp; Simpan Hasil Skrining</button>' +
        '  </form>' +
        '</div>';
    }

    var historyHtml = screenings.length
      ? screenings
          .map(function (s) {
            return (
              '<div class="card">' +
              '  <div class="card-header">' +
              '    <div>' +
              '      <h3 class="card-title">' + esc(s.typeLabel) + '</h3>' +
              '      <p class="card-subtitle">Tanggal: ' + esc(s.date) + ' &bull; Skor Edukatif: <strong>' + s.score + ' / ' + s.maxScore + '</strong></p>' +
              '    </div>' +
              '    <span class="badge badge-' + esc(s.badgeTone) + '">' + esc(s.category) + '</span>' +
              '  </div>' +
              '  <div class="card-cream" style="font-size:13.5px;">' +
              '    <strong>Saran Tindak Lanjut Non-Klinis:</strong> ' + esc(s.advice) +
              '  </div>' +
              '</div>'
            );
          })
          .join('')
      : '<div class="card"><p style="color:var(--text-muted);margin:0;">Belum ada riwayat skrining.</p></div>';

    container.innerHTML =
      '<div class="stack-md">' +
      nakesStrip +
      '  <div class="alert alert-warn">' +
      '    <span><strong>Pernyataan Non-Diagnostik:</strong> Skrining ini HANYA menampilkan ringkasan skor dan kategori risiko edukatif. Aplikasi TIDAK menghasilkan diagnosis medis maupun gangguan psikologis.</span>' +
      '  </div>' +
      formHtml +
      '  <div class="stack-sm">' +
      '    <h3 style="margin:4px 0;">Riwayat Hasil Skrining &mdash; ' + esc(bumil.initial) + '</h3>' +
      historyHtml +
      '  </div>' +
      '</div>';

    ui.bindPatientSelectorStrip(container);

    container.querySelectorAll('[data-scr-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeTab = btn.getAttribute('data-scr-tab');
        render(container);
      });
    });

    var sForm = document.getElementById('form-screening');
    if (sForm) {
      sForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var qList = activeTab === 'fisik' ? PHYSICAL_QUESTIONS : PSYCH_QUESTIONS;
        var total = 0;
        var maxScore = 0;
        qList.forEach(function (q) {
          var sel = sForm.querySelector('input[name="' + q.id + '"]:checked');
          total += sel ? Number(sel.value) : 0;
          maxScore += Math.max.apply(null, q.opts.map(function (o) { return o.pts; }));
        });
        var evalRes = evaluateResult(activeTab, total, maxScore);
        store.addScreeningResult(bumilId, {
          type: activeTab,
          typeLabel: activeTab === 'fisik'
            ? 'Skrining Risiko Fisik Dasar (Non-Diagnostik)'
            : 'Skrining Kesejahteraan Psikologis (Non-Diagnostik)',
          score: total,
          maxScore: maxScore,
          category: evalRes.category,
          badgeTone: evalRes.badgeTone,
          advice: evalRes.advice
        });
        ui.showToast('Hasil skrining tersimpan (' + evalRes.category + ') & terkirim ke Nakes.');
      });
    }
  }

  global.BumiluvViews = global.BumiluvViews || {};
  global.BumiluvViews.screening = { render: render };
})(window);
