# F1 — Texto y herramientas

Parte de la [migración a OpenCode](../MIGRACION_OPENCODE.md). Después de esta fase, el chat del Duende, sus 30
herramientas, los resúmenes, los recuerdos, los mensajes espontáneos, `/trabajar`, la comprobación de modelo y los
nombres de trofeos de Plex van por OpenCode Console.

- **Rama:** `feature/<issue>-ia-texto` desde `developer`.
- **Depende de:** F0 (modelo, cuerpos de error, campo de razonamiento y `json_object` confirmados).
- **Migración:** 100 (ver paso 11).
- **Estimación:** 2-3 días.

## Enfoque: fachada

`generateContentWithTimeout(params, timeoutMs, label)` (`src/services/geminiClient.js:37`) **conserva su firma y
devuelve un objeto con la forma de la respuesta de Gemini**: `text`, `functionCalls[]` (`{ id, name, args }`),
`candidates[0].content`, `candidates[0].finishReason`, `promptFeedback` y `usageMetadata`. Por dentro traduce y llama a
OpenCode. Así no cambian `duende/gemini.js` (salvo imports), sus 6 llamadores ni casi ningún test.

`getGenAI` (l.12) se **queda como está** en esta fase: lo usan `duende/embeddings.js` (F2) y `liveVoz/conexion.js`
(F5).

## Ficheros nuevos

| Fichero | Contenido |
|---|---|
| `src/services/ia/config.js` | `iaConfigurada()`, `claveIa()` (`OPENCODE_API_KEY`, o `GOOGLE_API_KEY` como alias), `LLM_BASE_URL`, `LLM_MODEL` (alias `GEMINI_MODEL`), `LLM_FALLBACK_MODELS` (alias `GEMINI_FALLBACK_MODELS`), `LLM_TIMEOUT_MS` (alias `GEMINI_TIMEOUT_MS`) |
| `src/services/ia/esquema.js` | `Type` (`OBJECT: "object"`, `STRING: "string"`, `NUMBER: "number"`, más `ARRAY`, `INTEGER`, `BOOLEAN`) y `FunctionCallingConfigMode` (`AUTO`, `NONE`), con los mismos nombres que el SDK |
| `src/services/ia/traductor.js` | `aPeticion({ model, contents, config })` → cuerpo de `/chat/completions`; `aRespuesta(json)` → objeto con forma Gemini. Reglas: sección 5.1 del plan |
| `src/services/ia/cliente.js` | `chat(cuerpo, { timeoutMs, signal })` con `fetch`, `AbortSignal.timeout`, `Authorization: Bearer`, `User-Agent: el-duende`; lanza `Error` con `status` y el cuerpo del error |

Ninguno pasa de 400 líneas ni de 60 por función (ESLint).

## Pasos

1. **`ia/esquema.js`** y sustituir `require("@google/genai")` por `require("../../ia/esquema")` en
   `herramientas/core.js:1`, `economia.js:1`, `plex.js:1`, `seerr.js:1` e `imagen.js:4`, y por `require("../ia/esquema")`
   en `duende/gemini.js:3`. `liveVoz/declaraciones.js` no se toca (F5).
2. **`ia/traductor.js`**:
   - `config.systemInstruction` → mensaje `system`; `contents` → mensajes (`model` → `assistant`);
   - `inlineData` → `image_url` con `data:`;
   - partes `functionCall` → `tool_calls` (con `id`; si no viene, generar `call_<n>`); partes `functionResponse` →
     mensajes `tool` con `tool_call_id` = su `id` y `content` = `JSON.stringify(response)`;
   - `tools[].functionDeclarations` → `tools[]` de tipo `function` (los `Type` ya son minúsculas);
   - `toolConfig` modo `NONE` → `tool_choice: "none"`;
   - `maxOutputTokens`, `temperature`; `thinkingConfig` → lo que diga la F0; `responseMimeType: "application/json"`
     → `response_format: { type: "json_object" }`; `safetySettings` y `abortSignal` fuera del cuerpo;
   - respuesta: `text` = `message.content`; `functionCalls` = `tool_calls` con `args` = `JSON.parse(arguments)` (si no
     es JSON válido, `{}` y un `log.warn`); `finishReason`: `stop` → `STOP`, `length` → `MAX_TOKENS`, `tool_calls` →
     `STOP`, `content_filter` → `PROHIBITED_CONTENT`; `usageMetadata` con `promptTokenCount` y
     `candidatesTokenCount`.
3. **`ia/cliente.js`** y reescribir `generateContentWithTimeout` (l.37-76) para que use `traductor` + `cliente`. Se
   mantienen: los contadores de `usage`, el log de debug, el error `"<label> timeout tras <n>ms"` y la alerta.
4. **`isQuotaError`** (l.25): `status` 402 o 429, o el texto que haya dado la F0.
5. **Alerta de cuota** (l.61-69): la `clave` sigue siendo `gemini-cuota` (`categoriaDe` la clasifica como `gemini`);
   el título pasa a «🤖 IA sin cuota» y el detalle quita `/ia` y dice «OpenCode».
6. **Interruptor:** sustituir las lecturas de `GOOGLE_API_KEY` por `iaConfigurada()` / `claveIa()`:
   - `systems/duende/config.js:2` (`GEMINI_API_KEY` = `claveIa()`, mismo nombre exportado);
   - `index.js:137`;
   - `systems/plexTrofeos/nombres.js:19`, `86` y `97`.

   `commands/duende/imagen.js:8`, `imagenGemini.js:7`, `geminiTts.js:17/197` y `scripts/voz-test.js:66` se quedan con
   `GOOGLE_API_KEY` hasta la F3/F4, cuando cambia su cliente.
7. **Respaldo de modelo:** `systems/duende/modeloGemini.js:15` lee `GEMINI_FALLBACK_MODELS` con valor por defecto
   `gemini-2.5-flash,gemini-2.5-pro`. Pasa a leer `LLM_FALLBACK_MODELS` de `ia/config.js`, con modelos de OpenCode por
   defecto; si no, al arrancar cambiaría el `duende.model` de los servidores a un modelo de Gemini. Los textos de sus
   alertas (l.71, l.81) dicen «modelo de IA»; las claves `gemini-modelo:*` se quedan (categoría `gemini`).
8. **Mensajes:** `duende/gemini.js` `generarConGemini` (l.158) y `comprobarModelo` (l.226): «Falta OPENCODE_API_KEY».
9. **Logger:** añadir `OPENCODE_API_KEY` a `SECRET_ENV_VARS` (`core/logger.js:56`) y, en `redact` (l.65-75), tapar
   `Bearer <token>` (cierra DT-28).
10. **`.env.example`:** bloque de IA con `OPENCODE_API_KEY`, `LLM_BASE_URL`, `LLM_MODEL`, `LLM_FALLBACK_MODELS` y
    `LLM_TIMEOUT_MS`; las `GEMINI_*` y `GOOGLE_API_KEY` como «obsoletas, alias hasta la F6». Quitar la mención a `/ia`.
11. **Migración `src/core/migrations/100_ia_opencode.js`** (comprobar antes que la 100 sigue libre):
    - `DELETE FROM guild_settings WHERE key = 'duende.model' AND value LIKE 'gemini-%'` (vuelven al modelo de `.env`);
    - `DELETE FROM duende_notas_vectores` (vectores de `gemini-embedding-001`; se recalculan con el modelo nuevo
      después de la F2 y, hasta entonces, `notasRelevantes` cae a las últimas notas como ya hace sin embeddings).

    Idempotente y sin tocar el esquema (`guild_settings` tiene `guildId`, `key` y `value` en texto plano, ver
    `guildSettings/acceso.js:51`).

## Tests

- **Migración:** caso en `tests/migrations.test.js` con un `duende.model` de Gemini, otro que no lo es y vectores.
- **Nuevos:** `tests/iaTraductor.test.js` (cada fila de la sección 5.1, ida y vuelta, `arguments` inválido,
  `content_filter`); `tests/iaCliente.test.js` (`fetch` simulado: 200, 401, 402, 404, 429, 500, timeout).
- **Reescribir:** `geminiClienteCobertura` (15) y la parte de `alertas` que simula `@google/genai` (l.6-16): simular
  `fetch` o `ia/cliente`.
- **Ajustar:** `modeloGeminiAutomatico` y `geminiModelo` (respaldo por defecto); los 7 que borran `GOOGLE_API_KEY`
  como interruptor (`plexDuendeTrofeos`, `plexIdiomas`,
  `plexImportacion`, `plexPerfil`, `plexTautulliHttp`, `plexTrofeosCarga`, `plexTrofeosFechas`) borran también
  `OPENCODE_API_KEY`; `logger` (Bearer y la variable nueva).
- **Sin cambios esperados:** los que simulan `geminiClient` o `duende/gemini` (`duende`, `duendeEconomia`,
  `duendeEspontaneo`, `trabajar`, `trabajarCobertura`, `tonoDuende`, `plexTrofeos`, `plexTrofeosCasos`, …). Si
  alguno falla, se ajusta el test, no la fachada.
- `npm run check` en verde.

## Criterios de aceptación

- [ ] El Duende responde en Discord con el modelo de OpenCode y usa al menos `consultar_saldo` y `buscar_en_plex`.
- [ ] Una conversación con 5 rondas de herramientas termina en texto.
- [ ] Un 402/429 genera la alerta «IA sin cuota» una vez (con el enfriamiento de siempre).
- [ ] Los nombres de trofeos de Plex se generan.
- [ ] La comprobación al arrancar (`index.js`) y la del panel funcionan con el modelo nuevo.
- [ ] Ningún log muestra la clave.
- [ ] Tras la migración 100 no queda ningún `duende.model` que empiece por `gemini-`.
- [ ] `grep -rn "@google/genai" src` solo devuelve `geminiClient.js` (por `getGenAI`) y `liveVoz/`.

## Documentación

`CHANGELOG.md`; `DEPLOY.md` (migración 100, variables nuevas y alias); `.env.example`; `FUNCIONALIDADES.md` si menciona Gemini como
requisito del Duende; `TAREAS.md` (prueba manual del chat); `DEUDA_TECNICA.md` (cerrar DT-28).

## Rollback

Desplegar la imagen anterior. La migración 100 no hace falta deshacerla: solo borra vectores que se recalculan y
modelos por servidor que vuelven al de `.env`. Con la versión anterior el Duende vuelve a fallar por la cuota de
Gemini.
