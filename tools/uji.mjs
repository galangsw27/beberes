// Pemain otomatis: membuktikan 51 kotoran terjangkau, bobot 100%, dan 3 bintang mungkin dalam 180 detik.
import { buka } from './peramban.mjs';
const { p, log, tutup } = await buka({ w: 640, h: 360 });
const hasil = await p.evaluate(() => {
  const { Game, TUNE } = beberes, ink = beberes.ink(), BIN = [8.68, 4.92];
  const boxes = []; for (const y of [1.75, 3.15, 4.5]) for (const x of [1.45, 3.35, 5.65, 7.55]) boxes.push([x - .6, y - .25, x + .6, y + .25]); boxes.push([1.45, 5.65, 2.75, 6.25], [7.65, 6.62, 8.85, 7]);
  // peta jalan kasar untuk pencarian rute
  const N = 0.1, GW = 90, GH = 70, ok = new Uint8Array(GW * GH); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const x = (i + .5) * N, y = (j + .5) * N, R = .23; ok[j * GW + i] = +(x > R && x < 9 - R && y > R && y < 7 - R && !boxes.some(b => x > b[0] - R && x < b[2] + R && y > b[1] - R && y < b[3] + R) && Math.hypot(x - BIN[0], y - BIN[1]) > .42 && Math.hypot(x - .55, y - 6.5) > .4); }
  const cell = (x, y) => Math.max(0, Math.min(GH - 1, Math.floor(y / N))) * GW + Math.max(0, Math.min(GW - 1, Math.floor(x / N)));
  function field(from) { const d = new Float32Array(GW * GH).fill(1e9), q = [from]; d[from] = 0; for (let h = 0; h < q.length; h++) { const c = q[h], cx = c % GW, cy = c / GW | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = cx + a, j = cy + b, n = j * GW + i; if (i < 0 || j < 0 || i >= GW || j >= GH || !ok[n] || d[n] < 1e9) continue; d[n] = d[c] + 1; q.push(n); } } return d; }
  function nearOk(x, y) { let b = -1, m = 1e9; for (let c = 0; c < ok.length; c++) if (ok[c]) { const e = Math.hypot((c % GW + .5) * N - x, ((c / GW | 0) + .5) * N - y); if (e < m) { m = e; b = c; } } return b; }
  function clear(px, py, x, y, z) { if (z >= .5) return true; const t = (.73 - 1.5) / (z - 1.5), hx = px + (x - px) * t, hy = py + (y - py) * t; return !boxes.some(b => hx > b[0] - .02 && hx < b[2] + .02 && hy > b[1] - .02 && hy < b[3] + .02); }
  function play(mode, opt) {
    const g = new Game(mode, ink, 7), dt = 1 / 60; let keep = null, steps = 0, goal = null, path = null, stuck = 0, bestD = 1e9, note = {}; g.bot = 1;
    const spotFor = (x, y, z, reach = 2.0, minR = 0) => { const D = field(cell2(g.px, g.py)); let b = -1, m = 1e9; for (let c = 0; c < ok.length; c++) if (D[c] < 1e9) { const u = (c % GW + .5) * N, v = ((c / GW | 0) + .5) * N, h = Math.hypot(u - x, v - y); if (h < minR || Math.hypot(h, z - 1.5) > reach || !clear(u, v, x, y, z)) continue; if (D[c] < m) { m = D[c]; b = c; } } return b; };
    const cell2 = (x, y) => { const c = cell(x, y); return ok[c] ? c : nearOk(x, y); };
    const dirtiest = d => { let b = null, m = 0; for (const c of d.cells) { const v = g.floor[c]; const x = (c % 288 + .5) / 32, y = ((c / 288 | 0) + .5) / 32; if (v > m && !boxes.some(q => x > q[0] - .03 && x < q[2] + .03 && y > q[1] - .03 && y < q[3] + .03)) { m = v; b = [x, y]; } } return b; };
    const D = (x, y) => Math.hypot(x - g.px, y - g.py);
    function choose() {
      if (g.fan === 'derit' && opt.fan) return { tool: g.tool, x: 8.985, y: 5.17, z: 1.32, press: 1, reach: 2.2 };
      if (g.chair) { let b = null, m = 1e9; const used = new Set(g.chairs.filter(c => c.state === 'rapi').map(c => c.slot)); g.slots.forEach((s, i) => { const q = D(s.x, s.y) - (keep && Math.hypot(keep.x - s.x, keep.y - s.y) < .01 ? 2 : 0); if (!used.has(i) && q < m) { m = q; b = s; } }); return { tool: 'tangan', x: b.x, y: b.y, z: .45, press: 1, reach: 2.2 }; }
      const trash = g.papers.filter(q => q.state === 'lantai').length + g.dust.filter(d => d.state === 'tumpukan').length;
      if (g.bag >= 10 || (g.bag && !trash)) return { tool: 'kantong', x: 8.68, y: 4.92, z: .3, press: 1, reach: 2.2 };
      const loose = g.books.filter(b => b.state === 'lantai'); if (g.stack.length && (g.stack.length >= 5 || !loose.length)) { const r = g.stack[g.stack.length - 1].row; return { tool: 'tangan', x: 8.25, y: 6.62, z: [.265, .685, 1.105][r], hold: 1, reach: 2.1, minR: .5 }; }
      const L = []; if (!g.stack.length) { g.dust.forEach(d => { if (d.state === 'kotor') { const s = dirtiest(d); if (s) L.push({ tool: 'sapu', x: s[0], y: s[1], z: 0, hold: 1, sweep: 1, reach: 2.05, minR: .6, d }); } if (d.state === 'tumpukan') L.push({ tool: 'kantong', x: d.px, y: d.py, z: .04, press: 1 }); }); g.papers.forEach(q => q.state === 'lantai' && q.wait <= 0 && L.push({ tool: 'kantong', x: q.x, y: q.y, z: q.z + .06, press: 1 })); g.chairs.forEach(c => c.state === 'miring' && L.push({ tool: 'tangan', x: c.x, y: c.y, z: c.tip ? .25 : .5, press: 1 })); g.scribbles.forEach(s => { if (s.done) return; let bx = 0, bz = 0, k = -1; for (const c of s.cells) if (g.board[c] > 60) { const x = (c % 360 + .5) / 100, z = ((c / 360 | 0) + .5) / 100; const q = -Math.hypot(x + 2.7 - (g.aimx ?? x + 2.7), z + .995 - (g.aimz ?? 9)); if (k === -1 || q > k) { k = q; bx = x; bz = z; } } if (k !== -1) L.push({ tool: 'lap', x: 2.7 + bx, y: 6.955, z: .995 + bz, hold: 1, rub: 1, reach: 1.9, minR: .45 }); }); }
      loose.forEach(b => b.wait <= 0 && L.push({ tool: 'tangan', x: b.x, y: b.y, z: b.z + .02, press: 1 })); let b = null, m = 1e9; for (const q of L) { const c = D(q.x, q.y) + (q.tool === g.tool ? 0 : opt.sw) - (keep && Math.hypot(keep.x - q.x, keep.y - q.y) < .3 ? 1.5 : 0); if (c < m) { m = c; b = q; } } return b;
    }
    let cur = null, think = 0, target = -1, F = null, wait = 0, lepas = 0, sisi = 1;
    while (!g.over && steps < 60 * (mode === 'kilat' ? 181 : 600)) {
      steps++; think -= dt; wait -= dt; const inp = { mx: 0, my: 0, run: false, hold: false, press: false, touch: !!opt.touch };
      if (think <= 0 && wait <= 0) { keep = cur; cur = choose(); think = .12; if (cur) { if (g.tool !== cur.tool) g.setTool(cur.tool); const here = Math.hypot(D(cur.x, cur.y), cur.z - 1.5) < (cur.reach || 2.1) && D(cur.x, cur.y) >= (cur.minR || 0) && clear(g.px, g.py, cur.x, cur.y, cur.z); if (here) target = -1; else { target = spotFor(cur.x, cur.y, cur.z, cur.reach || 2.0, cur.minR || 0); if (target < 0) { note.buntu = (note.buntu || 0) + 1; if (!note.apa) note.apa = JSON.stringify([cur.tool, cur.x, cur.y, cur.z]); } F = target >= 0 ? field(target) : null; } } }
      if (cur) {
        let fx = cur.x, fy = cur.y, fz = cur.z; if (target >= 0 && F) { let c = cell2(g.px, g.py); for (let k = 0; k < 4; k++) { let b = c; for (const [a, e] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) { const i = c % GW + a, j = (c / GW | 0) + e, n = j * GW + i; if (i >= 0 && j >= 0 && i < GW && j < GH && ok[n] && F[n] < F[b]) b = n; } c = b; } const wx = (c % GW + .5) * N, wy = ((c / GW | 0) + .5) * N, a = Math.atan2(wx - g.px, wy - g.py) - g.yaw; inp.mx = Math.sin(a); inp.my = Math.cos(a); inp.run = !!opt.run && g.stack.length < 3; }
        const yaw = Math.atan2(fx - g.px, fy - g.py), pit = Math.atan2(fz - 1.5, D(fx, fy)); let dy = Math.atan2(Math.sin(yaw - g.yaw), Math.cos(yaw - g.yaw)), dp = pit - g.pitch; const v = opt.turn * dt, l = Math.hypot(dy, dp), k = l > v ? v / l : 1; g.yaw += dy * k; g.pitch += dp * k; const aimed = l < .06;
        if (cur.rub) { g.aimx = cur.x; g.aimz = cur.z; }
        if (target < 0 && aimed) { if (cur.hold) inp.hold = true; if (cur.press && wait <= 0) { inp.press = true; wait = .06 + opt.lag; think = wait; } }
      }
      // Pemain otomatis kadang maju-mundur di tempat saat memilih titik berdiri: kalau 1,5 detik tidak ke mana-mana, geser ke samping sebentar.
      if (steps % 90 === 0) { if (target >= 0 && note.px !== undefined && Math.hypot(g.px - note.px, g.py - note.py) < .15) lepas = 30; note.px = g.px; note.py = g.py; }
      if (lepas > 0) { lepas--; sisi = lepas ? sisi : -sisi; inp.mx = sisi; inp.my = -.5; inp.hold = inp.press = false; }
      g.step(dt, inp); for (const e of g.events.splice(0)) if (e.t === 'end' || e.t === 'fanblow' || e.t === 'sticker') note[e.t] = +(g.time).toFixed(1);
    }
    delete note.px; delete note.py;
    if (!g.complete) note.akhir = JSON.stringify({ cur: cur && [cur.tool, +cur.x.toFixed(2), +cur.y.toFixed(2), cur.z], me: [+g.px.toFixed(2), +g.py.toFixed(2)], t: g.target && [g.target.type, g.target.label, +g.target.x.toFixed(2), +g.target.y.toFixed(2)], stack: g.stack.length, kursi: !!g.chair, target });
    return { mode, ...opt, persen: g.percent, beres: `${g.doneCount}/${g.total}`, detik: +g.time.toFixed(1), koin: Math.round(g.coins), combo: g.bestCombo, bintang: g.stars, sisa: g.over && g.complete ? '' : JSON.stringify({ d: g.dust.filter(d => d.state !== 'beres').length, p: g.papers.filter(d => d.state !== 'beres').length, b: g.books.filter(d => d.state !== 'rak').length, c: g.chairs.filter(d => d.state !== 'rapi').length, s: g.scribbles.filter(d => !d.done).length }), note };
  }
  const pro = { run: true, turn: 7, lag: .12, sw: 1.6, fan: true }; return [play('kilat', pro), play('kilat', { ...pro, touch: true }), play('kilat', { ...pro, fan: false }), play('kilat', { run: false, turn: 2.6, lag: .45, sw: .3, fan: false }), play('santai', pro)];
});
for (const h of hasil) console.log(JSON.stringify(h)); const gagal = hasil.slice(0, 2).some(h => h.persen < 100) || hasil[4].beres !== '120/120'; const e = log.filter(l => !/stall/.test(l)); if (e.length) console.log(e.join('\n').slice(0, 2000)); await tutup(); console.log(gagal ? 'GAGAL' : 'LULUS'); process.exit(gagal ? 1 : 0);
