# Música + efectos sintetizados + voz -> public/mix.wav (40,25 s, 48 kHz)
import numpy as np, wave
from scipy.signal import lfilter

SR = 48000; DUR = 40.25; N = int(SR * DUR)
v = np.fromfile('/tmp/voice48.raw', dtype=np.float32); v = np.pad(v, (0, max(0, N - len(v))))[:N]
rng = np.random.default_rng(1)

def env(n, a, d):
    x = np.arange(n) / SR; return np.minimum(1, x / max(a, 1e-4)) * np.exp(-x / d)
def tri(f, x): return 2 * np.abs(2 * ((x * f) % 1) - 1) - 1
def lp(x, k): return lfilter([k], [1, k - 1], x)
def P(*s):
    n = max(len(a) for a in s); return sum(np.pad(a, (0, n - len(a))) for a in s)
mus = np.zeros(N); sfx = np.zeros(N)
def add(buf, sig, at):
    i = int(at * SR); j = min(N, i + len(sig)); buf[i:j] += sig[:j - i]

# ---- música: 90 bpm, Am F C G; de noche sin batería y una octava abajo ----
beat = 60 / 90; bar = 4 * beat
roots = {'Am': [57, 60, 64], 'F': [53, 57, 60], 'C': [48, 52, 55, 60], 'G': [55, 59, 62]}
prog = ['Am', 'F', 'C', 'G']
mf = lambda m: 440 * 2 ** ((m - 69) / 12)
bed_a, bed_b = 10.9, 32.9
for b in range(int(DUR / bar) + 1):
    t0 = b * bar; ch = roots[prog[b % 4]]; dark = bed_a <= t0 + bar / 2 < bed_b
    n = int(bar * SR); x = np.arange(n) / SR; o = 12 if dark else 0
    pad = sum(tri(mf(m - o), x) + 0.5 * tri(mf(m - o) * 1.003, x) for m in ch) / len(ch)
    add(mus, pad * np.minimum(1, x / 0.4) * np.minimum(1, (bar - x) / 0.3) * (0.10 if dark else 0.08), t0)
    if not dark:
        for k in range(4):
            tb = t0 + k * beat
            if k in (0, 2):
                bn = int(0.5 * SR); xb = np.arange(bn) / SR
                add(mus, 0.22 * np.sin(2 * np.pi * mf(ch[0] - 24) * xb) * env(bn, 0.005, 0.25), tb)
                kn = int(0.25 * SR); xk = np.arange(kn) / SR; fk = 50 + 90 * np.exp(-xk / 0.03)
                add(mus, 0.35 * np.sin(2 * np.pi * np.cumsum(fk) / SR) * env(kn, 0.001, 0.09), tb)
            else:
                sn = int(0.15 * SR); add(mus, 0.06 * rng.standard_normal(sn) * env(sn, 0.001, 0.04), tb)
            hn = int(0.05 * SR); add(mus, 0.025 * np.diff(rng.standard_normal(hn + 1)) * env(hn, 0.001, 0.015), tb + beat / 2)
    else:
        for k, m in enumerate([ch[-1] + 12, ch[1] + 12]):
            nn = int(1.5 * SR); xx = np.arange(nn) / SR
            add(mus, 0.05 * np.sin(2 * np.pi * mf(m) * xx) * env(nn, 0.01, 0.6), t0 + k * 2 * beat)
mus = lp(mus, 0.25)
w8 = int(0.08 * SR)
venv = np.convolve(np.abs(v), np.ones(w8) / w8, mode='same')
duck = 1 - 0.55 * np.clip(venv / 0.03, 0, 1)
w12 = int(0.12 * SR); mus *= np.convolve(duck, np.ones(w12) / w12, mode='same')

# ---- efectos ----
def noise(n): return rng.standard_normal(n)
def whoosh(d=0.45, g=0.25):
    n = int(d * SR); x = np.arange(n) / SR; s = lp(noise(n), 0.08)
    return g * s * np.sin(np.pi * x / d) ** 2 / (np.abs(s).max() + 1e-6)
def bell(fr, d=0.6, g=0.2):
    n = int(d * SR); x = np.arange(n) / SR
    return g * (np.sin(2 * np.pi * fr * x) + 0.5 * np.sin(2 * np.pi * fr * 2.76 * x)) * env(n, 0.002, d / 4)
def thump(g=0.5):
    n = int(0.3 * SR); x = np.arange(n) / SR; f = 40 + 70 * np.exp(-x / 0.04)
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.08)
def pop(g=0.25):
    n = int(0.12 * SR); x = np.arange(n) / SR; f = 400 + 900 * np.exp(-x / 0.02)
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.04)

n = int(0.5 * SR); x = np.arange(n) / SR
sl = lp(noise(n), 0.08) * np.minimum(1, x / 0.1) * np.minimum(1, (0.5 - x) / 0.05); add(sfx, 0.25 * sl / np.abs(sl).max(), 0.7)  # jarra deslizando
add(sfx, P(bell(2300, 0.5, 0.18), bell(3450, 0.4, 0.1), thump(0.25)), 1.2)                                  # choque
for k in range(3): add(sfx, 3 * lp(noise(int(0.09 * SR)), 0.03) * env(int(0.09 * SR), 0.01, 0.03), 2.55 + k * 0.28)  # trago
add(sfx, pop(), 4.35)
add(sfx, whoosh(0.35, 0.2), 6.3); add(sfx, pop(0.3), 6.75)
for k in range(5): add(sfx, bell(900 - k * 80, 0.12, 0.06), 7.3 + k * 0.28)
for k in range(5): add(sfx, bell(600 + k * 90, 0.12, 0.06), 9.45 + k * 0.2)
add(sfx, whoosh(0.6, 0.3), 10.7)
cr = int(0.25 * SR); add(sfx, P(thump(0.5), 0.4 * noise(cr) * env(cr, 0.001, 0.05)), 17.3)               # crac
bp = int(0.12 * SR)
for k in range(3): add(sfx, 0.15 * np.sign(np.sin(2 * np.pi * 1000 * np.arange(bp) / SR)) * env(bp, 0.002, 0.2), 19.05 + k * 0.22)  # despertador
add(sfx, pop(0.3), 19.4)
for k in range(6): add(sfx, bell(820 - k * 70, 0.12, 0.05), 19.7 + k * 0.48)
add(sfx, whoosh(0.4, 0.25), 24.4); add(sfx, bell(1320, 0.8, 0.12), 25.3)
add(sfx, whoosh(0.4, 0.25), 28.65)
sc = int(0.1 * SR)
for k in range(7): add(sfx, 0.12 * lp(noise(sc), 0.4) * env(sc, 0.002, 0.04), 29.0 + k * 0.2)
add(sfx, whoosh(0.6, 0.3), 32.75)
add(sfx, P(thump(0.35), bell(1900, 0.3, 0.08)), 35.5)
add(sfx, pop(0.25), 35.95); add(sfx, P(bell(1046, 0.7, 0.16), bell(1318, 0.7, 0.12)), 36.6)
add(sfx, pop(0.25), 38.0); add(sfx, P(bell(1318, 0.9, 0.16), bell(1568, 0.9, 0.12)), 38.75)

mix = v + mus * 0.9 + sfx * 0.8
mix = np.tanh(mix * 1.1) / 1.1
mix[-int(0.3 * SR):] *= np.linspace(1, 0, int(0.3 * SR))
st = np.stack([mix, mix], 1)
w = wave.open('/tmp/mix_raw.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((np.clip(st, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
print("ok", float(np.abs(mix).max()))
