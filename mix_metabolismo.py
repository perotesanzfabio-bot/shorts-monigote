# "Tu metabolismo NO se ralentiza a los 30": música + efectos sintetizados + voz (48 kHz)
# Uso:
#   ffmpeg -y -i public/voz_metabolismo.mp3 -ac 1 -ar 48000 -f f32le /tmp/vozm_48.raw
#   python3 mix_metabolismo.py /tmp/vozm_48.raw /tmp/mixm_raw.wav
#   ffmpeg -y -i /tmp/mixm_raw.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 public/mix_metabolismo.wav
import numpy as np, wave, sys
from scipy.signal import lfilter

SR = 48000; DUR = 48.2; N = int(SR * DUR)
src = sys.argv[1] if len(sys.argv) > 1 else '/tmp/vozm_48.raw'
dst = sys.argv[2] if len(sys.argv) > 2 else '/tmp/mixm_raw.wav'
v = np.fromfile(src, dtype=np.float32); v = np.pad(v, (0, max(0, N - len(v))))[:N]
rng = np.random.default_rng(5)

def env(n, a, d):
    x = np.arange(n) / SR; return np.minimum(1, x / max(a, 1e-4)) * np.exp(-x / d)
def tri(f, x): return 2 * np.abs(2 * ((x * f) % 1) - 1) - 1
def lp(x, k): return lfilter([k], [1, k - 1], x)
def hp(x, k): return x - lp(x, k)
def P(*s):
    n = max(len(a) for a in s); return sum(np.pad(a, (0, n - len(a))) for a in s)
mus = np.zeros(N); sfx = np.zeros(N)
def add(buf, sig, at):
    i = int(at * SR)
    if i >= N or i < 0: return
    j = min(N, i + len(sig)); buf[i:j] += sig[:j - i]
mf = lambda m: 440 * 2 ** ((m - 69) / 12)
def noise(n): return rng.standard_normal(n)

def pluck(fr, d=1.0, g=0.2, bright=0.5):
    n = int(d * SR); p = max(2, int(SR / fr)); buf = rng.uniform(-1, 1, p); out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]; buf[i % p] = 0.996 * (bright * buf[i % p] + (1 - bright) * buf[(i + 1) % p])
    return g * out * np.minimum(1, (n - np.arange(n)) / (0.05 * SR))
def pad(ch, t0, d, vol, octave=0):
    n = int(d * SR); x = np.arange(n) / SR
    s = sum(tri(mf(m + octave), x) + 0.5 * tri(mf(m + octave) * 1.003, x) for m in ch) / len(ch)
    add(mus, s * np.minimum(1, x / 0.4) * np.minimum(1, (d - x) / 0.3) * vol, t0)
def bell(fr, d=0.6, g=0.2):
    n = int(d * SR); x = np.arange(n) / SR
    return g * (np.sin(2 * np.pi * fr * x) + 0.5 * np.sin(2 * np.pi * fr * 2.76 * x)) * env(n, 0.002, d / 4)
def plonk(fr, d=0.5, g=0.15, idx=1.0):
    """sine + FM con puerta de paso bajo (sonificación de la curva)"""
    n = int(d * SR); x = np.arange(n) / SR; e = env(n, 0.002, d / 5)
    return g * np.sin(2 * np.pi * fr * x + idx * e * np.sin(2 * np.pi * fr * 2 * x)) * e
def kick(g=0.5):
    n = int(0.3 * SR); x = np.arange(n) / SR; f = 45 + 90 * np.exp(-x / 0.03)
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.09)
def thump(g=0.5):
    n = int(0.3 * SR); x = np.arange(n) / SR; f = 40 + 70 * np.exp(-x / 0.04)
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.08)
def pop(g=0.25, f0=400):
    n = int(0.12 * SR); x = np.arange(n) / SR; f = f0 + 900 * np.exp(-x / 0.02)
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.04)
def tick(g=0.08):
    n = int(0.03 * SR); return g * lp(noise(n), 0.5) * env(n, 0.0005, 0.006)
def hat(g=0.05):
    n = int(0.05 * SR); return g * hp(noise(n), 0.3) * env(n, 0.0005, 0.012)
def snare(g=0.15):
    n = int(0.15 * SR); return g * (0.7 * hp(noise(n), 0.2) + 0.3 * np.sin(2 * np.pi * 190 * np.arange(n) / SR)) * env(n, 0.001, 0.04)
def whoosh(d=0.45, g=0.25):
    n = int(d * SR); x = np.arange(n) / SR; s = lp(noise(n), 0.08)
    return g * s * np.sin(np.pi * x / d) ** 2 / (np.abs(s).max() + 1e-6)
def sparkle(g=0.1):
    return P(*[np.pad(bell(1568 * 2 ** (k / 6), 0.5, g), (int(k * 0.05 * SR), 0)) for k in range(6)])
def beep(g=0.1, fr=1800, d=0.07):
    n = int(d * SR); return g * np.sin(2 * np.pi * fr * np.arange(n) / SR) * env(n, 0.002, 0.05)
def scratch(g=0.3):
    n = int(0.35 * SR); x = np.arange(n) / SR; f = 900 * (1 + np.sin(2 * np.pi * 5 * x))
    return g * lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * noise(n) * 0.5, 0.3) * np.sin(np.pi * x / 0.35)
def pencil(d=0.3, g=0.05):
    n = int(d * SR); return g * hp(noise(n), 0.5) * (0.6 + 0.4 * np.sin(2 * np.pi * 14 * np.arange(n) / SR))
def crash(g=0.5):
    n = int(1.2 * SR); return g * hp(noise(n), 0.15) * env(n, 0.001, 0.35)

# ---------------- música ----------------
# 0–6.6: el espejo. Pad triste y reloj de pared
for i, ch in enumerate([[57, 60, 64], [53, 57, 60]]): pad(ch, i * 3.3, 3.4, 0.08, -12)
for k in range(12): add(mus, tick(0.05), 0.3 + k * 0.5)
# 6.6–14.9: el estudio. Pulso curioso en re menor (pizzicato + bajo)
beat = 60 / 100; t = 6.7; k = 0
inv = [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 61]]
while t < 14.8:
    ch = inv[(k // 8) % 4]
    add(mus, pluck(mf(ch[[1, 3, 2, 3][k % 4]] + 12), 0.5, 0.08, 0.6), t)
    if k % 4 == 0: add(mus, pluck(mf(ch[0] - 12), 1.0, 0.16, 0.5), t)
    if k % 2 == 0: add(mus, hat(0.03), t)
    t += beat / 2; k += 1
# 14.9–18.6: la fila de edades. Marimba que sube
for i in range(6): add(mus, plonk(mf([60, 64, 67, 72, 76, 79][i]), 0.6, 0.12, 1.5), 14.95 + i * 0.1)
beat = 60 / 100; t = 15.0; k = 0
while t < 18.5:
    ch = [[48, 55, 60, 64], [53, 57, 60, 65]][(k // 8) % 2]
    add(mus, pluck(mf(ch[[1, 2, 3, 2][k % 4]] + 12), 0.5, 0.07, 0.6), t)
    if k % 4 == 0: add(mus, pluck(mf(ch[0] - 12), 1.0, 0.14, 0.5), t)
    t += beat / 2; k += 1
# 18.6–20.16: redoble; 20.16 revelación
t = 18.75
while t < 20.1:
    add(mus, snare(0.05 + 0.08 * (t - 18.75) / 1.35), t); t += 0.05
add(mus, P(kick(0.5), sparkle(0.08)), 20.16)
pad([60, 64, 67, 72], 20.2, 2.6, 0.06, 0)
n = int(1.2 * SR); x = np.arange(n) / SR
add(mus, 0.05 * np.sin(2 * np.pi * np.cumsum(400 + 500 * x / x[-1]) / SR) * np.minimum(1, x / 0.1) * np.minimum(1, (x[-1] - x) / 0.1), 21.36)  # la barra sube
# 22.85–26.9: cámara térmica. Música fría y escasa (glock) sobre el zumbido del ventilador
for i, m in enumerate([76, 79, 83, 79, 76, 72, 74]): add(mus, bell(mf(m), 1.0, 0.04), 23.0 + i * 0.55)
pad([64, 71, 76], 25.46, 1.4, 0.06, -12)   # acorde cálido del veredicto
# 26.9–30.95: la curva. Sonificación: cada marca suena con la altura de su valor
def tee(a):
    if a <= 1: return 100 + 50 * np.sin(np.pi / 2 * a)
    if a <= 20: return 100 + 50 * np.exp(-(a - 1) / 5.2) - 50 * np.exp(-19 / 5.2) * ((a - 1) / 19)
    if a <= 60: return 100
    return 100 * (1 - 0.007 * (a - 60))
marks = [(27.1 + 0.05 * i, i / 6) for i in range(7)] + [(27.45 + 0.07 * i, 1 + i * 19 / 9) for i in range(10)] + \
        [(27.62 + 0.1 * i, 20 + i * 40 / 9) for i in range(10)] + [(28.85 + 0.08 * i, 60 + i * 35 / 8) for i in range(9)]
for at, a in marks:
    val = tee(a); m = 60 + (val - 100) * 0.36
    add(mus, plonk(mf(m), 0.35, 0.07, 0.5 + (val - 60) / 60), at)
pad([57, 64, 69], 29.4, 1.6, 0.05, -12)
# 30.95–34.7: "¿qué ha cambiado?" pregunta
add(mus, P(pluck(mf(62), 0.8, 0.12), pluck(mf(65), 0.8, 0.1)), 32.0); add(mus, pluck(mf(68), 1.2, 0.13), 33.2)
# 34.7–39.3: sofá. Bajo perezoso
beat = 60 / 76; t = 34.8; k = 0
while t < 39.2:
    add(mus, pluck(mf([41, 41, 44, 46][k % 4]), 1.2, 0.18, 0.4), t)
    if k % 2: add(mus, hat(0.025), t)
    t += beat; k += 1
# 39.3–47.6: la solución. Pizzicato alegre en do mayor con bombo
happy = [[48, 55, 60, 64], [53, 57, 60, 65], [55, 59, 62, 67], [48, 55, 60, 64]]
beat = 60 / 112; t = 39.4; k = 0
while t < 46.4:
    ch = happy[(k // 8) % 4]
    if k % 8 == 0: pad(ch, t, beat * 4, 0.045, 0)
    add(mus, pluck(mf(ch[[1, 2, 3, 2][k % 4]] + 12), 0.5, 0.085, 0.6), t)
    if k % 4 == 0: add(mus, P(pluck(mf(ch[0] - 12), 1.0, 0.14, 0.5), kick(0.25)), t)
    if k % 2 == 1: add(mus, hat(0.03), t)
    t += beat / 2; k += 1
pad([48, 55, 60, 64, 67, 72], 46.5, 1.7, 0.09, 0)   # acorde final tras el golpe
mus = lp(mus, 0.32)
# compresión ante la voz
w8 = int(0.08 * SR)
venv = np.convolve(np.abs(v), np.ones(w8) / w8, mode='same')
duck = 1 - 0.55 * np.clip(venv / 0.03, 0, 1)
w12 = int(0.12 * SR); mus *= np.convolve(duck, np.ones(w12) / w12, mode='same')

# ---------------- efectos ----------------
add(sfx, scratch(0.25), 4.7)                                         # "te han mentido"
add(sfx, P(thump(0.5), pop(0.22)), 5.26)                             # sello MITO
add(sfx, whoosh(0.5, 0.3), 6.45)                                     # al mapa
add(sfx, P(thump(0.3), pop(0.18)), 6.96)                             # 2021
for i in range(29): add(sfx, pop(0.07, 700 + 25 * i), 8.42 + (10 + i * 1.3) / 30)   # 29 puntos
for i in range(6): add(sfx, P(pop(0.06), bell(1400 + 90 * i, 0.2, 0.03)), 10.45 + i * 0.12)  # llamitas
for i in range(16): add(sfx, pop(0.04, 500 + 40 * (i % 5)), 12.75 + i * 0.06)        # la multitud
add(sfx, whoosh(0.45, 0.25), 14.75)
for i in range(6): add(sfx, pop(0.12, 500 + 80 * i), 14.9 + i * 0.1)                 # fila
add(sfx, P(pop(0.15), bell(2093, 0.5, 0.06)), 15.4)                                 # sonajero
add(sfx, whoosh(0.4, 0.22), 18.45)
# cámara térmica: ventilador, barrido, fijación, alarma suave
n = int(4.0 * SR); x = np.arange(n) / SR
add(sfx, 0.025 * (np.sin(2 * np.pi * 120 * x) + 0.4 * lp(noise(n), 0.05)) * np.minimum(1, x / 0.2) * np.minimum(1, (x[-1] - x) / 0.2), 22.85)
n = int(1.0 * SR); x = np.arange(n) / SR
add(sfx, 0.12 * (np.sin(2 * np.pi * 60 * x) * 0.5 + (lp(noise(n), 0.05) * (1 - x) + lp(noise(n), 0.35) * x)) * np.sin(np.pi * x), 22.9)   # barrido
for at in (23.08, 24.42):
    add(sfx, beep(0.1, 1900, 0.06), at); add(sfx, beep(0.1, 2400, 0.06), at + 0.08)
    for i in range(5): add(sfx, tick(0.05), at + 0.18 + i * 0.04)
add(sfx, P(beep(0.08, 1200, 0.15), beep(0.08, 1500, 0.15)), 25.46)
add(sfx, P(whoosh(0.35, 0.2), pencil(0.2, 0.04)), 26.85)            # papel
for at, _a in marks[::2]: add(sfx, pencil(0.08, 0.03), at)
add(sfx, whoosh(0.4, 0.22), 30.85)
add(sfx, pop(0.15), 33.16); add(sfx, pop(0.12), 33.3); add(sfx, pop(0.12), 33.45)   # interrogantes
add(sfx, whoosh(0.35, 0.2), 34.6)
add(sfx, P(thump(0.25), pop(0.15)), 35.0)                                          # sofá (cojín)
n = int(0.6 * SR); x = np.arange(n) / SR
add(sfx, 0.1 * np.sin(2 * np.pi * np.cumsum(500 - 300 * x / x[-1]) / SR) * env(n, 0.01, 0.4), 36.1)   # músculo se desinfla
add(sfx, P(bell(2300, 0.5, 0.1), bell(3450, 0.4, 0.06)), 37.62)                    # chin chin
n = int(0.5 * SR); add(sfx, 0.05 * lp(noise(n), 0.1) * env(n, 0.02, 0.15), 37.75)  # espuma
add(sfx, P(sparkle(0.09), whoosh(0.3, 0.15)), 39.5)                                # buena noticia
for i in range(6): add(sfx, P(thump(0.12), tick(0.06)), 42.35 + i * 0.235)         # pasos
add(sfx, P(bell(1046, 0.7, 0.12), bell(1318, 0.7, 0.09)), 42.85)                   # check
for i in range(3): add(sfx, P(tick(0.12), bell(620, 0.15, 0.05)), 43.55 + i * 0.43) # clanc de la pesa
add(sfx, P(bell(1318, 0.7, 0.12), bell(1568, 0.7, 0.09)), 44.4)                    # check
add(sfx, whoosh(0.4, 0.25), 44.9)
add(sfx, whoosh(0.25, 0.3), 46.2)                                                  # brazo
add(sfx, P(kick(0.8), thump(0.6), crash(0.35)), 46.48)                             # ¡golpe!
for i in range(8): add(sfx, pop(0.05, 300 + 60 * i), 46.75 + i * 0.07)            # migas
add(sfx, sparkle(0.08), 46.9)

mix = v + mus * 0.9 + sfx * 0.8
mix = np.tanh(mix * 1.1) / 1.1
mix[-int(0.5 * SR):] *= np.linspace(1, 0, int(0.5 * SR))
st = np.stack([mix, mix], 1)
w = wave.open(dst, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((np.clip(st, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
print("ok", float(np.abs(mix).max()))
