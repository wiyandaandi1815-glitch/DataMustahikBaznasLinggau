/* Kabar BAZNAS Kota Lubuklinggau — halaman publik (hanya membaca lewat aksi API; tanpa data pribadi).
   Konfigurasi lewat window.KABAR_CONFIG = { api, foto, bagikan, cekSetoran, laporanKeuangan } */
(function () {
  const C = Object.assign({ api: '', foto: '/api/foto', bagikan: '/k/', cekSetoran: 'pengajuan.html#setoran', laporanKeuangan: 'https://kotalubuklinggau.baznas.go.id/',
    muzaki: 'muzaki.html', ketua: 'Marjianto, S.H., M.H.', nisabBulan: 7640144, nisabSumber: 'SK Ketua BAZNAS No. 15 Tahun 2026' }, window.KABAR_CONFIG || {});
  const app = document.getElementById('kabar-app');
  const gerakMinim = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let data = null, tabAktif = '', sudahHitung = false;
  const F = { kec: '', kat: '', cari: '' };   // v18: filter kabar penyaluran
  const KEC = ['Barat I', 'Barat II', 'Selatan I', 'Selatan II', 'Timur I', 'Timur II', 'Utara I', 'Utara II'];
  const kunciKec = s => String(s || '').toLowerCase().replace(/lubuk\s*linggau|lubuklinggau|kecamatan|kec\./g, '').replace(/[^a-z0-9]/g, '');
  const LABEL_KLS = { pend: 'Pendidikan', sos: 'Kemanusiaan', eko: 'Ekonomi', kes: 'Kesehatan', lain: 'Umum' };
  const kategori = p => /infak|sedekah|infaq/i.test(p || '') ? 'Infak' : /zakat/i.test(p || '') && programKelas(p) === 'lain' ? 'Zakat' : LABEL_KLS[programKelas(p)];

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rp = n => 'Rp ' + Math.round(+n || 0).toLocaleString('id-ID');
  const rpRingkas = n => { n = +n || 0; return n >= 1e9 ? 'Rp ' + (n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' M' : n >= 1e6 ? 'Rp ' + (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt' : rp(n); };
  const tgl = s => { const d = new Date(String(s).slice(0, 10) + 'T00:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }); };
  const relatif = s => { const d = new Date(s); if (isNaN(d)) return ''; const m = Math.round((Date.now() - d) / 60000); if (m < 60) return m <= 1 ? 'baru saja' : m + ' menit lalu'; const j = Math.round(m / 60); if (j < 24) return j + ' jam lalu'; const h = Math.round(j / 24); return h < 7 ? h + ' hari lalu' : tgl(s); };
  const programKelas = p => { p = String(p || '').toLowerCase(); return /didik|beasiswa|sekolah|kuliah|santri/.test(p) ? 'pend' : /usaha|modal|ekonomi|chicken|produktif|auto/.test(p) ? 'eko' : /sehat|obat|rumah sakit|berobat/.test(p) ? 'kes' : /sembako|pangan|bencana|kemanusiaan|lansia|fakir|miskin/.test(p) ? 'sos' : 'lain'; };
  const ikon = { pend: '🎓', eko: '🏪', sos: '🤲', kes: '🩺', lain: '💚' };

  async function api(aksi, d) {
    const r = await fetch(C.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ aksi, data: d || {} }) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  // Foto: lewat fungsi Vercel (gambar ber-cache); bila tidak tersedia → ambil base64 lewat API.
  function fotoSrc(id, f) { return C.foto ? C.foto + '?id=' + encodeURIComponent(id) + '&f=' + encodeURIComponent(f) : ''; }
  function pasangFoto(root) {
    root.querySelectorAll('img[data-f]').forEach(img => {
      const id = img.dataset.id, f = img.dataset.f;
      const src = fotoSrc(id, f);
      img.onerror = async () => {
        // v90: bila lewat Vercel gagal, coba ulang sekali dengan jeda acak (tidak menyerbu Apps Script langsung)
        if (src && !img.dataset.ulang) { img.dataset.ulang = '1'; setTimeout(() => { img.src = src + '&u=1'; }, 3000 + Math.random() * 5000); return; }
        img.onerror = null; if (src) return;
        try { const r = await api('foto_publik', { id, foto: f }); if (r.ok) img.src = 'data:' + r.mime + ';base64,' + r.base64; } catch (e) { }
      };
      if (src) img.src = src; else img.onerror();
    });
  }
  function animasiBar(root) {
    const bars = root.querySelectorAll('.kb-bar>i[data-w]');
    const set = () => bars.forEach(b => { b.style.width = b.dataset.w + '%'; });
    if (gerakMinim) return set();
    requestAnimationFrame(() => requestAnimationFrame(set));
    if (sudahHitung) return; sudahHitung = true;
    root.querySelectorAll('[data-hitung]').forEach(el => {
      const akhir = +el.dataset.hitung, mulai = performance.now(), fmt = el.dataset.fmt === 'rp' ? rp : (n => Math.round(n).toLocaleString('id-ID'));
      const t = now => { const k = Math.min(1, (now - mulai) / 1000); el.textContent = fmt(akhir * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(t); };
      requestAnimationFrame(t);
    });
  }
  const tautan = id => location.origin + C.bagikan + encodeURIComponent(id);
  function waLink(judul, id, ekor) { return 'https://wa.me/?text=' + encodeURIComponent(judul + (ekor ? ' — ' + ekor : '') + '\n' + tautan(id)); }

  function kartuKampanye(k) {
    const akhir = k.status === 'Berakhir', kls = programKelas(k.program);
    return `<article class="kb-kmp${akhir ? ' akhir' : ''}">
      <a class="kb-foto" href="#${esc(k.id)}" aria-label="${esc(k.judul)}">${k.foto ? `<img data-id="${esc(k.id)}" data-f="${esc(k.foto)}" alt="Kegiatan: ${esc(k.judul)}" loading="lazy">` : `<span class="kb-ph">${ikon[kls]}</span>`}
        <span class="kb-label kiri">${akhir ? 'Selesai' : 'Sisa ' + k.sisa_hari + ' hari'}</span><span class="kb-label kanan">${esc(k.jenis_dana)}</span></a>
      <div class="kb-isi">
        <h3><a href="#${esc(k.id)}" style="color:inherit;text-decoration:none">${esc(k.judul)}</a></h3>
        <p class="kb-ajak">${esc(k.ringkas)}</p>${ringkasBea(k)}
        <div class="kb-bar" role="progressbar" aria-valuenow="${k.persen}" aria-valuemin="0" aria-valuemax="100" aria-label="Tercapai ${k.persen}%"><i data-w="${Math.min(100, k.persen)}"></i></div>
        <div class="kb-kumpul"><span><b data-hitung="${k.terkumpul}" data-fmt="rp">${rp(k.terkumpul)}</b> terkumpul</span><span>${k.persen}%</span></div>
        <div class="kb-tiga"><div><b>${rpRingkas(k.target)}</b><small>Target</small></div><div><b>${k.donatur.toLocaleString('id-ID')}</b><small>Donatur</small></div><div><b>${akhir ? '—' : k.sisa_hari}</b><small>Hari lagi</small></div></div>
        ${k.donatur ? `<a class="kb-ke-donatur" href="#${esc(k.id)}" data-ke-donatur>👥 Lihat daftar ${k.donatur.toLocaleString('id-ID')} donatur →</a>` : ''}
        ${akhir ? `<div class="kb-hasil">✅ Terkumpul ${rp(k.terkumpul)} dari ${k.donatur} donatur. Jazakumullah khairan.</div>
          <button class="kb-btn garis" type="button" style="width:100%;margin-top:8px" data-bagi="${esc(k.id)}" data-judul="${esc(k.judul)}">${svgBagi} Bagikan kabar baik ini</button>` :
        `<div class="kb-aksi"><button class="kb-btn utama" type="button" data-donasi="${esc(k.id)}">Cara berdonasi</button>
          <a class="kb-btn wa" href="${waLink(k.judul, k.id, k.persen + '% tercapai')}" target="_blank" rel="noopener noreferrer" aria-label="Bagikan lewat WhatsApp">${svgWa}</a>
          <button class="kb-btn garis" type="button" data-bagi="${esc(k.id)}" data-judul="${esc(k.judul)}" aria-label="Bagikan ke Facebook, Instagram, X, dan lainnya">${svgBagi}</button></div>`}
      </div></article>`;
  }
  // v12: ringkasan & tab Perkembangan Beasiswa — hanya agregat (kelompok < 3 tampil "<3"), tanpa nama/nilai/sekolah perorangan
  function ringkasBea(k) {
    const b = data && data.beasiswa;
    if (!b || programKelas(k.program) !== 'pend') return '';
    return `<div class="kb-bea-mini">🎓 <b>${esc(b.binaan_aktif)}</b> penerima beasiswa aktif${b.persen_naik_kelas != null ? ' · <b>' + b.persen_naik_kelas + '%</b> naik kelas' : ''} · <a href="#" data-tab="beasiswa">Lihat perkembangan</a></div>`;
  }
  function panelBeasiswa() {
    const b = data.beasiswa;
    if (!b) return '<div class="kb-kosong">Data perkembangan beasiswa belum tersedia.</div>';
    const maks = Math.max(1, ...b.per_jenjang.map(j => typeof j.jumlah === 'number' ? j.jumlah : 2));
    const tr = b.tren_nilai || [];
    return `<div class="kb-bea">
      <div class="kb-ringkas"><div class="h"><strong>${esc(b.binaan_aktif)}</strong><small>penerima beasiswa aktif</small></div>
        <div class="e"><strong>${b.persen_naik_kelas != null ? b.persen_naik_kelas + '%' : '—'}</strong><small>naik kelas${b.persen_naik_kelas != null ? ' (dari ' + esc(b.dasar_naik_kelas) + ' laporan)' : ' — data belum cukup'}</small></div></div>
      <div class="kb-ringkas"><div class="h"><strong>${esc(b.lulus_jenjang)}</strong><small>lulus jenjang</small></div><div class="e"><strong>${esc(b.lanjut_jenjang)}</strong><small>lanjut ke jenjang berikutnya</small></div></div>
      <div class="kb-judul-bag">Penerima per jenjang</div>
      ${b.per_jenjang.length ? b.per_jenjang.map(j => `<div class="kb-jen"><span>${esc(j.jenjang)}</span><div class="kb-bar"><i data-w="${Math.round((typeof j.jumlah === 'number' ? j.jumlah : 2) / maks * 100)}"></i></div><b>${esc(j.jumlah)}</b></div>`).join('') : '<div class="kb-kosong">Belum ada data.</div>'}
      <div class="kb-judul-bag">Tren rata-rata nilai</div>
      ${tr.length ? `<div class="kb-tren">${tr.map(t => `<div><div class="kb-tren-bt" style="height:${Math.max(8, Math.round(t.rata))}%"><b>${t.rata}</b></div><small>${esc(t.semester)}</small></div>`).join('')}</div>`
        : '<div class="kb-kosong" style="padding:14px">Tren ditampilkan setelah minimal 3 laporan per semester.</div>'}
      <div class="kb-judul-bag">Cerita pilihan</div>
      ${b.cerita.length ? b.cerita.map(c => `<article class="kb-cerita-bea"><small>${esc(c.jenjang)} · ${esc(new Date(c.tanggal + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }))}</small><h4>${esc(c.judul)}</h4><p>${esc(c.cerita)}</p><small>— ${esc(c.nama_samaran)} (nama samaran)</small></article>`).join('')
        : '<div class="kb-kosong" style="padding:14px">Belum ada cerita yang ditayangkan.</div>'}
      <p class="kb-cap" style="margin-top:12px">Angka agregat dari laporan semester yang telah diverifikasi petugas. Kelompok di bawah 3 orang ditampilkan "&lt;3". Nama, nilai, dan sekolah penerima tidak ditampilkan.</p>
    </div>`;
  }
  function kecOk(x) { if (!F.kec) return true; const k = kunciKec(F.kec); return String(x.kecamatan || '').split(/[,;/]/).some(p => kunciKec(p) === k); }
  function kabarTersaring() {
    const q = F.cari.trim().toLowerCase();
    return data.kabar.filter(x => kecOk(x) && (!F.kat || kategori(x.program) === F.kat) && (!q || (x.judul + ' ' + (x.ringkas || '') + ' ' + (x.program || '')).toLowerCase().includes(q)));
  }
  function kartuKabar(x) {
    const kls = programKelas(x.program), kapan = x.tanggal_kegiatan ? tgl(x.tanggal_kegiatan) : relatif(x.waktu_tayang);
    return `<article class="kb-kartu">
      <a class="kb-kabar" href="#${esc(x.id)}">
        <div class="kb-kfoto kb-prog-${kls}">${x.foto ? `<img data-id="${esc(x.id)}" data-f="${esc(x.foto)}" alt="Dokumentasi: ${esc(x.judul)}" loading="lazy">` : `<span aria-hidden="true">${ikon[kls]}</span>`}</div>
        <div class="kb-kisi">
          <div class="kb-meta"><span class="kb-chip kb-prog-${kls}">${esc(kategori(x.program))}</span><time>${esc(kapan)}</time></div>
          <h4>${esc(x.judul)}</h4>
          ${x.kecamatan ? `<div class="kb-lok">${svgPin}${esc(x.kecamatan)}</div>` : ''}
          ${x.ringkas ? `<p>${esc(x.ringkas)}</p>` : ''}
          <div class="kb-rp">${rp(x.total_nilai)} tersalurkan · ${x.jumlah_penerima} penerima</div>
          <span class="kb-baca">Baca selengkapnya →</span>
        </div></a>
      <a class="kb-bagi" href="${waLink(x.judul, x.id, rp(x.total_nilai) + ' tersalurkan')}" target="_blank" rel="noopener noreferrer" aria-label="Bagikan lewat WhatsApp">${svgWa}</a>
    </article>`;
  }
  function filterKabar() {
    const n = k => data.kabar.filter(x => (!F.kat || kategori(x.program) === F.kat) && (!k || String(x.kecamatan || '').split(/[,;/]/).some(p => kunciKec(p) === kunciKec(k)))).length;
    const kat = [...new Set(data.kabar.map(x => kategori(x.program)))];
    const chip = (attr, nilai, label, aktif) => `<button type="button" class="kb-pil" ${attr}="${esc(nilai)}" aria-pressed="${aktif}">${label}</button>`;
    return `<div class="kb-saring" role="search">
      <div class="kb-saring-baris"><span class="kb-saring-lbl">Kecamatan</span><div class="kb-pils">${chip('data-kec', '', 'Semua <small>' + n('') + '</small>', !F.kec)}${KEC.map(k => chip('data-kec', k, esc(k) + ' <small>' + n(k) + '</small>', F.kec === k)).join('')}</div></div>
      ${kat.length > 1 ? `<div class="kb-saring-baris"><span class="kb-saring-lbl">Kategori</span><div class="kb-pils">${chip('data-kat', '', 'Semua', !F.kat)}${kat.map(k => chip('data-kat', k, esc(k), F.kat === k)).join('')}</div></div>` : ''}
      <label class="kb-cari"><span class="kb-saring-lbl">Cari kabar</span><input type="search" id="kb-cari" value="${esc(F.cari)}" placeholder="mis. modal usaha, beasiswa" autocomplete="off"></label>
    </div>`;
  }
  function isiKabar() {
    const box = document.getElementById('kb-kabar-grid'); if (!box) return;
    const xs = kabarTersaring();
    const sorot = !F.kec && !F.kat && !F.cari.trim();   // v39: kabar terbaru tampil besar bila tanpa saringan
    box.innerHTML = xs.length ? xs.map((x, i) => i === 0 && sorot && xs.length > 2 ? kartuKabar(x).replace('<article class="kb-kartu">', '<article class="kb-kartu kb-kartu-utama"><span class="kb-terbaru">Kabar terbaru</span>') : kartuKabar(x)).join('') : `<div class="kb-kosong kb-span">Belum ada kabar${F.kec ? ' di Kecamatan Lubuklinggau ' + esc(F.kec) : ''} untuk pilihan ini. <button type="button" class="kb-tautan" data-reset>Tampilkan semua</button></div>`;
    const sum = document.getElementById('kb-jml'); if (sum) sum.textContent = xs.length + ' kabar';
    document.querySelectorAll('[data-kec]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.kec || '') === F.kec)));
    document.querySelectorAll('[data-kat]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.kat || '') === F.kat)));
    pasangFoto(box);
  }
  // ── v18: hero "Highlight minggu ini" ──
  function hero(tayang) {
    const k = tayang.find(x => x.foto) || tayang[0];
    if (k) {
      return `<section class="kb-hero" aria-label="Highlight minggu ini">
        <a class="kb-hfoto" href="#${esc(k.id)}">${k.foto ? `<img data-id="${esc(k.id)}" data-f="${esc(k.foto)}" alt="Kampanye: ${esc(k.judul)}">` : `<span class="kb-ph">${ikon[programKelas(k.program)]}</span>`}</a>
        <div class="kb-hisi">
          <div class="kb-meta"><span class="kb-sorot">Highlight minggu ini</span><span class="kb-chip kb-prog-${programKelas(k.program)}">${esc(k.jenis_dana)}</span><span>Sisa ${k.sisa_hari} hari</span></div>
          <h2 class="kb-hjudul"><a href="#${esc(k.id)}">${esc(k.judul)}</a></h2>
          <p>${esc(k.ringkas)}</p>
          <div class="kb-bar" role="progressbar" aria-valuenow="${k.persen}" aria-valuemin="0" aria-valuemax="100" aria-label="Tercapai ${k.persen}%"><i data-w="${Math.min(100, k.persen)}"></i></div>
          <div class="kb-kumpul"><span><b>${rp(k.terkumpul)}</b> terkumpul dari ${rpRingkas(k.target)}</span><span>${k.persen}%</span></div>
          <div class="kb-hangka"><div><b>${k.donatur.toLocaleString('id-ID')}</b><small>donatur</small></div><div><b>${k.sisa_hari}</b><small>hari lagi</small></div><div><b>${esc(k.program)}</b><small>tujuan dana</small></div></div>
          <div class="kb-aksi"><button class="kb-btn utama" type="button" data-donasi="${esc(k.id)}">Cara berdonasi</button>
            <a class="kb-btn wa" href="${waLink(k.judul, k.id, k.persen + '% tercapai')}" target="_blank" rel="noopener noreferrer" aria-label="Bagikan lewat WhatsApp">${svgWa}<span class="kb-hp-sembunyi">WhatsApp</span></a>
            <button class="kb-btn garis" type="button" data-bagi="${esc(k.id)}" data-judul="${esc(k.judul)}" aria-label="Bagikan ke media sosial lain">${svgBagi}</button></div>
        </div></section>`;
    }
    const x = data.kabar.find(z => z.foto) || data.kabar[0];
    if (!x) return '';
    const kls = programKelas(x.program);
    return `<section class="kb-hero" aria-label="Highlight minggu ini">
      <a class="kb-hfoto kb-prog-${kls}" href="#${esc(x.id)}">${x.foto ? `<img data-id="${esc(x.id)}" data-f="${esc(x.foto)}" alt="Dokumentasi: ${esc(x.judul)}">` : `<span class="kb-ph">${ikon[kls]}</span>`}</a>
      <div class="kb-hisi">
        <div class="kb-meta"><span class="kb-sorot">Highlight minggu ini</span><span class="kb-chip kb-prog-${kls}">${esc(kategori(x.program))}</span><span>${esc(x.tanggal_kegiatan ? tgl(x.tanggal_kegiatan) : relatif(x.waktu_tayang))}</span></div>
        <h2 class="kb-hjudul"><a href="#${esc(x.id)}">${esc(x.judul)}</a></h2>
        ${x.ringkas ? `<p>${esc(x.ringkas)}</p>` : ''}
        <div class="kb-hangka"><div><b>${x.jumlah_penerima}</b><small>penerima</small></div><div><b>${rpRingkas(x.total_nilai)}</b><small>tersalurkan</small></div><div><b>${esc(x.kecamatan || 'Kota Lubuklinggau')}</b><small>lokasi</small></div></div>
        <div class="kb-aksi"><a class="kb-btn utama" href="#${esc(x.id)}">Baca selengkapnya</a>
          <a class="kb-btn wa" href="${waLink(x.judul, x.id, rp(x.total_nilai) + ' tersalurkan')}" target="_blank" rel="noopener noreferrer" aria-label="Bagikan lewat WhatsApp">${svgWa}<span class="kb-hp-sembunyi">WhatsApp</span></a>
          <button class="kb-btn garis" type="button" data-bagi="${esc(x.id)}" data-judul="${esc(x.judul)}" aria-label="Bagikan ke media sosial lain">${svgBagi}</button></div>
      </div></section>`;
  }
  // ── v40: banner geser Highlight — slide manual (admin) + kampanye berjalan, maks 5 ──
  const svgKiri = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
  const svgKanan = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>';
  const urlAman = u => /^(https:\/\/[^\s<>"'`]+|[a-z0-9_\-]+\.html(#[A-Za-z0-9_\-]*)?|#[A-Za-z0-9_\-]+)$/.test(String(u || '')) ? u : '';
  // v269: bingkai banner = ukuran gambar yang diminta di aplikasi admin: komputer 1920×800 (12:5), HP 1080×1080 (1:1). Gambar berukuran lain tampil utuh, tidak dipotong.
  const slHp = matchMedia('(max-width:599px)');
  const tlBk = id => (data.banner_kmp || {})[id] || {};
  function slUkur(root) {
    root.querySelectorAll('.kb-slider .kb-sfoto img').forEach(im => {
      const f = () => { const b = im.closest('.kb-sfoto'), r = im.naturalWidth / im.naturalHeight, t = slHp.matches && b.closest('.kb-slider').classList.contains('hp1') ? 1 : 2.4; if (r) b.classList.toggle('utuh', Math.abs(r / t - 1) > .03); };
      if (im.complete && im.naturalWidth) f(); else im.addEventListener('load', f, { once: true });
    });
  }
  let slUlang = null;
  slHp.addEventListener('change', () => { const el = document.querySelector('.kb-slider'); if (!el || !slUlang) return; const t = document.createElement('div'); t.innerHTML = slUlang(); if (!t.firstElementChild) return; el.replaceWith(t.firstElementChild); const n = document.querySelector('.kb-slider').parentNode; pasangFoto(n); animasiBar(n); slUkur(n); slMulai(); });
  function slider(tayang) {
    const hp = slHp.matches, pilih = (a, b) => (hp && b) || a;   // v269: HP memakai gambar 1:1 bila ada, selain itu gambar komputer 12:5
    const hl = (data.highlight || []).map(h => ({ jenis: 'hl', id: h.id, foto: pilih(h.foto, h.foto_hp), sq: hp && !!h.foto_hp, gambar: !!h.gambar && !!h.foto, judul: h.judul, label: h.label, teks: h.teks, tt: h.tombol_teks, url: urlAman(h.tombol_url) }));
    const km = tayang.map(k => [k, tlBk(k.id)]).filter(x => !x[1].sembunyi).map(([k, b]) => ({ jenis: 'kmp', id: k.id, foto: b.foto ? pilih(b.foto, b.foto_hp) : k.foto, sq: hp && !!(b.foto && b.foto_hp), gambar: !!b.gambar && !!b.foto, judul: k.judul, label: 'Kampanye · ' + k.jenis_dana, teks: k.ringkas, k }));
    const S = hl.concat(km).slice(0, 5);
    if (!S.length) return '';
    const titik = i => `<div class="kb-titik" role="tablist" aria-label="Pilih slide">${S.map((_, j) => `<button type="button" role="tab" data-ke="${j}" aria-label="Slide ${j + 1}" aria-selected="${j === i}"></button>`).join('')}</div>`;
    const tombol = x => {
      if (x.jenis === 'kmp') return `<button class="kb-sbtn" type="button" data-donasi="${esc(x.id)}" data-hl="${esc(x.id)}">Cara berdonasi →</button><a class="kb-sbtn garis" href="#${esc(x.id)}" data-hl="${esc(x.id)}">Lihat detail</a><button class="kb-sbtn garis kb-sbagi" type="button" data-bagi="${esc(x.id)}" data-judul="${esc(x.judul)}" aria-label="Bagikan">${svgBagi}</button>`;
      if (!x.url) return '';
      const luar = /^https:/.test(x.url);
      return `<a class="kb-sbtn" href="${esc(x.url)}" data-hl="${esc(x.id)}"${luar ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(x.tt || 'Selengkapnya')} →</a>`;
    };
    // slide gambar saja: seluruh gambar menjadi tautan, judul dibaca oleh pembaca layar
    const gbrTaut = x => { const u = x.k ? '#' + x.id : x.url, l = /^https:/.test(u); return u ? `<a class="kb-gtaut" href="${esc(u)}" data-hl="${esc(x.id)}" aria-label="${esc(x.judul)}"${l ? ' target="_blank" rel="noopener noreferrer"' : ''}></a>` : ''; };
    return `<section class="kb-slider${S.some(x => x.sq) ? ' hp1' : ''}" aria-roledescription="carousel" aria-label="Highlight BAZNAS Kota Lubuklinggau" data-n="${S.length}">
      <div class="kb-slides">${S.map((x, i) => `<article class="kb-slide${i ? '' : ' aktif'}${x.gambar ? ' gbr' : ''}" role="group" aria-roledescription="slide" aria-label="${i + 1} dari ${S.length}"${i ? ' aria-hidden="true"' : ''}>
        <div class="kb-sfoto${x.foto ? (x.k && x.foto === x.k.foto ? ' utuh' : '') : ' kosong'}">${x.foto ? `<img data-id="${esc(x.id)}" data-f="${esc(x.foto)}" alt="${esc(x.judul)}"${i ? ' loading="lazy"' : ' fetchpriority="high"'}>` : `<span class="kb-ph">${ikon[programKelas(x.k ? x.k.program : '')]}</span>`}${S.length > 1 ? titik(i) : ''}</div>
        ${x.gambar ? gbrTaut(x) : `<div class="kb-steks">
          ${x.label ? `<span class="kb-slabel">${esc(x.label)}</span>` : ''}
          <h2 class="kb-hjudul">${esc(x.judul)}</h2>
          ${x.teks ? `<p>${esc(x.teks)}</p>` : ''}
          ${x.k ? `<div class="kb-sprog"><div class="kb-bar" role="progressbar" aria-valuenow="${x.k.persen}" aria-valuemin="0" aria-valuemax="100" aria-label="Tercapai ${x.k.persen}%"><i data-w="${Math.min(100, x.k.persen)}"></i></div>
            <span><b>${rp(x.k.terkumpul)}</b> terkumpul · ${x.k.persen}% · sisa ${x.k.sisa_hari} hari</span></div>` : ''}
          <div class="kb-saksi">${tombol(x)}</div>
        </div>`}</article>`).join('')}</div>
      ${S.length > 1 ? `<div class="kb-snav"><button type="button" class="kb-panah" data-geser="-1" aria-label="Slide sebelumnya">${svgKiri}</button>${titik(0)}<button type="button" class="kb-panah" data-geser="1" aria-label="Slide berikutnya">${svgKanan}</button></div>` : ''}
    </section>`;
  }
  let slAktif = 0, slTimer = null, slJeda = false;
  function slKe(i) {
    const sl = document.querySelector('.kb-slider'); if (!sl) return;
    const xs = sl.querySelectorAll('.kb-slide'), n = xs.length; if (!n) return;
    slAktif = (i + n) % n;
    xs.forEach((x, j) => { x.classList.toggle('aktif', j === slAktif); if (j === slAktif) x.removeAttribute('aria-hidden'); else x.setAttribute('aria-hidden', 'true'); });
    sl.querySelectorAll('.kb-titik').forEach(t => t.querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-selected', String(j === slAktif))));
  }
  function slMulai() {
    clearInterval(slTimer); slAktif = 0;
    const sl = document.querySelector('.kb-slider'); if (!sl || +sl.dataset.n < 2) return;
    if (!gerakMinim) slTimer = setInterval(() => { if (!slJeda && !document.hidden) slKe(slAktif + 1); }, 6000);
    sl.addEventListener('mouseenter', () => { slJeda = true; }); sl.addEventListener('mouseleave', () => { slJeda = false; });
    sl.addEventListener('focusin', () => { slJeda = true; }); sl.addEventListener('focusout', () => { slJeda = false; });
    sl.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') slKe(slAktif - 1); else if (e.key === 'ArrowRight') slKe(slAktif + 1); });
    let x0 = null;
    sl.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; slJeda = true; }, { passive: true });
    sl.addEventListener('touchend', e => { if (x0 !== null) { const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 40) slKe(slAktif + (dx < 0 ? 1 : -1)); } x0 = null; slJeda = false; }, { passive: true });
  }
  // v40: statistik pengunjung (GA4, bila dipasang) — hanya nama tombol/ID konten, tanpa data pribadi
  const lacak = (nama, p) => { try { if (typeof window.gtag === 'function') window.gtag('event', nama, p || {}); } catch (e) { } };
  // ── v137: kalkulator zakat multi-jenis — parameter dari menu "Nisab & Jenis Zakat" (server), mesin hitung bersama ZK (zakat-hitung.js) ──
  const ZS = { kode: '', v: {} };
  function zP() {
    const z = data && data.zakat;
    if (z && z.ada && z.jenis && z.jenis.length) return z;
    return { ada: false, sk: C.nisabSumber, nisab: { penghasilan_bulan: C.nisabBulan, penghasilan_tahun: C.nisabBulan * 12, maal_tahun: C.nisabBulan * 12 }, ternak: [], tani: {},
      jenis: [{ kode: 'penghasilan', nama: 'Zakat Penghasilan', tarif: 2.5, haul: false, pengurang: false, ket: 'Gaji, upah, honor & tunjangan rutin. Dibayar setiap menerima penghasilan.' }] };
  }
  const zkSiap = () => typeof window.ZK !== 'undefined';
  function zkIsianHtml(P) {
    if (!zkSiap()) return '<p class="kb-kecil">Memuat kalkulator…</p>';
    const J = P.jenis.find(j => j.kode === ZS.kode) || P.jenis[0]; ZS.kode = J.kode;
    const F = ZK.isian(P, ZS.kode, ZS.v);   // v244: isian penghasilan sesuai cara hitung
    if (ZS.kode === 'pertanian' && ZS.v.harga == null) ZS.v.harga = /beras|biji/i.test(ZS.v.komoditas || '') ? (P.tani || {}).harga_beras : (P.tani || {}).harga_gabah;
    F.forEach(f => { if (ZS.v[f.id] == null) ZS.v[f.id] = ZK.bawaan(P, ZS.kode, f); });
    const id = f => 'kb-zf-' + f.id;
    return (J.ket ? `<p class="kb-zket">${esc(J.ket)}</p>` : '') + F.map(f => {
      const v = ZS.v[f.id], opsi = f.opsional ? ' <small>(opsional)</small>' : '';
      if (f.tipe === 'ya' || (f.tipe === 'pilih' && f.ops.length <= 3 && f.ops.every(o => o.length <= 22))) {
        const ops = f.tipe === 'ya' ? [['ya', 'Ya'], ['tidak', 'Tidak']] : f.ops.map(o => [o, o]);
        const bantu = ZS.kode === 'penghasilan' && f.id === 'periode' && ZK.BANTU_PERIODE ? `<p class="kb-zbantu">${esc(ZK.BANTU_PERIODE[v] || ZK.BANTU_PERIODE.Bulanan)}</p>` : '';   // v244
        return `<div class="kb-zlbl"><span>${esc(f.label)}</span><div class="kb-zseg" role="radiogroup" aria-label="${esc(f.label)}">${ops.map(o => `<button type="button" role="radio" aria-checked="${o[0] === v}" data-zf="${f.id}" data-zv="${esc(o[0])}">${esc(o[1])}</button>`).join('')}</div>${bantu}</div>`;
      }
      if (f.tipe === 'pilih') return `<label for="${id(f)}">${esc(f.label)}<select class="kb-zsel" id="${id(f)}" data-zf="${f.id}">${f.ops.map(o => `<option ${o === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
      const rpT = f.tipe === 'rp', n = ZK.ang(v), bulat = rpT || f.tipe === 'ekor' || f.tipe === 'bulan';   // v244: tipe bulan (1–12)
      return `<label for="${id(f)}">${esc(f.label)}${opsi}<span class="kb-rpin">${rpT ? '<span>Rp</span>' : ''}<input id="${id(f)}" data-zf="${f.id}" data-tipe="${f.tipe}" inputmode="${bulat ? 'numeric' : 'decimal'}" autocomplete="off" placeholder="0" value="${n ? (bulat ? Math.round(n).toLocaleString('id-ID') : String(v)) : ''}">${rpT ? '' : `<span>${{ gram: 'gram', kg: 'kg', ekor: 'ekor', bulan: 'bulan' }[f.tipe] || ''}</span>`}</span></label>`;
    }).map((h, i) => h + zkHargaCatatan(P, F[i])).join('');
  }
  // v220: harga acuan emas/perak/gabah/beras — tanggal & sumber; tetap bisa diubah pengunjung; harga kosong = pesan jelas
  function zkHargaCatatan(P, f) {
    if (!f.dari) return '';
    const tani = f.dari === 'tani', g = (tani ? P.tani : P[f.dari]) || {}, beras = tani && /beras|biji/i.test(ZS.v.komoditas || '');
    if (tani && /kebun/i.test(ZS.v.komoditas || '')) return '';
    const h = Number(tani ? (beras ? g.harga_beras : g.harga_gabah) : g.harga) || 0, nm = tani ? (beras ? 'beras' : 'gabah') : f.dari, sat = tani ? 'kg' : 'gram';
    if (!(h > 0)) return `<p class="kb-zharga kosong">Harga acuan ${nm} belum ditetapkan BAZNAS Kota Lubuklinggau. Isi harga per ${sat} saat ini agar nilai rupiahnya terhitung.</p>`;
    const tua = g.tanggal && Date.now() - new Date(g.tanggal + 'T00:00:00') > 30 * 864e5;
    return `<p class="kb-zharga">Harga acuan ${rp(h)}/${sat}${g.tanggal ? ' · per ' + esc(tgl(g.tanggal)) : ''}${g.sumber ? ' · sumber: ' + esc(g.sumber) : ''}${tua ? ' · <b>sudah lebih dari 30 hari</b>' : ''}. Anda dapat mengubahnya sesuai harga hari ini.</p>`;
  }
  const zkWa = kode => { const j = zP().jenis.find(x => x.kode === kode); return 'https://wa.me/' + (C.wa || '6281271448282') + '?text=' + encodeURIComponent(`Assalamu'alaikum BAZNAS Kota Lubuklinggau. Saya ingin konsultasi perhitungan ${j ? j.nama : 'zakat'}.`); };
  function zkHasilHtml(P) {
    if (!zkSiap()) return '<small>Memuat…</small><b>Rp 0</b>';
    if (ZT === 'mal' && !ZS.kode) { ZS.hasil = null; return '<small>Zakat Mal</small><b>—</b><span>Pilih jenis harta terlebih dahulu.</span>'; }
    const h = ZK.hitung(P, ZS.kode, ZS.v); ZS.hasil = h;   // v220: nilai hasil dibawa ke formulir pembayaran
    const kepala = ZK.JUDUL[h.status] || '', angka = ZK.angka(h);
    const pesan = h.status === 'belum' && P.pesan_belum ? P.pesan_belum : h.pesan || '', catatan = h.catatan ? `<span class="kb-zcatatan">${esc(h.catatan)}</span>` : '';   // v244: catatan tetap tampil
    const rinci = h.status !== 'kosong' && h.rincian.length ? `<details class="kb-zrinci"><summary>Rincian perhitungan</summary><dl>${h.rincian.map(x => `<dt>${esc(x[0])}</dt><dd>${esc(x[1])}</dd>`).join('')}</dl></details>` : '';
    return `<small>${kepala}${h.status === 'wajib' && ZS.kode === 'penghasilan' && h.satuan ? ' ' + esc(h.satuan) : h.status === 'wajib' && ZS.kode === 'profesi' ? ' per ' + (ZS.v.periode === 'Tahunan' ? 'tahun' : 'bulan') : ''}</small><b>${esc(angka)}</b><span>${esc(pesan)}</span>${catatan}${ZK.KONSULTASI && ZK.KONSULTASI.includes(ZS.kode) ? `<a class="kb-btn garis kb-zwa" href="${esc(zkWa(ZS.kode))}" target="_blank" rel="noopener noreferrer" data-lacak="konsultasi_wa">💬 Konsultasi via WA</a>` : ''}${h.alih ? '<button type="button" class="kb-btn garis" data-zk-alih="perdagangan" style="margin-top:6px">Hitung sebagai zakat perdagangan →</button>' : ''}${rinci}`;
  }
  function zkNisabTeks(P) {
    const n = P.nisab || {};
    if (!P.ada) return `Nisab ${rp(n.penghasilan_bulan)}/bulan · kadar 2,5% (${esc(P.sk || '')})`;
    return `Nisab penghasilan ${rp(n.penghasilan_bulan)}/bulan · maal ${rp(n.maal_tahun)}/tahun<br><span>Dasar: ${esc(P.dasar_label)}${P.sk ? ' · ' + esc(P.sk) : ''}${P.dasar === 'EMAS' && P.emas && P.emas.harga ? ' · emas ' + rp(P.emas.harga) + '/gram' : ''}</span>`;
  }
  function zkPerbarui(semua) {
    const P = zP(), f = document.getElementById('kb-zf'), o = document.getElementById('kb-hasilz'); if (!o) return;
    if (semua && f) f.innerHTML = zkIsianHtml(P);
    const h = zkSiap() && ZS.kode ? ZK.hitung(P, ZS.kode, ZS.v) : { status: 'kosong' };
    o.className = 'kb-hasilz ' + h.status + (h.status === 'wajib' && h.zakat ? ' wajib' : '');
    o.innerHTML = zkHasilHtml(P);
    clearTimeout(zkPerbarui.t); if (h.status !== 'kosong') zkPerbarui.t = setTimeout(() => lacak('hitung_zakat', { jenis: ZS.kode, capai_nisab: h.status === 'wajib' }), 1500);
  }
  function samping() {
    const P = zP(); if (!P.jenis.some(j => j.kode === ZS.kode)) { ZS.kode = P.jenis[0].kode; ZS.v = {}; }
    return `<aside class="kb-samping" id="zakat" aria-label="Kalkulator zakat">
      <div class="kb-kalk">
        <h2>Kalkulator zakat</h2>
        <p class="kb-kecil">${zkNisabTeks(P)}</p>
        ${P.jenis.length > 1 ? `<label for="kb-zj">Jenis zakat<select class="kb-zsel" id="kb-zj">${P.jenis.map(j => `<option value="${esc(j.kode)}" ${j.kode === ZS.kode ? 'selected' : ''}>${esc(j.nama)}</option>`).join('')}</select></label>` : ''}
        <div class="kb-zf" id="kb-zf">${zkIsianHtml(P)}</div>
        <div class="kb-hasilz" id="kb-hasilz" aria-live="polite">${zkHasilHtml(P)}</div>
        ${data && data.online_umum ? `<button class="kb-cta" type="button" data-ol-umum="zakat" style="width:100%;border:0;cursor:pointer">💳 Bayar Zakat Online</button>
        <button class="kb-btn garis" type="button" data-ol-umum="infak" style="width:100%;margin-top:8px">Infak/Sedekah online</button>
        <p class="kb-kecil" style="margin:6px 0 0;text-align:center">QRIS · Virtual Account · e-wallet · e-BSZ langsung terbit</p>` : `<a class="kb-cta" href="${esc(C.muzaki)}">Tunaikan Zakat Sekarang</a>`}
        ${data && data.online_khusus && (data.online_khusus.fitrah || data.online_khusus.fidyah) ? `<div class="kb-ol-ram">${data.online_khusus.fitrah ? `<button class="kb-btn utama" type="button" data-ol-umum="fitrah" style="width:100%;margin-top:10px">🌙 Zakat Fitrah ${esc(data.online_khusus.fitrah.tahun_hijriah)} H — ${rp(data.online_khusus.fitrah.kelas[0].nominal)}/jiwa</button>` : ''}
          ${data.online_khusus.fidyah ? `<button class="kb-btn garis" type="button" data-ol-umum="fidyah" style="width:100%;margin-top:8px">Fidyah — ${rp(data.online_khusus.fidyah.kelas[0].nominal)}/hari</button>` : ''}</div>` : ''}
        <p class="kb-aman">${svgPerisai}<span>Transfer hanya ke rekening atas nama <b>BAZNAS Kota Lubuklinggau</b>. Bukti Setor Zakat (BSZ) dapat menjadi pengurang penghasilan kena pajak.</span></p>
        ${P.ada && (P.rek_zakat || P.dasar_hukum) ? `<details class="kb-zrinci"><summary>Rekening &amp; dasar hukum</summary><dl>${P.rek_zakat ? `<dt>Zakat</dt><dd>${esc(P.rek_zakat)}</dd>` : ''}${P.rek_infak ? `<dt>Infak/sedekah</dt><dd>${esc(P.rek_infak)}</dd>` : ''}${P.dasar_hukum ? `<dt>Dasar hukum</dt><dd>${esc(P.dasar_hukum)}</dd>` : ''}</dl></details>` : ''}
      </div>
      <nav class="kb-transparan" aria-label="Transparansi"><b>Transparansi</b>
        <a href="${esc(C.laporanKeuangan)}" rel="noopener noreferrer">Laporan keuangan →</a>
        <a href="${esc(C.cekSetoran)}">Cek setoran &amp; verifikasi BSZ →</a>
        <a href="pengajuan.html">Ajukan bantuan →</a>
        <a href="pengajuan.html#lapor-belanja">🧾 Lapor belanja bantuan →</a>
        <a href="${esc(C.muzaki)}">Daftar muzaki / donatur →</a></nav>
    </aside>`;
  }
  const svgPin = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0114 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';
  const svgBagi = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
  const svgPerisai = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>';
  const svgWa = '<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4 5.1 5.1 0 003.2.7 2.7 2.7 0 001.8-1.3 2.2 2.2 0 00.2-1.3c-.1-.1-.3-.2-.5-.3z"/></svg>';

  // ═══ v141: BERANDA — tampilan mengikuti rancangan landing BAZNAS Kota Lubuklinggau; semua angka & isi tetap dari data aplikasi ═══
  const PILAR = [
    { k: 'makmur', nama: 'Linggau Makmur', tag: 'Ekonomi', ik: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>', isi: 'Pemberdayaan UMKM mustahik: bantuan modal dan gerobak/alat usaha produktif seperti program Z-Chicken, disertai pendampingan sampai mandiri.' },
    { k: 'cerdas', nama: 'Linggau Cerdas', tag: 'Pendidikan', ik: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5"/>', isi: 'Beasiswa pendidikan dari SD hingga perguruan tinggi bagi pelajar dan mahasiswa dari keluarga kurang mampu.' },
    { k: 'peduli', nama: 'Linggau Peduli', tag: 'Kemanusiaan', ik: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>', isi: 'Bantuan fakir miskin, marbot masjid, panti asuhan, lansia, rumah tidak layak huni, dan tanggap bencana.' },
    { k: 'sehat', nama: 'Linggau Sehat', tag: 'Kesehatan', ik: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>', isi: 'Bantuan layanan kesehatan, ongkos berobat rujukan, dan pendampingan berobat bagi warga dhuafa.' }];
  // ── v269: TEKS BAGIAN — teks asli di sini; yang diubah admin (Highlight Kabar › Tata letak › Ubah teks) datang dari data.tata_letak.opsi.teks.
  // [kunci, nama di formulir admin, teks asli]. {tahun} diganti otomatis. Nomor rekening, angka, nisab, dan ketentuan syariah/hukum sengaja tidak ada di sini.
  const TEKS = {
    beranda: [['alis', 'Label kecil', 'Linggau Juara · Maju Kotanya, Sejahtera Masyarakatnya'], ['judul', 'Judul, bagian awal', 'Sucikan Harta,'], ['aksen', 'Judul, kata yang digarisbawahi', 'Sejahterakan Umat'], ['akhir', 'Judul, bagian akhir', 'Kota Lubuklinggau'],
      ['isi', 'Deskripsi', 'Salurkan zakat, infak, dan sedekah Anda melalui lembaga resmi pemerintah yang amanah, transparan, dan tepat sasaran untuk membantu mustahik di seluruh kecamatan di Kota Lubuklinggau.']],
    dampak: [['judul', 'Judul', 'Dampak zakat Anda tahun {tahun}'], ['isi', 'Deskripsi', 'Langsung dari pembukuan BAZNAS Kota Lubuklinggau.'], ['kosong', 'Judul saat angka belum ada', 'Jangkauan layanan kami']],
    unggulan: [['alis', 'Label kecil', 'Kampanye unggulan'], ['tombol', 'Teks tombol', 'Donasi sekarang']],
    hitung: [['ajak', 'Ajakan Iduladha', 'Siapkan qurban Anda dari sekarang, tunai atau menabung.'], ['tombol', 'Teks tombol Iduladha', 'Lihat pilihan qurban'], ['tutup', 'Teks tombol batas kampanye', 'Donasi sebelum ditutup']],
    kabar: [['alis', 'Label kecil', 'Jejak Kebaikan'], ['judul', 'Judul', 'Kabar terbaru penyaluran zakat Anda'], ['isi', 'Deskripsi', 'Dokumentasi program yang telah sampai ke tangan mustahik di Kota Lubuklinggau.'], ['kosong', 'Keterangan saat belum ada kabar', 'Kabar penyaluran akan tampil di sini setelah ditayangkan.']],
    kampanye: [['alis', 'Label kecil', 'Kabar Kebaikan'], ['judul', 'Judul', 'Kampanye ZIS & DSKL yang sedang berjalan'], ['isi', 'Deskripsi', 'Pilih kampanye yang menyentuh hati Anda. Setiap donasi dicatat dan dilaporkan penyalurannya.']],
    zakat: [['alis', 'Label kecil', 'Kalkulator Zakat'], ['judul', 'Judul', 'Hitung kewajiban zakat Anda dalam satu menit']],
    qurban: [['alis', 'Label kecil', 'Program Qurban {tahun}'], ['judul', 'Judul', 'Berqurban tunai, menabung, atau patungan sapi bersama BAZNAS'], ['isi', 'Deskripsi', 'Pilih hewan, daftar sendiri di sini, lalu setor tunai atau cicil.']],
    rekening: [['alis', 'Label kecil', 'Kanal Pembayaran Resmi'], ['judul', 'Judul', 'Transfer hanya ke rekening atas nama BAZNAS Kota Lubuklinggau'], ['isi', 'Deskripsi', 'Pisahkan rekening zakat dan infak agar dana tercatat sesuai peruntukannya.']],
    program: [['alis', 'Label kecil', '4 Pilar Linggau Juara'], ['judul', 'Judul', 'Setiap rupiah bergerak untuk empat kebutuhan paling mendasar warga'], ['isi', 'Deskripsi', 'Program penyaluran BAZNAS Kota Lubuklinggau dirancang selaras dengan arah pembangunan Kota Lubuklinggau, menjangkau mustahik di delapan kecamatan.'],
      ...PILAR.map(p => [p.k, p.nama, p.isi]), ['taqwa', 'Linggau Taqwa', 'Pembinaan mualaf, syiar zakat ke masjid dan instansi, serta penguatan Unit Pengumpul Zakat (UPZ) sebagai ujung tombak kebaikan di setiap lingkungan.']],
    alur: [['alis', 'Label kecil', 'Alur Mudah Berzakat'], ['judul', 'Judul', 'Tiga langkah, kebaikan Anda sampai'],
      ['l1', 'Langkah 1', 'Hitung atau pilih jenis ZIS'], ['i1', 'Penjelasan langkah 1', 'Gunakan kalkulator zakat, atau pilih zakat, infak, sedekah, maupun kampanye yang ingin Anda dukung.'],
      ['l2', 'Langkah 2', 'Bayar online atau transfer'], ['i2', 'Penjelasan langkah 2', 'Bayar online (QRIS, Virtual Account, e-wallet), transfer ke rekening resmi BAZNAS Kota Lubuklinggau, atau tunaikan langsung di kantor layanan kami.'],
      ['l3', 'Langkah 3', 'Terima Bukti Setor Zakat'], ['i3', 'Penjelasan langkah 3', 'Pembayaran online langsung menerbitkan e-BSZ. Untuk transfer manual, kirim bukti via WhatsApp lalu BSZ resmi dikirimkan setelah dana terverifikasi.']],
    transparansi: [['alis', 'Label kecil', 'Transparansi & Akuntabilitas'], ['judul', 'Judul', 'Amanah yang bisa Anda periksa sendiri'], ['isi', 'Deskripsi', 'Laporan keuangan, verifikasi setoran, dan layanan informasi publik terbuka untuk seluruh masyarakat.']]
  };
  let teksAdmin = {};
  /** Teks bagian yang sudah aman untuk HTML: milik admin bila ada, selain itu teks asli. */
  function tx(b, k, tahun) {
    const asli = TEKS[b].find(x => x[0] === k)[2], v = (teksAdmin[b] || {})[k];
    return esc((typeof v === 'string' && v.trim() ? v : asli).replace(/\{tahun\}/g, tahun || ''));
  }
  const kepala = (b, tahun) => `<span class="lp-alis">${tx(b, 'alis', tahun)}</span><h2>${tx(b, 'judul', tahun)}</h2>`;
  const PILAR_WARNA = { makmur: '#F59E0B', cerdas: '#3B82F6', peduli: '#F43F5E', sehat: '#14B8A6' };
  const KAT_KMP = [['', 'Semua'], ['pend', 'Pendidikan'], ['sos', 'Sosial'], ['kes', 'Kesehatan & Bencana'], ['eko', 'Ekonomi & Qurban']];
  let fKmp = '', ZT = 'penghasilan', ZF = { jiwa: 1 };
  const ikonSvg = (d, w) => `<svg width="${w || 22}" height="${w || 22}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const kelasKmp = k => { const c = programKelas(k.program); return /qurban|kurban/i.test(k.program + ' ' + k.judul + ' ' + k.jenis_dana) ? 'eko' : c === 'lain' ? 'sos' : c; };
  // rekening: dari menu Nisab & Jenis Zakat (teks bebas, mis. "Bank Sumsel Babel Syariah 803-01-00247; BSI 7020-637-794") — bila kosong pakai cadangan konfigurasi
  // v235: utamakan menu admin "Rekening & QRIS Publik" (data.rekening_publik: {id,kelompok,bank,no,an,ket,qris}); kelompok kosong → teks lama
  function rekTeks(teks) {
    const L = [];
    String(teks || '').split(/[;\n·]+/).forEach(s => { const m = s.match(/(\d[\d\s.-]{6,}\d)/); if (!m) return; const bank = s.replace(m[1], '').replace(/[-–:·,|]+\s*$/, '').replace(/\b(rek(ening)?\.?|zakat|infa[kq]|sedekah|qurban|a\.?n\.?.*)$/i, '').replace(/[\s\-–—:·,|]+$/, '').trim(); L.push({ bank: bank || 'Rekening', no: m[1].trim() }); });
    return L;
  }
  function rekDaftar(jenis) {
    const R = ((data && data.rekening_publik) || []).filter(x => x.kelompok === jenis);
    if (R.length) return R;
    if (jenis === 'qurban') return rekTeks(data && data.qurban && data.qurban.rekening);
    const P = zP(), L = rekTeks(jenis === 'zakat' ? P.rek_zakat : P.rek_infak);
    return L.length ? L : ((C.rekening || {})[jenis] || []).map(([bank, no]) => ({ bank, no }));
  }
  const svgSalin = '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>', svgQris = '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>';
  function rekBaris(x, judul, kls) {
    return `<div class="lp-acc"><div class="lp-acc-tx"><div class="lp-k ${kls}">${esc(x.bank)} · ${judul}</div><div class="lp-no">${esc(x.no)}</div>${x.ket ? `<div class="lp-acc-ket">${esc(x.ket)}</div>` : ''}</div>
      <div class="lp-acc-aksi">${x.qris ? `<button type="button" class="lp-copy lp-qris" data-qris="${esc(x.id)}" aria-label="Tampilkan QRIS ${esc(x.bank)}">${ikonSvg(svgQris, 18)}QRIS</button>` : ''}<button type="button" class="lp-copy" data-salin="${esc(String(x.no).replace(/\D/g, ''))}">${ikonSvg(svgSalin, 18)}Salin</button></div></div>`;
  }
  // v235: dialog QRIS (gambar lewat /api/foto bila ada, cadangan foto_publik); tombol unduh & salin nomor
  function qrisBuka(id) {
    const x = ((data && data.rekening_publik) || []).find(k => k.id === id); if (!x || !x.qris) return;
    const KEL = { zakat: 'Zakat', infak: 'Infak/Sedekah', qurban: 'Qurban (titipan)' };
    let d = document.getElementById('kb-qris-dlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'kb-qris-dlg'; d.className = 'kb-upz-dlg kb-qris-dlg'; document.body.appendChild(d);
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-qris-tutup]')) d.close(); }); }
    const src = fotoSrc(x.id, x.qris), nama = 'QRIS-' + x.bank.replace(/[^A-Za-z0-9]+/g, '-') + '-' + (KEL[x.kelompok] || '').replace(/[^A-Za-z]+/g, '') + '.png';
    d.innerHTML = `<div class="kb-upz-kepala"><div><h3>QRIS ${esc(KEL[x.kelompok] || '')}</h3><p>${esc(x.bank)} · a.n. ${esc(x.an || 'BAZNAS Kota Lubuklinggau')}</p></div><button type="button" data-qris-tutup aria-label="Tutup">×</button></div>
      <div class="kb-qris-isi"><div class="kb-qris-gbr"><img id="kb-qris-img" alt="Kode QRIS ${esc(x.bank)} a.n. ${esc(x.an || 'BAZNAS Kota Lubuklinggau')}"></div>
        <p class="kb-qris-cat">Pindai dengan aplikasi bank atau dompet digital. Pastikan nama penerima yang muncul <b>BAZNAS Kota Lubuklinggau</b> sebelum membayar.</p>
        <div class="kb-qris-aksi"><a class="lp-btn lp-emas" id="kb-qris-unduh" download="${esc(nama)}" href="#">Unduh QRIS</a>
        <button type="button" class="lp-copy" data-salin="${esc(String(x.no).replace(/\D/g, ''))}">${ikonSvg(svgSalin, 18)}Salin no. rek ${esc(x.no)}</button></div>
        ${x.ket ? `<p class="kb-qris-cat">${esc(x.ket)}</p>` : ''}</div>`;
    const img = d.querySelector('#kb-qris-img'), un = d.querySelector('#kb-qris-unduh'), pakai = u => { img.src = u; un.href = u; };
    img.onerror = async () => { img.onerror = null; try { const r = await api('foto_publik', { id: x.id, foto: x.qris }); if (r.ok) pakai('data:' + r.mime + ';base64,' + r.base64); } catch (e) { } };
    if (src) pakai(src); else img.onerror();
    if (d.showModal) d.showModal(); else d.setAttribute('open', ''); lacak('lihat_qris', { kelompok: x.kelompok });
  }
  document.addEventListener('click', e => { const q = e.target.closest('[data-qris]'); if (q) { e.preventDefault(); qrisBuka(q.dataset.qris); } });
  const waKonfirm = (jenis, nominal) => 'https://wa.me/' + (C.wa || '6281271448282') + '?text=' + encodeURIComponent(`Assalamu'alaikum BAZNAS Kota Lubuklinggau.\nSaya ingin konfirmasi transfer:\n- Jenis: ${jenis}\n- Nominal: ${nominal ? rp(nominal) : ''}\n- Nama: \n- Bank pengirim: \nBukti transfer saya lampirkan. Mohon diterbitkan Bukti Setor Zakat (BSZ). Terima kasih.`);
  function lpToast(m) { const t = document.getElementById('lp-toast'); if (!t) return; t.textContent = m; t.classList.add('tampil'); clearTimeout(lpToast.t); lpToast.t = setTimeout(() => t.classList.remove('tampil'), 2400); }
  function lpHero(tayang) {
    const dm = tlDampak(), ol = data && data.online_umum, x = data.kabar.find(z => z.foto), k = tayang.find(z => z.foto);
    const foto = x ? { id: x.id, f: x.foto, alt: 'Dokumentasi: ' + x.judul } : k ? { id: k.id, f: k.foto, alt: 'Kampanye: ' + k.judul } : null;
    const upz = +data.upz_aktif || 0;
    return `<section class="lp-hero" id="beranda"><div class="lp-wrap lp-hero-isi">
      <div class="lp-rv">
        <span class="lp-alis">${tx('beranda', 'alis')}</span>
        <h1>${tx('beranda', 'judul')} <span class="lp-garis">${tx('beranda', 'aksen')}<svg viewBox="0 0 300 20" preserveAspectRatio="none" aria-hidden="true"><path d="M2 14 C 60 2, 110 18, 160 8 S 250 4, 298 12" fill="none" stroke="#D4AF37" stroke-width="5" stroke-linecap="round"/></svg></span> ${tx('beranda', 'akhir')}</h1>
        <p class="lp-lead">${tx('beranda', 'isi')}</p>
        <div class="lp-cta">${ol ? `<button type="button" class="lp-btn lp-emas" data-ol-umum="zakat">Tunaikan Zakat Online ${ikonSvg('<path d="M5 12h14M13 6l6 6-6 6"/>', 20)}</button>` : `<a class="lp-btn lp-emas" href="#rekening">Tunaikan Zakat Sekarang ${ikonSvg('<path d="M5 12h14M13 6l6 6-6 6"/>', 20)}</a>`}
          <a class="lp-btn lp-garis-btn" href="#zakat">${ikonSvg('<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15v3M8 18.5h4"/>', 20)} Hitung Zakat Anda</a></div>
        <div class="lp-chips"><span class="lp-chip"><i></i>Lembaga resmi pemerintah</span><span class="lp-chip"><i></i>Sesuai syariat &amp; PSAK 109</span><span class="lp-chip"><i></i>Bukti Setor Zakat resmi</span></div>
      </div>
      <div class="lp-scene lp-rv">
        <div class="lp-scene-kartu">
          ${foto ? `<a class="lp-scene-foto" href="#${esc(foto.id)}"><img data-id="${esc(foto.id)}" data-f="${esc(foto.f)}" alt="${esc(foto.alt)}" fetchpriority="high"></a>` : ''}
          <svg class="lp-land" viewBox="0 0 500 300" aria-hidden="true"><circle cx="380" cy="120" r="34" fill="#D4AF37" opacity=".9"/>
            <path d="M0 210 C 60 170, 110 150, 160 165 C 200 90, 250 60, 300 80 C 330 95, 345 140, 372 168 C 420 150, 470 160, 500 175 V300 H0z" fill="#0B7A44" opacity=".55"/>
            <path d="M0 230 C 80 200, 140 205, 210 222 C 280 238, 360 205, 500 215 V300 H0z" fill="#06422A"/>
            <g fill="#0E5A38"><rect x="60" y="205" width="22" height="24" rx="2"/><path d="M57 207 l14 -11 14 11z"/><rect x="96" y="198" width="30" height="32" rx="2"/><path d="M93 200 l18 -13 18 13z"/><rect x="380" y="200" width="26" height="26" rx="2"/><path d="M377 202 l16 -12 16 12z"/><rect x="418" y="206" width="20" height="20" rx="2"/></g>
            <path d="M-10 262 C 60 238, 120 285, 200 262 S 330 236, 400 258 S 470 272, 510 252" fill="none" stroke="#D4AF37" stroke-width="5" stroke-linecap="round" opacity=".95"/>
            <path d="M-10 282 C 70 262, 130 300, 210 280 S 340 258, 410 276 S 480 288, 510 272" fill="none" stroke="#7FD1A6" stroke-width="2.5" stroke-linecap="round" opacity=".55"/></svg>
        </div>
        <div class="lp-float lp-juara"><img src="linggau-juara.webp" alt="Logo Linggau Juara" width="40" height="39"><span>Bersinergi dengan<i>Pemerintah Kota Lubuklinggau</i></span></div>
        <div class="lp-float lp-impact"><h4>${dm.penerima ? 'Ringkasan dampak ' + esc(dm.tahun) : 'Layanan kami'}</h4>
          ${dm.penerima ? `<div class="lp-row"><span>Mustahik terbantu</span><b>${dm.penerima.toLocaleString('id-ID')}</b></div>` : ''}
          <div class="lp-row"><span>Kampanye aktif</span><b>${tayang.length}</b></div>
          ${upz ? `<button type="button" class="lp-row lp-row-btn" data-upz title="Lihat daftar UPZ"><span>UPZ bersinergi</span><b>${upz.toLocaleString('id-ID')} ›</b></button>` : `<div class="lp-row"><span>Dana tersalurkan</span><b>${rpRingkas(dm.tersalurkan)}</b></div>`}</div>
      </div></div></section>`;
  }
  // v154: dialog daftar UPZ bersinergi (nama lembaga, kategori, wilayah; tanpa kontak/rekening). Penggalang perorangan: angka saja.
  function upzBuka() {
    const U = (data && data.upz_publik) || { daftar: [], perorangan: 0 }, L = U.daftar || [];
    let d = document.getElementById('kb-upz-dlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'kb-upz-dlg'; d.className = 'kb-upz-dlg'; document.body.appendChild(d);
      d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-upz-tutup]')) d.close(); const k = e.target.closest('[data-upz-kat]'); if (k) { d.dataset.kat = k.dataset.upzKat; isi(); } });
      d.addEventListener('input', e => { if (e.target.id === 'kb-upz-cari') isi(); }); }
    const kat = [...new Set(L.map(u => u.kategori))];
    function isi() {
      const q = ((document.getElementById('kb-upz-cari') || {}).value || '').toLowerCase(), kk = d.dataset.kat || '';
      const S = L.filter(u => (!kk || u.kategori === kk) && (!q || (u.nama + ' ' + u.kecamatan + ' ' + u.kelurahan).toLowerCase().includes(q)));
      const g = {}; S.forEach(u => (g[u.kategori] = g[u.kategori] || []).push(u));
      document.getElementById('kb-upz-isi').innerHTML = S.length ? Object.keys(g).map(k => `<h4>${esc(k)} <small>${g[k].length}</small></h4><ul>${g[k].map(u => `<li><b>${esc(u.nama)}</b><span>${esc([u.kelurahan, u.kecamatan].filter(Boolean).join(', ') || 'Kota Lubuklinggau')}</span>${u.status !== 'Aktif' ? `<i>${esc(u.status)}</i>` : ''}</li>`).join('')}</ul>`).join('') : '<p class="kb-upz-kosong">Tidak ditemukan.</p>';
      d.querySelectorAll('[data-upz-kat]').forEach(b => b.classList.toggle('aktif', (b.dataset.upzKat || '') === kk));
    }
    d.innerHTML = `<div class="kb-upz-kepala"><div><h3>UPZ Bersinergi se-Kota Lubuklinggau</h3><p>${L.length.toLocaleString('id-ID')} Unit Pengumpul Zakat${U.perorangan ? ` · ${U.perorangan.toLocaleString('id-ID')} penggalang perorangan` : ''}</p></div><button type="button" data-upz-tutup aria-label="Tutup">×</button></div>
      <input type="search" id="kb-upz-cari" placeholder="Cari nama UPZ atau kecamatan…" autocomplete="off">
      ${kat.length > 1 ? `<div class="kb-upz-kat"><button type="button" data-upz-kat="">Semua</button>${kat.map(k => `<button type="button" data-upz-kat="${esc(k)}">${esc(k.replace(/^UPZ /, ''))}</button>`).join('')}</div>` : ''}
      <div id="kb-upz-isi" class="kb-upz-isi"></div>
      <p class="kb-upz-cat">${U.perorangan ? `Ditambah <b>${U.perorangan.toLocaleString('id-ID')} penggalang perorangan</b> terverifikasi — namanya tidak ditampilkan untuk melindungi data pribadi. ` : ''}Lembaga Anda ingin menjadi UPZ? <a href="penggalang.html">Daftar di sini</a>.</p>`;
    d.dataset.kat = ''; isi(); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }
  function lpProgram() {
    const pc = Object.assign({ makmur: 50, cerdas: 25, peduli: 15, sehat: 10 }, C.pilar || {});
    return `<section class="lp-sec" id="program"><div class="lp-wrap">
      <div class="lp-head lp-rv">${kepala('program')}
        <p>${tx('program', 'isi')}</p></div>
      <div class="lp-pilar">${PILAR.map(p => `<article class="lp-pcard lp-p-${p.k} lp-rv"><div class="lp-pi">${ikonSvg(p.ik, 26)}</div><span class="lp-tag">${p.tag}</span><h3>${p.nama}</h3><p>${tx('program', p.k)}</p>
        <div class="lp-share"><span>Porsi alokasi infak</span><b>${pc[p.k]}%</b></div></article>`).join('')}</div>
      <div class="lp-alloc lp-rv"><small>Komposisi penyaluran infak/sedekah tidak terikat (setelah hak amil) sesuai keputusan pimpinan BAZNAS Kota Lubuklinggau</small>
        <div class="lp-alloc-bar">${PILAR.map(p => `<i style="width:${pc[p.k]}%;background:${PILAR_WARNA[p.k]}"></i>`).join('')}</div>
        <small>${PILAR.map(p => p.nama.replace('Linggau ', '') + ' ' + pc[p.k] + '%').join(' · ')}</small></div>
      <div class="lp-taqwa lp-rv"><div class="lp-pi">${ikonSvg('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', 28)}</div>
        <div><span class="lp-badge">Program pendukung</span><h3>Linggau Taqwa — Dakwah &amp; Advokasi</h3>
        <p>${tx('program', 'taqwa')}</p></div></div>
    </div></section>`;
  }
  function lpKampanye(tayang, selesai) {
    const ada = KAT_KMP.filter(([k]) => !k || tayang.some(x => kelasKmp(x) === k));
    return `<section class="lp-sec lp-lunak" id="kampanye"><div class="lp-wrap">
      <div class="lp-head lp-rv">${kepala('kampanye')}
        <p>${tx('kampanye', 'isi')}</p></div>
      ${tayang.length ? `${ada.length > 2 ? `<div class="lp-pills" role="group" aria-label="Saring kampanye">${ada.map(([k, l]) => `<button type="button" class="lp-pill" data-fkmp="${k}" aria-pressed="${fKmp === k}">${l}</button>`).join('')}</div>` : ''}
        <div class="lp-rail" id="lp-rail" tabindex="0" aria-label="Daftar kampanye, geser ke samping"></div>`
        : '<div class="kb-kosong">Belum ada kampanye yang berjalan. Pantau terus halaman ini.</div>'}
      ${selesai.length ? `<details class="lp-selesai"><summary>Kampanye selesai (${selesai.length})</summary><div class="kb-grid">${selesai.map(kartuKampanye).join('')}</div></details>` : ''}
    </div></section>`;
  }
  function isiKmp() {
    const box = document.getElementById('lp-rail'); if (!box) return;
    const L = data.kampanye.filter(k => k.status === 'Tayang' && (!fKmp || kelasKmp(k) === fKmp));
    box.innerHTML = L.length ? L.map(kartuKampanye).join('') : '<div class="kb-kosong">Tidak ada kampanye pada kategori ini.</div>';
    document.querySelectorAll('[data-fkmp]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.fkmp === fKmp)));
    pasangFoto(box); animasiBar(box);
  }
  function lpJejak(bln) {
    if (!data.kabar.length) {   // v268: belum ada kabar → bagian ini disembunyikan, kecuali ada data beasiswa untuk ditampilkan
      const b = data.beasiswa; if (!b || !b.binaan_aktif) return '';
      const J = b.per_jenjang.filter(j => !/belum dicatat/i.test(j.jenjang)), nil = j => typeof j.jumlah === 'number' ? j.jumlah : 2, mk = Math.max(1, ...J.map(nil));
      return `<section class="lp-sec" id="kabar"><div class="lp-wrap tl-bea"><div class="lp-rv"><b>${esc(b.binaan_aktif)}</b><h2>penerima beasiswa aktif</h2><p>${tx('kabar', 'kosong')}</p></div>
        ${J.length ? `<div class="lp-rv"><h3>Jenjang yang sudah tercatat</h3>${J.map(j => `<div class="kb-jen"><span>${esc(j.jenjang)}</span><div class="kb-bar"><i data-w="${Math.round(nil(j) / mk * 100)}"></i></div><b>${esc(j.jumlah)}</b></div>`).join('')}</div>` : ''}</div></section>`;
    }
    return `<section class="lp-sec" id="kabar"><div class="lp-wrap">
      <div class="lp-head lp-rv">${kepala('kabar')}
        <p>${tx('kabar', 'isi')}</p></div>
      <div class="kb-tabs" role="tablist">
        <button role="tab" aria-selected="${tabAktif !== 'beasiswa'}" data-tab="kabar">Kabar Penyaluran</button>
        ${data.beasiswa ? `<button role="tab" aria-selected="${tabAktif === 'beasiswa'}" data-tab="beasiswa" id="beasiswa">Perkembangan Beasiswa</button>` : ''}
      </div>
      <div id="kb-panel">${tabAktif === 'beasiswa' ? panelBeasiswa()
        : (!data.bulan_ini.penerima && !data.bulan_ini.tersalurkan ? '' : `<div class="kb-ringkas"><div class="h"><strong data-hitung="${data.bulan_ini.penerima}">${data.bulan_ini.penerima}</strong><small>Penerima bulan ${esc(bln)}</small></div>
           <div class="e"><strong>${rpRingkas(data.bulan_ini.tersalurkan)}</strong><small>Disalurkan bulan ${esc(bln)}</small></div></div>`) +
          (data.kabar.length ? filterKabar() + '<div class="kb-judul-bag">Kabar penyaluran terbaru · <span id="kb-jml"></span></div><div class="kb-grid lp-ngrid" id="kb-kabar-grid"></div>' : '<div class="kb-kosong">Belum ada kabar penyaluran.</div>')}</div>
    </div></section>`;
  }
  // v220: kalkulator 4 tab — Penghasilan (termasuk Profesi) · Zakat Mal (kartu berkelompok) · Zakat Fitrah · Fidyah. Daftar jenis tetap dari server.
  const ZK_PENGHASILAN = ['penghasilan', 'profesi'];
  function zTabDari(kode) { return ZK_PENGHASILAN.includes(kode) ? 'penghasilan' : 'mal'; }
  const FD = { orang: 1, hari: 1, atas: '' };
  const fitrahTunggu = () => (data && data.online_khusus && data.online_khusus.fitrah_tunggu) || 'Menunggu SK penetapan zakat fitrah dari BAZNAS Kota Lubuklinggau.';
  function fitrahHtml() {
    const t = tarifK('fitrah'), n = Math.max(1, +ZF.jiwa || 1);
    if (!t) return `<div class="kb-ztunggu"><b>⏳ Menunggu SK penetapan</b><p>${esc(fitrahTunggu())} Nilai zakat fitrah per jiwa ditetapkan setiap Ramadan berdasarkan harga beras setempat. Pembayaran online dibuka setelah SK terbit.</p></div>`;
    return `<label for="kb-zf-jiwa">Jumlah jiwa yang ditanggung<span class="kb-rpin"><input id="kb-zf-jiwa" data-fitrah="jiwa" inputmode="numeric" value="${n}"><span>jiwa</span></span></label>
      <p class="kb-zket">Nilai zakat fitrah ${esc(t.tahun_hijriah)} H ditetapkan BAZNAS Kota Lubuklinggau: <b>${rp(t.kelas[0].nominal)}</b> per jiwa${t.kelas.length > 1 ? ' (kelas ' + esc(t.kelas[0].kelas || 'utama') + ')' : ''} · ${esc(t.sk)}.</p>`;
  }
  function fitrahHasil() {
    const t = tarifK('fitrah'), n = Math.max(1, +ZF.jiwa || 1), per = t ? t.kelas[0].nominal : 0, z = n * per;
    if (!t) return { z: 0, html: '<small>Zakat fitrah</small><b>—</b><span>Menunggu SK penetapan nilai zakat fitrah.</span>' };
    return { z, html: `<small>Total zakat fitrah keluarga</small><b>${rp(z)}</b><span>${n} jiwa × ${rp(per)}</span>` };
  }
  // v220: fidyah — jumlah orang × hari per orang × tarif SK (server menghitung ulang)
  const fdBatas = () => ({ o: Math.floor(+FD.orang || 0), h: Math.floor(+FD.hari || 0) });
  function fidyahHtml() {
    const t = tarifK('fidyah');
    if (!t) return `<div class="kb-ztunggu"><b>Fidyah online sedang tidak dibuka</b><p>Silakan menunaikan fidyah melalui transfer ke rekening resmi atau datang ke kantor layanan BAZNAS Kota Lubuklinggau.</p></div>`;
    return `<p class="kb-zket">Fidyah untuk puasa Ramadan yang ditinggalkan karena uzur syar'i (sakit menahun, lanjut usia, hamil/menyusui sesuai ketentuan). Tarif <b>${rp(t.kelas[0].nominal)}</b> per hari per orang · ${esc(t.sk)}.</p>
      <label for="kb-fd-orang">Jumlah orang<span class="kb-rpin"><input id="kb-fd-orang" data-fidyah="orang" inputmode="numeric" value="${esc(FD.orang)}"><span>orang</span></span></label>
      <label for="kb-fd-hari">Hari per orang (1–60)<span class="kb-rpin"><input id="kb-fd-hari" data-fidyah="hari" inputmode="numeric" value="${esc(FD.hari)}"><span>hari</span></span></label>
      <label for="kb-fd-atas">Atas nama <small>(opsional)</small><span class="kb-rpin"><input id="kb-fd-atas" data-fidyah="atas" maxlength="60" placeholder="Kosongkan bila diri sendiri" value="${esc(FD.atas)}"></span></label>`;
  }
  function fidyahHasil() {
    const t = tarifK('fidyah'), { o, h } = fdBatas(), per = t ? t.kelas[0].nominal : 0;
    if (!t) return { z: 0, html: '<small>Fidyah</small><b>—</b><span>Fidyah online sedang tidak dibuka.</span>' };
    const salah = !(o >= 1 && o <= 10) ? 'Jumlah orang 1–10.' : !(h >= 1 && h <= 60) ? 'Hari per orang 1–60.' : '';
    if (salah) return { z: 0, salah, html: `<small>Total fidyah</small><b>—</b><span>${salah}</span>` };
    return { z: o * h * per, html: `<small>Total fidyah</small><b>${rp(o * h * per)}</b><span>${o} orang × ${h} hari × ${rp(per)}${FD.atas ? ' · a.n. ' + esc(FD.atas) : ''}</span>` };
  }
  function zkKartuHtml(mal) {
    return `<p class="kb-zket">Pilih jenis harta yang akan dihitung:</p>` + ZK.kelompok(mal).map(g => `<div class="kb-zgrup"><b>${esc(g[0])}</b><div class="kb-zkartu">${g[1].map(j =>
      `<button type="button" data-zk-pilih="${esc(j.kode)}"><span>${esc(String(j.nama).replace(/^Zakat\s+/i, ''))}</span>${j.ket ? `<small>${esc(j.ket)}</small>` : ''}</button>`).join('')}</div></div>`).join('');
  }
  function lpKalk() {
    const P = zP(), peng = P.jenis.filter(j => ZK_PENGHASILAN.includes(j.kode)), mal = P.jenis.filter(j => !ZK_PENGHASILAN.includes(j.kode));
    if (ZT === 'mal' && !mal.length) ZT = 'penghasilan';
    if (ZT === 'penghasilan' && !peng.some(j => j.kode === ZS.kode)) { ZS.kode = (peng[0] || P.jenis[0]).kode; ZS.v = {}; }
    if (ZT === 'mal' && ZS.kode && !mal.some(j => j.kode === ZS.kode)) { ZS.kode = ''; ZS.v = {}; }
    const tab = (k, l) => `<button type="button" class="lp-ztab" role="tab" aria-selected="${ZT === k}" data-ztab="${k}">${l}</button>`;
    const J = P.jenis.find(j => j.kode === ZS.kode);
    const isi = ZT === 'fitrah' ? `<div class="kb-zf" id="kb-zf-fitrah">${fitrahHtml()}</div>`
      : ZT === 'fidyah' ? `<div class="kb-zf" id="kb-zf-fidyah">${fidyahHtml()}</div>`
      : ZT === 'mal' && !ZS.kode ? `<div class="kb-zf" id="kb-zpilih">${zkKartuHtml(mal)}</div>`
      : `${ZT === 'penghasilan' && peng.length > 1 ? `<div class="kb-zseg" role="radiogroup" aria-label="Jenis penghasilan" style="margin-bottom:6px">${peng.map(j => `<button type="button" role="radio" aria-checked="${j.kode === ZS.kode}" data-zk-pilih="${esc(j.kode)}">${esc(String(j.nama).replace(/^Zakat\s+/i, ''))}</button>`).join('')}</div>` : ''}
        ${ZT === 'mal' ? `<div class="kb-zjenis"><span>Jenis: <b>${esc(J ? J.nama : '')}</b></span><button type="button" class="kb-btn garis" data-zk-ganti>Ganti jenis</button></div>` : ''}
        <div class="kb-zf" id="kb-zf">${zkIsianHtml(P)}</div>`;
    return `<section class="lp-sec lp-lunak" id="zakat" aria-label="Kalkulator zakat"><div class="lp-wrap kb-kalk lp-kalk">
      <div class="lp-head lp-rv">${kepala('zakat')}
        <p class="kb-kecil lp-nisab">${zkNisabTeks(P)}</p></div>
      <div class="lp-calc lp-rv">
        <div class="lp-calc-in">
          <div class="lp-ztabs" role="tablist" aria-label="Jenis zakat">${tab('penghasilan', 'Penghasilan')}${mal.length ? tab('mal', 'Zakat Mal') : ''}${tab('fitrah', 'Zakat Fitrah')}${tab('fidyah', 'Fidyah')}</div>
          ${isi}
        </div>
        <div class="lp-calc-out">${lpCalcOut(P)}</div>
      </div>
    </div></section>`;
  }
  function lpCalcOut(P) {
    const ol = data && data.online_umum, fit = ZT === 'fitrah', fid = ZT === 'fidyah', F = fit ? fitrahHasil() : fid ? fidyahHasil() : null;
    const tombol = fit ? (tarifK('fitrah') ? `<button class="lp-btn lp-emas" type="button" data-ol-umum="fitrah">🌙 Bayar Zakat Fitrah Online</button>` : '')
      : fid ? (tarifK('fidyah') ? `<button class="lp-btn lp-emas" type="button" data-ol-umum="fidyah">Bayar Fidyah Online</button>` : '')
      : ol ? `<button class="lp-btn lp-emas" type="button" data-ol-umum="zakat">💳 Bayar Zakat Online</button><button class="lp-btn lp-ghost" type="button" data-ol-umum="infak">Infak/Sedekah online</button>` : '';
    const idH = fit ? 'kb-hasilz-fitrah' : fid ? 'kb-hasilz-fidyah' : 'kb-hasilz';
    return `<span class="lp-lbl">${fit ? 'Zakat fitrah' : fid ? 'Fidyah' : 'Hasil perhitungan'}</span>
      <div class="kb-hasilz${F && F.z ? ' wajib' : ''}" id="${idH}" aria-live="polite">${F ? F.html : zkHasilHtml(P)}</div>
      ${tombol}${tombol ? '<p class="lp-note" style="text-align:center">QRIS · Virtual Account · e-wallet · e-BSZ langsung terbit</p>' : ''}
      <a class="lp-btn ${tombol ? 'lp-ghost' : 'lp-emas'}" href="#rekening" data-ke-rek>Transfer ke rekening resmi ${ikonSvg('<path d="M5 12h14M13 6l6 6-6 6"/>', 18)}</a>
      <p class="lp-note">Hasil kalkulator bersifat panduan. Untuk kasus khusus (warisan, usaha besar, pertanian, ternak, tambang, harta temuan), silakan konsultasi dengan amil di kantor layanan.</p>
      ${P.ada && P.dasar_hukum ? `<details class="kb-zrinci lp-dasar"><summary>Dasar hukum</summary><p>${esc(P.dasar_hukum)}</p></details>` : ''}`;
  }
  function lpRekening() {
    const blok = (jenis, judul, kls) => rekDaftar(jenis).map(x => rekBaris(x, judul, kls)).join(''), rq = rekDaftar('qurban');
    return `<section class="lp-sec" id="rekening"><div class="lp-wrap">
      <div class="lp-head lp-rv">${kepala('rekening')}
        <p>${tx('rekening', 'isi')} Untuk fidyah, gunakan rekening infak dengan berita transfer <b>FIDYAH</b>.</p></div>
      <div class="lp-pay">
        <div class="lp-banks">
          <div class="lp-bank lp-rv"><div class="lp-bank-h lp-bz"><span>Rekening Zakat</span><small>a.n. BAZNAS Kota Lubuklinggau</small></div>${blok('zakat', 'Zakat', 'z')}</div>
          <div class="lp-bank lp-rv"><div class="lp-bank-h lp-bi"><span>Rekening Infak/Sedekah</span><small>a.n. BAZNAS Kota Lubuklinggau</small></div>${blok('infak', 'Infak/Sedekah', 'i')}</div>
          ${rq.length ? `<div class="lp-bank lp-rv"><div class="lp-bank-h lp-bq"><span>Rekening Qurban</span><small>Dana titipan · terpisah dari zakat &amp; infak</small></div>${blok('qurban', 'Qurban', 'q')}</div>` : ''}
          <p class="kb-aman">${svgPerisai}<span>Bukti Setor Zakat (BSZ) dapat menjadi pengurang penghasilan kena pajak. BAZNAS tidak pernah meminta transfer ke rekening pribadi.</span></p>
        </div>
        <aside class="lp-niat lp-rv" aria-label="Bacaan niat zakat mal">
          <span class="lp-alis" style="color:var(--lp-emas-tinta)">Niat Zakat Mal</span>
          <h3>Bacalah niat saat Anda menunaikan zakat</h3>
          <p class="lp-ar" lang="ar" dir="rtl">نَوَيْتُ أَنْ أُخْرِجَ زَكَاةَ مَالِي فَرْضًا لِلّٰهِ تَعَالَى</p>
          <p class="lp-lt">Nawaitu an ukhrija zakāta mālī fardhan lillāhi ta'ālā.</p>
          <p class="lp-tr">"Aku niat mengeluarkan zakat hartaku, fardu karena Allah Ta'ala."</p>
          <a class="lp-btn lp-hijau" id="lp-wa-konfirm" target="_blank" rel="noopener noreferrer" href="${waKonfirm('Zakat/Infak', 0)}">${'<svg width="20" height="20"><use href="#i-wa"/></svg>'}Konfirmasi Transfer via WhatsApp</a>
          <a class="lp-tautan" href="pengajuan.html#setoran">Sudah konfirmasi? Cek setoran &amp; verifikasi BSZ →</a>
        </aside>
      </div>
    </div></section>`;
  }
  function lpAlur() {
    return `<section class="lp-sec lp-lunak" id="alur"><div class="lp-wrap">
      <div class="lp-head lp-rv">${kepala('alur')}</div>
      <div class="lp-steps"><svg class="lp-river" viewBox="0 0 800 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 20 C 100 0, 180 40, 280 20 S 460 0, 540 20 S 700 40, 800 18" fill="none" stroke="#D4AF37" stroke-width="3" stroke-dasharray="2 10" stroke-linecap="round"/></svg>
        <div class="lp-step lp-rv"><div class="lp-n">1</div><h3>${tx('alur', 'l1')}</h3><p>${tx('alur', 'i1')}</p></div>
        <div class="lp-step lp-rv"><div class="lp-n">2</div><h3>${tx('alur', 'l2')}</h3><p>${tx('alur', 'i2')}</p></div>
        <div class="lp-step lp-rv"><div class="lp-n">3</div><h3>${tx('alur', 'l3')}</h3><p>${tx('alur', 'i3')}</p></div>
      </div></div></section>`;
  }
  function lpTransparansi() {
    const t = (href, k, h, p, go, luar) => `<a class="lp-tlink lp-rv" href="${esc(href)}"${luar ? ' target="_blank" rel="noopener noreferrer"' : ''}><span class="lp-k">${k}</span><h3>${h}</h3><p>${p}</p><span class="lp-go">${go}</span></a>`;
    return `<section class="lp-sec" id="transparansi"><div class="lp-wrap">
      <div class="lp-head lp-rv">${kepala('transparansi')}
        <p>${tx('transparansi', 'isi')}</p></div>
      <div class="lp-tgrid4">
        ${t(C.laporanKeuangan, 'Tahunan', 'Laporan Keuangan', 'Laporan posisi keuangan dan perubahan dana sesuai PSAK 109.', 'Lihat laporan →', 1)}
        ${t(C.cekSetoran, 'Muzaki &amp; Donatur', 'Cek Setoran &amp; BSZ', 'Periksa setoran Anda dan verifikasi keaslian Bukti Setor Zakat.', 'Cek sekarang →')}
        ${t('ppid.html', 'UU 14/2008', 'PPID BAZNAS', 'Daftar informasi publik, permohonan informasi, dan pengajuan keberatan secara daring.', 'Buka PPID →')}
        ${t('pengajuan.html', 'Layanan Mustahik', 'Ajukan Bantuan', 'Formulir pengajuan bantuan bagi warga yang membutuhkan, lengkap dengan cek status pengajuan.', 'Ajukan sekarang →')}
      </div>
      <a class="lp-blj lp-rv" href="pengajuan.html#lapor-belanja"><span class="lp-blj-i" aria-hidden="true">🧾</span><span><b>Lapor Belanja Bantuan</b>
        <small>Penerima bantuan modal usaha / barang: kirim foto nota pembelian paling lambat 14 hari sejak bantuan diterima.</small></span><span class="lp-go">Lapor sekarang →</span></a></div></section>`;
  }
  // ═══ v249: Tanggap Bencana — ringkasan per kejadian tanpa nama penerima ═══
  function lpBencana() { return '<section class="lp-sec" id="tanggap-bencana" hidden><div class="lp-wrap"><div class="lp-head lp-rv"><span class="lp-alis">BAZNAS Tanggap Bencana</span><h2>Bantuan untuk penyintas bencana</h2><p>Ringkasan bantuan per kejadian di Kota Lubuklinggau. Nama dan data pribadi penerima tidak ditampilkan.</p></div><div class="bcp-grid" id="bcp-grid"></div></div></section>'; }
  async function isiBencana() {
    const sec = document.getElementById('tanggap-bencana'), g = document.getElementById('bcp-grid'); if (!sec || !g) return;
    let r; try { r = await api('bcn_publik'); } catch (e) { return; }
    if (!r || !r.ok || !r.data || !r.data.length) return;
    const W = { 'Tanggap darurat': '#b91c1c', 'Pemulihan': '#b45309', 'Selesai': '#047857' };
    g.innerHTML = r.data.slice(0, 6).map(k => `<article class="bcp-k lp-rv"><span class="bcp-s" style="color:${W[k.status] || '#475569'}">● ${esc(k.status)}</span><h3>${esc(k.nama)}</h3>
      <p class="bcp-m">${esc(k.jenis)} · ${new Date(String(k.tanggal).slice(0, 10) + "T00:00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })} · Kec. ${esc(k.kecamatan || '')}</p>
      <div class="bcp-n"><div><b>${k.kk_dibantu.toLocaleString('id-ID')}</b><span>KK dibantu</span></div><div><b>${k.jiwa_dibantu.toLocaleString('id-ID')}</b><span>jiwa</span></div><div><b>${rp(k.nilai)}</b><span>bantuan tersalur</span></div></div>
      ${k.nilai_pemulihan ? `<p class="bcp-m">Tanggap darurat ${rp(k.nilai_darurat)} · Pemulihan ${rp(k.nilai_pemulihan)}</p>` : ''}</article>`).join('');
    sec.hidden = false; lpReveal(sec);
  }
  function lpReveal(root) {
    const el = (root || document).querySelectorAll('.lp-rv:not(.lp-in)');
    if (gerakMinim || !('IntersectionObserver' in window)) { el.forEach(e => e.classList.add('lp-in')); return; }
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('lp-in'); io.unobserve(en.target); } }), { threshold: .12 });
    el.forEach(e => io.observe(e));
  }
  function lpGulir(id) { const e = document.getElementById(id); if (e) e.scrollIntoView({ behavior: gerakMinim ? 'auto' : 'smooth', block: 'start' }); }
  // ═══ v144: Program Qurban — paket, sapi terbuka (tanpa nama), daftar mandiri, cek status (kode + 4 digit WA) ═══
  const QBL = { KAMBING: ['Kambing/Domba', '1 ekor untuk 1 orang'], SAPI17: ['Patungan Sapi (1/7)', '1 sapi dibagi 7 orang, bayar per orang'], SAPI: ['Sapi Utuh', '1 ekor dibayar 1 orang, boleh atas nama s.d. 7 orang'], TITIP_KAMBING: ['Titip Sembelih Kambing', 'hewan milik sendiri, bayar biaya operasional'], TITIP_SAPI: ['Titip Sembelih Sapi', 'hewan milik sendiri, bayar biaya operasional'] };
  const QBS = { lunas: 'Lunas ✓', mencicil: 'Mencicil', 'menunggu setoran': 'Menunggu setoran', 'menunggu harga': 'Menunggu harga', kedaluwarsa: 'Tahan slot habis — hubungi petugas', batal: 'Dibatalkan' };
  const QB = { d: {} };
  const qbInfo = () => (data && data.qurban && (data.qurban.tampil || data.qurban.buka) && data.qurban.paket) ? data.qurban : null;   // v222: tampil walau belum dibuka
  const qbBuka = () => { const q = qbInfo(); return !!(q && q.buka); };
  // v232: katalog kelas hewan (hanya kelas berharga SK; tanpa kisaran estimasi)
  const qbKat = (q, kode) => (q.katalog || []).find(k => k.kode === kode);
  const qbKatLbl = k => k.ras + ' — ' + k.kelas;
  const qbKatJ = { sapi: '🐄 Sapi', kambing: '🐐 Kambing', domba: '🐑 Domba' };
  const qbKatOk = (k, paket) => k.berharga !== false && (k.jenis === 'sapi' ? paket === 'SAPI17' || paket === 'SAPI' : paket === 'KAMBING');   // v234: kelas sapi untuk patungan & utuh
  const qbKatH = (k, paket) => paket === 'SAPI17' ? k.harga_bagian : k.harga_paket;
  const QB_URUT = ['KAMBING', 'SAPI17', 'SAPI', 'TITIP_KAMBING', 'TITIP_SAPI'];
  const qbPaketKode = q => QB_URUT.filter(c => q.paket.some(p => p.kode === c) || (q.katalog || []).some(k => qbKatOk(k, c)));
  const qbHargaPilih = (q, paket, kat) => { const k = kat && qbKat(q, kat); if (k) return qbKatH(k, paket); const p = q.paket.find(x => x.kode === paket); return p ? p.harga_paket : 0; };
  const qbMulai = (q, paket) => { const a = []; const p = q.paket.find(x => x.kode === paket); if (p) a.push(p.harga_paket); (q.katalog || []).forEach(k => { if (qbKatOk(k, paket)) a.push(qbKatH(k, paket)); }); return a.length ? Math.min.apply(null, a) : 0; };
  const QB_TAHAP = ['Daftar & Akad', 'Lunas', 'Hewan Siap', 'Disembelih', 'Laporan'];
  const qbHariKe = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
  function qbCicil(harga, q) {   // sama dengan server qCicilan_: setoran bulanan mulai bulan ini s.d. batas pelunasan
    const h = q.hari_ini || new Date().toISOString().slice(0, 10), b = q.batas_lunas; if (!b || h > b) return null;
    const n = Math.max(1, (+b.slice(0, 4) - +h.slice(0, 4)) * 12 + (+b.slice(5, 7) - +h.slice(5, 7)) + (+b.slice(8, 10) >= +h.slice(8, 10) ? 1 : 0));
    return { bulan: n, per_bulan: Math.ceil(harga / n / 1000) * 1000 };
  }
  const QB_DRAF = 'kb-qb-draf';
  const qbDrafSimpan = f => { try { const o = {}; ['nama', 'wa', 'atas_nama', 'alamat', 'kelompok', 'cara_bayar'].forEach(k => o[k] = f[k] ? f[k].value : ''); sessionStorage.setItem(QB_DRAF, JSON.stringify(o)); } catch (e) { } };
  const qbDrafMuat = () => { try { return JSON.parse(sessionStorage.getItem(QB_DRAF) || '{}'); } catch (e) { return {}; } };
  const qbDrafHapus = () => { try { sessionStorage.removeItem(QB_DRAF); } catch (e) { } };
  function qbTahapHtml(t) {
    const ke = t && t.ke || 0; if (!ke) return '';
    return `<ol class="kb-qb-tahap" aria-label="Tahap qurban">${QB_TAHAP.map((x, i) => `<li class="${i + 1 < ke ? 'ok' : i + 1 === ke ? 'on' : ''}"><span>${i + 1 < ke ? '✓' : i + 1}</span>${x}${i + 1 === ke ? ' <small>(sekarang)</small>' : ''}</li>`).join('')}</ol>`;
  }
  // v234: tampilan publik ramah — ① pilih cara ② pilih hewan (nama ras & kelas) ③ isi data & akad ④ setor tunai/cicil
  const QB_CARA = [['KAMBING', '🐐', 'Kambing / Domba', '1 ekor untuk 1 orang', 'kambing'], ['SAPI17', '🐄', 'Patungan Sapi', '1 sapi untuk 7 orang — bayar per orang', 'sapi'],
    ['SAPI', '🐂', 'Sapi Utuh', '1 ekor dibayar 1 orang, boleh atas nama s.d. 7 orang', 'sapi'], ['TITIP', '🤝', 'Titip Sembelih', 'hewan milik sendiri — BAZNAS menyembelih & menyalurkan', '']];
  function qbKatIsi() {
    const q = qbInfo(); if (!q) return ''; const KL = q.katalog || [], buka = qbBuka(), j = QB.j, mode = QB.m || 'SAPI17';
    const adaKat = KL.some(k => k.berharga !== false && (j === 'sapi' ? k.jenis === 'sapi' : k.jenis === 'kambing' || k.jenis === 'domba'));   // v235: pilihan standar disembunyikan bila kelas katalog sudah berharga
    const std = adaKat ? null : j === 'sapi' ? q.paket.find(p => p.kode === mode) : j === 'kambing' ? q.paket.find(p => p.kode === 'KAMBING') : null;
    const ci = h => q.tabungan_buka && h ? qbCicil(h, q) : null;
    const kartu = (judul, sub, bobot, ciri, h, satuan, tombol, catH) => `<div class="lp-qb-kartu lp-qb-hewan"><div class="lp-qb-jenis">${judul}</div><small>${sub}${bobot ? ' · ' + esc(bobot) : ''}</small>
      ${h ? `<div class="lp-qb-harga">${rp(h)}</div><small>${satuan}</small>${catH ? `<small>${catH}</small>` : ''}${ci(h) ? `<small class="lp-qb-cicil">atau menabung <b>${rp(ci(h).per_bulan)}/bulan</b> × ${ci(h).bulan} bulan</small>` : ''}` : '<div class="lp-qb-tunggu">Harga diumumkan setelah SK</div>'}
      ${ciri ? `<small class="lp-qb-ciri">${esc(ciri)}</small>` : ''}${h ? (buka ? tombol : '<button type="button" class="lp-btn lp-emas" disabled>Pendaftaran segera dibuka</button>') : ''}</div>`;
    const tab = ['sapi', 'kambing', 'domba'].filter(x => KL.some(k => k.jenis === x) || (x === 'sapi' && q.paket.some(p => p.kode === 'SAPI17' || p.kode === 'SAPI')) || (x === 'kambing' && q.paket.some(p => p.kode === 'KAMBING')));
    const L = KL.filter(k => k.jenis === j);
    return `<div class="lp-qb-tab" role="tablist">${tab.map(x => `<button type="button" role="tab" aria-selected="${x === j}" class="${x === j ? 'on' : ''}" data-qb="jenis" data-qb-j="${x}">${qbKatJ[x]}</button>`).join('')}</div>
      ${j === 'sapi' ? `<div class="lp-qb-mode"><span>Cara berqurban sapi:</span>${[['SAPI17', 'Patungan 1/7'], ['SAPI', 'Sapi utuh (1 orang)']].map(m => `<button type="button" class="${mode === m[0] ? 'on' : ''}" data-qb="mode" data-qb-m="${m[0]}">${m[1]}</button>`).join('')}</div>` : ''}
      <div class="lp-qb-grid">${std ? kartu('Pilihan standar BAZNAS', j === 'sapi' ? 'sapi lokal sesuai survei harga' : 'kambing/domba lokal sesuai survei harga', '', '', std.harga_paket, j === 'sapi' ? (mode === 'SAPI17' ? 'per orang (1/7)' : '1 ekor untuk 1 orang') : '1 ekor untuk 1 orang',
        `<button type="button" class="lp-btn lp-emas" data-qb="daftar" data-qb-paket="${esc(std.kode)}">Pilih</button>`, std.harga_hewan ? 'hewan ' + rp(std.harga_hewan) + ' + operasional ' + rp(std.biaya_ops) : '') : ''}
      ${L.map(k => { const pk = j === 'sapi' ? mode : 'KAMBING', h = k.berharga ? qbKatH(k, pk) : 0;
        return kartu(esc(k.ras), esc(k.kelas), k.bobot, k.ciri, h, j === 'sapi' ? (mode === 'SAPI17' ? 'per orang (1/7) · 1 ekor ' + rp(k.harga_paket) : '1 ekor untuk 1 orang') : '1 ekor untuk 1 orang',
          `<button type="button" class="lp-btn lp-emas" data-qb="daftar" data-qb-paket="${pk}" data-qb-kat="${esc(k.kode)}">Pilih ${esc(k.ras)}</button>`); }).join('')}</div>`;
  }
  function lpQurban() {
    const q = qbInfo(); document.querySelectorAll('[data-qb-nav]').forEach(a => a.hidden = !q); if (!q) return '';
    const buka = qbBuka(), KL = q.katalog || [];
    if (!QB.j) QB.j = KL.some(k => k.jenis === 'sapi') || q.paket.some(p => p.kode === 'SAPI17') ? 'sapi' : 'kambing';
    const sisaH = q.iduladha ? qbHariKe(q.hari_ini || new Date().toISOString().slice(0, 10), q.iduladha) : null;
    const pl = q.pelaksanaan, pel = pl && pl.disembelih ? `<div class="lp-qb-pel lp-rv"><b>🐄 Pelaksanaan Qurban ${pl.tahun}</b><span>${pl.disembelih} dari ${pl.hewan} hewan telah disembelih${pl.lokasi ? ' di ' + pl.lokasi + ' lokasi' : ''}${pl.kantong.total ? ` · <b>${pl.kantong.total.toLocaleString('id-ID')}</b> kantong daging tersalurkan (mustahik/warga ${pl.kantong.mustahik.toLocaleString('id-ID')}, pekurban ${pl.kantong.pekurban.toLocaleString('id-ID')}, panitia ${pl.kantong.panitia.toLocaleString('id-ID')})` : ''}.</span><small>Pekurban dapat melihat foto hewannya lewat tombol Cek Status.</small></div>` : '';   // v239
    const hitung = sisaH !== null && sisaH >= 0 ? `<div class="lp-qb-hitung lp-rv"><b>${sisaH}</b><span>hari menuju Iduladha ${q.tahun}<small>${tglP(q.iduladha)}${q.iduladha_tetap ? '' : ' (perkiraan)'}${q.batas_lunas ? ' · batas pelunasan tabungan ' + tglP(q.batas_lunas) : ''}</small></span></div>` : '';
    const langkah = `<ol class="lp-qb-langkah lp-rv"><li><b>1</b>Pilih cara berqurban</li><li><b>2</b>Pilih hewan</li><li><b>3</b>Isi data &amp; setujui akad</li><li><b>4</b>Setor tunai atau menabung</li></ol>`;
    const titip = q.paket.filter(p => p.kode.indexOf('TITIP') === 0);
    const cara = `<div class="lp-qb-grid lp-qb-cara lp-rv">${QB_CARA.map(c => { const m = c[0] === 'TITIP' ? (titip.length ? Math.min.apply(null, titip.map(p => p.harga_paket)) : 0) : qbMulai(q, c[0]);
      const ada = c[0] === 'TITIP' ? titip.length : qbPaketKode(q).includes(c[0]) || KL.some(k => k.jenis === c[4] || (c[4] === 'kambing' && k.jenis === 'domba'));
      if (!ada) return '';
      const tb = c[0] === 'TITIP' ? (buka && titip.length ? `<button type="button" class="lp-btn lp-ghost" data-qb="daftar" data-qb-paket="${esc(titip[0].kode)}">Daftar titip sembelih</button>` : '')
        : `<button type="button" class="lp-btn lp-ghost" data-qb="cara" data-qb-c="${c[0]}">Lihat pilihan hewan</button>`;
      return `<div class="lp-qb-kartu"><div class="lp-qb-jenis">${c[1]} ${c[2]}</div><small>${c[3]}</small>${m ? `<div class="lp-qb-harga"><small>mulai</small> ${rp(m)}</div><small>${c[0] === 'SAPI17' ? 'per orang' : c[0] === 'TITIP' ? 'biaya operasional' : 'per ekor'} · sudah termasuk biaya penyembelihan</small>` : '<div class="lp-qb-tunggu">Harga diumumkan setelah SK</div>'}${tb}</div>`; }).join('')}</div>`;
    const unitOk = u => !u.katalog || (qbKat(q, u.katalog) && qbKat(q, u.katalog).berharga !== false);
    const unit = qbPaketKode(q).includes('SAPI17') && q.unit_terbuka.some(unitOk) ? `<div class="lp-qb-unit lp-rv"><h3>Kelompok patungan sapi yang masih mencari anggota</h3><div class="lp-qb-chip">${q.unit_terbuka.filter(unitOk).map(u => `<button type="button" data-qb="daftar" data-qb-paket="SAPI17" data-qb-unit="${esc(u.kode)}" data-qb-kat="${esc(u.katalog || '')}"><b>${esc(u.kode)}</b><span>${u.katalog ? esc(qbKatLbl(qbKat(q, u.katalog))) + ' · ' : ''}${u.terisi}/${u.slot_maks} terisi · sisa ${u.sisa_slot}</span></button>`).join('')}</div></div>` : '';
    return `<section class="lp-sec lp-lunak" id="qurban"><div class="lp-wrap">
      <div class="lp-head lp-rv">${kepala('qurban', q.tahun)}
        <p>${tx('qurban', 'isi')} Harga sudah termasuk biaya penyembelihan — <b>upah jagal tidak diambil dari bagian hewan qurban</b>. Dana qurban dicatat sebagai titipan, terpisah dari zakat dan infak.${q.harga_sementara ? ' <b>Harga sementara, menunggu SK.</b>' : ''}</p></div>
      ${pel}${hitung}${langkah}<h3 class="lp-qb-h3 lp-rv">① Pilih cara berqurban</h3>${cara}
      <h3 class="lp-qb-h3 lp-rv" id="qurban-katalog">② Pilih hewan qurban</h3><div id="qb-kat-isi" class="lp-rv">${qbKatIsi()}</div>${buka ? unit : ''}
      <div class="lp-qb-aksi lp-rv"><button type="button" class="lp-btn lp-ghost" data-qb="cek">Qurban Saya — cek status</button><span>${q.pekurban ? q.pekurban.toLocaleString('id-ID') + ' pekurban sudah terdaftar.' : ''} Punya kode kelompok sapi dari teman? Pilih <b>Patungan Sapi</b> lalu masukkan kodenya.</span></div>
    </div></section>`;
  }
  function qbForm(paket, unit, kat) {
    const q = qbInfo(); if (!q || !q.buka) return; const isi = lembar(), d = QB.d = { paket, unit: unit ? 'KODE' : 'AUTO', kodeUnit: unit || '', kat: kat || '' }, dr = qbDrafMuat();
    if (!paket || !qbPaketKode(q).includes(paket)) d.paket = paket = qbPaketKode(q)[0];
    isi.innerHTML = `<h3 style="margin:0 0 4px">Daftar Qurban ${q.tahun}</h3><p class="kb-qb-cat" style="margin:0 0 12px">Isi data pekurban. Tidak perlu NIK.</p>
      <div id="qb-pilihan" class="kb-qb-pilihan" aria-live="polite"></div>
      <form id="qb-form" class="kb-qb-form" autocomplete="on" novalidate>
      <label>Cara berqurban<select name="paket" data-qb-ubah>${qbPaketKode(q).map(k => { const p = q.paket.find(x => x.kode === k); return `<option value="${esc(k)}" ${k === paket ? 'selected' : ''}>${esc((QBL[k] || [p ? p.nama : k])[0])} — ${esc((QBL[k] || ['', ''])[1])}</option>`; }).join('')}</select></label>
      <label id="qb-kat-w" hidden>Hewan<select name="katalog" data-qb-ubah></select><small id="qb-kat-k" class="kb-qb-cat"></small></label>
      <div id="qb-unit-w"></div>
      <label>Cara bayar<select name="cara_bayar" data-qb-ubah><option value="tunai">Tunai sekaligus</option>${q.tabungan_buka ? `<option value="tabungan" ${dr.cara_bayar === 'tabungan' ? 'selected' : ''}>Tabungan (dicicil s.d. ${tglP(q.batas_lunas)})</option>` : ''}</select></label>
      <p id="qb-cicil" class="kb-qb-cat" hidden></p>
      <label>Nama pekurban *<input name="nama" maxlength="80" required autocomplete="name"></label>
      <label>Nomor WhatsApp *<input name="wa" inputmode="tel" maxlength="16" required placeholder="08…" autocomplete="tel"></label>
      <label><span id="qb-atas-l">Qurban atas nama <small>(bila berbeda, mis. untuk orang tua)</small></span><input name="atas_nama" maxlength="400"><small id="qb-atas-h" class="kb-qb-cat" hidden>Sapi utuh boleh diniatkan untuk sampai 7 nama. Pisahkan dengan titik koma, contoh: Fulan; Fulanah; Ahmad.</small></label>
      <label>Alamat singkat<input name="alamat" maxlength="200"></label>
      <label>Kelompok / majelis / arisan <small>(opsional)</small><input name="kelompok" maxlength="80"></label>
      <fieldset class="kb-qb-set kb-qb-akad"><legend>Akad wakalah${/^draf/.test(q.versi_akad) ? ' <small>(draf)</small>' : ''}</legend>
        <div class="kb-qb-akad-teks" tabindex="0">${esc(q.teks_akad || '').replace(/\n/g, '<br>')}</div>
        <b style="font-size:14px">Jika ada sisa dana setelah hewan dibeli:</b>
        ${Object.keys(q.sisa_dana_pilihan || {}).map(k => `<label class="kb-qb-pil"><input type="radio" name="sisa_dana" value="${esc(k)}"> <span>${esc(q.sisa_dana_pilihan[k])}</span></label>`).join('')}
        <label class="kb-qb-pil"><input type="checkbox" name="akad"> <span><b>Saya sudah membaca dan menyetujui akad di atas.</b></span></label></fieldset>
      <input name="kz_web" type="text" tabindex="-1" autocomplete="one-time-code" data-lpignore="true" data-1p-ignore style="position:absolute;left:-5000px" aria-hidden="true">
      <p class="kb-qb-cat">Nomor WA dipakai petugas untuk konfirmasi dan tidak ditampilkan ke publik.</p>
      <p id="qb-galat" class="kb-qb-galat" role="alert" hidden></p>
      <button class="kb-btn utama" type="submit" style="width:100%">Kirim Pendaftaran</button>
      <button class="kb-btn garis" type="button" style="width:100%;margin-top:8px" data-tutup>Batal</button></form>`;
    ['nama', 'wa', 'atas_nama', 'alamat', 'kelompok'].forEach(k => { const f = document.getElementById('qb-form'); if (f && f[k] && dr[k]) f[k].value = dr[k]; });
    qbUnitGambar();
  }
  function qbCicilGambar() {
    const f = document.getElementById('qb-form'), w = document.getElementById('qb-cicil'), q = qbInfo(); if (!f || !w || !q) return;
    const h = qbHargaPilih(q, f.paket.value, f.katalog ? f.katalog.value : ''), ci = f.cara_bayar.value === 'tabungan' && h ? qbCicil(h, q) : null;
    w.hidden = !ci; if (ci) w.innerHTML = `Perkiraan cicilan <b>${rp(ci.per_bulan)} per bulan</b> selama ${ci.bulan} bulan, lunas paling lambat <b>${tglP(q.batas_lunas)}</b>. Pengingat dikirim lewat WhatsApp setiap bulan.`;
  }
  function qbKatGambar() {   // v232/v234: pilihan hewan sesuai cara berqurban (kelas sapi untuk patungan & utuh)
    const q = qbInfo(), f = document.getElementById('qb-form'), kw = document.getElementById('qb-kat-w'); if (!q || !f || !kw) return;
    const d = QB.d, pk = f.paket.value, L = (q.katalog || []).filter(k => qbKatOk(k, pk)), std0 = q.paket.find(x => x.kode === pk);
    const std = std0 && (!L.length || (d.kodeUnit && !d.kat)) ? std0 : null;   // v235: standar hanya bila belum ada kelas berharga, atau bergabung ke kelompok sapi standar
    const au = document.getElementById('qb-atas-h'); if (au) { au.hidden = pk !== 'SAPI'; document.getElementById('qb-atas-l').innerHTML = pk === 'SAPI' ? 'Atas nama <small>(1–7 orang)</small>' : 'Qurban atas nama <small>(bila berbeda, mis. untuk orang tua)</small>'; }
    kw.hidden = !L.length; if (!L.length) { f.katalog.innerHTML = ''; d.kat = ''; qbPilihanGambar(); return; }
    if (!L.some(k => k.kode === d.kat) && (d.kat || !std)) d.kat = std ? '' : L[0].kode;
    f.katalog.innerHTML = (std ? `<option value="">Pilihan standar BAZNAS — ${rp(std.harga_paket)}</option>` : '') + L.map(k => `<option value="${esc(k.kode)}" ${k.kode === d.kat ? 'selected' : ''}>${esc(qbKatLbl(k))}${k.bobot ? ' (' + esc(k.bobot) + ')' : ''} — ${rp(qbKatH(k, pk))}${pk === 'SAPI17' ? '/orang' : ''}</option>`).join('');
    const k = qbKat(q, d.kat); document.getElementById('qb-kat-k').textContent = k ? (pk === 'SAPI17' ? '1 ekor ' + rp(k.harga_paket) + ' dibagi 7 orang. ' : '') + (k.ciri || '') : '';
    qbPilihanGambar();
  }
  function qbPilihanGambar() {   // ringkasan pilihan di atas formulir
    const q = qbInfo(), f = document.getElementById('qb-form'), w = document.getElementById('qb-pilihan'); if (!q || !f || !w) return;
    const pk = f.paket.value, k = f.katalog && f.katalog.value ? qbKat(q, f.katalog.value) : null, h = qbHargaPilih(q, pk, k ? k.kode : '');
    const ik = pk === 'KAMBING' ? (k && k.jenis === 'domba' ? '🐑' : '🐐') : pk === 'SAPI17' ? '🐄' : pk === 'SAPI' ? '🐂' : '🤝';
    w.innerHTML = `<span class="kb-qb-ik">${ik}</span><div><small>Pilihan Anda</small><b>${esc((QBL[pk] || [pk])[0])}</b><span>${k ? esc(qbKatLbl(k)) + (k.bobot ? ' · ' + esc(k.bobot) : '') : 'Pilihan standar BAZNAS'}</span></div><div class="kb-qb-ph">${h ? rp(h) : '—'}<small>${pk === 'SAPI17' ? 'per orang' : pk.indexOf('TITIP') === 0 ? 'biaya operasional' : 'per ekor'}</small></div>`;
  }
  function qbUnitGambar() {
    const f0 = document.getElementById('qb-form'); if (f0 && f0.katalog && f0.katalog.options.length) QB.d.kat = f0.katalog.value; qbKatGambar(); qbCicilGambar();
    const w = document.getElementById('qb-unit-w'), f = document.getElementById('qb-form'); if (!w || !f) return;
    const d = QB.d; d.paket = f.paket.value; if (d.paket !== 'SAPI17') { w.innerHTML = ''; return; }
    const pil = (v, t, k) => `<label class="kb-qb-pil"><input type="radio" name="unit" value="${v}" ${d.unit === v ? 'checked' : ''} data-qb-ubah> <span><b>${t}</b><small>${k}</small></span></label>`;
    w.innerHTML = `<fieldset class="kb-qb-set"><legend>Kelompok sapi (7 orang)</legend>
      ${pil('AUTO', 'Tempatkan oleh BAZNAS', 'digabungkan ke sapi yang masih punya slot kosong')}
      ${pil('KODE', 'Gabung dengan kode kelompok', 'kode dari koordinator/teman, contoh S27-014')}
      ${d.unit === 'KODE' ? `<input name="kode_unit" maxlength="8" placeholder="S27-014" value="${esc(d.kodeUnit)}" style="text-transform:uppercase">` : ''}
      ${pil('BARU', 'Buat kelompok sapi baru', 'Anda jadi anggota pertama, lalu bagikan kodenya ke teman')}
      ${d.unit === 'BARU' ? `<select name="sifat_baru"><option value="terbuka">Sisa slot boleh diisi umum</option><option value="tertutup">Sisa slot hanya untuk yang punya kode</option></select>` : ''}
      <small>Slot ditahan ${qbInfo().tahan_jam} jam sampai setoran pertama.</small></fieldset>`;
  }
  async function qbKirim(f) {
    const g = document.getElementById('qb-galat'), b = f.querySelector('[type=submit]'), d = QB.d;
    const sd = f.querySelector('[name=sisa_dana]:checked');
    const x = { paket: f.paket.value, cara_bayar: f.cara_bayar.value, nama: f.nama.value.trim(), wa: f.wa.value, atas_nama: f.atas_nama.value, alamat: f.alamat.value, kelompok: f.kelompok.value, website: f.kz_web.value,
      akad: f.akad.checked, akad_versi: qbInfo().versi_akad, sisa_dana: sd ? sd.value : '' };
    if (f.katalog && f.katalog.value) x.katalog = f.katalog.value;   // v232
    if (x.paket === 'SAPI17') { x.unit = d.unit === 'KODE' ? (f.kode_unit ? f.kode_unit.value : '') : d.unit; if (f.sifat_baru) x.sifat_baru = f.sifat_baru.value; }
    const nAtas = String(x.atas_nama || '').split(/[;\n]+/).filter(v => v.trim()).length;
    const salah = x.nama.length < 3 ? 'Nama pekurban wajib diisi.' : x.paket === 'SAPI' && nAtas > 7 ? 'Sapi utuh paling banyak atas nama 7 orang.' : !/^(\+?62|0)8\d{7,12}$/.test(x.wa.replace(/[\s-]/g, '')) ? 'Nomor WhatsApp belum benar (contoh 0812xxxxxxx).' : (x.paket === 'SAPI17' && d.unit === 'KODE' && !x.unit) ? 'Isi kode kelompok sapi.' : !x.sisa_dana ? 'Pilih penggunaan sisa dana.' : !x.akad ? 'Centang persetujuan akad wakalah.' : '';
    if (salah) { g.textContent = salah; g.hidden = false; return; }
    b.disabled = true; b.textContent = 'Mengirim…'; g.hidden = true;
    try { const r = await api('qurban_daftar_mandiri', x); if (!r.ok) throw new Error(r.pesan); lacak('qurban_daftar', { jenis: x.paket }); qbDrafHapus(); data.qurban = null; api('daftar_publik').then(v => { if (v && v.ok) { data.qurban = v.qurban; } }).catch(() => { }); qbHasil(r.status, r.rekening, true); }
    catch (er) { g.textContent = er.message || 'Gagal terhubung. Coba lagi.'; g.hidden = false; b.disabled = false; b.textContent = 'Kirim Pendaftaran'; }
  }
  function qbHasil(s, rek, baru) {
    const isi = lembar(), wa = 'https://wa.me/' + (C.wa || '6281271448282') + '?text=' + encodeURIComponent(`Assalamu'alaikum BAZNAS Kota Lubuklinggau.\nSaya konfirmasi qurban ${s.tahun}:\n- Kode: ${s.kode}\n- Paket: ${(QBL[s.paket] || [s.paket])[0]}${s.kelas ? ' — ' + s.kelas : ''}${s.kode_hewan ? ' (' + s.kode_hewan + ' slot ' + s.slot + ')' : ''}\n- Setoran: Rp…`);
    const ci = s.cicilan, sdL = { kembali: 'dikembalikan', infak: 'diinfakkan' }, rqP = ((data && data.rekening_publik) || []).filter(x => x.kelompok === 'qurban');   // v235
    isi.innerHTML = `<h3 style="margin:0 0 6px">${baru ? 'Pendaftaran diterima 🤲' : 'Qurban Saya'}</h3>${qbTahapHtml(s.tahap)}
      <div class="kb-qb-kode"><small>Kode pendaftaran</small><b>${esc(s.kode)}</b><button type="button" class="kb-btn garis" data-salin="${esc(s.kode)}">Salin</button></div>
      <dl class="kb-qb-dl"><dt>Nama</dt><dd>${esc(s.nama)}</dd><dt>Paket</dt><dd>${esc((QBL[s.paket] || [s.paket])[0])}${s.kelas ? ' · ' + esc(s.kelas) : ''} · ${s.cara_bayar === 'tabungan' ? 'tabungan' : 'tunai'}</dd>
      ${s.kode_hewan && s.paket === 'SAPI17' ? `<dt>Kelompok sapi</dt><dd><b>${esc(s.kode_hewan)}</b> · slot ${s.slot}${s.unit && s.unit.sifat === 'tertutup' ? ' · tertutup' : ''}</dd>` : s.kode_hewan ? `<dt>Kartu hewan</dt><dd><b>${esc(s.kode_hewan)}</b>${s.atas_nama_n ? ' · atas nama ' + s.atas_nama_n + ' orang' : ''}</dd>` : ''}
      ${s.unit && s.unit.hewan ? `<dt>Kabar hewan</dt><dd>${esc(s.unit.hewan)}</dd>` : ''}${s.unit ? `<dt>Nomor telinga</dt><dd>${s.unit.no_tag ? esc(s.unit.no_tag) : 'diberikan saat hewan dibeli'}</dd><dt>Lokasi sembelih</dt><dd>${s.unit.lokasi ? esc(s.unit.lokasi) : 'diumumkan menjelang Iduladha'}</dd>` : ''}
      <dt>Harga paket</dt><dd>${rp(s.harga_paket)}</dd><dt>Sudah disetor</dt><dd>${rp(s.terbayar)}</dd><dt>Sisa</dt><dd><b>${rp(s.sisa)}</b></dd><dt>Status</dt><dd><b>${esc(QBS[s.status] || s.status)}</b></dd>
      <dt>Akad wakalah</dt><dd>${s.akad ? 'Disetujui ' + tglP(s.akad_pada) + (s.sisa_dana ? ' · sisa dana ' + (sdL[s.sisa_dana] || s.sisa_dana) : '') : '<b>Belum</b> — hubungi petugas'}</dd>
      ${ci ? `<dt>Cicilan</dt><dd>${rp(ci.per_bulan)}/bulan × ${ci.bulan} bulan · lunas s.d. ${tglP(ci.batas_lunas)}</dd>` : ''}
      ${s.tahan_sampai ? `<dt>Slot ditahan s.d.</dt><dd>${new Date(s.tahan_sampai).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</dd>` : ''}</dl>
      ${s.unit && s.unit.pelaksanaan ? qbPelHtml(s.unit.pelaksanaan) : ''}
      ${s.riwayat && s.riwayat.length ? `<ul class="kb-qb-riw">${s.riwayat.map(x => `<li><span>${tglP(x.tanggal)}</span><span>${esc(x.no)}</span><b>${x.jenis === 'kembali' ? '−' : ''}${rp(x.jumlah)}</b></li>`).join('')}</ul>` : ''}
      ${s.kode_hewan && baru ? `<p class="kb-qb-cat">Bagikan kode <b>${esc(s.kode_hewan)}</b> ke teman yang ingin satu sapi dengan Anda.</p>` : ''}
      ${s.status !== 'lunas' && s.status !== 'batal' ? `<div class="kb-qb-rek"><b>Cara setor</b><p>${rqP.length ? 'Transfer ke rekening khusus qurban di bawah, lalu konfirmasi lewat WhatsApp.' : rek ? 'Transfer ke rekening khusus qurban: <b>' + esc(rek) + '</b>, lalu konfirmasi lewat WhatsApp.' : 'Setor tunai ke kantor BAZNAS Kota Lubuklinggau, atau minta nomor rekening khusus qurban lewat WhatsApp.'} Kuitansi atas nama pekurban diterbitkan petugas Keuangan.</p>${rqP.length ? `<div class="kb-qb-reks">${rqP.map(x => rekBaris(x, 'Qurban', 'q')).join('')}</div>` : ''}
        <a class="kb-btn utama" style="width:100%;text-align:center" target="_blank" rel="noopener noreferrer" href="${wa}">Konfirmasi via WhatsApp</a></div>` : ''}
      <p class="kb-qb-cat">Cek status kapan saja dengan kode ini + 4 digit terakhir nomor WA.</p>
      <button class="kb-btn garis" type="button" style="width:100%;margin-top:8px" data-tutup>Tutup</button>`;
  }
  let qbKred = null;   // v239: kode + 4 digit WA hanya di memori halaman, untuk membuka foto hewan sendiri
  function qbPelHtml(p) {
    const jm = v => v ? new Date(v).toLocaleString('id-ID', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
    return `<div class="kb-qb-pel"><b>Pelaksanaan penyembelihan</b><ul>${[['Hewan tiba di lokasi', p.tiba_pada], ['Disembelih', p.sembelih_pada], ['Daging dibagikan', p.dibagi_pada]].map(x => `<li class="${x[1] ? 'ok' : ''}"><span>${x[1] ? '✓' : '○'}</span>${x[0]}${x[1] ? ' <small>' + esc(jm(x[1])) + '</small>' : ''}</li>`).join('')}</ul>
      ${p.kantong ? `<p>${p.kantong} kantong daging dari hewan ini telah dibagikan.</p>` : ''}${p.foto && p.foto.length ? `<div class="kb-qb-foto">${p.foto.map(f => `<figure data-qb-foto="${esc(f.id)}"><div>memuat foto…</div><figcaption>${esc(f.label)}</figcaption></figure>`).join('')}</div>` : ''}</div>`;
  }
  async function qbFotoMuat() {
    if (!qbKred) return;
    for (const fg of document.querySelectorAll('[data-qb-foto]')) {
      try { const r = await api('qurban_cek_foto', { kode: qbKred.kode, wa4: qbKred.wa4, id: fg.dataset.qbFoto }); const d = fg.querySelector('div'); if (!d) continue;
        if (r.ok) { const im = document.createElement('img'); im.alt = fg.querySelector('figcaption').textContent; im.src = 'data:' + r.mime + ';base64,' + r.base64; d.replaceWith(im); } else d.textContent = 'Foto tidak dapat dimuat'; } catch (e) { }
    }
  }
  function qbCekForm() {
    const isi = lembar();
    isi.innerHTML = `<h3 style="margin:0 0 10px">Cek Status Qurban</h3><form id="qb-cek" class="kb-qb-form" novalidate>
      <label>Kode pendaftaran<input name="kode" maxlength="12" placeholder="QRB27-0012" style="text-transform:uppercase" required></label>
      <label>4 digit terakhir nomor WA<input name="wa4" inputmode="numeric" maxlength="4" required></label>
      <p id="qb-galat" class="kb-qb-galat" role="alert" hidden></p>
      <button class="kb-btn utama" type="submit" style="width:100%">Cek</button><button class="kb-btn garis" type="button" style="width:100%;margin-top:8px" data-tutup>Tutup</button></form>`;
  }
  async function qbCekKirim(f) {
    const g = document.getElementById('qb-galat'), b = f.querySelector('[type=submit]'); b.disabled = true; g.hidden = true;
    try { const r = await api('qurban_cek', { kode: f.kode.value, wa4: f.wa4.value }); if (!r.ok) throw new Error(r.pesan); qbKred = { kode: f.kode.value, wa4: f.wa4.value }; qbHasil(r.data, qbInfo() ? qbInfo().rekening : '', false); qbFotoMuat(); }
    catch (er) { g.textContent = er.message || 'Gagal terhubung.'; g.hidden = false; b.disabled = false; }
  }
  document.addEventListener('submit', e => { if (e.target.id === 'qb-form') { e.preventDefault(); qbKirim(e.target); } else if (e.target.id === 'qb-cek') { e.preventDefault(); qbCekKirim(e.target); } });
  document.addEventListener('input', e => { const f = e.target.form; if (f && f.id === 'qb-form') qbDrafSimpan(f); });
  document.addEventListener('change', e => { if (e.target.matches && e.target.matches('[data-qb-ubah]')) { const f = document.getElementById('qb-form'); if (e.target.name === 'unit') QB.d.unit = e.target.value; if (f && f.kode_unit) QB.d.kodeUnit = f.kode_unit.value; qbUnitGambar(); } });
  const SEKSI = ['beranda', 'program', 'kampanye', 'kabar', 'zakat', 'qurban', 'rekening', 'alur', 'transparansi', 'kontak', 'beasiswa', 'fitrah', 'fidyah', 'infak'];
  // v220: menu "Tunaikan" — #fitrah/#fidyah membuka tab kalkulator; #infak membuka formulir infak online (bila dibuka) atau rekening
  function hashTuju(h) {
    if (h === 'fitrah' || h === 'fidyah') { ZT = h; return 'zakat'; }
    if (h === 'zakat' && (ZT === 'fitrah' || ZT === 'fidyah')) ZT = 'penghasilan';
    if (h === 'infak') { if (data && data.online_umum) { setTimeout(() => { OL.x = { id: '', umum: 'infak', judul: UMUM.infak.judul }; OL.d = OL.d.x === 'umum' ? OL.d : { x: 'umum' }; olForm(); }, 80); return 'zakat'; } return 'rekening'; }
    return h === 'beasiswa' ? 'kabar' : h;
  }
  // ── v268: TATA LETAK — urutan, tampil/sembunyi, dan ukuran bagian diatur dari aplikasi admin (menu Highlight Kabar › Tata letak).
  // Server lama / belum diatur → susunan bawaan di bawah. Pratinjau admin: kabar.html?pratinjau=1 (susunan dari localStorage, tidak bisa diklik).
  const TL_BAWAAN = [['beranda'], ['banner'], ['dampak', 'penuh'], ['unggulan', 'setengah'], ['hitung', 'setengah'], ['kabar'], ['kampanye'], ['zakat'], ['qurban'], ['rekening'], ['program'], ['alur'], ['transparansi']];
  const TL_WAJIB = ['beranda', 'zakat', 'rekening'], TL_KOLOM = { penuh: 6, setengah: 3, sepertiga: 2 };
  const tlPra = /[?&]pratinjau=1(&|$)/.test(location.search);
  function tlAtur() {
    let t = data && data.tata_letak;
    if (tlPra) { try { t = JSON.parse(localStorage.getItem('tl_pratinjau')) || t; } catch (e) { } }
    const peta = new Map(TL_BAWAAN), out = [], ada = new Set();
    const tambah = (id, x) => { if (ada.has(id)) return; ada.add(id); const w = peta.get(id); out.push({ id, tampil: TL_WAJIB.includes(id) || !(x && x.tampil === false), ukuran: w ? (x && TL_KOLOM[x.ukuran] ? x.ukuran : w) : '' }); };
    tambah('beranda');
    ((t && Array.isArray(t.susunan)) ? t.susunan : []).forEach(x => { if (x && peta.has(x.id)) tambah(x.id, x); });
    TL_BAWAAN.forEach(([id]) => tambah(id));
    return { susunan: out, opsi: (t && t.opsi) || {} };
  }
  const tlHariIni = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);   // WIB
  const tlSelisih = t => Math.round((Date.parse(t + 'T00:00:00Z') - Date.parse(tlHariIni() + 'T00:00:00Z')) / 864e5);
  /** Angka dampak: tahun berjalan; selama masih nol dipakai capaian tahun lalu dengan label tahunnya. */
  function tlDampak() { const d = data.dampak, l = data.dampak_lalu; return !d.penerima && !d.tersalurkan && l && (l.penerima || l.tersalurkan) ? l : d; }
  function tlUnggulan(tayang, o) { return tayang.find(k => k.id === o.kampanye_id) || tayang[0] || null; }

  function wDampak(tayang) {
    const d = tlDampak(), upz = +data.upz_aktif || 0, hb = data.himpun_bulan_ini || {}, bln = new Date(data.bulan_ini.bulan + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long' });
    const K = [];
    if (d.penerima) K.push([`<b data-hitung="${+d.penerima}">${(+d.penerima).toLocaleString('id-ID')}</b>`, 'mustahik terbantu']);
    if (d.tersalurkan) K.push([`<b>${rpRingkas(d.tersalurkan)}</b>`, 'dana tersalurkan']);
    if (+hb.nilai) K.push([`<b>${rpRingkas(+hb.nilai)}</b>`, 'donasi online ' + esc(bln)]);
    if (upz) K.push([`<b data-hitung="${upz}">${upz.toLocaleString('id-ID')}</b>`, 'UPZ bersinergi <i>Lihat daftar</i>', ' data-upz role="button" tabindex="0" aria-label="Lihat daftar UPZ bersinergi"']);
    if (K.length < 4) K.push(['<b>8</b>', 'kecamatan dilayani']);
    if (K.length < 4 && tayang.length) K.push([`<b>${tayang.length}</b>`, 'kampanye berjalan']);
    const angka = d.penerima || d.tersalurkan;
    return `<div class="tl-dampak"><div class="tl-djudul"><h2>${angka ? tx('dampak', 'judul', d.tahun) : tx('dampak', 'kosong')}</h2><p>${tx('dampak', 'isi')}${angka && d !== data.dampak ? ` Angka ${esc(data.dampak.tahun)} tampil setelah penyaluran pertama dicatat.` : ''}</p></div>
      <div class="tl-dangka">${K.slice(0, 4).map(x => `<div${x[2] || ''}>${x[0]}<span>${x[1]}</span></div>`).join('')}</div></div>`;
  }
  function wUnggulan(k) {
    if (!k) return '';
    return `<article class="tl-ung"><a class="tl-ufoto" href="#${esc(k.id)}" tabindex="-1" aria-hidden="true">${k.foto ? `<img data-id="${esc(k.id)}" data-f="${esc(k.foto)}" alt="" loading="lazy">` : `<span class="kb-ph">${ikon[programKelas(k.program)]}</span>`}</a>
      <div class="tl-uisi"><span class="tl-tanda">${tx('unggulan', 'alis')}</span><h2><a href="#${esc(k.id)}">${esc(k.judul)}</a></h2><p>${esc(k.ringkas)}</p>
        <div class="tl-uprog"><div class="kb-bar" role="progressbar" aria-valuenow="${+k.persen || 0}" aria-valuemin="0" aria-valuemax="100" aria-label="Tercapai ${+k.persen || 0}%"><i data-w="${Math.min(100, +k.persen || 0)}"></i></div>
          <span><b>${rp(k.terkumpul)}</b> dari ${rpRingkas(k.target)}</span><span>${k.sisa_hari ? 'Sisa ' + k.sisa_hari + ' hari' : 'Hari terakhir'}</span></div>
        <div class="tl-uaksi"><button class="lp-btn lp-emas" type="button" data-donasi="${esc(k.id)}">${tx('unggulan', 'tombol')}</button><a href="#${esc(k.id)}">Lihat detail</a></div></div></article>`;
  }
  /** Tujuan hitung mundur. Pilihan admin yang sudah lewat/kosong → otomatis: acara terdekat, lalu batas kampanye unggulan. */
  function tlTujuan(o, ung) {
    const h = o.hitung || {}, q = data.qurban, sah = t => /^\d{4}-\d{2}-\d{2}$/.test(t || '') && tlSelisih(t) >= 0;
    const idul = q && sah(q.iduladha) ? { judul: 'Iduladha', tgl: q.iduladha, kira: !q.iduladha_tetap, ajak: tx('hitung', 'ajak'), aksi: qbInfo() ? `<a class="lp-btn lp-emas" href="#qurban">${tx('hitung', 'tombol')}</a>` : '' } : null;
    const kmp = ung && sah(ung.tanggal_berakhir) ? { judul: 'penutupan kampanye', tgl: ung.tanggal_berakhir, ajak: esc(ung.judul), aksi: `<button class="lp-btn lp-emas" type="button" data-donasi="${esc(ung.id)}">${tx('hitung', 'tutup')}</button>` } : null;
    const u = urlAman(h.tombol_url), khs = h.jenis === 'khusus' && h.judul && sah(h.tanggal) ? { judul: h.judul, tgl: h.tanggal, kira: !!h.perkiraan, ajak: '', aksi: u ? `<a class="lp-btn lp-emas" href="${esc(u)}"${/^https:/.test(u) ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(h.tombol_teks || 'Selengkapnya')}</a>` : '' } : null;
    return { iduladha: idul, kampanye: kmp, khusus: khs }[h.jenis] || idul || kmp;
  }
  function wHitung(x) {
    if (!x) return '';
    const n = tlSelisih(x.tgl);
    return `<div class="tl-hit"><div class="tl-hangka">${n ? `<b>${n}</b><span>hari lagi</span>` : '<b class="kini">Hari ini</b>'}</div>
      <div class="tl-hisi"><h2>${n ? 'Menuju ' : ''}${esc(x.judul)}</h2><p>${tgl(x.tgl)}${x.kira ? ' (perkiraan)' : ''}</p>${x.ajak ? `<p class="tl-hajak">${x.ajak}</p>` : ''}${x.aksi}</div></div>`;
  }
  /** Banner: slide dari admin, sisanya kampanye berjalan selain yang sudah menjadi unggulan (kecuali diberi gambar khusus banner). */
  function wBanner(tayang, ung) { slUlang = () => slider(tayang.filter(k => !ung || k.id !== ung.id || tlBk(k.id).foto)); return slUlang(); }

  /** Tiga logo sejajar di header. Kosong = gambar bawaan di kabar.html. Gambar yang belum diterbitkan (pra) hanya berlaku di pratinjau admin. */
  function tlLogo(L) {
    document.querySelectorAll('#lp-logos img').forEach((im, i) => {
      if (!im.dataset.asli) { im.dataset.asli = im.getAttribute('src'); im.dataset.nama = im.alt; }
      const l = (Array.isArray(L) && L[i]) || {}, pra = tlPra && /^data:image\/(png|jpeg|webp);base64,/.test(l.pra || '') ? l.pra : '', fid = /^[\w-]{10,80}$/.test(l.foto || '') ? l.foto : '';
      const src = pra || (fid ? '/api/foto?id=HL-0000-000' + (i + 1) + '&f=' + fid : im.dataset.asli);
      im.onerror = () => { im.onerror = null; im.src = im.dataset.asli; };
      if (im.getAttribute('src') !== src) im.src = src;
      im.alt = l.nama || im.dataset.nama; im.parentNode.hidden = i > 0 && l.tampil === false;
      if (i === 0) im.parentNode.classList.toggle('ganti', !!(pra || fid));
    });
  }
  function tlRangkai(tayang, selesai, bln) {
    const A = tlAtur(), o = A.opsi; teksAdmin = o.teks || {}; tlLogo(o.logo);
    const tampil = id => A.susunan.some(x => x.id === id && x.tampil), ung = tlUnggulan(tayang, o);
    const isi = { beranda: () => lpHero(tayang), banner: () => wBanner(tayang, tampil('unggulan') ? ung : null), dampak: () => wDampak(tayang), unggulan: () => wUnggulan(ung), hitung: () => wHitung(tlTujuan(o, ung)),
      kabar: () => lpJejak(bln), kampanye: () => lpKampanye(tayang, selesai), zakat: lpKalk, qurban: lpQurban, rekening: lpRekening, program: lpProgram, alur: lpAlur, transparansi: () => lpBencana() + lpTransparansi() };
    let html = '', baris = [], jml = 0;
    const tutup = () => {   // satu baris = 6 kolom; baris yang tidak penuh dibagi rata agar tidak ada ruang kosong
      if (baris.length) html += `<div class="tl-baris"><div class="lp-wrap tl-grid">${baris.map(b => `<section class="tl-w lp-rv" data-tl="${b.id}" style="--tl:${jml < 6 ? 6 / baris.length : b.k}">${b.h}</section>`).join('')}</div></div>`;
      baris = []; jml = 0;
    };
    A.susunan.forEach(x => {
      if (!x.tampil) { if (x.id === 'qurban') document.querySelectorAll('[data-qb-nav]').forEach(a => { a.hidden = true; }); if (x.id === 'transparansi') { tutup(); html += lpBencana(); } return; }
      const h = isi[x.id](); if (!h) return;
      if (x.ukuran) { const k = TL_KOLOM[x.ukuran]; if (jml + k > 6) tutup(); baris.push({ id: x.id, h, k }); jml += k; }
      else { tutup(); html += x.id === 'banner' ? `<div class="tl-baris"><div class="lp-wrap">${h}</div></div>` : h; }
    });
    tutup(); return html;
  }
  /** Setelah render: latar selang-seling mengikuti urutan, dan tautan menu ke bagian yang tidak tampil disembunyikan. */
  function tlRapikan() {
    let n = 0;
    [...app.children].forEach(e => { if (e.classList.contains('tl-baris')) n = 0; else if (e.classList.contains('lp-sec') && !e.hidden) e.classList.toggle('lp-lunak', n++ % 2 === 0); });
    ['program', 'kampanye', 'kabar'].forEach(id => document.querySelectorAll(`nav a[href="#${id}"],.lp-nav a[href="#${id}"]`).forEach(a => { a.hidden = !document.getElementById(id); }));
  }
  if (tlPra) { window.tlTeksAsli = TEKS; document.documentElement.classList.add('tl-pra'); addEventListener('storage', e => { if (e.key === 'tl_pratinjau' && data) { const y = scrollY; render(); scrollTo(0, y); } }); }

  function render() {
    if (!data) return;
    const h = decodeURIComponent(location.hash.slice(1));
    if (/^(KMP|PUB)-/.test(h)) return detail(h);
    if (h === 'beasiswa' && data.beasiswa) tabAktif = 'beasiswa'; else if (h === 'kabar') tabAktif = 'kabar';
    if (tabAktif !== 'beasiswa') tabAktif = 'kabar';
    const tayang = data.kampanye.filter(k => k.status === 'Tayang'), selesai = data.kampanye.filter(k => k.status === 'Berakhir');
    const bln = new Date(data.bulan_ini.bulan + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long' });
    document.body.classList.remove('kb-mode-detail');
    app.innerHTML = tlRangkai(tayang, selesai, bln); tlRapikan();
    isiKmp(); isiKabar(); isiBencana();
    pasangFoto(app); animasiBar(app); slUkur(app); slMulai(); lpReveal(app);
    document.title = 'BAZNAS Kota Lubuklinggau — Sucikan Harta, Sejahterakan Umat';
  }

  // v53: daftar donatur kampanye (tanggal, nama, jumlah). Setoran lewat petugas disamarkan; pilihan Hamba Allah dihormati.
  let keDonatur = false;
  const tglP = s => { const d = new Date(String(s).slice(0, 10) + 'T00:00:00'); return isNaN(d) ? '' : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }); };
  function donaturBaris(d) { return `<li><span class="t">${tglP(d.tanggal)}</span><span class="n">${esc(d.nama)}</span><span class="j">${rp(d.nilai)}</span></li>`; }
  function donaturHtml(x) {
    const L = x.daftar_donatur || [], n = L.length + (x.daftar_donatur_lebih || 0);
    if (!L.length) return `<section class="kb-donatur" id="kb-donatur"><h4>Donatur</h4><p class="kb-donatur-kosong">Belum ada donasi tercatat. Jadilah donatur pertama 🤲</p></section>`;
    return `<section class="kb-donatur" id="kb-donatur"><h4>Donatur <small>(${n.toLocaleString('id-ID')})</small></h4>
      <div class="kb-donatur-kepala"><span>Tanggal</span><span>Nama</span><span>Jumlah</span></div>
      <ol class="kb-donatur-daftar" data-id="${esc(x.id)}">${L.slice(0, 10).map(donaturBaris).join('')}</ol>
      ${L.length > 10 ? `<button class="kb-btn garis" type="button" style="width:100%;margin-top:8px" data-donatur-lagi="${esc(x.id)}">Tampilkan lebih banyak</button>` : ''}
      ${x.daftar_donatur_lebih ? `<small class="kb-donatur-cat">Menampilkan ${L.length} donasi terbaru.</small>` : ''}
      <small class="kb-donatur-cat">Nama donatur yang menyetor melalui petugas ditampilkan tersamar untuk menjaga privasi.</small></section>`;
  }
  async function detail(id) {
    app.innerHTML = '<div class="lp-wrap lp-detail"><a class="kb-kembali" href="#">← Semua kabar</a><div class="kb-skel"></div></div>';
    let x;
    try { x = await api('detail_publik', { id }); } catch (e) { app.innerHTML = '<div class="lp-wrap lp-detail"><a class="kb-kembali" href="#">← Kembali</a><div class="kb-kosong">Gagal memuat. Periksa koneksi lalu coba lagi.</div></div>'; return; }
    if (!x.ok) { app.innerHTML = `<div class="lp-wrap lp-detail"><a class="kb-kembali" href="#">← Kembali</a><div class="kb-kosong">${esc(x.pesan)}</div></div>`; return; }
    const kmp = x.jenis === 'kampanye', akhir = x.status === 'Berakhir', kls = programKelas(x.program);
    document.body.classList.add('kb-mode-detail');
    const fotoUtama = x.foto[0];
    app.innerHTML = `<div class="lp-wrap lp-detail"><a class="kb-kembali" href="#">← Semua kabar</a>
    <article class="kb-kmp kb-detail${akhir ? ' akhir' : ''}">
      <div class="kb-foto">${fotoUtama ? `<img data-id="${esc(x.id)}" data-f="${esc(fotoUtama)}" alt="Kegiatan: ${esc(x.judul)}">` : `<span class="kb-ph">${ikon[kls]}</span>`}
        ${kmp ? `<span class="kb-label kiri">${akhir ? 'Selesai' : 'Sisa ' + x.sisa_hari + ' hari'}</span><span class="kb-label kanan">${esc(x.jenis_dana)}</span>` : ''}</div>
      <div class="kb-isi">
        <span class="kb-chip kb-prog-${kls}">${esc(x.program)}</span>
        <h3 style="font-size:20px">${esc(x.judul)}</h3>
        ${kmp ? `<div class="kb-bar" role="progressbar" aria-valuenow="${x.persen}" aria-valuemin="0" aria-valuemax="100"><i data-w="${Math.min(100, x.persen)}"></i></div>
          <div class="kb-kumpul"><span><b data-hitung="${x.terkumpul}" data-fmt="rp">${rp(x.terkumpul)}</b> terkumpul</span><span>${x.persen}%</span></div>
          <div class="kb-tiga"><div><b>${rpRingkas(x.target)}</b><small>Target</small></div><div><b>${x.donatur}</b><small>Donatur</small></div><div><b>${akhir ? '—' : x.sisa_hari}</b><small>Hari lagi</small></div></div>
          <small style="color:var(--kb-redup)">${tgl(x.tanggal_mulai)} – ${tgl(x.tanggal_berakhir)} · untuk ${esc(x.program)}</small>`
        : `<div class="kb-ringkas" style="margin-top:8px"><div class="h"><strong>${x.jumlah_penerima}</strong><small>penerima</small></div><div class="e"><strong>${rpRingkas(x.total_nilai)}</strong><small>tersalurkan</small></div></div>
          <small style="color:var(--kb-redup)">${tgl(x.tanggal_kegiatan)}${x.kecamatan ? ' · ' + esc(x.kecamatan) : ''}</small>`}
        ${x.cerita ? `<div class="kb-cerita">${esc(x.cerita)}</div>` : ''}
        ${x.kutipan ? `<blockquote class="kb-kutip">${esc(x.kutipan)}</blockquote>` : ''}
        ${x.foto.length > 1 ? `<div class="kb-galeri">${x.foto.slice(1).map(f => `<img data-id="${esc(x.id)}" data-f="${esc(f)}" alt="Dokumentasi kegiatan" loading="lazy">`).join('')}</div>` : ''}
        ${x.testimoni ? `<div class="kb-testi">💬 “${esc(x.testimoni)}”<br><small style="color:var(--kb-redup)">— penerima manfaat (dimuat dengan izin)</small></div>` : ''}
        ${kmp ? '' : ctaSerupa(kls, x.id)}
        <div class="kb-aksi" style="margin-top:12px">
          ${kmp && !akhir ? `<button class="kb-btn utama" type="button" data-donasi="${esc(x.id)}">Cara berdonasi</button>` : `<a class="kb-btn utama" href="#">Lihat kabar lainnya</a>`}
          <a class="kb-btn wa" href="${waLink(x.judul, x.id, kmp ? x.persen + '% tercapai' : rp(x.total_nilai) + ' tersalurkan')}" target="_blank" rel="noopener noreferrer" aria-label="Bagikan lewat WhatsApp">${svgWa}</a>
          <button class="kb-btn garis" type="button" data-bagi="${esc(x.id)}" data-judul="${esc(x.judul)}" aria-label="Bagikan ke media sosial lain">${svgBagi}</button></div>
        ${kmp ? donaturHtml(x) : ''}
      </div></article>${samping()}</div>`;
    if (kmp) cacheDetail[x.id] = x;
    pasangFoto(app); animasiBar(app);
    if (keDonatur) { keDonatur = false; const dn = document.getElementById('kb-donatur'); if (dn) { setTimeout(() => dn.scrollIntoView({ block: 'start' }), 50); document.title = x.judul + ' — BAZNAS Kota Lubuklinggau'; return; } }
    document.title = x.judul + ' — BAZNAS Kota Lubuklinggau';
    window.scrollTo({ top: 0 });
  }
  const cacheDetail = {};
  // v39: ajakan sesuai kategori kabar — kampanye berjalan dengan program serupa, bila tidak ada → kalkulator zakat
  function ctaSerupa(kls, id) {
    const k = data && data.kampanye.find(z => z.status === 'Tayang' && z.id !== id && programKelas(z.program) === kls);
    return k ? `<div class="kb-serupa"><small>Bantu program serupa</small><b>${esc(k.judul)}</b><span>${rp(k.terkumpul)} terkumpul · ${k.persen}% · sisa ${k.sisa_hari} hari</span>
        <button class="kb-btn utama" type="button" data-donasi="${esc(k.id)}">Ikut berdonasi</button></div>`
      : `<div class="kb-serupa"><small>Ingin ikut menebar manfaat seperti ini?</small><b>Tunaikan zakat, infak, dan sedekah Anda melalui BAZNAS Kota Lubuklinggau</b>
        <a class="kb-btn utama" href="#zakat" data-ke-zakat>Hitung &amp; tunaikan zakat</a></div>`;
  }

  async function bukaDonasi(id) {
    const l = document.getElementById('kb-lembar'), isi = l.querySelector('.kb-lembar-isi');
    isi.innerHTML = '<div class="kb-skel" style="height:140px"></div>'; l.classList.add('buka');
    let x = cacheDetail[id];
    if (!x) { try { x = await api('detail_publik', { id }); } catch (e) { x = null; } if (x && x.ok) cacheDetail[id] = x; }
    if (!x || !x.ok) { isi.innerHTML = '<p>Gagal memuat informasi rekening. Coba lagi.</p>'; return; }
    const noRek = (String(x.rekening_tujuan).match(/\d[\d\s.-]{6,}\d/) || [''])[0].replace(/[\s.-]/g, '');
    isi.innerHTML = `<h3 style="margin:0 0 4px">Cara berdonasi</h3><p style="margin:0;color:var(--kb-redup);font-size:14px">${esc(x.judul)}</p>
      ${x.online ? `<button class="kb-btn utama" type="button" style="width:100%;margin-top:12px" data-online="${esc(x.id)}">💳 Donasi online — QRIS · Virtual Account · e-wallet</button>
        <p class="kb-ol-ket">Tercatat otomatis, tanpa konfirmasi manual. Tidak ada biaya tambahan.</p><div class="kb-ol-atau">atau transfer manual</div>` : ''}
      ${x.rekening_tujuan ? `<div class="kb-rek">${esc(x.rekening_tujuan)}</div>` : ''}
      ${noRek ? `<button class="kb-btn garis" type="button" style="width:100%" data-salin="${esc(noRek)}">📋 Salin nomor rekening</button>` : ''}
      ${x.qris ? `<p style="text-align:center;margin:14px 0 0;font-weight:700">atau pindai QRIS resmi</p><img class="kb-qris" data-id="${esc(x.id)}" data-f="${esc(x.qris)}" alt="QRIS resmi BAZNAS Kota Lubuklinggau">` : ''}
      <p style="font-size:13px;color:var(--kb-redup);margin-top:12px">Tuliskan berita transfer: <b>${esc(x.id)}</b> agar donasi tercatat untuk kampanye ini. Konfirmasi ke kantor BAZNAS 0812-7144-8282. BAZNAS tidak pernah meminta transfer ke rekening pribadi.</p>
      <button class="kb-btn utama" type="button" style="width:100%;margin-top:6px" data-tutup>Tutup</button>`;
    pasangFoto(isi);
  }

  async function muat() {   // v147: tampilkan salinan terakhir (≤24 jam) seketika, lalu segarkan dari server di belakang
    const KC = 'kb_dpu_v1'; let lama = null;
    try { const c = JSON.parse(localStorage.getItem(KC) || 'null'); if (c && c.d && c.d.ok && Date.now() - c.t < 864e5) lama = c.d; } catch (e0) { }
    const gulirHash = () => { const h0 = location.hash.slice(1); if (SEKSI.includes(h0)) { const zt0 = ZT, t0 = hashTuju(h0); if (ZT !== zt0) lpKalkUlang(); setTimeout(() => lpGulir(t0), 60); } };
    if (lama) { data = lama; render(); gulirHash(); }
    else app.innerHTML = '<div class="lp-wrap" style="padding-top:28px"><div class="kb-skel" style="height:220px"></div><div class="kb-skel"></div><div class="kb-skel"></div></div>';
    try { const baru = await api('daftar_publik'); if (!baru.ok) throw new Error(baru.pesan);
      try { localStorage.setItem(KC, JSON.stringify({ t: Date.now(), d: baru })); } catch (e1) { }
      if (!lama) { data = baru; render(); gulirHash(); return; }
      if (JSON.stringify(lama) === JSON.stringify(baru)) return;
      data = baru; const sibuk = document.body.classList.contains('kb-mode-detail') || (document.getElementById('kb-lembar') || {}).classList?.contains('buka') || (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName));
      if (!sibuk) { const y = window.scrollY; render(); window.scrollTo(0, y); } return; }
    catch (e) { if (lama) return; app.innerHTML = '<div class="lp-wrap" style="padding-top:28px"><div class="kb-kosong" style="background:var(--kb-kartu);border-radius:14px">Gagal memuat data. Periksa koneksi internet lalu <a href="javascript:location.reload()">muat ulang</a>.</div></div>'; }
  }

  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('div[data-upz]')) { e.preventDefault(); upzBuka(); } });   // v154
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-geser],[data-ke]');
    if (g) { slKe(g.dataset.geser ? slAktif + +g.dataset.geser : +g.dataset.ke); slJeda = true; return; }
    const hlk = e.target.closest('[data-hl]'); if (hlk) lacak('klik_highlight', { konten_id: hlk.dataset.hl });
    if (e.target.closest('.kb-btn.wa,.kb-bagi')) lacak('bagikan_wa', { konten_id: (e.target.closest('[href]') || {}).href ? decodeURIComponent(e.target.closest('[href]').href).split('/k/')[1] || '' : '' });
    if (e.target.closest('[data-ke-donatur]')) keDonatur = true;
    const dl = e.target.closest('[data-donatur-lagi]');
    if (dl) { const x = cacheDetail[dl.dataset.donaturLagi], ol = document.querySelector('.kb-donatur-daftar'); if (x && ol) { const n = ol.children.length; ol.insertAdjacentHTML('beforeend', x.daftar_donatur.slice(n, n + 20).map(donaturBaris).join('')); if (ol.children.length >= x.daftar_donatur.length) dl.remove(); } return; }
    const f = e.target.closest('[data-kec],[data-kat],[data-reset],[data-bagi]');
    if (f) {
      if (f.hasAttribute('data-kec')) F.kec = f.dataset.kec || '';
      else if (f.hasAttribute('data-kat')) F.kat = f.dataset.kat || '';
      else if (f.hasAttribute('data-reset')) { F.kec = ''; F.kat = ''; F.cari = ''; const c = document.getElementById('kb-cari'); if (c) c.value = ''; }
      else { bagikan(f.dataset.bagi, f.dataset.judul, f); return; }
      isiKabar(); return;
    }
    const fk = e.target.closest('[data-fkmp]'); if (fk) { fKmp = fk.dataset.fkmp || ''; isiKmp(); return; }   // v141
    if (e.target.closest('[data-upz]')) { upzBuka(); return; }   // v154: daftar UPZ bersinergi
    const zt = e.target.closest('[data-ztab]'); if (zt) { ZT = zt.dataset.ztab;
      if (ZT === 'mal' && ZK_PENGHASILAN.includes(ZS.kode)) { ZS.kode = ''; ZS.v = {}; }   // v220: Zakat Mal dibuka dengan kartu pilihan jenis
      lpKalkUlang(); lacak('kalkulator_tab', { tab: ZT }); return; }
    const zp = e.target.closest('[data-zk-pilih],[data-zk-ganti]');   // v220: kartu jenis / ganti jenis
    if (zp) { if (zp.dataset.zkPilih) { if (ZS.kode !== zp.dataset.zkPilih) { ZS.kode = zp.dataset.zkPilih; ZS.v = {}; } lacak('kalkulator_jenis', { jenis: ZS.kode }); } else { ZS.kode = ''; ZS.v = {}; }
      lpKalkUlang(); const f = document.querySelector(ZS.kode ? '#kb-zf input,#kb-zf button' : '#kb-zpilih button'); if (f && zp.dataset.zkPilih && ZT === 'mal') f.focus({ preventScroll: true }); return; }
    const zv = e.target.closest('[data-zv],[data-zk-alih]');   // v137
    if (zv) { if (zv.dataset.zkAlih) { const P = zP(); if (P.jenis.some(j => j.kode === zv.dataset.zkAlih)) { ZS.kode = zv.dataset.zkAlih; ZS.v = {}; const sel = document.getElementById('kb-zj'); if (sel) sel.value = ZS.kode; ZT = zTabDari(ZS.kode); if (document.querySelector('section#zakat')) { lpKalkUlang(); return; } zkPerbarui(true); document.querySelectorAll('[data-ztab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.ztab === ZT))); } return; }
      ZS.v[zv.dataset.zf] = zv.dataset.zv; zkPerbarui(true); return; }
    const ol = e.target.closest('[data-online],[data-ol-nom],[data-ol-lanjut],[data-ol-kembali],[data-ol-bayar],[data-ol-umum],[data-ol-jenis],[data-ebsz],[data-ol-kelas],[data-ol-tambah-jiwa],[data-ol-hapus-jiwa],[data-ol-lanjutkan],[data-ol-ulang]');
    if (ol) { olKlik(ol); return; }
    const qb = e.target.closest('[data-qb]');   // v144 qurban
    if (qb) { const t = qb.dataset.qb;
      if (t === 'jenis' || t === 'mode' || t === 'cara') {   // v234: ganti tab jenis/cara tanpa memuat ulang halaman
        if (t === 'jenis') QB.j = qb.dataset.qbJ; if (t === 'mode') QB.m = qb.dataset.qbM;
        if (t === 'cara') { const c = qb.dataset.qbC, KL = (qbInfo() || {}).katalog || []; if (c === 'KAMBING') QB.j = KL.some(k => k.jenis === 'kambing') || !KL.some(k => k.jenis === 'domba') ? 'kambing' : 'domba'; else { QB.j = 'sapi'; QB.m = c; } }
        const w = document.getElementById('qb-kat-isi'); if (w) w.innerHTML = qbKatIsi(); if (t === 'cara') { const h = document.getElementById('qurban-katalog'); h && h.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        return; }
      if (t === 'cek') qbCekForm(); else qbForm(qb.dataset.qbPaket, qb.dataset.qbUnit, qb.dataset.qbKat); lacak('qurban_' + t); return; }
    const t = e.target.closest('[data-tab],[data-donasi],[data-salin],[data-tutup]');
    if (!t) { if (e.target.id === 'kb-lembar') e.target.classList.remove('buka'); return; }
    if (t.dataset.tab) { e.preventDefault(); tabAktif = t.dataset.tab; if (location.hash && /^#(KMP|PUB)-/.test(location.hash)) history.replaceState(null, '', location.pathname); if (document.body.classList.contains('kb-mode-detail')) { render(); } else { const s = document.getElementById('kabar'), y = window.scrollY; s.outerHTML = lpJejak(new Date(data.bulan_ini.bulan + '-01T00:00:00').toLocaleDateString('id-ID', { month: 'long' })); isiKabar(); const n = document.getElementById('kabar'); pasangFoto(n); animasiBar(n); lpReveal(n); window.scrollTo({ top: y }); } const tb = document.querySelector('#kabar .kb-tabs'); if (tb && t.closest('#kb-menu,.kb-ringkas,.kb-bea-mini,.kb-kmp')) tb.scrollIntoView({ behavior: gerakMinim ? 'auto' : 'smooth' }); }
    else if (t.dataset.donasi) { lacak('cara_berdonasi', { konten_id: t.dataset.donasi }); bukaDonasi(t.dataset.donasi); }
    else if (t.dataset.salin) { (navigator.clipboard ? navigator.clipboard.writeText(t.dataset.salin) : Promise.reject()).then(() => { lacak(/^https?:/.test(t.dataset.salin) ? 'salin_tautan' : 'salin_rekening'); if (t.classList.contains('lp-copy')) { t.classList.add('selesai'); t.lastChild.textContent = 'Tersalin'; lpToast('Nomor rekening ' + t.dataset.salin + ' disalin'); setTimeout(() => { t.classList.remove('selesai'); t.lastChild.textContent = 'Salin'; }, 1800); } else t.textContent = /^https?:/.test(t.dataset.salin) ? '✓ Tautan disalin' : '✓ Nomor rekening disalin'; }).catch(() => prompt('Salin nomor rekening:', t.dataset.salin)); }
    else if (t.hasAttribute('data-tutup')) document.getElementById('kb-lembar').classList.remove('buka');
  });
  document.addEventListener('change', e => {   // v137 kalkulator: jenis & pilihan
    if (e.target.id === 'kb-zj') { ZS.kode = e.target.value; ZS.v = {}; zkPerbarui(true); lacak('kalkulator_jenis', { jenis: ZS.kode }); ZT = zTabDari(ZS.kode); document.querySelectorAll('[data-ztab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.ztab === ZT))); }
    else if (e.target.matches && e.target.matches('#kb-zf select[data-zf]')) { ZS.v[e.target.dataset.zf] = e.target.value; if (e.target.dataset.zf === 'komoditas') ZS.v.harga = null; zkPerbarui(true); }
  });
  document.addEventListener('input', e => {
    if (e.target.id === 'kb-cari') { F.cari = e.target.value; isiKabar(); }
    else if (e.target.dataset && e.target.dataset.fidyah) {   // v220 fidyah: orang × hari
      const el = e.target, k = el.dataset.fidyah;
      if (k === 'atas') FD.atas = el.value.slice(0, 60); else { el.value = el.value.replace(/\D/g, '').slice(0, 3); FD[k] = el.value; }
      const o = document.getElementById('kb-hasilz-fidyah'); if (o) { const F2 = fidyahHasil(); o.className = 'kb-hasilz' + (F2.z ? ' wajib' : ''); o.innerHTML = F2.html; }
    }
    else if (e.target.dataset && e.target.dataset.fitrah) {   // v141 zakat fitrah
      const el = e.target, v = el.value.replace(/\D/g, '').slice(0, el.dataset.fitrah === 'jiwa' ? 3 : 9);
      el.value = el.dataset.fitrah === 'per' && v ? (+v).toLocaleString('id-ID') : v; ZF[el.dataset.fitrah] = +v || 0;
      const o = document.getElementById('kb-hasilz-fitrah'); if (o) { const F2 = fitrahHasil(); o.className = 'kb-hasilz' + (F2.z ? ' wajib' : ''); o.innerHTML = F2.html; }
    }
    else if (e.target.matches && e.target.matches('#kb-zf input[data-zf]')) {   // v137
      const el = e.target, f = el.dataset.zf, rpT = el.closest('.kb-rpin') && el.closest('.kb-rpin').firstElementChild.tagName === 'SPAN' && el.closest('.kb-rpin').firstElementChild.textContent === 'Rp';
      if (el.dataset.tipe === 'bulan') { const v = el.value.replace(/\D/g, '').slice(0, 2); el.value = v; ZS.v[f] = v; }   // v244
      else if (rpT || f === 'ekor') { const v = el.value.replace(/\D/g, '').slice(0, 13); el.value = v ? (+v).toLocaleString('id-ID') : ''; ZS.v[f] = v; } else { el.value = el.value.replace(/[^\d,.]/g, '').slice(0, 12); ZS.v[f] = el.value.replace(',', '.'); }
      zkPerbarui(false);
    }
  });
  // bagikan: lembar bagikan bawaan HP (WA, FB, IG, Telegram…) bila ada; di komputer salin tautan
  // v53: lembar bagikan media sosial — WA, Facebook, X, Telegram, Threads, LinkedIn, Email, Instagram/TikTok (salin teks), aplikasi lain (HP)
  function bagikan(id, judul, tombol) {
    const url = tautan(id), x = cacheDetail[id] || (data && [...(data.kampanye || []), ...(data.kabar || [])].find(k => k.id === id)) || {};
    const kmp = /^KMP-/.test(id) && x.status !== 'Berakhir';
    const ajak = kmp ? (x.persen > 0 ? `Sudah ${x.persen}% tercapai. ` : '') + 'Yuk ikut berdonasi melalui BAZNAS Kota Lubuklinggau 🤲' : 'Kabar kebaikan dari BAZNAS Kota Lubuklinggau 💚';
    const teks = `${judul}\n${ajak}`, cap = `${teks}\n${url}\n\n#BAZNASLubuklinggau #KabarKebaikan #ZakatInfakSedekah`;
    const e = encodeURIComponent, L = {
      wa: waLink(judul, id, kmp && x.persen != null ? x.persen + '% tercapai' : ''),
      fb: 'https://www.facebook.com/sharer/sharer.php?u=' + e(url),
      x: 'https://twitter.com/intent/tweet?text=' + e(teks) + '&url=' + e(url) + '&hashtags=BAZNASLubuklinggau',
      tg: 'https://t.me/share/url?url=' + e(url) + '&text=' + e(teks),
      th: 'https://www.threads.net/intent/post?text=' + e(teks + '\n' + url),
      li: 'https://www.linkedin.com/sharing/share-offsite/?url=' + e(url),
      em: 'mailto:?subject=' + e(judul) + '&body=' + e(teks + '\n\n' + url) };
    const btn = (k, kelas, ikon, nama) => `<a class="kb-sos ${kelas}" href="${L[k]}" target="_blank" rel="noopener noreferrer" data-sos="${k}"><span class="ik">${ikon}</span>${nama}</a>`;
    const l = document.getElementById('kb-lembar'), isi = l.querySelector('.kb-lembar-isi');
    isi.innerHTML = `<h3 style="margin:0 0 4px">Bagikan ${kmp ? 'kampanye' : 'kabar'} ini</h3><p style="margin:0 0 12px;color:var(--kb-redup);font-size:14px">${esc(judul)}</p>
      <div class="kb-sos-grid">${btn('wa', 'wa', svgWa, 'WhatsApp')}${btn('fb', 'fb', '<b>f</b>', 'Facebook')}${btn('x', 'xx', '<b>𝕏</b>', 'X')}${btn('tg', 'tg', '<b>✈</b>', 'Telegram')}
        ${btn('th', 'th', '<b>@</b>', 'Threads')}${btn('li', 'li', '<b>in</b>', 'LinkedIn')}${btn('em', 'em', '<b>✉</b>', 'Email')}
        <button type="button" class="kb-sos ig" data-sos-ig><span class="ik"><b>◎</b></span>Instagram / TikTok</button></div>
      <div class="kb-sos-ig" id="kb-sos-ig" hidden><b>Instagram & TikTok</b> belum menyediakan tombol bagikan dari situs web. Caranya:
        <ol><li>Salin teks di bawah (sudah berisi tautan).</li><li>Buka Instagram/TikTok → buat Story atau Postingan → tempel teks, atau pakai stiker <b>Tautan</b> di Story.</li></ol></div>
      <textarea class="kb-sos-teks" readonly rows="4" aria-label="Teks untuk dibagikan">${esc(cap)}</textarea>
      <div class="kb-bagi-daftar" style="margin-top:8px"><button class="kb-btn garis" type="button" data-salin-teks="${esc(cap)}">📋 Salin teks + tautan</button>
        <button class="kb-btn garis" type="button" data-salin="${esc(url)}">🔗 Salin tautan saja</button></div>
      ${navigator.share ? '<button class="kb-btn garis" type="button" style="width:100%;margin-top:8px" data-sos-lain>📱 Aplikasi lain di HP (Instagram, TikTok, Line…)</button>' : ''}
      <button class="kb-btn utama" type="button" style="width:100%;margin-top:12px" data-tutup>Tutup</button>`;
    isi.onclick = async ev => {
      const a = ev.target.closest('[data-sos]'); if (a) { lacak('bagikan', { metode: a.dataset.sos, konten_id: id }); return; }
      if (ev.target.closest('[data-sos-ig]')) { const k = document.getElementById('kb-sos-ig'); k.hidden = !k.hidden; lacak('bagikan', { metode: 'instagram', konten_id: id }); return; }
      const st = ev.target.closest('[data-salin-teks]');
      if (st) { try { await navigator.clipboard.writeText(cap); st.textContent = '✓ Teks disalin'; } catch (er) { const ta = isi.querySelector('.kb-sos-teks'); ta.select(); document.execCommand && document.execCommand('copy'); st.textContent = '✓ Teks dipilih — tekan salin'; } lacak('bagikan', { metode: 'salin_teks', konten_id: id }); return; }
      if (ev.target.closest('[data-sos-lain]')) { try { await navigator.share({ title: judul, text: teks, url }); lacak('bagikan', { metode: 'aplikasi_lain', konten_id: id }); } catch (er) { } }
    };
    l.classList.add('buka');
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') document.getElementById('kb-lembar').classList.remove('buka'); });
  window.addEventListener('hashchange', () => {   // v141: tautan menu = gulir ke bagian beranda
    const h = location.hash.slice(1);
    if (!h) { render(); window.scrollTo({ top: 0 }); return; }
    if (/^(KMP|PUB)-/.test(decodeURIComponent(h))) { render(); return; }
    if (SEKSI.includes(h)) kbKeSeksi(h);
  });
  function kbKeSeksi(h) {   // v220: dipakai hashchange & klik ulang tautan yang sama
    const zt0 = ZT, tuju = hashTuju(h);
    const perluRender = document.body.classList.contains('kb-mode-detail') || !document.querySelector('section#' + tuju + ',footer#' + tuju) || (h === 'beasiswa' && tabAktif !== 'beasiswa') || (h === 'kabar' && tabAktif === 'beasiswa');
    if (perluRender) render(); else if (ZT !== zt0) lpKalkUlang();
    setTimeout(() => lpGulir(tuju), perluRender ? 60 : 0);
  }
  document.addEventListener('click', e => {   // tautan #fitrah/#fidyah/#zakat/#infak yang sama dengan hash sekarang tidak memicu hashchange
    const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return; const h = a.getAttribute('href').slice(1);
    if (['fitrah', 'fidyah', 'zakat', 'infak'].includes(h) && location.hash === '#' + h) { e.preventDefault(); kbKeSeksi(h); }
  });
  function lpKalkUlang(gulir) { const s = document.querySelector('section#zakat'); if (!s) return; s.outerHTML = lpKalk(); const n = document.querySelector('section#zakat'); tlRapikan(); lpReveal(n); n.querySelectorAll('.lp-rv').forEach(e => e.classList.add('lp-in')); if (gulir) lpGulir('zakat'); }
  // v141: bayangan menu saat digulir & tahun di kaki halaman
  addEventListener('scroll', () => { const n = document.getElementById('lp-nav'); if (n) n.classList.toggle('lp-gulir', scrollY > 8); }, { passive: true });
  (function () { const th = document.getElementById('lp-th'); if (th) th.textContent = new Date().getFullYear(); })();
  // v39: menu HP (☰) & dropdown · v220: semua .kb-dd (Layanan, Tunaikan) memakai pola yang sama
  (function () {
    const bg = document.getElementById('kb-burger'), mn = document.getElementById('kb-menu'), DD = [...document.querySelectorAll('.kb-dd')];
    const tutupMenu = () => { if (mn) mn.classList.remove('buka'); if (bg) bg.setAttribute('aria-expanded', 'false'); };
    const tutupDd = kecuali => DD.forEach(d => { if (d !== kecuali) { d.classList.remove('buka'); d.querySelector('.kb-dd-btn').setAttribute('aria-expanded', 'false'); } });
    if (bg) bg.addEventListener('click', e => { e.stopPropagation(); tutupDd(); const b = mn.classList.toggle('buka'); bg.setAttribute('aria-expanded', String(b)); });
    DD.forEach(d => d.querySelector('.kb-dd-btn').addEventListener('click', e => { e.stopPropagation(); tutupDd(d); if (d.id === 'kb-tun') tutupMenu(); const b = d.classList.toggle('buka'); e.currentTarget.setAttribute('aria-expanded', String(b)); }));
    document.addEventListener('click', e => { if (!e.target.closest('.kb-dd') || e.target.closest('.kb-dd-isi a')) tutupDd(); if (!e.target.closest('#kb-menu,#kb-burger') || e.target.closest('#kb-menu a')) tutupMenu(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { tutupDd(); tutupMenu(); } });
  })();
  // ═══ v46: Donasi online (Midtrans) — tahap 1 infak/sedekah terikat per kampanye. Kunci rahasia hanya di server. ═══
  const OL = { x: null, d: {} };
  const lembar = () => { const l = document.getElementById('kb-lembar'); l.classList.add('buka'); return l.querySelector('.kb-lembar-isi'); };
  const UMUM = { zakat: { judul: 'Zakat Mal', jenis: 'Zakat Mal' }, infak: { judul: 'Infak/Sedekah', jenis: 'Infak/Sedekah (tidak terikat)' },
    fitrah: { judul: 'Zakat Fitrah', jenis: 'Zakat Fitrah' }, fidyah: { judul: 'Fidyah', jenis: 'Fidyah (untuk fakir miskin)' } };
  // v48: zakat fitrah (per jiwa) & fidyah (per hari) — tarif dari SK penetapan, total dihitung ulang di server
  const tarifK = j => (data && data.online_khusus && data.online_khusus[j]) || null;
  const olTotal = () => { const t = tarifK(OL.x.umum), d = OL.d; if (!t) return 0; const k = t.kelas[d.kelas || 0] || t.kelas[0];
    return k.nominal * (OL.x.umum === 'fitrah' ? (d.jiwa || []).filter(n => n.trim().length >= 2).length : (+d.hari || 0) * (+d.orang || 1)); };   // v220: fidyah × orang
  function olFormKhusus() {
    const x = OL.x, d = OL.d, isi = lembar(), fit = x.umum === 'fitrah', t = tarifK(x.umum);
    if (!t) { isi.innerHTML = '<p>Layanan ini sedang tidak dibuka.</p><button class="kb-btn utama" type="button" style="width:100%" data-tutup>Tutup</button>'; return; }
    if (fit && !(d.jiwa && d.jiwa.length)) d.jiwa = [d.nama || ''];
    if (!fit && !d.hari) d.hari = 1;
    if (!fit && !d.orang) d.orang = 1;
    isi.innerHTML = `<div class="kb-ol-langkah"><b>1 · ${fit ? 'Jiwa' : 'Hari'} &amp; data</b><span>2 · Periksa</span><span>3 · Bayar</span></div>
      <h3 style="margin:6px 0 2px">${fit ? 'Zakat fitrah' : 'Fidyah'} ${esc(t.tahun_hijriah)} H</h3><p style="margin:0 0 10px;color:var(--kb-redup);font-size:13px">Tarif sesuai ${esc(t.sk)} · dibuka s.d. ${esc(tgl(t.sampai))}</p>
      ${t.kelas.length > 1 ? `<div class="kb-ol-nom" style="grid-template-columns:repeat(${t.kelas.length},1fr)">${t.kelas.map((k, i) => `<button type="button" data-ol-kelas="${i}" class="${(d.kelas || 0) === i ? 'on' : ''}">${esc(k.kelas)}<br><b>${rp(k.nominal)}</b></button>`).join('')}</div>` : `<p class="kb-ol-ket" style="text-align:left">${esc(t.kelas[0].kelas)}: <b>${rp(t.kelas[0].nominal)}</b> per ${fit ? 'jiwa' : 'hari'}</p>`}
      ${fit ? `<div class="kb-ol-f"><b>Nama jiwa yang dizakati *</b> <small>(diri sendiri & tanggungan, maks. 20)</small>
          ${d.jiwa.map((n, i) => `<div style="display:flex;gap:6px;margin-top:6px"><input data-ol-jiwa="${i}" maxlength="60" placeholder="Nama jiwa ${i + 1}" value="${esc(n)}" style="flex:1">${d.jiwa.length > 1 ? `<button type="button" class="kb-btn garis" data-ol-hapus-jiwa="${i}" aria-label="Hapus jiwa ${i + 1}" style="padding:0 12px">✕</button>` : ''}</div>`).join('')}
          ${d.jiwa.length < 20 ? '<button type="button" class="kb-btn garis" data-ol-tambah-jiwa style="width:100%;margin-top:8px">+ Tambah jiwa</button>' : ''}</div>`
        : `<label class="kb-ol-f">Jumlah orang *<input id="ol-orang" type="number" min="1" max="10" inputmode="numeric" value="${esc(d.orang)}"></label>
          <label class="kb-ol-f">Hari puasa yang ditinggalkan per orang *<input id="ol-hari" type="number" min="1" max="60" inputmode="numeric" value="${esc(d.hari)}"></label>
          <label class="kb-ol-f">Fidyah atas nama (orang yang tidak berpuasa)<input id="ol-atas" maxlength="60" placeholder="Kosongkan bila diri sendiri" value="${esc(d.atas_nama || '')}"></label>`}
      <div class="kb-ol-ring" style="margin:10px 0"><div class="tot"><span>Total</span><b id="ol-total">${rp(olTotal())}</b></div></div>
      <label class="kb-ol-f">Nama pembayar *<input id="ol-nama" maxlength="80" autocomplete="name" value="${esc(d.nama || '')}"></label>
      <label class="kb-ol-f">Nomor WhatsApp *<input id="ol-wa" inputmode="tel" maxlength="16" autocomplete="tel" placeholder="08…" value="${esc(d.wa || '')}"></label>
      <label class="kb-ol-f">Email (opsional, untuk bukti)<input id="ol-email" type="email" maxlength="120" autocomplete="email" value="${esc(d.email || '')}"></label>
      <label class="kb-ol-c"><input type="checkbox" id="ol-anonim" ${d.anonim ? 'checked' : ''}> Sembunyikan nama saya (Hamba Allah)</label>
      <label class="kb-ol-c"><input type="checkbox" id="ol-setuju" ${d.setuju ? 'checked' : ''}> ${fit ? 'Saya berniat menunaikan <b>zakat fitrah</b> untuk diri saya dan/atau tanggungan saya yang tercantum, karena Allah Ta\'ala, dan mewakilkan penyalurannya kepada BAZNAS Kota Lubuklinggau sebelum salat Idulfitri.'
        : 'Saya membayar <b>fidyah</b> atas puasa Ramadan yang ditinggalkan karena uzur syar\'i, untuk diberikan kepada fakir miskin melalui BAZNAS Kota Lubuklinggau.'}</label>
      <p class="kb-ol-galat" id="ol-galat"></p>
      <button class="kb-btn utama" type="button" style="width:100%" data-ol-lanjut>Lanjut — periksa</button>
      <button class="kb-btn garis" type="button" style="width:100%;margin-top:8px" data-tutup>Batal</button>
      <p class="kb-ol-ket">${fit ? 'Bukti Setor Zakat elektronik (e-BSZ) terbit otomatis setelah lunas.' : 'Fidyah disalurkan utuh kepada fakir miskin (tanpa potongan hak amil).'}</p>`;
  }
  document.addEventListener('input', e => { if (e.target.matches('[data-ol-jiwa],#ol-hari,#ol-orang') && OL.x && /^(fitrah|fidyah)$/.test(OL.x.umum)) { olBacaKhusus(); const o = document.getElementById('ol-total'); if (o) o.textContent = rp(olTotal()); } });
  function olBacaKhusus() {
    const g = id => document.getElementById(id);
    if (!g('ol-nama')) return;
    if (OL.x.umum === 'fitrah') OL.d.jiwa = [...document.querySelectorAll('[data-ol-jiwa]')].map(e => e.value);
    else { OL.d.hari = Math.max(0, parseInt(g('ol-hari').value, 10) || 0); OL.d.orang = Math.max(0, parseInt(g('ol-orang').value, 10) || 0); OL.d.atas_nama = g('ol-atas').value.trim(); }
    Object.assign(OL.d, { nama: g('ol-nama').value.trim(), wa: g('ol-wa').value.trim(), email: g('ol-email').value.trim(), anonim: g('ol-anonim').checked, setuju: g('ol-setuju').checked, doa: '' });
  }
  function olForm() {
    if (OL.x.umum === 'fitrah' || OL.x.umum === 'fidyah') return olFormKhusus();
    const x = OL.x, d = OL.d, isi = lembar(), z = x.umum === 'zakat';
    const pilihJenis = x.umum ? `<div class="kb-ol-nom" style="grid-template-columns:1fr 1fr;margin-bottom:8px">${['zakat', 'infak'].map(j => `<button type="button" data-ol-jenis="${j}" class="${x.umum === j ? 'on' : ''}">${j === 'zakat' ? '🕌 Zakat Mal' : '🤲 Infak/Sedekah'}</button>`).join('')}</div>` : '';
    const idZakat = z ? `<details class="kb-ol-f" ${d.npwp || d.nik ? 'open' : ''} style="margin:4px 0 10px"><summary style="cursor:pointer;font-weight:600">Data untuk Bukti Setor Zakat (opsional, untuk pengurang pajak)</summary>
        <label class="kb-ol-f">NPWP<input id="ol-npwp" inputmode="numeric" maxlength="20" autocomplete="off" placeholder="15/16 digit" value="${esc(d.npwp || '')}"></label>
        <label class="kb-ol-f">atau NIK<input id="ol-nik" inputmode="numeric" maxlength="16" autocomplete="off" placeholder="16 digit" value="${esc(d.nik || '')}"></label>
        <label class="kb-ol-f">Alamat<input id="ol-alamat" maxlength="200" autocomplete="street-address" value="${esc(d.alamat || '')}"></label></details>` : '';
    const nyata = z ? `<label class="kb-ol-c"><input type="checkbox" id="ol-setuju" ${d.setuju ? 'checked' : ''}> Saya berniat menunaikan <b>zakat mal</b> karena Allah Ta'ala dan mewakilkan penyalurannya kepada BAZNAS Kota Lubuklinggau sesuai ketentuan syariah (8 asnaf).</label>`
      : x.umum ? `<label class="kb-ol-c"><input type="checkbox" id="ol-setuju" ${d.setuju ? 'checked' : ''}> Saya berinfak/bersedekah kepada BAZNAS Kota Lubuklinggau untuk disalurkan sesuai program yang dibutuhkan (infak tidak terikat).</label>`
      : `<label class="kb-ol-c"><input type="checkbox" id="ol-setuju" ${d.setuju ? 'checked' : ''}> Saya berinfak/bersedekah untuk <b>${esc(x.program || x.judul)}</b> melalui kampanye ini, dan dana disalurkan BAZNAS Kota Lubuklinggau sesuai peruntukannya (infak terikat).</label>`;
    isi.innerHTML = `<div class="kb-ol-langkah"><b>1 · Nominal &amp; data</b><span>2 · Periksa</span><span>3 · Bayar</span></div>
      <h3 style="margin:6px 0 2px">${x.umum ? (z ? 'Bayar zakat online' : 'Infak/sedekah online') : 'Donasi online'}</h3><p style="margin:0 0 10px;color:var(--kb-redup);font-size:14px">${x.umum ? 'BAZNAS Kota Lubuklinggau' : esc(x.judul)}</p>${pilihJenis}
      <div class="kb-ol-nom">${[25000, 50000, 100000, 250000, 500000, 1000000].map(n => `<button type="button" data-ol-nom="${n}" class="${+d.nilai === n ? 'on' : ''}">${rp(n)}</button>`).join('')}</div>
      <label class="kb-ol-f">${z ? 'Jumlah zakat' : 'Jumlah donasi'} (Rp) *<input id="ol-nilai" inputmode="numeric" placeholder="minimal 10.000" value="${d.nilai ? Number(d.nilai).toLocaleString('id-ID') : ''}"></label>
      <label class="kb-ol-f">Nama lengkap *<input id="ol-nama" maxlength="80" autocomplete="name" value="${esc(d.nama || '')}"></label>
      <label class="kb-ol-f">Nomor WhatsApp *<input id="ol-wa" inputmode="tel" maxlength="16" autocomplete="tel" placeholder="08…" value="${esc(d.wa || '')}"></label>
      <label class="kb-ol-f">Email (opsional, untuk bukti)<input id="ol-email" type="email" maxlength="120" autocomplete="email" value="${esc(d.email || '')}"></label>
      ${idZakat}<label class="kb-ol-f">Doa atau pesan (opsional)<textarea id="ol-doa" maxlength="200" rows="2">${esc(d.doa || '')}</textarea></label>
      <label class="kb-ol-c"><input type="checkbox" id="ol-anonim" ${d.anonim ? 'checked' : ''}> Sembunyikan nama saya (Hamba Allah)${z ? ' — BSZ tetap atas nama Anda' : ''}</label>
      ${nyata}
      <p class="kb-ol-galat" id="ol-galat"></p>
      <button class="kb-btn utama" type="button" style="width:100%" data-ol-lanjut>Lanjut — periksa ${z ? 'zakat' : 'donasi'}</button>
      <button class="kb-btn garis" type="button" style="width:100%;margin-top:8px" data-tutup>Batal</button>
      <p class="kb-ol-ket">Data kontak tidak dipublikasikan. Pembayaran diproses Midtrans; BAZNAS tidak menyimpan data kartu/rekening Anda.</p>`;
    document.getElementById('ol-nilai').addEventListener('input', e => { const v = e.target.value.replace(/\D/g, ''); e.target.value = v ? Number(v).toLocaleString('id-ID') : ''; document.querySelectorAll('[data-ol-nom]').forEach(b => b.classList.toggle('on', b.dataset.olNom === v)); });
  }
  function olBaca() {
    const g = id => document.getElementById(id);
    if (OL.x.umum === 'fitrah' || OL.x.umum === 'fidyah') {
      olBacaKhusus(); const d = OL.d; d.nilai = olTotal();
      const gal = OL.x.umum === 'fitrah' && !(d.jiwa || []).some(n => n.trim().length >= 2) ? 'Isi minimal satu nama jiwa.' : OL.x.umum === 'fidyah' && !(d.orang >= 1 && d.orang <= 10) ? 'Jumlah orang 1–10.' : OL.x.umum === 'fidyah' && !(d.hari >= 1 && d.hari <= 60) ? 'Hari per orang 1–60.'
        : d.nilai < 10000 ? 'Total minimal Rp10.000.' : d.nama.length < 3 ? 'Isi nama pembayar.' : !/^(\+?62|0)8\d{7,12}$/.test(d.wa.replace(/[\s-]/g, '')) ? 'Nomor WhatsApp tidak valid (contoh 081234567890).'
        : d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email) ? 'Alamat email tidak valid.' : !d.setuju ? 'Centang pernyataan niat.' : '';
      g('ol-galat').textContent = gal; return !gal;
    }
    const nKetik = Number((g('ol-nilai').value || '').replace(/\D/g, '')); if (OL.d.nilaiDariKalkulator && nKetik !== OL.d.nilai) OL.d.nilaiDariKalkulator = false;   // v244: diubah pengunjung → bukan dari kalkulator
    Object.assign(OL.d, { nilai: nKetik, nama: g('ol-nama').value.trim(), wa: g('ol-wa').value.trim(), email: g('ol-email').value.trim(),
      doa: g('ol-doa').value.trim(), anonim: g('ol-anonim').checked, setuju: g('ol-setuju').checked,
      npwp: g('ol-npwp') ? g('ol-npwp').value.replace(/\D/g, '') : '', nik: g('ol-nik') ? g('ol-nik').value.replace(/\D/g, '') : '', alamat: g('ol-alamat') ? g('ol-alamat').value.trim() : '' });
    const d = OL.d, gal = d.nilai < 10000 ? 'Nominal minimal Rp10.000.' : d.nama.length < 3 ? 'Isi nama lengkap.' : !/^(\+?62|0)8\d{7,12}$/.test(d.wa.replace(/[\s-]/g, '')) ? 'Nomor WhatsApp tidak valid (contoh 081234567890).'
      : d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email) ? 'Alamat email tidak valid.'
      : d.npwp && !/^\d{15,16}$/.test(d.npwp) ? 'NPWP harus 15 atau 16 digit.' : d.nik && !/^\d{16}$/.test(d.nik) ? 'NIK harus 16 digit.'
      : !d.setuju ? (OL.x.umum === 'zakat' ? 'Centang pernyataan niat zakat.' : 'Centang pernyataan donasi.') : '';
    g('ol-galat').textContent = gal; return !gal;
  }
  function olPeriksa() {
    const x = OL.x, d = OL.d, isi = lembar(), wa = d.wa.replace(/\D/g, '');
    isi.innerHTML = `<div class="kb-ol-langkah"><span>1 · Nominal &amp; data</span><b>2 · Periksa</b><span>3 · Bayar</span></div>
      <h3 style="margin:6px 0 10px">Periksa ${x.umum === 'zakat' || x.umum === 'fitrah' ? 'zakat' : x.umum === 'fidyah' ? 'fidyah' : 'donasi'} Anda</h3>
      <div class="kb-ol-ring"><div><span>Untuk</span><b>${esc(x.umum ? 'BAZNAS Kota Lubuklinggau' : x.judul)}</b></div><div><span>Jenis dana</span><b>${x.umum ? UMUM[x.umum].jenis : 'Infak/Sedekah terikat'}</b></div>
        ${x.umum === 'fitrah' ? `<div><span>Jiwa (${d.jiwa.filter(n => n.trim().length >= 2).length})</span><b>${esc(d.jiwa.filter(n => n.trim().length >= 2).join(', '))}</b></div>` : ''}
        ${x.umum === 'fidyah' ? `<div><span>Fidyah</span><b>${+d.orang > 1 ? esc(d.orang) + ' orang × ' : ''}${esc(d.hari)} hari${d.atas_nama ? ' a.n. ' + esc(d.atas_nama) : ''}</b></div>` : ''}
        ${x.umum === 'zakat' ? `<div><span>Bukti Setor Zakat</span><b>${d.npwp ? 'NPWP ' + esc(d.npwp) : d.nik ? 'NIK ' + esc(d.nik.slice(0, 4) + '••••••••' + d.nik.slice(-4)) : 'Atas nama (tanpa NPWP/NIK)'}</b></div>` : ''}
        <div><span>Atas nama</span><b>${esc(d.anonim ? 'Hamba Allah (nama disembunyikan)' : d.nama)}</b></div><div><span>WhatsApp</span><b>${esc(wa.slice(0, 4) + '••••' + wa.slice(-3))}</b></div>
        <div class="tot"><span>Total dibayar</span><b>${rp(d.nilai)}</b></div></div>
      <p class="kb-ol-ket">Metode (QRIS, Virtual Account, e-wallet) dipilih pada langkah berikutnya. Tagihan berlaku 24 jam.</p>
      <p class="kb-ol-ket" style="background:#fff8e1;border:1px solid #f3dd97;border-radius:10px;padding:8px 10px;color:#5c4a00;text-align:left">💡 Pilih Virtual Account sesuai bank Anda (BNI, BRI, Mandiri, Permata). <b>Nasabah BCA/BSI/Bank Sumsel Babel: pilih QRIS</b> — pindai dengan aplikasi m-banking Anda.</p>
      <p class="kb-ol-galat" id="ol-galat"></p>
      <button class="kb-btn utama" type="button" style="width:100%" data-ol-bayar>Bayar sekarang ${rp(d.nilai)}</button>
      <button class="kb-btn garis" type="button" style="width:100%;margin-top:8px" data-ol-kembali>← Ubah data</button>`;
  }
  function olSnapJs(src, ck) {
    return new Promise((ok, gagal) => { if (window.snap) return ok();
      const s = document.createElement('script'); s.src = src; s.setAttribute('data-client-key', ck); s.onload = () => ok(); s.onerror = () => gagal(new Error('snap')); document.head.appendChild(s); });
  }
  async function olBayar(btn) {
    btn.disabled = true; btn.textContent = 'Menyiapkan pembayaran…'; const gal = document.getElementById('ol-galat');
    let r;
    try { const res = await fetch('/api/bayar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(OL.x.umum ? { ...OL.d, kode_kampanye: '', layanan: OL.x.umum, niat: OL.x.umum !== 'infak' && OL.d.setuju,
      jiwa: OL.x.umum === 'fitrah' ? OL.d.jiwa.filter(n => n.trim().length >= 2) : undefined } : { ...OL.d, kode_kampanye: OL.x.id }) }); r = await res.json(); }
    catch (e) { r = { ok: false, pesan: 'Gagal terhubung. Periksa koneksi internet.' }; }
    if (!r.ok) { gal.textContent = r.pesan; btn.disabled = false; btn.textContent = 'Coba lagi'; return; }
    lacak('donasi_online_mulai', { konten_id: OL.x.id || OL.x.umum, value: OL.d.nilai, currency: 'IDR' });
    try { await olSnapJs(r.snap_js, r.client_key); } catch (e) { gal.textContent = 'Halaman pembayaran gagal dimuat. Coba lagi.'; btn.disabled = false; return; }
    const ke = () => olStatus(r.order_id);
    window.snap.pay(r.token, { onSuccess: ke, onPending: ke, onError: ke, onClose: ke });
  }
  // v62: Lanjutkan Pembayaran (tagihan Snap yang sama) / Donasi Ulang (kampanye & nominal terisi)
  const OLS = {}, OLTOLAK = {}; let OLGEN = 0;
  async function olStatus(order, n, g) {
    n = n || 0; if (!n) g = ++OLGEN; const isi = lembar();
    if (!n) isi.innerHTML = '<div class="kb-skel" style="height:120px"></div>';
    let s; try { s = await api('bayar_status', { order_id: order }); } catch (e) { s = { ok: false }; }
    const ulang = s.ok && s.status === 'Menunggu pembayaran' && n < 40;
    if (s.ok) OLS[order] = s;
    const tunggu = s.ok && s.status === 'Menunggu pembayaran', lanjut = tunggu && s.bisa_lanjut && !OLTOLAK[order];
    const donUlang = s.ok && ((tunggu && !lanjut) || !/^(Lunas|Menunggu pembayaran|Refund)$/.test(s.status)) && (s.kode_kampanye || UMUM[s.layanan]);
    const ikon = !s.ok ? '⚠️' : s.status === 'Lunas' ? '✅' : s.status === 'Menunggu pembayaran' ? '⏳' : '✖️';
    const teks = !s.ok ? 'Status belum dapat dimuat. Simpan nomor transaksi di bawah dan cek kembali nanti.'
      : s.status === 'Lunas' && (s.layanan === 'zakat' || s.layanan === 'fitrah') ? `Ājarakallāhu fīmā a'ṭaita, wa bāraka laka fīmā abqaita. ${s.layanan === 'fitrah' ? 'Zakat fitrah' : 'Zakat mal'} <b>${rp(s.nilai)}</b> telah kami terima dan tercatat.`
      : s.status === 'Lunas' && s.layanan === 'fidyah' ? `Jazakumullahu khairan. Fidyah <b>${rp(s.nilai)}</b> telah kami terima dan akan disalurkan kepada fakir miskin.`
      : s.status === 'Lunas' ? `Jazakumullahu khairan. Donasi <b>${rp(s.nilai)}</b> untuk <b>${esc(s.judul)}</b> telah kami terima dan tercatat.`
      : lanjut ? 'Pembayaran belum selesai. Tekan <b>Lanjutkan Pembayaran</b> untuk membuka kembali tagihan Anda — halaman ini diperbarui otomatis setelah Anda membayar.'
      : tunggu ? 'Pembayaran belum selesai dan tagihan ini tidak dapat dibuka kembali dari halaman ini. Silakan <b>donasi ulang</b>; tagihan lama batal otomatis bila tidak dibayar.'
      : 'Transaksi ' + esc(String(s.status).toLowerCase()) + '. Silakan mulai donasi baru bila ingin melanjutkan.';
    if (s.ok && s.status === 'Lunas' && !n) lacak('donasi_online_lunas', { konten_id: s.kode_kampanye || s.layanan, value: s.nilai, currency: 'IDR' });
    isi.innerHTML = `<div class="kb-ol-status"><div class="ik">${ikon}</div><p>${teks}</p><div class="kb-ol-no">No. transaksi<br><b>${esc(order)}</b></div></div>
      ${s.ok && s.ada_bsz ? `<div class="kb-ol-ring" style="margin-bottom:10px"><div style="display:block"><b>📄 Bukti Setor Zakat elektronik (e-BSZ)</b><span style="display:block;font-size:13px;margin-top:4px">Untuk keamanan, masukkan 4 digit terakhir nomor WhatsApp yang Anda isi.</span></div>
        <div style="display:flex;gap:8px"><input id="ol-wa4" inputmode="numeric" maxlength="4" placeholder="4 digit" style="flex:1;padding:10px;border:1px solid #ccc;border-radius:10px;font-size:16px"><button class="kb-btn utama" type="button" data-ebsz="${esc(order)}">Unduh e-BSZ</button></div><p class="kb-ol-galat" id="ol-galat-bsz"></p></div>` : ''}
      ${s.ok && s.status === 'Lunas' && s.kode_kampanye ? `<a class="kb-btn wa" style="width:100%" href="${waLink('Saya baru berdonasi untuk ' + s.judul + '. Yuk ikut menebar manfaat', s.kode_kampanye)}" target="_blank" rel="noopener noreferrer">${svgWa} Ajak teman lewat WhatsApp</a>` : ''}
      ${tunggu && s.batas ? `<p class="kb-ol-ket">Bayar sebelum <b>${esc(s.batas)} WIB</b></p>` : ''}
      ${lanjut ? `<button class="kb-btn utama" type="button" style="width:100%" data-ol-lanjutkan="${esc(order)}">💳 Lanjutkan Pembayaran ${rp(s.nilai)}</button>
        <p class="kb-ol-galat" id="ol-galat-lanjut"></p>
        <p class="kb-ol-ket" style="background:#fff8e1;border:1px solid #f3dd97;border-radius:10px;padding:8px 10px;color:#5c4a00;text-align:left">💡 Cara termudah: pilih <b>QRIS</b>, simpan/screenshot kode QR-nya, lalu pindai dari aplikasi m-banking atau e-wallet Anda.</p>` : ''}
      ${donUlang ? `<button class="kb-btn utama" type="button" style="width:100%" data-ol-ulang="${esc(order)}">🔁 Donasi Ulang${s.kode_kampanye || /^(zakat|infak)$/.test(s.layanan) ? ' ' + rp(s.nilai) : ''}</button>` : ''}
      <button class="kb-btn ${lanjut || donUlang ? 'garis' : 'utama'}" type="button" style="width:100%;margin-top:8px" data-tutup>Tutup</button>`;
    if (ulang && document.getElementById('kb-lembar').classList.contains('buka')) setTimeout(() => { if (g === OLGEN && document.querySelector('.kb-ol-no b') && document.querySelector('.kb-ol-no b').textContent === order) olStatus(order, n + 1, g); }, 4000);
    if (s.ok && s.status === 'Lunas') { delete cacheDetail[s.kode_kampanye]; }
  }
  async function olLanjutkan(btn) {
    const order = btn.dataset.olLanjutkan, gal = document.getElementById('ol-galat-lanjut');
    btn.disabled = true; btn.textContent = 'Membuka tagihan…';
    let r; try { r = await (await fetch('/api/lanjut', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ order_id: order }) })).json(); }
    catch (e) { r = { ok: false, pesan: 'Gagal terhubung. Periksa koneksi internet.' }; }
    if (!r.ok && r.kode === 'ULANG') { OLTOLAK[order] = 1; return olStatus(order); }
    if (!r.ok) { if (gal) gal.textContent = r.pesan; btn.disabled = false; btn.textContent = 'Coba lagi'; return; }
    try { await olSnapJs(r.snap_js, r.client_key); } catch (e) { if (gal) gal.textContent = 'Halaman pembayaran gagal dimuat. Coba lagi.'; btn.disabled = false; btn.textContent = 'Coba lagi'; return; }
    lacak('donasi_online_lanjut', { konten_id: (OLS[order] || {}).kode_kampanye || (OLS[order] || {}).layanan || '' });
    const ke = () => olStatus(order);
    window.snap.pay(r.token, { onSuccess: ke, onPending: ke, onError: ke, onClose: ke });
  }
  async function olUlang(order) {
    const s = OLS[order] || {}, isi = lembar();
    if (s.kode_kampanye) {
      let x = cacheDetail[s.kode_kampanye];
      if (!x) { isi.innerHTML = '<div class="kb-skel" style="height:120px"></div>'; try { x = await api('detail_publik', { id: s.kode_kampanye }); } catch (e) { x = null; } if (x && x.ok) cacheDetail[s.kode_kampanye] = x; }
      if (!x || !x.ok || !x.online) { isi.innerHTML = `<div class="kb-ol-status"><div class="ik">ℹ️</div><p>Kampanye ini tidak lagi menerima donasi online. Silakan pilih kampanye lain atau tunaikan zakat/infak umum.</p></div><button class="kb-btn utama" type="button" style="width:100%" data-tutup>Tutup</button>`; return; }
      OL.x = x; OL.d = { x: x.id, nilai: s.nilai };
    } else if (UMUM[s.layanan]) {
      const j = s.layanan, grup = /^(fitrah|fidyah)$/.test(j) ? 'khusus-' + j : 'umum';
      OL.x = { id: '', umum: j, judul: UMUM[j].judul }; OL.d = grup === 'umum' ? { x: grup, nilai: s.nilai } : { x: grup };
    } else return;
    lacak('donasi_online_ulang', { konten_id: s.kode_kampanye || s.layanan });
    olForm();
  }
  // v47: e-BSZ — data diminta lewat POST (nomor transaksi + 4 digit WA), dicetak di jendela baru.
  const terbilang = n => { n = Math.floor(Math.abs(+n || 0)); const s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    const t = x => x < 12 ? s[x] : x < 20 ? t(x - 10) + ' belas' : x < 100 ? t(Math.floor(x / 10)) + ' puluh ' + t(x % 10) : x < 200 ? 'seratus ' + t(x - 100) : x < 1000 ? t(Math.floor(x / 100)) + ' ratus ' + t(x % 100)
      : x < 2000 ? 'seribu ' + t(x - 1000) : x < 1e6 ? t(Math.floor(x / 1000)) + ' ribu ' + t(x % 1000) : x < 1e9 ? t(Math.floor(x / 1e6)) + ' juta ' + t(x % 1e6) : t(Math.floor(x / 1e9)) + ' miliar ' + t(x % 1e9);
    const r = t(n).replace(/\s+/g, ' ').trim(); return r ? r.charAt(0).toUpperCase() + r.slice(1) + ' rupiah' : 'Nol rupiah'; };
  const muatQr = () => new Promise(ok => { if (window.qrcode) return ok(true); const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; sc.onload = () => ok(!!window.qrcode); sc.onerror = () => ok(false); document.head.appendChild(sc); });
  async function olEbsz(btn) {
    const order = btn.dataset.ebsz, wa4 = (document.getElementById('ol-wa4').value || '').replace(/\D/g, ''), gal = document.getElementById('ol-galat-bsz');
    if (!/^\d{4}$/.test(wa4)) { gal.textContent = 'Isi 4 digit terakhir nomor WhatsApp.'; return; }
    const w = window.open('', '_blank'); if (!w) { gal.textContent = 'Izinkan popup untuk mengunduh e-BSZ.'; return; }
    w.document.write('<p style="font-family:sans-serif;padding:20px">Menyiapkan e-BSZ…</p>');
    btn.disabled = true; let r; try { r = await api('bsz_online', { order_id: order, wa4 }); } catch (e) { r = { ok: false, pesan: 'Gagal terhubung.' }; } btn.disabled = false;
    if (!r.ok) { w.close(); gal.textContent = r.pesan; return; }
    gal.textContent = ''; lacak('unduh_ebsz', { konten_id: 'zakat' });
    const qr = (await muatQr()) ? (() => { try { const q = qrcode(0, 'M'); q.addData(location.origin + '/pengajuan.html#bsz=' + encodeURIComponent(r.nomor_bsz)); q.make(); return q.createSvgTag({ cellSize: 3, margin: 0 }); } catch (e) { return ''; } })() : '';
    const m = r.muzaki, st = r.setoran, row = (l, v) => `<tr><td style="width:42mm">${l}</td><td style="width:4mm">:</td><td>${v}</td></tr>`;
    const idn = m.npwp ? ['NPWP', m.npwp] : m.nomorIdentitas ? [m.jenisIdentitas || 'NIK', m.nomorIdentitas] : null;
    w.document.open(); w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>e-BSZ ${esc(r.nomor_bsz)}</title><style>
      @page{size:A4;margin:15mm}body{font-family:'Times New Roman',serif;font-size:12pt;color:#000;max-width:180mm;margin:10px auto;padding:0 10px}
      .kop{display:flex;gap:12px;align-items:center;border-bottom:3px double #000;padding-bottom:8px}.kop img{width:22mm;height:22mm;object-fit:contain}.kop div{text-align:center;flex:1}
      .k1{font-size:14pt;font-weight:bold}.k2{font-size:16pt;font-weight:bold}.k3{font-size:9pt}h1{text-align:center;font-size:14pt;margin:14px 0 0;text-decoration:underline}.no{text-align:center;margin-bottom:12px}
      table{border-collapse:collapse;width:100%}td,th{padding:3px 4px;vertical-align:top}.g th,.g td{border:1px solid #000}.g th{background:#eee}.r{text-align:right}.c{text-align:center}
      .kaki{display:flex;justify-content:space-between;align-items:flex-end;margin-top:12mm}.qr{text-align:center;font-size:8pt;width:40mm}.qr svg{width:30mm;height:30mm}.ttd{text-align:center;width:75mm}
      .ket{margin-top:8mm;font-size:8.5pt;color:#444;border-top:1px solid #ccc;padding-top:2mm}.cetak{margin:16px 0;text-align:center}@media print{.cetak{display:none}}</style></head><body>
      <div class="kop"><img src="${location.origin}/logo-baznas.jpg" alt=""><div><div class="k1">BADAN AMIL ZAKAT NASIONAL</div><div class="k2">KOTA LUBUK LINGGAU</div>
        <div class="k3">Jl. Letkol Sukirno Kompleks Ex. Pemda Kelurahan Air Kuti Kecamatan Lubuk Linggau Timur I, Kota Lubuklinggau, Sumatera Selatan 31625<br>Website: https://kotalubuklinggau.baznas.go.id/ · Telp: 0812-7144-8282</div></div></div>
      <h1>BUKTI SETOR ZAKAT</h1><div class="no">Nomor: ${esc(r.nomor_bsz)}</div>
      <table>${row('Nama Muzaki', '<b>' + esc(m.nama) + '</b>')}${row('NPWZ', esc(m.npwz || '-'))}${idn ? row(esc(idn[0]), esc(idn[1])) : ''}${m.alamat ? row('Alamat', esc(m.alamat)) : ''}${row('ID Muzaki', esc(m.muzakiId || '-'))}</table>
      <p>Telah menerima pembayaran zakat dengan rincian:</p>
      <table class="g"><thead><tr><th>No</th><th>Tanggal Setor</th><th>No. Transaksi</th><th>Jenis Zakat</th><th>Cara Bayar</th><th>Jumlah (Rp)</th></tr></thead>
      <tbody><tr><td class="c">1</td><td class="c">${esc(tgl(st.tanggal))}</td><td class="c">${esc(st.no_bukti)}</td><td>${esc(st.jenis_dana)}</td><td class="c">${esc(st.metode)}</td><td class="r">${Math.round(st.nilai).toLocaleString('id-ID')}</td></tr>
      <tr><td colspan="5" class="r"><b>Jumlah</b></td><td class="r"><b>${Math.round(st.nilai).toLocaleString('id-ID')}</b></td></tr></tbody></table>
      ${st.rincian ? `<p style="font-size:11pt"><b>Rincian:</b> ${esc(st.rincian)}</p>` : ''}<p><b>Terbilang:</b> <i>${esc(terbilang(st.nilai))}</i></p>
      <p style="font-size:10.5pt">Bukti Setor Zakat ini diterbitkan secara elektronik oleh sistem BAZNAS Kota Lubuklinggau dan sah tanpa tanda tangan basah. Keasliannya dapat diperiksa dengan memindai kode QR. BSZ dapat digunakan sebagai pengurang penghasilan kena pajak sesuai Undang-Undang Nomor 23 Tahun 2011 tentang Pengelolaan Zakat dan peraturan perpajakan yang berlaku.</p>
      <div class="kaki"><div class="qr">${qr}<div>Pindai untuk verifikasi keaslian</div></div>
        <div class="ttd">Lubuklinggau, ${esc(tgl(r.tanggal_terbit))}<br>Ketua BAZNAS Kota Lubuk Linggau<br><br><i style="font-size:9pt">(dokumen elektronik)</i><br><br><b><u>${esc(C.ketua)}</u></b></div></div>
      <div class="ket">e-BSZ · diterbitkan ${esc(tgl(r.tanggal_terbit))} · ${esc(st.no_bukti)}</div>
      <div class="cetak"><button onclick="print()" style="font-size:16px;padding:10px 18px">🖨️ Cetak / Simpan PDF</button></div></body></html>`);
    w.document.close();
  }
  function olKlik(t) {
    if (t.dataset.online) { const x = cacheDetail[t.dataset.online]; if (!x) return; OL.x = x; OL.d = OL.d.x === x.id ? OL.d : { x: x.id }; lacak('donasi_online_buka', { konten_id: x.id }); olForm(); }
    else if (t.dataset.olNom) { const i = document.getElementById('ol-nilai'); i.value = Number(t.dataset.olNom).toLocaleString('id-ID'); document.querySelectorAll('[data-ol-nom]').forEach(b => b.classList.toggle('on', b === t)); }
    else if (t.hasAttribute('data-ol-lanjut')) { if (olBaca()) olPeriksa(); }
    else if (t.hasAttribute('data-ol-kembali')) olForm();
    else if (t.hasAttribute('data-ol-bayar')) olBayar(t);
    else if (t.dataset.olLanjutkan) olLanjutkan(t);   // v62
    else if (t.dataset.olUlang) olUlang(t.dataset.olUlang);
    else if (t.dataset.olUmum) {   // v47: zakat mal / infak tidak terikat tanpa kampanye
      const j = t.dataset.olUmum, grup = /^(fitrah|fidyah)$/.test(j) ? 'khusus-' + j : 'umum';
      OL.x = { id: '', umum: j, judul: UMUM[j].judul }; OL.d = OL.d.x === grup ? OL.d : { x: grup };
      const hz = ZS.hasil;   // v220: nilai hasil hitung dibawa ke formulir; v244: nilai lama dari kalkulator dikosongkan bila hasil bukan "wajib" (nominal ketikan pengunjung tetap)
      if (j === 'zakat') { if (hz && hz.status === 'wajib' && hz.zakat >= 10000) { OL.d.nilai = hz.zakat; OL.d.nilaiDariKalkulator = true; }
        else if (OL.d.nilaiDariKalkulator) { delete OL.d.nilai; OL.d.nilaiDariKalkulator = false; } }
      if (j === 'fidyah') { const b = fdBatas(); if (b.o >= 1 && b.o <= 10 && b.h >= 1 && b.h <= 60) Object.assign(OL.d, { orang: b.o, hari: b.h, atas_nama: FD.atas }); }
      lacak('donasi_online_buka', { konten_id: j }); olForm();
    }
    else if (t.dataset.olJenis) { if (document.getElementById('ol-nama')) olBaca(); OL.d.setuju = false; OL.x = { id: '', umum: t.dataset.olJenis, judul: UMUM[t.dataset.olJenis].judul }; olForm(); }
    else if (t.dataset.ebsz) olEbsz(t);
    else if (t.dataset.olKelas) { olBacaKhusus(); OL.d.kelas = +t.dataset.olKelas; olFormKhusus(); }
    else if (t.hasAttribute('data-ol-tambah-jiwa')) { olBacaKhusus(); OL.d.jiwa.push(''); olFormKhusus(); const j = document.querySelectorAll('[data-ol-jiwa]'); j[j.length - 1].focus(); }
    else if (t.dataset.olHapusJiwa) { olBacaKhusus(); OL.d.jiwa.splice(+t.dataset.olHapusJiwa, 1); olFormKhusus(); }
  }
  { const m = /^#bayar-(ONL-\d{6}-[A-Z0-9]{8})$/.exec(location.hash); if (m) { history.replaceState(null, '', location.pathname); setTimeout(() => olStatus(m[1]), 300); } }
  // v226: bukti setor dari tautan berkode acak (#bukti-KODE) — lembar 1 (Wajib Zakat) & 2 (Pajak); kode dihapus dari alamat setelah dibaca
  { const m = /^#bukti-([A-Z0-9]{20})$/.exec(location.hash); if (m) { history.replaceState(null, '', location.pathname); setTimeout(() => kbBukti(m[1]), 300); } }
  async function kbBukti(kode) {
    const isi = lembar(); isi.innerHTML = '<p>Membuka bukti setor…</p>';
    let r; try { r = await api('bukti_buka', { kode }); } catch (e) { r = { ok: false, pesan: 'Gagal terhubung.' }; }
    if (!r || !r.ok) { isi.innerHTML = `<h3 style="margin:0 0 6px">Bukti Setor</h3><p class="kb-galat">${esc((r && r.pesan) || 'Gagal.')}</p>`; return; }
    const b = r.bsz, rp = n => Math.round(n || 0).toLocaleString('id-ID');
    const tb = n => { n = Math.floor(Math.abs(+n || 0)); const s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
      const t = x => x < 12 ? s[x] : x < 20 ? t(x - 10) + ' belas' : x < 100 ? t(Math.floor(x / 10)) + ' puluh ' + t(x % 10) : x < 200 ? 'seratus ' + t(x - 100) : x < 1000 ? t(Math.floor(x / 100)) + ' ratus ' + t(x % 100)
        : x < 2000 ? 'seribu ' + t(x - 1000) : x < 1e6 ? t(Math.floor(x / 1000)) + ' ribu ' + t(x % 1000) : x < 1e9 ? t(Math.floor(x / 1e6)) + ' juta ' + t(x % 1e6) : t(Math.floor(x / 1e9)) + ' miliar ' + t(x % 1e9);
      const h = t(n).replace(/\s+/g, ' ').trim(); return h ? h.charAt(0).toUpperCase() + h.slice(1) + ' rupiah' : 'Nol rupiah'; };
    const tgl = v => { const x = String(v || '').slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(x) ? x.split('-').reverse().join('/') : '-'; };
    const qr = await new Promise(ok => { const buat = () => { try { const q = qrcode(0, 'M'); q.addData(location.origin + '/pengajuan.html#bsz=' + encodeURIComponent(b.nomor_bsz)); q.make(); ok(q.createSvgTag({ cellSize: 2, margin: 0 })); } catch (e) { ok(''); } };
      if (window.qrcode) return buat(); const sc = document.createElement('script'); sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js'; sc.onload = buat; sc.onerror = () => ok(''); document.head.appendChild(sc); });
    const row = (l, v) => `<tr><td class="l">${l}</td><td>:</td><td>${esc(v)}</td></tr>`;
    const satu = i => `<div class="kb-bsz${b.berlaku ? '' : ' batal'}">${b.berlaku ? '' : '<div class="kb-bsz-batal">TIDAK BERLAKU</div>'}
      <div class="kb-bsz-kop"><div><b>BADAN AMIL ZAKAT NASIONAL</b><br>Kota Lubuklinggau</div><div class="kb-bsz-lbr">Lembar <b>${i + 1}</b><small>${esc(b.lembar[i])}</small></div></div>
      <div class="kb-bsz-jdl">Bukti Setoran Zakat</div>
      <table class="kb-bsz-dt">${row('Nomor', b.nomor_bsz)}${row('Periode', b.periode)}${row('Telah terima dari', b.nama)}${row('NPWZ', b.npwz)}${row('NPWP', b.npwp)}${row('Alamat', b.alamat)}${row('Telepon/Email', b.telepon + ' / ' + b.email)}</table>
      <table class="kb-bsz-rc"><thead><tr><th>Objek ZIS</th><th>Uraian</th><th>Via</th><th>Jumlah (Rp)</th></tr></thead><tbody>${b.rincian.map(x => `<tr><td>${esc(x.objek)}</td><td>${esc(x.uraian)}</td><td>${esc(x.via)}</td><td class="n">${rp(x.jumlah)}</td></tr>`).join('')}
        <tr><td colspan="3" class="n"><b>Total</b></td><td class="n"><b>${rp(b.total)}</b></td></tr></tbody></table>
      <p><b>Terbilang:</b> <i>${esc(tb(b.total))}</i></p>
      <p class="kb-bsz-doa"><i>"Semoga Allah memberikan pahala atas apa yang engkau berikan, memberkahi harta yang tersisa, dan menjadikannya pembersih bagimu."</i></p>
      <div class="kb-bsz-ttd"><div>Pengesahan Petugas Amil<br>Lubuklinggau, ${tgl(b.tanggal_terbit)}<div class="kb-bsz-qr">${qr}</div><b>BAZNAS Kota Lubuklinggau</b><small>e-BSZ sah tanpa tanda tangan basah · verifikasi lewat QR</small></div>
        <div>Penyetor/Wajib Zakat<div class="kb-bsz-ruang"></div><b>${esc(b.nama)}</b></div></div></div>`;
    isi.innerHTML = `<h3 style="margin:0 0 6px">Bukti Setor ${esc(b.nomor_bsz)}</h3>${b.berlaku ? '' : `<p class="kb-galat">Bukti ini tidak berlaku (${esc(b.alasan_tidak_berlaku)}).</p>`}
      <div id="kb-bsz-cetak">${b.lembar.map((_, i) => satu(i)).join('')}</div>
      <button type="button" class="lp-btn lp-emas" style="width:100%;margin-top:10px" onclick="window.print()">🖨 Cetak / simpan PDF</button>`;
    document.body.classList.add('kb-cetak-bsz');
  }
  // v242: tautan kecil "Masuk tim lapangan Qurban" — peringatan dulu (khusus petugas); Batal → kembali ke beranda
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-petugas-qurban]'); if (!a) return; e.preventDefault();
    let d = document.getElementById('kb-petugas');
    if (!d) {
      d = document.createElement('div'); d.id = 'kb-petugas'; d.className = 'kb-petugas'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'kb-petugas-j');
      d.innerHTML = `<div class="kb-petugas-isi"><div class="kb-petugas-ikon" aria-hidden="true">🐄</div><h3 id="kb-petugas-j">Khusus Petugas Hari Raya Qurban</h3>
        <p>Menu ini hanya untuk panitia dan petugas penyembelihan qurban BAZNAS Kota Lubuklinggau, yang bertugas pada hari Iduladha (10 Dzulhijjah) dan hari tasyrik (11–13 Dzulhijjah).</p>
        <p>Untuk mendaftar, Anda memerlukan <b>akun Google</b> dan <b>kode undangan lokasi</b> dari BAZNAS.</p>
        <p class="kb-petugas-tanya">Apakah Anda petugas dan ingin mendaftar/masuk?</p>
        <div class="kb-petugas-tombol"><button type="button" class="lp-btn" data-pq="batal">Batal</button><a class="lp-btn lp-emas" data-pq="lanjut" href="qurban-lapangan.html">Ya, lanjut</a></div></div>`;
      document.body.appendChild(d);
      d.addEventListener('click', x => { if (x.target === d || x.target.closest('[data-pq="batal"]')) { d.classList.remove('buka'); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
      document.addEventListener('keydown', x => { if (x.key === 'Escape' && d.classList.contains('buka')) { d.classList.remove('buka'); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    }
    d.classList.add('buka'); d.querySelector('[data-pq="lanjut"]').focus();
  });
  muat();
})();
