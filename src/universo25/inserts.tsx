// Insertos 2D de "Le dieron el paraíso a unos ratones… y se extinguieron", dibujados con el mismo Pen (trazo plano + tinta)
// que los personajes: cuadrícula que se duplica, pantallas partidas (pelea / acicalarse; naturaleza / caja),
// periódico con la "profecía" (y su rotura) y el móvil del final.
import React, { useEffect, useRef } from "react";
import { continueRender, delayRender } from "remotion";
import { Pen } from "../look/toon";
import { drawMouse, MouseOpts } from "./monigote";

const INKC = "#241726", NAVY = "#14204a", CREAM = "#fff6e3", YEL = "#ffd23f", RED = "#d8322a";
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const MONO = "'IBM Plex Mono', monospace";

/** lienzo 1080x1920 que se repinta en cada frame */
const Canvas2D: React.FC<{ draw: (g: CanvasRenderingContext2D) => void; dep: number }> = ({ draw, dep }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const h = delayRender("canvas2d");
    document.fonts.ready.then(() => { const g = ref.current!.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); continueRender(h); });
  });
  return <canvas ref={ref} width={1080} height={1920} data-f={dep} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }} />;
};

// sprites de ratón (canvas 800x600 = diseño 400x300 a 2x)
const SPR = new Map<string, HTMLCanvasElement>();
const spr = (o: MouseOpts) => {
  const k = JSON.stringify(o, (_k, v) => (typeof v === "number" ? Math.round(v * 20) / 20 : v));
  let c = SPR.get(k);
  if (!c) {
    if (SPR.size > 300) SPR.delete(SPR.keys().next().value as string);
    c = document.createElement("canvas"); c.width = 800; c.height = 600;
    const g = c.getContext("2d")!; g.setTransform(2, 0, 0, 2, 0, 0); drawMouse(new Pen(g), o); SPR.set(k, c);
  }
  return c;
};
/** ratón con los pies en (x, y), ancho w (diseño 400 px), dir = 1 mira a la derecha */
const mouse = (g: CanvasRenderingContext2D, o: MouseOpts, x: number, y: number, w: number, dir = 1, rot = 0) => {
  const s = w / 400;
  g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(s * dir, s); g.drawImage(spr(o), -200, -285, 400, 300); g.restore();
};
const rrect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
const panel = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: () => void) => {
  g.save(); rrect(g, x, y, w, h, 34); g.clip(); fill(); g.restore();
  g.save(); rrect(g, x, y, w, h, 34); g.lineWidth = 10; g.strokeStyle = INKC; g.stroke(); g.restore();
};
const tag = (g: CanvasRenderingContext2D, txt: string, x: number, y: number, bg: string, size = 54, rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.font = `${size}px Anton`; g.textAlign = "center"; g.textBaseline = "middle";
  const w = g.measureText(txt).width + 50, h = size * 1.45;
  g.fillStyle = INKC; rrect(g, -w / 2, -h / 2 + 8, w, h, 18); g.fill();
  g.fillStyle = bg; rrect(g, -w / 2, -h / 2, w, h, 18); g.fill(); g.lineWidth = 7; g.strokeStyle = INKC; g.stroke();
  g.fillStyle = INKC; g.fillText(txt, 0, 4); g.restore();
};
const star = (g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, rot = 0) => {
  g.save(); g.translate(x, y); g.rotate(rot); g.beginPath();
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8, rr = i % 2 ? r * 0.45 : r; g.lineTo(rr * Math.cos(a), rr * Math.sin(a)); }
  g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 6; g.strokeStyle = INKC; g.lineJoin = "round"; g.stroke(); g.restore();
};
const sparkle = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  g.save(); g.translate(x, y); g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(0, 0, r, 0); g.quadraticCurveTo(0, 0, 0, r); g.quadraticCurveTo(0, 0, -r, 0); g.quadraticCurveTo(0, 0, 0, -r);
  g.fillStyle = "#fffbe0"; g.fill(); g.lineWidth = 4; g.strokeStyle = INKC; g.stroke(); g.restore();
};
const bgNavy = (g: CanvasRenderingContext2D) => {
  const gr = g.createRadialGradient(540, 700, 100, 540, 900, 1200); gr.addColorStop(0, "#2a3f80"); gr.addColorStop(1, "#0b1228");
  g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
};

// =====================================================================================================
// 1) La población se duplica: cuadros que se multiplican y contador hasta 600
// =====================================================================================================
export const GridInsert: React.FC<{ f: number; a: number; fs: (s: number) => number }> = ({ f, a, fs }) => (
  <Canvas2D dep={f} draw={(g) => {
    bgNavy(g);
    const LV = [26.7, 27.05, 27.4, 27.75, 28.1, 28.45, 28.8].map(fs);
    let lv = 0; LV.forEach((t, i) => { if (f >= t) lv = i; });
    const cells = 2 ** lv, X0 = 50, Y0 = 400, W = 980, H = 820;
    const cols = Math.ceil(Math.sqrt(cells * (W / H))), rows = Math.ceil(cells / cols);
    const cw = W / cols, ch = H / rows;
    const born = f - LV[lv];
    for (let i = 0; i < cells; i++) {
      const cx = X0 + (i % cols) * cw, cy = Y0 + Math.floor(i / cols) * ch;
      const isNew = lv > 0 && i >= cells / 2, s = isNew ? Math.min(1, sm(born / 4) * 1.1) : 1;
      if (s <= 0) continue;
      g.save(); g.translate(cx + cw / 2, cy + ch / 2); g.scale(s, s); g.translate(-cw / 2, -ch / 2);
      const pad = Math.max(4, cw * 0.05);
      g.fillStyle = INKC; rrect(g, pad, pad + 5, cw - 2 * pad, ch - 2 * pad, Math.min(26, cw * 0.12)); g.fill();
      g.fillStyle = i % 3 === 0 ? "#fff1d6" : CREAM; rrect(g, pad, pad, cw - 2 * pad, ch - 2 * pad, Math.min(26, cw * 0.12)); g.fill();
      g.lineWidth = Math.max(3, cw * 0.025); g.strokeStyle = INKC; g.stroke();
      const mw = Math.min(cw * 0.48, ch * 0.9);
      const ph = (f + i * 5) * 0.5;
      mouse(g, { pose: i % 2 ? "walk" : "stand", w: Math.round(ph) / 2, expr: "happy", look: 0.5 }, cw * 0.3, ch * 0.5 + mw * 0.35, mw, 1);
      mouse(g, { pose: i % 3 ? "stand" : "up", expr: i % 2 ? "smile" : "happy", look: 0.5 }, cw * 0.72, ch * 0.5 + mw * 0.35, mw, -1);
      g.restore();
    }
    // contador
    const p = Math.min(1, Math.max(0, (f - fs(26.7)) / (fs(29.25) - fs(26.7))));
    const pop = Math.round(8 * Math.pow(600 / 8, p));
    const n = pop >= 600 ? 600 : pop;
    g.save(); g.translate(540, 250);
    g.fillStyle = INKC; rrect(g, -330, -120, 660, 250, 40); g.fill();
    g.fillStyle = CREAM; rrect(g, -330, -130, 660, 250, 40); g.fill(); g.lineWidth = 9; g.strokeStyle = INKC; g.stroke();
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = INKC; g.font = "40px 'IBM Plex Mono'"; g.fillText("RATONES", 0, -80);
    g.font = "170px Anton"; g.fillStyle = n >= 600 ? RED : INKC; g.fillText(n.toLocaleString("es-ES"), 0, 30);
    g.restore();
    // "x2" que salta en cada duplicación
    if (lv > 0 && born < 12) { g.save(); g.translate(880, 150); g.rotate(0.15); g.scale(sm(born / 4) * 1.1, sm(born / 4) * 1.1); g.font = "110px Anton"; g.textAlign = "center"; g.lineWidth = 16; g.strokeStyle = INKC; g.strokeText("x2", 0, 0); g.fillStyle = YEL; g.fillText("x2", 0, 0); g.restore(); }
    void a;
  }} />
);

// =====================================================================================================
// 2) Pantalla partida: peleando / acicalándose
// =====================================================================================================
export const FightGroomInsert: React.FC<{ f: number; fs: (s: number) => number }> = ({ f, fs }) => (
  <Canvas2D dep={f} draw={(g) => {
    bgNavy(g);
    const sp = sm((f - fs(38.85)) / 9), Y = 170, H = 1060, lw = 1020 - 525 * sp;
    panel(g, 30, Y, lw, H, () => {
      const gr = g.createLinearGradient(0, Y, 0, Y + H); gr.addColorStop(0, "#5a2a4a"); gr.addColorStop(1, "#2a1530"); g.fillStyle = gr; g.fillRect(30, Y, lw, H);
      g.fillStyle = "#e9cf98"; g.fillRect(30, Y + H * 0.68, lw, H); g.fillStyle = "rgba(170,120,60,0.3)"; for (let i = 0; i < 40; i++) g.fillRect(30 + ((i * 97) % lw), Y + H * 0.7 + ((i * 53) % 300), 18, 4);
      const cx = 30 + lw / 2, fy = Y + H * 0.8, w = Math.min(470, lw * 0.62);
      const k = Math.abs(Math.sin(f * 0.55)), j = 6 * Math.sin(f * 1.7);
      // nube de pelea
      for (let i = 0; i < 9; i++) { const a = i * 0.7 + f * 0.05; g.beginPath(); g.arc(cx + Math.cos(a) * w * 0.42, fy - w * 0.32 + Math.sin(a) * w * 0.2, w * 0.13, 0, 7); g.fillStyle = "rgba(255,246,227,0.35)"; g.fill(); }
      mouse(g, { pose: "fight", k, expr: "angry", look: 0.6 }, cx - w * 0.32 + j, fy, w, 1);
      mouse(g, { pose: "fight", k: 1 - k, expr: "angry", look: 0.6 }, cx + w * 0.32 - j, fy, w, -1);
      if (f % 8 < 5) star(g, cx + 10 * Math.sin(f), fy - w * 0.45, 46 + 10 * Math.sin(f * 0.9), YEL, f * 0.2);
      g.strokeStyle = INKC; g.lineWidth = 7; g.lineCap = "round";
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.45, r0 = w * 0.55, r1 = w * 0.7 + 10 * Math.sin(f * 0.8 + i); g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, fy - w * 0.4 + Math.sin(a) * r0 * 0.6); g.lineTo(cx + Math.cos(a) * r1, fy - w * 0.4 + Math.sin(a) * r1 * 0.6); g.stroke(); }
    });
    tag(g, "PELEANDO", 30 + lw / 2, Y + 90, "#ff8f6b", 58, -0.04);
    if (sp > 0.01) {
      const x0 = 555 + 525 * (1 - sp);
      panel(g, x0, Y, 495, H, () => {
        const gr = g.createLinearGradient(0, Y, 0, Y + H); gr.addColorStop(0, "#4a5ea8"); gr.addColorStop(1, "#24336a"); g.fillStyle = gr; g.fillRect(x0, Y, 495, H);
        g.fillStyle = "#e9cf98"; g.fillRect(x0, Y + H * 0.68, 495, H);
        // espejo
        const mx = x0 + 370, my = Y + H * 0.5;
        g.save(); g.beginPath(); g.ellipse(mx, my, 105, 190, 0, 0, 7); g.fillStyle = "#cfe6ff"; g.fill(); g.clip();
        g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(mx - 80, my - 200, 40, 400);
        mouse(g, { pose: "groom", k: (f % 20) / 20, expr: "smug", shiny: true, look: 0.4 }, mx + 60, Y + H * 0.8, 300, -1);
        g.restore();
        g.beginPath(); g.ellipse(mx, my, 112, 197, 0, 0, 7); g.lineWidth = 22; g.strokeStyle = "#e8c45a"; g.stroke(); g.lineWidth = 6; g.strokeStyle = INKC; g.stroke();
        g.beginPath(); g.ellipse(mx, my, 124, 209, 0, 0, 7); g.stroke();
        mouse(g, { pose: "groom", k: (f % 20) / 20, expr: "smug", shiny: true, look: 0.4 }, x0 + 150, Y + H * 0.82, 330, 1);
        for (let i = 0; i < 4; i++) { const t = ((f + i * 9) % 36) / 36; sparkle(g, x0 + 90 + i * 70 + 10 * Math.sin(i * 3), Y + H * 0.42 - i * 25 + 30 * Math.sin(t * 6), 26 * Math.sin(t * Math.PI)); }
      });
      tag(g, "ACICALÁNDOSE", x0 + 247, Y + 90, "#9cd2ff", 50, 0.04);
    }
  }} />
);

// =====================================================================================================
// 3) Periódico con la "profecía" (y la rotura al volver a la caja)
// =====================================================================================================
const city = (g: CanvasRenderingContext2D, f: number) => {
  const gr = g.createLinearGradient(0, 0, 0, 1920); gr.addColorStop(0, "#3a0f22"); gr.addColorStop(0.55, "#a8333a"); gr.addColorStop(1, "#e0733d");
  g.fillStyle = gr; g.fillRect(0, 0, 1080, 1920);
  const r = rng(31), z = 1 + 0.0015 * f;
  g.save(); g.translate(540, 1300); g.scale(z, z); g.translate(-540, -1300);
  for (let layer = 0; layer < 2; layer++) {
    let x = -40;
    while (x < 1120) {
      const w = 70 + r() * 110, h = (layer ? 500 : 800) + r() * 600;
      g.fillStyle = layer ? "#1a1030" : "#2a1a40"; g.fillRect(x, 1500 - h, w, h + 500);
      g.fillStyle = layer ? "rgba(255,210,63,0.9)" : "rgba(255,210,63,0.45)";
      for (let wy = 1500 - h + 20; wy < 1480; wy += 34) for (let wx = x + 10; wx < x + w - 14; wx += 24) if (r() < 0.55) g.fillRect(wx, wy, 12, 18);
      x += w + 6;
    }
  }
  // multitud apretada (cabezas de monigote)
  for (let row = 0; row < 6; row++) for (let i = 0; i < 16; i++) {
    const cx = i * 72 + (row % 2) * 36 - 10, cy = 1480 + row * 70 + 6 * Math.sin(f * 0.3 + i + row);
    g.beginPath(); g.arc(cx, cy, 40, 0, 7); g.fillStyle = row % 2 ? "#fbfaf6" : "#e6e9f4"; g.fill(); g.lineWidth = 6; g.strokeStyle = INKC; g.stroke();
    g.fillStyle = INKC; g.fillRect(cx - 14, cy - 6, 6, 9); g.fillRect(cx + 8, cy - 6, 6, 9);
  }
  g.restore();
};
const paper = (g: CanvasRenderingContext2D, f: number) => {
  // hoja de 860x1100 centrada en (0,0)
  g.fillStyle = INKC; g.fillRect(-430, -540, 860, 1100);
  g.fillStyle = "#f1e6cc"; g.fillRect(-430, -550, 860, 1100);
  g.fillStyle = "rgba(120,90,40,0.12)"; for (let i = 0; i < 30; i++) g.fillRect(-430, -550 + i * 37, 860, 2);
  g.fillStyle = INKC; g.textAlign = "center"; g.textBaseline = "alphabetic";
  g.font = "86px Anton"; g.fillText("LA GACETA CIENTÍFICA", 0, -440);
  g.fillRect(-390, -415, 780, 6); g.fillRect(-390, -400, 780, 2);
  g.font = "26px 'IBM Plex Mono'"; g.fillText("EDICIÓN ESPECIAL · AÑOS 70", 0, -370);
  g.font = "112px Anton"; g.fillText("¿EL FUTURO DE", 0, -235); g.fillText("LA HUMANIDAD?", 0, -115);
  // ilustración: caja abarrotada
  g.fillStyle = "#e3d4b0"; g.fillRect(-380, -70, 450, 330); g.lineWidth = 6; g.strokeStyle = INKC; g.strokeRect(-380, -70, 450, 330);
  for (let i = 0; i < 18; i++) mouse(g, { pose: i % 4 ? "stand" : "up", expr: (["worried", "angry", "sad"] as const)[i % 3], look: 0.3 }, -350 + (i % 6) * 72, -10 + Math.floor(i / 6) * 95 + 40, 110, i % 2 ? 1 : -1);
  g.fillStyle = "rgba(36,23,38,0.55)"; for (let i = 0; i < 9; i++) g.fillRect(100, -60 + i * 36, 260 - (i % 3) * 30, 12);
  for (let i = 0; i < 6; i++) g.fillRect(-380, 290 + i * 36, 740 - (i % 2) * 120, 12);
  void f;
};
export const NewsInsert: React.FC<{ f: number; a: number; tearAt: number; fs: (s: number) => number }> = ({ f, a, tearAt, fs }) => (
  <Canvas2D dep={f} draw={(g) => {
    const tear = f >= tearAt ? (f - tearAt) / 16 : -1;
    if (tear < 0) city(g, f - a);
    if (tear >= 1) return;
    const p = sm((f - a) / 22), rot = tear >= 0 ? 0 : (1 - p) * Math.PI * 4 + 0.03 * Math.sin((f - a) * 0.05) - 0.04, s = tear >= 0 ? 1 : 0.08 + 0.92 * p;
    const push = tear >= 0 ? 1.04 : 1 + 0.04 * sm((f - fs(52.4)) / 60);
    if (tear < 0) {
      g.save(); g.translate(540, 760); g.rotate(rot); g.scale(s * push, s * push); paper(g, f); g.restore();
      return;
    }
    // la hoja se rasga por la mitad y las dos partes salen volando
    const e = tear * tear;
    const edge: [number, number][] = []; const r = rng(9); for (let y = -560; y <= 560; y += 40) edge.push([(r() - 0.5) * 60, y]);
    for (const side of [-1, 1]) {
      g.save(); g.translate(540 + side * 900 * e, 760 + 300 * e); g.rotate(side * 0.6 * e - 0.04); g.scale(push, push);
      g.beginPath(); g.moveTo(side * 460, -580); for (const [x, y] of edge) g.lineTo(x, y); g.lineTo(side * 460, 580); g.closePath(); g.clip();
      paper(g, f); g.restore();
    }
  }} />
);

// =====================================================================================================
// 4) Pantalla partida: naturaleza / caja
// =====================================================================================================
export const FleeInsert: React.FC<{ f: number; T: Record<string, number>; fs: (s: number) => number }> = ({ f, T, fs }) => (
  <Canvas2D dep={f} draw={(g) => {
    bgNavy(g);
    const Y = 170, H = 1060, W = 495;
    // izquierda: campo abierto
    panel(g, 30, Y, W, H, () => {
      const gr = g.createLinearGradient(0, Y, 0, Y + H); gr.addColorStop(0, "#1d3a6e"); gr.addColorStop(0.6, "#4a7ab0"); gr.addColorStop(1, "#4a7ab0"); g.fillStyle = gr; g.fillRect(30, Y, W, H);
      g.beginPath(); g.arc(400, Y + 190, 46, 0, 7); g.fillStyle = "#fff6d0"; g.fill();
      g.fillStyle = "#3f7a46"; g.beginPath(); g.moveTo(30, Y + H * 0.62); g.quadraticCurveTo(250, Y + H * 0.55, 530, Y + H * 0.64); g.lineTo(530, Y + H); g.lineTo(30, Y + H); g.fill();
      g.fillStyle = "#5c9a52"; g.fillRect(30, Y + H * 0.72, W, H);
      for (let i = 0; i < 26; i++) { const x = 40 + ((i * 89) % 480), y = Y + H * 0.74 + ((i * 47) % 240); g.strokeStyle = "#2f5f36"; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y - 22); g.moveTo(x + 6, y); g.lineTo(x + 10, y - 20); g.stroke(); }
      const fy = Y + H * 0.84;
      const fight = f >= fs(T.naturaleza) && f < fs(T.pierde) + 6, leave = sm((f - fs(T.pierde) - 6) / 40);
      const k = Math.abs(Math.sin(f * 0.6));
      if (fight) { mouse(g, { pose: "fight", k, expr: "angry", look: 0.5 }, 190, fy, 250, 1); mouse(g, { pose: "fight", k: 1 - k, expr: "angry", look: 0.5 }, 360, fy, 250, -1); if (f % 8 < 5) star(g, 275, fy - 130, 36, YEL, f * 0.2); }
      else {
        mouse(g, { pose: leave > 0.05 ? "up" : "stand", expr: "proud", look: 0.5 }, 360, fy, 250, -1);
        const lx = 190 - 330 * leave;
        mouse(g, { pose: leave > 0.02 ? "walk" : "stand", w: Math.round(f / 2) * 0.8, expr: leave > 0.02 ? "smile" : "dazed", look: -0.4 }, lx, fy, 230, -1);
        if (leave > 0.05 && leave < 0.95) { g.font = "52px Anton"; g.fillStyle = "#fff"; g.textAlign = "center"; g.lineWidth = 10; g.strokeStyle = INKC; const nx = lx + 20, ny = fy - 250 - 10 * Math.sin(f * 0.4); g.strokeText("♪", nx, ny); g.fillText("♪", nx, ny); }
      }
    });
    tag(g, "EN LA NATURALEZA", 30 + W / 2, Y + 90, "#b6f07a", 46, -0.04);
    // derecha: la caja, sin salida
    const x0 = 555;
    panel(g, x0, Y, W, H, () => {
      g.fillStyle = "#3f5596"; g.fillRect(x0, Y, W, H);
      g.fillStyle = "rgba(0,0,0,0.16)"; for (let x = x0; x < x0 + W; x += 120) g.fillRect(x, Y, 8, H);
      g.fillStyle = "#2a3a72"; g.fillRect(x0 + W - 70, Y, 70, H);
      g.fillStyle = "#e9cf98"; g.fillRect(x0, Y + H * 0.72, W, H);
      const fy = Y + H * 0.86, run = Math.min(1, Math.max(0, (f - fs(T.aqui)) / (fs(63.45) - fs(T.aqui)))), hit = f - fs(63.45);
      let x = x0 + 90 + (W - 230) * run;
      if (hit >= 0) x = x0 + W - 140 - 50 * Math.sin(Math.min(Math.PI, hit * 0.35)) * Math.exp(-hit * 0.05);
      if (f < fs(T.aqui)) mouse(g, { pose: "stand", expr: "worried", look: 0.5 }, x, fy, 240, 1);
      else if (hit < 0) mouse(g, { pose: "run", w: Math.round(f) * 1.2, expr: "shock", look: 0.6 }, x, fy, 250, 1);
      else {
        mouse(g, { pose: "stand", expr: "dazed", look: 0 }, x, fy, 240, 1, -0.08 * Math.exp(-hit * 0.1));
        for (let i = 0; i < 3; i++) { const a = f * 0.25 + (i * Math.PI * 2) / 3; star(g, x + 40 + 60 * Math.cos(a), fy - 230 + 20 * Math.sin(a), 18, YEL, f * 0.3); }
        if (hit < 6) { g.strokeStyle = INKC; g.lineWidth = 7; for (let i = 0; i < 5; i++) { const a = Math.PI + (i - 2) * 0.4; g.beginPath(); g.moveTo(x0 + W - 70 + Math.cos(a) * 30, fy - 120 + Math.sin(a) * 30); g.lineTo(x0 + W - 70 + Math.cos(a) * 90, fy - 120 + Math.sin(a) * 90); g.stroke(); } }
      }
    });
    tag(g, "EN LA CAJA", x0 + W / 2, Y + 90, "#9cd2ff", 46, 0.04);
    const st = f - fs(T.huir) + 2;
    if (st >= 0) {
      const s = st < 4 ? 2.2 - 1.2 * (st / 4) : 1;
      g.save(); g.translate(x0 + W / 2, Y + 480); g.rotate(-0.12); g.scale(s, s); g.globalAlpha = Math.min(1, st / 3);
      g.font = "110px Anton"; g.textAlign = "center"; g.textBaseline = "middle";
      const w = g.measureText("SIN SALIDA").width + 60; g.fillStyle = "rgba(255,246,227,0.92)"; g.fillRect(-w / 2, -80, w, 160);
      g.lineWidth = 12; g.strokeStyle = RED; g.strokeRect(-w / 2, -80, w, 160); g.lineWidth = 4; g.strokeRect(-w / 2 + 14, -66, w - 28, 132);
      g.fillStyle = RED; g.fillText("SIN SALIDA", 0, 6); g.restore();
    }
  }} />
);

// =====================================================================================================
// 5) El móvil del final: "¿Nos pasará esto?" y el ratón que asoma, niega y guiña
// =====================================================================================================
export const PhoneInsert: React.FC<{ f: number; a: number; T: Record<string, number>; fs: (s: number) => number }> = ({ f, a, T, fs }) => (
  <Canvas2D dep={f} draw={(g) => {
    const k = sm((f - a) / 10), X = 540, Yc = 660 + (1 - k) * 1300, PW = 580, PH = 1040;
    g.save(); g.translate(X, Yc); g.rotate(-0.03 * (1 - k) + 0.015);
    // carcasa
    g.fillStyle = INKC; rrect(g, -PW / 2, -PH / 2 + 14, PW, PH, 70); g.fill();
    g.fillStyle = "#1d1f2b"; rrect(g, -PW / 2, -PH / 2, PW, PH, 70); g.fill(); g.lineWidth = 10; g.strokeStyle = INKC; g.stroke();
    const SW = PW - 50, SH = PH - 60;
    g.save(); rrect(g, -SW / 2, -SH / 2, SW, SH, 48); g.clip();
    g.fillStyle = "#f4f7ff"; g.fillRect(-SW / 2, -SH / 2, SW, SH);
    // app de noticias
    g.fillStyle = RED; g.fillRect(-SW / 2, -SH / 2, SW, 120); g.fillStyle = "#fff"; g.font = "54px Anton"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText("NOTICIAS", -SW / 2 + 40, -SH / 2 + 66);
    g.fillStyle = INKC; g.font = "78px Anton"; g.textAlign = "left"; g.fillText("¿Nos pasará", -SW / 2 + 40, -SH / 2 + 220); g.fillText("esto?", -SW / 2 + 40, -SH / 2 + 310);
    g.fillStyle = "#d8dcea"; g.fillRect(-SW / 2 + 40, -SH / 2 + 370, SW - 80, 300);
    for (let i = 0; i < 12; i++) mouse(g, { pose: "stand", expr: (["worried", "angry", "sad"] as const)[i % 3], look: 0.3 }, -SW / 2 + 90 + (i % 6) * 82, -SH / 2 + 480 + Math.floor(i / 6) * 120, 120, i % 2 ? 1 : -1);
    g.fillStyle = "#9aa3b8"; for (let i = 0; i < 5; i++) g.fillRect(-SW / 2 + 40, -SH / 2 + 710 + i * 38, SW - 80 - (i % 2) * 100, 14);
    g.fillStyle = "#2f7fe0"; rrect(g, -SW / 2 + 40, SH / 2 - 150, 250, 80, 40); g.fill(); g.fillStyle = "#fff"; g.font = "40px Anton"; g.textAlign = "center"; g.fillText("COMPARTIR", -SW / 2 + 165, SH / 2 - 108);
    // el ratón asoma desde abajo, niega con la cabeza y guiña
    const up = sm((f - fs(65.95)) / 8), shake = f >= fs(66.3) && f < fs(67.0) ? 14 * Math.sin((f - fs(66.3)) * 0.9) : 0;
    const wink = f >= fs(T.raton) - 2;
    if (up > 0) mouse(g, { pose: "up", expr: wink ? "wink" : "doubt", headTilt: shake, look: wink ? -0.3 : 0 }, 60, SH / 2 + 260 - 470 * up, 520, -1);
    if (wink) { const s = Math.min(1, (f - fs(T.raton) + 2) / 5); g.save(); g.translate(-160, SH / 2 - 330); g.scale(s, s); g.rotate(f * 0.1); g.beginPath(); for (let i = 0; i < 8; i++) { const ang = (i * Math.PI) / 4, r = i % 2 ? 22 : 60; g.lineTo(r * Math.cos(ang), r * Math.sin(ang)); } g.closePath(); g.fillStyle = YEL; g.fill(); g.lineWidth = 6; g.strokeStyle = INKC; g.stroke(); g.restore(); }
    g.restore();
    g.fillStyle = "#1d1f2b"; rrect(g, -70, -PH / 2 + 18, 140, 30, 15); g.fill();
    g.restore();
    void MONO; void NAVY;
  }} />
);
