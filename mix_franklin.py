"""Música y efectos sintetizados para «¿Qué es el efecto Ben Franklin?» (stickman, 49 s) y mezcla con la voz.
Paleta del estilo: pizzicato que camina, kalimba/celesta en los gestos, glockenspiel para el pulso, vibráfono y cuerdas suaves al cierre.
Salida: public/mix_franklin_raw.wav → loudnorm -14 LUFS → public/mix_franklin.wav"""
import subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter

SR = 44100
DUR = 49.0
N = int(SR * DUR)
rng = np.random.default_rng(3)

raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "public/voz_franklin.mp3", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
voice = np.frombuffer(raw, np.float32).astype(np.float64)
v = np.zeros(N); v[: min(N, len(voice))] = voice[:N]

mus = np.zeros(N)
sfx = np.zeros(N)


def tt(d):
    return np.arange(int(SR * d)) / SR


def add(buf, x, t, g=1.0):
    i = int(t * SR)
    if i < 0:
        x = x[-i:]; i = 0
    if i >= N:
        return
    j = min(N, i + len(x))
    buf[i:j] += g * x[: j - i]


def lp(x, f):
    b, a = butter(2, f / (SR / 2)); return lfilter(b, a, x)


def bp(x, lo, hi):
    b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], "band"); return lfilter(b, a, x)


def pizz(f, g=0.3):
    t = tt(0.5)
    return g * lp(np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) + 0.25 * np.sin(6 * np.pi * f * t), 1800) * np.exp(-t * 10)


def kalimba(f, g=0.18):
    t = tt(1.0)
    return g * (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 14)) * np.exp(-t * 4.5)


def celesta(f, g=0.14):
    t = tt(1.2)
    return g * (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * 2 * f * t) + 0.15 * np.sin(2 * np.pi * 4.2 * f * t)) * np.exp(-t * 3.2)


def glock(f, g=0.12):
    t = tt(1.4)
    return g * (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)) * np.exp(-t * 2.5)


def vib(f, d=2.5, g=0.1):
    t = tt(d)
    return g * np.sin(2 * np.pi * f * t) * (1 + 0.25 * np.sin(2 * np.pi * 5.5 * t)) * np.exp(-t * 1.0)


def pad(freqs, d, g=0.05):
    t = tt(d)
    x = sum(np.sin(2 * np.pi * f * t + np.sin(2 * np.pi * 0.3 * t)) + 0.3 * np.sin(2 * np.pi * 2 * f * t) for f in freqs) / len(freqs)
    e = np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.8)
    return g * x * e


def blip(f0=600, g=0.15):
    t = tt(0.09); f = f0 + 700 * t / 0.09
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 35)


def tap(g=0.35):
    t = tt(0.12)
    return g * lp(rng.standard_normal(len(t)), 1200) * np.exp(-t * 60) + g * 0.6 * np.sin(2 * np.pi * 180 * t) * np.exp(-t * 40)


def air(d=0.4, g=0.12):
    n = rng.standard_normal(int(SR * d)); t = tt(d)
    return g * bp(n, 800, 5000) * np.sin(np.pi * t / d) ** 2


def sweep(d=0.7, g=0.1):
    n = rng.standard_normal(int(SR * d)); t = tt(d)
    out = np.zeros_like(n)
    for i, c in enumerate(np.array_split(np.arange(len(n)), 10)):
        f = 500 * 1.3 ** i
        out[c] = bp(n, f, f * 2)[c]
    return g * out * np.sin(np.pi * t / d) ** 2


def thud(g=0.4):
    t = tt(0.25)
    return g * np.tanh(2 * np.sin(2 * np.pi * (60 + 60 * np.exp(-t * 30)) * t) * np.exp(-t * 16))


def marimba(f, g=0.16):
    t = tt(0.6)
    return g * (np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 30)) * np.exp(-t * 8)


# ---------- música: pizzicato que camina (92 bpm) + pad ----------
BPM = 92; B = 60 / BPM
C, F, G, Am = 130.8, 174.6, 196.0, 220.0
prog = [C, Am, F, G]
t = 0.0; bar = 0
while t < 47.5:
    root = prog[bar % 4]
    for k, m in enumerate([1, 1.5, 2, 1.5]):
        if not (29.82 <= t + k * B < 31.2):  # parón en «¿Por qué?»
            add(mus, pizz(root * m * (0.5 if k == 0 else 1), 0.22 if k == 0 else 0.13), t + k * B)
    add(mus, pad([root * 2, root * 2.52, root * 3], 4 * B + 0.4, 0.035), t)
    t += 4 * B; bar += 1
# acorde final
add(mus, vib(523.3, 3.0, 0.12), 47.4); add(mus, vib(659.3, 3.0, 0.1), 47.45); add(mus, vib(784.0, 3.0, 0.09), 47.5)
add(mus, pad([261.6, 329.6, 392.0], 1.8, 0.06), 47.2)

# ---------- efectos sobre los gestos ----------
add(sfx, air(0.35, 0.12), 3.85); add(sfx, kalimba(784, 0.2), 4.2)               # gira y extiende la mano
add(sfx, celesta(523.3, 0.12), 6.35); add(sfx, celesta(659.3, 0.12), 6.6)      # EFECTO / BEN FRANKLIN
add(sfx, celesta(392, 0.1), 9.5); add(sfx, celesta(523.3, 0.1), 9.7)           # HACE CASI 300 AÑOS
add(sfx, blip(700, 0.12), 12.9)                                                # ¡Buenos días!
add(sfx, blip(300, 0.1), 14.5)                                                 # …
add(sfx, blip(500, 0.12), 16.3)                                                # regalo
add(sfx, thud(0.3), 17.3); add(sfx, thud(0.25), 17.5)                          # tachado
add(sfx, blip(800, 0.14), 18.85); add(sfx, kalimba(880, 0.18), 18.9)           # aparece el libro
add(sfx, air(0.5, 0.1), 19.8); add(sfx, kalimba(1046.5, 0.16), 20.4)           # viaja a Franklin
add(sfx, air(0.6, 0.1), 21.7); add(sfx, kalimba(784, 0.16), 22.4)              # vuelve
add(sfx, glock(1318.5, 0.12), 22.6)                                            # nota de gracias
add(sfx, blip(650, 0.12), 24.8); add(sfx, blip(750, 0.12), 25.7)               # ¿Qué tal? / ¡Muy bien!
add(sfx, tap(0.3), 28.0)                                                       # se dan la mano
for i, f in enumerate([523.3, 659.3, 784.0, 1046.5]):                          # el pulso recorre los brazos
    add(sfx, glock(f, 0.1), 28.3 + i * 0.15)
add(sfx, sweep(0.6, 0.08), 28.3)
add(sfx, air(0.9, 0.12), 29.8)                                                 # empuje hacia la cabeza
add(sfx, blip(500, 0.12), 30.0)                                                # ?
add(sfx, celesta(659.3, 0.1), 31.5)                                            # pensamiento
add(sfx, kalimba(587.3, 0.14), 33.2); add(sfx, kalimba(784, 0.16), 34.6)       # ¿le ayudé? → me cae bien
add(sfx, celesta(392, 0.12), 38.1)                                             # 1969
for i in range(6):
    add(sfx, marimba(523.3 * (1 + 0.125 * i), 0.1), 37.8 + i * 0.12)           # aparecen las figuras
add(sfx, sweep(0.8, 0.07), 39.7)                                               # crecen las barras
add(sfx, kalimba(1046.5, 0.14), 43.6)                                          # lápiz
add(sfx, glock(1568, 0.1), 44.4)                                               # ✓
add(sfx, blip(400, 0.12), 44.8); add(sfx, thud(0.3), 45.3)                     # sofá ✗
add(sfx, air(0.35, 0.1), 46.0); add(sfx, kalimba(880, 0.16), 46.3)             # señala

# ---------- mezcla: la música se aparta bajo la voz ----------
venv = np.abs(v)
k = int(SR * 0.08); venv = np.convolve(venv, np.ones(k) / k, "same")
duck = 1 - 0.6 * np.clip(venv / 0.04, 0, 1)
mus_d = mus * duck
# hueco en 300 Hz–4 kHz de la música cuando habla la voz
mid = bp(mus_d, 300, 4000)
mus_d = mus_d - 0.5 * mid * np.clip(venv / 0.04, 0, 1)
sfx_d = sfx * (1 - 0.35 * np.clip(venv / 0.04, 0, 1))
mix = v * 1.0 + mus_d * 0.9 + sfx_d * 0.9
fade = np.ones(N); fade[-int(SR * 0.6):] = np.linspace(1, 0, int(SR * 0.6)); mix *= fade
mix = np.tanh(mix * 1.1) / 1.1
st = np.stack([mix, mix], 1)
wavfile.write("public/mix_franklin_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
print("ok")
