// Intro estilo "Barco de Teseo": cuadrícula de temas de psicología y zoom hasta la casilla de Ben Franklin.
import React, { useEffect, useRef } from "react";
import { AbsoluteFill, continueRender, delayRender, Img, staticFile, useCurrentFrame } from "remotion";
import { Pen } from "../look/toon";
import { drawMonigote, MOpts } from "../universo25/monigote";

export const INTRO_FRAMES = 54; // 1,8 s
const TW = 540, TH = 480;
export type Tile = { label: string; bg: string; draw?: (g: CanvasRenderingContext2D) => void; img?: string; imgW?: number; imgX?: number; imgY?: number };

const mono = (g: CanvasRenderingContext2D, o: MOpts, x: number, sole: number, s: number) => {
  g.save(); g.translate(x, sole); g.scale(s, s); g.translate(-300, -975); drawMonigote(new Pen(g), o); g.restore();
};
const txt = (g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, fill: string) => {
  g.font = `800 ${size}px Montserrat`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  g.lineWidth = size * 0.16; g.strokeStyle = "#111"; g.strokeText(s, x, y); g.fillStyle = fill; g.fillText(s, x, y);
};

export const TILES_FRANKLIN: Tile[] = [
  { label: "BEN FRANKLIN", bg: "#3c8f5a", img: "franklin/03.png", imgW: 700, imgX: -110, imgY: -40 }, // casilla con la ilustración
  { label: "EFECTO HALO", bg: "#6a3fa0", draw: (g) => {
    mono(g, { expr: "proud", arms: "down" }, 270, 400, 0.36);
    g.strokeStyle = "#ffd23f"; g.lineWidth = 12; g.beginPath(); g.ellipse(270, 110, 70, 18, 0, 0, 7); g.stroke();
  } },
  { label: "MANDELA", bg: "#1f7f8c", draw: (g) => {
    mono(g, { expr: "doubt", arms: "head" }, 270, 400, 0.36);
    txt(g, "?", 390, 110, 90, "#ffd23f"); txt(g, "?", 150, 140, 70, "#ffd23f");
  } },
  { label: "DUNNING-KRUGER", bg: "#7d8a2a", draw: (g) => {
    mono(g, { expr: "smug", arms: "cheer" }, 270, 400, 0.36);
    g.fillStyle = "#ffd23f"; g.strokeStyle = "#111"; g.lineWidth = 6; g.beginPath();
    g.moveTo(225, 95); g.lineTo(240, 55); g.lineTo(260, 85); g.lineTo(270, 45); g.lineTo(280, 85); g.lineTo(300, 55); g.lineTo(315, 95); g.closePath(); g.fill(); g.stroke();
  } },
  { label: "EFECTO FOCO", bg: "#26304f", draw: (g) => {
    g.fillStyle = "rgba(255,240,170,0.35)"; g.beginPath(); g.moveTo(240, 0); g.lineTo(300, 0); g.lineTo(400, 410); g.lineTo(140, 410); g.closePath(); g.fill();
    mono(g, { expr: "worried", arms: "cower" }, 270, 400, 0.36);
  } },
  { label: "ASCH", bg: "#8a3a8f", draw: (g) => {
    mono(g, { expr: "smile", arms: "point" }, 130, 400, 0.27); mono(g, { expr: "smile", arms: "point" }, 270, 400, 0.27);
    mono(g, { expr: "worried", arms: "down" }, 410, 400, 0.27);
  } },
  { label: "ZEIGARNIK", bg: "#2f63b5", draw: (g) => {
    mono(g, { expr: "tired", arms: "down" }, 200, 400, 0.36);
    g.fillStyle = "#fff"; g.strokeStyle = "#111"; g.lineWidth = 6; g.beginPath(); g.roundRect(330, 150, 160, 40, 20); g.fill(); g.stroke();
    g.fillStyle = "#ffd23f"; g.beginPath(); g.roundRect(334, 154, 72, 32, 16); g.fill();
  } },
  { label: "STROOP", bg: "#a8325e", draw: (g) => {
    txt(g, "ROJO", 270, 150, 110, "#3a8fe8"); mono(g, { expr: "dazed", arms: "shrug" }, 270, 410, 0.26);
  } },
];

const Grid: React.FC<{ tiles: Tile[] }> = ({ tiles }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const h = delayRender("intro-grid");
    document.fonts.load("800 60px Montserrat").then(() => {
      const g = ref.current!.getContext("2d")!; g.clearRect(0, 0, 1080, 1920);
      tiles.forEach((t, i) => {
        const x = (i % 2) * TW, y = Math.floor(i / 2) * TH;
        g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, TW, TH); g.clip();
        if (!t.img) { g.fillStyle = t.bg; g.fillRect(0, 0, TW, TH); t.draw?.(g); }
        txt(g, t.label, TW / 2, TH - 52, t.label.length > 12 ? 50 : 60, "#ffffff");
        g.restore();
      });
      g.strokeStyle = "#f4f1ea"; g.lineWidth = 8;
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(0, i * TH); g.lineTo(1080, i * TH); g.stroke(); }
      g.beginPath(); g.moveTo(TW, 0); g.lineTo(TW, 1920); g.stroke();
      continueRender(h);
    });
  }, []);
  return <canvas ref={ref} width={1080} height={1920} style={{ position: "absolute", inset: 0 }} />;
};

const OUT = "-4px -4px 0 #111, 4px -4px 0 #111, -4px 4px 0 #111, 4px 4px 0 #111, 0 4px 0 #111, 0 -4px 0 #111, 4px 0 0 #111, -4px 0 0 #111";
const back = (x: number) => { const t = Math.min(1, Math.max(0, x)), c = 1.8; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

export const Intro: React.FC<{ tiles?: Tile[]; caption?: [string, string, string] }> = ({ tiles = TILES_FRANKLIN, caption = ["EFECTOS", " PSICOLÓGICOS", "EXPLICADOS HOY"] }) => {
  const f = useCurrentFrame();
  // zoom acelerado hacia la casilla destacada (arriba a la izquierda), como en el Barco de Teseo
  const u = Math.min(1, Math.max(0, (f - 16) / (INTRO_FRAMES - 16)));
  const k = u * u * u;
  const s = 1 + k * 1.0; // 1 → 2 (la casilla ocupa el ancho)
  const k2 = back(f / 6);
  return (
    <AbsoluteFill style={{ background: "#f4f1ea", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "0% 0%", transform: `scale(${s})` }}>
        {tiles.map((t, i) => t.img ? (
          <div key={i} style={{ position: "absolute", left: (i % 2) * TW, top: Math.floor(i / 2) * TH, width: TW, height: TH, overflow: "hidden", background: t.bg }}>
            <Img src={staticFile(t.img)} style={{ position: "absolute", width: t.imgW ?? 700, left: t.imgX ?? -80, top: t.imgY ?? -40 }} />
          </div>) : null)}
        <Grid tiles={tiles} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 100, top: 1110, textAlign: "center", transform: `scale(${0.85 + 0.15 * k2})`,
        fontFamily: "Montserrat", fontWeight: 800, fontSize: 86, lineHeight: 1.1, color: "#fff", textShadow: OUT }}>
        <span style={{ color: "#ffd23f" }}>{caption[0]}</span>{caption[1]}<br />{caption[2]}
      </div>
    </AbsoluteFill>
  );
};
