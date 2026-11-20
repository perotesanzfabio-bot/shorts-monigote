// Escena de prueba "2 cervezas": bar (planos 1-2) y dormitorio de noche (plano 3).
// Reutiliza el look del zip: twoTone (shade.ts), cardShade (cardshade.ts), personajes Pen/bodyFront (toon.ts), NOINK (ink.ts).
import * as THREE from "three";
import { twoTone, TONE, CHAR, untone } from "../look/shade";
import { cardShade, CARD_K } from "../look/cardshade";
import { Pen, bodyFront, Outfit, Expr, Prop, INK } from "../look/toon";
import { NOINK } from "../look/ink";

export const FPS = 30;
export const SU = 0.00216; // metros por unidad de diseño (1000 u = 2,16 m)

const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (t * 6 - 15) + 10); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

// ---------------- materiales y texturas pintadas ----------------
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
    g.fillStyle = base; g.globalAlpha = 1; g.fillRect(0, i * 64, 512, 64);
    g.fillStyle = `rgba(0,0,0,${(1 - k) * 0.6 + 0.04})`; g.fillRect(0, i * 64, 512, 64);
    g.fillStyle = dark; g.fillRect(0, i * 64, 512, 5);
    const cut = r() * 512; g.fillRect(cut, i * 64, 5, 64);
    g.strokeStyle = "rgba(60,30,10,0.18)"; g.lineWidth = 2;
    for (let j = 0; j < 3; j++) { g.beginPath(); const y = i * 64 + 14 + j * 16 + r() * 6; g.moveTo(0, y); g.bezierCurveTo(170, y + 4, 340, y - 4, 512, y + 2); g.stroke(); }
  }
}, 3, 3);

const wallTex = (top: string, low: string, rail: string) => canvasTex(512, 512, (g) => {
  g.fillStyle = top; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(255,255,255,0.05)";
  for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 30, 300);
  g.fillStyle = low; g.fillRect(0, 300, 512, 212);
  g.fillStyle = "rgba(0,0,0,0.25)"; for (let x = 0; x < 512; x += 128) g.fillRect(x, 300, 6, 212);
  g.fillStyle = rail; g.fillRect(0, 290, 512, 18);
  g.fillStyle = "#0b0a0c"; g.fillRect(0, 288, 512, 4); g.fillRect(0, 306, 512, 4);
}, 2, 1);

const posterTex = () => canvasTex(300, 420, (g) => {
  g.fillStyle = "#f3e2b8"; g.fillRect(0, 0, 300, 420);
  g.fillStyle = "#c7402d"; g.beginPath(); g.arc(150, 170, 95, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#f2a91f"; g.fillRect(105, 120, 90, 120); g.fillStyle = "#fffaf0"; g.fillRect(98, 105, 104, 26);
  g.fillStyle = "#2a1c22"; g.font = "bold 46px sans-serif"; g.textAlign = "center"; g.fillText("BAR", 150, 330);
  g.font = "bold 26px sans-serif"; g.fillText("LA ESQUINA", 150, 372);
  g.lineWidth = 10; g.strokeStyle = "#2a1c22"; g.strokeRect(5, 5, 290, 410);
});

const windowTex = (moon: boolean) => canvasTex(256, 320, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 320); gr.addColorStop(0, "#152a5c"); gr.addColorStop(1, "#3a5a9a");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 320);
  const r = rng(9); g.fillStyle = "#e8f0ff";
  for (let i = 0; i < 26; i++) g.fillRect(r() * 256, r() * 200, 2, 2);
  if (moon) { g.fillStyle = "#fff6d6"; g.beginPath(); g.arc(180, 80, 30, 0, Math.PI * 2); g.fill(); g.fillStyle = "#152a5c"; g.beginPath(); g.arc(166, 72, 26, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#1b2240"; // tejados de enfrente
  g.beginPath(); g.moveTo(0, 320); g.lineTo(0, 250); g.lineTo(60, 220); g.lineTo(120, 250); g.lineTo(120, 230); g.lineTo(200, 230); g.lineTo(200, 260); g.lineTo(256, 240); g.lineTo(256, 320); g.fill();
  g.fillStyle = "#ffcc66"; g.fillRect(150, 255, 14, 18); g.fillRect(30, 268, 12, 16);
  g.fillStyle = "#2a1c22"; g.fillRect(122, 0, 12, 320); g.fillRect(0, 150, 256, 12);
});

const clockTex = () => canvasTex(256, 128, (g) => {
  g.fillStyle = "#120808"; g.fillRect(0, 0, 256, 128);
  g.fillStyle = "#ff3b2f"; g.font = "bold 92px monospace"; g.textAlign = "center"; g.textBaseline = "middle";
  g.shadowColor = "#ff3b2f"; g.shadowBlur = 16; g.fillText("3:00", 128, 68);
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

/** jarra de cerveza 3D (cristal ámbar + espuma + asa) */
const mug = (parent: THREE.Object3D) => {
  const g = new THREE.Group();
  cyl(0.055, 0.05, 0.15, lam("#f2a91f"), 0, 0, 0, g);
  cyl(0.06, 0.057, 0.035, lam("#fffaf0", 0.6), 0, 0.14, 0, g);
  const h = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.011, 8, 16, Math.PI), lam("#f5c45a"));
  h.rotation.z = -Math.PI / 2; h.position.set(0.058, 0.075, 0); h.castShadow = true; g.add(h);
  parent.add(g); return g;
};

// ---------------- personaje (tarjeta 2D iluminada) ----------------
export const HERO: Outfit = { jacket: "#2f8f83", pants: "#2e3552", boots: "#3a2a22", hat: "hair", hair: "#4a2f22", skin: "#ffe2c2" };
class Card {
  cv = document.createElement("canvas"); tex: THREE.CanvasTexture; mesh: THREE.Mesh; key = "";
  constructor(parent: THREE.Object3D) {
    this.cv.width = 720; this.cv.height = 1200;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const geo = new THREE.PlaneGeometry(600 * SU, 1000 * SU); geo.translate(0, (975 - 500) * SU, 0); // origen en las suelas
    const mat = cardShade(new THREE.MeshLambertMaterial({ map: this.tex, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.scale.setScalar(0.82); this.mesh.layers.set(NOINK); this.mesh.renderOrder = 1; this.mesh.receiveShadow = false;
    parent.add(this.mesh);
  }
  draw(expr: Expr, blink: number, prop: Prop, tilt: number, headTilt: number, mode: "stand" | "sit" = "stand") {
    const key = JSON.stringify([expr, blink.toFixed(2), prop, tilt.toFixed(1), headTilt.toFixed(1), mode]);
    if (key === this.key) return; this.key = key;
    const g = this.cv.getContext("2d")!;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 720, 1200); g.setTransform(1.2, 0, 0, 1.2, 0, 0);
    bodyFront(new Pen(g), HERO, { expr, blink, prop, mode, tilt, headTilt, seed: 4, light: -2.2 });
    this.tex.needsUpdate = true;
  }
}

// ---------------- línea de tiempo (sincronizada con voice.mp3, 40,25 s) ----------------
export const fs = (sec: number) => Math.round(sec * FPS);
export const T = {
  slide: [0.7, 1.2], drink: [2.25, 3.7], doubt: 4.3, close: 6.4, tDown: [7.2, 8.7], tUp: [9.4, 10.5],
  bed: 10.9, sleep: 11.6, crack: 17.3, clock: 19.0, sDown: [19.6, 22.6], wake2: 22.6,
  diagram: 24.45, calendar: 28.7, bar2: 32.9, putDown: [34.8, 35.5], threeH: 35.9, water: [37.9, 38.6], check: 38.75, end: 40.25,
};
export const TOTAL = fs(T.end);

const BLINKS = [fs(1.9), fs(5.0), fs(7.0), fs(9.9), fs(20.6), fs(23.6), fs(33.6), fs(36.6), fs(39.4)];
const blinkAt = (f: number) => { for (const b of BLINKS) { const d = f - b; if (d >= 0 && d < 4) return [0.5, 1, 1, 0.5][d]; } return 0; };

export type ShotId = 1 | 3 | 4 | 6 | 7 | 9;
export const SHOTS: { id: ShotId; a: number; b: number }[] = [
  { id: 1, a: 0, b: fs(T.close) }, { id: 3, a: fs(T.close), b: fs(T.bed) }, { id: 4, a: fs(T.bed), b: fs(T.clock) },
  { id: 6, a: fs(T.clock), b: fs(T.diagram) }, { id: 7, a: fs(T.diagram), b: fs(T.bar2) }, { id: 9, a: fs(T.bar2), b: TOTAL + 1 },
];
export const XFADE = 9;
const FADES = [{ at: fs(T.bed), from: 3 as ShotId, to: 4 as ShotId }, { at: fs(T.bar2), from: 7 as ShotId, to: 9 as ShotId }];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: ShotId; alpha: number }[] => {
  for (const x of FADES) if (f >= x.at && f < x.at + XFADE) return [{ id: x.from, alpha: 1 }, { id: x.to, alpha: sm((f - x.at) / XFADE) }];
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export const SLIDE = [fs(T.slide[0]), fs(T.slide[1])];
const kick = (f: number, at: number, amp: number) => { const d = f - at; return d < 0 || d > 7 ? 0 : amp * (1 - d / 7) * (d % 2 ? -1 : 1); };
const deg = Math.PI / 180;

export const camAt = (id: ShotId, f: number) => {
  if (id === 1) {
    const t = f / fs(T.close), push = 1 - 0.18 * sm(t) - (f > fs(T.doubt) ? 0.06 * sm((f - fs(T.doubt)) / 20) : 0);
    return { pos: V(0.22 * (1 - t) - 0.08, 1.22, 2.55 * push), look: V(0, 0.86 + 0.06 * t, 0), fov: 42, roll: 4.2 * deg + kick(f, SLIDE[1], 0.012), cInf: 9, focus: 2.45 * push };
  }
  if (id === 3) {
    const t = (f - fs(T.close)) / (fs(T.bed) - fs(T.close));
    return { pos: V(0.3, 1.22 + 0.02 * t, 2.0 - 0.25 * sm(t)), look: V(0.02, 1.07, 0), fov: 32, roll: -4.4 * deg, cInf: 14, focus: 1.85 - 0.25 * sm(t) };
  }
  if (id === 4) {
    const t = (f - fs(T.bed)) / (fs(T.clock) - fs(T.bed));
    return { pos: V(0.7 - 0.3 * t, 1.75 - 0.12 * t, 2.7 - 0.7 * sm(t)), look: V(-0.55, 0.74, -0.9), fov: 38, roll: 4 * deg + kick(f, fs(T.crack), 0.014), cInf: 7, focus: 2.9 - 0.6 * sm(t) };
  }
  if (id === 6) {
    const t = (f - fs(T.clock)) / (fs(T.diagram) - fs(T.clock));
    return { pos: V(-1.3 + 0.04 * t, 1.12, 1.45 - 0.15 * sm(t)), look: V(-1.36, 0.6, -0.45), fov: 54, roll: -4.2 * deg, cInf: 8, focus: 1.6 };
  }
  if (id === 7) {
    const t = (f - fs(T.diagram)) / (fs(T.bar2) - fs(T.diagram));
    return { pos: V(0.5 - 0.2 * t, 1.6, 2.4 - 0.3 * t), look: V(-0.5, 0.78, -0.9), fov: 40, roll: 3 * deg, cInf: 22, focus: 0.6 };
  }
  const t = (f - fs(T.bar2)) / (TOTAL - fs(T.bar2));
  return { pos: V(-0.32 + 0.1 * t, 1.18, 2.3 - 0.2 * sm(t)), look: V(0.05, 0.92, 0), fov: 40, roll: -4.2 * deg, cInf: 10, focus: 2.2 };
};

/** posición de la cabeza en el mundo (para los Zzz y efectos 2D) */
export const HEAD_BED = V(-0.95, 0.8, -0.8);

// ---------------- mundo ----------------
export class World {
  root = new THREE.Group(); bar = new THREE.Group(); bed = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 3); hemi = new THREE.HemisphereLight("#ffffff", "#333333", 0.4);
  heroBar: Card; heroBed: Card; mug1: THREE.Group; mug2: THREE.Group;
  constructor() {
    this.root.add(this.bar, this.bed, this.sun, this.sun.target, this.hemi);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera; sc.left = -4; sc.right = 4; sc.top = 4; sc.bottom = -4; sc.near = 0.5; sc.far = 20;
    this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.02;
    this.buildBar(); this.buildBed();
    this.heroBar = new Card(this.bar); this.heroBed = new Card(this.bed);
    this.mug1 = mug(this.bar); this.mug2 = mug(this.bar);
    this.mug1.visible = false; // la primera la lleva en la mano (dibujada en la tarjeta)
  }
  buildBar() {
    const B = this.bar;
    const floor = flat(12, 12, texMat(planks("#9a6438", "#3a2216")), 0, 0, 0, B); floor.rotation.x = -Math.PI / 2;
    flat(12, 4, texMat(wallTex("#a9513f", "#5b3524", "#2e1a12")), 0, 2, -3, B);
    flat(8, 4, texMat(wallTex("#b5513b", "#5b3524", "#2e1a12")), -3.2, 2, 0, B, Math.PI / 2);
    flat(8, 4, texMat(wallTex("#b5513b", "#5b3524", "#2e1a12")), 3.2, 2, 0, B, -Math.PI / 2);
    // estantería con botellas detrás
    const wood = lam("#5b3524");
    box(2.6, 0.06, 0.3, wood, 0.6, 1.55, -2.84, B); box(2.6, 0.06, 0.3, wood, 0.6, 2.05, -2.84, B);
    const cols = ["#2f7a4a", "#7a2f3a", "#d9a441", "#2f5f8a", "#8a5a2f", "#3a7a6a", "#c25a3a"], r = rng(5);
    for (const y of [1.61, 2.11]) for (let i = 0; i < 9; i++) {
      const x = -0.55 + i * 0.27 + r() * 0.05, h = 0.22 + r() * 0.12, c = lam(cols[Math.floor(r() * cols.length)]);
      cyl(0.045, 0.05, h, c, x, y, -2.84, B, 14); cyl(0.016, 0.03, 0.08, c, x, y + h, -2.84, B, 10);
    }
    flat(0.75, 1.05, texMat(posterTex()), -1.55, 1.75, -2.98, B);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.35), new THREE.MeshBasicMaterial({ map: windowTex(false), toneMapped: true }));
    win.position.set(2.0, 1.8, -2.98); B.add(win);
    box(1.24, 0.08, 0.08, wood, 2.0, 2.47, -2.95, B); box(1.24, 0.08, 0.08, wood, 2.0, 1.05, -2.95, B);
    // mesas al fondo
    for (const [x, z] of [[-1.9, -1.6], [2.1, -1.4]]) {
      cyl(0.45, 0.45, 0.05, lam("#7a4a2a"), x, 0.72, z, B); cyl(0.05, 0.05, 0.72, lam("#2a1c18"), x, 0, z, B);
      cyl(0.2, 0.2, 0.05, lam("#2f5f8a"), x + 0.55, 0.45, z, B); cyl(0.03, 0.03, 0.45, lam("#2a1c18"), x + 0.55, 0, z, B);
    }
    // barra en primer término (tapa las piernas)
    box(4.4, 0.72, 0.55, lam("#6e3f22"), 0, 0, 0.62, B);
    box(4.6, 0.07, 0.75, lam("#3e2416"), 0, 0.72, 0.6, B);
    box(4.4, 0.08, 0.06, lam("#d9a441"), 0, 0.12, 0.92, B); // reposapiés dorado
    // lámparas colgantes con bombilla que brilla
    for (const x of [-1.2, 1.2]) {
      cyl(0.008, 0.008, 1.0, lam("#1a1a1a"), x, 2.6, 0.2, B, 6);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.24, 24, 1, true), lam("#2f6a5a"));
      (shade.material as THREE.Material).side = THREE.DoubleSide; shade.position.set(x, 2.58, 0.2); B.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.4, 1.3) }));
      bulb.position.set(x, 2.45, 0.2); B.add(bulb);
    }
  }
  buildBed() {
    const R = this.bed;
    const floor = flat(10, 10, texMat(planks("#7a6a8a", "#2e2638", 7)), 0, 0, 0, R); floor.rotation.x = -Math.PI / 2;
    flat(10, 4, texMat(wallTex("#6f86b8", "#4d5f8f", "#2a3358")), 0, 2, -2.1, R);
    flat(8, 4, texMat(wallTex("#6a80b0", "#4d5f8f", "#2a3358")), -2.6, 2, 0, R, Math.PI / 2);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.15), new THREE.MeshBasicMaterial({ map: windowTex(true) }));
    win.position.set(1.35, 1.6, -2.08); R.add(win);
    const fr = lam("#e8e2d0"); box(1.07, 0.07, 0.07, fr, 1.35, 2.16, -2.05, R); box(1.07, 0.07, 0.07, fr, 1.35, 1.0, -2.05, R);
    box(0.07, 1.2, 0.07, fr, 0.84, 1.0, -2.05, R); box(0.07, 1.2, 0.07, fr, 1.86, 1.0, -2.05, R);
    // cama
    const wood = lam("#8a5a34");
    box(2.3, 0.35, 1.5, wood, -0.2, 0, -0.95, R);
    box(0.1, 1.05, 1.5, wood, -1.32, 0, -0.95, R); // cabecero
    box(2.15, 0.2, 1.4, lam("#f1ede4"), -0.2, 0.35, -0.95, R); // colchón
    const pil = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.6, 6, 16), lam("#fbf8f1"));
    pil.rotation.x = Math.PI / 2; pil.scale.set(1.15, 0.8, 0.6); pil.position.set(-1.0, 0.64, -1.15); pil.castShadow = pil.receiveShadow = true; R.add(pil);
    // manta abultada delante del cuerpo (la tarjeta va detrás de su cara frontal, asoma la cabeza)
    const quilt = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 1.45, 8, 24), lam("#c9544a"));
    quilt.rotation.z = Math.PI / 2; quilt.scale.set(1, 1, 2.6); quilt.position.set(0.25, 0.74, -0.95);
    quilt.castShadow = quilt.receiveShadow = true; R.add(quilt);
    // mesilla con despertador 3:00
    box(0.46, 0.55, 0.45, lam("#6e4a30"), -1.62, 0, -0.1, R);
    box(0.26, 0.13, 0.12, lam("#2a2a33"), -1.6, 0.55, -0.05, R);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.09), new THREE.MeshBasicMaterial({ map: clockTex(), color: new THREE.Color(2.2, 2.2, 2.2) }));
    face.position.set(-1.6, 0.615, 0.011); face.layers.set(NOINK); R.add(face);
    // cuadro y alfombra
    flat(0.6, 0.45, lam("#d9a441"), -0.4, 1.75, -2.08, R);
    flat(0.5, 0.35, lam("#3f6fb5"), -0.4, 1.75, -2.07, R);
    const rug = flat(1.8, 1.0, lam("#3a6a5a"), 0.3, 0.005, 0.4, R); rug.rotation.x = -Math.PI / 2;
  }
  /** pose del mundo para el plano id en el frame f */
  update(id: ShotId, f: number, cam: THREE.PerspectiveCamera) {
    const inBed = id === 4 || id === 6 || id === 7;
    this.bar.visible = !inBed; this.bed.visible = inBed;
    const c = camAt(id, f);
    cam.position.copy(c.pos); cam.fov = c.fov; cam.up.set(0, 1, 0); cam.lookAt(c.look);
    cam.rotateZ(c.roll); cam.updateProjectionMatrix();
    if (!inBed) {
      const warm = id === 9;
      this.sun.color.set(warm ? "#ffe0b0" : "#ffe6c4"); this.sun.intensity = 3; this.sun.position.set(warm ? 2.4 : -2.2, 4.2, 3.0); this.sun.target.position.set(0, 1, -0.5);
      if (warm) TONE.uLitCol.value.set(1.62, 1.3, 0.92); else TONE.uLitCol.value.set(1.5, 1.2, 0.86);
      TONE.uShadeCol.value.set(0.36, 0.27, 0.42); TONE.uShadeLift.value.set(0.03, 0.02, 0.06);
      TONE.uSat.value = 1.05; CHAR.uCharTint.value.set(1.0, 0.9, 0.8); CHAR.uSideTint.value.set(0.88, 0.84, 0.96);
      const hk = this.heroBar.mesh; hk.position.set(0, 0, 0); hk.rotation.set(0, Math.atan2(c.pos.x, c.pos.z) * 0.6, 0);
      let prop: Prop = null, expr: Expr = "smile", tilt = 0, head = 0, open = blinkAt(f);
      if (id === 1) {
        const k = sm((f - fs(T.drink[0])) / 12) - sm((f - fs(T.drink[1]) + 10) / 10);
        // "pero no como crees": se queda con la jarra a medio camino
        const doubt = f >= fs(T.doubt) ? 0.45 * sm((f - fs(T.doubt)) / 8) : 0;
        prop = ["beer", Math.max(k, doubt)];
        expr = f < SLIDE[1] ? "smile" : f < fs(T.doubt) ? (k > 0.6 ? "smile_closed" : "grin") : "nervous";
        head = f >= fs(T.doubt) ? -4 * sm((f - fs(T.doubt)) / 8) : 0;
      } else if (id === 3) {
        const down = f >= fs(T.tDown[0]) && f < fs(T.tUp[0]), up = f >= fs(T.tUp[0]);
        prop = ["beer", 0.2];
        expr = down ? "dazed" : up ? "smile" : "nervous";
        tilt = down ? 2.2 * Math.sin((f - fs(T.tDown[0])) / 7) : 0;
        head = up ? 7 * Math.sin(Math.min(1, (f - fs(T.tUp[0])) / 18) * Math.PI) : tilt * 0.8; // gesto de "bah"
      } else {
        // la solución: deja la cerveza, luego vaso de agua y aprobación
        const putK = sm((f - fs(T.putDown[0])) / (fs(T.putDown[1]) - fs(T.putDown[0])));
        if (f < fs(T.putDown[1])) prop = ["beer", 0.15 * (1 - putK)];
        else if (f >= fs(T.water[0])) prop = ["water", 0.35 * sm((f - fs(T.water[0])) / 12)];
        expr = f >= fs(T.check) ? "grin" : f >= fs(T.water[0]) ? "smile_closed" : "smile";
        head = f >= fs(T.check) ? 4 * Math.sin(Math.min(1, (f - fs(T.check)) / 14) * Math.PI) : 0;
      }
      if (expr === "smile_closed" || expr === "dazed") open = 0;
      this.heroBar.draw(expr, open, prop, tilt, head);
      // jarras en la barra
      const t2 = sm((f - SLIDE[0]) / (SLIDE[1] - SLIDE[0]));
      this.mug2.visible = id !== 9 && (f >= SLIDE[0] - 1 || id === 3);
      this.mug2.position.set(id === 3 ? 0.3 : lerp(2.6, 0.34, t2), 0.79, 0.45);
      this.mug2.rotation.set(0, 0, id === 1 ? kick(f, SLIDE[1], 0.12) : 0);
      this.mug1.visible = id === 9 && f >= fs(T.putDown[1]);
      this.mug1.position.set(0.3, 0.79, 0.42);
      this.mug1.rotation.set(0, 0, kick(f, fs(T.putDown[1]), 0.1));
    } else {
      this.sun.color.set("#cfdcff"); this.sun.intensity = 2.4; this.sun.position.set(3.2, 3.6, 1.2); this.sun.target.position.set(-0.5, 0.5, -1);
      TONE.uLitCol.value.set(0.95, 1.08, 1.45); TONE.uShadeCol.value.set(0.2, 0.22, 0.42); TONE.uShadeLift.value.set(0.02, 0.03, 0.09);
      TONE.uSat.value = 1.0; CHAR.uCharTint.value.set(0.86, 0.92, 1.08); CHAR.uSideTint.value.set(0.84, 0.86, 1.0);
      const hk = this.heroBed.mesh;
      const restless = f > fs(T.wake2) && f < fs(T.diagram) ? 0.05 * Math.sin((f - fs(T.wake2)) / 3.5) * (1 - sm((f - fs(T.wake2)) / 40)) : 0;
      hk.rotation.set(0, 0, Math.PI / 2 + restless);
      hk.position.set(0.23, 0.8, -0.8);
      let expr: Expr = "neutral", open = 0;
      if (f < fs(T.sleep)) { expr = "smile_closed"; open = 0; }
      else if (f < fs(T.crack)) { expr = "neutral"; open = 1; } // dormido
      else if (f < fs(T.crack) + 14) { expr = "shock"; open = 0; }
      else if (f < fs(T.wake2)) { expr = "nervous"; open = blinkAt(f); }
      else if (f < fs(T.diagram)) { expr = "pained"; open = 0; }
      else { expr = "nervous"; open = blinkAt(f); }
      this.heroBed.draw(expr, open, null, 0, 0);
    }
    return c;
  }
}
export { INK, untone };
