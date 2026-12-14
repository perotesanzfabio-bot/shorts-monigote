// «Tu atención está rota» — versión en el formato de la serie oscura (el que funciona en el canal).
// Misma voz y guion que src/atencion; 25 imágenes recicladas (con las tarjetas UNO–CUATRO de la serie) con movimiento de cámara,
// transiciones en los cortes, golpes de zoom, barra de ATENCIÓN que se vacía, se rompe y se recompone, chips «0 móvil / 0 música»,
// onda de ruido que se apaga al final, viñeta, grano y subtítulos serif con palabras clave en rojo.
import React from "react";
import { AbsoluteFill, Audio, getInputProps, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import "@fontsource/newsreader/600.css";
import "@fontsource/newsreader/600-italic.css";
import CAPS from "./captions.json";
import { Fx, FxDefs, FxKind } from "../fx/Transitions";
import WORDS from "../../public/atencion_oscuro/words.json";
const ORIG = new Map((WORDS as { w: string; s: number }[]).map((w) => [Math.round(w.s * 30), w.w]));

export const ATENCION_OSCURO_FRAMES = 1266; // 42,2 s
const FPS = 30, DIR = "atencion_oscuro/";
const fs = (s: number) => Math.round(s * FPS);
const props = () => getInputProps() as { noaudio?: boolean; nocap?: boolean; nofx?: boolean };
const cl = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };
const RED = "#ff3b3b";

// push = [escala inicial, escala final, origen x %, origen y %]; drift = desplazamiento vertical en px a lo largo del plano
type Shot = { a: number; b: number; src: string; push?: [number, number, number, number]; drift?: number };
const SHOTS: Shot[] = [
  { a: 0, b: 2.04, src: "01.png", push: [1.04, 1.16, 45, 40] },          // móvil en primer plano
  { a: 2.04, b: 3.06, src: "02.png", push: [1.14, 1.02, 55, 35] },       // la notificación le ilumina la cara
  { a: 3.06, b: 4.52, src: "03.png", push: [1.0, 1.14, 50, 35] },        // marioneta
  { a: 4.52, b: 5.5, src: "04.png", push: [1.12, 1.0, 40, 40] },         // «rota»
  { a: 5.5, b: 7.7, src: "05.png", push: [1.0, 1.15, 50, 40], drift: -20 }, // «se puede recuperar» — la verja abierta
  { a: 7.7, b: 8.54, src: "06.png", push: [1.0, 1.08, 50, 30] },         // UNO
  { a: 8.54, b: 10.74, src: "07.png", push: [1.0, 1.12, 45, 40] },       // una hora sin nada, mirando la ventana
  { a: 10.74, b: 12.0, src: "08.png", push: [1.14, 1.02, 55, 45] },      // el móvil boca abajo en la mesa
  { a: 12.0, b: 13.3, src: "09.png", push: [1.0, 1.12, 50, 35] },        // en silencio
  { a: 13.3, b: 14.84, src: "10.png", push: [1.12, 1.0, 55, 40] },       // «solo tú»
  { a: 14.84, b: 15.88, src: "11.png", push: [1.0, 1.08, 50, 30] },      // DOS
  { a: 15.88, b: 17.6, src: "12.png", push: [1.0, 1.14, 45, 45], drift: -25 }, // camina por el parque
  { a: 17.6, b: 18.8, src: "13.png", push: [1.12, 1.0, 50, 50] },        // ideas (bombillas)
  { a: 18.8, b: 20.6, src: "14.png", push: [1.0, 1.12, 60, 45] },        // calle vacía, silencio
  { a: 20.6, b: 21.46, src: "15.png", push: [1.0, 1.08, 50, 30] },       // TRES
  { a: 21.46, b: 23.68, src: "16.png", push: [1.0, 1.12, 50, 35] },      // aburrido con el cojín
  { a: 23.68, b: 25.24, src: "17.png", push: [1.12, 1.0, 50, 40] },      // «al principio molesta» — todo le tira
  { a: 25.24, b: 28.8, src: "18.png", push: [1.0, 1.16, 50, 38] },       // calma
  { a: 28.8, b: 29.68, src: "19.png", push: [1.0, 1.08, 50, 30] },       // CUATRO
  { a: 29.68, b: 31.54, src: "20.png", push: [1.0, 1.12, 55, 30] },      // una pregunta (puzle en la cabeza)
  { a: 31.54, b: 33.04, src: "21.png", push: [1.12, 1.0, 45, 40] },      // sale a caminar
  { a: 33.04, b: 33.9, src: "22.png", push: [1.0, 1.12, 55, 55] },       // elige un problema
  { a: 33.9, b: 37.0, src: "23.png", push: [1.0, 1.14, 60, 35] },        // la cabeza trabaja sola
  { a: 37.0, b: 39.34, src: "24.png", push: [1.12, 1.0, 50, 40] },       // fuerza de voluntad: el saco escaleras arriba
  { a: 39.34, b: 42.2, src: "25.png", push: [1.0, 1.18, 55, 40], drift: -30 }, // menos ruido: hacia la luz
];

// transición en cada corte k (entre SHOTS[k] y SHOTS[k+1]); "none" = corte seco
const CUTS: FxKind[] = [
  "none", "whip", "glitch", "flash", "punch", "whip", "none", "punch", "dip", "punch", "whip", "camera",
  "dip", "punch", "whip", "glitch", "dip", "punch", "whip", "none", "camera", "whip", "flash", "dip",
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
const KICKS = [9.7, 16.4, 19.38, 22.2, 26.52, 35.36, 37.82];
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

/** barra de ATENCIÓN arriba: se vacía con cada mirada al móvil, se rompe en «rota» y se recompone en «recuperar» */
const AttentionBar: React.FC<{ t: number }> = ({ t }) => {
  if (t > 7.6) return null;
  const a = 1 - cl((t - 7.1) / 0.4); // visible desde el fotograma 0
  const drops = [0.4, 1.25, 2.1, 3.0, 3.9].filter((d) => t >= d).length;
  const lvl = t < 5.6 ? Math.max(0.12, 1 - drops * 0.17) : 0.12 + 0.88 * ease((t - 5.9) / 1.0);
  const brk = ease((t - 4.52) / 0.25) * (1 - ease((t - 5.6) / 0.6));
  const col = lvl < 0.45 ? RED : "#f2f2f2";
  const segs = 5;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 200, opacity: a }}>
      <Backdrop top={0} h={160} />
      <div style={{ ...serif(56, "#f2f2f2"), position: "relative", textAlign: "center", letterSpacing: 6 }}>ATENCIÓN</div>
      <div style={{ position: "relative", margin: "18px auto 0", width: 640, height: 70 }}>
        {Array.from({ length: segs }).map((_, i) => {
          const f = cl(lvl * segs - i), dx = (i - 2) * 46 * brk, dy = (Math.sin(i * 7.3) * 40 + 25) * brk, rot = Math.sin(i * 3.1) * 22 * brk;
          return (
            <div key={i} style={{ position: "absolute", left: i * 128, top: 0, width: 120, height: 70, border: "5px solid #f2f2f2", borderRadius: 8, boxSizing: "border-box",
              transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)`, boxShadow: "0 0 14px rgba(0,0,0,0.8)" }}>
              <div style={{ position: "absolute", left: 4, top: 4, bottom: 4, width: `calc(${f * 100}% - 8px)`, background: col, borderRadius: 3, boxShadow: col === RED ? "0 0 16px rgba(255,40,40,0.6)" : "none" }} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** chips «0 móvil» y «0 música» que caen con la voz */
const Chips: React.FC<{ t: number }> = ({ t }) => {
  if (t < 10.74 || t > 14.9) return null;
  const out = 1 - cl((t - 14.5) / 0.35);
  const chip = (txt: string, at: number) => {
    const k = cl((t - at) / 0.14), sc = 1.5 - 0.5 * ease((t - at) / 0.18);
    return (
      <div style={{ display: "table", margin: "0 0 22px 0", opacity: k * out, transform: `scale(${sc}) rotate(-4deg)`, transformOrigin: "100% 50%", padding: "8px 26px", border: `6px solid ${RED}`, borderRadius: 14,
        background: "rgba(0,0,0,0.6)", ...serif(56, RED), textShadow: "none", boxShadow: "0 0 24px rgba(255,40,40,0.35)" }}>{txt}</div>
    );
  };
  return <div style={{ position: "absolute", right: 56, top: 560, display: "flex", flexDirection: "column", alignItems: "flex-end" }}>{chip("0 móvil", 10.74)}{chip("0 música", 12.0)}</div>;
};

/** final: una onda de ruido que se aplana hasta el silencio, con «Menos ruido.» */
const QuietWave: React.FC<{ t: number }> = ({ t }) => {
  if (t < 39.2) return null;
  const a = cl((t - 39.2) / 0.25) * (1 - cl((t - 41.4) / 0.6));
  const amp = 70 * (1 - ease((t - 39.6) / 1.1));
  let d = "M 90 0";
  for (let x = 90; x <= 990; x += 6) { const k = (x - 90) / 900, env = Math.sin(k * Math.PI);
    d += ` L ${x} ${(Math.sin(x * 0.09 + t * 22) * 0.6 + Math.sin(x * 0.23 - t * 31) * 0.4) * amp * env}`; }
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 190, opacity: a }}>
      <Backdrop top={0} h={260} />
      <svg width={1080} height={180} style={{ position: "relative", display: "block" }} viewBox="0 -90 1080 180">
        <path d={d} fill="none" stroke={amp > 20 ? RED : "#f2f2f2"} strokeWidth={6} strokeLinejoin="round" style={{ filter: "drop-shadow(0 0 8px rgba(0,0,0,0.9))" }} />
      </svg>
      <div style={{ ...serif(96, "#f2f2f2"), position: "relative", textAlign: "center", opacity: cl((t - 40.0) / 0.3) }}>Menos ruido.</div>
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

export const AtencionOscuro: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const kz = 1 + 0.05 * kick(t);
  const fadeOut = cl((t - 41.5) / 0.7);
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
      <AttentionBar t={t} />
      <Chips t={t} />
      <QuietWave t={t} />
      {!props().nocap && <Captions />}
      <AbsoluteFill style={{ background: "#000", opacity: fadeOut }} />
      {!props().noaudio && <Audio src={staticFile(DIR + "mix.wav")} />}
    </AbsoluteFill>
  );
};
