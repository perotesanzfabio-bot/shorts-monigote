// "El experimento más famoso de la psicología… estaba amañado": mundo 3D con el monigote del canal,
// overlays HTML (rótulos, calendario, bocadillos, flashback en blanco y negro) y subtítulos palabra a palabra.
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
import { World, ShotId, TOTAL, T, fs, camAt, shotAt, setOf, isBW, dayAt, DAYS, HERO_STUDY, HEAD_COAT, HEAD_CELL } from "./world";
import CAPS from "./captions.json";
import { InkPass } from "../look/ink";
import { LensBlur } from "../look/lensblur";
import { GradeEffect, GRADES } from "../look/grade";

export const STANFORD_FRAMES = TOTAL;
const INKC = "#241726";
const sm = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const props = () => getInputProps() as { skip?: string[]; nopost?: boolean; ms?: number; dpr?: number; noaudio?: boolean; nocap?: boolean };
const skip = (k: string) => (props().skip ?? []).includes(k);
const BG: Record<string, string> = { desk: "#0b1228", hall: "#0e1430", cell: "#0e1430", study: "#141c3a" };

const Inner: React.FC<{ id: ShotId }> = ({ id }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl, advance } = useThree();
  useEffect(() => { advance(performance.now()); });
  const world = useMemo(() => new World(), []);
  useEffect(() => { gl.shadowMap.enabled = true; scene.background = new THREE.Color(BG[setOf(id)]); }, [gl, scene, id]);
  const fx = useMemo(() => {
    const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.7, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
    return {
      ink: new InkPass(scene, camera as THREE.PerspectiveCamera, { distNear: 1.0, distFar: 10, widthNear: 5.4, widthFar: 3.6, fadeNear: 30, fadeFar: 60 }),
      lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }), bloom, tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade: new GradeEffect(GRADES.golden, setOf(id) === "desk" ? 0.55 : 0.4),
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

const View: React.FC<{ id: ShotId; bw: boolean }> = ({ id, bw }) => (
  <AbsoluteFill style={bw ? { filter: "grayscale(1) contrast(1.25) brightness(1.05) sepia(0.12)" } : undefined}>
    <ThreeCanvas width={1080} height={1920} {...(props().dpr ? { dpr: props().dpr } : {})} shadows
      gl={{ antialias: false, stencil: false, preserveDrawingBuffer: true }} camera={{ fov: 40, near: 0.03, far: 60 }}>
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

// ---------------- overlays ----------------
const card = (k: number, rot = -2, bg = "#fff6e3"): React.CSSProperties => ({ background: bg, border: `9px solid ${INKC}`, borderRadius: 34, boxShadow: `0 14px 0 ${INKC}`,
  opacity: k, transform: `translateY(${(1 - k) * -60}px) rotate(${rot}deg) scale(${0.9 + 0.1 * k})` });
const RED = "#d8322a", YEL = "#ffd23f", NAVY = "#14204a";
const win = (f: number, a: number, b: number, d = 8) => Math.min(sm((f - a) / d), 1 - sm((f - b + d) / d));
const popS = (age: number) => interpolate(age, [0, 4, 8], [0, 1.2, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

const projCam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.03, 60);
const toScreen = (id: ShotId, f: number, p: THREE.Vector3) => {
  const c = camAt(id, f);
  projCam.position.copy(c.pos); projCam.fov = c.fov; projCam.up.set(0, 1, 0); projCam.lookAt(c.look); projCam.rotateZ(c.roll); projCam.updateProjectionMatrix(); projCam.updateMatrixWorld();
  const v = p.clone().project(projCam);
  return [(v.x * 0.5 + 0.5) * 1080, (-v.y * 0.5 + 0.5) * 1920];
};

/** etiquetas PRESOS / GUARDIAS */
const Teams: React.FC<{ f: number }> = ({ f }) => {
  if (shotAt(f).id !== 2) return null;
  const tag = (at: number, txt: string, x: number, col: string, rot: number) => {
    const age = f - fs(at) - 4; if (age < 0) return null;
    return <div style={{ position: "absolute", left: x - 230, width: 460, top: 600, textAlign: "center", transform: `rotate(${rot}deg) scale(${popS(age)})` }}>
      <span style={{ display: "inline-block", padding: "8px 30px", borderRadius: 24, background: col, border: `8px solid ${INKC}`, boxShadow: `0 10px 0 ${INKC}`, fontFamily: "Anton", fontSize: 76, color: INKC }}>{txt}</span>
    </div>;
  };
  return <AbsoluteFill>{tag(T.presos, "PRESOS", 290, "#fff6e3", -4)}{tag(T.guardias, "GUARDIAS", 790, YEL, 4)}</AbsoluteFill>;
};

/** calendario: día 1 → 6 de 14 previstos */
const Calendar: React.FC<{ f: number }> = ({ f }) => {
  if (shotAt(f).id !== 3) return null;
  const k = sm((f - fs(T.days)) / 8), d = Math.max(1, dayAt(f)), last = fs(DAYS[Math.max(0, dayAt(f) - 1)]);
  const flip = sm((f - last) / 5), stop = f >= fs(T.paran) + 6;
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: 150, padding: "18px 30px 26px", ...card(k, -1.5) }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 26 }}>
        <div style={{ width: 230, borderRadius: 18, border: `7px solid ${INKC}`, overflow: "hidden", transform: `perspective(600px) rotateX(${(1 - flip) * 70}deg)`, transformOrigin: "top" }}>
          <div style={{ background: RED, height: 44 }} />
          <div style={{ fontFamily: "Anton", fontSize: 120, lineHeight: 1.1, textAlign: "center", color: INKC, background: "#fff" }}>{d}</div>
        </div>
        <div>
          <div style={{ fontFamily: "Anton", fontSize: 92, color: INKC, lineHeight: 1 }}>DÍA {d}</div>
          <div style={{ fontFamily: "'IBM Plex Mono'", fontWeight: 600, fontSize: 32, color: "#7a5a64" }}>de 14 previstos</div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, justifyContent: "center", marginTop: 18 }}>
        {[...Array(14)].map((_, i) => {
          const done = i < d, cut = stop && i >= 6;
          return <div key={i} style={{ width: 52, height: 52, borderRadius: 10, border: `5px solid ${INKC}`, background: done ? (i >= 4 ? RED : YEL) : cut ? "#c9c2b4" : "#fff", position: "relative" }}>
            {cut && <div style={{ position: "absolute", left: -4, right: -4, top: 18, height: 7, background: INKC, transform: "rotate(-40deg)" }} />}
          </div>;
        })}
      </div>
    </div>
  );
};

/** contador de años sobre el libro */
const Years: React.FC<{ f: number }> = ({ f }) => {
  const k = win(f, fs(T.durante), fs(T.ponle) + 4, 6);
  if (k <= 0 || shotAt(f).id !== 4) return null;
  const y = Math.round(interpolate(f, [fs(T.cincuenta) - 6, fs(T.leccion) + 6], [1971, 2018], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 190, display: "flex", justifyContent: "center", opacity: k }}>
      <div style={{ padding: "10px 40px 18px", ...card(k, 2) }}>
        <div style={{ fontFamily: "'IBM Plex Mono'", fontWeight: 600, fontSize: 34, color: "#7a5a64", textAlign: "center" }}>se enseñó en clase durante</div>
        <div style={{ fontFamily: "Anton", fontSize: 150, lineHeight: 1.05, color: INKC, textAlign: "center" }}>1971 → <span style={{ color: RED }}>{y}</span></div>
      </div>
    </div>
  );
};

/** nube al ponerse el uniforme */
const Puff: React.FC<{ f: number }> = ({ f }) => {
  const age = f - fs(T.uniforme);
  if (age < 0 || age > 14 || shotAt(f).id !== 4) return null;
  const [x, y] = toScreen(4, f, new THREE.Vector3(HERO_STUDY.x, 0.85, HERO_STUDY.z));
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      {[...Array(9)].map((_, j) => { const a = j * Math.PI * 2 / 9, r = 170 + age * 16; return <circle key={j} cx={x + Math.cos(a) * r} cy={y + Math.sin(a) * r * 1.5} r={60 * (1 - age / 14) + 4} fill="#fff6e3" stroke={INKC} strokeWidth={6} opacity={1 - age / 14} />; })}
    </svg>
  );
};

/** reproductor de la cinta */
const Tape: React.FC<{ f: number }> = ({ f }) => {
  if (shotAt(f).id !== 5) return null;
  const k = sm((f - fs(T.tapes) - 4) / 8);
  return (
    <div style={{ position: "absolute", left: 120, right: 120, top: 190, display: "flex", alignItems: "center", gap: 24, padding: "18px 30px", ...card(k, -2) }}>
      <svg width={80} height={80}><circle cx={40} cy={40} r={34} fill={RED} stroke={INKC} strokeWidth={6} /><path d="M32 24 L58 40 L32 56 Z" fill="#fff" /></svg>
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: "Anton", fontSize: 58, color: INKC, lineHeight: 1 }}>LAS GRABACIONES</div>
        <div style={{ display: "flex", gap: 6, alignItems: "center", height: 60 }}>
          {[...Array(26)].map((_, i) => <div key={i} style={{ width: 12, borderRadius: 6, background: NAVY, height: 10 + 44 * Math.abs(Math.sin(f * 0.37 + i * 1.3) * Math.sin(f * 0.11 + i * 0.7)) }} />)}
        </div>
      </div>
    </div>
  );
};

/** película vieja: grano, viñeta y rótulo */
const Film: React.FC<{ f: number; label: string }> = ({ f, label }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 45%, rgba(0,0,0,0.65) 100%)" }} />
    <svg width={1080} height={1920} style={{ position: "absolute", opacity: 0.22, mixBlendMode: "overlay" }}>
      <filter id={`gr${f % 4}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={f % 17} /></filter>
      <rect width={1080} height={1920} filter={`url(#gr${f % 4})`} />
    </svg>
    {[...Array(3)].map((_, i) => { const x = ((f * 37 + i * 311) % 1080); return <div key={i} style={{ position: "absolute", left: x, top: 0, bottom: 0, width: 2, background: "rgba(255,255,255,0.18)" }} />; })}
    <div style={{ position: "absolute", left: 60, top: 130, display: "flex", alignItems: "center", gap: 16, fontFamily: "'IBM Plex Mono'", fontWeight: 600, fontSize: 40, color: "#fff", textShadow: "0 3px 0 #000" }}>
      <div style={{ width: 28, height: 28, borderRadius: 14, background: f % 30 < 18 ? RED : "transparent" }} />{label}
    </div>
  </AbsoluteFill>
);

/** bocadillo */
const Bubble: React.FC<{ x: number; y: number; k: number; children: React.ReactNode; whisper?: boolean; shout?: boolean; tail: number; rot?: number }> = ({ x, y, k, children, whisper, shout, tail, rot = 0 }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -100%) rotate(${rot}deg) scale(${k})`, transformOrigin: "50% 100%" }}>
    <div style={{ position: "relative", padding: shout ? "26px 40px" : "20px 36px", background: shout ? YEL : "#fff", border: `8px ${whisper ? "dashed" : "solid"} ${INKC}`, borderRadius: shout ? 18 : 60,
      boxShadow: `0 10px 0 ${INKC}`, fontFamily: whisper ? "Caveat" : "Anton", fontWeight: whisper ? 700 : 400, fontSize: whisper ? 92 : 84, color: INKC, whiteSpace: "nowrap", lineHeight: 1.05 }}>
      {children}
      <svg width={80} height={70} style={{ position: "absolute", left: `calc(50% + ${tail}px)`, bottom: -62 }}><path d="M8 0 L40 62 L58 0" fill={shout ? YEL : "#fff"} stroke={INKC} strokeWidth={8} strokeDasharray={whisper ? "14 10" : undefined} /><rect x={10} y={-8} width={44} height={14} fill={shout ? YEL : "#fff"} /></svg>
    </div>
  </div>
);

const Whisper: React.FC<{ f: number }> = ({ f }) => {
  if (shotAt(f).id !== 6) return null;
  const age = f - fs(T.guardias3) - 4; if (age < 0) return null;
  const [x, y] = toScreen(6, f, HEAD_COAT);
  return <Bubble x={Math.min(760, Math.max(320, x + 60))} y={y - 330} k={popS(age)} whisper tail={-30} rot={-3}>psst… ¡sé duro!</Bubble>;
};

const Scream: React.FC<{ f: number }> = ({ f }) => {
  if (shotAt(f).id !== 7) return null;
  const k = win(f, fs(T.arde) - 3, fs(T.fingio), 4);
  const out: React.ReactNode[] = [];
  if (k > 0) {
    const [x, y] = toScreen(7, f, HEAD_CELL), j = 6 * Math.sin(f * 2.1);
    out.push(<Bubble key="b" x={540 + j} y={y - 190} k={k * (1 + 0.04 * Math.sin(f * 1.7))} shout tail={x - 560} rot={-4}>¡ME ARDE POR DENTRO!</Bubble>);
  }
  const age = f - fs(T.fingio) - 10;
  if (age >= 0 && age < 26) {
    // destello del guiño
    const [x, y] = toScreen(7, f, new THREE.Vector3(HEAD_CELL.x + 0.06, HEAD_CELL.y + 0.02, HEAD_CELL.z));
    const s = interpolate(age, [0, 5, 12, 26], [0, 1.3, 1, 0], { extrapolateRight: "clamp" });
    out.push(<svg key="s" width={1080} height={1920} style={{ position: "absolute" }}><g transform={`translate(${x + 110} ${y - 60}) scale(${s}) rotate(${age * 4})`}><path d="M0 -70 L16 -16 L70 0 L16 16 L0 70 L-16 16 L-70 0 L-16 -16 Z" fill={YEL} stroke={INKC} strokeWidth={7} strokeLinejoin="round" /></g></svg>);
  }
  return <>{out}</>;
};

/** «LA CIENCIA LO DEMUESTRA» y ¿CÓMO? */
const Ending: React.FC<{ f: number }> = ({ f }) => {
  if (shotAt(f).id !== 8) return null;
  const out: React.ReactNode[] = [];
  const pa = f - fs(T.notan) - 6;
  if (pa >= 0 && pa < 24) out.push(<div key="p" style={{ position: "absolute", left: 600, top: 520 - pa * 3, fontFamily: "Anton", fontSize: 110, color: "#fff", textShadow: outline, opacity: 1 - pa / 24, transform: `rotate(8deg) scale(${popS(pa)})` }}>PFFF…</div>);
  const k = sm((f - fs(T.ciencia) + 4) / 8);
  if (k > 0) out.push(
    <div key="c" style={{ position: "absolute", left: 80, right: 80, top: 170, padding: "20px 30px", textAlign: "center", ...card(k, -2) }}>
      <div style={{ fontFamily: "Anton", fontSize: 78, color: INKC, lineHeight: 1.05 }}>«LA CIENCIA LO<br />DEMUESTRA»<span style={{ color: RED }}>*</span></div>
      {f >= fs(T.pregunta) && <div style={{ fontFamily: "'IBM Plex Mono'", fontWeight: 600, fontSize: 32, color: "#7a5a64", marginTop: 6 }}>* ¿con cuántas personas? ¿se ha repetido?</div>}
    </div>);
  const age = f - fs(T.como);
  if (age >= 0) out.push(<div key="q" style={{ position: "absolute", left: 0, right: 0, top: 470, textAlign: "center", fontFamily: "Anton", fontSize: 230, color: YEL, textShadow: outline, transform: `rotate(-6deg) scale(${interpolate(age, [0, 4, 8], [0.3, 1.18, 1], { extrapolateRight: "clamp" })})` }}>¿CÓMO?</div>);
  return <>{out}</>;
};

const useFonts = () => {
  const [h] = useState(() => delayRender("fuentes"));
  const [ok, setOk] = useState(false);
  useEffect(() => {
    Promise.all(["100px Anton", "800 50px Montserrat", "500 30px 'IBM Plex Mono'", "600 30px 'IBM Plex Mono'", "700 50px Caveat"].map((s) => document.fonts.load(s))).then(() => { setOk(true); continueRender(h); });
  }, [h]);
  return ok;
};

export const Stanford: React.FC = () => {
  const f = useCurrentFrame();
  const ok = useFonts();
  const s = shotAt(f);
  const bw = isBW(s.id, f);
  const cut = (at: number, d = 4) => (f >= fs(at) && f < fs(at) + d ? 1 - (f - fs(at)) / d : 0);
  const flash = Math.max(cut(T.basement), cut(T.lesson), cut(T.flash), cut(T.close), cut(T.fingio, 6));
  return (
    <AbsoluteFill style={{ background: "#0b1228" }}>
      {!props().noaudio && <Audio src={staticFile("mix_stanford.wav")} />}
      {ok && <View id={s.id} bw={bw} />}
      {bw && <Film f={f} label={s.id === 6 ? "SÓTANO · 1971" : "CINTA · DÍA 2"} />}
      {flash > 0 && <AbsoluteFill style={{ background: "#ffffff", opacity: 0.5 * flash }} />}
      <Teams f={f} />
      <Calendar f={f} />
      <Years f={f} />
      <Puff f={f} />
      <Tape f={f} />
      <Whisper f={f} />
      <Scream f={f} />
      <Ending f={f} />
      {!props().nocap && <Captions f={f} top={1270} />}
    </AbsoluteFill>
  );
};
