// «Las personas con estos 4 rasgos» — estilo oscuro (cine negro stickman).
// 22 imágenes de ChatGPT con movimiento de cámara; cortes secos, viñeta y grano,
// subtítulos serif en blanco centrados (palabras clave en rojo) y chasquidos en los remates (en el audio).
import React from "react";
import { AbsoluteFill, Audio, getInputProps, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import "@fontsource/newsreader/600.css";
import CAPS from "./captions.json";
import WORDS from "../../public/rasgos/words.json";
// texto original (mayúsculas de frase y puntuación) por frame de inicio de palabra
const ORIG = new Map((WORDS as { w: string; s: number }[]).map((w) => [Math.round(w.s * 30), w.w]));

export const RASGOS_FRAMES = 2460; // 82 s
const FPS = 30;
const fs = (s: number) => Math.round(s * FPS);
const props = () => getInputProps() as { noaudio?: boolean; nocap?: boolean };
const cl = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };

type Shot = { a: number; b: number; src: string; push?: [number, number, number, number] };
// tiempos de palabra de la voz (public/interes/words.json)
const SHOTS: Shot[] = [
  { a: 0, b: 2.34, src: "01.png", push: [1.0, 1.12, 50, 35] },
  { a: 2.34, b: 4.8, src: "02.png", push: [1.12, 1.0, 50, 40] },
  { a: 4.8, b: 7.74, src: "03.png", push: [1.0, 1.1, 45, 35] },
  { a: 7.74, b: 11.2, src: "04.png", push: [1.0, 1.14, 50, 35] },
  { a: 11.2, b: 13.6, src: "05.png", push: [1.1, 1.0, 50, 40] },
  { a: 13.6, b: 16.66, src: "06.png", push: [1.0, 1.12, 55, 40] },
  { a: 16.66, b: 19.94, src: "07.png", push: [1.0, 1.12, 50, 35] },
  { a: 19.94, b: 24.24, src: "08.png", push: [1.12, 1.0, 50, 40] },
  { a: 24.24, b: 25.84, src: "09.png", push: [1.0, 1.1, 45, 35] },
  { a: 25.84, b: 27.48, src: "10.png", push: [1.0, 1.14, 50, 35] },
  { a: 27.48, b: 30.52, src: "11.png", push: [1.1, 1.0, 50, 40] },
  { a: 30.52, b: 33.64, src: "12.png", push: [1.0, 1.12, 55, 40] },
  { a: 33.64, b: 38.74, src: "13.png", push: [1.0, 1.12, 50, 35] },
  { a: 38.74, b: 42.42, src: "14.png", push: [1.12, 1.0, 50, 40] },
  { a: 42.42, b: 46.76, src: "15.png", push: [1.0, 1.1, 45, 35] },
  { a: 46.76, b: 50.88, src: "16.png", push: [1.0, 1.14, 50, 35] },
  { a: 50.88, b: 59.56, src: "17.png", push: [1.1, 1.0, 50, 40] },
  { a: 59.56, b: 62.16, src: "18.png", push: [1.0, 1.12, 55, 40] },
  { a: 62.16, b: 65.64, src: "19.png", push: [1.0, 1.12, 50, 35] },
  { a: 65.64, b: 71.4, src: "20.png", push: [1.12, 1.0, 50, 40] },
  { a: 71.4, b: 76.1, src: "21.png", push: [1.0, 1.1, 45, 35] },
  { a: 76.1, b: 82.0, src: "22.png", push: [1.0, 1.2, 55, 45] },
];

const ShotView: React.FC<{ s: Shot }> = ({ s }) => {
  const f = useCurrentFrame(), dur = s.b - s.a;
  if (s.src.endsWith(".mp4")) {
    // clips de 4 s: si el plano es más largo, cámara lenta (nunca por debajo de 0,65)
    const rate = Math.max(0.65, Math.min(1, 4.0 / dur));
    return <OffthreadVideo src={staticFile("rasgos/" + s.src)} muted playbackRate={rate} style={{ width: 1080, height: 1920, objectFit: "cover" }} />;
  }
  const [s0, s1, ox, oy] = s.push!;
  const k = ease(f / (dur * FPS));
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={staticFile("rasgos/" + s.src)} style={{ width: 1080, height: 1920, objectFit: "cover", transformOrigin: `${ox}% ${oy}%`, transform: `scale(${interpolate(k, [0, 1], [s0, s1])})` }} />
    </AbsoluteFill>
  );
};

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const C = (CAPS as { a: number; b: number; words: { w: string; a: number; hot: boolean }[] }[]).find((c) => f >= c.a && f < c.b);
  if (!C) return null;
  const a = cl((f - C.a) / 5);
  return (
    <div style={{ position: "absolute", left: 70, right: 170, top: 1060, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 18px", opacity: a, transform: `translateY(${(1 - a) * 10}px)` }}>
      {C.words.map((w, i) => (
        <span key={i} style={{ fontFamily: "Newsreader", fontWeight: 600, fontSize: 70, lineHeight: 1.15, color: w.hot ? "#ff3b3b" : "#f2f2f2",
          textShadow: "0 0 12px rgba(0,0,0,0.95), 0 3px 4px rgba(0,0,0,0.9)" }}>{ORIG.get(w.a) ?? w.w.toLowerCase()}</span>
      ))}
    </div>
  );
};

/** grano de película animado (ruido SVG que cambia de semilla cada 2 frames) */
const Grain: React.FC = () => {
  const f = useCurrentFrame(), seed = Math.floor(f / 2) % 50;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 0.09, mixBlendMode: "screen", pointerEvents: "none" }}>
      <filter id={`g${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed} /><feColorMatrix type="saturate" values="0" /></filter>
      <rect width="100%" height="100%" filter={`url(#g${seed})`} />
    </svg>
  );
};

/** número grande de cada rasgo (1–4) cuando la voz lo dice */
const NUMS: [number, string][] = [[7.74, "1"], [19.94, "2"], [38.74, "3"], [50.88, "4"]];
const BigNum: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const cur = NUMS.filter(([a]) => t >= a && t < a + 2.6).pop();
  if (!cur) return null;
  const d = t - cur[0], a = cl(d / 0.15) * (1 - cl((d - 2.1) / 0.5)), sc = 1.25 - 0.25 * ease(d / 0.35);
  return (
    <div style={{ position: "absolute", left: 70, top: 210, textAlign: "left", opacity: a, transform: `scale(${sc})`, transformOrigin: "0% 0%",
      fontFamily: "Newsreader", fontWeight: 600, fontSize: 240, lineHeight: 1, color: "#ff3b3b", textShadow: "0 0 40px rgba(255,40,40,0.45), 0 6px 10px rgba(0,0,0,0.9)" }}>{cur[1]}</div>
  );
};

export const Rasgos: React.FC = () => {
  const f = useCurrentFrame();
  const fadeOut = cl((f - fs(81.2)) / fs(0.8));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {SHOTS.map((s, i) => (
        <Sequence key={i} from={fs(s.a)} durationInFrames={fs(s.b) - fs(s.a)}>
          <ShotView s={s} />
        </Sequence>
      ))}
      {/* viñeta */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.65) 100%)" }} />
      <Grain />
      <BigNum />
      {!props().nocap && <Captions />}
      <AbsoluteFill style={{ background: "#000", opacity: fadeOut }} />
      {!props().noaudio && <Audio src={staticFile("rasgos/mix.wav")} />}
    </AbsoluteFill>
  );
};
