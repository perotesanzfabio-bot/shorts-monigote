"""Audio de «Metacognición» (HyperFrames, 48,6 s): voz editada (sin el «¡Ah!» y con las pausas recortadas,
public/metacog/voz_edit.wav) + efectos reales CC0 de la biblioteca de la skill, uno por acción y por corte.
Sin música (la pone el usuario). Salida: hf/metacog/assets/mix.wav (−14 LUFS)."""
import subprocess
import numpy as np
from scipy.io import wavfile

SR = 44100; DUR = 49.1; N = int(SR * DUR)
A = "public/talento_oscuro/sfx/audio/"; B = "public/despertar_movil/sfx/audio/"; F = "public/foco/sfx/audio/"


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


v = np.zeros(N); voz = load("public/metacog/voz_edit.wav"); v[: min(N, len(voz))] = voz[:N]
sfx = np.zeros(N)


def add(x, at, g):
    i = int(at * SR)
    if i < 0: x = x[-i:]; i = 0
    j = min(N, i + len(x))
    if i < N: sfx[i:j] += g * x[: j - i]


def down(x, semis):
    r = 2 ** (semis / 12); idx = np.arange(0, len(x) - 1, r)
    return np.interp(idx, np.arange(len(x)), x)


S = {k: load(p) for k, p in {
    "p0": A + "kenney-impact/impactPunch_heavy_000.ogg", "p2": A + "kenney-impact/impactPunch_heavy_002.ogg",
    "metal": A + "kenney-impact/impactMetal_heavy_001.ogg", "light": A + "kenney-impact/impactGeneric_light_001.ogg",
    "sw1": A + "artisticdude-swishes/swish-1.wav", "sw2": A + "artisticdude-swishes/swish-2.wav", "sw3": A + "artisticdude-swishes/swish-3.wav",
    "sw5": A + "artisticdude-swishes/swish-5.wav", "sw7": A + "artisticdude-swishes/swish-7.wav", "sw10": A + "artisticdude-swishes/swish-10.wav",
    "sw11": A + "artisticdude-swishes/swish-11.wav", "g1": A + "kenney-interface/glitch_001.ogg", "g2": A + "kenney-interface/glitch_002.ogg",
    "g4": A + "kenney-interface/glitch_004.ogg", "tick": A + "kenney-interface/tick_001.ogg", "tick2": A + "kenney-interface/tick_002.ogg",
    "cam2": A + "owlish-home-202/Camera/Camera_02.wav", "erase": A + "fupi-erase/erase_0.wav",
    "beep": B + "owlish-home-202/Phone/Phone2.wav", "max": B + "kenney-interface/maximize_001.ogg", "pluck": B + "kenney-interface/pluck_001.ogg",
    "pop": F + "rubberduck-water-40/bubble_02.ogg", "switch": F + "kenney-interface/switch_002.ogg"}.items()}
boom = down(S["p0"], 9); boom2 = down(S["metal"], 7)
riser = S["sw10"][::-1].copy(); riser = down(riser, 3); riser *= np.linspace(0.1, 1, len(riser)) ** 1.5

# cortes (mismos que hf/metacog/index.html)
CUT_T = [0.86, 2.60, 3.40, 5.52, 7.22, 8.66, 9.92, 12.16, 15.60, 19.56, 22.12, 24.02, 24.70, 26.46, 30.84, 32.80, 33.56, 36.42, 38.66, 39.30, 42.06, 45.18]
CUTS = ["split", "punch", "whip", "spin", "dip", "punch", "glitch", "whip", "dip", "flash", "whip", "punch",
        "whip", "glitch", "whip", "punch", "whip", "dip", "punch", "whip", "glitch", "flash"]
whips = ["sw1", "sw2", "sw5", "sw7", "sw11"]; wi = 0
for tc, k in zip(CUT_T, CUTS):
    if k == "glitch": add(S["g1"], tc - 0.1, 0.4); add(S["g4"], tc - 0.02, 0.3)
    elif k == "whip": add(S[whips[wi % 5]], tc - 0.22, 0.5); wi += 1
    elif k == "flash": add(riser, tc - len(riser) / SR + 0.02, 0.35); add(S["cam2"], tc - 0.02, 0.5)
    elif k == "dip": add(boom, tc - 0.05, 0.45)
    elif k == "punch": add(S["p2"], tc - 0.01, 0.45); add(boom, tc, 0.25)
    elif k == "spin": add(S["sw3"], tc - 0.25, 0.5); add(S["sw10"], tc, 0.3)

# GANCHO (0–10 s)
add(boom, 0.0, 0.7); add(S["p0"], 0.0, 0.35)                     # golpe con el primer fotograma
add(S["sw10"], 0.05, 0.18); add(S["sw10"], 0.45, 0.14)           # la flecha del bucle girando
add(S["sw5"], 0.74, 0.6); add(S["metal"], 0.86, 0.5); add(boom2, 0.86, 0.4)   # el tajo que corta la imagen
for i, at in enumerate([1.3, 1.62, 1.88, 2.08, 2.24, 2.38]): add(S["sw10"], at, 0.12 + 0.03 * i)  # el bucle se acelera
for at in [2.6, 2.8, 3.0, 3.2]: add(S["tick"], at, 0.4)          # cronómetro 0:00 → 0:03
add(S["pluck"], 3.2, 0.3)
add(S["p0"], 4.16, 0.55); add(boom, 4.16, 0.45)                  # NADIE
add(S["beep"], 8.7, 0.25)                                         # REC
for at in [8.96, 9.14]: add(S["tick2"], at, 0.35)                 # tomas 46, 47
# después
add(S["metal"], 11.42, 0.5); add(boom2, 11.42, 0.4); add(S["g2"], 11.4, 0.3)   # TRAMPA
for i, (t, _) in enumerate([[12.6, 2], [12.9, 3], [13.1, 5], [13.3, 9], [13.5, 17], [13.7, 28], [13.94, 46], [14.2, 63], [14.5, 81], [14.8, 99]]): add(S["tick"], t, 0.2)
add(S["max"], 13.94, 0.3)                                         # la barra de VERDAD se llena
for i in range(19): add(S["tick2"], 16.44 + i * 0.045, 0.1)       # «No soy suficiente» a máquina
add(S["p0"], 18.9, 0.6); add(boom, 18.9, 0.35)                    # sello HECHO
for i in range(13): add(S["tick"], 20.48 + i * 0.045, 0.09)       # METACOGNICIÓN letra a letra
add(S["erase"], 25.94, 0.55)                                      # tachado
add(S["sw3"], 29.7, 0.3)                                          # la frase se aleja
add(S["p2"], 32.2, 0.25)
add(S["pop"], 35.8, 0.45); add(S["light"], 35.82, 0.3)            # etiqueta MIEDO
for t in [36.5, 37.15, 37.95]: add(down(S["light"], 7), t, 0.25)  # pulsos que se calman
add(boom, 40.2, 0.4); add(S["p2"], 40.6, 0.2)                     # ?
for i in range(7): add(S["tick2"], 42.14 + i * 0.28, 0.12)        # ecos
add(S["g2"], 44.26, 0.35)
add(S["light"], 47.02, 0.2)

mix = v + 0.8 * sfx
fade = np.ones(N); fade[-int(SR * 0.1):] = np.linspace(1, 0, int(SR * 0.1)); mix *= fade
mix = np.tanh(mix * 1.05) / 1.05
st = np.stack([mix, mix], 1)
wavfile.write("public/metacog/mix_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/metacog/mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", "hf/metacog/assets/mix.wav"], check=True)
print("ok")
