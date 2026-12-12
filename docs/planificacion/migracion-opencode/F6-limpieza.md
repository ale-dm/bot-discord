# F6 — Limpieza y despliegue final

Parte de la [migración a OpenCode](../MIGRACION_OPENCODE.md). Quita Gemini del código, de las dependencias y de la
documentación, y renombra lo que quedó con nombre de Gemini por la fachada.

- **Rama:** `feature/<issue>-ia-limpieza` desde `developer`.
- **Depende de:** F2, F3, F4 y F5 mergeadas y probadas en producción al menos una semana.
- **Migración:** ninguna (salvo la de `duende.model` si la F2 decidió quitarlo).
- **Estimación:** 1 día.

## Pasos

### Voz en directo

1. Si el plan del sustituto de `/conversación` no está aprobado: borrar `src/services/duende/liveVoz.js`,
   `liveVoz/` (7 ficheros) y `duende/mezclador.js` (solo lo usan `liveVoz/sesion.js` y `liveVoz/captura.js`), y los
   tests `liveVoz`, `tertuliaVoz` y `conversacionCobertura`.
2. `tests/guardia.test.js:8` y l.232: el caso que usa `comprobarInicio` comprueba que la guardia no bloquea
   `/conversación`; se borra o se reescribe contra el stub.
3. Si el sustituto ya está aprobado, reescribir `liveVoz` en su propio PR antes de esta fase; aquí solo se comprueba
   que no importa `@google/genai`.

### Dependencia

4. `grep -rn "@google/genai" src scripts tests` debe salir vacío; entonces `npm uninstall @google/genai`.
5. Quitar `getGenAI` de `geminiClient.js` (ya sin usos).

### Renombrado (sin cambiar comportamiento)

6. `src/services/geminiClient.js` → su contenido pasa a `src/services/ia/` (`generateContentWithTimeout` y `getUsage`
   se quedan donde los usan, con otro nombre si se quiere). Actualizar los imports de `duende/gemini.js:4`,
   `plexTrofeos/nombres.js:20`, `adminPanel/sistema.js:10`, `systems/resumenAdmin.js:15` y los tests.
7. `src/services/duende/gemini.js` → `src/services/duende/ia.js`; `generarConGemini` → `generarTexto`;
   `isGeminiProhibitedContentError` → `esContenidoBloqueado`. Llamadores: `chat/generar.js`, `chat/hablar.js`,
   `resumenCanal.js`, `espontaneo.js`, `recuerdosAuto.js`, `trabajo.js`, `adminPanel/sistema.js`,
   `adminPanel/settings/modales.js`, `systems/duende/modeloGemini.js` y `scripts/voz-test.js`.
8. `systems/duende/modeloGemini.js` → `modeloIa.js`; `geminiTts.js` e `imagenGemini.js` se borran (los llamadores
   importan `tts/` e `ia/imagen.js`).
9. `GEMINI_MODEL`, `GEMINI_API_KEY` y `GEMINI_TTS_VOICE` exportados → `LLM_MODEL`, `claveIa()`, `TTS_VOZ`.
10. Tests con nombre de Gemini: `geminiClienteCobertura` → `iaClienteCobertura`, `geminiModelo` → `iaModelo`,
    `modeloGeminiAutomatico` → `modeloIaAutomatico`, `geminiTts` → `ttsLocal`.
11. Comentarios que nombran Gemini en `plexTrofeos*.js`, `plexHistorial.js`, `chat/contexto.js`,
    `discord/envios/recuerdos.js`, `commands/duende/duende.js`. **No** en las migraciones 015 y 019.

### Variables

12. Quitar los alias `GOOGLE_API_KEY`, `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS`, `GEMINI_TIMEOUT_MS`,
    `DUENDE_EMBEDDING_MODEL`, `IMAGE_GEN_MODEL`; quitar `GOOGLE_API_KEY` y, si sigue sin uso, `OPENAI_API_KEY` de
    `SECRET_ENV_VARS` (`core/logger.js:56`); quitar `DUENDE_LIVE_*` si se borró `liveVoz`.
13. En producción: borrar de `.env` `GOOGLE_API_KEY`, `GOOGLE_API_KEY_2` y las `GEMINI_*`.
14. Borrar `scripts/ia-spike.js` si ya no hace falta.

## Comprobación final

```bash
grep -rniE "gemini|google_api_key|@google/genai" src scripts tests .env.example
```

Solo debe devolver: el id de alerta `gemini` (`alertas.js`, `definicion.js:99`, claves `gemini-cuota` y
`gemini-modelo:*`), el `customId` `paneladmin_sis_gemini`, las migraciones 015 y 019, y la migración 100/101.

## Tests

- Todos los renombrados; ningún test nuevo de comportamiento.
- `npm run check` en verde; `npm audit --omit=dev` sin high/critical nuevos.

## Criterios de aceptación

- [ ] `package.json` no tiene `@google/genai`.
- [ ] La comprobación final solo devuelve lo permitido.
- [ ] Smoke en Discord: chat con herramientas, `/imagen`, `/tts`, voz del Duende, panel de Sistema, resumen
      semanal, `/conversación` (mantenimiento).

## Documentación

`CHANGELOG.md`; `README.md` (requisitos: OpenCode en vez de Gemini); `FUNCIONALIDADES.md`; `DEPLOY.md` (variables
que se quitan); `.env.example`; `docs/planificacion/MIGRACION_OPENCODE.md` (estado: terminado); `SIGUIENTES_PASOS.md`;
`TAREAS.md` (smoke final).

## Rollback

Desplegar la imagen anterior a esta fase (la de la F5): tiene los alias y funciona igual.
