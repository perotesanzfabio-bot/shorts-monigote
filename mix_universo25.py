# "Le dieron el paraíso a unos ratones… y se extinguieron": música + efectos sintetizados + voz (48 kHz)
# Uso:
#   ffmpeg -y -i public/voz_universo25.mp3 -ac 1 -ar 48000 -f f32le /tmp/vozu_48.raw
#   python3 mix_universo25.py /tmp/vozu_48.raw /tmp/mixu_raw.wav
#   ffmpeg -y -i /tmp/mixu_raw.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 public/mix_universo25.wav
import numpy as np, wave, sys
from scipy.signal import lfilter

SR = 48000; DUR = 69.6; N = int(SR * DUR)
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

def squeak(g=0.06, f0=2600):
    n = int(0.09 * SR); x = np.arange(n) / SR; f = f0 + 900 * np.sin(np.pi * x / 0.09)
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / 0.09)
def buzz(d=0.3, g=0.05):
    n = int(d * SR); x = np.arange(n) / SR; return g * np.sign(np.sin(2 * np.pi * 120 * x)) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * x))
def powerdown(g=0.18, d=0.7):
    n = int(d * SR); x = np.arange(n) / SR; f = 520 * np.exp(-x / 0.18) + 40
    return g * lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), 0.25) * (1 - x / d)
def glass(g=0.35):
    out = P(g * hp(noise(int(0.5 * SR)), 0.25) * env(int(0.5 * SR), 0.001, 0.08))
    r = np.random.default_rng(3)
    for k in range(14): out = P(out, np.pad(bell(2500 + r.uniform(0, 3500), 0.5, g * 0.25), (int(r.uniform(0, 0.45) * SR), 0)))
    return out
def paper(d=0.5, g=0.12):
    n = int(d * SR); x = np.arange(n) / SR; c = (rng.uniform(0, 1, n) < 0.004) * rng.uniform(0.3, 1, n)
    return g * hp(lfilter([1], [1, -0.9], c) + 0.2 * noise(n), 0.3) * np.sin(np.pi * x / d)
def tear(g=0.3, d=0.45):
    n = int(d * SR); x = np.arange(n) / SR; z = np.sign(np.sin(2 * np.pi * (60 + 140 * x / d) * x))
    return g * hp(noise(n) * (0.6 + 0.4 * z), 0.2) * np.minimum(1, x / 0.02) * (1 - x / d)
def wind(d=2.5, g=0.12):
    n = int(d * SR); x = np.arange(n) / SR; s = lp(noise(n), 0.02); s /= np.abs(s).max() + 1e-6
    return g * s * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * x)) * np.sin(np.pi * x / d)
def boing(g=0.2, d=0.5):
    n = int(d * SR); x = np.arange(n) / SR; f = 180 + 260 * np.exp(-x / 0.12) * (1 + 0.3 * np.sin(2 * np.pi * 14 * x))
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.18)
def punch(g=0.25): return P(thump(g), snare(g * 0.6))
def heartbreak(g=0.12): return P(plonk(mf(76), 0.4, g), np.pad(plonk(mf(70), 0.6, g), (int(0.18 * SR), 0)))

# ---------------- música ----------------
def arp(t0, t1, prog, bpm, inst, oct=0, vol=1.0, pat=(0, 1, 2, 1)):
    beat = 60 / bpm; t = t0; k = 0
    while t < t1:
        ch = prog[int((t - t0) / (beat * 4)) % len(prog)]
        add(mus, inst(mf(ch[pat[k % len(pat)] % len(ch)] + oct), vol), t); t += beat / 2; k += 1
pz = lambda fr, v: pluck(fr, 0.45, 0.11 * v, 0.6)
mb = lambda fr, v: bell(fr, 0.7, 0.06 * v)
C, F, G, Am, Dm = [60, 64, 67], [60, 65, 69], [59, 62, 67], [57, 60, 64], [57, 62, 65]
# 1) caja de música del paraíso
arp(0.0, 2.9, [C, F], 100, mb, 12)
pad([48, 55, 64], 0.0, 3.0, 0.07)
# 2) laboratorio de 1968 (pizzicato ligero)
arp(4.4, 11.4, [F, Dm, G, C], 104, pz, 0, 0.9, (0, 2, 1, 2))
pad([53, 60, 65], 4.4, 7.0, 0.05)
for t in np.arange(4.4, 11.4, 60 / 104): add(mus, hat(0.02), t)
# 3) el paraíso (alegre)
arp(11.5, 26.6, [C, F, G, C], 112, pz, 0, 1.0, (0, 1, 2, 1))
arp(11.5, 26.6, [C, F, G, C], 112, mb, 12, 0.7, (2, 0, 1, 0))
for i, ch in enumerate([[48, 55, 64], [53, 60, 65], [55, 62, 67], [48, 55, 64]] * 4):
    pad(ch, 11.5 + i * (4 * 60 / 112), 4 * 60 / 112, 0.05)
for t in np.arange(11.5, 26.6, 60 / 112): add(mus, kick(0.12) if int((t - 11.5) * 112 / 60) % 2 == 0 else hat(0.02), t)
# 4) se duplica: acelera
for i, t in enumerate(np.arange(26.6, 29.4, 0.12)): add(mus, pz(mf(60 + (i * 2) % 24), 1.0), t)
# 5) tensión que sube hasta romperse
for i in range(6): pad([50 + i, 57 + i], 29.4 + i * 0.47, 0.5, 0.06 + i * 0.01)
# 6) oscuro (re menor)
pad([38, 45, 50, 53], 32.4, 8.4, 0.08)
arp(33.2, 40.8, [Dm, [57, 60, 64], [58, 62, 65], Dm], 84, pz, -12, 0.8, (0, 2, 1, 2))
# los guapos: pizzicato pícaro, todavía en menor
arp(40.8, 47.0, [Dm, [58, 62, 65], [55, 58, 62], [57, 61, 64]], 96, pz, 0, 0.8, (0, 1, 2, 3))
pad([50, 57, 62], 40.8, 6.2, 0.04)
# 7) el día 600 y el vacío
pad([38, 45, 50], 47.1, 3.8, 0.06)
for t in [47.3, 48.3, 49.3]: add(mus, plonk(mf(62), 0.9, 0.08), t)
# 8) la "profecía": noticiero dramático
for i, ch in enumerate([[48, 51, 55], [44, 48, 51], [46, 50, 53], [43, 47, 50]]):
    pad(ch, 50.8 + i * 1.1, 1.15, 0.1, 0)
for t in [50.85, 51.95, 53.05, 54.15]: add(mus, P(kick(0.35), thump(0.3)), t)
# 9) lo curioso: misterio (la menor, staccato)
arp(55.3, 64.0, [Am, Dm, [56, 59, 64], Am], 100, pz, 0, 0.9, (0, 2, 1, 2))
pad([45, 52, 57], 55.3, 8.7, 0.045)
for t in np.arange(55.3, 64.0, 60 / 100): add(mus, tick(0.04), t)
# 10) final cálido
arp(64.1, 68.0, [C, F, [59, 62, 67], C], 92, mb, 12, 0.8)
pad([48, 55, 60, 64], 64.1, 3.2, 0.06)
pad([48, 55, 60, 64, 67, 72], 67.6, 2.0, 0.1)
add(mus, P(bell(mf(72), 1.6, 0.08), bell(mf(76), 1.6, 0.06), bell(mf(79), 1.6, 0.05)), 67.6)
mus = lp(mus, 0.32)
w8 = int(0.08 * SR)
venv = np.convolve(np.abs(v), np.ones(w8) / w8, mode='same')
duck = 1 - 0.65 * np.clip(venv / 0.03, 0, 1)
w12 = int(0.12 * SR); mus *= np.convolve(duck, np.ones(w12) / w12, mode='same')

# ---------------- efectos ----------------
# (revisado con earshot + Whisper: nada fuerte encima de las palabras; los barridos llegan a tope JUSTO en el corte)
acc = np.zeros(N)   # acentos de corte: NO se agachan con la voz
def cutfx(t, d=0.4, g=0.2, hit=0.12):
    add(sfx, whoosh(d, g), t - d / 2)
    if hit: add(acc, P(thump(hit * 2.2), kick(hit * 1.2), hat(hit * 0.5), click(hit * 0.6)), t - 0.004)
for t in [4.4, 11.5, 20.4, 26.6, 33.2, 40.8, 47.25, 64.1]: cutfx(t)
for t in [2.0, 9.2, 16.0, 22.8, 29.4, 35.2, 37.2, 44.5, 59.9]: cutfx(t, 0.3, 0.12, 0.1)   # cortes que no tenían nada
add(sfx, buzz(2.6, 0.02), 0.0)                                             # zumbido del neón
for t in [2.55, 2.68, 2.8, 2.9]: add(sfx, P(buzz(0.06, 0.06), click(0.08)), t)   # parpadeo
add(sfx, lp(powerdown(0.12, 0.7), 0.15), 2.97)                             # se apaga (grave, no tapa la voz)
add(sfx, P(thump(0.7), kick(0.5), crash(0.15)), 3.75)                      # sello EXTINGUIDOS (tras la palabra)
add(sfx, P(pencil(0.15, 0.04), thump(0.12)), 4.45)                         # calendario
add(sfx, whoosh(0.4, 0.12), 8.45)                                          # rótulo
add(sfx, P(paper(0.4, 0.06)), 9.25)                                        # planos
for t in [14.24, 16.06, 17.46, 18.78]: add(sfx, P(pop(0.06, 500), np.pad(bell(1568, 0.4, 0.035), (int(0.2 * SR), 0))), t)   # iconos + check
for i in range(8): add(sfx, P(squeak(0.04, 2400 + 150 * i), np.pad(pop(0.1, 300 + 40 * i), (int(0.2 * SR), 0))), 20.62 + i * 0.2)   # 8 ratones
for t in [23.2, 24.5]: add(sfx, squeak(0.025, 3000), t)                    # juegan
add(sfx, sparkle(0.04), 25.0)                                              # corazones
for i, t in enumerate([26.7, 27.05, 27.4, 27.75, 28.1, 28.45, 28.8]): add(sfx, P(pop(0.07, 500 + 80 * i), tick(0.04)), t)   # x2
for i in range(16): add(sfx, tick(0.03), 29.5 + i * 0.09)                  # contador
add(sfx, P(glass(0.4), thump(0.5), kick(0.3)), 32.62)                      # ¡cristal roto! (justo después de "rompe")
add(sfx, P(squeak(0.025, 1800)), 35.0)                                     # cría sola
for i in range(6): add(sfx, squeak(0.02, 2000 + 200 * (i % 4)), 35.3 + i * 0.25)   # agobio
for t in [38.45, 38.62, 38.8]: add(sfx, punch(0.14), t)                    # peleas, en el hueco tras "peleando"
for i in range(4): add(sfx, lp(thump(0.06), 0.1), 37.5 + i * 0.22)         # golpes sordos (sin agudos) bajo la voz
for t in [39.1, 39.6, 40.1]: add(sfx, P(pencil(0.15, 0.025)), t)           # peine
add(sfx, sparkle(0.04), 40.55)
add(sfx, P(pop(0.12), sparkle(0.04)), 42.2)                                # LOS GUAPOS
for t in [45.0, 45.3]: add(sfx, pop(0.04, 900), t)                         # ojitos
add(sfx, P(heartbreak(0.14), thump(0.3)), 46.7)                            # corazón tachado (tras "aparearse")
for i in range(12): add(sfx, P(paper(0.08, 0.035)), 47.15 + i * 0.09)       # hojas del calendario
add(sfx, P(pop(0.08, 1200)), 47.78)                                        # nace
add(sfx, wind(3.2, 0.12), 49.0)                                            # viento vacío
add(sfx, P(lp(crash(0.1), 0.2)), 50.5)
add(sfx, P(whoosh(0.5, 0.25), paper(0.7, 0.12)), 50.55)                    # periódico girando (a tope en el corte)
add(sfx, P(thump(0.15)), 50.8)
add(sfx, P(paper(0.3, 0.06), thump(0.2)), 51.55)
add(sfx, tear(0.3, 0.45), 55.12)                                           # se rompe el periódico
add(sfx, P(whoosh(0.3, 0.08), pop(0.06)), 56.45)                           # barra
for t in [60.3, 60.6, 60.9, 61.2]: add(sfx, lp(thump(0.07), 0.1), t)       # pelea en el campo, sorda
add(sfx, whistle(0.05, 0.45), 62.38)                                       # se va tan tranquilo (hueco antes de "aquí")
add(sfx, P(lp(boing(0.14), 0.3), lp(thump(0.35), 0.15)), 63.45)            # ¡choca! (grave)
add(sfx, P(thump(0.5), kick(0.3)), 63.85)                                  # SIN SALIDA (tras "huir")
add(sfx, P(whoosh(0.4, 0.18)), 65.5)                                       # el móvil
add(sfx, squeak(0.03, 2600), 66.0)
add(sfx, P(sparkle(0.08), bell(2093, 0.5, 0.06)), 67.62)                   # guiño (tras "ratón")
# la voz también agacha los efectos (menos que la música)
sfx *= np.convolve(1 - 0.45 * np.clip(venv / 0.03, 0, 1), np.ones(w12) / w12, mode='same')

mix = v + mus * 0.9 + sfx * 0.8 + acc * 0.8
mix = np.tanh(mix * 1.1) / 1.1
mix[-int(0.5 * SR):] *= np.linspace(1, 0, int(0.5 * SR))
st = np.stack([mix, mix], 1)
w = wave.open(dst, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((np.clip(st, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
print("ok", float(np.abs(mix).max()))
