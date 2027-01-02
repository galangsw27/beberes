import { terimaPindahan } from './pindah';
import type { Saved } from './sim/game';
export interface Store { v: 1; stars: number; coins: number; wallet: number; rounds: number; santai: Saved | null; hints: string[]; stickers: string[]; set: { sens: number; fov: number; sfx: number; mus: number; text: number; calm: boolean; gfx: 'auto' | 'rendah' | 'sedang' | 'tinggi' } }
const KEY = 'beberes';
terimaPindahan(KEY);
const base = (): Store => ({ v: 1, stars: 0, coins: 0, wallet: 0, rounds: 0, santai: null, hints: [], stickers: [], set: { sens: 50, fov: 85, sfx: 80, mus: 40, text: 100, calm: false, gfx: 'auto' } });
export const store: Store = (() => { const b = base(); try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s?.v === 1) return { ...b, ...s, set: { ...b.set, ...s.set } }; } catch { /* penyimpanan diblokir */ } return b; })();
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(store)); return true; } catch { return false; } }
