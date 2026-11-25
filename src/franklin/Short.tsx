// "¿Qué es el efecto Ben Franklin?" — stickman 2D (gramática del estilo stick-explainer de lemo-opuscar, código propio):
// papel cálido, palitos de un solo grosor, un único acento (rojo-naranja = el favor) y manos que se unen en un solo trazo.
import React, { useEffect, useRef } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import "@fontsource/anton";
import "@fontsource/montserrat/700.css";
import "@fontsource/montserrat/800.css";
import CAPS from "./captions.json";

export const FRANKLIN_FRAMES = 1470;
const FPS = 30;
const PAPER = "#f3f0ea", INK = "#24242c", MUTE = "#9c978c", TINT = "#e2ddd2", ACC = "#eb4a2a";
const props = () => getInputProps() as { noaudio?: boolean; nocap?: boolean };

type P = [number, number];
const cl = (x: number) => Math.min(1, Math.max(0, x));
const sm = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };
const back = (x: number) => { const t = cl(x), c = 1.8; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const L2 = (a: P, b: P, k: number): P => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
/** valor que pasa por keyframes [t, v] con suavizado (y rebote opcional) */
const key = (t: number, ks: [number, number][], d = 0.45, ease = back) => {
  let v = ks[0][1];
  for (let i = 1; i < ks.length; i++) v = lerp(v, ks[i][1], ease((t - ks[i][0]) / d));
  return v;
};
const keyP = (t: number, ks: [number, P][], d = 0.45, ease = back): P => [key(t, ks.map(([a, p]) => [a, p[0]]), d, ease), key(t, ks.map(([a, p]) => [a, p[1]]), d, ease)];

// ---------------- papel ----------------
let GRAIN: HTMLCanvasElement | null = null;
const paper = (g: CanvasRenderingContext2D) => {
  if (!GRAIN) {
    GRAIN = document.createElement("canvas"); GRAIN.width = 1080; GRAIN.height = 1920;
    const c = GRAIN.getContext("2d")!, im = c.createImageData(1080, 1920);
    let s = 12345;
    for (let i = 0; i < im.data.length; i += 4) { s = (s * 16807) % 2147483647; const n = (s % 7) - 3; im.data[i] = 243 + n; im.data[i + 1] = 240 + n; im.data[i + 2] = 234 + n; im.data[i + 3] = 255; }
    c.putImageData(im, 0, 0);
  }
  g.drawImage(GRAIN, 0, 0);
};

// ---------------- stickman ----------------
type Fig = {
  x: number; y: number; H: number; lean?: number; face?: number; lh?: P; rh?: P; lb?: number; rb?: number;
  col?: string; accHead?: boolean; accHandR?: boolean; accHandL?: boolean; wig?: boolean; k?: number; step?: number; label?: string; alpha?: number;
};
const quadPts = (a: P, c: P, b: P, n = 24): P[] => { const o: P[] = []; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; o.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); } return o; };
const strokeQ = (g: CanvasRenderingContext2D, a: P, c: P, b: P) => { g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(c[0], c[1], b[0], b[1]); g.stroke(); };
const elbow = (s: P, h: P, side: number, bend: number, H: number): P => {
  const dx = h[0] - s[0], dy = h[1] - s[1], len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len, ny = dx / len;
  if (ny + nx * side * 0.6 < -(ny) + -nx * side * 0.6) { nx = -nx; ny = -ny; }
  return [(s[0] + h[0]) / 2 + nx * bend * H, (s[1] + h[1]) / 2 + ny * bend * H];
};
type Joints = { hip: P; neck: P; sh: P; head: P; r: number; lw: number; lhand: P; rhand: P; feet: [P, P] };
const joints = (f: Fig): Joints => {
  const H = f.H * (f.k ?? 1), lean = f.lean ?? 0, face = f.face ?? 0, st = f.step ?? 0;
  const feet: [P, P] = [[f.x - 0.085 * H + st * 0.06 * H, f.y], [f.x + 0.085 * H - st * 0.06 * H, f.y - Math.max(0, st) * 0.03 * H]];
  const hip: P = [f.x, f.y - 0.46 * H];
  const neck: P = [f.x + lean * H, f.y - 0.79 * H];
  const sh: P = [neck[0] - lean * 0.08 * H, neck[1] + 0.035 * H];
  const r = 0.072 * H;
  const head: P = [neck[0] + face * 0.012 * H, neck[1] - r * 0.92];
  const lh = f.lh ?? [-0.07, 0.3], rh = f.rh ?? [0.07, 0.3];
  return { hip, neck, sh, head, r, lw: 10 * Math.sqrt(f.H / 560) * (f.k ?? 1), lhand: [sh[0] + lh[0] * H, sh[1] + lh[1] * H], rhand: [sh[0] + rh[0] * H, sh[1] + rh[1] * H], feet };
};
/** dibuja una figura; skipArm 'r'/'l' deja ese brazo para un apretón de manos */
const fig = (g: CanvasRenderingContext2D, f: Fig, skipArm?: "r" | "l") => {
  if ((f.k ?? 1) <= 0.01) return;
  const J = joints(f), H = f.H * (f.k ?? 1), col = f.col ?? INK;
  g.save(); g.globalAlpha = f.alpha ?? 1;
  g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = J.lw; g.strokeStyle = col;
  // piernas
  for (const [i, s] of [[0, -1], [1, 1]] as const) { const ft = J.feet[i]; strokeQ(g, J.hip, [lerp(J.hip[0], ft[0], 0.5) + s * 0.02 * H, lerp(J.hip[1], ft[1], 0.5)], ft); }
  // tronco
  strokeQ(g, J.hip, [J.hip[0] + (f.lean ?? 0) * 0.35 * H, (J.hip[1] + J.neck[1]) / 2], J.neck);
  // brazos
  if (skipArm !== "l") { g.strokeStyle = col; strokeQ(g, J.sh, elbow(J.sh, J.lhand, -1, f.lb ?? 0.05, H), J.lhand); if (f.accHandL) { g.fillStyle = ACC; g.beginPath(); g.arc(J.lhand[0], J.lhand[1], J.lw * 0.95, 0, 7); g.fill(); } }
  if (skipArm !== "r") { g.strokeStyle = col; strokeQ(g, J.sh, elbow(J.sh, J.rhand, 1, f.rb ?? 0.05, H), J.rhand); if (f.accHandR) { g.fillStyle = ACC; g.beginPath(); g.arc(J.rhand[0], J.rhand[1], J.lw * 0.95, 0, 7); g.fill(); } }
  // peluca de Franklin: coleta corta
  if (f.wig) { g.strokeStyle = col; g.lineWidth = J.lw * 0.8; const d = -(f.face ?? 1) || -1; strokeQ(g, [J.head[0] + d * J.r * 0.7, J.head[1] + J.r * 0.3], [J.head[0] + d * J.r * 1.5, J.head[1] + J.r * 0.6], [J.head[0] + d * J.r * 1.25, J.head[1] + J.r * 1.35]); g.lineWidth = J.lw; }
  // cabeza
  g.fillStyle = f.accHead ? ACC : PAPER; g.strokeStyle = f.accHead ? ACC : col;
  g.beginPath(); g.arc(J.head[0], J.head[1], J.r, 0, 7); g.fill(); g.stroke();
  if (f.label) small(g, f.label, f.x, f.y + 52, MUTE, "center");
  g.restore();
};
/** apretón de manos: brazo derecho de A + izquierdo de B como una sola curva por el punto C */
const clasp = (g: CanvasRenderingContext2D, A: Fig, B: Fig, lift: number, pulse: number) => {
  const a = joints(A), b = joints(B), H = A.H;
  const mid: P = [(a.sh[0] + b.sh[0]) / 2, (a.sh[1] + b.sh[1]) / 2];
  const C: P = [mid[0], lerp(mid[1] + 0.17 * H, mid[1] - 0.2 * H, lift)];
  const dx = b.sh[0] - a.sh[0], dy = b.sh[1] - a.sh[1], len = Math.hypot(dx, dy), d: P = [dx / len, dy / len];
  const v = 0.11 * H, cA: P = [C[0] - d[0] * v, C[1] - d[1] * v], cB: P = [C[0] + d[0] * v, C[1] + d[1] * v];
  g.save(); g.lineCap = "round"; g.lineWidth = a.lw;
  g.strokeStyle = A.col ?? INK; strokeQ(g, a.sh, cA, C);
  g.strokeStyle = B.col ?? INK; strokeQ(g, C, cB, b.sh);
  if (pulse > 0) {
    const pts = [...quadPts(a.sh, cA, C), ...quadPts(C, cB, b.sh).slice(1)], n = Math.max(2, Math.round(pts.length * cl(pulse)));
    g.strokeStyle = ACC; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke();
  }
  g.restore();
};

// ---------------- texto ----------------
const small = (g: CanvasRenderingContext2D, s: string, x: number, y: number, col = MUTE, align: CanvasTextAlign = "left", size = 30) => {
  g.save(); g.font = `700 ${size}px Montserrat`; g.fillStyle = col; g.textAlign = align; g.textBaseline = "middle";
  (g as any).letterSpacing = "4px"; g.fillText(s.toUpperCase(), x, y); g.restore();
};
/** texto que sube y aparece (estilo: alineado a la izquierda en el margen) */
const hud = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, t: number, t0: number, col = INK, w = 800, t1 = 99) => {
  const a = sm((t - t0) / 0.4) * (1 - sm((t - t1) / 0.3));
  if (a <= 0) return;
  g.save(); g.globalAlpha = a; g.font = `${w} ${size}px Montserrat`; g.fillStyle = col; g.textAlign = "left"; g.textBaseline = "alphabetic";
  (g as any).letterSpacing = "-2px"; g.fillText(s, x, y + (1 - a) * 20); g.restore();
};
const bubble = (g: CanvasRenderingContext2D, s: string, x: number, y: number, k: number, tail: number, col = INK, size = 40) => {
  if (k <= 0) return;
  g.save(); g.translate(x, y); g.scale(k, k);
  g.font = `700 ${size}px Montserrat`; const w = g.measureText(s).width + 56, h = size * 1.9;
  g.fillStyle = "#fffdf8"; g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = "round";
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(tail * 20, h / 2 - 3); g.lineTo(tail * 46, h / 2 + 34); g.lineTo(tail * 52, h / 2 - 3); g.fill(); g.stroke();
  g.fillStyle = "#fffdf8"; g.fillRect(tail * 20 - 2 * tail, h / 2 - 9, 34 * tail, 10);
  g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, 0, 2); g.restore();
};

// ---------------- objetos ----------------
const book = (g: CanvasRenderingContext2D, x: number, y: number, s: number, rot = 0, note = 0) => {
  if (s <= 0) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = ACC; g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = "round";
  g.beginPath(); g.roundRect(-48, -36, 96, 72, 6); g.fill(); g.stroke();
  g.fillStyle = "#fffdf8"; g.fillRect(-40, 22, 84, 8); g.strokeRect(-40, 22, 84, 8);
  g.beginPath(); g.moveTo(-30, -36); g.lineTo(-30, 36); g.stroke();
  if (note > 0) { g.rotate(-0.25); g.scale(note, note); g.fillStyle = "#fffdf8"; g.beginPath(); g.roundRect(-10, -82, 120, 56, 6); g.fill(); g.stroke(); g.font = "700 22px Montserrat"; g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("¡GRACIAS!", 50, -54); }
  g.restore();
};
const gift = (g: CanvasRenderingContext2D, x: number, y: number, s: number, rot = 0) => {
  if (s <= 0) return;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.strokeStyle = INK; g.lineWidth = 6; g.fillStyle = TINT;
  g.beginPath(); g.roundRect(-40, -34, 80, 68, 6); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(0, -34); g.lineTo(0, 34); g.moveTo(-40, -4); g.lineTo(40, -4); g.stroke();
  g.beginPath(); g.ellipse(-14, -46, 14, 9, -0.4, 0, 7); g.ellipse(14, -46, 14, 9, 0.4, 0, 7); g.stroke(); g.restore();
};
const xmark = (g: CanvasRenderingContext2D, x: number, y: number, r: number, k: number) => {
  if (k <= 0) return;
  g.save(); g.strokeStyle = INK; g.lineWidth = 14; g.lineCap = "round";
  const a = cl(k * 2), b = cl(k * 2 - 1);
  g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x - r + 2 * r * a, y - r + 2 * r * a); g.stroke();
  if (b > 0) { g.beginPath(); g.moveTo(x + r, y - r); g.lineTo(x + r - 2 * r * b, y - r + 2 * r * b); g.stroke(); }
  g.restore();
};
const check = (g: CanvasRenderingContext2D, x: number, y: number, r: number, k: number) => {
  if (k <= 0) return;
  const pts: P[] = [[x - r, y], [x - r * 0.3, y + r * 0.7], [x + r, y - r * 0.8]];
  g.save(); g.strokeStyle = INK; g.lineWidth = 14; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
  const a = cl(k * 2), b = cl(k * 2 - 1); const p1 = L2(pts[0], pts[1], a); g.lineTo(p1[0], p1[1]); if (b > 0) { const p2 = L2(pts[1], pts[2], b); g.lineTo(p2[0], p2[1]); } g.stroke(); g.restore();
};
const pencil = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  if (s <= 0) return;
  g.save(); g.translate(x, y); g.rotate(-0.5); g.scale(s, s); g.strokeStyle = INK; g.lineWidth = 6; g.lineJoin = "round";
  g.fillStyle = ACC; g.beginPath(); g.rect(-60, -10, 100, 20); g.fill(); g.stroke();
  g.fillStyle = "#fffdf8"; g.beginPath(); g.moveTo(40, -10); g.lineTo(66, 0); g.lineTo(40, 10); g.closePath(); g.fill(); g.stroke(); g.restore();
};
const sofa = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
  if (s <= 0) return;
  g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = INK; g.lineWidth = 7; g.lineJoin = "round"; g.fillStyle = TINT;
  g.beginPath(); g.roundRect(-150, -140, 300, 90, 20); g.fill(); g.stroke();
  g.beginPath(); g.roundRect(-170, -70, 340, 70, 18); g.fill(); g.stroke();
  g.beginPath(); g.roundRect(-190, -110, 50, 110, 18); g.fill(); g.stroke(); g.beginPath(); g.roundRect(140, -110, 50, 110, 18); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-160, 0); g.lineTo(-160, 22); g.moveTo(160, 0); g.lineTo(160, 22); g.stroke(); g.restore();
};
const ground = (g: CanvasRenderingContext2D, y: number, x0 = 60, x1 = 1020) => { g.save(); g.strokeStyle = TINT; g.lineWidth = 6; g.lineCap = "round"; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.restore(); };
const bigQ = (g: CanvasRenderingContext2D, x: number, y: number, k: number) => { if (k <= 0) return; g.save(); g.translate(x, y); g.scale(k, k); g.font = "800 200px Montserrat"; g.fillStyle = ACC; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("?", 0, 0); g.restore(); };

// ---------------- tiempos (s, sincronizados con la voz) ----------------
const T = {
  favor: 4.06, efecto: 6.3, hace: 9.44, rival: 11.98, palabra: 14.86, pelota: 16.26, pidio: 18.64, libro: 19.66, devolvio: 21.42, gracias: 22.92,
  hombre: 24.06, amab: 26.0, amigos: 27.84, porque: 29.82, cerebro: 31.24, ayudado: 33.22, cae: 34.94, exp: 37.46, n1969: 38.4, mismo: 39.52,
  esosi: 42.36, pfavor: 43.6, pequeno: 44.16, mandaselo: 46.02, end: 49.0,
};
const GY = 1250; // línea de suelo

const scene = (g: CanvasRenderingContext2D, f: number) => {
  const t = f / FPS;
  paper(g);
  const H = 680;
  const sway = (ph: number, a = 0.006) => a * Math.sin(t * 1.7 + ph);

  if (t < T.hace - 0.05) {
    // ---- 1–2: dos figuras de espaldas; una se gira y pide (mano acento) ----
    ground(g, GY);
    const turn = key(t, [[0, -1], [T.favor - 0.3, 1]], 0.35, sm);
    const reach = key(t, [[0, 0], [T.favor, 1], [T.efecto + 0.6, 0]], 0.5);
    const A: Fig = { x: 330, y: GY, H, face: turn, lean: sway(0) + 0.02 * reach, rh: L2([0.07, 0.3], [0.33, -0.02], reach), accHandR: reach > 0.3, rb: lerp(0.05, -0.04, reach) };
    const bturn = key(t, [[0, 1], [T.favor + 1.0, 0]], 0.5, sm);
    const B: Fig = { x: 760, y: GY, H, face: bturn, lean: sway(2) + 0.03 * (1 - sm((t - T.favor - 1) / 0.6)) };
    fig(g, A); fig(g, B);
    hud(g, "EFECTO", 90, 330, 110, t, T.efecto);
    hud(g, "BEN FRANKLIN", 90, 450, 110, t, T.efecto + 0.25);
    if (t > T.efecto) small(g, "psicología · curiosidades", 96, 210, MUTE);
  } else if (t < T.porque - 0.02) {
    // ---- 3–9: la historia de Franklin y su rival ----
    ground(g, GY);
    hud(g, "HACE CASI", 90, 300, 96, t, T.hace, INK, 800, T.rival - 0.2);
    hud(g, "300 AÑOS", 90, 410, 130, t, T.hace + 0.2, INK, 800, T.rival - 0.2);
    // posiciones: se acercan al final
    const close = sm((t - T.amigos) / 0.7);
    const fx = lerp(300, 395, close), rx = lerp(780, 685, close);
    // Franklin: saluda, ofrece regalo, pide, devuelve
    const wave = t > T.rival + 0.8 && t < T.palabra + 0.2 ? Math.sin((t - T.rival) * 12) : 0;
    const giftOn = t > T.pelota && t < T.pidio + 0.2;
    const ask = key(t, [[0, 0], [T.pidio, 1], [T.libro + 0.4, 0.6], [T.devolvio, 1], [T.gracias + 0.6, 0]], 0.4);
    let frh: P = [0.07, 0.3];
    if (wave !== 0 || (t > T.rival + 0.6 && t < T.palabra + 0.5)) frh = [0.2 + 0.04 * wave, -0.22];
    if (giftOn) frh = [0.24, 0.06];
    frh = L2(frh, [0.3, 0.02], ask);
    const ffig: Fig = { x: fx, y: GY, H, face: 1, wig: true, lean: sway(0) + (giftOn ? 0.03 : 0), rh: keyP(t, [[0, [0.07, 0.3]], [T.rival + 0.6, frh]], 0.25, sm), label: t < T.amigos ? "Franklin" : undefined };
    ffig.rh = frh; ffig.accHandR = ask > 0.5;
    // Rival: de espaldas → se gira y habla
    const rface = key(t, [[0, 1], [T.libro - 0.6, 0], [T.hombre, -1]], 0.5, sm);
    const rlean = key(t, [[0, 0.04], [T.libro - 0.6, 0.01], [T.hombre, -0.01]], 0.5, sm);
    const holdBook = t > T.pidio + 0.2 && t < T.amab;
    const rfig: Fig = { x: rx, y: GY, H, face: rface, lean: rlean + sway(2), lh: holdBook ? [-0.2, 0.06] : [-0.07, 0.3], label: t < T.amigos ? "su rival" : undefined };
    if (t >= T.amigos + 0.15) {
      const lift = sm((t - (T.amigos + 1.0)) / 0.35), pulse = sm((t - (T.amigos + 0.45)) / 0.6);
      fig(g, ffig, "r"); fig(g, rfig, "l"); clasp(g, ffig, rfig, lift, pulse);
    } else {
      if (t > T.amigos - 0.4) { const k = sm((t - (T.amigos - 0.4)) / 0.5); ffig.rh = L2(ffig.rh!, [0.24, 0.12], k); rfig.lh = L2(rfig.lh!, [-0.24, 0.12], k); }
      fig(g, ffig); fig(g, rfig);
    }
    const FJ = joints(ffig), RJ = joints(rfig);
    // bocadillos
    bubble(g, "¡Buenos días!", FJ.head[0] + 70, FJ.head[1] - 170, back((t - (T.rival + 0.9)) / 0.3) * (1 - sm((t - T.palabra - 0.6) / 0.25)), -1);
    bubble(g, "…", RJ.head[0] - 10, RJ.head[1] - 170, back((t - (T.palabra - 0.4)) / 0.3) * (1 - sm((t - T.palabra - 0.9) / 0.25)), 1, MUTE, 54);
    bubble(g, "¿Qué tal?", RJ.head[0] - 60, RJ.head[1] - 170, back((t - (T.hombre + 0.7)) / 0.3) * (1 - sm((t - T.amab - 0.4) / 0.25)), 1);
    bubble(g, "¡Muy bien!", FJ.head[0] + 60, FJ.head[1] - 260, back((t - (T.hombre + 1.6)) / 0.3) * (1 - sm((t - T.amigos - 0.2) / 0.25)), -1);
    // regalo (hacer la pelota) tachado
    if (giftOn) {
      const fall = sm((t - (T.pelota + 1.6)) / 0.4);
      gift(g, FJ.rhand[0] + 20, FJ.rhand[1] - 30 + fall * 260, back((t - T.pelota) / 0.3), fall * 0.6);
      xmark(g, FJ.rhand[0] + 20, FJ.rhand[1] - 30, 70, (t - (T.pelota + 1.0)) / 0.35);
    }
    // el libro: aparece en la mano del rival, viaja a Franklin y vuelve con nota
    if (t > T.pidio + 0.2 && t < T.amab + 0.3) {
      const go = sm((t - (T.libro + 0.1)) / 0.6), ret = sm((t - (T.devolvio + 0.3)) / 0.7);
      const pR: P = [RJ.lhand[0], RJ.lhand[1] - 30], pF: P = [FJ.rhand[0], FJ.rhand[1] - 30];
      const k = go - ret, p = L2(pR, pF, k), arc = -Math.sin(Math.PI * (go < 1 ? go : ret)) * 90;
      const s = back((t - (T.pidio + 0.2)) / 0.3) * (1 - sm((t - T.amab) / 0.3));
      book(g, p[0], p[1] + arc, s, 0.1 * Math.sin(Math.PI * k), back((t - (T.gracias - 0.4)) / 0.3));
      if (t > T.libro - 0.1 && t < T.devolvio) small(g, "un libro muy raro", 540, 520, ACC, "center", 34);
    }
  } else if (t < T.exp - 0.02) {
    // ---- 10–11: ¿por qué? — empuje hacia la cabeza del rival y bocadillo de pensamiento ----
    const z = lerp(1, 1.75, sm((t - T.porque) / 0.9));
    const RJ0 = joints({ x: 685, y: GY, H, face: -1 });
    const cx = RJ0.head[0], cy = RJ0.head[1] + 60;
    g.save(); g.translate(540, 760); g.scale(z, z); g.translate(-lerp(540, cx, sm((t - T.porque) / 0.9)), -lerp(760, cy, sm((t - T.porque) / 0.9)));
    ground(g, GY);
    const F: Fig = { x: 395, y: GY, H, face: 1, wig: true, lean: sway(0) }, R: Fig = { x: 685, y: GY, H, face: -1, lean: sway(2) };
    fig(g, F, "r"); fig(g, R, "l"); clasp(g, F, R, 0, 1);
    const RJ = joints(R);
    bigQ(g, RJ.head[0] + 110, RJ.head[1] - 40, back((t - T.porque - 0.2) / 0.3) * (1 - sm((t - T.cerebro) / 0.25)) * 0.6);
    // pensamiento
    const tb = back((t - T.cerebro - 0.3) / 0.35);
    if (tb > 0) {
      g.save(); g.fillStyle = "#fffdf8"; g.strokeStyle = INK; g.lineWidth = 3.5;
      for (const [dx, dy, r] of [[30, -70, 9], [55, -105, 14]] as const) { g.beginPath(); g.arc(RJ.head[0] + dx, RJ.head[1] + dy, r * tb, 0, 7); g.fill(); g.stroke(); }
      const bx = RJ.head[0] - 10, by = RJ.head[1] - 200;
      g.translate(bx, by); g.scale(tb, tb); g.beginPath(); g.roundRect(-150, -62, 300, 124, 50); g.fill(); g.stroke();
      g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 26px Montserrat"; g.fillStyle = INK;
      if (t > T.ayudado - 0.1) g.fillText("¿LE AYUDÉ?", 0, -26);
      if (t > T.cae - 0.4) { g.strokeStyle = ACC; g.lineWidth = 5; g.beginPath(); g.moveTo(-8, -8); g.lineTo(-8, 8); g.stroke(); g.fillStyle = ACC; g.fillText("ME CAE BIEN", 0, 28); }
      g.restore();
    }
    g.restore();
  } else if (t < T.esosi - 0.02) {
    // ---- 12: el experimento de 1969 ----
    hud(g, "1969", 90, 420, 230, t, T.n1969 - 0.3);
    if (t > T.n1969) small(g, "Jecker y Landy · Human Relations", 96, 490, MUTE, "left", 30);
    const gy = 1230;
    ground(g, gy, 80, 1000);
    const grp = (x0: number, acc: boolean, t0: number, bar: number, lab: string) => {
      for (let i = 0; i < 3; i++) {
        const k = back((t - t0 - i * 0.12) / 0.35);
        fig(g, { x: x0 + i * 125, y: gy, H: 400, k, face: 0, lean: sway(i, 0.01), rh: acc ? [0.18, -0.25] : [0.07, 0.3], accHandR: acc && t > T.mismo });
      }
      const bh = bar * sm((t - T.mismo - 0.2) / 0.8);
      // barra horizontal de simpatía bajo el grupo
      g.save(); g.fillStyle = acc ? ACC : TINT; g.beginPath(); g.roundRect(x0 - 50, gy + 120, Math.max(1, bh), 34, 17); g.fill(); g.restore();
      if (t > t0 + 0.4) small(g, lab, x0 - 50, gy + 80, MUTE, "left", 28);
    };
    grp(150, true, T.exp + 0.3, 360, "le hicieron un favor");
    grp(650, false, T.exp + 0.7, 200, "no");
    if (t > T.mismo + 0.6) small(g, "les caía mejor", 150 - 50, gy + 200, ACC, "left", 30);
  } else if (t < T.mandaselo - 0.02) {
    // ---- 13: un favor pequeño ✓ / uno enorme ✗ ----
    ground(g, GY);
    const ask: P = t > T.pfavor ? [0.3, -0.05] : [0.07, 0.3];
    fig(g, { x: 540, y: GY, H, face: 0, lean: sway(0), rh: keyP(t, [[0, [0.07, 0.3]], [T.pfavor - 0.2, ask]], 0.35), lh: keyP(t, [[0, [-0.07, 0.3]], [T.pequeno + 0.5, [-0.3, -0.05]]], 0.35), accHandR: t > T.pfavor });
    hud(g, "UN FAVOR", 90, 330, 110, t, T.esosi + 0.2);
    hud(g, "PEQUEÑO", 90, 450, 110, t, T.pequeno - 0.1, ACC);
    pencil(g, 860, 860, back((t - T.pfavor) / 0.35) * 1.2);
    check(g, 860, 730, 55, (t - (T.pequeno + 0.2)) / 0.35);
    sofa(g, 230, 1060, back((t - (T.pequeno + 0.6)) / 0.35) * 0.8);
    xmark(g, 230, 920, 90, (t - (T.pequeno + 1.1)) / 0.35);
  } else {
    // ---- 14: mándaselo a quien te cae mal (vuelve al plano inicial: bucle) ----
    ground(g, GY);
    const pt = sm((t - T.mandaselo) / 0.4);
    fig(g, { x: 330, y: GY, H, face: 1, lean: sway(0) + 0.02 * pt, rh: L2([0.07, 0.3], [0.34, -0.06], pt), accHandR: true, rb: -0.04 });
    fig(g, { x: 760, y: GY, H, face: 1, lean: 0.03 + sway(2), col: MUTE });
    if (t > T.mandaselo + 0.3) small(g, "quien te cae mal", 760, GY + 52, MUTE, "center");
    hud(g, "MÁNDASELO", 90, 360, 120, t, T.mandaselo);
  }

  // subtítulos palabra a palabra (Anton, contorno, palabras clave en acento)
  if (!props().nocap) {
    const C = (CAPS as { a: number; b: number; words: { w: string; a: number; hot: boolean }[] }[]).find((c) => f >= c.a && f < c.b);
    if (C) {
      g.save(); g.font = "100px Anton"; g.textBaseline = "middle"; g.lineJoin = "round";
      const sp = 26, ws = C.words.map((w) => g.measureText(w.w).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
      const lines: number[][] = tot > 940 ? [[...Array(Math.ceil(ws.length / 2)).keys()], [...Array(ws.length).keys()].slice(Math.ceil(ws.length / 2))] : [[...ws.keys()]];
      lines.forEach((ln, li) => {
        const lw = ln.reduce((a, i) => a + ws[i], 0) + sp * (ln.length - 1);
        let x = 540 - lw / 2; const y = 1470 + (li - (lines.length - 1) / 2) * 112;
        for (const i of ln) {
          const w = C.words[i], k = back((f - w.a) / 4);
          if (f >= w.a) {
            g.save(); g.translate(x + ws[i] / 2, y); g.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k);
            g.lineWidth = 20; g.strokeStyle = INK; g.strokeText(w.w, -ws[i] / 2, 0);
            g.fillStyle = w.hot ? ACC : "#ffffff"; g.fillText(w.w, -ws[i] / 2, 0); g.restore();
          }
          x += ws[i] + sp;
        }
      });
      g.restore();
    }
  }
};

const Stage: React.FC<{ f: number }> = ({ f }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const h = delayRender("franklin");
    Promise.all(["100px Anton", "700 30px Montserrat", "800 100px Montserrat"].map((s) => document.fonts.load(s))).then(() => {
      const g = ref.current!.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); scene(g, f); continueRender(h);
    });
  }, [f]);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: 1080, height: 1920 }} />;
};

export const Franklin: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <Stage f={f} />
      {!props().noaudio && <Audio src={staticFile("mix_franklin.wav")} />}
    </AbsoluteFill>
  );
};
