"""Audio de «No te falta talento» en formato serie oscura (45,0 s): la voz de b3talento (cortada en 44,3 s, donde se coló
una instrucción al grabar) + efectos reales CC0 de la biblioteca de la skill (public/talento_oscuro/sfx), uno por corte y por
acción: golpe grave de apertura, tachón, obturador en los flashes, whooshes en los barridos, glitch, tic-tac del reloj,
papeles, impactos en los golpes de zoom, «≠» que cae, contador y pasos. La subida es un whoosh real invertido; los graves son
los mismos golpes bajados de tono. Sin música (la pone el usuario). Salida: public/talento_oscuro/mix.wav (−14 LUFS)."""
import subprocess
import numpy as np
from scipy.io import wavfile

SR = 44100; DUR = 45.0; N = int(SR * DUR); A = "public/talento_oscuro/sfx/audio/"


def load(path, start=0.0, dur=None):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(start), "-i", path]
    if dur: cmd += ["-t", str(dur)]
    raw = subprocess.run(cmd + ["-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


v = np.zeros(N); voz = load("public/talento_oscuro/voz.mp3", 0, 44.3)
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

# transiciones (mismos cortes que src/talentooscuro/Short.tsx)
CUT_T = [1.56, 3.3, 5.3, 7.4, 8.74, 10.54, 12.36, 14.8, 17.2, 18.62, 21.42, 23.16, 24.54, 26.82, 28.5, 30.76, 31.96, 33.28, 34.84, 36.32, 37.82, 39.22, 40.88, 42.42]
CUTS = ["punch", "glitch", "whip", "none", "whip", "flash", "punch", "whip", "camera", "glitch", "camera", "glitch",
        "punch", "dip", "none", "whip", "punch", "flash", "none", "glitch", "dip", "whip", "flash", "punch"]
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

# apertura: golpe grave con el primer fotograma; tachón de «No sirvo para esto»
add(boom, 0.0, 0.6); add(S["p0"], 0.0, 0.3)
add(S["erase"], 3.3, 0.55)
# «años de práctica»: el reloj de arena
add(S["sw3"], 7.45, 0.25)
# golpes de zoom en palabras clave
for at in [12.02, 15.18, 29.5, 41.28]: add(S["p2"], at, 0.3); add(boom, at, 0.2)
# reloj (clip): tic-tac
for i, at in enumerate(np.arange(14.85, 17.2, 0.5)): add(S["tick" if i % 2 else "tick2"], at, 0.3)
# errores: papeles
add(S["flip2"], 23.2, 0.5); add(S["flip3"], 23.55, 0.35)
# la roca cuesta arriba: arrastre (whoosh grave)
add(down(S["sw7"], 6), 24.6, 0.35)
# subida antes del mensaje clave y «≠» que cae
add(riser, 33.28 - len(riser) / SR, 0.25)
add(S["metal"], 36.32, 0.5); add(boom2, 36.32, 0.35)
# contador de intentos: tics que se aceleran
ts = 41.0 + 2.6 * (np.linspace(0, 1, 26) ** 0.7)
for at in ts: add(S["tick"], at, 0.14)
# sube la escalera
for i, at in enumerate(np.arange(42.6, 44.4, 0.36)): add(S["st0" if i % 2 else "st1"], at, 0.32)

mix = v + 0.8 * sfx
fade = np.ones(N); fade[-int(SR * 0.8):] = np.linspace(1, 0, int(SR * 0.8)); mix *= fade
mix = np.tanh(mix * 1.05) / 1.05
st = np.stack([mix, mix], 1)
wavfile.write("public/talento_oscuro/mix_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/talento_oscuro/mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", "public/talento_oscuro/mix.wav"], check=True)
print("ok")
