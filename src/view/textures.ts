// Semua tekstur dibuat di kode: tidak ada gambar dari luar.
import * as THREE from 'three';
import { BOARD_H, BOARD_W, seeded } from '../sim/game';
import { BOOKS_PER_ROW, SCRIBBLES, SHELF } from '../sim/kelas7b';

export const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: false })!] as const; };
export function tex(c: HTMLCanvasElement, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

/** noise halus yang bisa diulang, 2 kanal: R kasar, G halus */
export function noiseTexture(n = 256) {
  const layer = (cells: number, seed: number) => { const r = seeded(seed), g = Array.from({ length: cells * cells }, r); return (x: number, y: number) => { const u = (x / n) * cells, v = (y / n) * cells, i = Math.floor(u), j = Math.floor(v), f = u - i, h = v - j, s = f * f * (3 - 2 * f), t = h * h * (3 - 2 * h), q = (a: number, b: number) => g[((b + cells) % cells) * cells + ((a + cells) % cells)]; return (q(i, j) * (1 - s) + q(i + 1, j) * s) * (1 - t) + (q(i, j + 1) * (1 - s) + q(i + 1, j + 1) * s) * t; }; };
  const A = [4, 8, 16, 32, 64].map((c, i) => layer(c, 11 + i)), B = [32, 64, 128].map((c, i) => layer(c, 31 + i)), d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let a = 0, w = 0; A.forEach((f, i) => { const k = 0.6 ** i; a += f(x, y) * k; w += k; }); let b = 0; B.forEach(f => (b += f(x, y) / 3));
    const i = (y * n + x) * 4; d[i] = (a / w) * 255; d[i + 1] = b * 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
/** serat kayu abu-abu hangat; warna akhirnya datang dari warna verteks */
export function woodTexture() {
  const W = 1024, H = 512, [c, g] = canvas(W, H), r = seeded(5), im = g.createImageData(W, H);
  const rows = 96, base = Array.from({ length: rows }, r), fine = Array.from({ length: H }, r), wx = Array.from({ length: 9 }, r), wy = Array.from({ length: 9 }, r);
  const sm = (a: number[], v: number) => { const n = a.length, i = Math.floor(v), f = v - i, s = f * f * (3 - 2 * f); return a[((i % n) + n) % n] * (1 - s) + a[(((i + 1) % n) + n) % n] * s; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, bend = 9 * Math.sin((u + wx[0]) * 6.283) + 5 * Math.sin((u * 2 + wx[1]) * 6.283 + y * 0.012), v = y + bend;
    let a = 0.6 * sm(base, (v / H) * rows * 0.35) + 0.34 * sm(base, (v / H) * rows + 7) + 0.06 * fine[((Math.floor(v) % H) + H) % H];
    a += 0.06 * Math.sin(u * 6.283 * 2 + wy[2] * 6 + y * 0.05); a = Math.min(1, Math.max(0, (a - 0.25) / 0.5));
    const i = (y * W + x) * 4; im.data[i] = 178 + 77 * a; im.data[i + 1] = 166 + 89 * a; im.data[i + 2] = 152 + 103 * a; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function boardArt() {
  const S = 560, W = Math.round(3.6 * S), H = Math.round(1.25 * S), [c, g] = canvas(W, H);
  const X = (m: number) => m * S, Y = (m: number) => H - m * S; g.lineCap = g.lineJoin = 'round';
  const chalk = (col: string, w = 8) => { g.strokeStyle = g.fillStyle = col; g.lineWidth = w; };
  const write = (t: string, x: number, y: number, size: number, rot: number) => { g.save(); g.translate(X(x), Y(y)); g.rotate(rot); g.font = `${size * S}px Schoolbell`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore(); };
  chalk('#f5d56b'); write('7B PALING KECE', 1.18, 0.98, 0.215, 0.05);
  chalk('#f2a0a8'); write('Dodi pernah di sini', 2.72, 0.27, 0.165, -0.07);
  chalk('#f2f2ea', 9); g.beginPath(); g.arc(X(2.9), Y(0.86), 0.24 * S, 0, 7); g.stroke(); g.beginPath(); g.arc(X(2.9), Y(0.86), 0.14 * S, 0.35, 2.8); g.stroke();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(2.9 + s * 0.08), Y(0.97)); g.lineTo(X(2.9 + s * 0.08), Y(0.91)); g.lineWidth = 13; g.stroke(); }
  g.lineWidth = 8; const gx = 0.65, gy = 0.37;
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(X(gx + k * 0.09), Y(gy - 0.26)); g.lineTo(X(gx + k * 0.085), Y(gy + 0.26)); g.moveTo(X(gx - 0.27), Y(gy + k * 0.085)); g.lineTo(X(gx + 0.27), Y(gy + k * 0.09)); g.stroke(); }
  for (const [t, i, j] of [['X', 0, 0], ['O', 1, 1], ['X', -1, 1], ['O', -1, -1], ['X', 1, -1]] as const) { chalk(t === 'X' ? '#f2a0a8' : '#f2f2ea'); write(t, gx + i * 0.175, gy + j * 0.175, 0.16, 0); }
  // tekstur kapur
  const r = seeded(3); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 26000; i++) { g.globalAlpha = r() * 0.7; g.fillRect(r() * W, r() * H, 1.6, 1.6); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  // tinta untuk aturan main: petak mana yang benar-benar tercoret
  const [s, q] = canvas(BOARD_W, BOARD_H); q.drawImage(c, 0, 0, BOARD_W, BOARD_H); const d = q.getImageData(0, 0, BOARD_W, BOARD_H).data, ink = new Uint8Array(BOARD_W * BOARD_H);
  for (let y = 0; y < BOARD_H; y++) for (let x = 0; x < BOARD_W; x++) if (d[((BOARD_H - 1 - y) * BOARD_W + x) * 4 + 3] > 40) ink[y * BOARD_W + x] = 1;
  void s; void SCRIBBLES;
  const [e, h] = canvas(1008, 350); h.fillStyle = '#f2f2ea'; h.font = '58px Schoolbell'; h.textAlign = 'center'; h.textBaseline = 'middle'; h.fillText('Terima kasih, piket hari ini!', 504, 175);
  return { art: tex(c), ink, thanks: tex(e) };
}

export function labelAtlas() { // 60 label buku, 6 x 10
  const [c, g] = canvas(1024, 1024); g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#1b2f5e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 58px "Atkinson Hyperlegible"';
  SHELF.forEach((s, r) => { for (let i = 0; i < BOOKS_PER_ROW; i++) { const n = r * BOOKS_PER_ROW + i; g.fillText(`${s.code}-${String(i + 1).padStart(2, '0')}`, ((n % 6) + 0.5) * 170.66, (Math.floor(n / 6) + 0.5) * 93 + 4); } });
  return tex(c);
}
export const LABEL_UV = (n: number) => [((n % 6) * 170.66) / 1024, 1 - ((Math.floor(n / 6) + 1) * 93) / 1024] as const;
export const LABEL_SIZE = [170.66 / 1024, 93 / 1024] as const;

export function poster(kind: 'jadwal' | 'bersih' | 'bel') {
  const [c, g] = canvas(420, 560); const y0 = kind === 'jadwal';
  g.fillStyle = y0 ? '#f4f1e6' : '#f2c14a'; g.fillRect(0, 0, 420, 560); g.textAlign = 'center'; g.fillStyle = y0 ? '#c8322b' : '#1b2f5e'; g.font = '800 50px "Baloo 2"'; g.fillText(y0 ? 'JADWAL PIKET' : 'KEBERSIHAN', 210, 80);
  g.fillStyle = '#1b2f5e'; g.textAlign = 'left'; g.font = '700 32px "Atkinson Hyperlegible"';
  if (y0) [['Senin', 'Ayu, Raka'], ['Selasa', 'Dodi, Sinta'], ['Rabu', 'Made, Lia'], ['Kamis', 'Tono, Rara'], ['Jumat', 'KAMU']].forEach(([a, b], i) => { g.fillText(a, 34, 160 + i * 62); g.fillText(': ' + b, 158, 160 + i * 62); });
  else ['Buang sampah', 'pada tempatnya.', '', 'Kelas bersih,', 'belajar nyaman.'].forEach((t, i) => g.fillText(t, 50, 170 + i * 54));
  return tex(c);
}
export function strip(text: string, bg: string, fg: string) { const [c, g] = canvas(1024, 64); g.fillStyle = bg; g.fillRect(0, 0, 1024, 64); g.fillStyle = fg; g.font = '700 46px "Atkinson Hyperlegible"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 512, 35); return tex(c); }
export function outside() {
  const [c, g] = canvas(1024, 512), r = seeded(9), s = g.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, '#cfe8f7'); s.addColorStop(0.5, '#eef6f2'); s.addColorStop(0.62, '#cfdcb2'); s.addColorStop(1, '#c9b489'); g.fillStyle = s; g.fillRect(0, 0, 1024, 512);
  g.filter = 'blur(9px)'; for (let i = 0; i < 210; i++) { const y = 235 + r() * 110; g.fillStyle = `hsl(${88 + r() * 24} ${32 + r() * 20}% ${30 + r() * 28}%)`; g.beginPath(); g.arc(r() * 1024, y, 14 + r() * 38, 0, 7); g.fill(); } g.filter = 'none';
  return tex(c);
}
export function dot(soft = 1) { const [c, g] = canvas(64, 64), s = g.createRadialGradient(32, 32, 0, 32, 32, 32); s.addColorStop(0, 'rgba(255,255,255,1)'); s.addColorStop(0.45, `rgba(255,255,255,${0.45 * soft})`); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, 64, 64); return tex(c); }
export function star() { const [c, g] = canvas(64, 64); g.translate(32, 32); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, q = i % 2 ? 4 : 30; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); return tex(c); }
