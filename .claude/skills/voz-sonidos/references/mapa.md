# Mapa de la voz

## Comandos (`src/commands/voz/`)

| Comando | Qué hace | Piezas |
|---|---|---|
| `/sonidos` (`sonidos.js`) | Panel público de sonidos en Components V2; también atiende los ids clásicos `sonido_*` de paneles ya publicados. | `panelSonidos/`, `systems/sonidos.js` y `systems/sonidos/` |
| `/voz` (`voz.js`) | Panel público en Components V2: estado de la estancia en voz y 🔌 Entrar, 📍 Elegir, +30 min, +2 h y Salir (sustituye a `/conectar`, con el permiso `voz`), ✍️ Decir (500 caracteres), 🔁 Repetir (la última lectura de `/voz` del servidor, en memoria y con caducidad), 📋 Cola privada, 🎵 Sonidos (publica `/sonidos`), 👂 Escuchar y 👂 Escuchar a… (escucha a una persona del canal, transcribe con Vosk y el Duende contesta por voz, con re-escucha durante `DUENDE_VOICE_ACTIVE_WINDOW_MS`), 💬 Conversación (solo con Live activado: modo, «solo con», tertulia y 📞 Colgar) y 🛡️ Guardia (privada: ponerla, moverla o dejarla; sustituye a `/guardia`). Atiende también los botones `conectar_*` antiguos y el aviso de salida. La voz entra en la cola de lecturas, origen `tts`. Ya no hay comandos `/escuchar` ni `/conversación`. | `paneles/voz/` (`panel.js`, `conexion.js`, `escuchar.js`, `conversacion.js`, `guardia.js`, `repintado.js`, `formularios.js`, `cola.js`), `systems/escucharVoz.js`, `systems/presencia.js`, `systems/guardia.js`, `systems/conectarVoz.js`, `services/stt.js`, `services/tts.js`, `systems/tts.js`, `systems/sonidos/reproduccion.js`, `systems/duende/vozAjustes.js`, `services/duende/liveVoz*`, `services/duende/mezclador.js` |

## Servicios

- `services/tts.js`: entrada única de la voz generada (`/voz` y respuestas del Duende); devuelve WAV. `TTS_PROVIDER`: `auto` (por defecto: Edge y, si falla, Gemini si hay `GOOGLE_API_KEY`), `edge` o `gemini`.
- `services/edgeTts.js`: voces de Edge (`VOCES_EDGE`, `EDGE_TTS_VOICE`, `EDGE_TTS_TIMEOUT`), gratis y sin clave.
- `services/geminiTts.js` (respaldo): `GEMINI_TTS_MODEL` (por defecto `gemini-3.8-flash-lite-tts`) y `GEMINI_TTS_FALLBACK_MODELS` (por defecto `gemini-3.8-flash-tts`); recuerda el último que funcionó. Los 3.x por la Interactions API (WAV), los 2.x por `generateContent` (PCM envuelto en WAV).
- `services/stt.js`: graba la siguiente intervención a un `.pcm` temporal y lo manda a `LOCAL_STT_URL` (Vosk, `http://127.0.0.1:5001/transcribe`). `STT_ONLY_USER_ID`, `STT_FIXED_USER_ID`, `STT_LISTEN_TIMEOUT_MS`.
- `services/notaDeVoz.js`: notas de voz del chat (hasta 60 s) → ffmpeg a WAV temporal → Vosk → el Duende contesta al texto.
- `services/duende/voz.js`: respuesta hablada del Duende; limpia el texto (emojis, enlaces, formato) y lo corta a `MAX_CARACTERES_VOZ = 200`. Si hay presencia en otro canal, no se mueve.
- `services/duende/liveVoz.js` (+ `liveVoz/`): `constantes.js` (modelo, voz, `IDLE_DISCONNECT_MS` 5 min, `MAX_DURATION_MS` 30 min, `FIN_TURNO_TERTULIA_MS`, palabra «duende»), `sesion.js` (una por servidor, ocupante `conversacion`), `conexion.js`, `captura.js`, `mensajes.js` (herramientas y «colgar»), `declaraciones.js`, `resumen.js` (resumen al colgar, solo en memoria).
- `services/duende/mezclador.js`: mezcla a 16 kHz mono 16 bits cada 20 ms; descarta lo más viejo si Gemini va lento.

## Sistemas

- `systems/presencia.js`: `actual(guildId)`, `esDePresencia(guildId, conexion)`, `alCambiar` para repintar los paneles, salida automática que espera a `ocupacion.esperaPendiente`.
- `systems/ocupacion.js`: `registrar`, `ocupado`, `esperaPendiente` (`REINTENTO_CORTO_MS` 10 s, `REINTENTO_LARGO_MS` 5 min).
- `systems/sonidos.js`: `listar`, alta y borrado (tabla `sonidos`), `reproducirArchivo`, `motivoNoSePuede`. `systems/sonidos/`: `reproduccion.js` (una conexión y un reproductor por servidor; suma sonidos y lecturas de `/voz`, con `retener`, `quitar` y `parar`), `mezcla.js` y `fuente.js` (varios a la vez), `ajustes.js`, `silencio.js` (hora de Madrid), `eventos.js` y `entrada.js` (sonidos automáticos), `favoritos.js`, `propuestas.js`, `directo.js` e `importar.js` (YouTube y MyInstants), `decir.js` (TTS desde el panel), `sonando.js` (lo que suena y lo último, con evento `cambio`), `orden.js`, `usos.js`, `xp.js`.
- `systems/tts.js`: cola de lecturas de `/voz` (#963, #964, #965), una por servidor, con id, autor, texto, estado y origen por lectura; suena por la mezcla de sonidos y sostiene la sesión entre frases. Al encolar una lectura de origen `tts` guarda la última en `systems/vozUltima.js` (#663, solo en memoria y con caducidad).
- `systems/vozUltima.js`: la última lectura de `/voz` por servidor (`guardar`, `obtener`, `CADUCIDAD_MS`), para 🔁 Repetir (#663).
- `paneles/voz/` y `systems/vozPanel.js`: panel `/voz` en Components V2 (#965, #969, #970, #971): `constantes.js`, `comun.js`, `panel.js` (payload público con estado), `conexion.js` (🔌 Entrar, 📍 Elegir, +30/+2 h, Salir y botones antiguos), `escuchar.js` (👂 Escuchar y 👂 Escuchar a…), `conversacion.js` (💬 Conversación y 📞 Colgar), `guardia.js` (🛡️ Guardia: menú privado para ponerla, moverla o dejarla), `repetir.js` (🔁 Repetir, #663), `repintado.js` (cambios de presencia y arranque), `publicar.js`, `formularios.js` (✍️ Decir, con la voz guardada), `miVoz.js` (⚙️ Mi voz: guardar o quitar la voz favorita, tabla `voz_favorita`, #698), `cola.js` (📋 Cola privada y ⏭️ Saltar) y `acciones.js`. La voz favorita por persona y servidor se valida en `systems/vozFavorita.js` (migración 116). `systems/escucharVoz.js` tiene el bucle de escucha y las comprobaciones de guardia y ocupación. El registro (tabla `panel_voz`, un panel por canal) vive en `systems/vozPanel.js`. Reutiliza `panelSonidos/v2.js` para el payload y comparte su cola con 🗣️ Decir.
- `panelSonidos/`: panel público de `/sonidos` en Components V2 (#857/#858/#859/#860/#861/#891): `constantes.js`, `lista.js` (filtrar, ordenar y paginar), `panel.js` (`pantallaPanel`), `acciones.js` (pulsar, azar, parar, página y categoría), `premiar.js` (XP propia), `repintado.js` (debounce y edición del panel), `enrutador.js` (`snd_*`), `publicar.js` (publica y registra el panel nuevo), `antiguos.js` (`sonido_play_<id>` suena, `sonido_publicar` publica el panel nuevo y el resto de ids anteriores avisa de panel antiguo), `registro.js` (tabla `panel_sonidos` propia), `v2.js` (ayudantes puros de V2), `myinstants.js` (vista de MyInstants, búsqueda, paginación, temporizador de 3 min, descarga única, restauración al arrancar y `pulsar` reutilizable) y `opciones/` (`menu.js` con estado, volumen, orden, categoría, tuyo y añadir; `entrada.js` Mi entrada, reutilizable con sistema e ids inyectables para #854; `favoritos.js` Favoritos con lista, selectores y «Llevar al panel»; `escuchar.js` Escuchar en privado con audio V2; `ranking.js` Más usados; `formularios.js` Decir y Proponer; `importar.js` YouTube y vista previa; `comun.js` avisos, pantallas privadas V2 y `usables`). De `paneles/` solo usa `menuPaginado.js` y `filas.js`; el modo aislado de ESLint le impide importar `commands/voz/sonidos` y mencionar la tabla `sonido_paneles`.
- `app/panelesSonidosAntiguos.js`: temporal (#891); al arrancar borra los mensajes registrados en `sonido_paneles`, sin publicar nada y conservando la fila si el fallo es pasajero. Sus propias sentencias SQL le permiten sobrevivir a que se borre el resto del panel clásico en #892; se quitará cuando se elimine la tabla.
- `systems/guardia.js`: la Guardia del Duende, una presencia sin temporizador que sobrevive a un reinicio (tabla `guardia_voz`).

## Panel admin

`src/adminPanel/sonidos.js` y `sonidosAjustes.js` (prefijo `paneladmin_sonidos_`): subir, borrar, categorías, volumen, roles, eventos y silencio.

## Imagen de Docker

El `Dockerfile` instala ffmpeg y un venv de Vosk con el modelo `vosk-model-small-es-0.42`; `deploy/docker-entrypoint.sh` arranca Vosk salvo `STT_ENABLED=0` (ver `despliegue-docker`).
