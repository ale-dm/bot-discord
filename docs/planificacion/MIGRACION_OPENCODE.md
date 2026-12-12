# Migración de Gemini a OpenCode + TTS local

> **Estado:** plan **revisado el 2026-12-12** contra el código de `developer` (13b0fd8). No hay código cambiado
> todavía. Lo que depende de OpenCode (precios, IDs de modelo, endpoints, cabeceras) está **por confirmar en la F0**.
> **Objetivo:** quitar Google AI Studio/Gemini de El Duende: un solo proveedor de IA (OpenCode Console) para texto,
> embeddings e imágenes, TTS local para la voz y `/conversación` en mantenimiento hasta decidir su sustituto.
> **Ramas:** una por fase, `feature/<issue>-ia-…` desde `developer`, con PR contra `developer` (ver
> [CONTRIBUTING](../../CONTRIBUTING.md)). Nunca PR directo a `main`.
> **Planes de implementación:** [`migracion-opencode/`](migracion-opencode/README.md), uno por fase.

---

## 1. Resumen

Gemini no tiene cuota desde el **2026-10-27** (`402 RESOURCE_EXHAUSTED`): el chat del Duende, los nombres de los
trofeos de Plex, `/tts`, `/imagen` y `/conversación` están degradados. El resto del bot no depende de Gemini.

El código de IA está concentrado en dos ficheros (`src/services/duende/gemini.js`, el bucle de herramientas, y
`src/services/geminiClient.js`, el cliente con timeout y cuota), pero **54 ficheros JS de `src/` y `scripts/`** y **41
de `tests/`** nombran Gemini o su SDK, y otros 3 dependen de sus voces o del comando `/ia` retirado (inventario completo
en la sección 3).

**Recomendación (única, sustituye a la del PR #625):**

| Pieza | Destino | Fase |
|---|---|---|
| Texto, herramientas, visión, JSON | OpenCode **Console** (pay-as-you-go), API OpenAI-compatible | F1-F2 |
| Embeddings de notas | OpenCode Console `/embeddings`, 256 dimensiones | F2 |
| Imágenes | OpenCode Console, modelo no Google (Seedream 5.5 como candidato) | F4 |
| TTS (`/tts` y respuestas habladas) | Local: Supertonic 3 + sherpa-onnx, en un worker | F3 |
| `/conversación` (Gemini Live) | **En mantenimiento**; sustituto (pipeline local o GPT-Live) en otro plan | F5 |

Console y no Go: la documentación de Go lo orienta a agentes de código y no incluye imágenes, TTS ni realtime. Como
todo va por la misma API OpenAI-compatible, pasar a Go u OpenRouter es cambiar `LLM_BASE_URL` y la clave.

No hay rollback a Gemini mientras AI Studio siga sin crédito: el rollback es volver a la versión anterior del bot,
con la IA degradada como hoy (sección 9).

---

## 2. Por qué y con qué datos

- El 402 no es transitorio: la cuenta de AI Studio no tiene crédito.
- El PR #625 da cifras de producción (3-10 respuestas al día, 48 llamadas diarias del cron de trofeos, 53 imágenes y
  82 TTS en dos meses, 28 sesiones de `/conversación`). **No se pueden comprobar desde el repositorio**: se dan por
  orientativas y se vuelven a medir en la F0 con los logs.
- Lo comprobado en el repositorio (2026-12-12): 266 suites de Jest; `DUENDE_MAX_TOOL_ROUNDS` = 4; embeddings de 256
  dimensiones; `OPENAI_API_KEY` solo aparece en el logger; última migración, la **099**.

---

## 3. Inventario completo

`@google/genai` se importa en 9 ficheros: `services/duende/gemini.js:3`, `services/geminiClient.js:4`,
`services/duende/herramientas/{core,economia,plex,seerr}.js:1`, `services/duende/herramientas/imagen.js:4`,
`services/duende/liveVoz/conexion.js:14` y `services/duende/liveVoz/declaraciones.js:3`. En tests, lo simulan
`tests/geminiClienteCobertura.test.js:11` y `tests/alertas.test.js:6`.

### 3.1 Servicios (`src/services/`)

| Fichero | Qué hace con la IA | Fase |
|---|---|---|
| `geminiClient.js` | `getGenAI` (l.12), `isQuotaError` (l.25), `generateContentWithTimeout` (l.37, timeout y alerta de cuota; el texto de la l.68 menciona `/ia`), `getUsage` (l.78) | F1 (fachada), F6 (renombrar) |
| `duende/gemini.js` | `configuracionBase` (l.44), `turnoInicial` (l.88), `ejecutarHerramientas` (l.98), `comprobarBloqueo` (l.131), `textoFinal` (l.139), `generarConGemini` (l.155), `modeloDe` (l.205), `comprobarModelo` (l.224); `buildPromptFromParts`, `isGeminiProhibitedContentError` | F1 |
| `duende/herramientas/core.js`, `economia.js`, `plex.js`, `seerr.js`, `imagen.js` | 30 declaraciones (10 + 3 + 13 + 3 + 1) con `Type` de `@google/genai`; solo usan OBJECT, STRING y NUMBER | F1 |
| `duende/embeddings.js` | `models.embedContent`, `DUENDE_EMBEDDING_MODEL`, 256 dimensiones | F2 |
| `duende/imagenGemini.js` | REST `generateContent` con `IMAGE_GEN_MODEL`, referencias en `inlineData`; lee `GOOGLE_API_KEY` (l.7) | F4 |
| `duende/resumenCanal.js` | `generarConGemini` + reintento con prompt neutro si hay `PROHIBITED_CONTENT` | F1 (sin cambios si la fachada se mantiene) |
| `duende/chat/generar.js` | `pedirRespuestaGemini`: límite diario, `generarConGemini`, reintento seguro | F1 |
| `duende/chat/hablar.js`, `chat/contexto.js` | `GEMINI_MODEL`, `buildPromptFromParts`; comentarios sobre Gemini | F1 (import), F6 (textos) |
| `geminiTts.js` | TTS REST/Interactions; `GOOGLE_API_KEY` (l.17, l.197); voz por defecto `Charon`; `GEMINI_TTS_*` | F3 |
| `duende/voz.js` | `getGeminiTtsAudioStream`, `GEMINI_TTS_VOICE`, `DUENDE_TTS_VOICE` (l.19) | F3 |
| `duende/liveVoz.js` y `liveVoz/{captura,conexion,constantes,declaraciones,mensajes,resumen,sesion}.js` | Gemini Live por WebSocket; `colgar_llamada` como herramienta; `Modality` del SDK | F5 (aislar), F6 (borrar o reescribir) |
| `duende/mezclador.js` | Mezcla el audio de la tertulia para Gemini Live | F6 (con `liveVoz`) |

### 3.2 Sistemas, comandos, paneles y arranque

| Fichero | Qué hace con la IA | Fase |
|---|---|---|
| `systems/duende/config.js` | `GEMINI_MODEL`, `GEMINI_TIMEOUT_MS`, `GEMINI_FALLBACK_MODELS`, `DUENDE_*`; `GOOGLE_API_KEY` (l.2) | F1 |
| `systems/duende/modeloGemini.js` | Comprobación y cambio automático de modelo; respaldo por defecto `gemini-2.5-flash,gemini-2.5-pro` (l.15) | F1 |
| `systems/duende/espontaneo.js`, `recuerdosAuto.js`, `trabajo.js` | `generarConGemini(parts, { maxTokens, thinkingBudget: 0 })` | F1 (fachada) |
| `systems/duende/perfiles/notas.js` | Notas relevantes por embeddings | F2 (sin cambios de contrato) |
| `systems/duende/imagenes.js` | Cooldown y cuota de imágenes, timeout de la API | F4 |
| `systems/plexTrofeos/nombres.js` | `require` dentro de la función (l.20-21); `GOOGLE_API_KEY` (l.19, 86, 97); `responseMimeType` JSON, temperature 0,9, 8192 tokens, 45 s | F1 |
| `systems/plexTrofeos.js`, `plexTrofeos/{base,candidatos,sociales}.js`, `systems/plexHistorial.js` | Solo comentarios y topes de nombres pedidos a la IA | F6 (textos) |
| `systems/alertas.js` | `CATEGORIAS` (l.23-28), `categoriaDe` (l.31, `/^[a-z]+/`); alerta `gemini` | F2 (texto; el id se queda) |
| `systems/resumenAdmin.js`, `discord/mensajes/resumenSemanal.js` | `getUsage`, campo «🤖 Gemini» | F2 |
| `systems/guildSettings/definicion.js` | `alertas.tipos` por defecto `error,gemini,odds,backup` (l.99); `duende.model` | F2 (no cambia el id) |
| `adminPanel/sistema.js` | `getUsage` (l.10), campo (l.93-99), botón `paneladmin_sis_gemini` (l.39, l.272), `probarGemini` (l.208), `probarVoz` (l.218, supone cabecera WAV de 44 B) | F2, F3 |
| `adminPanel/sistemaAlertas.js` | Texto «Gemini sin cuota» (l.22, l.26) | F2 |
| `adminPanel/settings/modales.js` | `comprobarModelo`, `modeloDe`, `textoComprobacion` (l.31) | F2 |
| `commands/duende/imagen.js` | Lee `GOOGLE_API_KEY` (l.8); textos de error (l.149, l.209) | F1 (interruptor), F4 |
| `commands/voz/tts.js` | Opciones de voz de Gemini (l.152-161) | F3 |
| `commands/voz/conversacion.js` | Carga `liveVoz` (l.5) | F5 |
| `commands/duende/duende.js`, `discord/envios/recuerdos.js` | Solo comentarios | F6 |
| `index.js` | Aviso al arrancar sin `GOOGLE_API_KEY` (l.133-139) | F1 |
| `core/logger.js` | `SECRET_ENV_VARS` (l.56); `redact` (l.65-75) no oculta `Authorization: Bearer` (DT-28) | F1 |
| `core/migrations/015_plex_trofeos.js`, `019_duende_notas_vectores.js` | Comentarios; **no se editan** (migraciones aplicadas) | — |
| `paneles/duende.js` | Menú `duendepanel_voz` con `perfiles.VOCES` (l.154-163) | F3 |
| `systems/duende/perfiles/personalidades.js` | `VOCES` = Puck, Kore, Charon, Fenrir, Algenib, Sulafat, Despina (l.17) | F3 |
| `commands/general/ayuda.js` | Sigue listando `/ia` (l.18), que ya no existe (E-16) | Aparte |

### 3.3 Scripts y despliegue

| Fichero | Qué hace | Fase |
|---|---|---|
| `scripts/voz-test.js` | Prueba de TTS; `GOOGLE_API_KEY` (l.66); imprime `tts.GEMINI_TTS_MODEL`, que no se exporta (l.78); `info.segundos` con `info` null (l.94) (E-17) | F3 |
| `Dockerfile` | `node:22-bookworm-slim`, ffmpeg con libopus | F3 (modelo TTS) |
| `.env.example` | Bloques de Gemini (l.11-15), TTS (l.55-61) y Live (l.67-73); habla de `/ia` | F1, F3, F5 |
| `package.json` | `@google/genai` 2.30.0 | F6 |

### 3.4 Tests (`tests/`)

| Grupo | Ficheros | Fase |
|---|---|---|
| Cliente y modelo | `geminiClienteCobertura` (15 tests) y `alertas` (simulan `GoogleGenAI` con `jest.mock("@google/genai")`), `geminiModelo`, `modeloGeminiAutomatico` | F1 |
| Chat y herramientas | `duende`, `duendeEconomia`, `duendeEspontaneo`, `duendeFase11` (l.557-578, las 7 voces), `duendeGenerarCobertura`, `duendePanel`, `herramientasDuende`, `herramientasPlexCobertura`, `seerrHerramientasCobertura`, `tonoDuende`, `recuerdosAuto`, `trabajar` (l.102, `thinkingConfig`), `trabajarCobertura` | F1 |
| Plex | `plexTrofeos`, `plexTrofeosCasos` (l.414, `responseMimeType`), `migracion039Decadas` y 7 que borran `GOOGLE_API_KEY` como interruptor: `plexDuendeTrofeos`, `plexIdiomas`, `plexImportacion`, `plexPerfil`, `plexTautulliHttp`, `plexTrofeosCarga`, `plexTrofeosFechas` | F1, F2 |
| Embeddings | `notasEmbeddings` (4) | F2 |
| Panel y alertas | `adminFase12`, `alertas`, `resumenAdmin`, `guardiaPanel`, `logger` | F1, F2 |
| Imágenes | `imagenComandoCobertura` (19) | F4 |
| TTS | `geminiTts` (12), `ttsCobertura` (21), `vozDuende`, `vozDuendeTope` | F3 |
| Voz en directo | `liveVoz` (30), `tertuliaVoz` (3), `conversacionCobertura` (12), `guardia` (18; importa `liveVoz/sesion` en la l.8) | F5, F6 |

### 3.5 Variables de entorno

| Hoy | Después | Fase |
|---|---|---|
| `GOOGLE_API_KEY` (10 lecturas) | `OPENCODE_API_KEY`; `GOOGLE_API_KEY` como alias hasta la F6 | F1 |
| `GEMINI_MODEL`, `GEMINI_FALLBACK_MODELS`, `GEMINI_TIMEOUT_MS` | `LLM_MODEL`, `LLM_FALLBACK_MODELS`, `LLM_TIMEOUT_MS` (las antiguas como alias hasta la F6) | F1 |
| — | `LLM_BASE_URL` (por defecto, la de Console) | F1 |
| `DUENDE_EMBEDDING_MODEL` | `LLM_EMBEDDING_MODEL` | F2 |
| `IMAGE_GEN_MODEL` | `LLM_IMAGE_MODEL`; `IMAGE_GEN_COOLDOWN_MS`, `_DAILY_LIMIT`, `_MAX_RETRIES`, `_RETRY_BASE_MS` y `_TIMEOUT_MS` se quedan | F4 |
| `GEMINI_TTS_MODEL`, `_FALLBACK_MODELS`, `_STYLE`, `_TIMEOUT_MS`, `_TOTAL_TIMEOUT_MS` | `TTS_LOCAL_MODEL_DIR`, `TTS_LOCAL_VOICE`, `TTS_LOCAL_SPEED`, `TTS_LOCAL_STEPS`, `TTS_TIMEOUT_MS` | F3 |
| `DUENDE_TTS_VOICE` (por defecto `Charon`) | Se queda, con IDs de voz local | F3 |
| `DUENDE_LIVE_MODEL`, `_VOICE`, `_IDLE_DISCONNECT_MS`, `_MAX_DURATION_MS` | Sin uso mientras `/conversación` esté en mantenimiento; se borran en la F6 | F5, F6 |
| `DUENDE_MAX_TOKENS`, `_FALLBACK`, `DUENDE_TEMPERATURE`, resto de `DUENDE_*` | Se quedan | — |
| `GOOGLE_API_KEY_2` | No la usa el código; se quita de `.env` en producción | F6 |
| `OPENAI_API_KEY` | No se reutiliza; sale de `SECRET_ENV_VARS` en la F6 si sigue sin uso | F6 |

No se crea `LLM_PROVIDER`: no hay otro proveedor al que volver.

---

## 4. Datos guardados que cambian

| Dato | Problema | Solución | Migración |
|---|---|---|---|
| `duende_notas_vectores` (migración 019) | Vectores de `gemini-embedding-001`; no se pueden mezclar con los de otro modelo | Vaciar la tabla; se recalculan solos al pedir notas | **100** (F1) |
| `guild_settings` con `key = 'duende.model'` y valor `gemini-%` | Un servidor con modelo Gemini guardado seguiría pidiéndolo | Borrar esas filas: vuelven al modelo de `.env` | **100** (F1) |
| `duende_personalidades.voz` (migración 069) | Guarda voces de Gemini (`Puck`…) que la TTS local no conoce | Traducir con una tabla fija a voces locales, o `NULL` (= voz global) si no hay equivalente | **101** (F3) |
| `guild_settings` `alertas.tipos` (por defecto `error,gemini,odds,backup`) | Contiene el id `gemini` | **No se toca**: el id interno se queda y solo cambia el texto visible | — |

La última migración aplicada es la **099** (`099_poker.js`). Si otra rama añade una antes, se renumera en el momento
del PR. Las migraciones 015 y 019 no se editan aunque mencionen Gemini.

---

## 5. Arquitectura objetivo

```
src/services/ia/
├── config.js      iaConfigurada(), LLM_BASE_URL, clave, modelos, timeouts (alias de las variables antiguas)
├── cliente.js     fetch a /chat/completions y /embeddings: timeout, errores tipados, uso y coste
├── traductor.js   forma Gemini ⇄ forma OpenAI (mensajes, herramientas, respuesta)
├── esquema.js     Type y FunctionCallingConfigMode propios (sustituye a los de @google/genai)
└── imagen.js      generación de imágenes con el contrato { imageBuffer, mimeType } (F4)

src/services/tts/
├── index.js       misma API pública que geminiTts.js (stream y buffer)
├── local.js       carga Supertonic/sherpa-onnx y sintetiza
└── trabajador.js  worker_threads: la síntesis no bloquea el bucle de eventos
```

- **F1, fachada:** `geminiClient.generateContentWithTimeout` conserva su firma y la forma de la respuesta de Gemini,
  pero por dentro llama a `ia/cliente.js` a través de `ia/traductor.js`. Así `duende/gemini.js`, sus 6 llamadores y
  casi todos los tests siguen igual; solo se reescriben `geminiClienteCobertura` y la parte de `alertas` que simula el
  SDK.
- **F6, renombrado:** `geminiClient` → `ia/`, `generarConGemini` → `generarTexto`, `geminiTts` → `tts/`, y se quitan
  los alias.
- `iaConfigurada()` es el único interruptor (sustituye a las 10 lecturas de `GOOGLE_API_KEY`).

### 5.1 Traducción de Gemini a OpenAI

| Gemini (hoy) | OpenAI-compatible | Nota |
|---|---|---|
| `systemInstruction` | `messages[0] = { role: "system" }` | |
| `contents[].parts[].text` | `messages[].content[] = { type: "text" }` | |
| `parts[].inlineData` | `{ type: "image_url", image_url: { url: "data:<mime>;base64,…" } }` | Visión: confirmar modelo en F0 |
| `role: "model"` | `role: "assistant"` | |
| `functionDeclarations` | `tools[] = { type: "function", function: { name, description, parameters } }` | Tipos en minúscula |
| `functionCall` / `functionResponse` | `tool_calls[]` / `{ role: "tool", tool_call_id }` | `arguments` llega como texto JSON |
| `toolConfig` modo `NONE` | `tool_choice: "none"` | Última ronda (la 4) |
| `maxOutputTokens`, `temperature` | `max_tokens`, `temperature` | |
| `thinkingConfig.thinkingBudget: 0` | `reasoning_effort` u omitirlo | Confirmar en F0 |
| `responseMimeType: "application/json"` | `response_format: { type: "json_object" }` | Confirmar en F0 |
| `safetySettings` | Se omite | |
| `promptFeedback.blockReason` / `PROHIBITED_CONTENT` | `finish_reason: "content_filter"` | Mismo mensaje de error para no tocar los reintentos |
| `usageMetadata` | `usage.prompt_tokens`, `completion_tokens`, coste si viene | `getUsage` mantiene su forma |
| 429 / `RESOURCE_EXHAUSTED` | 402 y 429 | `isQuotaError` |

### 5.2 Autenticación

`Authorization: Bearer <OPENCODE_API_KEY>` y un `User-Agent` propio. Cualquier cabecera de sesión o de caché que pida
OpenCode está **por confirmar en la F0**. Los modelos gratuitos de Console no se usan desde el bot.

---

## 6. Piezas

Cada pieza tiene su plan con ficheros, pasos, tests, criterios de aceptación y rollback:

| Pieza | Plan |
|---|---|
| Spike y decisiones | [F0](migracion-opencode/F0-spike.md) |
| Texto, herramientas, visión, nombres de Plex, modelo de respaldo, migración 100, logger | [F1](migracion-opencode/F1-texto-herramientas.md) |
| Embeddings, panel, alertas y resumen semanal | [F2](migracion-opencode/F2-embeddings-plex-panel.md) |
| TTS local, voces, `/tts`, `voz-test.js` | [F3](migracion-opencode/F3-tts-local.md) |
| `/imagen` y la herramienta `generar_imagen` | [F4](migracion-opencode/F4-imagenes.md) |
| `/conversación` en mantenimiento | [F5](migracion-opencode/F5-conversacion.md) |
| Borrar Gemini, renombrar, documentación | [F6](migracion-opencode/F6-limpieza.md) |
| Dependencias, Node 26, CI | [Aparte](migracion-opencode/DEPENDENCIAS.md) |

---

## 7. Fases

| Fase | Qué | Migración | Depende de | Estimación |
|---|---|---|---|---|
| F0 | Spike con clave de Console y decisiones abiertas | — | — | 0,5-1 día |
| F1 | Texto y herramientas con la fachada | 100 | F0 | 2-3 días |
| F2 | Embeddings, panel y alertas | — | F1 | 1 día |
| F3 | TTS local | 101 | F1 | 1-2 días |
| F4 | Imágenes | — | F1 | 1 día |
| F5 | `/conversación` en mantenimiento | — | F1 | 0,5 día |
| F6 | Limpieza | — | F2-F5 | 1 día |
| Aparte | Dependencias y Node | — | — | 1 día |

F2, F3, F4 y F5 son independientes entre sí y pueden ir en cualquier orden después de la F1. Las estimaciones son
orientativas.

---

## 8. Pruebas

- **Unitarias:** `ia/traductor.js` (ida y vuelta de cada fila de la sección 5.1), `ia/cliente.js` con `fetch`
  simulado (200, 401, 402, 404, 429, 5xx y timeout), `ia/esquema.js` y la TTS con el motor simulado.
- **Las de siempre:** las 266 suites en verde con `npm run check`; ningún test llama a una API real.
- **Migraciones:** `tests/migrations.test.js` cubre la 100 y la 101 sobre una BD en memoria con datos de ejemplo.
- **Manual en Discord:** cada fase añade sus pasos a [TAREAS.md](TAREAS.md).

---

## 9. Despliegue y rollback

- **Antes de cada fase:** `npm run db:backup`, variables nuevas en `.env` (ver [DEPLOY.md](../DEPLOY.md)).
- **Después:** vigilar 24 h los logs y las alertas de cuota.
- **Rollback:** desplegar la imagen anterior. Con migraciones:
  - la **100** solo borra datos recalculables (vectores) o que vuelven al valor por defecto (`duende.model`): no hace
    falta deshacerla;
  - la **101** cambia `duende_personalidades.voz`: si hay que volver atrás, restaurar la copia de la BD o dejar las
    voces en `NULL` (= voz global).
- **No hay rollback a Gemini** mientras AI Studio siga sin crédito: volver atrás deja la IA degradada como hoy.

---

## 10. Coste

Con las cifras orientativas de la sección 2 y los precios del PR #625 (por confirmar en la F0), el coste incremental en
Console es de **~1-5 $/mes**: texto ~1-4 $, embeddings < 0,05 $, imágenes < 1 $, TTS local 0 $. Antes de la F1 se fija
un límite de gasto en Console y se mantienen `DUENDE_DAILY_LIMIT` e `IMAGE_GEN_DAILY_LIMIT`.

---

## 11. Decisiones

**Tomadas en esta revisión (2026-12-12):**

1. **Console** para todo lo que va a OpenCode; Go solo como alternativa cambiando `LLM_BASE_URL`.
2. **Fachada en la F1** (sección 5) y renombrado en la F6, para no reescribir 40 tests de golpe.
3. **`iaConfigurada()`** como único interruptor; `GOOGLE_API_KEY` y `GEMINI_*` como alias hasta la F6.
4. El id de alerta **`gemini` se queda** (vive en `alertas.tipos` guardado por servidor); solo cambia el texto.
5. **Migraciones 100 y 101** para los datos guardados (sección 4); nada se borra a mano.
6. **`/conversación` en mantenimiento** en la F5, sin cargar `liveVoz`; su código y sus tests se borran o se reescriben
   en la F6. El sustituto (pipeline local o GPT-Live) es otro plan.
7. **Dependencias y Node en un PR aparte**, fuera de la migración.
8. Variables `OPENCODE_API_KEY`, `LLM_*` y `TTS_*`; ni `LLM_PROVIDER` ni reutilizar `OPENAI_API_KEY`.

**Abiertas (se cierran en la F0):**

1. Modelo de texto (DeepSeek V4.1 Flash como candidato) y de respaldo.
2. Modelo de imágenes (Seedream 5.5, Grok Imagine o FLUX) y endpoint exacto.
3. Modelo de embeddings y si admite `dimensions: 256`.
4. Licencia de los **pesos** de Supertonic 3 (el código es MIT): decide si el modelo va en la imagen Docker o en un
   volumen.
5. Voces locales para cada una de las 7 de Gemini (tabla de la migración 101) y voz por defecto.
6. Si `duende.model` por servidor se mantiene (con lista de modelos válidos) o se quita.

---

## 12. Fe de erratas del PR #625

| Lo que decía | Lo correcto |
|---|---|
| Recomendaba Go en §1, §12.1 y §13, y Console en §4.2, §6.6, §10 y la Fase 0 | Una sola recomendación: Console |
| «Análisis cerrado», con 8 decisiones pendientes | Plan revisado; decisiones abiertas en la sección 11 |
| «PR a `main`, como el resto del proyecto» | PR contra `developer` (CONTRIBUTING) |
| `/tts` y `voz.js` «no cambian» | `/tts` tiene las voces de Gemini como opciones (l.152-161), el panel y `personalidades.js` también, y `duende_personalidades.voz` las guarda: F3 + migración 101 |
| Rollback con `LLM_PROVIDER=google` | No hay Gemini al que volver; rollback = versión anterior |
| La F6 quita `@google/genai` con `/conversación` solo desactivada | `liveVoz` lo importa: hay que aislarlo (F5) y borrarlo o reescribirlo (F6) antes |
| La alerta `gemini` pasa a `ia-cuota` | El id vive en `alertas.tipos` guardado; se queda `gemini` |
| Borrar `duende_notas_vectores` «por si acaso» | Con la migración 100 |
| 29 herramientas | 30 (más `colgar_llamada` en `liveVoz`) |
| 49 archivos; 20 suites que simulan Gemini | 54 de `src/` y `scripts/`, 41 de tests; solo 2 simulan `GoogleGenAI` (`geminiClienteCobertura` y `alertas`) |
| Inventario sin `commands/duende/imagen.js`, `commands/voz/tts.js`, `index.js:133-139`, `definicion.js`, `modales.js`… | Sección 3 completa |
| Faltaban `DUENDE_EMBEDDING_MODEL`, `GEMINI_FALLBACK_MODELS`, `GEMINI_TTS_*`, `DUENDE_LIVE_*`, `IMAGE_GEN_*`, `DUENDE_TTS_VOICE` | Sección 3.5 |
| Supertonic «con licencia MIT» | El código sí; la licencia de los pesos está por confirmar |
| Rutas fuera del repositorio (`/docker/volumes/openbot-data/…`, `/tmp/opencode/voice-samples`) y `scripts/tts-local.js`, que no existe | Los scripts se crean en la F0 dentro del repositorio |
| Precios, IDs de modelo, endpoints y cabeceras como hechos | Por confirmar en la F0 |
| `GOOGLE_API_KEY_2` como variable del bot | El código no la usa |

---

## 13. Referencias

- OpenCode Console, modelos y precios: <https://opencode.ai/console/models>
- OpenCode Inference API: <https://opencode.ai/docs/console/api/inference/>
- OpenCode Go: <https://opencode.ai/docs/console/go/>
- `discord.js`: <https://github.com/discordjs/discord.js/releases>
- Node.js: <https://nodejs.org/en/about/previous-releases>
