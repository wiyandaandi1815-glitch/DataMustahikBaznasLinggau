/* RTLH — satu-satunya pintu ke server. Bila kelak pindah backend, cukup ganti berkas ini.
   RTLHApi.ambil/simpan/unggah → panggilan biasa; RTLHAntre → antrean kiriman data rumah yang tahan sinyal putus. */
(function (akar) {
  'use strict';
  const SEMENTARA = ['JARINGAN', 'SIBUK', 'GALAT'];   // layak dicoba lagi otomatis
  const uid = () => (akar.crypto && crypto.randomUUID) ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16));

  /** Antrean kiriman. gudang: {semua, ambil, taruh, hapus}; pos(aksi, data) → jawaban server; foto(k, f) → base64 JPG siap kirim. */
  function Antre(o) {
    const jeda = o.jeda || (n => Math.min(5000 * Math.pow(2, n), 300000) * (0.5 + Math.random())), kini = o.kini || Date.now, kabar = o.kabar || (() => {}); let jalan = false; const A = { sedang: null };
    class Tunda extends Error { } class Tolak extends Error { }
    const simpan = async k => { await o.gudang.taruh(k); kabar(k); };
    async function panggil(aksi, data) { const r = await o.pos(aksi, data); if (r.ok) return r; if (r.kode === 'SESI') { const e = new Tunda(r.pesan); e.sesi = true; throw e; } if (SEMENTARA.includes(r.kode)) throw new Tunda(r.pesan); const e = new Tolak(r.pesan); e.kode = r.kode; throw e; }
    async function satu(k) {
      if (k.lalu) {   // kiriman sebelumnya tidak jelas sampai/tidaknya: ulangi persis sama dulu supaya tidak ganda
        const l = k.lalu; try { const r = await panggil('simpan', l); k.id = r.id; k.versi = r.versi; if (l.kirim_id === k.kirim_id) k.disimpan = true; } catch (e) { if (!(e instanceof Tolak) || l.kirim_id === k.kirim_id) { if (e instanceof Tolak) k.lalu = null; throw e; } } k.lalu = null; await simpan(k);
      }
      if (!k.disimpan) { const d = Object.assign({}, k.isi, { kirim_id: k.kirim_id }); if (k.id) { d.id = k.id; d.versi = k.versi; } k.lalu = d; await simpan(k); let r; try { r = await panggil('simpan', d); } catch (e) { if (e instanceof Tolak) k.lalu = null; throw e; } k.lalu = null; k.disimpan = true; k.id = r.id; k.versi = r.versi; await simpan(k); }
      for (const j of Object.keys(k.foto)) { const f = k.foto[j]; if (f.terkirim) continue; await panggil('unggah_foto', { id: k.id, jenis: j, foto_id: f.uid, base64: await o.foto(k, f) }); f.terkirim = true; await simpan(k); }
      return panggil('kirim', { id: k.id });
    }
    /** Proses semua kiriman yang sudah waktunya. Aman dipanggil berkali-kali. */
    A.jalan = async function (paksa) {
      if (jalan) return; jalan = true;
      try {
        for (const a of (await o.gudang.semua()).filter(k => k.tahap === 'antre' && (paksa || (k.nanti || 0) <= kini()))) {
          const k = await o.gudang.ambil(a.kid); if (!k || k.tahap !== 'antre') continue; A.sedang = k.kid; kabar(k);
          try { const r = await satu(k); await o.gudang.hapus(k.kid); A.sedang = null; kabar(k, r); }
          catch (e) { A.sedang = null; if (e instanceof Tolak) { k.tahap = 'draf'; k.galat = e.message; k.kode = e.kode; } else { k.coba = (k.coba || 0) + 1; k.nanti = kini() + jeda(k.coba - 1); k.galat = e.message; } await simpan(k); if (e.sesi) break; }
        }
      } finally { A.sedang = null; jalan = false; }
    };
    /** Catat bahwa isian berubah setelah (mungkin) pernah dikirim. */
    A.ubah = k => { if (k.disimpan || k.lalu || k.galat) k.kirim_id = uid(); k.disimpan = false; k.tahap = 'draf'; k.galat = ''; k.coba = 0; k.nanti = 0; };
    return A;
  }
  if (typeof module !== 'undefined') { module.exports = { Antre, uid }; return; }

  const KF = akar.RTLH_KONFIG || {}, KUNCI = 'rtlh_sesi'; let sesi = null; try { sesi = JSON.parse(localStorage.getItem(KUNCI)); } catch (e) { } if (sesi && sesi.x < Date.now()) sesi = null;
  async function pos(aksi, data) {
    const c = new AbortController(), t = setTimeout(() => c.abort(), 90000);
    try { const r = await fetch(KF.API, { method: 'POST', body: JSON.stringify({ aksi: 'rtlh_' + aksi, data: data || {}, sesi: sesi && sesi.t, alat: navigator.userAgent.slice(0, 120) }), signal: c.signal, redirect: 'follow' }); return JSON.parse(await r.text()); }   // tanpa header khusus agar tidak memicu preflight
    catch (e) { return { ok: false, kode: 'JARINGAN', pesan: navigator.onLine ? 'Server belum menjawab. Coba lagi sebentar.' : 'Tidak ada sinyal.' }; } finally { clearTimeout(t); }
  }
  async function ambil(aksi, data) { let r; for (let i = 0; i < 3; i++) { r = await pos(aksi, data); if (r.ok || !SEMENTARA.includes(r.kode) || !navigator.onLine) return r; await new Promise(s => setTimeout(s, 1200 * (i + 1) * (0.6 + Math.random()))); } return r; }
  // gudang di HP (IndexedDB): draf & foto hanya milik akun yang sedang masuk
  let db = null; const buka = () => db || (db = new Promise((y, n) => { const r = indexedDB.open('rtlh', 1); r.onupgradeneeded = () => r.result.createObjectStore('kiriman', { keyPath: 'kid' }); r.onsuccess = () => y(r.result); r.onerror = () => { db = null; n(r.error); }; }));
  const tx = async (mode, f) => { const d = await buka(); return new Promise((y, n) => { const t = d.transaction('kiriman', mode), r = f(t.objectStore('kiriman')); t.oncomplete = () => y(r.result); t.onerror = t.onabort = () => n(t.error); }); };
  const gudang = { semua: async () => (await tx('readonly', s => s.getAll())).filter(k => sesi && k.email === sesi.p.email).sort((a, b) => a.dibuat - b.dibuat), ambil: kid => tx('readonly', s => s.get(kid)), taruh: k => tx('readwrite', s => s.put(k)), hapus: kid => tx('readwrite', s => s.delete(kid)) };
  akar.RTLHAntre = Antre;
  akar.RTLHApi = { uid, ambil, simpan: pos, unggah: pos, pos, gudang, siap: () => !!(KF.API && KF.CLIENT_ID), clientId: KF.CLIENT_ID, sesi: () => sesi,
    masuk: (t, p) => { sesi = { t, p, x: Date.now() + 11.5 * 36e5 }; localStorage.setItem(KUNCI, JSON.stringify(sesi)); }, profil: p => { sesi.p = p; localStorage.setItem(KUNCI, JSON.stringify(sesi)); }, keluar: () => { sesi = null; localStorage.removeItem(KUNCI); localStorage.removeItem('rtlh_mulai'); localStorage.removeItem('rtlh_tab'); } };
})(typeof window !== 'undefined' ? window : globalThis);
