// Data peta Kelas 7B. Peta baru cukup membuat berkas seperti ini.
// Bobot disimpan dalam persepuluh persen (10 = 1%) supaya jumlahnya tepat.
import L from '../layout.json';

export const LAYOUT = L;
export const EYE = 1.5;
export const WEIGHT = { sweep: 30, pile: 10, paper: 10, scribble: 50, chair: 15, book: 20 };
export const ROUND_SECONDS = 180;
export const SHELF = [
  { code: 'E', name: 'E  MATEMATIKA', color: '#e0a81c' },
  { code: 'C', name: 'C  IPA', color: '#2c63b8' },
  { code: 'A', name: 'A  AGAMA', color: '#2f8a4c' },
];
export const BOOKS_PER_ROW = 20;

export type Mode = 'kilat' | 'santai';
export interface MapSetup {
  dust: [number, number, number][]; paper: number; paperOnDesk: number;
  chairs: number[]; booksPerRow: number[][]; fan: boolean; seconds: number;
}
const DUST: [number, number, number][] = [
  [4.5, 1.45, 0.6], [4.5, 3.75, 0.6], [4.7, 5.72, 0.62], [6.75, 5.6, 0.62], [2.3, 0.68, 0.58], [7.0, 0.66, 0.58],
];
export const SETUP: Record<Mode, MapSetup> = {
  kilat: {
    dust: DUST, paper: 20, paperOnDesk: 4, chairs: [0, 2, 3, 6, 7, 9, 11, 12, 15, 16, 19, 22],
    booksPerRow: [[6, 13, 17], [3, 11, 15], [2, 8, 14]], fan: true, seconds: ROUND_SECONDS,
  },
  santai: {
    dust: [...DUST, [8.5, 2.6, 0.42], [0.48, 3.7, 0.42]], paper: 60, paperOnDesk: 12,
    chairs: Array.from({ length: 24 }, (_, i) => i),
    booksPerRow: [[1, 4, 6, 9, 13, 15, 17, 19], [0, 3, 7, 10, 11, 14, 15, 18], [2, 5, 8, 9, 12, 14, 16, 19]],
    fan: false, seconds: Infinity,
  },
};
// Area coretan papan dalam meter dari pojok kiri bawah papan (x0, y0, x1, y1)
export const SCRIBBLES = [
  { name: '7B paling kece', rect: [0.42, 0.78, 1.95, 1.2] },
  { name: 'Wajah', rect: [2.5, 0.52, 3.3, 1.2] },
  { name: 'X dan O', rect: [0.3, 0.06, 1.0, 0.68] },
  { name: 'Dodi pernah di sini', rect: [2.05, 0.08, 3.4, 0.46] },
] as const;

export function chairSlots() {
  const out: { x: number; y: number }[] = [];
  for (const y of L.deskY) for (const x of L.deskX) for (const s of [-1, 1]) out.push({ x: x + s * L.chairDx, y: y + L.chairDy });
  return out;
}
export function totalWeight(m: Mode) {
  const s = SETUP[m];
  return s.dust.length * (WEIGHT.sweep + WEIGHT.pile) + s.paper * WEIGHT.paper + SCRIBBLES.length * WEIGHT.scribble
    + s.chairs.length * WEIGHT.chair + s.booksPerRow.flat().length * WEIGHT.book;
}
if (totalWeight('kilat') !== 1000) throw new Error('Bobot Kelas 7B harus tepat 100%, sekarang ' + totalWeight('kilat') / 10);
