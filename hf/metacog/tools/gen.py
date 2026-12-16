"""Genera el proyecto HyperFrames de «Metacognición» (hf/metacog): index.html (planos + audio),
compositions/overlays.html (gráficos del gancho y títulos) y compositions/captions.html (subtítulos)."""
import json, re, sys
P = sys.argv[1]  # carpeta del proyecto
END = 49.1
FONT_FACE = """
@font-face { font-family: "Newsreader"; src: url("assets/fonts/newsreader-latin-600-normal.woff2") format("woff2"); font-weight: 600; font-style: normal; }
@font-face { font-family: "Newsreader"; src: url("assets/fonts/newsreader-latin-600-italic.woff2") format("woff2"); font-weight: 600; font-style: italic; }
"""

# ---------------- planos ----------------
# (inicio, fin, imagen, escala inicial, escala final, origen x %, origen y %)
SH = [
    (0.00, 0.86, "s01", 1.10, 1.16, 48, 30),
    (0.86, 2.60, "s02", 1.00, 1.14, 50, 40),
    (2.60, 3.40, "s03", 1.06, 1.18, 70, 50),
    (3.40, 5.52, "s04", 1.14, 1.00, 50, 45),
    (5.52, 7.22, "s05", 1.10, 1.22, 45, 45),
    (7.22, 8.66, "s06", 1.00, 1.12, 60, 20),
    (8.66, 9.92, "s07", 1.00, 1.16, 50, 40),
    (9.92, 12.16, "s08", 1.12, 1.00, 55, 35),
    (12.16, 15.60, "s09", 1.00, 1.14, 60, 40),
    (15.60, 19.56, "s10", 1.00, 1.16, 45, 35),
    (19.56, 22.12, "s11", 1.00, 1.18, 55, 30),
    (22.12, 24.02, "s12", 1.12, 1.00, 60, 30),
    (24.02, 24.70, "s13", 1.00, 1.06, 50, 30),
    (24.70, 26.46, "s14", 1.12, 1.00, 55, 35),
    (26.46, 30.84, "s15", 1.00, 1.16, 50, 30),
    (30.84, 32.80, "s16", 1.00, 1.12, 45, 45),
    (32.80, 33.56, "s17", 1.00, 1.06, 50, 30),
    (33.56, 36.42, "s18", 1.00, 1.14, 50, 45),
    (36.42, 38.66, "s19", 1.12, 1.00, 50, 40),
    (38.66, 39.30, "s20", 1.00, 1.06, 50, 30),
    (39.30, 42.06, "s21", 1.00, 1.14, 60, 40),
    (42.06, 45.18, "s22", 1.12, 1.00, 50, 35),
    (45.18, END, "s23", 1.00, 1.14, 50, 40),
]
# transición en cada corte k (entre SH[k] y SH[k+1])
CUTS = ["split", "punch", "whip", "spin", "dip", "punch", "glitch", "whip", "dip", "flash", "whip", "punch",
        "whip", "glitch", "whip", "punch", "whip", "dip", "punch", "whip", "glitch", "flash"]
assert len(CUTS) == len(SH) - 1

shots_html, tl = [], []
n = len(SH)
for i, (a, b, img, s0, s1, ox, oy) in enumerate(SH):
    z = n - i if i == 0 else i + 1  # el primer plano va encima (se parte y deja ver el siguiente)
    b_eff = b + (0.5 if i == 0 else 0)  # el primero dura un poco más para la animación del tajo
    if i == 0:
        inner = f'''<div class="cam" id="{img}-cam" style="transform-origin:{ox}% {oy}%">
        <div class="half" id="{img}-top" style="clip-path: polygon(0 0,100% 0,100% 44.1%,0 55.9%)"><img src="assets/img/{img}.jpg" alt="" /></div>
        <div class="half" id="{img}-bot" style="clip-path: polygon(0 56%,100% 44%,100% 100%,0 100%)"><img src="assets/img/{img}.jpg" alt="" /></div>
      </div>'''
    else:
        inner = f'''<div class="cam" id="{img}-cam" style="transform-origin:{ox}% {oy}%"><div class="fx" id="{img}-fx"><img src="assets/img/{img}.jpg" alt="" /></div></div>'''
    shots_html.append(f'''    <div id="{img}" class="clip shot" data-start="{a:.2f}" data-duration="{b_eff - a:.2f}" data-track-index="0" style="z-index:{z}">
      {inner}
    </div>''')
    tl.append(f'tl.fromTo("#{img}-cam", {{ scale: {s0} }}, {{ scale: {s1}, duration: {b_eff - a:.2f}, ease: "none" }}, {a:.2f});')

# transiciones
for k, kind in enumerate(CUTS):
    c = SH[k][1]; A = f"#{SH[k][2]}-fx"; B = f"#{SH[k + 1][2]}-fx"
    if kind == "split":
        tl.append(f'''tl.fromTo("#s01-top", {{ x: 0, y: 0, rotation: 0 }}, {{ x: -140, y: -620, rotation: -7, duration: 0.34, ease: "power2.in" }}, {c + 0.03:.2f});
tl.fromTo("#s01-bot", {{ x: 0, y: 0, rotation: 0 }}, {{ x: 140, y: 680, rotation: 6, duration: 0.34, ease: "power2.in" }}, {c + 0.03:.2f});
tl.fromTo("{B}", {{ scale: 1.18, filter: "blur(10px)" }}, {{ scale: 1, filter: "blur(0px)", duration: 0.5, ease: "expo.out" }}, {c:.2f});''')
    elif kind == "whip":
        tl.append(f'''tl.fromTo("{A}", {{ x: 0, filter: "blur(0px)" }}, {{ x: -340, filter: "blur(18px)", duration: 0.16, ease: "power3.in", immediateRender: false }}, {c - 0.16:.2f});
tl.fromTo("{B}", {{ x: 340, filter: "blur(18px)" }}, {{ x: 0, filter: "blur(0px)", duration: 0.22, ease: "power3.out" }}, {c:.2f});''')
    elif kind == "punch":
        tl.append(f'tl.fromTo("{B}", {{ scale: 1.24 }}, {{ scale: 1, duration: 0.34, ease: "expo.out" }}, {c:.2f});')
    elif kind == "spin":
        tl.append(f'''tl.fromTo("{A}", {{ rotation: 0, filter: "blur(0px)" }}, {{ rotation: 28, scale: 1.15, filter: "blur(14px)", duration: 0.2, ease: "power3.in", immediateRender: false }}, {c - 0.2:.2f});
tl.fromTo("{B}", {{ rotation: -30, scale: 1.25, filter: "blur(14px)" }}, {{ rotation: -6, scale: 1.08, filter: "blur(0px)", duration: 0.3, ease: "power3.out" }}, {c:.2f});
tl.to("{B}", {{ rotation: 14, duration: {SH[k + 1][1] - c - 0.3:.2f}, ease: "none" }}, {c + 0.3:.2f});''')
    elif kind == "dip":
        tl.append(f'tl.fromTo("{A}", {{ filter: "brightness(1)" }}, {{ filter: "brightness(0.4)", duration: 0.12, ease: "power2.in", immediateRender: false }}, {c - 0.12:.2f});')
    elif kind == "glitch":
        tl.append(f'''tl.fromTo("{A}", {{ x: 0 }}, {{ keyframes: [{{ x: 26 }}, {{ x: -38 }}, {{ x: 18 }}, {{ x: -10 }}], duration: 0.14, ease: "steps(1)", immediateRender: false }}, {c - 0.14:.2f});
tl.fromTo("{B}", {{ x: -22 }}, {{ keyframes: [{{ x: 30 }}, {{ x: -12 }}, {{ x: 0 }}], duration: 0.12, ease: "steps(1)" }}, {c:.2f});''')
    elif kind == "flash":
        tl.append(f'tl.fromTo("{B}", {{ scale: 1.12, filter: "brightness(1.8)" }}, {{ scale: 1, filter: "brightness(1)", duration: 0.45, ease: "expo.out" }}, {c:.2f});')
# golpes de zoom en palabras clave (dentro de un plano): sobre el .fx del plano activo
KICKS = [2.14, 11.42, 13.94, 18.92, 32.2, 35.82, 40.6]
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
      .cam, .fx, .half {{ position: absolute; inset: 0; }}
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
words = json.load(open(sys.argv[2]))
HOT = {"BUCLE", "SEGUNDOS", "NADIE", "VUELTAS", "ENSAYANDO", "TRAMPA", "VERDAD", "SUFICIENTE", "HECHO", "METACOGNICIÓN",
       "DISTANCIA", "TODO", "SIENTES", "MIEDO", "CALMA", "PREGÚNTATE", "CREÍDO", "PENSAMIENTOS", "ESCUCHA"}
HIDE = [(3.85, 5.52), (16.40, 19.56), (20.2, 22.1), (24.68, 26.44), (27.40, 30.0), (45.1, 99)]  # el texto ya está en un título
MANUAL = [(0, 2), (3, 6), (7, 9), (10, 11), (12, 16), (17, 20), (21, 22), (23, 26), (27, 29)]
groups, cur = [words[a:b + 1] for a, b in MANUAL], []
for k, w in enumerate(words):
    if k <= MANUAL[-1][1]: continue
    cur.append(w)
    nxt = words[k + 1] if k + 1 < len(words) else None
    end = re.search(r"[.,?!¿¡:]$", w["w"]) is not None
    gap = nxt is not None and nxt["s"] - w["e"] > 0.15
    if end or gap or len(cur) >= 3 or nxt is None:
        groups.append(cur); cur = []
cap_html, cap_tl = [], []
for j, g in enumerate(groups):
    a = max(0.12, g[0]["s"] - 0.04)
    b = (groups[j + 1][0]["s"] - 0.04) if j + 1 < len(groups) else g[-1]["e"] + 0.3
    b = min(b, g[-1]["e"] + 0.6)
    if any(a < h1 and b > h0 for h0, h1 in HIDE):
        continue
    spans = []
    for i, w in enumerate(g):
        t = w["w"]
        hot = re.sub(r"[^A-ZÁÉÍÓÚÑÜ]", "", t.upper()) in HOT
        spans.append(f'<span class="w{" hot" if hot else ""}" id="c{j}w{i}">{t}</span>')
        if hot:
            cap_tl.append(f'tl.fromTo("#c{j}w{i}", {{ scale: 1.25, color: "#f2f2f2" }}, {{ scale: 1, color: "#ff3b3b", duration: 0.2, ease: "expo.out", immediateRender: false }}, {max(a, w["s"]):.2f});')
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
    .cap .hot {{ color: #ff3b3b; }}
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
