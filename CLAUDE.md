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

## Tercer vídeo: "Tu metabolismo NO se ralentiza a los 30" (`src/metabolismo/`, composición `Metabolismo30`, 48,2 s)
Guion (voz `public/voz_metabolismo.mp3`, 47,6 s):
> ¿Engordas desde los 30 porque se te ha ralentizado el metabolismo? Te han mentido. En 2021, científicos de 29 países midieron cuántas calorías quemaban más de 6.600 personas, desde bebés hasta abuelos de 95 años. ¿El resultado? Quien más quema es un bebé de un año: un 50 % más que un adulto, kilo a kilo. Y entre los 20 y los 60… tu metabolismo apenas cambia. Entonces, ¿qué ha cambiado? Te mueves menos, pierdes músculo… y las cañas ya no son de vez en cuando. La buena noticia: eso sí lo puedes cambiar. Camina más, haz fuerza dos veces por semana… y deja de echarle la culpa a los 30.

Fuente: Pontzer et al., *Science* 2021 (6.421 personas, 29 países, de 8 días a 95 años). OJO: la voz dice "más de 6.600"; el dato real es 6.421.
- Planos: espejo + tarta del 30 (sello MITO) → mapa con 29 puntos y multitud (2D) → fila de edades 1–95 (laboratorio) → bebé y adulto con barras de calorías por kilo → inserto térmico → inserto de la curva → "¿qué ha cambiado?" en el espejo → sofá con iconos sofá/músculo/caña → buena noticia → camina + pesa (tarjetas) → golpe a la tarta.
- `monigote.ts`: copia ampliada del de `despertar` (andar, pesa, caña, encogerse de hombros, golpe, barriga, abuelo con bastón y gafas, y `drawBaby`). El original no se toca.
- `inserts.tsx`: insertos 2D siguiendo los STYLE.md de lemo-opuscar (`thermal-camera` y `dataviz`, licencia de docs que permite usarlos para hacer películas propias; no se copia su código). La "cámara térmica" codifica calorías por kilo, NO temperatura (se avisa en pantalla). La curva es un modelo aproximado por tramos del estudio (eje de edad en raíz cuadrada).
- Audio: `mix_metabolismo.py` → `public/mix_metabolismo.wav`. Tiempos: `public/words_metabolismo.json` → `src/metabolismo/captions.json`.

```bash
npx remotion still src/index.ts Metabolismo30 out/f.png --frame=700 --scale=0.5 --props='{"dpr":0.5,"noaudio":true}' --gl=swangle --browser-executable=/usr/bin/google-chrome
npx remotion render src/index.ts Metabolismo30 out/short_metabolismo.mp4 --codec h264 --crf 18 --scale=0.75 --gl=swangle --browser-executable=/usr/bin/google-chrome
```
- Render largo: hacerlo por trozos (`--frames=a-b --muted`), unir con `ffmpeg -f concat` y añadir el wav; las tareas en segundo plano se cortan a las 2 h.

## Notas de entorno (nube)
- faster-whisper descarga el modelo de Hugging Face: el entorno `shorts-monigote` permite huggingface.co y sus CDN. Usar `HF_HUB_DISABLE_XET=1` y pasar el audio ya decodificado con ffmpeg (16 kHz mono float) porque PyAV falla con `metadata_errors`.
- `pip install faster-whisper scipy` (no vienen instalados).

## Más ideas aprobadas como candidatas
Café de las 5 de la tarde (vida media 5–6 h) · habitación caliente (18–19 °C) · ducha caliente 1–2 h antes · jet lag social del domingo · siesta tardía · roncar y testosterona · grasa abdominal y aromatasa · el gimnasio y la testosterona · enjuague bucal y tensión · caminar 10 min tras comer · táper de plástico (con cautela) · luz de la mañana · deshidratación leve.

## Quinto vídeo: "Le dieron el paraíso a unos ratones… y se extinguieron" (`src/universo25/`, composición `Universo25`, 69,6 s)
Voz `public/voz_universo25.mp3` (67,9 s; lo ha decidido el usuario, más largo que los 30–40 s habituales). Hechos (Calhoun, "Universo 25", 1968–1973): 8 ratones, la población se duplicaba cada ~55 días, pico de ~2.200 hacia el día 560, sitio para 3.840, último nacimiento hacia el día 600; "los guapos" (*the beautiful ones*).
- 20 planos (`SH` en `world.ts`): neón PARAÍSO → se apaga + EXTINGUIDOS → laboratorio 1968 (calendario, rótulo JOHN B. CALHOUN, planos) → travelling por la caja con iconos y checks → la mano suelta 8 ratones → crías con corazones → cuadrícula x2 hasta 600 (2D) → 2.200 + grieta y luz fría → la madre se va / el rey con corona agobiado → pantalla partida pelea/espejo (2D) → «LOS GUAPOS» y corazón tachado → DÍA 600 + gráfica que cae + caja vacía con polvo → periódico «¿EL FUTURO DE LA HUMANIDAD?» (2D) → se rasga, barra ESPACIO 2.200/3.840 → naturaleza vs. SIN SALIDA (2D) → sofá con móvil, el ratón niega y guiña, TÚ NO ERES UN RATÓN.
- `monigote.ts`: copia ampliada de la de `stanford` + `drawMouse` (poses stand/walk/run/up/fight/groom/pose/eat/lie, corona, sudor, ratona con lazo, gris), `drawPup`, `drawHand`, brazos `plans` y `phone`.
- `world.ts`: caja a escala de ratón (9x9, torres de malla con nidos, comedero, bebederos, túneles), laboratorio y salón. Ratones = planos con textura compartida por pose (`mouseTex`), siempre de cara a cámara.
- `inserts.tsx`: insertos 2D con el mismo Pen. En los planos 2D no se monta el 3D (más rápido).
- Audio: `mix_universo25.py` → `public/mix_universo25.wav`. Tiempos: `public/words_universo25.json` → `src/universo25/captions.json`.

```bash
npx remotion still src/index.ts Universo25 out/f.png --frame=980 --scale=0.5 --props='{"dpr":0.5,"noaudio":true}' --gl=swangle --browser-executable=/usr/bin/google-chrome
```
- Para muchas capturas, empaquetar una vez (`npx remotion bundle src/index.ts --out-dir=X`) y pasar `X` a `remotion still`: va mucho más rápido.

## Vídeos B3 · TV retro (skill directing-stickman-videos)
- `src/b3talento/` (`B3Talento`, 45,3 s): «falta de experiencia no es falta de capacidad». Pictograma `fig()` como la muestra B3 (cabeza separada, tronco cápsula, contorno oscuro en brazo/pierna de delante, manos por cinemática inversa: `hf`/`hb` = "chin" | "brow" | "knee" | punto). Sin cabecera ni música (la pone el usuario).
- `src/foco/` (`Foco`, 39,4 s): «¿Por qué crees que todo el mundo se ha fijado en ti?» (efecto foco, sin citar estudios). 13 planos `SH` con transiciones `CUTS` (src/fx/Transitions.tsx); subtítulos en un canvas aparte para que no les afecten. Audio `mix_foco.py` (efectos CC0 de la skill en `public/foco/sfx`, sin música).
- `src/critica/` (`Critica`, 41,4 s): «¿Por qué te acuerdas de la única crítica?» (sesgo de negatividad). Copia de `foco` con tarjetas check/X, tigre, balanza, libreta. Audio `mix_critica.py` (reutiliza los efectos de `public/foco/sfx`, sin música).
- `src/noche/` (`Noche`, 43,1 s): «Son las 3 de la mañana y tu cerebro te está mintiendo». Dormitorio nocturno (`room`, `sitBed`, `lieBed`), sombra-monstruo, freno, edificio dormido, amanecer, nota «MAÑANA TE PIENSO». Audio `mix_noche.py`.
- `src/atencion/` (`Atencion`, 42,2 s): «Recupera tu atención» (1 hora sin nada, camina sin auriculares, abúrrete, una pregunta al día). Números grandes 1–4, barra ATENCIÓN que se rompe. «Resetear la dopamina» se cambió por algo cierto. Audio `mix_atencion.py`.
- `src/despertarmovil/` (`DespertarMovil`, 38,7 s): «Si lo primero que haces al despertar es mirar el móvil…». 12 planos con empuje de cámara, reloj de arena TU MAÑANA, cabeza que se llena, marioneta, temporizador 20:00 y tareas con check (`hud`). Audio `mix_despertar_movil.py` (efectos CC0 extra en `public/despertar_movil/sfx`: pitido de móvil como alarma, beber, crujido, pasos de madera…).

## Rendimiento real del canal (datos YouTube vía Supermetrics, vistas desde el 27-11-2026, consultado el 11-12-2026)
- Lo que FUNCIONA: la serie «oscura» de imágenes + transiciones CapCut + subtítulos Anton (src/edad25, rasgos, interes, copia, ensueno, ultimominuto, amistad6, refuerzo, vibras…): 1.000–9.600 vistas cada uno (top: «6 lecciones de vida que deberías saber antes de los 25», 9.580). Títulos tipo «La oscura razón de…», listas «6 señales / 6 verdades…», #psicologiaoscura, 53–83 s.
- Lo que NO funciona: los vídeos animados de monigote (3D y B3): Universo 25 = 31, metabolismo = 9, 3 de la mañana = 5, alcohol = 6, Stanford = 8, Milgram = 4. Los B3 del 9–10 de diciembre (talento, foco, crítica, noche, atención, móvil al despertar) ≈ 10 vistas cada uno según el usuario.
- Conclusión: el público que YouTube ha asociado al canal es el de psicología oscura/desarrollo personal en ese formato; los animados no pasan la prueba inicial del feed. Priorizar el formato oscuro.
- `src/talentooscuro/` (`TalentoOscuro`, 45 s): el B3 «Talento» rehecho en formato serie oscura (misma voz y guion), 24 imágenes recicladas (copiadas a `public/talento_oscuro/01–25`, 09 = clip del reloj de `interes/12.mp4`), transiciones por corte + cortes secos, golpes de zoom (`KICKS`), títulos animados («No sirvo para esto» tachado, EXPERIENCIA ≠ CAPACIDAD, contador de intentos) y efectos CC0 (`mix_talento_oscuro.py`, sin música).
- `src/atencionoscuro/` (`AtencionOscuro`, 42,2 s): «Tu atención está rota» rehecho en formato serie oscura (voz de `atencion`), 25 imágenes recicladas en `public/atencion_oscuro/` con las tarjetas UNO–CUATRO de edad25, barra ATENCIÓN que se vacía/rompe/recompone, chips «0 móvil / 0 música» (a la derecha para no tapar caras), onda de ruido final. Audio `mix_atencion_oscuro.py` (efectos de `talento_oscuro/sfx` + pitido y pluck de `despertar_movil/sfx`).
- `src/focooscuro/` (`FocoOscuro`, 39,2 s): «¿Por qué crees que todo el mundo se ha fijado en ti?» rehecho en formato serie oscura (voz de `foco`), 23 imágenes en `public/foco_oscuro/`, ojos SVG que te miran (gancho) y que apartan la vista y se cierran («nadie te mira»), «Pero no.» de golpe, foco de luz móvil, fila ✓ Habla · Prueba · Equivócate bajo los subtítulos. Audio `mix_foco_oscuro.py`.
- Versiones de retención (`out/short_{talento,atencion,foco}_oscuro_x1.2.mp4`): 1,2x con `atempo` (mismo tono) + `loudnorm` −14 LUFS; gancho y primer subtítulo visibles desde el fotograma 0 (sin fundido de entrada; los primeros 15 frames se re-renderizan y se empalman con el render original); sin fundido final: corte seco 0,35 s tras la última palabra para que el Short haga bucle.
- `src/nocheoscuro/` (`NocheOscuro`, 42,03 s): «De noche todo parece peor» en formato serie oscura (voz de `noche`), 21 imágenes en `public/noche_oscuro/` (incluye las nuevas del usuario: sombra gigante, hilos rojos, lágrima, ansiedad nocturna, calle vacía, escalera hacia la luz, lectura tranquila), reloj 3:00 desde el fotograma 0, batería 3 %, pósit «Mañana te pienso». Ya nace con retención: sin fundido de entrada ni final (bucle). Audio `mix_noche_oscuro.py`. Versión 1,2x: `out/short_noche_oscuro_x1.2.mp4`.

## Guía de guion: «Stop, Stay, Feel, Finish, Send» (artículo de Tuan Le, aplicada al canal)
1. **Stop (que deje de deslizar):** usar un formato que ya funciona («robo de formato»: la serie oscura) y romper la predicción con algo inesperado. Lo ya visto da confianza (efecto de mera exposición); la sorpresa recupera la atención (procesamiento predictivo).
2. **Stay (que se quede):** abrir una pregunta en los 2 primeros segundos y NO responderla hasta el final (teoría del hueco de información). Si se responde pronto, se van. En esos 2 s orientar: dónde estamos, quién habla, qué tipo de vídeo, a qué atender (una credencial verdadera ayuda: «la psicología lo llama…»).
3. **Feel (que le importe):** palabras que se puedan imaginar (si no ves la imagen al leerlo, reescribir) y hablar de la vida del espectador («tú»), no de conceptos.
4. **Finish (que llegue al final):** todo lo que se plantea se paga al final (pistola de Chéjov); cada plano aporta información nueva o se corta; unir las frases con «pero» / «así que», nunca «y luego».
5. **Send (que lo comparta):** que se pueda resumir en una frase y que deje una emoción de alta energía (sorpresa, asombro, humor, indignación, ansiedad); la tristeza se comparte poco. Pensar: ¿qué dice de quien lo comparte?
- `hf/metacog/` (proyecto **HyperFrames**, 49,1 s): «Hay una forma de cortar el bucle de pensar demasiado…» (metacognición). Primer vídeo hecho con las skills nuevas: HTML + GSAP renderizado con `node .claude/skills/hyperframes/scripts/plugin-cli.mjs render`. GSAP va en local (`assets/gsap.min.js`, sacado de npm: el CDN está bloqueado). `tools/gen.py` genera `index.html` (23 planos con Ken Burns + transiciones: tajo que parte la imagen, whip, punch, giro, dip, glitch, flash) y `compositions/captions.html`; `compositions/overlays.html` (bucle girando, título del gancho desde el fotograma 0, cronómetro, NADIE, visor REC «TOMA 47», TRAMPA, contador de repeticiones + barra VERDAD, sello HECHO, METACOGNICIÓN, tachado, distancia, etiqueta MIEDO, ecos, final) está escrito a mano. Voz editada: sin el «¡Ah!» de ElevenLabs y pausas a 0,22 s (`public/metacog/voz_edit.wav`). Audio: `mix_metacog.py` → `hf/metacog/assets/mix.wav`.
- `hf/ninointerior/` (HyperFrames, 41,2 s; 1,2x = 34,4 s): «Lo que te hacía sentir vivo entre los 5 y los 10 años sigue haciéndolo» (niño interior). 27 imágenes del usuario hechas con `out/prompts_nino_interior.md` (originales en `public/nino_interior/img/NN.webp`, numeradas por prompt): infancia en luz dorada / adulto en oscuro y rojo. `tools/edit_voz.py` recorta las pausas a 0,22 s (`voz_edit.wav`, tiempos re-transcritos en `words_edit.json`); `tools/gen.py` genera planos y subtítulos (frases repartidas en trozos de 2–3 palabras, palabras de infancia en dorado y del «mundo» en rojo); `compositions/overlays.html` a mano: título del gancho desde el fotograma 0, rebobinado VHS con la edad 34→5→10, llama que late, visor ▶ PLAY → ❚❚ PAUSA, HÉROES/SUPERMAN/SPIDER-MAN/STAR WARS gigantes con líneas de cómic, etiquetas NORMAS/DINERO/APROBACIÓN, segundo rebobinado, «¿Qué era lo tuyo?» y bocadillo de comentario. Audio `mix_nino_interior.py` (el rebobinado se hace con swishes invertidos + ticks + clic de cámara reales).
- `hf/lecciones30/` (HyperFrames, 59,75 s; 1,2x = 49,9 s): «6 lecciones que deberías saber antes de los 30», secuela del vídeo más visto (edad25). Guion `out/guion_lecciones_30.md`, prompts `out/prompts_lecciones_30.md`; 17 imágenes nuevas (`public/lecciones30/img/01–17.webp`) + tarjetas UNO–SEIS y puerta del 6 recicladas de `public/edad25/` (02, 03, 05, 07, 10, 13, 17). La voz NO incluye «Guárdalo…» (va como texto al final). Pausas a 0,22 s y 0,32 s antes de cada «Número…» (`tools/edit_voz.py`). `tools/gen.py`: subtítulos sin trozos que acaben en «a/de/que…», barrido de cámara por los bocadillos del móvil (`PAN`). Overlays: título «ANTES DE LOS 30» bajo la tarta, barra de progreso segmentada tipo historias (el 6 parpadea en el gancho), X sobre jefe/pareja/suerte, casillas DORMIR/MOVERTE/COMER BIEN, «+1 €», «NO.», TARDE tachado, dorsales 30/40/50, GUÁRDALO. Audio `mix_lecciones30.py`. Al subir: no usar `git add -f` sobre la carpeta (mete `renders/` y `.hyperframes/`).
