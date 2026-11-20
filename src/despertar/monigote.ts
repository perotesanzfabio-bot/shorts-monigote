// Monigote Curioso: personaje del canal. Cabeza redonda blanca, cuerpo blanco de palitos gruesos, pulseras azules.
// Se dibuja en un canvas de diseño 600x1000 (suelas en y=975), como las tarjetas de toon.ts.
import { Pen, INK, blobPts, thickAngle, Blob } from "../look/toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const quad = (a: P2, k: P2, b: P2, n = 14): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t; out.push([s * s * a[0] + 2 * s * t * k[0] + t * t * b[0], s * s * a[1] + 2 * s * t * k[1] + t * t * b[1]]); }
  return out;
};
const ell = (cx: number, cy: number, rx: number, ry: number, a0 = 0, a1 = 360, n = 48): P2[] => {
  const pts: P2[] = [];
  for (let i = 0; i < n; i++) { const a = rad(a0 + ((a1 - a0) * i) / (n - (a1 - a0 >= 360 ? 0 : 1))); pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); }
  return pts;
};

export const WHITE = "#fbfaf6";
export const WHITE_SH = "#d5dbee";
export const BLUE = "#2f7fe0";
export const CREAM = "#efe2c4";

export type MExpr = "neutral" | "awake" | "tired" | "shock" | "sleep" | "happy" | "talk" | "yawn" | "wink" | "worried" | "calc" | "smile" | "pray" | "dazed";
export type MArms = "down" | "pray" | "candle" | "book" | "reach" | "talk" | "yawn" | "phone" | "stretch" | "tuck";
export type MOpts = {
  expr?: MExpr; arms?: MArms; mode?: "stand" | "sit"; blink?: number; look?: number; headTilt?: number; tilt?: number;
  cap?: string | null; gown?: string | null; moustache?: string | null; bonnet?: string | null; talk?: number; reach?: number;
  flame?: number; light?: number; bracelets?: boolean;
};

const OW = 11; // grosor de la tinta

/** brazo: palito blanco con tinta, mano redonda y pulsera azul cerca de la muñeca */
const arm = (p: Pen, s: P2, e: P2, h: P2, bracelet: boolean) => {
  const pts = quad(s, e, h);
  p.line(pts, WHITE, 30, true);
  if (bracelet) {
    const n = pts.length - 1, a = pts[Math.round(n * 0.72)], b = pts[Math.round(n * 0.86)];
    p.band([a, b], BLUE, 34, 5, "butt");
  }
  p.ell(h[0], h[1], 25, 25, WHITE, OW * 0.8);
};

const leg = (p: Pen, hip: P2, knee: P2, foot: P2, side: number) => {
  p.line(quad(hip, knee, foot), WHITE, 34, true);
  p.ell(foot[0] + side * 14, foot[1] + 4, 32, 17, WHITE, OW * 0.8);
};

const eye = (p: Pen, kind: string, x: number, y: number, side: number, look: number, lid: number) => {
  const lx = x + look * 9;
  if (lid >= 0.9 && kind !== "closed" && kind !== "happy") kind = "closed";
  switch (kind) {
    case "dot": p.ell(lx, y, 13, 19 * (1 - 0.6 * lid), INK, 0); break;
    case "small": p.ell(lx, y, 10, 13 * (1 - 0.6 * lid), INK, 0); break;
    case "wide": p.ell(x, y, 27, 31, "#ffffff", 6); p.ell(lx + look * 4, y + 3, 10, 12, INK, 0); break;
    case "half": p.ell(lx, y + 4, 14, 13, INK, 0, 0, 180); p.stroke([[x - 20, y + 2], [x + 20, y + 2]], 8); break;
    case "closed": p.arc(x, y - 2, 17, 9, 20, 160, 8); break;
    case "happy": p.arc(x, y + 6, 17, 13, 200, 340, 8); break;
    case "squeeze": p.stroke([[x + 14 * side, y - 11], [x - 12 * side, y], [x + 14 * side, y + 11]], 8); break;
    case "spiral": { const pts: P2[] = []; for (let i = 0; i < 30; i++) { const a = i * 0.55, r = 2 + i * 0.7; pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } p.stroke(pts, 6); break; }
  }
};

const FACES: Record<MExpr, { eyes: [string, string]; brow: [number, number] | null; mouth: string }> = {
  neutral: { eyes: ["dot", "dot"], brow: null, mouth: "line" },
  awake: { eyes: ["dot", "dot"], brow: [-6, -2], mouth: "line" },
  tired: { eyes: ["half", "half"], brow: [3, 0], mouth: "flat" },
  shock: { eyes: ["wide", "wide"], brow: [-16, -12], mouth: "O" },
  sleep: { eyes: ["closed", "closed"], brow: null, mouth: "small" },
  happy: { eyes: ["happy", "happy"], brow: [-4, -4], mouth: "smile" },
  talk: { eyes: ["dot", "dot"], brow: [-4, -4], mouth: "talk" },
  yawn: { eyes: ["squeeze", "squeeze"], brow: [-6, -2], mouth: "yawn" },
  wink: { eyes: ["happy", "dot"], brow: [-4, -8], mouth: "smirk" },
  worried: { eyes: ["small", "small"], brow: [-10, 4], mouth: "wave" },
  calc: { eyes: ["small", "small"], brow: [-8, 2], mouth: "o" },
  smile: { eyes: ["dot", "dot"], brow: null, mouth: "smile" },
  pray: { eyes: ["closed", "closed"], brow: [-3, 0], mouth: "small" },
  dazed: { eyes: ["spiral", "spiral"], brow: null, mouth: "wave" },
};

const face = (p: Pen, cx: number, cy: number, o: MOpts) => {
  const F = FACES[o.expr ?? "neutral"], look = o.look ?? 0, lid = o.blink ?? 0;
  const ex = 50, ey = cy - 6, mx = cx + look * 12, my = cy + 62;
  eye(p, F.eyes[0], cx - ex, ey, -1, look, lid);
  eye(p, F.eyes[1], cx + ex, ey, 1, look, lid);
  if (F.brow) for (const s of [-1, 1]) {
    const [inner, outer] = F.brow;
    p.stroke([[cx + s * (ex - 18), ey - 38 + inner], [cx + s * (ex + 20), ey - 40 + outer]], 8);
  }
  if (o.moustache) {
    for (const s of [-1, 1]) p.poly(quad([mx, my - 20], [mx + s * 36, my - 34], [mx + s * 62, my - 8]).concat(quad([mx + s * 62, my - 8], [mx + s * 34, my - 14], [mx, my - 8])), o.moustache, 5);
  }
  switch (F.mouth) {
    case "line": p.stroke([[mx - 18, my], [mx + 18, my]], 8); break;
    case "flat": p.stroke([[mx - 14, my + 2], [mx + 14, my]], 8); break;
    case "small": p.arc(mx, my - 6, 12, 7, 20, 160, 7); break;
    case "smile": p.arc(mx, my - 14, 30, 18, 20, 160, 8); break;
    case "smirk": p.arc(mx + 6, my - 14, 28, 16, 10, 150, 8); break;
    case "O": p.ell(mx, my + 10, 20, 26, "#5a1e28", 7); break;
    case "o": p.ell(mx + 8, my + 2, 9, 11, "#5a1e28", 6); break;
    case "yawn": p.ell(mx, my + 8, 26, 36, "#5a1e28", 7); p.ell(mx, my + 26, 14, 9, "#e86e78", 0); break;
    case "talk": { const k = o.talk ?? 0.5; p.ell(mx, my + 2, 18, 6 + 14 * k, "#5a1e28", 7); break; }
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 22 + i * 3.7, my + 5 * Math.sin(i * 1.25)]); p.stroke(s, 7); break; }
  }
};

/** gorro de dormir (cono caído hacia un lado con borla) */
const nightcap = (p: Pen, cx: number, top: number, col: string) => {
  const base: P2[] = [[cx - 150, top + 92], [cx + 150, top + 92]];
  const tip: P2 = [cx + 230, top + 120];
  const cone: P2[] = [base[0], ...quad([cx - 120, top + 20], [cx + 40, top - 110], [cx + 170, top - 20]).slice(1), tip, ...quad([cx + 170, top + 40], [cx + 110, top + 30], base[1]).slice(1)];
  p.poly(cone, col, OW);
  // rayas
  p.clip(cone, () => { for (let i = -2; i < 5; i++) p.stroke([[cx - 160 + i * 90, top + 120], [cx - 40 + i * 90, top - 140]], 22, "rgba(255,255,255,0.35)"); });
  p.poly(cone, null, OW);
  p.poly([[cx - 158, top + 70], [cx + 158, top + 70], [cx + 160, top + 112], [cx - 160, top + 112]], "#f7f1e2", OW * 0.8);
  p.ell(tip[0], tip[1], 30, 30, "#f7f1e2", OW * 0.8);
};

/** cofia (para la vecina / la pareja de época) */
const bonnet = (p: Pen, cx: number, cy: number, col: string) => {
  p.poly(ell(cx, cy - 18, 178, 170, 180, 360, 32).concat([[cx + 178, cy + 40], [cx - 178, cy + 40]]), col, OW);
  p.clip(ell(cx, cy - 18, 178, 170, 180, 360, 32).concat([[cx + 178, cy + 40], [cx - 178, cy + 40]]), () => {
    for (let i = 0; i < 6; i++) p.arc(cx, cy + 20, 60 + i * 24, 60 + i * 24, 200, 340, 4, "rgba(0,0,0,0.12)");
  });
  for (let i = 0; i < 9; i++) p.ell(cx - 160 + i * 40, cy - 140 + Math.abs(i - 4) * 18 - 30, 26, 20, col, 6);
};

const candle = (p: Pen, h: P2, flame: number) => {
  const [hx, hy] = h;
  p.ell(hx, hy + 8, 46, 14, "#c9a35a", OW * 0.7); // platillo
  p.poly([[hx - 15, hy - 74], [hx + 15, hy - 74], [hx + 15, hy + 4], [hx - 15, hy + 4]], "#fff4d6", OW * 0.7);
  p.stroke([[hx, hy - 74], [hx, hy - 88]], 5);
  if (flame > 0) {
    const s = 0.6 + 0.4 * flame;
    p.poly(quad([hx - 14 * s, hy - 92], [hx - 6 * s, hy - 140 * s - 8], [hx + 2, hy - 150 * s]).concat(quad([hx + 2, hy - 150 * s], [hx + 16 * s, hy - 112], [hx + 14 * s, hy - 92])), "#ffb52e", 5);
    p.ell(hx, hy - 102, 7 * s, 12 * s, "#fff6c2", 0);
  }
};

const book = (p: Pen, cx: number, cy: number) => {
  p.poly([[cx - 120, cy - 70], [cx, cy - 50], [cx, cy + 70], [cx - 120, cy + 50]], "#f6efdc", OW * 0.8);
  p.poly([[cx + 120, cy - 70], [cx, cy - 50], [cx, cy + 70], [cx + 120, cy + 50]], "#f6efdc", OW * 0.8);
  for (let i = 0; i < 4; i++) { p.stroke([[cx - 100, cy - 40 + i * 22], [cx - 18, cy - 26 + i * 22]], 4, "#9a8f78"); p.stroke([[cx + 18, cy - 26 + i * 22], [cx + 100, cy - 40 + i * 22]], 4, "#9a8f78"); }
  p.poly([[cx - 128, cy + 52], [cx, cy + 74], [cx + 128, cy + 52], [cx + 128, cy + 64], [cx, cy + 86], [cx - 128, cy + 64]], "#3a5fa8", OW * 0.6);
};

const phone = (p: Pen, h: P2) => {
  p.poly([[h[0] - 34, h[1] - 90], [h[0] + 34, h[1] - 90], [h[0] + 34, h[1] + 20], [h[0] - 34, h[1] + 20]], "#1d2236", OW * 0.7);
  p.poly([[h[0] - 24, h[1] - 78], [h[0] + 24, h[1] - 78], [h[0] + 24, h[1] + 6], [h[0] - 24, h[1] + 6]], "#bfe3ff", 0);
};

/** dibuja el monigote completo */
export const drawMonigote = (p: Pen, o: MOpts) => {
  const mode = o.mode ?? "stand", arms = o.arms ?? "down", light = o.light ?? rad(-120), thick = thickAngle(light);
  const brace = o.bracelets ?? true;
  const sole = 975, hipY = mode === "sit" ? 770 : 700, torsoTop = hipY - 250;
  const headR = 150, hc = torsoTop - headR + 18;
  const cx = 300;
  p.rot = null;
  // ---- piernas ----
  if (mode === "sit") {
    for (const s of [-1, 1]) leg(p, [cx + s * 40, hipY], [cx + s * 70, hipY + 90], [cx + s * 70, sole - 20], s);
  } else {
    for (const s of [-1, 1]) leg(p, [cx + s * 38, hipY - 10], [cx + s * 46, (hipY + sole) / 2], [cx + s * 52, sole - 22], s);
  }
  // ---- cuerpo (rota sobre la cadera con tilt) ----
  const A = o.tilt ?? 0;
  p.rot = A ? [rad(A), cx, hipY] : null;
  const S = (s: number): P2 => [cx + s * 72, torsoTop + 42];
  type Arm = { s: P2; e: P2; h: P2; front: boolean };
  const A2: Arm[] = [];
  const down = (s: number): Arm => ({ s: S(s), e: [cx + s * 118, torsoTop + 150], h: [cx + s * 128, torsoTop + 262], front: false });
  const r = o.reach ?? 1;
  switch (arms) {
    case "pray": for (const s of [-1, 1]) A2.push({ s: S(s), e: [cx + s * 118, torsoTop + 150], h: [cx + s * 16, torsoTop + 70], front: true }); break;
    case "candle": A2.push(down(-1)); A2.push({ s: S(1), e: [cx + 150, torsoTop + 150], h: [cx + 96, torsoTop + 96], front: true }); break;
    case "book": for (const s of [-1, 1]) A2.push({ s: S(s), e: [cx + s * 130, torsoTop + 160], h: [cx + s * 92, torsoTop + 128], front: true }); break;
    case "phone": A2.push(down(-1)); A2.push({ s: S(1), e: [cx + 150, torsoTop + 160], h: [cx + 70, torsoTop + 80], front: true }); break;
    case "reach": A2.push(down(-1)); A2.push({ s: S(1), e: lerp2([cx + 118, torsoTop + 150], [cx + 170, torsoTop + 60], r), h: lerp2([cx + 128, torsoTop + 262], [cx + 275, torsoTop + 70], r), front: false }); break;
    case "talk": A2.push(down(-1)); A2.push({ s: S(1), e: [cx + 160, torsoTop + 110], h: [cx + 200 + 18 * (o.talk ?? 0), torsoTop - 10], front: false }); break;
    case "yawn": A2.push(down(-1)); A2.push({ s: S(1), e: [cx + 150, torsoTop + 120], h: [cx + 40, hc + 70], front: true }); break;
    case "stretch": for (const s of [-1, 1]) A2.push({ s: S(s), e: [cx + s * 150, torsoTop - 40], h: [cx + s * 170, torsoTop - 200], front: false }); break;
    case "tuck": for (const s of [-1, 1]) A2.push({ s: S(s), e: [cx + s * 92, torsoTop + 140], h: [cx + s * 40, torsoTop + 200], front: true }); break;
    default: A2.push(down(-1), down(1));
  }
  for (const a of A2) if (!a.front) arm(p, a.s, a.e, a.h, brace);
  // torso: alubia blanca (o camisón de época)
  const T: Blob = { a: 92, b: (hipY + 20 - torsoTop) / 2, nTop: 2.2, nBot: 2.6, egg: 0.12, asym: 0, rot: 0, noise: 0.004, seed: 3 };
  const tp = blobPts(cx, (hipY + 20 + torsoTop) / 2, T);
  if (o.gown) {
    const bot = mode === "sit" ? hipY + 60 : hipY + 150;
    const gp: P2[] = [[cx - 86, torsoTop + 20], [cx + 86, torsoTop + 20], [cx + 128, bot], [cx - 128, bot]];
    p.gradFill(gp, o.gown, "#c7b48e", light);
    p.poly(gp, null, OW);
    p.stroke([[cx, torsoTop + 30], [cx, torsoTop + 120]], 5, "#b59f74");
  } else {
    p.gradFill(tp, WHITE, WHITE_SH, light);
    p.inkRing(tp, OW, thick);
  }
  for (const a of A2) if (a.front) arm(p, a.s, a.e, a.h, brace);
  if (arms === "candle") candle(p, A2[1].h, o.flame ?? 1);
  if (arms === "book") book(p, cx, torsoTop + 150);
  if (arms === "phone") phone(p, A2[1].h);
  // ---- cabeza ----
  const ht = A + (o.headTilt ?? 0);
  p.rot = ht ? [rad(ht), cx, torsoTop + 10] : null;
  if (o.bonnet) bonnet(p, cx, hc, o.bonnet);
  const H: Blob = { a: headR, b: headR * 0.97, nTop: 2, nBot: 2.1, egg: -0.03, asym: 0, rot: 0, noise: 0.004, seed: 5 };
  const hp = blobPts(cx, hc, H);
  p.shadedFill(hp, WHITE, WHITE_SH, light, headR, 0.4, 1.0, 1.3);
  p.inkRing(hp, OW, thick);
  // mejillas
  if (o.expr === "happy" || o.expr === "wink" || o.expr === "smile") for (const s of [-1, 1]) p.ell(cx + s * 92, hc + 40, 22, 13, "rgba(255,140,150,0.45)", 0);
  face(p, cx, hc, o);
  if (o.cap) nightcap(p, cx, hc - headR, o.cap);
  p.rot = null;
};

/** iconos sueltos dibujados con la misma tinta (para tarjetas 2D de la composición) */
export { INK };
