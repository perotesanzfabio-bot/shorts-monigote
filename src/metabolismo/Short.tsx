// "Tu metabolismo NO se ralentiza a los 30": mundo 3D con el monigote del canal, insertos 2D de datos
// (mapa, cámara térmica, curva por edad) y subtítulos palabra a palabra.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import "@fontsource/anton";
import "@fontsource/montserrat/800.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "@fontsource/caveat/700.css";
import "@fontsource/newsreader/600.css";
import { World, ShotId, TOTAL, T, fs, camAt, shotAt, is2D, isLab, AGES, LINE_Z, HEAD_MIRROR } from "./world";
import { MapInsert, ThermalInsert, DataInsert } from "./inserts";
import CAPS from "./captions.json";
import { InkPass } from "../look/ink";
import { LensBlur } from "../look/lensblur";
import { GradeEffect, GRADES } from "../look/grade";

export const METABOLISMO_FRAMES = TOTAL;
const INKC = "#241726";
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const props = () => getInputProps() as { skip?: string[]; nopost?: boolean; ms?: number; dpr?: number; noaudio?: boolean };
const skip = (k: string) => (props().skip ?? []).includes(k);

const Inner: React.FC<{ id: ShotId }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl, advance } = useThree();
  useEffect(() => { advance(performance.now()); });
  const world = useMemo(() => new World(), []);
  useEffect(() => { gl.shadowMap.enabled = true; scene.background = new THREE.Color(isLab(id) ? "#24407a" : "#0b1228"); }, [gl, scene, id]);
  const fx = useMemo(() => {
    const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.7, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
    return {
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera, { distNear: 1.5, distFar: 10, widthNear: 5.4, widthFar: 3.6, fadeNear: 30, fadeFar: 60 }),
      lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }), bloom, tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade: new GradeEffect(GRADES.golden, isLab(id) ? 0.3 : 0.5),
    };
  }, [camera, scene, id]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const c = world.update(id, f, camera as THREE.PerspectiveCamera);
  fx.lens.focus = c.focus; fx.lens.cInf = c.cInf;
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {props().nopost ? null : <EffectComposer multisampling={props().ms ?? 2}>
        {skip("ink") ? null : <primitive object={fx.ink} dispose={null} />}
        {skip("lens") ? null : <primitive object={fx.lens.pre} dispose={null} />}
        {skip("lens") ? null : <primitive object={fx.lens.main} dispose={null} />}
        {skip("bloom") ? null : <primitive object={fx.bloom} dispose={null} />}
        <primitive object={fx.tone} dispose={null} />
        {skip("grade") ? null : <primitive object={fx.grade} dispose={null} />}
      </EffectComposer>}
    </>
  );
};

const View: React.FC<{ id: ShotId }> = ({ id }) => (
  <AbsoluteFill>
    <ThreeCanvas width={1080} height={1920} {...(props().dpr ? { dpr: props().dpr } : {})} shadows
      gl={{ antialias: false, stencil: false, preserveDrawingBuffer: true }} camera={{ fov: 40, near: 0.05, far: 60 }}>
      <Inner id={id} />
    </ThreeCanvas>
  </AbsoluteFill>
);

// ---------------- subtítulos ----------------
type W = { w: string; a: number; hot?: boolean };
const LINES = CAPS as { a: number; b: number; words: W[] }[];
const outline = [...Array(16)].map((_, j) => `${(7 * Math.cos(j * Math.PI / 8)).toFixed(1)}px ${(7 * Math.sin(j * Math.PI / 8)).toFixed(1)}px 0 #120c10`).join(",") + ", 0 12px 0 rgba(0,0,0,0.45)";
const Captions: React.FC<{ f: number; top: number }> = ({ f, top }) => {
  const line = LINES.find((l) => f >= l.a && f < l.b);
  if (!line) return null;
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "4px 22px" }}>
      {line.words.filter((w) => f >= w.a).map((w, i) => {
        const pop = interpolate(f - w.a, [0, 3, 6], [0.6, 1.12, 1], { extrapolateRight: "clamp" });
        const big = /^\d/.test(w.w);
        return <span key={i} style={{ fontFamily: "Anton", fontSize: big ? 136 : 112, lineHeight: 1.05, color: w.hot ? "#ffd23f" : "#ffffff", transform: `scale(${pop})`, display: "inline-block", textShadow: outline }}>{w.w}</span>;
      })}
    </div>
  );
};

// ---------------- tarjetas ----------------
const card = (k: number, rot = -2, bg = "#fff6e3"): React.CSSProperties => ({ background: bg, border: `9px solid ${INKC}`, borderRadius: 34, boxShadow: `0 14px 0 ${INKC}`,
  opacity: k, transform: `translateY(${(1 - k) * -60}px) rotate(${rot}deg) scale(${0.9 + 0.1 * k})` });
const RED = "#e0533d", GREEN = "#3fae6a", YEL = "#ffd23f", BLUEC = "#2f7fe0", NAVY = "#14204a";
const win = (f: number, a: number, b: number, d = 8) => Math.min(sm((f - a) / d), 1 - sm((f - b + d) / d));
const title = (s: string, size = 50): React.CSSProperties => ({ fontFamily: "Montserrat", fontWeight: 800, fontSize: size, color: INKC, letterSpacing: 1 });

const projCam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 60);
const toScreen = (id: ShotId, f: number, p: THREE.Vector3) => {
  const c = camAt(id, f);
  projCam.position.copy(c.pos); projCam.fov = c.fov; projCam.up.set(0, 1, 0); projCam.lookAt(c.look); projCam.rotateZ(c.roll); projCam.updateProjectionMatrix(); projCam.updateMatrixWorld();
  const v = p.clone().project(projCam);
  return [(v.x * 0.5 + 0.5) * 1080, (-v.y * 0.5 + 0.5) * 1920];
};

/** sello "MITO" */
const Stamp: React.FC<{ f: number }> = ({ f }) => {
  const a = fs(T.liedW);
  const k = win(f, a, fs(T.map), 5);
  if (k <= 0) return null;
  const s = interpolate(f - a, [0, 4, 8], [1.8, 0.9, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 300, display: "flex", justifyContent: "center", opacity: k }}>
      <div style={{ transform: `rotate(-9deg) scale(${s})`, padding: "10px 60px", border: `14px solid ${RED}`, borderRadius: 30, background: "rgba(255,246,227,0.92)", boxShadow: `0 12px 0 ${INKC}` }}>
        <div style={{ fontFamily: "Anton", fontSize: 200, lineHeight: 1.05, color: RED, letterSpacing: 8 }}>MITO</div>
      </div>
    </div>
  );
};

/** etiquetas de edad bajo la fila */
const AgeTags: React.FC<{ f: number }> = ({ f }) => {
  if (shotAt(f).id !== 3) return null;
  return (
    <AbsoluteFill>
      {AGES.map((a, i) => {
        const k = sm((f - fs(T.lineup) - i * 3 - 4) / 6);
        const [x, y] = toScreen(3, f, new THREE.Vector3(a.x, 0.06, LINE_Z + 0.3));
        if (x < -150 || x > 1230) return null;
        return <div key={i} style={{ position: "absolute", left: x - 170, top: y + 10, width: 340, whiteSpace: "nowrap", textAlign: "center", opacity: k, transform: `scale(${0.6 + 0.4 * k})` }}>
          <span style={{ display: "inline-block", padding: "6px 22px", borderRadius: 40, background: i === 0 ? YEL : "#fff6e3", border: `7px solid ${INKC}`, fontFamily: "Anton", fontSize: 58, color: INKC }}>{a.age}{i === 5 ? " AÑOS" : ""}</span>
        </div>;
      })}
    </AbsoluteFill>
  );
};

/** barras de calorías por kilo: bebé 150 %, adulto 100 % */
const KcalBars: React.FC<{ f: number }> = ({ f }) => {
  if (shotAt(f).id !== 4) return null;
  const k = sm((f - fs(T.result) - 2) / 8);
  const vb = interpolate(f, [fs(T.bebe), fs(T.unAno) + 18], [0, 150], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const va = interpolate(f, [fs(T.quien) + 4, fs(T.quien) + 22], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const W = 600; // ancho de 150 %
  const row = (name: string, v: number, col: string, hot: boolean) => (
    <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 22 }}>
      <span style={{ ...title("", 40), width: 170 }}>{name}</span>
      <div style={{ position: "relative", width: W, height: 64, borderRadius: 32, border: `8px solid ${INKC}`, background: "#e9dcc3", overflow: "hidden" }}>
        <div style={{ width: `${(v / 150) * 100}%`, height: "100%", background: col }} />
        <div style={{ position: "absolute", left: (W * 100) / 150 - 4, top: -4, bottom: -4, width: 0, borderLeft: `6px dashed ${INKC}` }} />
      </div>
      <span style={{ fontFamily: "Anton", fontSize: 56, color: hot ? RED : INKC, width: 130 }}>{Math.round(v)}%</span>
    </div>
  );
  const q = f < fs(T.quien);
  return (
    <div style={{ position: "absolute", left: 30, right: 30, top: 170, padding: "26px 30px 32px", ...card(k, -1.5) }}>
      <div style={{ ...title("", 46), textAlign: "center" }}>CALORÍAS POR KILO</div>
      {q ? <div style={{ fontFamily: "Anton", fontSize: 150, textAlign: "center", color: INKC, lineHeight: 1.1, transform: `rotate(${6 * Math.sin(f * 0.5)}deg)` }}>?</div> : <>
        {row("BEBÉ", vb, RED, vb > 101)}
        {row("ADULTO", va, BLUEC, false)}
      </>}
    </div>
  );
};

/** interrogantes alrededor de la cabeza */
const Qs: React.FC<{ f: number }> = ({ f }) => {
  if (shotAt(f).id !== 7 || f < fs(T.cambiado)) return null;
  const [hx, hy] = toScreen(7, f, HEAD_MIRROR);
  return (
    <AbsoluteFill>
      {[[-260, -260, -12], [150, -380, 10], [240, -120, 16]].map(([dx, dy, r], i) => {
        const age = f - fs(T.cambiado) - i * 4;
        if (age < 0) return null;
        const s = interpolate(age, [0, 4, 8], [0, 1.25, 1], { extrapolateRight: "clamp" });
        return <span key={i} style={{ position: "absolute", left: Math.min(940, Math.max(40, hx + dx - 50)), top: hy + dy - 80 - age * 0.8, fontFamily: "Anton", fontSize: 150, color: i === 1 ? YEL : "#fff", textShadow: outline, transform: `rotate(${r + 5 * Math.sin(age / 6)}deg) scale(${s})` }}>?</span>;
      })}
    </AbsoluteFill>
  );
};

/** iconos: sofá, músculo, caña */
const Culprits: React.FC<{ f: number }> = ({ f }) => {
  const k = win(f, fs(T.mueves) - 6, fs(T.good), 6);
  if (k <= 0 || shotAt(f).id !== 8) return null;
  const item = (at: number, icon: React.ReactNode, label: string) => {
    const s = interpolate(f - fs(at), [0, 4, 8], [0, 1.2, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, transform: `scale(${s})`, width: 300 }}>
        <div style={{ width: 210, height: 210, borderRadius: 105, background: "#fff6e3", border: `9px solid ${INKC}`, boxShadow: `0 10px 0 ${INKC}`, display: "flex", alignItems: "center", justifyContent: "center" }}>{icon}</div>
        <span style={{ fontFamily: "Anton", fontSize: 50, color: "#fff", textShadow: outline, textAlign: "center", lineHeight: 1.05 }}>{label}</span>
      </div>
    );
  };
  const sofa = <svg width={150} height={120}><rect x={20} y={20} width={110} height={50} rx={14} fill="#c96a4a" stroke={INKC} strokeWidth={7} /><rect x={8} y={54} width={134} height={40} rx={12} fill="#e07a58" stroke={INKC} strokeWidth={7} /><path d="M24 94 L24 112 M126 94 L126 112" stroke={INKC} strokeWidth={8} strokeLinecap="round" /></svg>;
  const shrink = 1 - 0.35 * sm((f - fs(T.musculo) - 6) / 14);
  const muscle = <svg width={150} height={140} viewBox="0 0 150 140"><g transform={`translate(75 80) scale(${shrink}) translate(-75 -80)`}><path d="M30 110 L30 70 C30 40 46 26 66 26 C84 26 92 40 86 52 C104 46 124 58 124 80 C124 104 104 116 82 116 Z" fill="#fbfaf6" stroke={INKC} strokeWidth={7} strokeLinejoin="round" /><rect x={22} y={96} width={22} height={18} fill={BLUEC} stroke={INKC} strokeWidth={5} /></g><path d="M118 20 L118 52 M106 40 L118 54 L130 40" fill="none" stroke={RED} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" /></svg>;
  const beer = <svg width={130} height={140}><path d="M28 34 L96 34 L90 128 L34 128 Z" fill="#f2b234" stroke={INKC} strokeWidth={7} strokeLinejoin="round" /><path d="M96 54 C122 54 122 100 94 100" fill="none" stroke={INKC} strokeWidth={7} />{[[40, 26], [62, 20], [84, 26]].map(([x, r], i) => <circle key={i} cx={x} cy={30} r={r - 6} fill="#fffaf0" stroke={INKC} strokeWidth={6} />)}</svg>;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", justifyContent: "center", gap: 0, opacity: k }}>
      {item(T.mueves, sofa, "TE MUEVES\nMENOS".replace("\n", " "))}
      {f >= fs(T.musculo) - 1 ? item(T.musculo, muscle, "MENOS MÚSCULO") : <div style={{ width: 300 }} />}
      {f >= fs(T.canas) - 1 ? item(T.canas, beer, "MÁS CAÑAS") : <div style={{ width: 300 }} />}
    </div>
  );
};

/** destellos de buena noticia */
const Sparkle: React.FC<{ f: number }> = ({ f }) => {
  const a = fs(T.good) + 6, age = f - a;
  if (age < 0 || age > 26 || shotAt(f).id !== 9) return null;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      {[...Array(12)].map((_, j) => { const an = j * Math.PI / 6, r0 = 160 + age * 14, r1 = r0 + 80; const cx = 600, cy = 700;
        return <line key={j} x1={cx + Math.cos(an) * r0} y1={cy + Math.sin(an) * r0} x2={cx + Math.cos(an) * r1} y2={cy + Math.sin(an) * r1} stroke={YEL} strokeWidth={14} strokeLinecap="round" opacity={1 - age / 26} />; })}
    </svg>
  );
};

const Check: React.FC<{ f: number; at: number }> = ({ f, at }) => (
  <svg width={96} height={96} style={{ flex: "none", transform: `scale(${interpolate(f - at, [0, 4, 8], [0, 1.25, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})` }}>
    <circle cx={48} cy={48} r={42} fill={GREEN} stroke={INKC} strokeWidth={8} />
    <path d="M27 50 L42 64 L70 34" fill="none" stroke="#fff" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** la solución: caminar (contador de pasos) y fuerza 2 veces por semana (calendario) */
const Fix: React.FC<{ f: number }> = ({ f }) => {
  const id = shotAt(f).id;
  if (id !== 10 && id !== 11) return null;
  const k1 = win(f, fs(T.walk), fs(T.smash) + 2, 6), k2 = win(f, fs(T.fuerza) - 4, fs(T.smash) + 2, 6);
  const steps = Math.round(interpolate(f, [fs(T.walk), fs(T.smash)], [0, 2400], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const row = (k: number, icon: React.ReactNode, text: React.ReactNode, checkAt: number, rot: number) => k <= 0 ? null : (
    <div style={{ display: "flex", alignItems: "center", gap: 24, padding: "20px 28px", marginBottom: 24, ...card(k, rot) }}>
      <div style={{ width: 96, height: 96, flex: "none" }}>{icon}</div>
      <div style={{ flex: 1 }}>{text}</div>
      <Check f={f} at={checkAt} />
    </div>
  );
  const shoe = <svg width={96} height={96}><path d="M10 64 L14 34 L40 38 C46 50 60 52 74 54 C86 56 90 64 88 74 L12 74 Z" fill={BLUEC} stroke={INKC} strokeWidth={6} strokeLinejoin="round" /><path d="M12 74 L88 74 L88 82 L12 82 Z" fill="#fbfaf6" stroke={INKC} strokeWidth={6} /></svg>;
  const db = <svg width={96} height={96}><rect x={14} y={44} width={68} height={10} fill="#b9c2d6" stroke={INKC} strokeWidth={5} /><rect x={8} y={28} width={16} height={42} rx={4} fill={NAVY} stroke={INKC} strokeWidth={5} /><rect x={72} y={28} width={16} height={42} rx={4} fill={NAVY} stroke={INKC} strokeWidth={5} /></svg>;
  const days = ["L", "M", "X", "J", "V", "S", "D"];
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 170 }}>
      {row(k1, shoe, <><div style={title("", 46)}>Camina más</div><div style={{ fontFamily: "'IBM Plex Mono'", fontWeight: 600, fontSize: 34, color: "#7a5a64" }}>{steps.toLocaleString("es-ES")} pasos</div></>, fs(T.walk) + 16, -2)}
      {row(k2, db, <><div style={title("", 46)}>Fuerza: 2 por semana</div>
        <div style={{ display: "flex", gap: 8, marginTop: 6 }}>{days.map((d, i) => { const on = (i === 1 && f >= fs(T.dos)) || (i === 4 && f >= fs(T.dos) + 6);
          return <div key={i} style={{ width: 48, height: 48, borderRadius: 10, border: `5px solid ${INKC}`, background: on ? YEL : "#fff", fontFamily: "Anton", fontSize: 28, display: "flex", alignItems: "center", justifyContent: "center", color: INKC }}>{d}</div>; })}</div></>, fs(T.semana), 1.5)}
    </div>
  );
};

/** golpe a la tarta */
const Smash: React.FC<{ f: number }> = ({ f }) => {
  const hit = fs(T.treinta), age = f - hit;
  if (age < 0 || age > 30) return null;
  return (
    <>
      {age < 5 && <AbsoluteFill style={{ background: "#fffbe6", opacity: 0.6 * (1 - age / 5) }} />}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {[...Array(14)].map((_, j) => { const an = j * Math.PI / 7 + 0.2, r0 = 120 + age * 22, r1 = r0 + 110; const [cx, cy] = [470, 980];
          return <line key={j} x1={cx + Math.cos(an) * r0} y1={cy + Math.sin(an) * r0} x2={cx + Math.cos(an) * r1} y2={cy + Math.sin(an) * r1} stroke={j % 2 ? YEL : "#fff"} strokeWidth={16} strokeLinecap="round" opacity={Math.max(0, 1 - age / 18)} />; })}
      </svg>
      {age > 8 && <div style={{ position: "absolute", left: 0, right: 0, top: 230, textAlign: "center", fontFamily: "Anton", fontSize: 130, color: YEL, textShadow: outline, transform: `rotate(-6deg) scale(${interpolate(age, [8, 12, 15], [0.4, 1.15, 1], { extrapolateRight: "clamp" })})` }}>¡CHAO, EXCUSA!</div>}
    </>
  );
};

const useFonts = () => {
  const [h] = useState(() => delayRender("fuentes"));
  useEffect(() => {
    Promise.all(["100px Anton", "800 50px Montserrat", "500 30px 'IBM Plex Mono'", "600 30px 'IBM Plex Mono'", "700 50px Caveat", "600 60px Newsreader"].map((s) => document.fonts.load(s))).then(() => continueRender(h));
  }, [h]);
};

export const Metabolismo: React.FC = () => {
  const f = useCurrentFrame();
  useFonts();
  const s = shotAt(f);
  // subtítulos siempre por encima del 80 % inferior
  const top = 1270;
  const cut = (at: number) => (f >= fs(at) && f < fs(at) + 4 ? 1 - (f - fs(at)) / 4 : 0);
  const flash = Math.max(cut(T.map), cut(T.lineup), cut(T.why));
  return (
    <AbsoluteFill style={{ background: "#0b1228" }}>
      {!props().noaudio && <Audio src={staticFile("mix_metabolismo.wav")} />}
      {!is2D(s.id) && <View id={s.id} />}
      {s.id === 2 && <MapInsert f={f} a={s.a} T={T} fs={fs} />}
      {s.id === 5 && <ThermalInsert f={f} a={s.a} b={s.b} T={T} fs={fs} />}
      {s.id === 6 && <DataInsert f={f} a={s.a} b={s.b} T={T} fs={fs} />}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: 0.5 * flash }} />}
      <Stamp f={f} />
      <AgeTags f={f} />
      <KcalBars f={f} />
      <Qs f={f} />
      <Culprits f={f} />
      <Sparkle f={f} />
      <Fix f={f} />
      <Smash f={f} />
      <Captions f={f} top={top} />
    </AbsoluteFill>
  );
};
