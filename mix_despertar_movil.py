"""Audio de «El móvil al despertar» (B3, 38,7 s): voz + efectos reales CC0 de la biblioteca de la skill
(los mismos de public/foco/sfx), cada uno atado a una acción o transición. Sin música (la pone el usuario).
Salida: public/despertar_movil/mix.wav (loudnorm -14 LUFS)."""
import subprocess
import numpy as np
from scipy.io import wavfile

SR = 44100; DUR = 38.7; N = int(SR * DUR); A = "public/foco/sfx/audio/"


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


v = np.zeros(N); voz = load("public/despertar_movil/voz.mp3"); v[: min(N, len(voz))] = voz[:N]
sfx = np.zeros(N)


def add(x, at, g):
    i = int(at * SR); j = min(N, i + len(x))
    if 0 <= i < N: sfx[i:j] += g * x[: j - i]


S = {k: load(A + p) for k, p in {
    "glitch1": "kenney-interface/glitch_001.ogg", "glitch3": "kenney-interface/glitch_003.ogg",
    "tick": "kenney-interface/tick_001.ogg", "switch": "kenney-interface/switch_002.ogg", "click": "kenney-interface/click_001.ogg",
    "drop": "kenney-interface/drop_002.ogg", "flip": "kenney-rpg/bookFlip1.ogg",
    "cam2": "owlish-home-202/Camera/Camera_02.wav",
    "sw1": "artisticdude-swishes/swish-1.wav", "sw3": "artisticdude-swishes/swish-3.wav", "sw10": "artisticdude-swishes/swish-10.wav",
    "pop1": "rubberduck-water-40/bubble_01.ogg", "pop2": "rubberduck-water-40/bubble_02.ogg"}.items()}
B = "public/despertar_movil/sfx/audio/"
S.update({k: load(B + p) for k, p in {
    "beep": "owlish-home-202/Phone/Phone2.wav", "handle": "owlish-home-202/Phone/Phone1.wav",
    "drink": "owlish-home-202/Drink/Drink_01.wav", "creak": "kenney-rpg/creak1.ogg", "close": "kenney-rpg/doorClose_1.ogg",
    "glass": "kenney-interface/glass_001.ogg", "ok1": "kenney-interface/confirmation_001.ogg", "ok2": "kenney-interface/confirmation_002.ogg",
    "tick2": "kenney-interface/tick_002.ogg", "toggle": "kenney-interface/toggle_001.ogg", "max": "kenney-interface/maximize_001.ogg",
    "pluck": "kenney-interface/pluck_001.ogg", "cloth": "kenney-rpg/cloth1.ogg", "cloth2": "owlish-home-202/Cloth/Cloth_01.wav",
    "w0": "kenney-impact/footstep_wood_000.ogg", "w1": "kenney-impact/footstep_wood_001.ogg"}.items()})

SH = [3.36, 6.26, 8.4, 14.0, 16.04, 20.88, 24.08, 27.4, 29.5, 33.76, 36.2]
CUTS = ["glitch", "whip", "punch", "glitch", "whip", "flash", "whip", "punch", "whip", "glitch", "flash"]
for tc, k in zip(SH, CUTS):
    if k == "glitch": add(S["glitch1"], tc - 0.12, 0.45); add(S["glitch3"], tc - 0.04, 0.35)
    elif k == "whip": add(S["sw1"], tc - 0.2, 0.45)
    elif k == "flash": add(S["cam2"], tc - 0.03, 0.5); add(S["sw10"], tc - 0.25, 0.2)
    elif k == "punch": add(S["drop"], tc - 0.02, 0.45); add(S["sw3"], tc - 0.15, 0.25)
steps = lambda t0, t1, dt, g: [add(S["w0" if i % 2 else "w1"], at, g) for i, at in enumerate(np.arange(t0, t1, dt))]

# 1: la alarma del móvil (pitido real repetido), se incorpora, lo coge, la pantalla se enciende
for grp in [0.0, 0.55]:
    for i in range(4): add(S["beep"], grp + i * 0.11, 0.35)
add(S["cloth"], 1.1, 0.5); add(S["handle"], 1.25, 0.6); add(S["toggle"], 2.42, 0.4)
# 2: reloj de arena, la arena se va al móvil, los «otros»
add(S["tick"], 3.45, 0.3)
for i in range(10): add(S["tick2"], 3.85 + i * 0.22, 0.08)
for i in range(3): add(S["pop1" if i % 2 else "pop2"], 4.95 + i * 0.12, 0.35)
# 3: scroll en la cama, el reloj corre
for i in range(12): add(S["tick2"], 6.35 + i * 0.17, 0.12)
# 4: lo que entra en la cabeza
for at in [8.98, 10.5, 11.86]: add(S["sw3"], at - 0.05, 0.3); add(S["pluck"], at + 0.42, 0.4)
for i in range(9): add(S["pop2" if i % 2 else "pop1"], 12.6 + i * 0.1, 0.22)
# 5: arrancando
add(S["toggle"], 14.2, 0.3)
for i in range(6): add(S["tick2"], 14.4 + i * 0.27, 0.12)
# 6: marioneta
add(S["tick"], 16.5, 0.3); add(S["sw1"], 17.4, 0.35)
for at in [18.24, 18.76, 19.12, 19.6, 20.1, 20.5]: add(S["cloth2"], at, 0.3); add(S["pop2"], at + 0.02, 0.28)
add(S["glitch3"], 19.1, 0.3)
# 7: el móvil al cajón y arranca el temporizador
add(S["creak"], 21.2, 0.35); add(S["handle"], 21.7, 0.4); add(S["close"], 22.3, 0.35); add(S["toggle"], 22.8, 0.4); add(S["tick"], 23.6, 0.35)
# 8: ventana y luz
steps(24.15, 25.0, 0.3, 0.35); add(S["creak"], 25.2, 0.5); add(S["max"], 26.2, 0.4)
# 9: agua y sentadillas
add(S["glass"], 27.45, 0.4); add(S["drink"], 27.62, 0.7); add(S["glass"], 28.1, 0.25)
for at in [28.3, 28.85]: add(S["cloth2"], at, 0.35)
# 10: piensa, escribe la nota y la pega
add(S["pop1"], 29.6, 0.35); add(S["tick"], 30.0, 0.35); add(S["pluck"], 30.3, 0.3)
for i in range(13): add(S["tick2"], 31.7 + i * 0.055, 0.12)
add(S["drop"], 32.6, 0.45)
# checks del marcador
for at in [26.72, 27.9, 28.9, 32.7]: add(S["ok2"], at, 0.4)
# 11: el cajón tiembla con los avisos; el temporizador llega a 0
for i in range(9): add(S["beep"], 33.85 + i * 0.14, 0.12); add(S["w0" if i % 2 else "w1"], 33.85 + i * 0.14, 0.12)
add(S["ok1"], 35.12, 0.6)
# 12: el reloj de arena se da la vuelta, la puerta, sale
add(S["sw3"], 36.25, 0.35); add(S["creak"], 36.9, 0.45); steps(37.15, 38.3, 0.35, 0.3)

mix = v + 0.85 * sfx
fade = np.ones(N); fade[-int(SR * 0.7):] = np.linspace(1, 0, int(SR * 0.7)); mix *= fade
mix = np.tanh(mix * 1.05) / 1.05
st = np.stack([mix, mix], 1)
wavfile.write("public/despertar_movil/mix_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", "public/despertar_movil/mix_raw.wav", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", "public/despertar_movil/mix.wav"], check=True)
print("ok")
