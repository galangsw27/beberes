// Tangan pemain dan alatnya, digambar di lapisan terpisah di atas ruangan.
import * as THREE from 'three';
import { Book, EYE_H, Game, Holdable } from './hands-types';
import { LAYOUT as L } from '../sim/kelas7b';
import { Assets, BOOK, V, makeBooks, setBook } from './world';

const HIDE = new THREE.Matrix4().makeScale(0, 0, 0), UP = new THREE.Vector3(0, 1, 0);
export class Hands {
  scene = new THREE.Scene(); private rig = new THREE.Group(); private broom: THREE.Mesh; private cloth: THREE.Mesh; private bag = new THREE.Group(); private sack: THREE.Mesh; private hold: THREE.Mesh; private stack = new THREE.Group(); private books: THREE.InstancedMesh; private papers: THREE.InstancedMesh; private chair: THREE.Mesh;
  private show: Record<string, number> = { sapu: 0, kantong: 0, lap: 0, tangan: 0 }; private work = 0; private bob = 0; private kick = 0; private heights: number[] = []; private fill = 0; private t = 0;
  private foot = new THREE.Vector3(); private cp = new THREE.Vector3();
  constructor(A: Assets) {
    const mesh = (n: string, m: THREE.Material) => { const o = new THREE.Mesh(A.nodes[n].geometry, m); o.frustumCulled = false; return o; };
    this.broom = mesh('broom', new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })); this.cloth = mesh('cloth', new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); this.scene.add(this.broom, this.cloth);
    this.sack = mesh('bag', new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, side: THREE.DoubleSide })); this.bag.add(mesh('baghand', A.plain), this.sack); this.hold = mesh('hold', A.plain); this.books = makeBooks(A, 5); this.papers = new THREE.InstancedMesh(A.nodes.paper.geometry, new THREE.MeshStandardMaterial({ color: '#f1eee4', roughness: 0.85, flatShading: true }), 5); this.papers.frustumCulled = false; this.stack.add(this.hold, this.books, this.papers);
    this.chair = mesh('chair', A.woodMat); this.rig.add(this.bag, this.stack, this.chair); this.scene.add(this.rig);
    const s = new THREE.DirectionalLight(new THREE.Color(1, 0.88, 0.72), 2.3); s.position.set(-4, 3.5, 1.5); const f = new THREE.DirectionalLight('#dfe9ff', 0.25); f.position.set(3, 2, 4); this.scene.add(s, f);
  }
  bump() { this.kick = 1; }
  /** posisi tujuan untuk benda yang diambil, di koordinat dunia */
  handPoint(cam: THREE.Camera) { return new THREE.Vector3(0.12, -0.35, -0.7).applyMatrix4(cam.matrixWorld); }

  update(dt: number, g: Game, cam: THREE.PerspectiveCamera, env: THREE.Texture | null, calm: boolean) {
    this.scene.environment = env; this.scene.environmentIntensity = 0.55; this.t += dt; const t = this.t; this.kick = Math.max(0, this.kick - dt * 3.5);
    for (const k in this.show) this.show[k] += ((k === g.tool ? 1 : 0) - this.show[k]) * Math.min(1, dt * 14);
    this.work += ((g.workOn ? 1 : 0) - this.work) * Math.min(1, dt * 12); this.bob += dt * g.speed * 2.3; const amp = Math.min(1, g.speed / 5) * (calm ? 0.35 : 1);
    const bx = Math.sin(this.bob) * 0.012 * amp, by = -Math.abs(Math.cos(this.bob)) * 0.016 * amp + Math.sin(t * 1.6) * 0.0025; cam.updateMatrixWorld(); this.rig.matrixAutoUpdate = false; this.rig.matrix.copy(cam.matrixWorld); this.rig.matrixWorldNeedsUpdate = true; this.cp.setFromMatrixPosition(cam.matrixWorld);
    const portraitish = Math.min(1, cam.aspect / 1.6);
    // sapu: ujung ijuk mengikuti lantai yang dibidik
    this.broom.visible = this.show.sapu > 0.03; if (this.broom.visible) {
      const f = new THREE.Vector3(Math.sin(g.yaw), 0, -Math.cos(g.yaw)), r = new THREE.Vector3(Math.cos(g.yaw), 0, Math.sin(g.yaw));
      const rest = this.cp.clone().addScaledVector(f, 1.35).addScaledVector(r, 0.12 + bx * 3).setY(0.16 + by * 2 + 0.1 * Math.sin(this.bob * 2) * amp * 0.3); const aim = g.floorAim(), target = g.workOn === 'papan' ? V(g.workX, g.workY - 0.02, g.workZ) : V(g.workOn ? g.workX : aim[0], g.workOn ? g.workY : aim[1], 0.0);
      const goal = rest.lerp(target, g.workOn ? 1 : 0.0); if (!g.workOn) goal.y = 0.13 + by; this.foot.lerp(goal, this.foot.distanceTo(goal) > 2.5 ? 1 : Math.min(1, dt * (g.workOn ? 26 : 10)));
      const hand = this.cp.clone().addScaledVector(f, 0.42 + bx).addScaledVector(r, 0.46 * portraitish + (g.workOn ? Math.sin(t * 8.5) * 0.025 : 0)).add(new THREE.Vector3(0, -0.43 + by - (1 - this.show.sapu) * 0.9 + (g.workOn === 'papan' ? -0.1 : 0), 0));
      const Y = hand.sub(this.foot).normalize(), X = UP.clone().cross(Y).normalize(), Z = X.clone().cross(Y); this.broom.matrixAutoUpdate = false; this.broom.matrix.makeBasis(X, Y, Z).setPosition(this.foot); this.broom.matrixWorldNeedsUpdate = true;
    } else this.foot.set(0, -9, 0);
    // lap: menempel di papan atau lantai saat menggosok
    this.cloth.visible = this.show.lap > 0.03; if (this.cloth.visible) {
      const rest = new THREE.Matrix4().compose(new THREE.Vector3(0.24 * portraitish + bx, -0.21 + by - (1 - this.show.lap) * 0.5, -0.56), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.5, -0.35, 0.25)), new THREE.Vector3(1, 1, 1)).premultiply(cam.matrixWorld), a = new THREE.Vector3(), qa = new THREE.Quaternion(), s = new THREE.Vector3(); rest.decompose(a, qa, s);
      if (this.work > 0.02 && this.last) { const b = V(this.last[0], this.last[1] - (this.last[3] ? 0.012 : 0), this.last[2] + (this.last[3] ? 0 : 0.012)), qb = new THREE.Quaternion().setFromEuler(this.last[3] ? new THREE.Euler(0, 0, 0.1) : new THREE.Euler(-Math.PI / 2, 0, -g.yaw, 'YXZ')); if (!this.last[3]) qb.setFromEuler(new THREE.Euler(0, -g.yaw, 0)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.45, 0, 0))); a.lerp(b, this.work); qa.slerp(qb, this.work); }
      if (g.workOn) this.last = [g.workX, g.workY, g.workZ, g.workOn === 'papan' ? 1 : 0]; this.cloth.position.copy(a); this.cloth.quaternion.copy(qa);
    }
    // kantong
    this.bag.visible = this.show.kantong > 0.03; this.fill += (g.bag / 10 - this.fill) * Math.min(1, dt * 7); if (this.bag.visible) { this.bag.position.set(0.3 * portraitish + bx * 1.4, -0.2 + by * 1.4 - (1 - this.show.kantong) * 0.6 + this.kick * 0.035, -0.62); this.bag.rotation.set(0.12, -0.3, 0.08 + bx * 3); const w = 0.62 + this.fill * 0.62; this.sack.scale.set(w, 0.8 + this.fill * 0.3 + this.kick * 0.06, w); }
    // tumpukan di dua tangan
    const n = g.stack.length, ch = !!g.chair; this.stack.visible = this.show.tangan > 0.03; if (this.stack.visible) {
      const low = n || ch ? 0 : 0.11, wob = g.wobble; this.stack.position.set((ch ? 0 : -0.27) + bx * 1.6, -0.24 - low + by * 1.6 - (1 - this.show.tangan) * 0.5 - this.kick * 0.03 - (ch ? 0.16 : 0), -0.74); this.stack.rotation.set(0.12, 0.2, Math.sin(t * 9) * 0.05 * wob); let y = 0, b = 0, p = 0; const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
      g.stack.forEach((it: Holdable, i: number) => { const lean = Math.sin(t * 9 - i * 0.5) * 0.02 * wob * i, target = 0; this.heights[i] = (this.heights[i] ?? 0.12) + (target - (this.heights[i] ?? 0.12)) * Math.min(1, dt * 12); const up = this.heights[i];
        if (it.kind === 'book') { Q.setFromEuler(new THREE.Euler(0, (((i * 37) % 10) - 5) * 0.012, Math.PI / 2, 'YXZ')); M.compose(new THREE.Vector3(lean, y + BOOK.t / 2 + up, 0), Q, new THREE.Vector3(1, 1, 1)); this.books.setMatrixAt(b, M); setBook(this.books, b, it as Book); b++; y += BOOK.t + 0.004; }
        else { const s = 0.05; M.compose(new THREE.Vector3(lean + (i % 2 ? 0.05 : -0.04), y + s * 0.8 + up, 0.02), Q.setFromEuler(new THREE.Euler(i, i * 2, 0)), new THREE.Vector3(s, s, s)); this.papers.setMatrixAt(p++, M); y += s * 1.15; } });
      this.heights.length = n; for (let i = b; i < 5; i++) this.books.setMatrixAt(i, HIDE); for (let i = p; i < 5; i++) this.papers.setMatrixAt(i, HIDE); this.books.instanceMatrix.needsUpdate = this.papers.instanceMatrix.needsUpdate = true;
    }
    this.chair.visible = ch; if (ch) { this.chair.position.set(0.0 + bx * 1.6, -0.92 + by * 1.6, -1.12); this.chair.rotation.set(0.3, 0.4, 0); }
    void EYE_H; void L;
  }
  private last: number[] | null = null;
}
