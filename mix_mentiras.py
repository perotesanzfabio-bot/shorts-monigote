"""Audio de «6 mentiras que te cuentas cuando tienes miedo de cambiar» (estilo oscuro, 80,8 s).
Voz + dron grave en re menor con pulso lento tipo latido + chasquidos al final de cada remate
(colocados automáticamente con los tiempos de palabra) + golpes graves en los momentos clave.
Salida: public/mentiras/mix.wav (loudnorm -14 LUFS)."""
import json, os, subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, lfilter

SR = 44100; DUR = 80.8; N = int(SR * DUR)
rng = np.random.default_rng(21)
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "public/mentiras/voz.mp3", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
voice = np.frombuffer(raw, np.float32).astype(np.float64)
v = np.zeros(N); v[: min(N, len(voice))] = voice[:N]
words = json.load(open("public/mentiras/words.json"))
mus = np.zeros(N); sfx = np.zeros(N)
tt = lambda d: np.arange(int(SR * d)) / SR


def add(buf, x, t, g=1.0):
    i = int(t * SR); j = min(N, i + len(x))
    if 0 <= i < N: buf[i:j] += g * x[: j - i]


def lp(x, f):
    b, a = butter(2, f / (SR / 2)); return lfilter(b, a, x)


def bp(x, lo, hi):
    b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], "band"); return lfilter(b, a, x)


def snap(g=0.5):
    """chasquido de dedos: ráfaga de ruido muy corta (2–7 kHz) + clic + cuerpo grave mínimo"""
    t = tt(0.12)
    n = bp(rng.standard_normal(len(t)), 1800, 7000) * np.exp(-t * 140)
    click = np.zeros(len(t)); click[:30] = np.hanning(60)[30:] * 1.0
    body = 0.25 * np.sin(2 * np.pi * 180 * t) * np.exp(-t * 60)
    x = n * 1.4 + click * 0.6 + body
    return g * x / np.max(np.abs(x))


def boom(g=0.5):
    t = tt(1.6)
    return g * np.tanh(1.5 * np.sin(2 * np.pi * (38 + 40 * np.exp(-t * 6)) * t) * np.exp(-t * 2.2))


def heartbeat(g=0.25):
    t = tt(0.25); k = np.sin(2 * np.pi * (50 + 30 * np.exp(-t * 25)) * t) * np.exp(-t * 18)
    return g * np.concatenate([k, np.zeros(int(SR * 0.08)), 0.7 * k])


def riser(d, g):
    n = rng.standard_normal(int(SR * d)); t = tt(d)
    return g * lp(n, 3000) * (t / d) ** 3


# ---- dron oscuro (re menor) que respira ----
t = np.arange(N) / SR
dr = sum(np.sin(2 * np.pi * f * t + 0.3 * np.sin(2 * np.pi * 0.07 * t + k)) for k, f in enumerate([36.7, 73.4, 110.0, 146.8]))
dr += 0.4 * lp(rng.standard_normal(N), 400)  # aire grave
dr = lp(dr, 600) * (0.75 + 0.25 * np.sin(2 * np.pi * 0.11 * t))
dr *= np.minimum(1, t / 3.0) * np.minimum(1, (DUR - t) / 2.0)
mus += 0.06 * dr / np.max(np.abs(dr))
# nota aguda fría ocasional (piano lejano)
for k, tn in enumerate(np.arange(4.0, 77, 8.0)):
    f = [587.3, 523.3, 440.0, 466.2][k % 4]; tt_ = tt(3.0)
    add(mus, 0.035 * (np.sin(2 * np.pi * f * tt_) + 0.3 * np.sin(4 * np.pi * f * tt_)) * np.exp(-tt_ * 1.4), tn)
# latido lento en la segunda mitad (sube la tensión)
for tb in np.arange(63.0, 78.5, 1.1):
    add(mus, heartbeat(0.22), tb)

# ---- chasquidos: al final de cada remate (palabras que cierran frase) ----
REMATE = {"pista.", "falta.", "brazo.", "abras.", "algo,", "vez.", "queda,", "recoger.", "diga,", "aparece.", "máscara.", "valoren.", "compañía,", "ella.", "comentarios.", "aprendido."}
snaps = [w["e"] + 0.06 for w in words if w["w"] in REMATE]
SNAP = __import__("os").environ.get("SNAP", "0") == "1"
if SNAP:
    for ts in snaps: add(sfx, snap(0.55), ts)
# golpes graves en los momentos clave
for tb in [9.72, 18.84, 30.5, 41.18, 50.9, 63.02]: add(sfx, boom(0.5), tb)   # cada «Número…»
add(sfx, riser(1.4, 0.12), 61.6)   # antes del número seis



# ---- sonidos de transición (versión con efectos: FX=1) ----
import os
if os.environ.get("FX") == "1":
    CUTS = [(1.68,"whip"),(3.76,"dip"),(9.72,"flash"),(13.12,"whip"),(18.84,"flash"),(23.18,"whip"),(26.22,"dip"),(30.5,"flash"),
            (34.52,"whip"),(37.64,"glitch"),(41.18,"flash"),(45.02,"whip"),(50.9,"flash"),(55.9,"whip"),(58.88,"dip"),(63.02,"flash"),
            (66.24,"glitch"),(71.44,"whip"),(76.02,"dip")]
    def wsh(d, g, lo=500, hi=6000):
        n = rng.standard_normal(int(SR * d)); t = tt(d)
        return g * bp(n, lo, hi) * np.sin(np.pi * t / d) ** 2
    def crackle(d, g):
        t = tt(d); n = rng.standard_normal(len(t)) * (rng.random(len(t)) > 0.97)
        buzz = np.sign(np.sin(2 * np.pi * 120 * t)) * (np.sin(2 * np.pi * 23 * t) > 0)
        return g * (bp(n, 1500, 9000) * 3 + 0.25 * lp(buzz, 3000)) * np.exp(-t * 4)
    for tc, k in CUTS:
        if k == "whip": add(sfx, wsh(0.35, 0.18), tc - 0.2)
        elif k == "flash": add(sfx, wsh(0.45, 0.14, 2000, 12000) * np.linspace(0, 1, int(SR * 0.45)) ** 2, tc - 0.42)
        elif k == "glitch": add(sfx, crackle(0.3, 0.2), tc - 0.12)
        elif k == "dip": add(sfx, wsh(0.6, 0.08, 200, 1500), tc - 0.4)

# ---- mezcla ----
env = np.convolve(np.abs(v), np.ones(int(SR * 0.08)) / int(SR * 0.08), "same")
on = np.clip(env / 0.04, 0, 1)
mus_d = mus * (1 - 0.45 * on)
mix = v + 0.9 * mus_d + 0.9 * sfx
fade = np.ones(N); fade[-int(SR * 1.0):] = np.linspace(1, 0, int(SR * 1.0)); mix *= fade
mix = np.tanh(mix * 1.1) / 1.1
st = np.stack([mix, mix], 1)
wavfile.write("public/mentiras/" + ("mixfx_raw.wav" if os.environ.get("FX") == "1" else "mix_raw.wav"), SR, (st / np.max(np.abs(st)) * 0.9 * 32767).astype(np.int16))
print("chasquidos en:", [round(x, 2) for x in snaps])
