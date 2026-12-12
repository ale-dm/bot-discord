# F4 — Imágenes

Parte de la [migración a OpenCode](../MIGRACION_OPENCODE.md). Después de esta fase, `/imagen`, su botón «Otra
versión» y la herramienta `generar_imagen` del chat generan imágenes con el modelo de OpenCode que haya elegido la F0.

- **Rama:** `feature/<issue>-ia-imagenes` desde `developer`.
- **Depende de:** F0 (modelo, endpoint, payload y respuesta) y F1 (`ia/cliente.js`, `ia/config.js`).
- **Migración:** ninguna.
- **Estimación:** 1 día.

## Contrato que hay que conservar

`generateImageREST(prompt, images = [], signal)` (`src/services/duende/imagenGemini.js:62`) devuelve
`{ imageBuffer, mimeType }` y lanza `Error` con un texto que `mensajeDeErrorImagen` (`commands/duende/imagen.js:77`)
interpreta. `images` es `{ buffer, mime }[]` (referencias). La llama `systems/duende/imagenes.js:47` con
`AbortSignal.timeout(IMAGE_GEN_TIMEOUT_MS)`; `commands/duende/imagen.js:3` importa además `IMAGE_GEN_MODEL` e
`IMAGE_GEN_MAX_RETRIES`.

## Pasos

1. `src/services/ia/imagen.js`: `generarImagen(prompt, images, signal)` → `POST` al endpoint de la F0 con
   `Authorization: Bearer` (la clave **no** va en la URL, al revés que hoy en `imagenGemini.js:63`). Convierte la
   respuesta (`b64_json` o URL que haya que descargar) a `{ imageBuffer, mimeType }`. Conserva los reintentos con
   espera exponencial (`IMAGE_GEN_MAX_RETRIES`, `IMAGE_GEN_RETRY_BASE_MS`) solo para 429/5xx y respeta `signal`.
2. Referencias: si el modelo admite edición con imágenes, enviarlas como diga la F0; si no, ignorarlas con un
   `log.warn` y un aviso en la respuesta de `/imagen` («este modelo no usa imágenes de referencia»).
3. `src/services/duende/imagenGemini.js` pasa a reexportar `ia/imagen.js` con los mismos nombres
   (`generateImageREST`, `IMAGE_GEN_MODEL`, `IMAGE_GEN_MAX_RETRIES`) hasta la F6. `IMAGE_GEN_MODEL` sale de
   `LLM_IMAGE_MODEL` (alias `IMAGE_GEN_MODEL`).
4. `commands/duende/imagen.js`:
   - l.8: `iaConfigurada()` en vez de `GOOGLE_API_KEY`;
   - l.149: «❌ La IA no está configurada en el servidor.»;
   - l.209: el log dice el modelo real, no «Nano Banana»;
   - `mensajeDeErrorImagen` (l.77-96): añadir 402 a la rama de cuota y `content_filter`/moderación a la de filtros.
5. `herramientas/imagen.js`: solo el import de `esquema` (ya hecho en la F1); comprobar que la descripción no nombra
   Gemini.
6. `.env.example` (l.15): `LLM_IMAGE_MODEL` con el modelo elegido; `IMAGE_GEN_*` se quedan.

## Tests

- `imagenComandoCobertura` (19): simular `ia/imagen.js`; casos nuevos de 402, filtro de contenido y referencias
  ignoradas.
- Nuevo `tests/iaImagen.test.js`: `fetch` simulado con `b64_json`, con URL, 429 con reintento, 400 sin reintento,
  `signal` abortado.
- `npm run check` en verde.

## Criterios de aceptación

- [ ] `/imagen` genera una imagen; «Otra versión» genera otra con el mismo prompt.
- [ ] Una imagen con referencia funciona o avisa de que no se usa.
- [ ] El Duende genera una imagen con `generar_imagen` desde el chat.
- [ ] El cooldown y la cuota diaria (`systems/duende/imagenes.js`) siguen funcionando.
- [ ] La clave no aparece en ninguna URL ni en los logs.

## Documentación

`CHANGELOG.md`; `FUNCIONALIDADES.md` (`/imagen`); `DEPLOY.md` y `.env.example` (`LLM_IMAGE_MODEL`); `TAREAS.md` (prueba
manual de `/imagen`).

## Rollback

Desplegar la imagen anterior. Sin migración. Con la versión anterior `/imagen` vuelve a fallar por la cuota de Gemini.
