// «Son las 3 de la mañana y tu cerebro te está mintiendo» (de noche todo parece peor) — estilo B3 · TV retro, vertical 9:16, con transiciones.
// Mismo pictograma y acabado que b3talento; cada plano lleva una acción local atada a la frase que suena.
import React, { useEffect, useRef } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { Fx, FxDefs, FxKind } from "../fx/Transitions";
import CAPS from "./captions.json";

export const NOCHE_FRAMES = 1293; // 43,1 s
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
// tarjeta de recuerdo: «ok» = blanca con check, «x» = roja con X
const card = (g: CanvasRenderingContext2D, x: number, y: number, kind: "ok" | "x", a = 1, s = 1, erased = 0) => {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(s, s);
  if (erased > 0.5) { g.setLineDash([8, 10]); g.strokeStyle = "#45484d"; g.lineWidth = 4; rrect(g, -45, -60, 90, 120, 10); g.stroke(); g.restore(); return; }
  g.fillStyle = kind === "ok" ? WHITE : RED; rrect(g, -45, -60, 90, 120, 10); g.fill();
  g.strokeStyle = kind === "ok" ? BG : WHITE; g.lineWidth = 10; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath();
  if (kind === "ok") { g.moveTo(-22, 2); g.lineTo(-6, 20); g.lineTo(24, -18); } else { g.moveTo(-20, -20); g.lineTo(20, 20); g.moveTo(20, -20); g.lineTo(-20, 20); }
  g.stroke(); g.restore();
};
const CARDS: [number, number][] = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) if (!(r === 2 && c === 3)) CARDS.push([600 + c * 115, 470 + r * 160]);
const XI = 6; // la tarjeta roja
const brain = (g: CanvasRenderingContext2D, hc: P, r: number, a: number) => {
  if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.strokeStyle = DARK; g.lineWidth = 6; g.lineCap = "round";
  g.beginPath(); g.ellipse(hc[0] - r * 0.22, hc[1], r * 0.42, r * 0.5, 0, 0, 7); g.ellipse(hc[0] + r * 0.22, hc[1], r * 0.42, r * 0.5, 0, 0, 7); g.stroke();
  g.beginPath(); g.moveTo(hc[0] - r * 0.4, hc[1] - r * 0.1); g.quadraticCurveTo(hc[0] - r * 0.2, hc[1] + r * 0.2, hc[0] - r * 0.05, hc[1] - r * 0.05); g.moveTo(hc[0] + r * 0.1, hc[1] + r * 0.2); g.quadraticCurveTo(hc[0] + r * 0.3, hc[1] - r * 0.15, hc[0] + r * 0.45, hc[1] + r * 0.1); g.stroke(); g.restore();
};
const shield = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, k: number, col = WHITE, lw = 8) => {
  if (k <= 0) return;
  g.save(); g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = "round"; g.beginPath();
  g.moveTo(x, y - h / 2); g.quadraticCurveTo(x + w * 0.3, y - h * 0.42, x + w / 2, y - h * 0.4); g.quadraticCurveTo(x + w * 0.5, y + h * 0.15, x, y + h / 2);
  g.quadraticCurveTo(x - w * 0.5, y + h * 0.15, x - w / 2, y - h * 0.4); g.quadraticCurveTo(x - w * 0.3, y - h * 0.42, x, y - h / 2);
  g.setLineDash([2400 * k, 3000]); g.stroke(); g.restore();
};
const bush = (g: CanvasRenderingContext2D, x: number, y: number, s = 1, col = "#3a3d42") => {
  g.save(); g.fillStyle = col; for (const [dx, dy, r] of [[-70, 0, 70], [0, -40, 85], [75, 0, 70], [-20, 20, 70], [40, 25, 65]]) { g.beginPath(); g.arc(x + dx * s, y + dy * s, r * s, 0, 7); g.fill(); } g.restore();
};

// ---------------- dormitorio y piezas de la noche ----------------
const BED_T = GY - 230; // parte de arriba del colchón
const room = (g: CanvasRenderingContext2D, sky: "moon" | "sun", sun = 0, clock = "3:00") => {
  // ventana
  g.save(); g.fillStyle = sky === "sun" ? `rgba(242,232,190,${0.12 + 0.25 * sun})` : "#0d0e11"; rrect(g, 720, 330, 250, 280, 10); g.fill(); g.restore();
  if (sky === "moon") { g.save(); g.fillStyle = "#c9cbcd"; g.beginPath(); g.arc(850, 430, 44, 0, 7); g.fill(); g.fillStyle = "#0d0e11"; g.beginPath(); g.arc(872, 416, 40, 0, 7); g.fill(); g.restore(); }
  else { const y = lerp(600, 450, sun); g.save(); g.beginPath(); rrect(g, 720, 330, 250, 280, 10); g.clip(); g.fillStyle = "#f2e6b0"; g.beginPath(); g.arc(845, y, 52, 0, 7); g.fill();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + sun; line(g, [[845 + Math.cos(a) * 70, y + Math.sin(a) * 70], [845 + Math.cos(a) * 95, y + Math.sin(a) * 95]], 6, "#f2e6b0"); } g.restore(); }
  g.save(); g.strokeStyle = "#6c7076"; g.lineWidth = 8; rrect(g, 720, 330, 250, 280, 10); g.stroke(); g.restore();
  line(g, [[845, 330], [845, 610]], 6, "#6c7076"); line(g, [[720, 470], [970, 470]], 6, "#6c7076");
  ground(g);
  // cama
  g.save(); g.fillStyle = "#4a4d53"; rrect(g, 110, BED_T, 560, 90, 18); g.fill(); rrect(g, 110, GY - 420, 44, 420, 18); g.fill(); rrect(g, 626, GY - 300, 44, 300, 18); g.fill();
  g.fillStyle = "#8d9197"; rrect(g, 165, BED_T - 55, 140, 55, 24); g.fill(); g.restore();
  // mesilla con reloj
  g.save(); g.fillStyle = "#3a3d42"; rrect(g, 740, GY - 260, 190, 260, 12); g.fill(); g.fillStyle = "#141518"; rrect(g, 765, GY - 340, 140, 80, 12); g.fill(); g.restore();
  text(g, clock, 835, GY - 298, 52, RED);
};
const blanket = (g: CanvasRenderingContext2D, x0: number) => { g.save(); g.fillStyle = "#6c7076"; rrect(g, x0, BED_T - 46, 640 - x0, 66, 26); g.fill(); g.restore(); };
// sentado en la cama (piernas estiradas bajo la manta)
const sitBed = (g: CanvasRenderingContext2D, extra: Partial<Pose> = {}) => {
  const F = fig(g, { x: 250, gy: BED_T + 150, sit: true, seatH: 205, legs: [[90, 90], [88, 90]], lean: 6, ...extra });
  blanket(g, 280); return F;
};
// tumbado: la figura de pie girada 90°
const lieBed = (g: CanvasRenderingContext2D, wob = 0) => {
  g.save(); g.translate(250, BED_T - 45); g.rotate(-Math.PI / 2 + wob); g.translate(-540, -GY);
  fig(g, { x: 540, gy: GY + 384, s: 0.72, arms: [[8, 4], [-8, -4]] }); g.restore(); blanket(g, 330);
};
const cloud = (g: CanvasRenderingContext2D, x: number, y: number, k: number, col = "#55595f", lab = "") => {
  if (k <= 0.01) return;
  g.save(); g.fillStyle = col; for (const [dx, dy, r] of [[-110, 20, 80], [-40, -40, 100], [60, -20, 95], [120, 30, 70], [0, 40, 90]]) { g.beginPath(); g.arc(x + dx * k, y + dy * k, r * k, 0, 7); g.fill(); } g.restore();
  if (lab) text(g, lab, x, y + 10 * k, 44 * k, WHITE);
};
const battery = (g: CanvasRenderingContext2D, x: number, y: number, lvl: number, a: number) => {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.strokeStyle = WHITE; g.lineWidth = 6; rrect(g, x - 60, y - 30, 110, 60, 10); g.stroke();
  g.fillStyle = WHITE; rrect(g, x + 52, y - 12, 12, 24, 4); g.fill(); g.fillStyle = RED; rrect(g, x - 52, y - 22, 94 * lvl, 44, 6); g.fill(); g.restore();
};
const zzz = (g: CanvasRenderingContext2D, x: number, y: number, t: number, col = GRAY) => {
  for (let i = 0; i < 3; i++) { const ph = (t * 0.6 + i / 3) % 1; text(g, "Z", x + ph * 60 + i * 6, y - ph * 140, 30 + ph * 26, col, "center", 600, Math.sin(ph * Math.PI)); }
};

// ---------------- planos (tiempos de la voz) ----------------
const SH = [0, 4.76, 10.56, 14.5, 18.54, 22.62, 25.48, 28.82, 33.18, 39.46, 43.1];
const CUTS: FxKind[] = ["glitch", "whip", "glitch", "whip", "dip", "whip", "flash", "dip", "dip"];

const scene = (g: CanvasRenderingContext2D, t: number) => {
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const k = SH.findIndex((s, i) => t >= s && t < (SH[i + 1] ?? 99));

  if (k <= 0) {
    // 1: «son las 3 de la mañana… y tu cerebro te está mintiendo» — despierto; su sombra en la pared se vuelve un monstruo
    const grow = sm((t - 3.2) / 0.6);
    // sombra en la pared
    g.save(); const sx = 330, sy = BED_T + 40; g.translate(sx, sy); g.scale(1.25 + grow * 0.55, 1.25 + grow * 0.55); g.translate(-sx, -sy);
    fig(g, { x: 330, gy: BED_T + 150, sit: true, seatH: 205, legs: [[90, 90], [88, 90]], lean: 6, col: "#1c1e22", arms: [[10, 6], [-10, -6]] });
    if (grow > 0) { g.fillStyle = "#1c1e22"; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(330 + 50 + d * 30, 560); g.lineTo(330 + 50 + d * 62, 470 - grow * 30); g.lineTo(330 + 50 + d * 8, 540); g.fill(); } }
    g.restore();
    if (grow > 0.3) eyes(g, 330 + 100, 560 - grow * 80, 20, -0.5, 0.3, 1, grow, RED);
    room(g, "moon", 0, "3:00");
    sitBed(g, { hf: "chin", headDrop: 8 });
    text(g, "3:00", 540, 250, 96, RED, "center", 600, 1 - sm((t - 3.0) / 0.4) * 0.6);
  } else if (k === 1) {
    // 2: «ese problema que parece enorme… no lo es; es que estás agotado» — la nube se desinfla, batería al mínimo
    room(g, "moon", 0, "3:04");
    const F = sitBed(g, { hf: "brow", headDrop: 12 });
    const kk = lerp(1.7, 0.45, sm((t - 7.24) / 0.5)) * sm((t - 4.8) / 0.4);
    cloud(g, 540, 420, kk, "#55595f", "PROBLEMA");
    battery(g, F.hc[0] + 190, F.hc[1] - 20, 0.12, sm((t - 8.5) / 0.3) * (Math.sin(t * 10) > -0.3 ? 1 : 0.4));
    if (t > 8.7) text(g, "AGOTADO", F.hc[0] + 190, F.hc[1] - 95, 40, RED, "center", 600, sm((t - 8.7) / 0.3));
  } else if (k === 2) {
    // 3: «cuando tu cerebro está cansado, pierde el freno» — la palanca del freno se rompe
    ground(g);
    line(g, [[360, 860], [360, GY]], 150, WHITE);
    g.save(); g.fillStyle = WHITE; g.beginPath(); g.arc(360, 600, 170, 0, 7); g.fill(); g.restore();
    brain(g, [360, 600], 170, 1);
    battery(g, 360, 330, 0.12, sm((t - 10.6) / 0.3));
    // palanca
    const br = sm((t - 12.96) / 0.2), fly = cl((t - 13.0) / 0.9);
    g.save(); g.fillStyle = "#6c7076"; rrect(g, 700, 900, 200, 60, 14); g.fill(); g.restore();
    const ang = rad(-20 - (1 - br) * 10 * Math.sin(t * 3));
    const top: P = [800 + Math.sin(ang) * 260, 910 - Math.cos(ang) * 260], mid: P = [800 + Math.sin(ang) * 150, 910 - Math.cos(ang) * 150];
    line(g, [[800, 910], br > 0 ? mid : top], 26, "#c9cbcd");
    if (br <= 0) { g.save(); g.fillStyle = RED; g.beginPath(); g.arc(top[0], top[1], 40, 0, 7); g.fill(); g.restore(); }
    else { const fx = mid[0] + fly * 260, fy = mid[1] - Math.sin(fly * Math.PI) * 260 + fly * 200; g.save(); g.globalAlpha = 1 - fly; g.translate(fx, fy); g.rotate(fly * 6); line(g, [[0, 0], [0, -110]], 26, "#c9cbcd"); g.fillStyle = RED; g.beginPath(); g.arc(0, -110, 40, 0, 7); g.fill(); g.restore();
      for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; line(g, [[mid[0] + Math.cos(a) * 30 * (1 + fly * 2), mid[1] + Math.sin(a) * 30 * (1 + fly * 2)], [mid[0] + Math.cos(a) * 50 * (1 + fly * 2), mid[1] + Math.sin(a) * 50 * (1 + fly * 2)]], 6 * (1 - fly), WHITE); } }
    text(g, "FRENO", 800, 560, 52, WHITE, "center", 600, sm((t - 11.0) / 0.4));
  } else if (k === 3) {
    // 4: «los problemas se ven más grandes, los miedos más reales»
    ground(g);
    fig(g, { x: 870, gy: GY, s: 0.7, dir: -1, arms: [[30, 60], [-10, -6]], lean: -4 });
    const pk = lerp(1, 3.4, sm((t - 15.1) / 0.6));
    sheet(g, 330, GY - 70 * pk, 90 * pk, 120 * pk, -0.08, 1);
    text(g, "PROBLEMAS", 330, GY - 140 * pk - 50, 44, WHITE, "center", 600, sm((t - 14.6) / 0.3));
    const mk = sm((t - 16.6) / 0.7);
    if (mk > 0) { cloud(g, 790, 520, 0.4 + mk * 0.9, "#24262a"); eyes(g, 790, 500, 18 + mk * 16, 0.6, 0.5, 1, mk, RED); text(g, "MIEDOS", 790, 300, 44, WHITE, "center", 600, mk); }
  } else if (k === 4) {
    // 5: «una frase sin importancia se convierte en una tragedia» — el «vale.» del móvil se hincha hasta estallar
    ground(g);
    fig(g, { x: 230, gy: GY, s: 0.9, hf: [380, 760], lean: 4, headDrop: 10 });
    g.save(); g.strokeStyle = WHITE; g.lineWidth = 8; g.fillStyle = "#141518"; rrect(g, 420, 420, 440, 700, 46); g.fill(); g.stroke(); g.restore();
    const gr = sm((t - 19.2) / 1.9), boom = t > 21.25;
    const bs = 1 + gr * 1.6 + (boom ? 0.1 * Math.sin(t * 40) * Math.exp(-(t - 21.25) * 4) : 0);
    g.save(); g.translate(560, 560); g.scale(bs, bs); g.fillStyle = boom ? RED : "#3c3f44"; rrect(g, -80, -40, 160, 80, 26); g.fill(); g.restore();
    text(g, "vale.", 560, 562, 40 * bs, WHITE, "center", 600, 1);
    if (gr > 0.4) for (let i = 0; i < 3; i++) text(g, "!", 640 + i * 60 + 80 * gr, 400 - i * 30, 70, RED, "center", 600, sm((t - 20.0 - i * 0.2) / 0.2));
    if (boom) text(g, "TRAGEDIA", 640, 990, 56, RED, "center", 600, sm((t - 21.3) / 0.2));
  } else if (k === 5) {
    // 6: «le das vueltas, imaginas lo peor» — tumbado, espiral sobre la cabeza y tormenta en la burbuja
    room(g, "moon", 0, "3:21");
    lieBed(g, 0.04 * Math.sin(t * 5));
    g.save(); g.strokeStyle = GRAY; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < 80; i++) { const a = i * 0.25 + t * 5, r = i * 1.1; const x = 240 + Math.cos(a) * r, y = BED_T - 200 + Math.sin(a) * r * 0.6; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore();
    const wk = (t - 24.0) / 0.3;
    bubble(g, 520, 480, 190, 120, [300, 760], wk);
    if (wk > 0) { cloud(g, 520, 470, 0.55, "#6c7076"); if (Math.sin(t * 9) > 0) line(g, [[510, 500], [480, 560], [530, 550], [500, 620]], 8, "#f2e6b0"); }
    if (t > 24.6) text(g, "LO PEOR", 520, 320, 48, WHITE, "center", 600, sm((t - 24.6) / 0.3));
  } else if (k === 6) {
    // 7: «y no hay nadie despierto para decirte que exageras» — todas las ventanas apagadas menos la tuya
    ground(g);
    g.save(); g.fillStyle = "#c9cbcd"; g.beginPath(); g.arc(880, 270, 44, 0, 7); g.fill(); g.fillStyle = BG; g.beginPath(); g.arc(902, 256, 40, 0, 7); g.fill(); g.restore();
    g.save(); g.fillStyle = "#2a2c30"; rrect(g, 190, 380, 700, 770, 10); g.fill(); g.restore();
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) {
      const x = 250 + c * 165, y = 430 + r * 140, me = r === 2 && c === 1;
      g.save(); g.fillStyle = me ? "#e8e2c8" : "#141518"; rrect(g, x, y, 110, 90, 6); g.fill(); g.restore();
      if (me) { g.save(); g.fillStyle = "#2a2c30"; g.beginPath(); g.arc(x + 55, y + 38, 16, 0, 7); g.fill(); rrect(g, x + 38, y + 56, 34, 34, 12); g.fill(); g.restore(); }
      else { const a = sm((t - 25.9 - (r * 4 + c) * 0.05) / 0.3); text(g, "z", x + 55 + Math.sin(t * 2 + r + c) * 6, y + 45, 34, "#55595f", "center", 600, a); }
    }
    if (t > 26.6) text(g, "NADIE DESPIERTO", 540, 290, 48, WHITE, "center", 600, sm((t - 26.6) / 0.3));
  } else if (k === 7) {
    // 8: «pero por la mañana, el mismo problema parece más pequeño» — sale el sol y la nube encoge
    const sun = sm((t - 28.85) / 1.4);
    g.save(); g.globalAlpha = 0.6 * sun; g.fillStyle = "#121316"; g.fillRect(0, 0, W, H); g.restore();
    room(g, "sun", sun, "7:30");
    sitBed(g, t > 29.6 ? { arms: [[150, 170], [-150, -170]], lean: 0 } : { arms: [[10, 6], [-10, -6]] });
    const kk = lerp(0.9, 0.28, sm((t - 31.5) / 0.6));
    cloud(g, 520, 450, kk, "#6c7076", "PROBLEMA");
    if (t > 32.0) text(g, "MÁS PEQUEÑO", 520, 300, 44, WHITE, "center", 600, sm((t - 32.0) / 0.3));
  } else if (k === 8) {
    // 9: «apúntalo en un papel y dile: mañana te pienso» — la nube entra en la nota
    room(g, "moon", 0, "3:00");
    const writing = t > 35.5;
    sitBed(g, writing ? { hf: [420 + Math.sin(t * 24) * 8, BED_T - 110], lean: 16, headDrop: 14 } : { hf: "chin" });
    if (writing) { g.save(); g.fillStyle = "#e9e9e6"; rrect(g, 380, BED_T - 100, 110, 36, 6); g.fill(); g.restore(); }
    const nk = sm((t - 35.6) / 0.35);
    const into = sm((t - 36.4) / 0.6);
    cloud(g, 540, lerp(360, 380, into), lerp(0.8, 0.05, into), "#55595f", into < 0.5 ? "PROBLEMA" : "");
    if (nk > 0) {
      g.save(); g.globalAlpha = nk; g.translate(540, 380); g.rotate(-0.04); g.fillStyle = "#e9e9e6"; rrect(g, -250, -150, 500, 300, 12); g.fill(); g.restore();
      const s1 = "MAÑANA", s2 = "TE PIENSO", n = Math.round(15 * cl((t - 37.5) / 0.9));
      text(g, s1.slice(0, Math.min(6, n)), 540, 330, 76, DARK); text(g, s2.slice(0, Math.max(0, n - 6)), 540, 430, 76, DARK);
    }
  } else {
    // 10: «casi siempre, mañana pesa menos» — duerme; el reloj pasa de 3:00 a 7:00 y entra la luz
    const sun = sm((t - 40.3) / 1.3);
    g.save(); g.globalAlpha = 0.6 * sun; g.fillStyle = "#121316"; g.fillRect(0, 0, W, H); g.restore();
    room(g, sun > 0.05 ? "sun" : "moon", sun, t < 40.0 ? "3:00" : "7:00");
    lieBed(g);
    zzz(g, 260, BED_T - 130, t, GRAY);
    g.save(); g.fillStyle = "#e9e9e6"; g.translate(835, GY - 360); g.rotate(-0.08); rrect(g, -50, -40, 100, 70, 6); g.fill(); g.restore();
    if (t > 40.6) line(g, [[805, GY - 400], [825, GY - 378], [865, GY - 420]], 9, sm((t - 40.6) / 0.3) > 0.5 ? "#2a8a4a" : "#e9e9e6");
    if (t > 40.5) text(g, "MAÑANA PESA MENOS", 540, 280, 50, WHITE, "center", 600, sm((t - 40.5) / 0.4));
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
      const fo = cl((f / FPS - 42.4) / 0.7); if (fo > 0) { g.fillStyle = `rgba(0,0,0,${fo})`; g.fillRect(0, 0, W, H); }
      continueRender(h);
    });
  }, [f]);
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};

const fs = (s: number) => Math.round(s * FPS);
const ShotStage: React.FC<{ from: number }> = ({ from }) => { const f = useCurrentFrame(); return <Stage f={from + f} />; };

export const Noche: React.FC = () => {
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
      {!props().noaudio && <Audio src={staticFile("noche/mix.wav")} />}
    </AbsoluteFill>
  );
};
