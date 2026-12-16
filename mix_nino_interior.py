"""Audio de «Niño interior» (HyperFrames, 41,2 s): voz editada (pausas a 0,22 s, public/nino_interior/voz_edit.wav)
+ efectos reales CC0 de la biblioteca de la skill, uno por corte y por acción. Sin música (la pone el usuario).
El rebobinado VHS se construye con efectos reales (swishes invertidos y acelerados + ticks de contador + clic de cámara).
Salida: hf/ninointerior/assets/mix.wav (−14 LUFS)."""
import subprocess
import numpy as np
from scipy.io import wavfile

SR = 44100; DUR = 41.2; N = int(SR * DUR)
A = "public/talento_oscuro/sfx/audio/"; B = "public/despertar_movil/sfx/audio/"; F = "public/foco/sfx/audio/"
C = "public/nino_interior/sfx/audio/"


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


v = np.zeros(N); voz = load("public/nino_interior/voz_edit.wav"); v[: min(N, len(voz))] = voz[:N]
sfx = np.zeros(N)


def add(x, at, g):
    i = int(at * SR)
    if i < 0: x = x[-i:]; i = 0
    j = min(N, i + len(x))
    if i < N: sfx[i:j] += g * x[: j - i]


def down(x, semis):  # semis > 0 = más grave; < 0 = más agudo y corto
    r = 2 ** (semis / 12); idx = np.arange(0, len(x) - 1, 1 / r)
    return np.interp(idx, np.arange(len(x)), x)


S = {k: load(p) for k, p in {
    "p0": A + "kenney-impact/impactPunch_heavy_000.ogg", "p2": A + "kenney-impact/impactPunch_heavy_002.ogg",
    "metal": A + "kenney-impact/impactMetal_heavy_001.ogg", "light": A + "kenney-impact/impactGeneric_light_001.ogg",
    "sw1": A + "artisticdude-swishes/swish-1.wav", "sw2": A + "artisticdude-swishes/swish-2.wav", "sw3": A + "artisticdude-swishes/swish-3.wav",
    "sw5": A + "artisticdude-swishes/swish-5.wav", "sw7": A + "artisticdude-swishes/swish-7.wav", "sw10": A + "artisticdude-swishes/swish-10.wav",
    "sw11": A + "artisticdude-swishes/swish-11.wav", "g1": A + "kenney-interface/glitch_001.ogg", "g2": A + "kenney-interface/glitch_002.ogg",
    "g4": A + "kenney-interface/glitch_004.ogg", "tick": A + "kenney-interface/tick_001.ogg", "tick2": A + "kenney-interface/tick_002.ogg",
    "cam2": A + "owlish-home-202/Camera/Camera_02.wav", "max": B + "kenney-interface/maximize_001.ogg", "pluck": B + "kenney-interface/pluck_001.ogg",
    "pop": F + "rubberduck-water-40/bubble_02.ogg", "switch": F + "kenney-interface/switch_002.ogg",
    "fire": C + "antum-fire/fire-1.wav", "cam1": C + "owlish-home-202/Camera/Camera_01.wav", "cam3": C + "owlish-home-202/Camera/Camera_03.wav",
    "click": C + "kenney-interface/click_003.ogg", "mclick": C + "kenney-rpg/metalClick.ogg"}.items()}
boom = down(S["p0"], 9); boom2 = down(S["metal"], 7)
riser = S["sw10"][::-1].copy(); riser = down(riser, 3); riser *= np.linspace(0.1, 1, len(riser)) ** 1.5
whirr = np.concatenate([down(S[k][::-1], -7) for k in ["sw1", "sw2", "sw5", "sw7"]])  # cinta rebobinando


def rewind(at, dur):
    add(S["cam1"], at - 0.06, 0.45)                                  # botón de la cámara
    add(whirr[: int(dur * SR)] * np.linspace(1, 0.3, int(dur * SR))[: len(whirr[: int(dur * SR)])], at, 0.38)
    for k in range(int(dur / 0.045)): add(S["tick2"], at + k * 0.045, 0.07)   # contador de la cinta girando
    add(S["g1"], at - 0.08, 0.25)


CUT_T = [1.38, 3.48, 4.74, 6.08, 7.90, 8.78, 10.46, 11.32, 12.88, 14.12, 16.40, 17.38, 19.22, 20.10, 20.98, 21.88, 23.26,
         24.90, 26.28, 30.02, 31.36, 32.02, 35.16, 36.66, 38.46, 39.58]
CUTS = ["rewind", "dip", "flash", "whip", "punch", "whip", "punch", "whip", "whip", "punch", "whip", "punch",
        "flash", "whip", "spin", "flash", "dip", "punch", "glitch", "whip", "punch", "glitch", "rewind", "flash",
        "punch", "whip"]
whips = ["sw1", "sw2", "sw5", "sw7", "sw11"]; wi = 0
for tc, k in zip(CUT_T, CUTS):
    if k == "glitch": add(S["g1"], tc - 0.1, 0.4); add(S["g4"], tc - 0.02, 0.3)
    elif k == "whip": add(S[whips[wi % 5]], tc - 0.22, 0.5); wi += 1
    elif k == "flash": add(riser, tc - len(riser) / SR + 0.02, 0.35); add(S["cam2"], tc - 0.02, 0.45)
    elif k == "dip": add(boom, tc - 0.05, 0.45)
    elif k == "punch": add(S["p2"], tc - 0.01, 0.45); add(boom, tc, 0.25)
    elif k == "spin": add(S["sw3"], tc - 0.25, 0.5); add(S["sw10"], tc, 0.3)

# GANCHO (0–10 s)
add(boom, 0.0, 0.7); add(S["p0"], 0.0, 0.3)                      # golpe con el primer fotograma
add(riser, 0.98 - len(riser) / SR, 0.22); add(S["p2"], 0.98, 0.35)   # «vivo»
rewind(1.38, 0.44)                                                # la cinta rebobina: 34 → 5
add(S["p2"], 1.82, 0.5); add(boom, 1.82, 0.3)                     # 5
add(S["p2"], 2.52, 0.5); add(boom, 2.52, 0.3)                     # 10
add(S["light"], 2.74, 0.3)                                        # años
fire = S["fire"][: int(1.3 * SR)].copy(); fire *= np.minimum(1, np.minimum(np.linspace(0, 8, len(fire)), np.linspace(8, 0, len(fire))))
add(fire, 3.48, 0.45)                                             # la llama
add(S["cam3"], 4.76, 0.5)                                         # ▶ PLAY
add(S["p2"], 6.74, 0.2)                                           # competición
add(S["sw10"], 12.9, 0.2); add(S["p2"], 13.14, 0.22)              # adrenalina
add(S["p2"], 15.34, 0.2); add(S["p2"], 18.54, 0.22)               # temerario, a lo grande
# héroes
add(boom, 19.22, 0.5); add(S["p0"], 19.38, 0.45)
add(S["p0"], 20.10, 0.35); add(S["p0"], 20.98, 0.35); add(S["g2"], 21.88, 0.3); add(S["p0"], 21.9, 0.35)
add(S["click"], 23.26, 0.6); add(S["mclick"], 23.28, 0.35)        # ❚❚ PAUSA
add(S["p2"], 24.26, 0.3); add(S["p2"], 25.96, 0.3)                # juego, verdad
add(boom2, 26.28, 0.3)                                            # entra la parte oscura
add(boom, 27.92, 0.3); add(boom, 29.4, 0.3)                       # mundo, ser
add(S["p0"], 30.68, 0.5); add(S["p0"], 31.40, 0.5); add(S["metal"], 31.42, 0.25); add(S["p0"], 32.04, 0.5)   # etiquetas
add(boom, 34.42, 0.4)                                             # «por ti»
rewind(35.16, 0.6)                                                # «Mira al pasado»
add(S["cam3"], 36.68, 0.5)                                        # ▶ PLAY otra vez
add(S["p2"], 38.94, 0.35)                                         # tuyo
add(S["pop"], 39.6, 0.5)                                          # bocadillo
for k in range(4):
    for i in range(3): add(S["tick"], 39.95 + k * 0.32 + i * 0.09, 0.07)

mix = v + 0.8 * sfx
fade = np.ones(N); fade[-int(SR * 0.04):] = np.linspace(1, 0, int(SR * 0.04)); mix *= fade
mix = np.tanh(mix * 1.05) / 1.05
st = np.stack([mix, mix], 1)
wavfile.write("public/nino_interior/mix_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/nino_interior/mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", "hf/ninointerior/assets/mix.wav"], check=True)
print("ok")
