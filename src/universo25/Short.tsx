// "Le dieron el paraíso a unos ratones… y se extinguieron": mundo 3D (caja, laboratorio, salón) con los ratones y el
// monigote del canal, insertos 2D (inserts.tsx), rótulos HTML y subtítulos palabra a palabra.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, interpolate, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import "@fontsource/anton";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "@fontsource/caveat/700.css";
import { World, ShotId, TOTAL, T, fs, camAt, shotAt, setOf, NEST, GUAPO, CAL, SHOTS } from "./world";
import { GridInsert, FightGroomInsert, NewsInsert, FleeInsert, PhoneInsert } from "./inserts";
import CAPS from "./captions.json";
import { InkPass } from "../look/ink";
import { LensBlur } from "../look/lensblur";
import { GradeEffect, GRADES } from "../look/grade";

export const UNIVERSO_FRAMES = TOTAL;
const INKC = "#241726";
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const props = () => getInputProps() as { skip?: string[]; nopost?: boolean; ms?: number; dpr?: number; noaudio?: boolean; nocap?: boolean };
const skip = (k: string) => (props().skip ?? []).includes(k);
const BG: Record<string, string> = { box: "#0b1228", lab: "#141c3a", room: "#0e1430", none: "#0b1228" };
const S = (id: ShotId) => SHOTS.find((s) => s.id === id)!;

const Inner: React.FC<{ id: ShotId }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl, advance } = useThree();
  useEffect(() => { advance(performance.now()); });
  const world = useMemo(() => new World(), []);
  useEffect(() => { gl.shadowMap.enabled = true; scene.background = new THREE.Color(BG[setOf(id)]); }, [gl, scene, id]);
  const fx = useMemo(() => {
    const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.8, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.65 });
    return {
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera, { distNear: 1.0, distFar: 14, widthNear: 5.4, widthFar: 3.4, fadeNear: 30, fadeFar: 60 }),
      lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }), bloom, tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade: new GradeEffect(GRADES.golden, 0.4),
    };
  }, [camera, scene]);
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
      gl={{ antialias: false, stencil: false, preserveDrawingBuffer: true }} camera={{ fov: 40, near: 0.03, far: 80 }}>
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
  if (!line || f >= fs(T.tu) - 1) return null;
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

// ---------------- overlays ----------------
const card = (k: number, rot = -2, bg = "#fff6e3"): React.CSSProperties => ({ background: bg, border: `9px solid ${INKC}`, borderRadius: 34, boxShadow: `0 14px 0 ${INKC}`,
  opacity: k, transform: `translateY(${(1 - k) * -60}px) rotate(${rot}deg) scale(${0.9 + 0.1 * k})` });
const RED = "#d8322a", YEL = "#ffd23f", GREEN = "#3fbf5f";
const popS = (age: number) => interpolate(age, [0, 4, 8], [0, 1.2, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
const projCam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.03, 80);
const toScreen = (id: ShotId, f: number, p: THREE.Vector3) => {
  const c = camAt(id, f);
  projCam.position.copy(c.pos); projCam.fov = c.fov; projCam.up.set(0, 1, 0); projCam.lookAt(c.look); projCam.rotateZ(c.roll); projCam.updateProjectionMatrix(); projCam.updateMatrixWorld();
  const v = p.clone().project(projCam);
  return [(v.x * 0.5 + 0.5) * 1080, (-v.y * 0.5 + 0.5) * 1920];
};
const Stamp: React.FC<{ txt: string; age: number; top: number; size?: number; col?: string; rot?: number }> = ({ txt, age, top, size = 150, col = RED, rot = -8 }) => {
  if (age < 0) return null;
  const s = interpolate(age, [0, 4, 7], [2.4, 0.92, 1], { extrapolateRight: "clamp" });
  return <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center", opacity: Math.min(1, age / 2) }}>
    <div style={{ transform: `rotate(${rot}deg) scale(${s})`, padding: "4px 40px", border: `14px solid ${col}`, outline: `4px solid ${col}`, outlineOffset: -30, borderRadius: 18, background: "rgba(255,246,227,0.92)",
      fontFamily: "Anton", fontSize: size, lineHeight: 1.15, color: col, letterSpacing: 2 }}>{txt}</div>
  </div>;
};
const Counter: React.FC<{ n: number; k: number; top?: number; label?: string; red?: boolean; shake?: number }> = ({ n, k, top = 150, label = "RATONES", red, shake = 0 }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", justifyContent: "center" }}>
    <div style={{ padding: "6px 60px 14px", textAlign: "center", ...card(k, -1.5), marginLeft: shake }}>
      <div style={{ fontFamily: "'IBM Plex Mono'", fontWeight: 600, fontSize: 38, color: "#7a5a64" }}>{label}</div>
      <div style={{ fontFamily: "Anton", fontSize: 180, lineHeight: 1.0, color: red ? RED : INKC }}>{n.toLocaleString("es-ES")}</div>
    </div>
  </div>
);

/** plano 2: EXTINGUIDOS */
const Extinct: React.FC<{ f: number }> = ({ f }) => (shotAt(f).id !== "off" ? null : <>
  {f >= fs(T.extinguieron) && <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 35%, rgba(5,8,20,0.7) 100%)" }} />}
  <Stamp txt="EXTINGUIDOS" age={f - fs(T.extinguieron) - 2} top={520} size={140} />
</>);

/** plano 3: 1968 y rótulo del científico */
const Lab: React.FC<{ f: number }> = ({ f }) => {
  if (shotAt(f).id !== "cal") return null;
  const out: React.ReactNode[] = [];
  const nt = sm((f - fs(T.calhoun) + 2) / 8);
  if (nt > 0) out.push(
    <div key="n" style={{ position: "absolute", left: 70, top: 1020, transform: `translateX(${(1 - nt) * -700}px) rotate(-2deg)` }}>
      <div style={{ background: YEL, border: `8px solid ${INKC}`, borderRadius: 18, boxShadow: `0 10px 0 ${INKC}`, padding: "6px 30px", fontFamily: "Anton", fontSize: 78, color: INKC, lineHeight: 1.1 }}>JOHN B. CALHOUN</div>
      <div style={{ display: "inline-block", marginTop: 10, marginLeft: 20, background: "#fff6e3", border: `6px solid ${INKC}`, borderRadius: 14, padding: "2px 22px", fontFamily: "'IBM Plex Mono'", fontWeight: 600, fontSize: 36, color: INKC }}>científico · EE. UU.</div>
    </div>);
  return <>{out}</>;
};

/** iconos del paraíso con check verde */
const ICONS: [string, keyof typeof T, (c: string) => React.ReactNode][] = [
  ["COMIDA", "comida", () => <g><ellipse cx={40} cy={52} rx={32} ry={14} fill="#b07a3e" stroke={INKC} strokeWidth={5} /><circle cx={30} cy={40} r={9} fill="#c8913e" stroke={INKC} strokeWidth={4} /><circle cx={48} cy={38} r={9} fill="#c8913e" stroke={INKC} strokeWidth={4} /><circle cx={40} cy={28} r={9} fill="#c8913e" stroke={INKC} strokeWidth={4} /></g>],
  ["AGUA", "agua", () => <path d="M40 10 C 58 36 66 46 66 56 A 26 26 0 0 1 14 56 C 14 46 22 36 40 10 Z" fill="#7cc4ff" stroke={INKC} strokeWidth={5} />],
  ["SIN ENFERMEDADES", "enfermedades", () => <g><rect x={10} y={10} width={60} height={60} rx={14} fill="#fff" stroke={INKC} strokeWidth={5} /><path d="M33 22 h14 v11 h11 v14 h-11 v11 h-14 v-11 h-11 v-14 h11 Z" fill={RED} stroke={INKC} strokeWidth={3} /></g>],
  ["SIN DEPREDADORES", "depredadores", () => <g><path d="M14 66 L14 26 L26 38 L54 38 L66 26 L66 66 Z" fill="#5d6378" stroke={INKC} strokeWidth={5} strokeLinejoin="round" /><circle cx={30} cy={50} r={4} fill={YEL} /><circle cx={50} cy={50} r={4} fill={YEL} /><line x1={8} y1={8} x2={72} y2={72} stroke={RED} strokeWidth={9} strokeLinecap="round" /></g>],
];
const Paradise: React.FC<{ f: number }> = ({ f }) => {
  const id = shotAt(f).id; if (id !== "in1" && id !== "in2") return null;
  const k = sm((f - fs(T.paraiso2) + 6) / 8);
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: 140, padding: "18px 34px 22px", ...card(k, -1.5) }}>
      <div style={{ fontFamily: "Anton", fontSize: 68, color: INKC, textAlign: "center", lineHeight: 1.05 }}>«EL PARAÍSO DE LOS RATONES»</div>
      {ICONS.map(([txt, at, ic], i) => {
        const age = f - fs(T[at] as number) + 2; if (age < 0) return null;
        const ck = Math.max(0, age - 6);
        return <div key={i} style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 10, transform: `scale(${popS(age)})`, transformOrigin: "left center" }}>
          <svg width={80} height={80}>{ic("")}</svg>
          <div style={{ fontFamily: "Anton", fontSize: 62, color: INKC, flex: 1 }}>{i < 2 ? <><span style={{ color: "#2f7fe0" }}>∞</span> {txt}</> : txt}</div>
          <svg width={74} height={74} style={{ transform: `scale(${popS(ck)})` }}><circle cx={37} cy={37} r={31} fill={GREEN} stroke={INKC} strokeWidth={6} /><path d="M22 38 L33 49 L53 26" fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>;
      })}
    </div>
  );
};

/** plano 5: contador de los 8 ratones */
const Drop: React.FC<{ f: number }> = ({ f }) => {
  if (shotAt(f).id !== "drop") return null;
  const DROP = [...Array(8)].map((_, i) => fs(20.62 + i * 0.2) + 6);
  const n = DROP.filter((d) => f >= d).length;
  if (n === 0) return null;
  const last = DROP[n - 1];
  return <div style={{ position: "absolute", left: -260, top: 0, width: 1080, transform: `scale(${1 + 0.12 * Math.max(0, 1 - (f - last) / 5)})`, transformOrigin: "30% 15%" }}><Counter n={n} k={1} red={n === 8} /></div>;
};

/** plano 6: corazones sobre el nido */
const Hearts: React.FC<{ f: number; id: ShotId; at: THREE.Vector3; from: number; n?: number; col?: string }> = ({ f, id, at, from, n = 7, col = "#ff5d8f" }) => {
  if (shotAt(f).id !== id || f < from) return null;
  const [x, y] = toScreen(id, f, at);
  return <svg width={1080} height={1920} style={{ position: "absolute" }}>
    {[...Array(n)].map((_, i) => {
      const t = ((f - from + i * 11) % 45) / 45, hx = x + (i - n / 2) * 34 + 30 * Math.sin(t * 6 + i), hy = y - 60 - t * 360, s = 0.6 + 0.6 * Math.sin(t * Math.PI);
      return <path key={i} transform={`translate(${hx} ${hy}) scale(${s})`} d="M0 12 C -28 -10 -18 -34 0 -20 C 18 -34 28 -10 0 12 Z" fill={col} stroke={INKC} strokeWidth={5} opacity={Math.min(1, (1 - t) * 3)} />;
    })}
  </svg>;
};

/** plano 8: 600 → 2.200 y la grieta */
const Crack: React.FC<{ f: number }> = ({ f }) => {
  if (shotAt(f).id !== "crack") return null;
  const n = Math.round(interpolate(f, [fs(29.5), fs(30.95)], [600, 2200], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) / 10) * 10;
  const hit = f - fs(T.rompe);
  const out: React.ReactNode[] = [<Counter key="c" n={n} k={1} red={n >= 2200} shake={hit >= 0 && hit < 8 ? 14 * Math.sin(hit * 2.5) : 0} />];
  if (hit >= 0) {
    const g = Math.min(1, hit / 4), cx = 600, cy = 360;
    const rays = [...Array(9)].map((_, i) => {
      const a0 = i * 0.7 + 0.3, pts: [number, number][] = [[cx, cy]]; let x = cx, y = cy, a = a0;
      for (let j = 0; j < 6; j++) { const l = 120 + ((i * 37 + j * 53) % 140); a += ((i * 13 + j * 7) % 9 - 4) * 0.08; x += Math.cos(a) * l * g; y += Math.sin(a) * l * g; pts.push([x, y]); }
      return pts.map((p) => p.join(",")).join(" ");
    });
    out.push(<AbsoluteFill key="tint" style={{ background: "#3a6ad0", mixBlendMode: "multiply", opacity: 0.35 * sm(hit / 10) }} />);
    out.push(<svg key="k" width={1080} height={1920} style={{ position: "absolute" }}>
      {rays.map((r, i) => <polyline key={i} points={r} fill="none" stroke="#fff" strokeWidth={9} strokeLinejoin="miter" opacity={0.9} />)}
      {rays.map((r, i) => <polyline key={"b" + i} points={r} fill="none" stroke={INKC} strokeWidth={3} strokeLinejoin="miter" />)}
      <circle cx={cx} cy={cy} r={34 * g} fill="none" stroke="#fff" strokeWidth={6} />
    </svg>);
    if (hit < 3) out.push(<AbsoluteFill key="w" style={{ background: "#fff", opacity: 0.6 * (1 - hit / 3) }} />);
  }
  return <>{out}</>;
};

/** plano 12: LOS GUAPOS, destellos, ojitos y corazón tachado */
const Guapos: React.FC<{ f: number }> = ({ f }) => {
  const id = shotAt(f).id; if (id !== "guapo1" && id !== "guapo2") return null;
  const out: React.ReactNode[] = [];
  const [gx, gy] = toScreen(id, f, new THREE.Vector3(GUAPO.x, 0.42, GUAPO.z));
  out.push(<svg key="sp" width={1080} height={1920} style={{ position: "absolute" }}>
    {[...Array(6)].map((_, i) => { const t = ((f + i * 7) % 30) / 30, a = i * 1.05 + f * 0.02, r = 230 + 40 * Math.sin(i * 2), s = 26 * Math.sin(t * Math.PI);
      return <path key={i} transform={`translate(${gx + Math.cos(a) * r} ${gy - 120 + Math.sin(a) * r * 1.2})`} d={`M0 ${-s} Q0 0 ${s} 0 Q0 0 0 ${s} Q0 0 ${-s} 0 Q0 0 0 ${-s}`} fill="#fffbe0" stroke={INKC} strokeWidth={4} />; })}
  </svg>);
  const ta = f - fs(T.guapos) + 2;
  if (ta >= 0) out.push(<div key="t" style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
    <div style={{ transform: `rotate(-4deg) scale(${popS(ta)})`, background: YEL, border: `9px solid ${INKC}`, borderRadius: 22, boxShadow: `0 12px 0 ${INKC}`, padding: "6px 44px", fontFamily: "Anton", fontSize: 110, color: INKC, lineHeight: 1.1 }}>«LOS GUAPOS»</div>
    <div style={{ display: "flex", gap: 20 }}>
      {([["LIMPIOS", T.limpios], ["PERFECTOS", T.perfectos]] as const).map(([w, t]) => { const a = f - fs(t) + 2; return a < 0 ? null :
        <div key={w} style={{ transform: `rotate(${w === "LIMPIOS" ? 3 : -2}deg) scale(${popS(a)})`, background: "#fff6e3", border: `7px solid ${INKC}`, borderRadius: 16, padding: "2px 26px", fontFamily: "Anton", fontSize: 62, color: INKC }}><span style={{ color: GREEN }}>✓</span> {w}</div>; })}
    </div>
  </div>);
  if (id === "guapo2" && f >= fs(44.95)) {
    // la ratona le hace ojitos: corazones hacia él
    const [fx, fy] = toScreen(id, f, new THREE.Vector3(GUAPO.x - 0.75, 0.5, GUAPO.z + 0.1));
    out.push(<svg key="h" width={1080} height={1920} style={{ position: "absolute" }}>
      {[...Array(4)].map((_, i) => { const t = ((f - fs(44.95) + i * 9) % 36) / 36; if (f >= fs(T.aparearse)) return null;
        const hx = fx + (gx - fx) * t, hy = fy - 120 - 120 * Math.sin(t * Math.PI), s = 0.9 + 0.3 * Math.sin(t * Math.PI);
        return <path key={i} transform={`translate(${hx} ${hy}) scale(${s})`} d="M0 12 C -28 -10 -18 -34 0 -20 C 18 -34 28 -10 0 12 Z" fill="#ff5d8f" stroke={INKC} strokeWidth={5} />; })}
    </svg>);
  }
  const xa = f - fs(T.aparearse);
  if (id === "guapo2" && xa >= 0) {
    const s = interpolate(xa, [0, 4, 8], [0.2, 1.15, 1], { extrapolateRight: "clamp" }), sh = xa < 10 ? 10 * Math.sin(xa * 2) : 0;
    out.push(<svg key="x" width={1080} height={1920} style={{ position: "absolute" }}>
      <g transform={`translate(${540 + sh} 700) scale(${s * 5})`}>
        <path d="M0 12 C -28 -10 -18 -34 0 -20 C 18 -34 28 -10 0 12 Z" fill="#ff5d8f" stroke={INKC} strokeWidth={2.4} strokeLinejoin="round" />
        <line x1={-26} y1={-30} x2={26} y2={14} stroke={RED} strokeWidth={5} strokeLinecap="round" />
        <line x1={-26} y1={-30} x2={26} y2={14} stroke="#fff" strokeWidth={1.4} strokeLinecap="round" />
      </g>
    </svg>);
  }
  return <>{out}</>;
};

/** plano 13: calendario hasta el día 600 y gráfica que se desploma */
const Day600: React.FC<{ f: number }> = ({ f }) => {
  if (shotAt(f).id !== "day600") return null;
  const out: React.ReactNode[] = [];
  const a = S("day600").a, gT = fs(49.2);
  if (f < gT + 4) {
    const k = sm((f - a) / 6) * (1 - sm((f - gT) / 4));
    const p = Math.min(1, Math.max(0, (f - a - 2) / (fs(T.seiscientos) - a - 2))), day = Math.max(1, Math.round(600 * Math.pow(p, 1.6)));
    const flip = (f % 3) / 3;
    out.push(<div key="c" style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", justifyContent: "center" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 26, padding: "18px 40px", ...card(k, -2) }}>
        <div style={{ width: 300, borderRadius: 18, border: `7px solid ${INKC}`, overflow: "hidden", transform: day < 600 ? `perspective(600px) rotateX(${flip * 40}deg)` : undefined, transformOrigin: "top" }}>
          <div style={{ background: RED, height: 44 }} />
          <div style={{ fontFamily: "Anton", fontSize: 130, lineHeight: 1.1, textAlign: "center", color: day >= 600 ? RED : INKC, background: "#fff" }}>{day}</div>
        </div>
        <div style={{ fontFamily: "Anton", fontSize: 100, color: INKC, lineHeight: 1 }}>DÍA<br />{day}</div>
      </div>
    </div>);
  }
  if (f >= gT) {
    const k = sm((f - gT) / 6), p = Math.min(1, (f - gT - 3) / (fs(50.5) - gT - 3));
    const pts: [number, number][] = [];
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, x = 60 + 760 * t;
      const pop = t < 0.3 ? 2200 / (1 + Math.exp(-(t - 0.17) * 34)) : t < 0.42 ? 2200 : 2200 * Math.max(0, 1 - Math.pow((t - 0.42) / 0.5, 0.8));
      pts.push([x, 420 - (pop / 2200) * 330]);
    }
    const shown = pts.slice(0, Math.max(2, Math.round(60 * Math.max(0, p)) + 1));
    const last = shown[shown.length - 1];
    out.push(<div key="g" style={{ position: "absolute", left: 60, right: 60, top: 150, padding: "18px 20px", ...card(k, 1.5) }}>
      <div style={{ fontFamily: "Anton", fontSize: 60, color: INKC, marginLeft: 30, lineHeight: 1 }}>POBLACIÓN</div>
      <svg width={900} height={470}>
        <line x1={60} y1={30} x2={60} y2={420} stroke={INKC} strokeWidth={6} /><line x1={60} y1={420} x2={860} y2={420} stroke={INKC} strokeWidth={6} />
        <line x1={60} y1={90} x2={860} y2={90} stroke="#c9c2b4" strokeWidth={3} strokeDasharray="12 10" />
        <text x={70} y={80} fontFamily="Anton" fontSize={38} fill="#7a5a64">2.200</text>
        <polyline points={shown.map((q) => q.join(",")).join(" ")} fill="none" stroke={RED} strokeWidth={12} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={last[0]} cy={last[1]} r={13} fill={RED} stroke={INKC} strokeWidth={5} />
        {p >= 1 && <text x={800} y={400} fontFamily="Anton" fontSize={64} fill={RED} textAnchor="middle">0</text>}
        <text x={460} y={462} fontFamily="'IBM Plex Mono'" fontWeight={600} fontSize={28} fill="#7a5a64" textAnchor="middle">días →</text>
      </svg>
    </div>);
  }
  return <>{out}</>;
};

/** plano 15: ESPACIO 2.200 / 3.840 */
const Space: React.FC<{ f: number }> = ({ f }) => {
  if (shotAt(f).id !== "space") return null;
  const k = sm((f - fs(T.caja14) + 6) / 8); if (k <= 0) return null;
  const fill = 2200 / 3840 * sm((f - fs(T.caja14)) / 14), dbl = f >= fs(T.doble) - 4, pulse = dbl ? 0.5 + 0.5 * Math.sin((f - fs(T.doble)) * 0.4) : 0;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 170, padding: "16px 34px 26px", ...card(k, -1.5) }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <div style={{ fontFamily: "Anton", fontSize: 70, color: INKC }}>ESPACIO</div>
        <div style={{ fontFamily: "Anton", fontSize: 76, color: INKC }}>2.200 <span style={{ color: "#7a5a64" }}>/ 3.840</span></div>
      </div>
      <div style={{ position: "relative", height: 86, borderRadius: 22, border: `8px solid ${INKC}`, overflow: "hidden", background: `repeating-linear-gradient(45deg, #fff, #fff 16px, rgba(63,191,95,${0.25 + 0.4 * pulse}) 16px, rgba(63,191,95,${0.25 + 0.4 * pulse}) 32px)` }}>
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: `${fill * 100}%`, background: YEL, borderRight: `8px solid ${INKC}` }} />
        {dbl && <div style={{ position: "absolute", left: "58%", right: 0, top: 0, bottom: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Anton", fontSize: 50, color: "#1f7a3a" }}>¡SOBRA SITIO!</div>}
      </div>
    </div>
  );
};

/** texto final */
const Final: React.FC<{ f: number }> = ({ f }) => {
  const W: [string, number, boolean][] = [["TÚ", 66.62, false], ["NO", 66.76, false], ["ERES", 66.88, false], ["UN", 67.08, false], ["RATÓN", 67.2, true]];
  if (f < fs(66.62) - 1) return null;
  return <div style={{ position: "absolute", left: 40, right: 40, top: 1330, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0 30px" }}>
    {W.map(([w, t, hot], i) => { const a = f - fs(t); if (a < 0) return null; return <span key={i} style={{ fontFamily: "Anton", fontSize: hot ? 200 : 150, lineHeight: 1.05, color: hot ? YEL : "#fff", textShadow: outline, transform: `scale(${popS(a)}) rotate(${hot ? -3 : 0}deg)`, display: "inline-block" }}>{w}</span>; })}
  </div>;
};

const useFonts = () => {
  const [h] = useState(() => delayRender("fuentes"));
  const [ok, setOk] = useState(false);
  useEffect(() => {
    Promise.all(["100px Anton", "500 30px 'IBM Plex Mono'", "600 30px 'IBM Plex Mono'", "700 50px Caveat"].map((s) => document.fonts.load(s))).then(() => { setOk(true); continueRender(h); });
  }, [h]);
  return ok;
};

export const Universo25: React.FC = () => {
  const f = useCurrentFrame();
  const ok = useFonts();
  const s = shotAt(f);
  const set = setOf(s.id);
  const cut = (at: number, d = 4) => (f >= at && f < at + d ? 1 - (f - at) / d : 0);
  const flash = Math.max(...["cal", "in1", "drop", "grid", "crack", "split1", "guapo1", "day600", "news", "split2", "sofa"].map((k) => cut(S(k as ShotId).a)));
  const sp = S("space").a;
  return (
    <AbsoluteFill style={{ background: "#0b1228" }}>
      {!props().noaudio && <Audio src={staticFile("mix_universo25.wav")} />}
      {ok && set !== "none" && <View id={s.id} />}
      {ok && s.id === "grid" && <GridInsert f={f} a={s.a} fs={fs} />}
      {ok && s.id === "split1" && <FightGroomInsert f={f} fs={fs} />}
      {ok && (s.id === "news" || (s.id === "space" && f < sp + 16)) && <NewsInsert f={f} a={S("news").a} tearAt={sp} fs={fs} />}
      {ok && s.id === "split2" && <FleeInsert f={f} T={T} fs={fs} />}
      {ok && s.id === "sofa" && f >= fs(65.7) && <PhoneInsert f={f} a={fs(65.7)} T={T} fs={fs} />}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: 0.45 * flash }} />}
      <Extinct f={f} />
      <Lab f={f} />
      <Paradise f={f} />
      <Drop f={f} />
      <Hearts f={f} id="happy" at={new THREE.Vector3(NEST.x, 0.35, NEST.z + 0.2)} from={fs(T.principio)} />
      <Crack f={f} />
      <Guapos f={f} />
      <Day600 f={f} />
      <Space f={f} />
      <Final f={f} />
      {!props().nocap && <Captions f={f} top={1270} />}
    </AbsoluteFill>
  );
};
