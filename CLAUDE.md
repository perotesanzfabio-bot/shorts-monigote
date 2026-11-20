# Shorts animados — Monigote Curioso

Proyecto para hacer YouTube Shorts verticales animados en español (salud y hábitos, ideas sacadas de temas de Andrew Huberman, pero con guion y personajes PROPIOS; nunca clips, voz ni texto de Huberman).
Primer vídeo terminado: "Lo que 2 cervezas le hacen a tu testosterona" (40 s, `src/test/`).

## Cómo funciona
- Remotion + three.js (`@remotion/three`), composición `CervezasTest`, 1080x1920, 30 fps.
- Estilo "personajes 2D planos en un mundo 3D con tinta": módulos en `src/look/` (copiados del skill *claude-animated-shorts*, MIT):
  - `toon.ts`: dibujo de personajes (Pen, `bodyFront`, expresiones). Añadidos props `["beer", k]` y `["water", k]`.
  - `ink.ts` (contornos), `lensblur.ts` (desenfoque), `grade.ts` (color), `shade.ts` (luz a dos tonos), `cardshade.ts` (luz de las tarjetas).
- `src/test/world.ts`: escenarios (bar y dormitorio), cámaras por plano (`camAt`), línea de tiempo `T` en segundos sincronizada con la voz, poses por frame (`update`).
- `src/test/Short.tsx`: post-procesado + overlays HTML: subtítulos palabra a palabra (`captions.json`), medidores, Zzz, diagrama, calendario, tarjetas con check.
- Audio: `public/voice.mp3` (ElevenLabs) → `mix.py` sintetiza música + efectos y mezcla → `public/mix.wav` (normalizar con `ffmpeg -af loudnorm=I=-14:TP=-1.5`).
- Tiempos de palabras: faster-whisper (modelo small, español) sobre la voz → revisar a mano → `captions.json` (frases cortas, palabras clave en amarillo).

## Comandos
```bash
npm install
# capturas de control (rápidas)
npx remotion still src/index.ts CervezasTest out/f.png --frame=300 --scale=0.5 --props='{"dpr":0.5,"noaudio":true}'
# render final 1080x1920
npx remotion render src/index.ts CervezasTest out/short.mp4 --codec h264 --crf 18
```
Sin GPU (Linux en la nube) añadir `--gl=swangle` y, si hace falta, `--browser-executable=/usr/bin/google-chrome`. Sin GPU tarda ~1 h por 40 s a 810x1440.

## Trampas conocidas
- El EffectComposer necesita un render extra: en `Inner` hay `useEffect(() => { advance(performance.now()); })`. Sin eso sale el fotograma vacío.
- `--scale` debe dar dimensiones enteras (0.5, 0.75, 1).
- `PCFSoftShadowMap` ya no existe en three reciente (usa PCF, solo avisa).
- El cabecero de la cama tapaba la mesilla: el despertador está delante del cabecero.

## Reglas de contenido (del usuario)
- Español. Voz de ElevenLabs (narrador "Martin Osborne").
- Ganchos fuertes pero CIERTOS: nada de exagerar datos de salud (riesgo de desinformación médica en YouTube). La solución va al final.
- 30–40 s, ~95–105 palabras, subtítulos grandes (Anton) con contorno, por encima del 80 % inferior de la pantalla.
- Descripción con "Contenido divulgativo, no es consejo médico".
- Canal: se publica en Monigote Curioso. Próximo paso pedido: usar el personaje del canal (monigote blanco de cabeza redonda con pulseras azules, noches en azul marino) en vez del personaje de colores.

## Próximo vídeo: "¿Te despiertas a las 3?"
Guion:
> ¿Te despiertas casi todas las noches a las 3? No es casualidad.
> Todo el mundo se despierta varias veces por noche, entre ciclos de sueño. Normalmente ni te enteras.
> El problema es cuando algo no te deja volver a dormir.
> Si bebiste alcohol, tu cuerpo lo termina de procesar de madrugada… y el sueño se vuelve ligero.
> Si roncas mucho, podría ser apnea: dejas de respirar un momento y te despiertas.
> Y si te levantas a mear cada noche, el agua no siempre es la culpable.
> El truco: no mires la hora ni el móvil. Y si llevas más de veinte minutos despierto, levántate un rato… y vuelve cuando tengas sueño.

Reutilizar el dormitorio (despertador 3:00 ya hecho). Pasos: voz → tiempos de palabras → `T` y planos nuevos → overlays → capturas de control → audio → render.

## Más ideas aprobadas como candidatas
Café de las 5 de la tarde (vida media 5–6 h) · habitación caliente (18–19 °C) · ducha caliente 1–2 h antes · jet lag social del domingo · siesta tardía · roncar y testosterona · grasa abdominal y aromatasa · el gimnasio y la testosterona · enjuague bucal y tensión · caminar 10 min tras comer · táper de plástico (con cautela) · luz de la mañana · deshidratación leve.
