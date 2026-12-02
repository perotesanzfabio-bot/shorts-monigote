// «Señales de que vibras alto» — estilo oscuro (cine negro stickman); las tarjetas de número vienen en las imágenes.
// 22 imágenes de ChatGPT con movimiento de cámara; cortes secos, viñeta y grano,
// subtítulos serif en blanco centrados (palabras clave en rojo) y chasquidos en los remates (en el audio).
import React from "react";
import { AbsoluteFill, Audio, getInputProps, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import "@fontsource/newsreader/600.css";
import CAPS from "./captions.json";
import WORDS from "../../public/vibras/words.json";
// texto original (mayúsculas de frase y puntuación) por frame de inicio de palabra
const ORIG = new Map((WORDS as { w: string; s: number }[]).map((w) => [Math.round(w.s * 30), w.w]));

export const VIBRAS_FRAMES = 2352; // 78,4 s
const FPS = 30;
const fs = (s: number) => Math.round(s * FPS);
const props = () => getInputProps() as { noaudio?: boolean; nocap?: boolean };
const cl = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };

type Shot = { a: number; b: number; src: string; push?: [number, number, number, number] };
// tiempos de palabra de la voz (public/interes/words.json)
const SHOTS: Shot[] = [
  { a: 0, b: 2.54, src: "01.png", push: [1.0, 1.12, 50, 35] },
  { a: 2.54, b: 3.84, src: "02.png", push: [1.06, 1.0, 50, 30] },
  { a: 3.84, b: 7.44, src: "03.png", push: [1.12, 1.0, 50, 40] },
  { a: 7.44, b: 12.1, src: "04.png", push: [1.0, 1.1, 45, 35] },
  { a: 12.1, b: 13.52, src: "05.png", push: [1.06, 1.0, 50, 30] },
  { a: 13.52, b: 16.58, src: "06.png", push: [1.0, 1.14, 50, 35] },
  { a: 16.58, b: 21.38, src: "07.png", push: [1.1, 1.0, 50, 40] },
  { a: 21.38, b: 23.08, src: "08.png", push: [1.06, 1.0, 50, 30] },
  { a: 23.08, b: 25.94, src: "09.png", push: [1.0, 1.12, 55, 40] },
  { a: 25.94, b: 33.32, src: "10.png", push: [1.0, 1.12, 50, 35] },
  { a: 33.32, b: 35.04, src: "11.png", push: [1.06, 1.0, 50, 30] },
  { a: 35.04, b: 40.28, src: "12.png", push: [1.12, 1.0, 50, 40] },
  { a: 40.28, b: 46.14, src: "13.png", push: [1.0, 1.1, 45, 35] },
  { a: 46.14, b: 48.32, src: "14.png", push: [1.06, 1.0, 50, 30] },
  { a: 48.32, b: 52.54, src: "15.png", push: [1.0, 1.14, 50, 35] },
  { a: 52.54, b: 58.36, src: "16.png", push: [1.1, 1.0, 50, 40] },
  { a: 58.36, b: 60.2, src: "17.png", push: [1.06, 1.0, 50, 30] },
  { a: 60.2, b: 63.58, src: "18.png", push: [1.0, 1.12, 55, 40] },
  { a: 63.58, b: 68.28, src: "19.png", push: [1.0, 1.12, 50, 35] },
  { a: 68.28, b: 70.14, src: "20.png", push: [1.06, 1.0, 50, 30] },
  { a: 70.14, b: 73.32, src: "21.png", push: [1.12, 1.0, 50, 40] },
  { a: 73.32, b: 78.4, src: "22.png", push: [1.0, 1.18, 55, 45] },
];

const ShotView: React.FC<{ s: Shot }> = ({ s }) => {
  const f = useCurrentFrame(), dur = s.b - s.a;
  if (s.src.endsWith(".mp4")) {
    // clips de 4 s: si el plano es más largo, cámara lenta (nunca por debajo de 0,65)
    const rate = Math.max(0.65, Math.min(1, 4.0 / dur));
    return <OffthreadVideo src={staticFile("vibras/" + s.src)} muted playbackRate={rate} style={{ width: 1080, height: 1920, objectFit: "cover" }} />;
  }
  const [s0, s1, ox, oy] = s.push!;
  const k = ease(f / (dur * FPS));
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={staticFile("vibras/" + s.src)} style={{ width: 1080, height: 1920, objectFit: "cover", transformOrigin: `${ox}% ${oy}%`, transform: `scale(${interpolate(k, [0, 1], [s0, s1])})` }} />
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

export const Vibras: React.FC = () => {
  const f = useCurrentFrame();
  const fadeOut = cl((f - fs(77.6)) / fs(0.8));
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
      {!props().nocap && <Captions />}
      <AbsoluteFill style={{ background: "#000", opacity: fadeOut }} />
      {!props().noaudio && <Audio src={staticFile("vibras/mix.wav")} />}
    </AbsoluteFill>
  );
};
