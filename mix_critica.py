"""Audio de «La única crítica» (B3, 41,4 s): voz + efectos reales CC0 de la biblioteca de la skill
(los mismos de public/foco/sfx), cada uno atado a una acción o transición. Sin música (la pone el usuario).
Salida: public/critica/mix.wav (loudnorm -14 LUFS)."""
import subprocess
import numpy as np
from scipy.io import wavfile

SR = 44100; DUR = 41.4; N = int(SR * DUR); A = "public/foco/sfx/audio/"


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


v = np.zeros(N); voz = load("public/critica/voz.mp3"); v[: min(N, len(voz))] = voz[:N]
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

SH = [4.74, 9.02, 15.8, 17.84, 21.46, 27.58, 32.82, 37.18]
CUTS = ["glitch", "dip", "flash", "dip", "whip", "glitch", "whip", "camera"]
for tc, k in zip(SH, CUTS):
    if k == "glitch": add(S["glitch1"], tc - 0.12, 0.45); add(S["glitch3"], tc - 0.04, 0.35)
    elif k == "whip": add(S["sw1"], tc - 0.2, 0.45)
    elif k == "camera": add(S["cam1"], tc - 0.03, 0.7)
    elif k == "flash": add(S["cam2"], tc - 0.03, 0.55); add(S["sw10"], tc - 0.25, 0.2)
    elif k == "dip": add(S["drop"], tc - 0.15, 0.4)

# 1: zoom a la tarjeta roja y las buenas se apagan
add(S["sw3"], 1.0, 0.35); add(S["click"], 1.4, 0.35); add(S["drop"], 2.45, 0.25)
# 2: ¿débil? → se endereza, cerebro y escudo
add(S["tick"], 5.3, 0.25); add(S["sw3"], 6.24, 0.3); add(S["click"], 6.5, 0.35); add(S["sw10"], 7.5, 0.35)
# 3: arbusto, ojos, tigre, salto; frutos y encogerse de hombros
for i in range(18): add(S["tick"], 9.05 + i * 0.05, 0.12)     # rótulo que se escribe
add(S["sw3"], 10.9, 0.25); add(S["glitch3"], 11.6, 0.35); add(S["sw1"], 11.65, 0.4); add(S["step1"], 12.05, 0.45)
add(S["pop2"], 13.2, 0.35); add(S["tick"], 14.6, 0.3)
# 4: la balanza cae del lado de la crítica
add(S["pop1"], 15.85, 0.3); add(S["drop"], 16.6, 0.6); add(S["click"], 17.05, 0.35)
# 5: noche, la crítica da vueltas
for i in range(3): add(S["pop2"], 17.9 + i * 0.3, 0.25)
for i in range(5): add(S["sw10"], 18.2 + i * 0.66, 0.12)
add(S["tick"], 19.5, 0.25)
# 6: diez «¡genial!» y un «no»
for i in range(10): add(S["pop2" if i % 2 else "pop1"], 21.5 + i * 0.16, 0.28)
add(S["step0"], 24.1, 0.4); add(S["glitch3"], 24.2, 0.35); add(S["sw3"], 26.3, 0.3)
# 7: alarma, regla tachada, escudo
for i in range(4): add(S["tick"], 27.65 + i * 0.12, 0.25)
add(S["pop1"], 29.2, 0.3); add(S["sw1"], 29.85, 0.35); add(S["sw10"], 31.0, 0.35)
# 8: libreta, escribe tres cosas buenas
add(S["flip"], 33.0, 0.5)
for i in range(3): add(S["sw3"], 35.7 + i * 0.45, 0.18); add(S["tick"], 35.75 + i * 0.45, 0.3)
# 9: la goma borra lo que no se apuntó
add(S["sw1"], 38.7, 0.35)
for i in range(8): add(S["tick"], 38.8 + i * 0.13, 0.15)

mix = v + 0.85 * sfx
fade = np.ones(N); fade[-int(SR * 0.7):] = np.linspace(1, 0, int(SR * 0.7)); mix *= fade
mix = np.tanh(mix * 1.05) / 1.05
st = np.stack([mix, mix], 1)
wavfile.write("public/critica/mix_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/critica/mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", "public/critica/mix.wav"], check=True)
print("ok")
