"""Música y efectos sintetizados para la prueba ¿Mito o verdad? (13,5 s, 120 bpm, sin voz).
Salida: public/mix_mitotest.wav (normalizar con loudnorm -14 LUFS)."""
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter

SR = 44100
DUR = 13.5
N = int(SR * DUR)
BEAT = 0.5
mus = np.zeros(N)
sfx = np.zeros(N)
rng = np.random.default_rng(7)


def tt(d):
    return np.arange(int(SR * d)) / SR


def add(buf, x, t):
    i = int(t * SR)
    if i >= N:
        return
    j = min(N, i + len(x))
    buf[i:j] += x[: j - i]


def env(d, a=0.005, r=None):
    t = tt(d)
    e = np.minimum(1, t / a)
    return e * (np.exp(-t / r) if r else 1)


def bp(x, lo, hi):
    b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], "band")
    return lfilter(b, a, x)


def lp(x, f):
    b, a = butter(2, f / (SR / 2))
    return lfilter(b, a, x)


def kick(g=0.9):
    t = tt(0.35)
    f = 50 + 120 * np.exp(-t * 30)
    return g * np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9))


def hat(g=0.18):
    return g * bp(rng.standard_normal(int(SR * 0.05)), 7000, 12000) * env(0.05, 0.001, 0.012)


def snare(g=0.4):
    n = bp(rng.standard_normal(int(SR * 0.2)), 1200, 6000) * env(0.2, 0.001, 0.05)
    t = tt(0.2)
    return g * (n + 0.5 * np.sin(2 * np.pi * 190 * t) * np.exp(-t * 25))


def saw(f, d, det=0.006):
    t = tt(d)
    return sum(2 * ((t * f * (1 + k * det)) % 1) - 1 for k in (-1, 0, 1)) / 3


def brass(freqs, d=0.45, g=0.22):
    x = sum(saw(f, d) for f in freqs) / len(freqs)
    t = tt(d)
    out = np.zeros_like(x)
    # filtro que se cierra
    for i, c in enumerate(np.array_split(np.arange(len(x)), 12)):
        fc = 4000 * np.exp(-i * 0.25) + 500
        out[c] = lp(x, fc)[c]
    return g * out * env(d, 0.01, 0.18)


def pluck(f, d=0.3, g=0.2):
    t = tt(d)
    return g * (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 9)


def bass(f, d=0.45, g=0.35):
    t = tt(d)
    return g * np.tanh(1.5 * (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t))) * env(d, 0.005, 0.2)


def tick(f=1800, g=0.35):
    t = tt(0.06)
    return g * np.sin(2 * np.pi * f * t) * np.exp(-t * 80)


def pop(g=0.3, f0=500):
    t = tt(0.12)
    f = f0 + 900 * t / 0.12
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 30)


def whoosh(d=0.35, g=0.25):
    n = rng.standard_normal(int(SR * d))
    t = tt(d)
    e = np.sin(np.pi * t / d) ** 2
    return g * bp(n, 600, 5000) * e


def buzz(d=0.25, g=0.3):
    t = tt(d)
    x = np.sign(np.sin(2 * np.pi * 110 * t)) + 0.5 * np.sign(np.sin(2 * np.pi * 165 * t))
    return g * lp(x, 2500) * env(d, 0.003, 0.15)


def crash(g=0.3):
    return g * bp(rng.standard_normal(int(SR * 1.4)), 3000, 14000) * env(1.4, 0.002, 0.45)


def ding(f=1320, g=0.25):
    t = tt(0.9)
    return g * (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t * 4)


def stamp(g=0.8):
    t = tt(0.3)
    return g * np.tanh(3 * np.sin(2 * np.pi * (70 + 80 * np.exp(-t * 40)) * t) * np.exp(-t * 14)) + lp(rng.standard_normal(len(t)), 900) * 0.3 * np.exp(-t * 30)


C, F, G, Am = [261.6, 329.6, 392.0], [349.2, 440.0, 523.3], [392.0, 493.9, 587.3], [440.0, 523.3, 659.3]

# ---- intro (0–2.5): fanfarria, pops del logo ----
add(mus, brass([c * 1 for c in C], 0.5, 0.28), 0.18)
add(mus, brass([c * 1.335 for c in C], 0.6, 0.28), 0.7)
add(mus, brass([c * 1.5 for c in C], 1.2, 0.3), 1.2)
for i in range(13):
    add(sfx, pop(0.12, 500 + i * 40), 0.2 + i * 0.045)
add(sfx, pop(0.22, 300), 1.0)
for b in range(5):
    add(mus, kick(0.6), b * BEAT)
add(mus, snare(0.25) * 0, 0)
# redoble hacia el corte
for i in range(8):
    add(mus, snare(0.12 + i * 0.03), 2.0 + i * 0.0625)

# ---- corte 2.5: whoosh + destello + crash ----
add(sfx, whoosh(0.3, 0.3), 2.35)
add(mus, crash(0.25), 2.5)
add(mus, brass(C, 0.4, 0.25), 2.5)

# ---- ronda 1: loop de concurso (2.5–5.5), parón con tic-tac (5.5–7), golpe y vuelve ----
prog = [C, F, G, C, Am, F, G, C]
for bar in range(0, 6):
    t0 = 2.5 + bar * 2
    if t0 >= 12.5:
        break
    ch = prog[bar % len(prog)]
    for b in range(4):
        tb = t0 + b * BEAT
        if 5.5 <= tb < 7.0 or tb >= 12.5:
            continue
        add(mus, kick(0.7), tb)
        add(mus, hat(), tb + BEAT / 2)
        if b % 2 == 1:
            add(mus, snare(0.3), tb)
        add(mus, bass(ch[0] / 4, 0.4), tb)
        add(mus, bass(ch[0] / 2, 0.2, 0.2), tb + BEAT / 2)
    for k, tb in enumerate(np.arange(t0, t0 + 2, 0.25)):
        if 5.5 <= tb < 7.0 or tb >= 12.5:
            continue
        add(mus, pluck(ch[k % 3] * 2, 0.25, 0.08), tb)

add(sfx, pop(0.25, 300), 3.5)   # tarjeta RONDA 1 sale / placa
add(sfx, pop(0.25, 400), 3.5)
for i, tb in enumerate([3.7, 4.05, 4.4]):  # interrogantes
    add(sfx, pop(0.12, 700 + i * 150), tb)
# cuenta atrás
for i, tb in enumerate([5.5, 6.0, 6.5]):
    add(sfx, tick(1500 + 300 * i, 0.4), tb)
    add(sfx, tick(750 + 150 * i, 0.25), tb)
# pulsador + sello MITO
add(sfx, buzz(0.22, 0.28), 6.82)
add(sfx, stamp(0.9), 7.0)
add(mus, crash(0.32), 7.0)
add(mus, brass([c * 1.5 for c in G], 0.7, 0.3), 7.0)
add(sfx, ding(1320, 0.18), 7.15)
add(sfx, ding(1760, 0.15), 7.3)
# datos del inserto
add(sfx, pop(0.22, 450), 9.0)
add(sfx, pop(0.22, 550), 10.4)
add(sfx, ding(2093, 0.12), 10.7)  # sol
# corte a ronda 2
add(sfx, whoosh(0.3, 0.3), 12.35)
add(mus, crash(0.22), 12.5)
add(mus, brass([c * 1.335 for c in C], 0.6, 0.25), 12.5)
for b in range(2):
    add(mus, kick(0.6), 12.5 + b * BEAT)

mix = mus * 0.8 + sfx * 0.9
mix = np.tanh(mix * 1.2) / 1.2
fade = np.ones(N)
fade[-int(SR * 0.3):] = np.linspace(1, 0, int(SR * 0.3))
mix *= fade
st = np.stack([mix, mix], 1)
wavfile.write("public/mix_mitotest_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
print("ok")
