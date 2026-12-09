// «Falta de experiencia no es falta de capacidad» — estilo B3 · TV retro (skill directing-stickman-videos), vertical 9:16.
// Renderizador propio del proyecto (Canvas 2D): campo oscuro, pictogramas blancos/grises redondeados con cabeza en blanco,
// acciones locales con antes → proceso → después en cada frase, rótulos en mayúsculas y acabado de TV contenido
// (bloom, líneas de escaneo, viñeta e interferencias breves solo en los cambios de idea).
import React, { useEffect, useRef } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import CAPS from "./captions.json";

export const B3TALENTO_FRAMES = 1359; // 45,3 s
const FPS = 30, W = 1080, H = 1920;
const BG = "#060607", WHITE = "#f2f2f0", GRAY = "#8d9197", DARK = "#3a3d42", RED = "#e3262b";
const GY = 1150; // línea de suelo
const props = () => getInputProps() as { noaudio?: boolean; nocap?: boolean; notv?: boolean };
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

// ---------------- escenas (tiempos de la voz) ----------------
const T = [0, 3.3, 5.3, 7.4, 10.54, 17.2, 18.62, 21.42, 23.16, 26.82, 30.76, 33.28, 35.84, 37.82, 44.3];
const SIGNAL = [3.3, 10.54, 17.2, 26.82, 33.28, 37.82]; // interferencias breves en cambios de idea

const scene = (g: CanvasRenderingContext2D, t: number) => {
  g.fillStyle = BG; g.fillRect(0, 0, W, H);

  if (t < T[2]) {
    // 1–2: desplomado en la mesa con «NO SIRVO»; con «escucha esto» levanta la cabeza
    ground(g); desk(g, 520, 380, GY - 300); chair(g, 330);
    const up = sm((t - 3.45) / 0.5);
    if (up < 0.5) fig(g, { x: 330, gy: GY, sit: true, lean: lerp(38, 4, up), headDrop: lerp(25, 0, up), arms: [[115, 95], [110, 92]] });
    else fig(g, { x: 330, gy: GY, sit: true, lean: lerp(20, 4, up), headDrop: 0, hf: "knee", hb: "knee", bf: -1, bb: -1 });
    ball(g, 700, GY - 326); ball(g, 790, GY - 324, 22); sheet(g, 860, GY - 330, 70, 40, 0.1);
    const lk = (t - 0.9) / 1.1, lout = 1 - sm((t - 3.4) / 0.4);
    label(g, "NO SIRVO PARA ESTO", 540, 560, lk * lout, 46, WHITE);
    if (t > 1.6 && t < 3.6) line(g, [[388, 640], [340, 700]], 5, GRAY);
  } else if (t < T[4]) {
    // 3–4: comparación — tú con 1 intento / la otra persona con años de intentos
    const u = t - T[2];
    line(g, [[540, 380], [540, GY + 20]], 3, "#33363b"); ground(g);
    text(g, "TÚ", 270, 420, 44, WHITE); text(g, "OTRA PERSONA", 810, 420, 44, GRAY, "center", 600, sm((t - T[3]) / 0.4));
    fig(g, { x: 230, gy: GY, s: 0.85, arms: [[60, 70], [-10, -6]] });
    const sl = sm(u / 0.5); sheet(g, lerp(150, 370, sl), lerp(GY - 140, GY - 300, sl), 90, 120, lerp(-0.6, -0.1, sl));
    counter(g, "INTENTOS: 1", 270, 500, sm(u / 0.4));
    if (t > T[3]) {
      const v = t - T[3];
      fig(g, { x: 700, gy: GY, s: 0.85, col: GRAY, arms: [[40, 50], [-12, -6]] });
      const n = Math.min(18, Math.floor(v / 0.13));
      for (let i = 0; i < n; i++) sheet(g, 880 + (rnd(i) - 0.5) * 10, GY - 30 - i * 30, 110, 26, (rnd(i + 9) - 0.5) * 0.12);
      counter(g, "INTENTOS: " + fmt(Math.min(3650, (v / 2.3) * 3650)), 810, 500, sm(v / 0.4));
      // conector de comparación entre los dos contadores
      partial(g, [370, 540], [700, 540], (v - 1.4) / 0.6, 4, GRAY); if (v > 2.0) text(g, "≠", 540, 540, 70, RED);
    }
  } else if (t < T[5]) {
    // 5: línea de tiempo — la otra persona va muy por delante porque lleva más tiempo
    const u = t - T[4];
    const y = 860, x0 = 120, x1 = 960;
    partial(g, [x0, y], [x1, y], u / 1.2, 6, "#6f737a");
    for (let i = 0; i <= 6; i++) { const x = lerp(x0, x1, i / 6), k = sm((u - 0.2 - i * 0.12) / 0.3); if (k > 0) { line(g, [[x, y - 18], [x, y + 18]], 5, GRAY); text(g, i === 0 ? "AÑO 0" : "AÑO " + i, x, y + 60, 28, GRAY, "center", 600, k); } }
    const go = sm((u - 1.3) / 2.6);
    const lead = lerp(x0 + 150, x1 - 60, go), ph = u * 9;
    fig(g, { x: lead, gy: y - 22, s: 0.55, col: GRAY, legs: [[20 * Math.sin(ph), 0], [-20 * Math.sin(ph), 0]], arms: [[-18 * Math.sin(ph), -10], [18 * Math.sin(ph), 10]] });
    fig(g, { x: x0 + 20, gy: y - 22, s: 0.55, arms: [[6, 4], [-6, -4]] });
    text(g, "TÚ", x0 + 20, y - 390, 36, WHITE, "center", 600, sm((u - 0.8) / 0.4));
    text(g, "ELLA", lead, y - 390, 36, GRAY, "center", 600, sm((u - 1.3) / 0.4));
    // distancia = tiempo
    if (u > 3.9) { const k = sm((u - 3.9) / 0.6); partial(g, [x0 + 60, y - 380], [lead - 40, y - 380], k, 4, WHITE); text(g, "TIEMPO", (x0 + lead) / 2, y - 430, 52, WHITE, "center", 600, sm((u - 4.3) / 0.4)); }
    counter(g, "DÍA " + fmt(1) + "   vs   DÍA " + fmt(Math.max(1, go * 2190)), 540, 1060, sm((u - 1.3) / 0.4));
  } else if (t < T[7]) {
    // 6–7: escenario con foco (confianza) → se apaga y detrás aparece la misma persona dudando
    const u = t - T[5], off = sm((t - T[6]) / 0.35);
    ground(g);
    g.save(); g.fillStyle = "#2a2c30"; rrect(g, 300, GY - 40, 480, 40, 8); g.fill(); g.restore();
    const on = sm(u / 0.25) * (1 - off);
    if (on > 0) { g.save(); g.globalAlpha = 0.22 * on; g.fillStyle = WHITE; g.beginPath(); g.moveTo(500, 330); g.lineTo(580, 330); g.lineTo(760, GY - 40); g.lineTo(320, GY - 40); g.closePath(); g.fill(); g.restore(); }
    line(g, [[470, 320], [610, 320]], 10, "#9a9ea4");
    fig(g, { x: 540, gy: GY - 40, s: 0.95, col: on > 0.2 ? WHITE : GRAY, arms: [[128, 150], [-128, -150]], alpha: 1 - off });
    if (off > 0) {
      // telón que se abre y descubre la duda
      const cx = lerp(540, 900, off);
      g.save(); g.globalAlpha = off; stool(g, 450, 0.85); g.restore();
      fig(g, { x: 450, gy: GY, s: 0.85, sit: true, lean: 30, headDrop: 8, hf: "brow", hb: "knee", bf: 1, bb: 1, col: GRAY, alpha: off });
      g.save(); g.fillStyle = "#24262a"; g.fillRect(cx, 300, 1080 - cx, GY - 300); g.strokeStyle = "#4a4d52"; g.lineWidth = 4; for (let x = cx + 30; x < 1080; x += 60) { g.beginPath(); g.moveTo(x, 300); g.lineTo(x, GY); g.stroke(); } g.restore();
      for (let i = 0; i < 3; i++) { const k = sm((t - T[6] - 0.6 - i * 0.35) / 0.25); text(g, "?", 560 + i * 70, 560 - (i % 2) * 50, 90, GRAY, "center", 600, k); }
    }
  } else if (t < T[9]) {
    // 8–9: el trofeo en la estantería; la cámara baja y descubre la montaña de errores tachados
    const u = t - T[7], pan = sm((t - T[8] - 0.1) / 0.9) * 1300;
    g.save(); g.translate(0, -pan);
    line(g, [[260, 760], [820, 760]], 12, "#9a9ea4");
    // trofeo
    g.save(); g.strokeStyle = WHITE; g.lineWidth = 9; g.lineJoin = "round"; g.beginPath(); g.moveTo(480, 560); g.lineTo(600, 560); g.lineTo(588, 650); g.quadraticCurveTo(540, 690, 492, 650); g.closePath(); g.stroke();
    g.beginPath(); g.arc(470, 600, 26, Math.PI * 0.5, Math.PI * 1.5); g.stroke(); g.beginPath(); g.arc(610, 600, 26, -Math.PI * 0.5, Math.PI * 0.5); g.stroke();
    line(g, [[540, 690], [540, 720]], 9); line(g, [[500, 740], [580, 740]], 12); g.restore();
    const gl = sm(u / 0.4) * (1 - sm((u - 1.4) / 0.4));
    if (gl > 0) for (let i = 0; i < 4; i++) { const a = rad(i * 90 + u * 40); line(g, [[540 + Math.cos(a) * 110, 620 + Math.sin(a) * 110], [540 + Math.cos(a) * 140, 620 + Math.sin(a) * 140]], 5, WHITE); }
    text(g, "RESULTADOS", 540, 470, 46, WHITE, "center", 600, sm(u / 0.4));
    // debajo: pila de intentos fallidos
    for (let i = 0; i < 22; i++) {
      const col = i % 5, row = Math.floor(i / 5), x = 300 + col * 120 + (row % 2) * 50, y = 2400 - row * 90;
      const k = (t - T[8] - 0.6 - i * 0.11) / 0.25;
      sheet(g, x, y, 100, 74, (rnd(i) - 0.5) * 0.5, k);
    }
    text(g, "ERRORES", 540, 1980, 46, RED, "center", 600, sm((t - T[8] - 1.0) / 0.4));
    g.restore();
  } else if (t < T[11]) {
    // 10–11: tú dudando del talento / ella sigue practicando (contador avanza)
    const u = t - T[9], split = sm((t - T[10]) / 0.4);
    ground(g);
    const yx = lerp(540, 270, split);
    chair(g, yx);
    fig(g, { x: yx, gy: GY, sit: true, lean: 24, headDrop: 10, hf: "chin", hb: "knee", bf: 1, bb: 1 });
    // burbuja de pensamiento con medidor de talento
    const bk = sm((u - 0.3) / 0.4) * (1 - split * 0.4);
    if (bk > 0) {
      const bx = yx + 40, by = 400;
      g.save(); g.globalAlpha = bk; g.strokeStyle = WHITE; g.lineWidth = 5; g.beginPath(); g.ellipse(bx, by, 190, 120, 0, 0, 7); g.stroke();
      g.beginPath(); g.arc(yx + 70, 540, 14, 0, 7); g.stroke(); g.beginPath(); g.arc(yx + 100, 568, 9, 0, 7); g.stroke(); g.restore();
      text(g, "¿TALENTO?", bx, by - 50, 40, WHITE, "center", 600, bk);
      g.save(); g.globalAlpha = bk; g.strokeStyle = GRAY; g.lineWidth = 8; g.beginPath(); g.arc(bx, by + 50, 70, Math.PI, 0); g.stroke();
      const needle = Math.PI + (0.5 + 0.35 * Math.sin(u * 5)) * Math.PI; line(g, [[bx, by + 50], [bx + Math.cos(needle) * 60, by + 50 + Math.sin(needle) * 60]], 6, RED); g.restore();
    }
    if (split > 0) {
      line(g, [[540, 380], [540, GY + 20]], 3, "#33363b");
      // caballete y trazo que se repite
      const ex = 860; line(g, [[ex - 60, GY], [ex, GY - 380]], 8, "#9a9ea4"); line(g, [[ex + 60, GY], [ex, GY - 380]], 8, "#9a9ea4");
      g.save(); g.fillStyle = "#d8dadd"; rrect(g, ex - 90, GY - 420, 180, 220, 8); g.fill(); g.restore();
      const rep = ((t - T[10]) / 0.7) % 1, n = Math.floor((t - T[10]) / 0.7);
      partial(g, [ex - 60, GY - 300], [ex + 60, GY - 340], rep * 1.3, 8, "#2a2c30");
      const armA = lerp(80, 120, Math.sin(rep * Math.PI));
      fig(g, { x: 700, gy: GY, s: 0.85, col: GRAY, arms: [[armA, armA - 20], [-10, -6]], alpha: split });
      counter(g, "INTENTO " + fmt(3651 + n), 810, 500, split);
      counter(g, "SIGUE PRACTICANDO", 810, 450, split * 0.8);
    }
  } else if (t < T[13]) {
    // 12–13: «falta de experiencia» = «falta de capacidad» → el igual se tacha y se separan
    const u = t - T[11], cut = sm((t - T[12]) / 0.35);
    label(g, "FALTA DE EXPERIENCIA", 540, 560, u / 0.8, 48, WHITE);
    const k2 = (u - 1.0) / 0.8;
    const capY = lerp(940, 1010, cut);
    label(g, "FALTA DE CAPACIDAD", 540, capY, k2, 48, cut > 0.5 ? DARK : WHITE);
    partial(g, [540, 615], [540, capY - 50], (u - 0.7) / 0.4, 5, GRAY);
    if (u > 1.4) text(g, "=", 610, 760, 80, cut > 0 ? GRAY : WHITE, "center", 600, sm((u - 1.4) / 0.3));
    if (cut > 0) { partial(g, [560, 800], [660, 720], cut, 10, RED); text(g, "NO ES LO MISMO", 540, 860 + 0, 40, RED, "center", 600, sm((t - T[12] - 0.5) / 0.4)); }
  } else {
    // 14: camino de miles de intentos entre tú y la persona que admiras; cada paso enciende un punto
    const u = t - T[13];
    const path: P[] = []; for (let i = 0; i <= 40; i++) { const k = i / 40; path.push([lerp(170, 880, k), lerp(GY, 560, k) + Math.sin(k * Math.PI * 2) * 40]); }
    // repisa de la persona admirada
    line(g, [[800, 560], [960, 560]], 10, "#9a9ea4");
    fig(g, { x: 880, gy: 560, s: 0.6, col: GRAY, arms: [[10, 6], [-10, -6]] });
    text(g, "QUIEN ADMIRAS", 760, 420, 34, GRAY, "right");
    const lit = Math.min(40, Math.floor(sm((u - 0.6) / 5.0) * 40));
    path.forEach((p, i) => { g.save(); g.fillStyle = i < lit ? WHITE : "#2c2e33"; g.beginPath(); g.arc(p[0], p[1], i < lit ? 9 : 7, 0, 7); g.fill(); g.restore(); });
    const at = path[Math.max(0, Math.min(8, lit))], ph = u * 8;
    fig(g, { x: at[0], gy: at[1] - 10, s: 0.6, legs: [[16 * Math.sin(ph), 0], [-16 * Math.sin(ph), 0]], arms: [[-14 * Math.sin(ph), -8], [14 * Math.sin(ph), 8]] });
    text(g, "TÚ", at[0], at[1] - 330, 34, WHITE);
    counter(g, "TUS INTENTOS: " + fmt(Math.max(1, lit)), 330, 330, sm((u - 0.6) / 0.4)); text(g, "OS SEPARAN: MILES", 330, 380, 34, WHITE, "center", 600, sm((u - 2.5) / 0.5));
  }
};

// ---------------- acabado de TV contenido ----------------
let BASE: HTMLCanvasElement | null = null;
const tv = (g: CanvasRenderingContext2D, t: number, f: number) => {
  if (!BASE) { BASE = document.createElement("canvas"); BASE.width = W; BASE.height = H; }
  const b = BASE.getContext("2d")!; b.clearRect(0, 0, W, H); b.drawImage(g.canvas, 0, 0);
  // bloom de fósforo
  g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.28; g.filter = "blur(10px)"; g.drawImage(BASE, 0, 0); g.restore();
  // aberración cromática muy leve
  g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.07; g.filter = "sepia(1) saturate(6) hue-rotate(-50deg)"; g.drawImage(BASE, 2, 0); g.restore();
  // interferencia breve en cambios de idea
  const sig = SIGNAL.find((s) => t >= s && t < s + 0.14);
  if (sig !== undefined) {
    for (let i = 0; i < 7; i++) { const y = Math.floor(rnd(f * 3 + i) * (H - 140)), h = 40 + rnd(i + f) * 90, dx = (rnd(i * 7 + f) - 0.5) * 120;
      if (y > 1240 && y < 1420) continue; // fuera de la franja de subtítulos
      g.drawImage(BASE, 0, y, W, h, dx, y, W, h); }
  }
  // líneas de escaneo y viñeta
  g.save(); g.fillStyle = "rgba(0,0,0,0.16)"; for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 2); g.restore();
  const vg = g.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.45, H * 0.75); vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(0,0,0,0.55)");
  g.fillStyle = vg; g.fillRect(0, 0, W, H);
};

const caption = (g: CanvasRenderingContext2D, f: number) => {
  const C = (CAPS as { a: number; b: number; words: { w: string; a: number; hot: boolean }[] }[]).find((c) => f >= c.a && f < c.b);
  if (!C) return;
  const s = C.words.map((w) => w.w).join(" ");
  g.save(); g.font = `600 64px ${FONT}`; let size = 64; while (g.measureText(s).width > 940 && size > 44) { size -= 2; g.font = `600 ${size}px ${FONT}`; }
  g.restore(); text(g, s, W / 2, 1300, size, WHITE);
};

const Stage: React.FC<{ f: number }> = ({ f }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const h = delayRender("b3");
    const ff = new FontFace("Noto", `url(${staticFile("b3talento/NotoSans.ttf")})`, { weight: "100 900" });
    ff.load().then((x) => { (document.fonts as any).add(x); FONT = "Noto"; }).catch(() => { FONT = "sans-serif"; }).finally(() => {
      const g = ref.current!.getContext("2d")!; const t = f / FPS;
      scene(g, t); if (!props().notv) tv(g, t, f); if (!props().nocap) caption(g, f);
      // fundido final
      const fo = cl((t - 44.5) / 0.8); if (fo > 0) { g.fillStyle = `rgba(0,0,0,${fo})`; g.fillRect(0, 0, W, H); }
      continueRender(h);
    });
  }, [f]);
  return <canvas ref={ref} width={W} height={H} style={{ position: "absolute", inset: 0 }} />;
};

export const B3Talento: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: BG }}>
      <Stage f={f} />
      {!props().noaudio && <Audio src={staticFile("b3talento/mix.wav")} />}
    </AbsoluteFill>
  );
};
