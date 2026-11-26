// "¿Qué es el efecto Ben Franklin?" — versión con ilustraciones (ChatGPT) y clips (Google Flow),
// montada como "El Barco de Teseo": cortes secos, zoom/paneo suave, subtítulos blancos con palabras clave en amarillo
// y franja de título fija abajo.
import React from "react";
import { AbsoluteFill, Audio, getInputProps, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import "@fontsource/montserrat/800.css";
import "@fontsource/caveat/700.css";
import CAPS from "../franklin/captions.json";
import { Intro, INTRO_FRAMES } from "./Intro";

export const FRANKLIN2_FRAMES = 1470 + 54;
const FPS = 30;
const fs = (s: number) => Math.round(s * FPS);
// zona segura TikTok/Shorts: arriba la barra «Siguiendo/Para ti», abajo usuario y descripción, a la derecha los iconos
const SAFE = { top: 250, caps: 1110, band: 1290 };
const props = () => getInputProps() as { noaudio?: boolean; nocap?: boolean };
const cl = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };
const back = (x: number) => { const t = cl(x), c = 1.8; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

type Move = { s0: number; s1: number; ox: number; oy: number; x0?: number; x1?: number; y0?: number; y1?: number };
type Shot = { a: number; b: number; src: string; video?: boolean; rate?: number; move?: Move; shake?: number };
// tiempos sacados de los tiempos de palabra de la voz (public/words_franklin.json)
const SHOTS: Shot[] = [
  { a: 0, b: 4.0, src: "01.mp4", video: true },
  { a: 4.0, b: 6.25, src: "02.png", move: { s0: 1.02, s1: 1.16, ox: 50, oy: 28 } },
  { a: 6.25, b: 9.4, src: "03.png", move: { s0: 1.0, s1: 1.1, ox: 42, oy: 30 } },
  { a: 9.4, b: 11.95, src: "04.png", move: { s0: 1.14, s1: 1.14, ox: 50, oy: 40, x0: -4, x1: 4 } },
  { a: 11.95, b: 16.2, src: "05.mp4", video: true, rate: 0.95 },
  { a: 16.2, b: 18.6, src: "06.png", move: { s0: 1.04, s1: 1.12, ox: 45, oy: 35 }, shake: 17.3 },
  { a: 18.6, b: 21.4, src: "07.png", move: { s0: 1.0, s1: 1.18, ox: 66, oy: 42 } },
  { a: 21.4, b: 24.0, src: "08.mp4", video: true, rate: 1.0 },
  { a: 24.0, b: 27.8, src: "09.png", move: { s0: 1.06, s1: 1.06, ox: 50, oy: 30, x0: 3, x1: -3 } },
  { a: 27.8, b: 29.8, src: "10.png", move: { s0: 1.05, s1: 1.12, ox: 50, oy: 28 } },
  { a: 29.8, b: 31.2, src: "10.png", move: { s0: 1.9, s1: 2.05, ox: 66, oy: 18 } }, // "¿Por qué?": primer plano del rival
  { a: 31.2, b: 34.9, src: "12.mp4", video: true },
  { a: 34.9, b: 37.4, src: "13.png", move: { s0: 1.02, s1: 1.14, ox: 60, oy: 20 } },
  { a: 37.4, b: 42.3, src: "14.png", move: { s0: 1.12, s1: 1.12, ox: 50, oy: 35, x0: 4, x1: -4 } },
  { a: 42.3, b: 46.0, src: "15.png", move: { s0: 1.0, s1: 1.06, ox: 50, oy: 30 }, shake: 45.2 },
  { a: 46.0, b: 49.0, src: "16.mp4", video: true },
];

const ShotView: React.FC<{ s: Shot }> = ({ s }) => {
  const f = useCurrentFrame(), dur = fs(s.b) - fs(s.a), k = ease(f / dur);
  if (s.video) {
    return <OffthreadVideo src={staticFile("franklin/" + s.src)} muted playbackRate={s.rate ?? 1} style={{ width: 1080, height: 1920, objectFit: "cover" }} />;
  }
  const m = s.move!;
  const sc = interpolate(k, [0, 1], [m.s0, m.s1]);
  const tx = interpolate(k, [0, 1], [m.x0 ?? 0, m.x1 ?? 0]), ty = interpolate(k, [0, 1], [m.y0 ?? 0, m.y1 ?? 0]);
  let sh = 0;
  if (s.shake) { const d = (f - (fs(s.shake) - fs(s.a))) / FPS; if (d >= 0 && d < 0.35) sh = Math.sin(d * 70) * 14 * (1 - d / 0.35); }
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={staticFile("franklin/" + s.src)} style={{ width: 1080, height: 1920, objectFit: "cover", transformOrigin: `${m.ox}% ${m.oy}%`, transform: `translate(${tx + sh / 10.8}%, ${ty}%) scale(${sc})` }} />
    </AbsoluteFill>
  );
};

// ---------- textos encima ----------
const OUT = "-4px -4px 0 #111, 4px -4px 0 #111, -4px 4px 0 #111, 4px 4px 0 #111, 0 4px 0 #111, 0 -4px 0 #111, 4px 0 0 #111, -4px 0 0 #111, 0 8px 10px rgba(0,0,0,0.35)";
const Note: React.FC<{ txt: string; a: number; b: number; top: number; left?: number; size?: number; color?: string; rot?: number }> = ({ txt, a, b, top, left = 540, size = 92, color = "#ffffff", rot = -3 }) => {
  const f = useCurrentFrame(), t = f / FPS;
  if (t < a || t >= b) return null;
  const k = back((t - a) / 0.3);
  top = Math.max(top, SAFE.top); left = Math.min(left, 820);
  return (
    <div style={{ position: "absolute", top, left, transform: `translate(-50%,0) rotate(${rot}deg) scale(${k})`, fontFamily: "Caveat", fontWeight: 700, fontSize: size, color, whiteSpace: "pre", textAlign: "center", lineHeight: 1.0,
      textShadow: OUT }}>{txt}</div>
  );
};
const Stamp: React.FC<{ kind: "x" | "ok"; at: number; until: number; x: number; y: number; r: number }> = ({ kind, at, until, x, y, r }) => {
  const f = useCurrentFrame(), t = f / FPS;
  if (t < at || t >= until) return null;
  const k = cl((t - at) / 0.3), col = kind === "x" ? "#e3262b" : "#24b34b";
  const d = kind === "x" ? `M ${-r} ${-r} L ${r} ${r} M ${r} ${-r} L ${-r} ${r}` : `M ${-r} 0 L ${-r * 0.3} ${r * 0.7} L ${r} ${-r * 0.8}`;
  return (
    <svg style={{ position: "absolute", left: x - r - 20, top: y - r - 20 }} width={2 * r + 40} height={2 * r + 40} viewBox={`${-r - 20} ${-r - 20} ${2 * r + 40} ${2 * r + 40}`}>
      <path d={d} stroke="#111" strokeWidth={r * 0.42} strokeLinecap="round" strokeLinejoin="round" fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - k} />
      <path d={d} stroke={col} strokeWidth={r * 0.26} strokeLinecap="round" strokeLinejoin="round" fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - k} />
    </svg>
  );
};
const Qs: React.FC<{ a: number; b: number }> = ({ a, b }) => {
  const f = useCurrentFrame(), t = f / FPS;
  if (t < a || t >= b) return null;
  return <>{[0, 1, 2].map((i) => { const k = back((t - a - i * 0.15) / 0.25); return <div key={i} style={{ position: "absolute", left: 640 + i * 120, top: 300 + (i % 2) * 60, transform: `rotate(${(i - 1) * 14}deg) scale(${k})`, fontFamily: "Montserrat", fontWeight: 800, fontSize: 150, color: "#ffd23f", textShadow: OUT }}>?</div>; })}</>;
};

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const C = (CAPS as { a: number; b: number; words: { w: string; a: number; hot: boolean }[] }[]).find((c) => f >= c.a && f < c.b);
  if (!C) return null;
  const k = back((f - C.a) / 5);
  return (
    <div style={{ position: "absolute", left: 50, right: 150, top: SAFE.caps, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 22px", transform: `scale(${0.85 + 0.15 * k})` }}>
      {C.words.map((w, i) => (
        <span key={i} style={{ fontFamily: "Montserrat", fontWeight: 800, fontSize: 78, lineHeight: 1.1, color: w.hot ? "#ffd23f" : "#ffffff", textShadow: OUT }}>{w.w}</span>
      ))}
    </div>
  );
};

export const Franklin2: React.FC = () => {
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence durationInFrames={INTRO_FRAMES}><Intro /></Sequence>
      <Sequence from={INTRO_FRAMES}>
      {SHOTS.map((s, i) => (
        <Sequence key={i} from={fs(s.a)} durationInFrames={fs(s.b) - fs(s.a)}>
          <ShotView s={s} />
        </Sequence>
      ))}
      {/* textos escritos a mano y marcas */}
      <Note txt={"Filadelfia, ~1730"} a={9.6} b={11.95} top={170} />
      <Stamp kind="x" at={17.3} until={18.6} x={300} y={760} r={150} />
      <Note txt={"un libro\nmuy raro"} a={19.7} b={21.4} top={160} left={700} rot={4} />
      <Note txt={"¡GRACIAS!"} a={22.9} b={24.0} top={200} left={560} />
      <Qs a={29.95} b={31.2} />
      <Note txt={"«si le ayudé…\n¡será que me cae bien!»"} a={34.9} b={37.4} top={930} size={80} />
      <Note txt={"1969"} a={38.3} b={42.3} top={90} left={760} size={170} rot={-6} />
      <Note txt={"Jecker y Landy"} a={38.8} b={42.3} top={280} left={760} size={64} rot={-4} />
      <Stamp kind="ok" at={44.2} until={46.0} x={270} y={420} r={90} />
      <Stamp kind="x" at={45.2} until={46.0} x={810} y={420} r={90} />
      {/* franja de título fija */}
      <div style={{ position: "absolute", left: 0, right: 0, top: SAFE.band, height: 118, background: "rgba(14,40,24,0.82)", display: "flex", alignItems: "center", justifyContent: "center", paddingRight: 110,
        fontFamily: "Montserrat", fontWeight: 800, fontSize: 66, color: "#ffffff", letterSpacing: 1, whiteSpace: "nowrap", textShadow: "0 4px 0 #000" }}>EFECTO BEN FRANKLIN</div>
      {!props().nocap && <Captions />}
      </Sequence>
      {!props().noaudio && <Audio src={staticFile("mix_franklin2.wav")} />}
    </AbsoluteFill>
  );
};
