"""Audio de B3 «Talento»: voz (cortada en 44,3 s, quitando una instrucción que se coló al final),
música «Heartbreaking» de Kevin MacLeod (CC BY 4.0, muy baja) y efectos reales de la biblioteca de la skill
(Kenney CC0 y ArtisticDude), cada uno atado a una acción visible. Salida: public/b3talento/mix.wav"""
import subprocess
import numpy as np
from scipy.io import wavfile

SR = 44100; DUR = 45.3; N = int(SR * DUR); A = "public/b3talento/sfx/audio/"


def load(path, start=0.0, dur=None):
    cmd = ["ffmpeg", "-v", "error", "-ss", str(start), "-i", path]
    if dur: cmd += ["-t", str(dur)]
    raw = subprocess.run(cmd + ["-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


v = np.zeros(N); voz = load("public/b3talento/voz.mp3", 0, 44.3)
voz[-int(SR * 0.15):] *= np.linspace(1, 0, int(SR * 0.15)); v[: len(voz)] = voz
mus = np.zeros(N); m = load(A + "music/bgm-heartbreaking.mp3", 0, DUR); mus[: len(m)] = m[:N]
t = np.arange(N) / SR
mus *= np.minimum(1, t / 3.0) * np.minimum(1, (DUR - t) / 2.5)
sfx = np.zeros(N)


def add(x, at, g):
    i = int(at * SR); j = min(N, i + len(x))
    if 0 <= i < N: sfx[i:j] += g * x[: j - i]


S = {k: load(A + p) for k, p in {
    "glitch1": "kenney-interface/glitch_001.ogg", "glitch3": "kenney-interface/glitch_003.ogg",
    "flip1": "kenney-rpg/bookFlip1.ogg", "flip2": "kenney-rpg/bookFlip2.ogg", "close": "kenney-rpg/bookClose.ogg",
    "tick": "kenney-interface/tick_001.ogg", "switch": "kenney-interface/switch_002.ogg",
    "click": "kenney-interface/click_001.ogg", "swish": "artisticdude-swishes/swish-1.wav"}.items()}

# interferencias de señal en los cambios de idea
for ts in [3.3, 10.54, 17.2, 26.82, 33.28, 37.82]:
    add(S["glitch1"], ts, 0.5); add(S["glitch3"], ts + 0.05, 0.45); add(S["glitch1"], ts + 0.1, 0.35)
# 1: el rótulo «NO SIRVO PARA ESTO» se escribe letra a letra
for i in range(18): add(S["tick"], 0.9 + i * 0.06, 0.18)
add(S["click"], 3.45, 0.5)                                   # levanta la cabeza
add(S["flip2"], 5.3, 0.5)                                    # su único papel llega a la mesa
for i in range(18): add(S["flip1"] if i % 2 else S["flip2"], 7.4 + i * 0.13, 0.18)   # la pila de la otra persona
add(S["swish"], 8.8, 0.4)                                    # conector de comparación
add(S["swish"], 10.6, 0.45)                                  # se dibuja la línea de tiempo
for i in range(7): add(S["tick"], 10.74 + i * 0.12, 0.3)     # marcas de años
for i in range(12): add(S["tick"], 11.9 + i * 0.22, 0.12)    # el contador de días corre
add(S["switch"], 17.2, 0.6)                                  # se enciende el foco
add(S["switch"], 18.62, 0.5); add(S["swish"], 18.7, 0.4)     # se apaga y se abre el telón
add(S["click"], 21.45, 0.4)                                  # brillo del trofeo
add(S["swish"], 23.26, 0.45)                                 # la cámara baja
for i in range(22): add(S["tick"], 23.76 + i * 0.11 + 0.12, 0.22)   # cada error se tacha
add(S["click"], 27.1, 0.4)                                   # burbuja de «¿TALENTO?»
for k in range(5): add(S["flip2"], 30.76 + k * 0.7 + 0.2, 0.25)    # cada trazo de práctica
add(S["click"], 33.4, 0.35); add(S["click"], 34.3, 0.35)     # aparecen los rótulos
add(S["close"], 35.84, 0.7); add(S["glitch1"], 35.86, 0.4)   # se tacha el «=»
for i in range(40): add(S["tick"], 38.42 + i * 0.125, 0.16)  # cada punto del camino se enciende

# mezcla: la música se aparta bajo la voz
env = np.convolve(np.abs(v), np.ones(int(SR * 0.08)) / int(SR * 0.08), "same")
on = np.clip(env / 0.04, 0, 1)
mix = v + 0.16 * mus * (1 - 0.4 * on) + 0.9 * sfx
fade = np.ones(N); fade[-int(SR * 0.8):] = np.linspace(1, 0, int(SR * 0.8)); mix *= fade
mix = np.tanh(mix * 1.05) / 1.05
st = np.stack([mix, mix], 1)
wavfile.write("public/b3talento/mix_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
print("ok")
