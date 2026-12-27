/* v137 — Mesin hitung zakat BAZNAS Kota Lubuklinggau (satu sumber untuk kalkulator publik kabar.html & simulasi di aplikasi).
   Parameter (nisab, harga emas, tarif, jenis aktif, harga ternak) datang dari server (aksi zakat_param / daftar_publik.zakat),
   ditetapkan Wakil Ketua III di menu "Nisab & Jenis Zakat". Tidak ada angka nisab yang ditulis mati di sini. */
(function (root) {
  const rp = n => 'Rp ' + Math.round(Number(n) || 0).toLocaleString('id-ID');
  const kg = n => (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('id-ID') + ' kg';
  const gr = n => (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('id-ID') + ' gram';
  const HAUL = { id: 'haul', label: 'Harta sudah dimiliki genap 1 tahun (haul)?', tipe: 'ya', awal: 'ya' };
  // Bentuk isian per jenis. pengurang:true = hanya tampil bila jenis mengizinkan pengurang.
  const FORM = {
    penghasilan: null,   // v244: diisi PENGHASILAN di bawah (bulanan, rapel, tahunan)
    profesi: [{ id: 'periode', label: 'Periode', tipe: 'pilih', ops: ['Bulanan', 'Tahunan'] },
      { id: 'utama', label: 'Pendapatan profesi / jasa', tipe: 'rp' }, { id: 'kurang', label: 'Biaya operasional langsung', tipe: 'rp', opsional: 1, pengurang: 1 }],
    tabungan: [{ id: 'utama', label: 'Saldo tabungan / deposito / giro', tipe: 'rp' }, { id: 'kurang', label: 'Bunga bank (non-halal, tidak dihitung)', tipe: 'rp', opsional: 1, pengurang: 1 }, HAUL],
    emas: [{ id: 'gram', label: 'Emas yang disimpan (bukan perhiasan pakai wajar)', tipe: 'gram' }, { id: 'harga', label: 'Harga emas per gram', tipe: 'rp', dari: 'emas' }, HAUL],
    perak: [{ id: 'gram', label: 'Perak yang disimpan', tipe: 'gram' }, { id: 'harga', label: 'Harga perak per gram', tipe: 'rp', dari: 'perak' }, HAUL],
    perdagangan: [{ id: 'utama', label: 'Barang dagangan (nilai jual saat ini)', tipe: 'rp' }, { id: 'kas', label: 'Kas & saldo bank usaha', tipe: 'rp', opsional: 1 },
      { id: 'piutang', label: 'Piutang lancar (dapat ditagih)', tipe: 'rp', opsional: 1 }, { id: 'kurang', label: 'Utang dagang jatuh tempo', tipe: 'rp', opsional: 1, pengurang: 1 }, HAUL],
    perusahaan: [{ id: 'utama', label: 'Aset lancar perusahaan', tipe: 'rp' }, { id: 'kurang', label: 'Kewajiban jangka pendek', tipe: 'rp', opsional: 1, pengurang: 1 }, HAUL],
    saham: [{ id: 'utama', label: 'Nilai saham / reksa dana saat ini', tipe: 'rp' }, { id: 'lain', label: 'Dividen / imbal hasil diterima', tipe: 'rp', opsional: 1 }, HAUL],
    pertanian: [{ id: 'komoditas', label: 'Hasil panen', tipe: 'pilih', ops: ['Gabah', 'Beras / biji-bijian', 'Hasil kebun lain (dinilai rupiah)'] },
      { id: 'panen', label: 'Jumlah hasil panen', tipe: 'kg' }, { id: 'air', label: 'Cara pengairan', tipe: 'pilih', ops: ['Tadah hujan / alami', 'Irigasi berbiaya', 'Campuran'] },
      { id: 'harga', label: 'Harga per kg', tipe: 'rp', dari: 'tani' }],
    peternakan: [{ id: 'ternak', label: 'Jenis ternak', tipe: 'pilih', ops: ['Kambing/Domba', 'Sapi/Kerbau', 'Unta'] }, { id: 'ekor', label: 'Jumlah ternak', tipe: 'ekor' },
      { id: 'gembala', label: 'Sebagian besar tahun digembalakan / mencari makan sendiri?', tipe: 'ya', awal: 'ya' },
      { id: 'jual', label: 'Dipelihara untuk diperjualbelikan (usaha dagang/penggemukan)?', tipe: 'ya', awal: 'tidak' }, HAUL],
    tambang: [{ id: 'utama', label: 'Nilai hasil tambang bersih', tipe: 'rp' }],
    rikaz: [{ id: 'utama', label: 'Nilai harta temuan (rikaz)', tipe: 'rp' }],
    hasillaut: [{ id: 'utama', label: 'Nilai hasil laut / perikanan bersih setahun', tipe: 'rp' }, { id: 'kurang', label: 'Biaya operasional', tipe: 'rp', opsional: 1, pengurang: 1 }],
    sewa: [{ id: 'utama', label: 'Pendapatan sewa setahun', tipe: 'rp' }, { id: 'kurang', label: 'Biaya pemeliharaan / operasional', tipe: 'rp', opsional: 1, pengurang: 1 }]
  };
  // v244 — Zakat penghasilan (SK ZIS ASN): bulanan, rapel, tahunan. Semua rupiah bilangan bulat, dibulatkan ke bawah. Dasar bruto (tanpa pengurang).
  const PENGHASILAN = [
    { id: 'periode', label: 'Cara hitung', tipe: 'pilih', ops: ['Bulanan', 'Rapel', 'Tahunan'] },
    { id: 'utama', label: 'Gaji & tunjangan tetap bulan ini (bruto)', tipe: 'rp', mode: 'Bulanan' },
    { id: 'tpp', label: 'TPP untuk bulan ini', tipe: 'rp', opsional: 1, mode: 'Bulanan' },
    { id: 'lain', label: 'THR / gaji ke-13 / bonus yang diterima bulan ini', tipe: 'rp', opsional: 1, mode: 'Bulanan' },
    { id: 'r_gaji', label: 'Gaji & tunjangan tetap per bulan (bruto)', tipe: 'rp', mode: 'Rapel' },
    { id: 'r_total', label: 'Total rapel yang diterima (TPP / tunjangan)', tipe: 'rp', mode: 'Rapel' },
    { id: 'r_bulan', label: 'Rapel untuk berapa bulan?', tipe: 'bulan', mode: 'Rapel' },
    { id: 'r_sudah', label: 'Zakat yang sudah dibayar per bulan pada bulan-bulan itu', tipe: 'rp', opsional: 1, mode: 'Rapel' },
    { id: 't_rutin', label: 'Total gaji, tunjangan & TPP setahun (bruto)', tipe: 'rp', mode: 'Tahunan' },
    { id: 't_lain', label: 'Total THR, gaji ke-13 & bonus setahun', tipe: 'rp', opsional: 1, mode: 'Tahunan' },
    { id: 't_sudah', label: 'Zakat penghasilan yang sudah dibayar tahun ini', tipe: 'rp', opsional: 1, mode: 'Tahunan' }
  ];
  FORM.penghasilan = PENGHASILAN;
  const BANTU_PERIODE = { Bulanan: 'Untuk gaji dan TPP yang diterima setiap bulan.', Rapel: 'Untuk TPP atau tunjangan beberapa bulan yang cair sekaligus. Bila nilainya berbeda tiap bulan, konsultasikan dengan petugas.',
    Tahunan: 'Untuk memeriksa nisab setahun, termasuk THR dan gaji ke-13.' };
  function hitungPenghasilan(N, tarif, v, ang, rp) {
    const R = [], H = { status: 'belum', zakat: 0, rincian: R, natura: [] };
    const i = x => Math.floor(ang(x)), bps = Math.round(Number(tarif) * 100);        // 2,5% = 250
    const kadar = (dasar, bagi) => Math.floor(dasar * bps / (10000 * (bagi || 1)));   // selalu ke bawah
    const NB = Number(N.penghasilan_bulan) || 0, NT = Number(N.penghasilan_tahun) || 0;
    const mode = ['Rapel', 'Tahunan'].includes(v.periode) ? v.periode : 'Bulanan';
    const nisab = mode === 'Tahunan' ? NT : NB, teks = rp(nisab) + (mode === 'Tahunan' ? ' per tahun' : ' per bulan');
    H.mode = mode; H.nisab = nisab; H.nisab_teks = teks;
    const akhir = (status, pesan, catatan) => { H.status = status; H.pesan = pesan; if (catatan) H.catatan = catatan; return H; };
    const tutup = () => { R.push(['Nisab', teks]); R.push(['Kadar', String(tarif).replace('.', ',') + '%']); };
    const BELUM = 'Belum mencapai nisab, sehingga tidak wajib zakat penghasilan. Anda tetap dapat berinfak/bersedekah secara sukarela.';
    if (!(nisab > 0)) return akhir('nisab_kosong', 'Nisab belum ditetapkan BAZNAS Kota Lubuklinggau. Silakan konsultasi dengan petugas.');
    if (mode === 'Bulanan') {
      const rutin = i(v.utama) + i(v.tpp), thr = i(v.lain); H.satuan = 'bulan ini';
      if (!rutin && !thr) return akhir('kosong', 'Isi penghasilan untuk menghitung.');
      R.push(['Penghasilan rutin sebulan', rp(rutin)]); if (thr) R.push(['THR / gaji ke-13 / bonus', rp(thr)]); tutup();
      if (rutin < NB) return akhir('belum', BELUM, thr ? 'THR, gaji ke-13, dan bonus tidak ditambahkan ke gaji bulanan. Pada akhir tahun, pakai pilihan "Tahunan" untuk memeriksa nisab setahun.' : '');
      const a = kadar(rutin), b = kadar(thr); H.zakat = a + b;
      R.push(['Zakat penghasilan rutin', rp(a)]); if (thr) R.push(['Zakat THR / gaji ke-13 / bonus', rp(b)]);
      return akhir('wajib', 'Penghasilan rutin sudah mencapai nisab. Zakat bulan ini ' + rp(H.zakat) + '.');
    }
    if (mode === 'Rapel') {
      const g = i(v.r_gaji), t = i(v.r_total), n = i(v.r_bulan), s = i(v.r_sudah);
      if (!g || !t || !n) return akhir('kosong', 'Isi gaji per bulan, total rapel, dan jumlah bulannya.');
      if (n > 12) return akhir('kosong', 'Jumlah bulan rapel paling banyak 12. Untuk lebih dari 12 bulan, hitung per tahun.');
      const total = g * n + t; H.satuan = 'untuk rapel ' + n + ' bulan';
      R.push(['Rapel per bulan', rp(Math.floor(t / n))]); R.push(['Penghasilan per bulan hak', rp(Math.floor(total / n))]); tutup();
      if (total < NB * n) return akhir('belum', BELUM, 'Rapel dibagi ke bulan haknya, bukan dihitung sebagai penghasilan satu bulan.');
      const z = kadar(total, n), k = Math.max(0, z - s); H.zakat = k * n;
      R.push(['Zakat per bulan', rp(z)]); if (s) R.push(['Sudah dibayar per bulan', rp(s)]); R.push(['Kekurangan', rp(k) + ' x ' + n + ' bulan']);
      if (!H.zakat) return akhir('lunas', 'Zakat untuk bulan-bulan rapel sudah terpenuhi.');
      return akhir('wajib', 'Penghasilan per bulan hak sudah mencapai nisab. Zakat yang ditunaikan saat rapel diterima ' + rp(H.zakat) + '.', s ? '' : 'Bila gaji bulan-bulan itu sudah dizakati, isi zakat yang sudah dibayar agar tidak dobel.');
    }
    const r = i(v.t_rutin == null ? v.utama : v.t_rutin), l = i(v.t_lain == null ? v.lain : v.t_lain), s = i(v.t_sudah), tot = r + l; H.satuan = 'tahun ini';
    if (!tot) return akhir('kosong', 'Isi penghasilan setahun untuk menghitung.');
    R.push(['Penghasilan rutin setahun', rp(r)]); if (l) R.push(['THR, gaji ke-13 & bonus', rp(l)]); R.push(['Jumlah setahun', rp(tot)]); tutup();
    if (tot < NT) return akhir('belum', BELUM);
    const z = kadar(tot); H.zakat = Math.max(0, z - s); R.push(['Zakat setahun', rp(z)]); if (s) R.push(['Sudah dibayar', rp(s)]);
    if (!H.zakat) return akhir('lunas', 'Zakat penghasilan tahun ini sudah terpenuhi.');
    return akhir('wajib', 'Penghasilan setahun sudah mencapai nisab. Zakat yang ditunaikan ' + rp(H.zakat) + ', boleh sekaligus atau bertahap.');
  }
  const HEWAN_LABEL = { Kambing: 'kambing (umur 2 tahun) atau domba (umur 1 tahun)', "Tabi'": "tabi'/tabi'ah (sapi umur 1 tahun)", Musinnah: 'musinnah (sapi betina umur 2 tahun)',
    'Bintu makhadh': 'bintu makhadh (unta betina umur 1 tahun)', 'Bintu labun': 'bintu labun (unta betina umur 2 tahun)', Hiqqah: 'hiqqah (unta betina umur 3 tahun)', "Jadza'ah": "jadza'ah (unta betina umur 4 tahun)" };
  // kombinasi a×A + b×B ≤ n yang paling mendekati n; seri → lebih banyak B (hewan yang lebih tua)
  function kombinasi(n, A, B) { let t = null; for (let b = 0; b * B <= n; b++) { const a = Math.floor((n - b * B) / A), s = a * A + b * B; if (!t || s > t.s || (s === t.s && b > t.b)) t = { a, b, s }; } return t; }
  /** Kadar zakat ternak (natura). j: 'Kambing/Domba' | 'Sapi/Kerbau' | 'Unta'. Hasil [{hewan, jumlah}] — kosong bila belum nisab. */
  function ternak(j, n) {
    n = Math.floor(Number(n) || 0); const L = [], tb = (h, x) => { if (x > 0) L.push({ hewan: h, jumlah: x }); };
    if (/kambing|domba/i.test(j)) { if (n < 40) return L; tb('Kambing', n <= 120 ? 1 : n <= 200 ? 2 : n <= 300 ? 3 : Math.floor(n / 100)); return L; }   // >300: tiap 100 ekor 1 (HR. Bukhari, hadis Anas)
    if (/sapi|kerbau/i.test(j)) { if (n < 30) return L; const k = kombinasi(n, 30, 40); tb("Tabi'", k.a); tb('Musinnah', k.b); return L; }
    if (/unta/i.test(j)) {
      if (n < 5) return L; if (n < 25) { tb('Kambing', Math.floor(n / 5)); return L; }
      if (n <= 35) tb('Bintu makhadh', 1); else if (n <= 45) tb('Bintu labun', 1); else if (n <= 60) tb('Hiqqah', 1); else if (n <= 75) tb("Jadza'ah", 1);
      else if (n <= 90) tb('Bintu labun', 2); else if (n <= 120) tb('Hiqqah', 2); else { const k = kombinasi(n, 40, 50); tb('Bintu labun', k.a); tb('Hiqqah', k.b); }
      return L;
    }
    return L;
  }
  const NISAB_TERNAK = { 'Kambing/Domba': 40, 'Sapi/Kerbau': 30, Unta: 5 };
  function hargaHewan(P, h) { const T = (P && P.ternak) || [], c = x => T.find(t => t.hewan === x && Number(t.harga) > 0); const r = c(h) || (h === 'Kambing' ? c('Domba') : null); return r ? Number(r.harga) : 0; }
  // v220: "84.9" / "84,9" = 84,9 (desimal); "1.000" = seribu (titik ribuan). Dulu "84.9" terbaca 849.
  const ang = v => { const s = String(v == null ? '' : v).replace(/[^\d.,]/g, ''); if (!s.includes(',') && /^\d+\.\d{1,2}$/.test(s)) return Math.max(0, Number(s)) || 0; return Math.max(0, Number(s.replace(/\./g, '').replace(',', '.')) || 0); };
  function jenisDari(P, kode) { return ((P && P.jenis) || []).find(j => j.kode === kode) || { kode, nama: kode, tarif: 2.5, haul: false, pengurang: false }; }
  function bawaan(P, kode, f) {   // nilai awal isian (harga dari penetapan)
    if (f.dari === 'emas') return P && P.emas ? P.emas.harga : '';
    if (f.dari === 'perak') return P && P.perak ? P.perak.harga : '';
    if (f.dari === 'tani') return P && P.tani ? P.tani.harga_gabah : '';
    if (f.tipe === 'pilih') return f.ops[0]; if (f.tipe === 'ya') return f.awal || 'ya'; return '';
  }
  /** Isian yang tampil untuk jenis ini (mengikuti izin pengurang & pilihan ternak yang aktif). */
  function isian(P, kode, v) {
    const J = jenisDari(P, kode); let F = (FORM[kode] || []).filter(f => !f.pengurang || J.pengurang);
    if (kode === 'penghasilan') { const m = ['Rapel', 'Tahunan'].includes(v && v.periode) ? v.periode : 'Bulanan'; F = F.filter(f => !f.mode || f.mode === m); }   // v244: isian sesuai cara hitung
    if (kode === 'peternakan') { const unta = ((P && P.ternak) || []).some(t => /unta/i.test(t.jenis)); return F.map(f => f.id === 'ternak' && !unta ? Object.assign({}, f, { ops: f.ops.filter(o => o !== 'Unta') }) : f); }
    return F;
  }
  /** Hitung. v: {idIsian: nilai}. Hasil {status:'wajib'|'belum'|'tidak'|'alih', zakat, nisab_teks, rincian:[[k,v]], pesan, natura:[], alih} */
  function hitung(P, kode, v) {
    v = v || {}; const J = jenisDari(P, kode), N = (P && P.nisab) || {}, tarif = Number(J.tarif) || 0, R = [], H = { status: 'belum', zakat: 0, rincian: R, natura: [] };
    const haulBelum = J.haul && v.haul === 'tidak';
    const per = v.periode === 'Tahunan' ? 'tahun' : 'bulan';
    const selesai = (dasar, nisab, nisabTeks, tarifPakai, tanpaNisab) => {
      H.nisab = nisab; H.nisab_teks = nisabTeks; R.push(['Nisab', nisabTeks]);
      if (dasar <= 0) { H.status = 'kosong'; H.pesan = 'Isi nilai harta untuk menghitung.'; return H; }
      // v220: nisab 0/kosong (harga belum ditetapkan) TIDAK boleh dianggap "wajib" — kecuali jenis tanpa nisab (rikaz)
      if (!tanpaNisab && !(nisab > 0)) { H.status = 'nisab_kosong'; H.nisab_teks = 'belum ditetapkan'; R[R.length - 1] = ['Nisab', 'belum ditetapkan']; H.pesan = 'Nisab belum dapat dihitung karena harga acuan belum ditetapkan BAZNAS Kota Lubuklinggau. Silakan konsultasi dengan petugas.'; return H; }
      if (dasar < nisab) { H.status = 'belum'; H.pesan = 'Belum mencapai nisab. Anda tetap dapat berinfak/bersedekah berapa pun.'; return H; }
      if (haulBelum) { H.status = 'belum'; H.pesan = 'Sudah mencapai nisab tetapi belum genap 1 tahun (haul). Zakat ditunaikan saat haul tiba.'; return H; }
      H.status = 'wajib'; H.zakat = Math.round(dasar * tarifPakai / 100); if (tarifPakai) R.push(['Kadar', String(tarifPakai).replace('.', ',') + '%']);
      H.pesan = 'Sudah mencapai nisab' + (J.haul ? ' dan haul' : '') + '. Zakat yang ditunaikan ' + rp(H.zakat) + (kode === 'penghasilan' || kode === 'profesi' ? ' per ' + per : '') + '.';
      return H;
    };
    if (kode === 'penghasilan') return hitungPenghasilan(N, tarif, v, ang, rp);   // v244
    if (kode === 'profesi') {
      const bruto = ang(v.utama) + ang(v.lain), kur = J.pengurang ? ang(v.kurang) : 0, d = Math.max(0, bruto - kur);
      R.push(['Penghasilan ' + (per === 'tahun' ? 'setahun' : 'sebulan'), rp(bruto)]); if (kur) R.push(['Dikurangi', rp(kur)]); R.push(['Dasar zakat', rp(d)]);
      const ns = per === 'tahun' ? N.penghasilan_tahun : N.penghasilan_bulan; return selesai(d, ns, rp(ns) + ' per ' + per, tarif);
    }
    if (kode === 'emas' || kode === 'perak') {
      const g = ang(v.gram), h = ang(v.harga), ng = kode === 'emas' ? (P.emas || {}).gram || 85 : (P.perak || {}).gram || 595;
      R.push(['Berat', gr(g)]); R.push(['Nilai', rp(g * h)]); const o = selesai(g, ng, gr(ng), 0);
      if (o.status === 'wajib') { o.zakat = Math.round(g * h * tarif / 100); o.zakat_gram = g * tarif / 100; R.push(['Kadar', String(tarif).replace('.', ',') + '% (' + gr(g * tarif / 100) + ')']);
        o.pesan = 'Sudah mencapai nisab ' + gr(ng) + ' dan haul. Zakat ' + (h ? rp(o.zakat) + ' atau ' : '') + (kode === 'emas' ? 'emas ' : 'perak ') + gr(o.zakat_gram) + '.' + (h ? '' : ' Isi harga per gram untuk nilai rupiahnya.'); }   // v220: harga kosong → tampil gram, bukan Rp0
      return o;
    }
    if (kode === 'pertanian') {
      const T = P.tani || {}, kom = v.komoditas || 'Gabah', p = ang(v.panen), h = ang(v.harga);
      const t = /irigasi/i.test(v.air || '') ? T.irigasi || 5 : /campur/i.test(v.air || '') ? T.campuran || 7.5 : T.tadah || 10;
      const nk = /gabah/i.test(kom) ? T.gabah_kg || 653 : T.beras_kg || 524;
      R.push(['Hasil panen', kg(p)]); if (h) R.push(['Nilai panen', rp(p * h)]);
      let o;
      if (/kebun lain/i.test(kom)) { const nr = nk * (T.harga_beras || 0); o = selesai(p * h, nr, kg(nk) + ' beras ≈ ' + rp(nr), t); }
      else { o = selesai(p, nk, kg(nk) + ' ' + (/gabah/i.test(kom) ? 'gabah' : 'beras/biji-bijian'), 0); if (o.status === 'wajib') { o.zakat_kg = p * t / 100; o.zakat = Math.round(o.zakat_kg * h); o.harga_kosong = !h; R.push(['Kadar', String(t).replace('.', ',') + '% (' + kg(o.zakat_kg) + ')']); o.pesan = 'Sudah mencapai nisab. Zakat ' + kg(o.zakat_kg) + (h ? ' ≈ ' + rp(o.zakat) : '') + ', ditunaikan setiap panen.'; } }
      if (o.status === 'belum') o.pesan = 'Belum mencapai nisab panen. Anda tetap dapat bersedekah dari hasil panen.';
      return o;
    }
    if (kode === 'peternakan') {
      const j = v.ternak || 'Kambing/Domba', n = Math.floor(ang(v.ekor)), ns = NISAB_TERNAK[j] || 0;
      R.push(['Jumlah', n + ' ekor']); H.nisab_teks = ns + ' ekor'; R.push(['Nisab', H.nisab_teks]);
      if (!n) { H.status = 'kosong'; H.pesan = 'Isi jumlah ternak.'; return H; }
      if (v.jual === 'ya') { H.status = 'alih'; H.alih = 'perdagangan'; H.pesan = 'Ternak yang dipelihara untuk diperjualbelikan dizakati sebagai zakat perdagangan (2,5% dari nilai ternak + kas − utang jatuh tempo).'; return H; }
      if (v.gembala === 'tidak') { H.status = 'tidak'; H.pesan = 'Menurut jumhur ulama, ternak yang sebagian besar tahun diberi pakan (tidak digembalakan) tidak terkena zakat ternak. Hasil penjualannya masuk zakat penghasilan/perdagangan.'; return H; }
      if (n < ns) { H.status = 'belum'; H.pesan = 'Belum mencapai nisab ' + ns + ' ekor.'; return H; }
      if (haulBelum) { H.status = 'belum'; H.pesan = 'Sudah mencapai nisab tetapi belum genap 1 tahun (haul).'; return H; }
      H.natura = ternak(j, n); let nilai = 0, lengkap = true;
      H.natura.forEach(x => { const hg = hargaHewan(P, x.hewan); if (!hg) lengkap = false; nilai += hg * x.jumlah; R.push(['Dikeluarkan', x.jumlah + ' ekor ' + (HEWAN_LABEL[x.hewan] || x.hewan) + (hg ? ' × ' + rp(hg) : '')]); });
      H.status = 'wajib'; H.zakat = lengkap ? nilai : 0; H.harga_lengkap = lengkap;
      H.pesan = 'Wajib zakat ' + H.natura.map(x => x.jumlah + ' ekor ' + (HEWAN_LABEL[x.hewan] || x.hewan)).join(' dan ') + (lengkap ? ' ≈ ' + rp(nilai) + '.' : '. Nilai rupiah menunggu harga standar ternak dari BAZNAS.');
      return H;
    }
    if (kode === 'rikaz') { const d = ang(v.utama); R.push(['Nilai temuan', rp(d)]); const o = selesai(d, 0, 'tanpa nisab', tarif || 20, true); if (o.status === 'wajib') o.pesan = 'Zakat rikaz ' + String(tarif || 20).replace('.', ',') + '% = ' + rp(o.zakat) + ', ditunaikan saat ditemukan.'; return o; }
    // harta maal berbasis rupiah
    let d = ang(v.utama) + ang(v.lain) + ang(v.kas) + ang(v.piutang), kur = J.pengurang ? ang(v.kurang) : 0;
    R.push(['Jumlah harta', rp(d)]); if (kur) R.push(['Dikurangi', rp(kur)]); d = Math.max(0, d - kur); R.push(['Dasar zakat', rp(d)]);
    return selesai(d, N.maal_tahun, rp(N.maal_tahun) + ' per tahun', tarif);
  }
  // v220: kelompok kartu Zakat Mal & tampilan hasil bersama (kabar.html & simulasi admin)
  const KELOMPOK = [['Simpanan', ['tabungan', 'emas', 'perak']], ['Usaha & Investasi', ['perdagangan', 'perusahaan', 'saham', 'sewa']],
    ['Hasil Alam & Ternak', ['pertanian', 'peternakan', 'hasillaut', 'tambang']], ['Harta Temuan', ['rikaz']]];
  const KONSULTASI = ['tambang', 'rikaz', 'pertanian', 'peternakan'];
  /** Kelompokkan jenis dari server; jenis tanpa kelompok masuk "Lainnya" (tidak hilang). */
  function kelompok(jenis) {
    const dikenal = [].concat(...KELOMPOK.map(g => g[1]));
    const L = KELOMPOK.map(g => [g[0], jenis.filter(j => g[1].includes(j.kode)).sort((a, b) => g[1].indexOf(a.kode) - g[1].indexOf(b.kode))]);
    L.push(['Lainnya', jenis.filter(j => !dikenal.includes(j.kode))]); return L.filter(g => g[1].length);
  }
  const JUDUL = { wajib: 'Zakat yang ditunaikan', belum: 'Belum mencapai nisab', tidak: 'Tidak terkena zakat ternak', alih: 'Dihitung sebagai zakat perdagangan', kosong: 'Isi data untuk menghitung', nisab_kosong: 'Nisab belum ditetapkan', lunas: 'Zakat sudah terpenuhi' };
  /** Angka utama hasil: rupiah bila ada, selain itu gram/kg/ekor — kewajiban yang ada tidak pernah tampil "Rp0". */
  function angka(h) {
    if (h.status === 'wajib') {
      if (h.zakat) return rp(h.zakat);
      if (h.natura && h.natura.length) return h.natura.map(x => x.jumlah + ' ekor ' + x.hewan).join(' + ');
      if (h.zakat_gram) return gr(h.zakat_gram); if (h.zakat_kg) return kg(h.zakat_kg); return rp(0);
    }
    return h.status === 'belum' ? 'Infak semampunya' : h.status === 'kosong' || h.status === 'lunas' ? 'Rp 0' : '—';
  }
  const api = { PENGHASILAN, BANTU_PERIODE, hitungPenghasilan, KELOMPOK, KONSULTASI, kelompok, JUDUL, angka, FORM, ternak, hitung, isian, bawaan, hargaHewan, rp, kg, gr, ang, HEWAN_LABEL, NISAB_TERNAK };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ZK = api;
})(typeof window !== 'undefined' ? window : this);
