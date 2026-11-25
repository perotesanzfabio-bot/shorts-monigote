// Prueba de formato "¿Mito o verdad?" (concurso plano, gramática del estilo game-show de lemo-opuscar, sin copiar ningún programa).
// Todo 2D en un canvas que se repinta por frame: intro + ronda 1 (~13,5 s), sin voz.
import React, { useEffect, useRef } from "react";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import "@fontsource/anton";
import { Pen } from "../look/toon";
import { drawMonigote, MOpts } from "../universo25/monigote";

export const MITO_FRAMES = 405;
const FPS = 30, BEAT = 0.5;
const INKC = "#241726", CREAM = "#fff6e3", YEL = "#ffd23f", RED = "#e0262b", GREEN = "#2fb350";
const props = () => getInputProps() as { noaudio?: boolean };

const cl = (x: number) => Math.min(1, Math.max(0, x));
const sm = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };
const back = (x: number) => { const t = cl(x), c = 2.2; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const hop = (t: number, ph = 0, h = 12) => { const u = ((t / BEAT + ph) % 1 + 1) % 1; return -h * 4 * u * (1 - u); };

// ---------- monigote como sprite (diseño 600x1000) ----------
const SPR = new Map<string, HTMLCanvasElement>();
const mono = (g: CanvasRenderingContext2D, o: MOpts, x: number, sole: number, s: number, bow = false) => {
  const k = JSON.stringify(o, (_k, v) => (typeof v === "number" ? Math.round(v * 20) / 20 : v));
  let c = SPR.get(k);
  if (!c) {
    if (SPR.size > 200) SPR.delete(SPR.keys().next().value as string);
    c = document.createElement("canvas"); c.width = 1200; c.height = 2000;
    const cg = c.getContext("2d")!; cg.setTransform(2, 0, 0, 2, 0, 0); drawMonigote(new Pen(cg), o); SPR.set(k, c);
  }
  g.save(); g.translate(x, sole); g.scale(s, s); g.drawImage(c, -300, -975, 600, 1000);
  if (bow) { // pajarita del presentador
    g.translate(0, -510); g.fillStyle = RED; g.strokeStyle = INKC; g.lineWidth = 7; g.lineJoin = "round";
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(d * 58, -30); g.lineTo(d * 58, 30); g.closePath(); g.fill(); g.stroke(); }
    g.beginPath(); g.arc(0, 0, 14, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  g.restore();
};

// ---------- utilidades de dibujo ----------
const rrect = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
};
/** caja con sombra dura desplazada */
const card = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, r = 30, sh = 14) => {
  g.fillStyle = INKC; rrect(g, x + sh, y + sh, w, h, r); g.fill();
  g.fillStyle = fill; rrect(g, x, y, w, h, r); g.fill(); g.lineWidth = 9; g.strokeStyle = INKC; g.stroke();
};
/** texto con contorno grueso por debajo */
const txt = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, fill: string, stroke = INKC, sw = 0.16, align: CanvasTextAlign = "center") => {
  g.font = `${size}px Anton`; g.textAlign = align; g.textBaseline = "middle"; g.lineJoin = "round";
  if (stroke) { g.lineWidth = size * sw; g.strokeStyle = stroke; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
};
const popAt = (g: CanvasRenderingContext2D, x: number, y: number, k: number, rot: number, fn: () => void) => {
  if (k <= 0) return; g.save(); g.translate(x, y); g.rotate(rot); g.scale(k, k); fn(); g.restore();
};

const SETS = {
  intro: { bg: "#1d2b6b", pat: "#2a3c8c", floor: "#121c4a", kind: "burst" as const },
  r1: { bg: "#ffb870", pat: "#ffa85a", floor: "#e0823a", kind: "stripes" as const },
  r2: { bg: "#ff7eb6", pat: "#ff95c4", floor: "#d9558f", kind: "dots" as const },
};
const FLOOR = 1430;
const drawSet = (g: CanvasRenderingContext2D, S: (typeof SETS)["r1"], t: number) => {
  g.fillStyle = S.bg; g.fillRect(0, 0, 1080, 1920);
  g.fillStyle = S.pat;
  if (S.kind === "burst") {
    g.save(); g.translate(540, 900); g.rotate(t * 0.15);
    for (let i = 0; i < 18; i++) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 2000, (i * 2 * Math.PI) / 18, ((i + 0.5) * 2 * Math.PI) / 18); g.closePath(); g.fill(); }
    g.restore();
  } else if (S.kind === "stripes") {
    const off = (t * 40) % 140;
    g.save(); g.translate(0, -off); g.rotate(-0.5);
    for (let i = -20; i < 30; i++) g.fillRect(-600, i * 140, 3000, 70);
    g.restore();
  } else {
    for (let r = 0; r < 26; r++) for (let c = 0; c < 9; c++) { g.beginPath(); g.arc(c * 130 + (r % 2) * 65, r * 75, 22, 0, Math.PI * 2); g.fill(); }
  }
  g.fillStyle = S.floor; g.fillRect(0, FLOOR, 1080, 1920 - FLOOR);
  g.fillStyle = INKC; g.fillRect(0, FLOOR - 5, 1080, 10);
};

const logo = (g: CanvasRenderingContext2D, t: number, y: number, k = 1) => {
  // "¿MITO O VERDAD?" letra a letra
  const parts: [string, string][] = [["¿MITO", RED], [" O ", "#ffffff"], ["VERDAD?", GREEN]];
  g.font = `${118 * k}px Anton`;
  const total = parts.reduce((a, [s]) => a + g.measureText(s).width, 0);
  let x = 540 - total / 2, i = 0;
  for (const [s, col] of parts) for (const ch of s) {
    g.font = `${118 * k}px Anton`; const w = g.measureText(ch).width;
    const kk = back((t - 0.2 - i * 0.045) / 0.25);
    popAt(g, x + w / 2, y, kk, 0, () => txt(g, ch, 0, 0, 118 * k, col === "#ffffff" ? "#ffffff" : col, INKC, 0.2));
    x += w; i++;
  }
};

const buzzer = (g: CanvasRenderingContext2D, x: number, y: number, press: number) => {
  card(g, x - 70, y - 10, 140, 34, "#555a66", 10, 6);
  const d = 26 * press;
  g.fillStyle = RED; g.strokeStyle = INKC; g.lineWidth = 8;
  g.beginPath(); g.ellipse(x, y - 10 + d * 0.5, 56, 48 - d, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "rgba(255,255,255,0.6)"; g.beginPath(); g.ellipse(x - 20, y - 34 + d, 12, 7, -0.4, 0, Math.PI * 2); g.fill();
};

const caption = (g: CanvasRenderingContext2D, lines: string[], hot: string[], k: number) => {
  // subtítulos tipo canal: Anton blanco con contorno, palabras clave en amarillo
  const size = 92, lh = 104, y0 = 1620 - ((lines.length - 1) * lh) / 2;
  lines.forEach((ln, li) => {
    const words = ln.split(" "); g.font = `${size}px Anton`;
    const sp = g.measureText(" ").width, tot = words.reduce((a, w) => a + g.measureText(w).width, 0) + sp * (words.length - 1);
    let x = 540 - tot / 2;
    for (const w of words) {
      const ww = g.measureText(w).width;
      popAt(g, x + ww / 2, y0 + li * lh, 0.85 + 0.15 * back(k), 0, () => txt(g, w, 0, 0, size, hot.includes(w) ? YEL : "#ffffff", INKC, 0.2));
      x += ww + sp;
    }
  });
};

const CAPS: [number, number, string[], string[]][] = [
  [0.4, 2.5, ["COSAS QUE TE DECÍA", "TU MADRE"], ["MADRE"]],
  [3.6, 5.4, ["¿MITO O VERDAD?"], ["MITO", "VERDAD?"]],
  [5.5, 7.0, ["TRES, DOS, UNO…"], []],
  [7.0, 9.0, ["¡MITO!"], ["¡MITO!"]],
  [9.0, 10.4, ["SOLO TE CANSA", "LOS OJOS"], ["CANSA"]],
  [10.4, 11.5, ["LO QUE SÍ AUMENTA", "LA MIOPÍA EN NIÑOS…"], ["MIOPÍA"]],
  [11.5, 12.5, ["…ES PASAR POCO TIEMPO", "AL AIRE LIBRE"], ["AIRE", "LIBRE"]],
];

const sun = (g: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) => {
  g.save(); g.translate(x, y); g.rotate(t * 0.8); g.fillStyle = YEL; g.strokeStyle = INKC; g.lineWidth = 7; g.lineJoin = "round";
  g.beginPath(); for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12, rr = i % 2 ? r : r * 1.45; g.lineTo(rr * Math.cos(a), rr * Math.sin(a)); } g.closePath(); g.fill(); g.stroke();
  g.beginPath(); g.arc(0, 0, r * 0.8, 0, Math.PI * 2); g.fillStyle = "#ffb000"; g.fill(); g.stroke(); g.restore();
};

const scene = (g: CanvasRenderingContext2D, f: number) => {
  const t = f / FPS;
  // golpe de cámara (beat punch)
  const punchAt = [5.5, 6.0, 6.5, 7.0, 7.0];
  let z = 0; for (const p of punchAt) { const d = t - p; if (d >= 0 && d < 0.25) z += 0.025 * Math.exp(-d * 18); }
  g.save(); g.translate(540, 960); g.scale(1 + z, 1 + z); g.translate(-540, -960);

  if (t < 2.5) {
    // ---------- INTRO ----------
    drawSet(g, SETS.intro, t);
    logo(g, t, 520, 1.25);
    popAt(g, 540, 700, back((t - 1.0) / 0.3), -0.04, () => { card(g, -300, -50, 600, 100, YEL, 18, 10); txt(g, "EPISODIO 1 · LO QUE DECÍA MAMÁ", 0, 4, 46, INKC, "", 0); });
    const host: MOpts = { expr: "happy", arms: "wave", talk: t * 3 };
    mono(g, host, 300, FLOOR + 30 + hop(t, 0, 10), 0.85, true);
    mono(g, { expr: "smile", arms: "cheer" }, 790, FLOOR + 30 + hop(t, 0.5, 14), 0.85);
  } else if (t < 12.5) {
    // ---------- RONDA 1 ----------
    const r = t - 2.5;
    drawSet(g, SETS.r1, t);
    logo(g, 99, 120, 0.7);
    // tarjeta de ronda (2.5–3.5) y luego pegatina pequeña
    if (r < 1.0) {
      popAt(g, 540, 500, back(r / 0.3) * (1 - sm((r - 0.8) / 0.2)), -0.05, () => { card(g, -330, -150, 660, 300, "#ff8a3a", 36, 16); txt(g, "RONDA 1", 0, 8, 190, "#ffffff", INKC, 0.14); });
    } else {
      popAt(g, 175, 245, back((r - 1.0) / 0.25), -0.06, () => { card(g, -120, -40, 240, 80, "#ffffff", 16, 8); txt(g, "RONDA 1/3", 0, 4, 50, INKC, "", 0); });
    }
    // placa de la afirmación
    const plateK = back((r - 1.0) / 0.3);
    if (r >= 1.0) popAt(g, 540, 480, plateK, 0, () => {
      card(g, -460, -150, 920, 300, CREAM, 34, 16);
      if (r < 6.5) {
        txt(g, "LEER CON POCA LUZ", 0, -55, 96, INKC, "", 0);
        txt(g, "TE ESTROPEA LA VISTA", 0, 55, 96, INKC, "", 0);
      } else if (r < 7.9) {
        const k = back((r - 6.5) / 0.25);
        popAt(g, 0, 0, k, 0, () => { txt(g, "SOLO TE CANSA", 0, -55, 104, INKC, "", 0); txt(g, "LOS OJOS 😴", 0, 55, 104, "#3a6fd8", "", 0); });
      } else {
        const k = back((r - 7.9) / 0.25);
        popAt(g, 0, 0, k, 0, () => {
          txt(g, "LO QUE SÍ AUMENTA LA MIOPÍA:", -40, -85, 54, INKC, "", 0);
          txt(g, "POCO TIEMPO", -70, 0, 104, GREEN, INKC, 0.08);
          txt(g, "AL AIRE LIBRE", -70, 95, 84, GREEN, INKC, 0.08);
        });
        sun(g, 370, -120, 62 * back((r - 8.2) / 0.3), t);
      }
    });
    // personajes
    const doubt = r >= 1.2 && r < 4.5, press = r >= 4.3 && r < 4.75;
    const pk = press ? sm((r - 4.3) / 0.2) : r >= 4.75 ? 1 - sm((r - 4.75) / 0.3) : 0;
    const hostO: MOpts = r >= 4.5 && r < 6.5 ? { expr: "happy", arms: "point", talk: r * 4 } : r >= 6.5 ? { expr: "happy", arms: "wave", talk: r * 3 } : { expr: "smile", arms: "down" };
    mono(g, hostO, 250, FLOOR + 40 + hop(t, 0, 8), 0.78, true);
    let cO: MOpts;
    if (doubt) cO = { expr: "doubt", arms: "head", talk: r, look: Math.sin(r * 3) * 0.6 };
    else if (press || (r >= 4.75 && r < 5.0)) cO = { expr: "effort", arms: "chop", k: pk };
    else if (r >= 5.0 && r < 6.5) cO = { expr: "happy", arms: "cheer" };
    else cO = { expr: "smile", arms: "down" };
    const cy = FLOOR + 50 + (doubt || r >= 5 ? hop(t, 0.5, 12) : 0);
    mono(g, cO, 760, cy, 0.9);
    // atril con pulsador
    card(g, 620, 1180, 420, 330, "#3a6fd8", 26, 14);
    txt(g, "TÚ", 830, 1345, 120, "#ffffff", INKC, 0.14);
    buzzer(g, 960, 1185, press ? sm((r - 4.3) / 0.12) : r >= 4.45 && r < 4.9 ? 1 : 0);
    // interrogantes de duda
    if (doubt) for (let i = 0; i < 3; i++) {
      const k = back((r - 1.4 - i * 0.35) / 0.25);
      popAt(g, 640 + i * 110, 720 + (i % 2) * 40 + hop(t, i * 0.3, 10), k, (i - 1) * 0.2, () => txt(g, "?", 0, 0, 120, "#ffffff", INKC, 0.18));
    }
    // cuenta atrás 3-2-1
    for (let i = 0; i < 3; i++) {
      const s0 = 3.0 + i * BEAT, d = r - s0;
      if (d >= 0 && d < BEAT) popAt(g, 470, 830, back(d / 0.18), 0, () => {
        g.fillStyle = INKC; g.beginPath(); g.arc(10, 12, 115, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#ffffff"; g.strokeStyle = INKC; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 115, 0, Math.PI * 2); g.fill(); g.stroke();
        g.strokeStyle = RED; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, 92, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * (1 - d / BEAT)); g.stroke();
        txt(g, String(3 - i), 0, 8, 150, INKC, "", 0);
      });
    }
    // sello MITO
    if (r >= 4.5) {
      const k = r < 6.5 ? 1 + 1.4 * (1 - back((r - 4.5) / 0.22)) : 1 - sm((r - 6.3) / 0.2);
      popAt(g, 520, 860, k, -0.12, () => {
        g.fillStyle = "rgba(255,248,232,0.95)"; rrect(g, -300, -125, 600, 250, 26); g.fill();
        g.strokeStyle = RED; g.lineWidth = 22; g.stroke();
        txt(g, "MITO", 0, 10, 210, RED, "", 0);
      });
      // estallido de líneas
      const d = r - 4.5;
      if (d < 0.4) { g.save(); g.translate(520, 860); g.strokeStyle = "#ffffff"; g.lineWidth = 12; g.lineCap = "round";
        for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, r0 = 330 + d * 500, r1 = r0 + 90 * (1 - d / 0.4); g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0 * 0.7); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1 * 0.7); g.stroke(); }
        g.restore(); }
    }
  } else {
    // ---------- teaser RONDA 2 ----------
    const r = t - 12.5;
    drawSet(g, SETS.r2, t);
    logo(g, 99, 120, 0.7);
    popAt(g, 540, 500, back(r / 0.3), 0.05, () => { card(g, -330, -150, 660, 300, "#ff4f9a", 36, 16); txt(g, "RONDA 2", 0, 8, 190, "#ffffff", INKC, 0.14); });
    mono(g, { expr: "happy", arms: "wave", talk: r * 3 }, 250, FLOOR + 40 + hop(t, 0, 8), 0.78, true);
    mono(g, { expr: "smile", arms: "down" }, 760, FLOOR + 50 + hop(t, 0.5, 12), 0.9);
    card(g, 620, 1180, 420, 330, "#3a6fd8", 26, 14); txt(g, "TÚ", 830, 1345, 120, "#ffffff", INKC, 0.14); buzzer(g, 960, 1185, 0);
  }
  g.restore();

  // subtítulos
  for (const [a, b, lines, hot] of CAPS) if (t >= a && t < b) caption(g, lines, hot, (t - a) / 0.15);
  // destello blanco en los cortes
  for (const c of [2.5, 12.5]) { const d = t - c; if (d >= 0 && d < 0.15) { g.fillStyle = `rgba(255,255,255,${1 - d / 0.15})`; g.fillRect(0, 0, 1080, 1920); } }
};

const Stage: React.FC<{ f: number }> = ({ f }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const h = delayRender("mito");
    document.fonts.load("100px Anton").then(() => {
      const g = ref.current!.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); scene(g, f); continueRender(h);
    });
  }, [f]);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0, width: 1080, height: 1920 }} />;
};

export const MitoTest: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage f={f} />
      {!props().noaudio && <Audio src={staticFile("mix_mitotest.wav")} />}
    </AbsoluteFill>
  );
};
