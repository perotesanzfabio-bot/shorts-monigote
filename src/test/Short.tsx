// Prueba "2 cervezas": mundo 3D con el look del zip + subtítulos palabra a palabra + medidores dibujados.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, getInputProps, interpolate, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import "@fontsource/anton";
import "@fontsource/montserrat/800.css";
import { World, layersAt, ShotId, TOTAL, T, fs, camAt, HEAD_BED } from "./world";
import CAPS from "./captions.json";
import { Audio, staticFile } from "remotion";
import { InkPass } from "../look/ink";
import { LensBlur } from "../look/lensblur";
import { GradeEffect, GRADES } from "../look/grade";

export const TEST_FRAMES = TOTAL;
const INKC = "#241726";
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };

const fwd = new THREE.Vector3();
const skip = (k: string) => ((getInputProps() as { skip?: string[] }).skip ?? []).includes(k);
const Inner: React.FC<{ id: ShotId }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl, advance } = useThree();
  useEffect(() => { advance(performance.now()); });
  const world = useMemo(() => new World(), []);
  useEffect(() => { gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; scene.background = new THREE.Color(id === 4 || id === 6 || id === 7 ? "#0e1428" : "#2a1812"); }, [gl, scene, id]);
  const fx = useMemo(() => {
    const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.6, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
    const grade = new GradeEffect(GRADES.golden, 0.7);
    return {
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera, { distNear: 1.5, distFar: 10, widthNear: 5.4, widthFar: 3.6, fadeNear: 30, fadeFar: 60 }),
      lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }), bloom, tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade,
    };
  }, [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const cam = camera as THREE.PerspectiveCamera;
  const c = world.update(id, f, cam);
  cam.getWorldDirection(fwd);
  fx.lens.focus = c.focus; fx.lens.cInf = c.cInf;
  return (
    <>
      <primitive object={world.root} dispose={null} />
      {(getInputProps() as { nopost?: boolean }).nopost ? null : <EffectComposer multisampling={(getInputProps() as { ms?: number }).ms ?? 2}>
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

const dpr = () => (getInputProps() as { dpr?: number }).dpr;
const View: React.FC<{ id: ShotId; alpha: number }> = ({ id, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas width={1080} height={1920} {...(dpr() ? { dpr: dpr() } : {})} shadows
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
        return <span key={i} style={{ fontFamily: "Anton", fontSize: 112, lineHeight: 1.05, color: w.hot ? "#ffd23f" : "#ffffff", transform: `scale(${pop})`, display: "inline-block", textShadow: outline }}>{w.w}</span>;
      })}
    </div>
  );
};

// ---------------- tarjetas dibujadas (tinta morada, papel crema) ----------------
const card = (k: number, rot = -2): React.CSSProperties => ({ background: "#fff6e3", border: `9px solid ${INKC}`, borderRadius: 34, boxShadow: `0 14px 0 ${INKC}`,
  opacity: k, transform: `translateY(${(1 - k) * -60}px) rotate(${rot}deg) scale(${0.9 + 0.1 * k})` });
const Bar: React.FC<{ value: number; color: string; h?: number }> = ({ value, color, h = 64 }) => (
  <div style={{ height: h, borderRadius: h / 2, border: `8px solid ${INKC}`, background: "#e9dcc3", overflow: "hidden" }}>
    <div style={{ width: `${value}%`, height: "100%", background: color, borderRight: value < 99 ? `8px solid ${INKC}` : "none" }} />
  </div>
);
const Meter: React.FC<{ label: string; value: number; color: string; note: string; k: number }> = ({ label, value, color, note, k }) => k <= 0 ? null : (
  <div style={{ position: "absolute", left: 130, right: 130, top: 150, padding: "26px 34px 30px", ...card(k) }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
      <span style={{ fontFamily: "Montserrat", fontWeight: 800, fontSize: 52, color: INKC, letterSpacing: 1 }}>{label}</span>
      <span style={{ fontFamily: "Anton", fontSize: 54, color }}>{Math.round(value)}%</span>
    </div>
    <div style={{ marginTop: 18 }}><Bar value={value} color={color} /></div>
    <div style={{ marginTop: 14, fontFamily: "Montserrat", fontWeight: 800, fontSize: 36, color: "#7a5a64" }}>{note}</div>
  </div>
);
const RED = "#e0533d", GREEN = "#3fae6a";
const win = (f: number, a: number, b: number, d = 8) => Math.min(sm((f - a) / d), 1 - sm((f - b + d) / d));

/** proyección de un punto del mundo a la pantalla 1080x1920 para un plano dado */
const projCam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.05, 60);
const toScreen = (id: ShotId, f: number, p: THREE.Vector3) => {
  const c = camAt(id, f);
  projCam.position.copy(c.pos); projCam.fov = c.fov; projCam.up.set(0, 1, 0); projCam.lookAt(c.look); projCam.rotateZ(c.roll); projCam.updateProjectionMatrix(); projCam.updateMatrixWorld();
  const v = p.clone().project(projCam);
  return [(v.x * 0.5 + 0.5) * 1080, (-v.y * 0.5 + 0.5) * 1920];
};

/** Zzz que suben de la cabeza mientras duerme; en "pero duermes peor" se rompen */
const Zzz: React.FC<{ f: number }> = ({ f }) => {
  const a = fs(T.sleep), crack = fs(T.crack);
  if (f < a || f > crack + 18) return null;
  const [hx, hy] = toScreen(4, f, HEAD_BED);
  const zs = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
    const born = a + i * 20, age = f - born;
    if (age < 0) return null;
    const life = Math.min(age, crack - born);
    const broken = f >= crack ? (f - crack) : 0;
    if (life > 60 && broken === 0) return null;
    const x = hx + 40 + life * 2.2 + Math.sin(life / 8) * 14, y = hy - 90 - life * 4 + broken * broken * 1.6;
    const op = broken ? Math.max(0, 1 - broken / 18) : Math.min(1, age / 6) * (1 - sm((life - 45) / 15));
    return <span key={i} style={{ position: "absolute", left: x, top: y, fontFamily: "Anton", fontSize: 70 + (i % 3) * 18, color: "#e8f0ff", opacity: op, textShadow: outline,
      transform: `rotate(${broken ? broken * (i % 2 ? 9 : -9) : -10}deg)` }}>Z</span>;
  });
  const burst = f >= crack && f < crack + 12;
  return (
    <AbsoluteFill>
      {zs}
      {burst && <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {[...Array(10)].map((_, j) => { const an = j * Math.PI / 5, r0 = 110 + (f - crack) * 8, r1 = r0 + 70;
          return <line key={j} x1={hx + Math.cos(an) * r0} y1={hy - 40 + Math.sin(an) * r0} x2={hx + Math.cos(an) * r1} y2={hy - 40 + Math.sin(an) * r1} stroke="#fff3b0" strokeWidth={14} strokeLinecap="round" />; })}
      </svg>}
    </AbsoluteFill>
  );
};

/** diagrama: mientras duermes se fabrica la testosterona */
const Diagram: React.FC<{ f: number }> = ({ f }) => {
  const k = win(f, fs(T.diagram), fs(T.calendar), 9);
  if (k <= 0) return null;
  const fill = interpolate(f, [fs(25.4), fs(27.6)], [18, 92], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const zb = Math.sin(f / 6) * 8;
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: 230, padding: "40px 40px 46px", ...card(k, 1.5) }}>
      <div style={{ fontFamily: "Montserrat", fontWeight: 800, fontSize: 50, color: INKC, textAlign: "center" }}>MIENTRAS DUERMES…</div>
      <svg width={800} height={330} viewBox="0 0 800 330" style={{ display: "block", margin: "16px auto 0" }}>
        <circle cx={150} cy={165} r={110} fill="#1d2b5e" stroke={INKC} strokeWidth={10} />
        <path d="M150 85 a80 80 0 1 0 60 135 a65 65 0 1 1 -60 -135z" fill="#fff1b8" stroke={INKC} strokeWidth={8} />
        <text x={215} y={95 + zb} fontFamily="Anton" fontSize={56} fill="#e8f0ff" stroke={INKC} strokeWidth={3}>Z</text>
        <path d={`M300 165 L${300 + 180 * sm((f - fs(24.9)) / 12)} 165`} stroke={INKC} strokeWidth={16} strokeLinecap="round" />
        {f > fs(25.2) && <path d="M470 130 L520 165 L470 200" fill="none" stroke={INKC} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />}
        <rect x={560} y={40} width={150} height={250} rx={40} fill="#e9dcc3" stroke={INKC} strokeWidth={10} />
        <rect x={575} y={55 + 220 * (1 - fill / 100)} width={120} height={220 * fill / 100} rx={26} fill={GREEN} />
        <text x={635} y={320} textAnchor="middle" fontFamily="Montserrat" fontWeight={800} fontSize={30} fill={INKC}>T</text>
      </svg>
      <div style={{ fontFamily: "Montserrat", fontWeight: 800, fontSize: 40, color: "#7a5a64", textAlign: "center", marginTop: 6 }}>se fabrica casi toda tu testosterona</div>
    </div>
  );
};

/** calendario: una semana durmiendo mal */
const Calendar: React.FC<{ f: number }> = ({ f }) => {
  const k = win(f, fs(T.calendar), fs(T.bar2), 9);
  if (k <= 0) return null;
  const days = ["L", "M", "X", "J", "V", "S", "D"];
  const v = interpolate(f, [fs(30.6), fs(32.0)], [100, 86], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: 230, padding: "40px 40px 46px", ...card(k, -1.5) }}>
      <div style={{ fontFamily: "Montserrat", fontWeight: 800, fontSize: 50, color: INKC, textAlign: "center" }}>1 SEMANA DURMIENDO MAL</div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 30 }}>
        {days.map((d, i) => {
          const at = fs(29.0) + i * 6, x = sm((f - at) / 5);
          return (
            <div key={d} style={{ width: 108, height: 120, border: `8px solid ${INKC}`, borderRadius: 18, background: "#ffffff", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ fontFamily: "Anton", fontSize: 58, color: INKC }}>{d}</span>
              {x > 0 && <svg width={108} height={120} style={{ position: "absolute", left: -8, top: -8 }}>
                <path d={`M14 16 L${14 + 80 * Math.min(1, x * 2)} ${16 + 88 * Math.min(1, x * 2)}`} stroke={RED} strokeWidth={13} strokeLinecap="round" />
                {x > 0.5 && <path d={`M94 16 L${94 - 80 * (x - 0.5) * 2} ${16 + 88 * (x - 0.5) * 2}`} stroke={RED} strokeWidth={13} strokeLinecap="round" />}
              </svg>}
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 34 }}>
        <span style={{ fontFamily: "Montserrat", fontWeight: 800, fontSize: 46, color: INKC }}>TESTOSTERONA</span>
        <span style={{ fontFamily: "Anton", fontSize: 54, color: v < 99 ? RED : GREEN }}>{Math.round(v)}%</span>
      </div>
      <div style={{ marginTop: 14 }}><Bar value={v} color={v < 99 ? RED : GREEN} /></div>
    </div>
  );
};

/** la solución: dos reglas que se marcan con check verde */
const Fix: React.FC<{ f: number }> = ({ f }) => {
  const k1 = sm((f - fs(T.threeH)) / 8), k2 = sm((f - fs(37.95)) / 8);
  if (k1 <= 0) return null;
  const row = (k: number, icon: React.ReactNode, text: string, checkAt: number) => (
    <div style={{ display: "flex", alignItems: "center", gap: 26, padding: "22px 30px", marginBottom: 26, ...card(k, k === k1 ? -2 : 1.5) }}>
      <div style={{ width: 96, height: 96, flex: "none" }}>{icon}</div>
      <span style={{ fontFamily: "Montserrat", fontWeight: 800, fontSize: 46, color: INKC, flex: 1, lineHeight: 1.15 }}>{text}</span>
      <svg width={96} height={96} style={{ flex: "none", transform: `scale(${interpolate(f - checkAt, [0, 4, 8], [0, 1.25, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })})` }}>
        <circle cx={48} cy={48} r={42} fill={GREEN} stroke={INKC} strokeWidth={8} />
        <path d="M27 50 L42 64 L70 34" fill="none" stroke="#fff" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
  const clock = <svg width={96} height={96}><circle cx={48} cy={48} r={40} fill="#fff" stroke={INKC} strokeWidth={8} /><path d="M48 24 L48 48 L66 58" stroke={INKC} strokeWidth={8} fill="none" strokeLinecap="round" /></svg>;
  const glass = <svg width={96} height={96}><path d="M24 14 L72 14 L66 86 L30 86 Z" fill="#d8f1fb" stroke={INKC} strokeWidth={8} strokeLinejoin="round" /><path d="M29 44 L67 44 L64 80 L32 80 Z" fill="#7cc8ec" /></svg>;
  return (
    <div style={{ position: "absolute", left: 80, right: 80, top: 150 }}>
      {row(k1, clock, "Última cerveza: 3 h antes de dormir", fs(36.6))}
      {k2 > 0 && row(k2, glass, "Un vaso de agua entre una y otra", fs(T.check))}
    </div>
  );
};

const useFonts = () => {
  const [h] = useState(() => delayRender("fuentes"));
  useEffect(() => { Promise.all([document.fonts.load("100px Anton"), document.fonts.load("800 50px Montserrat")]).then(() => continueRender(h)); }, [h]);
};

export const CervezasTest: React.FC = () => {
  const f = useCurrentFrame();
  useFonts();
  const tVal = f < fs(T.tUp[0]) ? interpolate(f, [fs(T.tDown[0]), fs(T.tDown[1])], [100, 85], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : interpolate(f, [fs(T.tUp[0]), fs(T.tUp[1])], [85, 99], { extrapolateRight: "clamp" });
  const sVal = interpolate(f, [fs(T.sDown[0]), fs(T.sDown[1])], [100, 55], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const big = f >= fs(T.diagram) && f < fs(T.bar2);
  const dim = big ? win(f, fs(T.diagram), fs(T.bar2), 9) * 0.35 : 0;
  const noAudio = (getInputProps() as { noaudio?: boolean }).noaudio;
  return (
    <AbsoluteFill style={{ background: "#120c10" }}>
      {!noAudio && <Audio src={staticFile("mix.wav")} />}
      {layersAt(f).map((l, i) => <View key={i ? "over" : "base"} id={l.id} alpha={l.alpha} />)}
      {dim > 0 && <AbsoluteFill style={{ background: "#0a0d1e", opacity: dim }} />}
      <Zzz f={f} />
      <Meter label="TESTOSTERONA" value={tVal} color={tVal < 97 ? RED : GREEN} note={f < fs(T.tUp[0]) ? "baja unas horas tras beber" : "…y se recupera"} k={win(f, fs(6.7), fs(T.bed))} />
      <Meter label="SUEÑO PROFUNDO" value={sVal} color={sVal < 90 ? RED : GREEN} note="menos sueño profundo y REM" k={win(f, fs(19.35), fs(T.diagram))} />
      <Diagram f={f} />
      <Calendar f={f} />
      <Fix f={f} />
      <Captions f={f} top={big || f >= fs(T.threeH) ? 1300 : f >= fs(T.clock) && f < fs(T.diagram) ? 1380 : 1230} />
    </AbsoluteFill>
  );
};
