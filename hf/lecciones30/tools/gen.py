"""Genera el proyecto HyperFrames de «6 lecciones que deberías saber antes de los 30» (hf/lecciones30):
index.html (24 planos + audio) y compositions/captions.html (subtítulos). compositions/overlays.html está escrito a mano.
Uso: python3 hf/lecciones30/tools/gen.py hf/lecciones30 public/lecciones30/words_edit.json"""
import json, re, sys
P = sys.argv[1]
END = 59.75
FONT_FACE = """
@font-face { font-family: "Newsreader"; src: url("assets/fonts/newsreader-latin-600-normal.woff2") format("woff2"); font-weight: 600; font-style: normal; }
@font-face { font-family: "Newsreader"; src: url("assets/fonts/newsreader-latin-600-italic.woff2") format("woff2"); font-weight: 600; font-style: italic; }
"""

# (inicio, fin, imagen, escala inicial, escala final, origen x %, origen y %)
SH = [
    (0.00, 2.62, "s01", 1.04, 1.14, 50, 48),   # Antes de los treinta deberías saber esto (tarta 30)
    (2.62, 4.98, "s02", 1.00, 1.14, 62, 25),   # pero la número seis… (puerta del 6, edad25)
    (4.98, 6.76, "s03", 1.00, 1.14, 62, 55),   # hasta que ya es tarde (reloj de arena)
    (6.76, 7.64, "s04", 1.08, 1.00, 50, 30),   # Número uno (tarjeta)
    (7.64, 9.64, "s05", 1.00, 1.12, 35, 45),   # nadie va a venir a salvarte (andén)
    (9.64, 13.32, "s06", 1.00, 1.06, 50, 40),  # ni tu jefe, ni tu pareja, ni un golpe de suerte
    (13.32, 15.82, "s07", 1.00, 1.14, 55, 40), # si no lo haces tú… (puerta de hierro)
    (15.82, 16.80, "s08", 1.08, 1.00, 50, 30), # Número dos
    (16.80, 19.38, "s09", 1.00, 1.14, 55, 45), # tus amigos caben en una mano
    (19.38, 22.96, "s10", 1.00, 1.14, 60, 35), # el tiempo hace limpieza (foto)
    (22.96, 24.04, "s11", 1.08, 1.00, 50, 30), # Número tres
    (24.04, 26.34, "s12", 1.00, 1.12, 45, 30), # la factura de los veinte
    (26.34, 31.32, "s13", 1.00, 1.06, 50, 40), # dormir, moverte y comer bien (tres viñetas)
    (31.32, 32.34, "s14", 1.08, 1.00, 50, 30), # Número cuatro
    (32.34, 34.42, "s15", 1.00, 1.12, 60, 45), # ahorrar no es de tacaños (hucha)
    (34.42, 38.32, "s16", 1.00, 1.12, 50, 35), # libertad para decir que no
    (38.32, 39.44, "s17", 1.08, 1.00, 50, 30), # Número cinco
    (39.44, 43.08, "s18", 1.00, 1.16, 50, 35), # compararte es correr una carrera…
    (43.08, 47.98, "s19", 1.00, 1.05, 50, 50), # más dinero, mejor pareja, más seguidores (barrido)
    (47.98, 49.36, "s20", 1.08, 1.00, 50, 30), # Y número seis
    (49.36, 50.98, "s21", 1.00, 1.12, 70, 40), # no llegas tarde a nada (reloj sin agujas)
    (50.98, 54.52, "s22", 1.00, 1.08, 50, 40), # a los treinta, cuarenta o cincuenta
    (54.52, 57.88, "s23", 1.00, 1.14, 40, 45), # el tiempo que pasas esperando
    (57.88, END, "s24", 1.00, 1.10, 55, 40),   # a sentirte preparado (sale al amanecer)
]
# barrido de cámara del plano del móvil: (t, escala, x, y) — los tres bocadillos de arriba
PAN = {"s19": [(44.30, 1.5, 270, 480), (45.30, 1.5, -52, 480), (46.45, 1.5, -270, 480), (47.25, 1.06, 0, 0)]}
CUTS = ["punch", "dip", "punch", "whip", "whip", "punch", "punch", "whip", "dip", "punch", "whip", "glitch",
        "punch", "whip", "punch", "punch", "whip", "glitch", "flash", "flash", "whip", "dip", "flash"]
assert len(CUTS) == len(SH) - 1

shots_html, tl = [], []
for i, (a, b, img, s0, s1, ox, oy) in enumerate(SH):
    origin = "50% 50%" if img in PAN else f"{ox}% {oy}%"
    shots_html.append(f'''    <div id="{img}" class="clip shot" data-start="{a:.2f}" data-duration="{b - a:.2f}" data-track-index="0" style="z-index:{i + 1}">
      <div class="cam" id="{img}-cam" style="transform-origin:{origin}"><div class="fx" id="{img}-fx"><img src="assets/img/{img}.jpg" alt="" /></div></div>
    </div>''')
    if img in PAN:
        mv = PAN[img]
        tl.append(f'tl.fromTo("#{img}-cam", {{ scale: {s0}, x: 0, y: 0 }}, {{ scale: {s1}, duration: {mv[0][0] - 0.12 - a:.2f}, ease: "none" }}, {a:.2f});')
        for t, sc, x, y in mv:
            tl.append(f'tl.to("#{img}-cam", {{ scale: {sc}, x: {x}, y: {y}, duration: 0.34, ease: "power3.inOut" }}, {t - 0.12:.2f});')
    else:
        tl.append(f'tl.fromTo("#{img}-cam", {{ scale: {s0} }}, {{ scale: {s1}, duration: {b - a:.2f}, ease: "none" }}, {a:.2f});')

wd = 1
for k, kind in enumerate(CUTS):
    c = SH[k][1]; A = f"#{SH[k][2]}-fx"; B = f"#{SH[k + 1][2]}-fx"
    if kind == "whip":
        wd = -wd; dx = 340 * wd
        tl.append(f'''tl.fromTo("{A}", {{ x: 0, filter: "blur(0px)" }}, {{ x: {-dx}, filter: "blur(18px)", duration: 0.16, ease: "power3.in", immediateRender: false }}, {c - 0.16:.2f});
tl.fromTo("{B}", {{ x: {dx}, filter: "blur(18px)" }}, {{ x: 0, filter: "blur(0px)", duration: 0.22, ease: "power3.out" }}, {c:.2f});''')
    elif kind == "punch":
        tl.append(f'tl.fromTo("{B}", {{ scale: 1.26 }}, {{ scale: 1, duration: 0.34, ease: "expo.out" }}, {c:.2f});')
    elif kind == "dip":
        tl.append(f'tl.fromTo("{A}", {{ filter: "brightness(1)" }}, {{ filter: "brightness(0.35)", duration: 0.14, ease: "power2.in", immediateRender: false }}, {c - 0.14:.2f});')
    elif kind == "glitch":
        tl.append(f'''tl.fromTo("{A}", {{ x: 0 }}, {{ keyframes: [{{ x: 26 }}, {{ x: -38 }}, {{ x: 18 }}, {{ x: -10 }}], duration: 0.14, ease: "steps(1)", immediateRender: false }}, {c - 0.14:.2f});
tl.fromTo("{B}", {{ x: -22 }}, {{ keyframes: [{{ x: 30 }}, {{ x: -12 }}, {{ x: 0 }}], duration: 0.12, ease: "steps(1)" }}, {c:.2f});''')
    elif kind == "flash":
        tl.append(f'tl.fromTo("{B}", {{ scale: 1.12, filter: "brightness(1.9)" }}, {{ scale: 1, filter: "brightness(1)", duration: 0.45, ease: "expo.out" }}, {c:.2f});')

# golpes de zoom en palabras clave (sobre el .fx del plano activo)
KICKS = [0.60, 3.10, 5.96, 8.76, 15.00, 18.76, 21.98, 25.10, 30.10, 33.56, 42.10, 55.50, 58.84]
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
words = [dict(w) for w in json.load(open(sys.argv[2]))]
RED = {"SEIS", "TARDE", "NADIE", "SALVARTE", "JEFE", "PAREJA", "SUERTE", "AMIGOS", "MANO", "LIMPIEZA", "FACTURA", "VEINTE",
       "OPCIONALES", "TACAÑOS", "LIBERTAD", "COMPARARTE", "CARRERA", "ORGANIZADO", "DINERO", "SEGUIDORES"}
GOLD = {"VUELVE", "TIEMPO", "ESPERANDO", "PREPARADO"}
# el texto ya está en pantalla: título del gancho, tarjetas UNO–SEIS, checklist de la 3, «NO», «TARDE» y las edades
HIDE = [(0, 2.55), (6.70, 7.60), (15.76, 16.76), (22.90, 24.00), (26.30, 29.20), (31.26, 32.30), (37.60, 38.28),
        (38.26, 39.40), (47.92, 50.95)]
phrases, cur = [], []
for k, w in enumerate(words):
    cur.append(w)
    nxt = words[k + 1] if k + 1 < len(words) else None
    end = re.search(r"[.,?!¿¡:…]$", w["w"]) is not None
    gap = nxt is not None and nxt["s"] - w["e"] > 0.25
    if end or gap or nxt is None:
        phrases.append(cur); cur = []
FUNC = {"a", "o", "y", "de", "la", "el", "que", "los", "las", "en", "un", "una", "tu", "ni", "es", "lo", "te", "hasta", "para",
        "con", "por", "mis", "mi", "se"}
groups = []
for ph in phrases:
    n = len(ph); k = -(-n // 3); base, extra = divmod(n, k); i = 0; ch = []
    for c in range(k):
        m = base + (1 if c < extra else 0); ch.append(ph[i:i + m]); i += m
    # un trozo no acaba en «a», «de», «que»…: esa palabra pasa al siguiente, o se juntan si caben (≤ 4 palabras)
    for _ in range(4):
        for c in range(len(ch) - 1):
            if ch[c] and ch[c][-1]["w"].lower() in FUNC:
                if len(ch[c]) >= 3 and len(ch[c + 1]) <= 3: ch[c + 1].insert(0, ch[c].pop())
                elif len(ch[c]) + len(ch[c + 1]) <= 4: ch[c + 1][:0] = ch[c]; ch[c] = []
        ch = [x for x in ch if x]
    groups += ch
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
        cls = " gold" if key in GOLD and a > 54 else (" red" if key in RED else "")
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
