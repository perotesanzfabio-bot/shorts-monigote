// «6 mentiras que te cuentas cuando tienes miedo de cambiar» (tarjetas de número recicladas de vibras) — estilo oscuro (cine negro stickman); las tarjetas de número vienen en las imágenes.
// 22 imágenes de ChatGPT con movimiento de cámara; cortes secos, viñeta y grano,
// subtítulos serif en blanco centrados (palabras clave en rojo) y chasquidos en los remates (en el audio).
import React from "react";
import { AbsoluteFill, Audio, getInputProps, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import "@fontsource/newsreader/600.css";
import CAPS from "./captions.json";
import { Fx, FxDefs, FxKind } from "../fx/Transitions";
import WORDS from "../../public/mentiras/words.json";
// texto original (mayúsculas de frase y puntuación) por frame de inicio de palabra
const ORIG = new Map((WORDS as { w: string; s: number }[]).map((w) => [Math.round(w.s * 30), w.w]));

export const MENTIRAS_FX_FRAMES = 2424;
export const MENTIRAS_FRAMES = 2424; // 80,8 s
const FPS = 30;
const fs = (s: number) => Math.round(s * FPS);
const props = () => getInputProps() as { noaudio?: boolean; nocap?: boolean; nofx?: boolean };
const cl = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };

type Shot = { a: number; b: number; src: string; push?: [number, number, number, number] };
// tiempos de palabra de la voz (public/interes/words.json)
const SHOTS: Shot[] = [
  { a: 0, b: 1.68, src: "01.png", push: [1.0, 1.12, 50, 35] },
  { a: 1.68, b: 3.76, src: "02.png", push: [1.12, 1.0, 50, 40] },
  { a: 3.76, b: 9.72, src: "03.png", push: [1.0, 1.1, 45, 35] },
  { a: 9.72, b: 11.08, src: "n1.png", push: [1.06, 1.0, 50, 30] },
  { a: 11.08, b: 13.12, src: "04.png", push: [1.0, 1.14, 50, 35] },
  { a: 13.12, b: 18.84, src: "05.png", push: [1.1, 1.0, 50, 40] },
  { a: 18.84, b: 20.5, src: "n2.png", push: [1.06, 1.0, 50, 30] },
  { a: 20.5, b: 23.18, src: "06.png", push: [1.0, 1.12, 55, 40] },
  { a: 23.18, b: 26.22, src: "07.png", push: [1.0, 1.12, 50, 35] },
  { a: 26.22, b: 30.5, src: "08.png", push: [1.12, 1.0, 50, 40] },
  { a: 30.5, b: 31.82, src: "n3.png", push: [1.06, 1.0, 50, 30] },
  { a: 31.82, b: 34.52, src: "09.png", push: [1.0, 1.1, 45, 35] },
  { a: 34.52, b: 37.64, src: "10.png", push: [1.0, 1.14, 50, 35] },
  { a: 37.64, b: 41.18, src: "11.png", push: [1.1, 1.0, 50, 40] },
  { a: 41.18, b: 43.02, src: "n4.png", push: [1.06, 1.0, 50, 30] },
  { a: 43.02, b: 45.02, src: "12.png", push: [1.0, 1.12, 55, 40] },
  { a: 45.02, b: 50.9, src: "13.png", push: [1.0, 1.12, 50, 35] },
  { a: 50.9, b: 52.84, src: "n5.png", push: [1.06, 1.0, 50, 30] },
  { a: 52.84, b: 55.9, src: "14.png", push: [1.12, 1.0, 50, 40] },
  { a: 55.9, b: 58.88, src: "15.png", push: [1.0, 1.1, 45, 35] },
  { a: 58.88, b: 63.02, src: "16.png", push: [1.0, 1.14, 50, 35] },
  { a: 63.02, b: 64.6, src: "n6.png", push: [1.06, 1.0, 50, 30] },
  { a: 64.6, b: 66.24, src: "17.png", push: [1.1, 1.0, 50, 40] },
  { a: 66.24, b: 71.44, src: "18.png", push: [1.0, 1.12, 55, 40] },
  { a: 71.44, b: 76.02, src: "19.png", push: [1.0, 1.12, 50, 35] },
  { a: 76.02, b: 80.8, src: "20.png", push: [1.0, 1.18, 50, 40] },
];

// tipo de transición en cada corte (cut k = entre SHOTS[k] y SHOTS[k+1])
const CUTS: FxKind[] = [
  "whip", "dip", "flash",     // gancho → máscaras → puerta → tarjeta UNO
  "punch", "whip", "flash",   // 1
  "punch", "whip", "dip", "flash", // 2
  "punch", "whip", "glitch", "flash", // 3
  "punch", "whip", "flash",   // 4
  "punch", "whip", "dip", "flash", // 5
  "punch", "glitch", "whip", "dip", // 6
];
const fxFor = (i: number): [FxKind, FxKind] => {
  const out = i < CUTS.length ? CUTS[i] : "none", inn = i > 0 ? CUTS[i - 1] : "none";
  const half = (k: FxKind): FxKind => (k === "punch" ? "none" : k);
  return [inn, half(out)]; // el "punch" solo se aplica al entrar (tarjeta → mentira)
};
const ShotView: React.FC<{ s: Shot }> = ({ s }) => {
  const f = useCurrentFrame(), dur = s.b - s.a;
  if (s.src.endsWith(".mp4")) {
    // clips de 4 s: si el plano es más largo, cámara lenta (nunca por debajo de 0,65)
    const rate = Math.max(0.65, Math.min(1, 4.0 / dur));
    return <OffthreadVideo src={staticFile("mentiras/" + s.src)} muted playbackRate={rate} style={{ width: 1080, height: 1920, objectFit: "cover" }} />;
  }
  const [s0, s1, ox, oy] = s.push!;
  const k = ease(f / (dur * FPS));
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={staticFile("mentiras/" + s.src)} style={{ width: 1080, height: 1920, objectFit: "cover", transformOrigin: `${ox}% ${oy}%`, transform: `scale(${interpolate(k, [0, 1], [s0, s1])})` }} />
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

export const Mentiras: React.FC = () => {
  const f = useCurrentFrame();
  const fadeOut = cl((f - fs(80.0)) / fs(0.8));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <FxDefs />
      {SHOTS.map((s, i) => (
        <Sequence key={i} from={fs(s.a)} durationInFrames={fs(s.b) - fs(s.a)}>
          {props().nofx ? <ShotView s={s} /> : (
            <Fx dur={fs(s.b) - fs(s.a)} fin={fxFor(i)[0]} fout={fxFor(i)[1]} seed={i + 1}
              nIn={fxFor(i)[0] === "dip" ? 9 : 7} nOut={fxFor(i)[1] === "dip" ? 9 : 6}><ShotView s={s} /></Fx>
          )}
        </Sequence>
      ))}
      {/* viñeta */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.65) 100%)" }} />
      <Grain />
      {!props().nocap && <Captions />}
      <AbsoluteFill style={{ background: "#000", opacity: fadeOut }} />
      {!props().noaudio && <Audio src={staticFile(props().nofx ? "mentiras/mix.wav" : "mentiras/mix_fx.wav")} />}
    </AbsoluteFill>
  );
};
