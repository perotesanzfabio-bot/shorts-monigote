"""Audio de «Efecto foco» (B3, 39,4 s): voz + efectos reales de la biblioteca de la skill (todos CC0),
cada uno atado a una acción visible o a una transición. Sin música (la pone el usuario).
Salida: public/foco/mix.wav (loudnorm -14 LUFS)."""
import subprocess
import numpy as np
from scipy.io import wavfile

SR = 44100; DUR = 39.4; N = int(SR * DUR); A = "public/foco/sfx/audio/"


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


v = np.zeros(N); voz = load("public/foco/voz.mp3"); v[: min(N, len(voz))] = voz[:N]
sfx = np.zeros(N)


def add(x, at, g):
    i = int(at * SR); j = min(N, i + len(x))
    if 0 <= i < N: sfx[i:j] += g * x[: j - i]


S = {k: load(A + p) for k, p in {
    "glitch1": "kenney-interface/glitch_001.ogg", "glitch3": "kenney-interface/glitch_003.ogg",
    "tick": "kenney-interface/tick_001.ogg", "switch": "kenney-interface/switch_002.ogg", "click": "kenney-interface/click_001.ogg",
    "drop": "kenney-interface/drop_002.ogg", "flip": "kenney-rpg/bookFlip1.ogg",
    "cam1": "owlish-home-202/Camera/Camera_01.wav", "cam2": "owlish-home-202/Camera/Camera_02.wav",
    "sw1": "artisticdude-swishes/swish-1.wav", "sw3": "artisticdude-swishes/swish-3.wav", "sw10": "artisticdude-swishes/swish-10.wav",
    "pop1": "rubberduck-water-40/bubble_01.ogg", "pop2": "rubberduck-water-40/bubble_02.ogg",
    "step0": "kenney-impact/footstep_concrete_000.ogg", "step1": "kenney-impact/footstep_concrete_001.ogg"}.items()}

# transiciones (mismos cortes que src/foco/Short.tsx)
SH = [2.92, 5.56, 7.6, 9.7, 12.12, 17.06, 24.48, 26.52, 29.28, 31.24, 33.94, 36.0]
CUTS = ["glitch", "whip", "camera", "whip", "dip", "glitch", "whip", "flash", "glitch", "whip", "dip", "flash"]
for tc, k in zip(SH, CUTS):
    if k == "glitch": add(S["glitch1"], tc - 0.12, 0.45); add(S["glitch3"], tc - 0.04, 0.35)
    elif k == "whip": add(S["sw1"], tc - 0.2, 0.45)
    elif k == "camera": add(S["cam1"], tc - 0.03, 0.7)
    elif k == "flash": add(S["cam2"], tc - 0.03, 0.55); add(S["sw10"], tc - 0.25, 0.2)
    elif k == "dip": add(S["drop"], tc - 0.15, 0.4)

steps = lambda t0, t1, dt, g: [add(S["step0" if i % 2 else "step1"], t, g) for i, t in enumerate(np.arange(t0, t1, dt))]
# 1: foco encendido y ojos que aparecen
add(S["switch"], 0.0, 0.5)
for i in range(10): add(S["tick"], 0.16 * (i + 1), 0.16)
# 2: el cerebro y los rayos de proyección
add(S["click"], 3.4, 0.4)
for i in range(10): add(S["tick"], 4.25 + i * 0.06, 0.14)
add(S["pop2"], 4.6, 0.3)                                     # rótulo ILUSIÓN
# 3: bocadillo que se enreda y el público duda
add(S["pop1"], 5.6, 0.45); add(S["glitch3"], 6.3, 0.25)
for i in range(4): add(S["tick"], 6.95 + i * 0.12, 0.2)
# 4: la foto: círculo rojo
add(S["sw10"], 8.72, 0.3)
# 5: mensaje, visto y mano a la cara
add(S["pop2"], 9.86, 0.45); add(S["tick"], 10.7, 0.3); add(S["click"], 11.0, 0.45)
# 6–7: recuerdos, los demás y «pero no»
add(S["pop1"], 12.2, 0.4)
for i in range(3): add(S["tick"], 12.4 + i * 0.35, 0.25)
for i in range(3): add(S["pop2"], 14.25 + i * 0.12, 0.3)
for i in range(3): add(S["pop1"], 15.75 + i * 0.12, 0.5)
# 8–10: pasos con el foco detrás, focos de los demás, preocupaciones
steps(17.15, 19.7, 0.35, 0.35)
for j in range(4): add(S["switch"], 20.35 + j * 0.22, 0.35)
for j in range(4): add(S["pop2"], 22.75 + j * 0.15, 0.3)
add(S["pop1"], 23.4, 0.35)
# 11: cada uno se pregunta qué piensa el otro
add(S["pop1"], 24.55, 0.4); add(S["pop2"], 25.2, 0.4)
# 12: los ojos apartan la mirada y se cierran
add(S["sw3"], 27.55, 0.25)
for i in range(16): add(S["tick"], 27.95 + i * 0.055, 0.15)
# 13: asoma de la caja y sale
add(S["sw3"], 29.5, 0.3); steps(30.2, 30.95, 0.25, 0.35); add(S["switch"], 30.9, 0.45)
# 14: hola, lanza, falla
add(S["pop2"], 31.25, 0.45); add(S["sw1"], 32.05, 0.35); add(S["drop"], 32.7, 0.5); add(S["step1"], 33.0, 0.3); add(S["glitch3"], 32.8, 0.2)
for i, at in enumerate([31.24, 32.02, 32.8]): add(S["tick"], at, 0.3)
# 15: calendario y recuerdos que se borran
add(S["flip"], 34.0, 0.55)
for i in range(4): add(S["pop1"], 35.0 + i * 0.15, 0.3)
# 16: ¿y si…? y un paso hacia el foco
add(S["pop2"], 36.05, 0.4); add(S["tick"], 37.0, 0.3); steps(37.85, 38.6, 0.35, 0.3)

mix = v + 0.85 * sfx
fade = np.ones(N); fade[-int(SR * 0.7):] = np.linspace(1, 0, int(SR * 0.7)); mix *= fade
mix = np.tanh(mix * 1.05) / 1.05
st = np.stack([mix, mix], 1)
wavfile.write("public/foco/mix_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/foco/mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", "public/foco/mix.wav"], check=True)
print("ok")
