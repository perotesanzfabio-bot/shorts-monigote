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
- Claude responde SIEMPRE en español al usuario (mensajes, resúmenes, preguntas y avisos).
- Español. Voz de ElevenLabs (narrador "Martin Osborne").
- Ganchos fuertes pero CIERTOS: nada de exagerar datos de salud (riesgo de desinformación médica en YouTube). La solución va al final.
- 30–40 s, ~95–105 palabras, subtítulos grandes (Anton) con contorno, por encima del 80 % inferior de la pantalla.
- Descripción con "Contenido divulgativo, no es consejo médico".
- Canal: se publica en Monigote Curioso. Protagonista: el personaje del canal (monigote blanco de cabeza redonda con pulseras azules, noches en azul marino), ver `src/despertar/monigote.ts`.

## Segundo vídeo: "¿Te despiertas a las 3?" (`src/despertar/`, composición `Despertar3`, 46,6 s)
Guion (voz `public/voz_3am.mp3`):
> ¿Te despiertas casi todas las noches a las 3? No es casualidad. Hace 300 años, eso era lo normal. La gente dormía en dos turnos: primer sueño… un rato despiertos… y segundo sueño. Rezaban, charlaban, algunos hasta visitaban al vecino. Hoy te pasa por otra razón: a esa hora ya has gastado casi todo tu sueño profundo. Lo que queda es ligero, y cualquier cosa te despierta: el alcohol, unos ronquidos, las ganas de mear. Y entonces cometes el error. Miras la hora. 3:07. Calculas cuánto te queda… y se acabó. El truco: gira el reloj y deja el móvil. Y si en veinte minutos no te duermes, levántate y haz algo aburrido. Como tus tatarabuelos.

Planos: monigote despierto con el reloj a las 3:00 → época (vela, gorro de dormir, pareja con cofia, vecino en la puerta) → presente con medidor de sueño profundo e iconos alcohol/ronquidos/pis → primer plano del reloj 3:07 y números flotando → gira el reloj, móvil boca abajo, temporizador 20 min, se levanta a leer en el sillón, bosteza, y el tatarabuelo con vela le guiña un ojo.
- `monigote.ts`: el personaje del canal (cabeza redonda blanca, cuerpo de palitos blanco, pulseras azules), con gorro de dormir, cofia, camisón, bigote, vela, libro, móvil y poses (`arms`: down/tuck/pray/candle/book/reach/talk/yawn…).
- `world.ts`: dormitorio actual (azul marino, sillón + lámpara de pie) y dormitorio de época (luz de vela, puerta a la calle). Línea de tiempo `T` y planos 1–10.
- `Short.tsx`: sello "HACE 300 AÑOS", barra de los dos sueños, bocadillos, medidor de sueño profundo, iconos, números flotantes, tarjetas con check, temporizador.
- Audio: `mix_3am.py` (pad nocturno, laúd en la época, pizzicato en el truco + efectos) → `public/mix_3am.wav`.
- Tiempos: `public/words_3am.json` → `src/despertar/captions.json`.

```bash
npx remotion still src/index.ts Despertar3 out/f.png --frame=600 --scale=0.5 --props='{"dpr":0.5,"noaudio":true}' --gl=swangle --browser-executable=/usr/bin/google-chrome
npx remotion render src/index.ts Despertar3 out/short_despertar.mp4 --codec h264 --crf 18 --gl=swangle --browser-executable=/usr/bin/google-chrome
```

## Notas de entorno (nube)
- faster-whisper descarga el modelo de Hugging Face: el entorno `shorts-monigote` permite huggingface.co y sus CDN. Usar `HF_HUB_DISABLE_XET=1` y pasar el audio ya decodificado con ffmpeg (16 kHz mono float) porque PyAV falla con `metadata_errors`.
- `pip install faster-whisper scipy` (no vienen instalados).

## Más ideas aprobadas como candidatas
Café de las 5 de la tarde (vida media 5–6 h) · habitación caliente (18–19 °C) · ducha caliente 1–2 h antes · jet lag social del domingo · siesta tardía · roncar y testosterona · grasa abdominal y aromatasa · el gimnasio y la testosterona · enjuague bucal y tensión · caminar 10 min tras comer · táper de plástico (con cautela) · luz de la mañana · deshidratación leve.
