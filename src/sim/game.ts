// Aturan main Beberes. Tidak menyentuh three.js atau DOM, jadi bisa diuji tanpa gambar.
// Koordinat: x ke kanan, y ke arah papan tulis, z ke atas (meter).
import { BOOKS_PER_ROW, EYE, LAYOUT as L, Mode, SCRIBBLES, SETUP, SHELF, WEIGHT, chairSlots } from './kelas7b';

export type Tool = 'sapu' | 'kantong' | 'lap' | 'tangan';
export const TOOLS: Tool[] = ['sapu', 'kantong', 'lap', 'tangan'];
export const TOOL_NAME: Record<Tool, string> = { sapu: 'Sapu', kantong: 'Kantong', lap: 'Lap', tangan: 'Tangan' };

export const TUNE = {
  walk: 3.2, run: 5, radius: 0.2, reach: 2.4,
  bagSize: 10, stackSize: 5, combo: 4, offTool: 0.35,
  broomRadius: 0.24, broomRate: 760, clothRadius: 0.13, clothRate: 1150,
  pick: 0.34, shelve: 0.26, empty: 0.7,
  fanFrom: 60, fanTo: 120, fanWarn: 3, fanBlow: 8,
};

export interface Dust { kind: 'dust'; id: number; x: number; y: number; r: number; cells: number[]; total: number; left: number; state: 'kotor' | 'tumpukan' | 'beres'; px: number; py: number }
export interface Paper { kind: 'paper'; id: number; x: number; y: number; z: number; rot: number; size: number; state: 'lantai' | 'tangan' | 'beres'; wait: number }
export interface Book { kind: 'book'; id: number; row: number; slot: number; code: string; x: number; y: number; z: number; rot: number; state: 'lantai' | 'tangan' | 'rak'; loose: boolean; wait: number }
export interface Chair { kind: 'chair'; id: number; slot: number; x: number; y: number; rot: number; tip: boolean; state: 'miring' | 'dibawa' | 'rapi'; messy: boolean }
export interface Scribble { kind: 'scribble'; id: number; cells: number[]; total: number; left: number; done: boolean; x: number; z: number }
export type Holdable = Paper | Book;

export interface Input { mx: number; my: number; run: boolean; hold: boolean; press: boolean; touch: boolean }
export interface Target { type: string; label: string; verb: string; hold?: boolean; hint?: boolean; ref?: any; x: number; y: number; z: number; row?: number }
export type Ev = { t: string; [k: string]: any };

export const FLOOR_W = 288, FLOOR_H = 224, BOARD_W = 360, BOARD_H = 125;
const CELL = L.room[0] / FLOOR_W, BCELL = L.board.w / BOARD_W;
const BX0 = L.board.x - L.board.w / 2, BZ0 = L.board.z - L.board.h / 2;

export function seeded(n: number) {
  return () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
type Box = [number, number, number, number];
export const BOXES: Box[] = [];
{
  const [w, d] = L.deskSize;
  for (const y of L.deskY) for (const x of L.deskX) BOXES.push([x - w / 2, y - d / 2, x + w / 2, y + d / 2]);
  const t = L.teacher; BOXES.push([t.pos[0] - t.size[0] / 2, t.pos[1] - t.size[1] / 2, t.pos[0] + t.size[0] / 2, t.pos[1] + t.size[1] / 2]);
  const s = L.shelf; BOXES.push([s.pos[0] - s.size[0] / 2, s.pos[1] - s.size[1] / 2, s.pos[0] + s.size[0] / 2, 7]);
}
const POSTS: [number, number, number][] = [[L.bin[0], L.bin[1], 0.2], [0.55, 6.5, 0.17]];
export const inBox = (x: number, y: number, pad = 0) => BOXES.some(b => x > b[0] - pad && x < b[2] + pad && y > b[1] - pad && y < b[3] + pad);
export const shelfSlotX = (slot: number) => L.shelf.pos[0] - 0.545 + 0.0545 * (slot + 0.5);

export interface Saved { done: string[]; secs: number }

export class Game {
  mode: Mode; time = 0; left: number; over = false; percentRaw = 0;
  floor = new Float32Array(FLOOR_W * FLOOR_H); board = new Float32Array(BOARD_W * BOARD_H).fill(255);
  floorDirty = true; boardDirty = true;
  dust: Dust[] = []; papers: Paper[] = []; books: Book[] = []; chairs: Chair[] = []; scribbles: Scribble[] = [];
  slots = chairSlots();
  px = 4.5; py = 0.42; yaw = 0; pitch = -0.5; vx = 0; vy = 0; speed = 0; running = false;
  tool: Tool = 'sapu'; bag = 0; stack: Holdable[] = []; chair: Chair | null = null;
  target: Target | null = null; working = false; workX = 0; workY = 0; workZ = 0; workOn: 'lantai' | 'papan' | null = null;
  combo = 0; comboLeft = 0; bestCombo = 0; coins = 0; doneCount = 0; total: number;
  fan: 'diam' | 'derit' | 'tiup' | 'dicegah' = 'diam'; fanAt: number; fanT = 0; sticker = false;
  events: Ev[] = []; wobble = 0;
  private cool = 0; private bump = 0; private rnd: () => number; private setup; private said = new Set<string>(); private stroke = 0;

  constructor(mode: Mode, ink: Uint8Array, seed = 7, saved?: Saved | null) {
    this.mode = mode; this.setup = SETUP[mode]; this.left = this.setup.seconds;
    const r = seeded(seed + (mode === 'santai' ? 100 : 0));
    this.rnd = seeded((Math.random() * 1e9) | 0);
    this.fanAt = TUNE.fanFrom + this.rnd() * (TUNE.fanTo - TUNE.fanFrom);
    // debu
    const wob = Array.from({ length: 64 }, () => r());
    this.setup.dust.forEach(([x, y, rad], id) => {
      const d: Dust = { kind: 'dust', id, x, y, r: rad, cells: [], total: 0, left: 0, state: 'kotor', px: x, py: y };
      const n = Math.ceil((rad * 1.3) / CELL), cx = Math.round(x / CELL), cy = Math.round(y / CELL);
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
        const gx = cx + i, gy = cy + j; if (gx < 0 || gy < 0 || gx >= FLOOR_W || gy >= FLOOR_H) continue;
        const dx = i * CELL, dy = j * CELL, a = Math.atan2(dy, dx) / (Math.PI * 2) + 0.5;
        const e = 1 + 0.16 * (Math.sin(a * 6.28 * 3 + wob[id] * 9) + Math.sin(a * 6.28 * 5 + wob[id + 9] * 9)) * 0.7;
        const v = Math.min(1, Math.max(0, (rad * e - Math.hypot(dx, dy)) / (rad * 0.32))) * 255;
        if (v <= 0) continue; const c = gy * FLOOR_W + gx; if (this.floor[c] >= v) continue; this.floor[c] = v; d.cells.push(c);
        if (!inBox((gx + 0.5) * CELL, (gy + 0.5) * CELL, 0.03)) d.total += v;
      }
      d.left = d.total; this.dust.push(d);
    });
    // coretan
    SCRIBBLES.forEach((s, id) => {
      const [x0, y0, x1, y1] = s.rect; const q: Scribble = { kind: 'scribble', id, cells: [], total: 0, left: 0, done: false, x: BX0 + (x0 + x1) / 2, z: BZ0 + (y0 + y1) / 2 };
      for (let j = Math.floor(y0 / BCELL); j < y1 / BCELL; j++) for (let i = Math.floor(x0 / BCELL); i < x1 / BCELL; i++) { const c = j * BOARD_W + i; if (ink[c]) { q.cells.push(c); q.total += 255; } }
      q.left = q.total; this.scribbles.push(q);
    });
    // kursi
    this.slots.forEach((s, id) => {
      const messy = this.setup.chairs.includes(id); const c: Chair = { kind: 'chair', id, slot: id, x: s.x, y: s.y, rot: 0, tip: false, state: 'rapi', messy };
      if (messy) { c.state = 'miring'; c.slot = -1; c.x = s.x + (r() - 0.5) * 0.4; c.y = s.y - 0.26 - r() * 0.14; c.rot = (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.9); c.tip = id % 7 === 5 || id === 9; }
      this.chairs.push(c);
    });
    // kertas dan buku
    const taken: [number, number][] = [];
    const spot = (minY = 0.3): [number, number] => {
      for (let k = 0; k < 4000; k++) {
        const x = 0.3 + r() * 8.4, y = minY + r() * (6.5 - minY);
        if (!this.free(x, y, 0.13) || taken.some(t => Math.hypot(t[0] - x, t[1] - y) < 0.24)) continue;
        taken.push([x, y]); return [x, y];
      } return [4.5, 5.5];
    };
    const nd = this.setup.paperOnDesk;
    for (let id = 0; id < this.setup.paper; id++) {
      let x: number, y: number, z = 0;
      if (id < nd) { const k = (id * 5 + 1) % 12; x = L.deskX[k % 4] + (r() - 0.5) * 0.8; y = L.deskY[(k / 4) | 0] + (r() - 0.5) * 0.24; z = 0.735; } else [x, y] = spot();
      this.papers.push({ kind: 'paper', id, x, y, z, rot: r() * 6.3, size: 0.055 + r() * 0.02, state: 'lantai', wait: 0 });
    }
    SHELF.forEach((s, row) => {
      for (let slot = 0; slot < BOOKS_PER_ROW; slot++) {
        const loose = this.setup.booksPerRow[row].includes(slot), id = row * BOOKS_PER_ROW + slot;
        const [x, y] = loose ? spot(row === 1 ? 2.2 : 0.9) : [0, 0];
        this.books.push({ kind: 'book', id, row, slot, code: `${s.code}-${String(slot + 1).padStart(2, '0')}`, x, y, z: 0, rot: r() * 6.3, state: loose ? 'lantai' : 'rak', loose, wait: 0 });
      }
    });
    this.total = this.dust.length + this.papers.length + this.scribbles.length + this.setup.chairs.length + this.setup.booksPerRow.flat().length;
    if (saved) this.restore(saved);
    this.recount();
  }

  // ---- simpanan Mode Santai
  save(): Saved {
    const done: string[] = [];
    for (const d of this.dust) if (d.state === 'beres') done.push('d' + d.id); else if (d.state === 'tumpukan') done.push('t' + d.id);
    for (const p of this.papers) if (p.state === 'beres') done.push('p' + p.id);
    for (const b of this.books) if (b.loose && b.state === 'rak') done.push('b' + b.id);
    for (const c of this.chairs) if (c.messy && c.state === 'rapi') done.push(`c${c.id}:${c.slot}`);
    for (const s of this.scribbles) if (s.done) done.push('s' + s.id);
    return { done, secs: Math.round(this.time) };
  }
  private restore(s: Saved) {
    this.time = s.secs || 0;
    for (const k of s.done) {
      const id = parseInt(k.slice(1)), t = k[0];
      if (t === 'd' || t === 't') { const d = this.dust[id]; if (!d) continue; this.wipeDust(d); d.state = t === 'd' ? 'beres' : 'tumpukan'; }
      if (t === 'p' && this.papers[id]) this.papers[id].state = 'beres';
      if (t === 'b' && this.books[id]) this.books[id].state = 'rak';
      if (t === 's' && this.scribbles[id]) this.wipeScribble(this.scribbles[id]);
      if (t === 'c' && this.chairs[id]) { const slot = +k.split(':')[1]; this.seat(this.chairs[id], this.slots[slot] ? slot : id); }
    }
  }
  private wipeDust(d: Dust) { for (const c of d.cells) this.floor[c] = 0; d.left = 0; this.floorDirty = true; }
  private wipeScribble(s: Scribble) {
    const [x0, y0, x1, y1] = SCRIBBLES[s.id].rect;
    for (let j = Math.floor((y0 - 0.05) / BCELL); j < (y1 + 0.05) / BCELL; j++) for (let i = Math.floor((x0 - 0.05) / BCELL); i < (x1 + 0.05) / BCELL; i++) if (j >= 0 && j < BOARD_H && i >= 0 && i < BOARD_W) this.board[j * BOARD_W + i] = 0;
    s.left = 0; s.done = true; this.boardDirty = true;
  }
  private seat(c: Chair, slot: number) { const s = this.slots[slot]; c.slot = slot; c.x = s.x; c.y = s.y; c.rot = 0; c.tip = false; c.state = 'rapi'; }

  // ---- hitungan
  private recount() {
    let w = 0, n = 0;
    for (const d of this.dust) { w += d.state === 'kotor' ? WEIGHT.sweep * (1 - d.left / d.total) : WEIGHT.sweep; if (d.state === 'beres') { w += WEIGHT.pile; n++; } }
    for (const p of this.papers) if (p.state === 'beres') { w += WEIGHT.paper; n++; }
    for (const s of this.scribbles) { w += WEIGHT.scribble * (s.done ? 1 : 1 - s.left / s.total); if (s.done) n++; }
    for (const c of this.chairs) if (c.messy && c.state === 'rapi') { w += WEIGHT.chair; n++; }
    for (const b of this.books) if (b.loose && b.state === 'rak') { w += WEIGHT.book; n++; }
    this.percentRaw = w; this.doneCount = n;
  }
  get complete() { return this.doneCount === this.total; }
  /** 0..100; hanya 100 kalau semua benar-benar beres */
  get percent() { return this.complete ? 100 : Math.min(99, Math.floor(this.percentRaw / 10 + 1e-6)); }
  get multiplier() { const c = this.combo; return c >= 20 ? 3 : c >= 10 ? 2 : c >= 5 ? 1.5 : 1; }
  get stars() { const p = this.percent; return p >= 100 ? 3 : p >= 85 ? 2 : p >= 60 ? 1 : 0; }

  private emit(t: string, d: any = {}) { this.events.push({ t, ...d }); }
  private say(key: string, text: string, again = false) { if (!again && this.said.has(key)) return; this.said.add(key); this.emit('say', { text }); }
  private finish(weight: number, item: any, x: number, y: number, z: number, whole = true) {
    this.coins += (weight / 10) * this.multiplier;
    if (whole) { this.combo++; this.bestCombo = Math.max(this.bestCombo, this.combo); }
    this.comboLeft = TUNE.combo; this.recount(); this.emit('done', { item, x, y, z, combo: this.combo });
    if (this.complete && !this.over) this.end();
  }
  private end() {
    this.over = true; this.working = false;
    if (this.mode === 'kilat' && this.complete) this.coins += Math.floor(this.left);
    this.emit('end', { complete: this.complete });
  }

  // ---- tempat bebas
  free(x: number, y: number, pad: number) {
    if (x < pad + 0.05 || x > L.room[0] - pad - 0.05 || y < pad + 0.05 || y > L.room[1] - pad - 0.1 || inBox(x, y, pad)) return false;
    for (const p of POSTS) if (Math.hypot(p[0] - x, p[1] - y) < p[2] + pad) return false;
    for (const s of this.slots) if (Math.abs(s.x - x) < 0.2 + pad && Math.abs(s.y - y) < 0.2 + pad) return false;
    return true;
  }
  private near(x: number, y: number, pad: number): [number, number] {
    for (let r = 0; r < 2.5; r += 0.08) for (let k = 0; k < 12; k++) { const a = k * 0.5236 + r * 3, u = x + Math.cos(a) * r, v = y + Math.sin(a) * r; if (this.free(u, v, pad)) return [u, v]; }
    return [this.px, this.py];
  }

  // ---- alat
  setTool(t: Tool) {
    if (this.over || t === this.tool) return;
    if (this.stack.length || this.chair) this.putDown();
    this.tool = t; this.cool = 0.12; this.emit('tool', { tool: t });
  }
  cycleTool(d: number) { this.setTool(TOOLS[(TOOLS.indexOf(this.tool) + d + 4) % 4]); }
  putDown() {
    const fx = this.px + Math.sin(this.yaw) * 0.75, fy = this.py + Math.cos(this.yaw) * 0.75;
    if (this.chair) { const c = this.chair; [c.x, c.y] = this.near(fx, fy, 0.12); c.rot = 0.6 - this.yaw; c.tip = false; c.state = 'miring'; this.chair = null; this.emit('drop', { items: [c], neat: true }); }
    if (this.stack.length) {
      const [x, y] = this.near(fx, fy, 0.14); let z = 0; const items = this.stack.splice(0);
      for (const i of items) { i.x = x; i.y = y; i.z = z; i.rot = i.kind === 'book' ? this.yaw : i.rot; i.state = 'lantai'; i.wait = 0.25; z += i.kind === 'book' ? 0.046 : 0.1; }
      this.emit('drop', { items, neat: true });
    }
  }
  private spill() {
    const n = 1 + Math.floor(this.rnd() * 3), items = this.stack.splice(-n);
    for (const i of items) { const a = this.rnd() * 6.28; [i.x, i.y] = this.near(this.px + Math.cos(a) * 0.7, this.py + Math.sin(a) * 0.7, 0.13); i.z = 0; i.rot = this.rnd() * 6.3; i.state = 'lantai'; i.wait = 0.7; }
    this.emit('drop', { items, neat: false }); this.say('tabrak', 'Mejanya tidak salah, lho.', true);
  }

  // ---- bidik
  dir(): [number, number, number] { const c = Math.cos(this.pitch); return [Math.sin(this.yaw) * c, Math.cos(this.yaw) * c, Math.sin(this.pitch)]; }
  /** titik lantai yang dibidik, dibatasi panjang sapu */
  floorAim(max = 1.75): [number, number] {
    const [dx, dy, dz] = this.dir(), h = Math.hypot(dx, dy) || 1e-6; let r = dz < -0.02 ? (EYE / -dz) * h : max; r = Math.min(max, Math.max(0.55, r));
    return [this.px + (dx / h) * r, this.py + (dy / h) * r];
  }
  boardAim(): [number, number] | null {
    const [dx, dy, dz] = this.dir(); if (dy < 0.1) return null; const t = (L.board.y - this.py) / dy; if (t > TUNE.reach) return null;
    const x = this.px + dx * t, z = EYE + dz * t; return Math.abs(x - L.board.x) < L.board.w / 2 + 0.05 && Math.abs(z - L.board.z) < L.board.h / 2 + 0.05 ? [x, z] : null;
  }
  private angle(x: number, y: number, z: number, r: number, reach = TUNE.reach) {
    const ax = x - this.px, ay = y - this.py, az = z - EYE, d = Math.hypot(ax, ay, az); if (d > reach) return 9;
    const [dx, dy, dz] = this.dir(); const c = (ax * dx + ay * dy + az * dz) / d;
    // papan meja menutupi benda di bawahnya
    if (z < 0.5) for (const b of BOXES) { const t = (0.73 - EYE) / az; if (t > 0 && t < 1) { const hx = this.px + ax * t, hy = this.py + ay * t; if (hx > b[0] && hx < b[2] && hy > b[1] && hy < b[3]) return 9; } }
    return Math.max(0, Math.acos(Math.min(1, c)) - Math.asin(Math.min(1, r / d))) + 0.02 * Math.acos(Math.min(1, c));
  }
  private findTarget(touch: boolean): Target | null {
    const assist = touch ? 0.14 : 0.055; let best: Target | null = null, bs = assist;
    const tool = this.tool, holding = this.stack.length, full = holding >= TUNE.stackSize;
    const add = (t: Target, r: number, penalty = 0, reach?: number) => { const a = this.angle(t.x, t.y, t.z, r, reach); if (a < 9 && a + penalty < bs) { bs = a + penalty; best = t; } };
    const HINT = 0.03;
    // saklar kipas: alat apa pun
    if (this.fan === 'derit' || this.fan === 'tiup') { const s = L.switch; add({ type: 'saklar', verb: 'Klik', label: 'Matikan kipas', x: s[0], y: s[1], z: s[2] }, 0.16, -0.02, 2.8); }
    if (this.chair) {
      const used = new Set(this.chairs.filter(c => c.state === 'rapi').map(c => c.slot));
      this.slots.forEach((s, i) => { if (!used.has(i)) add({ type: 'slot', verb: 'Klik', label: 'Taruh kursi', x: s.x, y: s.y, z: 0.45, row: i }, 0.32, 0, 2.7); });
      return best;
    }
    const binPapers = tool === 'kantong' ? this.bag : this.stack.filter(i => i.kind === 'paper').length;
    if (binPapers) add({ type: 'sampah', verb: 'Klik', label: tool === 'kantong' ? 'Kosongkan kantong' : 'Buang kertas', x: L.bin[0], y: L.bin[1], z: 0.3 }, 0.24, 0, 2.7);
    for (const p of this.papers) if (p.state === 'lantai' && p.wait <= 0) {
      const t = { type: 'paper', ref: p, x: p.x, y: p.y, z: p.z + 0.06 } as Target;
      if (tool === 'kantong') add({ ...t, verb: this.bag >= TUNE.bagSize ? '' : 'Klik', hint: this.bag >= TUNE.bagSize, label: this.bag >= TUNE.bagSize ? 'Kantong penuh, ke tempat sampah' : 'Ambil kertas' }, 0.07);
      else if (tool === 'tangan') add({ ...t, verb: full ? '' : 'Klik', hint: full, label: full ? 'Tumpukan penuh' : 'Ambil kertas' }, 0.07);
      else add({ ...t, verb: '', hint: true, label: 'Kertas: pakai Kantong' }, 0.07, HINT);
    }
    for (const d of this.dust) {
      if (d.state === 'tumpukan') { const t = { type: 'pile', ref: d, x: d.px, y: d.py, z: 0.04 } as Target; const f = this.bag >= TUNE.bagSize; add(tool === 'kantong' ? { ...t, verb: f ? '' : 'Klik', hint: f, label: f ? 'Kantong penuh, ke tempat sampah' : 'Ambil tumpukan debu' } : { ...t, verb: '', hint: true, label: 'Tumpukan debu: pakai Kantong' }, 0.17, tool === 'kantong' ? 0 : HINT); }
      else if (d.state === 'kotor') {
        const [ax, ay] = this.floorAim(); const near = Math.hypot(ax - d.x, ay - d.y) < d.r + 0.12;
        if (near && this.pitch < -0.12 && bs > 0.04) {
          const t = { type: 'dust', ref: d, x: ax, y: ay, z: 0 } as Target;
          if (tool === 'sapu') { best = { ...t, verb: 'Tahan', hold: true, label: 'Sapu debu' }; bs = 0.01; }
          else if (tool === 'lap') { best = { ...t, verb: 'Tahan', hold: true, label: 'Lap debu, lebih lambat' }; bs = 0.035; }
          else if (!best) { best = { ...t, verb: '', hint: true, label: 'Debu: pakai Sapu' }; bs = 0.05; }
        }
      }
    }
    for (const b of this.books) if (b.state === 'lantai' && b.wait <= 0) {
      const t = { type: 'book', ref: b, x: b.x, y: b.y, z: b.z + 0.02 } as Target;
      add(tool === 'tangan' ? { ...t, verb: full ? '' : 'Klik', hint: full, label: full ? 'Tumpukan penuh' : `Ambil buku ${b.code}` } : { ...t, verb: '', hint: true, label: 'Buku: pakai Tangan' }, 0.12, tool === 'tangan' ? 0 : HINT);
    }
    for (const c of this.chairs) if (c.state === 'miring') {
      const t = { type: 'chair', ref: c, x: c.x, y: c.y, z: c.tip ? 0.25 : 0.5 } as Target;
      add(tool === 'tangan' ? { ...t, verb: holding ? '' : 'Klik', hint: !!holding, label: holding ? 'Tangan penuh, taruh dulu' : 'Angkat kursi' } : { ...t, verb: '', hint: true, label: 'Kursi: pakai Tangan' }, 0.24, tool === 'tangan' ? 0.012 : HINT);
    }
    if (tool === 'tangan' && holding) SHELF.forEach((s, row) => {
      const m = this.stack.filter(i => i.kind === 'book' && i.row === row) as Book[], any = this.stack.some(i => i.kind === 'book'); if (!any) return;
      const z = L.shelf.rowZ[row] + 0.17, y = L.shelf.pos[1] - 0.16, x = Math.min(L.shelf.pos[0] + 0.5, Math.max(L.shelf.pos[0] - 0.5, this.shelfX()));
      add({ type: 'shelf', row, verb: 'Klik', label: m.length ? `Taruh buku ${m[m.length - 1].code}` : `Rak ${s.code}`, x, y, z }, 0.17, 0, 2.8);
    });
    const b = this.boardAim();
    if (b) {
      const s = this.scribbles.find(q => { if (q.done) return false; const r = SCRIBBLES[q.id].rect, u = b[0] - BX0, v = b[1] - BZ0; return u > r[0] - 0.12 && u < r[2] + 0.12 && v > r[1] - 0.12 && v < r[3] + 0.12; });
      if (s) { const t = { type: 'scribble', ref: s, x: b[0], y: L.board.y, z: b[1] } as Target; return tool === 'lap' ? { ...t, verb: 'Tahan', hold: true, label: 'Hapus coretan' } : tool === 'sapu' ? { ...t, verb: 'Tahan', hold: true, label: 'Gosok, lebih lambat dari Lap' } : { ...t, verb: '', hint: true, label: 'Coretan: pakai Lap' }; }
    }
    return best;
  }
  private shelfX() { const [dx, dy] = this.dir(); return dy > 0.05 ? this.px + (dx / dy) * (L.shelf.pos[1] - 0.16 - this.py) : L.shelf.pos[0]; }

  // ---- satu langkah waktu
  step(dt: number, inp: Input) {
    if (this.over) return;
    this.time += dt; this.cool -= dt; this.bump -= dt;
    for (const p of this.papers) if (p.wait > 0) p.wait -= dt; for (const b of this.books) if (b.wait > 0) b.wait -= dt;
    if (this.mode === 'kilat') {
      const was = this.left; this.left = Math.max(0, this.left - dt);
      if (was > 60 && this.left <= 60) this.say('60', 'Satu menit lagi. Ibu sudah di tangga.');
      if (was > 30 && this.left <= 30) this.emit('urgent');
      if (this.left <= 0) { this.end(); return; }
    }
    this.move(dt, inp); this.fanStep(dt);
    this.target = this.findTarget(inp.touch);
    this.working = false; this.workOn = null; this.act(dt, inp);
    if (this.combo > 0 && !this.working && !this.stack.length && !this.chair) { this.comboLeft -= dt; if (this.comboLeft <= 0) { this.combo = 0; this.emit('combo0'); } }
  }
  private move(dt: number, inp: Input) {
    const m = Math.min(1, Math.hypot(inp.mx, inp.my)); this.running = inp.run && m > 0.1;
    const v = (this.running ? TUNE.run : TUNE.walk) * m, a = Math.atan2(inp.mx, inp.my) + this.yaw;
    const tx = m > 0.01 ? Math.sin(a) * v : 0, ty = m > 0.01 ? Math.cos(a) * v : 0, k = 1 - Math.exp(-dt * 14);
    this.vx += (tx - this.vx) * k; this.vy += (ty - this.vy) * k;
    const before = Math.hypot(this.vx, this.vy); let x = this.px + this.vx * dt, y = this.py + this.vy * dt; const R = TUNE.radius; let hit = 0;
    x = Math.min(L.room[0] - R, Math.max(R, x)); y = Math.min(L.room[1] - R, Math.max(R, y));
    for (const b of BOXES) {
      const qx = Math.min(b[2], Math.max(b[0], x)), qy = Math.min(b[3], Math.max(b[1], y)); let nx = x - qx, ny = y - qy, d = Math.hypot(nx, ny);
      if (d >= R) continue;
      if (d < 1e-6) { const e = [x - b[0], b[2] - x, y - b[1], b[3] - y], i = e.indexOf(Math.min(...e)); nx = [-1, 1, 0, 0][i]; ny = [0, 0, -1, 1][i]; x += nx * (e[i] + R); y += ny * (e[i] + R); d = 0; } else { nx /= d; ny /= d; x += nx * (R - d); y += ny * (R - d); }
      const vn = this.vx * nx + this.vy * ny; if (vn < 0) { hit = Math.max(hit, -vn); this.vx -= vn * nx; this.vy -= vn * ny; }
    }
    const round = (cx: number, cy: number, r: number, soft: number) => { const nx = x - cx, ny = y - cy, d = Math.hypot(nx, ny) || 1e-6, o = r + R - d; if (o > 0) { x += (nx / d) * o * soft; y += (ny / d) * o * soft; } };
    for (const p of POSTS) round(p[0], p[1], p[2], 1);
    for (const c of this.chairs) if (c.state !== 'dibawa') round(c.x, c.y, 0.15, 0.16);
    this.px = Math.min(L.room[0] - R, Math.max(R, x)); this.py = Math.min(L.room[1] - R, Math.max(R, y)); this.speed = Math.hypot(this.vx, this.vy);
    if (hit > 2.6 && this.running && before > 3.4 && this.bump <= 0) { this.bump = 1.4; this.emit('bump'); if (this.stack.length >= 3) this.spill(); }
    const w = this.stack.length >= 3 && this.running && this.speed > 2 ? (this.stack.length - 2) / 3 : 0; this.wobble += (w - this.wobble) * Math.min(1, dt * 5);
  }
  private fanStep(dt: number) {
    if (!this.setup.fan) return;
    if (this.fan === 'diam' && this.time >= this.fanAt) { this.fan = 'derit'; this.fanT = 0; this.emit('fanwarn'); }
    else if (this.fan === 'derit') {
      this.fanT += dt; if (this.fanT < TUNE.fanWarn) return; this.fan = 'tiup';
      const all = this.papers.filter(p => p.state === 'lantai' && p.z < 0.1).sort(() => this.rnd() - 0.5).slice(0, TUNE.fanBlow), moved: any[] = [];
      for (const p of all) { const [x, y] = this.near(0.5 + this.rnd() * 8, 0.5 + this.rnd() * 5.8, 0.14); p.x = x; p.y = y; p.z = 0; p.wait = 1.5; moved.push(p); }
      this.emit('fanblow', { items: moved }); if (moved.length) this.say('kipas', 'Kipasnya semangat sekali, ya.');
    }
  }
  private act(dt: number, inp: Input) {
    const t = this.target;
    // alat gosok: bekerja selama tombol ditahan
    if (inp.hold && this.cool <= 0 && (this.tool === 'sapu' || this.tool === 'lap')) {
      this.stroke += dt; const b = this.boardAim();
      if (b && (!t || t.type === 'scribble' || this.tool === 'lap') && t?.type !== 'saklar') {
        const f = this.tool === 'lap' ? 1 : TUNE.offTool, x = b[0] + Math.sin(this.stroke * 17) * 0.075, z = b[1] + Math.cos(this.stroke * 13) * 0.05;
        this.workOn = 'papan'; this.workX = x; this.workY = L.board.y; this.workZ = z; this.working = this.rub(x, z, f * dt);
      } else if (t?.type !== 'saklar') {
        const f = this.tool === 'sapu' ? 1 : TUNE.offTool, [ax, ay] = this.floorAim(), s = Math.sin(this.stroke * 8.5) * (this.tool === 'sapu' ? 0.24 : 0.12), c = Math.cos(this.yaw), n = Math.sin(this.yaw);
        this.workOn = 'lantai'; this.workX = ax + c * s; this.workY = ay - n * s; this.workZ = 0; this.working = this.sweep(this.workX, this.workY, f * dt);
      }
    }
    if (!t || t.hint || t.hold) return;
    const once = t.type === 'chair' || t.type === 'slot' || t.type === 'saklar' || t.type === 'sampah';
    if (once ? !inp.press : !(inp.press || (inp.hold && this.cool <= 0))) return;
    const tr = t.ref;
    switch (t.type) {
      case 'saklar': this.emit('switch'); if (this.fan === 'derit') { this.fan = 'dicegah'; this.sticker = true; this.emit('sticker'); } else this.fan = 'dicegah'; break;
      case 'paper':
        if (this.tool === 'kantong') { tr.state = 'beres'; this.bag++; this.emit('bag', { item: tr }); this.finish(WEIGHT.paper, tr, tr.x, tr.y, tr.z); this.bagNote(); }
        else { tr.state = 'tangan'; this.stack.push(tr); this.emit('pick', { item: tr }); } this.cool = TUNE.pick; break;
      case 'pile': tr.state = 'beres'; this.bag++; this.emit('bag', { item: tr }); this.finish(WEIGHT.pile, tr, tr.px, tr.py, 0); this.bagNote(); this.cool = TUNE.pick; break;
      case 'book': tr.state = 'tangan'; this.stack.push(tr); this.emit('pick', { item: tr }); this.cool = TUNE.pick; break;
      case 'chair': tr.state = 'dibawa'; tr.slot = -1; this.chair = tr; this.emit('pick', { item: tr }); break;
      case 'slot': { const c = this.chair!; this.chair = null; this.seat(c, t.row!); this.emit('place', { item: c }); this.finish(WEIGHT.chair, c, c.x, c.y, 0.6); break; }
      case 'sampah': {
        if (this.tool === 'kantong') { this.emit('empty', { n: this.bag }); this.bag = 0; this.cool = TUNE.empty; }
        else { const ps = this.stack.filter(i => i.kind === 'paper'); this.stack = this.stack.filter(i => i.kind !== 'paper'); this.emit('empty', { n: ps.length, items: ps }); for (const p of ps) { p.state = 'beres'; this.finish(WEIGHT.paper, p, L.bin[0], L.bin[1], 0.4); } }
        break;
      }
      case 'shelf': {
        let k = -1; this.stack.forEach((i, n) => { if (i.kind === 'book' && i.row === t.row) k = n; });
        if (k >= 0) { const b = this.stack.splice(k, 1)[0] as Book; b.state = 'rak'; this.emit('shelve', { item: b }); this.finish(WEIGHT.book, b, shelfSlotX(b.slot), 6.6, L.shelf.rowZ[b.row] + 0.15); this.cool = TUNE.shelve; }
        else if (inp.press) { this.emit('reject', { row: t.row }); this.cool = 0.5; }
      }
    }
  }
  private bagNote() { if (this.bag >= TUNE.bagSize && !this.over) this.emit('bagfull'); }
  private sweep(x: number, y: number, amt: number) {
    const R = TUNE.broomRadius, n = Math.ceil(R / CELL), cx = Math.floor(x / CELL), cy = Math.floor(y / CELL); let took = 0;
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const gx = cx + i, gy = cy + j; if (gx < 0 || gy < 0 || gx >= FLOOR_W || gy >= FLOOR_H) continue; const c = gy * FLOOR_W + gx, v = this.floor[c]; if (v <= 0) continue;
      const q = 1 - Math.hypot(i, j) / n; if (q <= 0) continue; const m = Math.min(v, TUNE.broomRate * amt * Math.min(1, q * 2.2)); this.floor[c] = v - m; took += m;
    }
    if (took <= 0) return false; this.floorDirty = true;
    for (const d of this.dust) if (d.state === 'kotor' && Math.hypot(d.x - x, d.y - y) < d.r * 1.4 + R) {
      let l = 0; for (const c of d.cells) if (this.floor[c] > 0 && !inBox(((c % FLOOR_W) + 0.5) * CELL, ((c / FLOOR_W | 0) + 0.5) * CELL, 0.03)) l += this.floor[c]; d.left = l;
      if (l < d.total * 0.06) { this.wipeDust(d); d.state = 'tumpukan'; [d.px, d.py] = inBox(x, y, 0.12) ? this.near(d.x, d.y, 0.1) : [x, y]; this.emit('pile', { item: d }); this.finish(WEIGHT.sweep, d, d.px, d.py, 0.05, false); }
    }
    this.recount(); return true;
  }
  private rub(x: number, z: number, amt: number) {
    const R = TUNE.clothRadius, n = Math.ceil(R / BCELL), cx = Math.floor((x - BX0) / BCELL), cy = Math.floor((z - BZ0) / BCELL); let took = 0;
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const gx = cx + i, gy = cy + j; if (gx < 0 || gy < 0 || gx >= BOARD_W || gy >= BOARD_H) continue; const c = gy * BOARD_W + gx, v = this.board[c]; if (v <= 0) continue;
      const q = 1 - Math.hypot(i, j) / n; if (q <= 0) continue; const m = Math.min(v, TUNE.clothRate * amt * Math.min(1, q * 2)); this.board[c] = v - m; took += m;
    }
    if (took <= 0) return false; this.boardDirty = true;
    for (const s of this.scribbles) if (!s.done) { let l = 0; for (const c of s.cells) l += this.board[c]; s.left = l; if (l < s.total * 0.05) { this.wipeScribble(s); this.finish(WEIGHT.scribble, s, x, L.board.y - 0.1, z); } }
    this.recount(); return true;
  }
}
