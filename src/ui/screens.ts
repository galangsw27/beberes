import perpustakaan from '../assets/maps/perpustakaan.webp?inline';
import kantor from '../assets/maps/kantor.webp?inline';
import supermarket from '../assets/maps/supermarket.webp?inline';
import squishy from '../assets/maps/toko-squishy.webp?inline';
import { ICON, stars } from './icons';
import { TOOLS, TOOL_NAME } from '../sim/game';

const NANTI = [['Perpustakaan', 'Sebelum jam buka', perpustakaan], ['Kantor', 'Sebelum bos datang', kantor], ['Supermarket', 'Sebelum toko buka', supermarket], ['Toko Squishy', 'Sebelum pembeli datang', squishy]];
const slider = (id: string, label: string, min: number, max: number) => `<div class="atur"><label for="${id}">${label}</label><input id="${id}" type="range" min="${min}" max="${max}"><output id="${id}-o"></output></div>`;
export const HTML = `
<section id="judul" class="layar"><div class="panel">
  <div><div class="logo"><h1>BEBERES</h1>${ICON.sikat}</div><p class="kapur">Tiga menit lagi.<br>Tempatnya masih<br>kapal pecah.</p></div>
  <div class="aksi"><button class="b utama" data-go="peta">Mulai beberes</button><div class="dua"><button class="b garis" data-go="atur">Pengaturan</button><button class="b garis" id="b-pasang" hidden>Pasang</button></div><div class="skor" id="skor"></div></div>
</div></section>
<div id="pasang" role="dialog" aria-modal="true" aria-labelledby="pasang-j" hidden><div class="kartu"><h2 id="pasang-j">Pasang Beberes di layar utama</h2><ol id="langkah"></ol><button class="b utama" id="b-paham">Mengerti</button></div></div>
<section id="peta" class="layar menu"><header><h1>Mau beberes di mana?</h1><button class="link" data-go="judul">Kembali ke judul</button></header>
  <div class="peta"><article class="kartu utamap"><img id="foto-kelas" alt="Kelas 7B berantakan"><div class="isi"><div class="baris"><h2>Kelas 7B</h2><span id="bintang-kelas"></span></div><p>Debu, kertas, coretan, dan kursi miring. Bereskan sebelum bel masuk.</p><button class="b utama" data-go="mode">Main di sini</button></div></article>
  ${NANTI.map(([n, t, src]) => `<article class="nanti" aria-disabled="true"><img src="${src}" alt=""><span class="tanda">${ICON.kunci}Segera hadir</span><div class="cap"><h2>${n}</h2><p>${t}</p></div></article>`).join('')}</div></section>
<section id="mode" class="layar menu"><header><h1>Kelas 7B</h1><button class="link" data-go="peta">Ganti peta</button></header><div class="modes">
  <article class="kartu mode"><img id="foto-kilat" alt=""><div class="isi"><h2>Mode Kilat</h2><p>Bereskan semuanya sebelum bel masuk.</p><ul><li><span>Waktu</span><strong>3 menit</strong></li><li><span>Kotoran</span><strong>51</strong></li><li><span>Kejutan</span><strong>Kipas angin</strong></li></ul><button class="b utama" data-go="kilat">Main Mode Kilat</button></div></article>
  <article class="kartu mode"><img id="foto-santai" alt=""><div class="isi"><h2>Mode Santai</h2><p>Tanpa bel dan tanpa bintang. Lanjut kapan saja.</p><ul><li><span>Waktu</span><strong>Bebas</strong></li><li><span>Barang</span><strong>120</strong></li><li><span>Kemajuan</span><strong id="maju">0/120</strong></li></ul><button class="b" data-go="santai" id="btn-santai">Main Mode Santai</button></div></article></div></section>
<div id="hud">
  <div id="bersih" class="kartu"><div class="baris"><span>Kebersihan</span><span class="num" id="pct">0%</span></div><div class="bar"><i id="pbar"></i></div></div>
  <div id="kata" class="kartu" role="status">${ICON.toa}<div><small>Bu Endang</small><span id="katat"></span></div></div>
  <div id="atas"><div id="waktu"><span id="ikon-waktu">${ICON.bel}</span><span class="num" id="jam">3:00</span></div><div id="combo" hidden><span></span><i></i></div></div>
  <div id="petunjuk"></div><div id="peringatan" hidden>Kipas mau menyala! Matikan saklarnya</div>
  <div id="titik"></div><div id="aksi" hidden><b></b><span></span></div>
  <div id="alat">${TOOLS.map((t, i) => `<button data-tool="${t}" aria-label="${TOOL_NAME[t]}">${ICON[t]}<span>${TOOL_NAME[t]}</span><kbd>${i + 1}</kbd>${t === 'kantong' ? '<em id="isi-kantong">0/10</em>' : ''}</button>`).join('')}</div>
  <button id="tumpuk" class="kartu" aria-label="Taruh semua ke lantai"><div id="lapis">${'<i></i>'.repeat(5)}</div><div><span>Tumpukan</span><div class="num" id="tn">0/5</div></div></button>
  <div id="stik"><i></i></div><button id="tombol">Sapu</button><button id="jedab" aria-label="Jeda">${ICON.jeda}</button><div id="klik" hidden>Klik untuk lanjut</div>
</div>
<section id="jeda" class="layar"><div class="kartu"><div class="kiri"><h1 id="jeda-j">Istirahat</h1><button class="b utama" data-go="lanjut" id="b-lanjut">Lanjut</button><button class="b" data-go="ulang" id="b-ulang">Ulangi ronde</button><button class="b" data-go="keluar" id="b-keluar">Keluar</button><p id="tentang">Jalan WASD, lari Shift, alat 1 sampai 4, taruh tumpukan Q, jeda Esc.</p></div>
  <div class="kanan"><h2>Pengaturan</h2>${slider('sens', 'Kecepatan lihat', 5, 100)}${slider('fov', 'Sudut pandang', 60, 100)}${slider('sfx', 'Suara', 0, 100)}${slider('mus', 'Musik', 0, 100)}${slider('text', 'Ukuran teks', 90, 130)}
  <div class="atur"><span>Grafis</span><div class="pilih" id="gfx">${['auto', 'rendah', 'sedang', 'tinggi'].map(v => `<button data-gfx="${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div></div>
  <label class="cek"><input type="checkbox" id="calm">Matikan goyangan kamera</label></div></div></section>
<section id="nilai" class="layar"><div class="foto"><img id="f-sesudah" alt="Kelas sesudah dibereskan"><img id="f-sebelum" alt="Kelas sebelum dibereskan"><div id="garis"><div>${ICON.geser}</div></div><span style="left:24px;background:#1B2F5E;color:#F4F6F3">Sebelum</span><span style="right:24px;background:#F4F6F3">Sesudah</span><input id="geser" type="range" min="0" max="100" value="50" aria-label="Geser untuk membandingkan sebelum dan sesudah"></div>
  <div class="hasil"><div id="n-bintang"></div><h1 id="persen"></h1><p id="ucap"></p><div id="n-stiker"></div><div class="rinci" id="rinci"></div><div class="bawah"><button class="b utama" data-go="ulang">Ulangi</button><div><button class="b" data-go="bagi" id="b-bagi">Bagikan</button><button class="b" data-go="peta">Ganti peta</button></div></div></div></section>`;
export { stars, ICON };
