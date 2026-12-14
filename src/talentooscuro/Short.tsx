// «No te falta talento, te falta experiencia» — versión en el formato de la serie oscura (el que funciona en el canal).
// Misma voz y guion que b3talento; 24 imágenes recicladas de vídeos anteriores + 1 clip (reloj), con movimiento de cámara,
// transiciones de src/fx en los cortes, golpes de zoom en las palabras clave, títulos animados (gancho, EXPERIENCIA ≠ CAPACIDAD,
// contador de intentos), viñeta, grano y subtítulos serif con palabras clave en rojo.
import React from "react";
import { AbsoluteFill, Audio, getInputProps, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import "@fontsource/newsreader/600.css";
import "@fontsource/newsreader/600-italic.css";
import CAPS from "./captions.json";
import { Fx, FxDefs, FxKind } from "../fx/Transitions";
import WORDS from "../../public/talento_oscuro/words.json";
const ORIG = new Map((WORDS as { w: string; s: number }[]).map((w) => [Math.round(w.s * 30), w.w]));

export const TALENTO_OSCURO_FRAMES = 1350; // 45,0 s
const FPS = 30, DIR = "talento_oscuro/";
const fs = (s: number) => Math.round(s * FPS);
const props = () => getInputProps() as { noaudio?: boolean; nocap?: boolean; nofx?: boolean };
const cl = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };
const RED = "#ff3b3b";

// push = [escala inicial, escala final, origen x %, origen y %]; drift = desplazamiento vertical en px a lo largo del plano
type Shot = { a: number; b: number; src: string; push?: [number, number, number, number]; drift?: number };
const SHOTS: Shot[] = [
  { a: 0, b: 1.56, src: "01.png", push: [1.06, 1.18, 50, 38] },          // «antes de volver a decir…» — frustrado en la mesa
  { a: 1.56, b: 3.3, src: "02.png", push: [1.15, 1.02, 45, 35] },        // «…que no sirves para algo»
  { a: 3.3, b: 5.3, src: "03.png", push: [1.0, 1.2, 50, 28] },           // «escucha esto» — dedo arriba
  { a: 5.3, b: 7.4, src: "04.png", push: [1.0, 1.1, 50, 45], drift: -30 }, // comparando dibujos
  { a: 7.4, b: 8.74, src: "05.png", push: [1.16, 1.0, 58, 45] },         // «años de práctica» — reloj de arena
  { a: 8.74, b: 10.54, src: "06.png", push: [1.0, 1.12, 40, 35] },       // «otra persona»
  { a: 10.54, b: 12.36, src: "07.png", push: [1.0, 1.14, 55, 40] },      // ajedrez
  { a: 12.36, b: 14.8, src: "08.png", push: [1.12, 1.0, 50, 40], drift: 25 },
  { a: 14.8, b: 17.2, src: "09.mp4" },                                    // «lleva más tiempo haciéndolo» — reloj
  { a: 17.2, b: 18.62, src: "10.png", push: [1.0, 1.15, 50, 35] },       // «ves su confianza»
  { a: 18.62, b: 21.42, src: "11.png", push: [1.12, 1.0, 60, 40] },      // espejo — «dudó de sí misma»
  { a: 21.42, b: 23.16, src: "12.png", push: [1.05, 1.22, 62, 18] },     // la cima con la bandera
  { a: 23.16, b: 24.54, src: "13.png", push: [1.14, 1.0, 50, 50] },      // papeles con errores
  { a: 24.54, b: 26.82, src: "14.png", push: [1.0, 1.12, 45, 40] },      // la roca cuesta arriba
  { a: 26.82, b: 28.5, src: "15.png", push: [1.0, 1.14, 50, 30] },       // pensamientos enredados
  { a: 28.5, b: 30.76, src: "16.png", push: [1.12, 1.0, 50, 35] },       // «¿suficiente talento?»
  { a: 30.76, b: 31.96, src: "17.png", push: [1.0, 1.12, 50, 40] },      // practicando en el banco
  { a: 31.96, b: 33.28, src: "18.png", push: [1.14, 1.02, 55, 40] },     // escribiendo
  { a: 33.28, b: 34.84, src: "19.png", push: [1.0, 1.15, 50, 35] },      // «deja de confundir…» — la máscara en el espejo
  { a: 34.84, b: 36.32, src: "20.png", push: [1.12, 1.0, 50, 45] },      // planos: experiencia
  { a: 36.32, b: 37.82, src: "21.png", push: [1.0, 1.14, 50, 40] },      // jaula abierta: «capacidad»
  { a: 37.82, b: 39.22, src: "22.png", push: [1.0, 1.12, 45, 45] },      // el puente que te separa
  { a: 39.22, b: 40.88, src: "23.png", push: [1.14, 1.0, 60, 35] },      // la estatua que admiras
  { a: 40.88, b: 42.42, src: "24.png", push: [1.0, 1.16, 50, 50] },      // miles de pisadas
  { a: 42.42, b: 45.0, src: "25.png", push: [1.0, 1.22, 55, 32], drift: -40 }, // sube la escalera
];

// transición en cada corte k (entre SHOTS[k] y SHOTS[k+1]); "none" = corte seco
const CUTS: FxKind[] = [
  "punch", "glitch", "whip", "none", "whip", "flash", "punch", "whip", "camera", "glitch", "camera", "glitch",
  "punch", "dip", "none", "whip", "punch", "flash", "none", "glitch", "dip", "whip", "flash", "punch",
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
const KICKS = [12.02, 15.18, 29.5, 36.86, 41.28];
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

/** gancho: «No sirvo para esto» arriba; con «escucha esto» se tacha en rojo y se va */
const HookTitle: React.FC<{ t: number }> = ({ t }) => {
  if (t > 4.8) return null;
  const a = 1 - cl((t - 4.2) / 0.5), strike = ease((t - 3.3) / 0.35);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 230, textAlign: "center", opacity: a }}>
      <Backdrop top={0} h={110} />
      <span style={{ ...serif(96, "#f2f2f2", true), position: "relative", display: "inline-block" }}>
        «No sirvo para esto»
        <span style={{ position: "absolute", left: -10, top: "52%", height: 12, width: `calc(${strike * 100}% + 20px)`, background: RED, boxShadow: "0 0 18px rgba(255,40,40,0.7)", transform: "rotate(-3deg)" }} />
      </span>
    </div>
  );
};

/** remate: EXPERIENCIA ≠ CAPACIDAD */
const NotEqual: React.FC<{ t: number }> = ({ t }) => {
  if (t < 34.84 || t > 38.1) return null;
  const a = cl((t - 34.84) / 0.15) * (1 - cl((t - 37.7) / 0.35));
  const ne = cl((t - 36.3) / 0.12), sl = 1.6 - 0.6 * ease((t - 36.3) / 0.2);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 120, textAlign: "center", opacity: a }}>
      <Backdrop top={0} h={330} />
      <div style={{ ...serif(96), position: "relative" }}>Experiencia</div>
      <div style={{ ...serif(130, RED), position: "relative", opacity: ne, transform: `scale(${sl})`, margin: "-10px 0" }}>≠</div>
      <div style={{ ...serif(96, "#f2f2f2"), position: "relative", opacity: cl((t - 36.4) / 0.2) }}>Capacidad</div>
    </div>
  );
};

/** cierre: contador de intentos que sube hasta los miles */
const Counter: React.FC<{ t: number }> = ({ t }) => {
  if (t < 40.9) return null;
  const n = Math.round(1 + 3649 * Math.pow(ease((t - 41.0) / 2.6), 1.4));
  const a = cl((t - 40.9) / 0.2) * (1 - cl((t - 44.3) / 0.5));
  const txt = n >= 1000 ? `${Math.floor(n / 1000)}.${String(n % 1000).padStart(3, "0")}` : String(n);
  return (
    <div style={{ position: "absolute", left: 60, top: 200, textAlign: "left", opacity: a }}>
      <div style={{ position: "absolute", left: -120, top: -60, width: 620, height: 400, background: "radial-gradient(ellipse at 40% 50%, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.5) 45%, rgba(0,0,0,0) 72%)" }} />
      <div style={{ ...serif(170, RED), position: "relative", textShadow: "0 0 40px rgba(255,40,40,0.45), 0 6px 10px rgba(0,0,0,0.9)" }}>{txt}</div>
      <div style={{ ...serif(56, "#f2f2f2", true), position: "relative", marginLeft: 8 }}>intentos</div>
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

export const TalentoOscuro: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const kz = 1 + 0.05 * kick(t);
  const fadeOut = cl((t - 44.2) / 0.8);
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
      <HookTitle t={t} />
      <NotEqual t={t} />
      <Counter t={t} />
      {!props().nocap && <Captions />}
      <AbsoluteFill style={{ background: "#000", opacity: fadeOut }} />
      {!props().noaudio && <Audio src={staticFile(DIR + "mix.wav")} />}
    </AbsoluteFill>
  );
};
