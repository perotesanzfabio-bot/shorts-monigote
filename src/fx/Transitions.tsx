// Transiciones "tipo CapCut" para los shorts oscuros. Cada plano puede llevar un efecto de entrada (primeros frames)
// y de salida (últimos frames) alrededor de un corte seco, como en los vídeos de referencia:
//  flash  → la imagen se quema en blanco con aberración cromática y vuelve
//  whip   → barrido lateral con desenfoque de movimiento
//  glitch → bandas desplazadas + separación RGB + parpadeo
//  dip    → oscurecimiento a negro con humo/grano
//  punch  → zoom de impacto con rebote
//  camera → flash de cámara de fotos: fogonazo blanco instantáneo que se apaga, con la imagen sobreexpuesta
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";

export type FxKind = "flash" | "camera" | "whip" | "glitch" | "dip" | "punch" | "none";
const cl = (x: number) => Math.min(1, Math.max(0, x));
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** estado del efecto: p = intensidad 0..1 (1 en el propio corte); dir = -1 salida, +1 entrada */
const fxState = (f: number, dur: number, fin: FxKind, fout: FxKind, nIn: number, nOut: number) => {
  if (fin !== "none" && f < nIn) return { kind: fin, p: 1 - f / nIn, dir: 1, f };
  if (fout !== "none" && f >= dur - nOut) return { kind: fout, p: (f - (dur - nOut) + 1) / nOut, dir: -1, f };
  return { kind: "none" as FxKind, p: 0, dir: 0, f };
};

const RGB: React.FC<{ dx: number; children: React.ReactNode }> = ({ dx, children }) => (
  <AbsoluteFill>
    <AbsoluteFill style={{ transform: `translateX(${-dx}px)`, mixBlendMode: "screen", filter: "url(#fx-r)" }}>{children}</AbsoluteFill>
    <AbsoluteFill style={{ mixBlendMode: "screen", filter: "url(#fx-g)" }}>{children}</AbsoluteFill>
    <AbsoluteFill style={{ transform: `translateX(${dx}px)`, mixBlendMode: "screen", filter: "url(#fx-b)" }}>{children}</AbsoluteFill>
  </AbsoluteFill>
);

export const FxDefs: React.FC = () => (
  <svg width={0} height={0} style={{ position: "absolute" }}>
    <filter id="fx-r"><feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" /></filter>
    <filter id="fx-g"><feColorMatrix type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" /></filter>
    <filter id="fx-b"><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" /></filter>
    {[8, 18, 32, 50, 70].map((s) => (
      <filter key={s} id={`fx-mb${s}`} x="-20%" width="140%"><feGaussianBlur stdDeviation={`${s} 0`} /></filter>
    ))}
  </svg>
);

export const Fx: React.FC<{ dur: number; fin?: FxKind; fout?: FxKind; nIn?: number; nOut?: number; seed?: number; children: React.ReactNode }> = ({
  dur, fin = "none", fout = "none", nIn = 6, nOut = 6, seed = 1, children,
}) => {
  const f = useCurrentFrame();
  const st = fxState(f, dur, fin, fout, nIn, nOut);
  const p = cl(st.p);
  if (st.kind === "none" || p <= 0) return <AbsoluteFill>{children}</AbsoluteFill>;

  if (st.kind === "flash") {
    // se quema hacia blanco con brillo/contraste y separación de color
    const e = p * p;
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <AbsoluteFill style={{ filter: `brightness(${1 + 2.6 * e}) contrast(${1 + 0.8 * e}) saturate(${1 + e})`, transform: `scale(${1 + 0.06 * e})` }}>
          <RGB dx={28 * e}>{children}</RGB>
        </AbsoluteFill>
        <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 45%, rgba(255,245,230,${0.95 * e}) 0%, rgba(255,90,60,${0.55 * e}) 40%, rgba(0,0,0,0) 80%)`, mixBlendMode: "screen" }} />
      </AbsoluteFill>
    );
  }

  if (st.kind === "camera") {
    // salida: la imagen se sobreexpone en 2 frames; entrada: fogonazo blanco total que se apaga rápido
    const e = st.dir > 0 ? Math.pow(p, 1.6) : p;
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <AbsoluteFill style={{ filter: `brightness(${1 + 1.8 * e}) contrast(${1 - 0.3 * e})`, transform: `scale(${1 + 0.03 * e})` }}>{children}</AbsoluteFill>
        <AbsoluteFill style={{ background: `rgba(255,255,255,${st.dir > 0 ? e : 0.85 * e * e})` }} />
      </AbsoluteFill>
    );
  }

  if (st.kind === "whip") {
    // barrido lateral: la salida se va hacia la izquierda, la entrada llega desde la derecha
    const e = p * p, x = st.dir < 0 ? -e * 420 : e * 420;
    const blur = [8, 18, 32, 50, 70][Math.min(4, Math.floor(e * 5))];
    return (
      <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
        <AbsoluteFill style={{ transform: `translateX(${x}px) scale(${1 + 0.08 * e})`, filter: `url(#fx-mb${blur})`, opacity: 1 - 0.25 * e }}>{children}</AbsoluteFill>
      </AbsoluteFill>
    );
  }

  if (st.kind === "glitch") {
    // bandas horizontales desplazadas que cambian cada frame + RGB + parpadeo
    const bands = 9, out: React.ReactNode[] = [];
    for (let i = 0; i < bands; i++) {
      const r = rnd(seed * 31 + i * 7 + f * 13);
      const h = 1920 / bands, y0 = i * h;
      const off = (r - 0.5) * 380 * p * (rnd(i + f) > 0.3 ? 1 : 0);
      out.push(
        <AbsoluteFill key={i} style={{ clipPath: `inset(${y0}px 0 ${1920 - y0 - h}px 0)`, transform: `translateX(${off}px)` }}>
          <RGB dx={22 * p}>{children}</RGB>
        </AbsoluteFill>,
      );
    }
    const flick = rnd(f * 3 + seed) > 0.75 ? 0.35 * p : 0;
    return (
      <AbsoluteFill style={{ background: "#000", overflow: "hidden" }}>
        {out}
        <AbsoluteFill style={{ background: `rgba(255,40,40,${flick})`, mixBlendMode: "screen" }} />
        <AbsoluteFill style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(0,0,0,0.35) 0 2px, transparent 2px 5px)", opacity: p }} />
      </AbsoluteFill>
    );
  }

  if (st.kind === "dip") {
    // se hunde a negro con un leve desenfoque y grano
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <AbsoluteFill style={{ filter: `blur(${6 * p}px) brightness(${1 - 0.9 * p})`, transform: `scale(${1 + 0.04 * p})` }}>{children}</AbsoluteFill>
      </AbsoluteFill>
    );
  }

  // punch: zoom de impacto con rebote al entrar
  const e = st.dir > 0 ? p : p * 0.5;
  return <AbsoluteFill style={{ transform: `scale(${1 + 0.22 * e * e})`, filter: `brightness(${1 + 0.5 * e})` }}>{children}</AbsoluteFill>;
};
