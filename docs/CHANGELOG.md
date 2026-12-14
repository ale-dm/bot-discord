# Changelog — El Duende

Registro de cambios de esta sesión de trabajo. Se actualiza según se va avanzando.

## 2026-12-14 (🎁 Ventajas por nivel editables y las que faltaban, #789, #792, #793, #794, #804, #806, #807, #808, #809 y #810)

- **🎁 Panel de ventajas**: `/paneladmin` → Niveles → 🎁 Ventajas lista cada ventaja con sus escalones y permite cambiarlos
  (`nivel:valor` separados por comas) o volver a los de por defecto; todo se audita. Los escalones se guardan por servidor en
  el ajuste `ventajas.escalones`.
- **🏦 Banco** (#792): interés de depósitos y del ciclo semanal más alto en los niveles 12, 20 y 30 (+10, +20 y +30 %).
- **🛒 Tienda** (#793): 5 % de descuento desde el nivel 12 y 10 % desde el 25, también en la confirmación de compra.
- **🎰 Casino** (#794): apuesta máxima +25 % desde el nivel 16 y +50 % desde el 30, sobre el tope del servidor o del juego.
- **💼 `/trabajar`** (#809): 20 % menos de espera desde el nivel 8 y 40 % desde el 20.
- **🛡️ Seguro antirrobo** (#810): 25 % más barato desde el nivel 16.
- **🍿 Pedidos de Plex/Seerr** (#806): 1, 2 o 3 pedidos extra al día en los niveles 8, 16 y 25; un límite del servidor
  de 0 sigue siendo sin límite.
- **🎬 Sesión de cine** (#807): convocar una sesión exige el nivel 20 (también al enviar el formulario).
- **🎟️ Sorteos y lotería** (#808): una o dos oportunidades extra desde los niveles 20 y 30 (más boletos de lotería y más
  peso al elegir ganador en los sorteos).
- **🧠 Memoria del Duende** (#804): desde el nivel 12 guarda hasta 25 notas (en vez de 15), pasa más notas relevantes al
  modelo y amplía el espacio del perfil en el prompt; editar el perfil en el panel conserva todas las notas.
- Quedan abiertas las ventajas #799 (fondo o color de perfil, ligada a #692), #802, #803, #805 y #812 (requiere #754).
- Sin migración ni variables nuevas. `npm run check` en verde (295 suites, 3771 tests).

## 2026-12-14 (🔌 /conectar: aviso, permanencia y ventajas, #650, #651 y #797)

- **⏰ Aviso antes de salir**: 5 minutos antes de caducar, si hay gente en el canal, el bot avisa en el canal donde se pidió con un botón **+2 h**; un solo aviso por caducidad, sin aviso en guardia ni con el canal vacío.
- **👥 No se sale con gente**: al caducar, si queda alguna persona en el canal (los bots no cuentan), el bot se queda y vuelve a mirar cada minuto; sale cuando el canal se queda vacío y aguanta que se borre el canal o que lo expulsen.
- **🎁 Ventajas**: `/conectar` permite **4 horas desde el nivel 12** y la **Guardia del Duende** se desbloquea en el **nivel 20** (las guardias que ya existan no se quitan).
- Sin migración ni variables nuevas. `npm run check` en verde (292 suites, 3750 tests).

## 2026-12-14 (📄 Páginas en MyInstants, #777)

- 🔎 MyInstants pasa de página en los populares y en las búsquedas: 19 sonidos y un botón para la siguiente.

## 2026-12-14 (🎨 Color de nombre propio, #800)

- 🎨 Color de nombre, en tu `/perfil`, elige el color del nombre como ventaja del nivel 50.

## 2026-12-14 (🧙 El Duende se calla si falla sin que le hablaran, #659 y #660)

- Si nadie le había hablado y no puede responder (o no queda cupo), no publica nada.
- Una respuesta que no llega no gasta cupo diario.

## 2026-12-14 (🎁 Ventajas ajustadas a la escalera nueva, #789)

- Los escalones pasan a los niveles 10, 15, 20, 25, 30 y 35, los de los roles del servidor.

## 2026-12-14 (🎁 Ventajas por nivel, #789)

- Más respuestas del Duende, más favoritos y propuestas, guardar sonidos sin aprobación y frases más largas según el nivel;
  se ven en `/perfil`.

## 2026-12-14 (🧙 El Duende no se apropia de tu nivel)

- La consulta de nivel dice de quién son los datos y cuánto falta de verdad, y pide contestar solo lo preguntado.

## 2026-12-14 (🤫 El Duende, más corto y menos pesado, #785)

- Contesta con una frase corta, sin preguntas para alargar, y saca los temas de cada perfil solo de vez en cuando.
- Sin que le hablen responde al 10 % de los mensajes (30 % con la conversación activa).

## 2026-12-14 (✨ XP por usar sonidos)

- 15 XP por sonido (uno cada 5 s, con alguien escuchando) y 5 XP para quien lo subió; categoría 🔊 Sonidos en el pase.
  Configurable en `/paneladmin` → 🔊 Sonidos → ✨ XP.

## 2026-12-14 (🔌 Botones en /conectar, #643 y #652)

- La respuesta de `/conectar` permite alargar (+30 min, +2 h), salir y publicar el panel de sonidos.

## 2026-12-14 (⭐ Favoritos, #641)

- ⭐ Mis favoritos junta los sonidos del servidor que elijas y los de MyInstants. Migración 108.

## 2026-12-14 (📊 Sonidos por persona, #647)

- Se apunta quién pide cada sonido. 🏆 Más usados enseña quién pone más cada uno, quién más lanza y tu top. Cuenta desde
  ahora. Migración 107.

## 2026-12-14 (🆕 Los recién subidos se ven, #759)

- El botón de un sonido lleva 🆕 durante sus primeras 36 horas.

## 2026-12-14 (⚡ Sonidos de fuera sin guardarlos y favoritos, #773)

- 🔎 MyInstants muestra los resultados como botones en el propio panel; YouTube permite soltar la vista previa.
  Favoritos personales, volumen nivelado e interruptor de administración. Migración 106.

## 2026-12-14 (🔇 Los sonidos se oyen al entrar el bot al canal)

- El bot espera a que el cifrado de voz esté listo antes de soltar el sonido; antes, lo enviado entretanto no se oía.

## 2026-12-14 (📺🔎 Sonidos desde YouTube y MyInstants, #750 y #752)

- ➕ Otros sonidos → 📺 YouTube (enlace y tramo de hasta 20 s) y 🔎 MyInstants (búsqueda). Vista previa en privado; un
  admin guarda y el resto propone. La imagen incluye `yt-dlp`.

## 2026-12-14 (🎛️ Fila de controles nueva y un panel por canal, #766 y #648)

- Solo cambia la fila de abajo: ⚙️ Opciones y ➕ Otros sonidos la sustituyen sin mensajes nuevos, y ↩️ vuelve. La
  página es un solo botón que rota.
- Un panel por canal (el anterior se borra) que se repinta solo al cambiar los sonidos. Migración 105.

## 2026-12-14 (🗣️ Decir algo desde el panel de sonidos, #753)

- ⚙️ Opciones → 🗣️ Decir algo: escribes una frase, eliges voz y suena junto a los sonidos.

## 2026-12-14 (🔵 El botón se marca mientras suena, #749 y #760)

- El botón de cada sonido se pone azul mientras suena y el panel enseña «Sonando ahora» con quién lo puso; al acabar,
  vuelve a gris y queda como «Último».

## 2026-12-14 (⚙️ Opciones y orden en el panel de sonidos, #748)

- Se quita 🔍 Buscar. **⚙️ Opciones** reúne Aleatorio, Mi entrada, Más usados y Proponer, y un botón cambia el orden
  (fecha, uso, nombre). Caben 20 sonidos por página (15 con categorías).

## 2026-12-14 (🔁 El mismo sonido empieza de cero, #745)

- Pulsar un sonido que ya está sonando lo reinicia, en vez de sonar dos veces a la vez. Los demás siguen.

## 2026-12-14 (🎚️ Varios sonidos a la vez, sin cola ni espera, #743)

- El bot mezcla los sonidos: cada uno empieza al pulsarlo, hasta 5 a la vez. Se quitan la cola y la espera de 10 s entre
  pulsaciones de una persona. ⏹️ Parar corta todos.

## 2026-12-14 (🎛️ Aleatorio, Mi entrada y Proponer en el panel, #741)

- Los tres tienen su botón en el panel; 🏆 Más usados enseña solo el ranking. Para hacer sitio, el panel pasa a 15
  sonidos por página (10 si hay categorías).

## 2026-12-14 (🕘 El panel dice cuál fue el último, #644)

- El panel enseña qué sonido sonó por última vez y quién lo puso, sin mensajes nuevos ni menciones.

## 2026-12-14 (📶 El panel ordena por uso, #640)

- Los sonidos más usados salen primero. El orden se recalcula una vez por semana (desde el lunes, hora de Madrid) y lo
  subido entretanto va al final. Migración 104.

## 2026-12-14 (♾️ Sin tope de sonidos, #658)

- Se quita el límite de 40 sonidos por servidor. La lista de `/paneladmin` → 🔊 Sonidos va por páginas.

## 2026-12-14 (💾 Copia de los audios, #642)

- La copia diaria incluye los audios de `/sonidos` (`data/backups/sonidos-AAAA-MM-DD/`), con la misma retención.

## 2026-12-14 (⏹️ Parar los sonidos, #639)

- Botón ⏹️ Parar en el panel: corta el sonido y vacía la cola. Para admins y para quien esté en el canal del bot.
- 🎲 Aleatorio pasa al menú de 🏆 Más usados.

## 2026-12-14 (🤫 Los sonidos suenan sin dejar mensaje, #638)

- Pulsar un sonido (o 🎲) ya no responde «Sonando…». Solo hay mensaje privado si falla o si queda en cola, y el de la
  cola se borra al llegar el turno.

## 2026-12-13 (➕ Proponer sonidos, #637)

- Cualquiera propone un sonido en `/sonidos` → 🏆 Más usados → ➕ Proponer un sonido (mismos límites que la subida de
  admin; 3 pendientes por persona). Un admin lo escucha, lo aprueba o lo rechaza en `/paneladmin` → 🔊 Sonidos →
  📥 Propuestas, y quien lo propuso recibe un DM. Migración 103 (`sonido_propuestas`).

## 2026-12-13 (🚪 Sonido de entrada, #636)

- Cada persona elige en `/sonidos` → 🏆 Más usados → 🚪 Mi entrada un sonido que suena cuando entra al canal de voz en el
  que ya está el bot (`/conectar` o guardia). Como mucho uno cada 5 minutos por persona; respeta el silencio, los roles del
  sonido y la cola, y no cuenta para el ranking. Migración 102 (`sonido_entrada`).

## 2026-12-13 (🧹 Limpieza: `src/commands` solo con comandos, #635)

- Los botones de listas, reseñas y ruleta de `/plex` pasan a `src/paneles/plexAcciones/`; al arrancar ya no salen los 3
  avisos de «no exporta un comando».
- Fuera `scratch_y.py`, un script temporal que iba dentro de la imagen.

## 2026-12-13 (🔔 Las alertas que no llegan dejan rastro, #634)

- Cada DM de alerta que falla deja un aviso en el log con el destinatario y el motivo.

## 2026-12-13 (🌐 Los errores de red ya no reinician el bot, #633)

- El handshake vencido de un websocket que `@discordjs/ws` ya había abandonado se registra como aviso en vez de
  reiniciar el proceso. El resto de excepciones no capturadas reinician como antes.
- Todas las conexiones de voz escuchan `error` (`core/conexionVoz.js`); antes solo la de `/conversación`.

## 2026-12-12 (⌨️ Uso de comandos en 📊 Estadísticas)

- **⌨️ Comandos** es una métrica más de `/paneladmin` → ⚙️ Config Global → 📊 Estadísticas: gráfica por día, top 10 del
  periodo (con los que dieron error) y los comandos que nadie usó. Cada comando se apunta en `comandos_uso` (servidor,
  día de Madrid, comando, veces y fallos; migración 101), en vez de depender solo de los logs, que rotan.
- **Importación de los logs**: al primer arranque se pasa a la BD lo que aún queda en `logs/app-log*.txt` (una sola vez,
  apuntado en `config`). Lo de servidores en los que ya no está el bot se descarta.
- `lineasDesde` (leer los logs por fecha) pasa de `systems/resumenAdmin` a `core/lineasLog`, para compartirla sin ciclos.

## 2026-12-12 (Duende: trato según quién habla, más fino con OpenCode)

- **🧑 Perfiles al final del prompt**: el perfil de quien habla (y de quien se menciona) va ahora justo antes de la
  orden de responder, que además pide cumplir lo fijo del perfil (idioma, apodo...). Con `hy4-flash` sin razonar, las
  órdenes del perfil (p. ej. «responde en catalán») se cumplen bastante más.
- **⚡ Sin consultar el perfil que ya tiene**: `consultar_perfil_persona` ya no se usa para quien aparece en «Perfiles a
  tener en cuenta ahora mismo»; un saludo pasa de 2 llamadas (~5 s) a 1 (~2,5 s).
- **✂️ Recorte de frases**: `limitToSentences` ya no parte «104.268» ni «0.54» (solo corta en `. ! ?` seguido de
  espacio o en un salto de línea).
- **🈲 Sin palabras en chino colándose**: de la respuesta de OpenCode se quitan los caracteres chinos/japoneses/coreanos
  si el mensaje no traía ninguno.
- **📝 Log neutro**: «Respuesta del Duende» en vez de «Respuesta de Gemini».
- **🧠 Recuerdos automáticos que de verdad salten**: miran a cada persona cada 8 mensajes de 30 caracteres o más (antes
  10 de 60, y lo acumulado caducaba en 1 h; ahora 12 h). Sin `alertas.admin_ids`, la propuesta va al dueño del servidor
  (como las alertas), que puede guardarla o descartarla. Desde que existen no se había propuesto ninguno.
- **🔔 Avisos de gasto en Gemini**: DM a los admins si OpenCode falla y responde Gemini (como mucho cada 3 h) y cuando se
  llega a `GEMINI_MAX_LLAMADAS_DIA`.
- **🧱 Medidor de bloqueos del event loop**: cada minuto mira cuánto se ha quedado parado el proceso y, si pasa de
  `BLOQUEO_UMBRAL_MS` (500), lo deja en `warn-log.txt`. El último valor sale en 🩺 Sistema → ⏱️ Latencias. Para
  averiguar de dónde salían los «Unknown interaction» de `/sonidos`.
- **🤖 Probar IA** (antes Probar Gemini) prueba OpenCode si es quien responde, sin gastar Gemini.
- **🔇 `/conversación` con Live apagado** (`DUENDE_LIVE_MODEL=desactivado`) lo dice claro en vez de fallar al conectar.
- **🔊 Voz con Edge TTS, gratis**: `/tts`, el Duende por voz y 🔊 Probar voz usan Edge TTS (`msedge-tts`, voces
  neuronales de Microsoft; ~1 s por frase) y solo si falla, Gemini TTS. Las voces de Gemini se traducen a la española
  más parecida (Charon → Álvaro, Kore → Elvira...). `TTS_PROVIDER=auto|edge|gemini`. Probado en el contenedor de
  producción: audio → Opus → Vosk lo transcribe bien. Antes se usaba `edge-tts-node`, que dejó de funcionar.
- **🎚️ Voz a medida**: voz, velocidad, tono y volumen globales en `/paneladmin` → 🤖 Duende → 🔊 Voz, y por
  personalidad en `/duende` → 🎭 Personalidad → 🗣️ Voz (lo que no cambie la personalidad, lo hereda del global). ▶️
  Escuchar manda una muestra. `/tts` ofrece las voces de Edge (Álvaro, Elvira, Ximena, Jorge, Dalia, Andrew, Ava) y usa
  la global por defecto. Edge reintenta hasta 3 veces si corta el audio (le pasa a veces a Andrew), antes de gastar Gemini. Migración 100 (`voz_velocidad`, `voz_tono`,
  `voz_volumen` en `duende_personalidades`).
- **🤖 Config Global → Duende → Modelo** enseña el modelo de OpenCode cuando es quien responde (el de Gemini, de respaldo).

## 2026-12-12 (IA: el chat y los embeddings también por OpenCode)

- **💬 `OPENCODE_CHAT=1`**: el chat del Duende va primero por OpenCode con las mismas herramientas (sus declaraciones
  se pasan a JSON Schema y el bucle es el de siempre: 4 vueltas y la última sin herramientas). También `/resumen`, el
  resumen de `/conversación` y el resto de lo que pasa por `generarConGemini`. Si OpenCode falla antes de ejecutar
  ninguna herramienta, responde Gemini; si ya ejecutó alguna, no se repite con Gemini (no se pide dos veces a Seerr).
  Modelo en `OPENCODE_CHAT_MODEL` (por defecto el de `OPENCODE_MODEL`). Cada respuesta deja en el log los tokens.
- **🧭 `OPENCODE_EMBEDDINGS=1`**: los vectores de las notas se piden a OpenCode (`OPENCODE_EMBEDDING_MODEL`, por
  defecto `text-embedding-3-small` a 256 dimensiones). La caché los guarda aparte de los de Gemini; si OpenCode
  falla, se usan las últimas notas, sin mezclar vectores.
- **🧠 Sin razonar y con menos vueltas**: a OpenCode se le manda `reasoning_effort: "none"` (`OPENCODE_REASONING`):
  con `hy4-flash` la respuesta de una pregunta con herramienta pasa de ~346 a ~57 tokens de salida y elige las mismas
  herramientas. Como mucho 2 vueltas con herramientas (`OPENCODE_MAX_RONDAS`) antes de obligar a contestar.
- **🤖 Comprobación del modelo al arrancar**: con el chat en OpenCode no se gasta la llamada a Gemini.
- Sigue en Gemini lo que OpenCode Go no tiene: `/imagen`, la voz (TTS) y `/conversación` en directo.

## 2026-12-12 (IA: arreglos de OpenCode de fondo y modelos más baratos)

- **⏱️ `OPENCODE_TIMEOUT_MS` se usa de verdad** (antes estaba fijo a 45 s) y baja a **15 s**: si OpenCode no
  contesta, `/trabajar` no hace esperar 45 + 20 s antes de pasar a Gemini.
- **↩️ Respaldo a Gemini como antes**: el texto de fondo (nuevo `src/services/llm/fondoTexto.js`) vuelve a pasar por
  `generarConGemini`, con la instrucción de brevedad, los filtros `BLOCK_NONE` y el error si responde vacío. Si
  OpenCode responde vacío también se pasa a Gemini. A OpenCode se le piden al menos 1024 tokens por si razona.
- **🏆 Trofeos de Plex** funcionan aunque solo haya clave de OpenCode (antes exigían `GOOGLE_API_KEY`).
- **🧠 Pensamiento por modelo** (`src/services/duende/geminiAjustes.js`): `thinkingBudget` en los 2.x y
  `thinkingLevel` MINIMAL/LOW en los 3.x, que no admiten `thinkingBudget: 0`.
- **💰 Los más baratos por defecto**: `GEMINI_MODEL` `gemini-2.5-flash-lite` (respaldos `3.1-flash-lite` y
  `3.5-flash-lite`), `/imagen` `gemini-3.1-flash-lite-image`, TTS `gemini-3.8-flash-lite-tts` y OpenCode `hy4-flash`
  ($0,07/$0,28 por 1M; `deepseek-v4.1-flash` cuesta el doble y exige región Global).
- **🛑 Topes diarios de todo el bot** que sobreviven a los reinicios, para que el saldo de prepago no se vacíe de golpe:
  `GEMINI_MAX_LLAMADAS_DIA` (300 llamadas de texto; las que fallan no cuentan) e `IMAGE_GEN_DAILY_LIMIT_GLOBAL` (15
  imágenes). Revisado qué hace el bot al encender tras días sin saldo: no reprocesa nada (los recuerdos fallidos se
  descartan, los mensajes de mientras estaba apagado no se contestan, los trofeos van con tope de 150 nombres por
  sincronización y el Wrapped no usa IA); solo la comprobación del modelo hace una llamada.
- **📚 Restauradas** las entradas del 2026-12-12 sobre el análisis de la migración, que se habían borrado.
- **✅ Verificación**: tests nuevos en `tests/opencodeFondo.test.js`; `npm run check` en verde.

## 2026-12-12 (IA: Gemini barato + OpenCode de fondo)

- **🧭 Migración descartada**: la migración completa a OpenCode queda en pausa. Gemini sigue siendo el proveedor
  principal (chat, tools, `/imagen`, TTS y `/conversación`) y **OpenCode Go** se usa solo para tareas de fondo.
  Plan y coste en [IA-GEMINI-OPENCODE.md](planificacion/IA-GEMINI-OPENCODE.md).
- **🧩 OpenCode de fondo**: nuevos `src/services/llm/opencode.js` y `src/services/llm/fondo.js`. Con
  `OPENCODE_FONDO=1` y `OPENCODE_API_KEY`, los trofeos de Plex, los mensajes espontáneos, los recuerdos automáticos
  y `/trabajar` usan OpenCode Go; si OpenCode falla, la tarea vuelve a Gemini. Sin flag, todo sigue igual.
- **💰 Modelos de Gemini**: producción pasa a `gemini-2.5-flash-lite` (texto), `gemini-3.1-flash-lite-image`
  (imágenes) y `gemini-3.8-flash-lite-tts` (voz). `gemini-2.5-flash` está deprecado y `gemini-3-pro-image-preview`
  figura con shutdown; el mapa antes/después está en el plan.
- **🔐 Logger**: `OPENCODE_API_KEY` entra en los secretos y se tapa `Authorization: Bearer ...` (DT-28).
- **📚 Documentación**: fuera `MIGRACION_OPENCODE.md` y `planificacion/migracion-opencode/`; el índice,
  [SIGUIENTES_PASOS](SIGUIENTES_PASOS.md) y [TAREAS](planificacion/TAREAS.md) apuntan al plan híbrido. T-36 para
  probarlo en Discord.
- **✅ Verificación**: `npm run check` en verde (3.609 tests en 267 suites). Sin migraciones.

## 2026-12-12 (docs: revisión de la migración a OpenCode y planes por fase)

- **🧭 `MIGRACION_OPENCODE.md` (retirado) reescrito** tras auditar el PR #625 contra el
  código: inventario fichero a fichero (54 JS de `src/` y `scripts/`, 41 tests), variables reales, datos guardados que
  cambian (**migración 100** en la F1: `duende.model` de Gemini y `duende_notas_vectores`; **101** en la F3: voces de
  `duende_personalidades`), arquitectura con **fachada** sobre `geminiClient`, una sola recomendación (**Console**),
  ramas contra `developer`, rollback realista (sin volver a Gemini) y una fe de erratas del PR.
- **📋 Planes de implementación** en `planificacion/migracion-opencode/` (retirado):
  F0 (spike) a F6 (limpieza) y uno aparte para dependencias, Node y CI. Cada uno con rama, ficheros y líneas, pasos,
  tests, criterios de aceptación, documentación y rollback.
- **🔎 Hallazgos nuevos**: `modeloGemini.js:15` tiene modelos de Gemini como respaldo por defecto (se cambia en la F1);
  `/tts`, el panel de personalidades y `duende_personalidades.voz` usan voces de Gemini; `liveVoz` importa
  `@google/genai` (`/conversación` pasa a mantenimiento en la F5 antes de quitar el SDK); el id de alerta `gemini` se
  mantiene porque está guardado en `alertas.tipos`.
- **🐞 Registrados**: E-16 (`/ayuda` lista `/ia`), E-17 (`scripts/voz-test.js`) y DT-28 (el logger no tapa `Bearer`).
- **📚 Coherencia**: [SIGUIENTES_PASOS](SIGUIENTES_PASOS.md) (siguiente migración, la 100; referencia a la sección 4;
  estado de la migración de IA), [README](README.md) y la nota de T-05 en [TAREAS](planificacion/TAREAS.md).
- **✅ Verificación**: solo documentación, sin migraciones. `npm run check` no se ha podido ejecutar (el entorno local
  tiene Node 26 y `better-sqlite3` 12.2.0 no compila); Prettier ignora los `.md`. Enlaces relativos revisados a mano.

## 2026-12-12 (docs: análisis de la migración a OpenCode + TTS local)

- **🧭 Análisis cerrado para dejar Gemini**: nuevo `MIGRACION_OPENCODE.md` (retirado) con
  inventario de los 273 usos de Gemini en 49 archivos, arquitectura objetivo (Go/Console para texto y embeddings,
  Console para imágenes, TTS local Supertonic 3, live local o desactivado), fases, riesgos, coste y checklist.
- **🔊 TTS local probada en el contenedor de producción**: Supertonic 3 + sherpa-onnx genera español inteligible
  (218 caracteres → 20,8 s de audio en 4,5 s); WAV → Ogg Opus con el ffmpeg del bot; transcripción exacta con Vosk.
- **📰 Novedades y dependencias**: `discord.js` 14.28.1 disponible (v15 sigue en dev), 3 vulnerabilidades high de
  producción (`follow-redirects`, `undici`, `ws`), `better-sqlite3` 13 con el aviso de la migración 007, Node 26 LTS,
  acciones de CI desactualizadas (checkout/setup-node v4 → v7) y sin Dependabot. Precios actuales de OpenCode
  (DeepSeek V4.1 Flash al 60 %, Seedream 5.5, GPT-Live, etc.).
- **📚 Índice y siguientes pasos**: enlazado desde [README](README.md), [SIGUIENTES_PASOS](SIGUIENTES_PASOS.md) y
  [TAREAS](planificacion/TAREAS.md) (T-05 queda cubierta por el nuevo plan).
- **✅ Verificación**: `npm run check` en verde (3.601 tests en 266 suites). Sin cambios de código ni migraciones.

## 2026-11-07 (test de trofeos de Plex con fecha que caducó en noviembre)

- **🧪 `tests/plexTrofeosFechas.test.js`**: fallaba desde el 1 de noviembre de 2026. Los trofeos de prueba tienen ventana de octubre y, pasada su fecha de fin, uno sin completar deja de verse (`visibleHasta`, `systems/plexTrofeos/candidatos.js`), así que el test recibía `undefined`. Ahora el bloque fija `Date` al 31 de octubre de 2026 (solo `Date`; los temporizadores siguen siendo reales). Sin cambios en el código del bot.
- **✅ Verificación**: `npm run check` en verde.

## 2026-10-29 (test de imágenes del Duende que fallaba a medianoche)

- **🧪 `tests/duendeFase11.test.js`**: el test de cooldown y cuota diaria de imágenes usaba la hora real y fallaba si se ejecutaba justo antes de las 00:00 de Madrid, porque la cuota se reiniciaba a mitad del test (hizo fallar una vez la CI de #620). Ahora usa una hora fija. Comprobado: con la hora a las 23:59 de Madrid fallaba siempre y con la hora fija pasa. Solo cambia el test; `npm run check` en verde.

## 2026-10-28 (póker Texas hold'em, #531)

- **🃏 /poker**: mesas públicas de Texas hold'em entre jugadores (sin bots), de 2 a 6, con ciegas fijas de 50/100 y sin rake. `/poker abrir [compra]` abre la mesa en el canal; te sientas comprando de 1.000 a 10.000 fichas con efectivo y al levantarte (entre manos) las cobras: el dinero solo entra y sale ahí. Preflop, flop, turn y river con retirarse, pasar, igualar, subir (formulario) y all-in; botes laterales con los all-in y showdown con la mejor mano de 5 entre 7 (empates y kickers; la ficha que sobra va al primero tras el botón). 45 segundos por turno: al agotarse, pasa si puede y si no se retira; tres seguidos te dejan sentado fuera (🔙 para volver). Las manos se reparten solas mientras haya 2 con fichas. Si la mesa no se llena en 2 minutos, o pasan 10 sin manos, se cierra devolviendo las fichas; si un reinicio corta una mano, al arrancar se devuelven las fichas de antes de esa mano. `/poker estadisticas` con manos jugadas y ganadas.
- **Migración 099** (`poker_mesas`, `poker_asientos`, `poker_stats`). **✅ Verificación**: 33 tests nuevos (evaluador: cada categoría, desempates, kickers, rueda, empates y mejor de 7; la mano: ciegas y turnos a 2 y a 3, acciones válidas, retirada, resubida, showdown, botes laterales, bote dividido y tiempo agotado; las mesas: sentarse y levantarse, fichas y estadísticas, tres tiempos, reinicio y cierre; Discord: botones y turno por tiempo); `npm run check` en verde.

## 2026-10-28 (recompensa por invitar, #522)

- **📨 Invitaciones**: al entrar alguien, el bot compara los usos de las invitaciones del servidor con la foto anterior para saber cuál usó y quién la creó (la vanity no cuenta). Cuando el invitado lleva 7 días y llega al nivel 5, quien invitó cobra 500 🪙, más 2.500, 5.000 y 15.000 al llegar a 5, 10 y 25 invitados madurados (cron cada hora, con DM; aviso nuevo en `/avisos`). Anti-abuso: una vez por persona y servidor aunque salga y vuelva, sin autoinvitaciones, sin cuentas de Discord de menos de 7 días, sin invitaciones cruzadas y sin ráfagas de más de 10 en 24 h; si el invitado se va antes de madurar, no se paga. `/invitaciones` enseña tus invitados por estado, lo cobrado, el próximo hito y el top 10.
- Necesita que el bot pueda ver las invitaciones (permiso Gestionar servidor); sin él no se apunta nada y lo dice el log.
- **Migración 098** (`invitaciones`). **✅ Verificación**: 12 tests nuevos (qué invitación se usó, anti-abuso, maduración con pago único, hitos, invitado que se va, enganche con Discord sin y con permiso, cron con DM y pantalla); `npm run check` en verde.

## 2026-10-28 (bingo de sala, #528)

- **🎱 /bingo**: abre una sala en el canal; se entra con 🎟️ Entrar pagando la entrada fija del servidor (100 por defecto, en 🎟️ Más economía), que forma el bote. De 2 a 6 jugadores; empieza cuando la abre quien la creó, al llenarse o a los 2 minutos (sin gente, se devuelve todo). Cartones de 5×5 al estilo americano con el centro libre, generados en el servidor; el bot canta una bola cada 3 segundos editando el mensaje y marca solo. Gana quien completa el cartón entero (solo bingo); con varios en la misma bola, se reparte. El orden de las bolas se fija al empezar, así que una partida cortada por un reinicio se termina igual en el cron. 🎫 Mi cartón lo enseña en privado. Cupo de 10 partidas al día por persona y respeta la autoexclusión del casino.
- **Migración 097** (`bingo_partidas`, `bingo_jugadores`). **✅ Verificación**: 13 tests nuevos (cartones, entrar y sus límites, cupo diario, empezar y cancelar con devolución, bola del bingo y pago único, reparto entre varios, canto, partidas huérfanas y pantallas); `npm run check` en verde.

## 2026-10-28 (carreras con cuotas, #535)

- **🏇 Carreras**: con un canal elegido en ⚙️ Config Global → 🛡️ Economía → 🎟️ Más economía → 🏇 Carreras, cada 15 minutos (en punto, y cuarto, y media y menos cuarto) corren 6 caballos. Cada uno tiene un peso al azar y una cuota fija sacada de su probabilidad con un 10 % de margen para la casa. Se apuesta con los botones del mensaje (una apuesta por persona y carrera, de 10 al tope del servidor, 1.000 por defecto; primero el dinero negro, como en el casino, y respetando la autoexclusión y el límite de pérdidas). Aviso 2 minutos antes; a la hora, el servidor decide el ganador con los pesos, paga lo apostado × la cuota y la carrera se anima editando el mensaje 5 veces cada 3 segundos. Una carrera que pilló el bot apagado se resuelve al arrancar, sin animación. `/carreras` enseña la próxima y las últimas.
- **Migración 096** (`carreras`, `carrera_apuestas`). **✅ Verificación**: 12 tests nuevos (cuotas y margen, ganador ponderado, horario, apostar con sus límites y la autoexclusión, pago único, carrera sin apuestas, cron con aviso y animación, sin animación tras un apagado, fotogramas y formulario); `npm run check` en verde.

## 2026-10-28 (torneos de casino, #525)

- **🏆 Torneos de casino**: un admin crea uno en ⚙️ Config Global → 🛡️ Economía → 🎟️ Más economía (canal, juego o todos los del casino, inscripción, cuándo empieza y de 1 a 72 horas). El bot publica el mensaje con 🎟️ Inscribirme; la inscripción (del efectivo) forma el bote, sin aportación de la casa. Durante el torneo cuenta la ganancia neta de las partidas de ese juego en esa ventana (sacada de la tabla del casino), con la clasificación en directo. Al terminar se reparte 50/30/20; los empates suman sus premios y los reparten, y las plazas siguientes se corren. Con menos de 2 inscritos, o si un admin lo cancela antes de empezar, se devuelve todo. Uno a la vez por servidor. `/torneo` enseña el actual.
- **Migración 095** (`torneos`, `torneo_inscritos`). **✅ Verificación**: 11 tests nuevos (validaciones, inscripción única, clasificación por juego y ventana, reparto con empates y con dos jugadores, cancelaciones con devolución, pago único al terminar, cron, botón y formulario del panel admin); `npm run check` en verde.

## 2026-10-28 (encargos semanales de economía, #523)

- **📋 Encargos** en `/perfil` → 💰 Economía: tres retos por persona y semana (lunes a domingo, hora de Madrid), uno fácil, uno medio y uno difícil (100, 250 y 500 🪙), de un catálogo de acciones positivas: ganar en el casino, acertar apuestas, robar con éxito, trabajar, escribir, estar en voz, jugar retos y completar logros. Nunca retos de gastar dinero. Avanzan solos con la actividad real, no pasan de la meta y se cobran con un botón, una sola vez (con el impuesto de ingresos). Lo que no se completa caduca con la semana, sin penalización.
- El registro de actividad del pase (`pase.registrarSeguro`) avisa también a los encargos, así que avanzan aunque el pase esté apagado y sin depender de sus tablas; se suman avisos desde robos, trabajo, ganancias del casino y apuestas acertadas.
- **Migración 094** (`encargos`). **✅ Verificación**: 10 tests nuevos (asignación fija por persona y semana, fin de semana, progreso con tope, cobro único con impuesto, caducidad, enganche con el pase apagado y con el casino, pantalla y botones); `npm run check` en verde.

## 2026-10-28 (préstamos entre jugadores, #520)

- **🤝 /prestamo**: `proponer usuario cantidad interes dias` ofrece un préstamo (interés de 0 a 50 %, plazo de 1 a 30 días, como mucho el 25 % de tu banco); le llega un DM con ✅ Aceptar y ❌ Rechazar (caduca a las 24 h). Al aceptar, el dinero pasa de banco a banco. `/prestamo ver` enseña los dados y recibidos, para pagar antes (entero o a plazos, del efectivo) o cancelar una propuesta. Al vencer, el bot cobra solo, primero del banco y luego del efectivo; lo que falte queda como deuda y se reintenta cada 10 minutos. Avisos por DM un día antes, al cobrar y al pasar a deuda (aviso nuevo en `/avisos`). Topes: 5 préstamos dados o propuestos por prestamista y 3 abiertos por prestatario. Un préstamo aceptado no se cancela.
- **Migración 093** (`prestamos_jugadores`). **✅ Verificación**: 13 tests nuevos (límites, aceptar una sola vez, caducidad, rechazar y cancelar, pagar a plazos, cobro con deuda y reintento, avisos, cron con DM, comando y botones); `npm run check` en verde.

## 2026-10-28 (casa de subastas de objetos, #519)

- **🔨 /subastas**: se subasta un objeto transferible del inventario (no los de protección) con precio de salida, incremento mínimo y 24 o 48 horas; el objeto queda retenido. Se puja con efectivo, que se retiene y se devuelve al momento a quien queda superado. Anti-sniping: una puja en los 2 últimos minutos alarga el cierre 2 minutos, como mucho 30. Al cerrar, el objeto va al ganador y el dinero al vendedor menos un 5 % de comisión (mínimo 1), que va al bote de impuestos; sin pujas, vuelve al vendedor. Se cancela mientras nadie haya pujado. Hasta 5 abiertas por persona.
- Pantallas de abiertas, mis pujas y mis subastas; DM al ser superado, al ganar y al vender (aviso nuevo en `/avisos`). Cron cada minuto para cerrarlas.
- **Migración 092** (`subastas`, `subasta_pujas`). **✅ Verificación**: 13 tests nuevos (crear y sus validaciones, retención y devolución, puja mínima, propia y sin efectivo, anti-sniping con tope, objetos únicos, cancelar, cerrar con ganador y comisión, desierta, doble cierre, cron con DM y pantallas); `npm run check` en verde.

## 2026-10-28 (lotería semanal, #524)

- **🎟️ /loteria**: boletos de 4 números distintos del 1 al 20 (al azar o eligiéndolos), pagados solo con efectivo y con un tope por persona (100 🪙 y 10 boletos por defecto). Sorteo cada domingo a las 21:00 de Madrid: quien acierta los 4 se lleva el bote (a partes iguales; lo que no se puede repartir pasa al siguiente) y, si nadie acierta, el bote se acumula. Al sortear, si se vendió algún boleto, se suma el 10 % del bote de impuestos (tope 100.000). Si el bot estaba apagado, se sortea al arrancar y se anuncia como atrasado. Anuncio en el canal elegido y DM al ganador (aviso nuevo en `/avisos`).
- **Panel admin** ⚙️ Config Global → 🛡️ Economía → **🎟️ Más economía**: sección nueva para los ajustes de estas funciones; de momento, la lotería (canal, precio y tope).
- Tipo nuevo de movimiento **🎟️ Lotería**; el filtro de 📜 Movimientos pasa a dos desplegables al superar los 25 tipos.
- **Migración 091** (`loteria_sorteos`, `loteria_boletos`). **✅ Verificación**: 14 tests nuevos (fecha del sorteo en invierno y verano, números, compra con efectivo y tope, uno y varios acertantes, bote acumulado, aportación de impuestos con tope, doble sorteo, cron con anuncio y DM, panel y formulario); `npm run check` en verde.

## 2026-10-28 (listas de películas de Plex, #575)

- **📚 Listas** en `/plex` → ⭐ Reseñas: listas ordenadas («Top 10 de Nolan»), públicas o privadas, con títulos que hay en Plex (películas y series). Buscar sin tildes ni mayúsculas, añadir al final, subir, bajar, quitar y abrir la ⭐ ficha de cada título, aunque no tenga reseñas. Editar, cambiar la visibilidad y borrar (con confirmación) solo el dueño. Hasta 10 listas por persona y 50 títulos por lista. Cierra la épica de reseñas de Plex (#536).
- **Migración 090** (`plex_listas`, `plex_lista_items`). **✅ Verificación**: 17 tests nuevos (búsqueda, permisos, privacidad, orden, topes y pantallas); `npm run check` en verde.

## 2026-10-26 (partido político y eslogan en las elecciones)

- **🎗️ Partido y eslogan**: cada finalista los elige en ✍️ Mi programa junto con su programa (partido de 2 a 40 caracteres, sin repetir el de otro candidato aunque cambien mayúsculas; eslogan de 3 a 100). Salen en el panel de las elecciones, en la papeleta al votar, en los programas que llegan por DM, en los resultados y en el anuncio del nuevo presidente.
- **Migración 089** (`partido` y `eslogan` en `elecciones_candidatos`). **✅ Verificación**: tests de validación, partido repetido, panel, DM, papeleta y formulario; `npm run check` en verde.

## 2026-10-25 (elecciones a la presidencia del servidor)

- **🗳️ Elecciones** (`/elecciones` y un panel público que se actualiza solo): 📝 inscripción → 🗳️ primarias (pasan los 4 más votados; empates por orden de inscripción; sin primarias con 4 candidatos o menos) → 📜 programas → 🏛️ generales → 👑 mandato. Cada voto es **🔒 secreto o 📢 público**, a elección de quien vota; uno por persona y fase, cambiable. Votar y presentarse exige 7 días en el servidor.
- **Programas por DM** al empezar las generales a quien puede votar, con un aviso nuevo en `/avisos` (🗳️ Elecciones). `/avisos` pasa a tener dos desplegables al superar los 25 tipos.
- **👑 /presidente**: mover, desconectar, silenciar y ensordecer en voz (máx. 30 min, se deshace solo), liberar, y crear y borrar canales en su categoría (máx. 3). Nunca sobre admins, staff, bots, roles más altos ni sí mismo; 5 min de espera por persona; todo auditado y al canal de log de moderación. Al acabar el mandato se quita el rol, se borran sus canales y se deshacen sus castigos.
- **Panel admin** ⚙️ Config Global → 🗳️ Elecciones: abrir, cerrar ya la fase, cancelar o destituir (con confirmación), volver a publicar el panel y los ajustes `elecciones.*` (canal, rol y categoría, duraciones, límites, reelección y reinicio automático).
- **Migración 088** (`elecciones`, `elecciones_candidatos`, `elecciones_votos`, `presidencia_canales`, `presidencia_sanciones`, `presidencia_acciones`). **✅ Verificación**: 39 tests nuevos (reglas, fases, votos, programas por DM, rol, poderes y sus protecciones, reversión de castigos, canales y panel admin); `npm run check` en verde (255 suites, 3448 tests).

## 2026-10-25 (exchange de apuestas entre jugadores, #533)

- **🔁 Exchange** en la ficha del partido: libro privado por resultado y cuota, **➕ A favor** (publicar orden con lo apostado retenido) y **🤝 En contra** (cruzar el libro: cuota más baja primero y, a igual cuota, la más antigua; cruces parciales; riesgo retenido). Solo órdenes a favor en esta versión.
- **Comisión** del 2 % de la ganancia neta, la paga quien gana; se enseña en la confirmación.
- **📋 Mis órdenes** con estados (sin cruzar, en parte, cruzada, cancelada, liquidada) y cancelar lo no cruzado. Al empezar el partido, lo no cruzado se devuelve solo cada minuto (`src/app/tareasExchange.js`).
- **Liquidación**: con el mismo resultado que el resto de apuestas, una sola vez por cruce; sin resultado, cada parte recupera lo suyo.
- **Límites**: 10 % del capital por orden, 25 % por partido y 100.000 en total.
- **Migración 086** (`exchange_ordenes`, `exchange_cruces`). **✅ Verificación**: tests de reglas, límites, motor de cruces (prioridad, parciales, propias), cancelación, cierre al empezar, liquidación (gana cada parte, comisión, sin doble pago, sin resultado, de punta a punta) e interfaz; `npm run check` en verde.

## 2026-10-25 (apuestas de sistema, #534)

- **🎛️ Sistema** en el boleto de la combinada: con 3, 4 o 5 partidos se juegan las combinaciones parciales 2 de 3, 3 de 4 o 3 de 5. Importe por combinación, coste total (máximo 50.000) enseñado antes de confirmar junto al retorno máximo y cuántos partidos se pueden fallar. Se cobra una vez y se guardan las patas y cada subcombinación.
- **Liquidación**: cada combinación acertada paga importe × sus cuotas (redondeo por combinación); un partido caducado cuenta con cuota 1,00; si se caducan todos, se devuelve el coste. Los partidos con solo patas de sistema también se consultan a la API.
- **📋 Mis jugadas**: sistemas en juego y resueltos con cada partido y cada combinación.
- **Migración 085** (`sistemas`, `sistema_patas`, `sistema_combinaciones`). **✅ Verificación**: tests del generador, el coste, los límites, el cobro, la liquidación parcial, total, nula, con anuladas y todas anuladas, el redondeo, la doble liquidación, de punta a punta con la API simulada, el boleto y Mis jugadas; `npm run check` en verde.

## 2026-10-24 (cash-out anticipado, #529)

- **💸 Retirar ya** en 📋 Mis jugadas → ⏳ En juego: cobra ahora una apuesta a un partido o una combinada que siguen en juego (también en directo). Valor = lo apostado × cuota original ÷ cuota actual − 8 % de margen, con tope de 1.000.000. En combinadas, solo si ninguna pata ha fallado; las acertadas cuentan con cuota 1.
- **Sin cuota no hay oferta**: mercado suspendido, marcador exacto, partido cerrado, otra línea o cuotas de hace más de 30 minutos (se guarda `cuotas_ts` al recibir cuotas de la API).
- **Bloqueo de 60 s**: al confirmar se recalcula; si caducó o la cuota se movió más de un 10 %, enseña la oferta nueva sin cobrar. Cobro único en una transacción (`retirada_en`), historial «Cash-out: …» y la liquidación ya no la toca.
- **Mis jugadas y estadísticas**: la retirada sale de ⏳ En juego, aparece en 📋 Resueltas como «💸 Retirada (+N)» y cuenta como resuelta con lo cobrado.
- **Migración 084**. **✅ Verificación**: tests del valor, cuándo hay cuota, bloqueo, movimiento de cuota, doble confirmación, liquidación posterior, combinadas, botones y estadísticas; `npm run check` en verde.

## 2026-10-24 (calendario de eventos, #540)

- **📅 `/calendario`** (comando nuevo, privado): lo programado por semanas o por meses con ◀ ▶, agrupado por día (hora de Madrid) y con la hora en timestamp de Discord. Junta sesiones de cine (con enlace), cumpleaños, partidos de las competiciones elegidas, el cierre de las quinielas abiertas y los eventos de los admins. Sin eventos, lo explica; con muchos, no pasa del límite del embed.
- **⚙️ Config Global → 📅 Calendario**: canal fijo y minutos de los recordatorios, competiciones y eventos propios (crear y borrar), auditados (`calendario.crear`, `calendario.borrar`, `calendario.ajustes`).
- **Recordatorios**: cada minuto (`src/app/tareasCalendario.js`, programado al arrancar), una sola vez por evento aunque el bot se reinicie; si el envío falla, se reintenta.
- **Migración 082** (`calendario_eventos`, `calendario_recordatorios`) y ajustes `calendario.*`. **✅ Verificación**: tests de rangos con cambio de hora, agregación, orden, límites, eventos manuales, recordatorios, vista, `/calendario` y panel; `npm run check` en verde. Hay que volver a registrar los comandos al desplegar.

## 2026-10-24 (avisos y strikes de moderación, #542)

- **`/avisar usuario motivo`** (comando nuevo, staff): le llega un DM al avisado con el motivo, suma un strike y se apunta en el canal de log de moderación. Pueden usarlo quienes tengan Moderar miembros, los admins y el rol de staff configurado.
- **Strikes**: caducan a los 90 días (ajustable) sin borrarse del historial. Al cruzar 3, 5, 7 y 10 (ajustables) se manda a los admins de las alertas la medida sugerida (aviso serio, silenciar 24 h, expulsión o ban). **El bot no sanciona nunca.**
- **⚙️ Config Global → ⚠️ Moderación**: rol de staff y canal de log, umbrales y caducidad, quién tiene strikes vigentes, historial de una persona, retirar uno o limpiarlos con confirmación.
- **Auditoría**: `moderacion.aviso`, `moderacion.retirar`, `moderacion.limpiar`, `moderacion.ajustes` y `moderacion.staff`, con su familia en el filtro.
- **Migración 080** (`strikes`) y ajustes `moderacion.*`. **✅ Verificación**: tests de permisos, acumulación, caducidad, umbrales, retirar, limpiar, `/avisar` (DM, log, admins, DM cerrado) y el panel con y sin admin; `npm run check` en verde. Hay que volver a registrar los comandos al desplegar.

## 2026-10-24 (panel de estadísticas del servidor, #538)

- **⚙️ Config Global → 📊 Estadísticas**: gráfica de barras (ECharts → PNG, el mismo renderizador de `/cripto`) de mensajes, XP, economía neta, dinero apostado u horas de Plex en 7, 30 o 90 días, con total, media, mejor día y variación respecto al periodo anterior. Caché de 5 minutos por métrica y rango con 🔄 Actualizar deshabilitado mientras dura. Auditoría `consulta.estadisticas` al abrirlo.
- **Datos nuevos**: el bot no guardaba los mensajes por día y `xp_diaria` se borra a las dos semanas; ahora se cuentan en `estadisticas_diarias` (los mensajes desde este despliegue; la XP arranca con lo que quedaba en `xp_diaria`). Índice nuevo en `historial(fecha)` para las consultas por rango.
- **Migración 083**. **✅ Verificación**: tests de contadores, series por día de Madrid de cada métrica, resumen y variación, formateo de la gráfica sin renderizar, la migración, el índice y el panel con su caché; `npm run check` en verde.

## 2026-10-24 (roles temporales, #543)

- **⏳ Roles temporales** en `/paneladmin` → ⚙️ Config Global: dar un rol de 1 a 365 días (7 por defecto) con DM opcional al darlo y al quitarlo, lista de activos (persona, rol, quién lo dio y cuándo vence), 🔁 renovar desde el vencimiento (o desde ahora si ya venció; tope de 365 días) y ➖ quitar antes de tiempo con confirmación.
- **Vencimiento automático**: cada minuto y al arrancar (lo que venció con el bot apagado). Comprueba jerarquía y permisos antes de dar o quitar, no toca roles de integraciones y, si el rol se borra, cancela sus asignaciones (evento `roleDelete`).
- **Auditoría**: `roles.temporal_dar`, `roles.temporal_renovar`, `roles.temporal_quitar`, `roles.temporal_vencer` y `roles.temporal_cancelar`, con su familia en el filtro de 🧾 Auditoría.
- **Tareas**: sorteos, depósitos a plazo y roles temporales se programan ahora en `src/app/tareasPorMinuto.js` (`tareas.js` estaba en el límite de 400 líneas). Mismos horarios.
- **Migración 079** (`roles_temporales`). **✅ Verificación**: tests de duración, asignar, renovar, quitar, vencer, reinicio, jerarquía y permisos, rol borrado, DM y panel con y sin admin; `npm run check` en verde.

## 2026-10-24 (mercados ambos marcan y doble oportunidad, #532)

- **⚽ Ambos marcan (Sí/No) y 🔀 doble oportunidad (1X, 12, X2)**: nuevos mercados en la ficha del partido (en su propia fila, con nombre completo y leyenda), en el menú de 🧩 combinada y en 🧾 Mis jugadas. Con empate, 1X y X2 ganan y 12 pierde.
- **Cuotas del proveedor**: se leen de los mercados adicionales `btts` y `double_chance` de la Odds API, que solo se piden partido a partido. Para no gastar créditos sin querer están **apagados** salvo con `ODDS_MERCADOS_EXTRA=btts,double_chance`, con ventana (`ODDS_EXTRA_HORAS`), tope por pasada (`ODDS_EXTRA_MAX`) y sin repetir un partido hasta `ODDS_EXTRA_MINUTOS`. Un mercado a medias no se ofrece.
- **Cerrados al empezar**: aunque haya apuestas en directo, estos mercados no se pueden apostar con el partido empezado (sus cuotas no se refrescan en juego).
- **Arreglo**: el listado de partidos y 🧩 Sumar a mi combinada leen ahora las columnas del partido de una sola lista (`COLUMNAS_PARTIDO`).
- **Migración 087** (cuotas y `extras_ts` en `apuestas_partidos`). **✅ Verificación**: tests de acierto en victoria local, empate y visitante, lectura de la API, consumo de créditos, ficha, apostar, liquidación sin pagar dos veces y combinadas; `npm run check` en verde.

## 2026-10-24 (tickets de soporte, #537)

- **🎫 Tickets**: en el canal de tickets, el panel público 🎫 Soporte tiene **🎫 Abrir ticket**, que abre un formulario con la **categoría** (las que configura el admin, «General» por defecto) y qué necesitas. Se crea un **hilo privado** no invitable en ese canal, con el autor dentro y una mención al **rol de staff** (si el rol no es mencionable y el bot no puede mencionar a todos, mete a mano en el hilo a los del staff que tenga en caché).
- **🔒 Cierre con confirmación**: 🔒 Cerrar ticket lo pueden usar el autor y el staff (rol de staff, admins o quien gestiona hilos), comprobado al pulsar y al confirmar. Si lo cierra el autor, el aviso de cierre menciona al staff. Al cerrar, la conversación va en un **`ticket-N.txt`** (hasta 1 MB, recortado si no cabe y diciéndolo) al **canal de transcripciones** con un registro de quién lo abrió, quién lo cerró, cuándo y cuánto duró; el botón queda desactivado y el hilo bloqueado y archivado. Si no se puede mandar la transcripción, el ticket se cierra igual y se avisa del motivo.
- **🚦 Límites**: **uno abierto por persona** (también con un índice único parcial en la BD, contra dos clics a la vez) y **una hora de espera** tras cerrar. Si el hilo de un ticket abierto se borra a mano, o una apertura se queda sin hilo más de 5 minutos, se da por **perdido** y no bloquea ni cuenta para la espera. Si Discord no deja crear el hilo, el ticket se descarta.
- **🛡️ Permisos del bot**: antes de crear un ticket y de publicar el panel se comprueba que el bot tiene en el canal de tickets «Ver canal», «Enviar mensajes», «Insertar enlaces», «Crear hilos privados», «Enviar mensajes en hilos» y «Gestionar hilos», y en el de transcripciones «Adjuntar archivos» y compañía; si falta algo, se dice qué y dónde.
- **⚙️ Panel admin**: `/paneladmin` → ⚙️ Config Global → 📣 Comunidad → **🎫 Tickets** (prefijo `paneladmin_tic_`): ⚙️ Canales y rol, 🏷️ Categorías (una por línea, hasta 10 de 40 caracteres), 📤 Publicar panel y los tickets abiertos. Ajustes nuevos `tickets.canal_id`, `tickets.rol_staff`, `tickets.canal_logs` y `tickets.categorias`; todo se audita (`tickets.config`, `tickets.categorias`, `tickets.publicar`) y hay una familia 🎫 Tickets en el filtro de la Auditoría. `/ayuda` lo explica.
- **🧩 Capas**: las reglas en `systems/tickets.js` y la transcripción en `systems/ticketsTranscripcion.js` (sin Discord); los mensajes en `paneles/tickets.js`; los botones y el formulario (`ticket_abrir`, `ticket_modal`, `ticket_cerrar_N`, `ticket_confirmar_N`, `ticket_cancelar_N`) en `paneles/ticketsAcciones.js`; los hilos, los permisos y el envío a logs en `discord/envios/tickets.js`; el panel admin en `adminPanel/tickets.js`.
- **✅ Verificación**: `tests/tickets.test.js` (configuración, categorías, uno abierto, espera, perdidos, cierre y transcripción con su recorte), `tests/ticketsFlujo.test.js` (formulario, hilo privado, aviso al staff, permisos del bot y de quien cierra, confirmación, transcripción a logs y bloqueo del hilo) y `tests/adminTickets.test.js` (panel con y sin admin, ajustes y auditoría, categorías, publicar y permisos). Migración 077. `npm run check` en verde (244 suites, 3131 tests).

## 2026-10-24 (ruleta de películas de Plex, #576)

- **🎲 Ruleta de películas**: botón nuevo en `/plex` → ⭐ Reseñas, en la fila de navegación (la de vistas ya tiene 5 botones). Una película al azar de Plex que **no has visto** (`visto = 1` de tu historial en `plex_reproducciones`, por clave de Plex o por título y año, con tu vínculo de `plexLinks`); sin vínculo, lo explica.
- **🎭 Filtros**: menús de **género** (los mismos géneros en español e inglés cuentan juntos, como en los trofeos), **década** y **duración máxima** (hasta 1 h 30, 2 h o 2 h 30), que solo ofrecen lo que queda sin ver con los otros filtros; sin nada, 🧹 Quitar filtros. Con un máximo de duración no salen las películas cuya duración no se sabe.
- **⏱️ Duración en las fichas**: migración 078 (`plex_fichas.duracion`, minutos). `fichaPelicula` guarda el `duration` de `get_metadata` redondeado a minutos (o null si no lo trae). Las fichas que ya había se rellenan cuando se refrescan (cada ficha de película, al cumplir 30 días); mientras ninguna la tenga, el menú de duración no sale.
- **🃏 La ficha**: géneros, director, biblioteca y la media de las reseñas del servidor; ⭐ Puntuar desactivado (solo se valora lo visto: se puntúa al verla), 📝 **Quiero ver** (nueva `plexAvisos.apuntarDePlex`: la apunta en tu lista de «quiero ver» con el id de TMDB de la ficha, sin preguntar a Seerr y ya como disponible, así no llega el DM de aviso) y 🎬 **Otra**, que nunca repite la anterior (si es la única, lo dice).
- **🧩 Capas**: la tirada en `systems/plexRuleta.js` (sin Discord, `azar` inyectable), solo con la BD (`plex_fichas`, también las películas que el repaso de la biblioteca ha apuntado y aún no tienen ficha; la copia 4K cuenta una vez): **ninguna llamada a Tautulli por tirada**. La pantalla en `paneles/plexRuleta.js` (filtros y película en pantalla en el `customId`) y los botones y menús `plex_ruleta_*` / `plex_sel_ruleta_*` en `commands/plex/ruleta.js`.
- **✅ Verificación**: `tests/plexRuleta.test.js` (biblioteca sembrada en BD: nunca lo visto ni otra copia de lo visto, sin vincular, biblioteca vacía, todo visto, filtros de género, década y duración con su menú, la migración 078, 🎬 Otra sin repetir y la única, límites de Discord, Quiero ver sin duplicar y sin Seerr, y sin llamadas a Tautulli) y `tests/plexFichas.test.js` (la ficha guarda la duración). Migración 078. `npm run check` en verde (242 suites, 3125 tests).

## 2026-10-24 (Mi cine: diario y estadísticas personales de Plex, #574)

- **📊 Mi cine**: botón nuevo en `/plex` → ⭐ Reseñas (la fila de vistas llega a 5 botones). Privado, como todo `/plex`: tus reseñas (cuántas, de películas y de series o temporadas, y la media que das frente a la del servidor), tu película mejor y peor valorada (con empate, la que tiene ❤️ y la más reciente; con todas iguales no hay peor), el **género y la década** que más ves (películas y series vistas, una vez por título, con las fichas de Plex), tu **racha** de días seguidos viendo algo (la actual y la mejor) frente a la media del servidor y **tu año hasta hoy** (reseñas del año, horas, películas, episodios, series más vistas y mejor racha del año).
- **🖼️ Imagen del año**: reutiliza la imagen del 🎞️ Wrapped (`plexWrapped.graficoPersonal`) con el periodo del año en curso y la manda aparte, efímera. Solo se ofrece si has visto series ese año.
- **🙈 Privacidad**: la media del servidor usa el filtro `PUBLICAS` (nueva `mediaPublica` en `systems/plexResenas/consultas.js`): no cuentan las reseñas ocultas ni las de quien oculta las suyas. La media de racha del servidor no cuenta a quien oculta sus logros de Plex.
- **🧩 Capas**: los cálculos en `systems/plexResenas/miCine.js` (sin Discord, `deps` inyectables), reutilizando `plexTrofeos.datosUsuario`, `mejorRacha`, `rachaMasLarga` y la nueva `datosVistos.diasVistos` (`mejorRacha` la usa ahora por dentro); la pantalla en `paneles/plexMiCine.js`; los botones `plex_resenas_cine` y `plex_resenas_cine_imagen` en `commands/plex/resenas.js`.
- **✅ Verificación**: `tests/plexMiCine.test.js` (recuento y media, mejor y peor, media pública sin ocultas, género y década con empates, racha actual, mejor y del servidor, año en curso en hora de Madrid, sin vincular, imagen del año, pantalla y botones). Sin migraciones. `npm run check` en verde (241 suites, 3087 tests).

## 2026-10-24 (feed de reseñas de Plex en un canal, #573)

- **📣 Feed de reseñas**: con un canal en `plex.resenas_canal` (apagado por defecto), cada reseña nueva sale allí justo después de guardarla, desde el DM o desde la ficha de `/plex` → ⭐ Reseñas: título, nota en estrellas, un extracto de 300 caracteres y el autor mencionado sin aviso (`allowedMentions: { parse: [] }`). Las de spoilers salen sin texto, con «⚠️ contiene spoilers».
- **🔁 Una sola vez**: `plexResenas.guardar()` devuelve `nueva` (no había reseña de esa persona en ese título) y solo esas se publican; cambiar una reseña no la republica. Sin migración: borrarla y escribirla de nuevo cuenta como nueva, y lo reseñado sin canal no se publica después.
- **🙈 Privacidad**: no salen las reseñas ocultas (`plex_resenas.oculto`) ni las de quien oculta las suyas (`plex_preferencias.ocultar_resenas`).
- **🧩 Capas**: la decisión en `systems/plexResenas/feed.js`, el mensaje en `discord/mensajes/resenaFeed.js` y el envío best-effort en `discord/envios/resenaFeed.js` (un canal borrado, de otro servidor o sin permisos se registra y la reseña queda guardada).
- **⭐ Panel admin**: en `/paneladmin` → 🎬 Plex → ⭐ Reseñas, selector del canal del feed y 🚫 Quitar canal del feed, con auditoría `plex.resenas.canal` (`{ antes, ahora }`).
- **✅ Verificación**: `tests/plexResenasFeed.test.js` (mensaje, spoilers, extracto, sin canal, edición, ocultas, envío desde la ficha y el DM, canal ajeno o caído, y el control del panel con y sin permisos y por el enrutador). Sin migraciones. `npm run check` en verde (240 suites, 3066 tests).

## 2026-10-24 (guardia del Duende en un canal de voz, #553)

- **🛡️ Guardia en `/duende`**: el bot entra al canal de voz de quien pulsa (o al que elija en un formulario con un selector de canales de voz) y se queda indefinidamente, sin temporizador. **🚪 Dejar la guardia** se sale al momento; solo quien la puso o un admin pueden dejarla o moverla (el resto ve los botones deshabilitados y se comprueba también al pulsar). El panel enseña el canal, quién la puso y desde cuándo.
- **🔌 Misma conexión que `/conectar`**: la guardia es una presencia de `systems/presencia.js` con `guardia: { porUserId, desde }` y sin salida automática, así que `/sonidos`, `/tts` y el Duende por voz la reutilizan. Sustituye a una presencia de `/conectar`; `/conectar` no la sustituye, ni la renueva, ni la cierra (avisa), y `/conversación` no empieza mientras dura.
- **💾 Sobrevive a los reinicios**: tabla `guardia_voz` (migración 076); al arrancar (`systems/guardia.js` → `recuperarAlArrancar`) vuelve al mismo canal, y si el canal ya no existe o faltan permisos descarta el registro y lo deja en el log. Si Discord echa al bot (y no se recupera en 5 s) o la conexión se destruye, la guardia se acaba y se borra su registro; al apagar el bot, no.
- **✅ Verificación**: `tests/guardia.test.js` (poner, permisos, sin caducidad, persistencia y recuperación al arrancar, descarte, `/conectar` y `/conversación`, limpieza al destruirse la conexión) y `tests/guardiaPanel.test.js` (botones, formulario, estado y restricciones). Migración 076. `npm run check` en verde (239 suites, 3045 tests).

## 2026-10-24 (reseñas de series y temporadas, #572)

- **📺 Series**: al terminar una temporada llega el DM «Has terminado la temporada N de X», y al terminar la serie entera, «Has terminado X». Sale de los mismos datos que los trofeos, así que un episodio suelto no genera aviso, y solo cuenta lo visto desde que se activan los avisos (sin backfill).
- **Guardar**: una temporada se guarda como `Serie · temporada N` (la clave es `serie:<titulo>|t<n>`), así se ve bien en todas las pantallas sin migración.
- **✅ Verificación**: tests de la detección (temporada, serie entera, episodio suelto, rango desde la activación), del guardado, del texto del DM y de que cada temporada se pregunta una sola vez; `npm run check` en verde.

## 2026-10-24 (panel admin de reseñas de Plex, #571)

- **⭐ Reseñas en `/paneladmin` → 🎬 Plex**: activar o desactivar los avisos por DM (al activar, lo que se vio antes no se pregunta), tope diario y mínimo de votos con rango y auditoría, contadores que cuadran con la BD y 🗑️ Borrar una reseña (también oculta) con confirmación.
- **Auditoría**: `plex.resenas.activo`, `plex.resenas.max_dia`, `plex.resenas.min_votos` y `plex.resena_borrar`.
- **✅ Verificación**: tests del panel a través del enrutador (con y sin permisos, validación, confirmación y auditoría); `npm run check` en verde.

## 2026-10-24 (el Duende y las reseñas de Plex, #570)

- **🍿 El Duende lee las reseñas**: nueva herramienta `consultar_resenas_plex` (solo en los canales permitidos para Plex): las reseñas de una persona, la media y las reseñas de un título (`anio` si hay varios), o las mejor valoradas.
- **Privacidad**: solo reseñas públicas; quien oculta las suyas no sale, ni siquiera para decir que las tiene. El texto de una reseña con spoilers no se cuenta.
- **Nombres**: una persona se resuelve por nombre contra miembros reales del servidor, nunca con un id del modelo.
- **✅ Verificación**: tests del ejecutor con dobles inyectados y de las consultas contra la base de datos de pruebas.

## 2026-10-24 (rankings de valoraciones de Plex, #569)

- **⭐ Valoraciones**: nuevo ranking en 🏆 Rankings (`/perfil`) con las mejor valoradas (mínimo de votos del servidor), quién más valora, y quién da la media más alta (😇) y la más baja (😈). Quien oculta sus reseñas no sale.
- **Consulta**: `generosidad()` en `systems/plexResenas/consultas.js`, con el mismo filtro de privacidad que el resto de consultas públicas.
- **✅ Verificación**: tests de la consulta (mínimo de votos, orden y reseñas ocultas) y del embed; `npm run check` en verde.

## 2026-10-23 (arreglos: botón de reseñas y estrenos de Seerr)

- **⭐ Reseñas**: el botón ⭐ Reseñas del panel de `/plex` (`plex_resenas`) no llegaba al manejador de reseñas y daba error; ahora abre la pantalla.
- **🗓️ Estrenos**: Seerr rechazaba el filtro de fechas en `/discover/*/upcoming` (`Unknown query parameter 'firstAirDateGte'`); se piden `/discover/movies` y `/discover/tv`, que sí lo admiten.
- **✅ Verificación**: `npm run check` en verde (234 suites, 2.984 tests).

## 2026-10-23 (pantalla y moderación de reseñas)

- **⭐ Pantalla**: `/plex` → ⭐ Reseñas con 📝 Mías, 🆕 Últimas y 🏆 Mejor valoradas, paginadas, y la ficha de cada título con media, votos, histograma, reseñas (los spoilers, tapados) y tu nota. Se puntúa y se edita desde la ficha.
- **🚩 Moderación**: reportar avisa a los admins por DM; un admin puede borrar reseñas ajenas (queda en la auditoría); 🙈 Ocultar mis reseñas las saca de medias, rankings y listas. El texto se guarda sin menciones masivas ni enlaces.
- **✅ Verificación**: `npm run check` en verde (234 suites, 2.982 tests).

## 2026-10-23 (DM de reseñas de Plex)

- **⭐ DM**: cuando alguien termina una película (visto o ≥ 90 %) y la función está activada, le llega un DM con **10 botones de media estrella** y «Ahora no». Al pulsar se abre el formulario con la nota, ❤️ me gusta, ⚠️ spoilers y la opinión; el DM queda con ✏️ Cambiar y 🗑️ Borrar. Un aviso por título, tope diario y respeta `/avisos`.
- **🔔 `/avisos`**: el panel pasa a un desplegable (25 tipos + no molestar) para no pasarse de las 5 filas de Discord.
- **✅ Verificación**: `npm run check` en verde (233 suites, 2.973 tests).

## 2026-10-23 (núcleo de reseñas de Plex)

- **⭐ Reseñas**: núcleo en `systems/plexResenas`: guardar, cambiar y borrar la nota (medias estrellas, de 1 a 10) y el texto, media y votos por título, histograma, mejor valoradas con mínimo de votos, últimas y ranking de valoradores. Solo se puede valorar lo visto según Tautulli.
- **🔒 Privacidad**: `plex_preferencias.ocultar_resenas` saca a quien lo activa de medias, rankings y listas públicas (sus reseñas las sigue viendo).
- **🗃️ Migración 075**: `plex_resenas` y `plex_resenas_pedidas` (el DM llega en #566).
- **✅ Verificación**: `npm run check` en verde (232 suites, 2.964 tests).

## 2026-10-23 (historial de Plex)

- **🍿 Historial**: las reproducciones de las últimas **48 h** se refrescan con lo que diga Tautulli en cada sincronización. Antes, `INSERT OR IGNORE` dejaba una película copiada a medias incompleta para siempre, aunque se terminara; ahora `porcentaje`, `visto` y `segundos` se actualizan. Es el prerrequisito de las reseñas (#564).
- **✅ Verificación**: `npm run check` en verde (231 suites, 2.955 tests).

## 2026-10-23 (roadmap y reseñas de Plex)

- **📋 Project**: el trabajo abierto vive en el Project **El Duende**, con vistas 🏃 Sprint, 🎯 Ahora, 👥 Equipo, 📋 Backlog, ⭐ Reseñas, 🐛 Bugs y ✅ Hecho. Campos de fase, prioridad P0–P3, puntos, sprint semanal y asignación. `CONTRIBUTING.md` explica cómo asignarse y avanzar.
- **📝 Diseño**: `docs/planificacion/diseno/resenas-plex.md`, el «Letterboxd» de Plex: DM al terminar, estrellas de media en media, opinión, spoilers y moderación. Partido en 13 issues (#564–#576) bajo la épica #536.
- **✅ Verificación**: `npm run check` en verde (231 suites, 2.953 tests).

## 2026-10-22 (sorteos programados)

- **🎁 Sorteos** (#541): un admin los crea en **Config Global → 🎁 Sorteos**, en dos pasos (canal, premio y duración; luego ganadores y requisitos). Premio de **dinero** (se reparte) u **objeto** del catálogo (si es único, un solo ganador), de **1 a 5 ganadores**, duración de 1 a 168 h y requisitos de **rol** o **nivel**.
- **🎟️ Entrar y salir** desde el botón del mensaje, con el contador de participantes; `/sorteos` lista los activos. Al vencer, el bot elige al azar entre quienes siguen cumpliendo los requisitos (se comprueban al entrar y otra vez al cerrar), reparte el premio, edita el mensaje con 🏆 y avisa por DM.
- **🛑 Cancelar** desde el panel: el mensaje se actualiza y queda en Auditoría (`sorteos.crear` y `sorteos.cancelar`).
- **🗃️ Migración 074**: `sorteos`, `sorteos_participantes` y `sorteos_ganadores`; el cierre es idempotente y sobrevive a un reinicio.
- **⏱️ Tarea cada minuto** que cierra los vencidos y reparte; no se paga dos veces.
- **🧪 Tests**: `tests/sorteos.test.js` (17 tests) cubre creación de dinero y objeto, validaciones, participantes, reparto exacto, cierre idempotente, objeto único, requisitos, `/sorteos`, botón de entrar, avisos y panel admin con sus dos pasos.
- **📚 Documentación**: `FUNCIONALIDADES.md`, `DEPLOY.md` (migración 074) y `TAREAS.md` (T-11).
- **✅ Verificación**: `npm run check` en verde (231 suites, 2.953 tests).

## 2026-10-22 (autoroles)

- **🎭 `/autoroles`** (#539): menú de roles que cada persona se pone y se quita; ✅ marca los que ya tiene y en un grupo exclusivo (por ejemplo, colores) solo se puede tener uno. Hasta 10 roles con botones y, si hay más, un desplegable (máximo 20).
- **⚙️ Config Global → 🎭 Autoroles**: añadir y quitar roles con etiqueta, emoji y grupo, auditado en `autoroles.lista`. Se comprueba que el rol exista, no lo gestione una integración y esté por debajo del bot.
- **🛠️ Mantenimiento y jerarquía**: con el modo mantenimiento activo no se cambia ningún rol; si falta «Gestionar roles» o el rol está por encima del bot, se explica en privado.
- **🔍 Auditoría**: cada cambio de una persona queda como `autoroles.toggle` (puesto/quitado, rol y grupo).
- **🧪 Tests**: `tests/autoroles.test.js` (15 tests) cubre la lista, el panel con botones y desplegable, ponerse/QUITARSE, grupo exclusivo, mantenimiento, jerarquía, permisos, selección y panel admin.
- **📚 Documentación**: `FUNCIONALIDADES.md` (comando y Config Global) y `TAREAS.md` (T-10).
- **✅ Verificación**: `npm run check` en verde (230 suites, 2.936 tests).

## 2026-10-22 (depósito a plazo)

- **📈 `/perfil` → 💰 Economía → Depósito** (#518): dinero del **banco** a **7, 30 o 90 días** con un interés del **1 %, 3 % o 6 %** (configurable). Mientras dura no se puede gastar; al vencer vuelve **solo** al banco con el interés y llega un DM. Cancelarlo antes devuelve el principal y pierde el interés. Un depósito activo por persona, de 1.000 a 100.000 🪙 (configurable).
- **⚙️ Config Global → 🛡️ Economía → ✏️ Editar depósito**: mínimo, máximo e interés de cada plazo, auditado. Nuevas claves `economia.deposito_*`.
- **🗃️ Migración 073**: `depositos_plazo`, con índice único parcial para que solo haya uno activo por persona.
- **⏱️ Tarea cada 5 minutos**: paga los vencidos (principal + interés) y avisa por DM; no se puede apagar porque es un movimiento de dinero. También se procesan al abrir la pantalla, sin esperar al chequeo.
- **🧪 Tests**: `tests/depositoPlazo.test.js` (16 tests) cubre apertura, interés por plazo, banco frente a efectivo, mínimos y máximos, un solo activo, cancelación, vencimiento idempotente, DM (también con los DMs cerrados), pantalla y ajustes del panel admin.
- **📚 Documentación**: `FUNCIONALIDADES.md`, `DEPLOY.md` (migración 073) y `TAREAS.md` (T-09).
- **✅ Verificación**: `npm run check` en verde (229 suites, 2.921 tests).

## 2026-10-22 (seguro antirrobo)

- **🛡️ `/perfil` → 💰 Economía → Seguro antirrobo** (#526): prima configurable (**2.000 🪙** por defecto) por **24 h**. Mientras está activo, los robos contra ti fallan el **60 %** de las veces y, si aciertan, se llevan **la mitad**. Renovar extiende desde el vencimiento, con **1 h** de cooldown y un tope de **7 días**; cobra del dinero gastable (🥷 negro primero y luego 💵 efectivo).
- **🥷 `/robar`**: el seguro no se gasta con el robo y el ladrón nunca sabe que existe; la víctima lo ve en su DM. Si el seguro hace fallar el golpe, la multa y la trampa funcionan como en un fallo normal.
- **⚙️ Config Global → 🛡️ Economía**: prima, duración, cooldown y tope, auditado. Nuevas claves `economia.seguro_*`.
- **🗃️ Migración 072**: `seguros_antirrobo` (persona, inicio, vencimiento y última compra).
- **🧪 Tests**: `tests/seguroAntirrobo.test.js` (19 tests) cubre compra, dinero negro, saldo, cooldown, renovación, tope, caducidad, ajustes por servidor, protección en `/robar` y DM, pantalla de `/perfil` y modal del panel admin. El filtro de Movimientos deja fuera el cajón «otro» para no pasar de las 25 opciones de Discord.
- **📚 Documentación**: `FUNCIONALIDADES.md` (tabla de Economía y `/robar`), `DEPLOY.md` (migración 072) y `TAREAS.md` (T-08).
- **✅ Verificación**: `npm run check` en verde (228 suites, 2.905 tests).

## 2026-10-22 (tests sin el .env real)

- **🧪 `tests/setupEnv.js`**: `jest.mock("dotenv")` anula `dotenv.config()` en los tests, así que no cargan el `.env` local ni las claves reales de Discord, Gemini o Tautulli; se comportan como en CI.
- **🧪 `tests/plexDiagnostico.test.js`**: el proceso hijo de `npm run plex:check` arranca con `cwd` en la carpeta temporal del test, así que tampoco lee el `.env` del repositorio.
- Antes, con `.env` local fallaban 26 tests (Tautulli real, `GOOGLE_API_KEY` recargada y el aviso de «falta Tautulli»); ahora pasan las 227 suites y los 2886 tests.
- Sin cambios de código ni migraciones. Verificación: `npm run check` en verde.

## 2026-10-21 (plantilla de ideas)

- **📝 Plantilla de ideas** (`.github/ISSUE_TEMPLATE/feature-idea.md`): esfuerzo, qué es, comportamiento, detalles técnicos orientativos, criterios de aceptación y decisiones abiertas. El issue nace con el label `feature-idea`.
- **📚 `CONTRIBUTING.md`**: el formato común de una idea y la regla de cerrar la que ya está implementada con un enlace al commit o al PR, sin reescribirla.
- Sin cambios de código ni migraciones. Verificación: `npm run format:check` en verde.

## 2026-10-20 (equipos favoritos y aviso de partidos)

- **⭐ `/favoritos`** (#530): `seguir equipo:…`, `dejar equipo:…` y `lista`. Hasta **10 equipos por persona**, globales para la cuenta (sin `guildId`), con autocompletado y respuestas privadas. El catálogo sale de los partidos que ya sincroniza el bot (las siete competiciones de ⚽ Apuestas), así que no se llama a la Odds API.
- **📅 Próximos partidos** en el panel: equipos seguidos y sus partidos abiertos futuros, ordenados por hora, con la competición y las cuotas 1X2.
- **🔔 Aviso por DM**: al guardar cuotas nuevas (`alRefrescarCuotas`), un DM por persona con los partidos nuevos de sus equipos (troceado si hay tantos que no caben en 2000 caracteres), con hora de Discord y cuotas. Se marca antes de enviar, así que cada partido se avisa una sola vez aunque el DM falle; un fallo transitorio se reintenta y los DMs cerrados no. No avisa de partidos empezados y no gasta créditos extra. No duplica el recordatorio de partidos a los que has apostado.
- **🔕 Tipo `equipo_favorito`** en `/avisos` (⭐ Equipos favoritos): se apaga como los demás avisos y respeta «no molestar».
- **🗄️ Migración 071**: `equipos_favoritos` (equipo por usuario y nombre normalizado) y `equipos_favoritos_avisos` (partidos ya avisados).
- **🧪 Tests**: `tests/equiposFavoritos.test.js` (15 tests) cubre seguir/dejar, normalización, duplicados, límite, ambigüedad, catálogo, próximos partidos, panel, DM agrupado, no repetición, avisos apagados y fallo de envío; `/favoritos` ya son 30 comandos en `tests/parte8Admin.test.js`.
- **📄 Documentación**: `FUNCIONALIDADES.md` (sección 9 y lista de comandos), `TAREAS.md` (T-07) y `DEPLOY.md` (migración 071).
- **✅ Verificación**: `npm run lint` y `npm run format:check` en verde. `npx jest tests/equiposFavoritos.test.js tests/avisosDm.test.js tests/parte8Admin.test.js tests/migrations.test.js --runInBand`: 49 tests pasados. La suite completa local falla solo por el entorno: `plexDiagnostico.test.js` y `plexTrofeosPaneles.test.js` (Tautulli real, 502/timeout), `imagenComandoCobertura.test.js` (el `.env` local vuelve a cargar `GOOGLE_API_KEY`) y `xpMensajeRendimiento.test.js` (pasa con `CI=true`). En CI no hay `.env`, así que esas comprobaciones de entorno no aplican; el check del PR lo confirmará.

## 2026-10-19 (agentes y skills también en Claude Code)

- **🧩 Skills en `.claude/skills/`** (antes en `.opencode/skills/`): OpenCode y Claude Code (la terminal o la app de Claude) leen esa carpeta, así que las 14 skills sirven en los dos con una sola copia. En Claude Code se cargan solas cuando la tarea encaja con su `description`.
- **🤖 Subagentes de Claude Code** en `.claude/agents/`: `orquestador`, `explorador` (con `haiku`), `desarrollador` y `revisor` (con `sonnet`). Cada uno trabaja con su propio contexto y lee su rol de `.opencode/agents/<agente>.md`, que sigue siendo la única copia del prompt.
- **📄 `AGENTS.md`**: explica las dos herramientas y que la sesión hay que abrirla en la raíz del repositorio. `eslint.config.js` ignora ahora las plantillas de `.claude/skills/`.
- Sin cambios de código del bot.

## 2026-10-19 (test de rendimiento de XP fiable en CI)

- **🧪 `tests/xpMensajeRendimiento.test.js`**: en GitHub Actions los topes de microsegundos se triplican (`process.env.CI`). Un mensaje en cooldown salía a 20,6-21,6 µs con un tope de 20 y el check `test` fallaba de vez en cuando aunque el cambio fuera solo de documentación (#546, #547). En local los topes siguen igual, y el número de consultas por mensaje se sigue comprobando en los demás tests del fichero.

## 2026-10-19 (skills de dominio)

- **🧩 Siete skills de dominio** en `.opencode/skills/`: `apuestas-liquidacion`, `plex-seerr`, `duende-ia`, `voz-sonidos`, `cripto-ttcl`, `admin-panel` y `despliegue-docker`. Cada `SKILL.md` tiene las reglas sacadas del código y la documentación actuales, y el mapa de ficheros, tablas, tareas y tests va en su `references/`.
- **🤖 Agentes**: el `desarrollador` y el `revisor` pueden cargar las siete, y sus prompts dicen cuándo cargar cada una.
- **📄 `AGENTS.md`**: ya no queda ninguna skill «prevista» en la tabla de enrutado.
- Sin cambios de código del bot ni migraciones.

## 2026-10-19 (skills transversales con activación automática)

- **🧩 Seis skills nuevas** en `.opencode/skills/`: `migracion-sqlite`, `comando-discord`, `panel-discord`, `economia-dinero`, `git-pr` y `docs-proyecto`. Cada `description` dice cuándo cargarla y cuándo no, para que el agente la active por su cuenta.
- **🤖 Agentes**: el `desarrollador` puede cargar las seis; el `revisor`, `migracion-sqlite`, `panel-discord` y `economia-dinero`; el `orquestador`, `docs-proyecto`. Sus prompts indican cuándo cargar cada una sin que se lo pidan.
- **📄 `AGENTS.md`**: esas seis dejan de estar «previstas» y se documenta la regla de activación automática.
- Sin cambios de código del bot ni migraciones. `npm run check` en verde (2866 tests pasados, 1 omitido).

## 2026-10-19 (verificación de agentes y skills integradas)

- **✅ Verificado en OpenCode 2.0.32**: el `explorador` rechaza editar (no tiene herramienta de edición en su catálogo) y solo ve la skill `estandar-tests`; el `orquestador` ve `opencode` y `report`; el `desarrollador` ve `estandar-tests` y `opencode`.
- **📄 `AGENTS.md`**: aclara que `opencode` y `report` son skills integradas de OpenCode, no ficheros de `.opencode/skills/`, y que la única copia de agentes y skills propias del proyecto sigue siendo `.opencode/`.
- Sin cambios de código del bot ni migraciones. `npm run check` en verde (2866 tests pasados, 1 omitido).

## 2026-10-19 (permisos de agentes y skill en el formato de OpenCode)

- **🔒 Permisos de agentes**: los cuatro agentes usaban `permissions:` con una lista `action/resource/effect`, que OpenCode no reconoce; al no aplicarse, todo quedaba en `allow` y `explorador` y `revisor` no eran de solo lectura. Pasan a `permission:` con `edit`, `bash`, `task` y `skill`. De paso, `git branch` del explorador ya no permite borrar ramas, `git diff --output` queda bloqueado, el revisor no puede lanzar `npm run lint:fix`, y el desarrollador bloquea también `rm -r`, `rm -fr`, `del /s` y `rmdir /s`.
- **🧪 Skill `estandar-tests`**: su `name` pasa a `estandar-tests` (antes era un título libre, y OpenCode exige el nombre de la carpeta). El `SKILL.md` baja de 311 a unas 50 líneas con las reglas y un índice. El detalle pasa sin cambios a `references/escritura.md`, `references/datos-y-mocks.md` y `references/discord-falso.md`, y la Definition of Done a `references/checklist.md`. La descripción limita su uso a tareas de tests.
- **📄 `AGENTS.md`**: documenta el formato que exige OpenCode y que `.opencode/` de este repositorio es la única copia.
- Sin cambios de código del bot ni migraciones. `npm run check` en verde (2866 tests pasados, 1 omitido).

## 2026-10-19 (agentes seleccionables)

- **🤖 Agentes**: `explorador` y `revisor` pasan de `subagent` a `all`, así aparecen en el selector de agentes y siguen disponibles como subagentes del `orquestador`. Se actualizan las definiciones de `.opencode/agents/` y `AGENTS.md`.
- Sin cambios de código del bot ni migraciones. `npm run check` en verde (2866 tests pasados, 1 omitido).

## 2026-10-19 (equipo de agentes de OpenCode)

- **🤖 Equipo de agentes y skill de tests**: se versionan en el repositorio `AGENTS.md`, los cuatro agentes de `.opencode/agents/` (orquestador, explorador, desarrollador y revisor), el enrutado de skills por tarea y la skill `estandar-tests` con checklist y plantilla. Los permisos `skill` de cada agente limitan qué skill puede cargar.
- **🔧 ESLint**: las plantillas de `.opencode/skills/**/templates/` quedan fuera del lint; son placeholders que se copian a `tests/`. La plantilla se llama `test-base.template.js` para que Jest no la ejecute.
- Sin cambios de código del bot ni migraciones. `npm run check` en verde (2866 tests pasados, 1 omitido).

## 2026-10-18 (F-EC-17: rasca y gana)

- **🎟️ Rasca y gana (#521)**: nuevo juego en 🎰 Casino. Cartón de 3×3 al instante; tres iguales pagan 🍒×2, 🍋×3,
  🍊×5, 🍇×8, 🔔×15, 💎×30 o ⭐×50. RTP base del 90,5 %, configurable por servidor (`casino.rtp_rasca`) desde
  `/paneladmin` → 🎰 Casino → 🎲 RTP. Respeta saldo, cupo, cooldown, topes, autoexclusión y doble o nada como el resto.
- Nuevos `src/systems/casino/rasca.js` y `src/juegos/casino/rasca.js`; tests en `tests/rasca.test.js`. Sin migraciones.
- `npm run check` en verde (2867 tests).

## 2026-10-18 (deps: dentro de rango, y better-sqlite3 se queda)

- **📦 Dependencias** actualizadas dentro de rango: `dotenv` (16.4.5 → 16.6.1), `globals` (17.12 → 17.13), `jest`
  (30.1.3 → 30.5.2) y `prettier` (3.9.9 → 3.9.10).
- **🚫 `better-sqlite3` se queda en 12.2.0**: las 12.x nuevas (probado 12.11.1) cambian el manejo de claves foráneas al
  `DROP TABLE` y rompen la migración 007 (`FOREIGN KEY constraint failed`). No se puede editar una migración ya aplicada,
  así que no se sube; queda anotado en [TAREAS](planificacion/TAREAS.md) (T-05) para cuando se decida la 13.
- `npm run check` en verde (2858 tests). Sin migraciones.

## 2026-10-18 (T-05: modelos de Gemini retirados y dependencias)

- **🖼️ `/imagen` estaba roto**: el modelo por defecto `gemini-2.0-flash-exp-image-generation` se apagó el 14 de
  noviembre de 2025. Cambiado a `gemini-nano-banana-2.1` en [imagenGemini.js](../src/services/duende/imagenGemini.js).
- **🔊 TTS**: quitado `gemini-2.5-flash-preview-tts` de `GEMINI_TTS_FALLBACK_MODELS` (se retira el 17 de noviembre de
  2026); quedan `gemini-3.8-flash-tts` (por defecto) y `gemini-3.8-flash-lite-tts`
  ([geminiTts.js](../src/services/geminiTts.js) y `.env.example`).
- **📦 Dependencias**: actualizadas dentro de rango `@google/genai` (2.24 → 2.30) y `libsodium-wrappers` (0.8.2 → 0.8.4).
  Sin vulnerabilidades en producción; las de `npm audit` son de desarrollo.
- **🧪 Tests**: `tests/geminiTts.test.js` al día (la prueba del modelo 2.x se separó y usa el modelo configurado); 2858.
- `gemini-2.5-flash`/`gemini-2.5-pro` siguen sirviéndose (acceso limitado a quien ya los usaba): se dejan y se vigilan.
- `docs/planificacion/TAREAS.md` (T-05): la revisión queda cerrada salvo los saltos de versión mayor y `discord.js` 15.
- Sin migraciones.

## 2026-10-18 (fix: la clave de la Eurocopa en la Odds API)

- **⚽ Clave de la Eurocopa corregida** en `DEPORTES` ([oddsApi.js](../src/services/oddsApi.js)): `soccer_uefa_euro` no
  existe en The Odds API; la correcta es `soccer_uefa_european_championship`. El resto de claves (Mundial, Copa del Rey,
  Europa League, LaLiga, Premier y Champions) se contrastaron con la lista oficial de la API y coinciden.
- `docs/SIGUIENTES_PASOS.md`: el paso de comprobar las competiciones refleja la corrección.
- Sin migraciones.

## 2026-10-18 (docs: repaso de toda la documentación)

- **📚 Documentación al día**: repaso de los documentos vivos tras terminar el plan. README (estructura con `app/`, `discord/`, `repositorios/`; 29 comandos), FUNCIONALIDADES (ocho paneles, solo $TTCL, `/presentacion`), TAREAS (fuera las secciones de features ya cubiertas por las fases 1-12), PLAN_ISSUES (registro), índice de docs, CICLOS, MODALES y técnico.
- Sin cambios de código ni migraciones.

## 2026-10-18 (flujo: ramas de GitHub protegidas)

- **🔒 Protección de ramas** (#282): `main` y `developer` exigen PR y el check `test` (`npm run check`), con `enforce_admins` (ni el dueño hace push directo) y **0 aprobaciones** para no romper el auto-merge de Claude con el CI verde. Aplicado por API; queda pendiente el Project board (se hace a mano en GitHub).
- `docs/planificacion/PLAN_ISSUES.md`: la fila de #282 refleja la protección hecha.
- Sin migraciones.

## 2026-10-18 (release: la fase 2 de refactor a `main`)

- **🚀 Release a `main`**: la fase 2 de refactor (#472/#474/#475) entra con merge commit (#507). Con esto queda **terminado el plan de las 185 issues**: no quedan issues abiertas.
- **📄 Siguientes pasos al día**: `docs/SIGUIENTES_PASOS.md` refleja el plan terminado (2857 tests en 225 suites) y deja como primer paso el despliegue.
- Sin migraciones.

## 2026-10-18 (refactor: los juegos y las herramientas separan sus capas, #474/#475)

- **🧾 La quiniela separa reglas, caso de uso y manejador** (#474): las consultas a la base de datos salen de los manejadores (`quiniela.js`, `quiniela/botones.js`, `quiniela/vista.js`) a un nuevo `juegos/apuestas/quiniela/servicio.js` (la quiniela abierta, si ya apostaste y los datos de la vista con partidos y bote). `avisoDeApuesta` recibe sus consultas (efectivo, apuesta repetida y tope diario) como dependencias, así que `tests/quinielaReglas.test.js` prueba las reglas **sin base de datos ni Discord**. Las estadísticas del split de blackjack pasan a `juegos/casino/blackjackServicio.js`.
- **🧙 Las herramientas del Duende inyectan sus dependencias** (#475): cada grupo (`economia`, `seerr`, `core`, `plex`, `imagen`) recibe lo que usa como último argumento, con las reales por defecto, y ningún fichero hace `require` dentro de funciones. `tests/herramientasDuendeInyeccion.test.js` prueba cada grupo con dobles.
- Sin migraciones.

## 2026-10-18 (refactor: los sistemas no dependen de Discord, #472)

- **🧩 `systems/` sin Discord**: los sistemas que quedaban (destacado, liquidación de apuestas, alertas, resumen semanal de admins, recuerdos del Duende, Plex Wrapped, logros sin reclamar, XP y rachas, roles de nivel) dejan de pintar embeds, mandar DMs o asignar roles. Devuelven **datos puros** y el envío vive en **`src/discord/envios/`** (adaptadores) que llama el punto de llamada (`core/mensajes.js`, `index.js`, `app/tareas.js`, paneles...). `addXp` ahora devuelve `eventos` (`subidaNivel`, `rachaActiva`) y el adaptador `src/discord/envios/xp.js` los pinta.
- **🚫 Regla ESLint** (`eslint.config.js`): `src/systems/**` no puede importar nada de `src/discord/` (ni sus adaptadores). `src/core/` sigue sin poder importar `discord.js` (#477).
- **🧪 Tests**: cada sistema se prueba ya sin cliente de Discord, y los adaptadores con servidores/clientes simulados. Test de memoria del Duende hecho menos sensible al tiempo de escritura en disco.
- Sin migraciones.

## 2026-10-18 (release y cierre del plan)

- **🚀 Release a `main`**: las fases 1-12 del plan restante (#496, #497) y, después, la voz de `/conectar` (#499, #500) con los tests deterministas (#501), con merge commit (#502).
- **✅ Verificación en Discord** de las fases 1-12 y cierre de las issues del [plan](planificacion/PLAN_ISSUES.md). Quedan abiertas solo las 3 de refactor de la fase 2 (#472, #474, #475).
- **📄 Documentación al día**: [SIGUIENTES_PASOS](SIGUIENTES_PASOS.md), [PLAN_ISSUES](planificacion/PLAN_ISSUES.md) y [TAREAS](planificacion/TAREAS.md) (T-06 hecha) reflejan el estado real (migraciones hasta la 070, 2852 tests en 225 suites).

## 2026-10-17 (voz: /conectar elige el tiempo)

- **⏱️ /conectar elige el tiempo y nada lo desconecta** (#499): `/conectar` acepta la duración (15, 30, 60 o 120 minutos) y, si ya estás dentro, renueva el tiempo desde ahora. La conexión de `/conectar` pasa a ser la única dueña del audio del servidor: `/tts`, el Duende por voz, la conversación en directo y `/sonidos` la reutilizan en su canal, se niegan con un aviso si está en otro, y nunca la destruyen. La salida automática espera a que acabe un sonido, un `/tts` que hable o una conversación en marcha. Nuevo `src/systems/ocupacion.js`, que registra quién ocupa el audio de un servidor y quita dos ciclos de dependencias. Tests: `tests/ocupacion.test.js`, `tests/presencia.test.js` y los de sonidos.

## 2026-10-14 (fase 12 del plan restante: administración)

- **🧾 Filtro de la auditoría** (#398): un menú en 🧾 Auditoría elige una familia de acción (banco, ajustes, alertas, logs, mensajes, Duende, XP, Plex, consultas, copias, tareas...). El pie lo indica y ◀ ▶ y 🔄 lo conservan. Con filtro el límite sigue siendo de 100 filas.
- **👁️ Consultas auditadas** (#402): abrir el historial global del banco, buscar un usuario o abrir una ficha de perfil del Duende deja una fila `consulta.*` con quién y el ID consultado (nunca el contenido). Pasar de página o refrescar no genera filas; mirar tu propio perfil también cuenta.
- **📝 Ajustes con antes y después** (#407): cada formulario de Config Global (y las reglas de comandos y las alertas) guarda en la auditoría `{campo: {antes, despues}}` solo de lo que cambió; sin cambios, la fila dice «sin cambios». Los secretos siguen enmascarados. El diff se guarda para consultarlo, no se enseña en el panel.
- **💾 Copias de seguridad en 🩺 Sistema** (#417): lista de copias con tamaño, cuántas se conservan y si existe la de hoy, y **Hacer copia ahora** (auditado como `backup.manual`). Si la de hoy ya existe, pide confirmación antes de sustituirla.
- **🔍 Integridad de cada copia** (#418): tras copiar se pasa `PRAGMA integrity_check` completo. Una copia dañada se borra, no rota las anteriores y avisa por DM («💾 La copia de seguridad ha fallado»), una vez al día.
- **🌅 Copia al arrancar** (#419): si el bot arranca pasadas las 04:30 (Madrid) y no existe la copia de hoy, la hace en ese momento.
- **🕒 Tareas programadas** (#420): vista en 🩺 Sistema con la última ejecución de cada tarea (cuándo, cuánto tardó, OK o error, o «sin ejecutar»), guardada en la base de datos para que sobreviva a un reinicio, y la próxima ejecución. Solo se guarda la última.
- **▶️ Lanzar una tarea a mano** (#421): un menú elige la tarea, pide confirmación y la ejecuta (`tarea.manual`). Una misma tarea no corre dos veces a la vez. Las que solo envían lo de cada periodo avisan de que no se repetirán si ya salieron. Entran todas las tareas de cron; las que mandan DMs lo avisan. **📄 Exportar** baja el registro en CSV.
- **🔔 Categorías de alertas** (#422): en 🔔 Alertas, botones para activar o apagar errores, Gemini, Odds API y copias por separado. Una categoría apagada no manda nada ni cuenta para el máximo por hora. El resumen semanal no es una categoría.
- **📢 Canal de respaldo de alertas** (#423): canal opcional; si nadie recibe el DM porque los tiene cerrados, la alerta se publica ahí (sin menciones). Otros fallos de envío no lo usan; si el canal falla, queda en el log.
- **✉️ /mensaje programado** (#424): `/mensaje usuario cuando:DD/MM/AAAA HH:MM` (hora de Madrid) deja el DM para esa hora; sale con un margen de 5 minutos, o al arrancar con un aviso de que llega tarde. Lista y cancelación en 🩺 Sistema → ✉️ Mensajes. Se audita `mensaje.programado` y `mensaje.cancelado` sin el texto, que se borra al enviarse o cancelarse. Hasta 20 pendientes, máximo un año.
- **🛠️ Modo mantenimiento** (#425): en ⚙️ Config Global, un interruptor y el mensaje que ven los demás. Con el modo activo solo los admins usan comandos, botones, selectores y formularios (también los de mensajes ya publicados); las tareas programadas siguen y el diagnóstico de 🩺 Sistema lo muestra.
- Migración 070. Tests: `tests/adminFase12.test.js`.

## 2026-10-14 (fase 11 del plan restante: Duende e IA)

- **🖼️ Historial de imágenes** (#357): cada `/imagen` que sale bien guarda autor, descripción, estilo y enlace al mensaje y al adjunto (no la imagen), 90 días. `/imagenes` enseña tus últimas 10 (a un admin, las del servidor), en privado. Si falla el guardado, la imagen se envía igual y queda en el log.
- **🔁 Otra versión** (#363): botón en la respuesta de `/imagen` que repite la petición con la misma descripción, estilo y referencias (se guardan 15 minutos en memoria). Solo quien la pidió, respeta cooldown y cuota, y caducada o tras un reinicio lo dice. No cambia de estilo.
- **🎨 El Duende dibuja desde el chat** (#367): herramienta `generar_imagen` («dibújame…»). Comparte con `/imagen` el cooldown de 45 s y la cuota diaria, así que no se pueden saltar; la imagen sale como mensaje aparte tras el texto, y si falla el Duende lo dice sin afirmar que la envió. Solo en el chat de texto, no por voz; sigue el mismo canal permitido que el chat.
- **📊 Cuota de imágenes por persona** (#408): `IMAGE_GEN_DAILY_LIMIT` (10 por defecto, 0 = sin tope), sin excepciones para admins. Se guarda en la base de datos (sobrevive a reinicios). Un fallo de la API devuelve el cupo.
- **💬 Cuota de respuestas por persona** (#371): `DUENDE_DAILY_LIMIT_USER` (15 por defecto, 0 = sin tope) además del global de 50. Al llegar al suyo, solo esa persona se queda sin respuesta. Ambos contadores están en la base de datos. Los admins no están exentos y las reacciones con emoji no cuentan.
- **🎙️ Notas de voz** (#376): una nota de voz (o un audio de menos de 60 s) en un canal donde responde el Duende se transcribe con el reconocedor local de `/escuchar` y el Duende contesta como si lo hubieran escrito; la transcripción no se muestra en el canal ni se guarda el audio. Si falla, no responde y queda en el log. No se transcribe en canales sin el Duende.
- **📝 /resumen** (#382): resume en unas cinco líneas los últimos 1 a 200 mensajes del canal con el tono de su personalidad, sin menciones ni enlaces, solo para quien lo pide y contando para su cuota de respuestas; avisa si tarda más de 15 s y no responde a quien no puede ver el canal.
- **✏️ Editar un recuerdo propuesto** (#386): nuevo botón en el DM a admins; abre un formulario con el texto y guarda el corregido (queda como aprobado). Un texto de menos de 3 caracteres se rechaza y la propuesta sigue pendiente.
- **⌛ Recuerdos que caducan** (#390): a las 04:00, las propuestas sin decidir en 7 días (`DUENDE_RECUERDOS_CADUCA_DIAS`) pasan a `caducado` y su DM pierde los botones, en silencio. Las decididas no cambian y decidir una caducada da un mensaje claro. No va al resumen semanal.
- **📝 Resumen de /conversación** (#395): al terminar una conversación en directo, un resumen en el canal de texto desde el que se pidió (menos de 30 s), solo si hubo transcripciones. El texto vive en memoria y se descarta. Siempre se hace (sin opción) y sin atribuir frases a nadie.
- **🗣️ Voz por personalidad** (#396): `/duende` → 🎭 Personalidad, menú de voz (Puck, Kore, Charon, Fenrir, Algenib, Sulafat, Despina o la global). Aplica a las respuestas por voz del canal; no a `/tts` ni a `/conversación`. Sin reiniciar.
- **🙈 Mensajes espontáneos sin repetir** (#400): no se dirige a quien lleva menos de `DUENDE_ESPONTANEO_ENFRIAMIENTO_H` horas (24) desde su último mensaje espontáneo ni a quien escribió el último mensaje del canal; se guarda en la base de datos. Con todos en espera, no dice nada.
- **🗑️ Olvidar una sola nota** (#405): en `/duende` → 🧠 Recuerdos, un menú con las notas numeradas borra solo la elegida (sin confirmación); lo ve la propia persona o un admin.
- Migración 069. Tests: `tests/duendeFase11.test.js`.

## 2026-10-14 (fase 10 del plan restante: Plex)

- **🗓️ Estrenos de la semana** (#299): `/plex` → 🗓️ Estrenos. Los 5 estrenos más próximos de los siguientes 7 días según Seerr (películas y series), con póster y fecha, y 📥 para pedir lo que aún no está en Plex (mismo flujo y mismo cupo diario que las recomendaciones). Se guarda 30 minutos. Si Seerr no responde, la pantalla lo dice.
- **🎞️ Wrapped anual** (#381): el 1 de enero, además del resumen de diciembre, cada persona vinculada que haya visto algo en el año recibe un DM con el del año (una vez por persona y año, aunque el bot se reinicie). 🎞️ Wrapped en `/plex` trae un botón «Ver el del año pasado». Se envía el 1 de enero, no a finales de diciembre.
- **📡 Viéndose ahora** (#385): `/plex` → 📡 Ahora, respuesta privada con título, progreso y quién lo ve (como «alguien» si la cuenta no está vinculada).
- **🏆 Campeones del ranking semanal** (#389): cada ranking semanal publicado guarda su campeón (sin duplicar si se publica dos veces; una semana sin visionado no tiene campeón). `/plex` → 🏆 Campeones: las últimas 10 semanas y las victorias de cada persona. Solo desde ahora, sin reconstruir semanas anteriores.
- **🗳️ Votar la película** (#393): en el formulario de la sesión de cine, varias películas separadas por `|` (hasta 5) se votan con botones; se puede votar más de una y pulsar otra vez quita el voto (solo quien está apuntado). El recordatorio de 10 minutos antes nombra la más votada (en empate, la propuesta antes) y cierra la votación. Sin votos, la del organizador.
- **🎯 Sugerencias para el grupo** (#399): botón «Sugerir» en la sesión; propone hasta 5 películas que ninguno de los apuntados con Plex vinculado ha visto, con 📥. Quien no tiene Plex vinculado queda fuera; no se recalculan solas al apuntarse alguien.
- **🔁 Sesión semanal** (#403): «¿Repetir cada semana?» en el formulario. El cron de las sesiones (cada 5 minutos) crea la siguiente cuando empieza la anterior, con su propio mensaje, apuntados, votos y recordatorio; un índice único evita duplicarla al reiniciar. «Cancelar y parar la serie» cancela la siguiente y no crea más.
- **❌ Pedidos rechazados** (#406): cuando un admin rechaza una petición de Seerr, se avisa a quien la pidió una sola vez, en el canal de novedades o por DM (mismo interruptor de `/avisos` que «Pedidos de Seerr»). La primera comprobación solo fija la base. Borrar una petición no avisa.
- **📥 Mis pedidos** (#410): `/plex` → 📥 Mis pedidos lista tus peticiones pendientes de aprobación y las cancela con un menú; se comprueba contra Seerr justo antes (una ajena o ya aprobada no se toca) y si Seerr falla queda como estaba. No devuelve el cupo diario.
- Migración 068. Tests: `tests/plexFase10.test.js`.

## 2026-10-14 (fase 9 del plan restante: cripto y recordatorios)

- **💸 Vender por monedas** (#365): 💸 Vender → «✏️ Otra cantidad». Escribes las monedas **netas** que quieres recibir y la vista previa enseña cuánto TTCL se vende; se redondea hacia abajo (nunca recibes más de lo pedido). Si lo pedido supera lo que vale tu posición, se avisa y no se vende nada. Mismos límites `min_sell`/`max_sell` y misma comisión.
- **🔔 Alertas de precio** (#298): 📈 Mercado → «🔔 Alertas y órdenes» → Nueva alerta. Pones un precio y salta por DM cuando el TTCL llega hasta él (sube o baja según esté por encima o por debajo del actual); se dispara una vez y se borra. Si el DM no llega, se mantiene y queda en el log (también si has apagado «Órdenes de TTCL» en `/avisos`).
- **🛡️ Stop-loss** (#341): 💸 Vender → «🛡️ Stop-loss». Cuando el precio baja hasta el umbral, vende **toda** la posición una sola vez con la comisión y los límites de una venta manual y avisa por DM. Sin TTCL se cancela; si algo lo impide (cooldown, límites, pausa), se reintenta cada minuto. Se cancela desde «🔔 Mis órdenes» sin cooldown.
- **🔁 Compra recurrente** (#351): 🛒 Comprar → «🔁 Compra recurrente» (importe y cada cuántas horas, mínimo 1), con vista previa. Cada ciclo compra con las reglas de una compra manual (queda en 🧾 Historial); sin efectivo o con un límite, salta el ciclo y avisa por DM con la fecha del siguiente intento. No saca dinero del banco.
- Hasta 5 órdenes activas de cada tipo por persona. Un cron cada minuto las revisa. DM nuevo: «Órdenes de TTCL» en `/avisos` (23 tipos).
- **⏰ /recordar** (#320): `/recordar nuevo cuando texto` («18:30», «mañana 09:00», «en 45 min», «en 2 h»; hoy o mañana, hasta 24 h; texto de hasta 200 caracteres) y `/recordar lista` con botón de borrar. Hasta 10 pendientes. El DM llega a su hora (cron de un minuto); con los DMs cerrados se pierde y queda en el log. No se puede apagar en `/avisos`: lo pides tú.
- Migración 067. Refactor: las consultas de TTCL de `mercado.js` pasan a `systems/cripto/consultas.js` (se re-exportan igual). Tests: `tests/criptoFase9.test.js`.

## 2026-10-14 (fase 8 del plan restante: perfil, clasificación y patrimonio)

- **⏳ Próximo cobro de patrimonio** (#347): en tu 💰 Economía, cuándo es y lo que cobraría si el ciclo fuera ahora (mismo cálculo que el ciclo real, sin tocar nada). Sin ciclo marcado, dice que el conteo empieza en el próximo chequeo horario. Solo en la propia.
- **🏦 Resumen de patrimonio** (#350): interés cobrado, impuesto de patrimonio pagado y neto, desde siempre y del último mes; el impuesto de ingresos no cuenta. Sin cobros: «Sin cobros de patrimonio todavía».
- **🏆 Premios semanales en el perfil** (#355): «Premios semanales: N (último: fecha)» en 👤 Perfil, solo si N > 0 y solo los de la clasificación. Solo el total, sin desglose.
- **🗓️ Histórico de ganadores** (#360): cada publicación guarda el ganador de cada categoría en la misma transacción que el pago; 🏆 Rankings → 🗓️ Semanas enseña las últimas 8 (las anteriores salen vacías).
- **📅 Esta semana** (#368): 🏆 Rankings → 📅 Esta semana, top 10 por XP desde el último corte y cuándo se publica la próxima. Sin canal de clasificación avisa de que no hay cortes.
- **🪙 Premio por categoría** (#372): Config Global → 🏆 Semanal → 🪙 Por categoría; vacío usa el premio general (los servidores existentes no cambian). El mensaje lleva el premio de cada línea si no son iguales. Quien gana dos categorías cobra la suma.
- **🙈 Ocultar mi economía** (#377): botón en tu 💰 Economía. Los demás no ven tu dinero ni tus movimientos (ni en 👤 Perfil ni en 💰 Economía); tú sí. 🏆 Rankings → Riqueza no cambia.
- **📈 Últimos 30 días** (#388): cada día, a las 00:05, se guarda tu efectivo + banco (también al arrancar si faltaba); 💰 Economía enseña hasta 30 barras de texto y el cambio neto. Se guardan 35 días.
- **📆 El más constante** (#391): categoría nueva de la clasificación semanal: más días con XP en la semana anterior y, en empate, más XP. Usa la tabla de XP diaria de la fase 6, que ahora guarda 14 días.
- **🔔 Aviso del domingo** (#394): botón en 👤 Perfil; si está activo y vas primero en alguna categoría, el domingo a las 20:00 te llega un DM con lo que cobrarías (solo al primero; uno por semana). Por defecto desactivado; también se apaga en `/avisos`.
- **🎭 Roles exentos del patrimonio** (#397): Impuestos → 🏦 Patrimonio → 🎭 Roles exentos. No pagan el impuesto (siguen cobrando el interés); quien pierde el rol paga en su siguiente ciclo.
- **🏦 Patrimonio neto** (#401): 🏆 Rankings → 🏦 Patrimonio neto: efectivo + banco + negocios (lo pagado) + cripto valorada, sin dinero negro, con una sola lectura del precio y un minuto de caché. El premio «más rico» no cambia.
- Migración 066. DM nuevo: «Clasificación del domingo» en `/avisos` (22 tipos). Tareas: «Patrimonio diario» y «Aviso del domingo de la clasificación». Tests: `tests/perfilFase8.test.js`.

## 2026-10-14 (fase 7 del plan restante: economía, tienda e impuestos)

- **🎁 Regalar** (#302): `/tienda` → 🎒 Inventario → 🎁 Gestionar → elegir objeto → 🎁 Regalar → persona → confirmar. Cambia de dueño sin mover monedas y queda en 📜 Movimientos de los dos (tipo 🎒 Objetos). No a un bot, a uno mismo, a quien no está en el servidor, a quien ya tiene un objeto único, ni objetos de protección (antirrobo y trampa; tampoco se pueden vender en el mercado).
- **🏷️ Mercado entre jugadores** (#374): pestaña nueva de `/tienda`. Pones un objeto a precio fijo (máx. 10 ofertas, caduca a los 7 días); sale de tu inventario y vuelve si lo retiras o caduca (se devuelve al abrir el mercado y cada hora). El precio llega íntegro al vendedor, sin comisión ni impuesto, y solo se paga con efectivo (no con dinero negro). Movimiento 🏷️ Mercado y ventas para los dos.
- **💰 Vender a la tienda** (#379): mismo menú Gestionar. Devuelve el `tienda.recompra_pct` % (50 por defecto, 0 = apagado) del precio base del catálogo y la unidad vuelve al stock. Si el objeto ya no está a la venta se rechaza. Los únicos se pueden vender y volver a comprar. El porcentaje es global, no por objeto.
- **⬆️ Mejora de negocios** (#387): hasta el nivel 3 desde 🏪 Negocios, pagando del banco: nivel 2 cuesta 1× el precio base y da ×1,5 de blanqueo e ingreso; nivel 3 cuesta 2× y da ×2. No reinicia nada. La venta devuelve el 50 % de todo lo pagado, mejoras incluidas.
- **📊 Tramos de impuesto** (#392): `/paneladmin` → Impuestos → 📊 Tramos. La parte del ingreso dentro de cada tramo paga su porcentaje (el de la regla vale desde 0); se mide sobre cada ingreso suelto, el redondeo es hacia abajo y un tramo del 0 % es válido. Una regla sin tramos da lo mismo que siempre.
- **⭐ Lista de deseos** (#404): al confirmar una compra, ⭐ Seguir (hasta 25 objetos); «⭐ Mis deseos» los lista. DM al volver el stock o bajar el precio (también por una oferta), una vez por cambio; se apaga en `/avisos`.
- **🎟️ Códigos canjeables** (#409): `/paneladmin` → Catálogo → 🎟️ Códigos (monedas y/u objeto, usos máximos, caducidad). Se canjean en `/tienda` → 🎟️ Canjear, una vez por persona; son globales, como el dinero. Movimiento 🎟️ Códigos.
- **📤 Exportar movimientos** (#411): botón en 📜 Movimientos; CSV con `;`, UTF-8 con BOM, hora de Madrid y el filtro activo; privado; máx. 5.000 filas (los más recientes, con aviso). Solo los propios.
- **💱 Precio dinámico** (#412): `tienda.subida_pct` (0 = apagado) sube el precio de cada objeto con cada compra hasta `tienda.tope_pct` % sobre el base, y cada hora baja `tienda.recuperacion_pct` % del base. Es global, no por objeto; los únicos quedan fuera. Al fijar un precio a mano, ese es el nuevo base.
- **🏷️ Ofertas temporales** (#413): `/paneladmin` → Catálogo → 🏷️ Oferta (descuento, inicio y fin en hora de Madrid). El catálogo, la confirmación, el impuesto de compra y el cobro usan el mismo precio rebajado.
- **🎯 Meta del bote** (#415): Impuestos → 🎯 Meta del bote (meta y recompensa por persona). Al llegar el bote, se reparte una sola vez entre quien ha ganado XP en la última semana y sigue en el servidor: la recompensa, o su parte si no da para todos. Solo se descuenta lo pagado (movimiento 🏆 Premios).
- **🧾 Sueldo por rol** (#416): Impuestos → 💼 Sueldos por rol. Cada día (una vez por persona, con registro en la base de datos) paga la suma de los sueldos de sus roles al efectivo, con el impuesto de ingresos. Movimiento 🧾 Sueldos.
- #414 (historial por tipo) ya estaba cubierto por #432. Migración 065. Tareas: «Mantenimiento de la tienda» y «Sueldos y meta del bote» (cada hora). Tests: `tests/economiaFase7.test.js` y `tests/tiendaExtrasUI.test.js`.

## 2026-10-14 (fase 6 del plan restante: niveles, XP y logros)

- **🔥 Logros de racha** (#336): categoría nueva «racha» con 3, 7, 30 y 100 días seguidos (300 · 1.000 · 5.000 · 20.000 monedas). Se completan al sumar el día; con la racha desactivada no se completa ninguno nuevo y los ya completados se conservan.
- **⚡ Logros de XP en un día** (#383): 1.000 XP («Tarde intensa») y 3.000 XP («Día épico») en un mismo día de Madrid, con la XP final (racha y multiplicadores incluidos). La XP de cada día se guarda en `xp_diaria` y se borra lo de más de una semana. El catálogo pasa a 7 categorías.
- **🏆 Mejor racha y ranking** (#339): se guarda la mejor racha de cada persona (parte de la actual) y `/perfil` → 🏆 Rankings → 🔥 Rachas ordena por la mejor, con la actual y el puesto de quien mira.
- **💔 DM al perder una racha** (#342): una sola vez, al empezar el día (00:30), a quien tenía 3 días o más y ha pasado un día sin XP. El umbral es fijo. Se apaga en `/avisos` («Racha perdida»).
- **🛟 Días de gracia** (#346): `streak_grace_per_month` (0 por defecto): faltar un solo día no rompe la racha si quedan días de gracia en el mes natural. Se aplica solo, sin activarlo. Con gracia disponible, el aviso de racha perdida llega un día más tarde.
- **🧢 Tope diario de XP** (#352): `xp_daily_cap` (0 = sin tope). Se aplica a la ganancia final, sin mensaje de error. Los ajustes manuales de un admin ni se recortan ni cuentan.
- **👍 XP por reacciones recibidas** (#358): el autor del mensaje gana 3 XP (configurable, 0 = apagado) cuando otra persona le reacciona, una vez cada 60 s por autor. Solo gana el autor. No cuentan reacciones propias, de bots, a bots, en canales ignorados ni de quien tiene un rol sin XP. El bot pide ahora el intent de reacciones y los parciales de mensaje.
- **🎭 Roles sin XP** (#362): Panel admin → Niveles → 🚫 Ignorados → 🎭 Rol sin XP. No ganan XP por texto, reacciones ni voz; siguen saliendo en el ranking de niveles.
- **✖️ Multiplicador de XP por canal** (#369): mismo panel, de ×0 a ×10 (×0 = canal ignorado; ×1 lo quita). Vale para mensajes, reacciones y voz, y se suma al global y al de la happy hour.
- **📢 Anuncios de nivel off** (#373): `/perfil` → 👤 Perfil (el tuyo) → «Anunciar mis niveles»: con «no» no se publica nada en el canal; los roles se dan igual.
- **🏅 Logros sin reclamar** (#378): los domingos a las 18:00, un DM a quien tiene logros completados sin reclamar (sin contar categorías desactivadas), como mucho una vez cada 7 días. Se apaga en `/avisos` («Logros sin reclamar»).
- Migración 064. Tests: `tests/nivelesFase6.test.js`.

## 2026-10-14 (fase 5 del plan restante: pase de batalla)

- **📊 Topes de hoy** (#331): la vista 📊 Topes de `/pase` enseña, por categoría, la XP usada hoy y su tope («usado / tope»), con las llenas marcadas. Las vistas pasan a dos filas de botones.
- **📍 Tu posición** (#332): en 🏆 Top, si no estás entre los 10, tu puesto real y los XP que te faltan para entrar; con 0 XP, «sin puesto todavía». Solo en el Top.
- **🌟 Día perfecto y 🔥 racha** (#334, #335): completar las tres misiones da +100 XP una vez por día (va aparte de los topes, como las misiones); los días perfectos seguidos (calendario de Madrid, también entre temporadas) forman una racha que da +100 XP a los 3 días y +250 a los 7, una vez por racha. Se ve en Misiones y en el Resumen.
- **🛒 Misiones de tienda y de logro** (#338): el pool pasa a 7 misiones (3 al día): «compra 1 objeto» y «desbloquea 1 logro».
- **🕰️ Historial de temporadas** (#300): al cambiar de temporada se guarda una sola vez el resumen (participantes, top, nivel más alto, recompensas cobradas), y `/pase` → 🕰️ Historial las consulta con un menú sin tocar la actual.
- **🛡️ Aviso de recompensas sin cobrar** (#348): el último día de la temporada, un DM a quien tenga niveles sin cobrar (cuántos, cuántas monedas y cuándo vence), una sola vez. No se cobra solo. Se apaga en `/avisos`.
- **📣 Anuncio de nivel** (#344): canal propio del pase (`pase.canal_nivel`), distinto del de los niveles de chat; sin canal no se anuncia, y un canal que no existe solo deja un aviso en el log.
- **⚙️ Ajustes de admin** (#353): `/paneladmin` → 🛡️ Pase: activar/desactivar, el tope de cada categoría, la XP por nivel (base y paso), el canal de anuncios y los objetos por nivel. Todo aplica al momento; sin ajustes, el pase es el de siempre. Con el pase desactivado nadie suma XP y `/pase` no enseña datos. Las monedas de cada nivel no se editan.
- **⚔️ XP por retos ganados** (#359): +15 XP de pase por reto ganado (tope 90 al día) a quien gana; el que pierde, los retos devueltos y los del Duende no suman.
- **🎒 Objetos por nivel** (#364): un admin pone objetos del catálogo en niveles (`nivel:objeto`); al reclamar, además de las monedas, el objeto va al inventario, una sola vez. La vista Niveles lo enseña. Por defecto no hay ninguno.
- Migración 063. DM nuevo: «Recompensas del pase» en `/avisos`. Tests: `tests/paseFase5.test.js`.
- **Refactor**: `systems/pase/pase.js` se parte en `constantes`, `ajustes`, `niveles`, `xp`, `misiones`, `rachas`, `historial` y `avisos`; el pase avisa de las subidas de nivel por un oyente (`alSubirDeNivel`) que registra `index.js`.

## 2026-10-14 (fase 4 del plan restante: apuestas y quinielas)

- **📊 Probabilidad sin margen** (#370): la ficha del partido y el destacado enseñan, junto a cada cuota del 1X2, la probabilidad sin el margen de la casa (suman 100 %) y el margen total. Sin las tres cuotas, el partido se ve como antes. Solo el 1X2 (los mercados de goles y hándicap no).
- **↑↓ Cuota apostada frente a la actual** (#375): en ⏳ En juego, «apostado a 1.8 · ahora 2 ↑» (↓ si baja, = si igual), con las cuotas ya guardadas; con el partido empezado, solo la apostada. Solo la flecha, sin diferencia.
- **↩️ Cancelar una combinada** (#296): mientras ningún partido haya empezado, el menú de cancelar de Mis jugadas la devuelve entera, sin comisión; queda como «cancelada» (con lo devuelto como premio, sin cambiar el beneficio) y en el historial de dinero.
- **🔁 Repetir la última apuesta** (#349): un botón en Mis jugadas propone tu última apuesta a un partido (misma elección e importe) sobre el partido que elijas, a la cuota de ahora; solo se cobra al confirmar, con las comprobaciones de siempre (partido abierto, duplicada, topes). Solo la última.
- **📤 Exportar a CSV** (#356): un botón en Mis jugadas envía en privado un CSV con todas tus apuestas (partidos, combinadas y quinielas, solo deportivas), con el mismo cálculo de 📊 Stats. Sin apuestas, solo la cabecera.
- **🎯 Rellenar favoritos** (#366): un botón en el editor de la quiniela rellena los partidos sin pronóstico con la cuota más baja (la X solo si es la menor sin empatar); no toca lo ya elegido ni lo bloqueado.
- **📝 Borrador de la quiniela** (#384): los pronósticos a medias se guardan en la base de datos (uno por persona y quiniela) y se recuperan tras un reinicio, incluso con un botón de un editor viejo; el editor avisa de que los ha recuperado. Se borra al apostar, al cancelar y al cerrarse la quiniela.
- **🏅 Liga por competición** (#380): un menú en 🏅 Liga elige una competición (solo informativa); la general y los premios de fin de temporada no cambian.
- **🧾 Recordatorio de la quiniela** (#340): un DM unas horas antes del cierre (`apuestas.recordatorio_quiniela_horas`, 3 por defecto, 0 = no avisar; en ⏰ Recordatorio del panel) a quien suele jugar quinielas (ha apostado en otra, o tiene un borrador de esta) y no la ha enviado; una vez por quiniela y persona, y nunca después del bloqueo.
- **📊 Resumen semanal de apuestas** (#361): los lunes desde las 10:00, un DM a quien tuvo apuestas resueltas la semana anterior (apostado, cobrado, beneficio y puesto en la liga); una vez por persona y semana. Usa `ranking.beneficioEntre`, que ahora devuelve también lo apostado y lo cobrado.
- **🔔 Alertas de cuota** (#345): el botón 🔔 de la ficha del partido crea un aviso por DM cuando una elección llega a un valor (arriba o abajo); se comprueba tras cada refresco de cuotas (también las de directo), hasta 10 activas por persona, se ven y se cancelan en Mis jugadas y se borran al dispararse o al empezar el partido.
- Los tres DM nuevos se pueden apagar en `/avisos` (quiniela sin enviar, resumen semanal, alertas de cuota). Migración 062.
- **Refactor**: `lunesDe`, `sumarDias`, `diaSemana` y `semanaAnterior` pasan a `core/zonaMadrid.js` (estaban repetidos en la clasificación semanal y el ranking de Plex); el aviso de apuesta rechazada pasa a `juegos/apuestas/rechazo.js`; las pantallas de cancelar de Mis jugadas, a `paneles/misJugadasCancelar.js`.
- Tests: `apuestasCuotasCombinadas`, `apuestasRepetirExportar`, `quinielaSugerirBorrador` y `apuestasResumenAlertas`.

## 2026-10-14 (fase 3 del plan restante: juego responsable, blackjack, tragaperras y revancha)

- **🛡️ Límite de pérdidas personal** (#319): en `/perfil` → 💰 Economía → 🛡️ Límite de pérdidas, cada persona se pone un tope por día o por semana (hora de Madrid). Son pérdidas netas del casino y las apuestas (historial: lo perdido menos lo ganado; una apuesta sin resolver cuenta como perdida hasta que se cobra). Con el tope alcanzado, o si una apuesta lo pasaría, el casino (`descontarApuesta`) y las apuestas, combinadas y quiniela (`apuestas/limites.comprobar`) no la aceptan. Bajarlo vale al momento; subirlo, pasar a un periodo más holgado o quitarlo tarda 24 h. Migración 061 (`limite_perdidas`).
- **🛡️ Seguro en blackjack** (#333): con un as visible se ofrece antes de mirar si el crupier tiene blackjack (la mitad de la apuesta, paga 2 a 1). No se ofrece si el jugador tiene blackjack ni sin efectivo para pagarlo. Va al historial de movimientos, no a las partidas del casino: no cuenta como partida ni para los logros de ganar o perder.
- **🏳️ Rendirse en blackjack** (#337): en la primera decisión, recupera la mitad de la apuesta (redondeo hacia abajo); queda en las partidas como «rendido».
- **💡 Consejo en blackjack** (#343): `systems/blackjackEstrategia.js` con la tabla básica (4 barajas, el crupier se planta en 17); responde en privado y no toca la partida.
- **🔁 Tirada automática en la tragaperras** (#354): un desplegable «Auto x10 / x25 / x50» con la misma apuesta; cada tirada se cobra como una normal (saldo, cupo, cooldown, autoexclusión, topes y límite de pérdidas), una edición cada tres tiradas, ⏹️ Parar, y se corta al salir el jackpot. Un solo resumen al final.
- **🔁 Revancha** (#318): un duelo resuelto entre dos personas ofrece 🔁 Revancha una sola vez, con el mismo juego, cantidad y serie; hace falta efectivo en los dos. No hay revancha contra el Duende ni de un reto a un partido (el partido ya ha acabado: se elige otro desde ⚔️ Retos).
- **Refactor**: `juegos/casino/blackjack.js` se parte en `blackjackMesa.js` (partidas, cobro extra, natural) y `blackjackSplit.js`; `systems/limitePerdidas.js` es una pieza nueva sin dependencias de Discord.
- Tests: `blackjackSeguroRendirseConsejo`, `tragaperrasAuto`, `limitePerdidas` y `retosRevancha`.

## 2026-10-14 (fase 2 del plan restante: sonidos)

- **🔍 Buscar y categorías** (#323, #325): `/sonidos` filtra por nombre (sin distinguir mayúsculas) y por categoría con un menú; el filtro viaja en el `customId` de la paginación. Con categorías salen 15 sonidos por página (20 sin ellas). La categoría la pone el admin al editar un sonido (migración 060).
- **🎲 Aleatorio y ⏱️ cooldown** (#324): un sonido al azar de los que puede usar quien pulsa, y 10 s entre dos sonidos de una misma persona (los admins no tienen cooldown).
- **🏆 Más usados** (#297): cada reproducción suma uno (también el probar del admin y los eventos); el ranking sale en `/sonidos` y en `/paneladmin` → 🔊 Sonidos → 📊.
- **📋 Cola** (#327): con un sonido sonando, el pulsado espera su turno (hasta 5) y avisa «en cola, puesto N»; `/conectar` no corta entre dos sonidos.
- **🔉 Volumen, 👥 roles y 🌙 silencio** (#328, #329, #330): volumen de 25 a 200 % por sonido, roles que pueden usarlo (con 🔒 en el panel y aviso a quien no lo tiene) y un horario de silencio en hora de Madrid, que puede cruzar la medianoche, con interruptor de apagado. Ajustes `sonidos.*` y migración 060.
- **🔔 Eventos** (#326): el admin pone un sonido a «logro desbloqueado» y a «apuesta ganada grande» (desde 1.000 🪙); suena si el bot está en voz por `/conectar`, no más de una vez cada N minutos (5 por defecto). Se conecta al arrancar (`systems/sonidos/eventos.conectar`) para no crear ciclos de dependencias.
- **🔌 Sonido de entrada** (#301): `/conectar sonido:<…>` (con autocompletado) lo toca una vez al entrar; si no existe o no se puede tocar, la conexión sigue y queda en el log. Primer comando con autocompletado: `index.js` llama a `autocomplete()` del comando.
- **Corrección**: si `createAudioResource` fallaba, quedaba un temporizador de 4 minutos sin cancelar.
- Tests: `tests/sonidosAvanzados.test.js` (reglas) y `tests/sonidosPaneles.test.js` (paneles, comandos y admin).

## 2026-10-14 (fase 1 del plan restante: cimientos #472, #474 y #475)

- **#475 herramientas del Duende**: cada herramienta de `core`, `economia`, `plex` y `seerr` recibe sus dependencias como último argumento (`REALES_*` por defecto), así que el Duende responde igual y en los tests se pasan dobles. Nuevo `tests/herramientasDuendeInyeccion.test.js`, sin base de datos.
- **#472 y #474 verificados**: `grep -rl 'require("discord.js")' src/systems` no devuelve nada, ningún manejador de `juegos/` hace SQL y las reglas de la quiniela están en `systems/apuestas/quinielaReglas.js` con sus tests. No hizo falta código nuevo.

## 2026-10-14 (fases 4 y 5: /avisos, casino, cripto, retos, comunidad y refactors)

- **🔔 /avisos** (#431): todos los DM del bot pasan por una función de envío que respeta un interruptor por tipo y 🌙 no molestar (tabla `preferencias_dm`, migración 049).
- **🎰 Casino**: tope de apuesta y cooldown por juego (#460, #461), apuesta a calle en la ruleta (#459), 🔒 autoexclusión de 1 día/1 semana/1 mes (#463, migración 050), PPT al mejor de 3 (#457) y 🎲 doble o nada tras ganar (#462).
- **📈 Cripto**: tope de impacto en el precio (#454), anuncio de eventos en un canal (#451), resumen del periodo y ranking de ganancias en Mercado (#447, #445).
- **⚔️ Retos**: DM de turno y recordatorio (#452, #439, migración 051), rendirse (#446), bloqueos (#450, 054), cierre automático de porras (#448, 052), contraoferta (#442, 053), cara a cara (#437), doblar en blackjack (#444), duelo abierto (#438) y al mejor de 3 (#436, 055).
- **📣 Comunidad**: `/encuesta` (#426, 057), `/cumpleaños` (#427, 058), `/sugerencia` con votos y revisión de admin (#428, 059), avisos de cooldown con 🔔 Avisarme (#434, 056) y bienvenida (#435), con el panel ⚙️ Config Global → 📣 Comunidad.
- **Refactors**: ciclos de dependencias medidos y bloqueados con madge (#479, `docs/planificacion/CICLOS.md`: 7 ciclos, solo puede bajar); `core/tareas.js` pasa a `app/tareas.js` sin `require` diferidos (#471); `core/` y `systems/` sin `discord.js`, con regla de ESLint (#477, #472: `src/discord/`); herramientas del Duende sin `require` diferidos (#475); SQL de paneles, admin, comandos y juegos en `src/repositorios/` (#473); reglas de la quiniela fuera del formulario (#474, quita un ciclo); `perfil/dinero.js` con tabla de rutas (#476); clientes de Tautulli, Seerr y Odds sin `core/db` (#478); catálogo de logros partido en `systems/logros/datos/` (#480).
- **Pendiente** de #475 y #472: la inyección de dependencias completa (fábricas `crearHerramientas` y puertos de roles) no se ha hecho; se movió lo que pintaba Discord a `src/discord/mensajes/` y se subieron los `require` a la cabecera.

## 2026-10-11 (sonidos: renombrar, cambiar archivo y probar; correcciones #468 y #469)

- **🔊 Panel de sonidos** (#321, #322): en `/paneladmin` → Sonidos, ✏️ Editar permite renombrar un sonido o cambiar su
  archivo (el id y el sitio se conservan), y ▶ Probar lo reproduce en tu canal de voz sin salir del panel.
- **Corrección #468**: cambiar el archivo mientras suena otro lo sobrescribía. Ahora el servidor queda reservado durante la
  descarga y la escritura, y ningún sonido puede empezar en medio.
- **Corrección #469**: la descarga de un adjunto tiene un límite de 15 s, y un adjunto que anuncia más de 1 MB se rechaza
  sin leerlo.
- **Plan**: las issues abiertas se organizan en fases con condición de salida (`docs/planificacion/PLAN_ISSUES.md`).

## 2026-10-10 (sin recompensa diaria; #315)

- **Eliminada la 🎁 recompensa diaria**: el botón de `/perfil` → 💰 Economía, su formulario en el panel admin (Config Global → 🎁 Diario), la herramienta `consultar_recompensa_diaria` del Duende y `systems/diario.js`, con sus tests. Los ajustes `diario.*` salen de `guildSettings`.
- **Se mantiene**: la racha de XP (`xp/rachas.js`) y su boost, el toggle de racha del panel de niveles y la migración 011, que no se revierte. Las tablas del diario quedan sin uso, sin borrar, para no perder el historial. Los movimientos antiguos de tipo «diario» siguen viéndose en Movimientos.

## 2026-10-10 (documentación al día antes del release a main)

- **SIGUIENTES_PASOS** reescrito en lo que estaba viejo: #243 y #244 están en `main`, T-03 confirmada, la migración siguiente es la `044`, 1994 tests en 168 suites, límites del lint en 60 y 400, y el mapa con los módulos nuevos (ranking y resumen, casino, Duende, Plex, admin).
- **TAREAS**: T-03 marcada como confirmada. Nueva **T-04**: la lista para probar en Discord los refactors de tamaño, la desaparición de `/ia` y el ranking con resumen.
- **PUNTUACION**: #285 cerrado en la tabla de Base de datos.
- **MEDICION_BD**: nota al principio. Los hallazgos sobre `ranking()` son de la versión anterior y ahora está superado.
- **README**: 21 comandos, sin `/ia`, y la carpeta `juegos/` dice dónde están sus reglas.
- **DEPLOY**: sección de la migración 043 y de la retirada de `/ia`.
- **Enlaces**: corregidos tres enlaces rotos (dos a un ancla de SIGUIENTES_PASOS que ya no existe, y una ruta de PLEX_Y_SEERR).

## 2026-10-10 (sin /ia; timeout de /imagen en el test)

- **Eliminado el comando `/ia`**, con su servicio (`consultaIA`), su catálogo de agentes y su test. `/imagen` queda igual. Los comandos de Discord se sustituyen en cada registro (`registerCommands`), así que `/ia` deja de aparecer al desplegar. Quedan 21 comandos. La documentación de README y FUNCIONALIDADES se actualiza; los documentos de diseño y de línea base se dejan como están.
- **Test de `/imagen` sin plazo real**: el tiempo de espera era un temporizador de 80 ms, y en una máquina cargada podía vencer antes de tiempo. Ahora el test simula el plazo ya vencido. El comportamiento de `/imagen` no cambia.

## 2026-10-10 (ranking con resumen por apostador, #285)

- **El ranking lee una tabla de resumen** (`apuestas_resumen`, migración 043): beneficio, resueltas, ganadas y perdidas de cada apostador. La tabla se reconstruye al terminar cada liquidación (`reconstruirResumen`, con una sola consulta de estadísticas por todos), porque lo único que cambia lo resuelto es la liquidación. Resultado: el ranking tarda **3 ms** con 49.251 apostadores, frente a 690 ms de la entrada anterior y 1.379 ms de la original. La reconstrucción cuesta unos 700 ms, en la liquidación, no al abrir el panel. La primera lectura tras desplegar también reconstruye una vez, porque la tabla empieza vacía.
- Empates: a igualdad de beneficio y acierto, el orden es por id del apostador (antes dependía del orden de inserción).
- Cierra #285, cuyo criterio era 200 ms.
- Migraciones: `tests/plexImportacion.test.js` cuenta las migraciones aplicadas (ahora 26).

## 2026-10-10 (pendientes: textos y verificación)

- **Ranking de apostadores más rápido** (#285, en curso): `ranking()` pasa de una consulta por apostador a dos consultas agrupadas (estadísticas de todos) y calcula la racha solo para los que se devuelven. Mismo resultado que antes: un test compara el ranking con las cifras de cada persona sobre datos aleatorios. Medido en esta máquina con 49.251 apostadores y 210.000 apuestas: 1.379 ms → 690 ms. **No llega a los 200 ms del criterio**: el coste que queda es SQLite leyendo todas las apuestas. Para bajar más hace falta una tabla con los totales por apostador, que se actualice al liquidar; es una decisión de diseño pendiente.
- **Textos**: el aviso de derrota de `/adivinar` cierra bien la negrita, y el JSDoc de `liquidarApuestas` vuelve a su función (estaba encima de `liquidarPartidosSueltos`).
- **Test de imagen intermitente**: no se ha reproducido ni con doce ejecuciones en paralelo. Queda anotado; si vuelve a fallar, el sitio probable es el tiempo de espera real de 80 ms en `tests/imagenComandoCobertura.test.js`.

## 2026-10-10 (tamaño: funciones, ficheros y reglas fuera de juegos/)

- **Ninguna función de más de 60 líneas ni fichero de más de 400 en `src/`** (#278, #279). El catálogo de logros queda fuera por ser datos. Los paneles, el Duende, la voz, el casino, el Plex, la quiniela y la administración se partieron en módulos con la ruta original como fachada, así que los imports y los tests no cambian.
- **Reglas fuera de `juegos/`** (#280): ruleta, tragaperras, adivinar, ppt y apuestas a un partido pasan a `systems/`. Los cobros de blackjack van a `systems/blackjackCobros.js`. `juegos/` queda con textos, handlers y flujo.
- **Límites del lint al objetivo**: 60 líneas por función y 400 por fichero (antes 120 y 500). Pasan sin avisos.
- **Base de datos medida con volumen** (#281): 50.000 usuarios, 300.000 apuestas y 200.000 movimientos. Ninguna consulta necesita índice nuevo; las listas de columnas se mantienen. Documento: [MEDICION_BD](tecnico/MEDICION_BD.md).
- **Nuevo issue**: #285, `ranking()` tarda 7,3 s de forma síncrona con 49.498 apostadores.
- Puntuación: Tamaño de funciones y Base de datos pasan a 10; la media queda en 9,6. Quedan Documentación (#282) y la revisión de `juegos/`.

## 2026-10-10 (corrección de los fallos encontrados por los tests)

- **Los once fallos de producto de la cobertura, corregidos** (issues #263 a #277). Lo más importante: la ruleta y el blackjack ya no anuncian un resultado que el saldo no refleja (si falla el cobro, avisan del error; el blackjack además termina la partida). El cupo diario de Seerr solo se gasta cuando Seerr acepta la petición. `DUENDE_GIF_PROB=0` apaga los GIF. `recortarParaDiscord` cuenta el aviso de truncado, así que nunca supera los 2000 caracteres de Discord.
- **Otros arreglos de la misma pasada**: `pase` tiene etiqueta en el historial de dinero; las menciones del Duende reconocen nombres con tildes («José», «Raúl»); la etiqueta del multiplicador de XP cabe en Discord y el mensaje muestra el valor guardado; el anuncio de subida de nivel menciona a la persona aunque no esté en caché; el panel de auditoría pide 100 acciones (el máximo que devuelve la consulta); los secretos de la auditoría se guardan enmascarados en la BD, no solo en el log; el límite de Seerr rechaza decimales; y las novedades de Plex no se dan por publicadas si el canal no existe.
- **Lint**: `eqeqeq` pasa de `smart` a `always` (los `== null` siguen permitidos). Sin avisos. `no-shadow` ya estaba activo.
- **Tests**: los siete tests marcados con `test.failing` pasan a tests normales; se añaden regresiones para la ruleta y el blackjack cuando no se puede cobrar, el enmascarado en la BD, el canal de novedades pendiente y los límites de Seerr. Los tests ya no documentan el fallo: comprueban el comportamiento correcto.
- **Pendiente, sin cambiar**: los issues #278 a #282 (tamaño de funciones y ficheros, organización de `juegos/`, medición real de la base de datos, verificación de la configuración de GitHub en CONTRIBUTING). La release de `developer` a `main` sigue esperando a la comprobación en Discord de T-03 (#243 y #244).
- Puntuación: Lint y Tests pasan a 10; la media queda en 9,1.

## 2026-10-10 (cobertura de todo src/)

- **Cobertura por encima del objetivo en los 280 ficheros de `src/`** (antes, 36 por debajo). Tests nuevos en `tests/`, uno por fuente o grupo, sin cambios en el código de producción. Totales: líneas 91,1 %, ramas 80,5 %, funciones 92,6 %. `npm run check`: 168 suites, 2004 tests, en verde.
- **Once fallos de producto encontrados por los tests**, sin corregir y documentados con `test.failing` (la suite pasa hasta que se corrige el fallo, y entonces hay que quitar el `.failing`). La lista, con dónde está cada test, está en [PUNTUACION](planificacion/PUNTUACION.md). Los más importantes: la ruleta y el blackjack pueden dar un resultado que no se cobra (ruleta, blackjack), el cupo de Seerr se gasta en peticiones fallidas, y no se pueden apagar los GIF del Duende.
- Puntuación: Tests pasa a 9.

## 2026-10-10 (para llegar a 10: base de datos, lint y documentación, segunda pasada)

- **Índice de `tienda.objetoId`** (migración `042_indice_tienda`): era la única clave foránea sin índice. Lo usan el catálogo del panel admin y los borrados. `tests/indiceTienda.test.js` comprueba que el índice existe y que las consultas lo usan con un volumen realista (400 objetos).
- **`SELECT *` sustituido** por columnas explícitas en 68 consultas de `src/` (las del esquema actual; el resultado no cambia). La de la migración 007, que vuelca tablas de esquema desconocido, se queda a propósito. Las siete consultas de partidos repetidas en `juegos/apuestas/apuestas.js` pasan a un solo helper, `partidoPorMatch` (en `systems/apuestas/apostar.js`), para que el fichero siga por debajo de 500 líneas.
- **Plan de las consultas**: 344 consultas literales de `src/` revisadas con `EXPLAIN QUERY PLAN`. 14 recorren una tabla entera, todas agregados o listas completas (saldos, ranking, cron) o tablas pequeñas de configuración y panel. No hace falta ningún índice nuevo.
- **Lint**: `no-shadow` activo en `src/`, sin avisos. Se corrigieron los cinco casos renombrando la variable interna (`vistas.js`, `index.js`, `geminiTts.js`, `backups.js`, `plexHistorial.js`), sin cambio de comportamiento.
- **Cobertura de todo el repositorio medida**: 36 ficheros de `src/` por debajo del 60 % de líneas o del 50 % de ramas, listados en [PUNTUACION](planificacion/PUNTUACION.md).
- **DEPLOY y comentarios**: `/diagnostico` pasa a ser `/paneladmin` → 🩺 Sistema; el enlace a DT-01 (ya retirado) sale del documento, y la copia de seguridad queda como decisión registrada.
- **Merges**: a partir de ahora, los PRs de feature a `developer` se hacen con squash, como dice CONTRIBUTING; `developer` → `main`, con merge commit.
- Puntuación: Base de datos pasa a 9 y la media a 8,7. Lint se queda en 9 hasta decidir qué medida faltaba.

## 2026-10-10 (para llegar a 10: lint, TODO y documentación)

- **Límites de tamaño en el lint** (`eslint.config.js`): en `src/`, 120 líneas por función y 500 por fichero. Son los máximos actuales, no la meta (60 y 400): la regla se baja al bajar cada máximo real. El catálogo de logros queda fuera por ser datos. Comprobado: una función de 127 líneas falla el `npm run check`; el repositorio pasa con 0 avisos.
- **`TODO` de `commands/duende/ia.js` quitado**: era una idea de interfaz (selector con botones de radio) y el comentario decía 12 opciones, cuando hay 8. La idea pasa a [SIGUIENTES_PASOS](SIGUIENTES_PASOS.md) (apartado 4).
- **Documentación al día**: README (22 comandos, carpetas de comandos con `/plex`, `/pase`, `/mensaje`, `/conectar` y `/sonidos`, y los scripts que faltaban), [FUNCIONALIDADES](FUNCIONALIDADES.md) (fecha y seis comandos que faltaban en la tabla de referencia), [SIGUIENTES_PASOS](SIGUIENTES_PASOS.md) (reescrito: estado de la auditoría, releases pendientes, mapa de los refactors, y recetas corregidas: el número de migración, dónde se añade un ajuste), [PLEX_Y_SEERR](tecnico/PLEX_Y_SEERR.md) (referencias de código al día, sin tocar el registro histórico), [docs/README](README.md) (FEATURES redirige a los issues), [TAREAS](planificacion/TAREAS.md) (T-03: comprobaciones en Discord de #243 y #244, que bloquean liberar a `main`) y [PUNTUACION](planificacion/PUNTUACION.md) (hallazgos por área para llegar a 10).
- Puntuación del código: Robustez pasa a 10 (0 `catch` vacíos, 0 `console.log` en `src/`, 0 `TODO`); la media queda en 8,6.
- Lo que no se ha corregido, a propósito, está escrito en PUNTUACION: un índice para `tienda.objetoId` (migración 042), el recuento de funciones y ficheros grandes, y la política de merge de CONTRIBUTING (squash o merge).

## 2026-10-10 (auditoría: tamaño de paneles, ajustes, quiniela y liquidación)

- **Cuatro ficheros grandes partidos** (#244): `paneles/perfil.js` (594 → 10 líneas de fachada, las pantallas en `paneles/perfil/`: básicos, embeds, logros, ficha y rankings); `systems/guildSettings.js` (526 → 20, con la lista de ajustes como datos aparte en `guildSettings/definicion.js`, y lectura, permisos y límites en sus ficheros); `juegos/apuestas/quiniela.js` (512 → 254, editor y botones en `quiniela/`); `systems/apuestas/liquidacion.js` (507 → 17, en `liquidacion/`: caducidad, partidos, quinielas, orquesta y anuncios). El fichero más grande de cada carpeta tiene 228 líneas o menos.
- **Nueva medida de la puntuación** (`docs/planificacion/PUNTUACION.md`): 8,4 / 10, antes 7,7. Cobertura de líneas 85,3 % (antes 75,4 %) y 0 `catch` vacíos (antes 7).
- Traslado de código sin cambios de comportamiento. Los tests pasan sin tocar sus expectativas. Un detalle que los tests sí detectaron: un `module.exports.run` que dejó de apuntar al fichero correcto al moverse; ahora se pide la fachada en la función que lo llama.

## 2026-10-10 (auditoría: tamaño del Duende y de la voz en directo)

- **`commands/duende/duende.js` partido** (#243): de 775 líneas a 39 (fachada del comando). El panel 💬 pasa a `paneles/duendeAcciones.js` (227 líneas) y el flujo de «hablar» a `services/duende/chat/` (contexto, generar, enviar y hablar: 94 a 175 líneas cada uno). Los nombres que usan el router y los demás ficheros no cambian.
- **`services/duende/liveVoz.js` partido** (#243): de 596 líneas a 62 (fachada con `empezarConversacion`). La carpeta `liveVoz/` tiene constantes, sesión, declaraciones de herramientas, conexión con Gemini y captura (la tertulia incluida), de 27 a 193 líneas.
- Es un traslado de código sin cambios: las funciones se copian tal cual y solo cambian las rutas de los `require`. Los tests del Duende y de la voz pasan sin tocar sus expectativas. **La voz en directo no se puede probar con tests**: hay que comprobarla en Discord (conversación, tertulia y salida por inactividad).

## 2026-10-10 (auditoría: tamaño de retos)

- **`systems/retos.js` partido en una carpeta** (#242): `systems/retos/` con `constantes`, `comun` (error, descripción, azar inyectable), `persistencia` (lectura y escritura de la tabla y consultas de paneles), `cobros` (cobrar, cerrar, devolver, ganar), `partidos`, `crear`, `duelos`, `porras` y `revision` (cron). El fichero `systems/retos.js` queda como fachada que reexporta los mismos nombres: los paneles, los juegos, las herramientas del Duende y la liquidación no cambian. El fichero más grande de la carpeta tiene 228 líneas (antes, 851).
- Los tests de retos pasan sin tocar sus expectativas. Sin cambios de comportamiento.

## 2026-10-10 (auditoría: cobertura del Duende)

- **Tests del Duende con las llamadas externas simuladas** (#239): `tests/seerrClienteCobertura.test.js` (configuración, errores de la API, búsqueda, usuarios con su caché, peticiones, caché de búsquedas y canales permitidos), `tests/sttCobertura.test.js` (grabar una intervención, transcribir con Vosk, fallos del servidor y del miembro, y a quién se escucha), `tests/iaComandoCobertura.test.js` y `tests/imagenComandoCobertura.test.js` (respuestas, errores, cooldown, reintentos y adjuntos de imagen con `fetch` simulado) y `tests/herramientasPlexCobertura.test.js` (las herramientas de Plex que consultan Tautulli). Ninguna prueba sale a la red.
- Cobertura de líneas / ramas: `services/seerrClient.js` 99 % / 84 %, `services/stt.js` 95 % / 81 %, `commands/duende/ia.js` 98 % / 84 %, `commands/duende/imagen.js` 98 % / 83 %, `services/duende/herramientas/plex.js` 72 % / 73 % (el resto, los trofeos, lo cubre `plexDuendeTrofeos.test.js`).
- Dos cosas que los tests dejan a la vista y no se cambian: un resultado de Seerr sin datos de estado muestra «desconocido» aunque su código sea «sin solicitar»; y un adjunto no válido en `/imagen` ya consume el cooldown.

## 2026-10-10 (auditoría: cobertura del panel admin de economía y niveles)

- **Tests de los caminos que cambian dinero o ajustes** (#238): `tests/adminBancoPanel.test.js` (saldos por destino, resetear y borrar historial con confirmación, búsqueda de usuario, historial paginado), `tests/adminImpuestosPanel.test.js`, `tests/adminAjustesBotones.test.js`, `tests/adminRecompensasPanel.test.js` (recompensas por selector, búsqueda paginada, ID y descripción) y `tests/adminNivelesConfigPanel.test.js` (XP de mensajes, voz, multiplicador, fórmula, racha, vista previa y canal de anuncios). Cobertura de líneas / ramas: `bank.js` 96 % / 79 %, `impuestos.js` 100 % / 85 %, `settings/botones.js` 100 % / 78 %, `niveles/recompensas.js` 100 % / 92 %, `niveles/config.js` 100 % / 92 %.
- Sin cambios en el código de producción: los tests no encontraron ningún fallo.
- Limpieza en `tests/mensajesDecisiones.test.js`: se quita un import sin uso que marcaba el lint.

## 2026-10-10 (auditoría: cobertura de casino y quiniela)

- **Tests de Adivinar y de la quiniela** (#241): `tests/adivinarRondas.test.js` (cada ronda con acierto y fallo, importes acumulados por ronda, retirarse en la 3 y la 4, partida en curso, partida abandonada) y `tests/quinielaFlujo.test.js` (crear la jornada solo como admin, editor, pronósticos, navegar, cancelar, confirmar, cantidades fuera de rango, apuesta única). Con el mazo fijo, cada carta es conocida de antemano. Cobertura: `adivinar.js` 93 % líneas / 86 % ramas; `quiniela.js` 84 % / 77 %.
- Comprobado con una mutación: cambiar el multiplicador de la ronda 2 hace fallar el test.

## 2026-10-10 (auditoría: cobertura del núcleo de XP)

- **Tests del camino que corre en cada mensaje y cada minuto** (#240): `tests/xpActividad.test.js` (cooldown, bonus por longitud, letras repetidas, canales ignorados, voz: entrar, mutear, cambiar de canal, tick), `tests/mensajesDecisiones.test.js` (bots, duplicados, comandos, canal permitido, bajo esfuerzo, cuándo contesta el Duende) y `tests/tareasProgramadas.test.js` (19 tareas de cron con su zona, intervalos y arranque). Cobertura: `actividad.js` 84 % líneas / 72 % ramas, `mensajes.js` 65 % / 54 %, `tareas.js` 92 % / 50 %.
- Comprobado con mutaciones: quitar el filtro de comandos o el de canales ignorados hace fallar su test.

## 2026-10-10 (auditoría: duplicados)

- **Hora de Madrid en un solo sitio** (#237): `src/core/zonaMadrid.js` (`momentoMadrid`). Seis copias de la misma función de fecha (día, hora, día de la semana) en tareas, eventos, liga, destacado, clasificación, resumen admin e historial de Plex pasan a usarla. Cada módulo conserva su nombre local y lo que devuelve.
- **«Ya tienes una partida en curso»** (#237): blackjack y adivinar usan `hayPartidaEnCurso` (`juegos/casino/partidaEnCurso.js`). El aviso, el texto y la liquidación de la partida abandonada no cambian.
- Los otros dos pares del escaneo (paneles de niveles) eran solo la cabecera de imports: no se tocan.

## 2026-10-10 (auditoría: errores silenciosos y exports)

- **Errores silenciosos** (#235): los 7 `catch {}` vacíos de voz, copias y tts dejan un `debug` o un `info` con el motivo; el de `logger.js` lleva un comentario (un fichero de log que no existe tiene tamaño 0). Los `console.log` de `index.js` y `registerCommands.js` pasan al logger. Solo cambia el texto de los logs de consola (se quita el ✓ inicial), no lo que ve la gente en Discord.
- **Exports sin uso** (#236): de los 13 candidatos del escaneo, solo `buildConfirmarCancelar` era un export sin uso fuera de su fichero; se quita. Los otros 12 eran variables locales, claves de opciones de `/imagen` o nombres de un mismo fichero: el escaneo da falsos positivos y hay que comprobar cada uno a mano.

## 2026-10-10 (#166: los botones llegan a su panel)

- **Mis jugadas** (`/juegos`, antes `/misapuestas`): los botones y el menú de cancelar están en `src/paneles/misJugadas.js`, con el panel. Se borra el envoltorio `src/juegos/apuestas/misapuestas.js`. Para que el panel atienda sus botones, el arranque también carga `src/paneles` (antes solo juegos y perfil).
- Se queda `src/juegos/apuestas/combinada.js`: no es un envoltorio (tiene su propio modal de apuesta), y su prueba `combinadaPanel` lo importa por esa ruta.
- Test de arranque: todos los módulos de juegos, perfil y paneles se registran sin error, y `misapuestas_` llega a `paneles/misJugadas` (`tests/componentesRutas.test.js`).

## 2026-10-10 (base de datos: lo que quedaba de los índices)

- **Índices del resto** (migración `041_indices_resto`): quinielas abiertas por competición, ranking y liga (quinielas cerradas por fecha), rachas diarias de XP e ingresos de los negocios. Los de tablas pequeñas no se notan en el uso normal; estos sí se evitan en cada consulta diaria o de página.
- **Helper compartido** (`src/core/migrations/indices.js`): la creación de índices que omite los de BD antiguas. Lo usan las migraciones 040 y 041.
- **Liquidación horaria** medida con datos realistas (la mayoría de partidos ya finalizados, unos pocos abiertos y pasados): 4,28 ms sin índice, 0,84 ms con él.

## 2026-10-10 (base de datos: índices y ajustes)

- **Índices para las consultas que se repiten** (migración `040_indices_consultas`): el listado de partidos para apostar, «Mis jugadas», las apuestas pendientes del aviso cada cinco minutos, la voz de XP cada minuto, el inventario de cada persona, las quinielas, las combinadas, los retos, el aviso de cine y la TTCL. Medido sobre datos sintéticos de tamaño realista (300.000 apuestas, 150.000 personas con XP, 300.000 objetos de inventario):
  - listado de partidos: 2,75 ms → 0,13 ms
  - «Mis jugadas»: 11,5 ms → 0,15 ms
  - voz de XP: 4,1 ms → 0,04 ms
  - inventario de una persona: 11,2 ms → menos de 0,01 ms
  Si una BD antigua no tiene alguna columna de un índice, ese índice se omite y se avisa en el log: el bot arranca igual.
- **Conexión a la BD** (`src/core/db.js`): `synchronous = NORMAL` (recomendado con WAL: la BD no se corrompe; ante un corte de luz del sistema, pueden perderse las últimas transacciones). Cada escritura suelta (cada mensaje de XP) tardó unas nueve veces menos. Además, caché de 32 MB, tablas temporales en memoria y `PRAGMA optimize` al arrancar.
- Lo que **no** se ha tocado: no se borra ningún dato. Las tablas que crecen sin límite (partidas de Plex, historial, registro de admin, precios de TTCL) necesitan una decisión de retención, en su propia issue.

## 2026-10-09 (décima ronda: lo que quedaba)

- **Etiqueta de las décadas** ([#218](https://github.com/ale-dm/bot-discord/issues/218)): los trofeos de década dicen el año entero («Máquina del tiempo: los años 1980»; antes «los 80», que con los años 1920 se leía como 2020). Los que ya existían los cambia la migración `039_decadas_nombre` (solo los que creó el código; los de Gemini no se tocan). El id no cambia, así que nadie pierde su trofeo.
- **Avisos de lint de los tests**: quitadas tres declaraciones sin uso (`mercadosGolesHcap`, `sonidos`, `trofeosPais`). `npm run check` queda sin avisos.
- Documentación: la última migración es la `039`, y el registro de la sección anterior se queda como histórico (sus rutas antiguas son del momento en que se escribió).

## 2026-10-09 (novena ronda: funciones largas restantes y reglas fuera de juegos)

- **Ninguna función pasa de 120 líneas** (escaneo con parser). Partidas por partes:
  - `/juegos` Adivinar: cada ronda y los retiros son funciones con nombre, y una tabla asigna cada botón a su ronda ([#209](https://github.com/ale-dm/bot-discord/issues/209)).
  - `/juegos` Tragaperras: animación, liquidación del giro y resultado ([#210](https://github.com/ale-dm/bot-discord/issues/210)).
  - Quinielas: botones como tabla ordenada de acciones; el formulario de apuesta, más corto.
  - Apuestas: el formulario de apuesta en comprobaciones y confirmación; la pestaña, en consulta a la API, paginación y listado.
- **Reglas fuera de `src/juegos`** ([#166](https://github.com/ale-dm/bot-discord/issues/166)):
  - `src/systems/apuestas/quinielas.js`: crear la jornada, el cierre previo al primer partido, los partidos de cada jornada, cobrar la apuesta.
  - `src/systems/apuestas/apostar.js`: cuota de cada elección, cobro (todo o nada), si ya apostó, listado de partidos abiertos.
  - `src/systems/blackjackCobros.js`: pagar una mano y cobrar doblar o separar.
  Los módulos de `src/juegos` se quedan con los botones, los formularios y lo que se muestra.
- **DT-16 resuelta** ([#166](https://github.com/ale-dm/bot-discord/issues/166)): las reglas de quinielas, apuestas y blackjack están en `src/systems/`. La fila sale del registro de deuda, que queda sin filas abiertas.
- Mensajes del Duende, panel admin y tienda: ver la octava ronda.

## 2026-10-09 (octava ronda: funciones largas del core, panel y tienda)

- **Mensajes del Duende** (`registrarMensajes`, [#215](https://github.com/ale-dm/bot-discord/issues/215)): decidir si contesta, la reacción de bajo esfuerzo, la descarga de imágenes, la interacción que espera el Duende y la respuesta, cada una en su función. Mismo orden de decisiones y de llamadas al azar.
- **Tareas programadas** (`programarTareas`, #215): agrupadas por tema, en el mismo orden de registro (importa para las tareas que se lanzan al arrancar).
- **Panel de administración** (`/paneladmin`, [#213](https://github.com/ale-dm/bot-discord/issues/213)): los seis manejadores de componentes comparten un helper (`manejador`). Mismos módulos, mismo orden y mismos textos.
- **Tienda** (`/tienda`, [#214](https://github.com/ale-dm/bot-discord/issues/214)): los botones son una tabla ordenada de acciones (el primero que encaja gana, como antes).

## 2026-10-09 (séptima ronda: cachés con tope)

- **Cachés de módulo con tope** (#216): `src/core/cacheLimitada.js`, un mapa con tope de entradas (y caducidad opcional).
  Se usa en las seis cachés que crecían sin límite: filtros de la tienda (5.000), contexto de transacciones del casino (5.000),
  búsquedas de recompensas del panel (200), escudos de apuestas (1.000), historial de precios cripto (50) y servidores ya sembrados
  de XP (500). Al pasarse se echa la entrada más antigua. Sin cambios de comportamiento con uso normal.

## 2026-10-09 (sexta ronda: avisos de la revisión)

- **Respuesta por voz del Duende** ([#217](https://github.com/ale-dm/bot-discord/issues/217)): la respuesta sonando tiene un tope
  de tiempo (`DUENDE_VOICE_PLAYBACK_MAX_MS`, 2 min por defecto). Si el audio se queda parado sin acabar ni fallar, se corta y
  la promesa se resuelve, así que `/escuchar` no se queda esperando. Una respuesta nueva en el mismo servidor corta la que
  todavía suena, porque la conexión solo tiene un reproductor suscrito.
- **Herramientas del Duende**: el nombre que pide el modelo solo se busca en las herramientas propias del mapa (no en el prototipo).
- **Trofeos de director**: la marca de anime se calcula como en las sagas (antes siempre era `false`).
- **Renombrado** `getEdgeAudioStream` → `getTtsAudioStream` (usa Gemini TTS, no Edge). Un log con el texto duplicado ("el audio el audio") corregido.
- Pendiente de decisión: la etiqueta de las décadas ([#218](https://github.com/ale-dm/bot-discord/issues/218)).

## 2026-10-09 (quinta ronda: funciones largas restantes)

- **DT-27 resuelta** ([#193](https://github.com/ale-dm/bot-discord/issues/193)): las cuatro funciones que quedaban por encima de
  100 líneas se parten en pasos con nombre, y ninguna pasa ya de 120.
  - `tryVoiceReply` (voz del Duende, 174 → varias funciones): el guild, el canal, la decisión de hablar, los permisos,
    el audio TTS, la conexión (reutilizando la viva), y la reproducción con la salida por inactividad.
  - `generarConGemini`: la configuración, el primer turno con imágenes, la ejecución de herramientas y el aviso de alucinación. El bucle se queda igual.
  - `candidatos` de trofeos: una función por tipo (series, colecciones, géneros, países, décadas). El orden de salida no cambia.
  - `buildEconomia` (panel de economía): el embed y las filas de botones van aparte. El orden de las lecturas no cambia.
- Verificado: ninguna cadena de texto cambia en estos ficheros (comparación de literales con la versión anterior).
  Pendiente de probar en Discord: la respuesta por voz del Duende y la pestaña 💰 Economía.

## 2026-10-09 (cuarta ronda: voz en directo y Duende)

- **`hablar` del Duende** (el chat, la voz y el panel 💬) partida en pasos con nombre: configuración, personalidad y tono,
  perfiles, equivalencias de usuarios, historial, instrucciones del turno, prompt, GIF, envío del texto y de la voz. Baja de
  unas 310 líneas a 109. El orden de las llamadas al azar (intervención y GIF) no cambia.
- **DT-22 resuelta** ([#172](https://github.com/ale-dm/bot-discord/issues/172)): `liquidarApuestas`, `empezarConversacion` y
  `hablar` están todas por debajo de 120 líneas. La fila sale del registro de deuda.
- **`empezarConversacion` del Duende en directo** (DT-22, [#172](https://github.com/ale-dm/bot-discord/issues/172)) partida
  en pasos con nombre: comprobar el inicio, crear la sesión, conectar al canal, la salida de audio (ffmpeg y reproductor),
  la sesión de Gemini Live, el saludo, la captura de audio por persona (ahora una sola función para la tertulia y para
  el modo normal) y los límites de inactividad y duración. El comportamiento no cambia; la voz hay que probarla en Discord.
- Verificado: ninguna cadena de texto cambia (se comparan los literales con la versión anterior; solo desaparecen dos
  copias idénticas de los manejadores de la captura, que ahora están en una sola función).

## 2026-10-09 (exports sin uso)

- **130 exports que nadie usa fuera de su fichero** se quitan de los `module.exports` (DT-25, [#191](https://github.com/ale-dm/bot-discord/issues/191)).
  Las funciones y constantes siguen en su fichero si se usan dentro. No se tocan los que usan los tests, ni los
  métodos del router (`componentHandlers`), ni los que se nombran por texto.
- **Cinco definiciones sin uso** quitadas: `getLogLevel` (logger), `RANGE_OPTIONS` (mercado), `borrarPerfil` (perfiles),
  `enDeuda` (préstamos) y `FINALES` (retos).

## 2026-10-09 (tercera ronda: funciones largas y caché de GIF)

- **Cadenas de `if` convertidas en tablas de acciones** en el banco (`handleBankButton`), la configuración de niveles
  (`boton`) y las recompensas (`modal`). Cada acción es una función con nombre, y la tabla se recorre en orden: el primer
  predicado que encaja gana, igual que la cadena original.
- **Diagnóstico de Plex** (`comprobar`): cada supuesto es una función con nombre que recibe un contexto compartido.
- **Caché de GIF del Duende** (`giphy.js`): se borran las entradas caducadas al guardar y la caché tiene un tope de 500.
  Antes crecía con cada búsqueda nueva.
- Verificado: ninguna cadena de texto cambia en `src/` (se comparan los literales con la versión anterior).

## 2026-10-09 (caché de ajustes del servidor)

- **Ajustes en memoria** (DT-23, [#189](https://github.com/ale-dm/bot-discord/issues/189)): `getSettings` lee la tabla
  una vez por servidor y sirve la copia de memoria. Cada escritura (`setSetting`, `setManySettings`) la invalida. Un
  mensaje ya no consulta los ajustes varias veces. Tests en `tests/ajustesCache.test.js`.

## 2026-10-09 (segunda ronda: consultas y duplicados)

- **Consultas fuera de los bucles** (DT-24, [#190](https://github.com/ale-dm/bot-discord/issues/190)): en `plexFichas`
  (revisar la biblioteca) y `patrimonio` (ciclo semanal) la consulta preparada se hace una vez, no por fila o por persona.
- **Duplicados** (DT-26, [#192](https://github.com/ale-dm/bot-discord/issues/192)): el bloque repetido de la quiniela
  pasa a `refrescarEditor`; `registerCommands` usa el recorrido de carpetas de `cargarModulos`.
- Los issues de la segunda ronda, pendientes: caché de ajustes (DT-23), exports sin uso (DT-25) y funciones de más de
  100 líneas (DT-27).

## 2026-10-09 (auditoría: funciones largas, parcial)

- **`liquidarApuestas`** (262 líneas) se parte en `liquidarPartidosSueltos` (96) y `liquidarQuinielas` (113). La función
  principal solo prepara el resumen, las fechas y los scores, y llama a las dos. Mismo comportamiento: la liquidación
  de partidos, retos y quinielas se prueba con los tests de liquidación (34 en verde).
- **`duende.hablar`**: la llamada a Gemini (con su reintento de prompt seguro) pasa a `pedirRespuestaGemini`.
- DT-22 queda abierto: falta `liveVoz.empezarConversacion` (376 líneas), que hay que probar con voz en Discord, y seguir
  partiendo `hablar`. ([#172](https://github.com/ale-dm/bot-discord/issues/172))

## 2026-10-09 (auditoría: paneles de admin de Plex y ajustes en partes)

- **`adminPanel/plex.js` y `adminPanel/settings.js` se parten por sección** (`adminPanel/plex/` y `adminPanel/settings/`):
  vistas, botones, modales y selects. Los dos ficheros originales quedan como fachada con la misma API.
- **Los manejadores eran cadenas de `if` por botón** (34 en Plex, 36 en ajustes, de hasta 300 líneas). Ahora cada botón o
  modal es una función con nombre, y un `Map` lo asigna a su id. Ningún manejador pasa de 10 líneas, y ninguna función
  de acción pasa de 80. El `🔗 Vincular` de Plex (un `startsWith`) es una función propia. El comportamiento no cambia.
  (DT-20, [#170](https://github.com/ale-dm/bot-discord/issues/170))
- Excepción: `buildConfigHome` (la pantalla principal de ajustes) mide 91 líneas. Es una vista, no un manejador.
- Tests: `npm run check` en verde.

## 2026-10-09 (auditoría: src/index.js más corto)

- **`src/index.js` pasa de 642 a 284 líneas**. Sale cada cosa a su sitio:
  - `core/mensajes.js`: el manejo de mensajes de texto (XP, cuándo responde el Duende) y sus filtros (duplicados y
    mensajes de bajo esfuerzo).
  - `core/tareas.js`: los cron y las tareas de arranque (`programarTareas`), con la actualización de la actividad.
  - `core/cargarModulos.js`: la búsqueda de ficheros `.js` para cargar comandos y componentes.
  El comportamiento no cambia. (DT-21, [#171](https://github.com/ale-dm/bot-discord/issues/171))
- Tests: `tests/modulosCore.test.js` carga los módulos nuevos y comprueba los filtros de mensajes. El test de Plex que
  leía `index.js` ahora lee `core/tareas.js`.

## 2026-10-09 (auditoría: herramientas del Duende en partes)

- **`services/duende/herramientas.js` (943 líneas) se parte en `services/duende/herramientas/`** por dominio: `base`
  (ayudas y `proponer`), `plex` (16 herramientas), `seerr`, `core` (recuerdos, perfil, casino…) y `economia`. Cada
  parte tiene sus declaraciones y sus ejecutores. El fichero original queda como fachada con la misma API, y
  `DUENDE_TOOL_EXECUTORS` sigue siendo un solo objeto. (DT-18, [#168](https://github.com/ale-dm/bot-discord/issues/168))
- Tests: `npm run check` en verde (1.004 tests) y ESLint sin avisos.

## 2026-10-09 (auditoría: trofeos de Plex en partes)

- **`systems/plexTrofeos.js` (1.113 líneas) se parte en `systems/plexTrofeos/`** por responsabilidad: `base` (constantes y
  utilidades), `candidatos` (qué trofeos tiene cada persona), `condiciones` (las de admin), `nombres` (creación y nombres
  de Gemini), `sociales` (eventos de estreno y sociales) y `gestion` (rarezas, ocultar, panel). Ninguna pasa de 350 líneas.
  El fichero original queda como fachada con la misma API. (DT-17, [#167](https://github.com/ale-dm/bot-discord/issues/167))
- Tests: los 164 de trofeos y el `npm run check` completo, en verde.

## 2026-10-09 (auditoría: 🏅 Liga sin wrapper)

- **`juegos/apuestas/liga.js` desaparece**: el botón 🏅 Liga lo atiende `juegos/apuestas/apuestas.js` (mismo id, mismo
  resultado). DT-16 queda parcial: falta sacar las reglas de quiniela, apuestas y blackjack a `systems/`
  ([#166](https://github.com/ale-dm/bot-discord/issues/166)).

## 2026-10-09 (auditoría: helpers compartidos)

- **Un solo sitio para los helpers repetidos** (DT-14, [#164](https://github.com/ale-dm/bot-discord/issues/164)):
  - `core/formato.js` (`fmtNumero`): sustituye 15 copias de `fmt`. Un importe vacío o no numérico sale como `0` (antes,
    en algunos mensajes, `NaN`).
  - `core/respuestas.js` (`efimero`): sustituye 6 copias. Acepta un texto o un payload.
  - `core/permisos.js` (`esAdmin`, `tienePermiso`): sustituye las 8 comprobaciones de admin. Un solo criterio: el permiso
    del miembro en la interacción.
  - `/plex` sigue cancelando sesiones con `ManageGuild` (no `Administrator`), pero ahora está escrito así a propósito.
- Tests: `npm run check` en verde (1004 tests), y ESLint sin avisos.

## 2026-10-09 (auditoría: catálogo de logros aparte)

- **`systems/logros/catalogo.js`**: el catálogo de logros (511 líneas de datos) sale de `achievementsSystem.js`, que pasa
  de 881 a 372 líneas. Mismos logros, mismos ids y recompensas. (DT-19, [#169](https://github.com/ale-dm/bot-discord/issues/169))
- Se descarta DT-15 (ruleta y ppt): no están muertos. Ver [#165](https://github.com/ale-dm/bot-discord/issues/165).
- Tests: `npm run check` en verde (1004 tests).

## 2026-10-08 (✉️ `/mensaje`)

- **`/mensaje usuario`**: un admin elige a quién y escribe el texto en un formulario; el bot lo manda por DM tal cual,
  sin cabecera. Cada envío queda en la auditoría (sin el texto). Solo admins.
- Tests: `tests/mensaje.test.js`; `tests/parte8Admin.test.js` cuenta 19 comandos.

## 2026-10-08 (arreglos de los logs: 🍿 Para ti, sincronización de Plex y avisos)

- **`/plex` → 🎯 Para ti** fallaba con «must be url encoded» cuando un título tenía `:`, `&`, `#` o `/` (p. ej. «Star
  Wars: Episode IV»). La búsqueda de Seerr ya quita esos caracteres antes de enviarla.
- **Sincronización de fichas de Plex**: un 400 de Tautulli (el elemento no existe, p. ej. una película borrada de Plex)
  se toma como «no tiene esa ficha», no como caída. Antes, unas pocas fichas así cortaban la sincronización en cada
  pasada y nunca avanzaba. Los 401 y 500 siguen contando como fallo.
- **Aviso de Discord.js**: se quitó la opción `fetchReply` (obsoleta) de `/sonidos`, `/ping` y `/plex`.
- Tests: `tests/seerrBusqueda.test.js` y un caso en `tests/plexTautulliHttp.test.js`.

## 2026-10-08 (🔊 sonidos: se reproducen enteros y sin dejar nada colgado)

- **Los sonidos suenan enteros**: antes se cortaban a los 30 s. Ahora acaban solos, con un tope de 4 minutos por si el
  reproductor se atasca.
- **Limpieza al acabar**: se quita la suscripción y se para el reproductor, también en la presencia de `/conectar`.
  Si Discord cierra la conexión a mitad, no se espera al tope.
- **`/conectar`** no se sale ni sustituye la presencia mientras suena un sonido; lo reintenta unos segundos después.
- **`/sonidos`** confirma «Sonando…» cuando el sonido empieza, en vez de cuando acaba.
- Tests: `tests/sonidos.test.js` y `tests/presencia.test.js` (sonido largo, tope, limpieza, aviso al empezar, cierre a mitad).

## 2026-10-08 (cabos sueltos: ayuda, logros, combinadas y premios de liga)

- **`/ayuda`** tiene sección 🍿 Plex y nombra `/sonidos`, `/conectar` y `/pase`; `/pase` tiene su botón en 📈 Niveles.
- **Pase de batalla**: cada logro completado da 20 XP de pase (tope 120 al día). Los que salen al importar el historial
  de Plex no dan XP.
- **Mis jugadas y Stats** muestran las 🧩 combinadas: las que están en juego, las resueltas y sus cifras.
- **`/paneladmin` → ⚽ Apuestas → 🏆 Premios de liga**: los tres premios de la liga de pronósticos se editan con un
  formulario, sin tocar los ajustes a mano.
- Tests: `tests/cabosSueltos.test.js`.

## 2026-10-08 (🔌 `/conectar`, y los sonidos se suben desde /paneladmin)

- **`/conectar`**: el bot entra al canal de voz que elijas y se queda 30 minutos. `/sonidos` suena ahí sin entrar y salir
  cada vez. Sin canal, si ya está conectado se sale. No corta una conversación con el Duende en marcha.
- **`/sonidos`** ya solo reproduce: subir y borrar sonidos pasa a **`/paneladmin` → 🔊 Sonidos** (formulario con archivo,
  y un menú para borrar).
- Tests: `tests/presencia.test.js`, `tests/adminSonidos.test.js`; `tests/sonidos.test.js` actualizado.

## 2026-10-08 (🍿 `/plex` y 🔊 `/sonidos`; el Wrapped, por DM y privado)

- **`/plex`**: todo lo de Plex en un panel con botones, como `/tienda` y `/duende`: 🎬 Sesión de cine (formulario),
  🎯 Para ti, 🎞️ Wrapped (tu resumen, solo tú) y 🏅 Mi Plex. Sustituye a `/cine` y `/recomendar`, que se quitan.
- **Plex Wrapped (#23)**: ya no se publica en un canal. El día 1, cada persona recibe por DM solo su resumen del mes.
  Migración 038 (`plex_wrapped_enviados`), para no repetir un mes.
- **`/sonidos`**: panel público con un botón por sonido. Al pulsar, el bot entra a tu canal de voz, toca el sonido y se
  sale. Un sonido a la vez por servidor; no interrumpe una conversación del Duende. Los admins suben (`archivo` y
  `nombre`) o borran (`borrar`) sonidos. Migración 037 (`sonidos`).
- Tests: `tests/sonidos.test.js`, `tests/plexComando.test.js` y `tests/plexWrapped.test.js` (reescrito para los DM).

## 2026-10-08 (🛡️ Pase de batalla con `/pase` (#36))

- Temporadas de 15 días, 20 niveles. Cada mensaje, minuto en voz, partida de casino, operación de cripto, apuesta
  resuelta y compra en la tienda da XP de pase, con topes diarios. Cada día hay 3 misiones (70 XP al completarlas).
- Las recompensas son monedas (80 🪙 en el nivel 1 hasta 2.500 🪙 en el 20, y 2.000 🪙 de bonus final). Se cobran con 🎁 Reclamar.
- **No se conceden roles de Discord** (moderación, emojis...) como en el diseño: se dejó fuera a propósito y se dice en
  el documento de diseño.
- Pendiente: los logros no dan XP de pase; el "bonus de XP normal" del diseño no se aplica.
- Migración 036. Tests: `tests/pasePase.test.js`.

## 2026-10-08 (🔴 Apuestas en directo (#12))

- Con `ODDS_DIRECTO=1`, un partido admite apuestas durante sus 2 primeras horas, con las cuotas que se refrescan cada
  10 minutos mientras se juega. Sin la variable, nada cambia.
- Las apuestas simples y las combinadas usan la misma regla (`systems/apuestas/directo.js`). Retos y quinielas siguen
  cerrándose al empezar.
- Cada refresco gasta 3 créditos por competición con partido en juego: por eso va apagado por defecto.
- Tests: `tests/apuestasDirecto.test.js`.

## 2026-10-08 (🎙️ Tertulia en `/conversación`: escucha a todo el canal a la vez (#16))

- Opción nueva `tertulia: sí` en `/conversación`: el Duende escucha a todo el canal a la vez, sin turnos. Las voces se
  mezclan en un solo flujo de 16 kHz (`services/duende/mezclador.js`) y se mandan a Gemini Live cada 20 ms.
- Por defecto no cambia nada. No se combina con `con`.
- **Sin probar con voz real**: el mezclador tiene tests, pero el comportamiento de Gemini Live con voces solapadas hay
  que comprobarlo en Discord.

## 2026-10-08 (🧠 Recuerdos automáticos del Duende (#15))

- El Duende mira la conversación cada 10 mensajes con texto de verdad y propone lo que merezca recordarse de cada persona.
- La propuesta llega por DM a los admins, con ✅ Guardar / ❌ Descartar. Nada se guarda sin aprobación.
- Migración 035: `duende_recuerdos_propuestos`. Tests: `tests/recuerdosAuto.test.js`.

## 2026-10-08 (🌍 Trofeos por país de Plex (#19))

- Nuevo tipo de trofeo: **🌍 País**, con 5 y 10 películas de un mismo país de producción ("Viajero de Japón").
- Los países salen de TMDB, a partir del id que Tautulli da en los guids de cada película. Hace falta `TMDB_API_KEY`
  (opcional). Sin ella no hay trofeos por país, y el resto no cambia.
- Cada sincronización pide los países de hasta 60 películas nuevas; si TMDB falla, lo que falta se pide en la siguiente.
- Migración 034: `plex_fichas.tmdb` y `plex_fichas.paises`. Tests: `tests/trofeosPais.test.js`.

## 2026-10-08 (🎯 Recomendaciones personales de Plex: `/recomendar` (#22))

- `/recomendar` (efímero): propone qué ver según lo que has visto en Plex en los últimos 6 meses. Se parte de tus 3
  títulos más vistos, se piden a Seerr sus recomendaciones y salen primero las que recomiendan más. Se descarta lo ya
  visto y lo que ya está en Plex.
- 📥 pide la sugerencia en Seerr a tu nombre (tu perfil de Seerr vinculado a tu Discord).
- Seerr: nueva llamada `recomendaciones` (`/{movie|tv}/{id}/recommendations`). Tests: `tests/recomendaciones.test.js`.

## 2026-10-08 (🎞️ Plex Wrapped mensual (#23))

El día 1 de cada mes, desde las 10:00 (Madrid), el canal del ranking de Plex recibe el resumen del mes anterior: horas
por persona con su gráfica, las series más vistas y quién es el más viciado. Una vez por mes y servidor.
Tests: `tests/plexWrapped.test.js`.

## 2026-10-08 (🎬 Sesión de cine: `/cine` con botones para apuntarse (#24))

- `/cine peli hora`: convoca una sesión de cine a una hora de Madrid. Quien convoca se apunta solo; los demás, con 🙋
  Me apunto. Se sale con 🚪 Me salgo, y se cancela con 🛑 (quien convoca o un admin).
- 10 minutos antes se avisa en el canal, con menciones a quien se apuntó. Una vez por sesión.
- Migración 033: `cine_sesiones` y `cine_asistentes`. Tests: `tests/sesionCine.test.js`.

## 2026-10-08 (🧩 Combinadas: un boleto con varios partidos (#1))

- Un boleto de **2 a 5 partidos** (un partido por pata), con la cuota total como producto de las patas. Gana si
  aciertan todas; una pata que falla lo pierde al liquidarse su partido; un partido caducado devuelve el boleto entero.
- Se arma en privado: ⚽ Apuestas → 🧩 Combinada, y en cada partido el menú 🧩 Sumar a mi combinada. Antes de pagar se
  comprueba que los partidos sigan abiertos y las cuotas no hayan cambiado.
- Elecciones: 1X2, goles (2,5) y hándicap (±1,5). No el marcador exacto.
- La liquidación de cada partido paga o pierde las combinadas que tenían una pata en él, en la misma pasada que las
  apuestas simples. El tope diario cuenta lo apostado.
- Migración 032: `combinadas`, `combinada_patas` y `combinada_borrador`.
- Tests: `tests/combinadas.test.js`, `tests/combinadasLiquidacion.test.js` (liquidación de punta a punta con la API
  simulada) y `tests/combinadaPanel.test.js`.

## 2026-10-08 (⚽ Apuestas de más/menos goles y de hándicap (#9, #10))

- **Más/menos 2,5 goles**: botones ⬆️ y ⬇️ debajo del 1/X/2, con la cuota que da la API.
- **Hándicap ±1,5**: 🏠 local −1,5 y ✈️ visitante +1,5 (gana por 2 o más, o pierde por 1 o menos).
- Cada apuesta guarda su línea, así que la liquidación no cambia si la API la mueve después.
- **🧾 Mis jugadas**: lo máximo que se puede cobrar de un partido se calcula mirando todos los marcadores posibles, para
  que cuenten a la vez el 1X2, el marcador exacto, los goles y el hándicap.
- **Coste**: las cuotas piden ahora tres mercados (h2h, totals y spreads), 3 créditos por actualización de cada
  competición. `ODDS_MERCADOS=h2h` lo deja como antes.
- Migración 031: columnas de cuota y línea en `apuestas_partidos`, y `linea` en `apuestas_usuario`.
- Tests: `tests/mercadosGolesHcap.test.js`.

## 2026-10-08 (⚽ Más competiciones de apuestas: Mundial, Eurocopa, Copa del Rey y Europa League (#11))

Las apuestas y las quinielas admiten cuatro competiciones más, además de LaLiga, Premier y Champions:

- 🌍 Mundial (`soccer_fifa_world_cup`), 🇪🇺 Eurocopa, 👑 Copa del Rey y 🟠 Europa League.
- En ⚽ Apuestas, los botones de competición pasan a varias filas (cada fila admite 5). Lo mismo en el crear quiniela de
  `/paneladmin`.
- Las claves de la Eurocopa, la Copa del Rey y la Europa League no están verificadas contra la API. Con
  `ODDS_API_KEY=... node scripts/competicionesOdds.js` se ven las claves de fútbol que tiene la API y cuáles faltan.
- Coste: cada competición se consulta solo cuando alguien la abre (cuotas, 1 crédito, con caché de 30 min) o cuando hay
  apuestas pendientes en ella (resultados).

## 2026-10-08 (🏅 Liga de pronósticos por temporada (F-AP-12, #8))

Cada acierto de una quiniela cerrada suma 1 punto. La temporada va de julio a junio (hora de Madrid).

- **⚽ Apuestas → 🏅 Liga**: la clasificación de la temporada actual con puntos y quinielas jugadas, tu posición y los
  campeones de las temporadas anteriores.
- **Premio de temporada**: el 1 de julio, desde las 10:00, se publica la clasificación final en el canal de la
  clasificación y se paga al efectivo a los tres primeros (5.000 / 2.500 / 1.000 🪙 por defecto, en los ajustes
  `liga.premio_1..3`). Una vez por temporada y servidor; sin canal no se paga nada.
- Los puntos salen de `quiniela_apuestas.aciertos`, así que no hay tabla de puntos nueva. La migración 030 solo añade
  `liga_temporadas`, con los campeones liquidados de cada servidor.
- Tests: `tests/ligaPronosticos.test.js` (temporada y límites, clasificación con desempate, liquidación una vez por
  temporada, el panel y el botón).

## 2026-10-08 (📈 `/cripto` con pestañas y vista previa antes de operar (F-EC-12e, #121))

`/cripto` ya no tiene botones sueltos: es un panel con cinco pestañas (📈 Mercado, 🛒 Comprar, 💸 Vender, 💼 Cartera y
🧾 Historial), y la fila de pestañas sale siempre debajo.

- **📈 Mercado**: precio, gráfica con rango (24 h, 7 días, 30 días, todo), pool, último evento y quién tiene más TTCL.
- **🛒 Comprar**: importes fijos o cantidad escrita con ✏️ Otra cantidad. Antes de pagar, una vista previa: lo que
  pagas con comisión, lo que recibes, el precio medio y cómo se mueve el precio. Sin efectivo, no se puede confirmar y
  se ofrece 💵 Sacar del banco.
- **💸 Vender**: 25, 50 o 100 % de tu TTCL, también con vista previa (lo que recibes, la comisión y el precio). Sin impuestos.
- **💼 Cartera**: cantidad, valor, coste medio, ganancia sin vender y donut.
- **🧾 Historial**: compras y ventas, con páginas.

Se quitan los botones de precios, gráfico, top de inversores e información, que pasan a la pestaña 📈 Mercado. Ya no
hay botones de criptos retiradas.

- `src/paneles/cripto/` se reparte por pestañas (`mercado`, `operar`, `cartera`, `historial`); `resumen` y `consultas`
  se quitan.
- Las compras y ventas se confirman desde el panel (`cripto_comprar_ok_*`, `cripto_vender_ok_*`); la cantidad escrita
  llega por modal.
- `/perfil` → Rankings → 💎 TTCL ya no depende del panel antiguo.
- Tests: `tests/panelesCripto.test.js` reescrito (pestañas, vista previa sin mover dinero, límites, sacar del banco,
  modal, cartera, historial y el repintado).

## 2026-10-08 (🤖 `/duende` como un solo comando con panel de botones (F-DU-06, #113))

Igual que `/tienda`: `/duende` ya no tiene subcomandos. Abre un panel (solo lo ve quien lo abre) con:

- **💬 Hablar**: formulario con el texto. La respuesta sale en el canal como siempre.
- **🧠 Recuerdos**: lo que el Duende recuerda de ti, con ✏️ Anotar algo y 🧹 Olvidar notas. Los admins eligen a otra
  persona con un selector. Quien no es admin solo gestiona lo suyo, como antes.
- **🎭 Personalidad**: la del canal. Los admins la eligen con un menú, y pueden **añadir** y **quitar** personalidades
  con formularios.

Se quitan `talk`, `set`, `list`, `add`, `remove`, `recuerda`, `olvida` y `personas`, sin alias. El chat de texto
y `/escuchar` siguen funcionando igual: llaman a `hablar` directamente.

- Tests nuevos en `tests/duendePanel.test.js`: el panel, recuerdos (anotar, olvidar y los permisos de cada caso),
  personalidades (ver, elegir la del canal, añadir y quitar, solo admins) y el formulario de Hablar. Los tests que
  usaban `olvida`, `recuerda` y `personas` se han movido a ese fichero.

## 2026-10-08 (🛒 `/tienda` como un solo comando con panel de botones (F-EC-11, #110))

Antes `/tienda` tenía tres subcomandos (`ver`, `inventario`, `historial`), cada uno con sus opciones de filtro. Ahora
`/tienda` no tiene subcomandos ni opciones: abre directamente el 🛒 Catálogo, con las pestañas de siempre.

- Los filtros pasan a ser botones dentro del panel: un menú de **categoría**, un menú de **rareza** y un botón **🔍 Buscar**
  por nombre o tipo (formulario). Se aplican al catálogo y al inventario, y se recuerdan para cada persona.
- Se quitan `ver`, `inventario` e `historial` sin alias. La opción `solo_disponibles` desaparece: el catálogo ya
  muestra los objetos agotados con el botón desactivado.
- Ayuda: el botón de la pestaña 💰 Economía abre `/tienda`.
- Tests nuevos en `tests/tiendaPanel.test.js`: `/tienda` sin opciones, filtrar por categoría y por búsqueda, quitar
  los filtros, filtros por persona y búsqueda en el inventario. Los tests antiguos de los subcomandos se adaptan.

## 2026-10-08 (📰 Eventos diarios de TTCL (F-EC-12d, #120))

Cada día hay un evento de mercado: el precio de TTCL sube o baja un **5 %**, a una hora aleatoria. Da algo que seguir
sin que un solo jugador mueva el precio a su antojo.

- El minuto (hora de Madrid) y la dirección se eligen al empezar el día y se guardan (`cripto_eventos`).
- Al llegar la hora, el evento mueve la reserva de TTCL del pool: para subir un 5 %, el TTCL del pool se divide entre 1,05;
  para bajar, entre 0,95. El precio cambia exactamente ese porcentaje, y queda registrado en el historial del gráfico.
- Se avisa por DM a quien tenga TTCL en cartera (una vez por evento). Quien no tiene TTCL no recibe nada, y un aviso que
  falla no para a los demás.
- Migración 029 (`cripto_eventos`). Cron cada 5 min (`systems/cripto/eventos.revisarYAvisar`).
- Tests nuevos en `tests/eventosTtcl.test.js`: la hora de Madrid, que no se aplica antes de su hora, la subida y la bajada
  exactas, un evento por día, y el aviso solo a quien tiene TTCL.

## 2026-10-08 (💸 Las ventas de cripto no pagan impuesto de ingresos (F-EC-12c, #119))

Vender TTCL dejaba de ser una operación de intercambio y pasaba a ser un ingreso más, con el 5 % por defecto. Ahora la
venta es íntegra: lo que devuelve el pool (menos su comisión) entra en el efectivo sin línea de impuesto.

- `dinero.pagarSinImpuesto`: como `pagarConImpuesto`, pero sin impuesto. Sigue cobrando la deuda con el Duende: si no,
  se podría vender cripto para no devolver un préstamo.
- Las compras no cambian. Las liquidaciones de la migración 028 tampoco pagaban impuesto.
- Tests nuevos en `tests/criptoSinImpuesto.test.js`: venta con una regla general del 5 % sin línea de impuesto, y deuda
  con el Duende descontada de la venta.

## 2026-10-08 (📊 Gráficas de /cripto con ECharts + resvg, sin canvas (F-EC-12f, #122))

Las gráficas se dibujaban a mano con `canvas`, una librería nativa: el estilo era tosco y el texto dependía de las fuentes
del servidor. Ahora ECharts dibuja la gráfica en SVG y resvg la convierte en PNG.

- Línea de precio de TTCL (24 h, 7 días, 30 días, todo) y donut de la cartera, con el mismo tamaño y la misma información.
- Fuente Outfit (licencia OFL) incluida en `assets/fonts`, así el texto se ve igual en local y en Docker.
- Se quita la dependencia `canvas`. El Dockerfile ya no necesita cairo para las gráficas.
- En las gráficas la unidad es la palabra "monedas": el emoji 🪙 no tiene glifo en la fuente.
- Tests nuevos en `tests/graficosCripto.test.js`: PNG válido en la gráfica y el donut, y `null` sin cartera.

## 2026-10-08 (🧹 Se quitan BTC, ETH, SOL, BNB, XRP y DOGE; solo queda TTCL (F-EC-12b, #118))

Las criptos reales dependían de CoinGecko, no tenían oferta limitada y no aportaban nada al mercado del servidor. Ahora
`/cripto` opera solo con TTCL.

- Se quitan del mercado BTC, ETH, SOL, BNB, XRP y DOGE: ni se compran ni se venden, y ya no se consulta CoinGecko.
- **Migración 028**: lo que tenga cada persona de esas criptos se convierte en monedas al último precio que se operó
  (`cripto_historial`) y va al efectivo, **sin impuesto** (es una liquidación, no una venta). Queda una línea de tipo
  cripto en Movimientos. Si una cripto nunca tuvo precio operado, se liquida a 0 y se deja constancia en el log.
- Se quitan el historial, el gráfico y el donut de esas criptos; el donut de la cartera solo tiene TTCL.
- Tests nuevos en `tests/liquidarCriptos.test.js`: liquidación al último precio sin impuesto, y la cripto sin precio.

## 2026-10-08 (💧 TTCL como pool de liquidez (F-EC-12a, #117))

Primera parte del rediseño de las criptos (#116). El precio de TTCL dejaba de ser una función de la circulación, y eso
permitía ganar dinero con un ciclo compra→venta: la compra se cobraba al precio de antes de sumar las monedas propias,
y la venta al de después.

- **Pool de liquidez global** (`cripto_pool`): 1.000.000 monedas y 10.000 TTCL al arrancar, precio inicial 100. El
  precio es monedas / TTCL del pool, y cada operación se cobra contra el pool manteniendo el producto constante.
- **Comisión en el pool**: la compra y la venta cobran la comisión (1 % por defecto, configurable) y la comisión se queda
  en el pool. Comprar y vender de vuelta ya no sale gratis.
- **Migración 027**: el precio vuelve a 100. Las unidades que tiene cada persona se conservan. Se borra la tabla
  `cripto_ttcl` (la circulación ahora es lo que suma `cripto_carteras`).
- Se quitan los ajustes `ttcl_base_price` y `ttcl_volatility` de Config Global → Cripto; las reservas van fijas en el código.
- Pantallas y diagnóstico de TTCL actualizados: el pool (monedas y TTCL) sustituye a la curva de supply.
- Tests nuevos en `tests/ttclPool.test.js`: precio inicial, cálculo de una compra, que la comisión queda en el pool, que
  el ciclo comprar→vender de vuelta ya no da beneficio, y los límites.
- Pendiente de #116: quitar las criptos reales (#118), las ventas exentas de impuesto (#119), los eventos (#120), las
  gráficas (#122) y el panel (#121).

## 2026-10-08 (🏦 Patrimonio (F-EC-10, #81): interés e impuesto semanal sobre el banco)

El patrimonio se gestiona aparte del motor de impuestos de ingresos y compras (#77), porque no es una regla más sino
su propio ciclo.

- **Ciclo semanal por persona**: cada una tiene su propio ciclo (7 días por defecto). En cada ciclo paga primero el
  **interés** del banco (0,5 %) y después el **impuesto** (1 %) sobre lo que pasa del umbral (50.000).
- **La base del impuesto** es el banco más lo pagado por sus negocios (#80). El interés solo se calcula sobre el banco.
- Lo que no se pueda pagar del banco **no se cobra y no genera deuda**.
- **Destino**: el impuesto va al bote del servidor donde se usó la economía por última vez, o desaparece (sumidero).
  Como el dinero es global, el servidor se toma de la última actividad de la persona.
- Tipos nuevos en Movimientos: 🏦 Patrimonio (interés) e 🏛️ Impuesto (el cobro).
- **Configuración** en Panel admin → Config Global → 🏛️ Impuestos → 🏦 Patrimonio: umbral, porcentaje, interés, días
  entre cobros y destino. Se valida y queda auditada.
- Migración 026 (`patrimonio_usuario`). Cron cada hora (`systems/patrimonio.revisar`); la primera vez que aparece
  una persona solo se marca su fecha, sin cobrar.
- Tests nuevos en `tests/patrimonio.test.js`: orden interés → impuesto, negocios en la base, umbral, lo que no hay en
  el banco, bote o sumidero, ciclo semanal y validación de la configuración.

## 2026-10-08 (🏪 Negocios y blanqueo (F-EC-06d, #80): cierra la economía de robos y dinero negro (#37))

Última pieza de #37: los negocios convierten el dinero negro en dinero limpio, poco a poco.

- Cuatro negocios comprables con el **banco** (🧺 Lavandería, 📦 Oficina de correos, 🚗 Túnel de lavado, 🌮 Taco
  Ticklers), uno de cada tipo por persona. Venta por el 50 % del precio pagado, al banco.
- **Blanqueo**: el dinero negro depositado se limpia en 24 h, repartido a lo largo del día, con un tope diario
  conjunto (suma de la capacidad de los negocios) que se reinicia a las 00:00 (hora de Madrid). Al limpiarse, pasa al
  efectivo y paga impuesto como cualquier ingreso (tipo 🧼 Blanqueo).
- **Ingreso diario** de cada negocio en efectivo (100 / 250 / 500 / 800), una vez por día, también con impuesto
  (tipo 🏪 Negocios).
- Migración 025 (`negocios_usuario`, `blanqueo_lotes`, `blanqueo_dia`). Cron cada 5 min (`systems/negocios.revisar`).
- Panel en 💰 Economía → 🏪 Negocios: comprar o vender con un menú, y 🧼 Depositar dinero negro con un formulario.
- Tests nuevos en `tests/negocios.test.js`: compra y venta con el banco, tope diario y su reinicio a medianoche en
  Madrid, limpieza proporcional con impuesto (sin pagar dos veces), ingreso diario una vez al día, y el panel.

## 2026-10-08 (🧙 El Duende en la economía: retos, apuestas y préstamos desde el chat (F-DU-03, #14))

El Duende ya puede jugarse monedas contigo desde el chat: retarte a 🪨 piedra, papel o tijera, apostar contigo a un
partido y prestarte monedas. Decidido con Javier en la #14:

- **Él solo propone.** Herramientas nuevas (`retar_piedra_papel_tijera`, `apostar_partido_con_duende` y
  `ofrecer_prestamo`) que no mueven dinero: dejan una propuesta y, debajo de su respuesta, sale un mensaje con
  **✅ Acepto / ❌ No**. El dinero solo se mueve cuando la persona pulsa ✅, así que se mantiene lo de "nunca dar/quitar
  monedas directamente desde una respuesta de la IA". La propuesta solo la acepta a quien se la hizo, caduca a los 10
  minutos y va entera en el id de los botones (sin tabla). Solo en el chat de texto: por voz no hay dónde pulsar, así
  que ahí no se le ofrecen esas herramientas.
- **Su dinero, como la banca del casino**: el Duende no tiene saldo. En los retos es un participante más
  (`retos.DUENDE`) al que no se le cobra al entrar ni se le paga si gana: si pierde, su parte del premio se crea; si
  gana, lo apostado desaparece. Lo ganado paga el impuesto del servidor como cualquier reto. **Tope: 1.000 🪙.**
- **🪨 Piedra, papel o tijera**: al aceptar empieza ya en juego, con la jugada del Duende elegida al azar; se resuelve
  en cuanto eliges (si empatáis, él vuelve a elegir). La propuesta pasa a ser el mensaje del reto, con sus botones de
  siempre.
- **⚽ Apuesta a un partido** ("te apuesto 200 a que gana el Betis"): busca el partido entre los próximos de ⚽
  Apuestas por el nombre de los equipos (`retos.buscarPartido` y `eleccionPara`); vas con un resultado y el Duende con
  lo contrario. Se resuelve en la liquidación de cada hora, como cualquier reto a un partido, y sale en el canal de
  resultados con "🧙 el Duende" en vez de una mención.
- **🧙 Préstamos** (`systems/prestamos.js`, migración **024** `prestamos_duende`): de 10 a 1.000 🪙, uno a la vez, con un
  **10 %** de interés y **7 días** para devolverlo (antes, cuando quieras, con 🧙 Devolver en `/perfil` → 💰 Economía,
  que ahora lo enseña). Al vencer, el cron (cada 5 min) **lo cobra solo**: del efectivo y, si no llega, del banco, y
  avisa por DM. Lo que falte queda como **deuda**: se va cobrando de lo que ganes (lo que entra por
  `dinero.pagarConImpuesto`, ya sin su impuesto) y, mientras dure, ni otro préstamo ni apuestas con el Duende. Tipo
  nuevo **🧙 Préstamos** en Movimientos (y excluido de los impuestos: no es un ingreso).
- `consultar_saldo` le dice al Duende también si le debes algo.
- Tests nuevos en `tests/duendeEconomia.test.js` (los retos y su dinero, empates, límites y abandono, el partido con
  la liquidación y su anuncio, préstamos de aceptar a deuda, las herramientas desde el chat con Gemini simulado y los
  botones). El de la importación de Plex cuenta ahora 7 migraciones desde la 018.

## 2026-10-07 (🛡️ Objetos de protección contra robos (F-EC-06c, #79))

Tercera pieza del backlog de economía (#37), encima de `/robar` (#78): dos objetos nuevos en la tienda que protegen de
los robos con solo tenerlos en el inventario. Sin sistema nuevo: son objetos normales del catálogo (tipo coleccionable)
con un efecto que `/robar` mira en el inventario de la víctima antes de cada intento.

- 🔒 **Candado** (150 🪙, `antirrobo:30`): le quita 30 puntos a la probabilidad de éxito del ladrón (del 65 % al 35 %).
  Se gasta con ese intento, salga bien o mal (si no, uno solo protegería para siempre).
- 💣 **Trampa para ladrones** (100 🪙, `trampa:3`): si el robo falla, la multa se multiplica por 3 (con el mismo tope de
  siempre: no más de lo que tenga el ladrón). Se gasta solo cuando salta. En Movimientos del ladrón la multa lleva el
  nombre de la trampa.
- Con varios del mismo tipo se usa el más fuerte, y solo se gasta ese. A una víctima con menos del mínimo para robarle no
  se le gasta nada (no hay intento).
- El ladrón se entera en el mensaje de `/robar`; la víctima, como hasta ahora, no recibe aviso.
- La migración **023** los crea y los pone a la venta (solo si no hay ya objetos con esos efectos). Después se cambian
  como cualquier otro en `/paneladmin` → 🛒 Catálogo, que ahora acepta `antirrobo:N` (1-100) y `trampa:N` (2-10) como
  efecto, también al crear un coleccionable.
- Tests nuevos en `tests/objetosAntirrobo.test.js` (la migración, comprarlos en la tienda de verdad, el candado, la
  trampa, cuándo se gasta cada uno, el más fuerte, el mensaje de `/robar` y el catálogo). Dos tests de la tienda
  (`dinero.test.js` y `herramientasDuende.test.js`) empiezan ahora vaciando el catálogo, porque daban por hecho que
  estaba vacío.

## 2026-10-07 (🤖 Cambio automático de modelo de Gemini (F-AD-03, #39))

Al arrancar ya se probaba el modelo del Duende de cada servidor y, si fallaba, solo se avisaba a los admins: hasta que
alguien lo cambiara a mano, el Duende no respondía (modelo retirado) o se inventaba los datos (modelo que no usa las
herramientas). Ahora, en esos dos casos, **se cambia solo** por uno que funcione:

- Se prueban, en orden, el de `GEMINI_MODEL` (.env) y los de `GEMINI_FALLBACK_MODELS` (nuevo; por defecto
  `gemini-2.5-flash,gemini-2.5-pro`), sin repetir. El primero que existe y usa las herramientas pasa a ser el modelo
  del servidor (Config Global → 🤖 Duende), en todos los servidores que tenían el que fallaba.
- Queda en la auditoría (`settings.duende.modelo_automatico`, actor `bot`, con el modelo de antes, el nuevo y el
  motivo) y la alerta lo dice: "🤖 He cambiado el modelo de Gemini … usa ahora **…**".
- Un fallo **de paso** (cuota agotada, timeout, red) no cambia nada: el modelo no tiene la culpa y se avisa como antes.
  Para distinguirlo, `comprobarModelo` devuelve ahora `error: true` en esos casos.
- Si ninguno de respaldo funciona, se queda como estaba y el aviso lo dice.
- Código en `src/systems/duende/modeloGemini.js` (lo llama el arranque de `index.js`). Tests nuevos en
  `tests/modeloGeminiAutomatico.test.js` (404, sin herramientas, error de paso, ninguno de respaldo, sin modelo en el
  panel, cada modelo probado una sola vez y la auditoría).

## 2026-10-07 (📊 Resumen semanal para admins (F-AD-02, #38))

Cada lunes a las 09:00 (hora de Madrid) llega por DM a quien recibe las alertas (`systems/alertas`: los IDs del panel o,
si no hay, el dueño del servidor) un resumen de los últimos 7 días, con lo que ya estaba en los logs y en 🩺 Sistema:

- ❌ **Errores**: los de `logs/error-log*.txt` de la semana (también los rotados), agrupados como las alertas (el mismo
  error con otros números es uno), los 5 más repetidos.
- ⌨️ **Comandos más usados**: las líneas `[Comando] /…` de `logs/app-log*.txt` de la semana, solo los que terminaron
  bien (sin los denegados por ACL ni los que fallaron).
- 🤖 **Gemini**: los contadores de 🩺 Sistema, restando los del resumen anterior. Viven en memoria, así que si el bot
  se reinició durante la semana cuentan desde el arranque, y el resumen lo dice.
- ⚽ **Odds API**: los créditos que quedaban en la última respuesta.
- Los logs rotan por tamaño (5 ficheros de 5 MB): si ya se han borrado rotados y no queda nada anterior a la semana, el
  resumen avisa de que puede faltar el principio.
- Cron cada hora de los lunes y al arrancar, una vez por semana (`resumen_admin_semana` en la tabla `config`, sin
  migración nueva). Con las alertas desactivadas no se manda.
- `/paneladmin` → 🩺 Sistema → 🔔 Alertas → **📊 Resumen semanal**: vista previa, solo a quien lo pulsa (no cuenta como
  enviado).
- Código en `src/systems/resumenAdmin.js`. Tests nuevos en `tests/resumenAdmin.test.js` (con ficheros de log de verdad
  en una carpeta temporal: errores agrupados, comandos, logs rotados, Gemini desde el arranque y desde el anterior, el
  DM una vez por semana y la vista previa).

## 2026-10-07 (🎉 Eventos temporales: happy hour de XP y fin de semana del casino (F-EC-02, #34))

Dos eventos que suben solos, durante un rato, los multiplicadores que ya había. Vienen **desactivados**: se activan y
ajustan en `/paneladmin` → ⚙️ Config Global → 🎉 Eventos (pantalla nueva, con si están en marcha ahora).

- **⚡ Happy hour de XP**: cada día, de una hora a otra (hora de Madrid; 20:00–22:00 por defecto, y puede pasar la
  medianoche, p. ej. 22–2), la XP se multiplica (×2 por defecto, de 1 a 5). Va encima del multiplicador global de XP y
  antes del bonus de racha (`xp/progreso.addXp`), así que sirve para mensajes y voz. Mientras dura, `/perfil` → 👤
  Perfil lo dice debajo de la barra de XP.
- **🎰 Fin de semana del casino**: sábado y domingo (hora de Madrid) el premio neto de cada victoria de blackjack,
  tragaperras, ruleta y adivinar sube (al 150 % por defecto, de 100 a 300), encima del RTP de cada juego
  (`casinoTransactions.applyRtp`, el mismo sitio donde se aplica el RTP: el mensaje de la partida y lo cobrado
  coinciden). Nunca toca la probabilidad ni la apuesta devuelta en un empate. Mientras dura, la pantalla de 🎰 Casino
  lo dice arriba (`buildHome` recibe ahora el servidor).
- Ajustes nuevos por servidor `eventos.*` en `guildSettings`; la lógica, en `src/systems/eventos.js`. Tests nuevos en
  `tests/eventosTemporales.test.js` (horas y fines de semana en hora de Madrid, la XP que se gana con `addXp`, los
  premios con `applyRtp` junto al RTP, el aviso en el casino y el panel).

## 2026-10-07 (🕐 Tono del Duende según la hora o el canal (F-DU-02, #13))

El Duende puede cambiar de tono según la hora y el canal, **encima de la personalidad** que toque (no la sustituye:
cambiar la personalidad entera de un canal ya se hacía con `/duende set`). Viene desactivado; se configura en
`/paneladmin` → ⚙️ Config Global → 🤖 Duende → **🕐 Tono** (botón nuevo, en una segunda fila: la primera ya tenía cinco).

- 🌙 **Más borde de madrugada**: de una hora a otra (hora de Madrid; de 00:00 a 07:00 por defecto, y puede pasar la
  medianoche, p. ej. 23 a 5) recibe la instrucción de estar más borde, seco y gruñón, con la hora de ese momento.
- 👔 **Más formal en ciertos canales**: en los canales de la lista (IDs separados por comas; vale también pegar la
  mención `<#…>`), más formal y educado, sin tacos ni insultos, aunque mantenga la ironía.
- Se suman: un canal formal de madrugada recibe las dos. Se aplica a las respuestas del chat (`duende.js`, junto al
  resto de instrucciones); los mensajes espontáneos ya solo salen de 11:00 a 23:00.
- La pantalla de 🤖 Duende enseña cómo está (horas y canales). Ajustes nuevos `duende.madrugada_*` y
  `duende.canales_formales`; la lógica, en `src/systems/duende/tono.js`.
- Tests nuevos en `tests/tonoDuende.test.js` (horas en Madrid, canales formales, las dos a la vez, lo que llega de verdad
  a Gemini con `/duende` y el panel con su validación).

## 2026-10-07 (⭐ Partido destacado del día (F-AP-07, #5))

Cada día, desde las 10:00 (hora de Madrid), se publica en el canal de resultados de las apuestas el **partido grande de
la jornada**: el partido, la competición, la hora, las tres cuotas y los botones 🏠/🤝/🚩 para apostar sin pasar por
`/juegos` (los mismos de siempre: abren el formulario, y si el partido ya ha empezado no deja apostar).

- **Qué partido**: de los de hoy (Madrid) que aún no han empezado y tienen cuotas, el que más apuestas tiene ya; a
  igualdad, el más igualado (cuotas de local y visitante más parecidas, que suele ser un partido entre dos buenos
  equipos), y si no, el primero. El issue no decía cómo elegirlo; esto es lo más sencillo que no depende de una lista
  de equipos a mano.
- **Sin gastar créditos** de la Odds API (el issue lo pedía: "usa la caché"): sale de los partidos ya guardados en
  `apuestas_partidos`, que se rellenan cada vez que alguien mira las cuotas. Un día sin partidos guardados no se
  publica nada.
- Cron cada hora de 10 a 20 y al arrancar, una vez al día por servidor (`apuestas.destacado_dia`), como el ranking
  semanal de Plex: si el bot estaba caído a las 10, sale en cuanto vuelve.
- `/paneladmin` → ⚽ Apuestas: la línea ⭐ en 📢 Avisos y el botón para publicarlo o no (`apuestas.destacado`, activado
  por defecto; sin canal de resultados no se publica).
- **🎯 Marcador exacto (#7)**: el mensaje lleva también su botón, el mismo que en `/juegos` (abre su formulario).
- Código en `src/systems/apuestas/destacado.js`. Tests nuevos en `tests/partidoDestacado.test.js` (cuál se elige, el
  mensaje y su botón, una vez al día, la hora de Madrid, sin peticiones a ninguna API y el panel).

## 2026-10-07 (🎯 Apuesta al marcador exacto (F-AP-10, #7))

En `/juegos` → ⚽ Apuestas, el detalle de cada partido tiene un cuarto botón, **🎯 Marcador exacto (×8)**: un formulario
con los goles de cada equipo (0 a 20) y la cantidad. Si el partido acaba con ese marcador, se cobra **×8 lo apostado**.

- **Premio fijo, no bote**: el issue dejaba elegir entre un premio fijo (p. ej. ×8) o un bote repartido como la
  quiniela. Se ha hecho el fijo porque no depende de cuánta gente apueste (con un bote, quien acierta solo se lleva lo
  suyo) y encaja con la liquidación de cada hora. `PREMIO` en `src/systems/apuestas/marcador.js`.
- Se guarda como una apuesta a partido más (`apuestas_usuario`, elección `exacto_2-1` y cuota 8), sin tabla nueva:
  así la liquidación, 📋 Mis jugadas, 📊 Stats, el recordatorio por DM, los resultados en el canal y la herramienta de
  apuestas del Duende la tratan como cualquier otra. Solo cambia cómo se acierta (`marcador.acierta`) y cómo se
  enseña ("Marcador exacto 2-1").
- Se puede apostar a varios marcadores distintos del mismo partido, pero no dos veces al mismo (como con 1/X/2).
- El marcador se compara con los goles de cada equipo buscados por nombre, como el resultado: si la API los da en otro
  orden, se paga igual bien.
- **💼 Cartera (#3)**: el 🏆 posible premio de cada partido ya no es solo la apuesta de más premio. Un marcador exacto
  se cobra a la vez que el resultado que implica (el 2-1 y "gana el local"), así que cada marcador apostado es un
  escenario más y cuenta el mejor (`maximoDelPartido` en `src/systems/apuestas/misJugadas.js`, con su test en
  `tests/carteraApuestas.test.js`).
- Tests nuevos en `tests/marcadorExacto.test.js` (botón y formulario, goles válidos, marcador repetido, liquidación
  con la API simulada y Mis jugadas).

## 2026-10-07 (🚦 Límites por jugador en las apuestas (F-AP-09, #6))

Dos límites nuevos en `/paneladmin` → ⚽ Apuestas → 🚦 Límites (con su línea en el resumen del panel). Los dos vienen a 0
(sin límite), como el cupo diario del casino y de la tienda, así que nada cambia hasta que un admin los ponga.

- **Tope diario**: lo que cada uno puede apostar en un día (hora de Madrid), sumando partidos y quiniela. Sale del
  historial (lo apostado se apunta en negativo con tipo `apuestas`), así que no hace falta guardar la fecha de cada
  apuesta; lo cobrado o devuelto no resta.
- **Máximo por partido**: lo que cada uno puede tener apostado a un mismo partido, sumando sus apuestas a distintos
  resultados.
- El sistema de límites del casino (`checkAndConsumeLimit`) cuenta **partidas**, no monedas, así que no servía tal
  cual: se reutiliza la forma de configurarlo (ajustes por servidor `apuestas.tope_diario` y `apuestas.max_partido`,
  formulario del panel con "0 sin límite" y auditoría), y la cuenta va en `src/systems/apuestas/limites.js`.
- Se comprueba justo antes de cobrar, sin esperas por medio: dos formularios enviados a la vez no pueden pasarse del
  límite entre los dos. Si se pasa, no se cobra nada y el mensaje dice cuánto queda ("como mucho puedes apostar **30**
  🪙 más hasta mañana").
- Las apuestas son globales pero los límites son por servidor: vale el del servidor donde se envía el formulario.
- Tests nuevos en `tests/limitesApuestas.test.js` (los dos límites con los formularios de verdad de partidos y
  quiniela, el día en hora de Madrid y el panel). Al escribirlos salió que las etiquetas del formulario se pasaban
  de los 45 caracteres que admite Discord; se acortaron antes de llegar a producción.

## 2026-10-07 (↩️ Cancelar una apuesta (F-AP-05, #4))

En `/juegos` → 📋 Mis jugadas → ⏳ En juego hay un menú nuevo, **↩️ Cancelar una apuesta**, con tus apuestas a partidos
que aún no han empezado. Al elegir una sale cuánto se devuelve y la comisión, con ↩️ Sí, cancélala y ◀ No, volver.

- Se devuelve al 💵 efectivo lo apostado menos un **10 % de comisión** (redondeando hacia arriba, mínimo 1 🪙), que
  desaparece. `COMISION_PCT` en `src/systems/apuestas/cancelar.js`.
- Solo mientras el partido no haya empezado: se vuelve a comprobar al confirmar (un mensaje antiguo no sirve). La
  apuesta se borra y la devolución se hace en la misma transacción, así que un doble clic no la devuelve dos veces.
- La apuesta borrada no cuenta en 📊 Stats ni en los rankings; en 📜 Movimientos quedan la apuesta y la devolución
  ("Apuesta cancelada: … (comisión de N)", tipo Apuestas). Después se puede volver a apostar a ese partido.
- Solo la puede cancelar quien la hizo (los botones de Mis jugadas ya eran solo de quien los abrió).
- Tests nuevos en `tests/cancelarApuesta.test.js` (apostar con el formulario de verdad, cancelar desde el panel, el
  doble clic, un partido ya empezado y otra persona intentándolo).

## 2026-10-07 (💼 Cartera de apuestas en 📋 Mis jugadas (F-AP-04, #3))

`/juegos` → 📋 Mis jugadas → ⏳ En juego (lo que antes era `/misapuestas`) empieza con un resumen de tu cartera:

- 💰 **En juego**: todo lo apostado que aún no se ha resuelto (partidos y quinielas), con cuántos partidos y quinielas
  son. Antes solo se veía apuesta a apuesta, y la lista de partidos se corta en 10.
- 🏆 **Posible premio**: lo máximo que puedes cobrar de tus partidos pendientes. En un mismo partido solo puede acertar
  una de tus apuestas (p. ej. a local y a empate), así que de cada partido cuenta la de más premio. La quiniela no suma:
  su premio depende del bote y de cuántos acierten.
- 📅 **Beneficio del mes**: lo cobrado menos lo apostado en lo resuelto este mes, en hora de Madrid (los partidos por el
  día del partido; las quinielas, por el día en que se cerraron). Lo reembolsado por falta de resultado, y las quinielas
  devueltas, cuentan como recuperadas (ni ganan ni pierden).
- Sin tabla nueva: sale de `apuestas_usuario` y `quiniela_apuestas` (`misJugadas.cartera`). Tests nuevos en
  `tests/carteraApuestas.test.js` (lo máximo por partido, el cambio de mes en hora de Madrid, lo reembolsado y el
  panel con y sin apuestas).

## 2026-10-07 (🏆 Clasificación semanal con premios (F-EC-03, #35))

Cada lunes a las 10:00 (hora de Madrid) se publica en el canal de la clasificación y se paga el mismo premio (500 🪙 por
defecto) a 💰 el más rico, 💬 el más activo y ⚽ el mejor apostador de la semana, con mención solo a los premiados.

- **El más rico**: más efectivo + banco en ese momento (`dinero.masRicos`, el mismo de 🏆 Rankings → Riqueza).
- **El más activo**: más XP ganada en el servidor desde la clasificación anterior. No había forma de saber la XP de una
  semana, así que la migración **022** crea `clasificacion_xp`, con la XP de cada uno al publicar (se rellena ya al
  migrar, para que la primera semana cuente desde el despliegue).
- **El mejor apostador**: más beneficio en lo resuelto de lunes a domingo, con lo del ranking de apostadores (F-AP-03,
  `apuestas/ranking.beneficioEntre`); solo si ganó algo.
- El premio va al efectivo con `pagarConImpuesto` (tipo nuevo **🏆 Premios** en Movimientos), así que paga el impuesto de
  ingresos del servidor como cualquier otro ingreso. Primero se publica y después se paga: si el canal falla, no se paga
  nada y se reintenta a la hora siguiente.
- Cron cada hora de los lunes y al arrancar, una vez por semana y servidor (`clasificacion.ultima_semana`), como el
  ranking semanal de Plex.
- **Sin canal no se publica ni se paga nada** (viene sin canal: no empieza a crear dinero hasta que un admin lo decida).
  `/paneladmin` → ⚙️ Config Global → 🏆 Semanal: canal, premio y quién ganaría si fuera ahora.
- Código en `src/systems/clasificacionSemanal.js` y `src/adminPanel/clasificacion.js`. Tests nuevos en
  `tests/clasificacionSemanal.test.js` (quién gana, la semana en hora de Madrid, el mensaje, los premios con impuesto,
  una vez por semana, el canal que falla, la migración y el panel).

## 2026-10-07 (⚽ Ranking de apostadores (F-AP-03, #2))

`/perfil` → 🏆 Rankings tiene una opción más en el menú, **⚽ Apostadores**: los 10 que más han ganado apostando, con
su % de acierto y su mejor racha de partidos ganados seguidos. Todo sale de lo que ya se guardaba de cada apuesta (el
premio, 0 si se perdió); no hay tabla nueva.

- **Beneficio**: el mismo que el de 📊 Stats (`misJugadas.estadisticas`): partidos ya resueltos y quinielas cerradas o
  caducadas (una quiniela devuelta cuenta como recuperada). Lo que está en juego no cuenta.
- **Acierto y racha**: solo de las apuestas a partidos (una quiniela no se gana o se pierde entera). La racha va por
  la fecha del partido, no por el orden en que se apostó; las reembolsadas por falta de resultado no la cortan.
- Para salir hacen falta **5 apuestas resueltas** (como el mínimo de 5 partidas del ranking del casino). A igualdad
  de beneficio, va antes quien tiene más acierto.
- Código: `src/systems/apuestas/ranking.js` (`ranking`, `cifras`, `mejorRacha`) y `embedRankingApuestas` en
  `src/paneles/perfil.js`. Tests nuevos en `tests/rankingApostadores.test.js`.

## 2026-10-07 (🏅 Logros: lo de Plex, agrupado dentro del filtro 🍿 Plex)

El menú del filtro de `/perfil` → 🏅 Logros tenía mezclados con las categorías los cuatro filtros de Plex (🏆 Solo
trofeos de Plex y las tres dificultades). Ahora ese menú solo tiene las categorías, y al elegir 🍿 Plex sale debajo
otro menú con todo lo de Plex: 🍿 Todos los de Plex, 🏆 Solo trofeos, 🟢 Fácil, 🟡 Normal y 🎰 Gordo del Plex. Con un
filtro de dentro puesto, arriba sigue marcado 🍿 Plex; al elegir otra categoría, el de Plex desaparece.

- Las claves de los filtros no cambian (`cat-plex`, `trofeos`, `dif-…`): los botones y menús de los mensajes de antes
  siguen funcionando. El menú de dentro lleva `_plex` al final del id (`perfil_logrosfiltro_{o}_{t}_{secretos}_plex`),
  que se ignora al leerlo.
- Con todo (reclamar y los dos menús), la pantalla llega a las 5 filas que admite Discord.
- El recuadro **🍿 Plex por dificultad** sale solo dentro de 🍿 Plex (en todos sus filtros) y dice, de cada dificultad,
  cuántos tienes de los que hay (`🟢 Fácil: **3**/26 · 🟡 Normal: **1**/33 · 🎰 Gordo del Plex: **0**/25`), para ver
  cuánto falta. Antes salía en cualquier filtro y solo contaba los conseguidos. Como en Completados, los secretos solo
  cuentan si los tienes, y los trofeos de cada serie, saga... también (no se ven hasta conseguirlos).
- Tests en `tests/plexPerfil.test.js`: las opciones de cada menú, que el de Plex solo sale dentro de 🍿 Plex, y que
  elegir desde él filtra igual y lo conservan los botones (páginas y secretos). En `tests/plexIdiomas.test.js`, el
  recuadro por dificultad: solo dentro de 🍿 Plex, con lo que hay, y el mismo con los secretos a la vista o sin ellos.

## 2026-10-07 (🥷 `/robar` y dinero negro (F-EC-06b): segunda pieza de la economía de robos/blanqueo)

Segunda entrega del backlog de economía (#37), encima del motor de impuestos (#77): `/robar @persona`
para quitarle efectivo a alguien, con un cooldown **global** de 2 horas por ladrón (a diferencia de
`/trabajar`, que es por servidor — aquí no tenía sentido: el dinero ya es global).

- La víctima necesita al menos 150 de efectivo para que merezca la pena robarle (si no llega, ni se
  gasta el intento ni el cooldown). 65 % de probabilidad de éxito.
- **Éxito**: roba del efectivo de la víctima (nunca del banco) entre 50-150 + 2 por nivel del ladrón,
  sin pasar de lo que tenga. Sin aviso a la víctima en el momento — solo se nota en su saldo o sus
  Movimientos.
- **Fallo**: multa de 30-80 del propio efectivo del ladrón (o lo que tenga, si es menos).
- Lo robado se guarda como **🥷 dinero negro** (columna nueva en `banco`), aparte del efectivo normal:
  se puede gastar igual en tienda/casino/apuestas (`dinero.cobrarCombinado`: tira primero del negro y
  completa con el efectivo normal si no llega — así el negro se va gastando en vez de quedarse siempre
  acumulado), pero no se puede meter en el banco ni cuenta como patrimonio hasta blanquearse (negocios
  de blanqueo, F-EC-06d, todavía sin hacer).
- `/perfil` → 💰 Economía muestra el dinero negro como un tercer número, siempre visible (0 si no se ha
  robado nunca). Panel admin → 🏦 Banco: modificar saldo y resetear usuario ya tienen en cuenta el
  dinero negro.
- Tests nuevos (`tests/robar.test.js`): éxito y fallo, tope al efectivo real de la víctima, tope a la
  multa si el ladrón no tiene para pagarla, cooldown global (no por servidor) y por ladrón (no afecta a
  otros), y que no gastar el intento cuando la víctima no llega al mínimo. Más tests del saldo combinado
  en `tests/dinero.test.js` (negro primero, luego efectivo, todo o nada, fuera del total/ranking).

## 2026-10-07 (🏛️ Motor de impuestos configurable (F-EC-06a): primera pieza de la economía de robos/blanqueo)

Primera entrega del backlog de economía (#37): un motor de impuestos genérico y configurable por servidor,
en vez de un % fijo en el código — para poder montar luego robos/dinero negro (F-EC-06b), objetos de
protección (F-EC-06c) y negocios de blanqueo (F-EC-06d) encima de algo ya flexible.

- **Reglas configurables por servidor** (`impuestos_reglas`): sobre **ingresos** (general o limitada a un
  tipo concreto, p. ej. solo casino — y si hay una regla general y otra específica para el mismo tipo,
  gana siempre la específica, nunca se suman) o sobre **compras** en la tienda (% extra sobre el precio).
  Cada regla tiene un destino: 💰 bote del servidor (acumula, sin repartir por ahora) o sumidero
  (desaparece, control de inflación). Redondeo siempre hacia abajo.
- Los ingresos se gravan **por exclusión**: todo tipo de movimiento salvo transferencias, banco y admin (y,
  en el futuro, dinero negro sin blanquear). Migrados a la nueva ruta con impuesto: 💼 trabajar, 🎁 diario,
  🏅 logros, 🎲 retos, 💱 venta de cripto, 🛍️ objetos consumibles de monedas y 🎰 casino (solo sobre la
  ganancia neta, nunca sobre la apuesta devuelta). Queda **silencioso**: no se avisa al cobrarlo, solo
  aparece como línea aparte ("🏛️ Impuesto") en 📜 Movimientos.
- Si un servidor no tiene ninguna regla, se le crea sola una por defecto (5 % sobre ingresos, al bote) la
  primera vez que hace falta, para no quedarse sin impuestos por no haberlos configurado nunca.
- **Panel admin** nuevo en Config Global → 🏛️ Impuestos: lista de reglas (con su ámbito, % y destino) y
  botones para añadir, activar/desactivar y quitar, más el bote acumulado. Todo auditado.
- `dinero.pagarConImpuesto(userId, guildId, tipo, descripcion, cantidad)`: wrapper que sustituye a
  `pagar`+`apuntar` donde aplica, para no repetir la lógica de impuesto en cada sitio que paga un ingreso.
- Fuera de alcance a propósito: las apuestas de fútbol/quiniela (`apuestas_usuario`/`quiniela_apuestas`) no
  tienen `guildId` en su esquema (sistema global, no por servidor) y se quedan sin impuesto hasta que eso
  cambie — requeriría tocar su esquema, no algo para meter de paso aquí.
- Tests nuevos para el motor (`tests/impuestos.test.js`: regla por defecto, exclusión, redondeo, regla
  específica gana a la general, regla inactiva no se aplica, impuesto de compra aparte del de ingresos,
  acumulación en el bote, sumidero no toca el bote) y ajustados los importes esperados en los tests
  existentes que cobran algún ingreso (ahora con el 5 % por defecto ya restado).

## 2026-10-07 (🎚️ `/conversación con @persona`: volver a escuchar solo a una, cuando hay mucha gente)

Escuchar a cualquiera del canal por turnos (de la entrada anterior) se vuelve un caos con mucha
gente a la vez — todo el rato interrumpiéndose. Nuevo parámetro `con` en `/conversación`: si se
indica a alguien, solo esa persona puede abrir turno, igual que el comportamiento original antes
de soportar varias personas; sin indicarlo, sigue escuchando a cualquiera, por turnos.

- `sesion.soloEscuchaA`: si está puesto, `onSpeakingStart` ignora a cualquiera que no sea esa
  persona, antes incluso de mirar si hay un turno abierto.
- Test nuevo: con `soloEscuchaA` puesto, ignora a cualquier otra persona y solo escucha a la
  indicada.
- De paso, la descripción del nuevo parámetro superaba el límite de 100 caracteres que impone
  Discord en las opciones de un slash command — habría roto el registro del comando entero al
  desplegarlo. Acortada antes de que llegara a producción.

## 2026-10-07 (👥 `/conversación` ya escucha a cualquiera del canal, no solo a quien la pidió)

Confirmado en producción con dos personas a la vez: solo contestaba a quien había lanzado
`/conversación` — el resto del canal era invisible para el bot, ni se intentaba escuchar. Era así
desde el principio (`if (userId !== targetUserId) return;`), no un fallo al azar.

- Ahora cualquiera del canal puede hablarle. Por turnos: mientras alguien tiene el turno abierto
  (`sesion.hablanteActivo`), se ignora a quien más empiece a hablar — no hay forma de mezclar a
  dos personas en el mismo turno de Gemini (no hace diarización). En cuanto esa persona acaba, el
  turno queda libre para la siguiente.
- Antes de cada turno, se identifica a quien va a hablar — igual que el chat de texto, que
  resuelve el perfil de quien escribe en cada mensaje: nombre y lo que se sepa de ella (mismo
  sistema de perfiles/apodos), mandado con `sendClientContent({ turnComplete: false })` justo
  antes del audio de verdad de esa persona. Sin esto, Gemini solo sabía identificar a quien
  pidió la conversación (perfil fijado una única vez al conectar); ahora lo sabe de cualquiera,
  en cada turno.
- La suscripción al audio de cada persona (coste real: un stream de Discord por persona) se
  sigue haciendo una sola vez por persona y dura toda la llamada, igual que antes.
- Tests nuevos: cualquiera del canal puede hablarle, se ignora a una segunda persona mientras la
  primera tiene el turno abierto (y se libera al acabar), y se identifica a quien habla ante
  Gemini antes de su turno.

Nota: mezclar `sendClientContent` (la identificación) con audio en tiempo real dentro del mismo
turno no está 100% garantizado por la Live API ("no hay garantías" según su propia documentación)
— es la única forma de decírselo, pero si en producción Gemini no reacciona bien a esto, habría
que revisarlo.

## 2026-10-07 (🗣️ `/conversación` ya funciona de verdad: reconoce a la gente, modo "solo si le llaman" y colgar por voz)

Con `/conversación` funcionando de extremo a extremo, tres mejoras pedidas tras probarlo en real:

- **No reconocía a nadie**: a diferencia del chat de texto (`duende.js`, que inyecta el perfil de
  quien habla y de cualquier persona mencionada en cada mensaje), la llamada de voz nunca mandaba
  ningún perfil — el `systemInstruction` se fija una sola vez al conectar. Ahora sí lleva el
  perfil de quien pide la conversación (resuelve "quién soy"), y se añade una herramienta nueva,
  `consultar_perfil_persona`, para que Gemini pueda consultar la de cualquier otra persona por
  nombre — mismo mecanismo que ya usa para Plex/saldo/ranking.
- **Modo "solo si le llaman"**: por defecto (`/conversación modo: mención`, o sin indicar nada),
  el Duende sigue escuchando todo pero solo contesta si dices "Duende" en la frase — pensado para
  que ruido de fondo o un clic que Discord confunda con que estás hablando no le haga interrumpir
  o repetirse. `modo: siempre` vuelve al comportamiento de antes (contesta a todo). Se implementa
  con la transcripción de entrada que ya se recibía (antes solo se logueaba): en cuanto el turno
  actual contiene "duende", se deja pasar la respuesta; si no, se descarta sin reproducirla (se
  sigue pagando esa llamada a Gemini, pero no se oye).
- **Colgar por voz**: herramienta nueva `colgar_llamada` (solo tiene sentido en la llamada, no
  en el chat de texto) — si le pides que se vaya o cuelgue, termina la conversación igual que
  `/conversación` otra vez.
- Tests nuevos: `consultar_perfil_persona` (por nombre y con "yo"), las instrucciones de sistema
  incluyen a quien habla, `colgar_llamada` termina la conversación, y los tres casos del modo
  mención (sin decir "duende" se ignora, diciéndolo se deja pasar, `modo: siempre` contesta a
  todo).

Pendiente, para otra ronda: el propio "ruido confundido con que hablas" (Discord marca "hablando"
con cualquier sonido que pase su sensibilidad, no solo voz real) — el modo mención amortigua el
síntoma (ya no interrumpe/repite tan molesto), pero la causa de fondo seguiría sin optimizar.

## 2026-10-07 (🎯 `Precondition check failed` seguía saliendo: campo equivocado para el audio)

La bandera `hablando` de la entrada anterior no lo arregló — en producción, el mismo corte volvió
a salir unos segundos después de empezar a hablar. Esta vez, en vez de fiarme de un resumen de
búsqueda (que decía que el problema era audio "colándose" entre `activityEnd` y el siguiente
`activityStart` — al ir a la fuente original, ese hilo de Google no tenía ninguna solución
confirmada), fui a la documentación oficial de la Live API y comparé su ejemplo de código con el
nuestro.

El ejemplo oficial manda el audio del usuario por el campo `audio: { data, mimeType }`.
Nuestro código lo mandaba por `media: { data, mimeType }` — un campo genérico y más antiguo
("Realtime input", pensado para varios tipos de datos) que el SDK traduce a `mediaChunks`, no al
`audio` que la API espera para el audio en tiempo real de verdad. Con detección automática
(como era al principio) el servidor es permisivo y lo acepta de todas formas; con la detección
manual puesta, necesita el audio por el campo correcto para poder casarlo con los
`activityStart`/`activityEnd` — y si no, corta la sesión con "Precondition check failed".

- `sendRealtimeInput({ media: {...} })` → `sendRealtimeInput({ audio: {...} })`.
- Test nuevo: el audio del usuario se manda por `audio`, no por `media`.

## 2026-10-07 (🎯 `/conversación` se cortaba sola justo al hablar: "Precondition check failed")

Con el VAD manual (activityStart/activityEnd) puesto, el primer intento en producción se cortó a
los 3 segundos de que el usuario empezara a hablar:

```
WARN [Duende:VozEnVivo] Conversación en directo cerrada (socket): Precondition check failed.
```

Es un error conocido de la Live API con detección manual: Gemini corta la sesión si le llega
audio **fuera** de un `activityStart`/`activityEnd` — y eso pasa de verdad, porque el "end" que
manda Discord y el último trozo que suelta el decoder de Opus no llegan perfectamente a la vez
(el decoder puede soltar algún trozo con el stream ya "parado" según Discord). Mandábamos
cualquier trozo que llegara, sin mirar si estábamos dentro de un turno abierto.

- Nueva bandera `hablando`: se pone a `true` en el `activityStart`, a `false` en el
  `activityEnd`, y el envío de audio a Gemini la comprueba antes de mandar nada — cualquier
  trozo que llegue fuera de ese hueco se descarta en vez de mandarse.
- Test nuevo: un trozo de audio llegado justo después del `activityEnd` no se manda a Gemini.

## 2026-10-07 (🎯 `/conversación` ya respondía el saludo y oía al usuario, pero no contestaba después)

Con el fix de `maxMissedFrames` el log ya mostraba el pipeline funcionando de verdad: saludo
reproducido, reproductor en `playing`, y la captura de audio del usuario llegando bien a Gemini
(`Primer trozo de audio de ... capturado`). El problema era más sutil: tras hablar, Gemini nunca
respondía — se quedaba "escuchando" para siempre.

Causa: la detección de actividad automática de Gemini (la que decide sola cuándo ha acabado el
turno del usuario) se basa en analizar silencios **dentro del propio audio que recibe**. Discord
no manda paquetes durante los silencios reales (no hay "silencio codificado" que mandar) — así
que el audio que le llega a Gemini tiene huecos, no silencio de verdad, y su detección automática
nunca ve un final de turno claro. Se queda esperando audio para siempre.

- `realtimeInputConfig: { automaticActivityDetection: { disabled: true } }` al conectar: ya no
  es Gemini quien decide cuándo acaba el turno.
- En su lugar, usamos la propia detección de Discord (el `speaking` del receptor, basado en
  paquetes de voz reales, mucho más fiable): al "empieza a hablar" se manda
  `sendRealtimeInput({ activityStart: {} })`, y al "deja de hablar" (Discord lo marca ~100ms
  después del último paquete) `sendRealtimeInput({ activityEnd: {} })`. Esto se manda cada vez
  que habla, no solo la primera — a diferencia de la suscripción al audio en sí, que sigue siendo
  de una vez por llamada.
- Tests nuevos: que la detección automática queda desactivada al conectar, que se avisa a Gemini
  de inicio/fin de turno con las señales de voz de Discord, y que ese aviso se manda en cada
  turno (no solo el primero).

## 2026-10-07 (🎯 `/conversación` dice el saludo y luego se queda muda: `maxMissedFrames`)

Progreso real: con el modelo corregido, el saludo inicial SÍ se oía — pero luego no volvía a
hablar nunca más, con este error en el log:

```
WARN [Duende:VozEnVivo] Error en ffmpeg (salida de voz en directo): Premature close
```

`@discordjs/voice` tiene un comportamiento pensado para reproducir pistas de audio normales, no
para una conversación en directo: si el reproductor no consigue leer un paquete del stream
durante `maxMissedFrames` ciclos (5 por defecto, 100 ms), da la pista por acabada y **destruye**
el stream de ffmpeg de raíz — justo lo que pasaba en el hueco normal entre el saludo y el
siguiente turno (Gemini puede tardar segundos en volver a mandar audio, esperando a que hables).
Una vez destruido, ese `ffmpeg.write(...)` de cada mensaje nuevo de Gemini ya no iba a ningún
sitio: de ahí el silencio total después del saludo.

- `createAudioPlayer({ behaviors: { maxMissedFrames: Infinity } })`: el reproductor ya no da la
  conversación por acabada por un hueco de audio. El corte de verdad sigue siendo cosa de los
  timers de inactividad/duración que ya había (`IDLE_DISCONNECT_MS`/`MAX_DURATION_MS`), no del
  reproductor.
- Test nuevo: que `createAudioPlayer` se llama con ese `behaviors.maxMissedFrames: Infinity`.

## 2026-10-07 (🎯 El motivo real: el nombre del modelo estaba obsoleto, no la versión de la API)

El cambio a `v1alpha` de la entrada anterior era un diagnóstico equivocado: en producción, el
mismo error salió igual en `v1alpha` ("models/gemini-live-2.5-flash-preview is not found for API
version v1alpha, or is not supported for bidiGenerateContent"). Si fallaba en las dos versiones,
el problema nunca fue la versión — era el nombre del modelo, que ya no existe. `gemini-3.8-live`
es el modelo de voz en directo actual (el mismo cambio de generación que ya se ve en
`gemini-3.8-flash-tts`, que SÍ funciona para `/tts`), y según la documentación usa `v1beta` normal.

- `DUENDE_LIVE_MODEL` por defecto: `gemini-live-2.5-flash-preview` → `gemini-3.8-live`.
- Revertido `getGenAILive()`/`v1alpha` de la entrada anterior: `liveVoz.js` vuelve a usar
  `getGenAI()` (v1beta), igual que el resto del bot.

## 2026-10-07 (🎯 Encontrado el motivo real de `/conversación` muda: el modelo pide v1alpha, no v1beta — DESCARTADO, ver entrada de arriba)

Con los logs de la ronda anterior, el primer intento en producción lo dejó clarísimo:

```
WARN [Duende:VozEnVivo] Conversación en directo cerrada (socket): models/gemini-live-2.5-flash-preview
is not found for API version v1beta, or is not supported for bidiGenerateContent.
```

La conexión de voz y el `AudioPlayer` estaban bien (se ve `idle -> buffering`); el problema era que
el cliente de Gemini (`getGenAI()`, compartido con el resto del bot) usa `v1beta` por defecto, y la
Live API con este modelo solo está disponible en `v1alpha` para la API de desarrollador (no Vertex).

- Nuevo `getGenAILive()` en `geminiClient.js`: un cliente aparte, cacheado igual que `getGenAI()`,
  pero con `httpOptions: { apiVersion: "v1alpha" }`. Solo lo usa `liveVoz.js` — el resto del bot
  (chat, `/trabajar`, embeddings...) sigue en `v1beta` sin tocar, que es donde ya funciona bien.
- Tests nuevos (`tests/geminiClient.test.js`): que `getGenAI()` no fuerza versión, que
  `getGenAILive()` sí pide `v1alpha`, y que cachea el cliente igual que el otro.

Con esto debería sonar de verdad. Si no, los logs de la ronda anterior (conexión, ffmpeg,
`AudioPlayer`, captura de entrada) deberían decir exactamente dónde se corta esta vez.

## 2026-10-07 (🔊 `/conversación` sigue sin sonar: logs de verdad en todo el camino del audio, y voz por defecto Charon)

Los dos fixes anteriores de `/conversación` (suscripción reactiva + bugs de `prism-media`) no
eran suficientes en producción y, sin más datos, no se podía saber en qué paso se rompía. Antes de
seguir adivinando, se añaden logs en cada punto del camino del audio, en los dos sentidos:

- **Conexión de voz**: al unirse al canal, cuando queda lista, y si la conexión da un error o
  cambia de estado (`VoiceConnection` tiene su propio `error`, no solo el de ffmpeg/Gemini).
- **Salida (Gemini → ffmpeg → Discord)**: cuántos bytes genera ffmpeg de verdad (si no genera
  nada, el problema es ffmpeg, no Discord), en qué estado está el `AudioPlayer`
  (`stateChange`: Idle/Buffering/Playing/Paused — si se queda en Idle nada más empezar, el
  recurso no tiene datos), y si `connection.subscribe(player)` devuelve algo o no.
- **Entrada (usuario → Gemini)**: confirma cuándo se detecta que alguien empieza a hablar, el
  primer trozo de audio capturado y decodificado, y errores del stream de Opus o del decoder que
  antes podían perderse en silencio.
- **Mensajes de Gemini Live**: qué claves trae cada mensaje (debug), y confirmación del primer
  trozo de audio de salida que llega de verdad.
- El error final, si no consigue arrancar la conversación, ahora se registra con el `stack`
  completo, no solo el mensaje.
- La mayoría son `log.info` (no se ven en consola por defecto, solo en `logs/app-log.txt`, salvo
  que se ponga `LOG_CONSOLE_LEVEL=info`); los de clave en clave de cada mensaje son `log.debug`
  (necesitan además `LOG_LEVEL=debug`).
- Tests: el mock de `prism-media`/`@discordjs/voice` en `liveVoz.test.js` no tenía `.on()` en la
  conexión ni en el stream de Opus — se añade, para que estos listeners nuevos no rompan nada.
- **Voz por defecto**: `Puck` → `Charon` en `/tts`, en el Duende y en `/conversación`
  (`DUENDE_TTS_VOICE`/`DUENDE_LIVE_VOICE`). Sigue siendo configurable igual que antes.

## 2026-10-07 (🐛 `/conversación` seguía muda: dos bugs más, en `prism-media`/ffmpeg)

El arreglo anterior (suscripción reactiva a la voz de entrada) no era suficiente: ni siquiera el
saludo inicial, que no depende de capturar audio de nadie, se oía — la salida estaba rota, no solo
la entrada. Leyendo el código fuente de `prism-media` (`FFmpeg.js`) salieron dos bugs reales, de
cómo se usa esa librería, no de Discord:

- **`pipe:1` duplicado**: `prism.FFmpeg.create()` ya añade `pipe:1` solo al final de los
  argumentos; el código también lo ponía, así que el comando de ffmpeg salía con `... pipe:1
  pipe:1` y probablemente fallaba al arrancar. Se quita el que ponía este código (el de entrada,
  `pipe:0`, sí hace falta: es nuestro).
- **`ffmpeg.stdin.write(...)` no existe**: la clase `FFmpeg` de `prism-media` es un `Duplex` que
  copia `write`/`end` directamente en la instancia (del stdin interno del proceso), no los deja
  bajo `.stdin`. Esa línea lanzaba un `TypeError` cada vez que llegaba audio de Gemini —
  silenciado porque estaba dentro de un `try/catch` sin relanzar, así que nunca se vio en el log
  como lo que era. Ahora es `ffmpeg.write(...)`.
- Añadidos `ffmpeg.on("error", ...)` y `player.on("error", ...)` para que un fallo de ffmpeg o del
  reproductor de audio salga en el log en vez de quedarse callado.
- Tests: `liveVoz` comprobaba la forma antigua (incorrecta) de la API de `prism-media`, así que no
  pilló ninguno de los dos bugs — el mock de `FFmpeg` ahora tiene la forma real
  (`write`/`end`/`on`/`destroy`, sin `.stdin`), con dos tests nuevos: que los argumentos no llevan
  `pipe:1` duplicado, y que el audio de Gemini se escribe con `ffmpeg.write(...)` de verdad.

## 2026-10-07 (🐛 Dos bugs vistos en producción: `/trabajar` cortado y `/conversación` muda)

Los dos, con el primer despliegue real de ayer.

- **`/trabajar` salía cortado a una palabra** ("Sraleo"): con `maxOutputTokens` bajo (150), el
  "pensamiento" que Gemini 2.5 hace por defecto antes de responder se comía casi todo el
  presupuesto, sin dejar casi nada para el texto de verdad (`finishReason: MAX_TOKENS`, ya se
  avisaba en el log, pero no se actuaba). `generarConGemini` admite ya `thinkingBudget` en las
  opciones; `/trabajar` y los mensajes espontáneos lo ponen a 0 (una frase suelta no necesita
  razonar) y suben el `maxTokens` a 400 de colchón.
- **`/conversación` no decía nada**: la entrada de audio se suscribía al conectar, antes de que
  Discord hubiera asociado tu voz a ese canal — igual que si `services/stt.js` se suscribiera sin
  esperar a `receiver.speaking.on("start", ...)`. Sin audio de entrada, Gemini no tenía nada a lo
  que responder: la sesión se abría bien (sin ningún error en el log) y se quedaba en silencio
  hasta que se cortaba a mano. Ahora se suscribe reactivamente, igual que STT. También se añade un
  saludo inicial al conectar (`sendClientContent`), para que confirme la voz nada más entrar y no
  solo cuando alguien habla.
- Tests: 626 (de 621). Nuevos en `liveVoz` (el saludo inicial, que no se suscribe hasta que habla
  el objetivo, que ignora a otras personas del canal, que no se suscribe dos veces) y en
  `trabajar` (que `thinkingBudget: 0` llega de verdad a la llamada).

## 2026-10-07 (💼 `/trabajar`)

[F-EC-07](https://github.com/ale-dm/bot-discord/issues/48), idea nueva (no venía del backlog original).

- **`/trabajar`**: ingreso con cooldown corto (30 min, `TRABAJAR_COOLDOWN_SEC`), distinto de la 🎁 recompensa
  diaria (esa es gratis una vez al día; esto exige estar activo). Da 20-50 monedas al azar
  (`TRABAJAR_BASE_MIN`/`MAX`) + 2 por nivel (`TRABAJAR_BONUS_NIVEL`), con un 12 % de las veces
  (`TRABAJAR_PROB_FALLO`) de no dar nada.
- El texto de "en qué has trabajado" lo escribe el Duende con Gemini **cada vez** (con su personalidad del
  canal y el perfil de quien lo use, si tiene), no una frase fija de una lista.
- Cooldown por persona con `guildSettings.checkAndConsumeLimit` (ya existía, sin usar en ningún sitio hasta
  ahora — pensado justo para esto: cooldown + cupo diario opcional por `scope`).
- Nuevo tipo de movimiento 💼 Trabajo en Movimientos (`dinero.js`).
- Tests: 621 (de 616). Nuevos: `trabajar` (da dinero con el bonus de nivel correcto, no da nada cuando sale
  mal, cooldown por persona, y que no rompe si falla la llamada a Gemini).

## 2026-10-06 (📢 Mensajes espontáneos del Duende)

Pedido porque el server estaba "un poco muerto": que el Duende anime a la gente a hacer cosas sin que nadie le hable.

- De vez en cuando (probabilidad baja cada hora, de 11:00 a 23:00, `DUENDE_ESPONTANEO_PROB`), si el canal elegido
  lleva un rato sin mensajes de verdad (`DUENDE_ESPONTANEO_QUIET_MS`, 2h por defecto — no interrumpe una
  conversación activa), el Duende se dirige a alguien **al azar de quien tenga perfil** (🧠 Perfiles, con
  descripción o notas de `/duende recuerda`): le menciona y le suelta algo basado en lo que sabe de él, en su
  estilo, para picarle y que conteste. Si no hay nadie con perfil al que dirigirse, no dice nada — nunca un mensaje
  genérico de relleno. (Primera versión: pensada para tirar de datos del server —tienda, apuestas, ranking de
  dinero—, pero mencionar a quien más dinero tiene no convenció y se cambió por esto antes de llegar a `main`.)
- Se activa o desactiva y se elige el canal en **Config Global → Duende → 💬 Mensajes solos** (`guild_settings`,
  no hace falta tocar el `.env`).
- `systems/duende/espontaneo.js`: la lista de "ganchos" es fácil de ampliar más adelante (cada uno devuelve
  `{ texto, discordId? }` o `null` si no aplica); la mención la añade el código, no Gemini (para no depender de que
  copie bien un ID), y el texto lo escribe con la personalidad del canal, igual que el resto del Duende.
- Tests: 616 (de 600). Nuevos: `duendeEspontaneo` (el gancho con y sin perfiles válidos, cuándo se considera un
  canal "en calma", y la decisión completa con probabilidad/canal/calma simulados).

## 2026-10-06 (🎙️ Conversación de voz en directo)

[F-DU-07](https://github.com/ale-dm/bot-discord/issues/18).

- **`/conversación`**: conversación de voz en directo con el Duende (Gemini Live API), audio
  bidireccional real en vez de por turnos — no hace falta esperar a que termines de hablar.
  **No sustituye a `/escuchar`** (Vosk + TTS por lotes, que sigue exactamente igual): es una
  funcionalidad nueva y aparte, pedida explícitamente así.
- Usa las mismas herramientas que el chat de texto (saldo, nivel, Plex, Seerr...) con el mismo
  criterio de qué Plex/Seerr se permite según el canal de texto desde donde se invoca.
- **Dos cortes de coste obligatorios**, no opcionales: se cobra mientras la conexión esté
  abierta, no solo cuando se habla. `DUENDE_LIVE_IDLE_DISCONNECT_MS` (5 min por defecto) corta
  tras ese tiempo sin que nadie hable; `DUENDE_LIVE_MAX_DURATION_MS` (30 min) es un tope duro
  pase lo que pase. `/conversación` otra vez también la termina a mano.
- Nuevo servicio `services/duende/liveVoz.js`: une el audio de Discord (Opus → PCM 16kHz) con
  la sesión en directo de Gemini, y la respuesta (PCM 24kHz) con la salida de voz de Discord
  (vía `ffmpeg`, ya en la imagen para Vosk). Sin tabla ni migración nueva.
- Tests: 600 (de 590). Nuevos: `liveVoz` (una conversación a la vez por servidor, los dos
  cortes de coste con temporizadores simulados, las herramientas se ejecutan y responden, una
  desconocida no rompe nada) — todo con el audio y la conexión a Discord simulados: queda
  pendiente de probar de verdad en Discord.

## 2026-10-06 (🧠 Memoria del Duende por similitud, no solo por fecha)

[F-DU-06](https://github.com/ale-dm/bot-discord/issues/17). Migración **019**.

- **Las notas de `/duende recuerda` se eligen por lo relacionado que esté con el mensaje actual**,
  no solo por ser las últimas: con más de 6 notas guardadas, se embeben con Gemini
  (`gemini-embedding-001`, $0,15/M tokens de entrada) y se comparan por similitud coseno contra
  el mensaje que se está respondiendo (`perfiles.notasRelevantes`). Antes, con más de
  `MAX_PERFIL_PROMPT` (2.500) caracteres entre descripción y notas, las más recientes podían
  quedarse fuera por el truncado; ahora se eligen las que de verdad vienen a cuento.
- **Con 6 notas o menos no se llama a Gemini** — se dan todas, como antes. Los vectores se
  cachean por nota (`duende_notas_vectores`, tabla nueva) para no volver a calcular los de
  siempre en cada mensaje; solo se pide el de las notas nuevas y el del mensaje actual.
- **Si la llamada a Gemini falla** (sin API key, sin cuota, red...) cae a las últimas notas, el
  comportamiento de siempre — nunca rompe la respuesta del Duende por esto.
- Nuevo servicio `services/duende/embeddings.js` (`embedTexts`, `cosineSimilarity`), sin base de
  datos vectorial: con el volumen de este server, comparar a pelo en SQLite basta.
- Tests: 590 (de 586). Nuevos: `notasEmbeddings` (umbral sin llamar a Gemini, similitud,
  fallback si falla, caché entre llamadas).

## 2026-10-06 (🎬 Resync de Plex y herramientas que sobreviven al cambio de personalidad)

- **🔄 Resincronizar IDs en `/paneladmin` → 🎬 Plex**: el `tautulliUserId` guardado en `plex_links` es interno de cada
  instalación de Tautulli; al reinstalarla (p. ej. al mover Plex/Tautulli a otro servidor) se reparte desde cero y los
  vínculos antiguos quedaban apuntando a otra persona o a nadie, sin ningún error visible — solo devolvían historial
  vacío o ajeno. El botón nuevo re-busca cada `plexUsername` guardado contra la lista actual de Tautulli (por
  `username` o `friendly_name`, para las cuentas Managed/Home) y actualiza el ID si ha cambiado (`plexLinks.relinkAll`).
  Al vincular a mano también se admite ya `friendly_name` como alternativa al username exacto.
- **El Duende dejaba de usar las herramientas (Plex, saldo...) con ciertas personalidades**: el recordatorio de "usa
  las herramientas siempre" iba mezclado dentro del texto de la personalidad, compitiendo en igualdad de condiciones
  con ella; una personalidad suficientemente agresiva podía seguir ignorándolo. Ahora vive en el `systemInstruction`
  real de la llamada a Gemini (`services/duende/gemini.js`), que no cambia con la personalidad activa.

## 2026-10-06 (🍿 Lo pendiente de la gamificación de Plex)

Rama `feature/elduendejavier`. Migración **018**. Todo lo que quedaba en [FEATURES](planificacion/FEATURES.md) de los
logros y trofeos de Plex, menos los trofeos por país (F-PX-02d: Tautulli no da el país). Detalle en
[FUNCIONALIDADES](FUNCIONALIDADES.md#5-logros).

- **F-PX-08 · Proteger la economía en la primera importación** (`systems/plexImportacion.js`): lo que se desbloquea
  mientras se le calcula a alguien lo antiguo da el **50 %** de las monedas (`plex.importacion_pct`, de 0 a 100, en
  Panel admin → Plex → 🏆 Trofeos → 🪙 % de la importación; vale al reclamar). La importación de cada vinculado empieza
  con su primer cálculo y acaba cuando no quedan fichas ni idiomas por revisar, como mucho a los 7 días; vincularse con
  otra cuenta de Plex empieza otra. Cada logro guarda si salió en la importación (`achievements_progress.importado`) y
  se ve en 🏅 Logros, en el menú de reclamar y al reclamarlo ("📼 de la importación").
- **F-PX-06 · `npm run plex:check`** (`scripts/plex-check.js` y `systems/plexDiagnostico.js`): comprueba contra el
  Tautulli de verdad, sin tocar la BD, cada supuesto de [SIGUIENTES_PASOS](SIGUIENTES_PASOS.md):
  bibliotecas y anime, paginación, idiomas (y los nombres que no se reconocen), la ficha de una serie con sus fechas de
  llegada y las horas contra las de Tautulli. Coge la configuración de la BD (solo lectura) o del `.env`.
- **F-PX-07 · 🔍 Idiomas** en Panel admin → Plex → 🏆 Trofeos: cuántas reproducciones hay de cada audio y subtítulo y
  qué nombres no se reconocen (pregunta a Tautulli por los "otro").
- **F-PX-02e · Filtro en 🏅 Logros**: un menú para ver una categoría, solo los trofeos de Plex o una dificultad (se
  mantiene al pasar página, ver secretos y reclamar). **A quien no tiene Plex vinculado ya no le salen los 87 fijos de
  Plex** (ni cuentan en su total, en el perfil ni para el Duende), salvo los que ya tenga.
- **F-PX-09 · 🍿 Plex en `/perfil`** (botón en 👤 Perfil y `/perfil seccion:🍿 Plex`; no cabe una sexta pestaña en la
  fila): horas, series terminadas, logros, 🎰 Gordos, récords, reparto de idiomas ("🇬🇧 Inglés 55 % (📝 VOSE 40 %)") y
  🎯 Te falta poco: series a medias con su versión ("3 episodios para terminar *Dark* 📝 en VOSE") y los logros de Plex
  más avanzados. `systems/plexResumen.js`.
- **F-PX-10 · 🍿 Plex en 🏆 Rankings**: más logros de Plex, más 🎰 Gordos, más políglota (logros de idioma) y más horas
  (este mes y de siempre). `systems/plexRankings.js`. Quien oculta sus logros no sale en los de logros.
- **F-PX-02f · El Duende conoce los trofeos**: herramienta `consultar_trofeos_plex` (con las de Plex): los de alguien,
  quién tiene el de una serie, saga o director ("¿quién ha terminado Breaking Bad?") o quién tiene más. Respeta a quien
  los oculta.
- **F-PX-11 · Trofeos con fecha**: las condiciones de admin aceptan `desde:AAAA-MM-DD` y `hasta:AAAA-MM-DD` (días en
  hora de Madrid) y solo cuenta lo visto entre ellas, para eventos de temporada (`genero:Terror 5 desde:2026-10-01
  hasta:2026-10-31`). Pasado el plazo, solo lo ve quien lo consiguió (`visibleHasta` en el catálogo).
- **F-PX-12 · Trofeos sociales**: 7 logros fijos nuevos (87 de Plex, 123 en total): 🎬 Cine compartido (la misma
  película que otro vinculado el mismo día), Sin spoilers (en las 24 h desde que llega a Plex) y Primero del servidor
  (el primero en ver un estreno, en su primera semana). Las fichas guardan ahora cuándo llegó cada película y cada
  episodio (`added_at`: `plex_fichas.alta` y `altas`).
- **F-PX-13 · Roles por Gordos del Plex**: un rol a 1, 5 y 10 🎰 (Panel admin → Plex → 🏆 Trofeos → 🎰 Roles de Gordos;
  `plex.rol_gordos_1`, `_5`, `_10`), que se da tras cada cálculo de los logros de Plex. Solo se dan, como los de nivel;
  a quien oculta sus logros, no.
- **F-PX-14 · Nombres de Gemini para los de idioma**: los trofeos de serie en un idioma llevan nombre de Gemini (que
  juegue con el idioma), y los que se quedaron con el nombre por defecto (Gemini falló o se pasó del tope de 150) se
  vuelven a pedir en las siguientes sincronizaciones, hasta 40 cada vez. Antes, si Gemini fallaba, no se volvía a
  intentar.
- `/ayuda` (Niveles) cuenta todo lo nuevo.
- Tests: 586 (de 503). Nuevos: `plexImportacion`, `plexPerfil` (filtro, 🍿 Plex y ranking, validando lo que se manda a
  Discord), `plexGordos`, `plexTrofeosFechas` (con el cambio de hora), `plexSociales`, `plexDuendeTrofeos` y
  `plexDiagnostico` (contra un Tautulli de mentira por HTTP, con el script ejecutado en otro proceso y comprobando que
  no toca la BD); `tests/ayudaPlex.js` con las ayudas comunes. Cambiados: los que comprueban la recompensa de cada
  trofeo ponen la importación al 100 %; el de Gemini que fallaba ahora comprueba que se vuelve a pedir (F-PX-14); el
  recuento de logros fijos de Plex (87); el Tautulli de mentira por HTTP manda `added_at`.

## 2026-10-03 (📣 Ranking semanal de Plex)

Rama `feature/elduendejavier`. Migración **017**.

- **Cada lunes a las 10:00** (hora de Madrid) se publica en el canal del ranking quién vio más Plex la semana anterior
  (de lunes a domingo, en hora de Madrid): "🦭 El mayor gordito come foquitos de la semana es @…" con sus horas, y los 5
  primeros (🥇🥈🥉4️⃣5️⃣) con horas, episodios y películas (`systems/plexRankingSemanal.js`). Solo le llega el aviso al
  primero.
- Cuenta el tiempo visto sin pausas de quien tiene Plex vinculado. Antes de calcular se copia lo último del historial
  (lo del domingo por la noche entra).
- Cron cada hora de los lunes y al arrancar: si el bot estaba caído a las 10:00 sale en cuanto vuelve ese lunes, nunca
  dos veces la misma semana (`plex.ranking_ultima_semana`) ni dos a la vez.
- La migración 017 pone `874776941000020018` como canal del ranking (`plex.ranking_canal`) en el servidor que lo usa
  para los niveles o los logros. Panel admin → Plex → 📣 Ranking semanal: cómo queda el de la semana pasada, cambiar el
  canal y publicarlo ya.
- Tests: 503 (`tests/plexRankingSemanal.test.js`: semanas en hora de Madrid con el cambio de hora y de año, el mensaje
  exacto, una vez por semana, fallos de Tautulli y del canal, la migración y el panel).

## 2026-10-03 (🍿 Logros de Plex por idioma y por dificultad)

Rama `feature/elduendejavier`. Migración **016** (columnas `audio`, `subs` e `idioma_revisado` en
`plex_reproducciones`; `dificultad` en `plex_trofeos`). Detalle en
[FUNCIONALIDADES.md](FUNCIONALIDADES.md#logros-de-plex-por-idioma).

- **Dificultad** de todos los logros de Plex: 🟢 Fácil, 🟡 Normal o 🎰 **Gordo del Plex**. Los 29 fijos que había
  la tienen puesta; los trofeos automáticos según lo largos que son (una serie de 100 episodios o más es 🎰); los de
  admin, la que elija el admin (campo nuevo en ➕ Crear trofeo). Se ve en `/perfil` → 🏅 Logros (junto a la categoría
  y un recuento por dificultad), en el anuncio y en Panel admin → Plex → 🏆 Trofeos.
- **Idioma de lo que se ve** (`systems/plexIdiomas.js`): de cada reproducción vista por los vinculados, el idioma del
  audio y de los subtítulos (`get_stream_data` de Tautulli, nuevo en `tautulliClient`), poco a poco (1.500 por
  sincronización, 5.000 con el botón). El latino se distingue cuando la pista lo dice; los subtítulos forzados no
  cuentan.
- **51 logros fijos por idioma**: episodios, películas y series enteras 🇬🇧 en inglés, 📝 en VOSE, 🎧 en inglés sin
  subtítulos y 🇪🇸 en castellano; y del anime, doblado al castellano, en japonés con subtítulos en castellano, doblado al
  inglés, en japonés con subtítulos en inglés y en japonés sin subtítulos. 80 logros fijos de Plex, 116 en total.
- **Trofeo de serie en un idioma**: terminar una serie entera en una versión ("Breaking Bad en inglés").
- **Trofeos de admin por idioma**: `idioma-episodios:<versión> N`, `idioma-peliculas:<versión> N` e
  `idioma-series:<versión> N`.
- `sincronizarYCalcular(guild, { boton })` en vez de pasar el presupuesto de las fichas.
- Tests: 480. Nuevo `tests/plexIdiomas.test.js` (reconocer idiomas por código y nombre, versiones, revisión desde
  Tautulli, los 51 logros, series enteras en un idioma, anime, películas, latino, dificultad en catálogo, perfil,
  anuncio y panel, condiciones de admin); `get_stream_data` en el Tautulli de mentira por HTTP; migración 016 sobre una
  BD en la 015; carga con idiomas (~1 s). Los tests de antes, con la dificultad en los anuncios y el perfil.

## 2026-10-02 (🍿 Trofeos de Plex, fases 2 y 3)

Rama `feature/elduendejavier`. **F-PX-02b** y **F-PX-02c** de [FEATURES.md](planificacion/FEATURES.md), separando
películas, series, series de anime y películas de anime. Migración **015** (tablas `plex_fichas`, `plex_trofeos` y
`plex_preferencias`; columna `plex_sync.biblioteca_revisada`). Detalle en
[FUNCIONALIDADES.md](FUNCIONALIDADES.md#trofeos-de-plex).

- **Fichas de Tautulli** (`systems/plexFichas.js`): el historial no dice la biblioteca, los géneros ni los episodios de
  cada temporada, así que en cada sincronización se piden poco a poco (300 llamadas; 1.200 con el botón) las fichas de
  todas las películas de las bibliotecas de películas y de las series vistas (`get_metadata`, `get_children_metadata`,
  `get_library_media_info`, nuevas en `tautulliClient`). Las películas se reconocen por título y año aunque estén en
  dos bibliotecas o se hayan vuelto a añadir con otra clave; las series, por clave o por título.
- **Fase 2, trofeos de cada título** (`systems/plexTrofeos.js`): terminar una temporada, una serie entera o una saga
  (colección de Plex). Se crean la primera vez que alguien los consigue, con un nombre temático de **Gemini** que se
  guarda ("Say my name"); solo los ve quien los tiene.
- **Fase 3, por significado**: 10 y 25 películas de un género (Terror y Horror cuentan juntos), todas las de un director
  que hay en Plex, 10 películas de una década anterior a 2000, y **trofeos de admin** con una condición en texto
  (`genero:Terror 20`, `director:Nolan`, `serie:Breaking Bad`, `anime-peliculas 10`...) desde Panel admin → Plex →
  🏆 Trofeos. **Rareza** en el perfil y en el anuncio ("solo el 8 % del servidor lo tiene").
- **Anime aparte** 🎌: las bibliotecas de anime (automático por el nombre y el género Anime, o elegidas en 🎌
  Bibliotecas de anime). 12 logros fijos nuevos en la categoría `plex`: series terminadas sin anime (1 · 5 · 15),
  películas de anime (1 · 10 · 25), series de anime (3 · 10), episodios de anime (100 · 500) y series de anime
  terminadas (1 · 5). 65 logros fijos en total.
- **🍿 Ocultar mis logros de Plex** en `/perfil` → 🏅 Logros: no se anuncian y los demás no los ven en tu perfil.
- **Logros**: el catálogo junta los fijos y los trofeos del servidor; `applyEvents` aplica muchos eventos en una
  transacción; un anuncio con muchos logros se corta en "…y N más" para no pasar de 2.000 caracteres (al importar el
  historial podían salir decenas); los logros de Plex se anuncian después de calcular a todos (la rareza cuenta lo de
  esa sincronización).
- Sin trofeos por país (Tautulli no lo da): queda como F-PX-02d.
- Tests: 305 (`tests/plexTrofeos.test.js`).

### Revisión con tests a fondo (2026-10-03)

Errores encontrados y corregidos al probar cada caso:

- Una película con el género en dos idiomas ("Terror" y "Horror") contaba dos veces para ese género.
- Una serie vuelta a añadir a Plex con otra clave: lo visto antes y después se repartía entre la ficha vieja y la
  nueva y nunca salía completa. Ahora, si la ficha de su clave ya no está, se usa la que tenga el mismo título.
- Si Tautulli ignorara `start`/`length` al listar la biblioteca, el repaso se quedaba en bucle; ahora para (y como
  mucho 100 páginas).
- Una lista vacía de una biblioteca que sí tiene películas (fallo de Tautulli) las daba todas por borradas.
- Con Plex caído y Tautulli en pie, cada ficha salía como "no encontrada" y se marcaban cientos como perdidas. Antes de
  pedir fichas se comprueba una película que seguro que existe; si no la da, se deja para la próxima vez.
- Una serie borrada de Plex a la que Tautulli responde con error (en vez de vacío) contaba como fallo de red y podía
  atascar la cola: ahora se marca como no encontrada. Los errores de Tautulli se distinguen de los de red
  (`respuestaDeTautulli`).
- Una serie de la que Tautulli no dio temporadas no se volvía a mirar nunca: ahora, al día siguiente.
- Con la categoría `plex` (o los logros) desactivada se seguían pidiendo fichas, creando trofeos y llamando a Gemini.
- Dos trofeos de admin creados en el mismo milisegundo tenían el mismo id y fallaba la BD.
- Una condición sin `:` solo decía "No entiendo la condición": ahora explica el formato.

Tests: 413. Nuevos: `plexFichas` (biblioteca, páginas, presupuesto, refrescos, fallos, Plex caído),
`plexTautulliHttp` (el cliente real contra un Tautulli de mentira por HTTP y el flujo entero sin mocks),
`plexTrofeosCasos` (cada regla y cada condición de admin, Gemini: fallos, lotes de 40 y máximo de 150),
`plexTrofeosPaneles` (cada botón, menú y formulario por `/paneladmin` y por el enrutador, que lo que se manda a Discord
es válido, el perfil y la migración sobre una BD en la 014), `plexTrofeosCarga` (12 vinculados, 3.000 películas, 300
series y ~30.000 reproducciones: ~1 s por sincronización) y `plexTrofeosErrores` (Tautulli caído, fallos parciales,
datos corruptos). Cobertura de líneas de las fichas, el historial y los trofeos: 99,7–100 %.

## 2026-10-02 (la voz del Duende: revisión completa)

Rama `feature/elduendejavier`. Tras el arreglo de DAVE el bot ya entra en el canal de voz, pero no decía nada:
`Respuesta sin audio (fin=OTHER)` de Gemini TTS. Revisada toda la cadena (entrar al canal → TTS → reproducir; y en
`/escuchar`: oír → Vosk → Duende → TTS).

### Errores corregidos

- **Gemini TTS sin audio**: el bot usaba `gemini-2.5-flash-preview-tts` por `generateContent`. Google está retirando los
  modelos 2.5 (octubre de 2026), ya no lo lista entre los de TTS y responde HTTP 200 sin audio (`finishReason: OTHER`).
  Ahora (`services/geminiTts.js`):
  - Por defecto, **`gemini-3.8-flash-tts`** por la **Interactions API** (`POST /v1beta/interactions`), la que documenta
    Google para TTS. El texto va tal cual: los modelos nuevos lo leen literalmente, y la instrucción que se mandaba antes
    ("TTS. Lee en voz alta…") se habría oído. Devuelven WAV; si llega PCM crudo se envuelve con su frecuencia.
  - Si un modelo responde sin audio se **reintenta** una vez; si sigue, o no existe (404), o da 429/5xx, se pasa al
    siguiente (`gemini-3.8-flash-lite-tts`, y el 2.5 por `generateContent` como último recurso). El que funciona se
    prueba primero la siguiente vez. Con la clave mala (401/403) se para enseguida. Como mucho 45 s en total.
  - El de por defecto se prueba siempre, aunque en el `.env` siga puesto el 2.5.
- **La voz leía las menciones**: al TTS le llegaba el texto con las menciones de Discord ya puestas (`<@370221…>`).
  Ahora va el texto sin menciones y, además, se limpia (menciones → nombres, sin emojis del servidor, enlaces ni
  formato) y se corta por una palabra entera (`textoParaVoz`).
- **El Duende se quedaba mudo en `/escuchar` si fallaba la voz**: en la charla de voz no hay respuesta por texto, así
  que si no puede hablar ahora la manda por texto al canal ("🗣️ …").
- **`/tts` no avisaba** si no podía generar el audio (entraba al canal y no decía nada): ahora avisa en privado.

### Para probar

- **`/paneladmin` → 🩺 Sistema → 🔊 Probar voz**: genera una frase, dice con qué modelo y adjunta el audio para oírlo
  en Discord; si falla, explica qué le pasó a cada modelo.
- **`npm run voz:test`** (en local, con `GOOGLE_API_KEY` en `.env`): genera la frase, comprueba que @discordjs/voice la
  convierte en paquetes Opus y, si Vosk está arrancado, que la entiende al transcribirla. Con `--duende` antes le
  pregunta al Duende. Deja el audio en `logs/voz-test.wav`.
- Tests: 287 (`tests/geminiTts.test.js`: modelos, reintentos, formatos, el botón y el paso por ffmpeg a Opus con un
  WAV real; `tests/vozDuende.test.js`: respuesta por texto si la voz falla).

## 2026-10-02 (errores tras desplegar: botones repetidos y voz)

Rama `feature/elduendejavier`, a partir de los logs de producción.

### Errores corregidos

- **🏅 Logros y 🏆 Rankings de `/perfil` fallaban** con `COMPONENT_CUSTOM_ID_DUPLICATED` al pasar a la página 2, al ver
  los secretos o en la página 2 del ranking de nivel: ◀ (a la página 1), 🙈 Ocultar secretos y ⏮️ tenían el mismo id
  que las pestañas Logros y Rankings, y Discord rechaza un mensaje con dos botones iguales. Ya pasaba desde la parte 6
  de paneles; con los 17 logros de Plex hay más páginas y se notó. Las dos pestañas llevan ahora `_tab` al final (los
  mensajes ya enviados siguen funcionando).
- **🎒 Inventario de `/tienda`, igual**: en la página 2, ⬅️ Anterior era igual que la pestaña Inventario. La pestaña
  lleva `_tab`.
- **La voz no conectaba** (`/tts`, `/escuchar` y las respuestas por voz del Duende): "Error al unirse al canal de voz:
  AbortError". Desde el 1 de marzo de 2026 Discord exige **DAVE** (cifrado de extremo a extremo) para entrar en un
  canal de voz, y `@discordjs/voice` 0.18 no lo tiene: la conexión no llegaba a estar lista y se cortaba a los 20 s.
  Se actualiza a **0.19.2**, que trae DAVE (`@snazzah/davey`). Esa versión pide Node 22.12 o más: la imagen de Docker
  pasa de `node:20` a **`node:22`** y `engines` a `>=22.12`.

### Tests

- Se pulsan todos los botones de 🏅 Logros (todas las páginas, con y sin secretos, con y sin logros por reclamar) y
  de 🏆 Rankings, los tres del log y un inventario de dos páginas, y se comprueba que ningún mensaje repite un id.
  Fallan sin el arreglo.
- `tests/dependenciasVoz.test.js`: `@discordjs/voice` es 0.19 o más y encuentra la librería de DAVE, Opus y cifrado, y
  el Node de la imagen de Docker cumple lo que pide `package.json`.
- Tests: 272.

## 2026-10-02 (anuncio de cada logro con mención)

Rama `feature/elduendejavier`. Migración **014**.

- **Cada logro desbloqueado se anuncia en el canal `874776941000020018`** (el de las subidas de nivel) mencionando a
  quien lo consigue. La migración 014 lo pone como canal de logros en el servidor que lo usa para los niveles; se
  puede cambiar en Config Global → Logros.
- **Corregido**: los logros del casino y la cripto nunca se anunciaban (se calculan con el id del servidor y el aviso
  necesitaba el servidor). Ahora el sistema de logros tiene el cliente de Discord (`setClient`, desde index.js) y
  encuentra el servidor por su id.
- La mención solo avisa a esa persona (`allowedMentions`).
- **Logros de Plex**: lo desbloqueado en cada sincronización, también al importar el historial la primera vez, sale en
  un solo mensaje por persona en ese canal (antes, la primera vez era un DM de resumen).
- Tests: 265 (`tests/avisoLogros.test.js`).

## 2026-10-02 (🍿 Logros de Plex, fase 1)

Rama `feature/elduendejavier`. Primera fase de los logros de Plex (F-PX-02 en
[FEATURES.md](planificacion/FEATURES.md); las fases 2 y 3, trofeos de cada título y por significado, quedan como
F-PX-02b y F-PX-02c). Migración **013** (tablas `plex_reproducciones` y `plex_sync`).

- **Copia del historial de Tautulli** (`systems/plexHistorial.js`): cada 30 min (después de novedades y Seerr) se
  guardan en la BD las reproducciones nuevas de películas y episodios (`get_history` sin agrupar, por páginas de
  1.000; la primera vez, el historial entero). De todos los usuarios de Tautulli: si alguien se vincula después, su
  historial ya está.
- **17 logros nuevos en la categoría `plex`** (53 en total): horas vistas (10 · 100 · 500 · 1.000), películas (1 · 25 ·
  100), episodios (50 · 250 · 1.000), series distintas (10 · 30), maratón (6 h en un día; 10 h, oculto), atracón (5
  episodios de una serie en un día; 10, oculto) y noctámbulo (5 noches viendo algo entre las 3 y las 6, oculto). Solo
  para quien tiene la cuenta de Plex vinculada; los días en hora de Madrid; sin contar repeticiones.
- **Primera vez**: los logros que salen al importar el historial no se anuncian en el canal; a cada uno le llega un DM
  con el resumen. Después se anuncian como cualquier logro. *(Cambiado justo después: ahora salen en el canal, un
  mensaje por persona; ver la entrada de arriba.)*
- **Panel admin → Plex**: cuántas reproducciones hay guardadas y cuándo se sincronizó, y el botón 📼 Sincronizar
  historial.
- `/ayuda` → Niveles cuenta los logros del catálogo (ya no pone 36 a mano) y menciona los de Plex.
- Tests: 261 (`tests/plexHistorial.test.js`).

## 2026-10-02 (⚔️ Retos entre jugadores)

Rama `feature/elduendejavier`. Un único sistema de retos con el dinero retenido que cubre tres ideas de
[FEATURES.md](planificacion/FEATURES.md): **F-AP-01** (apuestas 1 contra 1), **F-EC-04** (duelos de casino) y
**F-AP-11** (porras propias). Migración **012** (tablas `retos` y `retos_participantes`).

- **Pestaña nueva ⚔️ Retos en `/juegos`** (y `seccion: ⚔️ Retos`): los retos que te han lanzado, los que esperan
  respuesta, lo que está en juego y los últimos cerrados, con enlace a cada uno, y los botones para lanzar uno nuevo.
  Las pestañas de `/juegos` pasan a ser cinco.
- **Lo común** (`systems/retos.js`): cobrar del efectivo al entrar, guardar a cada participante con lo que puso, y al
  cerrar pagar al ganador o devolverlo todo, en una transacción y una sola vez (dos clics o el cron y un botón a la
  vez no pagan dos veces). El bot no se queda nada. Entre 10 y 100.000 por persona. Tipo `retos` en Movimientos.
- **⚽ Reto a un partido**: partido → resultado → rival → cantidad. El rival va con lo contrario. Se resuelve en la
  liquidación de cada hora (que ahora también consulta los partidos con retos pendientes), se devuelve si el partido
  se queda sin resultado y sale en el canal de resultados.
- **🎲 Duelos**: piedra, papel o tijera (jugadas en secreto, empate → otra ronda, 5 empates → se devuelve), dados
  (se tiran al aceptar) y blackjack (cada uno juega su mano en privado; sin crupier). La partida se guarda en la BD:
  un reinicio no la pierde.
- **🗳️ Porras**: pregunta, 2 a 5 opciones y entrada fija. Cualquiera entra; un admin la resuelve con un menú privado y
  el bote se reparte entre los que acertaron (si nadie, se devuelve). Cerrar apuestas, quien la creó o un admin;
  anular, un admin (o quien la creó si no ha entrado nadie más).
- **Mensaje público** por reto, que menciona al rival y se actualiza solo (también desde el cron y la liquidación).
  Cada botón comprueba a quién le toca: aceptar o rechazar, el rival; cancelar, quien retó; jugar, los dos del duelo.
- **Plazos** (cron cada 5 min): 24 h para aceptar (en los de partido, hasta que empiece), duelos abandonados 15 min
  (el blackjack se resuelve plantando a quien no terminó; el resto se devuelve) y porras sin resolver en 30 días. Se
  avisa por DM de lo devuelto o ganado.
- 📊 Stats suma los retos al total; `/ayuda` → Apuestas los explica y tiene el botón Abrir Retos.
- Tests: 254 (`tests/retos.test.js`: duelos, retos a partidos con la liquidación, porras, plazos y botones).

## 2026-10-02 (mejoras rápidas: diario, avisos, alertas y herramientas del Duende)

Rama `feature/elduendejavier`. Las cinco ideas más rápidas de [FEATURES.md](planificacion/FEATURES.md) y dos de las
ideas pendientes del final de este fichero. Migración **011** (tablas `recompensa_diaria` y `seerr_avisos`, columna
`apuestas_usuario.recordado`).

- **🎁 Recompensa diaria (F-EC-01)**: botón en `/perfil` → 💰 Economía. Una vez al día (hora de Madrid), al efectivo:
  100 + 20 por día de racha de XP, hasta 500. Atómico (dos clics no cobran dos veces), tipo `diario` en Movimientos,
  configurable en Config Global → 🎁 Diario (`systems/diario.js`). En vez de un comando `/diario`, un botón: sigue la
  línea de pocos comandos y paneles.
- **📢 Resultados en el canal (F-AP-06)**: la liquidación guarda qué pasó en cada partido y quiniela, y se publica un
  resumen en el canal que se elija en `/paneladmin` → ⚽ Apuestas (menciones sin ping). También desde 💸 Liquidar ahora.
- **⏰ Recordatorio antes del partido (F-AP-08)**: cron cada 5 min, DM a quien apostó en un partido que empieza en
  los próximos 30 min (configurable), un mensaje por persona y una vez por apuesta (`systems/apuestas/recordatorios.js`).
- **🍿 "Ya está en Plex" (F-PX-01)**: después de las novedades (cada 30 min) se miran las peticiones de Seerr que han
  pasado a disponibles y se menciona a quien la pidió en el canal de novedades (o DM). La primera vez solo fija la
  base. Interruptor en `/paneladmin` → 🍿 Seerr (`systems/pedidosSeerr.js`).
- **🔔 Alertas por DM a los admins (F-AD-01)**: errores nuevos (gancho `onError` del logger; el mismo error como
  mucho cada 6 h), Odds API con menos de 50 créditos, Gemini sin cuota, modelo de Gemini que no funciona y backups
  fallidos. Máximo 10 a la hora; las del arranque se mandan al conectar. A quién: `/paneladmin` → 🩺 Sistema →
  🔔 Alertas (por defecto, el dueño del servidor), con 📨 Probar (`systems/alertas.js`). 🩺 Sistema enseña también
  los créditos que quedan de la Odds API.
- **🤖 Comprobar el modelo de Gemini**: una llamada de prueba con una herramienta trivial dice si el modelo existe y
  si usa herramientas. Al arrancar (alerta si falla), con el botón 🤖 Probar Gemini de 🩺 Sistema y al cambiar el
  modelo en Config Global → 🤖 Duende.
- **Herramientas nuevas del Duende** (solo lectura, siempre de quien habla): `consultar_tienda`,
  `consultar_inventario`, `consultar_mis_apuestas`, `consultar_partidas_casino` y `consultar_recompensa_diaria`.
- `/ayuda` → Economía menciona el 🎁 Diario.
- Tests: 232 (diario, avisos de apuestas, pedidos de Seerr, alertas, modelo de Gemini y herramientas).

## 2026-09-25 (reorganización de paneles, parte 9: ayuda y todo público)

Última parte del [plan de paneles](planificacion/diseno/reorganizacion-paneles.md#4-plan-de-ejecución), que queda
como histórico.

- **`/ayuda` abre los paneles**: cada sección tiene una fila de botones verdes (👤 Perfil, 🏅 Logros, 🏆 Rankings,
  💰 Economía, 🛒 Tienda, 🎒 Inventario, 🎰 Casino, 📊 Stats, ⚽ Apuestas, 📋 Mis jugadas, 📊 Cripto y, a admins,
  🛠️ Panel admin). Abren el comando como si se hubiera escrito, en un mensaje nuevo cuyo dueño es quien pulsa, y
  respetan los permisos de cada comando (canales, roles, desactivado).
- **Todo público (D5)**: `/ayuda`, `/tienda ver`, la lista y el detalle de partidos, la apuesta registrada, la
  quiniela y el blackjack y el adivinar lanzados desde fuera del panel dejan de ser privados. Siguen privados los
  avisos de error, `/paneladmin`, `/duende recuerda | olvida | personas`, el editor de pronósticos de la quiniela y
  las pantallas de ayuda de cada juego.
- FUNCIONALIDADES.md explica los cinco paneles y qué es público y qué privado.
- Tests: 193.

## 2026-09-25 (reorganización de paneles, parte 8: administración en un panel)

Octava parte del [plan de paneles](planificacion/diseno/reorganizacion-paneles.md#4-plan-de-ejecución).

- **`/paneladmin` con tres secciones nuevas** (tercera fila de la pantalla principal):
  - **⚽ Apuestas**: apuestas pendientes y quinielas abiertas por competición, 💸 Liquidar ahora (antes
    `/pagarapuestas`) y 🧾 Crear quiniela de cada competición.
  - **🛒 Catálogo**: los objetos con si están a la venta, precio y stock; crear, editar un campo, eliminar, poner a
    la venta (o cambiar precio y stock) y quitar de la venta (antes `/objeto` y `/tienda añadir | editar |
    eliminar`). La configuración de la tienda sigue en Config Global.
  - **🩺 Sistema**: el diagnóstico (antes `/diagnostico`), el nivel de log con un menú y 💎 TTCL (antes
    `/ttcl-diagnostico`).
- **Se borran** `/panel`, `/pagarapuestas`, `/objeto`, `/diagnostico`, `/ttcl-diagnostico` y los subcomandos
  `añadir`, `editar`, `eliminar` y `config` de `/tienda`. Quedan **14 comandos**.
- La liquidación pasa a `systems/apuestas/liquidacion.js` (la usan el cron y el panel), y crear la quiniela a
  `crearQuiniela` en `juegos/apuestas/quiniela.js` (la usan el botón de la quiniela y el panel).
- **E-14 y E-15** (estadísticas raras de `/panel`) desaparecen con él, y con eso **DT-13** queda resuelta.
- Tests: 187.

## 2026-09-25 (reorganización de paneles, parte 7: tienda e inventario)

Séptima parte del [plan de paneles](planificacion/diseno/reorganizacion-paneles.md#4-plan-de-ejecución).

- **`/tienda` con pestañas** en todas sus pantallas: 🛒 Catálogo · 🎒 Inventario · 🧾 Mis compras.
- **🎒 Inventario** (antes `/inventario` y `/usar`): tus objetos agrupados y un botón **Usar** por cada uno que haga
  algo (rol o consumible); al usarlo, el resultado sale en el mismo panel. Subcomando `/tienda inventario
  [categoria] [rareza]`. La lógica está en `systems/objetos.js`.
- **Después de comprar**: ⬅️ Volver a la tienda · 🎒 Ver en inventario · 🔮 Usar ya (en los consumibles).
- **🧾 Mis compras** vuelve a ser la lista de compras de la tienda (con la fila de pestañas); también están en
  `/perfil` → Economía → Movimientos, filtro Tienda.
- **Se borran `/inventario` y `/usar`.** Los botones de mensajes de `/inventario` llevan a la pestaña Inventario.
- Los botones de la tienda solo los puede usar quien la abrió (antes cualquiera podía pulsar los de otro).
- Tests: 180.

## 2026-09-25 (reorganización de paneles, parte 6: un solo perfil)

Sexta parte del [plan de paneles](planificacion/diseno/reorganizacion-paneles.md#4-plan-de-ejecución).

- **`/perfil [usuario] [seccion]`** con pestañas en todas sus pantallas: 👤 Perfil · 💰 Economía · 🎲 Juegos ·
  🏅 Logros · 🏆 Rankings (la actual, resaltada).
  - **Perfil**: la ficha que antes daba `/nivel`, con el dinero y 🎭 Recompensas de nivel.
  - **Economía**: lo que antes estaban en `/banco` y en la Economía de `/nivel` juntos (efectivo, banco, ganado y
    perdido en el casino, cartera cripto valorada, objetos) con Ingresar, Sacar, Transferir y Movimientos.
  - **Juegos**: abre `/juegos`.
  - **Logros**: páginas, secretos visibles y reclamar uno (menú) o todos.
  - **Rankings**: nivel (con páginas), riqueza, casino, logros y TTCL, en una pantalla con un menú.
- **Perfil de otra persona (D1)**: se ve entero, economía y movimientos incluidos; las acciones solo en el tuyo.
- **Se borran `/nivel`, `/logros` y `/banco`.** Sus pantallas pasan a `src/paneles/perfil.js` y
  `src/paneles/economia.js`, y los botones de dinero a `src/perfil/dinero.js` (no es comando; `index.js` registra
  sus botones como los de `src/juegos/`). Los botones de mensajes antiguos siguen llevando a su pestaña.
- El aviso de logros desbloqueados dice "Reclámalos en /perfil → 🏅 Logros".

### Errores corregidos
- **E-11 · En el perfil de otro, algunos botones llevaban al tuyo.** Todos los ids llevan quién mira y de quién es
  el perfil.
- Tests: 175.

## 2026-09-25 (reorganización de paneles, parte 5: efectivo y banco)

Quinta parte del [plan de paneles](planificacion/diseno/reorganizacion-paneles.md#4-plan-de-ejecución), según
la decisión D4: el banco es el sitio seguro y se gasta el efectivo.

- **💵 Efectivo** (la columna `enMano`, antes "en mano") es el dinero que se gasta: casino, apuestas, quiniela,
  tienda, cripto y transferencias cobran de ahí, y los premios, reembolsos, ventas de cripto, recompensas de
  logros y objetos de monedas llegan ahí. **🏦 Banco** (`saldo`) solo guarda: se ingresa y se saca.
- **`systems/dinero.js`**: todo el dinero pasa por aquí (cuenta, cobrar, pagar, ingresar, sacar, transferir,
  movimientos, más ricos). Antes había unos 20 sitios con su propio `UPDATE banco SET saldo`.
- **Cuentas nuevas**: 1.000 monedas en efectivo y el banco vacío (antes 1.000 en el banco).
- **Sin migración del dinero**: cada uno conserva lo que tenía donde lo tenía (casi todo en el banco), así que
  para jugar o comprar hay que sacarlo primero.
- **`/banco` es un panel** (💰 Economía) en vez de subcomandos: efectivo, banco y total, 🏦 Ingresar, 💵 Sacar,
  💸 Transferir (selector de persona y formulario), 📜 Movimientos y 🏆 Más ricos. Se quitan los subcomandos
  saldo, depositar, retirar, transferir, top, historial e historialglobal (este último ya estaba en
  `/paneladmin` → Banco). La espera de 10 s entre operaciones desaparece: todo es atómico.
- **💵 Sacar del banco** en los selectores de importes del casino, la confirmación de la tienda y la compra de
  cripto: después de sacar, la pantalla se repinta con el efectivo nuevo.
- **Movimientos con tipo**: el historial guarda el tipo de cada movimiento (migración 010, que clasifica los que
  ya había por su descripción) y se filtra por él. `/tienda historial` abre los Movimientos filtrados por
  tienda.
- El perfil, la economía de `/nivel`, el inventario, la herramienta de saldo del Duende y `/paneladmin` → Banco
  enseñan efectivo y banco. En el panel de admin, "modificar saldo" acepta `efectivo` o `banco`, y "resetear"
  deja la cuenta como nueva (1.000 en efectivo).
- Tests: 168.

## 2026-09-25 (reorganización de paneles, parte 4: /juegos)

Cuarta parte del [plan de paneles](planificacion/diseno/reorganizacion-paneles.md#4-plan-de-ejecución).

- **Comando nuevo `/juegos [seccion]`**, con cuatro pestañas en la última fila de todas sus pantallas:
  🎰 Casino · ⚽ Apuestas · 📋 Mis jugadas · 📊 Stats (la actual, resaltada).
  - **Casino**: el panel que había en `/perfil`, más PPT.
  - **Apuestas**: los partidos, con botones para cambiar de competición y 🧾 Quiniela.
  - **Mis jugadas**: ⏳ En juego y 📋 Resueltas.
  - **Stats**: casino, apuestas a partidos y quinielas juntos, con el beneficio total.
- **Se borran 8 comandos**: `/blackjack`, `/ruleta`, `/tragaperras`, `/adivinar`, `/ppt`, `/apuestas`,
  `/quiniela` y `/misapuestas`. Todo lo que hacían se hace desde `/juegos`. Su código pasa de `src/commands/` a
  `src/juegos/` (con `git mv`): ya no registran comando, pero sus botones se siguen atendiendo (`index.js` los
  registra aparte), así que los mensajes antiguos siguen funcionando.
- **`/perfil` → 🎰 Casino** abre la pestaña Casino de `/juegos` en el mismo mensaje. El reparto de los botones
  del casino pasa de `/perfil` a `/juegos`.
- **Permisos (ACL):** los botones del casino y las apuestas se rigen por las reglas de `juegos` (antes, los del
  casino por las de `perfil`).
- `/ayuda`, FUNCIONALIDADES y el README hablan de `/juegos`; en el README, las carpetas `src/juegos/` y
  `src/paneles/`.
- **Corregido tras desplegar:** la pestaña 📋 Mis jugadas fallaba siempre ("Component custom id cannot be
  duplicated"): la pestaña y el botón ⏳ En juego tenían el mismo id. Ahora cada pestaña tiene el suyo
  (`juegos_casino`, `juegos_apuestas_*`, `juegos_jugadas`, `juegos_stats`), y un test revisa que ninguna
  pantalla de `/juegos` repita ids.
- Tests: 157.

## 2026-09-25 (reorganización de paneles, parte 3: Mis jugadas)

Tercera parte del [plan de paneles](planificacion/diseno/reorganizacion-paneles.md#4-plan-de-ejecución).

- **Mis jugadas** (`/misapuestas`): partidos y quinielas juntos, en tres vistas: ⏳ En juego, 📋 Resueltas y
  📈 Stats. En juego enseña también tus pronósticos de cada quiniela abierta con los aciertos que llevas, y tus
  últimas partidas del casino. La lógica está en `systems/apuestas/misJugadas.js` y los mensajes en
  `paneles/misJugadas.js`.
- **Todo enlazado:** Mis jugadas lleva a ⚽ Apostar a partidos, 🧾 Quiniela y 🎰 Casino. `/apuestas` tiene
  📋 Mis jugadas (se abre en el mismo mensaje) y 🧾 Quiniela, y `/quiniela` tiene ⚽ Partidos. Después de
  apostar a un partido o a la quiniela salen 📋 Mis jugadas y ⚽ Más partidos / 🧾 Ver la quiniela.
- **Las estadísticas incluyen las quinielas.** Una quiniela devuelta (nadie llegó al mínimo o caducó) cuenta
  como recuperada, no como perdida.

### Errores corregidos
- **E-08 · La quiniela no dejaba ver tus pronósticos ni tus aciertos.** `/quiniela`, si ya has apostado,
  enseña tu combinación con ✅/❌ en cada partido jugado y los aciertos que llevas. También está en Mis jugadas,
  junto con las quinielas cerradas y su premio.
- **E-13 · `/misapuestas` abría un mensaje nuevo en cada botón.** Ahora los botones editan el mensaje, y Stats
  tiene su fila de botones para volver.
- Tests: 149.

## 2026-09-25 (reorganización de paneles, parte 2: juegos)

Segunda parte del [plan de paneles](planificacion/diseno/reorganizacion-paneles.md#4-plan-de-ejecución).

- **Todas las partidas acaban igual:** 🔄 Repetir (misma apuesta) · 🎲 Otra apuesta · 📊 Stats de ese juego ·
  ◀ Casino, con `paneles/casino.filaFinJuego`. Antes blackjack, adivinar y ppt acababan sin botones, y la
  ruleta y la tragaperras tenían cada una los suyos.
- **Todos empiezan en el selector de importes del casino.** `/blackjack` y `/adivinar` sin apuesta abren el
  selector, y `/tragaperras` sin apuesta también (con el jackpot actual; antes tenía su propio menú).
- **`/adivinar` deja de ser siempre 500**: se elige el importe y empieza directamente, sin la pantalla de
  "Apostar 500 / Cancelar".
- **Piedra, papel o tijera en el panel de casino**: importe y después jugada, con botones.
- **Stats por juego**: el botón 📊 abre las stats del casino filtradas por ese juego. La tragaperras ya no
  tiene las suyas aparte.
- **Si no se puede cobrar la apuesta** (saldo, límite diario, espera), el aviso sale aparte, solo para ti, y
  el panel se queda como estaba. Antes, en la tragaperras y la ruleta, el aviso sustituía a la partida y te
  quedabas sin botones.

### Errores corregidos
- **Adivinar: perder en las rondas 1 a 3 se guardaba como un empate.** La partida quedaba con resultado 0 en
  el casino y 0 en el historial, así que las estadísticas, el ganado/perdido del perfil y el ranking del
  casino no veían esas derrotas. Ahora se registran con lo apostado, como en la ronda 4.
- Tests: 145.

## 2026-09-25 (reorganización de paneles, parte 1: arreglos rápidos)

Primera parte del [plan de paneles](planificacion/diseno/reorganizacion-paneles.md#4-plan-de-ejecución).

### Errores corregidos
- **E-05 · "Ganado/perdido en casino" contaba todo el historial.** En `/nivel` → 💰 Economía se sumaban depósitos,
  transferencias, compras, cripto... como si fueran casino. Ahora sale de las partidas del casino.
- **E-12 · La economía del perfil solo valoraba TTCL.** Ahora BTC, ETH, etc. también tienen valor y entran en el
  total. La cuenta está en `mercado.valorarCartera`, la misma que usa `/cripto` → Cartera.
- **E-07 · `/logros reclamar id` pedía un ID que no se veía.** `/logros ver` trae un menú 🎁 con los logros
  pendientes (con lo que da cada uno) para reclamarlos de uno en uno, y `/logros reclamar` abre ese menú sin
  pedir nada.
- **E-09 · Las estadísticas de `/misapuestas` daban por perdidas las pendientes.** Ahora lo apostado y el
  beneficio solo cuentan las apuestas resueltas, y lo que está pendiente sale aparte ("en juego").
- **E-10 · Carácter roto** en el título de las estadísticas de `/misapuestas`.
- **E-06 descartado:** los logros secretos se pueden ver (decisión D3 del plan).

### Deuda técnica
- **DT-13 (en parte):** la quiniela ya no atiende los prefijos antiguos `apuestas_quiniela_` y
  `apuestas_modal_quiniela_`, que no generaba ningún botón.
- Tests: 137.

## 2026-09-25 (errores E-01 a E-04 y toda la deuda técnica)

### Errores corregidos (antes en ERRORES.md)
- **E-01 · La quiniela pagaba aunque no se acertara nada.** Ahora hay que acertar al menos la mitad de los
  partidos (5 de 10) para cobrar; el 90 % del bote se sigue repartiendo entre quienes más acierten. Si nadie
  llega, se devuelve lo apostado a todos (con DM de reembolso). El mínimo se enseña en `/quiniela` y `/ayuda`.
- **E-02 · `/duende recuerda` dejaba escribir en el perfil de otro.** Ahora cada uno solo puede anotar sobre
  sí mismo; los admins, sobre cualquiera (como ya pasaba con `/duende olvida`).
- **E-03 · `/duende personas` enseñaba a todo el canal lo que se sabe de cada uno.** Ahora la respuesta es
  privada y cada uno ve solo lo suyo; los admins ven a todos. `recuerda` y `olvida` también responden en privado.
- **E-04 · El historial antiguo no tenía lo apostado en fútbol.** Migración 009: añade al historial, en
  negativo, las apuestas a partidos y de quiniela anteriores al 2026-09-24 que no estaban apuntadas (las de
  partidos con la fecha de inicio del partido, porque no se guardaba la de la apuesta). No duplica las que ya
  estaban. Así el "ganado/perdido" de `/nivel` cuadra.
- **Blackjack: doblar y pasarse ganaba si el crupier también se pasaba.** Ahora pasarse pierde siempre.

### Deuda técnica
- **DT-12 · `ephemeral: true` → `flags: MessageFlags.Ephemeral`** en los 305 sitios de `src/`. En `update()`
  se ha quitado en vez de cambiarlo: ahí nunca hizo nada (lo privado no cambia al editar), y los flags sí se
  envían a Discord al editar.
- **DT-07 · Ficheros grandes:** `blackjack.js` (814 → ~500; reglas de cada jugada en `systems/blackjack.js`),
  `adminPanel/levels.js` (817 → 29; una pantalla por fichero en `adminPanel/niveles/`), `xpSystem.js` (753 → 44;
  partido en `systems/xp/`), `tienda.js` (757 → 349; datos y compra en `systems/tienda.js`), `cripto.js`
  (714 → 128) y `perfil.js` (646 → ~250). Los mensajes de los tres últimos van a la carpeta nueva
  `src/paneles/` (`tienda.js`, `cripto/`, `casino.js`): en `src/commands` cada fichero se carga como un comando.
  `inventario.js` usa los colores y emojis de la tienda en vez de tener su propia copia.
- **DT-08 · Vulnerabilidades:** `@discordjs/opus` (nativo, traía `tar` vulnerable al instalar) cambiado por
  `opusscript` (JavaScript puro, lo usa `prism-media` igual). `npm audit`: 0 vulnerabilidades. La imagen de
  Docker ya no compila opus.
- **DT-01 y DT-03**, descartadas (no hacen falta).
- **Mensajes privados al jugar desde el panel de casino de `/perfil` y en `/ruleta`:** esos adaptadores
  convierten la respuesta del juego en una edición del mensaje, y tras DT-12 le pasaban los flags de privado
  (que al editar sí llegan a Discord). Ahora se quitan al editar.
- Tests: 132 (blackjack y su comando, paneles de niveles, casino y cripto, tienda, quiniela, permisos del
  Duende, migración 009).

### Avisos al arrancar
- **"opcode 8 was rate limited" al arrancar**: el backfill de roles y la vinculación de perfiles del
  Duende pedían a la vez la lista de miembros de cada servidor. Ahora `vincularPerfiles` se ejecuta
  justo después del backfill y usa los miembros que este ya ha cargado en caché.
- Evento `ready` → `clientReady` (discord.js 14 avisaba de que está obsoleto y se quita en la 15).
  Mínimo de discord.js subido a `^14.22.0`, la primera que lo tiene.
- La vinculación de perfiles ya no escribe en el log de los servidores donde no ha vinculado a nadie.

## 2026-09-24 (subido a GitHub)

- Todo el trabajo subido a `github.com/ale-dm/bot-discord` (rama `main`), que pasa a ser **privado**
  (la documentación incluye nombres y apodos del grupo y detalles del servidor).
- Borrados `lista.m3u` e `images (1).png`, subidos antes desde la web y que el bot no usa.
- `.gitattributes`: todo el texto con LF, también en Windows (si no, un clon nuevo fallaba en
  `npm run check` por Prettier).

## 2026-09-24 (panel de perfiles del Duende)

- **Panel admin → Duende → 🧠 Perfiles → Ver / editar**: se elige un perfil de la lista (o a cualquier
  persona del servidor, y se le crea) y se ve su **ficha completa**: Discord ID, username, nombre, apodos,
  descripción, notas numeradas y cuántos caracteres de todo eso recibe el Duende. **Editar todo** abre un
  formulario con los cinco campos (nombre, username, Discord ID, descripción y notas, una por línea).
  También **Borrar notas** y **Borrar perfil** (con confirmación). Todo queda en la auditoría con el antes.
- Poniendo el Discord ID a mano se puede vincular un perfil antiguo que no se vinculó solo.
- **El Duende recibía solo 1.200 caracteres de cada perfil**: las descripciones de Jorge, Javier y Tomás se
  cortaban y las 3 notas de Javier (van detrás) no le llegaban nunca. Ahora 2.500 (`MAX_PERFIL_PROMPT`).
- Tests: 90 (panel de perfiles con los componentes reales de discord.js).

## 2026-09-24 (deuda técnica y revisión de errores)

### Deuda técnica resuelta
- **DT-02 + DT-05 · Duende en la BD, por Discord ID.** Personalidades, perfiles de personas y personalidad
  por canal pasan de `data/duende-*.json` a la BD (migración 008, `src/systems/duende/perfiles.js`). Los JSON
  se importan solos al arrancar y se renombran a `.importado`. Los perfiles se identifican por Discord ID:
  los antiguos (por username) se vinculan al arrancar o cuando esa persona habla, y cambiar de username ya
  no hace perder las notas. Nuevo **Panel admin → Duende → 🧠 Perfiles** para editar nombre y descripción
  (antes solo a mano en el JSON) o borrar un perfil, con auditoría.
- **DT-04 · Odds API en un solo sitio**: `src/services/oddsApi.js` (competiciones, cuotas con caché,
  resultados). Estaba triplicado en `apuestas.js`, `quiniela.js` y `pagarapuestas.js`; la quiniela ahora
  también usa la caché de cuotas.
- **DT-06 + DT-07 · Ficheros partidos**: `cripto.js` 1.346 → 714 líneas (precios y compra/venta en
  `src/systems/cripto/mercado.js`, gráficos en `src/systems/cripto/graficos.js`; el Duende, `/nivel` y el
  ticker ya no dependen del comando); reglas del blackjack en `src/systems/blackjack.js`; cobro de la tienda
  en `src/systems/tienda.js`; `apuestas.js` 677 → 426 líneas al quitar una copia de la quiniela que nadie
  llamaba.
- **DT-08 · `npm audit fix`**: de 22 vulnerabilidades a 5 (todas en `tar`, que solo se usa al instalar
  `@discordjs/opus`; sin arreglo publicado).
- **DT-09 · Tablas antiguas borradas** (migración 007): 19 tablas del juego de roles, del prototipo del pase
  de batalla, de la web y una copia de roles, con sus 5 claves foráneas rotas. Su contenido (426 filas) se
  guarda antes en `data/backups/tablas-antiguas-AAAA-MM-DD.json`.
- DT-10 y DT-11 descartados (se gestionan a mano).

### Errores corregidos
- **`/apuestas`: los botones de página fallaban siempre** (se pasaba una copia `{...interaction}` que no
  tiene `reply`). Ahora la página nueva sustituye al mensaje.
- **`/quiniela`: el botón 🔄 Refrescar fallaba siempre**, por lo mismo.
- **`/banco` borraba historial de toda la economía**: cada depósito, retirada o transferencia dejaba solo
  los 10 últimos movimientos de esa persona (también los del casino, cripto, apuestas y tienda), y de ahí
  salen el ganado/perdido de `/nivel` y el historial de la tienda.
- **`/tienda` → historial mostraba como "compras"** cualquier movimiento negativo (pérdidas del casino,
  compras de cripto, retiradas...). En la BD local: 3 compras reales frente a 56 movimientos mostrados.
- **`/cripto`: vender con doble clic vendía dos veces** lo mismo (se leía la cartera antes de esperar a
  CoinGecko), dejando la cartera en negativo y pagando de más. Compra y venta comprueban ahora saldo y
  cantidad dentro de la misma escritura.
- **Cuotas y horas de partidos congeladas**: los partidos se guardaban con `INSERT OR IGNORE`, así que las
  cuotas eran siempre las de la primera consulta y un partido aplazado conservaba la hora antigua (con la
  que se cierran las apuestas y se bloquea la quiniela). Ahora se actualizan mientras el partido está abierto,
  también en las quinielas.
- **Resultado de un partido según el orden de la API**: se asumía que el primer marcador era el del local;
  ahora se busca cada equipo por su nombre.
- **Lo apostado en fútbol no salía en el historial** (solo el premio al ganar): ahora se apunta al apostar
  (en `/apuestas` y en la quiniela).
- **`/apuestas` y quiniela sin cuenta de banco** respondían "saldo insuficiente" a quien aún no la tenía;
  ahora se le crea con el saldo inicial, como en el casino. Lo mismo al usar un objeto que da monedas.
- **`/ttcl-diagnostico` fallaba siempre**, también a los admins (`has("ADMINISTRATOR")`, nombre de
  discord.js 13 que en la 14 lanza error).
- **El ticker de TTCL registraba el precio con la configuración por defecto** en vez de la del servidor
  (la gráfica saltaba entre dos precios cada 10 minutos si se había cambiado el precio base en el panel).
  Lo mismo en el top de holders y el donut de la cartera.
- **`/tragaperras` podía quedarse "en curso" para siempre** si fallaba el `deferReply` (interacción
  caducada): no se podía volver a jugar hasta reiniciar el bot.
- **`/banco transferir`** en una transacción (antes, un fallo a mitad podía quitar el dinero sin darlo).
- Los escudos de los equipos se guardan en memoria (antes, 2 peticiones a TheSportsDB por cada partido abierto).

### Documentación
- Nuevo `docs/planificacion/ERRORES.md` con los errores encontrados que dependen de una decisión (E-01 a E-04:
  quiniela que paga con 0 aciertos, notas de `/duende recuerda` sobre otros, `/duende personas` público...).
- `DEUDA_TECNICA.md` actualizado (quedan DT-01, DT-03, DT-07 reducido, DT-08 y el nuevo DT-12: `ephemeral`
  obsoleto en discord.js). `DEPLOY.md` explica las migraciones 007 y 008; `TAREAS.md` añade las pruebas en
  Discord de todo lo corregido.
- Tests: 84 (antes 69): Odds API, perfiles del Duende, migración 007, notas por Discord ID.

## 2026-09-24 (orden, backups, tests y lint)

- **`duende.js` partido** (1.549 → ~520 líneas): configuración y memoria en `src/systems/duende/`
  (`config.js`, `memoria.js`, `personas.js`); herramientas, llamada a Gemini y respuesta por voz en
  `src/services/duende/` (`herramientas.js`, `gemini.js`, `voz.js`); GIFs en `src/services/giphy.js`.
- **Backup diario de la BD** a las 04:30 en `data/backups/banco-AAAA-MM-DD.db` con `db.backup()` (copia
  consistente con el bot en marcha), se conservan 7 (`BACKUP_KEEP`, `BACKUP_DIR`). A mano: `npm run db:backup`.
- **Tests** del dinero: reglas del blackjack, fórmula de XP y `addXp`, compra en la tienda (saldo, stock,
  objeto único), backups y un test de `/duende` de principio a fin con Gemini simulado. 69 tests en total.
- **ESLint + Prettier** (`eslint.config.js`, `.prettierrc.json`): todo el código formateado; `npm run lint`,
  `lint:fix`, `format`, y `npm run check` (lint + formato + tests). Quitados imports y variables sin uso.
- **Fallos de apuestas encontrados al escribir los tests**:
  - `/apuestas` no aplicaba el máximo (`MAX_BET_AMOUNT`): se podía apostar cualquier cantidad.
  - Se podía apostar a un partido ya empezado o terminado pulsando un botón de un mensaje antiguo.
  - La quiniela solo ocultaba el botón al bloquearse, pero aceptaba el formulario enviado después.
- `/nivel` muestra el total en TTCL (≈ monedas) junto al saldo.
- **Documentación reorganizada**: índice en `docs/README.md`; `docs/tecnico/PLEX_Y_SEERR.md` (antes
  `docs/PLEX.md`); `docs/planificacion/` con `TAREAS.md` (tareas manuales), `DEUDA_TECNICA.md` (DT-01…DT-11),
  `FEATURES.md` (ideas con ID por área) y `diseno/`. `docs/PENDIENTES.md` y `docs/FEATURES.md` eliminados.

## 2026-09-24 (arranque más limpio)

- `npm start` usa `scripts/dev.js` en vez de `concurrently` + `npm run` anidados (que añadían dos o tres cabeceras por proceso): una línea por evento con el origen (`voz` / `bot`) a la izquierda. Si se cae el servidor de voz, el bot sigue; si se cae el bot, se para todo. `concurrently` desinstalado.
- Servidor Vosk: sin el aviso de Flask ni una línea por petición (vuelven con `--verbose`); una sola línea al estar listo.
- Al parar (Ctrl+C o docker stop) la desconexión de Discord con código 1000 ya no se registra como aviso (solo en debug); las desconexiones inesperadas siguen siendo WARN.
- Bot: una línea al registrar los comandos y otra al conectar, en lugar de los mensajes sueltos con emojis. Los avisos y errores en consola, en desarrollo, salen con hora corta, color por nivel y solo la primera línea (la traza completa sigue en `logs/`). En Docker la consola no cambia.
- Nuevo `docs/FEATURES.md` con las ideas de features (apuestas y resto del bot).

## 2026-09-24 (errores de apuestas)

- **401 de la Odds API en todas las liquidaciones**: la URL de scores llevaba el nombre de la competición en el parámetro `apiKey` (`/sports/?apiKey=soccer_…/scores/?apiKey=…`). Restaurada a `/sports/<competición>/scores/?apiKey=…`.
- **422 en la Champions**: la API solo admite `daysFrom` de 1 a 3 y tenía 7. Los errores de la API ahora incluyen el motivo que devuelve (p. ej. `INVALID_SCORES_DAYS_FROM`).
- **Partidos que nunca se cerraban**: había 90 partidos ya jugados, de hace meses, que la API ya no puede resolver; el cron preguntaba por ellos cada hora (~144 créditos al día de un plan de 500 al mes) y 3 apuestas tenían el dinero retenido. Ahora solo se consulta la ventana de 3 días y lo que queda fuera sin resultado se marca `caducado` y se reembolsa (con DM). Igual con las quinielas.
- **Quinielas largas**: los resultados se guardaban solo si estaban los 10 a la vez en la API; una jornada de viernes a lunes no podía completarse nunca. Ahora se guardan partido a partido.
- **`/misapuestas` mostraba todas las apuestas liquidadas como "Ganada"** y las estadísticas nunca contaban pérdidas (se marcaba `pagado = 1` a ganadoras y perdedoras). Migración `006_resultado_apuestas`: se guarda el resultado del partido y el premio de cada apuesta.
- **Botón "Ver mis apuestas"** de `/apuestas`: buscaba el comando en `client.commands` (no existe) y fallaba siempre.
- Tests de la liquidación con la API simulada (`tests/pagarapuestas.test.js`).
- **Consumo de la Odds API**: las cuotas se reutilizan 30 min por competición (`ODDS_CACHE_MINUTES`; antes cada `/apuestas` y cada página gastaba 1 crédito) y la liquidación solo consulta partidos con apuestas pendientes y quinielas con jugadores. Los créditos restantes quedan en el log.
- Liquidación ejecutada sobre la BD real (copia previa en `data/backups/`): 90 partidos y 1 quiniela caducados, 3 apuestas reembolsadas (710 monedas) y avisadas por DM.

## 2026-09-24 (migraciones y datos fuera del código)

### Esquema de BD centralizado (`src/core/migrations/`)
- Migraciones numeradas que se aplican solas al abrir la BD, en transacción, registradas en `schema_migrations`. Antes 20 ficheros creaban sus tablas al cargarse (`usuarios` en 4 sitios, `apuestas_partidos` en 2 y con definiciones distintas a la real).
- `001_esquema_base`: el esquema real de producción (IF NOT EXISTS), columnas añadidas después, filas iniciales e índices (sustituye a `core/dbIndexes.js`).
- `002_xp_valores_por_defecto`, `003_apodos_duende`, `004_descripcion_recompensas`, `005_alta_automatica_usuarios` (ver abajo).
- La caché de sentencias de `db.js` resetea `.pluck/.raw/.expand` al reutilizar una sentencia.

### Arreglos
- **Roles de recompensa por defecto**: ya no se re-insertan en cada llamada (quitarlos desde el panel no servía). El cooldown de XP de 60 s ya no se devuelve a 15. El multiplicador heredado de `.env` se siembra una sola vez.
- **`/duende olvida`**: solo la propia persona o un admin. Borra las notas de `/duende recuerda` y conserva el perfil base escrito a mano (antes lo borraba todo, sin forma de recuperarlo), y registra lo borrado.
- **Cuentas nuevas de banco**: `better-sqlite3` activa las claves foráneas, y `banco`/`historial`/`inventario`/`casino` apuntan a `usuarios`; crear la cuenta de alguien que no estaba registrado fallaba (saldo 0 en vez de 1.000, p. ej. al preguntar el saldo al Duende o usar la cripto sin haber jugado antes). Ahora un trigger da de alta al usuario antes de cada inserción, y se reparan 3 usuarios que ya estaban así. `registrarUsuario` completa nombre y tag de los dados de alta sin ellos.

### Datos del servidor fuera del código
- **Apodos del Duende** (tabla `duende_apodos`, `src/systems/apodos.js`): nombre principal + otras formas de referirse a cada persona. Se gestionan en Panel admin → Config Global → Duende → 🏷️ Apodos. Los que había en `duende.js` se importan desde `data/duende-apodos.seed.json` (fuera de git) al arrancar.
- **Roles de recompensa por defecto** con IDs de este servidor: eliminados del código (ya estaban en la BD de producción). Un servidor nuevo empieza sin ellos.
- **Canal de anuncios de nivel**: el ID que se usaba por defecto queda guardado en la configuración de cada servidor existente; un servidor nuevo lo configura en el panel.
- **Descripción de los roles de recompensa** (qué permiso desbloquea cada uno): columnas `descripcion`/`emoji` en `xp_role_rewards`, editables en Panel admin → Niveles → Recompensas → 📝 Descripción.

### Documentación
- Nuevo `docs/PENDIENTES.md` con las tareas pendientes y lo encontrado en la revisión.
- `DEPLOY.md`: copia de seguridad antes de actualizar, migraciones y cómo pasar los apodos al servidor.

## 2026-09-24 (documentación)
- `/ayuda` reescrita: guía por secciones con botones (Duende e IA, Voz, Niveles, Economía, Casino, Apuestas, Cripto y Admin, esta solo para administradores). Antes solo mencionaba 12 comandos.
- `docs/DEPLOY.md` reescrito en español, con la copia limpia al actualizar y las variables de `.env` que ya sobran.
- `docs/PLEX.md`: rutas actualizadas a la nueva estructura.

## 2026-09-24 (estructura y limpieza)

### Nueva estructura de carpetas (ver README.md)
- `src/index.js` (antes `index.js` en la raíz) · `src/core/` (db, logger, rutas, router de componentes, registro de comandos) · `src/commands/<tema>/` (un fichero por comando: duende, voz, casino, apuestas, economia, progresion, admin, general) · `src/adminPanel/` · `src/systems/` · `src/services/` (Gemini, TTS, Tautulli, Seerr, STT).
- Renombrados para que coincidan con su comando: `slots.js` → `tragaperras.js`, `sttCommand.js` → `escuchar.js`, `createCommands.js` → `registerCommands.js`.
- `stt.js` y `adminPanel/` ya no están dentro de la carpeta de comandos, así que desaparecen las listas de exclusión del cargador.
- Rutas centralizadas en `src/core/paths.js` (antes cada módulo las calculaba relativas a su carpeta o al directorio actual).
- `vosk/` (servidor Python + `requirements.txt`), `deploy/` (entrypoint, stack de Portainer, compose local), `docs/` (`DEPLOY.md`, `PLEX.md`, `diseno/`), `scripts/` solo con utilidades vigentes.
- Nuevos: `README.md`, `.env.example`, `npm run db:check | stt:setup | stt:test | commands`.

### Eliminado
- Scripts obsoletos: pruebas de Edge TTS (librerías ya no instaladas), `test_transcribe.js` (importaba una función inexistente), migración `migrate_slots` (ya aplicada), inspectores de BD sueltos (unificados en `scripts/db-check.js`), `deploy.ps1` (ruta y contenedor que ya no se usan).
- Datos sin uso: `db.sqlite` (BD de un juego antiguo), `data/banco.json` (economía en JSON antigua), `lista.md`, `lista.m3u`, `logs/info-log.txt` y los WAV de STT de febrero, el `.zip` del modelo (ya descomprimido), `.venv_stt`, carpetas vacías `tmp/` y `Nueva carpeta/`.
- Dependencias: `node-fetch` (se usa el `fetch` nativo de Node 20) y `opusscript` (se usa `@discordjs/opus`).
- `stt.js`: subida de las grabaciones de voz fallidas a transfer.sh (un servicio público), fallback a `vosk-node` (no instalado), parámetros de OpenAI Whisper y la rama que llamaba al Duende directamente (código muerto).

### Arreglos
- `/objeto crear|editar` ignoraban `categoria` y `rareza`; tampoco se podía asignar el rol ni el efecto de un consumible (columnas `rolId`/`efecto` que usan `/usar` y la tienda). Ahora hay opciones `rol` y `efecto` (validado), `tipo` con opciones fijas, y las columnas se crean si faltan.
- Servidor Vosk: cargaba el modelo en cada petición; ahora una vez al arrancar. Guardaba el audio con el nombre enviado por el cliente en `tmp/`; ahora usa temporales propios. Nuevo `GET /health`.
- Audio temporal de `/escuchar` en la carpeta temporal del sistema (antes en la raíz del proyecto).
- `.dockerignore` no excluía `data/`: la imagen se construía con la BD local dentro. `.gitignore` ignoraba `Dockerfile` y no ignoraba `data/`, `logs/`, `models/`.
- `/escuchar`: el inicio de la escucha no capturaba errores (promesa rechazada sin capturar).

## 2026-09-24 (logging)

### Logger (`logger.js`)
- Niveles `debug/info/warn/error` con `LOG_LEVEL`, cambiable en caliente con `/diagnostico nivel_log`. Salida también por consola desde `LOG_CONSOLE_LEVEL` (por defecto `warn`), para `docker logs`.
- Ficheros: `app-log.txt` (todo, cronológico) + `warn-log.txt` + `error-log.txt`. Sustituyen a `info-log.txt` (los antiguos quedan en disco).
- Formato `fecha NIVEL [Módulo] mensaje`; las líneas de continuación (trazas) van sangradas, así cada entrada empieza por la fecha. Antes había cientos de líneas sueltas sin fecha.
- `createLogger(ámbito)` para loggers por módulo. Las funciones antiguas siguen funcionando.
- Errores con traza, causa encadenada y datos de Discord/axios (código, estado HTTP, método, URL). Objetos con `util.inspect` (antes salía `[object Object]`). Entradas enormes recortadas a 8000 caracteres.
- Redacción automática de secretos: token, claves de `.env`, claves de API guardadas desde el panel, `?key=`/`?apiKey=` en URLs y la cabecera `X-Api-Key`.
- Contadores de errores/avisos y último error (en `/diagnostico`).

### Registro central (`index.js`, `src/utils/interactionLog.js`)
- Cada comando con subcomando y opciones, cada botón/select/formulario con sus valores: quién, dónde, duración y, si falla, el error con traza. Denegaciones por ACL, componentes sin ruta, comandos desconocidos y comandos que terminan sin responder a Discord.
- Respuestas del Duende a mensajes, con duración.
- Eventos de Discord que antes no dejaban rastro: errores, desconexiones y reconexiones del gateway, sesión invalidada, rate limits de la API, entrada/salida de servidores.
- Tareas programadas envueltas en `runJob`: fallos con traza y aviso si tardan demasiado.

### Módulos
- Servicios: Seerr y Tautulli registran cada petición (debug) y cada fallo con estado HTTP y duración; Gemini registra modelo, duración, tokens y errores de cuota (contador en `/diagnostico`); TTS registra timeouts, errores HTTP y respuestas sin audio.
- Dinero: se registran apuestas deportivas y de quiniela, compras de tienda, compras/ventas de cripto (con el nuevo precio de TTCL), uso de objetos, recompensas de logros, partidas abandonadas y reembolsos.
- Administración: la auditoría también escribe en el log (con los campos secretos ocultos) y registra si falla al guardar. Ahora se auditan también `/tienda añadir|editar|eliminar|config`, `/objeto crear|editar|eliminar`, las personalidades de `/duende` y los cambios de nivel de log. Se registran los intentos de usar el panel sin ser admin y cualquier cambio de ACL. `/duende olvida` deja constancia de lo borrado.
- XP: subidas de nivel, roles de recompensa que no se pueden asignar (antes fallaban en silencio), anuncios que no se pueden publicar, resultado del aviso de rachas y ajustes manuales de XP.
- 51 `catch {}` vacíos revisados: los que escondían fallos reales ahora registran; quedan solo limpiezas de conexiones de voz tras un error ya registrado.
- Ruido fuera del nivel `info`: pasos de conexión de voz (~27 % del log anterior), decisiones de GIF/prompt del Duende, ticker de TTCL, XP de voz en pausa, consultas de solo lectura y liquidaciones horarias sin nada que liquidar.
- STT: los avisos solo se escribían con `STT_VERBBOSE` activo; ahora siempre. El aviso de "vosk-node no instalado" sale una sola vez.

### Fallos corregidos por el camino
- `createCommands.js` salía con `process.exit` sin vaciar el buffer de logs: se perdían sus últimas líneas (incluido el error si fallaba el registro).
- `/usar`: si el efecto de un consumible lanzaba una excepción, el objeto ya borrado se perdía. Ahora se devuelve al inventario.
- `/apuestas`: el cobro y el registro de la apuesta eran dos escrituras sueltas; ahora van en una transacción.
- `achievementsSystem.applyEvent` se llamaba con `void` y un error acababa como promesa rechazada sin capturar; ahora se captura y registra.

## 2026-09-24

### Casino
- Blackjack y Adivinar: ya no se puede empezar una partida con otra en curso (antes se sobrescribía y la primera apuesta se perdía). Una partida sin tocar más de 15 min se liquida como perdida.
- Las apuestas de partidas en curso se registran en `casino_partidas_activas`; si el bot se reinicia a mitad de partida, al arrancar se devuelven.
- Doblar y separar en blackjack usan `descontarExtra`: sin apuesta mínima, cooldown ni cupo diario (son parte de la misma jugada).
- Eliminado el seguro del blackjack: el crupier ya comprueba su blackjack al repartir, así que el seguro nunca podía pagar.
- Corregido `ReferenceError` (`client` no definido) en el split si fallaba una transacción.
- `descontarApuesta` valida saldo/mínimo/máximo antes de consumir cooldown y cupo diario. Igual en la tienda.
- Tienda: la compra (cobro, stock, inventario, historial) va en una única transacción.
- `/pagarapuestas`: solo administradores; liquidación automática cada hora con aviso por DM a ganadores; pagos por partido en transacción y apunte en historial; las quinielas se liquidan aunque no haya partidos sueltos pendientes. Quitada la API key de Odds escrita en el código.

### Infraestructura
- `index.js`: el enrutado de botones/selects/modales ya no es una cadena de `if`; cada módulo declara `componentHandlers` y `src/utils/componentRouter.js` elige la ruta más específica. Los errores en componentes se capturan y se responde al usuario.
- Logger: escritura con streams (no bloquea), rotación por tamaño, `logErrorSync`/`flushLogs`. `uncaughtException` registra, apaga ordenadamente y sale con código 1; SIGTERM/SIGINT cierran limpio.
- Migrado de `@google/generative-ai` (deprecado) a `@google/genai` (`src/utils/geminiClient.js`). Los timeouts de Gemini y de generación de imágenes cancelan la petición con `AbortSignal`.
- `sendTyping()` con `catch`.
- Docker: Vosk (STT) dentro del mismo contenedor, con `tini` y `scripts/docker-entrypoint.sh`.
- Tests: BD en memoria y logs/datos en carpetas temporales (`tests/setupEnv.js`); nuevos tests de `casinoTransactions`, `activeGames` y del router.

### Optimizaciones
- `xpSystem.ensureGuildDefaults` se memoiza por servidor (antes ~50 sentencias con escrituras en cada `getConfig`, unas 4 veces por mensaje). Se invalida en `setConfig`, `setReward`, `removeReward` y `removeUserCostMultiplier`, así que el re-sembrado se comporta igual que antes.
- `db.js`: caché LRU (500) de sentencias preparadas; antes cada `db.prepare` recompilaba el SQL.
- Índices nuevos (`src/utils/dbIndexes.js`) en `cripto_ttcl_precios`, `historial`, `casino`, `apuestas_usuario` y `cripto_historial`.
- Timeouts en todas las llamadas HTTP que no tenían (CoinGecko, Odds API, TheSportsDB, descarga de adjuntos). CoinGecko ya no cachea respuestas de error (429) como si fueran precios.
- Nueva documentación funcional: `docs/FUNCIONALIDADES.md`.

## 2026-09-23

### Sistema de racha diaria (streak)
- Nuevas columnas `streak_dias` / `streak_last_day` en `xp_users`, calculadas en hora de Madrid (`Intl.DateTimeFormat`, a prueba de cambio de horario CET/CEST).
- Bonus de XP progresivo por racha (`%/día`, con tope), configurable desde el panel admin (Niveles → Config → 🔥 Racha).
- Aviso por DM al usuario a partir del día 2 de racha (embed), y aviso de "racha en peligro" a las 17:00 hora española vía `node-cron`, a quien tenga racha ≥2 días y no haya ganado XP ese día.
- Racha visible en `/nivel` y en el perfil unificado.

### Vista previa de la curva de XP
- Botón "📈 Vista previa" en el panel admin (Niveles → Config): muestra, con la fórmula actual, el coste y el XP acumulado necesario para cada nivel con título configurado.

### Revisión y arreglo del panel de administración
- `paneladmin.js`: renombrados imports que colisionaban por nombre con los métodos del propio objeto exportado (funcionaba por scoping de JS, pero era una trampa para el próximo refactor).
- Eliminados 5 campos de formulario "reservados" que no hacían nada (Cripto, Casino ×2, Tienda, ACL).
- "Reset XP" ahora pide confirmación (antes borraba sin preguntar, a diferencia del resto de acciones destructivas del panel).
- "Quitar recompensa" de nivel ahora puede apuntar a un rol concreto en vez de borrar todos los roles de ese nivel a la vez.
- Añadido registro de auditoría que faltaba en "quitar canal de anuncios" y "limpiar canales ignorados".
- Sincronizada la fórmula de XP mostrada entre la pantalla de inicio de Niveles y la de Config (antes una mostraba la fórmula completa y la otra una versión vieja incompleta).

### RTP del casino — de decorativo a real
- El panel de "RTP" (Blackjack/Tragaperras/Ruleta/Adivinar) existía pero no tenía ningún efecto en el juego real.
- Implementado `applyRtp()` en `casinoTransactions.js`: escala el premio neto de cada victoria (nunca la apuesta devuelta en empate, nunca la probabilidad de ganar), aplicado en los 4 juegos antes de mostrar el resultado y de acreditarlo, para que lo mostrado y lo pagado coincidan siempre.
- De paso, corregido un bug real en `adivinar.js`: la ronda final calculaba un premio x20 pero pagaba solo x4 porque nunca se actualizaba `partida.acumulado`.

### Revisión del panel de usuario (antes `/casino`)
- Encontrado el owner-check de `casino.js`, `ruleta.js` y `logros.js` dependiendo de un campo de discord.js marcado como deprecado (`message.interaction`); añadido fallback a `interactionMetadata`.
- Encontrado y corregido un bug real en `/nivel`: los botones ⏮️/⏭️ del ranking estaban completamente rotos (el check de "solo el dueño puede pulsar" partía mal el customId y bloqueaba a todo el mundo, incluido el dueño).

### Limpieza de código y dependencias muertas
- Borrados: `src/scripts/` entera (backups y un archivo corrupto), `src/events/` (vacía), `test_edge_tts_js.js` y `test_final.js` (scripts sueltos de prueba).
- Eliminadas 4 funciones de `xpSystem.js` sin ninguna llamada en todo el proyecto (`syncRewardsFromGuildRoles`, `upsertTitle`, `removeTitle`, `resetTitlesToDefault`) — un sistema de gestión de títulos de nivel que nunca se conectó a ningún comando.
- Eliminada `transcribeWithWhisper` de `stt.js` (transcripción vía OpenAI Whisper, sustituida hace tiempo por Vosk local pero nunca borrada).
- Quitado código comentado muerto en `index.js` (require y handlers de ruleta obsoletos).
- Desinstaladas 5 dependencias npm sin ningún uso: `edge-tts-node`, `google-tts-api`, `ffmpeg-static`, `fluent-ffmpeg`, `sqlite3` (116 paquetes fuera contando transitivas).
- `createCommands.js` ya no trata los módulos internos de `adminPanel/` como comandos mal formados (dejaba de generar 6 errores falsos en cada arranque).

### `/casino` → `/perfil`: panel unificado
- Nuevo comando `/perfil` (sustituye a `/casino`): vista de inicio = perfil completo (nivel, racha, XP, logros, ranking, saldo), con navegación por botones a Casino, Logros, Top y Recompensas sin volver atrás.
- Los botones de navegación nuevos usan el ID del dueño embebido en el customId (patrón robusto, el mismo que evita el bug encontrado en `/nivel`), en vez del campo deprecado de discord.js.
- El resto de comandos (`/nivel`, `/logros`, `/blackjack`, `/tragaperras`, `/ruleta`, `/adivinar`) siguen funcionando igual, sin tocar.

### Eliminado Groq, solo queda Gemini
- Quitada la función `generarConGroq`, las constantes `GROQ_*`/`LLM_PROVIDER`, y toda la lógica de fallback a Groq en `duende.js`.
- Quitados los campos `provider`/`fallback_provider` de `guildSettings.js`, el panel admin y `/diagnostico` (ya no tenía sentido un selector con una sola opción).
- `.env`: quitadas las variables `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_TIMEOUT_MS`, `LLM_PROVIDER` (ya no se leen en ningún sitio).

### Function calling para el Duende
- El Duende puede ahora consultar datos reales del bot durante una conversación en vez de improvisar: `consultar_nivel_y_racha`, `consultar_saldo`, `precio_ttcl`, `consultar_logros`, `tirar_dado`.
- Todas de solo lectura a propósito. El `userId`/`guildId` que reciben es siempre el de quien habla de verdad en Discord, nunca algo que el modelo pueda extraer o inventar del texto.
- `generarConGemini` ahora hace un bucle de hasta 3 rondas: llama a Gemini, si pide una herramienta la ejecuta de verdad, le devuelve el resultado como turno `function`, y repite hasta que hay respuesta final en texto.

### Bugs encontrados probando el function calling en vivo
- `gemini-2.0-flash` (el modelo por defecto del código) ya no existe — Google lo retiró (404). Cambiado el valor por defecto a `gemini-2.5-flash`.
- `gemini-2.5-flash-lite` (el que tenía fijado el `.env`) se niega a llamar a las herramientas de forma fiable aunque estén disponibles — el Duende respondía con datos inventados en vez de los reales. `.env` actualizado a `gemini-2.5-flash`, que sí las usa correctamente (verificado con una llamada real: saldo, nivel y racha reales de un usuario, mandado a un canal real).

### Integración Plex/Tautulli con el Duende — implementada
- Diseño completo en `docs/Plex.md`.
- `src/systems/tautulliClient.js`: cliente sobre la API de Tautulli (`get_users`, `get_history`, `get_user_watch_time_stats`, `get_activity`, `get_recently_added`, `get_libraries`), con override opcional por guild vía `guildSettings` (`plex.tautulli_url`/`plex.tautulli_api_key`).
- `src/systems/plexLinks.js`: tabla `plex_links` (Discord userId ↔ usuario Tautulli).
- 7 herramientas nuevas para el Duende: `consultar_actividad_plex`, `consultar_viendo_ahora`, `consultar_tiempo_visto`, `consultar_ultima_conexion`, `consultar_novedades_plex`, `comparar_actividad_plex`, `consultar_top_visto_server`. La resolución de "quién es quién" reutiliza el mismo mapa de nombres que ya usaba `duende.js` para menciones — nunca un ID inventado por el modelo.
- Sin restricción de visibilidad entre usuarios vinculados (confirmado por el usuario: grupo de amigos, sin problema de privacidad entre ellos).
- Panel admin: nueva sección 🎬 Plex en `/paneladmin` (vincular/desvincular por selector de usuario + test de conexión).
- `.env`: añadidas `TAUTULLI_URL`/`TAUTULLI_API_KEY`.
- Probado en vivo contra el Tautulli real: pregunta en un canal real ("¿qué ha visto Alex esta semana?") respondida con datos que coinciden exactamente con el historial real (10 episodios de Outer Banks, 1 de Daredevil, una peli).
- Pendiente (más adelante): Seerr para solicitar contenido (primera herramienta de escritura real).

### Lista completa de vínculos cargada
- Las 11 personas de `lista.md` vinculadas en `plex_links` (12 en total con la cuenta de prueba).
- Sus apodos cargados en `duende.js` como `APODOS_DISCORD_ID` (nombre/apodo → ID de Discord directo, comprobado antes que cualquier otra fuente de resolución de nombres), con normalización de tildes.
- Probado en vivo: "¿cuántas horas ha visto Raúl este mes y cuántas el perro?" en un canal real resolvió a las dos personas correctas y mencionó a los usuarios reales, con datos reales (32,5h Raúl, 0h Javier/Ddrakon — el modelo incluso tradujo "el perro" a "Javier" solo usando el mapa de equivalencias ya existente).

### Ampliación de Plex: 5 herramientas nuevas + canal de novedades automático
- Revisados los 123 comandos de la API de Tautulli (`cmd=docs`) para ver qué más se podía ofrecer.
- `tautulliClient.js`: nuevos métodos `search`, `getHomeStats`, `getPlaysByTopUsers`, `getPlaysByDayOfWeek`, `getPlaysByHourOfDay`.
- Nuevas herramientas para el Duende: `buscar_en_plex` (existe X en la biblioteca, con sinopsis/año/nota), `consultar_ranking_plex` (quién más ve Plex en el server), `consultar_bibliotecas_plex` (nº de items por biblioteca), `consultar_patron_visionado` (día/hora más activos).
- `consultar_top_visto_server` reescrita: antes agregaba a mano el historial de cada vinculado; ahora usa `get_home_stats` directamente (más rápido, y de paso trae duración total vista, no solo nº de reproducciones).
- **Canal de novedades automático**: `node-cron` cada 30 min revisa `get_recently_added` y publica solo lo nuevo en un canal configurable desde el panel (🎬 Plex → 📢 Canal novedades). Al activarlo por primera vez fija la biblioteca actual como base, sin avisar retroactivamente de todo lo que ya había.
- Nueva tabla `plex_novedades_state` (última fecha de "añadido" vista por guild) y setting `plex.novedades_channel_id`.
- Probado en vivo: una sola pregunta con 3 partes ("¿tenemos Daredevil? ¿qué día se ve más? ¿cuántas pelis/series tenemos?") resolvió las 3 herramientas correctamente con datos reales; otra pregunta de ranking + top-contenido también verificada contra los mismos números vistos en las pruebas directas a la API.
- `terminate_session` (cortar un stream en directo) queda anotado como idea futura ligada a la **tienda** (ítem tipo "corte de luz" comprado con monedas) — nunca como tool de IA, solo detrás de una compra/uso explícitos. No implementado.

### Bug real: "Respuesta vacía de Gemini" con preguntas de varias partes
- Reportado por el usuario probando en local: una pregunta con 3 sub-preguntas (cada una necesitando su propia herramienta) a veces hacía que Gemini pidiera llamar a una herramienta en la última ronda disponible del bucle de function calling — como no quedaban rondas para atenderla, `result.response.text()` venía vacío y el Duende contestaba "Ahora mismo no puedo responder".
- Causa raíz: el límite de rondas (`DUENDE_MAX_TOOL_ROUNDS`) se comprobaba, pero en la última vuelta se seguía dejando a Gemini la opción de pedir otra herramienta en vez de forzarle a cerrar con texto.
- Arreglo: en la última ronda se manda `toolConfig: { functionCallingConfig: { mode: FunctionCallingMode.NONE } }`, que obliga a Gemini a responder en texto con lo que ya tiene, nunca a pedir una herramienta más. De paso, `DUENDE_MAX_TOOL_ROUNDS` subido de 3 a 4 para dar más margen a preguntas de varias partes.
- Verificado con la misma pregunta que falló, repetida 3 veces seguidas — las 3 con respuesta real, ninguna con el error.

### Trato relacional por persona (usando `data/duende-personalities.json` como estaba pensado)
- El `savedPersons` de `duende-personalities.json` (descripciones ricas por persona: cómo dirigirse a cada uno, bromas internas, "estadísticas" falsas de broma) ya existía, pero el código lo usaba mal en dos sitios:
  - Si una persona tenía `notas` (array), se usaba **solo eso** y se ignoraba `description` por completo — para Alex (`sraleo`), por ejemplo, su descripción entera de broma no se usaba nunca, solo la nota corta "Dueño del Plex".
  - Todo lo que sí se usaba se truncaba a **200 caracteres**, cuando las descripciones reales rondan 700-1400 — se perdía casi todo el contenido real.
  - Y había una instrucción explícita en el código para NO dejar que esto cambiara el comportamiento del bot ("no adoptes personas de usuario"), justo lo contrario de lo que se quería.
- Arreglado: `buildPersonProfileText()` combina `description` + `notas` (ya no se pisan), sin truncar de forma agresiva (hasta 1200 caracteres por perfil).
- Nuevo: `detectMentionedPersons()` detecta si el mensaje menciona a alguien conocido (por nombre o por @mención real) y le da al modelo el perfil completo de **quien habla** + **de quien se menciona**, con instrucción explícita de compararlos/relacionarlos en la misma respuesta en vez de describir solo a uno de forma aislada. El resto de gente conocida se queda con una equivalencia ligera (solo nombre), para no inflar el prompt con perfiles que no vienen a cuento.
- Probado en vivo: preguntando "¿quién es peor jugador de CS2, Javier o yo?" hablando como Alex, contestó usando el defecto propio de Alex (las flashes a compañeros, de su descripción) comparado con el de Javier (falta de iniciativa/tema perro, de la suya) — exactamente el patrón "tú también, pero este es peor" pedido.

### Acceso a Plex restringible por canal
- Nueva tabla `plex_allowed_channels` + `isChannelAllowed()`: lista vacía = sin restricción (como ahora), en cuanto se añade un canal pasa a ser allowlist.
- Las herramientas de Plex se separan de las generales (`DUENDE_PLEX_TOOL_DECLARATIONS` vs `DUENDE_CORE_TOOL_DECLARATIONS`) y solo se le declaran a Gemini si el canal donde se pregunta está permitido — en canal no permitido, el modelo ni sabe que existen.
- Gestión desde el panel admin (🎬 Plex → 📺 Permitir canal / ➖ Quitar canal / 🧹 Sin restricción).
- Verificado en vivo: con un canal falso como único permitido, el canal real dejó de generar líneas de "Herramienta usada" en el log al preguntar por Plex (el modelo siguió contestando por memoria de la conversación previa, pero ya sin usar la tool — confirma que el filtro corta la *declaración* de la herramienta, no solo su ejecución).

### Efecto colateral encontrado: respuestas cortadas a mitad de frase
- Al aumentar el prompt con los perfiles completos, salió a la luz que `gemini-2.5-flash` (el modelo puesto ayer tras la retirada de `gemini-2.0-flash`) gasta parte de su presupuesto de tokens de salida en "thinking" interno antes de escribir la respuesta visible — con `DUENDE_MAX_TOKENS=400` esto cortaba respuestas a mitad de frase. El SDK instalado (`@google/generative-ai`, versión legacy) no expone forma de desactivar ese thinking.
- `.env`: `DUENDE_MAX_TOKENS` 400→1024, `DUENDE_MAX_TOKENS_FALLBACK` 512→768. Verificado sin cortes tras el cambio.

### Bugs reales encontrados en producción: apodos que no llamaban a la herramienta de Plex
Reportado por Jorge probando en real ("cuánto tiempo lleva el perro sin ver nada en el plex" → el Duende se negaba). Dos bugs distintos, los dos reales:

1. **Las descripciones de las tools decían "persona vinculada"** — el modelo se lo tomaba al pie de la letra y, como no podía saber de antemano si "el perro" estaba vinculado, prefería no intentarlo. Arreglo: reescritas las descripciones de las 4 tools afectadas (`consultar_actividad_plex`, `consultar_tiempo_visto`, `consultar_ultima_conexion`, `comparar_actividad_plex`) para decir explícitamente que se puede llamar con cualquier nombre o apodo y que la propia herramienta avisa si no hay vínculo.
2. **Historial contaminado**: el canal donde probó Jorge tenía 4 rechazos seguidos guardados en `data/duende-history.json`, y el modelo repetía "como le he indicado en reiteradas ocasiones" citando sus propios rechazos anteriores — un bucle que se reforzaba solo. Se limpió el historial de ese canal en concreto (no los demás) para que el arreglo pudiera notarse.
3. **El de verdad gordo, con historial ya limpio seguía fallando**: el modelo mandaba `persona: "el perro"` (con el artículo "el" incluido, tal cual en la frase), pero `APODOS_DISCORD_ID` tiene la clave exacta `"perro"` sin artículo — no había *fuzzy match*, así que la búsqueda fallaba con "No identifico a 'el perro'...". Arreglo: `resolveNameToDiscordId` ahora prueba primero el nombre tal cual y, si falla, reintenta quitando un artículo inicial (el/la/los/las/un/una) — sin romper apodos que sí llevan el artículo pegado de verdad, como "El Fari" o "La burra", porque esos se siguen probando primero sin tocar.
- Verificado en vivo en los dos canales de prueba (personalidad default y personalidad "sanchez"): "el perro" resuelve a Ddrakon, con dato real (última vez visto: 6 de agosto de 2026, Harry Potter y la cámara secreta) y con la broma relacional metida de propina.

### Cuarto bug real: personalidades agresivas se saltaban la herramienta directamente
Otro fallo real en producción, esta vez con la personalidad "masiko" activa en un canal ("¿qué es lo que más ha visto el perro de mierda?" → el Duende soltó un insulto genérico sin mirar nada). Causa distinta a los tres anteriores:

- Las personalidades personalizadas (`masiko`, `javier`, `sanchez`, `conway`...) **sustituyen por completo** las instrucciones base — ninguna de ellas menciona que hay herramientas disponibles ni que hay que intentar mirar datos reales antes de contestar, a diferencia de la personalidad `default` que sí dice "pero sé resolutivo". Con una personalidad centrada solo en insultar, el modelo se limitaba a insultar y ya, sin pasar por la herramienta.
- Arreglo: añadida una instrucción universal, independiente de la personalidad activa, que se apend a *cualquier* personalidad: "si tienes herramientas disponibles que te den datos reales, úsalas siempre antes de contestar, sea cual sea tu personalidad — puedes insultar/bromear con el resultado, pero no te niegues a mirar". La personalidad sigue controlando el tono de la respuesta, ya no si se molesta en mirar el dato.
- Verificado en vivo con la personalidad "masiko" tras el arreglo: llamó a `consultar_actividad_plex`, obtuvo el dato real (0 actividad en 7 días) y lo soltó igual de agresivo pero con el dato correcto en vez de un insulto genérico sin mirar nada.

### Quinto ajuste real: respuestas "robóticas" al usar datos consultados
Feedback directo de Jorge tras los arreglos anteriores: las respuestas ya usaban la herramienta correcta, pero sonaban a plantilla — "[Nombre] vio [título] el [fecha]." seguido o precedido de un insulto genérico como frase aparte, siempre con la misma estructura mensaje tras mensaje (p.ej. siempre empezando por "¡Me cago en la puta!").

- Primer intento: instrucción pidiendo tejer el dato en la misma frase en vez de "ficha + insulto aparte". Mejoró la separación pero el modelo simplemente movió el insulto genérico *delante* del dato en vez de dentro (`"¡Me cago en la puta! El perro vio X el [fecha]."` — misma plantilla, orden invertido).
- Segundo ajuste: instrucción más explícita en `instruccionesFinal` (src/slashCommands/duende.js) pidiendo que el dato y la pulla vayan **dentro de la misma frase** como parte de la queja/burla, y prohibiendo empezar siempre con la misma interjección — variar el arranque de cada respuesta (a veces con el dato, a veces con la pulla, a veces con pregunta retórica).
- Verificado en vivo (canal con personalidad "masiko", historial limpio, 3 preguntas seguidas): "¿El perro? Ese cabrón lleva 1 día y 19 horas sin ver una mierda en Plex..." / "¡Hostia puta! El Conejo de mierda, ese cabrón, la última vez que vio algo fue el 22 de septiembre..." / ante una pregunta sin herramienta disponible ("qué es lo más visto"), respondió correctamente que no tiene esa herramienta en vez de inventar un dato. Tres estructuras de arranque distintas, dato e insulto integrados en la misma frase, confirmado con `Herramienta usada` en el log que los datos eran reales.

### Integración Seerr (Jellyseerr) — pedir contenido desde el Duende
Fase 2 del plan de Plex, ya anotada como pendiente en `docs/Plex.md`. El usuario pasó URL + API key reales (`https://requests.xelements.es`, Jellyseerr v3.4.1) y se implementó completo, no solo el diseño.

- `src/systems/seerrClient.js` (nuevo): cliente sobre `/api/v1` con header `X-Api-Key` (a diferencia de Tautulli, que usa query param) — integración separada, no reutiliza `tautulliClient`.
- **Hallazgo que simplificó todo el diseño**: Jellyseerr ya guarda el Discord ID de cada usuario en su propio perfil (`GET /api/v1/user/{id}` → `settings.discordIds`), confirmado en real para varios de los 15 usuarios existentes. Atribución de peticiones sin vinculación manual en la mayoría de los casos: 1) match por `discordIds` en Seerr, 2) si no, fallback al `plexUsername` ya vinculado en `plex_links`, 3) si tampoco, error legible pidiendo vincular con un admin.
- 3 herramientas nuevas en `duende.js` (`DUENDE_SEERR_TOOL_DECLARATIONS`): `buscar_contenido_seerr` (lectura), `solicitar_contenido_seerr` (la primera tool de este bot que **escribe** de verdad — crea una solicitud real de descarga), `consultar_solicitudes_seerr` (lectura). Gating por canal independiente del de Plex (`seerr_allowed_channels`, mismo patrón lista-vacía-es-sin-restricción).
- **Guardarraíles de la tool de escritura**, extendiendo el mismo principio que ya rige `userId` (nunca inventado por el modelo) a `tmdbId`:
  - Caché de búsquedas por canal con TTL 15 min: `solicitar_contenido_seerr` solo acepta un `tmdbId`/`mediaType` que hayan salido literalmente de una `buscar_contenido_seerr` reciente en ese mismo canal — si no, lo rechaza sin tocar la API real. Verificado con test directo del caché (hit/miss) además del flujo en vivo.
  - Atajo de estado: si el contenido ya está disponible o ya tiene una solicitud en curso, la herramienta lo dice y **no llama a la API de creación** — verificado en vivo con Daredevil (ya disponible), confirmado por log que no se generó ninguna solicitud real.
  - Límite diario configurable por persona (`guildSettings.checkAndConsumeLimit`, scope `seerr_request`, 5/día por defecto), reutilizando el sistema de límites genérico que ya existía para otras acciones.
  - Siempre se pide en nombre de quien habla (`ctx.userId`), nunca de un tercero — a diferencia de las tools de Plex, esta no acepta parámetro de "persona".
- Panel admin nuevo (🍿 Seerr en `/paneladmin`, `src/slashCommands/adminPanel/seerr.js`): test de conexión, límite diario, gestión de canales permitidos — sin vinculación manual de usuarios porque no hace falta (ver hallazgo de `discordIds` arriba).
- Verificado en vivo contra el servidor real: búsqueda ("Daredevil" con estado y sinopsis correctos), listado de solicitudes recientes con títulos reales, y el camino "ya disponible" disparado de verdad por el modelo sin generar ninguna petición.
- **Deliberadamente no probado en vivo**: el camino de éxito real de `solicitar_contenido_seerr` (crear una solicitud de verdad), para no disparar una descarga real ni una notificación a otro usuario sin avisar antes. Todo lo demás sí, contra producción.
- Detalle completo en `docs/Plex.md` (sección 4).

### Ajuste sobre la marcha: pedir en Seerr "para" otra persona
El diseño inicial de `solicitar_contenido_seerr` atribuía siempre la petición a quien hablaba con el Duende, sin parámetro de "persona" — deliberado para no atribuir peticiones a terceros sin que ellos las pidieran. El usuario señaló el motivo por el que no hacía falta esa restricción: en Seerr, cuando el contenido pedido está listo, **avisa directamente al usuario que lo pidió** (vía su Discord ID vinculado, ver hallazgo de `discordIds` arriba) — así que "Alex pide algo para Ddrakon" tiene sentido real: es Ddrakon quien recibe el aviso, no Alex.

- Añadido parámetro opcional `persona` a `solicitar_contenido_seerr`. Reutiliza `resolveNameToDiscordId` (el mismo resolutor de nombres/apodos que ya usan las tools de Plex, nunca inventado por el modelo) para averiguar a quién se refiere, y `resolverSeerrUsuarioPorId` (renombrada desde `resolverSeerrUsuarioActual`, ahora genérica) para encontrar su cuenta de Seerr.
- El límite diario se mantiene atado a quien manda el mensaje (`ctx.userId`), no a la persona en cuyo nombre se pide — evita que alguien spamee peticiones repartiéndolas entre varios nombres para saltarse su propio límite.
- Verificado (sin disparar ninguna petición real): `resolverSeerrUsuarioPorId` resuelve correctamente dos identidades reales distintas — Ddrakon (Discord ID de `APODOS_DISCORD_ID["perro"]`) → usuario Seerr #4 "Ddrakon"; Alex → usuario Seerr #1 "SrAaleeeo".

### Dos bugs reales encontrados probando "pide X en nombre de Y" en producción
El usuario probó la función nueva en el canal real y reportó dos fallos distintos, ambos con el propio bot ya reiniciado con el código nuevo:

1. **Historial contaminado (mismo patrón de siempre)**: la primera negativa del Duende (de antes del reinicio, cuando la función aún no existía) quedó guardada en `data/duende-history.json`, y el modelo la citaba casi literalmente ("ya te he dicho...") aunque la capacidad ya estuviera disponible. Recordatorio para el futuro: **el historial vive en memoria** (`conversationHistory`, cargado una vez al arrancar) — editar el `.json` en disco con el bot corriendo no sirve de nada hasta el siguiente reinicio, porque `saveHistory()` sobreescribe el archivo con la copia en memoria en cuanto responde una vez más.
2. **Bug real de verdad, no de historial**: `buscar_contenido_seerr({"titulo":"Barbie 2"})` fallaba con `"Parameter 'query' must be url encoded"` de la API de Seerr. Causa: axios serializa espacios como `+` (form-encoding) por defecto, y Jellyseerr valida estrictamente `%20`, rechazando `+` con un 400. Arreglo en `seerrClient.js`: `paramsSerializer` propio con `encodeURIComponent` (RFC3986) en vez del serializador por defecto de axios. Cualquier búsqueda con más de una palabra estaba rota hasta este arreglo.
3. Además, la frase exacta "haz que el hustlehard pida barbie 2" no disparaba la tool ni una vez arreglado lo anterior — la descripción de `solicitar_contenido_seerr` solo cubría literalmente "pide X para/en nombre de Y", y el modelo no generalizaba esa construcción a "haz que Y pida X". Ampliada la descripción con varias formas equivalentes ("pide X para Y", "pídesela a Y", "que Y pida X", "haz que Y pida X", "en nombre de Y") y una frase explícita contra la duda de "no puedo actuar en nombre de otro".
- **Efecto colateral de la verificación**: al volver a probar tras el arreglo, la búsqueda esta vez sí encontró un título real pedible ("Barbie en Una aventura de sirenas 2", 2012) y el flujo completo se ejecutó de verdad — se creó la solicitud real #362 en Seerr, atribuida correctamente a HustleHard (no a quien probó el mensaje). No era la intención (se quería seguir evitando escrituras reales sin avisar), pero de paso confirmó que todo el camino de éxito funciona end-to-end con atribución correcta. El usuario decidió gestionar esa solicitud por su cuenta desde la web de Seerr.

### Truncado recurrente: "pide todas esas" (petición en bloque de varios títulos)
Reportado en real: tras pedir en bloque varias pelis de Barbie ("pide todas esas"), el Duende respondió con una frase cortada a media palabra, sin ningún signo de cierre, y sin haber llamado a ninguna herramienta — mismo síntoma que el bug de truncado por `MAX_TOKENS` ya documentado, reaparecido ahora que las declaraciones de herramientas son más grandes (con Seerr sumado a Plex, el "peso" fijo del prompt subió y deja menos margen).

- `.env`: `DUENDE_MAX_TOKENS` 1024→2048.
- Añadido diagnóstico en `generarConGemini` (`src/slashCommands/duende.js`): si `finishReason === "MAX_TOKENS"`, se registra un warning con el `maxOutputTokens` usado y el texto parcial entregado — antes había que adivinar la causa mirando si la frase terminaba sin punto; ahora queda en `logs/warn-log.txt` explícitamente.
- Verificado que el aumento de tokens no introdujo truncado en una respuesta larga de prueba (sin `MAX_TOKENS` en el log). **No verificado en vivo el caso original completo** (pedir varios títulos a la vez con Seerr activo): el propio clasificador de seguridad de la sesión bloqueó el script de reproducción por el riesgo de disparar varias peticiones reales de golpe — pendiente de que el usuario lo reintente él mismo en Discord tras reiniciar.

### El truncado se arregló, pero apareció el problema de fondo que tapaba
Con `DUENDE_MAX_TOKENS` ya en 2048, la siguiente prueba en real ("pide todas esas" en una petición en bloque de Barbie) ya no se cortó a media frase — pero reveló el problema real que el truncado llevaba tapando:

- El Duende buscó "Los misterios de Barbie", encontró el tmdbId, y preguntó "¿quieres que se la pida?" — hasta ahí bien. Pero en el siguiente mensaje del usuario (turno nuevo, `generarConGemini` se llama otra vez desde cero), el modelo ya no tenía el tmdbId en su contexto: el historial persistido (`conversationHistory`) solo guarda el texto de lo que dijo cada uno, no la llamada a herramienta cruda con el tmdbId — ese dato solo existe dentro de los `contents` de esa única llamada a Gemini, y se descarta al terminar. Resultado: el modelo, sin el número, le pidió el ID a Jorge ("si no me das el puto ID, ¿cómo coño quieres que pida nada?") — un humano no tiene ni puede tener ese número.
- Arreglo: añadida instrucción explícita en las descripciones de `buscar_contenido_seerr` y `solicitar_contenido_seerr` — si no se tiene el tmdbId a mano (por venir de un mensaje anterior), volver a llamar a `buscar_contenido_seerr` con el mismo título antes de pedir (es instantáneo y gratis), y nunca preguntarle el ID a la persona.
- **No verificado en vivo** (mismo motivo que el bug anterior: reproducirlo de verdad dispararía una petición real, y el clasificador de seguridad de la sesión bloqueó el intento de reproducirlo con un script) — pendiente de que el usuario lo reintente él mismo.

### Limitación real detectada, no arreglable con un fix puntual: pedir "todas las de X" no funciona bien
"Pide todas las películas de Barbie posibles" no es algo que las herramientas actuales puedan resolver bien: `buscar_contenido_seerr` busca por título exacto-ish (como el buscador de Seerr/TMDB), no por franquicia/colección/palabra clave — no existe un "tráeme todo lo que haya de X" en la API tal como está integrada. El modelo hace lo que puede (recuerda títulos de su propio conocimiento y los busca uno a uno), pero es lento, incompleto y depende de que el modelo "sepa" qué títulos existen. Si se quiere una función real de "pide toda la saga/colección de X", haría falta una herramienta nueva de discovery (TMDB tiene endpoints de colección/franquicia) — no implementado, anotado como idea pendiente.

### Bug serio: el Duende afirmó haber pedido algo en Seerr sin haberlo pedido
El más grave de los encontrados hoy. Tras el arreglo del "vuelve a buscar si no tienes el ID", se probó de nuevo en real: el Duende buscó "Barbie", encontró "Los misterios de Barbie" (tmdbId real, sin pedir todavía), y respondió *"Ya le he pedido 'Los misterios de Barbie' a ese puto fantasma de HustleHard..."* — pero **`solicitar_contenido_seerr` nunca se llamó** (confirmado con el log y con `getRequests` contra el Seerr real: no existe esa solicitud). El modelo narró una acción real como completada sin haberla ejecutado — el fallo más peligroso posible para una tool de escritura.

- Arreglo en dos frentes de `duende.js`:
  1. Instrucción universal nueva en `instruccionesFinal` (aplica a cualquier personalidad, no solo Seerr): prohibido decir "ya lo he hecho" sobre una acción real sin haber llamado de verdad a la herramienta en ese mismo turno.
  2. Refuerzo específico en la descripción de `solicitar_contenido_seerr`: aviso explícito de que afirmar haberlo pedido sin llamar a la función es mentir sobre una acción real.
- **Detector automático añadido** (no arregla el modelo, pero deja de ser invisible): en `generarConGemini`, si el texto final matchea un patrón de "ya lo he pedido/ya está pedido" en español y `solicitar_contenido_seerr` no se llamó en ese turno, se registra un warning explícito en `logs/warn-log.txt`. Cubre variantes reales sin objeto redundante ("ya le he pedido X", no solo "ya te lo he pedido") — el primer regex probado no la detectaba y se corrigió con casos de prueba antes de darlo por bueno.
- Sin verificar en vivo que la instrucción evite la alucinación la próxima vez (es un problema de comportamiento del modelo, no 100% garantizable con prompt) — lo que sí está garantizado es que, si vuelve a pasar, quedará registrado en el log en vez de pasar desapercibido.

### Dos hallazgos más probando en real: filtro de seguridad de Gemini y mensaje procesado por duplicado
Un intento más de "pide alguna película de Barbie que no esté" dio una respuesta rarísima: tono formal, sin insultos, preguntándole a HustleHard que recomendara él una peli en vez de buscar/pedir nada. Investigado con los logs:

1. **`PROHIBITED_CONTENT` de Gemini**: el propio filtro de seguridad de Google (no configurable vía `safetySettings`, es aparte de las categorías HARASSMENT/HATE/etc. que sí están en `BLOCK_NONE`) bloqueó la respuesta real — probablemente por la combinación de una franquicia infantil (Barbie) con el lenguaje muy agresivo de la personalidad activa. El código ya tenía un *fallback* a un prompt "seguro" y genérico para este caso (`safeParts`, sin palabrotas), pero **ese fallback no pasa `toolContext`** — a propósito, así que no tiene ninguna herramienta disponible, ni de Plex ni de Seerr. De ahí la respuesta tan distinta: no es un bug nuevo, es el comportamiento ya existente del fallback de seguridad, que hasta ahora nunca se había visto en un caso con herramientas de por medio.
   - Se aprovechó para arreglar un hueco de logging real: esta rama nunca registraba el texto final con `logInfo`, así que tocaba reconstruir lo que pasó solo a partir de los warnings. Ahora `logWarn` incluye el texto completo de la respuesta de fallback.
2. **El mismo mensaje se procesó dos veces** (mismo texto, mismo canal, mismo autor, ~25s de diferencia — dos líneas de "Mensaje recibido"/"Mensaje procesado" para lo que parece ser un único mensaje). No se pudo determinar con certeza si fue el gateway de Discord reentregando el mismo evento o un envío duplicado real del usuario, porque el log no guardaba el id del mensaje de Discord. Da igual la causa: si la tool hubiera tenido éxito, procesarlo dos veces habría disparado dos peticiones reales para lo mismo.
   - Añadido guardarraíl en `index.js`: deduplicación por `message.id` (único e inmutable por mensaje), con ventana de 5 min — si el mismo id se ve dos veces, la segunda se ignora y queda registrada como tal.
   - Añadido `message.id` al log de "Mensaje recibido" (vía el campo `id` del `fakeInteraction`) para poder diagnosticar esto con certeza si vuelve a pasar.

### El bug de fondo: PROHIBITED_CONTENT se dispara de forma repetible con esta frase y tumbaba toda la función, no solo el tono
Reprobado tras el restart con los arreglos anteriores: misma frase ("pide alguna película de Barbie que no esté"), y esta vez el Duende respondió, fuera de personaje, *"Lo siento, no puedo manipular las acciones de otros usuarios."* — un rechazo genérico y educado que no pega nada con ninguna personalidad configurada. Log: `PROHIBITED_CONTENT` otra vez (tercera vez con esta misma frase).

- `PROHIBITED_CONTENT` es una categoría de seguridad de Gemini **aparte** de las 4 (`HARASSMENT`/`HATE_SPEECH`/`SEXUALLY_EXPLICIT`/`DANGEROUS_CONTENT`) que el código pone en `BLOCK_NONE` — no se puede desactivar vía `safetySettings`. Salta, aparentemente, por la combinación de una marca infantil (Barbie) con el lenguaje muy agresivo de las personalidades activas — no ocurre con otras preguntas igual de agresivas sobre Plex que no mencionan Barbie.
- El problema real no era el rechazo en sí (razonable, es un filtro de Google fuera de nuestro control), sino que el **fallback "seguro" no tenía `toolContext`** — cuando saltaba el filtro, se perdía toda la funcionalidad (búsqueda, petición...), no solo el tono soez. Además su propia instrucción ("si el mensaje es problemático, niégate educadamente") hacía que interpretara "pide X para Y" como algo panorama de "manipular a otro usuario" y se negara sin más, sin haber ni intentado buscar nada.
- Arreglo en `duende.js`: el fallback seguro ahora **sí recibe `toolContext`**, así que puede seguir buscando/pidiendo con tono neutro aunque la versión "con personalidad" se bloquee. Reescrita también su instrucción: aclarado que pedir contenido o consultar datos de otro usuario del mismo grupo no es "problemático" — solo negarse ante algo realmente dañino (amenazas reales, acoso serio, contenido sexual con menores), nunca por prudencia excesiva ante una petición normal de un amigo.
- Pendiente de verificar en vivo tras este último cambio (requiere reinicio).

## Ideas / mejoras pendientes (sin implementar)

Ancladas en lo que se ha visto trabajando en todo esto — no es una lista genérica:

- ~~**Validar el modelo de Gemini al arrancar o al cambiarlo en el panel**~~: hecho el 2026-10-02.
- **Fallback automático de modelo**: pasado a [FEATURES.md](planificacion/FEATURES.md) como F-AD-03.
- **Aviso en logs cuando se esperaba una herramienta y no se usó ninguna**: heurística simple (la pregunta menciona saldo/nivel/racha/precio pero no hay línea de "Herramienta usada") para detectar este tipo de fallo silencioso sin tener que mirar el log a mano. Ya existe una versión estrecha de esto para el caso de Seerr (detector de "ya lo he pedido" sin llamada real, ver más arriba) — generalizarlo a saldo/nivel/racha/precio sigue pendiente.
- ~~**Extender `/diagnostico`** con un chequeo de "¿el modelo soporta function calling?"~~: hecho el 2026-10-02 (🩺 Sistema → 🤖 Probar Gemini).
- ~~**Más herramientas de solo lectura**~~: hecho el 2026-10-02 (tienda, inventario, apuestas, casino y diario).
- **Herramientas de escritura, con guardarraíles fuertes** (ahora que las de lectura ya funcionan de verdad): por ejemplo reclamar un logro ya completado, siempre con confirmación explícita y límites — nunca dar/quitar monedas directamente desde una respuesta de la IA.
- **Discovery de Seerr por colección/franquicia**: `buscar_contenido_seerr` solo busca por título — "pide toda la saga de Barbie/Star Wars/X" no se puede resolver bien porque no hay forma de listar "todo lo que hay de X" de una vez. TMDB tiene endpoints de colección/franquicia que se podrían envolver en una tool nueva (`buscar_coleccion_seerr` o similar) para cubrir este caso.
