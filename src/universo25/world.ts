// "Le dieron el paraíso a unos ratones… y se extinguieron": la caja-paraíso (por fuera con el neón y por dentro, a escala
// de ratón), el laboratorio de 1968 y el salón del final. Mismo look que los otros vídeos (twoTone, cardShade, tinta).
import * as THREE from "three";
import { twoTone, TONE, CHAR } from "../look/shade";
import { cardShade, CARD_K } from "../look/cardshade";
import { Pen } from "../look/toon";
import { NOINK } from "../look/ink";
import { drawMonigote, drawMouse, drawPup, drawHand, MOpts, MouseOpts } from "./monigote";

export const FPS = 30;
export const SU = 0.00216;
const CARD_S = 0.82;
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (t * 6 - 15) + 10); };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const deg = Math.PI / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------- línea de tiempo (voz_universo25.mp3, 67,9 s; tiempos de faster-whisper) ----------------
export const fs = (sec: number) => Math.round(sec * FPS);
export const T = {
  paraiso: 0.52, ratones: 1.3, yy: 2.04, extinguieron: 3.0,
  y1968: 4.5, cientifico: 7.46, calhoun: 8.72, construye: 9.3, caja: 10.48, llaman: 11.18,
  paraiso2: 12.32, comida: 14.24, agua: 16.06, enfermedades: 17.46, depredadores: 18.78,
  mete: 20.54, ocho: 21.34, ratones5: 21.6,
  principio: 23.08, genial: 23.94, casi: 25.02, cria: 25.6, muere: 25.9,
  poblacion: 26.86, duplica: 27.36, meses: 28.22, pero: 28.56,
  llegar: 29.66, dosmil: 29.96, algo: 31.54, rompe: 32.18,
  madres: 33.5, abandonan: 33.72, crias: 34.46, machos: 35.44, dominantes: 35.72, desbordados: 36.4,
  peleando: 38.06, otros: 39.02, acicalandose: 39.78,
  calhoun2: 40.98, guapos: 42.3, limpios: 43.18, perfectos: 44.0, sin2: 45.28, interes: 45.64, aparearse: 46.16,
  ultimo: 47.28, nace: 47.78, seiscientos: 48.28, colonia: 49.56, desaparece: 49.88,
  decadas: 51.16, profecia: 52.38, esto: 53.28, humanidad: 54.36,
  curioso: 55.52, caja14: 56.54, doble: 57.78, nofue: 58.04, espacio: 59.16,
  naturaleza: 60.26, pierde: 61.24, va: 61.94, aqui: 62.92, huir: 63.6,
  compartirlo: 64.76, recuerda: 65.78, tu: 66.62, raton: 67.2, end: 67.9,
};
export const TOTAL = fs(69.6);

export type ShotId = "neon" | "off" | "cal" | "plans" | "in1" | "in2" | "drop" | "happy" | "grid" | "crack" | "mother" | "king" | "split1" | "guapo1" | "guapo2" | "day600" | "news" | "space" | "split2" | "sofa";
const SH: [ShotId, number][] = [["neon", 0], ["off", 2.0], ["cal", 4.4], ["plans", 9.2], ["in1", 11.5], ["in2", 16.0], ["drop", 20.4], ["happy", 22.8], ["grid", 26.6],
  ["crack", 29.4], ["mother", 33.2], ["king", 35.2], ["split1", 37.2], ["guapo1", 40.8], ["guapo2", 44.5], ["day600", 47.1], ["news", 50.8], ["space", 55.2], ["split2", 59.9], ["sofa", 64.1]];
export const SHOTS = SH.map(([id, t], i) => ({ id, a: fs(t), b: i + 1 < SH.length ? fs(SH[i + 1][1]) : TOTAL }));
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export type SetId = "box" | "lab" | "room" | "none";
export const setOf = (id: ShotId): SetId => (id === "cal" || id === "plans" ? "lab" : id === "sofa" ? "room" : id === "grid" || id === "split1" || id === "news" || id === "split2" ? "none" : "box");
/** luz fría (después de "algo se rompe") */
export const isCold = (id: ShotId, f: number) => id === "mother" || id === "king" || id === "day600" || id === "space" || (id === "crack" && f >= fs(T.rompe)) || id === "guapo1" || id === "guapo2";

const BLINKS = [1.0, 6.2, 8.4, 10.9, 14.8, 19.0, 23.6, 27.0, 31.0, 34.4, 38.0, 41.9, 46.6, 52.0, 57.3, 61.0, 65.0].map(fs);
export const blinkAt = (f: number, off = 0) => { for (const b of BLINKS) { const d = f - b - off; if (d >= 0 && d < 4) return [0.5, 1, 1, 0.5][d]; } return 0; };
const kick = (f: number, at: number, amp: number) => { const d = f - at; return d < 0 || d > 7 ? 0 : amp * (1 - d / 7) * (d % 2 ? -1 : 1); };

// ---------------- cámaras ----------------
type Cam = { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number; cInf: number; focus: number };
const prog = (id: ShotId, f: number) => { const s = SHOTS.find((x) => x.id === id)!; return Math.min(1, Math.max(0, (f - s.a) / (s.b - s.a))); };
const LV = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, t);
export const NEST = V(2.2, 0, 0.6);
export const KING = V(0, 0, 0.4);
export const GUAPO = V(0.15, 0, 1.2);
export const SCI = V(0.15, 0, -1.25);
export const CAL = V(-1.15, 1.6, -2.19);
export const HAND_Y = 1.3;
export const camAt = (id: ShotId, f: number): Cam => {
  const t = prog(id, f), e = sm(t);
  const C = (pos: THREE.Vector3, look: THREE.Vector3, fov: number, roll = 0, cInf = 9, focus?: number): Cam => ({ pos, look, fov, roll, cInf, focus: focus ?? pos.distanceTo(look) });
  switch (id) {
    case "neon": return C(V(0, 6.2 - 0.4 * e, 11.5 - 1.2 * e), V(0, 1.2, -1.0), 38, 1.5 * deg, 10);
    case "off": return C(V(0, 5.8 - 0.3 * e, 10.3 - 1.0 * e), V(0, 1.2, -1.0), 38, 1.5 * deg + kick(f, fs(T.extinguieron) + 2, 0.03), 10);
    case "cal": {
      const k = sm((f - fs(T.cientifico) + 12) / 30);
      const pos = LV(V(-1.05, 1.6, -1.1), V(0.1, 1.45, 1.3), k), look = LV(V(-1.15, 1.58, -2.2), V(0.1, 1.15, -1.25), k);
      return C(pos, look, 42, lerp(-2, 1.5, k) * deg, 9);
    }
    case "plans": return C(V(-0.1 + 0.15 * e, 1.25, 0.85 - 0.3 * e), V(-0.45, 1.0, -1.25), 44, -2 * deg, 9);
    case "in1": return C(V(-3.2 + 2.0 * e, 1.0 + 0.15 * e, 3.4 - 0.9 * e), V(-0.3 + 0.4 * e, 0.8, -0.8), 50, 2 * deg, 12);
    case "in2": return C(V(-1.0 + 2.8 * e, 1.3 + 1.3 * e, 2.3 + 0.8 * e), V(0.6 + 0.4 * e, 0.6, -2.2 + 0.6 * e), 50, -2 * deg, 12);
    case "drop": return C(V(0.3, 2.5, 4.8), V(0, 1.0, 0.2), 46, 1 * deg + kick(f, fs(T.ocho), 0.008), 12);
    case "happy": {
      const k = sm((f - fs(T.casi) + 6) / 26);
      const pos = LV(V(-0.6, 2.6, 5.0), V(NEST.x - 0.4, 1.2, NEST.z + 2.5), k), look = LV(V(0.3, 0.5, 0), V(NEST.x, 0.4, NEST.z), k);
      return C(pos, look, 46, lerp(-1.5, 2, k) * deg, 11);
    }
    case "crack": return C(V(0.2, 4.6 - 0.6 * e, 6.6 - 1.0 * e), V(0, 0.4, 0), 44, -1.5 * deg + kick(f, fs(T.rompe), 0.04), 12);
    case "mother": return C(V(NEST.x - 0.7, 1.2, NEST.z + 3.2 - 0.3 * e), V(NEST.x - 0.45, 0.35, NEST.z + 0.5), 48, 2 * deg, 10);
    case "king": return C(V(0.1, 2.4 - 0.6 * e, KING.z + 4.4 - 1.6 * e), V(0, 0.6, KING.z), 46, -2 * deg, 10);
    case "guapo1": return C(V(GUAPO.x + 0.5 - 0.2 * e, 0.8, GUAPO.z + 2.9 - 0.4 * e), V(GUAPO.x + 0.3, 0.45, GUAPO.z - 0.3), 42, 2.5 * deg, 9);
    case "guapo2": return C(V(GUAPO.x - 0.3 + 0.1 * e, 0.85, GUAPO.z + 3.0), V(GUAPO.x - 0.35, 0.45, GUAPO.z), 44, -2 * deg + kick(f, fs(T.aparearse), 0.015), 9);
    case "day600": return C(V(1.3, 2.0 + 0.6 * e, 3.6 + 0.9 * e), V(1.3, 0.35, 0.4), 46, 1.5 * deg, 11);
    case "space": return C(V(0, 9.0 - 0.6 * e, 7.0 - 0.6 * e), V(0, 0, -0.4), 46, 0, 14);
    case "sofa": {
      const k = sm((f - fs(T.recuerda) + 8) / 20);
      const pos = LV(V(0.25, 1.25, 1.9), V(0.08, 1.05, -0.1), k), look = LV(V(0, 0.75, -1.4), V(0.0, 0.95, -1.4), k);
      return C(pos, look, 44, lerp(1.5, -1, k) * deg, 9);
    }
    default: return C(V(0, 2, 5), V(0, 0.5, 0), 45);
  }
};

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
const planks = (base: string, dark: string, seed = 3, rep = 3) => canvasTex(512, 512, (g) => {
  const r = rng(seed);
  for (let i = 0; i < 8; i++) {
    const k = 0.9 + r() * 0.2;
    g.fillStyle = base; g.fillRect(0, i * 64, 512, 64);
    g.fillStyle = `rgba(0,0,0,${(1 - k) * 0.6 + 0.04})`; g.fillRect(0, i * 64, 512, 64);
    g.fillStyle = dark; g.fillRect(0, i * 64, 512, 5); g.fillRect(r() * 512, i * 64, 5, 64);
  }
}, rep, rep);
/** virutas de madera del suelo de la caja */
const shavings = (seed = 4) => canvasTex(512, 512, (g) => {
  const r = rng(seed); g.fillStyle = "#e9cf98"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 700; i++) {
    const x = r() * 512, y = r() * 512, a = r() * Math.PI, l = 6 + r() * 16;
    g.strokeStyle = r() < 0.5 ? "rgba(170,120,60,0.35)" : "rgba(255,240,200,0.6)"; g.lineWidth = 2 + r() * 3;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 4, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
}, 4, 4);
/** malla de alambre (transparente) */
const meshTex = (cells = 8) => canvasTex(256, 256, (g) => {
  g.clearRect(0, 0, 256, 256); g.strokeStyle = "#c9d2e6"; g.lineWidth = 7;
  for (let i = 0; i <= cells; i++) { const x = (i * 256) / cells; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(256, x); g.stroke(); }
});
const panels = (base: string) => canvasTex(512, 256, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "rgba(0,0,0,0.16)"; for (let x = 0; x < 512; x += 128) g.fillRect(x, 0, 6, 256);
  g.fillStyle = "rgba(255,255,255,0.18)"; for (let x = 0; x < 512; x += 128) for (const y of [20, 236]) { g.beginPath(); g.arc(x + 24, y, 5, 0, 7); g.arc(x + 104, y, 5, 0, 7); g.fill(); }
}, 3, 1);
const font = (px: number, fam = "Anton, Impact, sans-serif") => `${px}px ${fam}`;
const MONO = "'IBM Plex Mono', monospace";
const neonTex = () => canvasTex(1024, 300, (g) => {
  g.clearRect(0, 0, 1024, 300); g.textAlign = "center"; g.textBaseline = "middle"; g.font = font(210);
  g.shadowColor = "#ff6fb5"; g.shadowBlur = 40; g.strokeStyle = "#ff9fd0"; g.lineWidth = 16; g.strokeText("PARAÍSO", 512, 160);
  g.shadowBlur = 0; g.strokeStyle = "#fff2fa"; g.lineWidth = 6; g.strokeText("PARAÍSO", 512, 160);
});
const calTex = () => canvasTex(400, 520, (g) => {
  g.fillStyle = "#fbf6ea"; g.fillRect(0, 0, 400, 520);
  g.fillStyle = "#d8322a"; g.fillRect(0, 0, 400, 90); g.fillStyle = "#fff"; g.font = font(60); g.textAlign = "center"; g.fillText("JULIO", 200, 70);
  g.fillStyle = "#241726"; g.font = font(150); g.fillText("1968", 200, 250);
  g.font = font(22, MONO); g.fillStyle = "#7a5a64";
  for (let i = 0; i < 31; i++) g.fillText(String(i + 1), 50 + (i % 7) * 50, 320 + Math.floor(i / 7) * 42);
  g.fillStyle = "#2a2030"; for (const x of [90, 310]) { g.beginPath(); g.arc(x, 18, 10, 0, 7); g.fill(); }
});
const boardTex = () => canvasTex(900, 560, (g) => {
  g.fillStyle = "#24433a"; g.fillRect(0, 0, 900, 560);
  g.strokeStyle = "rgba(240,240,230,0.85)"; g.fillStyle = "rgba(240,240,230,0.9)"; g.lineWidth = 6; g.lineCap = "round";
  // caja en perspectiva con torres
  g.beginPath(); g.moveTo(120, 220); g.lineTo(400, 150); g.lineTo(560, 230); g.lineTo(280, 310); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(120, 220); g.lineTo(120, 380); g.lineTo(280, 470); g.lineTo(560, 390); g.lineTo(560, 230); g.moveTo(280, 310); g.lineTo(280, 470); g.stroke();
  for (let i = 0; i < 4; i++) { g.strokeRect(150 + i * 28, 240 - i * 7, 18, 60); }
  g.font = font(64); g.textAlign = "left"; g.fillText("UNIVERSO 25", 600, 120);
  g.font = font(80); g.fillText("∞", 640, 250); g.font = font(40, "Caveat, cursive"); g.fillText("comida", 720, 240); g.fillText("agua", 720, 300);
  g.font = font(36, "Caveat, cursive"); g.fillText("2,6 m x 2,6 m", 610, 400);
});
const blueprintTex = () => canvasTex(512, 380, (g) => {
  g.fillStyle = "#2a5db0"; g.fillRect(0, 0, 512, 380);
  g.strokeStyle = "rgba(255,255,255,0.15)"; g.lineWidth = 1; for (let x = 0; x < 512; x += 24) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 380); g.stroke(); } for (let y = 0; y < 380; y += 24) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  g.strokeStyle = "#fff"; g.lineWidth = 4; g.strokeRect(80, 70, 250, 250); for (let i = 0; i < 4; i++) { g.strokeRect(90 + i * 60, 80, 30, 30); g.strokeRect(90 + i * 60, 280, 30, 30); }
  g.beginPath(); g.arc(205, 195, 30, 0, 7); g.stroke();
  g.fillStyle = "#fff"; g.font = font(30); g.fillText("CAJA · 2,6 x 2,6 m", 300, 40);
});
const newsWallTex = () => canvasTex(512, 256, (g) => { g.fillStyle = "#3b4a80"; g.fillRect(0, 0, 512, 256); g.fillStyle = "rgba(255,255,255,0.05)"; for (let x = 0; x < 512; x += 32) g.fillRect(x, 0, 14, 256); }, 3, 1);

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
const sticker = (w: number, h: number, t: THREE.Texture, x: number, y: number, z: number, parent: THREE.Object3D, ry = 0, transparent = false) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), cardShade(new THREE.MeshLambertMaterial({ map: t, transparent, alphaTest: transparent ? 0.05 : 0 })));
  m.position.set(x, y, z); m.rotation.y = ry; m.layers.set(NOINK); parent.add(m); return m;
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
  at(x: number, y: number, z: number, ry = 0, flip = false, k = 1) { this.mesh.visible = k > 0.001; this.mesh.position.set(x, y, z); this.mesh.rotation.set(0, ry, 0); this.mesh.scale.set(CARD_S * k * (flip ? -1 : 1), CARD_S * k, CARD_S * k); }
}

/** texturas de ratón compartidas por clave (las multitudes repiten pose) */
const MTEX = new Map<string, THREE.CanvasTexture>();
const mouseKey = (o: MouseOpts & { pup?: boolean }) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? Math.round(v * 20) / 20 : v));
const mouseTex = (o: MouseOpts & { pup?: boolean }) => {
  const key = mouseKey(o);
  let t = MTEX.get(key);
  if (!t) {
    if (MTEX.size > 220) { const first = MTEX.keys().next().value as string; MTEX.get(first)!.dispose(); MTEX.delete(first); }
    const c = document.createElement("canvas"); c.width = 480; c.height = 360;
    const g = c.getContext("2d")!; g.setTransform(1.2, 0, 0, 1.2, 0, 0);
    if (o.pup) drawPup(new Pen(g), { sad: o.expr === "sad", t: o.w }); else drawMouse(new Pen(g), o);
    t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    MTEX.set(key, t);
  }
  return t;
};
class Mouse {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial;
  constructor(parent: THREE.Object3D) {
    const geo = new THREE.PlaneGeometry(400 * SU, 300 * SU); geo.translate(0, (285 - 150) * SU, 0);
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: mouseTex({}), alphaTest: 0.5, side: THREE.DoubleSide, transparent: false })) as THREE.MeshLambertMaterial;
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.layers.set(NOINK); this.mesh.renderOrder = 1; this.mesh.visible = false; parent.add(this.mesh);
  }
  /** coloca el ratón mirando a la cámara; dir = +1 mira a la derecha de la pantalla, -1 a la izquierda */
  set(o: MouseOpts & { pup?: boolean }, x: number, y: number, z: number, cam: THREE.Vector3, dir = 1, s = 1) {
    const t = mouseTex(o); if (this.mat.map !== t) { this.mat.map = t; }
    this.mesh.visible = s > 0.001; this.mesh.position.set(x, y, z);
    this.mesh.rotation.set(0, Math.atan2(cam.x - x, cam.z - z), 0);
    this.mesh.scale.set(CARD_S * s * dir, CARD_S * s, CARD_S * s);
  }
}

// posiciones deterministas para multitudes
const R0 = rng(25);
const CROWD = [...Array(90)].map(() => ({ x: (R0() - 0.5) * 7.6, z: (R0() - 0.5) * 7.0 + 0.2, ph: R0() * 6.28, sp: 0.6 + R0() * 0.8, v: Math.floor(R0() * 6), dir: R0() < 0.5 ? -1 : 1 }));

// ---------------- mundo ----------------
export class World {
  root = new THREE.Group(); boxG = new THREE.Group(); lab = new THREE.Group(); room = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 3); hemi = new THREE.HemisphereLight("#ffffff", "#333333", 0.4);
  neon!: THREE.Mesh; neonMat!: THREE.MeshBasicMaterial; boxLamp!: THREE.Mesh; floorMat!: THREE.MeshLambertMaterial; dust: THREE.Mesh[] = [];
  mice: Mouse[] = []; hand: Card; sci: Card; man: Card;
  constructor() {
    this.root.add(this.boxG, this.lab, this.room, this.sun, this.sun.target, this.hemi);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 0.5; sc.far = 30;
    this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.02;
    this.buildBox(); this.buildLab(); this.buildRoom();
    for (let i = 0; i < 80; i++) this.mice.push(new Mouse(this.boxG));
    this.hand = new Card(this.boxG); this.sci = new Card(this.lab); this.man = new Card(this.room);
  }
  buildBox() {
    const R = this.boxG;
    // sala oscura alrededor
    const room = flat(40, 40, lam("#151c3a"), 0, -0.01, 0, R); room.rotation.x = -Math.PI / 2;
    // suelo de virutas
    const fl = flat(9, 9, texMat(shavings()), 0, 0.0, 0, R); fl.rotation.x = -Math.PI / 2; this.floorMat = fl.material as THREE.MeshLambertMaterial;
    const wall = texMat(panels("#3f5596"));
    // paredes: fondo y laterales altas, delante baja
    box(9.2, 2.4, 0.15, wall, 0, 0, -4.6, R);
    box(0.15, 2.4, 9.2, wall, -4.6, 0, 0, R); box(0.15, 2.4, 9.2, wall, 4.6, 0, 0, R);
    box(9.2, 0.9, 0.15, wall, 0, 0, 4.6, R);
    box(9.4, 0.08, 0.3, lam("#2a3a72"), 0, 2.4, -4.6, R); box(0.3, 0.08, 9.4, lam("#2a3a72"), -4.6, 2.4, 0, R); box(0.3, 0.08, 9.4, lam("#2a3a72"), 4.6, 2.4, 0, R); box(9.4, 0.08, 0.3, lam("#2a3a72"), 0, 0.9, 4.6, R);
    // torres de malla con nidos ("apartamentos") en las paredes
    const meshM = twoTone(new THREE.MeshLambertMaterial({ map: meshTex(), transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }));
    const towers: [number, number, number][] = [[-3.4, -4.25, 0], [-1.2, -4.25, 0], [1.2, -4.25, 0], [3.4, -4.25, 0], [-4.25, -2.0, Math.PI / 2], [-4.25, 1.4, Math.PI / 2], [4.25, -2.0, Math.PI / 2], [4.25, 1.4, Math.PI / 2]];
    for (const [x, z, ry] of towers) {
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; R.add(g);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.2, 0.55), meshM); m.position.y = 1.1; g.add(m);
      for (const y of [0.5, 1.15, 1.8]) { box(0.55, 0.38, 0.5, lam("#efe3c4"), 0.6, y - 0.19, -0.02, g); const hole = new THREE.Mesh(new THREE.CircleGeometry(0.1, 16), lam("#2a2030")); hole.position.set(0.6, y, 0.235); g.add(hole); }
    }
    // comedero central (malla con pienso) y bebederos
    const hop = new THREE.Group(); hop.position.set(-0.4, 0, -1.4); R.add(hop);
    cyl(0.42, 0.42, 1.0, lam("#b07a3e"), 0, 0.1, 0, hop);
    const hm = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.5, 24, 1, true), meshM); hm.position.y = 0.85; hop.add(hm);
    cyl(0.56, 0.56, 0.12, lam("#c9d2e6"), 0, 1.6, 0, hop); cyl(0.6, 0.6, 0.1, lam("#c9d2e6"), 0, 0, 0, hop);
    for (const x of [1.0, 2.0]) {
      const b = cyl(0.17, 0.17, 0.9, new THREE.MeshLambertMaterial({ color: "#7cc4ff", transparent: true, opacity: 0.75 }), x, 0.75, -4.35, R);
      b.layers.set(NOINK);
      cyl(0.17, 0.17, 0.5, glow([0.45, 0.8, 1.4]), x, 0.75, -4.35, R).layers.set(NOINK);
      const sp = cyl(0.025, 0.025, 0.35, lam("#c9d2e6"), x, 0.45, -4.25, R, 8); sp.rotation.x = 0.5;
    }
    // túneles (medio tubo) y montones de nido
    for (const [x, z, ry] of [[-2.4, 1.0, 0.4], [2.6, -1.6, -0.9], [-1.0, 2.8, 1.4]] as const) {
      const tu = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.4, 20, 1, true, 0, Math.PI), twoTone(new THREE.MeshLambertMaterial({ color: "#e0533d", side: THREE.DoubleSide })));
      tu.rotation.set(0, ry, Math.PI / 2); tu.position.set(x, 0, z); tu.castShadow = true; tu.receiveShadow = true; R.add(tu);
    }
    const nestM = lam("#d9b46a");
    for (const [x, z, s] of [[NEST.x, NEST.z, 1], [-2.8, -2.6, 0.8], [0.6, 3.0, 0.7]] as const) {
      const n = new THREE.Mesh(new THREE.SphereGeometry(0.6 * s, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), nestM); n.scale.y = 0.35; n.position.set(x, 0, z); n.castShadow = true; n.receiveShadow = true; R.add(n);
    }
    // espejo pequeño (para los guapos) junto a la pared izquierda
    // cartel de neón "PARAÍSO" sobre la pared del fondo
    box(6.4, 1.7, 0.1, lam("#1d1f2b"), 0, 2.55, -4.75, R);
    for (const x of [-2.6, 2.6]) box(0.08, 0.3, 0.08, lam("#6b7290"), x, 2.4, -4.72, R);
    this.neonMat = new THREE.MeshBasicMaterial({ map: neonTex(), transparent: true, depthWrite: false, color: new THREE.Color(2.4, 2.4, 2.4) });
    this.neon = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 1.76), this.neonMat); this.neon.position.set(0, 3.38, -4.68); this.neon.layers.set(NOINK); R.add(this.neon);
    // lámpara sobre la caja
    this.boxLamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), glow([4, 3.4, 2.2])); this.boxLamp.position.set(0, 7.5, 0); this.boxLamp.layers.set(NOINK); R.add(this.boxLamp);
    // motas de polvo (solo en la caja vacía)
    const dm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.3, 1.4), transparent: true, opacity: 0.55 });
    const r = rng(77);
    for (let i = 0; i < 60; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.012 + r() * 0.012, 6, 4), dm); d.position.set((r() - 0.5) * 6, r() * 2.5, (r() - 0.5) * 6); d.layers.set(NOINK); d.visible = false; R.add(d); this.dust.push(d); }
  }
  buildLab() {
    const R = this.lab;
    const fl = flat(8, 8, texMat(planks("#7a5a46", "#3d2a1e", 6)), 0, 0, 0, R); fl.rotation.x = -Math.PI / 2;
    flat(8, 4, texMat(newsWallTex()), 0, 2, -2.2, R);
    flat(8, 4, lam("#33447c"), -2.6, 2, 0, R, Math.PI / 2);
    box(8, 0.9, 0.03, lam("#2b3a6e"), 0, 0, -2.18, R);
    sticker(0.46, 0.6, calTex(), CAL.x, CAL.y, CAL.z + 0.005, R);
    // pizarra
    box(1.5, 0.95, 0.04, lam("#6b4a2e"), 0.85, 1.05, -2.18, R);
    sticker(1.4, 0.87, boardTex(), 0.85, 1.525, -2.155, R);
    // mesa de laboratorio al fondo con matraces y una jaulita
    box(1.6, 0.06, 0.6, lam("#e8e2d0"), -0.9, 0.86, -1.85, R);
    for (const x of [-1.6, -0.2]) box(0.06, 0.86, 0.5, lam("#6b7290"), x, 0, -1.85, R);
    const glass = new THREE.MeshLambertMaterial({ color: "#9fe0c8", transparent: true, opacity: 0.8 });
    for (const [x, h, c] of [[-1.5, 0.22, "#ff9f6b"], [-1.3, 0.3, "#7cc4ff"], [-1.12, 0.18, "#b6f07a"]] as const) {
      const fl2 = cyl(0.03, 0.08, h, glass, x, 0.92, -1.8, R, 16); void fl2;
      cyl(0.075 * 0.8, 0.08 * 0.9, h * 0.45, glow(c === "#ff9f6b" ? [2, 1.1, 0.6] : c === "#7cc4ff" ? [0.7, 1.3, 2] : [1.1, 2, 0.7]), x, 0.92, -1.8, R, 16).layers.set(NOINK);
    }
    // maqueta de la caja sobre la mesa delantera (el plano 3b)
    box(1.1, 0.05, 0.7, lam("#b07a3e"), 0.55, 0.72, -0.55, R);
    for (const x of [0.06, 1.04]) box(0.05, 0.72, 0.6, lam("#6b4a2e"), x, 0, -0.55, R);
    const model = new THREE.Group(); model.position.set(0.62, 0.77, -0.58); R.add(model);
    box(0.5, 0.02, 0.5, lam("#e9cf98"), 0, 0, 0, model);
    for (const [w, d, x, z] of [[0.5, 0.02, 0, -0.25], [0.5, 0.02, 0, 0.25], [0.02, 0.5, -0.25, 0], [0.02, 0.5, 0.25, 0]] as const) box(w, 0.14, d, lam("#5a74b8"), x, 0, z, model);
    for (const x of [-0.15, -0.05, 0.05, 0.15]) box(0.05, 0.13, 0.05, lam("#efe3c4"), x, 0.02, -0.21, model);
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.31), cardShade(new THREE.MeshLambertMaterial({ map: blueprintTex() }))); bp.rotation.set(-Math.PI / 2, 0, 0.12); bp.position.set(0.25, 0.775, -0.5); bp.layers.set(NOINK); R.add(bp);
    // lámpara de techo
    cyl(0.005, 0.005, 0.8, lam("#1d1f2b"), 0, 2.2, -0.9, R, 6);
    const sh = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 20, 1, true), lam("#2f7fe0")); (sh.material as THREE.Material).side = THREE.DoubleSide; sh.position.set(0, 2.25, -0.9); R.add(sh);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), glow([4, 3.4, 2.2])); b.position.set(0, 2.17, -0.9); b.layers.set(NOINK); R.add(b);
  }
  buildRoom() {
    const R = this.room;
    const fl = flat(8, 8, texMat(planks("#5d4f78", "#2c2440", 5)), 0, 0, 0, R); fl.rotation.x = -Math.PI / 2;
    flat(8, 4, lam("#2a3a72"), 0, 2, -2.0, R);
    flat(8, 4, lam("#24336a"), -2.4, 2, 0, R, Math.PI / 2);
    // ventana con luna
    box(1.0, 1.0, 0.03, lam("#e8e2d0"), -1.3, 1.1, -1.99, R);
    flat(0.88, 0.88, glow([0.12, 0.16, 0.36]), -1.3, 1.6, -1.96, R).layers.set(NOINK);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), glow([2.4, 2.3, 1.8])); moon.position.set(-1.12, 1.78, -1.955); moon.layers.set(NOINK); R.add(moon);
    box(0.03, 0.88, 0.02, lam("#e8e2d0"), -1.3, 1.16, -1.95, R); box(0.88, 0.03, 0.02, lam("#e8e2d0"), -1.3, 1.585, -1.95, R);
    // sofá
    const S = lam("#d9a441"), SD = lam("#b98632");
    box(2.0, 0.3, 0.85, SD, 0, 0.08, -1.45, R); box(1.9, 0.14, 0.78, S, 0, 0.38, -1.4, R);
    box(2.0, 0.55, 0.25, S, 0, 0.38, -1.8, R);
    for (const x of [-1.05, 1.05]) box(0.22, 0.6, 0.85, S, x, 0.08, -1.45, R);
    for (const x of [-0.75, 0.75]) box(0.12, 0.08, 0.12, lam("#3d2a1e"), x, 0, -1.1, R);
    // lámpara de pie
    cyl(0.16, 0.18, 0.03, lam("#1d1f2b"), 1.55, 0, -1.6, R); cyl(0.015, 0.015, 1.5, lam("#1d1f2b"), 1.55, 0.03, -1.6, R, 8);
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.3, 20, 1, true), lam("#fff1d0")); (sh.material as THREE.Material).side = THREE.DoubleSide; sh.position.set(1.55, 1.62, -1.6); R.add(sh);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), glow([4, 3.2, 1.8])); b.position.set(1.55, 1.55, -1.6); b.layers.set(NOINK); R.add(b);
    // alfombra y mesita
    const rug = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32), lam("#3f5596")); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.004, -0.5); rug.receiveShadow = true; R.add(rug);
  }

  /** pose del mundo para el plano id en el frame f */
  update(id: ShotId, f: number, cam: THREE.PerspectiveCamera) {
    const set = setOf(id);
    this.boxG.visible = set === "box"; this.lab.visible = set === "lab"; this.room.visible = set === "room";
    const c = camAt(id, f);
    cam.position.copy(c.pos); cam.fov = c.fov; cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.rotateZ(c.roll); cam.updateProjectionMatrix();
    const open = blinkAt(f);
    TONE.uSat.value = 1.0; CHAR.uSideTint.value.set(0.84, 0.86, 1.0); CHAR.uCharTint.value.set(1.0, 0.98, 0.96);
    TONE.uShadeCol.value.set(0.2, 0.22, 0.46); TONE.uShadeLift.value.set(0.03, 0.03, 0.1);
    if (set === "lab") {
      this.sun.color.set("#ffe2b8"); this.sun.intensity = 2.6; this.sun.position.set(1.2, 3.4, 2.4); this.sun.target.position.set(-0.2, 0.6, -1.4);
      TONE.uLitCol.value.set(1.35, 1.2, 1.05);
      if (id === "cal") {
        const tk = f >= fs(T.calhoun) + 8;
        this.sci.at(SCI.x, 0, SCI.z, 0); this.sci.draw({ outfit: "coat", glasses: true, arms: tk ? "wave" : "down", talk: f / 30, expr: tk ? "happy" : "neutral", look: f < fs(T.cientifico) + 10 ? -1 : 0, blink: open });
      } else {
        const lift = f >= fs(T.llaman) - 4;
        this.sci.at(-0.45, 0, SCI.z, 0); this.sci.draw({ outfit: "coat", glasses: true, arms: "plans", expr: lift ? "proud" : "talk", talk: 0.5 + 0.5 * Math.sin(f * 1.1), look: lift ? 0 : -0.6, blink: open, headTilt: lift ? 5 : 0 });
      }
      return c;
    }
    if (set === "room") {
      this.sun.color.set("#ffd9a8"); this.sun.intensity = 2.2; this.sun.position.set(2.2, 3.0, 1.0); this.sun.target.position.set(0, 0.6, -1.4);
      TONE.uLitCol.value.set(1.3, 1.15, 1.0);
      const worried = f < fs(T.raton) + 4;
      this.man.at(0, 0.45 - (975 - 770) * SU * CARD_S, -1.25, 0); this.man.draw({ mode: "sit", arms: "phone", expr: worried ? "worried" : "smile", look: 0.8, blink: open, headTilt: worried ? 4 : -3 });
      return c;
    }
    if (set !== "box") return c;
    // ---------------- la caja ----------------
    const cold = isCold(id, f), warmK = id === "crack" ? 1 - sm((f - fs(T.rompe)) / 10) : cold ? 0 : 1;
    this.sun.color.setRGB(lerp(0.75, 1.0, warmK), lerp(0.82, 0.88, warmK), lerp(1.0, 0.7, warmK));
    this.sun.intensity = id === "day600" ? 1.4 : lerp(2.0, 2.9, warmK);
    this.sun.position.set(1.6, 9, 4); this.sun.target.position.set(0, 0, 0);
    TONE.uLitCol.value.set(lerp(1.0, 1.4, warmK), lerp(1.08, 1.22, warmK), lerp(1.3, 1.0, warmK));
    if (cold) { TONE.uShadeCol.value.set(0.12, 0.15, 0.36); TONE.uSat.value = id === "day600" ? 0.55 : 0.85; }
    this.floorMat.color.set(id === "day600" ? "#9aa0b4" : "#ffffff");
    // neón
    let neon = 1;
    if (id === "off") { const d = f - fs(T.extinguieron); neon = d >= 0 ? 0 : d > -14 ? ([1, 0.2, 1, 0, 0.8, 0.1, 1, 1, 0, 0.6, 1, 0, 1, 0.3][(d + 14) % 14]) : 1; }
    if (id !== "neon" && id !== "off") neon = 0;
    this.neonMat.color.setRGB(2.4 * neon + 0.25, 2.4 * neon + 0.18, 2.4 * neon + 0.25);
    this.boxLamp.visible = id === "neon" || id === "off";
    if (id === "off" && f >= fs(T.extinguieron)) { this.sun.intensity = 0.7; this.sun.color.set("#8fa0d8"); TONE.uLitCol.value.set(0.8, 0.85, 1.1); TONE.uSat.value = 0.7; }
    for (const d of this.dust) { d.visible = id === "day600" && f >= fs(T.colonia) - 6; d.position.y = (d.position.y + 0.002) % 2.5; }
    this.hand.mesh.visible = false;
    const cp = c.pos;
    let n = 0;
    const M = (o: MouseOpts & { pup?: boolean }, x: number, z: number, dir = 1, s = 1, y = 0) => { if (n < this.mice.length) this.mice[n++].set(o, x, y, z, cp, dir, s); };
    const wq = (v: number) => Math.round(v * 2) / 2; // fase de andar cuantizada (reutiliza texturas)
    const sec = f / FPS;
    if (id === "neon" || (id === "off" && f < fs(T.extinguieron))) {
      // ratones felices dentro
      for (let i = 0; i < 12; i++) {
        const P = CROWD[i], a = sec * 0.35 * P.sp + P.ph, x = P.x * 0.9 + 0.5 * Math.cos(a), z = P.z * 0.6 - 0.8 + 0.4 * Math.sin(a);
        const pose = (["walk", "eat", "up", "walk", "stand", "walk"] as const)[P.v];
        M({ pose, w: wq(sec * 8 + P.ph), expr: P.v % 2 ? "smile" : "happy", look: 0.5, blink: blinkAt(f, i * 7) }, x, z, -Math.sin(a) >= 0 ? 1 : -1, 1.05);
      }
    } else if (id === "drop") {
      // la mano suelta 8 ratones, uno a uno
      const DROP = [...Array(8)].map((_, i) => fs(20.62 + i * 0.2));
      const SPOT = [[-1.4, 0.6], [1.2, 0.9], [-0.4, 1.6], [0.6, -0.4], [-1.9, -0.6], [1.9, -0.2], [0.1, 0.4], [-0.9, -1.2]];
      const k = sm((f - fs(20.4)) / 6) * (1 - sm((f - DROP[7] - 8) / 10));
      const idx = DROP.findIndex((d) => f < d), next = idx === -1 ? 8 : idx;
      const hx = next < 8 ? SPOT[next][0] * 0.5 : 0, hz = next < 8 ? SPOT[next][1] * 0.3 : 0;
      this.hand.mesh.visible = k > 0.01;
      this.hand.at(hx, 0, hz, Math.atan2(cp.x - hx, cp.z - hz), false, 1.7);
      this.hand.paint(`h${k.toFixed(2)}|${next < 8}|${Math.round(f / 2)}`, (p) => drawHand(p, 0.35 + 0.65 * k, next < 8, 6 * Math.sin(f * 0.6)));
      for (let i = 0; i < 8; i++) {
        const d = f - DROP[i]; if (d < 0) continue;
        const fall = Math.min(1, d / 6), y = d < 6 ? HAND_Y * (1 - fall * fall) : Math.max(0, 0.18 * Math.sin(Math.min(Math.PI, (d - 6) * 0.5)));
        const x = lerp(SPOT[i][0] * 0.5, SPOT[i][0], Math.min(1, d / 6)), z = lerp(SPOT[i][1] * 0.3, SPOT[i][1], Math.min(1, d / 6));
        M({ pose: d < 6 ? "run" : d < 14 ? "up" : "stand", expr: d < 8 ? "shock" : "happy", look: 0.4, w: 1 }, x, z, i % 2 ? -1 : 1, 1.0, y);
      }
    } else if (id === "happy") {
      // juegan, comen; madre con crías sanas en el nido
      for (let i = 0; i < 10; i++) {
        const P = CROWD[i + 12], a = sec * 0.5 * P.sp + P.ph, x = -0.8 + P.x * 0.45 + 0.6 * Math.cos(a), z = P.z * 0.35 + 0.5 * Math.sin(a);
        const pose = (["walk", "eat", "walk", "up", "walk", "run"] as const)[P.v];
        M({ pose, w: wq(sec * 9 + P.ph), expr: "happy", look: 0.5, blink: blinkAt(f, i * 5) }, x, z, -Math.sin(a) >= 0 ? 1 : -1, 1.0);
      }
      M({ pose: "stand", expr: "happy", look: 0.3, blink: open }, NEST.x - 0.45, NEST.z + 0.1, 1, 1.0, 0.12);
      for (let j = 0; j < 4; j++) M({ pup: true, w: Math.round(f / 3) + j * 3 }, NEST.x - 0.2 + j * 0.2, NEST.z + 0.62 - (j % 2) * 0.1, 1, 0.7, 0.05);
    } else if (id === "crack" || id === "space") {
      // la colonia llena (crack) o apiñada en el centro con sitio de sobra (space)
      const N = id === "crack" ? 78 : 64;
      for (let i = 0; i < N; i++) {
        const P = CROWD[i];
        let x = P.x, z = P.z;
        if (id === "space") { const r = Math.sqrt((i + 0.5) / N) * 2.1, a = i * 2.39996; x = 0.2 + r * Math.cos(a) * 1.15; z = 0.3 + r * Math.sin(a) * 0.9; }
        const jig = 0.05 * Math.sin(sec * 3 * P.sp + P.ph);
        const expr = id === "space" ? (["worried", "angry", "neutral", "sad", "worried", "doubt"] as const)[P.v] : cold ? (["worried", "shock", "sad", "worried", "angry", "shock"] as const)[P.v] : (["happy", "smile", "happy", "neutral", "smile", "happy"] as const)[P.v];
        M({ pose: P.v === 3 ? "up" : "stand", expr, look: P.dir * 0.4, blink: blinkAt(f, i * 3) }, x + jig, z, P.dir, 0.95);
      }
    } else if (id === "mother") {
      // la madre se va; las crías se quedan solas
      const go = sm((f - fs(T.abandonan)) / 50);
      M({ pose: go > 0.02 ? "walk" : "stand", w: wq(sec * 8), expr: "dazed", look: -0.5, blink: 0 }, NEST.x - 0.5 - 1.6 * go, NEST.z + 0.7 - 0.3 * go, -1, 1.0, 0.12 * (1 - Math.min(1, go * 4)));
      for (let j = 0; j < 4; j++) M({ pup: true, expr: f >= fs(T.abandonan) + 10 ? "sad" : undefined, w: Math.round(f / 3) + j * 3 }, NEST.x - 0.2 + j * 0.2, NEST.z + 0.62 - (j % 2) * 0.1, 1, 0.7, 0.05);
      for (let i = 0; i < 8; i++) { const P = CROWD[i + 30]; M({ pose: "stand", expr: "worried", look: P.dir * 0.4 }, -2.2 + P.x * 0.3, -1.6 + P.z * 0.2, P.dir, 0.95); }
    } else if (id === "king") {
      // el dominante con corona, desbordado
      const press = sm((f - fs(35.2)) / 50);
      M({ pose: "stand", expr: f >= fs(T.desbordados) ? "dazed" : "worried", crown: true, sweat: (f % 30) / 30, look: Math.sin(f * 0.3), blink: 0 }, KING.x, KING.z, 1, 1.45);
      for (let i = 0; i < 34; i++) {
        const a = i * 2.39996, r = lerp(2.6, 1.15, press) + (i % 3) * 0.42, x = KING.x + r * Math.cos(a), z = KING.z + r * Math.sin(a) * 0.8;
        M({ pose: i % 4 === 0 ? "up" : "stand", expr: (["angry", "talk", "worried", "angry"] as const)[i % 4], look: x > 0 ? -0.5 : 0.5, blink: blinkAt(f, i * 4) }, x, z, x > KING.x ? -1 : 1, 0.95);
      }
    } else if (id === "guapo1" || id === "guapo2") {
      // "los guapos": limpios, perfectos… y sin interés
      const g2 = id === "guapo2";
      const ign = g2 && f >= fs(T.interes);
      M({ pose: g2 ? "pose" : "pose", expr: ign ? "smug" : "proud", shiny: true, look: ign ? 1 : 0.2, headTilt: ign ? -12 : 4 * Math.sin(f * 0.15), blink: g2 ? 0 : open }, GUAPO.x, GUAPO.z, ign ? 1 : -1, 1.0);
      M({ pose: "groom", k: (f % 24) / 24, expr: "smug", shiny: true, look: 0.4, blink: 0 }, GUAPO.x + 0.85, GUAPO.z - 0.7, -1, 0.95);
      if (g2) {
        const enter = sm((f - fs(44.6)) / 20);
        M({ pose: enter < 0.98 ? "walk" : "up", w: wq(sec * 9), female: true, expr: f >= fs(T.sin2) - 6 ? "wink" : "happy", look: 0.6, blink: 0 }, lerp(GUAPO.x - 2.2, GUAPO.x - 0.75, enter), GUAPO.z + 0.1, 1, 0.95);
      }
    } else if (id === "day600") {
      // el último nacimiento y la caja que se vacía
      const gone = sm((f - fs(T.colonia)) / 22);
      for (let i = 0; i < 7; i++) { const P = CROWD[i + 40]; M({ pose: i % 3 ? "stand" : "lie", expr: i % 3 ? "sad" : "sleep", grey: 0.7, look: P.dir * 0.3 }, P.x * 0.7, P.z * 0.6, P.dir, 0.95 * (1 - gone)); }
      if (f >= fs(T.nace)) M({ pup: true, w: Math.round(f / 4) }, NEST.x, NEST.z + 0.62, 1, 0.75 * (1 - gone), 0.05);
    }
    for (let i = n; i < this.mice.length; i++) this.mice[i].mesh.visible = false;
    return c;
  }
}
