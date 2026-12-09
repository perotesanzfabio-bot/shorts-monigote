// «¿Por qué te acuerdas de la única crítica?» (sesgo de negatividad) — estilo B3 · TV retro, vertical 9:16, con transiciones.
// Mismo pictograma y acabado que b3talento; cada plano lleva una acción local atada a la frase que suena.
import React, { useEffect, useRef } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { Fx, FxDefs, FxKind } from "../fx/Transitions";
import CAPS from "./captions.json";

export const CRITICA_FRAMES = 1242; // 41,4 s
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

// ---------------- planos (tiempos de la voz) ----------------
const SH = [0, 4.74, 9.02, 15.8, 17.84, 21.46, 27.58, 32.82, 37.18, 41.4];
const CUTS: FxKind[] = ["glitch", "dip", "flash", "dip", "whip", "glitch", "whip", "camera"];

const scene = (g: CanvasRenderingContext2D, t: number) => {
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const k = SH.findIndex((s, i) => t >= s && t < (SH[i + 1] ?? 99));

  if (k <= 0) {
    // 1: diez tarjetas buenas y una crítica; la cámara va solo a la roja y las buenas se apagan
    const z = 1 + 1.2 * sm((t - 1.0) / 0.6), c = CARDS[XI];
    g.save(); g.translate(lerp(c[0], 540, z - 1 > 0 ? (z - 1) / 1.2 : 0), lerp(c[1], 640, (z - 1) / 1.2)); g.scale(z, z); g.translate(-c[0], -c[1]);
    if (z < 1.05) ground(g, 40, 1040);
    fig(g, { x: 260, gy: GY, lean: 3, headDrop: 6, hf: t < 1.0 ? [330, 820] : "chin" });
    const dim = 1 - 0.75 * sm((t - 2.4) / 0.6);
    CARDS.forEach((p, i) => { if (i !== XI) card(g, p[0], p[1], "ok", dim); });
    card(g, c[0], c[1], "x", 1, 1 + 0.06 * Math.sin(t * 6) * sm((t - 1.0) / 0.4));
    g.restore();
  } else if (k === 1) {
    // 2: «no es que seas débil» (encogido) → «tu cerebro está hecho para sobrevivir» (se endereza, escudo)
    ground(g);
    const up = sm((t - 6.24) / 0.5);
    const F = fig(g, { x: 540, gy: GY, s: 1.3, lean: lerp(12, 0, up), headDrop: lerp(24, 0, up), arms: [[lerp(14, 8, up), lerp(10, 4, up)], [-8, -4]] });
    if (t < 6.2) text(g, "¿DÉBIL?", 540, 300, 56, GRAY, "center", 600, sm((t - 5.3) / 0.3) * (1 - sm((t - 6.0) / 0.2)));
    brain(g, F.hc, F.r, sm((t - 6.5) / 0.3));
    shield(g, 540, 720, 640, 860, sm((t - 7.5) / 0.7), WHITE, 7);
    if (t > 7.7) text(g, "MODO SUPERVIVENCIA", 540, 230, 50, WHITE, "center", 600, sm((t - 7.7) / 0.4));
  } else if (k === 2) {
    // 3: hace miles de años — el peligro (tigre en el arbusto) frente a algo bueno (frutos)
    ground(g);
    label(g, "HACE MILES DE AÑOS", 540, 260, (t - 9.05) / 0.9, 44, GRAY);
    bush(g, 820, GY - 80, 1.1);
    const tiger = sm((t - 11.6) / 0.25), peek = sm((t - 10.9) / 0.3);
    if (peek > 0) {
      const ty = lerp(GY - 140, GY - 250, tiger);
      if (tiger > 0) { g.save(); g.fillStyle = "#c9cbcd"; g.beginPath(); g.arc(820, ty, 85, 0, 7); g.fill();
        g.beginPath(); g.moveTo(750, ty - 50); g.lineTo(765, ty - 110); g.lineTo(800, ty - 75); g.moveTo(890, ty - 50); g.lineTo(875, ty - 110); g.lineTo(840, ty - 75); g.fill(); g.restore();
        for (const dx of [-40, 0, 40]) line(g, [[820 + dx, ty - 82], [820 + dx * 0.8, ty - 50]], 8, DARK);
        line(g, [[790, ty + 40], [820, ty + 55], [850, ty + 40]], 6, DARK); }
      eyes(g, 820, tiger > 0 ? ty - 5 : GY - 150, 16, -1, 0, 1, peek, "#e3b23c");
      bush(g, 820, GY - 40, 0.8);
      if (tiger > 0.5) text(g, "PELIGRO", 820, 820 - 40, 52, RED, "center", 600, tiger);
    }
    // el monigote salta hacia atrás
    const jump = sm((t - 11.65) / 0.3), x = lerp(470, 330, jump), hop = Math.sin(cl((t - 11.65) / 0.4) * Math.PI) * 60;
    const shrug = t > 14.5;
    fig(g, { x, gy: GY - hop, ...(shrug ? { arms: [[38, 132], [-38, -132]] } : jump > 0 && t < 12.8 ? { arms: [[150, 165], [-150, -165]] } : { arms: [[10, 6], [-10, -6]] }) });
    if (jump > 0 && t < 13.0) text(g, "!", x + 150, 560, 110, RED, "center", 600, sm((t - 11.7) / 0.15));
    // frutos: ignorarlos no pasa nada
    const fk = sm((t - 13.2) / 0.35);
    if (fk > 0) { bush(g, 130, GY - 70, 0.7, "#2c2e33"); g.save(); g.globalAlpha = fk; g.fillStyle = WHITE; for (const [dx, dy] of [[-40, -60], [10, -90], [50, -40], [-10, -20], [30, -70]]) { g.beginPath(); g.arc(130 + dx, GY - 70 + dy, 14, 0, 7); g.fill(); } g.restore();
      text(g, "ALGO BUENO", 150, 820, 40, GRAY, "center", 600, fk); }
    if (t > 14.6) text(g, "= NO PASA NADA", 200, 760, 34, GRAY, "center", 600, sm((t - 14.6) / 0.3));
  } else if (k === 3) {
    // 4: «por eso lo malo pesa más» — una crítica pesa más que diez cosas buenas
    ground(g);
    const tilt = rad(lerp(0, -16, sm((t - 16.6) / 0.45)) + Math.sin((t - 17.05) * 14) * 2 * Math.exp(-(t - 17.05) * 6) * (t > 17.05 ? 1 : 0));
    line(g, [[540, GY], [540, 640]], 14, "#9a9ea4"); g.save(); g.fillStyle = "#9a9ea4"; rrect(g, 440, GY - 30, 200, 30, 10); g.fill(); g.restore();
    const L: P = [540 - Math.cos(tilt) * 320, 620 - Math.sin(tilt) * 320], R: P = [540 + Math.cos(tilt) * 320, 620 + Math.sin(tilt) * 320];
    line(g, [L, R], 12, "#c9cbcd");
    for (const [p, side] of [[L, 0], [R, 1]] as [P, number][]) {
      line(g, [p, [p[0] - 90, p[1] + 200]], 3, GRAY); line(g, [p, [p[0] + 90, p[1] + 200]], 3, GRAY);
      g.save(); g.fillStyle = "#6c7076"; rrect(g, p[0] - 120, p[1] + 200, 240, 22, 10); g.fill(); g.restore();
      if (side === 0) card(g, p[0], p[1] + 135, "x", sm((t - 15.85) / 0.25), 1.0);
      else for (let i = 0; i < 10; i++) card(g, p[0] - 70 + (i % 4) * 46, p[1] + 172 - Math.floor(i / 4) * 40, "ok", sm((t - 15.9 - i * 0.04) / 0.2), 0.42);
    }
    line(g, [[540, 640], [540, 600]], 14, "#9a9ea4"); g.save(); g.fillStyle = "#c9cbcd"; g.beginPath(); g.arc(540, 620, 18, 0, 7); g.fill(); g.restore();
    if (t > 16.9) text(g, "1  >  10", 540, 330, 60, RED, "center", 600, sm((t - 16.9) / 0.3));
  } else if (k === 4) {
    // 5: «se queda dando vueltas… te lo repites por la noche» — en la cama, la crítica gira sobre su cabeza
    ground(g);
    const night = sm((t - 19.3) / 0.6);
    if (night > 0) { g.save(); g.globalAlpha = night; g.fillStyle = "#c9cbcd"; g.beginPath(); g.arc(880, 330, 50, 0, 7); g.fill(); g.fillStyle = BG; g.beginPath(); g.arc(905, 315, 46, 0, 7); g.fill(); g.restore(); }
    g.save(); g.fillStyle = "#4a4d53"; rrect(g, 120, GY - 230, 840, 90, 18); g.fill(); rrect(g, 120, GY - 380, 44, 380, 18); g.fill(); rrect(g, 916, GY - 300, 44, 300, 18); g.fill(); g.restore();
    g.save(); g.fillStyle = "#8d9197"; rrect(g, 180, GY - 290, 150, 60, 26); g.fill(); g.restore();
    // tumbado: la figura de pie girada 90°
    g.save(); g.translate(270, GY - 300); g.rotate(-Math.PI / 2 + 0.02 * Math.sin(t * 2)); g.translate(-540, -GY);
    fig(g, { x: 540, gy: GY + 640, arms: [[8, 4], [-8, -4]] }); g.restore();
    // la tarjeta roja da vueltas encima de la cabeza
    const n = 3;
    for (let i = 0; i < n; i++) { const a = (t - 17.84) * 2.4 + (i * Math.PI * 2) / n, sc = 0.55 + 0.15 * Math.sin(a);
      card(g, 290 + Math.cos(a) * 170, 690 + Math.sin(a) * 60, "x", sm((t - 17.9 - i * 0.3) / 0.3) * (0.55 + 0.45 * Math.sin(a) * 0.5 + 0.45), sc); }
    if (t > 19.5) text(g, "OTRA VEZ…", 640, 470, 46, GRAY, "center", 600, sm((t - 19.5) / 0.3));
  } else if (k === 5) {
    // 6: diez personas te dicen «¡genial!» y una dice «no» — ¿cuál recuerdas?
    ground(g);
    const fade = sm((t - 26.3) / 0.5);
    for (let i = 0; i < 10; i++) {
      const x = 95 + i * 99 + (i >= 5 ? 0 : 0), a = sm((t - 21.5 - i * 0.16) / 0.25);
      if (i === 4 || i === 5) continue;
      fig(g, { x, gy: GY, s: 0.42, col: GRAY, arms: [[8, 4], [-8, -4]] });
      const by = i % 2 ? 640 : 760;
      bubble(g, x, by, 52, 44, [x, 860], a * (1 - fade * 0.8), WHITE); card(g, x, by, "ok", sm(a) * (1 - fade * 0.8), 0.42);
    }
    // los dos del centro también aplauden (para sumar diez) y uno da un paso adelante con el «no»
    for (const [i, x] of [[4, 490], [5, 590]] as [number, number][]) { fig(g, { x, gy: GY, s: 0.42, col: GRAY, arms: [[8, 4], [-8, -4]] }); const a = sm((t - 21.5 - i * 0.16) / 0.25); bubble(g, x, i % 2 ? 640 : 760, 52, 44, [x, 860], a * (1 - fade * 0.8)); card(g, x, i % 2 ? 640 : 760, "ok", a * (1 - fade * 0.8), 0.42); }
    const nk = sm((t - 24.1) / 0.35);
    if (nk > 0) {
      fig(g, { x: 540, gy: GY + 10, s: 0.62, col: "#6c7076", alpha: nk, arms: [[30, 60], [-8, -4]] });
      const sc = 1 + fade * 0.5; bubble(g, 540, 470, 100 * sc, 80 * sc, [540, 640], nk, RED); card(g, 540, 470, "x", nk, 0.75 * sc);
    }
    if (t > 26.3) text(g, "¿CUÁL RECUERDAS?", 540, 280, 52, WHITE, "center", 600, fade);
  } else if (k === 6) {
    // 7: «esa voz no está midiendo la verdad… solo intenta protegerte»
    ground(g);
    const F = fig(g, { x: 400, gy: GY, s: 1.1, arms: [[10, 6], [-8, -4]] });
    // la voz: alarma roja junto a la cabeza
    const al = sm((t - 27.65) / 0.3), wob = Math.sin(t * 20) * 4 * al;
    if (al > 0) { g.save(); g.globalAlpha = al; g.fillStyle = RED; g.beginPath(); g.arc(F.hc[0] + 150 + wob, F.hc[1] - 40, 34, Math.PI, 0); g.fill(); rrect(g, F.hc[0] + 106 + wob, F.hc[1] - 42, 88, 18, 6); g.fill(); g.restore();
      for (let i = 0; i < 3; i++) { const a = -0.9 + i * 0.9; line(g, [[F.hc[0] + 150 + Math.cos(a - 1.57) * 50, F.hc[1] - 40 + Math.sin(a - 1.57) * 50], [F.hc[0] + 150 + Math.cos(a - 1.57) * 70, F.hc[1] - 40 + Math.sin(a - 1.57) * 70]], 5, RED); } }
    // regla de la VERDAD, tachada
    const rk = sm((t - 29.2) / 0.35);
    if (rk > 0) { g.save(); g.globalAlpha = rk; g.fillStyle = "#c9cbcd"; rrect(g, 650, 640, 340, 60, 8); g.fill(); g.restore();
      for (let i = 0; i <= 10; i++) line(g, [[668 + i * 30.4, 640], [668 + i * 30.4, 640 + (i % 5 ? 20 : 34)]], 4, BG);
      text(g, "VERDAD", 820, 590, 44, WHITE, "center", 600, rk);
      partial(g, [640, 560], [1000, 720], (t - 29.85) / 0.3, 10, RED); }
    // escudo: solo intenta protegerte
    shield(g, 400, 720, 560, 820, sm((t - 31.0) / 0.7), WHITE, 7);
    if (t > 31.6) text(g, "PROTECCIÓN", 820, 860, 44, WHITE, "center", 600, sm((t - 31.6) / 0.3));
  } else if (k === 7) {
    // 8: «haz algo sencillo: apunta lo bueno» — libreta con tres cosas buenas
    ground(g);
    desk(g, 470, 420, GY - 300);
    chair(g, 300);
    const wr = t > 35.6 && t < 37.1;
    fig(g, { x: 300, gy: GY, sit: true, lean: 14, headDrop: 12, hf: [560 + (wr ? Math.sin(t * 22) * 14 : 0), GY - 312], hb: [520, GY - 310] });
    g.save(); g.fillStyle = WHITE; rrect(g, 520, GY - 320, 200, 16, 4); g.fill(); g.restore();
    // la libreta en grande (inserto)
    const nk = sm((t - 33.0) / 0.4);
    if (nk > 0) {
      g.save(); g.globalAlpha = nk; g.fillStyle = "#e9e9e6"; rrect(g, 230, 190, 620, 420, 18); g.fill(); g.fillStyle = DARK; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(270 + i * 108, 190, 12, 0, 7); g.fill(); } g.restore();
      text(g, "LO BUENO DE HOY", 540, 255, 40, DARK, "center", 600, nk);
      for (let i = 0; i < 3; i++) { const a = (t - 35.7 - i * 0.45) / 0.4; partial(g, [370, 345 + i * 90], [780 - i * 60, 345 + i * 90], a, 8, "#5a5e63");
        if (a > 0) { const c = sm(a * 1.5); line(g, [[290, 345 + i * 90], [306, 363 + i * 90], [336, 325 + i * 90]].slice(0, c > 0.5 ? 3 : 2) as P[], 9, c > 0 ? BG : "#e9e9e6"); } }
    }
  } else {
    // 9: «si no lo apuntas, tu cerebro lo borra» — lo apuntado brilla; lo demás se borra
    ground(g);
    g.save(); g.fillStyle = "#e9e9e6"; rrect(g, 70, 420, 360, 330, 16); g.fill(); g.restore();
    text(g, "APUNTADO", 250, 470, 34, DARK);
    for (let i = 0; i < 3; i++) { line(g, [[110, 540 + i * 70], [126, 558 + i * 70], [156, 520 + i * 70]], 8, BG); line(g, [[180, 540 + i * 70], [390 - i * 40, 540 + i * 70]], 7, "#5a5e63"); }
    const glow = 0.5 + 0.5 * Math.sin(t * 3); g.save(); g.globalAlpha = 0.25 * glow; g.strokeStyle = WHITE; g.lineWidth = 14; rrect(g, 60, 410, 380, 350, 22); g.stroke(); g.restore();
    // tarjetas sin apuntar y una goma que las borra
    const ex = lerp(440, 1080, sm((t - 38.7) / 1.1));
    CARDS.forEach((p, i) => { if (i === XI) return; const q: P = [p[0] + 20, p[1]]; card(g, q[0], q[1], "ok", 1, 1, q[0] < ex - 20 ? 1 : 0); });
    if (t > 38.6 && t < 40.0) { g.save(); g.fillStyle = "#d98a9a"; rrect(g, ex - 60, 400, 80, 520, 14); g.fill(); g.fillStyle = "#6c7076"; rrect(g, ex - 60, 400, 80, 120, 14); g.fill(); g.restore(); }
    text(g, "SIN APUNTAR", 790, 330, 40, GRAY, "center", 600, 1);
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
      const fo = cl((f / FPS - 40.7) / 0.7); if (fo > 0) { g.fillStyle = `rgba(0,0,0,${fo})`; g.fillRect(0, 0, W, H); }
      continueRender(h);
    });
  }, [f]);
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};

const fs = (s: number) => Math.round(s * FPS);
const ShotStage: React.FC<{ from: number }> = ({ from }) => { const f = useCurrentFrame(); return <Stage f={from + f} />; };

export const Critica: React.FC = () => {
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
      {!props().noaudio && <Audio src={staticFile("critica/mix.wav")} />}
    </AbsoluteFill>
  );
};
