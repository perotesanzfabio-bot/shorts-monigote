// «¿Por qué crees que todo el mundo se ha fijado en ti?» (efecto foco) — versión en el formato de la serie oscura.
// Misma voz y guion que src/foco; 23 imágenes recicladas con movimiento de cámara, transiciones en los cortes, golpes de zoom,
// ojos que te miran (gancho) y que apartan la mirada y se cierran («nadie te mira tanto como crees»), «Pero no.» de golpe,
// un foco de luz que te sigue, la lista Habla · Prueba · Equivócate, viñeta, grano y subtítulos serif con palabras clave en rojo.
import React from "react";
import { AbsoluteFill, Audio, getInputProps, Img, interpolate, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from "remotion";
import "@fontsource/newsreader/600.css";
import "@fontsource/newsreader/600-italic.css";
import CAPS from "./captions.json";
import { Fx, FxDefs, FxKind } from "../fx/Transitions";
import WORDS from "../../public/foco_oscuro/words.json";
const ORIG = new Map((WORDS as { w: string; s: number }[]).map((w) => [Math.round(w.s * 30), w.w]));

export const FOCO_OSCURO_FRAMES = 1176; // 39,2 s
const FPS = 30, DIR = "foco_oscuro/";
const fs = (s: number) => Math.round(s * FPS);
const props = () => getInputProps() as { noaudio?: boolean; nocap?: boolean; nofx?: boolean };
const cl = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = cl(x); return t * t * (3 - 2 * t); };
const RED = "#ff3b3b";

// push = [escala inicial, escala final, origen x %, origen y %]; drift = desplazamiento vertical en px a lo largo del plano
type Shot = { a: number; b: number; src: string; push?: [number, number, number, number]; drift?: number };
const SHOTS: Shot[] = [
  { a: 0, b: 1.1, src: "01.png", push: [1.06, 1.16, 50, 45] },           // caras que juzgan
  { a: 1.1, b: 2.92, src: "02.png", push: [1.0, 1.18, 50, 30] },         // un público entero mirando
  { a: 2.92, b: 4.3, src: "03.png", push: [1.0, 1.14, 55, 30] },         // «tu cerebro» — la lupa
  { a: 4.3, b: 5.56, src: "04.png", push: [1.12, 1.0, 60, 40] },         // «te está engañando» — la máscara
  { a: 5.56, b: 7.6, src: "05.png", push: [1.0, 1.14, 60, 30] },         // te trabaste (sudor)
  { a: 7.6, b: 9.7, src: "06.png", push: [1.0, 1.12, 40, 40] },          // la foto
  { a: 9.7, b: 11.02, src: "07.png", push: [1.06, 1.16, 60, 40] },       // el mensaje
  { a: 11.02, b: 12.12, src: "08.png", push: [1.14, 1.0, 45, 40] },      // vergüenza
  { a: 12.12, b: 13.18, src: "09.png", push: [1.0, 1.12, 50, 30] },      // lo recuerdas en la cama
  { a: 13.18, b: 15.68, src: "10.png", push: [1.0, 1.12, 60, 40], drift: -20 }, // «los demás»
  { a: 15.68, b: 17.06, src: "11.png", push: [1.14, 1.0, 50, 35] },      // «pero no»
  { a: 17.06, b: 19.94, src: "12.png", push: [1.0, 1.2, 50, 35] },       // un foco te sigue
  { a: 19.94, b: 22.78, src: "13.png", push: [1.12, 1.0, 40, 40], drift: 20 }, // cada uno con su foco
  { a: 22.78, b: 24.48, src: "14.png", push: [1.0, 1.14, 55, 35] },      // sus errores
  { a: 24.48, b: 26.52, src: "15.png", push: [1.12, 1.0, 50, 35] },      // lo que piensas de ella
  { a: 26.52, b: 29.28, src: "16.png", push: [1.0, 1.16, 50, 50] },      // nadie te mira
  { a: 29.28, b: 31.24, src: "17.png", push: [1.0, 1.14, 40, 35] },      // escondido tras la cortina
  { a: 31.24, b: 32.02, src: "18.png", push: [1.0, 1.1, 50, 35] },       // habla
  { a: 32.02, b: 32.8, src: "19.png", push: [1.1, 1.0, 50, 45] },        // prueba
  { a: 32.8, b: 33.94, src: "20.png", push: [1.0, 1.12, 60, 40] },       // equivócate
  { a: 33.94, b: 36.0, src: "21.png", push: [1.0, 1.14, 60, 30] },       // mañana: el calendario
  { a: 36.0, b: 37.06, src: "22.png", push: [1.12, 1.0, 50, 35] },       // excepto tú: el espejo
  { a: 37.06, b: 39.2, src: "23.png", push: [1.0, 1.2, 60, 40], drift: -25 }, // si no lo intentas: abre la puerta
];

// transición en cada corte k (entre SHOTS[k] y SHOTS[k+1]); "none" = corte seco
const CUTS: FxKind[] = [
  "none", "whip", "glitch", "dip", "camera", "whip", "punch", "dip", "whip", "punch", "flash",
  "whip", "none", "whip", "glitch", "dip", "punch", "punch", "glitch", "whip", "punch", "flash",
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
const KICKS = [1.58, 14.14, 18.18, 21.54, 23.64, 27.64, 35.06];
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

/** ojos que te miran: aparecen en el gancho; en «nadie te mira…» apartan la mirada y se cierran */
const EYES: [number, number, number][] = [[150, 300, 1], [390, 230, 0.8], [700, 250, 0.9], [930, 330, 1.05], [250, 470, 0.85], [840, 500, 0.95], [560, 110, 0.7]];
const Eyes: React.FC<{ t: number }> = ({ t }) => {
  const inA = t < 2.95, inB = t >= 26.5 && t < 29.0;
  if (!inA && !inB) return null;
  const t0 = inA ? 0 : 26.55;
  const away = inA ? 0 : ease((t - 27.6) / 0.3);
  return (
    <svg width={1080} height={700} style={{ position: "absolute", left: 0, top: 120 }}>
      {EYES.map(([x, y, k], i) => {
        const on = ease((t - t0 - i * (inA ? 0.28 : 0.04) + (inA ? 0.3 : 0)) / 0.15); // los primeros ojos ya abiertos en el fotograma 0
        const close = inA ? ease((t - 2.72 - i * 0.02) / 0.16) : ease((t - 27.95 - i * 0.09) / 0.12);
        const blink = (Math.floor((t + i * 0.7) * 10) % 27) === 0 ? 0.15 : 1;
        const open = Math.max(0.06, Math.min(blink, 1 - close)) * on;
        if (on <= 0) return null;
        const dx = 540 - x, dy = 900 - y, L = Math.hypot(dx, dy);
        const lx = ((dx / L) * (1 - away) + Math.sign(-dx || 1) * away) * 14 * k, ly = ((dy / L) * (1 - away) - 0.4 * away) * 8 * k;
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${k})`} opacity={on} style={{ filter: "drop-shadow(0 0 10px rgba(0,0,0,0.9))" }}>
            {[-1, 1].map((sd) => (
              <g key={sd} transform={`translate(${sd * 46} 0) scale(1 ${open})`}>
                <ellipse rx={38} ry={24} fill="#f2f2f2" stroke="#000" strokeWidth={4} />
                <circle cx={lx} cy={ly} r={12} fill="#111" />
                <circle cx={lx} cy={ly} r={4} fill={RED} />
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
};

/** «Pero no.» de golpe */
const PeroNo: React.FC<{ t: number }> = ({ t }) => {
  if (t < 15.68 || t > 17.0) return null;
  const k = ease((t - 15.68) / 0.12), a = k * (1 - cl((t - 16.7) / 0.3)), sc = 1.6 - 0.6 * ease((t - 15.68) / 0.18);
  const sh = t < 16.0 ? Math.sin(t * 90) * 6 * (1 - (t - 15.68) / 0.32) : 0;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 230, textAlign: "center", opacity: a, transform: `translateX(${sh}px)` }}>
      <Backdrop top={0} h={180} />
      <span style={{ ...serif(170, RED), position: "relative", display: "inline-block", transform: `scale(${sc})`, textShadow: "0 0 40px rgba(255,40,40,0.5), 0 6px 10px rgba(0,0,0,0.9)" }}>Pero no.</span>
    </div>
  );
};

/** un foco de luz que «te sigue»: círculo de luz que se mueve; fuera, más oscuro */
const Spotlight: React.FC<{ t: number }> = ({ t }) => {
  if (t < 17.06 || t > 19.94) return null;
  const u = (t - 17.06) / 2.88, a = ease(u / 0.12) * (1 - ease((u - 0.88) / 0.12));
  const x = 50 + 16 * Math.sin(u * Math.PI * 1.6), y = 42 + 6 * Math.cos(u * Math.PI * 2);
  return (
    <AbsoluteFill style={{ opacity: a, background: `radial-gradient(circle at ${x}% ${y}%, rgba(255,245,225,0.28) 0%, rgba(255,245,225,0.08) 16%, rgba(0,0,0,0.0) 22%, rgba(0,0,0,0.6) 42%)`, mixBlendMode: "normal" }} />
  );
};

/** lista Habla · Prueba · Equivócate, cada una con su check */
const Steps: React.FC<{ t: number }> = ({ t }) => {
  if (t < 31.24 || t > 34.2) return null;
  const out = 1 - cl((t - 33.85) / 0.3);
  const items: [string, number][] = [["Habla", 31.24], ["Prueba", 32.02], ["Equivócate", 32.8]];
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 1250, display: "flex", justifyContent: "center", gap: 34, opacity: out }}>
      {items.map(([w, at], i) => {
        const k = ease((t - at) / 0.15), sc = 1.3 - 0.3 * ease((t - at) / 0.2);
        return (
          <div key={i} style={{ position: "relative", display: "flex", alignItems: "center", gap: 10, opacity: k, transform: `scale(${sc})`, transformOrigin: "50% 50%" }}>
            <span style={{ ...serif(58, RED) }}>✓</span><span style={{ ...serif(62) }}>{w}</span>
          </div>
        );
      })}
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

export const FocoOscuro: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const kz = 1 + 0.05 * kick(t);
  const fadeOut = cl((t - 38.5) / 0.7);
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
      <Spotlight t={t} />
      <Eyes t={t} />
      <PeroNo t={t} />
      <Steps t={t} />
      {!props().nocap && <Captions />}
      <AbsoluteFill style={{ background: "#000", opacity: fadeOut }} />
      {!props().noaudio && <Audio src={staticFile(DIR + "mix.wav")} />}
    </AbsoluteFill>
  );
};
