// Ruang kelas: geometri dan cahaya hasil Blender, ditambah benda yang bergerak.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import glbUrl from '../assets/kelas7b.glb?inline';
import lmRoom from '../assets/lm_room.webp?inline';
import lmFurn from '../assets/lm_furn.webp?inline';
import lmInfo from '../assets/lm.json';
import { BOARD_H, BOARD_W, Book, Chair, FLOOR_H, FLOOR_W, Game, Paper, shelfSlotX } from '../sim/game';
import { LAYOUT as L, SHELF } from '../sim/kelas7b';
import * as T from './textures';

// AgX dengan kontras sedang-tinggi, sama seperti gambar konsep
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('// v = agxLook(v, look);',
  'color = pow( max( color, vec3( 0.0 ) ), vec3( 1.42 ) ); float agxL = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) ); color = agxL + 1.4 * ( color - agxL );');

export const V = (x: number, y: number, z: number, out = new THREE.Vector3()) => out.set(x, z, -y);
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
const SUN_DIR = V(0.8, 0.16, -0.37).normalize();
const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3();
type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number };
interface Fly { from: Pose; t: number; dur: number; arc: number; spin: number; hide?: boolean }

export interface Assets { nodes: Record<string, THREE.Mesh>; wood: THREE.Texture; noise: THREE.Texture; labels: THREE.Texture; board: ReturnType<typeof T.boardArt>; plain: THREE.MeshStandardMaterial; woodMat: THREE.MeshStandardMaterial; bookMat: THREE.MeshStandardMaterial; bookGeo: THREE.BufferGeometry }

export async function loadAssets(): Promise<Assets> {
  await Promise.all(['64px Schoolbell', '700 32px "Atkinson Hyperlegible"', '400 16px "Atkinson Hyperlegible"', '800 50px "Baloo 2"', '700 20px "Baloo 2"'].map(f => document.fonts.load(f)));
  const bin = Uint8Array.from(atob(glbUrl.slice(glbUrl.indexOf(',') + 1)), c => c.charCodeAt(0));
  const gltf = await new GLTFLoader().parseAsync(bin.buffer, ''), nodes: Record<string, THREE.Mesh> = {};
  gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(o => { if ((o as THREE.Mesh).isMesh) nodes[o.name] = o as THREE.Mesh; });
  const wood = T.woodTexture(), noise = T.noiseTexture(), labels = T.labelAtlas();
  const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), woodMat = new THREE.MeshStandardMaterial({ vertexColors: true, map: wood, roughness: 0.5 });
  const bookMat = new THREE.MeshStandardMaterial({ map: labels, vertexColors: true, roughness: 0.55 });
  bookMat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aLabel; attribute float isLabel;').replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = isLabel > 0.5 ? vMapUv + aLabel : vec2( 0.001, 0.999 );')
      .replace('#include <color_vertex>', '#include <color_vertex>\n #ifdef USE_INSTANCING_COLOR\n vColor.rgb = isLabel > 0.5 || color.r > 0.5 ? color.rgb : instanceColor.rgb;\n #endif');
  };
  return { nodes, wood, noise, labels, board: T.boardArt(), plain, woodMat, bookMat, bookGeo: bookGeometry() };
}

/** buku tegak: tebal x .044, dalam z .2, tinggi y .28; punggung di +z */
export const BOOK = { t: 0.044, d: 0.2, h: 0.28 };
function bookGeometry() {
  const pos: number[] = [], nor: number[] = [], col: number[] = [], uv: number[] = [], lab: number[] = [], idx: number[] = [];
  const box = (sx: number, sy: number, sz: number, x: number, y: number, z: number, c: number[]) => { const g = new THREE.BoxGeometry(sx, sy, sz), k = pos.length / 3, P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i) + x, P.getY(i) + y, P.getZ(i) + z); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(...c); uv.push(0, 0); lab.push(0); } for (const i of g.index!.array) idx.push(i + k); };
  const { t, d, h } = BOOK, COVER = [0.4, 1, 1], PAGE = [0.86, 0.82, 0.7];
  box(0.004, h, d, -t / 2, 0, 0, COVER); box(0.004, h, d, t / 2, 0, 0, COVER); box(t + 0.004, h, 0.005, 0, 0, d / 2, COVER); box(t - 0.004, h - 0.014, d - 0.014, 0, 0, 0, PAGE);
  const [lw, lh] = T.LABEL_SIZE; // label: teks sejajar tinggi buku
  const label = (c: number[][], n: number[]) => { const k = pos.length / 3; c.forEach(p => { pos.push(...p); nor.push(...n); col.push(1, 1, 1); lab.push(1); }); uv.push(0, lh, 0, 0, lw, 0, lw, lh); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const a = 0.045, b = t * 0.4, z = d / 2 + 0.0032; // punggung, dibaca dari atas ke bawah
  label([[b, a - 0.04, z], [-b, a - 0.04, z], [-b, -a - 0.04, z], [b, -a - 0.04, z]], [0, 0, 1]);
  const X = t / 2 + 0.0026; for (const s of [1, -1]) label([[s * X, 0.075, -s * 0.035], [s * X, 0.075, s * 0.035], [s * X, -0.055, s * 0.035], [s * X, -0.055, -s * 0.035]], [s, 0, 0]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('isLabel', new THREE.Float32BufferAttribute(lab, 1)); g.setIndex(idx); return g;
}
export function makeBooks(A: Assets, n: number) {
  const g = A.bookGeo.clone(); g.setAttribute('aLabel', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)); const m = new THREE.InstancedMesh(g, A.bookMat, n); m.frustumCulled = false; m.setColorAt(0, new THREE.Color()); return m;
}
const TINT = SHELF.map(s => [0, 0.12, -0.08].map(k => { const c = new THREE.Color(s.color), h = { h: 0, s: 0, l: 0 }; c.getHSL(h); return c.setHSL(h.h, Math.min(1, h.s * 1.25), h.l * (0.86 + k)); }));
export function setBook(m: THREE.InstancedMesh, i: number, b: Book) { m.setColorAt(i, TINT[b.row][b.slot % 3]); (m.geometry.attributes.aLabel as THREE.InstancedBufferAttribute).setXY(i, ...T.LABEL_UV(b.id)); m.instanceColor!.needsUpdate = true; m.geometry.attributes.aLabel.needsUpdate = true; }

export class World {
  scene = new THREE.Scene(); env: THREE.Texture | null = null; sun: THREE.DirectionalLight;
  private floorMask = new THREE.DataTexture(new Uint8Array(FLOOR_W * FLOOR_H), FLOOR_W, FLOOR_H, THREE.RedFormat); private boardMask = new THREE.DataTexture(new Uint8Array(BOARD_W * BOARD_H), BOARD_W, BOARD_H, THREE.RedFormat);
  private U = { uMask: { value: this.floorMask }, uBoard: { value: this.boardMask }, uNoise: { value: null as any }, uGrime: { value: 0.5 }, uArt: { value: null as any }, uThanks: { value: null as any }, uDone: { value: 0 }, uHaze: { value: 1 } };
  private papers: THREE.InstancedMesh; private books: THREE.InstancedMesh; private chairs: THREE.InstancedMesh; private ghosts: THREE.InstancedMesh; private blobs: THREE.InstancedMesh; private piles: THREE.InstancedMesh; private fans: THREE.Mesh[] = [];
  private frames: THREE.Mesh[] = []; private outline: THREE.Mesh; private outMat: THREE.MeshBasicMaterial; private hour!: THREE.Mesh; private minute!: THREE.Mesh; private led!: THREE.Mesh; private binRing: THREE.Mesh; private rocker!: THREE.Mesh;
  private fly = new Map<any, Fly>(); private pose = new Map<any, Pose>(); private fanSpeed = 0; private fanAngle = 0; private game: Game | null = null; private glint = 5; time = 0;
  fx: Fx;

  constructor(private A: Assets, private renderer: THREE.WebGLRenderer) {
    const { nodes } = A, sc = this.scene, U = this.U; U.uNoise.value = A.noise; U.uArt.value = A.board.art; U.uThanks.value = A.board.thanks;
    for (const t of [this.floorMask, this.boardMask]) { t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; }
    const wait: Promise<void>[] = []; const lm = (src: string) => { let ok!: () => void; wait.push(new Promise(r => (ok = r))); const t = new THREE.TextureLoader().load(src, () => ok(), undefined, () => ok()); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.channel = 1; t.anisotropy = 4; return t; };
    const lr = lm(lmRoom), lf = lm(lmFurn); this.ready = Promise.all(wait);
    const baked = (m: THREE.MeshStandardMaterial, furn: boolean, patch?: (s: any) => void) => {
      m.lightMap = furn ? lf : lr; m.lightMapIntensity = (furn ? lmInfo.furn : lmInfo.room) * 0.82;
      m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '')); patch?.(s); }; m.customProgramCacheKey = () => m.name; return m;
    };
    const put = (n: string, m: THREE.Material, cast = true) => { const o = nodes[n]; o.material = m; o.castShadow = cast; o.receiveShadow = true; o.matrixAutoUpdate = false; sc.add(o); return o; };
    const mat = (name: string, o: THREE.MeshStandardMaterialParameters) => { const m = new THREE.MeshStandardMaterial(o); m.name = name; return m; };
    put('wood', baked(mat('kayu', { vertexColors: true, map: A.wood, roughness: 0.48 }), true)); put('plain', baked(mat('polos', { vertexColors: true, roughness: 0.5 }), true));
    const world = (s: any) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = ( modelMatrix * vec4( position, 1.0 ) ).xyz;'); Object.assign(s.uniforms, U); };
    put('wall', baked(mat('dinding', { vertexColors: true, roughness: 0.7 }), false, s => { world(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform sampler2D uNoise;').replace('#include <color_fragment>', '#include <color_fragment>\n { vec2 q = vWP.xz * 0.31 + vWP.y * vec2( 0.23, 0.31 ); float n = texture2D( uNoise, q ).r; diffuseColor.rgb *= 0.86 + 0.24 * n; }'); }));
    // lantai: tegel, debu dari mask, dan pantulan jendela yang diproyeksikan ke kotak ruangan
    put('floor', baked(mat('lantai', { roughness: 0.2 }), false, s => {
      world(s);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform sampler2D uMask; uniform sampler2D uNoise; uniform float uGrime; float gDirt; float gMortar;')
        .replace('#include <map_fragment>', `
          vec2 fp = vec2( vWP.x, -vWP.z ); vec2 cell = floor( fp / 0.4 ), f = fract( fp / 0.4 ) * 0.4; vec2 aa = max( fwidth( fp ), vec2( 0.0008 ) );
          vec2 e = min( f, 0.4 - f ); gMortar = 1.0 - min( smoothstep( 0.0022, 0.0022 + aa.x, e.x ), smoothstep( 0.0022, 0.0022 + aa.y, e.y ) );
          float h = fract( sin( dot( cell, vec2( 12.98, 78.23 ) ) ) * 43758.5 );
          vec3 n1 = texture2D( uNoise, fp * 0.37 ).rgb, n2 = texture2D( uNoise, fp * 1.9 + 0.3 ).rgb;
          vec3 tile = mix( vec3( 0.70, 0.62, 0.47 ), vec3( 0.80, 0.74, 0.60 ), h ) * ( 0.9 + 0.2 * n2.g );
          tile = mix( tile, vec3( 0.2, 0.17, 0.12 ), gMortar * 0.8 );
          float m = texture2D( uMask, fp / vec2( 9.0, 7.0 ) ).r; float n = n1.r * 0.62 + n2.r * 0.38;
          gDirt = smoothstep( 0.08, 0.6, m * ( 0.3 + 1.4 * n ) );
          gDirt = max( gDirt, uGrime * ( 0.25 + 0.75 * smoothstep( 0.36, 0.62, n ) ) * 0.85 );
          float sp = texture2D( uNoise, fp * 5.3 ).g; vec3 dirt = mix( vec3( 0.13, 0.068, 0.022 ), vec3( 0.32, 0.195, 0.08 ), smoothstep( 0.3, 0.7, n2.r ) ) * ( 0.6 + 0.8 * sp ); float gr = texture2D( uNoise, fp * 11.0 + 0.4 ).g; dirt *= 1.0 - 0.75 * smoothstep( 0.66, 0.72, gr ) ;
          diffuseColor.rgb = mix( tile, dirt, gDirt * 0.9 );`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix( 0.16 + 0.1 * n2.g + 0.4 * gMortar, 0.96, smoothstep( 0.0, 0.45, gDirt ) );')
        .replace('#include <envmap_physical_pars_fragment>', THREE.ShaderChunk.envmap_physical_pars_fragment.replace('vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );',
          `{ vec3 a = ( vec3( 9.0, 3.2, 0.0 ) - vWP ) / reflectVec, b = ( vec3( 0.0, 0.0, -7.0 ) - vWP ) / reflectVec, c = max( a, b ); float t = min( min( c.x, c.y ), c.z ); reflectVec = normalize( vWP + reflectVec * t - vec3( 4.5, 1.5, -3.5 ) ); }
           vec4 envMapColor = textureLod( envMap, reflectVec, roughnessToMip( roughness ) ) * 2.3;`));
    }), false);
    put('board', baked(mat('papan', { roughness: 0.6 }), false, s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vB;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vB = vec2( ( position.x - 2.7 ) / 3.6, ( position.y - 0.995 ) / 1.25 );'); Object.assign(s.uniforms, U);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vB; uniform sampler2D uBoard, uNoise, uArt, uThanks; uniform float uDone, uHaze;').replace('#include <map_fragment>', `
        float k = texture2D( uBoard, vB ).r, n = texture2D( uNoise, vB * vec2( 1.4, 0.5 ) ).r, n2 = texture2D( uNoise, vB * vec2( 5.0, 2.0 ) ).r; vec4 art = texture2D( uArt, vB ); vec4 th = texture2D( uThanks, vB );
        diffuseColor.rgb = mix( vec3( 0.009, 0.062, 0.037 ), vec3( 0.013, 0.082, 0.049 ), n2 );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.36, 0.47, 0.41 ), smoothstep( 0.42, 0.85, n ) * 0.42 * k * uHaze );
        diffuseColor.rgb = mix( diffuseColor.rgb, art.rgb * 0.93, art.a * smoothstep( 0.05, 0.8, k ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, th.rgb * 0.93, th.a * uDone );`);
    }), false);
    const glass = nodes.glass; glass.material = new THREE.MeshStandardMaterial({ color: '#cfe6ea', transparent: true, opacity: 0.42, roughness: 0.08, envMapIntensity: 0.6, side: THREE.DoubleSide, depthWrite: false }); sc.add(glass);
    // luar jendela
    const out = new THREE.Mesh(new THREE.PlaneGeometry(26, 11), new THREE.MeshBasicMaterial({ map: T.outside(), color: new THREE.Color(3.2, 3.2, 3.2) })); out.position.set(-6, 1.6, -3.5); out.rotation.y = Math.PI / 2; sc.add(out); sc.background = new THREE.Color(1.6, 2.1, 2.3);
    const sun = (this.sun = new THREE.DirectionalLight(new THREE.Color(1, 0.84, 0.62), 11)); const c = V(4.5, 3.5, 1.2); sun.target.position.copy(c); sun.position.copy(c).addScaledVector(SUN_DIR, -9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -5.2, right: 5.2, top: 4, bottom: -4, near: 1, far: 18 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012; sun.shadow.radius = 1.6; sun.shadow.autoUpdate = false; sc.add(sun, sun.target);
    // benda berulang
    const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number, cast = true) => { const i = new THREE.InstancedMesh(g, m, n); i.castShadow = cast; i.receiveShadow = true; i.frustumCulled = false; for (let k = 0; k < n; k++) i.setMatrixAt(k, HIDE); sc.add(i); return i; };
    const paperMat = new THREE.MeshStandardMaterial({ color: '#f1eee4', roughness: 0.85, flatShading: true });
    this.papers = inst(nodes.paper.geometry, paperMat, 60); this.chairs = inst(nodes.chair.geometry, A.woodMat, 24); this.books = makeBooks(A, 60); this.books.castShadow = this.books.receiveShadow = true; sc.add(this.books);
    this.ghosts = inst(nodes.chair.geometry, new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: 0.35, depthWrite: false }), 24, false); this.ghosts.receiveShadow = false;
    const bg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); this.blobs = inst(bg, new THREE.MeshBasicMaterial({ map: T.dot(), color: '#120c06', transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), 24 + 60 + 60, false); this.blobs.receiveShadow = false; this.blobs.renderOrder = 1;
    const pg = new THREE.SphereGeometry(1, 28, 12, 0, 6.2832, 0, 1.5708), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i), n = 1 + 0.16 * Math.sin(x * 9 + z * 7) * Math.sin(z * 11 - x * 4); pp.setXYZ(i, x * n, y * n + 0.08 * Math.sin(x * 23) * Math.sin(z * 19), z * n); } pg.computeVertexNormals();
    this.piles = inst(pg, new THREE.MeshStandardMaterial({ color: '#6b5236', roughness: 1 }), 8);
    for (const [x, y] of L.fans) { const f = new THREE.Mesh(nodes.fan.geometry, A.plain); V(x, y, 2.68, f.position); f.castShadow = false; sc.add(f); this.fans.push(f); }
    // tulisan dan panel
    const plane = (w: number, h: number, map: THREE.Texture, x: number, y: number, z: number) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.8, envMapIntensity: 0.9 })); V(x, y, z, p.position); p.receiveShadow = true; sc.add(p); return p; };
    plane(0.7, 0.93, T.poster('jadwal'), 7.35, 6.985, 1.95); plane(0.63, 0.84, T.poster('bersih'), 1.7, 6.985, 1.95);
    SHELF.forEach((s, i) => plane(1.1, 0.069, T.strip(s.name, s.color, s.code === 'E' ? '#1b2f5e' : '#fff'), L.shelf.pos[0], L.shelf.pos[1] - 0.168, L.shelf.rowZ[i] - 0.036));
    // jam dinding menunjukkan waktu bel
    const hand = (w: number, h: number) => { const g = new THREE.BoxGeometry(w, h, 0.004).translate(0, h / 2 - 0.012, 0), m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: '#1b2f5e' })); V(L.clock[0], 6.94, L.clock[2], m.position); sc.add(m); return m; }; this.hour = hand(0.012, 0.085); this.minute = hand(0.008, 0.125);
    // saklar kipas dan lampunya
    this.rocker = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.055, 0.04), new THREE.MeshStandardMaterial({ color: '#dfe3dd', roughness: 0.4 })); V(L.switch[0] - 0.008, L.switch[1], L.switch[2], this.rocker.position); sc.add(this.rocker);
    this.led = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.155, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 1, 0.6), transparent: true, side: THREE.DoubleSide })); V(L.switch[0] - 0.02, L.switch[1], L.switch[2], this.led.position); this.led.rotation.y = -Math.PI / 2; sc.add(this.led);
    // penanda
    const glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.35, 0.06) });
    SHELF.forEach((_, i) => { const w = 1.17, h = 0.35, t = 0.013, sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); const ho = new THREE.Path(); ho.moveTo(-w / 2 + t, t); ho.lineTo(-w / 2 + t, h - t); ho.lineTo(w / 2 - t, h - t); ho.lineTo(w / 2 - t, t); sh.holes.push(ho); const f = new THREE.Mesh(new THREE.ShapeGeometry(sh), glow); V(L.shelf.pos[0], L.shelf.pos[1] - 0.171, L.shelf.rowZ[i], f.position); f.visible = false; sc.add(f); this.frames.push(f); });
    this.binRing = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.009, 8, 48).rotateX(Math.PI / 2), glow); V(L.bin[0], L.bin[1], 0.44, this.binRing.position); sc.add(this.binRing);
    this.outMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.35, 0.06), side: THREE.BackSide }); this.outMat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize( normal + normalize( position + vec3( 0.0001 ) ) * 0.4 ) * uW;').replace('#include <common>', '#include <common>\nuniform float uW;'); s.uniforms.uW = this.outW; };
    this.outline = new THREE.Mesh(nodes.paper.geometry, this.outMat); this.outline.matrixAutoUpdate = false; this.outline.visible = false; this.outline.frustumCulled = false; sc.add(this.outline);
    // berkas cahaya dari jendela
    const bp: number[] = [], bi: number[] = [], ba: number[] = []; for (const [a, b] of L.windows) for (let k = 0; k < 5; k++) { const z = 1.05 + k * 0.3, len = z / 0.37, i = bp.length / 3; for (const [y, t] of [[a, 0], [b, 0], [b, len], [a, len]]) { const p = V(0.8 * t, y + 0.16 * t, z - 0.37 * t); bp.push(p.x, Math.max(0.01, p.y), p.z); ba.push(t ? 0 : 1); } bi.push(i, i + 1, i + 2, i, i + 2, i + 3); }
    const bgm = new THREE.BufferGeometry(); bgm.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); bgm.setAttribute('a', new THREE.Float32BufferAttribute(ba, 1)); bgm.setIndex(bi);
    this.beams = new THREE.Mesh(bgm, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute float a; varying float v; void main(){ v = a; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: 'varying float v; void main(){ gl_FragColor = vec4( vec3( 1.0, 0.86, 0.62 ) * 0.032 * v, 1.0 ); }' })); this.beams.renderOrder = 5; sc.add(this.beams);
    this.fx = new Fx(sc);
  }
  ready!: Promise<unknown>; beams: THREE.Mesh; relight = 3; private outW = { value: 0.01 };

  /** pantulan ruangan diambil sekali dari kelas itu sendiri */
  captureEnv() {
    const keep = [this.beams, this.fx.group, this.outline, this.binRing, this.led]; keep.forEach(o => (o.visible = false)); this.scene.environment = null; const g = this.U.uGrime.value; this.U.uGrime.value = 0.15;
    const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.CubeCamera(0.05, 60, rt); cam.position.set(4.5, 1.5, -3.5); this.sun.shadow.needsUpdate = true;
    const hemi = new THREE.HemisphereLight('#fff6e6', '#b9a888', 3); this.scene.add(hemi); cam.update(this.renderer, this.scene); this.scene.remove(hemi);
    const pm = new THREE.PMREMGenerator(this.renderer); this.env?.dispose(); this.env = pm.fromCubemap(rt.texture).texture; this.scene.environment = this.env; this.scene.environmentIntensity = 0.72; rt.dispose(); keep.forEach(o => (o.visible = true)); this.U.uGrime.value = g;
  }

  attach(g: Game) {
    this.game = g; this.fly.clear(); this.pose.clear(); this.fanSpeed = 0; this.U.uDone.value = 0; this.U.uGrime.value = 0.55 * (1 - g.doneCount / g.total); this.fx.clear();
    g.books.forEach((b, i) => setBook(this.books, i, b)); for (let i = 0; i < 60; i++) if (!g.papers[i]) this.papers.setMatrixAt(i, HIDE); this.scene.userData.g = g; this.sun.shadow.needsUpdate = true; g.floorDirty = g.boardDirty = true; this.sync(0);
  }
  /** animasi lengkung dari pose lama (atau titik tertentu) ke pose baru */
  toss(item: any, dur = 0.35, arc = 0.3, from?: THREE.Vector3, spin = 0) { const p = this.pose.get(item); if (!p) return; const f = { ...p }; if (from) { f.x = from.x; f.y = from.y; f.z = from.z; } this.fly.set(item, { from: f, t: 0, dur, arc, spin }); }

  private want(i: any): Pose | null {
    if (i.kind === 'paper') { const p = i as Paper; return p.state !== 'lantai' ? null : { x: p.x, y: p.z + p.size * 0.82, z: -p.y, rx: p.rot, ry: p.rot * 1.7, rz: 0, s: p.size }; }
    if (i.kind === 'book') { const b = i as Book; if (b.state === 'tangan') return null; const s = 0.95 + ((b.slot * 7 + b.row * 3) % 5) * 0.03; return b.state === 'rak' ? { x: shelfSlotX(b.slot), y: L.shelf.rowZ[b.row] + (BOOK.h * s) / 2 + 0.002, z: -(L.shelf.pos[1] - 0.03), rx: 0, ry: 0, rz: 0, s } : { x: b.x, y: b.z + BOOK.t / 2 + 0.003, z: -b.y, rx: 0, ry: b.rot, rz: Math.PI / 2, s }; }
    const c = i as Chair; return c.state === 'dibawa' ? null : { x: c.x, y: c.tip ? 0.19 : 0, z: -c.y, rx: c.tip ? 1.52 : 0, ry: c.rot, rz: 0, s: 1 };
  }
  private place(i: any, dt: number, out: THREE.Matrix4): Pose | null {
    let w = this.want(i); if (!w) { this.fly.delete(i); return null; } this.pose.set(i, w); const f = this.fly.get(i);
    if (f) { f.t += dt / f.dur; if (f.t >= 1) { this.fly.delete(i); this.shadowSoon = true; } else { const k = f.t * f.t * (3 - 2 * f.t), a = f.from, L1 = (u: number, v: number) => u + (v - u) * k; w = { x: L1(a.x, w.x), y: L1(a.y, w.y) + Math.sin(f.t * Math.PI) * f.arc, z: L1(a.z, w.z), rx: L1(a.rx, w.rx) + f.spin * (1 - k), ry: L1(a.ry, w.ry), rz: L1(a.rz, w.rz) + f.spin * (1 - k), s: L1(a.s, w.s) }; } }
    out.compose(p3.set(w.x, w.y, w.z), q4.setFromEuler(e4.set(w.rx, w.ry, w.rz, 'YXZ')), s3.setScalar(w.s)); return w;
  }
  shadowSoon = false; private shadowT = 0;

  sync(dt: number) {
    const g = this.game; if (!g) return; this.time += dt; let bi = 0;
    const blob = (x: number, y: number, z: number, s: number) => { m4.makeScale(s, 1, s).setPosition(x, y, z); this.blobs.setMatrixAt(bi++, m4); };
    for (const p of g.papers) { const w = this.place(p, dt, m4); this.papers.setMatrixAt(p.id, w ? m4 : HIDE); if (w && w.y < 0.12) blob(w.x, 0.004, w.z, w.s * 3.6); }
    g.books.forEach((b, i) => { const w = this.place(b, dt, m4); this.books.setMatrixAt(i, w ? m4 : HIDE); if (w && w.y < 0.05) blob(w.x, 0.004, w.z, 0.44); });
    for (const c of g.chairs) { const w = this.place(c, dt, m4); this.chairs.setMatrixAt(c.id, w ? m4 : HIDE); if (w) blob(w.x, 0.005, w.z, 0.72); }
    this.blobs.count = bi; const used = new Set(g.chairs.filter(c => c.state === 'rapi').map(c => c.slot));
    g.slots.forEach((s, i) => { if (g.chair && !used.has(i)) { m4.makeTranslation(s.x, 0, -s.y); this.ghosts.setMatrixAt(i, m4); } else this.ghosts.setMatrixAt(i, HIDE); }); (this.ghosts.material as THREE.MeshBasicMaterial).opacity = 0.32 + 0.14 * Math.sin(this.time * 5); this.ghosts.visible = !!g.chair;
    for (let i = 0; i < 8; i++) { const d = g.dust[i]; if (d?.state === 'tumpukan') { m4.makeScale(0.15, 0.055, 0.13).setPosition(d.px, 0, -d.py); this.piles.setMatrixAt(i, m4); } else this.piles.setMatrixAt(i, HIDE); }
    for (const m of [this.papers, this.books, this.chairs, this.blobs, this.ghosts, this.piles]) m.instanceMatrix.needsUpdate = true;
    // bayangan hanya dihitung ulang saat ada benda pindah
    this.shadowT -= dt; if ((this.shadowSoon || this.fly.size) && this.shadowT <= 0) { this.sun.shadow.needsUpdate = true; this.shadowSoon = false; this.shadowT = 0.12; } if (this.relight > 0) { this.relight--; this.sun.shadow.needsUpdate = true; }
    if (g.floorDirty) { const d = this.floorMask.image.data as Uint8Array; for (let i = 0; i < d.length; i++) d[i] = g.floor[i]; this.floorMask.needsUpdate = true; g.floorDirty = false; }
    if (g.boardDirty) { const d = this.boardMask.image.data as Uint8Array; for (let i = 0; i < d.length; i++) d[i] = g.board[i]; this.boardMask.needsUpdate = true; g.boardDirty = false; }
    const k = Math.min(1, dt * 2.5); this.U.uGrime.value += (0.55 * (1 - g.percentRaw / (g.mode === 'kilat' ? 1000 : 2600)) * (g.complete ? 0 : 1) - this.U.uGrime.value) * (dt ? k : 0); const bd = g.scribbles.every(s => s.done); this.U.uHaze.value += ((bd ? 0 : 1) - this.U.uHaze.value) * (dt ? k : 1); this.U.uDone.value += ((g.complete ? 1 : 0) - this.U.uDone.value) * (dt ? k : 1);
    // kipas, jam, penanda
    const fs = g.fan === 'tiup' ? 15 : g.fan === 'derit' ? 3 : 0; this.fanSpeed += (fs - this.fanSpeed) * Math.min(1, dt * 1.2); this.fanAngle += this.fanSpeed * dt; this.fans.forEach((f, i) => { f.rotation.y = this.fanAngle * (i ? 1 : 1.04) + 0.3 + i; f.rotation.z = g.fan === 'derit' ? Math.sin(this.time * 34) * 0.018 : 0; });
    if (g.fan === 'derit') g.papers.forEach(p => { if (p.state === 'lantai' && p.z < 0.1) { this.papers.getMatrixAt(p.id, m4); m4.elements[12] += Math.sin(this.time * 47 + p.id) * 0.006; m4.elements[13] += Math.abs(Math.sin(this.time * 31 + p.id)) * 0.008; this.papers.setMatrixAt(p.id, m4); } });
    this.led.visible = g.fan === 'derit' || g.fan === 'tiup'; this.led.scale.setScalar(1 + 0.12 * Math.sin(this.time * 9)); this.rocker.rotation.z = g.fan === 'derit' || g.fan === 'tiup' ? 0.18 : -0.18;
    const left = g.mode === 'kilat' ? g.left : 0, now = g.mode === 'kilat' ? 420 - left / 60 : (() => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); })(); this.minute.rotation.z = -((now % 60) / 60) * 6.2832; this.hour.rotation.z = -((now % 720) / 720) * 6.2832;
    this.frames.forEach((f, r) => { f.visible = g.stack.some(i => i.kind === 'book' && i.row === r); f.scale.setScalar(1 + 0.006 * Math.sin(this.time * 6)); }); this.binRing.visible = g.bag >= 10 || g.stack.some(i => i.kind === 'paper');
    this.highlight(g); this.fx.step(dt, this.time);
    // petunjuk kilau di atas 90%
    this.glint -= dt; if (this.glint <= 0) { this.glint = 5; if (g.percentRaw > (g.mode === 'kilat' ? 900 : 2300) && !g.over) this.sparkRest(g); }
  }
  private sparkRest(g: Game) {
    const s = (x: number, y: number, z: number) => this.fx.spark(V(x, y, z, p3), 4);
    g.papers.forEach(p => p.state === 'lantai' && s(p.x, p.y, p.z + 0.1)); g.books.forEach(b => b.state === 'lantai' && s(b.x, b.y, b.z + 0.1)); g.chairs.forEach(c => c.state === 'miring' && s(c.x, c.y, 0.6)); g.scribbles.forEach(q => !q.done && s(q.x, 6.9, q.z));
    g.dust.forEach(d => { if (d.state === 'tumpukan') s(d.px, d.py, 0.12); else if (d.state === 'kotor') { let bx = d.x, by = d.y, m = 0; for (const c of d.cells) if (g.floor[c] > m) { m = g.floor[c]; bx = ((c % FLOOR_W) / FLOOR_W) * 9; by = (((c / FLOOR_W) | 0) / FLOOR_H) * 7; } s(bx, by, 0.1); } });
  }
  private highlight(g: Game) {
    const t = g.target, o = this.outline; o.visible = false; if (!t || t.hint) return; const show = (geo: THREE.BufferGeometry, src: THREE.InstancedMesh, i: number, w: number) => { o.geometry = geo; src.getMatrixAt(i, o.matrix); o.matrixWorldNeedsUpdate = true; this.outW.value = w; o.visible = true; };
    if (t.type === 'paper') show(this.papers.geometry, this.papers, t.ref.id, 0.13); else if (t.type === 'book') show(this.A.bookGeo, this.books, t.ref.id, 0.007); else if (t.type === 'chair') show(this.chairs.geometry, this.chairs, t.ref.id, 0.009); else if (t.type === 'pile') show(this.piles.geometry, this.piles, t.ref.id, 0.09);
  }
}

/** partikel: debu, kilau, dan debu melayang di cahaya */
export class Fx {
  group = new THREE.Group(); private N = 260; private P: { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; s: number; g: number }[] = []; private pts: THREE.Points; private stars: THREE.Points; private motes: THREE.Points; private S: any[] = [];
  constructor(scene: THREE.Scene) {
    const mk = (n: number, map: THREE.Texture, color: string | THREE.Color, add: boolean) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('sz', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('al', new THREE.BufferAttribute(new Float32Array(n), 1)); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { map: { value: map }, col: { value: new THREE.Color(color) }, h: { value: 700 } }, vertexShader: 'attribute float sz; attribute float al; varying float v; uniform float h; void main(){ v = al; vec4 p = modelViewMatrix * vec4( position, 1.0 ); gl_Position = projectionMatrix * p; gl_PointSize = min( 90.0, sz * h * projectionMatrix[1][1] * 0.5 / max( 0.1, -p.z ) ); }', fragmentShader: 'uniform sampler2D map; uniform vec3 col; varying float v; void main(){ float a = texture2D( map, gl_PointCoord ).a * v; if ( a < 0.004 ) discard; gl_FragColor = vec4( col, a ); }' }); const p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; this.group.add(p); return p; };
    this.pts = mk(this.N, T.dot(), '#b59c78', false); this.stars = mk(90, T.star(), '#ffe58a', true); this.motes = mk(130, T.dot(), '#fff0d0', true); scene.add(this.group);
    const p = this.motes.geometry.attributes.position; for (let i = 0; i < 130; i++) p.setXYZ(i, Math.random() * 5.5, 0.2 + Math.random() * 2, -Math.random() * 7);
  }
  setHeight(h: number) { for (const p of [this.pts, this.stars, this.motes]) (p.material as THREE.ShaderMaterial).uniforms.h.value = h; }
  clear() { this.P = []; this.S = []; }
  puff(p: THREE.Vector3, n = 3, spread = 0.12, up = 0.35) { for (let i = 0; i < n && this.P.length < this.N; i++) this.P.push({ x: p.x + (Math.random() - 0.5) * spread * 2, y: p.y + 0.02, z: p.z + (Math.random() - 0.5) * spread * 2, vx: (Math.random() - 0.5) * 0.7, vy: Math.random() * up, vz: (Math.random() - 0.5) * 0.7, t: 0, life: 0.5 + Math.random() * 0.6, s: 0.05 + Math.random() * 0.12, g: 0.3 }); }
  spark(p: THREE.Vector3, n = 10) { for (let i = 0; i < n && this.S.length < 90; i++) this.S.push({ x: p.x + (Math.random() - 0.5) * 0.25, y: p.y + (Math.random() - 0.3) * 0.2, z: p.z + (Math.random() - 0.5) * 0.25, vx: (Math.random() - 0.5) * 0.5, vy: 0.15 + Math.random() * 0.5, vz: (Math.random() - 0.5) * 0.5, t: -Math.random() * 0.15, life: 0.7 + Math.random() * 0.4, s: 0.05 + Math.random() * 0.06, g: 0.5 }); }
  step(dt: number, time: number) {
    const run = (L1: any[], pts: THREE.Points, a: number, grow: number) => { const g = pts.geometry, p = g.attributes.position, s = g.attributes.sz, l = g.attributes.al; let n = 0; for (let i = L1.length - 1; i >= 0; i--) { const q = L1[i]; q.t += dt; if (q.t > q.life) { L1.splice(i, 1); continue; } if (q.t > 0) { q.vy -= q.g * dt; q.vx *= 1 - dt * 2.5; q.vz *= 1 - dt * 2.5; q.x += q.vx * dt; q.y = Math.max(0.01, q.y + q.vy * dt); q.z += q.vz * dt; } const k = Math.max(0, q.t) / q.life; p.setXYZ(n, q.x, q.y, q.z); s.setX(n, q.s * (1 + k * grow)); l.setX(n, q.t < 0 ? 0 : a * Math.sin(Math.min(1, k * 1.15 + 0.12) * Math.PI)); n++; } g.setDrawRange(0, n); p.needsUpdate = s.needsUpdate = l.needsUpdate = true; };
    run(this.P, this.pts, 0.34, 1.6); run(this.S, this.stars, 1, 0);
    const g = this.motes.geometry, p = g.attributes.position, s = g.attributes.sz, l = g.attributes.al; for (let i = 0; i < p.count; i++) { let x = p.getX(i) + Math.sin(time * 0.3 + i) * dt * 0.03 + dt * 0.012, y = p.getY(i) + Math.sin(time * 0.21 + i * 2.1) * dt * 0.02; if (x > 5.5) x = 0.05; p.setXYZ(i, x, y, p.getZ(i) + Math.cos(time * 0.24 + i) * dt * 0.025); s.setX(i, 0.007 + (i % 5) * 0.002); const beam = y < 2.4 - x * 0.46 && y > 0.95 - x * 0.46 ? 1 : 0.1; l.setX(i, beam * (0.45 + 0.35 * Math.sin(time * 0.8 + i * 3))); } p.needsUpdate = s.needsUpdate = l.needsUpdate = true;
  }
}
