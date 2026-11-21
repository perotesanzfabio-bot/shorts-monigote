// Insertos 2D de "Tu metabolismo NO se ralentiza a los 30":
//  - MapInsert: mapamundi con 29 puntos (puntos ilustrativos, sin nombres de países) y la multitud medida.
//  - ThermalInsert: gramática de cámara térmica (barrido, escala, medidores puntuales, recuadro de veredicto, ruido de sensor),
//    pero lo que codifica el color es el GASTO POR KILO, no la temperatura: se avisa en pantalla.
//  - DataInsert: gramática de "data storytelling" (papel, lápiz rojo/azul, notas a mano clavadas en los datos):
//    curva aproximada del gasto diario ajustado por tamaño según la edad (Pontzer et al., Science 2021).
// Paleta del canal: azul marino, azul de las pulseras, crema de las tarjetas, amarillo de los subtítulos.
import React, { useEffect, useMemo, useRef } from "react";
import { AbsoluteFill, continueRender, delayRender, interpolate } from "remotion";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import LAND from "world-atlas/land-110m.json";
import { Pen } from "../look/toon";
import { drawMonigote, drawBaby } from "./monigote";

const INKC = "#241726", NAVY = "#14204a", CREAM = "#fff6e3", YEL = "#ffd23f", BLUEC = "#2f7fe0", RED = "#e0533d";
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const MONO = "'IBM Plex Mono', monospace";
const outline = [...Array(16)].map((_, j) => `${(6 * Math.cos(j * Math.PI / 8)).toFixed(1)}px ${(6 * Math.sin(j * Math.PI / 8)).toFixed(1)}px 0 #120c10`).join(",");

/** lienzo 1080x1920 que se repinta en cada frame */
const Canvas2D: React.FC<{ draw: (g: CanvasRenderingContext2D) => void; dep: number }> = ({ draw, dep }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    // esperar a las fuentes antes de pintar (si no, el canvas usa la de reserva)
    const h = delayRender("canvas2d");
    document.fonts.ready.then(() => { const g = ref.current!.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 1080, 1920); draw(g); continueRender(h); });
  });
  return <canvas ref={ref} width={1080} height={1920} data-f={dep} style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920 }} />;
};

// =====================================================================================================
// 1) Mapamundi
// =====================================================================================================
// 29 puntos repartidos por los continentes (ilustrativos)
const DOTS: [number, number][] = [
  [-100, 40], [-80, 43], [-118, 34], [-99, 19], [-90, 15], [-77, 18], [-47, -15], [-65, -17], [-58, -34], [-75, -10],
  [-2, 53], [5, 52], [10, 51], [8, 47], [-4, 40], [12, 42], [18, 59], [21, 52], [-1, 7], [36, -6], [37, 0], [25, -29], [55, -4.6],
  [78, 22], [104, 35], [139, 36], [127, 37], [133, -25], [150, -6],
];
export const MapInsert: React.FC<{ f: number; a: number; T: Record<string, number>; fs: (s: number) => number }> = ({ f, a, T, fs }) => {
  const geo = useMemo(() => {
    const land0 = feature(LAND as any, (LAND as any).objects.land) as any;
    // sin la Antártida
    const land = { type: "Feature", properties: {}, geometry: { type: "MultiPolygon", coordinates: (land0.features ? land0.features[0] : land0).geometry.coordinates.filter((poly: any) => poly[0].every((c: number[]) => c[1] > -58)) } } as any;
    const proj = geoNaturalEarth1().fitExtent([[20, 320], [1060, 880]], land);
    return { d: geoPath(proj)(land) ?? "", pts: DOTS.map((p) => proj(p) as [number, number]) };
  }, []);
  const intro = sm((f - a) / 8);
  const yr = f >= fs(T.y2021) ? interpolate(f - fs(T.y2021), [0, 5, 9], [1.5, 0.92, 1], { extrapolateRight: "clamp" }) : 0;
  const dotT = (i: number) => fs(T.sci) + 10 + i * 1.3;
  const nOn = geo.pts.filter((_, i) => f >= dotT(i)).length;
  const cal = f >= fs(T.measured);
  const crowd = sm((f - fs(T.n6600) + 4) / 30);
  const r = rng(7);
  const crowdPts = [...Array(80)].map((_, i) => ({ x: 60 + (i % 16) * 62 + (Math.floor(i / 16) % 2) * 31, y: 960 + Math.floor(i / 16) * 62, d: r() * 0.5, s: 0.75 + r() * 0.35 }));
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 35%, #24407a 0%, ${NAVY} 60%, #0b1228 100%)` }}>
      <svg width={1080} height={1920} style={{ position: "absolute", opacity: intro }}>
        <defs><pattern id="grid" width={40} height={40} patternUnits="userSpaceOnUse"><circle cx={2} cy={2} r={2} fill="rgba(255,255,255,0.08)" /></pattern></defs>
        <rect width={1080} height={1920} fill="url(#grid)" />
        <path d={geo.d} fill={CREAM} stroke={INKC} strokeWidth={6} strokeLinejoin="round" transform={`translate(0 ${10 * (1 - intro)})`} />
        {geo.pts.map(([x, y], i) => {
          const age = f - dotT(i);
          if (age < 0) return null;
          const s = interpolate(age, [0, 3, 6], [0, 1.4, 1], { extrapolateRight: "clamp" });
          const ring = age < 18 ? age / 18 : 0;
          const flick = cal ? 1 + 0.12 * Math.sin((f + i * 5) * 0.5) : 1;
          return (
            <g key={i}>
              {ring > 0 && <circle cx={x} cy={y} r={14 + 40 * ring} fill="none" stroke={YEL} strokeWidth={5} opacity={1 - ring} />}
              {cal && f >= fs(T.measured) + i ? (
                <path transform={`translate(${x} ${y - 4}) scale(${0.85 * flick})`} d="M0 -30 C-14 -10 -16 4 -10 14 C-4 22 10 22 14 12 C18 0 8 -10 0 -30z" fill="#ff8a3d" stroke={INKC} strokeWidth={5} />
              ) : <circle cx={x} cy={y} r={13 * s} fill={YEL} stroke={INKC} strokeWidth={5} />}
            </g>
          );
        })}
      </svg>
      {yr > 0 && <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", fontFamily: "Anton", fontSize: 150, lineHeight: 1, color: YEL, textShadow: outline, transform: `scale(${yr})` }}>2021</div>}
      {nOn > 0 && <div style={{ position: "absolute", left: 0, right: 0, top: 870, textAlign: "center", fontFamily: "Anton", fontSize: 92, color: "#fff", textShadow: outline, opacity: crowd > 0.5 ? 0 : 1 }}>
        {nOn} PAÍS{nOn === 1 ? "" : "ES"}{cal ? <span style={{ color: "#ff8a3d" }}> · KCAL/DÍA</span> : null}
      </div>}
      {crowd > 0 && <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {crowdPts.map((p, i) => {
          const k = sm((crowd - p.d) / 0.5);
          if (k <= 0) return null;
          return <g key={i} transform={`translate(${p.x} ${p.y + 30 * (1 - k)}) scale(${p.s * k})`} opacity={k}>
            <rect x={-13} y={4} width={26} height={30} rx={12} fill="#fbfaf6" stroke={INKC} strokeWidth={4} />
            <circle cx={0} cy={-12} r={17} fill="#fbfaf6" stroke={INKC} strokeWidth={4} />
            <rect x={-17} y={22} width={6} height={6} fill={BLUEC} /><rect x={11} y={22} width={6} height={6} fill={BLUEC} />
          </g>;
        })}
      </svg>}
      <div style={{ position: "absolute", left: 0, right: 0, textAlign: "center", top: 985, fontFamily: MONO, fontSize: 26, color: "rgba(255,255,255,0.75)", opacity: sm((f - fs(T.measured)) / 10) * (1 - crowd) }}>método: agua doblemente marcada</div>
    </AbsoluteFill>
  );
};

// =====================================================================================================
// 2) Cámara térmica (gasto por kilo)
// =====================================================================================================
const GW = 135, GH = 150; // rejilla del "sensor" para la zona 1080x1200
const RAMP: [number, number, number][] = [[7, 11, 28], [20, 32, 74], [36, 64, 160], [47, 127, 224], [255, 138, 61], [255, 210, 63], [255, 251, 230]];
const ramp = (v: number): [number, number, number] => {
  const x = Math.min(0.9999, Math.max(0, v)) * (RAMP.length - 1), i = Math.floor(x), t = x - i, A = RAMP[i], B = RAMP[i + 1];
  return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
};
type ThermalCache = { pic: HTMLCanvasElement; field: Float32Array; small: HTMLCanvasElement; img: ImageData; stripes: Float32Array };
let TC: ThermalCache | null = null;
const thermalCache = (): ThermalCache => {
  if (TC) return TC;
  // imagen visible: habitación azul marino con el bebé (izq.) y el adulto (dcha.)
  const pic = document.createElement("canvas"); pic.width = 1080; pic.height = 1200;
  const g = pic.getContext("2d")!;
  const gr = g.createLinearGradient(0, 0, 0, 1200); gr.addColorStop(0, "#2c4278"); gr.addColorStop(0.72, "#22345f"); gr.addColorStop(0.72, "#4d4a6e"); gr.addColorStop(1, "#3a3656");
  g.fillStyle = gr; g.fillRect(0, 0, 1080, 1200);
  g.fillStyle = "#ffd23f"; g.beginPath(); g.ellipse(300, 1060, 210, 40, 0, 0, Math.PI * 2); g.fill();
  // máscaras de calor (mismo dibujo, en otro lienzo)
  const mask = document.createElement("canvas"); mask.width = 1080; mask.height = 1200;
  const m = mask.getContext("2d")!;
  const place = (ctx: CanvasRenderingContext2D, x: number, y: number, k: number, fn: (p: Pen) => void) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); fn(new Pen(ctx)); ctx.restore(); };
  for (const ctx of [g, m]) {
    place(ctx, 300 - 300 * 0.62, 1075 - 975 * 0.62, 0.62, (p) => drawBaby(p, { expr: "happy", arms: "up", t: 0 }));
    place(ctx, 720 - 300 * 0.95, 1090 - 975 * 0.95, 0.95, (p) => drawMonigote(p, { expr: "smile", arms: "down" }));
  }
  // campo: gasto por kilo relativo (0..1). Bebé ×1,5 → 0.92 ; adulto ×1,0 → 0.62 ; fondo frío 0.1
  const md = m.getImageData(0, 0, 1080, 1200).data;
  const raw = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    let s = 0, n = 0;
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const px = i * 8 + x, py = j * 8 + y; s += md[(py * 1080 + px) * 4 + 3]; n++; }
    const a = s / n / 255, isBaby = i * 8 < 520;
    raw[j * GW + i] = 0.1 + a * ((isBaby ? 0.92 : 0.62) - 0.1);
  }
  // óptica: desenfoque 3x3 dos veces
  let cur = raw;
  for (let pass = 0; pass < 2; pass++) {
    const nx = new Float32Array(GW * GH);
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      let s = 0, n = 0;
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const ii = i + x, jj = j + y; if (ii >= 0 && jj >= 0 && ii < GW && jj < GH) { s += cur[jj * GW + ii]; n++; } }
      nx[j * GW + i] = s / n;
    }
    cur = nx;
  }
  const r = rng(11), stripes = new Float32Array(GW); for (let i = 0; i < GW; i++) stripes[i] = (r() - 0.5) * 0.025;
  const small = document.createElement("canvas"); small.width = GW; small.height = GH;
  TC = { pic, field: cur, small, img: small.getContext("2d")!.createImageData(GW, GH), stripes };
  return TC;
};
const crosshair = (g: CanvasRenderingContext2D, x: number, y: number, k: number) => {
  const s = 26 + 60 * (1 - k);
  g.save(); g.lineWidth = 9; g.strokeStyle = "rgba(10,12,30,0.6)";
  const draw = () => { g.beginPath(); g.moveTo(x - s - 14, y); g.lineTo(x - s + 10, y); g.moveTo(x + s - 10, y); g.lineTo(x + s + 14, y); g.moveTo(x, y - s - 14); g.lineTo(x, y - s + 10); g.moveTo(x, y + s - 10); g.lineTo(x, y + s + 14); g.stroke(); g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.stroke(); };
  draw(); g.lineWidth = 4; g.strokeStyle = "#ffffff"; draw(); g.restore();
};
const label = (g: CanvasRenderingContext2D, txt: string, x: number, y: number, size: number, col = "#ffffff", font = MONO, align: CanvasTextAlign = "left") => {
  g.save(); g.font = `600 ${size}px ${font}`; g.textAlign = align; g.textBaseline = "middle"; g.lineJoin = "round";
  g.lineWidth = size * 0.28; g.strokeStyle = "rgba(8,10,24,0.85)"; g.strokeText(txt, x, y); g.fillStyle = col; g.fillText(txt, x, y); g.restore();
};
export const ThermalInsert: React.FC<{ f: number; a: number; b: number; T: Record<string, number>; fs: (s: number) => number }> = ({ f, a, b, T, fs }) => {
  const draw = (g: CanvasRenderingContext2D) => {
    const C = thermalCache(), Y0 = 120;
    // fondo general
    g.fillStyle = "#070b1c"; g.fillRect(0, 0, 1080, 1920);
    // barrido de arriba abajo en 1 s
    const scan = sm((f - a - 2) / 28) * 1200;
    // sensor: ruido nuevo cada frame
    const r = rng(1000 + f), d = C.img.data;
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const v = C.field[j * GW + i] + C.stripes[i] + (r() - 0.5) * 0.03;
      const vig = 1 - 0.18 * (((i - GW / 2) / (GW / 2)) ** 2 + ((j - GH / 2) / (GH / 2)) ** 2);
      const [R, G, Bc] = ramp(v * vig), o = (j * GW + i) * 4;
      d[o] = R; d[o + 1] = G; d[o + 2] = Bc; d[o + 3] = 255;
    }
    C.small.getContext("2d")!.putImageData(C.img, 0, 0);
    g.save(); g.beginPath(); g.rect(0, Y0, 1080, scan); g.clip();
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(C.small, 0, Y0, 1080, 1200);
    g.restore();
    g.save(); g.beginPath(); g.rect(0, Y0 + scan, 1080, 1200 - scan); g.clip(); g.drawImage(C.pic, 0, Y0); g.restore();
    if (scan < 1199) {
      const gl = g.createLinearGradient(0, Y0 + scan - 60, 0, Y0 + scan); gl.addColorStop(0, "rgba(255,138,61,0)"); gl.addColorStop(1, "rgba(255,138,61,0.35)");
      g.fillStyle = gl; g.fillRect(0, Y0 + scan - 60, 1080, 60);
      g.fillStyle = "#ffffff"; g.fillRect(0, Y0 + scan - 2, 1080, 4);
    }
    const on = scan > 1100;
    // escala (borde derecho)
    const sx = 1000, sy0 = Y0 + 140, sy1 = Y0 + 960;
    for (let y = sy0; y < sy1; y += 4) { const [R, G, Bc] = ramp(1 - (y - sy0) / (sy1 - sy0)); g.fillStyle = `rgb(${R},${G},${Bc})`; g.fillRect(sx, y, 34, 4); }
    g.strokeStyle = "#ffffff"; g.lineWidth = 3; g.strokeRect(sx, sy0, 34, sy1 - sy0);
    label(g, "ALTO", sx + 17, sy0 - 26, 26, "#ffffff", MONO, "center");
    label(g, "BAJO", sx + 17, sy1 + 26, 26, "#ffffff", MONO, "center");
    g.save(); g.translate(sx - 26, (sy0 + sy1) / 2); g.rotate(-Math.PI / 2); label(g, "GASTO POR KILO", 0, 0, 28, "#ffffff", MONO, "center"); g.restore();
    // sello de tiempo + aviso honesto
    label(g, "2021 · 29 PAÍSES · REC ●", 36, Y0 + 1160, 28, "#ffffff");
    label(g, "color = calorías por kilo, no temperatura", 36, Y0 + 40, 26, "rgba(255,255,255,0.85)");
    if (!on) return;
    // medidor del bebé: el valor sube de ×1,0 a ×1,5
    const kb = sm((f - fs(T.p50)) / 6), vb = interpolate(f, [fs(T.p50), fs(T.p50) + 20], [1.0, 1.5], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const bx = 300, by = Y0 + 860;
    if (f >= fs(T.p50) - 2) {
      crosshair(g, bx, by, kb);
      label(g, `×${(Math.round(vb * 10) / 10).toFixed(1).replace(".", ",")}`, bx + 74, by - 64, 64, "#ffffff");
      label(g, "BEBÉ 1 AÑO", bx + 74, by - 4, 30, "#ffffff");
    }
    const ka = sm((f - fs(T.adulto)) / 6), ax = 720, ay = Y0 + 820;
    if (f >= fs(T.adulto) - 2) {
      crosshair(g, ax, ay, ka);
      label(g, "×1,0", ax + 74, ay - 64, 64, "#ffffff");
      label(g, "ADULTO", ax + 74, ay - 4, 30, "#ffffff");
    }
    // veredicto: recuadro sobre el bebé
    if (f >= fs(T.kilo)) {
      const kv = sm((f - fs(T.kilo)) / 6);
      g.save(); g.globalAlpha = kv; g.strokeStyle = YEL; g.lineWidth = 10; g.setLineDash([]);
      g.strokeRect(90, Y0 + 520 - 30 * (1 - kv), 430, 580 + 60 * (1 - kv));
      g.restore();
      g.save(); g.globalAlpha = kv;
      g.fillStyle = YEL; g.fillRect(90, Y0 + 452, 430, 70);
      g.font = "48px Anton"; g.fillStyle = INKC; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("+50 % POR KILO", 305, Y0 + 490);
      g.restore();
    }
  };
  // fundido de salida en los 4 últimos frames
  return <AbsoluteFill style={{ opacity: 1 - sm((f - b + 4) / 4) * 0 }}><Canvas2D draw={draw} dep={f} /></AbsoluteFill>;
};

// =====================================================================================================
// 3) Curva del gasto por edad
// =====================================================================================================
/** modelo por tramos (gasto diario ajustado por tamaño, % del adulto), aproximación de Pontzer et al. 2021:
 *  recién nacido ≈ adulto, pico ≈ +50 % hacia el año, baja hasta ≈ 100 % a los 20, meseta hasta los 60, luego ≈ −0,7 %/año */
export const tee = (age: number) => {
  if (age <= 1) return 100 + 50 * Math.sin((Math.PI / 2) * age);
  if (age <= 20) return 100 + 50 * Math.exp(-(age - 1) / 5.2) - 50 * Math.exp(-19 / 5.2) * ((age - 1) / 19);
  if (age <= 60) return 100;
  return 100 * (1 - 0.007 * (age - 60));
};
const PX0 = 120, PX1 = 990, PY0 = 360, PY1 = 1010, YMIN = 60, YMAX = 160;
const ax = (age: number) => PX0 + Math.sqrt(age / 95) * (PX1 - PX0);
const ay = (v: number) => PY1 - ((v - YMIN) / (YMAX - YMIN)) * (PY1 - PY0);
const pencilAt = (g: CanvasRenderingContext2D, x: number, y: number, lift: number, red: boolean) => {
  g.save(); g.translate(x, y - lift);
  // sombra
  g.fillStyle = "rgba(36,23,38,0.18)"; g.beginPath(); g.ellipse(18 + lift * 0.8, 10 + lift * 0.9, 16 + lift * 0.3, 6, 0, 0, Math.PI * 2); g.fill();
  g.rotate(-0.9);
  // punta
  g.fillStyle = red ? RED : BLUEC; g.beginPath(); g.moveTo(0, 0); g.lineTo(-9, 24); g.lineTo(9, 24); g.closePath(); g.fill();
  g.fillStyle = "#e8c690"; g.beginPath(); g.moveTo(-9, 24); g.lineTo(-20, 64); g.lineTo(20, 64); g.lineTo(9, 24); g.closePath(); g.fill();
  // cuerpo hexagonal mitad roja / mitad azul
  g.fillStyle = red ? RED : BLUEC; g.fillRect(-20, 64, 40, 260);
  g.fillStyle = "rgba(255,255,255,0.25)"; g.fillRect(-20, 64, 10, 260);
  g.fillStyle = "rgba(0,0,0,0.15)"; g.fillRect(10, 64, 10, 260);
  g.strokeStyle = INKC; g.lineWidth = 4; g.strokeRect(-20, 64, 40, 260);
  g.restore();
};
/** texto a mano escrito letra a letra */
const hand = (g: CanvasRenderingContext2D, txt: string, x: number, y: number, k: number, col: string, size = 54) => {
  const n = Math.floor(txt.length * Math.min(1, k));
  if (n <= 0) return;
  g.save(); g.font = `700 ${size}px Caveat`; g.fillStyle = col; g.textBaseline = "alphabetic";
  let cx = x; const r = rng(txt.length * 31);
  for (let i = 0; i < n; i++) { const ch = txt[i]; g.save(); g.translate(cx, y + (r() - 0.5) * 3); g.rotate((r() - 0.5) * 0.06); g.fillText(ch, 0, 0); g.restore(); cx += g.measureText(ch).width; }
  g.restore();
};
/** guía ondulada que termina en un anillo sin cerrar alrededor del punto */
const leader = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, k: number, col: string) => {
  if (k <= 0) return;
  g.save(); g.strokeStyle = col; g.lineWidth = 4; g.lineCap = "round"; g.beginPath();
  const N = 24, m = Math.floor(N * Math.min(1, k));
  for (let i = 0; i <= m; i++) { const t = i / N, x = x0 + (x1 - x0) * t + Math.sin(t * 9) * 6, y = y0 + (y1 - y0) * t + Math.cos(t * 7) * 5; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
  if (k >= 1) { g.beginPath(); g.arc(x1, y1, 24, 0.4, Math.PI * 2 - 0.2); g.stroke(); }
  g.restore();
};
let PAPER: HTMLCanvasElement | null = null;
const paper = () => {
  if (PAPER) return PAPER;
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1920; const g = c.getContext("2d")!;
  g.fillStyle = CREAM; g.fillRect(0, 0, 1080, 1920);
  const r = rng(5); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(120,90,60,${0.03 + r() * 0.04})`; g.fillRect(r() * 1080, r() * 1920, 1 + r() * 3, 1); }
  g.fillStyle = "rgba(36,23,38,0.10)"; for (let y = 40; y < 1920; y += 40) for (let x = 40; x < 1080; x += 40) g.fillRect(x, y, 3, 3);
  PAPER = c; return c;
};
export const DataInsert: React.FC<{ f: number; a: number; b: number; T: Record<string, number>; fs: (s: number) => number }> = ({ f, a, b, T, fs }) => {
  const draw = (g: CanvasRenderingContext2D) => {
    const slide = 1 - sm((f - a) / 7);
    g.save(); g.translate(0, slide * 1920 * 0.6);
    g.drawImage(paper(), 0, 0);
    // título y kicker
    g.font = "600 66px Newsreader"; g.fillStyle = INKC; g.textAlign = "left"; g.fillText("Calorías por kilo, según la edad", 70, 190);
    g.font = "500 27px 'IBM Plex Mono'"; g.fillStyle = "rgba(36,23,38,0.7)"; g.fillText("gasto diario ajustado por tamaño · % del adulto", 72, 245);
    g.fillText("Pontzer et al., Science 2021 · curva aproximada", 72, 285);
    // ejes y rejilla
    g.strokeStyle = "rgba(36,23,38,0.16)"; g.lineWidth = 2;
    for (const v of [80, 120, 140]) { g.beginPath(); g.moveTo(PX0, ay(v)); g.lineTo(PX1, ay(v)); g.stroke(); }
    g.strokeStyle = "rgba(36,23,38,0.45)"; g.setLineDash([10, 10]); g.beginPath(); g.moveTo(PX0, ay(100)); g.lineTo(PX1, ay(100)); g.stroke(); g.setLineDash([]);
    g.strokeStyle = INKC; g.lineWidth = 5; g.beginPath(); g.moveTo(PX0, PY0 - 20); g.lineTo(PX0, PY1); g.lineTo(PX1 + 20, PY1); g.stroke();
    g.font = "500 28px 'IBM Plex Mono'"; g.fillStyle = INKC; g.textAlign = "right";
    for (const v of [60, 80, 100, 120, 140, 160]) g.fillText(`${v}`, PX0 - 14, ay(v) + 9);
    g.textAlign = "center";
    for (const age of [0, 1, 5, 10, 20, 30, 40, 60, 80, 95]) { g.fillText(`${age}`, ax(age), PY1 + 42); g.fillRect(ax(age) - 1.5, PY1, 3, 12); }
    g.fillText("edad (años)", (PX0 + PX1) / 2, PY1 + 88);
    g.textAlign = "left";
    // trazado progresivo de la curva: 0→1 año, 1→20, 20→60 (meseta), 60→95
    const k1 = sm((f - a - 6) / 9), k2 = sm((f - a - 15) / (fs(T.v20) - a - 15)), k3 = sm((f - fs(T.v20)) / (fs(T.v60) + 6 - fs(T.v20))), k4 = sm((f - fs(T.v60) - 8) / 14);
    const seg = (a0: number, a1: number, k: number, col: string, w: number) => {
      if (k <= 0) return null as null | [number, number];
      g.save(); g.strokeStyle = col; g.lineWidth = w; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath();
      const N = 60; let last: [number, number] = [0, 0];
      for (let i = 0; i <= N * k; i++) { const age = a0 + ((a1 - a0) * i) / N, x = ax(age), y = ay(tee(age)); last = [x, y]; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke(); g.restore(); return last;
    };
    // banda azul de la meseta
    if (k3 > 0) { g.fillStyle = `rgba(47,127,224,${0.14 * k3})`; g.fillRect(ax(20), PY0 - 10, (ax(60) - ax(20)) * k3, PY1 - PY0 + 10); }
    const tips = [seg(0, 1, k1, RED, 9), seg(1, 20, k2, INKC, 8), seg(20, 60, k3, BLUEC, 11), seg(60, 95, k4, "rgba(36,23,38,0.55)", 7)];
    // nota roja del pico (récord)
    const kp = sm((f - a - 14) / 12);
    if (kp > 0) {
      g.fillStyle = RED; g.beginPath(); g.arc(ax(1), ay(150), 12 * kp, 0, Math.PI * 2); g.fill();
      leader(g, ax(1) + 210, ay(150) - 40, ax(1) + 30, ay(150) - 6, kp * 1.3, RED);
      hand(g, "1 año: +50 %", ax(1) + 220, ay(150) - 34, (kp - 0.3) * 1.6, RED, 60);
    }
    // nota azul de la meseta
    const kq = sm((f - fs(T.v60) - 2) / 14);
    if (kq > 0) hand(g, "20 a 60: casi plano", ax(20) + 12, ay(100) - 245, kq * 1.2, BLUEC, 60);
    // nota pequeña después de los 60 (honestidad: luego sí baja despacio)
    const kr = sm((f - fs(T.v60) - 22) / 14);
    if (kr > 0) { hand(g, "y luego", ax(60) - 110, ay(70), kr * 2, "rgba(36,23,38,0.75)", 40); hand(g, "baja despacio", ax(60) - 110, ay(70) + 42, kr * 1.4 - 0.4, "rgba(36,23,38,0.75)", 40); }
    // marca de los 30
    const k30 = sm((f - fs(T.apenas) + 10) / 10);
    if (k30 > 0) {
      g.save(); g.globalAlpha = k30; g.strokeStyle = RED; g.lineWidth = 4; g.setLineDash([12, 10]);
      g.beginPath(); g.moveTo(ax(30), PY1); g.lineTo(ax(30), ay(100) + 30); g.stroke(); g.restore();
      hand(g, "tus 30", ax(30) - 50, PY1 - 30, k30 * 1.4, RED, 46);
    }
    // el monigote camina por la meseta
    const kw = sm((f - fs(T.apenas) + 18) / 8);
    if (kw > 0) {
      const t = Math.min(1, Math.max(0, (f - fs(T.apenas) + 18) / (b - fs(T.apenas) + 18)));
      const age = 22 + 34 * t, x = ax(age), y = ay(100) - 6, s = 0.22;
      g.save(); g.globalAlpha = kw; g.translate(x - 300 * s, y - 975 * s); g.scale(s, s);
      drawMonigote(new Pen(g), { expr: "happy", arms: "walk", walk: f * 0.45, belly: 0.2 });
      g.restore();
    }
    // lápiz en la punta activa
    const active = tips.map((p, i) => ({ p, i })).filter((x) => x.p).pop();
    const doneAll = k4 >= 1;
    if (active && active.p && !doneAll) pencilAt(g, active.p[0], active.p[1], 4 + 4 * Math.abs(Math.sin(f * 0.8)), active.i === 0);
    g.restore();
  };
  return <AbsoluteFill><Canvas2D draw={draw} dep={f} /></AbsoluteFill>;
};
