// "¿Te despiertas a las 3?": mundo 3D con el monigote del canal + subtítulos palabra a palabra + tarjetas dibujadas.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import "@fontsource/anton";
import "@fontsource/montserrat/800.css";
import { World, layersAt, ShotId, TOTAL, T, fs, camAt, isOld, HEAD_LIE, HEAD_SIT } from "./world";
import CAPS from "./captions.json";
import { InkPass } from "../look/ink";
import { LensBlur } from "../look/lensblur";
import { GradeEffect, GRADES } from "../look/grade";

export const DESPERTAR_FRAMES = TOTAL;
const INKC = "#241726";
const NAVY = "#14204a";
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const props = () => getInputProps() as { skip?: string[]; nopost?: boolean; ms?: number; dpr?: number; noaudio?: boolean };
const skip = (k: string) => (props().skip ?? []).includes(k);

const Inner: React.FC<{ id: ShotId }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl, advance } = useThree();
  useEffect(() => { advance(performance.now()); });
  const world = useMemo(() => new World(), []);
  useEffect(() => { gl.shadowMap.enabled = true; scene.background = new THREE.Color(isOld(id) ? "#1a1008" : "#0b1228"); }, [gl, scene, id]);
  const fx = useMemo(() => {
    const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.7, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
    return {
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera, { distNear: 1.5, distFar: 10, widthNear: 5.4, widthFar: 3.6, fadeNear: 30, fadeFar: 60 }),
      lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }), bloom, tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade: new GradeEffect(GRADES.golden, isOld(id) ? 0.8 : 0.45),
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

const View: React.FC<{ id: ShotId; alpha: number }> = ({ id, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(props().dpr ? { dpr: props().dpr } : {})} shadows
      gl={{ antialias: false, stencil: false, preserveDrawingBuffer: true }} camera={{ fov: 40, near: 0.05, far: 60 }}>
      <Inner id={id} />
    </ThreeCanvas>
  </AbsoluteFill>
);

// ---------------- subtítulos palabra a palabra ----------------
type W = { w: string; a: number; hot?: boolean };
const LINES = CAPS as { a: number; b: number; words: W[] }[];
const outline = [...Array(16)].map((_, j) => `${(7 * Math.cos(j * Math.PI / 8)).toFixed(1)}px ${(7 * Math.sin(j * Math.PI / 8)).toFixed(1)}px 0 #120c10`).join(",") + ", 0 12px 0 rgba(0,0,0,0.45)";
const Captions: React.FC<{ f: number; top: number }> = ({ f, top }) => {
  const line = LINES.find((l) => f >= l.a && f < l.b);
  if (!line) return null;
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "4px 22px" }}>
      {line.words.filter((w) => f >= w.a).map((w, i) => {
        const pop = interpolate(f - w.a, [0, 3, 6], [0.6, 1.12, 1], { extrapolateRight: "clamp" });
        return <span key={i} style={{ fontFamily: "Anton", fontSize: w.w === "3:07" ? 150 : 112, lineHeight: 1.05, color: w.hot ? "#ffd23f" : "#ffffff", transform: `scale(${pop})`, display: "inline-block", textShadow: outline }}>{w.w}</span>;
      })}
    </div>
  );
};

// ---------------- tarjetas (tinta morada, papel crema) ----------------
const card = (k: number, rot = -2, bg = "#fff6e3"): React.CSSProperties => ({ background: bg, border: `9px solid ${INKC}`, borderRadius: 34, boxShadow: `0 14px 0 ${INKC}`,
  opacity: k, transform: `translateY(${(1 - k) * -60}px) rotate(${rot}deg) scale(${0.9 + 0.1 * k})` });
const RED = "#e0533d", GREEN = "#3fae6a", YEL = "#ffd23f", BLUEC = "#2f7fe0";
const win = (f: number, a: number, b: number, d = 8) => Math.min(sm((f - a) / d), 1 - sm((f - b + d) / d));
const Bar: React.FC<{ value: number; color: string; h?: number }> = ({ value, color, h = 64 }) => (
  <div style={{ height: h, borderRadius: h / 2, border: `8px solid ${INKC}`, background: "#e9dcc3", overflow: "hidden" }}>
    <div style={{ width: `${value}%`, height: "100%", background: color, borderRight: value < 99 && value > 1 ? `8px solid ${INKC}` : "none" }} />
  </div>
);
const title = (s: string, size = 50): React.CSSProperties => ({ fontFamily: "Montserrat", fontWeight: 800, fontSize: size, color: INKC, letterSpacing: 1 });

/** proyección de un punto del mundo a la pantalla 1080x1920 para un plano dado */
const projCam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 60);
const toScreen = (id: ShotId, f: number, p: THREE.Vector3) => {
  const c = camAt(id, f);
  projCam.position.copy(c.pos); projCam.fov = c.fov; projCam.up.set(0, 1, 0); projCam.lookAt(c.look); projCam.rotateZ(c.roll); projCam.updateProjectionMatrix(); projCam.updateMatrixWorld();
  const v = p.clone().project(projCam);
  return [(v.x * 0.5 + 0.5) * 1080, (-v.y * 0.5 + 0.5) * 1920];
};

/** Zzz que suben desde una cabeza */
const Zzz: React.FC<{ f: number; id: ShotId; head: THREE.Vector3; a: number; b: number; size?: number }> = ({ f, id, head, a, b, size = 1 }) => {
  if (f < a || f >= b) return null;
  const [hx, hy] = toScreen(id, f, head);
  return (
    <AbsoluteFill>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
        const born = a + i * 18, age = f - born;
        if (age < 0 || age > 60) return null;
        const x = hx + 50 + age * 2.4 + Math.sin(age / 8) * 14, y = hy - 110 - age * 4;
        const op = Math.min(1, age / 6) * (1 - sm((age - 45) / 15)) * Math.min(1, (b - f) / 6);
        return <span key={i} style={{ position: "absolute", left: x, top: y, fontFamily: "Anton", fontSize: (64 + (i % 3) * 16) * size, color: "#e8f0ff", opacity: op, textShadow: outline, transform: "rotate(-10deg)" }}>Z</span>;
      })}
    </AbsoluteFill>
  );
};

/** sello "HACE 300 AÑOS" */
const Stamp: React.FC<{ f: number }> = ({ f }) => {
  const k = win(f, fs(T.y300), fs(T.first) - 4, 7);
  if (k <= 0) return null;
  const s = interpolate(f - fs(T.y300), [0, 5, 9], [1.6, 0.92, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 210, display: "flex", justifyContent: "center", opacity: k }}>
      <div style={{ transform: `rotate(-6deg) scale(${s})`, padding: "22px 46px", border: `10px solid #8a2a1e`, borderRadius: 26, background: "rgba(246,231,196,0.94)", boxShadow: `0 12px 0 ${INKC}` }}>
        <div style={{ fontFamily: "Anton", fontSize: 120, lineHeight: 1, color: "#8a2a1e", textAlign: "center" }}>HACE 300 AÑOS</div>
        <div style={{ ...title("", 40), color: "#6b4a2a", textAlign: "center", marginTop: 6 }}>{f >= fs(T.turnos) ? "se dormía en DOS turnos" : "antes de la luz eléctrica"}</div>
      </div>
    </div>
  );
};

/** barra de la noche partida en dos sueños */
const TwoSleeps: React.FC<{ f: number }> = ({ f }) => {
  const k = win(f, fs(T.first) - 6, fs(T.pray) - 2, 8);
  if (k <= 0) return null;
  const seg = (at: number, end: number) => sm((f - fs(at)) / Math.max(1, fs(end) - fs(at)));
  const s1 = seg(T.first, T.awake), s2 = seg(T.awake, T.second), s3 = seg(T.second, T.second + 1.6);
  const cell = (w: number, fill: number, color: string, label: string, icon: React.ReactNode) => (
    <div style={{ flex: w, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
      <div style={{ width: "100%", height: 96, border: `8px solid ${INKC}`, borderRadius: 22, background: "#e9dcc3", overflow: "hidden", position: "relative" }}>
        <div style={{ width: `${fill * 100}%`, height: "100%", background: color }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", opacity: fill > 0.3 ? 1 : 0 }}>{icon}</div>
      </div>
      <span style={{ ...title("", 32), opacity: fill > 0.05 ? 1 : 0.35, whiteSpace: "nowrap" }}>{label}</span>
    </div>
  );
  const moon = <svg width={70} height={70}><path d="M44 8 a28 28 0 1 0 18 46 a24 24 0 1 1 -18 -46z" fill="#fff1b8" stroke={INKC} strokeWidth={5} /></svg>;
  const flame = <svg width={60} height={70}><path d="M30 6 C16 26 14 40 20 52 C26 62 40 60 42 48 C44 36 36 28 30 6z" fill="#ffb52e" stroke={INKC} strokeWidth={5} /><rect x={22} y={52} width={16} height={16} fill="#fff4d6" stroke={INKC} strokeWidth={4} /></svg>;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 190, padding: "34px 34px 36px", ...card(k, 1.5, "#f6e7c4") }}>
      <div style={{ ...title("", 46), textAlign: "center", marginBottom: 24 }}>UNA NOCHE DE 1700</div>
      <div style={{ display: "flex", gap: 14 }}>
        {cell(4, s1, NAVY, "1er SUEÑO", moon)}
        {cell(2.4, s2, YEL, "DESPIERTOS", flame)}
        {cell(4, s3, NAVY, "2º SUEÑO", moon)}
      </div>
    </div>
  );
};

/** bocadillos de charla sobre una cabeza */
const Bubble: React.FC<{ f: number; id: ShotId; p: THREE.Vector3; a: number; b: number; text: string; dx?: number }> = ({ f, id, p, a, b, text, dx = 0 }) => {
  const k = win(f, a, b, 5);
  if (k <= 0) return null;
  const [x, y] = toScreen(id, f, p);
  return (
    <div style={{ position: "absolute", left: x - 120 + dx, top: y - 360, width: 240, opacity: k, transform: `scale(${0.7 + 0.3 * k})` }}>
      <div style={{ background: "#fffaf0", border: `8px solid ${INKC}`, borderRadius: 60, padding: "18px 10px", textAlign: "center", fontFamily: "Anton", fontSize: 58, color: INKC }}>{text}</div>
      <svg width={80} height={50} style={{ display: "block", margin: "-8px auto 0" }}><path d="M14 0 L40 44 L56 0" fill="#fffaf0" stroke={INKC} strokeWidth={8} strokeLinejoin="round" /></svg>
    </div>
  );
};

/** medidor de sueño profundo */
const Deep: React.FC<{ f: number }> = ({ f }) => {
  const k = win(f, fs(T.spent) - 18, fs(T.wakes) + 20, 9);
  if (k <= 0) return null;
  const v = interpolate(f, [fs(T.spent), fs(T.deep + 0.7)], [100, 10], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const light = f >= fs(T.light);
  return (
    <div style={{ position: "absolute", left: 120, right: 120, top: 170, padding: "26px 34px 30px", ...card(k) }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={title("", 48)}>SUEÑO PROFUNDO</span>
        <span style={{ fontFamily: "Anton", fontSize: 54, color: v < 50 ? RED : GREEN }}>{Math.round(v)}%</span>
      </div>
      <div style={{ marginTop: 18 }}><Bar value={v} color={v < 50 ? RED : GREEN} /></div>
      <div style={{ marginTop: 14, ...title("", 36), color: "#7a5a64" }}>{light ? "lo que queda: sueño ligero" : "a las 3, casi gastado"}</div>
    </div>
  );
};

/** iconos: alcohol, ronquidos, baño */
const Culprits: React.FC<{ f: number }> = ({ f }) => {
  const k = win(f, fs(T.alc) - 8, fs(T.error) - 2, 8);
  if (k <= 0) return null;
  const item = (at: number, icon: React.ReactNode, label: string) => {
    const s = interpolate(f - fs(at), [0, 4, 8], [0, 1.2, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, transform: `scale(${s})` }}>
        <div style={{ width: 200, height: 200, borderRadius: 100, background: "#fff6e3", border: `9px solid ${INKC}`, boxShadow: `0 10px 0 ${INKC}`, display: "flex", alignItems: "center", justifyContent: "center" }}>{icon}</div>
        <span style={{ fontFamily: "Anton", fontSize: 54, color: "#fff", textShadow: outline }}>{label}</span>
      </div>
    );
  };
  const glass = <svg width={120} height={130}><path d="M20 10 L100 10 L64 64 L64 104 L86 116 L34 116 L56 104 L56 64 Z" fill="#f6d7e0" stroke={INKC} strokeWidth={8} strokeLinejoin="round" /><path d="M34 22 L86 22 L60 56 Z" fill="#c0353a" /></svg>;
  const snore = <svg width={140} height={120}><text x={8} y={70} fontFamily="Anton" fontSize={64} fill={BLUEC} stroke={INKC} strokeWidth={3}>RONC</text>{[0, 1, 2].map((i) => <path key={i} d={`M${20 + i * 34} 90 q12 -12 24 0 q12 12 24 0`} fill="none" stroke={INKC} strokeWidth={6} strokeLinecap="round" />)}</svg>;
  const wc = <svg width={120} height={130}><rect x={22} y={8} width={46} height={50} rx={8} fill="#ffffff" stroke={INKC} strokeWidth={7} /><path d="M14 62 L106 62 C104 92 84 104 60 104 C36 104 16 92 14 62z" fill="#ffffff" stroke={INKC} strokeWidth={7} strokeLinejoin="round" /><path d="M42 104 L38 124 L82 124 L78 104" fill="#ffffff" stroke={INKC} strokeWidth={7} strokeLinejoin="round" /></svg>;
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 190, display: "flex", justifyContent: "space-around", opacity: k }}>
      {item(T.alc, glass, "ALCOHOL")}
      {f >= fs(T.snore) - 1 ? item(T.snore, snore, "RONQUIDOS") : <div style={{ width: 200 }} />}
      {f >= fs(T.pee) - 1 ? item(T.pee, wc, "PIS") : <div style={{ width: 200 }} />}
    </div>
  );
};

/** números que flotan alrededor de la cabeza mientras calcula */
const Numbers: React.FC<{ f: number }> = ({ f }) => {
  const a = fs(T.calc), over = fs(T.over), end = fs(T.trick);
  if (f < a || f >= end) return null;
  const [hx, hy] = toScreen(8, f, HEAD_SIT);
  const items = ["3:07", "6:30", "¿3 h 23?", "−1 h", "¿Y SI NO…?", "4:00"];
  return (
    <AbsoluteFill>
      {items.map((s, i) => {
        const born = a + i * 6, age = f - born;
        if (age < 0) return null;
        const SLOT = [[-300, -330], [300, -380], [-340, -40], [320, -90], [-200, -560], [230, -600]][i];
        let x = Math.min(900, Math.max(180, hx + SLOT[0] + 14 * Math.sin(age / 9 + i))), y = hy + SLOT[1] - age * 0.7 + 10 * Math.cos(age / 7 + i);
        let rot = Math.sin(age / 7 + i) * 8, op = Math.min(1, age / 5);
        if (f >= over) { const d = f - over; y += d * d * 1.8; rot += d * (i % 2 ? 6 : -6); op *= Math.max(0, 1 - d / 22); }
        return <span key={i} style={{ position: "absolute", left: x - 140, top: y - 50, width: 280, textAlign: "center", fontFamily: "Anton", fontSize: 76, color: i % 2 ? YEL : "#ff6a55", opacity: op, textShadow: outline, transform: `rotate(${rot}deg) scale(${interpolate(age, [0, 4, 8], [0.4, 1.15, 1], { extrapolateRight: "clamp" })})` }}>{s}</span>;
      })}
      {f >= over && f < over + 12 && <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {[...Array(10)].map((_, j) => { const an = j * Math.PI / 5, r0 = 170 + (f - over) * 9, r1 = r0 + 70;
          return <line key={j} x1={hx + Math.cos(an) * r0} y1={hy + Math.sin(an) * r0} x2={hx + Math.cos(an) * r1} y2={hy + Math.sin(an) * r1} stroke="#fff3b0" strokeWidth={14} strokeLinecap="round" />; })}
      </svg>}
    </AbsoluteFill>
  );
};

const Check: React.FC<{ f: number; at: number }> = ({ f, at }) => (
  <svg width={96} height={96} style={{ flex: "none", transform: `scale(${interpolate(f - at, [0, 4, 8], [0, 1.25, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})` }}>
    <circle cx={48} cy={48} r={42} fill={GREEN} stroke={INKC} strokeWidth={8} />
    <path d="M27 50 L42 64 L70 34" fill="none" stroke="#fff" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** el truco: tarjetas con check, temporizador de 20 min y "algo aburrido" */
const Fix: React.FC<{ f: number }> = ({ f }) => {
  const k1 = win(f, fs(T.turn) - 4, fs(T.twenty), 8), k2 = win(f, fs(T.phone) - 4, fs(T.twenty), 8);
  const kt = win(f, fs(T.twenty), fs(T.up) + 4, 8), kb = win(f, fs(T.boring) - 4, fs(T.tata), 8);
  const row = (k: number, icon: React.ReactNode, text: string, checkAt: number, rot: number) => k <= 0 ? null : (
    <div style={{ display: "flex", alignItems: "center", gap: 26, padding: "22px 30px", marginBottom: 26, ...card(k, rot) }}>
      <div style={{ width: 96, height: 96, flex: "none" }}>{icon}</div>
      <span style={{ ...title("", 48), flex: 1, lineHeight: 1.15 }}>{text}</span>
      <Check f={f} at={checkAt} />
    </div>
  );
  const clock = <svg width={96} height={96}><rect x={8} y={24} width={80} height={52} rx={10} fill="#2a2a33" stroke={INKC} strokeWidth={7} /><path d="M20 70 A40 40 0 0 1 76 30" fill="none" stroke={RED} strokeWidth={0} /><text x={48} y={60} textAnchor="middle" fontFamily="Anton" fontSize={28} fill="#ff3b2f">3:07</text><path d="M84 12 a30 30 0 0 1 4 34" fill="none" stroke={INKC} strokeWidth={6} /><path d="M80 44 L88 48 L92 38" fill="none" stroke={INKC} strokeWidth={6} strokeLinejoin="round" /></svg>;
  const phone = <svg width={96} height={96}><rect x={28} y={8} width={42} height={80} rx={8} fill="#1d2236" stroke={INKC} strokeWidth={7} /><path d="M10 88 L86 8" stroke={RED} strokeWidth={10} strokeLinecap="round" /></svg>;
  const t = interpolate(f, [fs(T.twenty) + 6, fs(T.up) - 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const book = <svg width={96} height={96}><path d="M8 20 L48 28 L48 84 L8 76 Z" fill="#f6efdc" stroke={INKC} strokeWidth={6} strokeLinejoin="round" /><path d="M88 20 L48 28 L48 84 L88 76 Z" fill="#f6efdc" stroke={INKC} strokeWidth={6} strokeLinejoin="round" /></svg>;
  return (
    <>
      <div style={{ position: "absolute", left: 80, right: 80, top: 170 }}>
        {row(k1, clock, "Gira el reloj", fs(T.turn) + 10, -2)}
        {row(k2, phone, "Deja el móvil", fs(T.phone) + 10, 1.5)}
        {row(kb, book, "Levántate: algo aburrido", fs(T.boring) + 14, -1.5)}
      </div>
      {kt > 0 && <div style={{ position: "absolute", left: 270, right: 270, top: 170, padding: "26px 20px 30px", textAlign: "center", ...card(kt, 2) }}>
        <svg width={300} height={300} viewBox="0 0 300 300" style={{ display: "block", margin: "0 auto" }}>
          <circle cx={150} cy={150} r={128} fill="#ffffff" stroke={INKC} strokeWidth={12} />
          <path d={`M150 150 L150 30 A120 120 0 ${t > 0.5 ? 1 : 0} 1 ${150 + 120 * Math.sin(t * 2 * Math.PI)} ${150 - 120 * Math.cos(t * 2 * Math.PI)} Z`} fill={t < 1 ? "#9cc6f2" : RED} />
          <line x1={150} y1={150} x2={150 + 100 * Math.sin(t * 2 * Math.PI)} y2={150 - 100 * Math.cos(t * 2 * Math.PI)} stroke={INKC} strokeWidth={12} strokeLinecap="round" />
          <circle cx={150} cy={150} r={14} fill={INKC} />
        </svg>
        <div style={{ fontFamily: "Anton", fontSize: 96, color: INKC, lineHeight: 1.1 }}>{Math.round(t * 20)} MIN</div>
      </div>}
    </>
  );
};

const useFonts = () => {
  const [h] = useState(() => delayRender("fuentes"));
  useEffect(() => { Promise.all([document.fonts.load("100px Anton"), document.fonts.load("800 50px Montserrat")]).then(() => continueRender(h)); }, [h]);
};

export const Despertar: React.FC = () => {
  const f = useCurrentFrame();
  useFonts();
  const flashA = f >= fs(T.t307) && f < fs(T.t307) + 6 ? 1 - (f - fs(T.t307)) / 6 : 0;
  // subtítulos más abajo cuando hay tarjeta arriba; siempre por encima del 80 % inferior
  const top = f >= fs(T.clock307) && f < fs(T.calc) ? 1180 : 1260;
  return (
    <AbsoluteFill style={{ background: "#0b1228" }}>
      {!props().noaudio && <Audio src={staticFile("mix_3am.wav")} />}
      {layersAt(f).map((l, i) => <View key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />)}
      {flashA > 0 && <AbsoluteFill style={{ background: "#ff3b2f", opacity: 0.35 * flashA }} />}
      <Zzz f={f} id={2} head={new THREE.Vector3(-0.93, 0.85, -0.7)} a={fs(T.epoca) + 8} b={fs(T.awake)} />
      <Zzz f={f} id={2} head={new THREE.Vector3(-0.93, 0.85, -0.7)} a={fs(T.second) + 6} b={fs(T.pray)} />
      <Zzz f={f} id={5} head={HEAD_LIE} a={fs(T.today) + 10} b={fs(T.wakes)} size={0.7} />
      <Stamp f={f} />
      <TwoSleeps f={f} />
      <Bubble f={f} id={3} p={new THREE.Vector3(-0.55, 1.35, -0.65)} a={fs(T.chat)} b={fs(T.door)} text="BLA BLA" dx={60} />
      <Bubble f={f} id={4} p={new THREE.Vector3(1.68, 1.2, -2.28)} a={fs(T.vecino)} b={fs(T.today)} text="¿QUÉ TAL?" />
      <Bubble f={f} id={4} p={new THREE.Vector3(1.05, 1.2, -1.5)} a={fs(T.vecino) + 30} b={fs(T.today)} text="AQUÍ…" dx={-60} />
      <Deep f={f} />
      <Culprits f={f} />
      <Numbers f={f} />
      <Fix f={f} />
      <Captions f={f} top={top} />
    </AbsoluteFill>
  );
};
