// «Son las 3 de la mañana y tu cerebro te está mintiendo» (de noche todo parece peor) — formato de la serie oscura.
// Misma voz y guion que src/noche; 21 imágenes (recicladas + las nuevas subidas por el usuario) con movimiento de cámara,
// transiciones en los cortes, golpes de zoom, reloj 3:00 desde el fotograma 0, batería al 3 % en «agotado», pósit «Mañana te pienso».
// Pensado para retener: gancho visible en el fotograma 0 y sin fundido final (corte seco para que el Short haga bucle).
import React from "react";
import { AbsoluteFill, Audio, getInputProps, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import "@fontsource/newsreader/600.css";
import "@fontsource/newsreader/600-italic.css";
import CAPS from "./captions.json";
import { Fx, FxDefs, FxKind } from "../fx/Transitions";
import WORDS from "../../public/noche_oscuro/words.json";
const ORIG = new Map((WORDS as { w: string; s: number }[]).map((w) => [Math.round(w.s * 30), w.w]));

export const NOCHE_OSCURO_FRAMES = 1261; // 42,03 s (corte seco 0,35 s tras la última palabra)
const FPS = 30, DIR = "noche_oscuro/";
const fs = (s: number) => Math.round(s * FPS);
const props = () => getInputProps() as { noaudio?: boolean; nocap?: boolean; nofx?: boolean };
const cl = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };
const RED = "#ff3b3b";

// push = [escala inicial, escala final, origen x %, origen y %]; drift = desplazamiento vertical en px a lo largo del plano
type Shot = { a: number; b: number; src: string; push?: [number, number, number, number]; drift?: number };
const SHOTS: Shot[] = [
  { a: 0, b: 2.3, src: "01.png", push: [1.06, 1.18, 70, 45] },           // el despertador a las 3
  { a: 2.3, b: 4.76, src: "02.png", push: [1.0, 1.14, 50, 30] },         // «tu cerebro te está mintiendo» — hilos rojos
  { a: 4.76, b: 7.24, src: "03.png", push: [1.0, 1.15, 40, 35], drift: -20 }, // el problema enorme: sombra gigante
  { a: 7.24, b: 8.26, src: "04.png", push: [1.12, 1.0, 55, 30] },        // «no lo es»
  { a: 8.26, b: 10.56, src: "05.png", push: [1.0, 1.12, 45, 30] },       // agotado en la cama
  { a: 10.56, b: 12.96, src: "06.png", push: [1.12, 1.0, 55, 35] },      // el cerebro cansado
  { a: 12.96, b: 14.5, src: "07.png", push: [1.0, 1.14, 50, 40] },       // pierde el freno: todo encima
  { a: 14.5, b: 16.52, src: "08.png", push: [1.0, 1.12, 55, 35], drift: 20 }, // problemas más grandes: el saco
  { a: 16.52, b: 18.54, src: "09.png", push: [1.12, 1.0, 50, 40] },      // los miedos: manos en la sombra
  { a: 18.54, b: 20.06, src: "10.png", push: [1.0, 1.14, 65, 35] },      // una frase en el móvil
  { a: 20.06, b: 22.62, src: "11.png", push: [1.0, 1.16, 45, 35] },      // tragedia: la lágrima
  { a: 22.62, b: 24.04, src: "12.png", push: [1.12, 1.0, 45, 25] },      // le das vueltas
  { a: 24.04, b: 25.48, src: "13.png", push: [1.0, 1.12, 40, 25] },      // imaginas lo peor
  { a: 25.48, b: 26.94, src: "14.png", push: [1.0, 1.14, 55, 40], drift: -25 }, // nadie despierto: la calle vacía
  { a: 26.94, b: 28.82, src: "15.png", push: [1.12, 1.0, 50, 30] },      // solo con el móvil en la cama
  { a: 28.82, b: 31.02, src: "16.png", push: [1.0, 1.18, 55, 30] },      // por la mañana: la luz
  { a: 31.02, b: 33.18, src: "17.png", push: [1.16, 1.0, 45, 35] },      // más pequeño: leyendo tranquilo
  { a: 33.18, b: 35.62, src: "18.png", push: [1.0, 1.12, 55, 30] },      // si te pasa esta noche
  { a: 35.62, b: 36.68, src: "19.png", push: [1.12, 1.0, 55, 40] },      // apúntalo en un papel
  { a: 36.68, b: 39.46, src: "20.png", push: [1.0, 1.12, 50, 30] },      // «mañana te pienso»
  { a: 39.46, b: 42.03, src: "21.png", push: [1.0, 1.16, 50, 40] },      // duerme: mañana pesa menos
];

// transición en cada corte k (entre SHOTS[k] y SHOTS[k+1]); "none" = corte seco
const CUTS: FxKind[] = [
  "glitch", "whip", "punch", "dip", "whip", "glitch", "punch", "whip", "dip", "glitch",
  "whip", "punch", "dip", "none", "flash", "whip", "dip", "whip", "punch", "dip",
];
const fxFor = (i: number): [FxKind, FxKind] => {
  const out = i < CUTS.length ? CUTS[i] : "none", inn = i > 0 ? CUTS[i - 1] : "none";
  return [inn, out === "punch" ? "none" : out]; // el «punch» solo actúa al entrar
};
const nFor = (k: FxKind, dir: "in" | "out") => (k === "dip" ? 9 : k === "camera" ? (dir === "in" ? 6 : 2) : dir === "in" ? 7 : 6);

const ShotView: React.FC<{ s: Shot }> = ({ s }) => {
  const f = useCurrentFrame(), dur = s.b - s.a;
  if (s.src.endsWith(".mp4")) {
    const z = interpolate(f, [0, dur * FPS], [1.0, 1.08]);
    return (
      <AbsoluteFill style={{ overflow: "hidden" }}>
        <OffthreadVideo src={staticFile(DIR + s.src)} muted style={{ width: 1080, height: 1920, objectFit: "cover", transform: `scale(${z})` }} />
      </AbsoluteFill>
    );
  }
  const [s0, s1, ox, oy] = s.push!;
  const k = ease(f / (dur * FPS));
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={staticFile(DIR + s.src)} style={{ width: 1080, height: 1920, objectFit: "cover", transformOrigin: `${ox}% ${oy}%`,
        transform: `translateY(${(s.drift ?? 0) * k}px) scale(${interpolate(k, [0, 1], [s0, s1])})` }} />
    </AbsoluteFill>
  );
};

// golpes de zoom en palabras clave que no caen en un corte
const KICKS = [3.36, 6.14, 8.9, 15.66, 17.54, 21.3, 24.66, 27.62, 32.12, 41.0];
const kick = (t: number) => KICKS.reduce((m, b) => (t >= b ? Math.max(m, Math.exp(-(t - b) * 9)) : m), 0);

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const C = (CAPS as { a: number; b: number; words: { w: string; a: number; hot: boolean }[] }[]).find((c) => f >= c.a && f < c.b);
  if (!C) return null;
  const a = C.a === 0 ? 1 : cl((f - C.a) / 4); // el primer subtítulo ya entero en el fotograma 0
  return (
    <div style={{ position: "absolute", left: 70, right: 170, top: 1060, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 18px", opacity: a, transform: `translateY(${(1 - a) * 12}px) scale(${0.96 + 0.04 * a})` }}>
      {C.words.map((w, i) => {
        const on = f >= w.a, pop = w.hot ? cl((f - w.a) / 4) : 1;
        return (
          <span key={i} style={{ fontFamily: "Newsreader", fontWeight: 600, fontSize: 72, lineHeight: 1.15, color: w.hot && on ? RED : "#f2f2f2",
            display: "inline-block", transform: `scale(${w.hot && on ? 1 + 0.12 * (1 - pop) : 1})`,
            textShadow: "0 0 12px rgba(0,0,0,0.95), 0 3px 4px rgba(0,0,0,0.9)" }}>{ORIG.get(w.a) ?? w.w.toLowerCase()}</span>
        );
      })}
    </div>
  );
};

const Backdrop: React.FC<{ top: number; h: number }> = ({ top, h }) => (
  <div style={{ position: "absolute", left: -60, right: -60, top: top - 40, height: h + 80, background: "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.55) 45%, rgba(0,0,0,0) 72%)" }} />
);
const serif = (size: number, color = "#f2f2f2", italic = false): React.CSSProperties => ({
  fontFamily: "Newsreader", fontWeight: 600, fontStyle: italic ? "italic" : "normal", fontSize: size, lineHeight: 1.05, color,
  textShadow: "0 0 18px rgba(0,0,0,0.95), 0 4px 6px rgba(0,0,0,0.9)",
});

/** reloj digital 3:00 en rojo, visible desde el fotograma 0; en «mintiendo» hace glitch y se va */
const Clock3: React.FC<{ t: number }> = ({ t }) => {
  if (t > 4.76) return null;
  const a = 1 - cl((t - 4.4) / 0.35), colon = Math.floor(t * 2) % 2 === 0;
  const g = t > 3.36 && t < 3.7 ? Math.sin(t * 160) * 18 : 0;
  return (
    <div style={{ position: "absolute", left: 300, right: 0, top: 150, textAlign: "center", opacity: a, transform: `translateX(${g}px)` }}>
      <Backdrop top={0} h={170} />
      <span style={{ position: "relative", fontFamily: "monospace", fontWeight: 700, fontSize: 170, letterSpacing: 8, color: RED,
        textShadow: `0 0 30px rgba(255,40,40,0.75), ${g ? 8 : 0}px 0 0 rgba(0,200,255,0.6)` }}>3<span style={{ opacity: colon ? 1 : 0.15 }}>:</span>00</span>
    </div>
  );
};

/** batería al 3 % en «agotado» */
const Battery: React.FC<{ t: number }> = ({ t }) => {
  if (t < 8.4 || t > 10.5) return null;
  const k = ease((t - 8.4) / 0.15), a = k * (1 - cl((t - 10.2) / 0.3)), blink = Math.floor(t * 4) % 2 === 0 ? 1 : 0.35;
  return (
    <div style={{ position: "absolute", right: 50, top: 560, display: "flex", flexDirection: "column", alignItems: "center", gap: 10, opacity: a, transform: `scale(${1.3 - 0.3 * k})` }}>
      <div style={{ position: "relative", width: 200, height: 96, border: "8px solid #f2f2f2", borderRadius: 18, boxShadow: "0 0 20px rgba(0,0,0,0.9)" }}>
        <div style={{ position: "absolute", right: -24, top: 24, width: 14, height: 32, background: "#f2f2f2", borderRadius: 4 }} />
        <div style={{ position: "absolute", left: 8, top: 8, bottom: 8, width: 22, background: RED, borderRadius: 6, opacity: blink, boxShadow: "0 0 18px rgba(255,40,40,0.8)" }} />
      </div>
      <span style={{ ...serif(96, RED), opacity: blink }}>3 %</span>
    </div>
  );
};

/** pósit «Mañana te pienso» que se escribe solo */
const PostIt: React.FC<{ t: number }> = ({ t }) => {
  if (t < 36.75 || t > 39.5) return null;
  const k = ease((t - 36.75) / 0.2), out = 1 - cl((t - 39.2) / 0.3);
  const full = "Mañana te pienso", n = Math.round(full.length * cl((t - 37.5) / 0.95));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", justifyContent: "center", opacity: k * out }}>
      <div style={{ width: 560, padding: "40px 34px", background: "#e9e3b8", borderRadius: 6, transform: `rotate(-3deg) scale(${1.25 - 0.25 * k})`, boxShadow: "0 18px 40px rgba(0,0,0,0.8)",
        fontFamily: "Newsreader", fontStyle: "italic", fontWeight: 600, fontSize: 86, lineHeight: 1.05, color: "#2a2422", textAlign: "center", minHeight: 200 }}>
        {full.slice(0, n)}<span style={{ opacity: Math.floor(t * 3) % 2 ? 1 : 0 }}>|</span>
      </div>
    </div>
  );
};

/** grano de película animado */
const Grain: React.FC = () => {
  const f = useCurrentFrame(), seed = Math.floor(f / 2) % 50;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 0.09, mixBlendMode: "screen", pointerEvents: "none" }}>
      <filter id={`g${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={seed} /><feColorMatrix type="saturate" values="0" /></filter>
      <rect width="100%" height="100%" filter={`url(#g${seed})`} />
    </svg>
  );
};

export const NocheOscuro: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const kz = 1 + 0.05 * kick(t);
  const fadeOut = 0; // sin fundido final (bucle)
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <FxDefs />
      <AbsoluteFill style={{ transform: `scale(${kz})` }}>
        {SHOTS.map((s, i) => {
          const [fin, fout] = fxFor(i), dur = fs(s.b) - fs(s.a);
          return (
            <Sequence key={i} from={fs(s.a)} durationInFrames={dur}>
              {props().nofx ? <ShotView s={s} /> : (
                <Fx dur={dur} fin={fin} fout={fout} seed={i + 1} nIn={nFor(fin, "in")} nOut={nFor(fout, "out")}><ShotView s={s} /></Fx>
              )}
            </Sequence>
          );
        })}
      </AbsoluteFill>
      {/* viñeta y degradado inferior para que los subtítulos respiren */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) 45%, rgba(0,0,0,0.65) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.35) 68%, rgba(0,0,0,0) 85%)" }} />
      <Grain />
      <Clock3 t={t} />
      <Battery t={t} />
      <PostIt t={t} />
      {!props().nocap && <Captions />}
      <AbsoluteFill style={{ background: "#000", opacity: fadeOut }} />
      {!props().noaudio && <Audio src={staticFile(DIR + "mix.wav")} />}
    </AbsoluteFill>
  );
};
