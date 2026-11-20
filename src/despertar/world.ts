// "¿Te despiertas a las 3?": dormitorio actual (noche azul marino) y dormitorio de época (vela, puerta del vecino).
// Mismo look que src/test (twoTone, cardShade, tinta), pero con el monigote del canal (monigote.ts).
import * as THREE from "three";
import { twoTone, TONE, CHAR } from "../look/shade";
import { cardShade, CARD_K } from "../look/cardshade";
import { Pen } from "../look/toon";
import { NOINK } from "../look/ink";
import { drawMonigote, MOpts } from "./monigote";

export const FPS = 30;
export const SU = 0.00216;
const CARD_S = 0.82;
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (t * 6 - 15) + 10); };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const deg = Math.PI / 180;

// ---------------- línea de tiempo (voz_3am.mp3, 46,24 s; tiempos de faster-whisper) ----------------
export const fs = (sec: number) => Math.round(sec * FPS);
export const T = {
  noCasual: 2.88, epoca: 4.3, y300: 4.44, turnos: 7.32, first: 9.18, awake: 10.46, second: 12.06,
  pray: 14.4, chat: 15.0, door: 16.0, vecino: 16.6, today: 18.2,
  spent: 20.7, deep: 21.74, light: 23.0, wakes: 24.9, alc: 26.12, snore: 27.02, pee: 28.24,
  error: 29.5, look: 32.36, clock307: 33.4, t307: 33.58, calc: 34.7, over: 36.38,
  trick: 37.3, turn: 38.16, phone: 39.1, twenty: 40.4, up: 42.4, boring: 43.22, yawn: 43.75, tata: 44.6, wink: 45.15, end: 46.6,
};
export const TOTAL = fs(T.end);

export type ShotId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
const B = [0, T.epoca, T.pray, T.door, T.today, T.error, T.clock307, T.calc, T.trick, T.up, T.end + 1].map(fs);
export const SHOTS = B.slice(0, -1).map((a, i) => ({ id: (i + 1) as ShotId, a, b: B[i + 1] }));
export const XFADE = 10;
const FADES = [{ at: fs(T.epoca), from: 1 as ShotId, to: 2 as ShotId }, { at: fs(T.today), from: 4 as ShotId, to: 5 as ShotId }];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: ShotId; alpha: number }[] => {
  for (const x of FADES) if (f >= x.at && f < x.at + XFADE) return [{ id: x.from, alpha: 1 }, { id: x.to, alpha: sm((f - x.at) / XFADE) }];
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export const isOld = (id: ShotId) => id >= 2 && id <= 4;

const BLINKS = [1.5, 3.9, 11.4, 15.6, 17.2, 26.6, 30.6, 32.0, 38.8, 41.2, 44.2].map(fs);
const blinkAt = (f: number) => { for (const b of BLINKS) { const d = f - b; if (d >= 0 && d < 4) return [0.5, 1, 1, 0.5][d]; } return 0; };
const kick = (f: number, at: number, amp: number) => { const d = f - at; return d < 0 || d > 7 ? 0 : amp * (1 - d / 7) * (d % 2 ? -1 : 1); };
/** boca al hablar (para el que charla en la escena de época) */
const yap = (f: number) => 0.5 + 0.5 * Math.sin(f * 1.7) * Math.sin(f * 0.6);

// ---------------- cámaras ----------------
type Cam = { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number; cInf: number; focus: number };
const prog = (id: ShotId, f: number) => { const s = SHOTS[id - 1]; return Math.min(1, Math.max(0, (f - s.a) / (s.b - s.a))); };
export const camAt = (id: ShotId, f: number): Cam => {
  const t = prog(id, f), e = sm(t);
  switch (id) {
    case 1: return { pos: V(-0.5 - 0.05 * e, 1.2 - 0.05 * e, 2.5 - 0.3 * e), look: V(-1.2, 0.74, -0.35), fov: 46, roll: -3.5 * deg, cInf: 9, focus: 2.3 - 0.35 * e };
    case 2: { const up = sm((f - fs(T.awake)) / 8) - sm((f - fs(T.second)) / 10); return { pos: V(0.25 - 0.15 * e, 1.62 - 0.1 * e + 0.15 * up, 2.15 - 0.45 * e), look: V(-0.55, 0.98 + 0.42 * up, -0.9), fov: 44, roll: 3 * deg, cInf: 8, focus: 2.9 - 0.45 * e }; }
    case 3: return { pos: V(-1.35 + 0.06 * e, 1.45, 1.55 - 0.15 * e), look: V(-0.85, 1.22, -0.9), fov: 44, roll: -3 * deg, cInf: 10, focus: 2.45 };
    case 4: return { pos: V(0.6 + 0.06 * e, 1.38, 0.6 - 0.15 * e), look: V(1.4, 1.1, -2.0), fov: 46, roll: 3.5 * deg, cInf: 9, focus: 2.4 };
    case 5: return { pos: V(0.55 - 0.1 * e, 1.78 - 0.08 * e, 2.45 - 0.3 * e), look: V(-0.5, 0.78, -0.75), fov: 44, roll: -3 * deg + kick(f, fs(T.wakes), 0.012), cInf: 8, focus: 2.75 - 0.3 * e };
    case 6: return { pos: V(-0.48 - 0.05 * e, 1.42, 0.85 - 0.12 * e), look: V(-1.02, 1.18, -0.75), fov: 44, roll: 3.5 * deg, cInf: 10, focus: 1.65 - 0.12 * e };
    case 7: return { pos: V(-1.7, 0.64, 0.5 - 0.1 * e), look: V(-1.7, 0.585, -0.04), fov: 36, roll: -4 * deg + kick(f, fs(T.t307), 0.015), cInf: 16, focus: 0.54 - 0.1 * e };
    case 8: return { pos: V(-0.62, 1.4, 0.95 - 0.15 * e), look: V(-0.95, 1.32, -0.75), fov: 46, roll: -3 * deg + kick(f, fs(T.over), 0.015), cInf: 10, focus: 1.75 - 0.15 * e };
    case 9: return { pos: V(-0.9 - 0.05 * e, 1.25, 2.1 - 0.2 * e), look: V(-1.2, 0.88, -0.4), fov: 48, roll: 3 * deg, cInf: 9, focus: 2.4 };
    default: return { pos: V(1.8 - 0.05 * e, 1.32, 1.7 - 0.25 * e), look: V(1.5, 0.92, -0.95), fov: 46, roll: -3 * deg, cInf: 9, focus: 2.75 - 0.25 * e };
  }
};

/** puntos del mundo para efectos 2D */
export const HEAD_LIE = V(-0.93, 0.8, -0.75);
export const HEAD_SIT = V(-0.9, 1.35, -0.75);
export const HEAD_READ = V(1.8, 1.25, -0.85);
export const CLOCK_POS = V(-1.68, 0.62, -0.05);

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
const wallTex = (top: string, low: string, rail: string, stripes = true) => canvasTex(512, 512, (g) => {
  g.fillStyle = top; g.fillRect(0, 0, 512, 512);
  if (stripes) { g.fillStyle = "rgba(255,255,255,0.05)"; for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 30, 300); }
  g.fillStyle = low; g.fillRect(0, 300, 512, 212);
  g.fillStyle = "rgba(0,0,0,0.25)"; for (let x = 0; x < 512; x += 128) g.fillRect(x, 300, 6, 212);
  g.fillStyle = rail; g.fillRect(0, 290, 512, 18);
  g.fillStyle = "#0b0a0c"; g.fillRect(0, 288, 512, 4); g.fillRect(0, 306, 512, 4);
}, 2, 1);
const plasterTex = () => canvasTex(512, 512, (g) => {
  g.fillStyle = "#cdb58a"; g.fillRect(0, 0, 512, 512);
  const r = rng(21);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(90,60,30,${0.04 + r() * 0.05})`; g.beginPath(); g.ellipse(r() * 512, r() * 300, 30 + r() * 60, 14 + r() * 20, r() * 3, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#6e4a2c"; g.fillRect(0, 320, 512, 192);
  g.fillStyle = "rgba(0,0,0,0.25)"; for (let x = 0; x < 512; x += 64) g.fillRect(x, 320, 5, 192);
  g.fillStyle = "#4a2f1c"; g.fillRect(0, 310, 512, 16);
}, 2, 1);
const windowTex = (moon: boolean, old = false) => canvasTex(256, 320, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, "#0c1838"); gr.addColorStop(1, "#24407a");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 320);
  const r = rng(9); g.fillStyle = "#e8f0ff";
  for (let i = 0; i < 30; i++) g.fillRect(r() * 256, r() * 200, 2, 2);
  if (moon) { g.fillStyle = "#fff6d6"; g.beginPath(); g.arc(180, 80, 30, 0, Math.PI * 2); g.fill(); g.fillStyle = "#0f1d40"; g.beginPath(); g.arc(166, 72, 26, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#121a36";
  if (old) { g.beginPath(); g.moveTo(0, 320); g.lineTo(0, 260); g.lineTo(50, 225); g.lineTo(100, 260); g.lineTo(150, 240); g.lineTo(150, 200); g.lineTo(165, 200); g.lineTo(165, 240); g.lineTo(256, 255); g.lineTo(256, 320); g.fill(); }
  else { g.beginPath(); g.moveTo(0, 320); g.lineTo(0, 250); g.lineTo(60, 220); g.lineTo(120, 250); g.lineTo(120, 230); g.lineTo(200, 230); g.lineTo(200, 260); g.lineTo(256, 240); g.lineTo(256, 320); g.fill(); }
  g.fillStyle = "#ffcc66"; g.fillRect(150, 268, 12, 16);
  g.fillStyle = old ? "#3a2416" : "#e8e2d0"; g.fillRect(122, 0, 12, 320); g.fillRect(0, 150, 256, 12);
});
const portraitTex = () => canvasTex(256, 320, (g) => {
  g.fillStyle = "#3b2a1e"; g.fillRect(0, 0, 256, 320);
  g.fillStyle = "#c9a35a"; g.fillRect(14, 14, 228, 292);
  g.fillStyle = "#6a5440"; g.fillRect(30, 30, 196, 260);
  g.fillStyle = "#f2ead6"; g.beginPath(); g.arc(128, 140, 58, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#f2ead6"; g.fillRect(78, 196, 100, 94);
  g.fillStyle = "#c0353a"; g.beginPath(); g.moveTo(70, 112); g.quadraticCurveTo(128, 30, 200, 120); g.lineTo(220, 140); g.closePath(); g.fill();
  g.fillStyle = "#241726"; g.beginPath(); g.arc(108, 140, 6, 0, 7); g.arc(148, 140, 6, 0, 7); g.fill();
  g.fillStyle = "#8a8a8a"; g.fillRect(100, 160, 56, 10);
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

/** llama de vela 3D (brilla con el bloom) */
const candle3D = (parent: THREE.Object3D, x: number, y: number, z: number) => {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  cyl(0.07, 0.08, 0.02, lam("#c9a35a"), 0, 0, 0, g);
  cyl(0.022, 0.022, 0.14, lam("#fff4d6", 0.6), 0, 0.02, 0, g);
  const fl = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), glow([4, 2.4, 0.8]));
  fl.scale.set(1, 1.9, 1); fl.position.set(0, 0.19, 0); fl.layers.set(NOINK); g.add(fl);
  return { g, fl };
};

// ---------------- tarjetas del monigote ----------------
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
  draw(o: MOpts) {
    const key = JSON.stringify(o, (_k, v) => (typeof v === "number" ? Math.round(v * 100) / 100 : v));
    if (key === this.key) return; this.key = key;
    const g = this.cv.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 720, 1200); g.setTransform(1.2, 0, 0, 1.2, 0, 0);
    drawMonigote(new Pen(g), o);
    this.tex.needsUpdate = true;
  }
  /** colocar: tumbado en la cama (cabeza hacia -x) o de pie/sentado con el origen en las suelas */
  lie(x: number, y: number, z: number) { this.mesh.visible = true; this.mesh.position.set(x, y, z); this.mesh.rotation.set(0, 0, Math.PI / 2); this.mesh.scale.set(CARD_S, CARD_S, CARD_S); }
  at(x: number, y: number, z: number, ry = 0, flip = false, k = 1) { this.mesh.visible = k > 0.001; this.mesh.position.set(x, y, z); this.mesh.rotation.set(0, ry, 0); this.mesh.scale.set(CARD_S * k * (flip ? -1 : 1), CARD_S * k, CARD_S * k); }
}
/** altura del origen (suelas) para que la cadera de la pose sentada quede a la altura y */
const sitAt = (y: number) => y - (975 - 770) * SU * CARD_S;

/** despertador con números rojos que cambian */
class Clock {
  cv = document.createElement("canvas"); tex: THREE.CanvasTexture; g = new THREE.Group(); txt = "";
  constructor(parent: THREE.Object3D) {
    this.cv.width = 256; this.cv.height = 128;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace;
    box(0.26, 0.13, 0.12, lam("#2a2a33"), 0, 0, 0, this.g);
    box(0.24, 0.02, 0.1, lam("#1a1a22"), 0, -0.02, 0, this.g);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.09), new THREE.MeshBasicMaterial({ map: this.tex, color: new THREE.Color(2.4, 2.4, 2.4) }));
    face.position.set(0, 0.065, 0.061); face.layers.set(NOINK); this.g.add(face);
    parent.add(this.g); this.set("3:00");
  }
  set(s: string) {
    if (s === this.txt) return; this.txt = s;
    const g = this.cv.getContext("2d")!;
    g.fillStyle = "#120808"; g.fillRect(0, 0, 256, 128);
    g.fillStyle = "#ff3b2f"; g.font = "bold 92px monospace"; g.textAlign = "center"; g.textBaseline = "middle";
    g.shadowColor = "#ff3b2f"; g.shadowBlur = 16; g.fillText(s, 128, 68);
    this.tex.needsUpdate = true;
  }
}

// ---------------- mundo ----------------
export class World {
  root = new THREE.Group(); now = new THREE.Group(); old = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 3); hemi = new THREE.HemisphereLight("#ffffff", "#333333", 0.4);
  heroLie: Card; heroSit: Card; heroRead: Card; tata: Card;
  oldHero: Card; oldPartner: Card; oldHeroSit: Card; oldPartnerSit: Card; oldStand: Card; neighbor: Card;
  clock!: Clock; phone = new THREE.Group(); phoneScreen!: THREE.Mesh; lampBulb!: THREE.Mesh;
  oldFlame!: { g: THREE.Group; fl: THREE.Mesh }; oldBed = new THREE.Group();
  constructor() {
    this.root.add(this.now, this.old, this.sun, this.sun.target, this.hemi);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera; sc.left = -4; sc.right = 4; sc.top = 4; sc.bottom = -4; sc.near = 0.5; sc.far = 20;
    this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.02;
    this.buildNow(); this.buildOld();
    this.heroLie = new Card(this.now); this.heroSit = new Card(this.now); this.heroRead = new Card(this.now); this.tata = new Card(this.now);
    this.oldHero = new Card(this.old); this.oldPartner = new Card(this.old); this.oldHeroSit = new Card(this.old); this.oldPartnerSit = new Card(this.old);
    this.oldStand = new Card(this.old); this.neighbor = new Card(this.old);
  }
  bed(R: THREE.Group, wood: string, sheet: string, quiltCol: string, quiltX: number) {
    box(2.3, 0.35, 1.5, lam(wood), -0.2, 0, -0.95, R);
    box(0.1, 1.05, 1.5, lam(wood), -1.32, 0, -0.95, R);
    box(2.15, 0.2, 1.4, lam(sheet), -0.2, 0.35, -0.95, R);
    const pil = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.6, 6, 16), lam("#fbf8f1"));
    pil.rotation.x = Math.PI / 2; pil.scale.set(1.15, 0.8, 0.6); pil.position.set(-1.0, 0.64, -1.15); pil.castShadow = pil.receiveShadow = true; R.add(pil);
    const quilt = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 1.3, 8, 24), lam(quiltCol));
    quilt.rotation.z = Math.PI / 2; quilt.scale.set(1, 1, 2.6); quilt.position.set(quiltX, 0.72, -0.95);
    quilt.castShadow = quilt.receiveShadow = true; R.add(quilt);
  }
  buildNow() {
    const R = this.now;
    const floor = flat(10, 10, texMat(planks("#4d5378", "#22263c", 7)), 0, 0, 0, R); floor.rotation.x = -Math.PI / 2;
    flat(10, 4, texMat(wallTex("#2f467e", "#22345f", "#17214a")), 0, 2, -2.1, R);
    flat(8, 4, texMat(wallTex("#2c4278", "#22345f", "#17214a")), -2.6, 2, 0, R, Math.PI / 2);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.15), new THREE.MeshBasicMaterial({ map: windowTex(true) }));
    win.position.set(0.15, 1.65, -2.08); R.add(win);
    const fr = lam("#e8e2d0"); box(1.07, 0.07, 0.07, fr, 0.15, 2.21, -2.05, R); box(1.07, 0.07, 0.07, fr, 0.15, 1.05, -2.05, R);
    box(0.07, 1.2, 0.07, fr, -0.36, 1.05, -2.05, R); box(0.07, 1.2, 0.07, fr, 0.66, 1.05, -2.05, R);
    this.bed(R, "#6e5a8a", "#eef0f6", "#4f86d6", 0.2);
    // mesilla: despertador + móvil
    box(0.5, 0.55, 0.45, lam("#4b3d66"), -1.62, 0, -0.1, R);
    box(0.44, 0.04, 0.02, lam("#2c2440"), -1.62, 0.3, 0.125, R);
    this.clock = new Clock(R); this.clock.g.position.set(-1.7, 0.55, -0.1);
    this.phone.position.set(-1.45, 0.555, 0.0); R.add(this.phone);
    const pb = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.15), lam("#1d2236")); pb.castShadow = true; this.phone.add(pb);
    this.phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.062, 0.13), glow([0.9, 1.6, 2.4]));
    this.phoneScreen.rotation.x = -Math.PI / 2; this.phoneScreen.position.y = 0.0065; this.phoneScreen.layers.set(NOINK); this.phone.add(this.phoneScreen);
    // rincón de lectura: sillón + lámpara de pie
    const chair = lam("#c96a4a");
    box(0.85, 0.42, 0.7, chair, 1.8, 0, -0.85, R);
    box(0.85, 0.85, 0.16, chair, 1.8, 0.3, -1.22, R);
    box(0.14, 0.62, 0.7, chair, 1.37, 0, -0.85, R); box(0.14, 0.62, 0.7, chair, 2.23, 0, -0.85, R);
    cyl(0.12, 0.16, 0.03, lam("#2a2a33"), 2.5, 0, -1.25, R);
    cyl(0.012, 0.012, 1.45, lam("#2a2a33"), 2.5, 0, -1.25, R, 8);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 24, 1, true), lam("#f2c46a"));
    (shade.material as THREE.Material).side = THREE.DoubleSide; shade.position.set(2.5, 1.5, -1.25); R.add(shade);
    this.lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), glow([3.2, 2.4, 1.2])); this.lampBulb.position.set(2.5, 1.4, -1.25); R.add(this.lampBulb);
    // cuadro del tatarabuelo y alfombra
    flat(0.42, 0.52, texMat(portraitTex()), -0.75, 1.8, -2.08, R);
    const rug = flat(1.8, 1.0, lam("#2f5a6a"), 0.4, 0.005, 0.35, R); rug.rotation.x = -Math.PI / 2;
  }
  buildOld() {
    const R = this.old;
    const floor = flat(10, 10, texMat(planks("#7a5232", "#3a2416", 11)), 0, 0, 0, R); floor.rotation.x = -Math.PI / 2;
    const wall = texMat(plasterTex());
    // pared del fondo con hueco de puerta (x 1.05..1.95, alto 2.0)
    flat(6.05, 4, wall, 1.05 - 3.025, 2, -2.1, R);
    flat(3.05, 4, wall, 1.95 + 1.525, 2, -2.1, R);
    flat(0.9, 2, wall, 1.5, 3.0, -2.1, R);
    flat(8, 4, texMat(plasterTex()), -2.6, 2, 0, R, Math.PI / 2);
    const dk = lam("#3a2416");
    box(0.1, 2.05, 0.12, dk, 1.0, 0, -2.08, R); box(0.1, 2.05, 0.12, dk, 2.0, 0, -2.08, R); box(1.1, 0.1, 0.12, dk, 1.5, 2.0, -2.08, R);
    const leaf = box(0.88, 1.98, 0.05, lam("#6e4426"), 0, 0, 0, new THREE.Group());
    const hinge = new THREE.Group(); hinge.position.set(1.06, 0, -2.12); hinge.rotation.y = 1.9; R.add(hinge); leaf.position.set(0.44, 0.99, 0); hinge.add(leaf);
    // fuera: calle de noche
    flat(4, 3, new THREE.MeshBasicMaterial({ map: windowTex(true, true) }), 1.5, 1.4, -3.4, R);
    const street = flat(4, 2, lam("#2a2e48"), 1.5, 0.002, -2.9, R); street.rotation.x = -Math.PI / 2;
    // ventana con luna
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.95), new THREE.MeshBasicMaterial({ map: windowTex(true, true) }));
    win.position.set(-0.2, 1.7, -2.08); R.add(win);
    box(0.9, 0.06, 0.08, dk, -0.2, 2.15, -2.05, R); box(0.9, 0.06, 0.08, dk, -0.2, 1.2, -2.05, R);
    R.add(this.oldBed); this.bed(this.oldBed, "#5a3820", "#efe2c4", "#a8553f", 0.2);
    // taburete con vela
    cyl(0.2, 0.2, 0.05, lam("#7a5232"), -1.62, 0.5, -0.1, R); cyl(0.03, 0.03, 0.5, dk, -1.62, 0, -0.1, R, 8);
    this.oldFlame = candle3D(R, -1.62, 0.55, -0.1);
    // cruz de madera en la pared y ristra de ajos
    box(0.04, 0.3, 0.02, dk, -0.95, 1.65, -2.08, R); box(0.18, 0.04, 0.02, dk, -0.95, 1.85, -2.08, R);
  }
  /** pose del mundo para el plano id en el frame f */
  update(id: ShotId, f: number, cam: THREE.PerspectiveCamera) {
    const old = isOld(id);
    this.now.visible = !old; this.old.visible = old;
    const c = camAt(id, f);
    cam.position.copy(c.pos); cam.fov = c.fov; cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.rotateZ(c.roll); cam.updateProjectionMatrix();
    const open = blinkAt(f);
    if (old) {
      // luz de vela: cálida, sombras azul marino
      const fl = 1 + 0.06 * Math.sin(f * 0.9) + 0.04 * Math.sin(f * 2.3);
      this.sun.color.set("#ffb066"); this.sun.intensity = 2.2 * fl; this.sun.position.set(-2.6, 2.4, 2.2); this.sun.target.position.set(0, 0.6, -1);
      TONE.uLitCol.value.set(1.55 * fl, 1.08 * fl, 0.62); TONE.uShadeCol.value.set(0.2, 0.17, 0.36); TONE.uShadeLift.value.set(0.03, 0.02, 0.07);
      TONE.uSat.value = 1.0; CHAR.uCharTint.value.set(1.05, 0.88, 0.7); CHAR.uSideTint.value.set(0.82, 0.8, 0.95);
      this.oldFlame.fl.scale.set(1, 1.9 * fl, 1);
      const cards = [this.oldHero, this.oldPartner, this.oldHeroSit, this.oldPartnerSit, this.oldStand, this.neighbor];
      cards.forEach((k) => (k.mesh.visible = false));
      this.oldBed.visible = id !== 4;
      const HERO = { cap: "#c0353a", gown: "#efe2c4", bracelets: true };
      const PART = { bonnet: "#f4ecd8", gown: "#e6d3a8", bracelets: false };
      if (id === 2) {
        const sitting = f >= fs(T.awake) && f < fs(T.second);
        if (!sitting) {
          const z = f < fs(T.first) ? "sleep" : "sleep";
          this.oldHero.lie(0.23, 0.78, -0.7); this.oldHero.draw({ ...HERO, expr: z, arms: "tuck" });
          this.oldPartner.lie(0.23, 0.8, -1.2); this.oldPartner.draw({ ...PART, expr: "sleep", arms: "tuck" });
        } else {
          const k = sm((f - fs(T.awake)) / 6);
          this.oldHeroSit.at(-0.55, sitAt(0.55) - 0.25 * (1 - k), -0.65); this.oldHeroSit.draw({ ...HERO, mode: "sit", expr: f < fs(T.awake) + 18 ? "awake" : "talk", talk: yap(f), arms: f < fs(T.awake) + 18 ? "down" : "talk", blink: open });
          this.oldPartnerSit.at(-1.15, sitAt(0.55) - 0.25 * (1 - k), -1.25); this.oldPartnerSit.draw({ ...PART, mode: "sit", expr: f < fs(T.awake) + 18 ? "awake" : "happy", arms: "down", blink: open });
        }
      } else if (id === 3) {
        const chat = f >= fs(T.chat);
        this.oldHeroSit.at(-0.55, sitAt(0.55), -0.65); this.oldHeroSit.draw({ ...HERO, mode: "sit", expr: chat ? "talk" : "pray", talk: yap(f), arms: chat ? "talk" : "pray", look: chat ? -0.8 : 0, headTilt: chat ? 6 : 3, blink: chat ? open : 0 });
        this.oldPartnerSit.at(-1.15, sitAt(0.55), -1.25); this.oldPartnerSit.draw({ ...PART, mode: "sit", expr: chat ? "happy" : "pray", arms: chat ? "down" : "pray", look: chat ? 0.8 : 0, headTilt: chat ? -5 : -3 });
      } else {
        const tk = f >= fs(T.vecino) ? yap(f + 7) : 0;
        this.oldStand.at(1.05, 0, -1.5, 0.15); this.oldStand.draw({ ...HERO, arms: "candle", expr: f >= fs(T.vecino) && f % 40 < 20 ? "talk" : "happy", talk: tk, look: 0.8, blink: open });
        const k = sm((f - fs(T.door) - 6) / 10);
        this.neighbor.at(1.68, 0, -2.5 + 0.22 * k, -0.35); this.neighbor.draw({ cap: "#2f7a4a", gown: "#e8d9b4", moustache: "#5a4030", arms: "candle", expr: f >= fs(T.vecino) && f % 40 >= 20 ? "talk" : "happy", talk: yap(f), look: -0.8, bracelets: false });
      }
      return c;
    }
    // ---- presente: noche azul marino ----
    const lamp = id === 10;
    this.sun.color.set(lamp ? "#ffd9a8" : "#cfdcff"); this.sun.intensity = lamp ? 2.6 : 2.4;
    this.sun.position.set(lamp ? 3.4 : 3.2, lamp ? 3.0 : 3.6, lamp ? 1.6 : 1.2); this.sun.target.position.set(lamp ? 0.8 : -0.5, 0.5, -1);
    if (lamp) { TONE.uLitCol.value.set(1.4, 1.18, 1.0); CHAR.uCharTint.value.set(1.02, 0.96, 0.9); }
    else { TONE.uLitCol.value.set(0.95, 1.08, 1.45); CHAR.uCharTint.value.set(0.9, 0.95, 1.08); }
    TONE.uShadeCol.value.set(0.17, 0.2, 0.42); TONE.uShadeLift.value.set(0.02, 0.03, 0.1);
    TONE.uSat.value = 1.0; CHAR.uSideTint.value.set(0.84, 0.86, 1.0);
    for (const k of [this.heroLie, this.heroSit, this.heroRead, this.tata]) k.mesh.visible = false;
    // despertador
    const minute = f < fs(T.look) ? 0 : f < fs(T.t307) ? Math.min(6, Math.floor((f - fs(T.look)) / 6)) : 7;
    this.clock.set(`3:0${minute}`);
    const turnK = sm((f - fs(T.turn)) / 10);
    this.clock.g.rotation.set(0, Math.PI * turnK, kick(f, fs(T.turn) + 10, 0.06));
    const flipK = sm((f - fs(T.phone)) / 9);
    this.phone.rotation.set(0, 0, Math.PI * flipK); this.phone.position.y = 0.555 + 0.09 * Math.sin(Math.PI * flipK);
    this.phoneScreen.visible = flipK < 0.5;
    this.lampBulb.visible = true;
    if (id === 1) {
      this.heroLie.lie(0.23, 0.78, -0.75);
      this.heroLie.draw({ expr: f < fs(T.noCasual) ? "awake" : "tired", blink: open, look: 0, arms: "tuck" });
    } else if (id === 5) {
      this.heroLie.lie(0.23, 0.78 + (f >= fs(T.wakes) ? 0.01 * Math.sin(f / 2) * (1 - sm((f - fs(T.wakes)) / 20)) : 0), -0.75);
      let expr: MOpts["expr"] = "sleep";
      if (f >= fs(T.pee)) expr = "worried"; else if (f >= fs(T.snore)) expr = "tired"; else if (f >= fs(T.alc)) expr = "dazed"; else if (f >= fs(T.wakes)) expr = "shock";
      this.heroLie.draw({ expr, arms: "tuck", blink: expr === "worried" || expr === "tired" ? open : 0 });
    } else if (id === 6 || id === 8 || id === 9) {
      // sentado en la cama
      if (id === 9) {
        const r = f < fs(T.turn) - 6 ? sm((f - fs(T.trick)) / 10) * 0.3 : f < fs(T.phone) + 9 ? 1 : 1 - sm((f - fs(T.phone) - 9) / 10);
        this.heroSit.at(-0.82, sitAt(0.55), -0.75, 0, true);
        this.heroSit.draw({ mode: "sit", arms: "reach", reach: r, expr: f > fs(T.phone) + 12 ? "happy" : "smile", look: 0.6, blink: open });
      } else if (id === 6) {
        const turn = f >= fs(T.look) - 4;
        this.heroSit.at(-0.82, sitAt(0.55), -0.75);
        this.heroSit.draw({ mode: "sit", expr: turn ? "awake" : "worried", look: turn ? -1 : 0.3, headTilt: turn ? 6 : 0, blink: open });
      } else {
        const over = f >= fs(T.over);
        this.heroSit.at(-0.82, sitAt(0.55), -0.75);
        this.heroSit.draw({ mode: "sit", expr: over ? "shock" : "calc", look: over ? 0 : 0.5 * Math.sin(f / 9), headTilt: over ? 0 : -4, arms: over ? "down" : "down", blink: over ? 0 : open });
      }
    } else if (id === 10) {
      const yawn = f >= fs(T.yawn) && f < fs(T.yawn) + 26;
      this.heroRead.at(1.8, sitAt(0.42), -0.85, -0.1);
      this.heroRead.draw({ mode: "sit", arms: yawn ? "yawn" : "book", expr: yawn ? "yawn" : f >= fs(T.tata) + 16 ? "sleep" : "neutral", look: 0, blink: open, headTilt: f >= fs(T.tata) + 16 ? -8 * sm((f - fs(T.tata) - 16) / 12) : 0 });
      const tk = sm((f - fs(T.tata)) / 10);
      this.tata.at(1.05, 0, -1.2, 0.2, false, tk * (1 + 0.12 * Math.sin(Math.PI * Math.min(1, (f - fs(T.tata)) / 10))));
      this.tata.draw({ cap: "#c0353a", gown: "#efe2c4", moustache: "#9a9a9a", arms: "candle", expr: f >= fs(T.wink) && f < fs(T.wink) + 26 ? "wink" : "smile", bracelets: true });
    }
    return c;
  }
}
