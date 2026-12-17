"""Audio de «6 lecciones que deberías saber antes de los 30» (HyperFrames, 59,75 s): voz editada (pausas a 0,22 s,
0,32 s antes de cada «Número…»; public/lecciones30/voz_edit.wav) + efectos reales CC0 de la biblioteca de la skill,
uno por corte y por acción. Sin música (la pone el usuario). Salida: hf/lecciones30/assets/mix.wav (−14 LUFS)."""
import subprocess
import numpy as np
from scipy.io import wavfile

SR = 44100; DUR = 59.75; N = int(SR * DUR)
A = "public/talento_oscuro/sfx/audio/"; B = "public/despertar_movil/sfx/audio/"; F = "public/foco/sfx/audio/"
C = "public/nino_interior/sfx/audio/"


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


v = np.zeros(N); voz = load("public/lecciones30/voz_edit.wav"); v[: min(N, len(voz))] = voz[:N]
sfx = np.zeros(N)


def add(x, at, g):
    i = int(at * SR)
    if i < 0: x = x[-i:]; i = 0
    j = min(N, i + len(x))
    if i < N: sfx[i:j] += g * x[: j - i]


def down(x, semis):  # semis > 0 = más grave
    r = 2 ** (semis / 12); idx = np.arange(0, len(x) - 1, 1 / r)
    return np.interp(idx, np.arange(len(x)), x)


S = {k: load(p) for k, p in {
    "p0": A + "kenney-impact/impactPunch_heavy_000.ogg", "p2": A + "kenney-impact/impactPunch_heavy_002.ogg",
    "metal": A + "kenney-impact/impactMetal_heavy_001.ogg", "light": A + "kenney-impact/impactGeneric_light_001.ogg",
    "sw1": A + "artisticdude-swishes/swish-1.wav", "sw2": A + "artisticdude-swishes/swish-2.wav", "sw3": A + "artisticdude-swishes/swish-3.wav",
    "sw5": A + "artisticdude-swishes/swish-5.wav", "sw7": A + "artisticdude-swishes/swish-7.wav", "sw10": A + "artisticdude-swishes/swish-10.wav",
    "sw11": A + "artisticdude-swishes/swish-11.wav", "g1": A + "kenney-interface/glitch_001.ogg", "g2": A + "kenney-interface/glitch_002.ogg",
    "g4": A + "kenney-interface/glitch_004.ogg", "tick": A + "kenney-interface/tick_001.ogg", "tick2": A + "kenney-interface/tick_002.ogg",
    "cam2": A + "owlish-home-202/Camera/Camera_02.wav", "erase": A + "fupi-erase/erase_0.wav", "page": A + "kenney-rpg/bookFlip2.ogg",
    "max": B + "kenney-interface/maximize_001.ogg", "pluck": B + "kenney-interface/pluck_001.ogg",
    "pop": F + "rubberduck-water-40/bubble_02.ogg", "fire": C + "antum-fire/fire-1.wav", "mclick": C + "kenney-rpg/metalClick.ogg",
    "click": C + "kenney-interface/click_003.ogg"}.items()}
boom = down(S["p0"], 9); boom2 = down(S["metal"], 7)
riser = S["sw10"][::-1].copy(); riser = down(riser, 3); riser *= np.linspace(0.1, 1, len(riser)) ** 1.5

CUT_T = [2.62, 4.98, 6.76, 7.64, 9.64, 13.32, 15.82, 16.80, 19.38, 22.96, 24.04, 26.34, 31.32, 32.34, 34.42, 38.32, 39.44,
         43.08, 47.98, 49.36, 50.98, 54.52, 57.88]
CUTS = ["punch", "dip", "punch", "whip", "whip", "punch", "punch", "whip", "dip", "punch", "whip", "glitch",
        "punch", "whip", "punch", "punch", "whip", "glitch", "flash", "flash", "whip", "dip", "flash"]
CARD = {6.76, 15.82, 22.96, 31.32, 38.32}
whips = ["sw1", "sw2", "sw5", "sw7", "sw11"]; wi = 0
for tc, k in zip(CUT_T, CUTS):
    if k == "glitch": add(S["g1"], tc - 0.1, 0.4); add(S["g4"], tc - 0.02, 0.3)
    elif k == "whip": add(S[whips[wi % 5]], tc - 0.22, 0.5); wi += 1
    elif k == "flash": add(riser, tc - len(riser) / SR + 0.02, 0.35); add(S["cam2"], tc - 0.02, 0.45)
    elif k == "dip": add(boom, tc - 0.05, 0.45)
    elif k == "punch":
        add(S["p2"], tc - 0.01, 0.45); add(boom, tc, 0.3)
        if tc in CARD: add(S["metal"], tc, 0.3); add(boom2, tc, 0.25)   # tarjeta UNO–CINCO: golpe más grande

# GANCHO
add(boom, 0.0, 0.7); add(S["p0"], 0.0, 0.3)                            # golpe con el primer fotograma
fire = S["fire"][: int(2.6 * SR)].copy(); fire *= np.minimum(1, np.minimum(np.linspace(0, 10, len(fire)), np.linspace(6, 0, len(fire))))
add(fire, 0.0, 0.3)                                                     # las velas
add(S["p2"], 0.6, 0.35)                                                 # «treinta»
add(boom, 3.1, 0.4)                                                     # «seis»
for k, t in enumerate(np.arange(5.0, 6.7, 0.42)): add(S["tick"], t, 0.28)   # reloj: «hasta que ya es tarde»
add(boom2, 5.96, 0.45); add(S["metal"], 5.96, 0.3)                     # «tarde»
# contador: cada lección se enciende
for t in [7.64, 16.80, 24.04, 32.34, 39.44, 49.36]: add(S["pluck"], t + 0.02, 0.3)
add(S["p2"], 8.76, 0.25)                                                # salvarte
for t in [9.94, 10.9, 12.54]: add(S["p0"], t, 0.4); add(S["erase"][: int(0.25 * SR)], t + 0.02, 0.25)   # X
add(boom, 15.0, 0.35)                                                   # nadie
add(S["light"], 18.76, 0.3); add(S["pop"], 18.8, 0.2)                   # mano
add(S["erase"], 21.7, 0.3)                                              # limpieza
add(S["page"], 24.2, 0.4); add(S["p2"], 25.1, 0.3)                      # la factura
for t in [26.36, 27.6, 28.28]: add(S["click"], t, 0.5); add(S["max"], t + 0.02, 0.22)   # casillas
add(boom, 30.1, 0.3)                                                    # opcionales
add(S["mclick"], 32.55, 0.45); add(S["pluck"], 32.62, 0.3)             # moneda en la hucha
add(S["p2"], 33.56, 0.25)                                               # tacaños
add(S["p0"], 37.64, 0.55); add(boom2, 37.64, 0.4); add(S["metal"], 37.66, 0.3)   # NO
add(boom, 42.1, 0.3)                                                    # organizado
for t in [44.18, 45.18, 46.33, 47.13]: add(S["sw10"], t, 0.25)          # barrido por los bocadillos
add(boom, 47.98, 0.5); add(S["p0"], 47.98, 0.4)                         # tarjeta SEIS
add(S["p2"], 49.82, 0.3); add(S["erase"], 50.2, 0.55)                   # TARDE tachado
for t in [51.94, 52.92, 53.94]: add(S["pop"], t, 0.45); add(S["light"], t, 0.2)   # dorsales
for t in np.arange(54.6, 57.8, 0.5): add(S["tick2"], t, 0.18)          # sala de espera
add(boom, 55.5, 0.3)                                                    # vuelve
add(S["pop"], 58.0, 0.45); add(S["max"], 58.02, 0.3)                   # guárdalo
add(S["light"], 58.84, 0.25)                                            # preparado

mix = v + 0.8 * sfx
fade = np.ones(N); fade[-int(SR * 0.04):] = np.linspace(1, 0, int(SR * 0.04)); mix *= fade
mix = np.tanh(mix * 1.05) / 1.05
st = np.stack([mix, mix], 1)
wavfile.write("public/lecciones30/mix_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/lecciones30/mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", "hf/lecciones30/assets/mix.wav"], check=True)
print("ok")
