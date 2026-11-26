"""Audio de Franklin2: intro (cuadrícula + zoom) de 1,8 s y luego la mezcla de mix_franklin.py desplazada."""
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter
SR = 44100; INTRO = 1.8
sr, base = wavfile.read("public/mix_franklin.wav"); base = base.astype(np.float64) / 32768
if base.ndim == 2: base = base.mean(1)
N = int(SR * INTRO) + len(base)
out = np.zeros(N); out[int(SR * INTRO):] += base
rng = np.random.default_rng(5)
tt = lambda d: np.arange(int(SR * d)) / SR
def add(x, t, g=1.0):
    i = int(t * SR); j = min(N, i + len(x)); out[i:j] += g * x[: j - i]
def bp(x, lo, hi):
    b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], "band"); return lfilter(b, a, x)
def cel(f, g):
    t = tt(1.0); return g * (np.sin(2*np.pi*f*t) + 0.3*np.sin(4*np.pi*f*t)) * np.exp(-t * 3.5)
# acorde/arpegio de entrada
for i, f in enumerate([523.3, 659.3, 784.0, 1046.5]): add(cel(f, 0.12), 0.02 + i * 0.07)
# whoosh que acelera con el zoom
d = 1.3; t = tt(d); n = rng.standard_normal(len(t)); w = np.zeros_like(n)
for i, c in enumerate(np.array_split(np.arange(len(n)), 12)):
    fc = 400 * 1.25 ** i; w[c] = bp(n, fc, min(fc * 2.2, 18000))[c]
add(w * (t / d) ** 2.2 * 0.35, 0.5)
# golpe suave en el corte
t = tt(0.3); add(0.35 * np.tanh(2*np.sin(2*np.pi*(55 + 70*np.exp(-t*30))*t) * np.exp(-t*14)), INTRO - 0.01)
out = np.tanh(out * 1.05) / 1.05
st = np.stack([out, out], 1)
wavfile.write("public/mix_franklin2_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
print("ok")
