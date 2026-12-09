// «¿Por qué crees que todo el mundo se ha fijado en ti?» (efecto foco) — estilo B3 · TV retro, vertical 9:16, con transiciones.
// Mismo pictograma y acabado que b3talento; cada plano lleva una acción local atada a la frase que suena.
import React, { useEffect, useRef } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { Fx, FxDefs, FxKind } from "../fx/Transitions";
import CAPS from "./captions.json";

export const FOCO_FRAMES = 1182; // 39,4 s
const FPS = 30, W = 1080, H = 1920;
const BG = "#060607", WHITE = "#f2f2f0", GRAY = "#8d9197", DARK = "#3a3d42", RED = "#e3262b";
const GY = 1150; // línea de suelo
const props = () => getInputProps() as { noaudio?: boolean; nocap?: boolean; notv?: boolean; nofx?: boolean };
type P = [number, number];
const cl = (x: number) => Math.min(1, Math.max(0, x));
const sm = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const rad = (d: number) => (d * Math.PI) / 180;
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------------- pictograma ----------------
// ángulos en grados desde la vertical hacia abajo; positivo = hacia +x (delante)
type Pose = {
  x: number; gy: number; s?: number; col?: string; sit?: boolean; seatH?: number; lean?: number; headDrop?: number;
  legs?: [[number, number], [number, number]]; arms?: [[number, number], [number, number]]; dir?: number; alpha?: number;
  // destinos de mano (cinemática inversa): «face»/«chin»/«brow» = relativo a la cabeza, «knee» = rodilla, o punto absoluto
  hf?: P | "chin" | "brow" | "knee"; hb?: P | "chin" | "brow" | "knee"; bf?: number; bb?: number;
};
const seg = (g: CanvasRenderingContext2D, a: P, ang: number, len: number, w: number, dir: number): P => {
  const b: P = [a[0] + Math.sin(rad(ang)) * len * dir, a[1] + Math.cos(rad(ang)) * len];
  g.lineWidth = w; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); return b;
};
const ik = (a: P, t: P, l1: number, l2: number, bend: number): P => {
  const dx = t[0] - a[0], dy = t[1] - a[1], d = Math.min(l1 + l2 - 1, Math.max(Math.abs(l1 - l2) + 1, Math.hypot(dx, dy)));
  const base = Math.atan2(dy, dx), k = Math.acos(Math.min(1, Math.max(-1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  return [a[0] + Math.cos(base + bend * k) * l1, a[1] + Math.sin(base + bend * k) * l1];
};
// trazo con hueco oscuro alrededor (como el contorno fino de la muestra B3)
const limb = (g: CanvasRenderingContext2D, pts: P[], w: number, col: string, gap: number) => {
  g.save(); g.lineCap = "round"; g.lineJoin = "round";
  if (gap > 0) { g.strokeStyle = BG; g.lineWidth = w + gap * 2; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); }
  g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.stroke(); g.restore();
};
const fig = (g: CanvasRenderingContext2D, p: Pose) => {
  const s = p.s ?? 1, dir = p.dir ?? 1, col = p.col ?? WHITE;
  // en gris, las piezas de atrás se oscurecen un poco para separar capas
  const back = col === WHITE ? "#c9cbcd" : "#6c7076";
  const legL = 150 * s, armU = 112 * s, armL = 104 * s, torso = 150 * s, tw = 104 * s, r = 54 * s, lw = 60 * s, aw = 40 * s, gap = 6 * s;
  const lean = p.lean ?? 0, hd = p.headDrop ?? 0;
  const legs = p.legs ?? (p.sit ? [[90, 0], [88, 0]] : [[6, 0], [-6, 0]]);
  const hip: P = p.sit ? [p.x, p.gy - (p.seatH ?? 272) * s] : [p.x, p.gy - 2 * legL - 4 * s];
  const P2 = (a: P, ang: number, len: number): P => [a[0] + Math.sin(rad(ang)) * len * dir, a[1] + Math.cos(rad(ang)) * len];
  const sh: P = P2(hip, 180 - lean, torso); // centro del hombro (arriba del tronco)
  const hc: P = P2(sh, 180 - (lean + hd), tw / 2 + 16 * s + r); // cabeza separada del tronco
  const shoulder: P = P2(sh, 180 - lean, -16 * s);
  // piernas: muslo + espinilla; sentado, la espinilla llega al suelo
  const legPts = (lg: [number, number], i: number): P[] => {
    const k = P2(hip, lg[0], legL + (i === 0 ? 4 * s : 0));
    const shin = p.sit ? Math.max(60 * s, p.gy - k[1] - lw / 2 + 2) : legL;
    return [hip, k, P2(k, lg[1], shin)];
  };
  const knee = legPts(legs[0], 0)[1];
  const target = (h: P | "chin" | "brow" | "knee"): P => h === "chin" ? [hc[0] + 0.55 * r * dir, hc[1] + 0.85 * r] : h === "brow" ? [hc[0] + 0.85 * r * dir, hc[1] - 0.35 * r] : h === "knee" ? [knee[0] - 8 * s * dir, knee[1] - lw / 2 - aw / 2 + 4] : h;
  const armPts = (i: number): P[] => {
    const h = i === 0 ? p.hf : p.hb;
    if (h) { const tg = target(h); const e = ik(shoulder, tg, armU, armL, (i === 0 ? p.bf ?? 1 : p.bb ?? 1) * dir); return [shoulder, e, tg]; }
    const a = (p.arms ?? [[8, 4], [-8, -4]])[i]; const e = P2(shoulder, a[0], armU); return [shoulder, e, P2(e, a[1], armL)];
  };
  g.save(); g.globalAlpha = p.alpha ?? 1;
  limb(g, legPts(legs[1], 1), lw, back, 0);           // pierna de atrás
  limb(g, armPts(1), aw, back, 0);                      // brazo de atrás
  limb(g, [hip, sh], tw, col, 0);                       // tronco (cápsula)
  limb(g, legPts(legs[0], 0), lw, col, gap);            // pierna de delante con contorno
  g.fillStyle = col; g.beginPath(); g.arc(hc[0], hc[1], r, 0, 7); g.fill();
  limb(g, armPts(0), aw, col, gap);                     // brazo de delante con contorno
  g.restore();
  return { hip, sh, hc, r };
};

// ---------------- objetos ----------------
const line = (g: CanvasRenderingContext2D, pts: P[], w = 6, col = WHITE) => {
  g.save(); g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath();
  pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.restore();
};
const partial = (g: CanvasRenderingContext2D, a: P, b: P, k: number, w = 6, col = WHITE) => { if (k > 0) line(g, [a, [lerp(a[0], b[0], cl(k)), lerp(a[1], b[1], cl(k))]], w, col); };
const rrect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const ground = (g: CanvasRenderingContext2D, x0 = 70, x1 = 1010, y = GY) => line(g, [[x0, y], [x1, y]], 4, "#4a4d52");
const desk = (g: CanvasRenderingContext2D, x: number, w: number, top: number) => {
  g.save(); g.fillStyle = "#b8bcc2"; rrect(g, x, top, w, 18, 6); g.fill(); g.restore();
  line(g, [[x + 22, top + 18], [x + 22, GY]], 8, "#9a9ea4"); line(g, [[x + w - 22, top + 18], [x + w - 22, GY]], 8, "#9a9ea4");
};
const chair = (g: CanvasRenderingContext2D, x: number, s = 1) => {
  const top = GY - 245 * s, c = "#aeb3b9";
  g.save(); g.fillStyle = c;
  rrect(g, x - 110 * s, top - 230 * s, 46 * s, 270 * s, 23 * s); g.fill();   // respaldo
  rrect(g, x - 110 * s, top, 220 * s, 44 * s, 20 * s); g.fill();             // asiento
  g.restore();
  line(g, [[x - 80 * s, top + 40 * s], [x - 80 * s, GY - 6]], 12 * s, c); line(g, [[x + 80 * s, top + 40 * s], [x + 80 * s, GY - 6]], 12 * s, c);
};
const stool = (g: CanvasRenderingContext2D, x: number, s = 1) => {
  const top = GY - 245 * s, c = "#5a5e64";
  g.save(); g.fillStyle = c; rrect(g, x - 100 * s, top, 200 * s, 40 * s, 18 * s); g.fill(); g.restore();
  line(g, [[x - 70 * s, top + 36 * s], [x - 70 * s, GY - 6]], 12 * s, c); line(g, [[x + 70 * s, top + 36 * s], [x + 70 * s, GY - 6]], 12 * s, c);
};
const sheet = (g: CanvasRenderingContext2D, x: number, y: number, w = 90, h = 120, rot = 0, mark = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = WHITE; rrect(g, -w / 2, -h / 2, w, h, 6); g.fill();
  g.strokeStyle = "#5a5e63"; g.lineWidth = 4; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-w / 2 + 14, -h / 2 + 26 + i * 24); g.lineTo(w / 2 - 14 - (i === 2 ? 24 : 0), -h / 2 + 26 + i * 24); g.stroke(); }
  if (mark > 0) { g.strokeStyle = RED; g.lineWidth = 9; g.lineCap = "round"; const m = cl(mark * 2), n = cl(mark * 2 - 1), q = w * 0.32;
    g.beginPath(); g.moveTo(-q, -q); g.lineTo(-q + 2 * q * m, -q + 2 * q * m); g.stroke();
    if (n > 0) { g.beginPath(); g.moveTo(q, -q); g.lineTo(q - 2 * q * n, -q + 2 * q * n); g.stroke(); } }
  g.restore();
};
const ball = (g: CanvasRenderingContext2D, x: number, y: number, r = 26) => {
  g.save(); g.fillStyle = "#d8dadd"; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = "#6b6f75"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(x - r * 0.6, y - r * 0.2); g.lineTo(x + r * 0.1, y + r * 0.1); g.lineTo(x + r * 0.5, y - r * 0.4); g.moveTo(x - r * 0.2, y + r * 0.5); g.lineTo(x + r * 0.3, y + r * 0.2); g.stroke(); g.restore();
};
let FONT = "Noto";
const text = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, col = WHITE, align: CanvasTextAlign = "center", weight = 600, alpha = 1) => {
  g.save(); g.globalAlpha = alpha; g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = col; g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, x, y); g.restore();
};
const label = (g: CanvasRenderingContext2D, s: string, x: number, y: number, k: number, size = 46, col = WHITE) => {
  if (k <= 0) return; g.save(); g.font = `600 ${size}px ${FONT}`; const w = g.measureText(s).width + 56, h = size * 1.7;
  g.globalAlpha = cl(k * 2); g.strokeStyle = col; g.lineWidth = 5; rrect(g, x - w / 2, y - h / 2, w, h, 14); g.stroke(); g.restore();
  const n = Math.round(s.length * cl(k)); text(g, s.slice(0, n), x, y + 2, size, col);
};
const counter = (g: CanvasRenderingContext2D, s: string, x: number, y: number, alpha = 1) => { text(g, s, x, y, 40, GRAY, "center", 600, alpha); };
const fmt = (n: number) => Math.round(n).toLocaleString("es-ES");


// ---------------- piezas propias de este vídeo ----------------
const spot = (g: CanvasRenderingContext2D, x: number, y0: number, xb: number, gy: number, wTop: number, wBot: number, a: number) => {
  if (a <= 0) return;
  g.save(); const gr = g.createLinearGradient(0, y0, 0, gy);
  gr.addColorStop(0, `rgba(242,242,240,${0.34 * a})`); gr.addColorStop(1, `rgba(242,242,240,${0.13 * a})`);
  g.fillStyle = gr; g.beginPath(); g.moveTo(x - wTop / 2, y0); g.lineTo(x + wTop / 2, y0); g.lineTo(xb + wBot / 2, gy); g.lineTo(xb - wBot / 2, gy); g.closePath(); g.fill();
  g.fillStyle = `rgba(242,242,240,${0.2 * a})`; g.beginPath(); g.ellipse(xb, gy, wBot / 2, wBot * 0.07, 0, 0, 7); g.fill(); g.restore();
  line(g, [[x - wTop / 2 - 12, y0], [x + wTop / 2 + 12, y0]], 10, a > 0.5 ? "#c9cbcd" : "#6c7076");
};
// par de ojos que miran (lx, ly ∈ -1..1); open 0..1
const eyes = (g: CanvasRenderingContext2D, x: number, y: number, sz: number, lx: number, ly: number, open: number, a: number, col = WHITE) => {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  for (const side of [-1, 1]) {
    const cx = x + side * sz * 1.2;
    if (open < 0.15) { line(g, [[cx - sz, y], [cx + sz, y]], 4, col); continue; }
    g.save(); g.translate(cx, y); g.scale(1, open);
    g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, sz, sz * 0.62, 0, 0, 7); g.fill();
    g.fillStyle = BG; g.beginPath(); g.arc(lx * sz * 0.45, ly * sz * 0.22, sz * 0.36, 0, 7); g.fill(); g.restore();
  }
  g.restore();
};
const bubble = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, tail: P, a: number, col = WHITE) => {
  if (a <= 0) return;
  const k = sm(a * 1.4), sc = 0.6 + 0.4 * k;
  g.save(); g.globalAlpha = cl(a * 2); g.strokeStyle = col; g.lineWidth = 5; g.fillStyle = BG;
  g.beginPath(); g.ellipse(x, y, rx * sc, ry * sc, 0, 0, 7); g.fill(); g.stroke();
  const d: P = [tail[0] - x, tail[1] - y], L = Math.hypot(d[0], d[1]);
  for (const [f, r] of [[0.55, 13], [0.8, 8]] as [number, number][]) { const q: P = [x + d[0] * f + (d[0] / L) * 0, y + d[1] * f]; g.beginPath(); g.arc(q[0], q[1], r * sc, 0, 7); g.fill(); g.stroke(); }
  g.restore();
};
const pop = (g: CanvasRenderingContext2D, x: number, y: number, k: number, r = 70) => {
  if (k <= 0 || k >= 1) return;
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; line(g, [[x + Math.cos(a) * r * (0.6 + k * 0.5), y + Math.sin(a) * r * (0.6 + k * 0.5)], [x + Math.cos(a) * r * (0.8 + k * 0.8), y + Math.sin(a) * r * (0.8 + k * 0.8)]], 5 * (1 - k), WHITE); }
};
// iconos de los recuerdos y de las preocupaciones (centrados en x, y; k = escala)
type Icon = "mic" | "photo" | "phone" | "x" | "clock" | "stain" | "head" | "headGray";
const icon = (g: CanvasRenderingContext2D, kind: Icon, x: number, y: number, k = 1, a = 1) => {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(k, k);
  if (kind === "mic") { line(g, [[0, -10], [0, 40]], 6, GRAY); line(g, [[-20, 40], [20, 40]], 6, GRAY); g.fillStyle = WHITE; rrect(g, -13, -45, 26, 42, 13); g.fill(); }
  if (kind === "photo") { g.fillStyle = WHITE; rrect(g, -34, -40, 68, 80, 4); g.fill(); g.fillStyle = DARK; g.fillRect(-27, -33, 54, 50); g.fillStyle = GRAY; g.beginPath(); g.arc(0, -12, 11, 0, 7); g.fill(); }
  if (kind === "phone") { g.strokeStyle = WHITE; g.lineWidth = 5; rrect(g, -24, -42, 48, 84, 9); g.stroke(); g.fillStyle = WHITE; rrect(g, -12, -22, 28, 16, 6); g.fill(); g.fillStyle = GRAY; rrect(g, -16, 0, 24, 14, 6); g.fill(); }
  if (kind === "x") sheet(g, 0, 0, 58, 74, 0.08, 1);
  if (kind === "clock") { g.strokeStyle = WHITE; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 36, 0, 7); g.stroke(); line(g, [[0, 0], [0, -24]], 6); line(g, [[0, 0], [17, 8]], 6, RED); }
  if (kind === "stain") { g.strokeStyle = WHITE; g.lineWidth = 5; g.beginPath(); g.moveTo(-34, -30); g.lineTo(-14, -40); g.lineTo(14, -40); g.lineTo(34, -30); g.lineTo(30, -14); g.lineTo(20, -18); g.lineTo(20, 38); g.lineTo(-20, 38); g.lineTo(-20, -18); g.lineTo(-30, -14); g.closePath(); g.stroke(); g.fillStyle = RED; g.beginPath(); g.arc(4, 6, 10, 0, 7); g.arc(-6, 14, 7, 0, 7); g.fill(); }
  if (kind === "head" || kind === "headGray") { const c = kind === "head" ? WHITE : GRAY; g.fillStyle = c; g.beginPath(); g.arc(0, -18, 22, 0, 7); g.fill(); rrect(g, -26, 10, 52, 40, 20); g.fill(); }
  g.restore();
};
const walk = (u: number, amp = 20): Pick<Pose, "legs" | "arms"> => {
  const ph = u * 9; return { legs: [[amp * Math.sin(ph), 4 + 6 * Math.max(0, -Math.sin(ph))], [-amp * Math.sin(ph), 4 + 6 * Math.max(0, Math.sin(ph))]], arms: [[-16 * Math.sin(ph), 10], [16 * Math.sin(ph), 10]] };
};
// ojos alrededor del protagonista (posiciones fijas, fuera de su silueta)
const EYES: P[] = (() => { const out: P[] = []; let n = 0;
  while (out.length < 16 && n < 500) { n++; const x = 110 + rnd(n) * 860, y = 330 + rnd(n + 99) * 740;
    if (x > 370 && x < 710 && y > 430) continue; if (out.some((p) => Math.hypot(p[0] - x, p[1] - y) < 150)) continue; out.push([x, y]); }
  return out; })();
const crowdEyes = (g: CanvasRenderingContext2D, t: number, n: number, away: number, close: number[], sz = 34) => {
  EYES.forEach((p, i) => {
    if (i >= n) return;
    const dx = 540 - p[0], dy = 760 - p[1], L = Math.hypot(dx, dy);
    const lx = lerp(dx / L, -dx / L, away), ly = lerp(dy / L, -0.4, away);
    const blink = ((t + rnd(i + 5) * 3) % 2.7) < 0.1 ? 0.1 : 1;
    eyes(g, p[0], p[1], sz * (0.8 + rnd(i + 40) * 0.4), lx, ly, Math.min(blink, 1 - (close[i] ?? 0)), 1 - (close[i] ?? 0) * 0.999);
  });
};

// ---------------- planos (tiempos de la voz) ----------------
const SH = [0, 2.92, 5.56, 7.6, 9.7, 12.12, 17.06, 24.48, 26.52, 29.28, 31.24, 33.94, 36.0, 39.4];
const CUTS: FxKind[] = ["glitch", "whip", "camera", "whip", "dip", "glitch", "whip", "flash", "glitch", "whip", "dip", "flash"];

const scene = (g: CanvasRenderingContext2D, t: number) => {
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const k = SH.findIndex((s, i) => t >= s && t < (SH[i + 1] ?? 99)), u = t - SH[Math.max(0, k)];

  if (k <= 0) {
    // 1: «¿por qué crees que todo el mundo se ha fijado en ti?» — foco encima y ojos que aparecen en la oscuridad
    ground(g); spot(g, 540, 300, 540, GY, 90, 380, 1);
    fig(g, { x: 540, gy: GY, s: lerp(1, 0.94, sm(t / 2.5)), hf: "chin", lean: 4, headDrop: 10 });
    const n = Math.min(16, Math.floor(6 + t / 0.16));
    crowdEyes(g, t, n, 0, []);
    text(g, "TE ESTÁN MIRANDO: " + n, 540, 240, 52, WHITE);
  } else if (k === 1) {
    // 2: «porque tu cerebro te está engañando» — dentro de la cabeza, el cerebro proyecta los ojos
    ground(g);
    const F = fig(g, { x: 540, gy: GY, s: 1.35 });
    const bk = sm((t - 3.4) / 0.3), hc = F.hc, r = F.r;
    if (bk > 0) {
      g.save(); g.globalAlpha = bk; g.strokeStyle = DARK; g.lineWidth = 6; g.lineCap = "round";
      g.beginPath(); g.ellipse(hc[0] - r * 0.22, hc[1], r * 0.42, r * 0.5, 0, 0, 7); g.ellipse(hc[0] + r * 0.22, hc[1], r * 0.42, r * 0.5, 0, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(hc[0] - r * 0.4, hc[1] - r * 0.1); g.quadraticCurveTo(hc[0] - r * 0.2, hc[1] + r * 0.2, hc[0] - r * 0.05, hc[1] - r * 0.05); g.moveTo(hc[0] + r * 0.1, hc[1] + r * 0.2); g.quadraticCurveTo(hc[0] + r * 0.3, hc[1] - r * 0.15, hc[0] + r * 0.45, hc[1] + r * 0.1); g.stroke(); g.restore();
      text(g, "TU CEREBRO", 540, 190, 44, WHITE, "center", 600, bk);
    }
    // a partir de «engañando»: rayos de proyección hacia ojos dibujados solo con contorno
    EYES.slice(0, 10).forEach((p, i) => {
      const kk = sm((t - 4.25 - i * 0.06) / 0.25); if (kk <= 0) return;
      const q: P = [lerp(hc[0], p[0], kk), lerp(hc[1], p[1], kk)];
      g.save(); g.setLineDash([10, 12]); line(g, [hc, q], 3, "#55595f"); g.restore();
      g.save(); g.globalAlpha = kk; g.strokeStyle = GRAY; g.lineWidth = 4; for (const sd of [-1, 1]) { g.beginPath(); g.ellipse(q[0] + sd * 34, q[1], 28, 17, 0, 0, 7); g.stroke(); } g.restore();
    });
    if (t > 4.6) label(g, "ILUSIÓN", 540, 1060, (t - 4.6) / 0.5, 40, GRAY);
  } else if (k === 2) {
    // 3: «ese día que te trabaste hablando» — micro, público, y la frase se enreda
    ground(g);
    g.save(); g.fillStyle = "#2a2c30"; rrect(g, 110, GY - 40, 430, 40, 8); g.fill(); g.restore();
    line(g, [[440, GY - 40], [440, GY - 360]], 8, "#9a9ea4"); g.save(); g.fillStyle = "#c9cbcd"; rrect(g, 422, GY - 420, 36, 66, 18); g.fill(); g.restore();
    fig(g, { x: 300, gy: GY - 40, s: 0.92, hf: [425, GY - 330], hb: undefined, arms: [[-6, -4], [-8, -4]], lean: 3 });
    for (let i = 0; i < 4; i++) { const x = 650 + i * 115, tilt = t > 6.9 ? Math.sin((t - 6.9) * 3 + i) * 4 : 0;
      g.save(); g.fillStyle = i % 2 ? "#6c7076" : GRAY; rrect(g, x - 46, GY - 120, 92, 120, 40); g.fill(); g.beginPath(); g.arc(x + tilt, GY - 180, 42, 0, 7); g.fill(); g.restore();
      if (t > 6.95 + i * 0.12) text(g, "?", x + 10, GY - 270, 56, GRAY, "center", 600, sm((t - 6.95 - i * 0.12) / 0.2)); }
    bubble(g, 470, 400, 230, 110, [340, 560], (t - 5.6) / 0.3);
    if (t < 6.3) { const s = "EH… ES… ESTE…"; text(g, s.slice(0, Math.round(s.length * cl((t - 5.7) / 0.6))), 470, 400, 46, WHITE); }
    else { // garabato rojo que se enreda
      const n = Math.floor(cl((t - 6.3) / 0.6) * 40); g.save(); g.strokeStyle = RED; g.lineWidth = 7; g.lineCap = "round"; g.beginPath();
      for (let i = 0; i <= n; i++) { const a = i * 0.7, x = 340 + i * 6.5 + Math.cos(a) * 30, y = 400 + Math.sin(a * 1.3) * 45; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore(); }
    if (t > 6.6) { const k2 = sm((t - 6.6) / 0.3); g.save(); g.globalAlpha = k2; g.fillStyle = "#9fd0ff"; g.beginPath(); g.ellipse(232, 690 + (t - 6.6) * 30, 10, 15, 0, 0, 7); g.fill(); g.restore(); }
  } else if (k === 3) {
    // 4: «esa foto en la que salías fatal» — polaroid movida, y se rodea la cara en rojo
    g.save(); g.translate(540, 730); g.rotate(-0.05);
    g.fillStyle = "#e9e9e6"; rrect(g, -280, -350, 560, 680, 10); g.fill();
    g.fillStyle = "#24262a"; g.fillRect(-245, -315, 490, 500);
    g.save(); g.beginPath(); g.rect(-245, -315, 490, 500); g.clip();
    let HC: P = [0, 0];
    for (let j = 2; j >= 0; j--) HC = fig(g, { x: -10 + j * 16, gy: 180, s: 0.66, lean: -14, headDrop: -26, arms: [[120 + j * 8, 175], [-95, -50]], legs: [[14, 0], [-20, 4]], col: j ? GRAY : WHITE, alpha: j ? 0.28 : 1 }).hc;
    g.restore();
    const rk = cl((t - 8.75) / 0.5);
    if (rk > 0) { g.save(); g.strokeStyle = RED; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.ellipse(HC[0], HC[1], 78, 70, 0.3, -1, -1 + rk * Math.PI * 2.2); g.stroke(); g.restore(); }
    g.restore();
    text(g, "NO, POR FAVOR", 560, 1000, 44, DARK, "center", 600, sm((t - 9.0) / 0.3));
  } else if (k === 4) {
    // 5: «ese mensaje que ahora te da vergüenza» — chat enviado, «visto», y la mano a la cara
    ground(g);
    const shame = t > 11.0;
    fig(g, { x: 250, gy: GY, s: 0.95, ...(shame ? { hf: "brow" as const, lean: 6, headDrop: 14 } : { hf: [420, 760] as P }) });
    const px = 470, py = 330;
    g.save(); g.strokeStyle = WHITE; g.lineWidth = 8; g.fillStyle = "#141518"; rrect(g, px, py, 440, 760, 46); g.fill(); g.stroke(); g.restore();
    g.save(); g.fillStyle = "#3c3f44"; rrect(g, px + 40, py + 90, 230, 80, 24); g.fill(); g.restore();
    const mk = sm((t - 9.86) / 0.3);
    if (mk > 0) { g.save(); g.globalAlpha = mk; g.fillStyle = WHITE; rrect(g, px + 130, py + 220 + (1 - mk) * 40, 270, 190, 26); g.fill();
      g.strokeStyle = "#5a5e63"; g.lineWidth = 7; g.lineCap = "round"; for (let i = 0; i < 3; i++) { const w = [200, 220, 130][i] * cl((t - 9.9 - i * 0.2) / 0.3); if (w > 0) { g.beginPath(); g.moveTo(px + 165, py + 265 + i * 48); g.lineTo(px + 165 + w, py + 265 + i * 48); g.stroke(); } } g.restore(); }
    if (t > 10.7) { text(g, "✓✓ VISTO", px + 395, py + 450, 30, GRAY, "right", 600, sm((t - 10.7) / 0.2)); }
    if (shame) for (let i = 0; i < 3; i++) { const k2 = sm((t - 11.2 - i * 0.1) / 0.2); line(g, [[150 + i * 26, 520], [140 + i * 26, 490 - k2 * 8]], 6, k2 > 0 ? RED : BG); }
  } else if (k === 5) {
    // 6–7: «tú lo recuerdas, y crees que los demás también… pero no»
    ground(g);
    g.save(); g.fillStyle = "#4a4d53"; rrect(g, 80, GY - 245, 420, 80, 18); g.fill(); rrect(g, 80, GY - 400, 40, 400, 18); g.fill(); g.restore();
    line(g, [[130, GY - 165], [130, GY]], 10, "#4a4d53"); line(g, [[470, GY - 165], [470, GY]], 10, "#4a4d53");
    g.save(); g.fillStyle = "#c9cbcd"; g.beginPath(); g.arc(150, 300, 46, 0, 7); g.fill(); g.fillStyle = BG; g.beginPath(); g.arc(172, 288, 42, 0, 7); g.fill(); g.restore();
    fig(g, { x: 300, gy: GY, sit: true, lean: 18, headDrop: 10, hf: "chin", hb: "knee" });
    bubble(g, 330, 500, 200, 115, [360, 640], (t - 12.2) / 0.3);
    const ic: Icon[] = ["mic", "photo", "phone"];
    ic.forEach((c, i) => icon(g, c, 230 + i * 100, 500, 0.95, sm((t - 12.4 - i * 0.35) / 0.2)));
    // «los demás» — tres personas que (según tú) también lo recuerdan
    for (let i = 0; i < 3; i++) {
      const x = 650 + i * 150, a = sm((t - 14.0 - i * 0.12) / 0.3); if (a <= 0) continue;
      fig(g, { x, gy: GY, s: 0.62, col: GRAY, dir: -1, alpha: a, arms: [[6, 4], [-6, -4]] });
      const popT = 15.75 + i * 0.12, pk = (t - popT) / 0.3;
      if (pk < 0) { bubble(g, x - 10, 620, 62, 52, [x - 6, 720], (t - 14.25 - i * 0.12) / 0.25, GRAY); icon(g, ic[i], x - 10, 620, 0.6, sm((t - 14.4 - i * 0.12) / 0.2)); }
      else pop(g, x - 10, 620, pk, 60);
    }
  } else if (k === 6) {
    // 8–10: un foco te sigue → zoom: cada persona lleva su propio foco y sus propios errores
    const z = lerp(1, 0.55, sm((t - 19.95) / 1.0));
    g.save(); g.translate(540, GY); g.scale(z, z); g.translate(-540, -GY);
    line(g, [[-900, GY], [2000, GY]], 4 / z, "#4a4d52");
    const hx = lerp(140, 540, sm((t - 17.1) / 2.6)), moving = t < 19.7;
    const others: [number, Icon][] = [[-260, "x"], [120, "clock"], [960, "phone"], [1340, "stain"]];
    others.forEach(([x], j) => spot(g, x, 300, x, GY, 90, 330, sm((t - 20.35 - j * 0.22) / 0.25)));
    spot(g, hx, 300, hx, GY, 90, 330, 1);
    others.forEach(([x], j) => fig(g, { x, gy: GY, col: GRAY, lean: 4, headDrop: 14, arms: [[8, 4], [-8, -4]], alpha: sm((t - 20.1 - j * 0.15) / 0.3), dir: j % 2 ? -1 : 1 }));
    fig(g, { x: hx, gy: GY, ...(moving ? walk(t) : { arms: [[8, 4], [-8, -4]] }) });
    // «preocupada por sus errores»
    others.forEach(([x, c], j) => { const a = (t - 22.75 - j * 0.15) / 0.3; bubble(g, x + 30, GY - 760, 120, 100, [x + 10, GY - 610], a, GRAY); icon(g, c, x + 30, GY - 760, 1.5, sm(a)); });
    const ha = (t - 23.4) / 0.3; bubble(g, hx + 30, GY - 760, 120, 100, [hx + 10, GY - 610], ha); icon(g, "mic", hx + 30, GY - 760, 1.5, sm(ha));
    g.restore();
    if (t > 21.2) text(g, "CADA UNO, SU FOCO", 540, 330, 44, WHITE, "center", 600, sm((t - 21.2) / 0.4));
  } else if (k === 7) {
    // 11: «pensando en lo que tú piensas de ella» — cada uno se pregunta qué piensa el otro
    ground(g);
    fig(g, { x: 290, gy: GY, arms: [[14, 30], [-6, 20]] });
    fig(g, { x: 790, gy: GY, col: GRAY, dir: -1, arms: [[14, 30], [-6, 20]] });
    const a1 = (t - 24.55) / 0.3, a2 = (t - 25.2) / 0.3;
    bubble(g, 720, 370, 150, 105, [780, 500], a1, GRAY); icon(g, "head", 700, 380, 1.3, sm(a1)); if (t > 24.9) text(g, "?", 790, 370, 64, WHITE, "center", 600, sm((t - 24.9) / 0.2));
    bubble(g, 360, 370, 150, 105, [300, 500], a2); icon(g, "headGray", 340, 380, 1.3, sm(a2)); if (t > 25.55) text(g, "?", 430, 370, 64, GRAY, "center", 600, sm((t - 25.55) / 0.2));
  } else if (k === 8) {
    // 12: «nadie te mira tanto como crees» — los ojos apartan la vista y se van cerrando
    ground(g); spot(g, 540, 300, 540, GY, 90, 380, 1);
    fig(g, { x: 540, gy: GY, s: lerp(0.94, 1, sm((t - 28.2) / 0.8)), ...(t < 28.2 ? { hf: "chin" as const, lean: 4, headDrop: 10 } : { arms: [[8, 4], [-8, -4]] }) });
    const away = sm((t - 27.6) / 0.35);
    const close = EYES.map((_, i) => sm((t - 27.95 - (i % 16) * 0.055) / 0.15));
    crowdEyes(g, t, 16, away, close);
    const left = close.filter((c) => c < 0.5).length;
    text(g, "TE ESTÁN MIRANDO: " + left, 540, 240, 52, left ? WHITE : GRAY);
  } else if (k === 9) {
    // 13: «así que deja de esconderte» — asoma detrás de una caja y sale
    ground(g);
    const out = sm((t - 30.15) / 0.75), x = lerp(540, 860, out);
    const drop = t < 29.5 ? 380 : t < 29.9 ? lerp(380, 250, sm((t - 29.5) / 0.4)) : lerp(250, 0, sm((t - 29.95) / 0.25));
    g.save(); g.fillStyle = "#6c7076"; rrect(g, 330, 830, 420, 320, 12); g.fill(); g.restore();
    line(g, [[330, 900], [750, 900]], 6, "#55595f"); line(g, [[540, 830], [540, 900]], 6, "#55595f");
    g.save(); g.beginPath(); g.rect(0, 0, W, 832); g.rect(752, 0, W - 752, GY); g.clip();
    fig(g, { x, gy: GY + drop, ...(t > 30.15 && t < 30.95 ? walk(t, 18) : { arms: [[8, 4], [-8, -4]] }) });
    g.restore();
    if (t > 30.9) spot(g, 860, 300, 860, GY, 80, 300, sm((t - 30.9) / 0.2));
  } else if (k === 10) {
    // 14: «habla, prueba, equivócate» — saluda, lanza, falla… y le da igual
    ground(g);
    const steps: [string, number][] = [["HABLA", 31.24], ["PRUEBA", 32.02], ["EQUIVÓCATE", 32.8]];
    steps.forEach(([s, at], i) => { const a = sm((t - at) / 0.25); if (a <= 0) return; text(g, s, 120, 300 + i * 66, 44, WHITE, "left", 600, a); line(g, [[90 - 22, 300 + i * 66], [90 - 10, 312 + i * 66], [90 + 10, 286 + i * 66]], 6, a > 0.5 ? WHITE : BG); });
    // canasta
    line(g, [[960, GY], [960, 520]], 10, "#9a9ea4"); line(g, [[950, 470], [950, 640]], 12, "#c9cbcd"); line(g, [[830, 640], [940, 640]], 8, RED);
    for (let i = 0; i < 4; i++) line(g, [[838 + i * 32, 646], [846 + i * 24, 720]], 3, GRAY);
    const hx = 330;
    let ball: P | null = null;
    if (t < 32.0) { fig(g, { x: hx, gy: GY, hf: t < 31.9 ? [hx + 60 + Math.sin(t * 14) * 20, 560] : [hx + 70, 800] }); bubble(g, 560, 470, 140, 80, [430, 560], (t - 31.25) / 0.25); if (t > 31.3) text(g, "¡HOLA!", 560, 470, 46, WHITE, "center", 600, sm((t - 31.3) / 0.2)); if (t > 31.85) ball = [hx + 80, 800]; }
    else {
      const thr = cl((t - 32.05) / 0.65);
      const shrug = t > 33.0;
      fig(g, { x: hx, gy: GY, ...(shrug ? { arms: [[38, 132], [-38, -132]] } : { hf: thr > 0 ? [hx + 110, 560] : [hx + 80, 800] }) });
      if (thr < 1) ball = [lerp(hx + 100, 860, thr), lerp(580, 630, thr) - Math.sin(thr * Math.PI) * 260];
      else { const b = cl((t - 32.7) / 0.7); ball = [860 + b * 120, 630 - Math.sin(Math.min(1, b * 1.6) * Math.PI) * 120 + (b > 0.62 ? (b - 0.62) * 1300 : 0)]; ball[1] = Math.min(ball[1], GY - 26); }
      if (t > 32.8) { const xk = sm((t - 32.8) / 0.25); line(g, [[800, 430], [800 + 70 * xk, 430 + 70 * xk]], 10, RED); if (xk > 0.5) line(g, [[870, 430], [870 - 70 * sm((t - 32.9) / 0.2), 430 + 70 * sm((t - 32.9) / 0.2)]], 10, RED); }
      if (shrug) text(g, "NO PASA NADA", hx, 475, 40, GRAY, "center", 600, sm((t - 33.1) / 0.3));
    }
    if (ball) ballDraw(g, ball[0], ball[1]);
  } else if (k === 11) {
    // 15: «mañana nadie se acordará» — el calendario pasa a MAÑANA y los recuerdos de los demás se borran
    ground(g);
    const flip = sm((t - 34.0) / 0.4);
    g.save(); g.fillStyle = WHITE; rrect(g, 420, 280, 240, 260, 16); g.fill(); g.fillStyle = RED; rrect(g, 420, 280, 240, 62, 16); g.fill(); g.fillRect(420, 320, 240, 22); g.restore();
    text(g, flip < 0.5 ? "HOY" : "MAÑANA", 540, 450, flip < 0.5 ? 70 : 52, BG, "center", 600, Math.abs(flip - 0.5) * 2);
    const own: Icon[] = ["clock", "x", "phone", "stain"];
    for (let i = 0; i < 4; i++) {
      const x = 170 + i * 245; fig(g, { x, gy: GY, s: 0.62, col: GRAY, dir: i < 2 ? 1 : -1, arms: [[6, 4], [-6, -4]] });
      const fk = sm((t - 35.0 - i * 0.15) / 0.35);
      bubble(g, x + 15, 690, 70, 58, [x + 5, 770], 1, GRAY);
      icon(g, "head", x + 15, 695, 0.8, 1 - fk);
      icon(g, own[i], x + 15, 690, 0.8, sm((t - 35.25 - i * 0.15) / 0.3));
    }
  } else {
    // 16: «excepto tú, si no lo intentas» — tú en la penumbra, el foco vacío… y das un paso
    ground(g);
    spot(g, 780, 300, 780, GY, 90, 340, 1);
    const st = sm((t - 37.8) / 0.8), x = lerp(260, 440, st);
    fig(g, { x, gy: GY, col: "#b9bcc0", ...(t > 37.8 && t < 38.6 ? walk(t, 16) : { arms: [[8, 4], [-8, -4]] }) });
    const a = (t - 36.05) / 0.3; bubble(g, 330, 380, 190, 110, [x + 10, 505], a);
    if (t < 37.0) (["mic", "photo", "phone"] as Icon[]).forEach((c, i) => icon(g, c, 240 + i * 90, 380, 0.85, sm(a)));
    else text(g, "¿Y SI…?", 330, 382, 60, WHITE, "center", 600, sm((t - 37.0) / 0.25));
  }
};
const ballDraw = (g: CanvasRenderingContext2D, x: number, y: number) => {
  g.save(); g.fillStyle = "#e08a2e"; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); g.strokeStyle = BG; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 26, y); g.lineTo(x + 26, y); g.moveTo(x, y - 26); g.lineTo(x, y + 26); g.stroke(); g.restore();
};

// ---------------- acabado de TV contenido ----------------
let BASE: HTMLCanvasElement | null = null;
const tv = (g: CanvasRenderingContext2D) => {
  if (!BASE) { BASE = document.createElement("canvas"); BASE.width = W; BASE.height = H; }
  const b = BASE.getContext("2d")!; b.clearRect(0, 0, W, H); b.drawImage(g.canvas, 0, 0);
  g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.28; g.filter = "blur(10px)"; g.drawImage(BASE, 0, 0); g.restore();
  g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.07; g.filter = "sepia(1) saturate(6) hue-rotate(-50deg)"; g.drawImage(BASE, 2, 0); g.restore();
  g.save(); g.fillStyle = "rgba(0,0,0,0.16)"; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 2); g.restore();
  const vg = g.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.45, H * 0.75); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.55)");
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
};

const useFont = () => new FontFace("Noto", `url(${staticFile("b3talento/NotoSans.ttf")})`, { weight: "100 900" }).load()
  .then((x) => { (document.fonts as any).add(x); FONT = "Noto"; }).catch(() => { FONT = "sans-serif"; });

const Stage: React.FC<{ f: number }> = ({ f }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const h = delayRender("foco");
    useFont().finally(() => {
      const g = ref.current!.getContext("2d")!; const t = f / FPS;
      scene(g, t); if (!props().notv) tv(g);
      continueRender(h);
    });
  }, [f]);
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};

const Captions: React.FC<{ f: number }> = ({ f }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const h = delayRender("cap");
    useFont().finally(() => {
      const g = ref.current!.getContext("2d")!; g.clearRect(0, 0, W, H);
      const C = (CAPS as { a: number; b: number; words: { w: string; a: number; hot: boolean }[] }[]).find((c) => f >= c.a && f < c.b);
      if (C) {
        const s = C.words.map((w) => w.w).join(" ");
        g.save(); g.font = `600 64px ${FONT}`; let size = 64; while (g.measureText(s).width > 940 && size > 44) { size -= 2; g.font = `600 ${size}px ${FONT}`; } g.restore();
        g.save(); g.shadowColor = "rgba(242,242,240,0.35)"; g.shadowBlur = 14; text(g, s, W / 2, 1300, size, WHITE); g.restore();
      }
      const fo = cl((f / FPS - 38.7) / 0.7); if (fo > 0) { g.fillStyle = `rgba(0,0,0,${fo})`; g.fillRect(0, 0, W, H); }
      continueRender(h);
    });
  }, [f]);
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};

const fs = (s: number) => Math.round(s * FPS);
const ShotStage: React.FC<{ from: number }> = ({ from }) => { const f = useCurrentFrame(); return <Stage f={from + f} />; };

export const Foco: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG }}>
      <FxDefs />
      {SH.slice(0, -1).map((a, i) => {
        const from = fs(a), dur = fs(SH[i + 1]) - from;
        const fin: FxKind = i > 0 ? CUTS[i - 1] : "none", fout: FxKind = i < CUTS.length ? CUTS[i] : "none";
        const nI = fin === "dip" ? 9 : fin === "camera" ? 6 : 7, nO = fout === "dip" ? 9 : fout === "camera" ? 2 : 6;
        return (
          <Sequence key={i} from={from} durationInFrames={dur}>
            {props().nofx ? <ShotStage from={from} /> : <Fx dur={dur} fin={fin} fout={fout} seed={i + 1} nIn={nI} nOut={nO}><ShotStage from={from} /></Fx>}
          </Sequence>
        );
      })}
      {!props().nocap && <Captions f={f} />}
      {!props().noaudio && <Audio src={staticFile("foco/mix.wav")} />}
    </AbsoluteFill>
  );
};
