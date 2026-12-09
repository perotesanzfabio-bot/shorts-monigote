"""Audio de «De noche todo parece peor» (B3, 43,1 s): voz + efectos reales CC0 de la biblioteca de la skill
(los mismos de public/foco/sfx), cada uno atado a una acción o transición. Sin música (la pone el usuario).
Salida: public/noche/mix.wav (loudnorm -14 LUFS)."""
import subprocess
import numpy as np
from scipy.io import wavfile

SR = 44100; DUR = 43.1; N = int(SR * DUR); A = "public/foco/sfx/audio/"


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


v = np.zeros(N); voz = load("public/noche/voz.mp3"); v[: min(N, len(voz))] = voz[:N]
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

SH = [4.76, 10.56, 14.5, 18.54, 22.62, 25.48, 28.82, 33.18, 39.46]
CUTS = ["glitch", "whip", "glitch", "whip", "dip", "whip", "flash", "dip", "dip"]
for tc, k in zip(SH, CUTS):
    if k == "glitch": add(S["glitch1"], tc - 0.12, 0.45); add(S["glitch3"], tc - 0.04, 0.35)
    elif k == "whip": add(S["sw1"], tc - 0.2, 0.45)
    elif k == "camera": add(S["cam1"], tc - 0.03, 0.7)
    elif k == "flash": add(S["cam2"], tc - 0.03, 0.55); add(S["sw10"], tc - 0.25, 0.2)
    elif k == "dip": add(S["drop"], tc - 0.15, 0.4)

# 1: reloj 3:00 y la sombra que crece
add(S["tick"], 0.0, 0.35); add(S["tick"], 1.0, 0.2); add(S["tick"], 2.0, 0.2)
add(S["sw3"], 3.2, 0.4); add(S["glitch3"], 3.5, 0.3)
# 2: la nube se desinfla, batería
add(S["pop1"], 4.85, 0.3); add(S["sw10"], 7.24, 0.35); add(S["pop2"], 7.6, 0.3)
for i in range(3): add(S["tick"], 8.5 + i * 0.3, 0.25)
# 3: la palanca del freno se rompe
add(S["click"], 10.7, 0.3); add(S["drop"], 12.96, 0.55); add(S["glitch1"], 12.98, 0.3); add(S["sw1"], 13.0, 0.3)
# 4: la hoja crece, los miedos
add(S["sw3"], 15.1, 0.35); add(S["sw10"], 16.6, 0.35); add(S["tick"], 17.2, 0.2)
# 5: el «vale.» se hincha y estalla
add(S["pop2"], 18.6, 0.3)
for i in range(3): add(S["tick"], 20.0 + i * 0.2, 0.25)
add(S["pop1"], 21.25, 0.6); add(S["glitch3"], 21.3, 0.3)
# 6: vueltas en la cama, tormenta
for i in range(4): add(S["sw10"], 22.7 + i * 0.32, 0.12)
add(S["pop1"], 24.0, 0.3); add(S["click"], 24.3, 0.25)
# 7: edificio dormido
for i in range(6): add(S["tick"], 25.9 + i * 0.16, 0.12)
# 8: amanece, la nube encoge
add(S["switch"], 29.6, 0.3); add(S["sw3"], 31.5, 0.3)
# 9: escribe la nota, la nube entra
add(S["flip"], 35.6, 0.5); add(S["sw10"], 36.4, 0.3)
for i in range(15): add(S["tick"], 37.5 + i * 0.06, 0.14)
# 10: duerme, el reloj pasa a 7:00, check
add(S["click"], 40.0, 0.3); add(S["switch"], 40.3, 0.25); add(S["pop2"], 40.6, 0.35)

mix = v + 0.85 * sfx
fade = np.ones(N); fade[-int(SR * 0.7):] = np.linspace(1, 0, int(SR * 0.7)); mix *= fade
mix = np.tanh(mix * 1.05) / 1.05
st = np.stack([mix, mix], 1)
wavfile.write("public/noche/mix_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/noche/mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", "public/noche/mix.wav"], check=True)
print("ok")
