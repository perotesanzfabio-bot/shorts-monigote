"""Audio de «Recupera tu atención» (B3, 42,2 s): voz + efectos reales CC0 de la biblioteca de la skill
(los mismos de public/foco/sfx), cada uno atado a una acción o transición. Sin música (la pone el usuario).
Salida: public/atencion/mix.wav (loudnorm -14 LUFS)."""
import subprocess
import numpy as np
from scipy.io import wavfile

SR = 44100; DUR = 42.2; N = int(SR * DUR); A = "public/foco/sfx/audio/"


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


v = np.zeros(N); voz = load("public/atencion/voz.mp3"); v[: min(N, len(voz))] = voz[:N]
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

SH = [7.7, 14.84, 20.6, 28.8, 37.0]
CUTS = ["glitch", "whip", "whip", "whip", "flash"]
for tc, k in zip(SH, CUTS):
    if k == "glitch": add(S["glitch1"], tc - 0.12, 0.45); add(S["glitch3"], tc - 0.04, 0.35)
    elif k == "whip": add(S["sw1"], tc - 0.2, 0.45)
    elif k == "flash": add(S["cam2"], tc - 0.03, 0.55); add(S["sw10"], tc - 0.25, 0.2)
# números grandes 1-4
for at in [7.7, 14.84, 20.6, 28.8]: add(S["click"], at + 0.05, 0.45)
# gancho: el móvil vibra, la cabeza se va, la barra se rompe y se recompone
for at in [1.0, 2.8, 4.1]:
    for i in range(4): add(S["tick"], at + i * 0.07, 0.22)
add(S["glitch1"], 4.5, 0.45); add(S["drop"], 4.55, 0.4)
for i in range(5): add(S["pop2" if i % 2 else "pop1"], 5.8 + i * 0.16, 0.25)
# 1: reloj, cajón, móvil y auriculares dentro
add(S["pop1"], 8.9, 0.3); add(S["sw3"], 10.3, 0.3); add(S["sw10"], 10.7, 0.3); add(S["drop"], 11.15, 0.35)
add(S["sw10"], 12.0, 0.3); add(S["drop"], 12.45, 0.35); add(S["click"], 12.6, 0.45); add(S["switch"], 13.2, 0.3)
# 2: pasos por la calle, auriculares tachados, bombillas
for i, at in enumerate(np.arange(14.95, 20.5, 0.35)): add(S["step0" if i % 2 else "step1"], at, 0.3)
add(S["sw1"], 16.4, 0.3)
for at in [18.0, 18.4, 19.35]: add(S["pop2"], at, 0.4); add(S["tick"], at + 0.05, 0.3)
# 3: notificaciones que molestan y se apagan
for i in range(6): add(S["tick"], 23.6 + i * 0.09, 0.35)
for i in range(6): add(S["pop1"], 25.6 + i * 0.32, 0.18)
# 4: escribe «?», camina, engranajes, bombilla
add(S["flip"], 29.9, 0.45)
for i in range(6): add(S["tick"], 30.0 + i * 0.12, 0.15)
for i, at in enumerate(np.arange(32.0, 36.9, 0.35)): add(S["step0" if i % 2 else "step1"], at, 0.28)
add(S["pop1"], 32.2, 0.35)
for i in range(8): add(S["tick"], 34.5 + i * 0.17, 0.14)
add(S["pop2"], 35.9, 0.5); add(S["switch"], 35.95, 0.3)
# final: pesa tachada, el ruido se apaga
add(S["pop1"], 37.1, 0.3); add(S["sw1"], 37.9, 0.35)
add(S["sw3"], 39.3, 0.3); add(S["click"], 39.95, 0.35)

mix = v + 0.85 * sfx
fade = np.ones(N); fade[-int(SR * 0.7):] = np.linspace(1, 0, int(SR * 0.7)); mix *= fade
mix = np.tanh(mix * 1.05) / 1.05
st = np.stack([mix, mix], 1)
wavfile.write("public/atencion/mix_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/atencion/mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", "public/atencion/mix.wav"], check=True)
print("ok")
