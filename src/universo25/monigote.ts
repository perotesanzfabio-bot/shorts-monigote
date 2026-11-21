// Monigote Curioso para "Le dieron el paraíso a unos ratones… y se extinguieron".
// Copia ampliada de src/stanford/monigote.ts (no se toca el original). Añade: planos en las manos, móvil (sentado),
// la mano gigante que suelta ratones y los RATONES del canal (drawMouse / drawPup), mismo trazo plano con tinta.
// Canvas de diseño 600x1000, suelas en y=975. Ratón: canvas 400x300, patas en y=285, mirando a la derecha.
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

export type MExpr = "neutral" | "awake" | "tired" | "shock" | "sleep" | "happy" | "talk" | "worried" | "smile" | "dazed" | "sad" | "proud" | "effort" | "doubt" | "angry" | "wink" | "scream" | "smug";
export type MArms = "down" | "belly" | "shrug" | "lift" | "beer" | "chop" | "cheer" | "point" | "walk" | "cane" | "wave" | "baton" | "cower" | "whisper" | "head" | "book" | "lens" | "money" | "plans" | "phone";
export type MOpts = {
  expr?: MExpr; arms?: MArms; mode?: "stand" | "sit"; blink?: number; look?: number; headTilt?: number; tilt?: number;
  moustache?: string | null; talk?: number; k?: number; walk?: number; belly?: number; glasses?: boolean; light?: number; bracelets?: boolean;
  outfit?: "guard" | "prisoner" | "coat" | null; num?: string; shades?: boolean; lensK?: number;
};

const OW = 11;

let SLEEVE: string | null = null, SLEEVE_K = 0.45;
const arm = (p: Pen, s: P2, e: P2, h: P2, bracelet: boolean) => {
  const pts = quad(s, e, h);
  p.line(pts, WHITE, 30, true);
  if (SLEEVE) p.line(pts.slice(0, Math.round(pts.length * SLEEVE_K)), SLEEVE, 40, true);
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
  angry: { eyes: ["dot", "dot"], brow: [16, -8], mouth: "teeth" },
  wink: { eyes: ["dot", "closed"], brow: [-12, -6], mouth: "grin" },
  scream: { eyes: ["wide", "wide"], brow: [-20, -14], mouth: "scream" },
  smug: { eyes: ["half", "half"], brow: [6, -10], mouth: "smirk" },
};

const face = (p: Pen, cx: number, cy: number, o: MOpts) => {
  const F = FACES[o.expr ?? "neutral"], look = o.look ?? 0, lid = o.blink ?? 0;
  const ex = 50, ey = cy - 6, mx = cx + look * 12, my = cy + 62;
  if (o.shades) {
    for (const sd of [-1, 1]) {
      const x = cx + sd * ex;
      p.poly([[x - 44, ey - 26], [x + 44, ey - 26], [x + 38, ey + 14], [x + 14, ey + 28], [x - 14, ey + 28], [x - 38, ey + 14]], "#1a2036", 7);
      p.poly([[x - 30, ey - 18], [x - 14, ey - 18], [x - 30, ey + 6]], "rgba(190,220,255,0.75)", 0);
    }
    p.stroke([[cx - ex + 44, ey - 18], [cx + ex - 44, ey - 18]], 8);
  } else {
    eye(p, F.eyes[0], cx - ex, ey, -1, look, lid);
    eye(p, F.eyes[1], cx + ex, ey, 1, look, lid);
  }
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
    case "scream": p.ell(mx, my + 18, 34, 46, "#5a1e28", 8); p.ell(mx, my + 44, 20, 12, "#e86e78", 0); break;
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
    case "baton": {
      A2.push({ s: S(-1), e: [cx - 170, torsoTop + 130], h: [cx - 96, hipY - 40], front: false });
      A2.push({ s: S(1), e: lerp2([cx + 118, torsoTop + 150], [cx + 205, torsoTop + 120], k), h: lerp2([cx + 128, torsoTop + 262], [cx + 165, torsoTop + 10], k), front: false });
      break;
    }
    case "cower": for (const s of [-1, 1]) A2.push({ s: S(s), e: [cx + s * 150, torsoTop + 130], h: [cx + s * 58, torsoTop + 20], front: true }); break;
    case "whisper":
      A2.push({ s: S(-1), e: [cx - 150, torsoTop + 140], h: [cx - 70, torsoTop + 175], front: true });
      A2.push({ s: S(1), e: [cx + 178, torsoTop + 70], h: [cx + 122, torsoTop - 78], front: true });
      break;
    case "head": for (const s of [-1, 1]) A2.push({ s: S(s), e: [cx + s * 205, torsoTop - 10], h: [cx + s * 150, torsoTop - 195 + 10 * Math.sin((o.talk ?? 0) * 9 + s)], front: false }); break;
    case "book": for (const s of [-1, 1]) A2.push({ s: S(s), e: [cx + s * 150, torsoTop + 175], h: [cx + s * 96, torsoTop + 150], front: true }); break;
    case "lens": A2.push(down(-1)); break;
    case "plans": for (const s of [-1, 1]) A2.push({ s: S(s), e: [cx + s * 150, torsoTop + 170], h: [cx + s * 118, torsoTop + 120], front: true }); break;
    case "phone": A2.push({ s: S(-1), e: [cx - 140, torsoTop + 170], h: [cx - 40, torsoTop + 215], front: true }); A2.push({ s: S(1), e: [cx + 150, torsoTop + 170], h: [cx + 44, torsoTop + 150], front: true }); break;
    case "money": A2.push(down(-1)); A2.push({ s: S(1), e: [cx + 175, torsoTop + 140], h: [cx + 150, torsoTop + 60], front: false }); break;
    default: A2.push(down(-1), down(1));
  }
  const outfit = o.outfit ?? null;
  SLEEVE = outfit === "guard" ? "#c9ad6e" : outfit === "prisoner" ? "#ece3cc" : outfit === "coat" ? "#eef2fa" : null;
  SLEEVE_K = outfit === "coat" ? 0.8 : 0.42;
  for (const a of A2) if (!a.front) arm(p, a.s, a.e, a.h, brace);
  if (arms === "baton") baton(p, A2[1].h, rad(100 + (-235) * k));
  if (arms === "money") bill(p, A2[1].h);
  if (arms === "lift") dumbbell(p, A2[1].h, rad(8));
  if (arms === "cane") cane(p, A2[1].h);
  // torso (con barriga opcional)
  const bl = o.belly ?? 0;
  const T: Blob = { a: 92 + 26 * bl, b: (hipY + 20 - torsoTop) / 2, nTop: 2.2, nBot: 2.6 - 0.5 * bl, egg: 0.12 + 0.1 * bl, asym: 0, rot: 0, noise: 0.004, seed: 3 };
  const tp = blobPts(cx, (hipY + 20 + torsoTop) / 2, T);
  if (outfit === "prisoner" || outfit === "coat") {
    // bata hasta las rodillas (preso: con número; laboratorio: solapas y bolígrafos)
    const pr = outfit === "prisoner", hem = hipY + (pr ? 115 : 150), wb = pr ? 128 : 136;
    const sm: P2[] = [...quad([cx - 86, torsoTop + 30], [cx - 96, torsoTop - 6], [cx, torsoTop - 4], 8), ...quad([cx, torsoTop - 4], [cx + 96, torsoTop - 6], [cx + 86, torsoTop + 30], 8).slice(1),
      [cx + 100 + 22 * bl, hipY - 60], [cx + wb, hem], ...quad([cx + wb, hem], [cx, hem + 22], [cx - wb, hem], 10).slice(1), [cx - 100 - 22 * bl, hipY - 60]];
    p.gradFill(sm, pr ? "#ece3cc" : "#eef2fa", pr ? "#b8ad92" : "#b9c4dc", light);
    p.inkRing(sm, OW, thick);
    if (pr) {
      const g = p.g; g.save(); g.font = "64px Anton, Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
      const [nx, ny] = p.P(cx, torsoTop + 120); g.fillStyle = INK; g.fillText(o.num ?? "819", nx, ny); g.restore();
      p.stroke([[cx - 70, torsoTop + 72], [cx + 70, torsoTop + 72]], 5, "rgba(36,23,38,0.5)");
    } else {
      p.stroke([[cx - 60, torsoTop - 2], [cx - 8, torsoTop + 150], [cx - 8, hem + 10]], 7);
      p.stroke([[cx + 60, torsoTop - 2], [cx + 8, torsoTop + 150]], 7);
      p.poly([[cx + 40, torsoTop + 90], [cx + 92, torsoTop + 90], [cx + 92, torsoTop + 130], [cx + 40, torsoTop + 130]], null, 6);
      p.band([[cx + 54, torsoTop + 70], [cx + 54, torsoTop + 100]], BLUE, 10, 3, "round");
      p.band([[cx + 72, torsoTop + 66], [cx + 72, torsoTop + 100]], "#e0533d", 10, 3, "round");
    }
  } else if (outfit === "guard") {
    p.gradFill(tp, "#c9ad6e", "#8f7a48", light);
    p.clip(tp, () => {
      p.poly([[cx - 160, hipY - 52], [cx + 160, hipY - 52], [cx + 160, hipY - 22], [cx - 160, hipY - 22]], "#4a3020", 0);
      p.poly([[cx - 16, hipY - 56], [cx + 16, hipY - 56], [cx + 16, hipY - 18], [cx - 16, hipY - 18]], "#e8c45a", 5);
      p.stroke([[cx, torsoTop + 10], [cx, hipY - 56]], 5, "rgba(36,23,38,0.45)");
    });
    p.inkRing(tp, OW, thick);
    p.stroke([[cx - 58, torsoTop + 6], [cx, torsoTop + 62], [cx + 58, torsoTop + 6]], 7);
    // placa (estrella)
    const st: P2[] = []; for (let i = 0; i < 10; i++) { const a = rad(-90 + i * 36), r = i % 2 ? 13 : 30; st.push([cx - 48 + r * Math.cos(a), torsoTop + 105 + r * Math.sin(a)]); }
    p.poly(st, "#ffd23f", 5);
    p.poly([[cx + 26, torsoTop + 84], [cx + 74, torsoTop + 84], [cx + 74, torsoTop + 124], [cx + 26, torsoTop + 124]], null, 5);
  } else {
    p.gradFill(tp, WHITE, WHITE_SH, light);
    p.inkRing(tp, OW, thick);
  }
  for (const a of A2) if (a.front) arm(p, a.s, a.e, a.h, brace);
  if (arms === "beer") beer(p, A2[1].h);
  if (arms === "whisper") { clipboard(p, A2[0].h); p.ell(A2[0].h[0], A2[0].h[1], 25, 25, WHITE, OW * 0.8); }
  if (arms === "plans") { plans(p, cx, torsoTop + 120); for (const a of A2) p.ell(a.h[0], a.h[1], 25, 25, WHITE, OW * 0.8); }
  if (arms === "phone") { phone(p, A2[1].h); }
  if (arms === "book") { book(p, cx, torsoTop + 130); for (const a of A2) p.ell(a.h[0], a.h[1], 25, 25, WHITE, OW * 0.8); }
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
  if (outfit === "prisoner") {
    // gorro de media
    p.clip(hp, () => p.ell(cx, hc - headR * 1.02, headR * 1.1, headR * 0.5, "#5d6378", 0));
    p.arc(cx, hc - headR * 1.02, headR * 1.1, headR * 0.5, 15, 165, 8);
    p.inkRing(hp, OW, thick);
  }
  if (arms === "lens") {
    p.rot = A ? [rad(A), cx, hipY] : null;
    const lk = o.lensK ?? 1, L = lerp2([cx + 150, torsoTop + 80], [cx + 50, hc - 6], lk), h: P2 = [L[0] + 60, L[1] + 120];
    arm(p, S(1), [cx + 205, torsoTop + 120], h, brace);
    p.band([h, [L[0] + 40, L[1] + 62]], "#7a4a2a", 22, 5, "round");
    p.ell(L[0], L[1], 78, 78, "rgba(200,230,255,0.35)", 0);
    if (lk > 0.85) p.ell(L[0] + (o.look ?? 0) * 12, L[1] + 4, 26, 36, INK, 0);
    p.ell(L[0], L[1], 78, 78, null, 0);
    p.arc(L[0], L[1], 78, 78, 0, 360, 16, "#e8c45a"); p.arc(L[0], L[1], 86, 86, 0, 360, 6); p.arc(L[0], L[1], 70, 70, 0, 360, 5);
    p.stroke([[L[0] - 40, L[1] - 30], [L[0] - 18, L[1] - 50]], 8, "rgba(255,255,255,0.8)");
    p.ell(h[0], h[1], 25, 25, WHITE, OW * 0.8);
  }
  SLEEVE = null;
  p.rot = null;
};

/** porra negra en la mano h, con ángulo ang */
const baton = (p: Pen, h: P2, ang: number) => {
  const d: P2 = [Math.cos(ang), Math.sin(ang)];
  p.band([[h[0] - d[0] * 40, h[1] - d[1] * 40], [h[0] + d[0] * 170, h[1] + d[1] * 170]], "#1d1f2b", 24, 5, "round");
  p.band([[h[0] + d[0] * 150, h[1] + d[1] * 150], [h[0] + d[0] * 165, h[1] + d[1] * 165]], "#5a5f73", 26, 3, "round");
  p.ell(h[0], h[1], 25, 25, WHITE, OW * 0.8);
};
/** billete de dólar */
const bill = (p: Pen, h: P2) => {
  p.poly([[h[0] - 10, h[1] - 90], [h[0] + 110, h[1] - 110], [h[0] + 120, h[1] - 40], [h[0], h[1] - 20]], "#8fd18f", 6);
  p.ell(h[0] + 58, h[1] - 64, 22, 22, "#5fae5f", 4);
  p.ell(h[0], h[1], 25, 25, WHITE, OW * 0.8);
};
/** carpeta con pinza */
const clipboard = (p: Pen, h: P2) => {
  p.poly([[h[0] - 70, h[1] - 120], [h[0] + 60, h[1] - 120], [h[0] + 60, h[1] + 50], [h[0] - 70, h[1] + 50]], "#a87a4a", 6);
  p.poly([[h[0] - 56, h[1] - 104], [h[0] + 46, h[1] - 104], [h[0] + 46, h[1] + 36], [h[0] - 56, h[1] + 36]], "#fffaf0", 4);
  for (let i = 0; i < 4; i++) p.stroke([[h[0] - 44, h[1] - 80 + i * 28], [h[0] + 32, h[1] - 80 + i * 28]], 5, "rgba(36,23,38,0.5)");
  p.poly([[h[0] - 26, h[1] - 132], [h[0] + 16, h[1] - 132], [h[0] + 16, h[1] - 108], [h[0] - 26, h[1] - 108]], "#b9c2d6", 5);
};
/** libro de estudio cerrado, con la portada hacia cámara */
const book = (p: Pen, x: number, y: number) => {
  p.poly([[x - 112, y - 140], [x + 112, y - 140], [x + 112, y + 120], [x - 112, y + 120]], "#fffaf0", 7);
  p.poly([[x - 104, y - 150], [x + 104, y - 150], [x + 104, y + 108], [x - 104, y + 108]], BLUE, 7);
  p.poly([[x - 76, y - 110], [x + 76, y - 110], [x + 76, y - 40], [x - 76, y - 40]], "#fffaf0", 5);
  const g = p.g; g.save(); g.font = "40px Anton, Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  const [tx, ty] = p.P(x, y - 75); g.fillStyle = INK; g.fillText("EXAMEN", tx, ty); g.restore();
  p.stroke([[x - 60, y + 10], [x + 60, y + 10]], 6, "rgba(255,255,255,0.7)"); p.stroke([[x - 60, y + 40], [x + 30, y + 40]], 6, "rgba(255,255,255,0.7)");
};

/** planos azules de la caja, sujetos con las dos manos */
const plans = (p: Pen, x: number, y: number) => {
  p.poly([[x - 140, y - 110], [x + 140, y - 118], [x + 146, y + 80], [x - 136, y + 88]], "#2a5db0", 7);
  const W = "rgba(255,255,255,0.85)";
  p.stroke([[x - 90, y - 50], [x + 30, y - 70], [x + 100, y - 30], [x - 20, y - 10], [x - 90, y - 50]], 5, W);
  p.stroke([[x - 90, y - 50], [x - 90, y + 30], [x - 20, y + 50], [x + 100, y + 10], [x + 100, y - 30]], 5, W);
  p.stroke([[x - 20, y - 10], [x - 20, y + 50]], 5, W);
  for (let i = 0; i < 4; i++) p.stroke([[x - 110 + i * 10, y + 66], [x - 60 + i * 10, y + 66]], 3, W);
  p.stroke([[x + 40, y + 62], [x + 120, y + 56]], 4, W);
};
/** móvil con la pantalla encendida */
const phone = (p: Pen, h: P2) => {
  p.poly([[h[0] - 46, h[1] - 150], [h[0] + 46, h[1] - 150], [h[0] + 46, h[1] + 20], [h[0] - 46, h[1] + 20]], "#1d1f2b", 7);
  p.poly([[h[0] - 36, h[1] - 138], [h[0] + 36, h[1] - 138], [h[0] + 36, h[1] + 6], [h[0] - 36, h[1] + 6]], "#bfe3ff", 0);
  p.ell(h[0], h[1], 25, 25, WHITE, OW * 0.8);
};
/** la mano gigante del científico, bajando desde arriba (k=0 arriba, fuera; k=1 abajo). hold: lleva un ratón por la cola */
export const drawHand = (p: Pen, k: number, hold: boolean, sway = 0) => {
  const hx = 300 + sway, hy = -120 + 640 * k;
  const pts = quad([hx + 40, -400], [hx + 30, (hy - 400) / 2], [hx, hy]);
  p.line(pts, "#eef2fa", 120, true);
  const n = pts.length - 1;
  p.line(pts.slice(Math.round(n * 0.78)), WHITE, 84, true);
  p.band([pts[Math.round(n * 0.84)], pts[Math.round(n * 0.92)]], BLUE, 96, 6, "butt");
  if (hold) {
    // ratón colgando de la cola (boca abajo)
    const g = p.g; g.save(); g.translate(hx - 10, hy + 70); g.rotate(Math.PI / 2 + 0.15 * Math.sin(sway * 0.1)); g.scale(0.75, 0.75); g.translate(-30, -230);
    drawMouse(new Pen(g), { pose: "stand", expr: "happy", look: 0.3 }); g.restore();
  }
  p.ell(hx, hy, 70, 66, WHITE, OW);
  for (const s of [-1, 0, 1]) p.ell(hx + s * 40, hy + 52, 22, 26, WHITE, OW * 0.8);
};

// =====================================================================================================
// RATÓN del canal. Canvas 400x300, patas en y=285, mira a la derecha.
// =====================================================================================================
export type MouseOpts = {
  pose?: "stand" | "walk" | "up" | "fight" | "groom" | "pose" | "eat" | "run" | "lie";
  expr?: MExpr; look?: number; blink?: number; w?: number; k?: number; headTilt?: number;
  crown?: boolean; sweat?: number; female?: boolean; shiny?: boolean; grey?: number; tail?: number;
};
const PINK = "#f2a2b2", PINK_D = "#e07d93";
const MOW = 9;
export const drawMouse = (p: Pen, o: MouseOpts) => {
  const pose = o.pose ?? "stand", light = rad(-120), thick = thickAngle(light), k = o.k ?? 0, w = o.w ?? 0;
  const gr = o.grey ?? 0;
  const body = gr > 0 ? `rgb(${Math.round(251 - 80 * gr)},${Math.round(250 - 76 * gr)},${Math.round(246 - 60 * gr)})` : WHITE;
  const bodySh = gr > 0 ? "#9aa0b4" : WHITE_SH;
  const upright = pose === "up" || pose === "fight" || pose === "groom" || pose === "pose" || pose === "eat";
  const run = pose === "run", walk = pose === "walk" || run;
  const bob = walk ? -6 * Math.abs(Math.cos(w)) : 0;
  p.rot = null;
  // ---- cuerpo / cabeza: posiciones ----
  let bx = 175, by = 205 + bob, ba = 98, bb = 70, hx = 282, hy = 148 + bob;
  if (upright) { bx = 190; by = 210; ba = 64; bb = 76; hx = 206; hy = 120; }
  if (run) { bx = 170; by = 210 + bob; ba = 112; bb = 60; hx = 296; hy = 168 + bob; }
  if (pose === "lie") { bx = 190; by = 238; ba = 110; bb = 48; hx = 300; hy = 216; }
  // ---- cola ----
  const tw = o.tail ?? Math.sin(w * 0.5) * 0.4;
  const t0: P2 = upright ? [bx - 40, by + 70] : [bx - ba + 12, by + 10];
  const tail = upright ? quad(t0, [40, 300 - tw * 20], [18, 236 + tw * 30], 16) : quad(t0, [t0[0] - 70, t0[1] + 70 + tw * 20], [16, t0[1] - 30 + tw * 50], 16);
  p.line(tail, PINK, 11, true);
  // ---- patas traseras / delanteras ----
  const foot = (x: number, y: number) => p.ell(x, y, 22, 11, PINK, MOW * 0.7);
  const limb = (a: P2, b: P2) => { p.line([a, b], body, 20, true); };
  if (upright) {
    for (const s of [-1, 1]) { limb([bx + s * 26, by + 60], [bx + s * 30 + 6, 276]); foot(bx + s * 30 + 16, 280); }
  } else if (pose === "lie") {
    foot(bx - 70, 280); foot(bx + 60, 282);
  } else {
    const legs: [number, number][] = [[bx - 62, 1], [bx - 30, -1], [bx + 48, -1], [bx + 76, 1]];
    for (const [x, s] of legs) {
      const ph = walk ? Math.sin(w + (s > 0 ? 0 : Math.PI) + (x > bx ? Math.PI / 2 : 0)) : 0;
      const sp = run ? 34 : 18, lift = walk ? Math.max(0, Math.cos(w + (s > 0 ? 0 : Math.PI))) * 10 : 0;
      limb([x, by + 30], [x + ph * sp, 272 - lift]); foot(x + ph * sp + 10, 278 - lift);
    }
  }
  // ---- cuerpo ----
  const Bb: Blob = { a: ba, b: bb, nTop: 2.1, nBot: 2.3, egg: upright ? 0.18 : 0.1, asym: 0, rot: 0, noise: 0.004, seed: 8 };
  const bp = blobPts(bx, by, Bb);
  p.gradFill(bp, body, bodySh, light);
  p.inkRing(bp, MOW, thick);
  if (upright) p.ell(bx + 8, by + 18, ba * 0.55, bb * 0.6, "rgba(255,236,240,0.55)", 0);
  if (o.shiny) { p.stroke(quad([bx - ba * 0.6, by - bb * 0.5], [bx - ba * 0.2, by - bb * 0.9], [bx + ba * 0.2, by - bb * 0.82]), 9, "rgba(255,255,255,0.95)"); }
  // ---- brazos (patitas delanteras) en vertical ----
  const paw = (x: number, y: number) => p.ell(x, y, 15, 14, PINK, MOW * 0.7);
  const arms: [P2, P2][] = [];
  if (pose === "up") arms.push([[bx - 20, by - 40], [bx + 30, by - 10]], [[bx + 30, by - 40], [bx + 62, by - 6]]);
  if (pose === "eat") arms.push([[bx - 10, by - 50], [hx + 30, hy + 64]], [[bx + 34, by - 50], [hx + 52, hy + 62]]);
  if (pose === "fight") {
    const a = k, b = 1 - k;
    arms.push([[bx + 10, by - 48], [bx + 70 + 70 * a, by - 70]], [[bx + 34, by - 46], [bx + 70 + 70 * b, by - 40]]);
  }
  if (pose === "groom") arms.push([[bx - 10, by - 48], [bx + 40, by - 20]], [[bx + 30, by - 50], [hx + 20 + 30 * Math.sin(k * Math.PI * 2), hy - 40 + 14 * Math.cos(k * Math.PI * 2)]]);
  if (pose === "pose") arms.push([[bx - 20, by - 46], [bx - 58, by + 2]], [[bx + 30, by - 50], [bx + 96, by - 96]]);
  // ---- orejas (detrás de la cabeza) ----
  const ht = o.headTilt ?? 0;
  p.rot = ht ? [rad(ht), hx - 20, hy + 50] : null;
  const ears: [number, number, number][] = [[hx - 50, hy - 52, 42], [hx + 28, hy - 64, 44]];
  for (const [ex, ey, r] of ears) { p.ell(ex, ey, r, r, body, MOW); p.ell(ex + 3, ey + 3, r * 0.6, r * 0.6, PINK, 0); }
  if (o.female) { const [ex, ey] = [hx + 28, hy - 64]; for (const s of [-1, 1]) p.poly([[ex, ey - 30], [ex + s * 36, ey - 54], [ex + s * 36, ey - 10]], "#e8508a", MOW * 0.6); p.ell(ex, ey - 30, 10, 10, "#e8508a", MOW * 0.6); }
  // ---- cabeza ----
  const Hb: Blob = { a: 70, b: 64, nTop: 2, nBot: 2.1, egg: -0.04, asym: 0, rot: 0, noise: 0.004, seed: 9 };
  const hp = blobPts(hx, hy, Hb);
  // hocico hacia la derecha
  const sn: P2 = [hx + 56, hy + 18];
  p.ell(sn[0], sn[1], 36, 28, body, MOW);
  p.shadedFill(hp, body, bodySh, light, 70, 0.4, 1.0, 1.3);
  p.inkRing(hp, MOW, thick);
  p.ell(sn[0] - 4, sn[1] + 1, 32, 24, body, 0);
  p.ell(sn[0] + 32, sn[1] - 4, 12, 10, PINK_D, MOW * 0.55);
  for (const s of [-1, 0, 1]) { p.stroke([[sn[0] + 16, sn[1] + 6 + s * 6], [sn[0] + 66, sn[1] + 2 + s * 18]], 3, "rgba(36,23,38,0.75)"); }
  if (o.expr === "happy" || o.expr === "smile" || o.expr === "proud" || o.female) p.ell(hx + 34, hy + 24, 14, 9, "rgba(255,120,140,0.5)", 0);
  // cara: la misma de los monigotes, a escala
  const g = p.g; g.save();
  const [fx, fy] = p.P(hx + 10, hy - 6); g.translate(fx, fy); if (ht) g.rotate(rad(ht)); g.scale(0.5, 0.5);
  const sub = new Pen(g);
  face(sub, 0, 0, { expr: o.expr ?? "neutral", look: o.look ?? 0.5, blink: o.blink ?? 0 });
  if (o.female) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) sub.stroke([[s * 50 + s * 6 + i * 8 - 8, -26], [s * 50 + s * 14 + i * 12 - 12, -46]], 6);
  g.restore();
  if (o.crown) {
    const cx0 = hx - 6, cy0 = hy - 70;
    p.poly([[cx0 - 46, cy0 + 10], [cx0 - 52, cy0 - 40], [cx0 - 24, cy0 - 14], [cx0, cy0 - 50], [cx0 + 24, cy0 - 14], [cx0 + 52, cy0 - 40], [cx0 + 46, cy0 + 10]], "#ffd23f", MOW * 0.8);
    for (const x of [-26, 0, 26]) p.ell(cx0 + x, cy0 - 2, 6, 6, "#e0533d", 0);
  }
  if (o.sweat) for (let i = 0; i < 3; i++) {
    const t = (o.sweat * 1.7 + i / 3) % 1, x = hx - 80 + i * 70 + (i - 1) * 40 * t, y = hy - 80 - 20 * Math.sin(t * Math.PI) + t * 40;
    p.poly(quad([x, y - 22], [x + 18, y + 6], [x, y + 12]).concat(quad([x, y + 12], [x - 18, y + 6], [x, y - 22])), "#9cd2ff", MOW * 0.55);
  }
  p.rot = null;
  // ---- patitas delanteras por delante ----
  for (const [a, b] of arms) { p.line(quad(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 10], b, 8), body, 18, true); paw(b[0], b[1]); }
  if (pose === "groom") { const [, b] = arms[1]; p.poly([[b[0] - 6, b[1] - 40], [b[0] + 8, b[1] - 40], [b[0] + 8, b[1] + 30], [b[0] - 6, b[1] + 30]], "#e8508a", MOW * 0.6); for (let i = 0; i < 6; i++) p.stroke([[b[0] + 8, b[1] - 34 + i * 11], [b[0] + 22, b[1] - 34 + i * 11]], 4); paw(b[0], b[1]); }
  if (pose === "eat") { p.ell(hx + 42, hy + 52, 16, 12, "#c8913e", MOW * 0.6); paw(hx + 30, hy + 64); paw(hx + 52, hy + 62); }
};

/** cría recién nacida: judía rosa con los ojos cerrados (canvas 400x300) */
export const drawPup = (p: Pen, o: { sad?: boolean; t?: number }) => {
  const light = rad(-120), thick = thickAngle(light), wig = Math.sin((o.t ?? 0) * 0.3) * 4;
  p.rot = null;
  p.line(quad([120, 250], [80, 270], [70, 240]), PINK, 8, true);
  const B: Blob = { a: 86, b: 52, nTop: 2.2, nBot: 2.4, egg: 0.1, asym: 0, rot: 0, noise: 0.004, seed: 12 };
  const bp = blobPts(200, 236 + wig, B);
  p.gradFill(bp, "#ffd3dc", "#e9a5b5", light); p.inkRing(bp, MOW, thick);
  p.ell(268, 220 + wig, 20, 18, "#ffd3dc", MOW * 0.7);
  p.ell(282, 216 + wig, 6, 5, PINK_D, 0);
  p.arc(240, 216 + wig, 9, 5, 20, 160, 4); p.arc(262, 212 + wig, 8, 5, 20, 160, 4);
  if (o.sad) { p.ell(236, 228 + wig, 4, 7, "#9cd2ff", 2); p.arc(252, 238 + wig, 7, 4, 200, 340, 3); }
  for (const x of [170, 220]) p.ell(x, 282, 12, 6, PINK, MOW * 0.5);
};

/** sombra en la pared: el monigote (k=0) que se convierte en monstruo (k=1). Mismo espacio 600x1000, relleno plano */
export const drawShadow = (p: Pen, k: number, col = "#0c1230", eyes = 0) => {
  const cx = 300, sole = 975, sc = 1 + 0.45 * k, X = (x: number) => cx + (x - cx) * sc, Y = (y: number) => sole + (y - sole) * sc;
  const P = (x: number, y: number): P2 => [X(x), Y(y)];
  const hipY = 700, torsoTop = 450, hc = 318, R = 150 + 20 * k;
  // piernas
  for (const s of [-1, 1]) p.line([P(cx + s * 38, hipY), P(cx + s * (46 + 20 * k), 840), P(cx + s * (52 + 34 * k), sole - 20)], col, 34 * sc + 20 * k, false);
  // brazos: de colgando a garras arriba
  for (const s of [-1, 1]) {
    const h = lerp2([cx + s * 128, torsoTop + 262], [cx + s * 250, torsoTop - 170], k), e = lerp2([cx + s * 118, torsoTop + 150], [cx + s * 230, torsoTop + 30], k);
    p.line(quad(P(cx + s * 72, torsoTop + 42), P(e[0], e[1]), P(h[0], h[1])), col, 30 * sc + 16 * k, false);
    p.ell(X(h[0]), Y(h[1]), 26 * sc, 26 * sc, col, 0);
    if (k > 0.05) for (let j = -1; j <= 1; j++) { const a = rad(-90 + s * 25 + j * 30); const b = P(h[0], h[1]);
      p.poly([[b[0] + 18 * Math.cos(a + 1.4), b[1] + 18 * Math.sin(a + 1.4)], [b[0] + 70 * k * sc * Math.cos(a), b[1] + 70 * k * sc * Math.sin(a)], [b[0] + 18 * Math.cos(a - 1.4), b[1] + 18 * Math.sin(a - 1.4)]], col, 0); }
  }
  // torso (más ancho y con púas en la espalda)
  p.ell(cx, Y((hipY + 20 + torsoTop) / 2), (92 + 60 * k) * sc, ((hipY + 20 - torsoTop) / 2) * sc, col, 0);
  // cabeza con cuernos
  p.ell(cx, Y(hc), R * sc, R * 0.97 * sc, col, 0);
  if (k > 0.02) for (const s of [-1, 1]) p.poly([P(cx + s * 70, hc - 120), P(cx + s * (150 + 40 * k), hc - 150 - 170 * k), P(cx + s * 125, hc - 70)], col, 0);
  if (k > 0.02) for (let i = 0; i < 5; i++) { const a = rad(200 + i * 35); p.poly([P(cx + R * 0.95 * Math.cos(a - 0.2), hc + R * 0.95 * Math.sin(a - 0.2)), P(cx + (R + 70 * k) * Math.cos(a), hc + (R + 70 * k) * Math.sin(a)), P(cx + R * 0.95 * Math.cos(a + 0.2), hc + R * 0.95 * Math.sin(a + 0.2))], col, 0); }
  // ojos que brillan
  if (eyes > 0) for (const s of [-1, 1]) {
    const e = P(cx + s * 55, hc - 10);
    p.poly([[e[0] - s * 40, e[1] - 14], [e[0] + s * 34, e[1] + 2], [e[0] - s * 30, e[1] + 16]], `rgba(255,214,63,${eyes})`, 0);
  }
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
