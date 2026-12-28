// Tombol "Pasang": menaruh Beberes di layar utama HP atau di laptop.
// Android dan Chrome laptop punya kotak pasang bawaan. iPhone dan browser lain tidak, jadi pemain diberi petunjuk.
interface Tawaran extends Event { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: string }> }
declare global { interface Window { tawaran?: Tawaran | null } }
const $ = (id: string) => document.getElementById(id)!;

export function siapkanPasang() {
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const terpasang = ['fullscreen', 'standalone', 'minimal-ui'].some(m => matchMedia(`(display-mode:${m})`).matches && !document.fullscreenElement) || (navigator as { standalone?: boolean }).standalone === true;
  const bingkai = window.top !== window.self, hp = matchMedia('(pointer:coarse)').matches; let selesai = terpasang || bingkai;
  const segar = () => { $('b-pasang').hidden = selesai || !(window.tawaran || hp); };
  addEventListener('beforeinstallprompt', () => setTimeout(segar)); addEventListener('appinstalled', () => { selesai = true; window.tawaran = null; $('pasang').hidden = true; segar(); });
  $('b-pasang').addEventListener('click', async () => {
    const t = window.tawaran;
    if (t) { window.tawaran = null; try { await t.prompt(); if ((await t.userChoice).outcome === 'accepted') selesai = true; } catch { /* sudah pernah ditawarkan */ } segar(); return; }
    // Browser di dalam aplikasi lain (Instagram, Threads, dan sejenisnya) tidak bisa memasang.
    const dalam = /Instagram|Barcelona|FBAN|FBAV|Line\/|TikTok|musical_ly|; wv\)/.test(ua);
    $('langkah').innerHTML = (dalam ? [`Buka <b>beberes.galangsw.ai.id</b> di ${ios ? 'Safari' : 'Chrome'}.`] : []).concat(ios
      ? ['Ketuk tombol <b>Bagikan</b> di Safari (kotak dengan panah ke atas).', 'Pilih <b>Tambah ke Layar Utama</b>.', 'Ketuk <b>Tambah</b>.']
      : ['Buka menu browser (titik tiga).', 'Pilih <b>Tambahkan ke layar utama</b> atau <b>Instal aplikasi</b>.']).map(l => `<li>${l}</li>`).join('');
    $('pasang').hidden = false; $('b-paham').focus();
  });
  $('b-paham').addEventListener('click', () => { $('pasang').hidden = true; });
  segar();
  if (!bingkai && 'serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('/sw.js').catch(() => {});
}
