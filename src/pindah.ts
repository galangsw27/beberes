// Pindah alamat: simpanan pemain di browser terikat pada alamat situs. Alamat lama mengirimnya lewat #pindah=..., dan diterima di sini.
// Isinya datang dari tautan, jadi hanya angka dan pola yang dikenal yang diambil.
const angka = (v: unknown, maks: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(maks, Math.max(0, Math.round(v))) : 0);
const daftar = (v: unknown, pola: RegExp, maks: number) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && pola.test(x)).slice(0, maks) : []);

export function terimaPindahan(kunci: string) {
  const m = /^#pindah=([\w-]+)$/.exec(location.hash); if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  try {
    if (localStorage.getItem(kunci)) return; // sudah pernah main di alamat ini, jangan ditimpa
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))), s = d.beberes;
    if (s?.v === 1) {
      const t = s.set ?? {}, n = (k: string, lo: number, hi: number, b: number) => (typeof t[k] === 'number' ? Math.max(lo, angka(t[k], hi)) : b);
      localStorage.setItem(kunci, JSON.stringify({
        v: 1, stars: angka(s.stars, 3), coins: angka(s.coins, 1e6), wallet: angka(s.wallet, 1e9), rounds: angka(s.rounds, 1e6),
        santai: s.santai ? { done: daftar(s.santai.done, /^[a-z]\d{1,3}(:\d{1,3})?$/, 400), secs: angka(s.santai.secs, 1e7) } : null,
        hints: daftar(s.hints, /^[\w-]{1,30}$/, 50), stickers: daftar(s.stickers, /^[\w ]{1,30}$/, 50),
        set: { sens: n('sens', 5, 100, 50), fov: n('fov', 60, 100, 85), sfx: n('sfx', 0, 100, 80), mus: n('mus', 0, 100, 40), text: n('text', 90, 130, 100), calm: t.calm === true, gfx: ['auto', 'rendah', 'sedang', 'tinggi'].includes(t.gfx) ? t.gfx : 'auto' },
      }));
    }
    if (/^[0-9a-f]{16}$/.test(d.id)) localStorage.setItem('pantau.id', d.id); // supaya tidak dihitung sebagai pemain baru
    const j = d.maju; if (j) localStorage.setItem('pantau.maju', JSON.stringify({ mulai: angka(j.mulai, 1), kilat: angka(j.kilat, 100), santai: angka(j.santai, 100) }));
  } catch { /* tautan rusak atau penyimpanan diblokir */ }
}
