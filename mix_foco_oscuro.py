"""Audio de «¿Por qué crees que todo el mundo se ha fijado en ti?» en formato serie oscura (39,2 s): la voz de src/foco + efectos reales CC0 de la biblioteca de la skill (public/talento_oscuro/sfx), uno por corte y por
acción: golpe grave de apertura, tachón, obturador en los flashes, whooshes en los barridos, glitch, tic-tac del reloj,
papeles, impactos en los golpes de zoom, «≠» que cae, contador y pasos. La subida es un whoosh real invertido; los graves son
los mismos golpes bajados de tono. Sin música (la pone el usuario). Salida: public/foco_oscuro/mix.wav (−14 LUFS)."""
import subprocess
import numpy as np
from scipy.io import wavfile

SR = 44100; DUR = 39.2; N = int(SR * DUR); A = "public/talento_oscuro/sfx/audio/"  # mismos efectos que talento_oscuro


def load(path, start=0.0, dur=None):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(start), "-i", path]
    if dur: cmd += ["-t", str(dur)]
    raw = subprocess.run(cmd + ["-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


v = np.zeros(N); voz = load("public/foco_oscuro/voz.mp3", 0, 38.6)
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

S.update({k: load(B + p) for k, p in {"creak": "kenney-rpg/creak1.ogg", "ok2": "kenney-interface/confirmation_002.ogg", "flipb": "kenney-interface/tick_002.ogg"}.items()})
S["switch"] = load("public/foco/sfx/audio/kenney-interface/switch_002.ogg")
S["flip"] = load("public/foco/sfx/audio/kenney-rpg/bookFlip1.ogg")
S["pop"] = load("public/foco/sfx/audio/rubberduck-water-40/bubble_02.ogg")

# transiciones (mismos cortes que src/focooscuro/Short.tsx)
CUT_T = [1.1, 2.92, 4.3, 5.56, 7.6, 9.7, 11.02, 12.12, 13.18, 15.68, 17.06, 19.94, 22.78, 24.48, 26.52, 29.28, 31.24, 32.02, 32.8, 33.94, 36.0, 37.06]
CUTS = ["none", "whip", "glitch", "dip", "camera", "whip", "punch", "dip", "whip", "punch", "flash",
        "whip", "none", "whip", "glitch", "dip", "punch", "punch", "glitch", "whip", "punch", "flash"]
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

# gancho: golpe grave y los ojos que se abren uno a uno; con «engañando» se cierran (glitch)
add(boom, 0.0, 0.55); add(S["p0"], 0.0, 0.25)
for i in range(7): add(S["pop"], 0.02 + i * 0.28, 0.22)
add(S["g2"], 2.74, 0.3)
# el mensaje: pitido de móvil; vergüenza: golpe
for i in range(2): add(S["beep"], 9.75 + i * 0.12, 0.25)
# «pero no»: impacto metálico y grave
add(S["metal"], 15.68, 0.5); add(boom2, 15.68, 0.35)
# el foco: interruptor y un barrido de luz
add(S["switch"], 17.08, 0.5); add(S["sw10"], 17.6, 0.18); add(S["sw10"], 18.7, 0.18)
# golpes de zoom
for at in [1.58, 14.14, 18.18, 21.54, 23.64, 27.64, 35.06]: add(S["p2"], at, 0.25)
# «nadie te mira»: los ojos apartan la vista y se cierran uno a uno
for i in range(7): add(S["pop"], 26.55 + i * 0.04, 0.12)
add(S["sw3"], 27.6, 0.25)
for i in range(7): add(S["tick"], 27.95 + i * 0.09, 0.2)
# escondido tras la cortina: tela
add(S["sw7"], 29.4, 0.3)
# habla / prueba / equivócate: un check en cada una
for at in [31.26, 32.04, 32.82]: add(S["ok2"], at + 0.05, 0.4)
# mañana: el calendario; si no lo intentas: la puerta y la luz
add(S["flip"], 34.0, 0.5); add(S["creak"], 37.3, 0.45)

mix = v + 0.8 * sfx
fade = np.ones(N); fade[-int(SR * 0.8):] = np.linspace(1, 0, int(SR * 0.8)); mix *= fade
mix = np.tanh(mix * 1.05) / 1.05
st = np.stack([mix, mix], 1)
wavfile.write("public/foco_oscuro/mix_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/foco_oscuro/mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", "public/foco_oscuro/mix.wav"], check=True)
print("ok")
