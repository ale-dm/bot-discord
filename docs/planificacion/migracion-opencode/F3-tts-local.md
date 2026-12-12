# F3 — TTS local

Parte de la [migración a OpenCode](../MIGRACION_OPENCODE.md). Después de esta fase, `/tts`, las respuestas habladas
del Duende y la prueba de voz del panel usan una TTS local (Supertonic 3 + sherpa-onnx), sin coste por carácter.

- **Rama:** `feature/<issue>-tts-local` desde `developer`.
- **Depende de:** F0 (TTS probada en el contenedor, licencia de los pesos, tabla de voces) y, solo por el orden de las
  migraciones (100 → 101), de la F1.
- **Migración:** 101.
- **Estimación:** 1-2 días.

## API que hay que conservar

`src/services/geminiTts.js` (250 líneas) exporta `getGeminiTtsAudioStream`, `synthesizeSpeech(text, { voice, … })`
(devuelve un WAV en `Buffer`), `pcmToWav`, `GEMINI_TTS_VOICE`, `modeloActual` y `__test.reiniciar`. Lo usan
`commands/voz/tts.js:12`, `services/duende/voz.js:12`, `adminPanel/sistema.js:220`, `scripts/voz-test.js:17` y
`liveVoz/constantes.js:3` (solo `GEMINI_TTS_VOICE`).

## Ficheros nuevos

| Fichero | Contenido |
|---|---|
| `src/services/tts/local.js` | Carga el addon de sherpa-onnx y el modelo una vez (perezoso); `sintetizar(texto, { voz, velocidad, pasos })` → muestras PCM; trocea por frases |
| `src/services/tts/trabajador.js` | `worker_threads` con una cola: una síntesis a la vez, sin bloquear el bucle de eventos de Discord |
| `src/services/tts/index.js` | La misma API que `geminiTts.js` (con alias de nombres hasta la F6); usa `pcmToWav` y `TTS_TIMEOUT_MS` |

## Pasos

1. Dependencia: añadir el paquete de sherpa-onnx para Node que haya validado la F0 (con `npm install`, que actualiza
   `package.json` y el lock). Si no hay paquete y se usa el addon suelto, va en `vendor/` y se documenta.
2. **Modelo:** según la licencia de los pesos (F0):
   - si se puede redistribuir: capa propia en el `Dockerfile` que lo descarga a `/app/models/supertonic-3`, como ya
     se hace con el modelo de Vosk;
   - si no: volumen de solo lectura y `TTS_LOCAL_MODEL_DIR`, documentado en `DEPLOY.md`.

   Nunca rutas de otros proyectos (`/docker/volumes/openbot-data/…`) ni de `/tmp`.
3. `tts/local.js`, `tts/trabajador.js` y `tts/index.js`. Variables: `TTS_LOCAL_MODEL_DIR`, `TTS_LOCAL_VOICE`,
   `TTS_LOCAL_SPEED`, `TTS_LOCAL_STEPS`, `TTS_TIMEOUT_MS`.
4. `src/services/geminiTts.js` pasa a ser `module.exports = require("./tts")` hasta la F6; así no cambian sus 5
   llamadores ni `liveVoz/constantes.js`.
5. **Voces:**
   - `systems/duende/perfiles/personalidades.js:17`: `VOCES` pasa a las voces locales elegidas en la F0, con un nombre
     legible para cada una;
   - `paneles/duende.js:154-163` (menú `duendepanel_voz`) ya lee `perfiles.VOCES`: solo cambian las etiquetas;
   - `commands/voz/tts.js:148-161`: opciones de voz nuevas y descripción sin «Charon»; añadir `setMaxLength` al texto
     con el límite que aguante la TTS local. Cambiar opciones obliga a **volver a registrar los comandos** al
     desplegar;
   - `DUENDE_TTS_VOICE`: valor por defecto, la voz local elegida. Si en `.env` hay una voz de Gemini, se traduce con
     la misma tabla que la migración 101.
6. **Migración `src/core/migrations/101_voces_tts_local.js`:** `UPDATE duende_personalidades SET voz = ?` según la
   tabla de la F0 (Puck, Kore, Charon, Fenrir, Algenib, Sulafat, Despina → voz local); cualquier otro valor, `NULL`
   (= voz global). Idempotente.
7. `adminPanel/sistema.js` `probarVoz` (l.218-…): calcular los segundos con la cabecera real del WAV (frecuencia,
   canales, bits, y buscar el bloque `data`), no con 44 bytes fijos. Textos «Gemini TTS» → «TTS local».
8. `scripts/voz-test.js` (cierra E-17): quitar la comprobación de `GOOGLE_API_KEY` (l.66) salvo para `--duende`;
   imprimir el modelo y la voz locales en vez de `tts.GEMINI_TTS_MODEL` (l.78, no se exporta); salir tras el aviso de
   «WAV no válido» (l.90) para no leer `info.segundos` con `info` null (l.91, l.94).
9. `services/duende/voz.js:1, l.118`: comentarios «TTS local».
10. `.env.example` (l.55-61): bloque de TTS local; las `GEMINI_TTS_*` se borran (no tienen sustituto directo).

## Tests

- `geminiTts` (12) y `ttsCobertura` (21): simular `tts/local.js` (nunca cargar el modelo real en Jest); mantener los
  casos de cola, timeout, texto vacío y voz desconocida.
- `vozDuende`, `vozDuendeTope`: sin cambios esperados (simulan el stream).
- `duendeFase11` (l.557-578): las voces nuevas.
- Nuevo: caso de la migración 101 en `tests/migrations.test.js` (voz de Gemini, voz desconocida, `NULL`).
- Nuevo: `probarVoz` con un WAV de cabecera distinta de 44 bytes.
- `npm run check` en verde.

## Criterios de aceptación

- [ ] `/tts` lee un texto en un canal de voz con cada una de las voces nuevas.
- [ ] El Duende responde por voz sin que se note bloqueo en el resto del bot (comandos responden mientras habla).
- [ ] «Probar voz» del panel da la duración correcta.
- [ ] Las personalidades que tenían voz de Gemini tienen ahora su equivalente local.
- [ ] `node scripts/voz-test.js` funciona sin `GOOGLE_API_KEY` y no falla con un audio inválido.
- [ ] La imagen Docker arranca con el modelo disponible; el aumento de tamaño queda anotado en el PR.

## Documentación

`CHANGELOG.md`; `FUNCIONALIDADES.md` (`/tts` y voces del Duende); `DEPLOY.md` (migración 101, variables, modelo, volver
a registrar comandos); `.env.example`; `TAREAS.md` (prueba manual de `/tts` y de la voz del Duende); `ERRORES.md`
(cerrar E-17).

## Rollback

Desplegar la imagen anterior y volver a registrar los comandos. La migración 101 cambió las voces guardadas: restaurar
la copia de la BD previa o dejar `duende_personalidades.voz` en `NULL` con una migración nueva. Con la versión anterior
la TTS vuelve a fallar por la cuota de Gemini.
