"""Recorta las pausas largas de la voz de «6 lecciones antes de los 30» y recalcula los tiempos de las palabras.
Entrada: public/lecciones30/voz.mp3 + words.json (faster-whisper).
Salida: public/lecciones30/voz_edit.wav + words_edit.json.
Cada silencio de más de 0,26 s se deja en 0,22 s, y en 0,32 s si lo que viene es «Número…» (entra la tarjeta)
(se corta por el centro, fundido cruzado de 8 ms).
Detrás de la última palabra se dejan 0,35 s para que el Short haga bucle."""
import json, subprocess
import numpy as np
from scipy.io import wavfile

SR = 44100
D = "public/lecciones30/"
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", D + "voz.mp3", "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                     capture_output=True, check=True).stdout
a = np.frombuffer(raw, np.float32).astype(np.float64)
words = json.load(open(D + "words.json"))

# silencios: ventanas de 10 ms 38 dB por debajo del máximo
h = SR // 100
e = np.array([np.sqrt(np.mean(a[i:i + h] ** 2)) for i in range(0, len(a) - h, h)])
db = 20 * np.log10(e + 1e-9)
sil = db < db.max() - 38
runs, i = [], 0
while i < len(sil):
    if sil[i]:
        j = i
        while j < len(sil) and sil[j]: j += 1
        if (j - i) * 0.01 > 0.26 and i > 0: runs.append((i * 0.01, j * 0.01))
        i = j
    else:
        i += 1

KEEP = 0.22
cuts = []  # (inicio, fin) en segundos del tramo que se elimina
for s0, s1 in runs:
    if s1 >= len(a) / SR - 0.05:  # cola final: se trata aparte
        continue
    nxt = next((w["w"] for w in words if w["s"] >= s1 - 0.2), "")
    keep = 0.32 if nxt.strip().lower() in ("número", "y") else KEEP
    if (s1 - s0) <= keep + 0.04: continue
    m = (s0 + s1) / 2; d = (s1 - s0) - keep
    cuts.append((m - d / 2, m + d / 2))

# cola: 0,35 s después del final real de la voz
last_sound = (np.where(~sil)[0][-1] + 1) * 0.01
tail_end = last_sound + 0.35

X = int(0.008 * SR)
out, pos = [], 0
for c0, c1 in cuts:
    i0, i1 = int(c0 * SR), int(c1 * SR)
    seg = a[pos:i0].copy()
    if out:  # fundido cruzado con el trozo anterior
        prev = out[-1]; r = np.linspace(0, 1, X)
        seg[:X] = seg[:X] * r + prev[-X:] * (1 - r); out[-1] = prev[:-X]
    out.append(seg); pos = i1
seg = a[pos:int(tail_end * SR)].copy()
if out:
    prev = out[-1]; r = np.linspace(0, 1, X)
    seg[:X] = seg[:X] * r + prev[-X:] * (1 - r); out[-1] = prev[:-X]
out.append(seg)
y = np.concatenate(out)
y[-int(0.03 * SR):] *= np.linspace(1, 0, int(0.03 * SR))
wavfile.write(D + "voz_edit.wav", SR, (y * 32767).clip(-32767, 32767).astype(np.int16))


def remap(t):
    shift = 0.0
    for c0, c1 in cuts:
        if t >= c1: shift += (c1 - c0) - X / SR
        elif t > c0: return c0 - shift  # dentro del corte: se pega al borde
    return t - shift


new = [{"w": w["w"], "s": round(remap(w["s"]), 3), "e": round(remap(w["e"]), 3)} for w in words]
json.dump(new, open(D + "words_edit.json", "w"), ensure_ascii=False, indent=0)
print(f"cortes {len(cuts)}  {len(a) / SR:.2f} s -> {len(y) / SR:.2f} s")
for w in new: print(f'{w["w"]}[{w["s"]:.2f}]', end=" ")
print()
