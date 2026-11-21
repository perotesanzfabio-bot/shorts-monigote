// "Tu metabolismo NO se ralentiza a los 30": salón al anochecer (espejo, tarta del 30, sofá) y "laboratorio" con la fila
// de edades. Mismo look que src/despertar (twoTone, cardShade, tinta) con el monigote del canal.
// Los planos 2 (mapa), 5 (cámara térmica) y 6 (curva) son insertos 2D: ver inserts.tsx.
import * as THREE from "three";
import { twoTone, TONE, CHAR } from "../look/shade";
import { cardShade, CARD_K } from "../look/cardshade";
import { Pen, INK } from "../look/toon";
import { NOINK } from "../look/ink";
import { drawMonigote, drawBaby, MOpts } from "./monigote";

export const FPS = 30;
export const SU = 0.00216;
const CARD_S = 0.82;
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (t * 6 - 15) + 10); };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const deg = Math.PI / 180;

// ---------------- línea de tiempo (voz_metabolismo.mp3, 47,6 s; tiempos de faster-whisper) ----------------
export const fs = (sec: number) => Math.round(sec * FPS);
export const T = {
  slow: 2.36, metab: 3.32, lied: 4.72, liedW: 5.26,
  map: 6.6, y2021: 6.96, sci: 8.42, c29: 9.42, measured: 10.42, cal: 11.38, n6600: 12.82, people: 14.04,
  lineup: 14.9, babies: 15.4, abuelos: 16.04, a95: 16.64,
  result: 18.6, quien: 20.16, bebe: 21.36, unAno: 21.9,
  thermal: 22.85, p50: 23.08, adulto: 24.42, kilo: 25.46,
  data: 26.9, v20: 27.62, v60: 28.3, apenas: 30.16, cambia: 30.66,
  why: 30.95, entonces: 32.0, cambiado: 33.16,
  sofa: 34.7, mueves: 35.0, musculo: 36.04, canas: 37.62,
  good: 39.3, cambiar: 41.36,
  walk: 42.3, fuerza: 43.46, dos: 43.74, semana: 44.4,
  smash: 45.0, culpa: 46.1, treinta: 46.48, end: 47.6,
};
export const TOTAL = fs(T.end + 0.6);

export type ShotId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;
const B = [0, T.map, T.lineup, T.result, T.thermal, T.data, T.why, T.sofa, T.good, T.walk, T.smash, T.end + 1].map(fs);
export const SHOTS = B.slice(0, -1).map((a, i) => ({ id: (i + 1) as ShotId, a, b: B[i + 1] }));
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
/** planos 2D (sin escena 3D) */
export const is2D = (id: ShotId) => id === 2 || id === 5 || id === 6;
export const isLab = (id: ShotId) => id === 3 || id === 4;

const BLINKS = [1.2, 3.9, 8.0, 16.2, 19.3, 31.6, 33.9, 36.8, 40.2, 44.0, 47.2].map(fs);
const blinkAt = (f: number) => { for (const b of BLINKS) { const d = f - b; if (d >= 0 && d < 4) return [0.5, 1, 1, 0.5][d]; } return 0; };
const kick = (f: number, at: number, amp: number) => { const d = f - at; return d < 0 || d > 7 ? 0 : amp * (1 - d / 7) * (d % 2 ? -1 : 1); };

// ---------------- cámaras ----------------
type Cam = { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number; cInf: number; focus: number };
const prog = (id: ShotId, f: number) => { const s = SHOTS[id - 1]; return Math.min(1, Math.max(0, (f - s.a) / (s.b - s.a))); };
/** x de la cámara que recorre la fila de edades */
const LINE_X = [-1.5, -0.9, -0.3, 0.3, 0.9, 1.5];
export const camAt = (id: ShotId, f: number): Cam => {
  const t = prog(id, f), e = sm(t);
  switch (id) {
    case 1: return { pos: V(0.12 - 0.1 * e, 1.3 - 0.04 * e, 1.6 - 0.35 * e), look: V(-0.72, 0.92, -1.4), fov: 44, roll: -3 * deg + kick(f, fs(T.liedW), 0.014), cInf: 9, focus: 2.75 - 0.35 * e };
    case 3: { const k = sm((f - fs(T.babies) + 6) / (fs(T.a95) - fs(T.babies) + 14)); const x = -1.5 + 3.0 * k;
      return { pos: V(x + 0.15, 1.05, 1.75), look: V(x, 0.72, -1.0), fov: 42, roll: 2.5 * deg, cInf: 9, focus: 2.85 }; }
    case 4: return { pos: V(-0.02, 1.05 - 0.05 * e, 1.65 - 0.25 * e), look: V(-0.02, 0.88, -1.0), fov: 46, roll: -2.5 * deg + kick(f, fs(T.quien), 0.012), cInf: 9, focus: 2.35 - 0.25 * e };
    case 7: return { pos: V(-0.05 - 0.05 * e, 1.35, 1.05 - 0.2 * e), look: V(-0.95, 1.08, -1.5), fov: 44, roll: 3 * deg, cInf: 10, focus: 2.65 - 0.2 * e };
    case 8: return { pos: V(1.25 + 0.05 * e, 1.15, 1.25 - 0.3 * e), look: V(1.3, 0.78, -1.25), fov: 44, roll: -3 * deg + kick(f, fs(T.canas), 0.01), cInf: 9, focus: 2.5 - 0.3 * e };
    case 9: return { pos: V(1.2, 1.1 + 0.06 * e, 1.3 - 0.15 * e), look: V(1.3, 0.95 + 0.08 * e, -1.25), fov: 46, roll: 3 * deg, cInf: 9, focus: 2.55 - 0.15 * e };
    case 10: { const wk = sm((f - fs(T.walk)) / (fs(T.fuerza) - fs(T.walk))); const x = 2.0 - 1.15 * wk;
      return { pos: V(x + 0.1, 1.15, 0.9), look: V(x, 0.92, -1.3), fov: 46, roll: -2.5 * deg, cInf: 9, focus: 2.25 }; }
    default: return { pos: V(0.2 + 0.05 * e, 1.25, 1.65 - 0.15 * e), look: V(0.12, 0.8, -1.0), fov: 46, roll: 2.5 * deg + kick(f, fs(T.treinta), 0.02), cInf: 9, focus: 2.1 - 0.15 * e };
  }
};

/** puntos del mundo para los overlays */
export const AGES = [{ x: LINE_X[0], age: "1 AÑO" }, { x: LINE_X[1], age: "8" }, { x: LINE_X[2], age: "16" }, { x: LINE_X[3], age: "35" }, { x: LINE_X[4], age: "60" }, { x: LINE_X[5], age: "95" }];
export const LINE_Z = -1.0;
export const HEAD_MIRROR = V(-0.75, 1.42, -1.3);
export const CAKE_POS = V(-0.22, 0.62, -0.78);

// ---------------- materiales y texturas ----------------
const lam = (c: string, lift = 1) => twoTone(new THREE.MeshLambertMaterial({ color: c }), lift);
const texMat = (t: THREE.Texture) => twoTone(new THREE.MeshLambertMaterial({ map: t }));
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repX = 1, repY = 1) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repX !== 1 || repY !== 1) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repX, repY); }
  return t;
};
const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const planks = (base: string, dark: string, seed = 3) => canvasTex(512, 512, (g) => {
  const r = rng(seed);
  for (let i = 0; i < 8; i++) {
    const k = 0.9 + r() * 0.2;
    g.fillStyle = base; g.fillRect(0, i * 64, 512, 64);
    g.fillStyle = `rgba(0,0,0,${(1 - k) * 0.6 + 0.04})`; g.fillRect(0, i * 64, 512, 64);
    g.fillStyle = dark; g.fillRect(0, i * 64, 512, 5);
    g.fillRect(r() * 512, i * 64, 5, 64);
    g.strokeStyle = "rgba(0,0,0,0.12)"; g.lineWidth = 2;
    for (let j = 0; j < 3; j++) { g.beginPath(); const y = i * 64 + 14 + j * 16 + r() * 6; g.moveTo(0, y); g.bezierCurveTo(170, y + 4, 340, y - 4, 512, y + 2); g.stroke(); }
  }
}, 3, 3);
const wallTex = (top: string, low: string, rail: string) => canvasTex(512, 512, (g) => {
  g.fillStyle = top; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(255,255,255,0.05)"; for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 30, 300);
  g.fillStyle = low; g.fillRect(0, 300, 512, 212);
  g.fillStyle = "rgba(0,0,0,0.25)"; for (let x = 0; x < 512; x += 128) g.fillRect(x, 300, 6, 212);
  g.fillStyle = rail; g.fillRect(0, 290, 512, 18);
  g.fillStyle = "#0b0a0c"; g.fillRect(0, 288, 512, 4); g.fillRect(0, 306, 512, 4);
}, 2, 1);
/** pared del laboratorio: azul claro con regla de alturas */
const labTex = () => canvasTex(1024, 512, (g) => {
  g.fillStyle = "#3d6fc4"; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = "rgba(255,255,255,0.06)"; for (let x = 0; x < 1024; x += 80) g.fillRect(x, 0, 40, 512);
  g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 3;
  for (let i = 0; i <= 10; i++) { const y = 470 - i * 42; g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }
  g.fillStyle = "rgba(255,255,255,0.7)"; g.font = "bold 22px monospace";
  for (let i = 0; i <= 10; i += 2) for (let x = 20; x < 1024; x += 256) g.fillText(`${i * 20}`, x, 465 - i * 42);
  g.fillStyle = "#24407a"; g.fillRect(0, 470, 1024, 42);
});
const windowTex = () => canvasTex(256, 320, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, "#1a2a5c"); gr.addColorStop(0.7, "#c9675a"); gr.addColorStop(1, "#f2a65a");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 320);
  g.fillStyle = "#e8f0ff"; const r = rng(4); for (let i = 0; i < 14; i++) g.fillRect(r() * 256, r() * 120, 2, 2);
  g.fillStyle = "#1b1e3a"; g.beginPath(); g.moveTo(0, 320); g.lineTo(0, 240); g.lineTo(70, 210); g.lineTo(70, 250); g.lineTo(150, 250); g.lineTo(150, 200); g.lineTo(200, 200); g.lineTo(200, 245); g.lineTo(256, 230); g.lineTo(256, 320); g.fill();
  g.fillStyle = "#ffcc66"; g.fillRect(90, 262, 12, 14); g.fillRect(165, 215, 10, 12);
  g.fillStyle = "#e8e2d0"; g.fillRect(122, 0, 12, 320); g.fillRect(0, 150, 256, 12);
});
/** vela con forma de número */
const candleTex = (s: string) => canvasTex(256, 320, (g) => {
  g.clearRect(0, 0, 256, 320);
  g.font = "bold 300px Anton, Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.lineJoin = "round"; g.lineWidth = 22; g.strokeStyle = INK; g.strokeText(s, 128, 300);
  g.fillStyle = "#ffd23f"; g.fillText(s, 128, 300);
  g.fillStyle = "rgba(224,83,61,0.85)"; g.save(); g.beginPath(); g.rect(0, 0, 256, 320); g.clip();
  g.globalCompositeOperation = "source-atop"; for (let y = 40; y < 320; y += 70) { g.save(); g.translate(128, y); g.rotate(-0.4); g.fillRect(-200, -12, 400, 24); g.restore(); }
  g.restore();
});

const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) => {
  const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y + h / 2, z);
  me.castShadow = true; me.receiveShadow = true; parent.add(me); return me;
};
const cyl = (rt: number, rb: number, h: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D, seg = 28) => {
  const me = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); me.position.set(x, y + h / 2, z);
  me.castShadow = true; me.receiveShadow = true; parent.add(me); return me;
};
const flat = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D, ry = 0) => {
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); me.position.set(x, y, z); me.rotation.y = ry;
  me.receiveShadow = true; parent.add(me); return me;
};
const glow = (c: [number, number, number]) => new THREE.MeshBasicMaterial({ color: new THREE.Color(...c) });

// ---------------- tarjetas ----------------
class Card {
  cv = document.createElement("canvas"); tex: THREE.CanvasTexture; mesh: THREE.Mesh; key = "";
  constructor(parent: THREE.Object3D) {
    this.cv.width = 720; this.cv.height = 1200;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(600 * SU, 1000 * SU); geo.translate(0, (975 - 500) * SU, 0);
    const mat = cardShade(new THREE.MeshLambertMaterial({ map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.scale.setScalar(CARD_S); this.mesh.layers.set(NOINK); this.mesh.renderOrder = 1; this.mesh.receiveShadow = false;
    parent.add(this.mesh);
  }
  paint(key: string, fn: (p: Pen) => void) {
    if (key === this.key) return; this.key = key;
    const g = this.cv.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 720, 1200); g.setTransform(1.2, 0, 0, 1.2, 0, 0);
    fn(new Pen(g));
    this.tex.needsUpdate = true;
  }
  draw(o: MOpts) { this.paint(JSON.stringify(o, (_k, v) => (typeof v === "number" ? Math.round(v * 100) / 100 : v)), (p) => drawMonigote(p, o)); }
  baby(o: Parameters<typeof drawBaby>[1]) { this.paint("b" + JSON.stringify(o, (_k, v) => (typeof v === "number" ? Math.round(v * 10) / 10 : v)), (p) => drawBaby(p, o)); }
  at(x: number, y: number, z: number, ry = 0, flip = false, k = 1) { this.mesh.visible = k > 0.001; this.mesh.position.set(x, y, z); this.mesh.rotation.set(0, ry, 0); this.mesh.scale.set(CARD_S * k * (flip ? -1 : 1), CARD_S * k, CARD_S * k); }
}
const sitAt = (y: number) => y - (975 - 770) * SU * CARD_S;

// ---------------- mundo ----------------
export class World {
  root = new THREE.Group(); room = new THREE.Group(); lab = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 3); hemi = new THREE.HemisphereLight("#ffffff", "#333333", 0.4);
  hero: Card; mirrorHero: Card; line: Card[] = []; baby: Card; adult: Card;
  cake = new THREE.Group(); candles: { m: THREE.Mesh; fl: THREE.Mesh }[] = []; chunks: { m: THREE.Mesh; v: THREE.Vector3; r: THREE.Vector3 }[] = [];
  lampBulb!: THREE.Mesh;
  constructor() {
    this.root.add(this.room, this.lab, this.sun, this.sun.target, this.hemi);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera; sc.left = -4; sc.right = 4; sc.top = 4; sc.bottom = -4; sc.near = 0.5; sc.far = 20;
    this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.02;
    this.buildRoom(); this.buildLab();
    this.hero = new Card(this.room); this.mirrorHero = new Card(this.room);
    for (let i = 0; i < 6; i++) this.line.push(new Card(this.lab));
    this.baby = new Card(this.lab); this.adult = new Card(this.lab);
  }
  buildRoom() {
    const R = this.room;
    const floor = flat(10, 10, texMat(planks("#6a5a7e", "#2c2440", 5)), 0, 0, 0, R); floor.rotation.x = -Math.PI / 2;
    const wall = texMat(wallTex("#34508e", "#26386a", "#1a2550"));
    // pared del fondo con hueco para el espejo (x -1.65..-0.85, y 0.2..1.95)
    flat(3.35, 4, wall, -1.65 - 1.675, 2, -2.1, R);
    flat(5.85, 4, wall, -0.85 + 2.925, 2, -2.1, R);
    flat(0.8, 0.2, wall, -1.25, 0.1, -2.1, R);
    flat(0.8, 2.05, wall, -1.25, 1.95 + 1.025, -2.1, R);
    flat(8, 4, texMat(wallTex("#30497f", "#26386a", "#1a2550")), -2.6, 2, 0, R, Math.PI / 2);
    // marco del espejo + "habitación reflejada" detrás
    const fr = lam("#e8c45a");
    box(0.92, 0.06, 0.08, fr, -1.25, 1.95, -2.08, R); box(0.92, 0.06, 0.08, fr, -1.25, 0.14, -2.08, R);
    box(0.06, 1.87, 0.08, fr, -1.68, 0.14, -2.08, R); box(0.06, 1.87, 0.08, fr, -0.82, 0.14, -2.08, R);
    flat(3, 4, texMat(wallTex("#2a4078", "#20305c", "#151f44")), -1.25, 2, -3.4, R);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.75), new THREE.MeshBasicMaterial({
      map: canvasTex(128, 256, (g) => { g.fillStyle = "rgba(190,220,255,0.10)"; g.fillRect(0, 0, 128, 256); g.fillStyle = "rgba(255,255,255,0.22)";
        g.save(); g.translate(64, 128); g.rotate(-0.5); g.fillRect(-120, -60, 240, 16); g.fillRect(-120, -30, 240, 7); g.restore(); }),
      transparent: true, depthWrite: false }));
    glass.position.set(-1.25, 1.075, -2.095); glass.layers.set(NOINK); glass.renderOrder = 3; R.add(glass);
    // ventana al atardecer
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.15), new THREE.MeshBasicMaterial({ map: windowTex() }));
    win.position.set(0.55, 1.65, -2.08); R.add(win);
    const wf = lam("#e8e2d0"); box(1.07, 0.07, 0.07, wf, 0.55, 2.21, -2.05, R); box(1.07, 0.07, 0.07, wf, 0.55, 1.05, -2.05, R);
    box(0.07, 1.2, 0.07, wf, 0.04, 1.05, -2.05, R); box(0.07, 1.2, 0.07, wf, 1.06, 1.05, -2.05, R);
    // mesita con la tarta del 30
    const wood = lam("#8a5a3a");
    cyl(0.32, 0.32, 0.04, wood, CAKE_POS.x, 0.58, CAKE_POS.z, R); cyl(0.04, 0.06, 0.58, lam("#5a3820"), CAKE_POS.x, 0, CAKE_POS.z, R, 10);
    R.add(this.cake); this.cake.position.set(CAKE_POS.x, 0.62, CAKE_POS.z);
    cyl(0.25, 0.25, 0.012, lam("#f2f2f8"), 0, 0, 0, this.cake);
    cyl(0.2, 0.2, 0.1, lam("#f29ab8"), 0, 0.012, 0, this.cake);
    cyl(0.205, 0.205, 0.03, lam("#fff6e3"), 0, 0.105, 0, this.cake);
    for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; const d = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), lam("#fff6e3")); d.position.set(0.2 * Math.cos(a), 0.11, 0.2 * Math.sin(a)); d.scale.set(1, 1.5, 1); this.cake.add(d); }
    for (const [i, s] of ["3", "0"].entries()) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.15), cardShade(new THREE.MeshLambertMaterial({ map: candleTex(s), alphaTest: 0.5, side: THREE.DoubleSide })));
      m.position.set(-0.065 + i * 0.13, 0.135 + 0.075, 0.02); m.layers.set(NOINK); m.renderOrder = 1; R.add(m);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), glow([4, 2.4, 0.8])); fl.scale.set(1, 1.9, 1); fl.layers.set(NOINK); R.add(fl);
      this.candles.push({ m, fl });
    }
    // trozos de tarta (ocultos hasta el golpe)
    const r = rng(17);
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.07 + r() * 0.05, 0.06 + r() * 0.04, 0.07 + r() * 0.05), lam(i % 3 ? "#f29ab8" : "#fff6e3"));
      m.castShadow = true; m.visible = false; R.add(m);
      const a = r() * Math.PI * 2;
      this.chunks.push({ m, v: V(Math.cos(a) * (0.6 + r()), 1.2 + r() * 1.4, Math.sin(a) * (0.6 + r()) + 0.4), r: V(r() * 9, r() * 9, r() * 9) });
    }
    // sofá + lámpara de pie
    const so = lam("#c96a4a");
    box(1.3, 0.42, 0.7, so, 1.3, 0, -1.3, R); box(1.3, 0.8, 0.18, so, 1.3, 0.3, -1.68, R);
    box(0.16, 0.6, 0.7, so, 0.6, 0, -1.3, R); box(0.16, 0.6, 0.7, so, 2.0, 0, -1.3, R);
    box(0.5, 0.12, 0.5, lam("#e0533d"), 0.95, 0.42, -1.25, R);
    cyl(0.12, 0.16, 0.03, lam("#2a2a33"), 2.35, 0, -1.6, R); cyl(0.012, 0.012, 1.45, lam("#2a2a33"), 2.35, 0, -1.6, R, 8);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 24, 1, true), lam("#f2c46a"));
    (shade.material as THREE.Material).side = THREE.DoubleSide; shade.position.set(2.35, 1.5, -1.6); R.add(shade);
    this.lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), glow([3.2, 2.4, 1.2])); this.lampBulb.position.set(2.35, 1.4, -1.6); R.add(this.lampBulb);
    // planta y alfombra
    cyl(0.14, 0.11, 0.3, lam("#c9a35a"), -2.1, 0, -1.6, R);
    for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), lam("#3f9a5a")); l.position.set(-2.1 + 0.1 * Math.cos(i * 1.3), 0.5 + i * 0.09, -1.6 + 0.1 * Math.sin(i * 1.3)); l.scale.set(0.7, 1.3, 0.7); l.castShadow = true; R.add(l); }
    const rug = flat(2.2, 1.2, lam("#2f5a6a"), 0.2, 0.005, -0.4, R); rug.rotation.x = -Math.PI / 2;
  }
  buildLab() {
    const R = this.lab;
    const floor = flat(12, 10, lam("#cfd6e6"), 0, 0, 0, R); floor.rotation.x = -Math.PI / 2;
    flat(12, 4, texMat(labTex()), 0, 2, -2.1, R);
    // tarima de la fila
    box(4.0, 0.06, 0.7, lam("#f4f1ea"), 0, 0, LINE_Z, R);
    // alfombrilla del bebé (plano 4)
    cyl(0.32, 0.32, 0.02, lam("#ffd23f"), -0.32, 0.06, -1.0, R);
  }
  /** pose del mundo para el plano id en el frame f */
  update(id: ShotId, f: number, cam: THREE.PerspectiveCamera) {
    const lab = isLab(id);
    this.room.visible = !lab; this.lab.visible = lab;
    const c = camAt(id, f);
    cam.position.copy(c.pos); cam.fov = c.fov; cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.rotateZ(c.roll); cam.updateProjectionMatrix();
    const open = blinkAt(f);
    TONE.uSat.value = 1.0; CHAR.uSideTint.value.set(0.84, 0.86, 1.0);
    if (lab) {
      // luz clara de laboratorio
      this.sun.color.set("#ffffff"); this.sun.intensity = 2.6; this.sun.position.set(2.2, 3.8, 2.6); this.sun.target.position.set(0, 0.5, -1);
      TONE.uLitCol.value.set(1.3, 1.28, 1.25); TONE.uShadeCol.value.set(0.36, 0.42, 0.66); TONE.uShadeLift.value.set(0.05, 0.06, 0.12);
      CHAR.uCharTint.value.set(1.0, 1.0, 1.02);
      for (const k of [...this.line, this.baby, this.adult]) k.mesh.visible = false;
      if (id === 3) {
        const st = (i: number) => sm((f - fs(T.lineup) - i * 3) / 6);
        const L = this.line;
        L[0].at(LINE_X[0], 0.06, LINE_Z, 0, false, 0.55 * st(0)); L[0].baby({ expr: "happy", arms: "rattle", t: f, blink: open });
        L[1].at(LINE_X[1], 0.06, LINE_Z, 0, false, 0.66 * st(1)); L[1].draw({ expr: "happy", arms: "wave", talk: f / 30, blink: open });
        L[2].at(LINE_X[2], 0.06, LINE_Z, 0, false, 0.86 * st(2)); L[2].draw({ expr: "smile", arms: "down", look: -0.5, blink: open });
        L[3].at(LINE_X[3], 0.06, LINE_Z, 0, false, 1.0 * st(3)); L[3].draw({ expr: "smile", arms: "down", blink: open });
        L[4].at(LINE_X[4], 0.06, LINE_Z, 0, false, 0.98 * st(4)); L[4].draw({ expr: "smile", arms: "down", belly: 0.3, moustache: "#8a8a8a", blink: open });
        L[5].at(LINE_X[5], 0.06, LINE_Z, 0, false, 0.9 * st(5)); L[5].draw({ expr: "happy", arms: "cane", moustache: "#f2f2f2", glasses: true, tilt: 5, blink: open });
      } else {
        const show = f >= fs(T.quien) - 4;
        const pop = sm((f - fs(T.quien) + 4) / 6);
        this.baby.at(-0.32, 0.08, -1.0, 0, false, 0.62 * (show ? 0.3 + 0.7 * pop : 0)); this.baby.baby({ expr: f >= fs(T.unAno) ? "happy" : "smile", arms: f >= fs(T.bebe) ? "up" : "down", t: f, blink: open });
        this.adult.at(0.3, 0, -1.05, -0.1); this.adult.draw({ expr: f < fs(T.quien) ? "awake" : f < fs(T.unAno) + 8 ? "shock" : "smile", arms: f < fs(T.quien) ? "down" : "point", look: f >= fs(T.quien) ? -1 : 0, blink: open, belly: 0.2 });
      }
      return c;
    }
    // ---- salón al anochecer ----
    const warm = id >= 9;
    this.sun.color.set(warm ? "#ffe0b0" : "#ffd2a8"); this.sun.intensity = warm ? 2.9 : 2.5;
    this.sun.position.set(2.8, 3.2, 2.2); this.sun.target.position.set(-0.2, 0.5, -1);
    TONE.uLitCol.value.set(warm ? 1.45 : 1.3, warm ? 1.25 : 1.1, warm ? 1.05 : 1.0); TONE.uShadeCol.value.set(0.2, 0.22, 0.46); TONE.uShadeLift.value.set(0.03, 0.03, 0.1);
    CHAR.uCharTint.value.set(1.02, 0.97, 0.92);
    this.hero.mesh.visible = false; this.mirrorHero.mesh.visible = false;
    // tarta: entera hasta el golpe del plano 11
    const hit = fs(T.treinta);
    const broken = id === 11 && f >= hit;
    this.cake.visible = !broken;
    const fl = 1 + 0.08 * Math.sin(f * 1.1);
    this.candles.forEach((cd, i) => {
      const base = V(CAKE_POS.x - 0.065 + i * 0.13, 0.62 + 0.21, CAKE_POS.z + 0.02);
      if (broken) {
        const t = (f - hit) / FPS, v = V(i ? 0.9 : -0.8, 2.6, 0.6);
        cd.m.position.set(base.x + v.x * t, Math.max(0.08, base.y + v.y * t - 4.9 * t * t), base.z + v.z * t);
        cd.m.rotation.set(0, 0, (i ? -1 : 1) * t * 9); cd.fl.visible = false;
      } else {
        cd.m.position.copy(base); cd.m.rotation.set(0, 0, 0);
        cd.fl.visible = true; cd.fl.position.set(base.x, base.y + 0.09, base.z); cd.fl.scale.set(1, 1.9 * fl, 1);
      }
    });
    this.chunks.forEach((ch) => {
      ch.m.visible = broken;
      if (broken) { const t = (f - hit) / FPS; ch.m.position.set(CAKE_POS.x + ch.v.x * t * 0.6, Math.max(0.04, 0.7 + ch.v.y * t - 4.9 * t * t), CAKE_POS.z + ch.v.z * t * 0.6); ch.m.rotation.set(ch.r.x * t, ch.r.y * t, ch.r.z * t); }
    });
    if (id === 1 || id === 7) {
      // frente al espejo
      let o: MOpts;
      if (id === 1) {
        const lied = f >= fs(T.liedW);
        o = { expr: lied ? "shock" : f >= fs(T.slow) ? "sad" : "worried", arms: lied ? "down" : "belly", belly: 0.7, look: lied ? 1 : -0.9, headTilt: lied ? 0 : -5, blink: lied ? 0 : open };
      } else {
        const sh = sm((f - fs(T.cambiado)) / 6);
        o = { expr: f >= fs(T.cambiado) ? "doubt" : "neutral", arms: f >= fs(T.entonces) ? "shrug" : "down", k: sh, belly: 0.5, look: -0.6, headTilt: 6 * sh, blink: open };
      }
      this.hero.at(-0.72, 0, -1.4, 0.35); this.hero.draw(o);
      // reflejo (truco: tarjeta volteada detrás del cristal), barriga un poco exagerada como espejo de feria
      this.mirrorHero.at(-1.45, 0, -2.75, -0.25, true); this.mirrorHero.draw({ ...o, belly: Math.min(1.2, (o.belly ?? 0) + 0.35), look: -(o.look ?? 0) });
    } else if (id === 8) {
      const slump = sm((f - fs(T.mueves)) / 8);
      const expr = f >= fs(T.canas) ? "happy" : f >= fs(T.musculo) ? "worried" : "tired";
      this.hero.at(1.3, sitAt(0.48), -1.25, 0); this.hero.draw({ mode: "sit", expr, arms: f >= fs(T.canas) - 10 ? "beer" : "belly", belly: 0.6, tilt: -6 * slump, blink: open, look: 0.2 });
    } else if (id === 9) {
      const up = sm((f - fs(T.good) - 8) / 10);
      const hop = Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (f - fs(T.good) - 8) / 14)))) * 0.12;
      if (up < 0.5) { this.hero.at(1.3, sitAt(0.48) + 0.3 * up, -1.25, 0); this.hero.draw({ mode: "sit", expr: "awake", arms: "down", belly: 0.5, blink: open }); }
      else { this.hero.at(1.3, hop, -0.55, 0); this.hero.draw({ expr: f >= fs(T.cambiar) ? "proud" : "happy", arms: f >= fs(T.cambiar) ? "cheer" : "point", belly: 0.4, blink: open }); }
    } else if (id === 10) {
      const wk = sm((f - fs(T.walk)) / (fs(T.fuerza) - fs(T.walk))), walking = f < fs(T.fuerza);
      const x = 2.0 - 1.15 * wk;
      if (walking) { this.hero.at(x, 0, -1.3, 0, true); this.hero.draw({ expr: "happy", arms: "walk", walk: f * 0.42, belly: 0.3, blink: open }); }
      else {
        const rep = (f - fs(T.fuerza)) / 13, kk = 0.5 - 0.5 * Math.cos(rep * Math.PI * 2);
        this.hero.at(x, 0, -1.3, 0); this.hero.draw({ expr: kk > 0.6 ? "effort" : "proud", arms: "lift", k: kk, belly: 0.25 * (1 - sm((f - fs(T.fuerza)) / 30)), blink: open });
      }
    } else if (id === 11) {
      const ch = sm((f - (hit - 9)) / 9);
      const expr = f < hit - 12 ? "doubt" : f < hit + 10 ? "effort" : "proud";
      this.hero.at(0.3, 0, -0.9, -0.2, true); this.hero.draw({ expr, arms: f < hit + 14 ? "chop" : "cheer", k: ch, blink: f > hit + 20 ? open : 0, look: f < hit ? 1 : 0 });
    }
    return c;
  }
}
