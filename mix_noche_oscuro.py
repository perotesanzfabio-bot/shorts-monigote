"""Audio de «De noche todo parece peor» en formato serie oscura (42,03 s, sin fundido final para el bucle): la voz de src/noche + efectos reales CC0 de la biblioteca de la skill (public/talento_oscuro/sfx), uno por corte y por
acción: golpe grave de apertura, tachón, obturador en los flashes, whooshes en los barridos, glitch, tic-tac del reloj,
papeles, impactos en los golpes de zoom, «≠» que cae, contador y pasos. La subida es un whoosh real invertido; los graves son
los mismos golpes bajados de tono. Sin música (la pone el usuario). Salida: public/noche_oscuro/mix.wav (−14 LUFS)."""
import subprocess
import numpy as np
from scipy.io import wavfile

SR = 44100; DUR = 42.03; N = int(SR * DUR); A = "public/talento_oscuro/sfx/audio/"  # mismos efectos que talento_oscuro


def load(path, start=0.0, dur=None):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(start), "-i", path]
    if dur: cmd += ["-t", str(dur)]
    raw = subprocess.run(cmd + ["-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


v = np.zeros(N); voz = load("public/noche_oscuro/voz.mp3", 0, 42.03)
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

# transiciones (mismos cortes que src/nocheoscuro/Short.tsx)
CUT_T = [2.3, 4.76, 7.24, 8.26, 10.56, 12.96, 14.5, 16.52, 18.54, 20.06, 22.62, 24.04, 25.48, 26.94, 28.82, 31.02, 33.18, 35.62, 36.68, 39.46]
CUTS = ["glitch", "whip", "punch", "dip", "whip", "glitch", "punch", "whip", "dip", "glitch",
        "whip", "punch", "dip", "none", "flash", "whip", "dip", "whip", "punch", "dip"]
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

# gancho: golpe grave + tic-tac del despertador; «mintiendo»: glitch sobre el reloj
add(boom, 0.0, 0.55); add(S["p0"], 0.0, 0.25)
for i, at in enumerate(np.arange(0.0, 4.7, 0.5)): add(S["tick" if i % 2 else "tick2"], at, 0.28)
add(S["g2"], 3.36, 0.35)
# la sombra gigante
add(down(S["p0"], 12), 4.8, 0.5)
# batería al 3 %: pitidos graves
for i in range(3): add(down(S["beep"], 5), 8.45 + i * 0.5, 0.25)
# pierde el freno: chirrido metálico
add(S["metal"], 12.98, 0.45); add(boom2, 12.98, 0.3)
# los miedos: grave
add(boom, 16.55, 0.4)
# tragedia: impacto
add(S["metal"], 21.3, 0.35)
# golpes de zoom
for at in [6.14, 8.9, 15.66, 17.54, 24.66, 27.62, 32.12, 41.0]: add(S["p2"], at, 0.22)
# le das vueltas: whooshes
for i in range(3): add(S["sw10"], 22.7 + i * 0.4, 0.16)
# nadie despierto: un solo paso en la calle vacía
add(S["st0"], 25.9, 0.3); add(S["st1"], 26.3, 0.25)
# por la mañana: subida y destello (en la transición flash) y una campanita de alivio
add(S["max"], 29.0, 0.35)
# apúntalo: lápiz (tics) y el pósit que se escribe
for i in range(8): add(S["tick2"], 35.7 + i * 0.12, 0.13)
add(S["flip"], 36.75, 0.45)
for i in range(16): add(S["tick2"], 37.5 + i * 0.06, 0.11)

mix = v + 0.8 * sfx
fade = np.ones(N); fade[-int(SR * 0.12):] = np.linspace(1, 0, int(SR * 0.12)); mix *= fade  # corte casi seco para el bucle
mix = np.tanh(mix * 1.05) / 1.05
st = np.stack([mix, mix], 1)
wavfile.write("public/noche_oscuro/mix_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/noche_oscuro/mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", "public/noche_oscuro/mix.wav"], check=True)
print("ok")
