// Monigote Curioso para "Tu metabolismo NO se ralentiza a los 30".
// Copia ampliada de src/despertar/monigote.ts (no se toca el original): andar, pesa, caña, encogerse de hombros,
// golpe, barriga, abuelo (bastón, gafas, bigote) y el bebé del canal.
// Canvas de diseño 600x1000, suelas en y=975.
import { Pen, INK, blobPts, thickAngle, Blob } from "../look/toon";

type P2 = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const lerp2 = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const quad = (a: P2, k: P2, b: P2, n = 14): P2[] => {
  const out: P2[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, s = 1 - t; out.push([s * s * a[0] + 2 * s * t * k[0] + t * t * b[0], s * s * a[1] + 2 * s * t * k[1] + t * t * b[1]]); }
  return out;
};

export const WHITE = "#fbfaf6";
export const WHITE_SH = "#d5dbee";
export const BLUE = "#2f7fe0";
export const NAVY = "#14204a";

export type MExpr = "neutral" | "awake" | "tired" | "shock" | "sleep" | "happy" | "talk" | "worried" | "smile" | "dazed" | "sad" | "proud" | "effort" | "doubt";
export type MArms = "down" | "belly" | "shrug" | "lift" | "beer" | "chop" | "cheer" | "point" | "walk" | "cane" | "wave";
export type MOpts = {
  expr?: MExpr; arms?: MArms; mode?: "stand" | "sit"; blink?: number; look?: number; headTilt?: number; tilt?: number;
  moustache?: string | null; talk?: number; k?: number; walk?: number; belly?: number; glasses?: boolean; light?: number; bracelets?: boolean;
};

const OW = 11;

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
  worried: { eyes: ["small", "small"], brow: [-10, 4], mouth: "wave" },
  smile: { eyes: ["dot", "dot"], brow: null, mouth: "smile" },
  dazed: { eyes: ["spiral", "spiral"], brow: null, mouth: "wave" },
  sad: { eyes: ["dot", "dot"], brow: [-12, 6], mouth: "frown" },
  proud: { eyes: ["happy", "happy"], brow: [-8, -10], mouth: "grin" },
  effort: { eyes: ["squeeze", "squeeze"], brow: [6, -6], mouth: "teeth" },
  doubt: { eyes: ["dot", "small"], brow: [-14, 2], mouth: "smirk" },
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
  if (o.glasses) {
    for (const s of [-1, 1]) p.ell(cx + s * ex + look * 6, ey, 36, 32, "rgba(220,235,255,0.25)", 7);
    p.stroke([[cx - ex + 36, ey - 4], [cx + ex - 36, ey - 4]], 7);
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
    case "frown": p.arc(mx, my + 14, 26, 14, 200, 340, 8); break;
    case "grin": p.poly(quad([mx - 40, my - 8], [mx, my + 40], [mx + 40, my - 8]), "#5a1e28", 7); p.stroke([[mx - 34, my - 4], [mx + 34, my - 4]], 9, "#ffffff"); break;
    case "teeth": p.poly([[mx - 34, my - 10], [mx + 34, my - 10], [mx + 30, my + 16], [mx - 30, my + 16]], "#ffffff", 7); p.stroke([[mx - 32, my + 3], [mx + 32, my + 3]], 4); break;
    case "O": p.ell(mx, my + 10, 20, 26, "#5a1e28", 7); break;
    case "talk": { const k = o.talk ?? 0.5; p.ell(mx, my + 2, 18, 6 + 14 * k, "#5a1e28", 7); break; }
    case "wave": { const s: P2[] = []; for (let i = 0; i <= 12; i++) s.push([mx - 22 + i * 3.7, my + 5 * Math.sin(i * 1.25)]); p.stroke(s, 7); break; }
  }
};

/** mancuerna (barra con discos azul marino) en la mano h */
export const dumbbell = (p: Pen, h: P2, ang = 0) => {
  const c = Math.cos(ang), s = Math.sin(ang), P = (x: number, y: number): P2 => [h[0] + x * c - y * s, h[1] + x * s + y * c];
  p.band([P(-95, 0), P(95, 0)], "#b9c2d6", 16, 5, "round");
  for (const x of [-80, -58, 58, 80]) {
    const w = Math.abs(x) > 70 ? 18 : 22, hh = Math.abs(x) > 70 ? 46 : 62;
    p.poly([P(x - w / 2, -hh), P(x + w / 2, -hh), P(x + w / 2, hh), P(x - w / 2, hh)], Math.abs(x) > 70 ? NAVY : "#2f4f9e", 6);
  }
  p.ell(h[0], h[1], 25, 25, WHITE, OW * 0.8);
};

/** caña de cerveza en la mano */
const beer = (p: Pen, h: P2) => {
  const [x, y] = h;
  p.poly([[x - 34, y - 120], [x + 34, y - 120], [x + 28, y + 30], [x - 28, y + 30]], "#f2b234", OW * 0.7);
  p.poly([[x - 40, y - 150], [x + 40, y - 150], [x + 36, y - 112], [x - 36, y - 112]], "#fffaf0", 0);
  for (const [dx, r] of [[-26, 20], [0, 26], [26, 20]] as const) p.ell(x + dx, y - 146, r, 18, "#fffaf0", OW * 0.6);
  p.stroke([[x - 14, y - 90], [x - 14, y + 10]], 7, "rgba(255,255,255,0.55)");
  p.ell(x, y + 6, 25, 25, WHITE, OW * 0.8);
};

/** bastón del abuelo */
const cane = (p: Pen, h: P2) => {
  p.band([[h[0], h[1]], [h[0] + 6, 970]], "#7a4a2a", 18, 5, "round");
  p.band(quad([h[0], h[1]], [h[0] - 10, h[1] - 60], [h[0] - 60, h[1] - 40]), "#7a4a2a", 18, 5, "round");
  p.ell(h[0], h[1], 25, 25, WHITE, OW * 0.8);
};

/** dibuja el monigote completo */
export const drawMonigote = (p: Pen, o: MOpts) => {
  const mode = o.mode ?? "stand", arms = o.arms ?? "down", light = o.light ?? rad(-120), thick = thickAngle(light);
  const brace = o.bracelets ?? true, k = o.k ?? 1, w = o.walk;
  const bob = w !== undefined ? -12 * Math.abs(Math.cos(w)) : 0;
  const sole = 975, hipY = (mode === "sit" ? 770 : 700) + bob, torsoTop = hipY - 250;
  const headR = 150, hc = torsoTop - headR + 18;
  const cx = 300;
  p.rot = null;
  // ---- piernas ----
  if (mode === "sit") {
    for (const s of [-1, 1]) leg(p, [cx + s * 40, hipY], [cx + s * 70, hipY + 90], [cx + s * 70, sole - 20], s);
  } else if (w !== undefined) {
    for (const s of [-1, 1]) {
      const ph = Math.sin(w) * s, lift = Math.max(0, Math.cos(w) * s) * 40;
      leg(p, [cx + s * 30, hipY - 10], [cx + s * 30 + ph * 40, (hipY + sole) / 2 - lift * 0.6], [cx + s * 34 + ph * 70, sole - 22 - lift], s);
    }
  } else {
    for (const s of [-1, 1]) leg(p, [cx + s * 38, hipY - 10], [cx + s * 46, (hipY + sole) / 2], [cx + s * 52, sole - 22], s);
  }
  // ---- cuerpo ----
  const A = o.tilt ?? 0;
  p.rot = A ? [rad(A), cx, hipY] : null;
  const S = (s: number): P2 => [cx + s * 72, torsoTop + 42];
  type Arm = { s: P2; e: P2; h: P2; front: boolean };
  const A2: Arm[] = [];
  const down = (s: number): Arm => ({ s: S(s), e: [cx + s * 118, torsoTop + 150], h: [cx + s * 128, torsoTop + 262], front: false });
  switch (arms) {
    case "belly": for (const s of [-1, 1]) A2.push({ s: S(s), e: [cx + s * 140, torsoTop + 140], h: [cx + s * 46, torsoTop + 200], front: true }); break;
    case "shrug": for (const s of [-1, 1]) A2.push({ s: S(s), e: [cx + s * 150, torsoTop + 80 - 30 * k], h: [cx + s * (190 + 30 * k), torsoTop - 20 * k], front: false }); break;
    case "lift": {
      // curl con la derecha: k=0 abajo, k=1 arriba
      A2.push(down(-1));
      const h = lerp2([cx + 132, torsoTop + 250], [cx + 150, torsoTop - 150], k), e = lerp2([cx + 140, torsoTop + 150], [cx + 190, torsoTop + 30], k);
      A2.push({ s: S(1), e, h, front: false });
      break;
    }
    case "beer": A2.push(down(-1)); A2.push({ s: S(1), e: [cx + 160, torsoTop + 170], h: [cx + 80, torsoTop + 140], front: true }); break;
    case "chop": {
      const h = lerp2([cx + 120, torsoTop - 230], [cx + 270, torsoTop + 230], k), e = lerp2([cx + 170, torsoTop - 80], [cx + 210, torsoTop + 90], k);
      A2.push(down(-1)); A2.push({ s: S(1), e, h, front: false }); break;
    }
    case "cheer": for (const s of [-1, 1]) A2.push({ s: S(s), e: [cx + s * 150, torsoTop - 40], h: [cx + s * 175, torsoTop - 210], front: false }); break;
    case "point": A2.push(down(-1)); A2.push({ s: S(1), e: [cx + 170, torsoTop + 70], h: [cx + 285, torsoTop + 40], front: false }); break;
    case "wave": A2.push(down(-1)); A2.push({ s: S(1), e: [cx + 165, torsoTop + 60], h: [cx + 200 + 25 * Math.sin((o.talk ?? 0) * 6), torsoTop - 120], front: false }); break;
    case "cane": A2.push(down(-1)); A2.push({ s: S(1), e: [cx + 150, torsoTop + 140], h: [cx + 165, torsoTop + 250], front: false }); break;
    case "walk": {
      const sw = w !== undefined ? Math.sin(w) : 0;
      for (const s of [-1, 1]) A2.push({ s: S(s), e: [cx + s * 112 - sw * s * 26, torsoTop + 150], h: [cx + s * 118 - sw * s * 70, torsoTop + 255], front: false });
      break;
    }
    default: A2.push(down(-1), down(1));
  }
  for (const a of A2) if (!a.front) arm(p, a.s, a.e, a.h, brace);
  if (arms === "lift") dumbbell(p, A2[1].h, rad(8));
  if (arms === "cane") cane(p, A2[1].h);
  // torso (con barriga opcional)
  const bl = o.belly ?? 0;
  const T: Blob = { a: 92 + 26 * bl, b: (hipY + 20 - torsoTop) / 2, nTop: 2.2, nBot: 2.6 - 0.5 * bl, egg: 0.12 + 0.1 * bl, asym: 0, rot: 0, noise: 0.004, seed: 3 };
  const tp = blobPts(cx, (hipY + 20 + torsoTop) / 2, T);
  p.gradFill(tp, WHITE, WHITE_SH, light);
  p.inkRing(tp, OW, thick);
  for (const a of A2) if (a.front) arm(p, a.s, a.e, a.h, brace);
  if (arms === "beer") beer(p, A2[1].h);
  // ---- cabeza ----
  const ht = A + (o.headTilt ?? 0);
  p.rot = ht ? [rad(ht), cx, torsoTop + 10] : null;
  const H: Blob = { a: headR, b: headR * 0.97, nTop: 2, nBot: 2.1, egg: -0.03, asym: 0, rot: 0, noise: 0.004, seed: 5 };
  const hp = blobPts(cx, hc, H);
  p.shadedFill(hp, WHITE, WHITE_SH, light, headR, 0.4, 1.0, 1.3);
  p.inkRing(hp, OW, thick);
  if (o.expr === "happy" || o.expr === "smile" || o.expr === "proud") for (const s of [-1, 1]) p.ell(cx + s * 92, hc + 40, 22, 13, "rgba(255,140,150,0.45)", 0);
  if (o.expr === "effort") for (const s of [-1, 1]) p.ell(cx + s * 92, hc + 40, 26, 15, "rgba(255,90,90,0.5)", 0);
  face(p, cx, hc, o);
  if (o.expr === "effort") { p.ell(cx + 130, hc - 60, 12, 18, "#9cd2ff", 4); }
  p.rot = null;
};

/** el bebé del canal: cabezón, sentado, pañal con pulseras azules. Mismo espacio 600x1000 */
export const drawBaby = (p: Pen, o: { expr?: MExpr; arms?: "up" | "down" | "rattle"; t?: number; blink?: number; look?: number }) => {
  const light = rad(-120), thick = thickAngle(light), cx = 300, t = o.t ?? 0;
  p.rot = null;
  // piernas cortitas hacia delante
  for (const s of [-1, 1]) {
    p.line(quad([cx + s * 50, 880], [cx + s * 110, 905], [cx + s * 150, 930]), WHITE, 46, true);
    p.ell(cx + s * 168, 935, 34, 28, WHITE, OW * 0.8);
  }
  // cuerpo + pañal
  const B: Blob = { a: 112, b: 120, nTop: 2.2, nBot: 2.4, egg: 0.2, asym: 0, rot: 0, noise: 0.004, seed: 4 };
  const bp = blobPts(cx, 820, B);
  p.gradFill(bp, WHITE, WHITE_SH, light);
  p.inkRing(bp, OW, thick);
  const dp: P2[] = [[cx - 112, 850], [cx + 112, 850], [cx + 96, 920], [cx, 950], [cx - 96, 920]];
  p.poly(dp, "#eaf3ff", OW * 0.8);
  for (const s of [-1, 1]) p.ell(cx + s * 84, 866, 14, 10, BLUE, 4);
  // brazos
  const wig = Math.sin(t * 0.4) * 14;
  for (const s of [-1, 1]) {
    const up = o.arms === "up" || (o.arms === "rattle" && s === 1);
    const h: P2 = up ? [cx + s * 175, 640 + (s > 0 ? wig : -wig)] : [cx + s * 150, 850];
    const pts = quad([cx + s * 80, 760], [cx + s * 150, up ? 720 : 800], h);
    p.line(pts, WHITE, 30, true);
    const n = pts.length - 1; p.band([pts[Math.round(n * 0.7)], pts[Math.round(n * 0.86)]], BLUE, 34, 5, "butt");
    p.ell(h[0], h[1], 24, 24, WHITE, OW * 0.8);
    if (o.arms === "rattle" && s === 1) {
      p.band([[h[0], h[1]], [h[0] + 10, h[1] - 90]], "#ffd23f", 14, 5, "round");
      p.ell(h[0] + 12, h[1] - 120, 38, 38, "#e0533d", OW * 0.8); p.ell(h[0] + 2, h[1] - 132, 10, 8, "rgba(255,255,255,0.7)", 0);
    }
  }
  // cabezón
  const hc = 540, R = 165;
  const H: Blob = { a: R, b: R * 0.95, nTop: 2, nBot: 2.1, egg: -0.05, asym: 0, rot: 0, noise: 0.004, seed: 6 };
  const hp = blobPts(cx, hc, H);
  p.shadedFill(hp, WHITE, WHITE_SH, light, R, 0.4, 1.0, 1.3);
  p.inkRing(hp, OW, thick);
  // rizo
  const curl: P2[] = []; for (let i = 0; i < 26; i++) { const a = rad(200 + i * 16), r = 34 - i * 1.1; curl.push([cx + 10 + r * Math.cos(a), hc - R - 18 + r * Math.sin(a)]); }
  p.stroke(curl, 9);
  for (const s of [-1, 1]) p.ell(cx + s * 100, hc + 50, 26, 15, "rgba(255,140,150,0.5)", 0);
  // cara de bebé: ojos grandes más abajo
  face(p, cx, hc + 20, { expr: o.expr ?? "happy", blink: o.blink, look: o.look });
  p.rot = null;
};

export { INK };
