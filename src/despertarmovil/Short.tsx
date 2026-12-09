// «Si lo primero que haces al despertar es mirar el móvil…» (los primeros 20 minutos sin pantalla) — estilo B3 · TV retro, vertical 9:16, con transiciones.
// Mismo pictograma y acabado que b3talento; cada plano lleva una acción local atada a la frase que suena.
import React, { useEffect, useRef } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { Fx, FxDefs, FxKind } from "../fx/Transitions";
import CAPS from "./captions.json";

export const DMOVIL_FRAMES = 1161; // 38,7 s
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

// ---------------- piezas de «el móvil al despertar» ----------------
// móvil en la mano / en la cama (ang = giro; glow = pantalla encendida; badge = notificaciones)
const phoneH = (g: CanvasRenderingContext2D, x: number, y: number, ang = 0, glow = 0, badge = "", k = 1) => {
  g.save(); g.translate(x, y); g.rotate(ang); g.scale(k, k);
  g.fillStyle = "#141518"; g.strokeStyle = WHITE; g.lineWidth = 5; rrect(g, -24, -42, 48, 84, 9); g.fill(); g.stroke();
  if (glow > 0) { g.fillStyle = `rgba(242,242,240,${0.85 * glow})`; rrect(g, -17, -33, 34, 64, 4); g.fill(); }
  if (badge) { g.fillStyle = RED; g.beginPath(); g.arc(22, -40, 16, 0, 7); g.fill(); g.restore(); text(g, badge, x + 22 * k, y - 40 * k, 16 * k, WHITE); return; }
  g.restore();
};
// cono de luz de la pantalla hacia la cara
const glowCone = (g: CanvasRenderingContext2D, from: P, to: P, a: number) => {
  if (a <= 0) return; const dx = to[0] - from[0], dy = to[1] - from[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L;
  g.save(); const gr = g.createLinearGradient(from[0], from[1], to[0], to[1]); gr.addColorStop(0, `rgba(200,215,240,${0.45 * a})`); gr.addColorStop(1, "rgba(200,215,240,0)");
  g.fillStyle = gr; g.beginPath(); g.moveTo(from[0] + nx * 12, from[1] + ny * 12); g.lineTo(to[0] + nx * 90, to[1] + ny * 90); g.lineTo(to[0] - nx * 90, to[1] - ny * 90); g.lineTo(from[0] - nx * 12, from[1] - ny * 12); g.closePath(); g.fill(); g.restore();
};
// reloj de arena: lvl = arena arriba (0..1); flowing = chorro saliendo por abajo
const hourglass = (g: CanvasRenderingContext2D, x: number, y: number, lvl: number, rot = 0, s = 1) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  line(g, [[-90, -150], [90, -150]], 14, "#9a9ea4"); line(g, [[-90, 150], [90, 150]], 14, "#9a9ea4");
  g.strokeStyle = WHITE; g.lineWidth = 7; g.beginPath(); g.moveTo(-70, -140); g.quadraticCurveTo(-70, -20, -10, 0); g.quadraticCurveTo(-70, 20, -70, 140); g.lineTo(70, 140); g.quadraticCurveTo(70, 20, 10, 0); g.quadraticCurveTo(70, -20, 70, -140); g.closePath(); g.stroke();
  g.fillStyle = "#e8d9a0"; const h = 120 * lvl;
  if (lvl > 0.01) { g.beginPath(); g.moveTo(-62 * Math.sqrt(lvl), -8 - h); g.lineTo(62 * Math.sqrt(lvl), -8 - h); g.lineTo(8, -8); g.lineTo(-8, -8); g.closePath(); g.fill(); }
  g.restore();
};
const envelope = (g: CanvasRenderingContext2D, x: number, y: number, k = 1, rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.fillStyle = WHITE; rrect(g, -60, -40, 120, 80, 8); g.fill();
  g.strokeStyle = "#8d9197"; g.lineWidth = 5; g.beginPath(); g.moveTo(-58, -36); g.lineTo(0, 6); g.lineTo(58, -36); g.stroke();
  g.fillStyle = RED; rrect(g, -50, 14, 100, 24, 4); g.fill(); g.restore(); text(g, "URGENTE", x, y + 26 * k, 17 * k, WHITE);
};
const newspaper = (g: CanvasRenderingContext2D, x: number, y: number, k = 1, rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.fillStyle = "#d8dadd"; rrect(g, -62, -70, 124, 140, 6); g.fill();
  g.fillStyle = "#3a3d42"; g.fillRect(-50, -58, 100, 16); for (let i = 0; i < 4; i++) g.fillRect(-50, -28 + i * 16, 44, 6);
  g.fillStyle = RED; g.beginPath(); g.moveTo(26, -30); g.lineTo(6, 10); g.lineTo(22, 10); g.lineTo(10, 50); g.lineTo(46, 0); g.lineTo(28, 0); g.lineTo(42, -30); g.closePath(); g.fill(); g.restore();
};
const beachPhoto = (g: CanvasRenderingContext2D, x: number, y: number, k = 1, rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.fillStyle = WHITE; rrect(g, -66, -60, 132, 120, 6); g.fill();
  g.fillStyle = "#3d4a5c"; g.fillRect(-56, -50, 112, 80); g.fillStyle = "#e8d9a0"; g.fillRect(-56, 12, 112, 18); g.beginPath(); g.arc(24, -24, 14, 0, 7); g.fill();
  g.fillStyle = RED; const hx = -30, hy = -10; g.beginPath(); g.moveTo(hx, hy + 14); g.bezierCurveTo(hx - 26, hy - 4, hx - 10, hy - 22, hx, hy - 8); g.bezierCurveTo(hx + 10, hy - 22, hx + 26, hy - 4, hx, hy + 14); g.fill(); g.restore();
};
const glassW = (g: CanvasRenderingContext2D, x: number, y: number, lvl: number, rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = "rgba(160,190,230,0.85)"; g.fillRect(-20, 34 - 64 * lvl, 40, 64 * lvl);
  g.strokeStyle = WHITE; g.lineWidth = 5; g.beginPath(); g.moveTo(-24, -34); g.lineTo(-20, 36); g.lineTo(20, 36); g.lineTo(24, -34); g.stroke(); g.restore();
};
const postit = (g: CanvasRenderingContext2D, x: number, y: number, k: number, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.fillStyle = "#e9e3b8"; rrect(g, -70, -70, 140, 140, 6); g.fill(); g.restore(); };
const star = (g: CanvasRenderingContext2D, x: number, y: number, r: number, col = RED) => {
  g.save(); g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); g.restore();
};
const notif = (g: CanvasRenderingContext2D, x: number, y: number, a: number, n = "1") => {
  if (a <= 0) return; const s = 0.6 + 0.4 * sm(a * 1.6); g.save(); g.globalAlpha = cl(a * 2); g.translate(x, y); g.scale(s, s); g.fillStyle = RED; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill(); g.restore(); text(g, n, x, y + 1, 26 * s, WHITE, "center", 600, cl(a * 2));
};
// sentadilla: k 0..1 (pies siempre en el suelo)
const squat = (k: number, x: number): Pose => {
  const a1 = lerp(4, 78, k), a2 = lerp(0, -22, k), ext = 150 * (Math.cos(rad(a1)) + Math.cos(rad(a2)));
  return { x, gy: GY + 300 - ext, lean: lerp(0, 24, k), legs: [[a1, a2], [a1 - 6, a2 - 4]], arms: [[lerp(8, 92, k), lerp(4, 92, k)], [lerp(-8, 88, k), lerp(-4, 88, k)]] };
};
// temporizador de 20 minutos (en pantalla se acelera: 20:00 → 0:00 entre 23,6 s y 35,12 s)
const T0 = 23.6, T1 = 35.12;
const timerTxt = (t: number) => { const s = Math.max(0, Math.round(1200 * (1 - cl((t - T0) / (T1 - T0))))); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const CHECKS: [string, number][] = [["LUZ", 26.72], ["AGUA", 27.9], ["MOVERTE", 28.9], ["LO IMPORTANTE", 32.7]];
const hud = (g: CanvasRenderingContext2D, t: number) => {
  // reloj pequeño arriba y fila de tareas
  g.save(); g.strokeStyle = GRAY; g.lineWidth = 5; g.beginPath(); g.arc(430, 230, 24, 0, 7); g.stroke(); g.restore();
  line(g, [[430, 230], [430, 214]], 5, GRAY); line(g, [[430, 230], [442, 236]], 5, GRAY);
  text(g, timerTxt(t), 530, 232, 58, t >= T1 ? WHITE : "#c9cbcd", "center", 600);
  let x = 70; g.save(); g.font = `600 30px ${FONT}`;
  for (const [s, at] of CHECKS) { const w = g.measureText(s).width + 70, on = t >= at;
    g.globalAlpha = 1; g.strokeStyle = on ? WHITE : "#45484d"; g.lineWidth = 4; rrect(g, x, 292, w, 52, 26); g.stroke();
    if (on) { const k2 = sm((t - at) / 0.25); g.fillStyle = `rgba(242,242,240,${0.18 * k2})`; rrect(g, x, 292, w, 52, 26); g.fill(); line(g, [[x + 18, 318], [x + 28, 329], [x + 46, 306]].slice(0, k2 > 0.5 ? 3 : 2) as P[], 6, WHITE); }
    else { g.strokeStyle = "#45484d"; g.beginPath(); g.arc(x + 32, 318, 11, 0, 7); g.stroke(); }
    text(g, s, x + 52 + (w - 70) / 2 + 4, 319, 30, on ? WHITE : "#6c7076"); x += w + 14; }
  g.restore();
};

// ---------------- planos (tiempos de la voz) ----------------
const SH = [0, 3.36, 6.26, 8.4, 14.0, 16.04, 20.88, 24.08, 27.4, 29.5, 33.76, 36.2, 38.7];
const CUTS: FxKind[] = ["glitch", "whip", "punch", "glitch", "whip", "flash", "whip", "punch", "whip", "glitch", "flash"];

const scene = (g: CanvasRenderingContext2D, t: number) => {
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const k = Math.max(0, SH.findIndex((s, i) => t >= s && t < (SH[i + 1] ?? 99)));
  // empuje lento de cámara en cada plano
  const p = cl((t - SH[k]) / ((SH[k + 1] ?? 39) - SH[k])), z = 1 + 0.035 * p;
  g.save(); g.translate(540, 760); g.scale(z, z); g.translate(-540, -760);

  if (k === 0) {
    // 1: «si lo primero que haces al despertar es mirar el móvil» — suena la alarma del móvil, lo coge y la luz le da en la cara
    room(g, "sun", 0.0, "7:00");
    const up = t > 1.1;
    const ring = t < 1.15, ph: P = [430, BED_T - 52];
    if (!up) {
      lieBed(g, 0.02 * Math.sin(t * 30));
      phoneH(g, ph[0] + (ring ? Math.sin(t * 90) * 5 : 0), ph[1], Math.PI / 2, 1, "");
      if (ring) for (const d of [-1, 1]) { line(g, [[ph[0] + d * 70, ph[1] - 30], [ph[0] + d * 90, ph[1] - 50]], 6, WHITE); line(g, [[ph[0] + d * 80, ph[1] - 2], [ph[0] + d * 104, ph[1] - 8]], 6, WHITE); }
    } else {
      const grab = sm((t - 1.2) / 0.4), lift = sm((t - 1.7) / 0.55);
      const face: P = [468, 660];
      const hand: P = grab < 1 ? [lerp(330, ph[0], grab), lerp(BED_T - 120, ph[1] - 10, grab)] : [lerp(ph[0], face[0], lift), lerp(ph[1] - 10, face[1], lift)];
      const F = sitBed(g, { hf: hand, hb: "knee", lean: lerp(6, 14, lift), headDrop: lerp(0, 22, lift) });
      const glow = sm((t - 2.4) / 0.2);
      if (grab < 1) phoneH(g, ph[0], ph[1], Math.PI / 2, 1);
      else { glowCone(g, hand, F.hc, glow); phoneH(g, hand[0], hand[1] + 4, lerp(Math.PI / 2, -0.5, lift), 1, glow > 0.5 ? "99+" : ""); }
    }
    text(g, "7:00", 540, 250, 110, WHITE, "center", 600, ring ? (Math.sin(t * 20) > 0 ? 1 : 0.35) : 1 - sm((t - 1.4) / 0.4) * 0.7);
  } else if (k === 1) {
    // 2: «le acabas de regalar tu mañana a otros» — la arena de TU MAÑANA se va al móvil; dentro, otros la recogen
    room(g, "sun", 0.1, "7:01");
    const hand: P = [470, 650];
    const F = sitBed(g, { hf: hand, hb: "knee", lean: 14, headDrop: 22 });
    glowCone(g, hand, F.hc, 1); phoneH(g, hand[0], hand[1] + 4, -0.5, 1, "99+");
    const lvl = 1 - sm((t - 3.8) / 2.3);
    text(g, "TU MAÑANA", 820, 250, 48, WHITE);
    hourglass(g, 820, 480, lvl, 0, 1);
    // chorro de arena del reloj al móvil
    for (let i = 0; i < 26; i++) { const q = ((t * 0.9 + i / 26) % 1); if (t < 3.8 || lvl < 0.02) continue;
      const a: P = [820, 640], b: P = [hand[0] + 6, hand[1] - 20], mid: P = [690, 760];
      const x = (1 - q) * (1 - q) * a[0] + 2 * q * (1 - q) * mid[0] + q * q * b[0], y = (1 - q) * (1 - q) * a[1] + 2 * q * (1 - q) * mid[1] + q * q * b[1];
      g.save(); g.fillStyle = "#e8d9a0"; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.restore(); }
    // «a otros»: tres cabecitas grises salen de la pantalla
    for (let i = 0; i < 3; i++) { const a = sm((t - 4.95 - i * 0.12) / 0.25); if (a <= 0) continue;
      const x = hand[0] - 90 + i * 90, y = hand[1] - 150 - (i === 1 ? 40 : 0);
      line(g, [[hand[0], hand[1] - 30], [x, y + 30]], 3, "#55595f"); icon(g, "headGray", x, y, 1.1 * a, a); }
    if (t > 5.3) text(g, "OTROS", hand[0], 330, 44, GRAY, "center", 600, sm((t - 5.3) / 0.25));
  } else if (k === 2) {
    // 3: «todavía no te has levantado…» — tumbado con el móvil encima de la cara; el reloj corre
    const mins = Math.floor(lerp(2, 17, cl((t - 6.3) / 2.0)));
    room(g, "sun", 0.25, "7:" + String(mins).padStart(2, "0"));
    lieBed(g);
    const ph: P = [240, BED_T - 260];
    glowCone(g, ph, [222, BED_T - 60], 1);
    phoneH(g, ph[0], ph[1], Math.PI, 1, "", 1.3);
    // scroll infinito en la pantalla
    for (let i = 0; i < 4; i++) { const y = ph[1] - 30 + ((i * 22 + t * 140) % 88) - 10; line(g, [[ph[0] - 14, y], [ph[0] + 14, y]], 5, "#55595f"); }
    line(g, [[300, BED_T - 50], [252, BED_T - 215]], 28, WHITE);
    text(g, "AÚN EN LA CAMA", 540, 250, 52, WHITE, "center", 600, sm((t - 6.4) / 0.3));
  } else if (k === 3) {
    // 4: «…ya tienes en la cabeza los mensajes del trabajo, las noticias malas y la vida perfecta de alguien» — la cabeza se llena
    const hc: P = [540, 700], R = 250;
    line(g, [[540, 1010], [540, 1080]], 230, WHITE);
    const strain = t > 12.6 ? Math.sin(t * 30) * 4 * sm((t - 12.6) / 0.6) : 0;
    g.save(); g.fillStyle = "#0d0e11"; g.beginPath(); g.arc(hc[0], hc[1], R + strain, 0, 7); g.fill(); g.restore();
    // nivel de «ruido» que sube
    const lvl = 0.12 * sm((t - 9.0) / 0.5) + 0.25 * sm((t - 10.6) / 0.5) + 0.25 * sm((t - 12.0) / 0.5) + 0.2 * sm((t - 12.8) / 1.0);
    g.save(); g.beginPath(); g.arc(hc[0], hc[1], R + strain - 8, 0, 7); g.clip();
    const top = hc[1] + R - 2 * R * lvl; g.fillStyle = "#3a3d42"; g.beginPath(); g.moveTo(hc[0] - R, H);
    for (let x = -R; x <= R; x += 20) g.lineTo(hc[0] + x, top + Math.sin(x / 30 + t * 4) * 10); g.lineTo(hc[0] + R, H); g.closePath(); g.fill();
    // objetos que entran y se quedan dentro
    const items: [number, (x: number, y: number, k: number, r: number) => void, P, P][] = [
      [8.98, (x, y, k2, r) => envelope(g, x, y, k2, r), [1160, 300], [440, 640]],
      [10.5, (x, y, k2, r) => newspaper(g, x, y, k2, r), [-120, 420], [640, 600]],
      [11.86, (x, y, k2, r) => beachPhoto(g, x, y, k2, r), [1160, 1000], [520, 790]],
    ];
    g.restore();
    items.forEach(([at, draw, from, to], i) => { const q = sm((t - at) / 0.45); if (q <= 0) return;
      const bob = q >= 1 ? Math.sin(t * 3 + i) * 6 : 0;
      draw(lerp(from[0], to[0], q), lerp(from[1], to[1], q) + bob, lerp(1.4, 1.0, q), lerp(i % 2 ? -0.6 : 0.6, (i - 1) * 0.15, q)); });
    // al final, un enjambre de avisos
    for (let i = 0; i < 9; i++) { const a = (t - 12.6 - i * 0.1) / 0.2; const an = (i / 9) * Math.PI * 2 + t * 0.6; notif(g, hc[0] + Math.cos(an) * 170, hc[1] + Math.sin(an) * 140, a, String(1 + ((i * 7) % 9))); }
    g.save(); g.strokeStyle = WHITE; g.lineWidth = 16; g.beginPath(); g.arc(hc[0], hc[1], R + strain, 0, 7); g.stroke(); g.restore();
    const labs: [string, number, number, number][] = [["TRABAJO", 9.3, 190, 400], ["NOTICIAS", 10.8, 890, 400], ["VIDAS PERFECTAS", 12.1, 540, 330]];
    labs.forEach(([s, at, x, y]) => text(g, s, x, y, 40, WHITE, "center", 600, sm((t - at) / 0.3)));
  } else if (k === 4) {
    // 5: «tu cerebro aún está arrancando» — barra de carga en la cabeza medio dormida
    const hc: P = [540, 720], R = 250;
    line(g, [[540, 1010], [540, 1080]], 230, WHITE);
    g.save(); g.fillStyle = WHITE; g.beginPath(); g.arc(hc[0], hc[1], R, 0, 7); g.fill(); g.restore();
    brain(g, hc, R, 1);
    const pct = Math.round(lerp(3, 14, sm((t - 14.2) / 1.8)));
    g.save(); g.strokeStyle = WHITE; g.lineWidth = 6; rrect(g, 290, 330, 500, 56, 14); g.stroke(); g.fillStyle = WHITE; rrect(g, 298, 338, 484 * pct / 100, 40, 8); g.fill(); g.restore();
    text(g, "ARRANCANDO… " + pct + "%", 540, 270, 48, WHITE);
    g.save(); g.translate(850, 358); g.rotate(t * 6); for (let i = 0; i < 8; i++) { g.globalAlpha = (i + 1) / 8; g.fillStyle = WHITE; g.beginPath(); g.arc(Math.cos((i / 8) * 6.28) * 22, Math.sin((i / 8) * 6.28) * 22, 5, 0, 7); g.fill(); } g.restore();
    zzz(g, 760, 520, t, "#6c7076");
  } else if (k === 5) {
    // 6: «en vez de decidir tú en qué pensar, empiezas el día reaccionando» — marioneta del móvil
    ground(g);
    const bar: P = [540, 300];
    g.save(); g.fillStyle = "#141518"; g.strokeStyle = WHITE; g.lineWidth = 6; rrect(g, bar[0] - 190, bar[1] - 44, 380, 88, 20); g.fill(); g.stroke(); g.fillStyle = "rgba(242,242,240,0.75)"; rrect(g, bar[0] - 170, bar[1] - 30, 340, 60, 10); g.fill(); g.restore();
    const beats = [18.24, 18.76, 19.12, 19.6, 20.1, 20.5];
    const lastB = beats.filter((b) => t >= b).length, jerk = lastB ? Math.exp(-(t - beats[lastB - 1]) * 8) : 0, side = lastB % 2 ? 1 : -1;
    const hf: P = [640 + side * 40 * jerk, 760 - 160 * (lastB % 3 === 1 ? jerk : 0.2)], hb: P = [450 - side * 30 * jerk, 760 - 160 * (lastB % 3 === 2 ? jerk : 0.15)];
    const F = fig(g, { x: 540, gy: GY - 30 * jerk, hf, hb, legs: [[10 * side * jerk, 4], [-10 * side * jerk, 4]], headDrop: 10 * jerk * side });
    for (const [h, bx] of [[hf, 600], [hb, 480], [F.hc, 540]] as [P, number][]) line(g, [[bx, bar[1] + 44], [h[0], h[1] - (h === F.hc ? 54 : 0)]], 3, "#9a9ea4");
    beats.forEach((b, i) => notif(g, 200 + (i % 3) * 340 + (i > 2 ? 170 : 0), 520 + (i % 2) * 260, (t - b) / 0.2, String(i + 2)));
    if (t > 16.5) { text(g, "TÚ DECIDES", 540, 460, 52, WHITE, "center", 600, sm((t - 16.5) / 0.3) * (1 - sm((t - 18.2) / 0.3))); partial(g, [370, 470], [710, 450], ((t - 17.4) / 0.3) * (1 - sm((t - 18.2) / 0.3)), 10, RED); }
    if (t > 19.1) text(g, "REACCIONANDO", 540, 460, 56, RED, "center", 600, sm((t - 19.1) / 0.3));
  } else if (k === 6) {
    // 7: «prueba esto: los primeros 20 minutos sin pantalla» — el móvil boca abajo al cajón y arranca el temporizador
    room(g, "sun", 0.35, "7:00");
    const open = sm((t - 21.2) / 0.3) * (1 - sm((t - 22.3) / 0.3));
    g.save(); g.fillStyle = "#55595f"; rrect(g, 742 - open * 120, GY - 200, 186, 86, 8); g.fill(); g.fillStyle = "#9a9ea4"; rrect(g, 800 - open * 120, GY - 162, 70, 12, 6); g.fill(); g.restore();
    const into = sm((t - 21.6) / 0.6);
    const hand: P = [lerp(700, 740 - open * 120 + 60, into), lerp(760, GY - 180, into)];
    fig(g, { x: 560, gy: GY, hf: hand, hb: [480, 820] });
    if (into < 0.98) phoneH(g, hand[0], hand[1], lerp(-0.4, Math.PI / 2, into), 1 - into, "");
    const tk = sm((t - 22.8) / 0.3);
    if (tk > 0) { g.save(); g.globalAlpha = tk; g.fillStyle = "rgba(6,6,7,0.7)"; rrect(g, 290, 300, 500, 200, 26); g.fill(); g.restore();
      text(g, t < T0 ? "20:00" : timerTxt(t), 540, 402, 150 * (0.7 + 0.3 * tk), WHITE); text(g, "SIN PANTALLA", 540, 545, 40, GRAY, "center", 600, tk); }
  } else if (k === 7) {
    // 8: «abre la ventana y que te dé la luz»
    ground(g);
    const op = sm((t - 25.2) / 0.5), sun = sm((t - 24.3) / 2.2);
    g.save(); g.fillStyle = `rgba(242,230,176,${0.08 + 0.3 * op})`; rrect(g, 220, 420, 400, 460, 8); g.fill(); g.restore();
    g.save(); g.beginPath(); rrect(g, 220, 420, 400, 460, 8); g.clip(); g.fillStyle = "#f2e6b0"; g.beginPath(); g.arc(420, lerp(860, 600, sun), 70, 0, 7); g.fill(); g.restore();
    // hojas que se abren hacia fuera
    for (const side of [-1, 1]) { const w = 200 * Math.cos(op * 1.25), x0 = side < 0 ? 220 : 620 - w;
      g.save(); g.strokeStyle = "#9a9ea4"; g.lineWidth = 10; g.fillStyle = `rgba(13,14,17,${0.85 * (1 - op)})`; rrect(g, x0, 420, Math.max(6, w), 460, 6); g.fill(); g.stroke(); g.restore(); }
    g.save(); g.strokeStyle = "#6c7076"; g.lineWidth = 14; rrect(g, 210, 410, 420, 480, 10); g.stroke(); g.restore();
    // haz de luz hasta él
    const beam = sm((t - 26.2) / 0.5);
    if (beam > 0) { g.save(); g.globalAlpha = 0.3 * beam; g.fillStyle = "#f2e6b0"; g.beginPath(); g.moveTo(240, 430); g.lineTo(610, 440); g.lineTo(1000, GY); g.lineTo(640, GY); g.closePath(); g.fill(); g.restore(); }
    const walkIn = sm((t - 24.1) / 0.9);
    const x = lerp(1000, 800, walkIn);
    fig(g, { x, gy: GY, dir: -1, ...(walkIn < 1 ? walk(t, 16) : beam > 0.3 ? { arms: [[-60, -110], [60, 110]], headDrop: -14, lean: -6 } : { hf: [640, 520] as P }) });
    hud(g, t);
  } else if (k === 8) {
    // 9: «bebe agua, muévete un poco»
    ground(g);
    desk(g, 120, 300, GY - 300);
    const drink = t >= 27.45 && t < 28.25, sq = t >= 28.25;
    const lvl = 1 - sm((t - 27.6) / 0.55);
    if (!sq) {
      const lift = sm((t - 27.45) / 0.2) * (1 - sm((t - 28.05) / 0.2));
      const F0x = 520, mouth: P = [F0x - 40, 600];
      const hand: P = [lerp(380, mouth[0], lift), lerp(GY - 340, mouth[1] + 20, lift)];
      fig(g, { x: F0x, gy: GY, dir: -1, hf: hand, headDrop: -18 * lift, lean: -6 * lift });
      glassW(g, hand[0], hand[1] - 10, lvl, lift * 1.2);
    } else {
      glassW(g, 380, GY - 340, 0);
      const c = (t - 28.3) / 0.55, kq = Math.sin(Math.min(1, c % 1) * Math.PI) * (c < 2 ? 1 : 0);
      fig(g, squat(kq, 620));
    }
    hud(g, t);
  } else if (k === 9) {
    // 10: «y piensa una sola cosa: ¿qué es lo importante hoy?» — una nota con una estrella en la pared
    ground(g);
    g.save(); g.fillStyle = "#16171a"; g.fillRect(560, 400, 420, 520); g.restore();
    const write = t > 31.6, stuck = t > 32.6;
    if (!write) { fig(g, { x: 400, gy: GY, hf: "chin", lean: 2, headDrop: 6 }); bubble(g, 590, 420, 120, 100, [450, 530], (t - 29.6) / 0.3); if (t > 30.0) { text(g, "1", 575, 420, 110, WHITE, "center", 600, sm((t - 30.0) / 0.2)); } if (t > 30.3) star(g, 645, 380, 26 * sm((t - 30.3) / 0.2), "#e8d9a0"); }
    else {
      const sl = sm((t - 32.5) / 0.25);
      fig(g, { x: 470, gy: GY, hf: [lerp(560, 690, sl), lerp(760, 620, sl)], hb: [420, 820] });
      const nx = lerp(600, 770, sl), ny = lerp(780, 640, sl);
      postit(g, nx, ny, lerp(0.9, 1.6, sl), lerp(0.1, -0.06, sl));
      const n = Math.round(13 * cl((t - 31.7) / 0.7));
      text(g, "LO IMPORTANTE".slice(0, n), nx, ny - 40 * lerp(0.9, 1.6, sl), 22 * lerp(0.9, 1.6, sl), DARK);
      text(g, "HOY", nx, ny - 10 * lerp(0.9, 1.6, sl), 22 * lerp(0.9, 1.6, sl), DARK, "center", 600, n >= 13 ? 1 : 0);
      if (t > 32.3) star(g, nx, ny + 40 * lerp(0.9, 1.6, sl), 26 * lerp(0.9, 1.6, sl) * sm((t - 32.3) / 0.2), RED);
      if (stuck) for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, q = sm((t - 32.6) / 0.4); line(g, [[770 + Math.cos(a) * 140 * (1 + q * 0.3), 640 + Math.sin(a) * 140 * (1 + q * 0.3)], [770 + Math.cos(a) * 160 * (1 + q * 0.4), 640 + Math.sin(a) * 160 * (1 + q * 0.4)]], 6 * (1 - q), WHITE); }
    }
    hud(g, t);
  } else if (k === 10) {
    // 11: «el móvil puede esperar 20 minutos» — el cajón tiembla, el contador de avisos sube… y el temporizador llega a 0:00
    ground(g);
    const shake = (t < T1 ? 1 : 0) * Math.sin(t * 70) * lerp(2, 9, cl((t - 33.8) / 1.3));
    g.save(); g.translate(shake, 0); g.fillStyle = "#3a3d42"; rrect(g, 300, 640, 480, 510, 16); g.fill(); g.fillStyle = "#55595f"; rrect(g, 330, 680, 420, 170, 10); g.fill(); g.fillStyle = "#9a9ea4"; rrect(g, 480, 750, 120, 20, 10); g.fill(); g.restore();
    if (t < T1) for (const d of [-1, 1]) { line(g, [[540 + d * 280, 700], [540 + d * 320, 680]], 6, WHITE); line(g, [[540 + d * 280, 770], [540 + d * 330, 770]], 6, WHITE); }
    const n = Math.min(47, Math.floor((t - 33.76) * 22) + 12);
    notif(g, 760, 650, 1, String(n));
    text(g, "EL MÓVIL", 540, 960, 52, WHITE); text(g, "PUEDE ESPERAR", 540, 1030, 44, GRAY);
    const done = t >= T1, dk = sm((t - T1) / 0.3);
    g.save(); g.fillStyle = "rgba(6,6,7,0.7)"; rrect(g, 290, 300, 500, 200, 26); g.fill(); g.restore();
    text(g, timerTxt(t), 540, 402, done ? 150 + 20 * Math.sin(dk * Math.PI) : 150, WHITE);
    if (done) { text(g, "✓ HECHO", 540, 545, 44, WHITE, "center", 600, dk); }
  } else {
    // 12: «tu mañana, no» — el reloj de arena se da la vuelta, ahora es tuyo; sale por la puerta hacia la luz
    ground(g);
    const flip = sm((t - 36.25) / 0.5);
    text(g, "TU MAÑANA", 300, 290, 52, WHITE);
    hourglass(g, 300, 560, lerp(0.02, 1, flip), lerp(Math.PI, Math.PI * 2, flip), 0.9);
    const door = sm((t - 36.9) / 0.4);
    g.save(); g.fillStyle = `rgba(242,230,176,${0.85 * door})`; rrect(g, 700, 560, 220, 590, 6); g.fill(); g.restore();
    if (door > 0) { g.save(); g.globalAlpha = 0.25 * door; g.fillStyle = "#f2e6b0"; g.beginPath(); g.moveTo(700, GY); g.lineTo(920, GY); g.lineTo(760, GY + 40); g.lineTo(380, GY + 40); g.closePath(); g.fill(); g.restore(); }
    g.save(); g.fillStyle = "#4a4d53"; g.beginPath(); g.moveTo(700, 560); g.lineTo(700 + 220 * (1 - door * 0.8), 560 + 40 * door); g.lineTo(700 + 220 * (1 - door * 0.8), GY + 20 * door); g.lineTo(700, GY); g.closePath(); g.fill(); g.restore();
    g.save(); g.strokeStyle = "#6c7076"; g.lineWidth = 12; rrect(g, 690, 550, 240, 610, 6); g.stroke(); g.restore();
    const go = sm((t - 37.1) / 1.4), x = lerp(520, 810, go);
    fig(g, { x, gy: GY, alpha: 1 - sm((t - 38.2) / 0.4), ...(go > 0 && go < 1 ? walk(t, 18) : { arms: [[8, 4], [-8, -4]] }) });
  }
  g.restore();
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
      const fo = cl((f / FPS - 38.1) / 0.6); if (fo > 0) { g.fillStyle = `rgba(0,0,0,${fo})`; g.fillRect(0, 0, W, H); }
      continueRender(h);
    });
  }, [f]);
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};

const fs = (s: number) => Math.round(s * FPS);
const ShotStage: React.FC<{ from: number }> = ({ from }) => { const f = useCurrentFrame(); return <Stage f={from + f} />; };

export const DespertarMovil: React.FC = () => {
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
      {!props().noaudio && <Audio src={staticFile("despertar_movil/mix.wav")} />}
    </AbsoluteFill>
  );
};
