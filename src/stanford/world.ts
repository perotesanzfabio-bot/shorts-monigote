// "El experimento más famoso de la psicología… estaba amañado": mesa del archivo (expediente y grabadora), sótano-pasillo
// con celdas, celda de cerca y el "aula" de la lección (libro gigante y la sombra-monstruo).
// Mismo look que src/despertar y src/metabolismo (twoTone, cardShade, tinta) con el monigote del canal.
import * as THREE from "three";
import { twoTone, TONE, CHAR } from "../look/shade";
import { cardShade, CARD_K } from "../look/cardshade";
import { Pen, INK } from "../look/toon";
import { NOINK } from "../look/ink";
import { drawMonigote, drawShadow, MOpts } from "./monigote";

export const FPS = 30;
export const SU = 0.00216;
const CARD_S = 0.82;
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * t * (t * (t * 6 - 15) + 10); };
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const deg = Math.PI / 180;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------- línea de tiempo (voz_stanford.mp3, 43,9 s; tiempos de faster-whisper) ----------------
export const fs = (sec: number) => Math.round(sec * FPS);
export const T = {
  amanado: 3.16, y1971: 4.58, univ: 7.04, stanford: 8.0,
  basement: 9.45, pagan: 9.68, quince: 9.92, estudiantes: 11.28, presos: 12.7, guardias: 13.44, sotano: 14.2,
  days: 15.45, seis: 15.8, gcrueles: 17.06, crueles: 17.84, presos2: 18.52, derrumban: 19.14, paran: 20.06, tiempo: 20.74,
  lesson: 21.4, durante: 21.58, cincuenta: 22.04, leccion: 22.94, ponle: 24.0, uniforme: 24.48, alguien: 25.08, sacara: 26.0, monstruo: 26.54,
  tapes: 27.0, grabaciones: 28.68,
  flash: 29.7, guardias3: 30.04, pedian: 30.48, duros: 31.22,
  cell: 31.55, preso: 32.2, gritaba: 32.5, arde: 33.12, dentro: 33.68, fingio: 34.7, estudiar: 35.62,
  close: 36.3, somos: 37.3, malos: 37.58, naturaleza: 38.02, notan: 38.92, rapido: 39.2, proxima: 40.06, ciencia: 41.46, demuestra: 41.94,
  pregunta: 42.88, como: 43.2, end: 43.9,
};
export const TOTAL = fs(T.end + 0.7);
/** días del calendario (plano 3) */
export const DAYS = [15.6, 16.3, 16.9, 17.5, 18.1, 18.7];
export const dayAt = (f: number) => { let d = 0; for (const t of DAYS) if (f >= fs(t)) d++; return d; };

export type ShotId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
const B = [0, T.basement, T.days, T.lesson, T.tapes, T.flash, T.cell, T.close, T.end + 2].map(fs);
export const SHOTS = B.slice(0, -1).map((a, i) => ({ id: (i + 1) as ShotId, a, b: B[i + 1] }));
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
type SetId = "desk" | "hall" | "cell" | "study";
export const setOf = (id: ShotId): SetId => (id === 1 || id === 5 ? "desk" : id === 7 ? "cell" : id === 4 || id === 8 ? "study" : "hall");
/** blanco y negro (grabaciones de 1971) */
export const isBW = (id: ShotId, f: number) => id === 6 || (id === 7 && f < fs(T.fingio));

const BLINKS = [1.0, 6.2, 11.9, 14.8, 16.6, 22.3, 25.4, 30.6, 33.0, 37.9, 40.9, 43.8].map(fs);
const blinkAt = (f: number) => { for (const b of BLINKS) { const d = f - b; if (d >= 0 && d < 4) return [0.5, 1, 1, 0.5][d]; } return 0; };
const kick = (f: number, at: number, amp: number) => { const d = f - at; return d < 0 || d > 7 ? 0 : amp * (1 - d / 7) * (d % 2 ? -1 : 1); };

// ---------------- cámaras ----------------
type Cam = { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number; cInf: number; focus: number };
const prog = (id: ShotId, f: number) => { const s = SHOTS[id - 1]; return Math.min(1, Math.max(0, (f - s.a) / (s.b - s.a))); };
const LV = (a: THREE.Vector3, b: THREE.Vector3, t: number) => a.clone().lerp(b, t);
export const FOLDER = V(0, 0, 0);
export const RECORDER = V(0.78, 0, 0.12);
export const HERO_STUDY = V(0.22, 0, -0.75);
export const camAt = (id: ShotId, f: number): Cam => {
  const t = prog(id, f), e = sm(t);
  switch (id) {
    case 1: {
      // expediente cerrado → se abre → acercamiento a la hoja de dentro
      const k = sm((f - fs(T.univ) + 10) / 50);
      const pos = LV(V(0.04, 1.62 - 0.14 * e, 0.78 - 0.08 * e), V(0.05, 0.95, 0.42), k), look = LV(V(0, 0, 0.2), V(0.02, 0, 0.05), k);
      return { pos, look, fov: 42, roll: -2 * deg + kick(f, fs(T.amanado), 0.03), cInf: 7, focus: pos.distanceTo(look) };
    }
    case 5: { const pos = V(0.82 - 0.04 * e, 0.62 - 0.08 * e, 0.6 - 0.1 * e), look = V(0.76, 0.03, 0.08);
      return { pos, look, fov: 42, roll: 2.5 * deg, cInf: 8, focus: pos.distanceTo(look) }; }
    case 2: { const k = sm((f - fs(T.presos) + 4) / 30);
      return { pos: V(0.02, 1.55 - 0.1 * e, 2.15 - 0.15 * k), look: V(0, 0.92 - 0.05 * e, -1.7), fov: 52 - 3 * e, roll: 1.5 * deg + kick(f, fs(T.quince), 0.012), cInf: 9, focus: 3.3 }; }
    case 3: return { pos: V(-0.35 + 0.25 * e, 1.15 + 0.1 * e, 1.85 - 0.25 * e), look: V(0.05, 0.85, -2.0), fov: 50, roll: -2 * deg + kick(f, fs(T.paran) + 9, 0.02), cInf: 9, focus: 3.4 };
    case 6: return { pos: V(0.12 - 0.04 * e, 1.32, 0.95 - 0.15 * e), look: V(0.08, 1.12, -1.0), fov: 44, roll: 3 * deg, cInf: 10, focus: 2.0 };
    case 7: return { pos: V(0.05 + 0.03 * Math.sin(f * 0.2), 1.2, 1.55 - 0.3 * e), look: V(0, 1.0, -0.9), fov: 44, roll: -2.5 * deg + kick(f, fs(T.fingio), 0.015), cInf: 9, focus: 2.4 - 0.3 * e };
    case 4: {
      // libro gigante → paneo al monigote; se aleja cuando crece la sombra
      const k = sm((f - fs(T.ponle) + 8) / 22), g = sm((f - fs(T.sacara) + 10) / 24);
      const pos = LV(V(-0.85, 1.0, 0.85), V(0.5, 1.2 + 0.12 * g, 1.6 + 0.6 * g), k), look = LV(V(-0.92, 0.55, -1.25), V(0.5, 1.05 + 0.2 * g, -1.2), k);
      return { pos, look, fov: 46, roll: (lerp(-3, 2.5, k)) * deg + kick(f, fs(T.monstruo), 0.02), cInf: 9, focus: pos.distanceTo(HERO_STUDY) };
    }
    default: {
      // cierre: del plano con la sombra al primer plano con la lupa
      const k = sm((f - fs(T.proxima)) / 40);
      const pos = LV(V(0.5, 1.32, 2.2), V(0.22, 1.45, 0.75), k), look = LV(V(0.5, 1.25, -1.2), V(0.22, 1.36, -0.75), k);
      return { pos, look, fov: 46, roll: lerp(2.5, -2, k) * deg + kick(f, fs(T.notan), 0.012) + kick(f, fs(T.como), 0.02), cInf: 9, focus: pos.distanceTo(HERO_STUDY) };
    }
  }
};

/** puntos del mundo para los overlays */
export const HALL_P = [V(-0.62, 0, -0.95), V(-0.62, 0, -1.75), V(-0.62, 0, -2.55)];
export const HALL_G = [V(0.62, 0, -0.95), V(0.62, 0, -1.75), V(0.62, 0, -2.55)];
export const HEAD_COAT = V(-0.2, 1.42, -1.0);
export const HEAD_CELL = V(0, 1.42, -0.95);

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
    g.fillStyle = dark; g.fillRect(0, i * 64, 512, 5);
    g.fillRect(r() * 512, i * 64, 5, 64);
    g.strokeStyle = "rgba(0,0,0,0.12)"; g.lineWidth = 2;
    for (let j = 0; j < 3; j++) { g.beginPath(); const y = i * 64 + 14 + j * 16 + r() * 6; g.moveTo(0, y); g.bezierCurveTo(170, y + 4, 340, y - 4, 512, y + 2); g.stroke(); }
  }
}, rep, rep);
/** bloques de hormigón del sótano */
const blocks = (base: string, seed = 7) => canvasTex(512, 512, (g) => {
  const r = rng(seed);
  g.fillStyle = "#1b2240"; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) for (let i = -1; i < 4; i++) {
    const x = i * 160 + (row % 2) * 80, y = row * 64, k = 0.88 + r() * 0.16;
    g.fillStyle = base; g.fillRect(x + 4, y + 4, 152, 56);
    g.fillStyle = `rgba(0,0,0,${1 - k})`; g.fillRect(x + 4, y + 4, 152, 56);
    g.fillStyle = "rgba(255,255,255,0.05)"; g.fillRect(x + 4, y + 4, 152, 8);
  }
}, 3, 2);
const concrete = () => canvasTex(512, 512, (g) => {
  const r = rng(11); g.fillStyle = "#4f5a7e"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "0,0,0" : "255,255,255"},${0.04 + r() * 0.05})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 6, 2 + r() * 6); }
  g.strokeStyle = "rgba(10,14,30,0.35)"; g.lineWidth = 3; for (let x = 0; x <= 512; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); g.beginPath(); g.moveTo(0, x); g.lineTo(512, x); g.stroke(); }
}, 4, 4);
const font = (px: number, fam = "Anton, Impact, sans-serif") => `${px}px ${fam}`;
const MONO = "'IBM Plex Mono', monospace";
/** texto de tampón: borde doble, letras gastadas */
const stampDraw = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, txt: string, col: string, size: number, rot: number, seed: number) => {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 12; g.strokeRect(-w / 2, -h / 2, w, h); g.lineWidth = 4; g.strokeRect(-w / 2 + 16, -h / 2 + 16, w - 32, h - 32);
  g.font = font(size); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 0, 4);
  // desgaste
  const r = rng(seed); g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.6})`; g.beginPath(); g.arc((r() - 0.5) * w, (r() - 0.5) * h, 1 + r() * 4, 0, 7); g.fill(); }
  g.restore();
};
const coverTex = () => canvasTex(620, 800, (g) => {
  g.fillStyle = "#e3c58a"; g.fillRect(0, 0, 620, 800);
  g.fillStyle = "rgba(120,80,30,0.08)"; for (let i = 0; i < 40; i++) g.fillRect(0, i * 20, 620, 2);
  g.fillStyle = "#d4b072"; g.fillRect(0, 0, 620, 70);
  g.fillStyle = "#3a2a1a"; g.font = font(54, MONO); g.textAlign = "left"; g.fillText("EXPEDIENTE  Nº 71-08", 40, 160);
  g.fillRect(40, 180, 540, 5);
  g.font = font(34, MONO); g.fillText("CONFIDENCIAL", 40, 240);
  stampDraw(g, 320, 610, 470, 170, "STANFORD 1971", "#24407a", 78, -0.06, 3);
  g.fillStyle = "#3a2a1a"; g.font = font(28, MONO); g.fillText("DEPT. DE PSICOLOGÍA", 40, 760);
});
const coverInTex = () => canvasTex(310, 400, (g) => { g.fillStyle = "#d9ba7c"; g.fillRect(0, 0, 310, 400); g.fillStyle = "rgba(120,80,30,0.1)"; for (let i = 0; i < 20; i++) g.fillRect(0, i * 20, 310, 2); });
const amanadoTex = () => canvasTex(700, 300, (g) => { g.clearRect(0, 0, 700, 300); stampDraw(g, 350, 150, 640, 230, "¿AMAÑADO?", "#d8322a", 150, 0, 9); });
const pageTex = () => canvasTex(560, 740, (g) => {
  g.fillStyle = "#fbf6ea"; g.fillRect(0, 0, 560, 740);
  g.fillStyle = "#241726"; g.textAlign = "center";
  g.font = font(40); g.fillText("UNIVERSIDAD DE STANFORD", 280, 70);
  g.font = font(22, MONO); g.fillText("Departamento de Psicología · agosto de 1971", 280, 108);
  g.fillRect(40, 124, 480, 4);
  g.font = font(34); g.fillText("EXPERIMENTO DE LA PRISIÓN", 280, 175);
  g.textAlign = "left"; g.font = font(22, MONO);
  g.fillText("Voluntarios: estudiantes universitarios", 40, 222); g.fillText("Pago: 15 $ al día", 40, 254); g.fillText("Duración prevista: 14 días", 40, 286);
  const r = rng(5); g.fillStyle = "rgba(36,23,38,0.35)"; for (let i = 0; i < 6; i++) g.fillRect(40, 318 + i * 26, 200 + r() * 260, 10);
  // foto grapada: el pasillo del sótano
  g.save(); g.translate(300, 590); g.rotate(0.06);
  g.fillStyle = "#ffffff"; g.fillRect(-170, -120, 340, 250); g.fillStyle = "#2c3350"; g.fillRect(-152, -104, 304, 190);
  g.fillStyle = "#5a6488"; g.beginPath(); g.moveTo(-152, 86); g.lineTo(-40, -10); g.lineTo(40, -10); g.lineTo(152, 86); g.fill();
  g.fillStyle = "#e8d9a8"; g.fillRect(-60, -80, 120, 26); g.fillStyle = "#241726"; g.font = font(15, MONO); g.textAlign = "center"; g.fillText("COUNTY JAIL", 0, -62);
  g.strokeStyle = "#1a1f33"; g.lineWidth = 5; for (let x = -140; x < -50; x += 18) { g.beginPath(); g.moveTo(x, -60); g.lineTo(x, 70); g.stroke(); }
  g.restore();
  g.fillStyle = "#9aa3b8"; g.fillRect(270, 455, 70, 14);
});
const cassetteTex = () => canvasTex(420, 260, (g) => {
  g.fillStyle = "#30364f"; g.fillRect(0, 0, 420, 260);
  g.fillStyle = "#f4ead2"; g.fillRect(30, 20, 360, 150);
  g.fillStyle = "#d8322a"; g.fillRect(30, 20, 360, 26);
  g.fillStyle = "#241726"; g.font = font(30, "Caveat, cursive"); g.textAlign = "left"; g.fillText("Sótano · 1971 · cinta 3", 48, 82);
  g.fillStyle = "#15182a"; g.fillRect(90, 98, 240, 56);
  g.fillStyle = "#6b4a2e"; g.fillRect(150, 112, 120, 28);
  g.fillStyle = "#30364f"; g.fillRect(0, 186, 420, 74);
  g.fillStyle = "#c0c6d6"; for (let i = 0; i < 5; i++) { g.fillRect(40 + i * 72, 200, 56, 40); }
  g.fillStyle = "#d8322a"; g.beginPath(); g.arc(68, 220, 8, 0, 7); g.fill();
  g.fillStyle = "#241726"; g.font = font(18, MONO); g.textAlign = "center"; ["REC", "◀◀", "▶", "▶▶", "■"].forEach((s, i) => g.fillText(s, 68 + i * 72, 248));
});
const reelTex = () => canvasTex(128, 128, (g) => {
  g.fillStyle = "#f4f1ea"; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill();
  g.fillStyle = "#30364f"; for (let i = 0; i < 6; i++) { g.save(); g.translate(64, 64); g.rotate(i * Math.PI / 3); g.fillRect(-6, 14, 12, 40); g.restore(); }
  g.beginPath(); g.arc(64, 64, 14, 0, 7); g.fill();
});
const signTex = (lines: [string, string, number][], bg: string, w = 512, h = 256, border = "#241726") => canvasTex(w, h, (g) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = border; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
  g.textAlign = "center"; g.textBaseline = "middle";
  for (const [s, c, y] of lines) { g.fillStyle = c; const px = /\$/.test(s) ? 150 : 64; g.font = font(px); g.fillText(s, w / 2, y); }
});
const bookCoverTex = () => canvasTex(512, 720, (g) => {
  g.fillStyle = "#b8332c"; g.fillRect(0, 0, 512, 720);
  g.fillStyle = "#8a2420"; g.fillRect(0, 0, 40, 720);
  g.fillStyle = "#ffd23f"; g.fillRect(70, 70, 380, 6); g.fillRect(70, 640, 380, 6);
  g.fillStyle = "#fff6e3"; g.textAlign = "center"; g.font = font(40); g.fillText("MANUAL DE PSICOLOGÍA", 260, 140);
  g.font = font(26, MONO); g.fillText("Edición escolar", 260, 186);
  g.fillStyle = "#fff6e3"; g.fillRect(80, 270, 360, 210); g.fillStyle = "#241726"; g.font = font(92); g.fillText("LA", 260, 345); g.fillText("LECCIÓN", 260, 445);
  g.fillStyle = "#fff6e3"; g.font = font(28, MONO); g.fillText("Cap. 7 · El poder de la situación", 260, 560);
});
const doorTex = (cancel: boolean) => canvasTex(256, 512, (g) => {
  g.fillStyle = "#5a6488"; g.fillRect(0, 0, 256, 512);
  g.strokeStyle = "#2c3350"; g.lineWidth = 10; g.strokeRect(30, 40, 196, 180); g.strokeRect(30, 260, 196, 220);
  g.fillStyle = "#e8c45a"; g.beginPath(); g.arc(220, 270, 12, 0, 7); g.fill();
  if (cancel) { g.save(); g.translate(128, 150); g.rotate(-0.12); g.fillStyle = "#fff6e3"; g.fillRect(-120, -48, 240, 96); g.strokeStyle = "#d8322a"; g.lineWidth = 10; g.strokeRect(-112, -40, 224, 80);
    g.fillStyle = "#d8322a"; g.font = font(50); g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("CANCELADO", 0, 4); g.restore(); }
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
/** plano tumbado (decal) sin tinta */
const decal = (w: number, h: number, t: THREE.Texture, x: number, y: number, z: number, parent: THREE.Object3D, rz = 0, transparent = false) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), cardShade(new THREE.MeshLambertMaterial({ map: t, transparent, alphaTest: transparent ? 0.05 : 0 })));
  m.rotation.set(-Math.PI / 2, 0, rz); m.position.set(x, y, z); m.layers.set(NOINK); m.receiveShadow = true; parent.add(m); return m;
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
/** la sombra en la pared: plano semitransparente con la silueta */
class ShadowCard {
  cv = document.createElement("canvas"); tex: THREE.CanvasTexture; mesh: THREE.Mesh; key = "";
  constructor(parent: THREE.Object3D) {
    this.cv.width = 600; this.cv.height = 1000;
    this.tex = new THREE.CanvasTexture(this.cv); this.tex.colorSpace = THREE.SRGBColorSpace;
    const geo = new THREE.PlaneGeometry(600 * SU, 1000 * SU); geo.translate(0, (975 - 500) * SU, 0);
    this.mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, opacity: 0.8, depthWrite: false }));
    this.mesh.layers.set(NOINK); this.mesh.renderOrder = 2; parent.add(this.mesh);
  }
  draw(k: number, eyes: number) {
    const key = `${k.toFixed(3)}|${eyes.toFixed(2)}`; if (key === this.key) return; this.key = key;
    const g = this.cv.getContext("2d")!; g.clearRect(0, 0, 600, 1000);
    const p = new Pen(g); drawShadow(p, k, "#0a0f28", 0);
    if (eyes > 0) { // ojos brillantes por encima (opacos)
      const cx = 300, sole = 975, sc = 1 + 0.45 * k, Y = (y: number) => sole + (y - sole) * sc;
      for (const s of [-1, 1]) { const ex = cx + s * 55 * sc, ey = Y(308);
        g.fillStyle = `rgba(255,214,63,${eyes})`; g.beginPath(); g.moveTo(ex - s * 42 * sc, ey - 16 * sc); g.lineTo(ex + s * 34 * sc, ey + 4 * sc); g.lineTo(ex - s * 30 * sc, ey + 18 * sc); g.fill(); }
    }
    this.tex.needsUpdate = true;
  }
}
const sitAt = (y: number) => y - (975 - 770) * SU * CARD_S;

// ---------------- mundo ----------------
export class World {
  root = new THREE.Group(); desk = new THREE.Group(); hall = new THREE.Group(); cell = new THREE.Group(); study = new THREE.Group();
  sun = new THREE.DirectionalLight("#ffffff", 3); hemi = new THREE.HemisphereLight("#ffffff", "#333333", 0.4);
  coverPivot = new THREE.Group(); amanado!: THREE.Mesh; reels: THREE.Mesh[] = []; sign15 = new THREE.Group(); door = new THREE.Group(); doorSign!: THREE.Mesh; exitGlow!: THREE.Mesh;
  pr: Card[] = []; gu: Card[] = []; coat: Card; guard1: Card; prisoner: Card; hero: Card; shadow: ShadowCard;
  constructor() {
    this.root.add(this.desk, this.hall, this.cell, this.study, this.sun, this.sun.target, this.hemi);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera; sc.left = -4; sc.right = 4; sc.top = 4; sc.bottom = -4; sc.near = 0.5; sc.far = 20;
    this.sun.shadow.bias = -0.0005; this.sun.shadow.normalBias = 0.02;
    this.buildDesk(); this.buildHall(); this.buildCell(); this.buildStudy();
    for (let i = 0; i < 3; i++) { this.pr.push(new Card(this.hall)); this.gu.push(new Card(this.hall)); }
    this.coat = new Card(this.hall); this.guard1 = new Card(this.hall);
    this.prisoner = new Card(this.cell);
    this.shadow = new ShadowCard(this.study); this.hero = new Card(this.study);
  }
  buildDesk() {
    const R = this.desk;
    const top = flat(6, 6, texMat(planks("#7a4e32", "#3a2214", 9, 2)), 0, -0.002, 0, R); top.rotation.x = -Math.PI / 2;
    // expediente: tapa trasera + hoja + tapa delantera con bisagra a la izquierda
    box(0.64, 0.012, 0.82, lam("#d9ba7c"), 0, 0, 0, R);
    decal(0.56, 0.74, pageTex(), 0.0, 0.0135, 0, R, 0.02);
    R.add(this.coverPivot); this.coverPivot.position.set(-0.32, 0.016, 0);
    const front = decal(0.64, 0.82, coverTex(), 0.32, 0.001, 0, this.coverPivot);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.82), cardShade(new THREE.MeshLambertMaterial({ map: coverInTex() })));
    back.rotation.set(Math.PI / 2, 0, 0); back.position.set(0.32, -0.0005, 0); back.layers.set(NOINK); this.coverPivot.add(back);
    void front;
    this.amanado = decal(0.56, 0.24, amanadoTex(), 0.32, 0.004, -0.04, this.coverPivot, 0.14, true); this.amanado.renderOrder = 3;
    // grabadora de casete
    const rec = new THREE.Group(); rec.position.copy(RECORDER); rec.rotation.y = -0.18; R.add(rec);
    box(0.42, 0.09, 0.26, lam("#30364f"), 0, 0, 0, rec);
    decal(0.42, 0.26, cassetteTex(), 0, 0.0905, 0, rec);
    for (const x of [-0.07, 0.07]) { const rl = new THREE.Mesh(new THREE.CircleGeometry(0.03, 24), cardShade(new THREE.MeshLambertMaterial({ map: reelTex() }))); rl.rotation.x = -Math.PI / 2; rl.position.set(x * 0.95, 0.092, -0.0); rl.layers.set(NOINK); rec.add(rl); this.reels.push(rl); }
    box(0.03, 0.12, 0.03, lam("#b9c2d6"), 0.17, 0.09, -0.1, rec);
    // taza, lápiz, papeles, lámpara de escritorio
    cyl(0.055, 0.05, 0.11, lam("#2f7fe0"), -0.62, 0, -0.32, R);
    cyl(0.045, 0.045, 0.002, lam("#3a2214"), -0.62, 0.105, -0.32, R);
    const pen = cyl(0.007, 0.007, 0.22, lam("#ffd23f"), 0.48, 0.008, -0.38, R, 8); pen.rotation.set(0, 0, Math.PI / 2); pen.rotation.y = 0.6;
    const pap = decal(0.42, 0.56, canvasTex(64, 64, (g) => { g.fillStyle = "#efe8d6"; g.fillRect(0, 0, 64, 64); g.fillStyle = "rgba(36,23,38,0.3)"; for (let i = 0; i < 9; i++) g.fillRect(8, 8 + i * 6, 30 + (i * 13) % 20, 2); }), -0.62, 0.001, 0.25, R, 0.5); void pap;
    cyl(0.1, 0.12, 0.02, lam("#1d1f2b"), -0.75, 0, -0.75, R);
    const arm = cyl(0.012, 0.012, 0.5, lam("#1d1f2b"), -0.75, 0.02, -0.75, R, 8); arm.rotation.z = 0.35;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.16, 20, 1, true), lam("#2f7fe0")); (shade.material as THREE.Material).side = THREE.DoubleSide;
    shade.position.set(-0.6, 0.5, -0.72); shade.rotation.z = -0.9; R.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), glow([4, 3.2, 1.8])); bulb.position.set(-0.56, 0.45, -0.7); bulb.layers.set(NOINK); R.add(bulb);
  }
  buildHall() {
    const R = this.hall;
    const floor = flat(4, 9, texMat(concrete()), 0, 0, -1.5, R); floor.rotation.x = -Math.PI / 2;
    const ceil = flat(4, 9, lam("#1b2240"), 0, 2.45, -1.5, R); ceil.rotation.x = Math.PI / 2;
    const bw = texMat(blocks("#4a5684"));
    // pared izquierda con huecos de celda (z -0.75..-1.15, -1.55..-1.95, -2.35..-2.75)
    const cellsZ = [-0.95, -1.75, -2.55];
    const segs: [number, number][] = [[1.5, -0.7], [-1.2, -1.5], [-2.0, -2.3], [-2.8, -3.5]];
    for (const [a, b] of segs) flat(a - b, 2.45, bw, -1.3, 1.225, (a + b) / 2, R, Math.PI / 2);
    for (const z of cellsZ) {
      flat(0.5, 0.95, bw, -1.3, 2.45 - 0.475, z, R, Math.PI / 2);
      // interior oscuro de la celda + catre
      flat(0.5, 1.5, lam("#141a33"), -1.95, 0.75, z, R, Math.PI / 2);
      flat(0.65, 1.5, lam("#1a2142"), -1.62, 0.75, z - 0.25, R); flat(0.65, 1.5, lam("#1a2142"), -1.62, 0.75, z + 0.25, R, Math.PI);
      box(0.3, 0.06, 0.45, lam("#6b7290"), -1.75, 0.35, z, R);
      // barrotes
      for (let i = 0; i < 6; i++) cyl(0.014, 0.014, 1.5, lam("#1d1f2b"), -1.3, 0, z - 0.21 + i * 0.084, R, 8);
      box(0.04, 0.05, 0.5, lam("#1d1f2b"), -1.3, 1.45, z, R); box(0.04, 0.05, 0.5, lam("#1d1f2b"), -1.3, 0.72, z, R);
    }
    flat(9, 2.45, bw, 1.3, 1.225, -1.5, R, -Math.PI / 2);
    // pared del fondo con la puerta de salida (hueco x -0.35..0.35, y 0..1.5)
    const ez = -3.4;
    flat(0.95, 2.45, bw, -0.825, 1.225, ez, R); flat(0.95, 2.45, bw, 0.825, 1.225, ez, R); flat(0.7, 0.95, bw, 0, 1.975, ez, R);
    this.exitGlow = flat(1.2, 1.8, glow([2.2, 1.9, 1.3]), 0, 0.9, ez - 0.35, R); this.exitGlow.layers.set(NOINK);
    const jail = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.26), cardShade(new THREE.MeshLambertMaterial({ map: signTex([["STANFORD COUNTY JAIL", "#241726", 64]], "#e8d9a8", 1024, 240) })));
    jail.position.set(0, 1.85, ez + 0.01); jail.layers.set(NOINK); R.add(jail);
    // puerta con bisagra a la izquierda
    R.add(this.door); this.door.position.set(-0.35, 0, ez + 0.02);
    const dm = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.5), cardShade(new THREE.MeshLambertMaterial({ map: doorTex(false), side: THREE.DoubleSide })));
    dm.position.set(0.35, 0.75, 0); dm.layers.set(NOINK); this.door.add(dm);
    this.doorSign = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.5), cardShade(new THREE.MeshLambertMaterial({ map: doorTex(true), transparent: true })));
    this.doorSign.position.set(0.35, 0.75, 0.003); this.doorSign.layers.set(NOINK); this.door.add(this.doorSign);
    // cartel colgante "15 $/DÍA"
    R.add(this.sign15); this.sign15.position.set(0, 2.3, -0.45);
    const s15 = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.42), cardShade(new THREE.MeshLambertMaterial({ map: signTex([["15 $/DÍA", "#d8322a", 128]], "#fff6e3"), side: THREE.DoubleSide })));
    s15.position.set(0, -0.5, 0); s15.layers.set(NOINK); this.sign15.add(s15);
    for (const x of [-0.3, 0.3]) { const ch = cyl(0.006, 0.006, 0.3, lam("#9aa3b8"), x, -0.3, 0, this.sign15, 6); void ch; }
    // tuberías y bombillas
    for (const y of [2.25, 2.33]) { const pp = cyl(0.035, 0.035, 9, lam("#6b7290"), 1.18, y, -1.5, R, 10); pp.rotation.x = Math.PI / 2; pp.position.set(1.18, y, -1.5); }
    for (const z of [-0.6, -2.2]) { cyl(0.005, 0.005, 0.25, lam("#1d1f2b"), 0, 2.2, z, R, 6); const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), glow([4, 3.4, 2.2])); b.position.set(0, 2.17, z); b.layers.set(NOINK); R.add(b); }
  }
  buildCell() {
    const R = this.cell;
    const floor = flat(5, 5, texMat(concrete()), 0, 0, -1, R); floor.rotation.x = -Math.PI / 2;
    flat(5, 3, texMat(blocks("#4a5684", 13)), 0, 1.5, -1.6, R);
    flat(4, 3, texMat(blocks("#435080", 15)), -1.2, 1.5, -0.5, R, Math.PI / 2); flat(4, 3, texMat(blocks("#435080", 17)), 1.2, 1.5, -0.5, R, -Math.PI / 2);
    // catre y cubo
    box(0.9, 0.08, 0.45, lam("#6b7290"), -0.6, 0.38, -1.25, R); box(0.86, 0.06, 0.4, lam("#e8e2d0"), -0.6, 0.46, -1.25, R);
    for (const x of [-1.0, -0.2]) box(0.04, 0.38, 0.04, lam("#1d1f2b"), x, 0, -1.08, R);
    // ventanuco con luz
    const w = flat(0.4, 0.22, glow([2.4, 2.2, 1.6]), 0.55, 1.95, -1.59, R); w.layers.set(NOINK);
    for (let i = 0; i < 4; i++) cyl(0.01, 0.01, 0.22, lam("#1d1f2b"), 0.4 + i * 0.1, 1.84, -1.58, R, 6);
    // barrotes en primer término
    for (let i = 0; i < 9; i++) cyl(0.016, 0.016, 2.6, lam("#1d1f2b"), -0.96 + i * 0.24, 0, -0.35, R, 8);
    box(2.2, 0.06, 0.05, lam("#1d1f2b"), 0, 2.0, -0.35, R); box(2.2, 0.05, 0.05, lam("#1d1f2b"), 0, 0.12, -0.35, R);
  }
  buildStudy() {
    const R = this.study;
    const floor = flat(8, 6, texMat(planks("#5d4f78", "#2c2440", 5)), 0, 0, 0, R); floor.rotation.x = -Math.PI / 2;
    flat(8, 4, lam("#5a6eb0"), 0, 2, -1.6, R);
    box(8, 0.12, 0.03, lam("#2c3a72"), 0, 0, -1.585, R);
    flat(6, 4, lam("#4a5c9c"), -2.4, 2, 0, R, Math.PI / 2);
    // libro de texto gigante, de pie
    const bk = new THREE.Group(); bk.position.set(-0.95, 0, -1.25); bk.rotation.y = 0.22; R.add(bk);
    box(0.92, 1.3, 0.24, lam("#fff6e3"), 0, 0, 0, bk);
    const cover = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.34, 0.03), lam("#b8332c")); cover.position.set(0, 0.67, 0.13); cover.castShadow = true; bk.add(cover);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.34, 0.03), lam("#b8332c")); back.position.set(0, 0.67, -0.13); bk.add(back);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.3), cardShade(new THREE.MeshLambertMaterial({ map: bookCoverTex() }))); face.position.set(0.0, 0.67, 0.146); face.layers.set(NOINK); bk.add(face);
    // foco de teatro en el suelo (fuente de la sombra)
    const sp = new THREE.Group(); sp.position.set(-0.55, 0, 0.35); sp.rotation.y = -0.7; R.add(sp);
    cyl(0.12, 0.14, 0.03, lam("#1d1f2b"), 0, 0, 0, sp); cyl(0.012, 0.012, 0.3, lam("#1d1f2b"), 0, 0.02, 0, sp, 8);
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.26, 20), lam("#1d1f2b")); can.position.set(0, 0.36, 0); can.rotation.x = Math.PI / 2 - 0.15; sp.add(can);
    const lensG = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), glow([4, 3.6, 2.4])); lensG.position.set(0, 0.38, -0.135); lensG.rotation.x = Math.PI - 0.15; lensG.layers.set(NOINK); sp.add(lensG);
  }
  /** pose del mundo para el plano id en el frame f */
  update(id: ShotId, f: number, cam: THREE.PerspectiveCamera) {
    const set = setOf(id);
    this.desk.visible = set === "desk"; this.hall.visible = set === "hall"; this.cell.visible = set === "cell"; this.study.visible = set === "study";
    const c = camAt(id, f);
    cam.position.copy(c.pos); cam.fov = c.fov; cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.rotateZ(c.roll); cam.updateProjectionMatrix();
    const open = blinkAt(f);
    TONE.uSat.value = 1.0; CHAR.uSideTint.value.set(0.84, 0.86, 1.0); CHAR.uCharTint.value.set(1.0, 0.98, 0.96);
    TONE.uShadeCol.value.set(0.2, 0.22, 0.46); TONE.uShadeLift.value.set(0.03, 0.03, 0.1);
    if (set === "desk") {
      // lámpara de escritorio cálida en la noche
      this.sun.color.set("#ffd9a8"); this.sun.intensity = 2.8; this.sun.position.set(-1.6, 3.0, -0.6); this.sun.target.position.set(0.2, 0, 0.1);
      TONE.uLitCol.value.set(1.4, 1.2, 1.0);
      const st = sm((f - fs(T.amanado)) / 4);
      this.amanado.visible = f >= fs(T.amanado);
      this.amanado.scale.setScalar(1 + 0.9 * (1 - st)); this.amanado.position.y = 0.004 + 0.08 * (1 - st);
      const op = id === 5 ? 1 : sm((f - fs(T.y1971)) / 20);
      this.coverPivot.rotation.z = (Math.PI - 0.03) * op;
      for (const [i, r] of this.reels.entries()) r.rotation.z = id === 5 ? -(f - fs(T.tapes)) * (0.25 + 0.05 * i) : 0;
      return c;
    }
    if (set === "hall") {
      // sótano: bombillas frías y luz de la salida
      this.sun.color.set("#dfe6ff"); this.sun.intensity = 2.4; this.sun.position.set(0.8, 3.5, 1.8); this.sun.target.position.set(0, 0.4, -1.6);
      TONE.uLitCol.value.set(1.15, 1.15, 1.3); TONE.uShadeCol.value.set(0.16, 0.18, 0.4);
      for (const k of [...this.pr, ...this.gu, this.coat, this.guard1]) k.mesh.visible = false;
      // cartel "15 $/DÍA": cae y se balancea
      const drop = sm((f - fs(T.quince) + 3) / 7), age = (f - fs(T.quince)) / FPS;
      this.sign15.position.y = 2.3 + (id === 2 ? 0.9 * (1 - drop) : 0);
      this.sign15.rotation.z = id === 2 && age > 0 ? 0.12 * Math.exp(-age * 1.6) * Math.sin(age * 9) : 0.01 * Math.sin(f * 0.05);
      // puerta: abierta hasta "lo paran"
      const shut = id === 3 ? sm((f - fs(T.paran)) / 9) : 0;
      this.door.rotation.y = -1.75 * (1 - shut);
      this.doorSign.visible = id === 3 && f >= fs(T.paran) - 4;
      if (id === 6) {
        // flashback: el de la bata le susurra al guardia
        const lean = sm((f - fs(T.flash) - 6) / 10);
        this.coat.at(-0.22, 0, -1.0, 0.25); this.coat.draw({ outfit: "coat", glasses: true, arms: "whisper", expr: f >= fs(T.duros) ? "doubt" : "talk", talk: 0.5 + 0.5 * Math.sin(f * 1.3), tilt: 9 * lean, headTilt: 6 * lean, look: 1, blink: open });
        this.guard1.at(0.36, 0, -1.08, -0.2); this.guard1.draw({ outfit: "guard", shades: true, arms: "baton", k: f >= fs(T.duros) ? 0.75 : 0, expr: f >= fs(T.duros) ? "smug" : "neutral", look: -1, blink: open });
        return c;
      }
      const P0 = [V(-0.24, 0, -1.0), V(-0.3, 0, -1.8), V(-0.2, 0, -2.6)], G0 = [V(0.26, 0, -1.1), V(0.3, 0, -1.9), V(0.22, 0, -2.7)];
      const d = dayAt(f), h = id === 3 ? Math.max(0, d - 1) / 5 : 0;
      for (let i = 0; i < 3; i++) {
        // presos (izquierda)
        const mp = id === 2 ? sm((f - fs(T.presos) - i * 3) / 12) : 1, dressedP = id === 3 || f >= fs(T.presos) + i * 3;
        const pp = LV(P0[i], HALL_P[i], mp), shrink = id === 3 ? 0.84 - 0.12 * sm((f - fs(T.presos2)) / 20) - 0.04 * h : 0.84;
        const slump = id === 3 && i === 1 && f >= fs(T.derrumban);
        const pe: MOpts = id === 2
          ? { expr: dressedP ? "worried" : "happy", arms: f >= fs(T.quince) && !dressedP ? "money" : "down", outfit: dressedP ? "prisoner" : null, num: ["819", "8612", "1037"][i], look: 0.5, blink: open }
          : { expr: h < 0.3 ? "worried" : h < 0.7 ? "sad" : slump ? "dazed" : "sad", arms: h >= 0.5 ? "cower" : "down", outfit: "prisoner", num: ["819", "8612", "1037"][i], tilt: -4 * h, headTilt: -8 * h, look: 0.6, blink: open };
        if (slump) pe.mode = "sit";
        this.pr[i].at(pp.x, slump ? sitAt(0) + 0.02 : 0, pp.z, 0.35 * mp, false, shrink);
        this.pr[i].draw(pe);
        // guardias (derecha)
        const mg = id === 2 ? sm((f - fs(T.guardias) - i * 3) / 12) : 1, dressedG = id === 3 || f >= fs(T.guardias) + i * 3;
        const gp = LV(G0[i], HALL_G[i], mg), grow = id === 3 ? 0.84 + 0.1 * sm((f - fs(T.gcrueles)) / 25) : 0.84;
        const tap = h > 0.3 ? 0.5 + 0.5 * Math.sin(f * 0.35 + i * 1.7) : 0;
        const ge: MOpts = id === 2
          ? { expr: dressedG ? "neutral" : "happy", arms: f >= fs(T.quince) && !dressedG ? "money" : dressedG ? "baton" : "down", k: 0, outfit: dressedG ? "guard" : null, shades: dressedG, look: -0.5, blink: open }
          : { expr: h < 0.3 ? "neutral" : h < 0.6 ? "smug" : "angry", arms: "baton", k: Math.min(1, 0.3 * h + 0.7 * tap * h), outfit: "guard", shades: true, look: -0.6, blink: open };
        this.gu[i].at(gp.x, 0, gp.z, -0.35 * mg, true, grow);
        this.gu[i].draw(ge);
      }
      return c;
    }
    if (set === "cell") {
      this.sun.color.set("#e6ecff"); this.sun.intensity = 2.6; this.sun.position.set(1.4, 3.6, 1.2); this.sun.target.position.set(0, 0.6, -1.0);
      TONE.uLitCol.value.set(1.2, 1.2, 1.32);
      const fake = f >= fs(T.fingio), turn = sm((f - fs(T.fingio)) / 7), shake = !fake && f >= fs(T.gritaba) ? 0.012 * Math.sin(f * 2.3) : 0;
      const o: MOpts = fake
        ? { outfit: "prisoner", num: "8612", expr: f >= fs(T.fingio) + 10 ? "wink" : "smile", arms: f >= fs(T.estudiar) - 12 ? "book" : "down", look: 0, blink: 0 }
        : f >= fs(T.gritaba) ? { outfit: "prisoner", num: "8612", expr: "scream", arms: "head", talk: f / 30, look: -1, headTilt: 6 * Math.sin(f * 0.6) }
          : { outfit: "prisoner", num: "8612", expr: "sad", arms: "down", look: -1, blink: open };
      this.prisoner.at(0.05 + shake, 0, -0.95, lerp(-0.45, 0, fake ? turn : 0), false, 0.95);
      this.prisoner.draw(o);
      return c;
    }
    // ---- aula de la lección ----
    this.sun.color.set("#ffe6c0"); this.sun.intensity = 2.6; this.sun.position.set(-1.6, 2.4, 2.6); this.sun.target.position.set(0.3, 0.6, -1.2);
    TONE.uLitCol.value.set(1.35, 1.2, 1.05);
    let k = 0, eyes = 0;
    const H = HERO_STUDY;
    if (id === 4) {
      const uni = f >= fs(T.uniforme);
      k = sm((f - fs(T.sacara) + 12) / 26); eyes = sm((f - fs(T.monstruo)) / 5);
      const ex = f < fs(T.ponle) ? "neutral" : f >= fs(T.monstruo) + 6 ? "shock" : uni ? "smug" : "awake";
      this.hero.at(H.x, 0, H.z, -0.05); this.hero.draw({ outfit: uni ? "guard" : null, shades: uni && f < fs(T.monstruo) + 6, arms: uni ? "baton" : "down", k: 0.2 * k, expr: ex, look: f >= fs(T.monstruo) + 6 ? 1 : 0, blink: open });
    } else {
      // cierre: la sombra se desinfla en "no tan rápido"
      const dt = (f - fs(T.notan)) / FPS;
      k = dt < 0 ? 1 : Math.max(0, 1 - sm(dt / 0.7)) + (dt > 0 && dt < 1.2 ? 0.08 * Math.sin(dt * 18) * (1 - dt / 1.2) : 0);
      k = Math.max(0, k); eyes = dt < 0 ? 1 : Math.max(0, 1 - dt * 4);
      const lensK = sm((f - fs(T.proxima) - 4) / 16);
      const lensOn = f >= fs(T.proxima);
      const ex = dt < 0 ? (f >= fs(T.somos) ? "worried" : "doubt") : f < fs(T.proxima) ? "smile" : f >= fs(T.pregunta) ? "doubt" : "awake";
      this.hero.at(H.x, 0, H.z, -0.05);
      this.hero.draw({ outfit: "guard", shades: dt < 0.3, arms: lensOn ? "lens" : dt < 0 ? "baton" : "point", lensK: f >= fs(T.pregunta) ? 1 : 0.6 * lensK, k: 0.2, expr: ex, look: 0, blink: f >= fs(T.pregunta) ? 0 : open, headTilt: f >= fs(T.pregunta) ? 4 : 0 });
    }
    // sombra en la pared, desplazada por el foco
    this.shadow.mesh.position.set(H.x + 0.55, 0.0, -1.585); this.shadow.mesh.scale.setScalar(CARD_S * 1.0);
    this.shadow.draw(Math.min(1.1, k), eyes);
    return c;
  }
}
