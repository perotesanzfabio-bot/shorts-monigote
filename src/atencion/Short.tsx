// «Recupera tu atención» (cuatro hábitos) — estilo B3 · TV retro, vertical 9:16, con transiciones.
// Mismo pictograma y acabado que b3talento; cada plano lleva una acción local atada a la frase que suena.
import React, { useEffect, useRef } from "react";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { Fx, FxDefs, FxKind } from "../fx/Transitions";
import CAPS from "./captions.json";

export const ATENCION_FRAMES = 1266; // 42,2 s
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

// ---------------- piezas de «recupera tu atención» ----------------
const bigNum = (g: CanvasRenderingContext2D, n: string, a: number) => { if (a <= 0) return; const s = 0.7 + 0.3 * sm(a * 1.5); g.save(); g.globalAlpha = cl(a * 2); g.translate(540, 250); g.scale(s, s); text(g, n, 0, 0, 170, WHITE); g.restore(); };
const phoneIcon = (g: CanvasRenderingContext2D, x: number, y: number, k = 1, glow = 0) => {
  g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = "#141518"; g.strokeStyle = WHITE; g.lineWidth = 6; rrect(g, -26, -44, 52, 88, 10); g.fill(); g.stroke();
  if (glow > 0) { g.fillStyle = `rgba(242,242,240,${0.7 * glow})`; rrect(g, -18, -34, 36, 66, 4); g.fill(); g.fillStyle = RED; g.beginPath(); g.arc(22, -42, 11, 0, 7); g.fill(); }
  g.restore();
};
const headphones = (g: CanvasRenderingContext2D, x: number, y: number, k = 1, a = 1) => {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.scale(k, k); g.strokeStyle = WHITE; g.lineWidth = 10; g.lineCap = "round";
  g.beginPath(); g.arc(0, 0, 48, Math.PI, 0); g.stroke(); g.fillStyle = WHITE; rrect(g, -62, -6, 26, 46, 10); g.fill(); rrect(g, 36, -6, 26, 46, 10); g.fill(); g.restore();
};
const bulb = (g: CanvasRenderingContext2D, x: number, y: number, a: number, k = 1) => {
  if (a <= 0) return; const s = k * (0.6 + 0.4 * sm(a * 1.5));
  g.save(); g.globalAlpha = cl(a * 2); g.translate(x, y); g.scale(s, s);
  g.fillStyle = "#f2e6b0"; g.beginPath(); g.arc(0, 0, 36, 0, 7); g.fill(); g.fillStyle = "#9a9ea4"; rrect(g, -16, 30, 32, 24, 6); g.fill();
  for (let i = 0; i < 6; i++) { const an = -Math.PI / 2 + (i - 2.5) * 0.45; line(g, [[Math.cos(an) * 52, Math.sin(an) * 52], [Math.cos(an) * 72, Math.sin(an) * 72]], 6, "#f2e6b0"); }
  g.restore();
};
const strike = (g: CanvasRenderingContext2D, x: number, y: number, r: number, k: number) => { if (k <= 0) return; g.save(); g.strokeStyle = RED; g.lineWidth = 10; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2 * cl(k * 1.5)); g.stroke(); g.restore(); partial(g, [x - r * 0.7, y - r * 0.7], [x + r * 0.7, y + r * 0.7], (k - 0.5) * 2, 10, RED); };
const bell = (g: CanvasRenderingContext2D, x: number, y: number, a: number) => {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(Math.sin(x + y + performance.now() * 0) * 0.2);
  g.fillStyle = "#c9cbcd"; g.beginPath(); g.moveTo(-26, 18); g.quadraticCurveTo(-24, -30, 0, -32); g.quadraticCurveTo(24, -30, 26, 18); g.closePath(); g.fill(); rrect(g, -32, 14, 64, 10, 4); g.fill();
  g.fillStyle = RED; g.beginPath(); g.arc(22, -26, 13, 0, 7); g.fill(); g.restore();
};
const sofa = (g: CanvasRenderingContext2D) => {
  g.save(); g.fillStyle = "#4a4d53"; rrect(g, 130, GY - 245, 340, 80, 20); g.fill(); rrect(g, 130, GY - 430, 60, 360, 24); g.fill(); rrect(g, 420, GY - 300, 60, 135, 20); g.fill(); g.restore();
  line(g, [[160, GY - 165], [160, GY]], 12, "#4a4d53"); line(g, [[440, GY - 165], [440, GY]], 12, "#4a4d53");
};
// calle: farolas y árboles que pasan
const street = (g: CanvasRenderingContext2D, t: number) => {
  ground(g, 0, 1080);
  for (let i = 0; i < 6; i++) { const x = ((i * 380 - t * 240) % 2280 + 2280) % 2280 - 300;
    if (i % 2) { line(g, [[x, GY], [x, GY - 520]], 10, "#55595f"); line(g, [[x, GY - 520], [x + 60, GY - 520]], 10, "#55595f"); g.save(); g.fillStyle = "#c9cbcd"; g.beginPath(); g.arc(x + 60, GY - 500, 14, 0, 7); g.fill(); g.restore(); }
    else { line(g, [[x, GY], [x, GY - 260]], 18, "#3a3d42"); g.save(); g.fillStyle = "#2c2e33"; g.beginPath(); g.arc(x, GY - 330, 110, 0, 7); g.fill(); g.restore(); } }
};

// ---------------- planos (tiempos de la voz) ----------------
const SH = [0, 7.7, 14.84, 20.6, 28.8, 37.0, 42.2];
const CUTS: FxKind[] = ["glitch", "whip", "whip", "whip", "flash"];

const scene = (g: CanvasRenderingContext2D, t: number) => {
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const k = SH.findIndex((s, i) => t >= s && t < (SH[i + 1] ?? 99));

  if (k <= 0) {
    // gancho: viendo una peli, el móvil le tira de la cabeza; la barra de ATENCIÓN se rompe… y se recompone
    ground(g);
    // tele
    line(g, [[860, GY], [860, 780]], 12, "#55595f"); g.save(); g.fillStyle = "#141518"; g.strokeStyle = "#9a9ea4"; g.lineWidth = 10; rrect(g, 700, 560, 330, 220, 14); g.fill(); g.stroke();
    g.fillStyle = `rgba(200,210,230,${0.25 + 0.1 * Math.sin(t * 7)})`; rrect(g, 715, 575, 300, 190, 8); g.fill(); g.restore();
    sofa(g);
    const look = (t > 1.3 && t < 2.5) || (t > 3.0 && t < 3.8) || (t > 4.3 && t < 4.9);
    const buzz = (t > 1.0 && t < 1.4) || (t > 2.8 && t < 3.1) || (t > 4.1 && t < 4.4);
    fig(g, { x: 300, gy: GY, sit: true, lean: look ? 14 : 2, headDrop: look ? 30 : 0, hf: [430, GY - 330], hb: "knee" });
    phoneIcon(g, 440 + (buzz ? Math.sin(t * 80) * 5 : 0), GY - 350, 0.75, look || buzz ? 1 : 0);
    if (buzz) for (const d of [-1, 1]) line(g, [[440 + d * 40, GY - 390], [440 + d * 52, GY - 410]], 5, WHITE);
    // barra de atención
    const lvl = t < 4.5 ? 1 - 0.22 * ((t > 1.3 ? 1 : 0) + (t > 3.0 ? 1 : 0) + (t > 4.3 ? 1 : 0)) : 0.34;
    text(g, "ATENCIÓN", 540, 300, 44, WHITE);
    const brk = sm((t - 4.5) / 0.3) * (1 - sm((t - 5.6) / 0.9));
    for (let i = 0; i < 5; i++) {
      const x0 = 240 + i * 120, dx = (i - 2) * 40 * brk, dy = (rnd(i) * 80 + 30) * brk, rot = (rnd(i + 3) - 0.5) * 0.8 * brk;
      const fillL = t < 5.6 ? lvl : lerp(0.34, 1, sm((t - 5.8) / 0.9));
      g.save(); g.translate(x0 + 60 + dx, 380 + dy); g.rotate(rot);
      g.strokeStyle = WHITE; g.lineWidth = 5; g.strokeRect(-60, -24, 120, 48);
      const f = cl((fillL * 600 - i * 120) / 120); if (f > 0) { g.fillStyle = fillL < 0.5 ? RED : WHITE; g.fillRect(-56, -20, 112 * f, 40); }
      g.restore();
    }
  } else if (k === 1) {
    // 1: una hora al día sin nada — móvil y auriculares al cajón, reloj de una hora
    ground(g); bigNum(g, "1", (t - 7.7) / 0.3);
    // cajonera
    g.save(); g.fillStyle = "#4a4d53"; rrect(g, 700, GY - 320, 260, 320, 12); g.fill(); g.restore();
    const open = sm((t - 10.3) / 0.3) * (1 - sm((t - 12.6) / 0.3));
    g.save(); g.fillStyle = "#6c7076"; rrect(g, 690 - open * 170, GY - 300, 280, 110, 10); g.fill(); g.fillStyle = "#c9cbcd"; rrect(g, 770 - open * 170, GY - 255, 120, 18, 8); g.fill(); g.restore();
    // reloj de una hora
    const ck = sm((t - 8.9) / 0.3), sweep = cl((t - 9.2) / 4.4);
    if (ck > 0) { g.save(); g.globalAlpha = ck; g.fillStyle = "#3a3d42"; g.beginPath(); g.arc(800, 560, 110, 0, 7); g.fill();
      g.fillStyle = WHITE; g.beginPath(); g.moveTo(800, 560); g.arc(800, 560, 110, -Math.PI / 2, -Math.PI / 2 + sweep * Math.PI * 2); g.closePath(); g.fill(); g.restore();
      text(g, "1 H", 800, 720, 44, WHITE, "center", 600, ck); }
    const calm = sm((t - 13.2) / 0.5);
    spot(g, 330, 420, 330, GY, 80, 330, calm);
    fig(g, { x: 330, gy: GY, ...(t < 10.6 ? { hf: [440, GY - 360] as P } : t < 12.0 ? { hf: [440, GY - 400] as P } : { arms: [[8, 4], [-8, -4]] }) });
    // el móvil y los auriculares vuelan al cajón
    const f1 = cl((t - 10.7) / 0.45), f2 = cl((t - 12.0) / 0.45);
    if (f1 < 1) phoneIcon(g, lerp(440, 690 - open * 100, f1), lerp(GY - 380, GY - 260, f1) - Math.sin(f1 * Math.PI) * 120, 0.7, 1);
    if (t < 12.0) headphones(g, 440, GY - 410, 0.6, t > 11.0 ? 1 : 0); else if (f2 < 1) headphones(g, lerp(440, 690 - open * 100, f2), lerp(GY - 410, GY - 260, f2) - Math.sin(f2 * Math.PI) * 120, 0.6);
    if (t > 11.0) text(g, "0 MÓVIL", 540, 400, 40, GRAY, "center", 600, sm((t - 11.0) / 0.3));
    if (t > 12.2) text(g, "0 MÚSICA", 540, 455, 40, GRAY, "center", 600, sm((t - 12.2) / 0.3));
  } else if (k === 2) {
    // 2: camina sin auriculares — las ideas llegan en silencio
    street(g, t); bigNum(g, "2", (t - 14.84) / 0.3);
    fig(g, { x: 540, gy: GY, ...walk(t, 18) });
    const hk = sm((t - 15.9) / 0.3);
    headphones(g, 260, 480, 0.8, hk); strike(g, 260, 490, 80, (t - 16.4) / 0.4);
    const B: [number, number, number][] = [[470, 560, 18.0], [610, 500, 18.4], [540, 440, 19.35]];
    B.forEach(([x, y, at]) => bulb(g, x, y - 20 * Math.sin(t * 3 + x), (t - at) / 0.3, 0.9));
    if (t > 19.4) text(g, "SILENCIO", 820, 470, 44, WHITE, "center", 600, sm((t - 19.4) / 0.3));
  } else if (k === 3) {
    // 3: abúrrete sin propósito — al principio molesta, luego el cerebro deja de pedir estímulos
    ground(g); bigNum(g, "3", (t - 20.6) / 0.3);
    g.save(); g.fillStyle = "#0d0e11"; rrect(g, 700, 430, 250, 300, 10); g.fill(); g.strokeStyle = "#6c7076"; g.lineWidth = 8; rrect(g, 700, 430, 250, 300, 10); g.stroke(); g.restore();
    line(g, [[825, 430], [825, 730]], 6, "#6c7076"); const cx = 760 + ((t * 20) % 200); g.save(); g.fillStyle = "#3a3d42"; g.beginPath(); g.arc(cx, 520, 26, 0, 7); g.arc(cx + 30, 510, 30, 0, 7); g.fill(); g.restore();
    chair(g, 360);
    fig(g, { x: 360, gy: GY, sit: true, lean: 10, headDrop: 6, hf: "chin", hb: "knee" });
    const N: P[] = [[160, 520], [520, 470], [600, 640], [180, 760], [560, 820], [120, 640]];
    N.forEach((p, i) => { const on = sm((t - 23.6 - i * 0.09) / 0.2), off = sm((t - 25.6 - i * 0.32) / 0.3), j = Math.sin(t * 40 + i) * 4 * (1 - off);
      bell(g, p[0] + j, p[1], on * (1 - off)); });
    if (t > 23.7 && t < 25.5) text(g, "MOLESTA", 360, 400, 44, RED, "center", 600, sm((t - 23.7) / 0.2));
    if (t > 27.2) text(g, "CALMA", 360, 400, 44, WHITE, "center", 600, sm((t - 27.2) / 0.3));
  } else if (k === 4) {
    // 4: una pregunta al día — escribe «?», sale a caminar y la cabeza trabaja sola
    if (t < 31.9) {
      ground(g); bigNum(g, "4", (t - 28.8) / 0.3);
      desk(g, 470, 420, GY - 300); chair(g, 300);
      fig(g, { x: 300, gy: GY, sit: true, lean: 14, headDrop: 12, hf: [560 + (t > 29.9 && t < 30.8 ? Math.sin(t * 22) * 12 : 0), GY - 312], hb: [520, GY - 310] });
      const pk = sm((t - 29.9) / 0.3); if (pk > 0) { g.save(); g.globalAlpha = pk; g.fillStyle = "#e9e9e6"; rrect(g, 360, 345, 360, 240, 14); g.fill(); g.restore(); text(g, "?", 540, 470, 170 * sm((t - 30.1) / 0.3) + 1, DARK); }
    } else {
      street(g, t); bigNum(g, "4", 1);
      const F = fig(g, { x: 540, gy: GY, ...walk(t, 18) });
      const bx = 540, by = 460;
      bubble(g, bx, by, 170, 120, [F.hc[0], F.hc[1] - 60], (t - 32.2) / 0.3);
      const toBulb = sm((t - 35.9) / 0.3);
      if (t > 32.3) text(g, "?", bx, by + 4, 120, WHITE, "center", 600, sm((t - 32.3) / 0.2) * (1 - toBulb));
      if (t > 33.3 && t < 36.0) text(g, "PROBLEMA", 850, 470, 40, GRAY, "center", 600, sm((t - 33.3) / 0.3));
      if (t > 34.5 && toBulb < 1) for (const [gx, gy, r, d] of [[bx - 90, by + 40, 34, 1], [bx + 95, by + 30, 28, -1]] as [number, number, number, number][]) {
        g.save(); g.translate(gx, gy); g.rotate(d * t * 3); g.strokeStyle = GRAY; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; line(g, [[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a) * (r + 12), Math.sin(a) * (r + 12)]], 8, GRAY); } g.restore(); }
      bulb(g, bx, by, toBulb, 1.3);
    }
  } else {
    // final: no necesitas más fuerza de voluntad — necesitas menos ruido
    ground(g);
    const quiet = sm((t - 39.3) / 1.0);
    for (let i = 0; i < 5; i++) { const r = 200 + i * 70 + ((t * 60) % 70); g.save(); g.globalAlpha = (1 - quiet) * 0.6 * (1 - i / 5); g.strokeStyle = GRAY; g.lineWidth = 5; g.beginPath();
      for (let a = 0; a <= 64; a++) { const an = (a / 64) * Math.PI * 2, rr = r + Math.sin(an * 12 + t * 9 + i) * 14; const x = 540 + Math.cos(an) * rr, y = 760 + Math.sin(an) * rr * 0.9; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.restore(); }
    if (quiet > 0) { g.save(); g.globalAlpha = 0.5 * quiet; g.strokeStyle = WHITE; g.lineWidth = 4; g.beginPath(); g.ellipse(540, 760, 260, 330, 0, 0, 7); g.stroke(); g.restore(); }
    fig(g, { x: 540, gy: GY, arms: t > 40.0 ? [[30, 20], [-30, -20]] : [[8, 4], [-8, -4]] });
    // pesa de la fuerza de voluntad, tachada
    const wk = sm((t - 37.1) / 0.3) * (1 - sm((t - 39.2) / 0.4));
    if (wk > 0) { g.save(); g.globalAlpha = wk; line(g, [[720, 420], [900, 420]], 14, "#c9cbcd"); g.fillStyle = "#c9cbcd"; rrect(g, 700, 370, 34, 100, 8); g.fill(); rrect(g, 886, 370, 34, 100, 8); g.fill(); g.restore();
      text(g, "+ VOLUNTAD", 810, 300, 40, GRAY, "center", 600, wk); strike(g, 810, 420, 120, ((t - 37.9) / 0.4) * wk); }
    if (t > 39.9) text(g, "MENOS RUIDO", 540, 300, 64, WHITE, "center", 600, sm((t - 39.9) / 0.4));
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
      const fo = cl((f / FPS - 41.5) / 0.7); if (fo > 0) { g.fillStyle = `rgba(0,0,0,${fo})`; g.fillRect(0, 0, W, H); }
      continueRender(h);
    });
  }, [f]);
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />;
};

const fs = (s: number) => Math.round(s * FPS);
const ShotStage: React.FC<{ from: number }> = ({ from }) => { const f = useCurrentFrame(); return <Stage f={from + f} />; };

export const Atencion: React.FC = () => {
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
      {!props().noaudio && <Audio src={staticFile("atencion/mix.wav")} />}
    </AbsoluteFill>
  );
};
