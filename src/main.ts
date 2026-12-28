import '@fontsource/baloo-2/latin-700.css'; import '@fontsource/baloo-2/latin-800.css'; import '@fontsource/atkinson-hyperlegible/latin-400.css'; import '@fontsource/atkinson-hyperlegible/latin-700.css'; import '@fontsource/schoolbell/latin-400.css';
import './style.css';
import { siapkanPasang } from './pasang';
import * as THREE from 'three';
import { Game, TOOLS, TOOL_NAME, Tool, TUNE, Input } from './sim/game';
import { EYE, LAYOUT as L, Mode, SHELF } from './sim/kelas7b';
import { World, loadAssets, V } from './view/world';
import { Hands } from './view/hands';
import { Sound } from './audio';
import { Controls } from './input';
import { persist, store } from './save';
import { HTML, stars, ICON } from './ui/screens';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
$('ui').innerHTML = HTML;
const stage = $('stage'), canvas = $<HTMLCanvasElement>('gl');
type Screen = 'judul' | 'peta' | 'mode' | 'main' | 'jeda' | 'nilai';
let screen: Screen = 'judul', game!: Game, world!: World, hands!: Hands, ink!: Uint8Array, before = '', mode: Mode = 'kilat', W = 1, H = 1, calmTimer = 0, pausedFrom: Screen = 'judul', ending = 0;
const sound = new Sound(), ctl = new Controls(canvas, $('stik'), $('stik').firstElementChild as HTMLElement, $('tombol'));
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.06; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.autoClear = false; renderer.info.autoReset = false;
const cam = new THREE.PerspectiveCamera(55, 1.6, 0.04, 40), S = store.set;

// ---------- ukuran layar dan mutu gambar
const GFX = { rendah: { dpr: 1, shadow: 1024 }, sedang: { dpr: 1.5, shadow: 1536 }, tinggi: { dpr: 2, shadow: 2048 } }; let gfx: keyof typeof GFX = S.gfx === 'auto' ? 'sedang' : S.gfx;
const vfov = (h: number) => (2 * Math.atan(Math.tan((h * Math.PI) / 360) / (16 / 9)) * 180) / Math.PI;
function layout() {
  const iw = innerWidth, ih = innerHeight; ctl.rotated = ctl.touch && ih > iw * 1.05; W = ctl.rotated ? ih : iw; H = ctl.rotated ? iw : ih;
  stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.transform = ctl.rotated ? `translateX(${iw}px) rotate(90deg)` : ''; stage.classList.toggle('kecil', H < 560 || W < 980); stage.classList.toggle('sentuh', ctl.touch);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, GFX[gfx].dpr)); renderer.setSize(W, H, false); cam.aspect = W / H; world?.fx.setHeight(H * renderer.getPixelRatio());
}
function setGfx(g: keyof typeof GFX) { gfx = g; if (world) { const s = world.sun.shadow; if (s.mapSize.x !== GFX[g].shadow) { s.mapSize.set(GFX[g].shadow, GFX[g].shadow); s.map?.dispose(); (s as any).map = null; } world.relight = 3; world.beams.visible = g !== 'rendah'; } layout(); }
addEventListener('resize', layout);

// ---------- pengaturan
function applySettings() {
  for (const k of ['sens', 'fov', 'sfx', 'mus', 'text'] as const) { $<HTMLInputElement>(k).value = String(S[k]); $(k + '-o').textContent = k === 'fov' ? S[k] + '°' : k === 'text' ? S[k] + '%' : String(S[k]); }
  $<HTMLInputElement>('calm').checked = S.calm; document.querySelectorAll<HTMLElement>('[data-gfx]').forEach(b => { b.classList.toggle('on', b.dataset.gfx === S.gfx); b.setAttribute('aria-pressed', String(b.dataset.gfx === S.gfx)); });
  stage.style.setProperty('--ts', String(S.text / 100)); sound.volume(S.sfx / 100, S.mus / 100);
}
for (const k of ['sens', 'fov', 'sfx', 'mus', 'text'] as const) $(k).addEventListener('input', e => { S[k] = +(e.target as HTMLInputElement).value; applySettings(); persist(); });
$('calm').addEventListener('change', e => { S.calm = (e.target as HTMLInputElement).checked; persist(); });
$('gfx').addEventListener('click', e => { const g = (e.target as HTMLElement).dataset.gfx as any; if (!g) return; S.gfx = g; if (g !== 'auto') setGfx(g); else { probe = []; } applySettings(); persist(); });

// ---------- pindah layar
function show(s: Screen) {
  screen = s; for (const id of ['judul', 'peta', 'mode', 'jeda', 'nilai']) $(id).classList.toggle('on', id === s || (id === 'judul' && s === 'jeda' && pausedFrom === 'judul')); $('hud').classList.toggle('on', s === 'main' || (s === 'jeda' && pausedFrom === 'main'));
  ctl.active = s === 'main'; if (s !== 'main') { ctl.unlock(); ctl.reset(); }
  if (s === 'judul' || s === 'peta' || s === 'mode') { sound.playMusic(true); $('skor').innerHTML = store.rounds ? `<span>Skor terbaik</span>${stars(store.stars, 24)}<b>${ICON.koin}${store.coins} koin</b>` : ''; $('bintang-kelas').innerHTML = stars(store.stars); const n = store.santai?.done.filter(k => k[0] !== 't').length || 0; $('maju').textContent = n + '/120'; $('btn-santai').textContent = n ? 'Lanjutkan' : 'Main Mode Santai'; }
}
function preview() { game = new Game('kilat', ink); world.attach(game); }
function start(m: Mode) {
  mode = m; ending = 0; if (m === 'santai' && store.santai && store.santai.done.filter(k => k[0] !== 't').length >= 120) store.santai = null;
  game = new Game(m, ink, 7, m === 'santai' ? store.santai : null); world.attach(game); before = photo(); world.sync(0);
  $('ikon-waktu').innerHTML = m === 'kilat' ? ICON.bel : ICON.daftar; $('waktu').classList.remove('urgent'); sound.playMusic(m === 'santai'); show('main'); if (ctl.touch) goFull(); ctl.lock(); $('klik').hidden = true;
  say(m === 'kilat' ? 'Selamat pagi, piket 7B. Bel masuk tiga menit lagi.' : 'Santai saja. Kelasnya tidak ke mana-mana.');
}
function goFull() { try { const p: any = (document.documentElement as any).requestFullscreen?.({ navigationUI: 'hide' }); p?.then?.(() => (window.screen as any).orientation?.lock?.('landscape')).catch?.(() => {}); } catch { /* tidak didukung */ } }
function pause() { if (screen !== 'main' || game.over) return; pausedFrom = 'main'; saveSantai(); $('jeda-j').textContent = 'Istirahat'; for (const b of ['b-ulang', 'b-keluar']) $(b).hidden = false; $('b-ulang').textContent = mode === 'kilat' ? 'Ulangi ronde' : 'Mulai dari awal'; $('b-ulang').dataset.sure = ''; $('b-lanjut').textContent = 'Lanjut'; show('jeda'); sound.sleep(true); }
function saveSantai() { if (mode === 'santai' && game && !game.over) { store.santai = game.save(); persist(); } }
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); sound.sleep(true); } else if (screen !== 'jeda') sound.sleep(false); }); addEventListener('pagehide', saveSantai);
ctl.onUnlock = () => pause(); ctl.onTouchMode = layout; $('jedab').addEventListener('click', pause);
$('ui').addEventListener('click', e => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-go]'); if (!b) return; sound.wake(); sound.click(); const go = b.dataset.go!;
  if (go === 'judul' || go === 'mode') show(go); else if (go === 'peta') { if (screen === 'nilai') preview(); show('peta'); } else if (go === 'kilat' || go === 'santai') start(go);
  else if (go === 'atur') { pausedFrom = 'judul'; $('jeda-j').textContent = 'Beberes'; $('b-ulang').hidden = $('b-keluar').hidden = true; $('b-lanjut').textContent = 'Selesai'; show('jeda'); }
  else if (go === 'lanjut') { sound.sleep(false); if (pausedFrom === 'main') { show('main'); ctl.lock(); } else show('judul'); }
  else if (go === 'ulang') { sound.sleep(false); if (mode === 'santai' && screen === 'jeda') { if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = 'Yakin? Ketuk lagi'; return; } } if (mode === 'santai') store.santai = null; start(mode); }
  else if (go === 'keluar') { sound.sleep(false); preview(); show('judul'); } else if (go === 'bagi') share();
});
$('alat').addEventListener('pointerdown', e => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-tool]'); if (b && ctl.active) { e.preventDefault(); game.setTool(b.dataset.tool as Tool); } }); $('tumpuk').addEventListener('click', () => ctl.active && game.putDown());
ctl.onKey = k => { if (screen === 'jeda' && (k === 'p')) { $('b-lanjut').click(); return; } if (screen !== 'main') return; if (k >= '1' && k <= '4') game.setTool(TOOLS[+k - 1]); else if (k === 'q') game.putDown(); else if (k === 'escape' || k === 'p') pause(); };
siapkanPasang();
ctl.onWheel = d => game.cycleTool(d);

// ---------- foto sebelum dan sesudah
const photoCam = new THREE.PerspectiveCamera(50, 1.25, 0.05, 40);
function photo() {
  V(4.65, 0.28, 1.62, photoCam.position); photoCam.lookAt(V(4.1, 6.6, 0.75)); photoCam.updateProjectionMatrix(); world.sun.shadow.needsUpdate = true; world.sync(0); renderer.setPixelRatio(1); renderer.setSize(960, 768, false); renderer.clear(); renderer.render(world.scene, photoCam); const u = canvas.toDataURL('image/jpeg', 0.86); layout(); return u;
}

// ---------- hud
let sayT = 0, hintT = 0; const last: Record<string, any> = {};
const put = (k: string, v: any, f: () => void) => { if (last[k] !== v) { last[k] = v; f(); } };
function say(t: string) { $('katat').textContent = t; $('kata').classList.add('on'); sayT = 4.2; sound.speaker(); }
function hint(key: string, desk: string, hp = desk) { if (store.hints.includes(key) || hintT > 0) return; store.hints.push(key); persist(); $('petunjuk').textContent = ctl.touch ? hp : desk; $('petunjuk').classList.add('on'); hintT = 5; }
function floatText(t: string) { const d = document.createElement('div'); d.className = 'naik'; d.textContent = t; $('hud').append(d); setTimeout(() => d.remove(), 900); }
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function hud(dt: number) {
  const g = game, kilat = mode === 'kilat', p = kilat ? g.percent : Math.floor((g.doneCount / g.total) * 100);
  put('p', p, () => { $('pct').textContent = p + '%'; $('pbar').style.width = p + '%'; }); const clock = kilat ? mmss(Math.ceil(g.left)) : `${g.doneCount}/${g.total}`; put('c', clock, () => ($('jam').textContent = clock)); put('u', kilat && g.left <= 30, () => $('waktu').classList.toggle('urgent', kilat && g.left <= 30));
  const cb = g.combo >= 5 ? `Combo ${g.combo}  ×${String(g.multiplier).replace('.', ',')}` : ''; put('cb', cb, () => { $('combo').hidden = !cb; $('combo').firstElementChild!.textContent = cb; }); if (cb) ($('combo').lastElementChild as HTMLElement).style.width = (g.comboLeft / TUNE.combo) * 100 + '%';
  const t = g.target, label = t?.label || ''; put('t', label + (t?.verb || ''), () => { $('aksi').hidden = !label; if (t) { $('aksi').children[0].textContent = t.verb; $('aksi').children[1].textContent = label; } }); put('k', !!t && !t.hint, () => $('titik').classList.toggle('kena', !!t && !t.hint));
  const need = t?.hint ? ({ paper: 'kantong', pile: 'kantong', dust: 'sapu', book: 'tangan', chair: 'tangan', scribble: 'lap' } as any)[t.type] : ''; put('n', need === g.tool ? '' : need || '', () => document.querySelectorAll<HTMLElement>('[data-tool]').forEach(b => b.classList.toggle('perlu', b.dataset.tool === need && need !== g.tool)));
  put('tool', g.tool, () => document.querySelectorAll<HTMLElement>('[data-tool]').forEach(b => { b.classList.toggle('on', b.dataset.tool === g.tool); b.setAttribute('aria-pressed', String(b.dataset.tool === g.tool)); }));
  put('bag', g.bag, () => { $('isi-kantong').textContent = stage.classList.contains('kecil') ? String(g.bag) : g.bag + '/10'; $('isi-kantong').classList.toggle('penuh', g.bag >= 10); });
  const st = g.stack.map(i => (i.kind === 'book' ? SHELF[i.row].color : '#d9d5c6')).join(); put('st', st, () => { $('tn').textContent = g.stack.length + '/5'; [...$('lapis').children].forEach((e, i) => { const c = st ? st.split(',')[i] : ''; e.className = c ? 'isi' : ''; (e as HTMLElement).style.background = c || ''; }); }); put('gy', g.wobble > 0.3, () => $('tumpuk').classList.toggle('goyang', g.wobble > 0.3)); put('fan', g.fan === 'derit', () => { $('peringatan').hidden = g.fan !== 'derit'; if (g.fan === 'derit') { hintT = 0; $('petunjuk').classList.remove('on'); } });
  const btn = !t || t.hint ? TOOL_NAME[g.tool] : ({ paper: 'Ambil', pile: 'Ambil', book: 'Ambil', chair: 'Angkat', slot: 'Taruh', shelf: 'Taruh', sampah: 'Buang', saklar: 'Matikan', scribble: 'Gosok', dust: g.tool === 'sapu' ? 'Sapu' : 'Lap' } as any)[t.type]; put('btn', btn + !!t?.hint, () => { $('tombol').textContent = btn; $('tombol').classList.toggle('redup', !t || !!t.hint); });
  $('klik').hidden = ctl.touch || ctl.locked || ctl.noLock || calmTimer < 0.6; calmTimer = !ctl.locked && !ctl.noLock && !ctl.touch ? calmTimer + dt : 0;
  if (sayT > 0 && (sayT -= dt) <= 0) $('kata').classList.remove('on'); if (hintT > 0 && (hintT -= dt) <= 0) $('petunjuk').classList.remove('on');
  if (t && g.time > 0.5) { if (t.type === 'dust') hint('debu', 'Pegang Sapu (1), lalu tahan klik kiri sambil menggeser pandangan di atas debu.', 'Pegang Sapu, lalu tahan tombol kuning sambil menggeser pandangan di atas debu.'); else if (t.type === 'paper' || t.type === 'pile') hint('kertas', 'Kertas dan tumpukan debu masuk Kantong (2). Penuh? Kosongkan di tempat sampah biru dekat pintu.', 'Kertas dan tumpukan debu masuk Kantong. Penuh? Kosongkan di tempat sampah biru dekat pintu.'); else if (t.type === 'scribble') hint('coret', 'Pegang Lap (3), lalu tahan klik kiri untuk menghapus coretan.', 'Pegang Lap, lalu tahan tombol kuning untuk menghapus coretan.'); else if (t.type === 'chair' || t.type === 'book') hint('barang', 'Pakai Tangan (4). Kursi dan buku pulang ke tempat yang menyala kuning.', 'Pakai Tangan. Kursi dan buku pulang ke tempat yang menyala kuning.'); }
}

// ---------- kejadian dari aturan main
const v = new THREE.Vector3();
function handle() {
  for (const e of game.events.splice(0)) switch (e.t) {
    case 'say': say(e.text); break;
    case 'done': { const i = e.item; sound.ting(e.combo); world.fx.spark(V(e.x, e.y, Math.max(0.1, e.z), v), 9); const w = ({ paper: 1, book: 2, chair: 1.5, scribble: 5, dust: i.state === 'beres' ? 1 : 3 } as any)[i.kind]; if (mode === 'kilat') floatText(`+${String(w).replace('.', ',')}%`); saveSantai(); break; }
    case 'bag': hands.bump(); sound.paper(); world.shadowSoon = true; if (e.item.kind === 'dust') world.fx.puff(V(e.item.px, e.item.py, 0.03, v), 5); break;
    case 'bagfull': sound.no(); $('petunjuk').textContent = 'Kantong penuh. Kosongkan di tempat sampah biru dekat pintu.'; $('petunjuk').classList.add('on'); hintT = 3.5; break;
    case 'pick': hands.bump(); e.item.kind === 'chair' ? sound.chair(false) : e.item.kind === 'book' ? sound.book() : sound.paper(); world.shadowSoon = true; break;
    case 'drop': sound[e.neat ? 'book' : 'thud'](); for (const i of e.items) world.toss(i, e.neat ? 0.3 : 0.6, e.neat ? 0.1 : 0.5, hands.handPoint(cam), e.neat ? 0 : 5); break;
    case 'place': sound.chair(true); world.toss(e.item, 0.28, 0.12, hands.handPoint(cam).setY(0.3)); break;
    case 'shelve': sound.book(); world.toss(e.item, 0.28, 0.05, hands.handPoint(cam)); break;
    case 'reject': sound.no(); $('petunjuk').textContent = `Bukan di sini. Buku ${game.stack.filter(i => i.kind === 'book').map((b: any) => b.code).join(', ')} punya rak yang menyala.`; $('petunjuk').classList.add('on'); hintT = 2.6; break;
    case 'empty': sound.dump(); hands.bump(); world.fx.puff(V(L.bin[0], L.bin[1], 0.45, v), 8, 0.12, 0.8); break;
    case 'pile': sound.whoosh(); world.fx.puff(V(e.item.px, e.item.py, 0.04, v), 12, 0.2, 0.6); world.shadowSoon = true; break;
    case 'bump': sound.thud(); if (!S.calm) shake = 1; if (game.stack.length < 3) say('Mejanya tidak salah, lho.'); break;
    case 'fanwarn': sound.creak(); say('Kipasnya bunyi. Saklarnya di dekat pintu.'); break;
    case 'fanblow': sound.whoosh(); for (const i of e.items) world.toss(i, 1.4, 1.1 + Math.random() * 0.5, undefined, 9); if (!e.items.length) world.fx.spark(V(4.5, 3.4, 1.6, v), 30); break;
    case 'sticker': say('Sigap sekali. Kertasnya selamat.'); if (!store.stickers.includes('Siaga Kipas')) store.stickers.push('Siaga Kipas'); persist(); break;
    case 'switch': sound.click(); break; case 'tool': sound.whoosh(); break; case 'urgent': sound.speaker(); break;
    case 'end': sound.bell(); ending = 1.9; ctl.active = false; ctl.unlock(); ctl.reset(); break;
  }
}
const UCAP = ['Ibu pura-pura belum lihat, ya.', 'Sudah kelihatan lantainya. Kemajuan.', 'Hampir kinclong. Tinggal sedikit lagi.', 'Ini kelas atau ruang pameran?'];
function results() {
  const g = game, kilat = mode === 'kilat', n = kilat ? g.stars : 3, coins = Math.round(g.coins), bonus = kilat && g.complete ? Math.floor(g.left) : 0, rekor = kilat && coins > store.coins; const after = photo();
  $<HTMLImageElement>('f-sebelum').src = before; $<HTMLImageElement>('f-sesudah').src = after; slide(50); store.rounds++; store.wallet += coins; if (kilat) { store.stars = Math.max(store.stars, n); store.coins = Math.max(store.coins, coins); } else store.santai = null; persist();
  $('n-bintang').innerHTML = kilat ? stars(n, 80) : ''; $('persen').textContent = (kilat ? g.percent : 100) + '%'; $('ucap').innerHTML = `“${kilat ? UCAP[n] : 'Seratus dua puluh barang. Ibu sampai terharu.'}”<br><small>Bu Endang, guru piket</small>`; $('n-stiker').innerHTML = g.sticker ? '<div class="stiker">Stiker: Siaga Kipas</div>' : '';
  $('rinci').innerHTML = `<div><span>Kebersihan × combo</span><strong>${coins - bonus} koin</strong></div>` + (kilat ? (g.complete ? `<div><span>Sisa waktu ${mmss(g.left)}</span><strong>+${bonus} koin</strong></div>` : `<div><span>Combo terpanjang</span><strong>${g.bestCombo}</strong></div>`) : `<div><span>Lama beberes</span><strong>${mmss(g.time)}</strong></div>`) + `<div class="tot"><span>Total${rekor ? ', rekor baru' : ''}</span><span class="num">${ICON.koin}${coins}</span></div>`; $('b-bagi').textContent = 'Bagikan'; show('nilai'); sound.fanfare(n);
}
const slide = (p: number) => { $<HTMLInputElement>('geser').value = String(p); $('garis').style.left = p + '%'; $('f-sebelum').style.clipPath = `inset(0 ${100 - p}% 0 0)`; }; $('geser').addEventListener('input', e => slide(+(e.target as HTMLInputElement).value));
async function share() { const g = game, t = mode === 'kilat' ? `Aku membereskan Kelas 7B sampai ${g.percent}% dan dapat ${g.stars} dari 3 bintang di Beberes. Berani lebih bersih?` : `Aku membereskan 120 barang di Kelas 7B dalam ${mmss(g.time)} di Beberes.`; let ok = false; try { await navigator.clipboard.writeText(t); ok = true; } catch { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); try { ok = document.execCommand('copy'); } catch { /* ditolak */ } a.remove(); } $('b-bagi').textContent = ok ? 'Teks tersalin' : 'Gagal menyalin'; }

// ---------- putaran utama
let shake = 0, acc = 0, prev = 0, probe: number[] | null = S.gfx === 'auto' ? [] : null, bobT = 0, kick = 0; const drv: { input: ((g: Game) => Input) | null; manual: boolean } = { input: null, manual: false };
function look(dt: number) { if (!ctl.active) { ctl.dx = ctl.dy = 0; return; } const s = 0.0009 + (S.sens / 100) * 0.0026; game.yaw += ctl.dx * s; game.pitch = Math.max(-1.45, Math.min(1.3, game.pitch - ctl.dy * s)); ctl.dx = ctl.dy = 0; void dt; }
function advance(dt: number) {
  acc = Math.min(0.1, acc + dt); let first = true;
  while (acc >= 1 / 60) { acc -= 1 / 60; const i = drv.input ? drv.input(game) : ctl.read(); if (!first) i.press = i.press || false; first = false; game.step(1 / 60, i); handle(); if (game.over) { acc = 0; break; } }
  if (game.workOn === 'lantai' && game.working && Math.random() < dt * 26) world.fx.puff(V(game.workX, game.workY, 0.02, v), 1, 0.12, 0.45);
}
function camera(dt: number) {
  const g = game; if (screen === 'main' || (screen === 'jeda' && pausedFrom === 'main') || ending > 0) {
    bobT += dt * g.speed * 2.3; kick += ((g.running ? 1 : 0) - kick) * Math.min(1, dt * 6); shake = Math.max(0, shake - dt * 4); const a = S.calm ? 0 : Math.min(1, g.speed / 5); V(g.px, g.py, EYE + Math.sin(bobT * 2) * 0.018 * a, cam.position); cam.rotation.set(g.pitch + shake * 0.02 * Math.sin(shake * 40), -g.yaw, Math.sin(bobT) * 0.004 * a + shake * 0.015 * Math.sin(shake * 31), 'YXZ'); cam.fov = vfov(S.fov + (S.calm ? 0 : kick * 4)); cam.clearViewOffset();
  } else { const t = performance.now() / 1000; V(4.6 + Math.sin(t * 0.17) * 0.25, 0.34, 1.62, cam.position); cam.lookAt(V(4.0 + Math.sin(t * 0.13) * 0.3, 6.6, 0.95)); cam.fov = vfov(84); if (screen === 'judul' || screen === 'jeda') cam.setViewOffset(W, H, -W * 0.19, 0, W, H); else cam.clearViewOffset(); }
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
function draw(dt: number) { camera(dt); world.sync(dt); renderer.info.reset(); renderer.clear(); renderer.render(world.scene, cam); if (screen === 'main' || (screen === 'jeda' && pausedFrom === 'main') || ending > 0) { hands.update(dt, game, cam, world.env, S.calm); renderer.clearDepth(); renderer.shadowMap.enabled = true; renderer.render(hands.scene, cam); } }
function frame(now: number) {
  if (drv.manual) return; requestAnimationFrame(frame); const dt = Math.min(0.1, (now - prev) / 1000 || 0.016); prev = now; tick(dt);
}
function tick(dt: number) {
  const hidden = screen === 'peta' || screen === 'mode' || screen === 'nilai'; if (screen === 'main' && !game.over) { look(dt); advance(dt); hud(dt); } if (ending > 0) { hud(dt); ending -= dt; if (ending <= 0) { ending = 0; results(); } }
  if (!hidden) draw(screen === 'jeda' && pausedFrom === 'main' ? 0 : dt);
  sound.update(dt, { sweep: +(game.working && game.workOn === 'lantai' && screen === 'main'), rub: +(game.working && game.workOn === 'papan' && screen === 'main'), combo: game.combo, wind: game.fan === 'tiup' && screen === 'main' ? 1 : 0, morning: screen === 'main' && mode === 'kilat' ? 0.15 + 0.85 * (1 - game.left / 180) : 0, speed: screen === 'main' ? game.speed : 0, run: game.running, playing: screen === 'main' });
  // pilih mutu gambar dari kelancaran di layar judul
  if (probe && !hidden && S.gfx === 'auto') { probe.push(dt); if (probe.length >= 100) { const a = probe.slice(25).sort((x, y) => x - y), m = a[a.length >> 1]; probe = null; if (m > 0.026) setGfx('rendah'); else if (m < 0.0185 && !ctl.touch) setGfx('tinggi'); } }
}
async function boot() {
  $('muati').style.width = '25%'; await new Promise(r => setTimeout(r, 30)); const A = await loadAssets(); $('muati').style.width = '65%'; await new Promise(r => setTimeout(r, 30));
  world = new World(A, renderer); hands = new Hands(A); ink = A.board.ink; game = new Game('kilat', ink); world.attach(game); await world.ready; layout(); applySettings(); setGfx(gfx); world.captureEnv(); $('muati').style.width = '90%'; await new Promise(r => setTimeout(r, 30));
  const messy = photo(); for (const id of ['foto-kelas', 'foto-kilat']) $<HTMLImageElement>(id).src = messy; hands.update(0.016, game, cam, world.env, true); renderer.compile(hands.scene, cam); $<HTMLImageElement>('foto-santai').src = cleanPhoto();
  show('judul'); world.relight = 3; $('muati').style.width = '100%'; $('muat').style.opacity = '0'; setTimeout(() => $('muat').remove(), 400); requestAnimationFrame(t => { prev = t; frame(t); });
}
function cleanPhoto() { const g = new Game('kilat', ink); for (const d of g.dust) d.state = 'beres'; g.floor.fill(0); g.board.fill(0); g.papers.forEach(p => (p.state = 'beres')); g.books.forEach(b => (b.state = 'rak')); g.scribbles.forEach(s => (s.done = true)); g.chairs.forEach(c => { c.state = 'rapi'; c.slot = c.id; c.x = g.slots[c.id].x; c.y = g.slots[c.id].y; c.rot = 0; c.tip = false; }); (g as any).recount(); world.attach(g); for (let i = 0; i < 40; i++) world.sync(0.1); const u = photo(); world.attach(game); return u; }
boot().catch(e => { console.error(e); $('muatt').textContent = 'Game gagal dimuat. Coba muat ulang halaman, atau pakai browser lain.'; });
if (import.meta.env.DEV || location.hash === '#uji') (window as any).beberes = { get game() { return game; }, get world() { return world; }, hands: () => hands, renderer, cam, tick, start, drv, ctl, TUNE, store, Game, ink: () => ink, screen: () => screen, photo, setGfx };
