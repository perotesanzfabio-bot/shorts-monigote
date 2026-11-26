"""Audio de «¿Qué es el efecto Zeigarnik?»: intro de 1,8 s (cuadrícula + zoom) y después voz + música + efectos.
Música nocturna y suave (pizzicato + pad + celesta), la música se aparta bajo la voz. Salida: public/mix_zeigarnik.wav"""
import subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter

SR = 44100
INTRO = 1.8
DUR = INTRO + 43.0 + 0.2
N = int(SR * DUR)
rng = np.random.default_rng(11)

raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "public/voz_zeigarnik.mp3", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
voice = np.frombuffer(raw, np.float32).astype(np.float64)
v = np.zeros(N); i0 = int(SR * INTRO); v[i0:i0 + len(voice)] = voice[: N - i0]
mus = np.zeros(N); sfx = np.zeros(N)
tt = lambda d: np.arange(int(SR * d)) / SR


def add(buf, x, t, g=1.0):
    i = int(t * SR); j = min(N, i + len(x))
    if i < N: buf[i:j] += g * x[: j - i]


def lp(x, f):
    b, a = butter(2, f / (SR / 2)); return lfilter(b, a, x)


def bp(x, lo, hi):
    b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], "band"); return lfilter(b, a, x)


def pizz(f, g):
    t = tt(0.5); return g * lp(np.sin(2*np.pi*f*t) + 0.5*np.sin(4*np.pi*f*t), 1600) * np.exp(-t * 10)


def cel(f, g):
    t = tt(1.2); return g * (np.sin(2*np.pi*f*t) + 0.3*np.sin(4*np.pi*f*t) + 0.12*np.sin(2*np.pi*4.2*f*t)) * np.exp(-t * 3)


def kal(f, g):
    t = tt(1.0); return g * (np.sin(2*np.pi*f*t) + 0.35*np.sin(2*np.pi*5.4*f*t)*np.exp(-t*14)) * np.exp(-t * 4.5)


def pad(fr, d, g):
    t = tt(d); x = sum(np.sin(2*np.pi*f*t + np.sin(2*np.pi*0.25*t)) for f in fr) / len(fr)
    return g * x * np.minimum(1, t / 0.8) * np.minimum(1, (d - t) / 0.8)


def blip(f0, g):
    t = tt(0.09); f = f0 + 700 * t / 0.09; return g * np.sin(2*np.pi*np.cumsum(f)/SR) * np.exp(-t * 35)


def thud(g):
    t = tt(0.3); return g * np.tanh(2*np.sin(2*np.pi*(55 + 70*np.exp(-t*30))*t) * np.exp(-t*14))


def whoosh(d, g):
    n = rng.standard_normal(int(SR * d)); t = tt(d); w = np.zeros_like(n)
    for k, c in enumerate(np.array_split(np.arange(len(n)), 12)):
        fc = 400 * 1.25 ** k; w[c] = bp(n, fc, min(fc * 2.2, 18000))[c]
    return g * w * (t / d) ** 2.2


def air(d, g):
    n = rng.standard_normal(int(SR * d)); t = tt(d); return g * bp(n, 800, 5000) * np.sin(np.pi * t / d) ** 2


# ---- intro ----
for k, f in enumerate([523.3, 659.3, 784.0, 1046.5]): add(sfx, cel(f, 0.12), 0.02 + k * 0.07)
add(sfx, whoosh(1.3, 0.35), 0.5)
add(sfx, thud(0.35), INTRO - 0.01)

# ---- música (84 bpm, menor y suave: Am F C G) ----
B = 60 / 84; prog = [110.0, 87.3, 130.8, 98.0]
t = INTRO; bar = 0
while t < INTRO + 42.5:
    r = prog[bar % 4]
    for k, m in enumerate([1, 1.5, 2, 1.5]):
        add(mus, pizz(r * m * (0.5 if k == 0 else 1), 0.2 if k == 0 else 0.12), t + k * B)
    add(mus, pad([r * 2, r * 2.38, r * 3], 4 * B + 0.4, 0.035), t)
    t += 4 * B; bar += 1
add(mus, pad([220, 261.6, 329.6], 2.5, 0.06), INTRO + 41.0)

# ---- efectos (tiempos de la voz + INTRO) ----
E = lambda s: INTRO + s
add(sfx, kal(784, 0.14), E(5.8))                                   # nombre de Bluma
add(sfx, blip(600, 0.1), E(7.6)); add(sfx, blip(700, 0.1), E(7.8))  # tareas
add(sfx, kal(1046.5, 0.16), E(11.9)); add(sfx, cel(1318.5, 0.1), E(12.0))  # ✓ torre terminada
add(sfx, thud(0.25), E(14.3)); add(sfx, blip(350, 0.12), E(14.35))  # ¡ALTO!
add(sfx, cel(659.3, 0.1), E(18.0))                                  # pregunta
add(sfx, air(0.5, 0.1), E(21.0)); add(sfx, kal(880, 0.14), E(21.7))  # bocadillo de recuerdo
add(sfx, cel(523.3, 0.12), E(25.4)); add(sfx, cel(784, 0.1), E(25.6))  # EFECTO ZEIGARNIK
add(sfx, blip(900, 0.08), E(29.6))                                   # mensaje
add(sfx, air(0.6, 0.08), E(32.6))                                    # linterna
add(sfx, cel(440, 0.1), E(35.5))                                     # estudios
add(sfx, kal(659.3, 0.14), E(38.4))                                  # ¿Y tú?

# ---- mezcla ----
env = np.convolve(np.abs(v), np.ones(int(SR * 0.08)) / int(SR * 0.08), "same")
on = np.clip(env / 0.04, 0, 1)
mus_d = mus * (1 - 0.6 * on); mus_d = mus_d - 0.5 * bp(mus_d, 300, 4000) * on
mix = v + 0.9 * mus_d + 0.9 * sfx * (1 - 0.35 * on)
fade = np.ones(N); fade[-int(SR * 0.6):] = np.linspace(1, 0, int(SR * 0.6)); mix *= fade
mix = np.tanh(mix * 1.1) / 1.1
st = np.stack([mix, mix], 1)
wavfile.write("public/mix_zeigarnik_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
print("ok")
