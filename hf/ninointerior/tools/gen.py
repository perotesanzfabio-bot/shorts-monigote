"""Genera el proyecto HyperFrames de «Niño interior» (hf/ninointerior): index.html (27 planos + audio)
y compositions/captions.html (subtítulos). compositions/overlays.html está escrito a mano.
Uso: python3 tools/gen.py hf/ninointerior public/nino_interior/words_edit.json"""
import json, re, sys
P = sys.argv[1]
END = 41.2
FONT_FACE = """
@font-face { font-family: "Newsreader"; src: url("assets/fonts/newsreader-latin-600-normal.woff2") format("woff2"); font-weight: 600; font-style: normal; }
@font-face { font-family: "Newsreader"; src: url("assets/fonts/newsreader-latin-600-italic.woff2") format("woff2"); font-weight: 600; font-style: italic; }
"""

# ---------------- planos ----------------
# (inicio, fin, imagen, escala inicial, escala final, origen x %, origen y %)
SH = [
    (0.00, 1.38, "s01", 1.06, 1.16, 66, 36),   # Lo que te hacía sentir vivo (reflejo con capa)
    (1.38, 3.48, "s02", 1.00, 1.12, 50, 28),   # entre los 5 y los 10 años (polaroid)
    (3.48, 4.74, "s03", 1.00, 1.14, 50, 50),   # sigue haciéndolo (llama)
    (4.74, 6.08, "s04", 1.00, 1.12, 50, 40),   # Para mí era esto (puerta)
    (6.08, 7.90, "s05", 1.12, 1.00, 60, 40),   # esfuerzo y competición
    (7.90, 8.78, "s06", 1.00, 1.10, 40, 40),   # deporte
    (8.78, 10.46, "s07", 1.00, 1.14, 62, 35),  # carreras contra mis amigos
    (10.46, 11.32, "s08", 1.10, 1.00, 40, 40), # aventura
    (11.32, 12.88, "s09", 1.00, 1.12, 70, 30), # explorar fuera de casa
    (12.88, 14.12, "s10", 1.12, 1.00, 50, 25), # buscar adrenalina
    (14.12, 16.40, "s11", 1.00, 1.14, 55, 30), # a veces ser un poco temerario
    (16.40, 17.38, "s12", 1.10, 1.00, 50, 45), # creatividad
    (17.38, 19.22, "s13", 1.00, 1.14, 60, 25), # dibujar y soñar a lo grande
    (19.22, 20.10, "s14", 1.00, 1.10, 50, 30), # y héroes
    (20.10, 20.98, "s15", 1.10, 1.00, 50, 35), # Superman
    (20.98, 21.88, "s16", 1.00, 1.10, 50, 40), # Spider-Man
    (21.88, 23.26, "s17", 1.00, 1.12, 55, 35), # Star Wars
    (23.26, 24.90, "s18", 1.14, 1.02, 50, 25), # eso no era un juego
    (24.90, 26.28, "s19", 1.00, 1.12, 60, 40), # era quién eras de verdad
    (26.28, 30.02, "s20", 1.00, 1.18, 50, 50), # mira quién eras antes de que el mundo…
    (30.02, 31.36, "s21", 1.00, 1.10, 40, 35), # antes de que las normas
    (31.36, 32.02, "s22", 1.08, 1.00, 50, 40), # el dinero
    (32.02, 35.16, "s23", 1.00, 1.16, 50, 35), # y la aprobación de los demás…
    (35.16, 36.66, "s24", 1.00, 1.12, 50, 50), # Mira al pasado
    (36.66, 38.46, "s25", 1.00, 1.12, 55, 45), # Estudia a tu niño interior
    (38.46, 39.58, "s26", 1.12, 1.00, 50, 25), # ¿Qué era lo tuyo?
    (39.58, END, "s27", 1.00, 1.10, 60, 35),   # Dímelo en los comentarios
]
CUTS = ["rewind", "dip", "flash", "whip", "punch", "whip", "punch", "whip", "whip", "punch", "whip", "punch",
        "flash", "whip", "spin", "flash", "dip", "punch", "glitch", "whip", "punch", "glitch", "rewind", "flash",
        "punch", "whip"]
assert len(CUTS) == len(SH) - 1
CUT_T = [SH[k][1] for k in range(len(CUTS))]

shots_html, tl = [], []
for i, (a, b, img, s0, s1, ox, oy) in enumerate(SH):
    shots_html.append(f'''    <div id="{img}" class="clip shot" data-start="{a:.2f}" data-duration="{b - a:.2f}" data-track-index="0" style="z-index:{i + 1}">
      <div class="cam" id="{img}-cam" style="transform-origin:{ox}% {oy}%"><div class="fx" id="{img}-fx"><img src="assets/img/{img}.jpg" alt="" /></div></div>
    </div>''')
    tl.append(f'tl.fromTo("#{img}-cam", {{ scale: {s0} }}, {{ scale: {s1}, duration: {b - a:.2f}, ease: "none" }}, {a:.2f});')

wd = 1
for k, kind in enumerate(CUTS):
    c = SH[k][1]; A = f"#{SH[k][2]}-fx"; B = f"#{SH[k + 1][2]}-fx"
    if kind == "whip":
        wd = -wd; dx = 340 * wd
        tl.append(f'''tl.fromTo("{A}", {{ x: 0, filter: "blur(0px)" }}, {{ x: {-dx}, filter: "blur(18px)", duration: 0.16, ease: "power3.in", immediateRender: false }}, {c - 0.16:.2f});
tl.fromTo("{B}", {{ x: {dx}, filter: "blur(18px)" }}, {{ x: 0, filter: "blur(0px)", duration: 0.22, ease: "power3.out" }}, {c:.2f});''')
    elif kind == "punch":
        tl.append(f'tl.fromTo("{B}", {{ scale: 1.24 }}, {{ scale: 1, duration: 0.34, ease: "expo.out" }}, {c:.2f});')
    elif kind == "spin":
        tl.append(f'''tl.fromTo("{A}", {{ rotation: 0, filter: "blur(0px)" }}, {{ rotation: 28, scale: 1.15, filter: "blur(14px)", duration: 0.2, ease: "power3.in", immediateRender: false }}, {c - 0.2:.2f});
tl.fromTo("{B}", {{ rotation: -30, scale: 1.25, filter: "blur(14px)" }}, {{ rotation: -6, scale: 1.08, filter: "blur(0px)", duration: 0.3, ease: "power3.out" }}, {c:.2f});
tl.to("{B}", {{ rotation: 6, duration: {SH[k + 1][1] - c - 0.3:.2f}, ease: "none" }}, {c + 0.3:.2f});''')
    elif kind == "dip":
        tl.append(f'tl.fromTo("{A}", {{ filter: "brightness(1)" }}, {{ filter: "brightness(0.35)", duration: 0.14, ease: "power2.in", immediateRender: false }}, {c - 0.14:.2f});')
    elif kind == "glitch":
        tl.append(f'''tl.fromTo("{A}", {{ x: 0 }}, {{ keyframes: [{{ x: 26 }}, {{ x: -38 }}, {{ x: 18 }}, {{ x: -10 }}], duration: 0.14, ease: "steps(1)", immediateRender: false }}, {c - 0.14:.2f});
tl.fromTo("{B}", {{ x: -22 }}, {{ keyframes: [{{ x: 30 }}, {{ x: -12 }}, {{ x: 0 }}], duration: 0.12, ease: "steps(1)" }}, {c:.2f});''')
    elif kind == "rewind":  # cinta VHS rebobinando: la imagen se estira y tiembla
        tl.append(f'''tl.fromTo("{A}", {{ x: 0, skewX: 0, filter: "brightness(1)" }}, {{ keyframes: [{{ x: -30, skewX: 8, filter: "brightness(1.5)" }}, {{ x: 24, skewX: -6, filter: "brightness(0.8)" }}, {{ x: -40, skewX: 10, filter: "brightness(1.6)" }}], duration: 0.15, ease: "steps(1)", immediateRender: false }}, {c - 0.15:.2f});
tl.fromTo("{B}", {{ x: 34, skewX: -9, filter: "brightness(1.6)" }}, {{ keyframes: [{{ x: -20, skewX: 6, filter: "brightness(1.2)" }}, {{ x: 10, skewX: -3, filter: "brightness(1.05)" }}, {{ x: 0, skewX: 0, filter: "brightness(1)" }}], duration: 0.21, ease: "steps(1)" }}, {c:.2f});''')
    elif kind == "flash":
        tl.append(f'tl.fromTo("{B}", {{ scale: 1.12, filter: "brightness(1.9)" }}, {{ scale: 1, filter: "brightness(1)", duration: 0.45, ease: "expo.out" }}, {c:.2f});')

# golpes de zoom en palabras clave (sobre el .fx del plano activo)
KICKS = [0.98, 1.82, 2.52, 6.74, 13.14, 15.34, 18.54, 24.26, 25.96, 27.92, 29.4, 34.42, 38.94]
for t in KICKS:
    sh = next(s for s in SH if s[0] <= t < s[1])
    tl.append(f'tl.fromTo("#{sh[2]}-fx", {{ scale: 1.07 }}, {{ scale: 1, duration: 0.3, ease: "expo.out", immediateRender: false }}, {t:.2f});')

index = f'''<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1080, height=1920" />
    <script src="assets/gsap.min.js"></script>
    <style>
      {FONT_FACE}
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ margin: 0; width: 1080px; height: 1920px; overflow: hidden; background: #000; }}
      #root {{ position: relative; width: 100%; height: 100%; background: #000; overflow: hidden; }}
      .shot {{ position: absolute; inset: 0; overflow: hidden; }}
      .cam, .fx {{ position: absolute; inset: 0; }}
      .shot img {{ position: absolute; left: 0; top: 0; width: 1080px; height: 1920px; object-fit: cover; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{END}" data-width="1080" data-height="1920">
{chr(10).join(shots_html)}
    <div id="overlays" data-composition-id="overlays" data-composition-src="compositions/overlays.html" data-start="0" data-duration="{END}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920" style="z-index:100"></div>
    <div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="{END}" data-track-index="2" data-track-kind="captions" data-width="1080" data-height="1920" style="z-index:110"></div>
    <audio id="mix" class="clip" src="assets/mix.wav" data-start="0" data-duration="{END}" data-track-index="3" data-volume="1"></audio>
    </div>
    <script>
      const tl = gsap.timeline({{ paused: true }});
      {chr(10).join("      " + x for x in tl)}
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
'''
open(f"{P}/index.html", "w").write(index)

# ---------------- subtítulos ----------------
raw = json.load(open(sys.argv[2]))
words = []
for w in raw:  # «Spider» + «-Man,» → «Spider-Man,»
    if w["w"].startswith("-") and words:
        words[-1] = {"w": words[-1]["w"] + w["w"], "s": words[-1]["s"], "e": w["e"]}
    else:
        words.append(dict(w))
GOLD = {"HACIÉNDOLO", "ESFUERZO", "COMPETICIÓN", "DEPORTE", "CARRERAS", "AMIGOS", "AVENTURA", "EXPLORAR", "ADRENALINA",
        "TEMERARIO", "CREATIVIDAD", "DIBUJAR", "SOÑAR", "GRANDE", "JUEGO", "VERDAD", "PASADO", "NIÑO", "INTERIOR",
        "COMENTARIOS"}
RED = {"MUNDO", "NORMAS", "DINERO", "APROBACIÓN", "DECIDIR"}
# el texto ya está en un título: gancho + edad, héroes (nombres gigantes), «¿Qué era lo tuyo?»
HIDE = [(0, 3.45), (19.15, 23.2), (38.4, 39.5)]
# frases (hasta puntuación o pausa) repartidas en trozos equilibrados de 2–3 palabras (3,3,2,2… sin huérfanas)
phrases, cur = [], []
for k, w in enumerate(words):
    cur.append(w)
    nxt = words[k + 1] if k + 1 < len(words) else None
    end = re.search(r"[.,?!¿¡:…]$", w["w"]) is not None
    gap = nxt is not None and nxt["s"] - w["e"] > 0.25
    if end or gap or nxt is None:
        phrases.append(cur); cur = []
groups = []
for ph in phrases:
    n = len(ph); k = -(-n // 3); base, extra = divmod(n, k); i = 0
    for c in range(k):
        m = base + (1 if c < extra else 0); groups.append(ph[i:i + m]); i += m
cap_html, cap_tl = [], []
for j, g in enumerate(groups):
    a = max(0.0, g[0]["s"] - 0.04)
    b = (groups[j + 1][0]["s"] - 0.04) if j + 1 < len(groups) else END
    b = min(b, g[-1]["e"] + 0.6) if j + 1 < len(groups) else b
    if any(a < h1 and b > h0 for h0, h1 in HIDE):
        continue
    spans = []
    for i, w in enumerate(g):
        t = w["w"]; key = re.sub(r"[^A-ZÁÉÍÓÚÑÜ]", "", t.upper())
        cls = " gold" if key in GOLD else (" red" if key in RED else "")
        spans.append(f'<span class="w{cls}" id="c{j}w{i}">{t}</span>')
        if cls:
            col = "#ffc23a" if cls == " gold" else "#ff3b3b"
            cap_tl.append(f'tl.fromTo("#c{j}w{i}", {{ scale: 1.25, color: "#f2f2f2" }}, {{ scale: 1, color: "{col}", duration: 0.2, ease: "expo.out", immediateRender: false }}, {max(a, w["s"]):.2f});')
    cap_html.append(f'    <div id="c{j}" class="clip cap" data-start="{a:.2f}" data-duration="{b - a:.2f}" data-track-index="0"><div class="in" id="c{j}in">{" ".join(spans)}</div></div>')
    cap_tl.append(f'tl.fromTo("#c{j}in", {{ opacity: 0, y: 14, filter: "blur(6px)" }}, {{ opacity: 1, y: 0, filter: "blur(0px)", duration: 0.12, ease: "power4.out" }}, {a:.2f});')

captions = f'''<template>
  <style>
    {FONT_FACE}
    #root {{ position: absolute; inset: 0; }}
    .cap {{ position: absolute; left: 120px; width: 768px; top: 1080px; text-align: center; overflow: visible; }}
    .cap .in {{ font-family: "Newsreader"; font-weight: 600; font-size: 66px; line-height: 1.12; color: #f2f2f2;
      text-shadow: 0 0 14px rgba(0,0,0,0.95), 0 3px 4px rgba(0,0,0,0.9); }}
    .cap .w {{ display: inline-block; }}
    .cap .gold {{ color: #ffc23a; }}
    .cap .red {{ color: #ff3b3b; }}
  </style>
  <div id="root" data-composition-id="captions" data-width="1080" data-height="1920">
{chr(10).join(cap_html)}
  </div>
  <script>
    const tl = gsap.timeline({{ paused: true }});
    {chr(10).join("    " + x for x in cap_tl)}
    window.__timelines["captions"] = tl;
  </script>
</template>
'''
open(f"{P}/compositions/captions.html", "w").write(captions)
print("planos", len(SH), "grupos de subtítulos", len(cap_html))
for j, g in enumerate(groups): print(j, f'{g[0]["s"]:.2f}', " ".join(w["w"] for w in g))
