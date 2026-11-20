# "¿Te despiertas a las 3?": música + efectos sintetizados + voz -> /tmp/mix3_raw.wav (48 kHz)
# Uso:
#   ffmpeg -y -i public/voz_3am.mp3 -ac 1 -ar 48000 -f f32le /tmp/voz3_48.raw
#   python3 mix_3am.py
#   ffmpeg -y -i /tmp/mix3_raw.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 public/mix_3am.wav
import numpy as np, wave, sys
from scipy.signal import lfilter

SR = 48000; DUR = 46.6; N = int(SR * DUR)
src = sys.argv[1] if len(sys.argv) > 1 else '/tmp/voz3_48.raw'
dst = sys.argv[2] if len(sys.argv) > 2 else '/tmp/mix3_raw.wav'
v = np.fromfile(src, dtype=np.float32); v = np.pad(v, (0, max(0, N - len(v))))[:N]
rng = np.random.default_rng(3)

def env(n, a, d):
    x = np.arange(n) / SR; return np.minimum(1, x / max(a, 1e-4)) * np.exp(-x / d)
def tri(f, x): return 2 * np.abs(2 * ((x * f) % 1) - 1) - 1
def lp(x, k): return lfilter([k], [1, k - 1], x)
def P(*s):
    n = max(len(a) for a in s); return sum(np.pad(a, (0, n - len(a))) for a in s)
mus = np.zeros(N); sfx = np.zeros(N)
def add(buf, sig, at):
    i = int(at * SR)
    if i >= N: return
    j = min(N, i + len(sig)); buf[i:j] += sig[:j - i]
mf = lambda m: 440 * 2 ** ((m - 69) / 12)

def pluck(fr, d=1.2, g=0.2, bright=0.5):
    """cuerda pulsada (Karplus-Strong): laúd para la escena de época"""
    n = int(d * SR); p = max(2, int(SR / fr)); buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]; buf[i % p] = 0.996 * (bright * buf[i % p] + (1 - bright) * buf[(i + 1) % p])
    return g * out * np.minimum(1, (n - np.arange(n)) / (0.05 * SR))

def pad_bar(ch, t0, bar, vol, octave=0):
    n = int(bar * SR); x = np.arange(n) / SR
    s = sum(tri(mf(m + octave), x) + 0.5 * tri(mf(m + octave) * 1.003, x) for m in ch) / len(ch)
    add(mus, s * np.minimum(1, x / 0.4) * np.minimum(1, (bar - x) / 0.3) * vol, t0)

# ---- música ----
EPOCA, HOY, TRUCO, ERROR = 4.3, 18.2, 37.3, 29.5
night = {'Am': [57, 60, 64], 'F': [53, 57, 60], 'C': [48, 52, 55, 60], 'G': [55, 59, 62]}
# noche actual: pad grave + campanitas
bar = 4 * 60 / 80
t = 0.0; k = 0
while t < DUR:
    seg_old = EPOCA <= t < HOY
    if not seg_old and t < TRUCO:
        ch = night[['Am', 'F', 'C', 'G'][k % 4]]
        pad_bar(ch, t, bar, 0.09, -12)
        for j, m in enumerate([ch[-1] + 12, ch[1] + 12]):
            nn = int(1.4 * SR); xx = np.arange(nn) / SR
            add(mus, 0.045 * np.sin(2 * np.pi * mf(m) * xx) * env(nn, 0.01, 0.6), t + j * bar / 2)
    t += bar; k += 1
# época: laúd en re menor, arpegios tranquilos
lute = [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 61]]
beat = 60 / 84; t = EPOCA + 0.1; k = 0
while t < HOY - 0.4:
    ch = lute[(k // 8) % 4]; m = ch[[0, 2, 1, 3, 2, 3, 1, 2][k % 8]]
    add(mus, pluck(mf(m), 1.4, 0.16 if k % 8 else 0.2, 0.5), t)
    if k % 8 == 0: add(mus, pluck(mf(ch[0] - 12), 2.4, 0.18, 0.5), t)
    t += beat / 2; k += 1
# el truco: tonalidad mayor, pizzicato alegre pero suave
happy = [[48, 55, 60, 64], [53, 57, 60, 65], [55, 59, 62, 67], [48, 55, 60, 64]]
beat = 60 / 96; t = TRUCO + 0.2; k = 0
while t < DUR - 0.6:
    ch = happy[(k // 8) % 4]
    pad_bar(ch, t, beat * 8, 0.05, 0) if k % 8 == 0 else None
    add(mus, pluck(mf(ch[[1, 2, 3, 2][k % 4]] + 12), 0.6, 0.09, 0.6), t)
    if k % 4 == 0: add(mus, pluck(mf(ch[0] - 12), 1.2, 0.14, 0.5), t)
    t += beat / 2; k += 1
# tensión del error: zumbido grave que sube + tic-tac
n = int((TRUCO - ERROR) * SR); x = np.arange(n) / SR
fr = 55 * (1 + 0.25 * x / x[-1])
add(mus, 0.06 * np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.minimum(1, x / 1.5) * np.minimum(1, (x[-1] - x) / 0.3), ERROR)
mus = lp(mus, 0.3)
# compresión ante la voz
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
def tick(g=0.08):
    n = int(0.03 * SR); return g * lp(noise(n), 0.5) * env(n, 0.0005, 0.006)
def beep(g=0.12, fr=1000, d=0.12):
    n = int(d * SR); return g * np.sign(np.sin(2 * np.pi * fr * np.arange(n) / SR)) * env(n, 0.002, 0.2)
def creak(d=0.9, g=0.12):
    n = int(d * SR); x = np.arange(n) / SR; f = 180 + 120 * np.sin(2 * np.pi * 1.3 * x)
    s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * x))
    return g * lp(s, 0.15) * np.sin(np.pi * x / d)
def snore(d=0.9, g=0.25):
    n = int(d * SR); x = np.arange(n) / SR
    s = lp(noise(n), 0.02) * (0.6 + 0.4 * np.sin(2 * np.pi * 32 * x)) * np.sin(np.pi * x / d) ** 2
    return g * s / (np.abs(s).max() + 1e-6)
def sparkle(g=0.1):
    return P(*[np.pad(bell(1568 * 2 ** (k / 6), 0.5, g), (int(k * 0.05 * SR), 0)) for k in range(6)])

for k in range(4): add(sfx, tick(0.1), 0.5 + k * 1.0); add(sfx, tick(0.06), 1.0 + k * 1.0)   # tic-tac del gancho
add(sfx, beep(0.06, 900, 0.08), 2.1); add(sfx, beep(0.06, 900, 0.08), 2.3)                   # 3:00 parpadea
add(sfx, P(whoosh(0.6, 0.3), sparkle(0.05)), 4.1)                                             # al pasado
add(sfx, P(thump(0.45), pop(0.2)), 4.5)                                                      # sello
add(sfx, bell(880, 0.9, 0.08), 9.2)                                                           # 1er sueño
n = int(0.4 * SR); add(sfx, 0.12 * lp(noise(n), 0.05) * env(n, 0.05, 0.12), 10.46)            # vela: fuuu
add(sfx, P(pop(0.2), bell(1320, 0.7, 0.08)), 10.5)                                            # despiertos
add(sfx, bell(660, 1.0, 0.08), 12.1)                                                          # 2º sueño
add(sfx, pop(0.18), 15.05); add(sfx, pop(0.15), 15.45)                                        # bla bla
add(sfx, whoosh(0.35, 0.18), 15.9); add(sfx, creak(1.0, 0.1), 16.05)                          # puerta
add(sfx, P(thump(0.15), thump(0.15)[::2]), 16.3)                                              # toc toc
add(sfx, pop(0.18), 16.62); add(sfx, pop(0.15), 17.62)
add(sfx, whoosh(0.6, 0.3), 18.0)                                                              # al presente
for k in range(8): add(sfx, bell(990 - k * 70, 0.14, 0.05), 20.75 + k * 0.2)                  # se vacía el sueño profundo
add(sfx, P(thump(0.4), pop(0.25)), 24.9)                                                      # se despierta
add(sfx, P(bell(2300, 0.5, 0.12), bell(3450, 0.4, 0.07)), 26.15)                              # copa
add(sfx, snore(0.9, 0.22), 27.05)                                                             # ronquido
n = int(0.5 * SR); x = np.arange(n) / SR
add(sfx, 0.12 * np.sin(2 * np.pi * np.cumsum(500 + 700 * x) / SR) * env(n, 0.002, 0.05), 28.3) # gota
for k in range(7): add(sfx, tick(0.09 + 0.01 * k), 29.6 + k * 0.4)                            # tic-tac del error
add(sfx, whoosh(0.4, 0.22), 32.3)
for k in range(3): add(sfx, beep(0.14, 1100, 0.1), 33.58 + k * 0.18)                          # 3:07
add(sfx, thump(0.4), 33.58)
for k in range(6): add(sfx, P(pop(0.16), bell(1200 + 140 * k, 0.15, 0.04)), 34.72 + k * 0.2)  # números
cr = int(0.3 * SR); add(sfx, P(thump(0.55), 0.35 * noise(cr) * env(cr, 0.001, 0.06)), 36.4)  # se acabó
add(sfx, whoosh(0.45, 0.25), 37.2)
add(sfx, P(whoosh(0.25, 0.15), tick(0.15)), 38.2)                                            # gira el reloj
add(sfx, P(bell(1046, 0.7, 0.14), bell(1318, 0.7, 0.1)), 38.5)                               # check
add(sfx, P(thump(0.25), tick(0.12)), 39.25)                                                  # móvil boca abajo
add(sfx, P(bell(1318, 0.7, 0.14), bell(1568, 0.7, 0.1)), 39.45)
for k in range(10): add(sfx, tick(0.07), 40.6 + k * 0.17)                                     # temporizador
add(sfx, bell(1760, 0.5, 0.08), 42.25)
add(sfx, whoosh(0.4, 0.22), 42.3)
add(sfx, P(bell(1046, 0.8, 0.14), bell(1568, 0.8, 0.1)), 43.7)                               # check aburrido
add(sfx, sparkle(0.09), 44.6)                                                                 # tatarabuelo
add(sfx, P(pop(0.2), bell(2093, 0.6, 0.1)), 45.2)                                             # guiño

mix = v + mus * 0.9 + sfx * 0.8
mix = np.tanh(mix * 1.1) / 1.1
mix[-int(0.5 * SR):] *= np.linspace(1, 0, int(0.5 * SR))
st = np.stack([mix, mix], 1)
w = wave.open(dst, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((np.clip(st, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
print("ok", float(np.abs(mix).max()))
