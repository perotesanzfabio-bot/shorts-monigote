# "El experimento más famoso de la psicología… estaba amañado": música + efectos sintetizados + voz (48 kHz)
# Uso:
#   ffmpeg -y -i public/voz_stanford.mp3 -ac 1 -ar 48000 -f f32le /tmp/vozs_48.raw
#   python3 mix_stanford.py /tmp/vozs_48.raw /tmp/mixs_raw.wav
#   ffmpeg -y -i /tmp/mixs_raw.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 public/mix_stanford.wav
import numpy as np, wave, sys
from scipy.signal import lfilter

SR = 48000; DUR = 44.6; N = int(SR * DUR)
src = sys.argv[1] if len(sys.argv) > 1 else '/tmp/vozs_48.raw'
dst = sys.argv[2] if len(sys.argv) > 2 else '/tmp/mixs_raw.wav'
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
def whistle(g=0.08, d=0.35):
    n = int(d * SR); x = np.arange(n) / SR; f = 2300 + 120 * np.sin(2 * np.pi * 28 * x)
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, x / 0.01) * np.minimum(1, (d - x) / 0.05)
def growl(g=0.3, d=1.0):
    n = int(d * SR); x = np.arange(n) / SR; f = 55 + 10 * np.sin(2 * np.pi * 7 * x)
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return g * lp(saw + 0.6 * noise(n) * (0.5 + 0.5 * np.sin(2 * np.pi * 13 * x)), 0.06) * np.minimum(1, x / 0.08) * np.minimum(1, (d - x) / 0.3)
def click(g=0.2):
    n = int(0.04 * SR); return P(g * hp(noise(n), 0.4) * env(n, 0.0005, 0.005), 0.5 * tick(g))
def tremolo(ch, t0, d, vol):
    n = int(d * SR); x = np.arange(n) / SR
    s = sum(tri(mf(m), x) for m in ch) / len(ch) * (0.6 + 0.4 * np.sin(2 * np.pi * 12 * x))
    add(mus, s * np.minimum(1, x / 0.2) * np.minimum(1, (d - x) / 0.1) * vol, t0)
def deflate(g=0.12, d=0.8):
    n = int(d * SR); x = np.arange(n) / SR; f = 900 * np.exp(-x / 0.3) + 120
    return g * (0.6 * np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.6 * lp(noise(n), 0.2)) * np.minimum(1, x / 0.02) * (1 - x / d)

# ---------------- música ----------------
# 0–9.45: el expediente. Dron grave en do menor, misterio
pad([48, 51, 55], 0.0, 3.2, 0.08, -12); pad([44, 48, 51, 55], 3.2, 3.0, 0.08, -12); pad([43, 47, 50, 55], 6.2, 3.3, 0.07, -12)
for i, m in enumerate([72, 75, 79, 77]): add(mus, bell(mf(m), 1.2, 0.035), 0.4 + i * 0.6)
for i, m in enumerate([67, 70, 74]): add(mus, pluck(mf(m), 1.0, 0.07, 0.5), 7.05 + i * 0.3)
# 9.45–15.45: el experimento. Pizzicato en re menor (96 bpm)
inv = [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 61]]
beat = 60 / 96; t = 9.5; k = 0
while t < 15.4:
    ch = inv[(k // 8) % 4]
    add(mus, pluck(mf(ch[[1, 3, 2, 3][k % 4]] + 12), 0.5, 0.08, 0.6), t)
    if k % 4 == 0: add(mus, pluck(mf(ch[0] - 12), 1.0, 0.16, 0.5), t)
    if k % 2 == 0: add(mus, hat(0.03), t)
    t += beat / 2; k += 1
# 15.45–20.2: los seis días. Se acelera y oscurece
t = 15.5; k = 0
while t < 20.05:
    bpm = 100 + 50 * (t - 15.5) / 4.5; beat = 60 / bpm
    ch = [[50, 53, 57], [49, 53, 56], [48, 51, 55], [47, 50, 56]][(k // 4) % 4]
    add(mus, pluck(mf(ch[k % 3] + 12), 0.4, 0.08, 0.7), t)
    if k % 2 == 0: add(mus, P(pluck(mf(ch[0] - 12), 0.8, 0.15, 0.4), kick(0.12 + 0.1 * (t - 15.5) / 4.5)), t)
    t += beat / 2; k += 1
tremolo([50, 53, 57, 62], 17.0, 3.05, 0.04)
pad([38, 45, 50], 20.4, 1.1, 0.06, 0)
# 21.4–27.0: la lección. Solemne y luego amenaza
pad([48, 55, 60, 63], 21.45, 2.6, 0.07, -12); pad([44, 51, 56, 60], 24.0, 2.0, 0.07, -12)
for i, m in enumerate([60, 63, 67, 72]): add(mus, bell(mf(m), 1.0, 0.04), 21.6 + i * 0.45)
tremolo([47, 50, 53, 56], 25.4, 1.3, 0.06)
pad([36, 43, 47, 50], 26.54, 0.5, 0.1, 0)
# 27.0–29.7: las grabaciones. Bajo de intriga
for i, m in enumerate([45, 48, 52, 51]): add(mus, pluck(mf(m), 1.0, 0.14, 0.4), 27.3 + i * 0.6)
# 29.7–31.55: flashback (apagado, se filtra más abajo)
pad([45, 48, 52], 29.75, 1.85, 0.05, -12)
# 31.55–34.7: el grito. Trémolo tenso
tremolo([46, 49, 52, 55], 31.6, 3.1, 0.05)
# 34.7–36.3: lo fingió. Pizzicato pícaro
for i, m in enumerate([67, 71, 74, 79, 76, 72]): add(mus, pluck(mf(m), 0.5, 0.09, 0.6), 35.0 + i * 0.18)
add(mus, pluck(mf(43), 1.0, 0.15, 0.5), 35.0)
# 36.3–40.0: la pregunta
for at, m in [(36.45, 62), (37.3, 65), (38.0, 68)]: add(mus, P(pluck(mf(m), 1.0, 0.11), pluck(mf(m - 12), 1.0, 0.1)), at)
# 40.0–43.9: la próxima vez… pregunta cómo. Curioso en do mayor
happy = [[48, 55, 60, 64], [53, 57, 60, 65], [55, 59, 62, 67], [48, 55, 60, 64]]
beat = 60 / 104; t = 40.05; k = 0
while t < 43.1:
    ch = happy[(k // 8) % 4]
    add(mus, pluck(mf(ch[[1, 2, 3, 2][k % 4]] + 12), 0.5, 0.075, 0.6), t)
    if k % 4 == 0: add(mus, pluck(mf(ch[0] - 12), 1.0, 0.13, 0.5), t)
    if k % 2 == 1: add(mus, hat(0.025), t)
    t += beat / 2; k += 1
pad([48, 55, 60, 64, 67, 72], 43.2, 1.4, 0.09, 0)
mus = lp(mus, 0.32)
# flashback con sonido de cinta vieja: más filtrado
a, b = int(29.7 * SR), int(31.55 * SR); mus[a:b] = lp(mus[a:b], 0.08)
w8 = int(0.08 * SR)
venv = np.convolve(np.abs(v), np.ones(w8) / w8, mode='same')
duck = 1 - 0.55 * np.clip(venv / 0.03, 0, 1)
w12 = int(0.12 * SR); mus *= np.convolve(duck, np.ones(w12) / w12, mode='same')

# ---------------- efectos ----------------
add(sfx, P(thump(0.7), kick(0.5), crash(0.18)), 3.16)                      # sello ¿AMAÑADO?
add(sfx, whoosh(0.6, 0.25), 4.6)                                           # se abre el expediente
add(sfx, P(pencil(0.25, 0.04), tick(0.05)), 5.2)
add(sfx, whoosh(0.4, 0.25), 9.3)
add(sfx, P(bell(1800, 0.6, 0.1), bell(2700, 0.5, 0.06), thump(0.25)), 9.95)   # cartel + caja registradora
for i in range(6): add(sfx, pop(0.06, 900 + 60 * i), 10.3 + i * 0.07)        # billetes
for i in range(3): add(sfx, P(pop(0.14, 450 + 60 * i), whoosh(0.2, 0.08)), 12.7 + i * 0.1)   # batas
for i in range(3): add(sfx, P(pop(0.14, 600 + 60 * i), whoosh(0.2, 0.08)), 13.44 + i * 0.1)  # uniformes
add(sfx, whistle(0.07), 13.7)
add(sfx, whoosh(0.4, 0.22), 15.3)
for t in [15.6, 16.3, 16.9, 17.5, 18.1, 18.7]: add(sfx, P(pencil(0.12, 0.05), thump(0.12), tick(0.06)), t)   # hojas del calendario
for i in range(8): add(sfx, tick(0.07), 17.2 + i * 0.35)                   # porras
add(sfx, P(thump(0.6), kick(0.5), lp(crash(0.4), 0.2)), 20.36)             # portazo
add(sfx, whoosh(0.4, 0.22), 21.3)
for i in range(8): add(sfx, tick(0.04), 22.0 + i * 0.17)                   # años pasando
add(sfx, P(whoosh(0.3, 0.2), pop(0.15)), 24.48)                            # ¡uniforme!
add(sfx, growl(0.35, 1.2), 25.8)                                           # crece la sombra
add(sfx, P(kick(0.5), thump(0.4)), 26.54)
add(sfx, P(click(0.25), thump(0.1)), 27.05)                                # botón PLAY
n = int(2.6 * SR); add(sfx, 0.02 * hp(noise(n), 0.3) * np.minimum(1, np.arange(n) / SR / 0.1), 27.1)   # siseo de cinta
for i in range(int(1.85 * 18)): add(sfx, tick(0.03), 29.7 + i / 18)      # proyector
add(sfx, whoosh(0.3, 0.12), 30.0)                                          # susurro
add(sfx, whoosh(0.3, 0.2), 31.45)
for i in range(5): add(sfx, tick(0.08), 32.5 + i * 0.12)                  # barrotes
add(sfx, scratch(0.3), 34.62)                                              # ¡disco rayado!
add(sfx, sparkle(0.09), 35.05)                                             # guiño
add(sfx, P(thump(0.2), pop(0.12)), 35.2)                                   # libro
add(sfx, whoosh(0.4, 0.2), 36.2)
add(sfx, growl(0.15, 1.6), 36.6)
add(sfx, deflate(0.14, 0.9), 38.95)                                        # se desinfla
add(sfx, P(bell(1046, 0.6, 0.08), pop(0.1)), 40.3)                         # la lupa
add(sfx, P(pencil(0.2, 0.04), pop(0.1)), 41.4)                             # tarjeta
add(sfx, P(kick(0.6), thump(0.5), sparkle(0.08)), 43.2)                    # ¿CÓMO?

mix = v + mus * 0.9 + sfx * 0.8
mix = np.tanh(mix * 1.1) / 1.1
mix[-int(0.5 * SR):] *= np.linspace(1, 0, int(0.5 * SR))
st = np.stack([mix, mix], 1)
w = wave.open(dst, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((np.clip(st, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
print("ok", float(np.abs(mix).max()))
