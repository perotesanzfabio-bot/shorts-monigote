"""Audio de «Tu atención está rota» en formato serie oscura (42,2 s): la voz de src/atencion + efectos reales CC0 de la biblioteca de la skill (public/talento_oscuro/sfx), uno por corte y por
acción: golpe grave de apertura, tachón, obturador en los flashes, whooshes en los barridos, glitch, tic-tac del reloj,
papeles, impactos en los golpes de zoom, «≠» que cae, contador y pasos. La subida es un whoosh real invertido; los graves son
los mismos golpes bajados de tono. Sin música (la pone el usuario). Salida: public/atencion_oscuro/mix.wav (−14 LUFS)."""
import subprocess
import numpy as np
from scipy.io import wavfile

SR = 44100; DUR = 42.2; N = int(SR * DUR); A = "public/talento_oscuro/sfx/audio/"  # mismos efectos que talento_oscuro


def load(path, start=0.0, dur=None):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(start), "-i", path]
    if dur: cmd += ["-t", str(dur)]
    raw = subprocess.run(cmd + ["-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


v = np.zeros(N); voz = load("public/atencion_oscuro/voz.mp3", 0, 41.6)
voz[-int(SR * 0.15):] *= np.linspace(1, 0, int(SR * 0.15)); v[: len(voz)] = voz
sfx = np.zeros(N)


def add(x, at, g):
    i = int(at * SR)
    if i < 0: x = x[-i:]; i = 0
    j = min(N, i + len(x))
    if i < N: sfx[i:j] += g * x[: j - i]


def down(x, semis):  # bajar de tono (y alargar) remuestreando
    r = 2 ** (semis / 12); idx = np.arange(0, len(x) - 1, r)
    return np.interp(idx, np.arange(len(x)), x)


S = {k: load(A + p) for k, p in {
    "p0": "kenney-impact/impactPunch_heavy_000.ogg", "p2": "kenney-impact/impactPunch_heavy_002.ogg",
    "metal": "kenney-impact/impactMetal_heavy_001.ogg", "light": "kenney-impact/impactGeneric_light_001.ogg",
    "sw1": "artisticdude-swishes/swish-1.wav", "sw2": "artisticdude-swishes/swish-2.wav", "sw3": "artisticdude-swishes/swish-3.wav",
    "sw5": "artisticdude-swishes/swish-5.wav", "sw7": "artisticdude-swishes/swish-7.wav", "sw10": "artisticdude-swishes/swish-10.wav",
    "sw11": "artisticdude-swishes/swish-11.wav", "flip2": "kenney-rpg/bookFlip2.ogg", "flip3": "kenney-rpg/bookFlip3.ogg",
    "g1": "kenney-interface/glitch_001.ogg", "g2": "kenney-interface/glitch_002.ogg", "g4": "kenney-interface/glitch_004.ogg",
    "tick": "kenney-interface/tick_001.ogg", "tick2": "kenney-interface/tick_002.ogg",
    "cam1": "owlish-home-202/Camera/Camera_01.wav", "cam2": "owlish-home-202/Camera/Camera_02.wav",
    "st0": "kenney-impact/footstep_concrete_000.ogg", "st1": "kenney-impact/footstep_concrete_001.ogg", "erase": "fupi-erase/erase_0.wav"}.items()}
boom = down(S["p0"], 9) ; boom2 = down(S["metal"], 7)
riser = S["sw10"][::-1].copy(); riser = down(riser, 3); riser *= np.linspace(0.1, 1, len(riser)) ** 1.5

B = "public/despertar_movil/sfx/audio/"
S.update({k: load(B + p) for k, p in {"beep": "owlish-home-202/Phone/Phone2.wav", "pluck": "kenney-interface/pluck_001.ogg",
    "max": "kenney-interface/maximize_001.ogg", "toggle": "kenney-interface/toggle_001.ogg"}.items()})

# transiciones (mismos cortes que src/atencionoscuro/Short.tsx)
CUT_T = [2.04, 3.06, 4.52, 5.5, 7.7, 8.54, 10.74, 12.0, 13.3, 14.84, 15.88, 17.6, 18.8, 20.6, 21.46, 23.68, 25.24, 28.8, 29.68, 31.54, 33.04, 33.9, 37.0, 39.34]
CUTS = ["none", "whip", "glitch", "flash", "punch", "whip", "none", "punch", "dip", "punch", "whip", "camera",
        "dip", "punch", "whip", "glitch", "dip", "punch", "whip", "none", "camera", "whip", "flash", "dip"]
whips = ["sw1", "sw2", "sw5", "sw7", "sw11"]
wi = 0
for tc, k in zip(CUT_T, CUTS):
    if k == "glitch": add(S["g1"], tc - 0.1, 0.4); add(S["g4"], tc - 0.02, 0.3)
    elif k == "whip": add(S[whips[wi % 5]], tc - 0.22, 0.5); wi += 1
    elif k == "camera": add(S["cam1"], tc - 0.03, 0.75)
    elif k == "flash": add(riser, tc - len(riser) / SR + 0.02, 0.35); add(S["cam2"], tc - 0.02, 0.5)
    elif k == "dip": add(boom, tc - 0.05, 0.45)
    elif k == "punch": add(S["p2"], tc - 0.01, 0.45); add(boom, tc, 0.25)
    elif k == "none": add(S["light"], tc, 0.18)

# gancho: golpe grave, notificaciones que tiran de él (la barra baja con cada una), se rompe y se recompone
add(boom, 0.0, 0.55); add(S["p0"], 0.0, 0.25)
for at in [0.4, 1.25, 2.1, 3.0, 3.9]:
    for i in range(2): add(S["beep"], at + i * 0.12, 0.22)
add(S["metal"], 4.52, 0.45); add(boom2, 4.52, 0.3)
add(riser, 5.9 - len(riser) / SR + 0.9, 0.2); add(S["max"], 6.2, 0.35)
# «una hora sin nada»: golpe en «nada»; chips 0 móvil / 0 música
add(S["p2"], 9.7, 0.3)
add(S["p0"], 10.76, 0.4); add(S["erase"], 10.8, 0.3); add(S["p0"], 12.02, 0.4); add(S["erase"], 12.06, 0.3)
# camina: pasos; ideas: tres «pops» de bombilla; silencio
for i, at in enumerate(np.arange(15.95, 17.6, 0.36)): add(S["st0" if i % 2 else "st1"], at, 0.3)
for at in [17.75, 18.05, 18.35]: add(S["pluck"], at, 0.35)
add(S["p2"], 16.4, 0.25); add(S["p2"], 19.38, 0.2)
# abúrrete: golpe en «propósito»; «molesta»: avisos y glitch; luego calma
add(S["p2"], 22.2, 0.25)
for i in range(8): add(S["beep"], 23.75 + i * 0.17, 0.16)
add(S["g2"], 24.3, 0.25)
add(S["p2"], 26.52, 0.25)
# una pregunta: el lápiz (tics) y el puzle; sale a caminar; problema; la cabeza trabaja
for i in range(10): add(S["tick2"], 29.8 + i * 0.13, 0.12)
for i, at in enumerate(np.arange(31.6, 33.0, 0.36)): add(S["st0" if i % 2 else "st1"], at, 0.3)
add(S["toggle"], 33.46, 0.35); add(S["p2"], 35.36, 0.25)
for i in range(6): add(S["tick"], 34.0 + i * 0.4, 0.12)
# fuerza de voluntad: el saco pesa
add(S["p0"], 37.82, 0.45); add(boom, 37.82, 0.3)
# menos ruido: la onda se apaga (ruido de glitch que se desvanece) y queda el silencio
g = np.concatenate([S["g1"], S["g2"], S["g4"]]); g *= np.linspace(1, 0, len(g)) ** 2
add(g, 39.4, 0.25)

mix = v + 0.8 * sfx
fade = np.ones(N); fade[-int(SR * 0.8):] = np.linspace(1, 0, int(SR * 0.8)); mix *= fade
mix = np.tanh(mix * 1.05) / 1.05
st = np.stack([mix, mix], 1)
wavfile.write("public/atencion_oscuro/mix_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/atencion_oscuro/mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", "public/atencion_oscuro/mix.wav"], check=True)
print("ok")
