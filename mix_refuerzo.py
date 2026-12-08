"""Audio de «Refuerzo intermitente» (estilo oscuro, 73,8 s): voz + dron + latido + golpes graves
y un sonido por cada transición: obturador de cámara (camera), quemado con siseo (flash),
chisporroteo digital (glitch), whoosh (whip) y caída grave (dip).
Salida: public/refuerzo/mix.wav (loudnorm -14 LUFS)."""
import json, subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter

SR = 44100; DUR = 73.8; N = int(SR * DUR)
rng = np.random.default_rng(31)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "public/refuerzo/voz.mp3", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
voice = np.frombuffer(raw, np.float32).astype(np.float64)
v = np.zeros(N); v[: min(N, len(voice))] = voice[:N]
mus = np.zeros(N); sfx = np.zeros(N)
tt = lambda d: np.arange(int(SR * d)) / SR


def add(buf, x, t, g=1.0):
    i = int(t * SR)
    if i < 0: x = x[-i:]; i = 0
    j = min(N, i + len(x))
    if i < N: buf[i:j] += g * x[: j - i]


def lp(x, f):
    b, a = butter(2, f / (SR / 2)); return lfilter(b, a, x)


def hp(x, f):
    b, a = butter(2, f / (SR / 2), "high"); return lfilter(b, a, x)


def bp(x, lo, hi):
    b, a = butter(2, [lo / (SR / 2), min(hi, SR / 2 - 100) / (SR / 2)], "band"); return lfilter(b, a, x)


# ---------- música: dron grave, piano lejano, latido ----------
t = np.arange(N) / SR
dr = sum(np.sin(2 * np.pi * f * t + 0.3 * np.sin(2 * np.pi * 0.07 * t + k)) for k, f in enumerate([36.7, 73.4, 110.0, 146.8]))
dr += 0.4 * lp(rng.standard_normal(N), 400)
dr = lp(dr, 600) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * t)) * np.minimum(1, t / 2.0) * np.minimum(1, (DUR - t) / 2.0)
mus += 0.06 * dr / np.max(np.abs(dr))
for k, tn in enumerate(np.arange(4.0, 70, 8.0)):
    f = [587.3, 523.3, 440.0, 466.2][k % 4]; q = tt(3.0)
    add(mus, 0.035 * (np.sin(2 * np.pi * f * q) + 0.3 * np.sin(4 * np.pi * f * q)) * np.exp(-q * 1.4), tn)


def heartbeat(g=0.22):
    q = tt(0.25); k = np.sin(2 * np.pi * (50 + 30 * np.exp(-q * 25)) * q) * np.exp(-q * 18)
    return g * np.concatenate([k, np.zeros(int(SR * 0.08)), 0.7 * k])


for tb in np.arange(50.2, 72.0, 1.0):
    add(mus, heartbeat(), tb)

# ---------- sonidos de transición ----------
def shutter(g=0.5):
    """obturador de cámara: clic metálico de apertura, ráfaga mecánica muy corta y clic de cierre"""
    def click(gain, f):
        q = tt(0.025); n = hp(rng.standard_normal(len(q)), 2500) * np.exp(-q * 400)
        body = np.sin(2 * np.pi * f * q) * np.exp(-q * 250)
        return gain * (n + 0.6 * body)
    q = tt(0.09)
    mech = bp(rng.standard_normal(len(q)), 1500, 7000) * np.exp(-q * 60) * 0.5
    out = np.zeros(int(SR * 0.16))
    a = click(1.0, 1800); out[: len(a)] += a
    out[int(SR * 0.012): int(SR * 0.012) + len(mech)] += mech
    b = click(0.8, 1300); s = int(SR * 0.07); out[s: s + len(b)] += b
    return g * out / np.max(np.abs(out))


def flash_whine(d=0.5, g=0.12):
    """carga del flash: tono agudo que sube y se corta"""
    q = tt(d); f = 2500 + 4500 * (q / d) ** 2
    return g * np.sin(2 * np.pi * np.cumsum(f) / SR) * (q / d) ** 2


def burn(d=0.5, g=0.16):
    n = rng.standard_normal(int(SR * d)); q = tt(d)
    return g * bp(n, 2000, 14000) * (q / d) ** 2


def crackle(d=0.32, g=0.24):
    q = tt(d)
    dig = np.sign(np.sin(2 * np.pi * 180 * q)) * (np.sin(2 * np.pi * 31 * q) > 0)
    pops = rng.standard_normal(len(q)) * (rng.random(len(q)) > 0.96)
    bits = np.round(rng.standard_normal(len(q)) * 3) / 3 * (np.sin(2 * np.pi * 13 * q) > 0.2)
    x = 0.35 * lp(dig, 4000) + 1.6 * bp(pops, 1500, 10000) + 0.25 * hp(bits, 800)
    return g * x * np.exp(-q * 3) / np.max(np.abs(x))


def whoosh(d=0.38, g=0.2):
    n = rng.standard_normal(int(SR * d)); q = tt(d); out = np.zeros_like(n)
    for i, c in enumerate(np.array_split(np.arange(len(n)), 10)):
        fc = 500 * 1.25 ** i; out[c] = bp(n, fc, fc * 2.5)[c]
    return g * out * np.sin(np.pi * q / d) ** 2


def drop(g=0.3):
    q = tt(0.9)
    return g * np.tanh(1.4 * np.sin(2 * np.pi * (60 * np.exp(-q * 1.5) + 30) * q) * np.exp(-q * 3))


CUT_T = [2.68, 6.02, 8.58, 13.12, 14.78, 17.26, 20.92, 23.92, 24.82, 29.2, 33.32, 37.32, 38.96, 42.88, 47.0, 50.18, 55.36, 57.32, 60.16, 64.82, 69.06]
CUT_K = ["glitch", "camera", "flash", "camera", "glitch", "whip", "dip",
         "camera", "whip", "flash", "dip", "glitch", "camera", "whip",
         "flash", "glitch", "camera", "glitch", "whip", "dip", "flash"]
for tc, k in zip(CUT_T, CUT_K):
    if k == "camera":
        add(sfx, flash_whine(0.35, 0.06), tc - 0.36)
        add(sfx, shutter(0.5), tc - 0.01)
    elif k == "flash":
        add(sfx, burn(0.5, 0.15), tc - 0.48); add(sfx, shutter(0.35), tc - 0.01)
    elif k == "glitch": add(sfx, crackle(0.32, 0.24), tc - 0.1)
    elif k == "whip": add(sfx, whoosh(0.38, 0.2), tc - 0.22)
    elif k == "dip": add(sfx, drop(0.3), tc - 0.05)

# ---------- mezcla ----------
env = np.convolve(np.abs(v), np.ones(int(SR * 0.08)) / int(SR * 0.08), "same")
on = np.clip(env / 0.04, 0, 1)
mix = v + 0.9 * mus * (1 - 0.45 * on) + 0.9 * sfx * (1 - 0.3 * on)
fade = np.ones(N); fade[-int(SR * 0.8):] = np.linspace(1, 0, int(SR * 0.8)); mix *= fade
mix = np.tanh(mix * 1.1) / 1.1
st = np.stack([mix, mix], 1)
wavfile.write("public/refuerzo/mix_raw.wav", SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
print("ok")
