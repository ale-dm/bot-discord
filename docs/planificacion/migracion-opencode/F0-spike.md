# F0 — Spike y decisiones

Parte de la [migración a OpenCode](../MIGRACION_OPENCODE.md). Sin cambios en el bot: solo dos scripts de prueba y la
documentación de resultados.

- **Rama:** `feature/<issue>-ia-spike` desde `developer`.
- **Depende de:** nada. **Bloquea:** F1-F5.
- **Estimación:** 0,5-1 día.

## Objetivo

Confirmar con llamadas reales lo que el plan da por supuesto y cerrar las decisiones abiertas de la sección 11.

## Pasos

1. Crear una clave de **OpenCode Console** y fijar un límite de gasto. Guardarla solo en `.env` local
   (`OPENCODE_API_KEY`); nunca en el repositorio.
2. Crear `scripts/ia-spike.js` (Node, `fetch` nativo, sin dependencias nuevas). Lee la clave y `LLM_BASE_URL` de
   `.env`, ejecuta cada prueba y escribe un resumen en la carpeta temporal del sistema (`os.tmpdir()`), no en la raíz.
3. **Texto:** el prompt real de `duende/chat/contexto.js` con 2-3 modelos candidatos. Medir latencia, tokens, coste
   (`usage`) y tono.
4. **Herramientas:** las 30 declaraciones de `herramientas/*.js` convertidas con el futuro `ia/esquema.js`. Probar al
   menos `consultar_saldo`, `consultar_nivel_y_racha`, `buscar_en_plex`, `solicitar_contenido_seerr` y
   `generar_imagen`, y una conversación de 5 rondas con `tool_choice: "none"` en la última.
5. **Visión:** una imagen en `image_url` con `data:` base64.
6. **JSON:** el prompt de `plexTrofeos/nombres.js` con `response_format: { type: "json_object" }`.
7. **Razonamiento:** qué campo sustituye a `thinkingBudget: 0` (`reasoning_effort` u omitirlo) y si la respuesta trae
   `reasoning_content`.
8. **Embeddings:** modelo candidato con `dimensions: 256`; comprobar la longitud del vector.
9. **Imágenes:** endpoint, payload y respuesta del modelo candidato; una edición con imagen de referencia; tiempo y
   coste.
10. **Errores:** forzar 401 (clave mala), 404 (modelo que no existe), 402/429 si se puede, y timeout. Anotar el
    cuerpo de cada error para `isQuotaError` y los mensajes.
11. **TTS local:** crear `scripts/tts-local.js` que carga Supertonic 3 + sherpa-onnx y escribe un WAV en
    `os.tmpdir()`. Probarlo **dentro del contenedor** del bot (`node:22-bookworm-slim`): formato del WAV (cabecera,
    frecuencia, canales), tiempo y CPU, y si bloquea el bucle de eventos (medir con un `setInterval`).
12. **Licencia:** leer la licencia de los **pesos** de Supertonic 3, no solo la del código.
13. **Voces:** escuchar las voces locales y elegir una para cada una de las 7 de Gemini (Puck, Kore, Charon, Fenrir,
    Algenib, Sulafat, Despina) y la voz por defecto.
14. **Datos de producción** (sobre una **copia** de la BD, nunca la real): cuántas filas tiene `duende_notas_vectores`,
    cuántas `guild_settings` con `duende.model` y qué valores, y qué voces hay en `duende_personalidades.voz`.
15. Medir el uso real con los logs: respuestas al día, llamadas del cron de trofeos, imágenes y TTS.

## Resultado

- `docs/planificacion/MIGRACION_OPENCODE.md`:
  - en la sección 5.1, quitar los «confirmar en F0» comprobados;
  - en la sección 11, pasar las decisiones abiertas a tomadas;
  - en la sección 10, poner el coste medido.
- Tabla de voces para la migración 101 (en [F3](F3-tts-local.md)).
- Los dos scripts quedan en `scripts/` con un comentario de uso; `ia-spike.js` se borra en la F6 si ya no hace falta.

## Criterios de aceptación

- [ ] Hay modelo de texto, de respaldo, de embeddings y de imágenes, con su endpoint, probados.
- [ ] Al menos 5 herramientas funcionan con el modelo elegido y el bucle termina en texto.
- [ ] Están documentados los cuerpos de error de 401, 404 y cuota.
- [ ] La TTS local funciona en el contenedor y se sabe si necesita un worker.
- [ ] La licencia de los pesos está clara.
- [ ] `npm run check` en verde (los scripts nuevos pasan ESLint).

## Documentación

`docs/CHANGELOG.md` y la sección 11 del plan. Sin cambios en `FUNCIONALIDADES.md` ni `DEPLOY.md`.

## Rollback

No aplica: no toca el bot.
