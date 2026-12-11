# Migración de Gemini a OpenCode + TTS local

> **Estado:** análisis cerrado el **2026-12-12**. No hay código cambiado todavía.
> **Objetivo:** retirar Google AI Studio/Gemini de El Duende y dejar un solo proveedor de IA (OpenCode
> Console) para texto, embeddings e imágenes, TTS local para la voz y GPT-Live para la conversación en
> directo (o un pipeline local si GPT-Live no convence).
> **Fecha de inicio prevista:** 2026-12-13.
> **Rama de trabajo:** `feature/llm-opencode` (PR a `main`, como el resto del proyecto).

---

## 1. Resumen ejecutivo

Gemini lleva sin cuota desde el **27 de octubre de 2026** (`402 RESOURCE_EXHAUSTED`): 2.703 warnings y
108 errores en los logs, y afecta al chat del Duende, a los trofeos de Plex, a `/tts` y a `/imagen`.
El bot sigue vivo porque el resto de sistemas no depende de Gemini, pero todas las funciones de IA
están degradadas.

La migración **no es un cambio de una línea**: hay 273 referencias a Gemini en 49 archivos, pero el
texto está muy centralizado en `src/services/duende/gemini.js` (bucle de herramientas) y
`src/services/geminiClient.js` (cliente y timeout). El resto son llamadas, configuración, panel y
tests. La parte de texto se puede hacer en **2-3 días**; el conjunto completo, sin voz en directo,
en **5-7 días**. La voz en directo es el único bloque grande: o se migra a GPT-Live (**3-7 días**) o
se sustituye por un pipeline local (**1-2 semanas**) o se desactiva temporalmente.

La TTS local ya está **probada dentro del contenedor de producción**: Supertonic 3 + sherpa-onnx
genera español inteligible sin Gemini, y el bot ya tiene ffmpeg con libopus para convertir a Ogg.
Eso permite quitar la TTS de Gemini sin coste por carácter.

**Recomendación (revisada el 2026-12-12):**

- **Texto y embeddings:** **OpenCode Go** si ya lo pagas. Es la opción más barata para el volumen del
  bot (DeepSeek V4.1 Flash entra en la cuota mensual). Único matiz: la documentación de Go dice que
  está pensado para agentes de código; el tráfico del bot es pequeño, pero es uso gris. Si se quiere
  evitar ese riesgo, el mismo adaptador funciona con **Console pay-as-you-go**.
- **Imágenes:** **Console** (Go no incluye imagen). Seedream 5.5 (~$0,02-0,035/imagen) es la opción
  más simple y barata; alternativas: FLUX.2, Ideogram, Grok Imagine.
- **TTS:** **local Supertonic 3** (0 $, ya probada).
- **Voz en directo:** **desactivar** en la primera release y, después, **pipeline local** (Vosk +
  OpenCode + Supertonic) antes que GPT-Live. Si se quiere full-duplex ya, GPT-Live ($0,05/min).

En resumen: **Go para texto/embeddings + Console para imágenes + TTS local + live local o
desactivado**. Todo pasa por el mismo adaptador OpenAI-compatible, así que cambiar de Go a Console o
a OpenRouter es una variable de entorno.

---

## 2. Por qué ahora

- El 402 de Gemini no es un fallo transitorio: la cuenta de AI Studio no tiene crédito. El bot ya
  avisa a los admins, pero a las 19:30 del 11-dic llegó a **0/2 admins**.
- El uso real es bajo: **3-10 respuestas del Duende al día** (picos de 89), 48 llamadas diarias del
  cron de trofeos de Plex, 53 imágenes en dos meses y 82 TTS en dos meses. El coste en un modelo
  barato es de **1-3 $/mes**.
- OpenCode Console da un solo endpoint OpenAI-compatible para texto, embeddings e imágenes, con
  precios públicos y sin cuota fija. DeepSeek V4.1 Flash está ahora al 60 % ($0,12/$0,48 por millón
  de tokens) y GLM-5.3-Flash a $0,15/$0,50.
- La TTS local elimina la dependencia de pago por carácter y ya funciona en el servidor.
- La voz en directo es la única pieza que no tiene un sustituto directo y barato; se puede dejar
  para una segunda fase.

---

## 3. Inventario actual de Gemini

### 3.1 Dónde se usa

| Función | Archivos principales | Llamada actual | Destino | Esfuerzo |
|---|---|---|---|---|
| Chat del Duende, herramientas, resúmenes, recuerdos, mensajes espontáneos, `/trabajar` | `src/services/duende/gemini.js`, `src/services/geminiClient.js`, 6 llamadores | `generateContent` + bucle de 29 herramientas | OpenCode Chat Completions (OpenAI) | 2-3 días |
| Comprobación/cambio automático del modelo | `src/systems/duende/modeloGemini.js` | `comprobarModelo` con una tool de prueba | mismo adaptador, proveedor neutro | 0,5 día |
| Embeddings de notas | `src/services/duende/embeddings.js` | `models.embedContent` (256 dimensiones) | OpenCode Embeddings (`text-embedding-3-small`, 256) | 0,5 día |
| Nombres de trofeos de Plex | `src/systems/plexTrofeos/nombres.js` | `generateContentWithTimeout` directo | Chat Completions | 0,5 día |
| `/imagen` | `src/services/duende/imagenGemini.js` | REST `generativelanguage…:generateContent` | OpenCode Images (Seedream/Grok/Nano Banana) | 1 día + spike |
| `/tts` y respuestas habladas | `src/services/geminiTts.js` | REST Gemini TTS / Interactions API | TTS local Supertonic 3 | 1 día |
| `/conversación` (voz en directo) | `src/services/duende/liveVoz/*` | Gemini Live (WebSocket) | GPT-Live o pipeline local | 3-7 días / 1-2 semanas |
| Panel, alertas y contadores | `src/adminPanel/sistema.js`, `sistemaAlertas.js`, `src/systems/alertas.js`, `resumenAdmin.js` | “Gemini sin cuota”, tokens, modelo | proveedor neutro + coste | 0,5 día |
| Configuración | `src/systems/duende/config.js`, `.env.example` | `GOOGLE_API_KEY`, `GEMINI_*`, `IMAGE_GEN_MODEL` | `OPENCODE_*`, `LLM_*` | 0,5 día |
| Tests | 20 suites que mockean Gemini | mocks de `@google/genai` | mocks del adaptador | 1-2 días |
| Documentación | `README.md`, `docs/FUNCIONALIDADES.md`, `docs/DEPLOY.md`, `docs/SIGUIENTES_PASOS.md` | instrucciones Gemini | instrucciones OpenCode/local | 1 día |

### 3.2 Variables de entorno actuales

En producción (sin mostrar secretos):

```
GEMINI_MODEL=gemini-2.5-flash
GEMINI_TIMEOUT_MS=20000
IMAGE_GEN_MODEL=gemini-3-pro-image-preview
DUENDE_MAX_TOKENS=2048
DUENDE_DAILY_LIMIT=0
DUENDE_HISTORY_LIMIT=20
GOOGLE_API_KEY=<secreto>
GOOGLE_API_KEY_2=<secreto>
OPENAI_API_KEY=<secreto, hoy sin uso>
```

`OPENAI_API_KEY` ya existe pero no se usa en el código; solo está en la lista de secretos del logger.
Se puede reutilizar el nombre si se quiere, pero es mejor `OPENCODE_API_KEY` para no confundir.

### 3.3 Datos y configuración por servidor

- `guild_settings` no tiene ningún `duende.model` guardado: todos los servidores usan el modelo de
  `.env`. La migración no necesita traducir modelos por servidor.
- `duende_notas_vectores` está **vacía** en producción. Cambiar de modelo de embeddings no obliga a
  recalcular nada; aun así, el plan incluye borrarla por si acaso.
- El límite diario global está a `0` (sin tope) y el de usuario a 15 por defecto.

### 3.4 Tests y documentación

- `npm test`: 3.601 tests en 266 suites (medido el 2026-12-12 con `npm run check`).
- 20 suites mockean Gemini o `generateContent`; si el adaptador conserva la interfaz
  (`generarConGemini(parts, options)`), la mayoría no cambia.
- La documentación de configuración está en `docs/FUNCIONALIDADES.md` (sección “Configuración”) y
  `.env.example`.

---

## 4. Arquitectura objetivo

```
src/services/llm/
├── index.js          Fachada: generarTexto(), embedTexts(), generarImagen(), tts(), live()
├── opencode.js       Cliente OpenAI-compatible (chat, tools, visión, embeddings, imágenes)
├── schemas.js        JSON Schema de las tools (sustituye SchemaType de @google/genai)
├── usage.js          Tokens, coste y allowance por llamada
├── errors.js         401/402/403/429/5xx → error tipado + alerta
├── ttsLocal.js       Supertonic 3 + sherpa-onnx → WAV (Buffer)
├── ogg.js            WAV → Ogg Opus con ffmpeg (para notas de voz)
└── liveOpencode.js   GPT-Live (fase 5, opcional)
```

- `src/services/duende/gemini.js` se convierte en una **fachada temporal** que llama a
  `llm/index.js`; así los 6 llamadores y los tests no cambian de golpe.
- `src/services/geminiClient.js` desaparece en la fase 6 (o queda como alias sin SDK).
- `src/services/geminiTts.js` se sustituye por `ttsLocal.js` y, si se quiere, un
  `ttsOpencode.js` para Grok Voice TTS.
- `@google/genai` se elimina en la fase 6. Mientras dure la transición se puede mantener para la
  voz en directo, pero el objetivo es no depender de él.

### 4.1 Endpoints

| Uso | Endpoint | Modelo recomendado |
|---|---|---|
| Texto/tools/visión (Console) | `POST https://opencode.ai/inference/openai/v1/chat/completions` | `deepseek-v4.1-flash` |
| Texto/tools/visión (Go) | `POST https://opencode.ai/inference/go/openai/v1/chat/completions` | `deepseek-v4.1-flash` |
| Embeddings (Console) | `POST https://opencode.ai/inference/openai/v1/embeddings` | `text-embedding-3-small` (`dimensions: 256`) |
| Embeddings (Go) | `POST https://opencode.ai/inference/go/openai/v1/embeddings` | `text-embedding-3-small` (`dimensions: 256`) |
| Imágenes (no Google) | `POST https://opencode.ai/inference/openrouter/api/v1/images` o `/images/generations` | `seedream-5.5` (o `grok-imagine-image-2.0`) |
| Imágenes (mínimo cambio, modelo Google) | `POST https://opencode.ai/inference/google/v1beta/models/gemini-nano-banana-2.1:generateContent` | `gemini-nano-banana-2.1` |
| TTS local | proceso local | Supertonic 3, voces 0-9 |
| TTS cloud (opcional) | `POST https://opencode.ai/inference/openai/v1/audio/speech` (verificar) | `grok-voice-tts-1.0` |
| Voz en directo | `wss://opencode.ai/inference/openai/v1/realtime?model=gpt-live-1` (verificar) | `gpt-live-1` |

> **Nota:** los endpoints de imagen no-Google, speech y realtime no están documentados con el mismo
> detalle que chat/embeddings. Hay que confirmarlos con un `curl` en el spike del día 1 antes de
> escribir el adaptador definitivo.

### 4.2 Autenticación y sesión

- `Authorization: Bearer <OPENCODE_API_KEY>`.
- Para **Go** (no recomendado para el bot): además `x-opencode-session` estable por conversación.
- Para **Console** (recomendado): la sesión es opcional, pero conviene enviar un ID estable por
  guild/canal para aprovechar la caché de prompt.
- User-Agent propio, p. ej. `el-duende/1.0`, no el de un SDK genérico.
- No usar modelos gratuitos desde el bot: los modelos free de Console solo funcionan dentro de
  OpenCode y devuelven 403 desde otros clientes.

---

## 5. Migración por pieza

### 5.1 Texto, herramientas y visión

**Hoy:** `generarConGemini(parts, options)` construye `contents` con `parts`, `systemInstruction`,
`safetySettings`, `thinkingConfig`, `tools` (29 declaraciones con `SchemaType`), ejecuta hasta 4
rondas de `functionCalls` y devuelve `response.text`.

**Destino:** el mismo contrato, pero por dentro:

1. `systemInstruction` → `messages[0] = { role: "system", content: ... }`.
2. `parts` → `messages[1] = { role: "user", content: [{ type: "text", text }, ...] }`.
   Las imágenes (`inlineData`) → `{ type: "image_url", image_url: { url: "data:<mime>;base64,..." } }`.
   DeepSeek V4.1 Flash acepta JPEG/PNG/GIF/WebP; GLM-5.3-Flash también.
3. `maxOutputTokens` → `max_tokens`; `temperature` → `temperature`.
4. `thinkingConfig.thinkingBudget: 0` → `reasoning_effort: "low"` (o se omite). Verificar el campo
   exacto en el spike; la respuesta trae `reasoning_content` en algunos modelos.
5. `tools` → `tools: [{ type: "function", function: { name, description, parameters } }]`.
   `parameters` ya es casi JSON Schema; hay que convertir los enums `SchemaType.*` a minúsculas
   (`OBJECT` → `object`, `NUMBER` → `number`, etc.) y quitar el import de `@google/genai`.
6. `toolConfig.functionCallingConfig.mode = NONE` → `tool_choice: "none"`.
7. Respuesta:
   - texto: `choices[0].message.content`.
   - tools: `choices[0].message.tool_calls[]` con `function.name` y `function.arguments` (JSON string).
   - fin: `choices[0].finish_reason` (`stop`, `length`, `tool_calls`).
   - uso: `usage.prompt_tokens`, `usage.completion_tokens`, `usage.cost`, `usage.opencode.allowance`.
8. Bucle de herramientas:
   - añadir el mensaje del asistente con `tool_calls`;
   - por cada tool, añadir `{ role: "tool", tool_call_id, content: JSON.stringify(resultado) }`;
   - repetir hasta 4 rondas; en la última, `tool_choice: "none"` para forzar texto.
9. Errores: mapear 401/402/403/429/5xx a un error con `status` y `reintentable`; conservar la alerta
   de cuota pero con clave `ia-cuota` y texto “IA sin cuota”.
10. Timeout: `AbortSignal.timeout(LLM_TIMEOUT_MS)`; el SDK actual ya lo hace con `abortSignal`.

**Riesgo principal:** que el modelo barato no llame a las herramientas con la misma disciplina que
Gemini. Hay 29 tools; el spike debe probar al menos:
`consultar_saldo`, `consultar_nivel_y_racha`, `buscar_en_plex`, `solicitar_contenido_seerr` y
`generar_imagen`. Si falla, se puede usar `deepseek-v4-pro` o `glm-5.3` solo para el chat con tools,
o mantener un prompt de “usa siempre las herramientas” más explícito.

**Compatibilidad:** `isGeminiProhibitedContentError` busca `PROHIBITED_CONTENT`; los modelos abiertos
suelen devolver una negativa en texto, no un error. Hay que añadir un detector de negativa y
mantener el reintento con prompt seguro, pero sin depender del texto exacto de Gemini.

### 5.2 Embeddings

**Hoy:** `gemini-embedding-001`, 256 dimensiones, coste $0,15/M.

**Destino:** `text-embedding-3-small`, `dimensions: 256`, coste $0,02/M. Es el cambio más simple:
misma dimensión, misma función `cosineSimilarity`, misma tabla.

```
POST /inference/openai/v1/embeddings
{ "model": "text-embedding-3-small", "input": ["texto 1", "texto 2"], "dimensions": 256 }
→ { "data": [{ "embedding": [...] }, ...] }
```

- `duende_notas_vectores` está vacía; aun así, borrarla en la migración si se cambia de modelo.
- Si se prefiere un modelo no-OpenAI, `qwen3-embedding-8b` es más barato ($0,01/M), pero hay que
  confirmar sus dimensiones y no se puede mezclar con vectores antiguos.

### 5.3 Imágenes

**Hoy:** REST de Gemini con `IMAGE_GEN_MODEL=gemini-3-pro-image-preview`, `responseModalities:
["TEXT","IMAGE"]`, imágenes de referencia en `inlineData`.

**Opciones:**

| Opción | Modelo | Coste | Cambio | Comentario |
|---|---|---|---|---|
| Mínimo cambio | `gemini-nano-banana-2.1` vía OpenCode | ~$0,034-0,113/imagen | Cambiar URL base y clave; mismo payload | Sigue siendo un modelo Google, pero facturado por OpenCode |
| Sin Google, barato | `seedream-5.5` | ~$0,020-0,035/imagen | Adaptador nuevo (`/images` o `/images/generations`) | Probar calidad, texto y referencias |
| Sin Google, simple | `grok-imagine-image-2.0` | $0,04/imagen | Adaptador xAI (`/xai/v1/images/generations`) | API distinta; probar `resolution`/`quality` |
| OpenAI | `gpt-image-2.5-sunburst` | $1/imagen | `/openai/v1/images/generations` | Demasiado caro para este uso |

**Recomendación:** si “dejar atrás Gemini” significa no usar la API de Google, elegir
**Seedream 5.5** y probar 10 prompts reales (incluida una edición con imagen de referencia). Si el
resultado no convence, `grok-imagine-image-2.0`. Dejar Nano Banana como plan B solo si se acepta un
modelo Google servido por OpenCode.

**Cambios de código:** `src/services/duende/imagenGemini.js` se convierte en
`src/services/llm/imagen.js`; conservar `generateImageREST(prompt, images)` como contrato para no
tocar `/imagen` ni la tool `generar_imagen`. El payload y el parseo de la respuesta cambian según el
proveedor.

### 5.4 TTS: Supertonic 3 local

**Lo que ya existe en OpenBot** (`/docker/volumes/openbot-data/_data/OpenBot/Pedidos/voz-pruebas/`):

- `hablar_st.mjs`: TTS con `sherpa-onnx` + Supertonic 3 int8, 10 voces, español (`lang: "es"`),
  salida WAV 44,1 kHz mono. Trocea por frases de ~70 caracteres y une con 120 ms.
- `aogg.mjs`: WAV → Ogg Opus (48 kHz, mono, 32 kbps, VOIP). En El Duende **no hace falta**:
  el contenedor ya tiene `ffmpeg` con `libopus` (verificado).
- `hablar.sh`: orquestación, ánimo/velocidad/tono, “Miau”, limpieza. La parte de ánimo es opcional.

**Probado en producción (2026-12-11/12):**

| Prueba | Resultado |
|---|---|
| Cargar `sherpa-onnx.node` con Node 22 del contenedor `duende-bot` | ✅ |
| 218 caracteres → 20,8 s de audio | ✅ 4,5 s reales, ~31 s de CPU, 4 hilos |
| Frase corta (~6 s) | ✅ ~1-2 s |
| WAV → Ogg con ffmpeg del bot | ✅ Opus 48 kHz mono, 6,07 s |
| Transcripción con el Vosk del bot | ✅ texto exacto |

**Muestras:** `/tmp/opencode/voice-samples/duende-voz{0,3,5,9}.wav` y `duende-voz9.ogg`.
La voz 9 es la del gato de WhatsApp; para el Duende hay que elegir otra.

**Integración propuesta:**

- `src/services/llm/ttsLocal.js`:
  - carga el addon una vez y crea el motor;
  - `synthesizeSpeech(text, { voice, speed, steps }) → Buffer WAV`;
  - cola interna (una síntesis a la vez) para no saturar la CPU;
  - si el motor falla, trocea y reintenta; si sigue fallando, devuelve `null` y el llamador decide.
- `src/services/geminiTts.js` pasa a ser una fachada: `TTS_PROVIDER=local|opencode|auto`.
  `auto` intenta local y, si falla, Grok Voice TTS (si hay clave) o devuelve error.
- `/tts` y `src/services/duende/voz.js` no cambian: siguen recibiendo un WAV/stream.
- Para notas de voz en Discord: `src/services/llm/ogg.js` con
  `ffmpeg -i entrada.wav -c:a libopus -b:a 32k -ar 48000 -ac 1 -application voip salida.ogg`,
  y enviar con `MessageFlags.IsVoiceMessage` (8192; confirmado en la versión actual de discord.js).
  El bot ya transcribe notas de voz entrantes, así que el camino inverso es natural.

**Tamaño y despliegue:** runtime 35 MB + modelo 139 MB. Opciones:
1. copiar ambos a la imagen (`/app/models/voice/…`) — +174 MB;
2. montar el modelo en un volumen de solo lectura — no engorda la imagen, pero añade una dependencia
   de disco;
3. descargar el modelo en el build — más lento y frágil.
Recomendación: **copiar a la imagen** en una capa propia, con licencia MIT y sin depender del
volumen de OpenBot.

**Riesgos:** CPU compartida, addon linux-x64, motor que se cae con textos largos (mantener el
troceado), calidad de voz (elegir y probar), y que el contenedor no tenga `libopus` (sí lo tiene).

### 5.5 Voz en directo (`/conversación`)

**Hoy:** Gemini Live, WebSocket bidireccional, audio en tiempo real, herramientas y transcripción.
Se cobra mientras la conexión está abierta; hay corte por inactividad (5 min) y tope de 30 min.

**Opciones:**

| Opción | Qué implica | Esfuerzo | Coste |
|---|---|---|---|
| **GPT-Live** (`gpt-live-1`/`1.1`) | Reescribir `liveVoz/conexion.js`, `mensajes.js` y `captura.js` al protocolo OpenAI Realtime; conservar el pipeline de Discord | 3-7 días | $0,05/min de audio |
| **Pipeline local** | Discord recibe audio → Opus → Vosk STT (ya existe) → texto OpenCode → TTS local → reproducir. Half-duplex y más latencia | 1-2 semanas | 0 (salvo texto) |
| **Desactivar temporalmente** | `/conversación` responde “en mantenimiento”; `/tts` y notas de voz siguen | 0,5 día | 0 |

**Recomendación:** en la primera release, **desactivar `/conversación`** con un aviso claro y dejar
GPT-Live para una fase 5. Es la única forma de quitar Gemini sin bloquear el resto de la migración.
Si se quiere paridad rápida, GPT-Live es más directo que el pipeline local, pero hay que validar el
protocolo (WebSocket, eventos, herramientas) con un spike.

### 5.6 Panel, alertas y configuración

- Cambiar textos “Gemini” por “IA”/“OpenCode” en `adminPanel/sistema.js`, `sistemaAlertas.js`,
  `resumenAdmin.js` y `systems/alertas.js`.
- La alerta `gemini-cuota` pasa a `ia-cuota`; el detalle debe decir proveedor, modelo y coste.
- `getUsage()` debe devolver también `coste` y `allowance` (OpenCode los da en `usage.cost` y
  `usage.opencode.allowance`).
- `duende.model` puede seguir existiendo, pero con IDs de OpenCode; validar contra una lista blanca.
- `GEMINI_MODEL`/`GEMINI_FALLBACK_MODELS` → `LLM_MODEL`/`LLM_FALLBACK_MODELS`.
- `GOOGLE_API_KEY` → `OPENCODE_API_KEY` (y mantener `GOOGLE_API_KEY` solo durante la transición).
- Añadir `LLM_PROVIDER=opencode|google` para poder volver atrás sin desplegar código.

### 5.7 Configuración propuesta

```dotenv
# IA
LLM_PROVIDER=opencode
OPENCODE_API_KEY=
OPENCODE_BASE_URL=https://opencode.ai/inference
LLM_MODEL=deepseek-v4.1-flash
LLM_FALLBACK_MODELS=glm-5.3-flash
LLM_TIMEOUT_MS=20000
LLM_MAX_TOKENS=1024
LLM_MAX_TOKENS_FALLBACK=512

# Embeddings
LLM_EMBEDDING_MODEL=text-embedding-3-small
LLM_EMBEDDING_DIMENSIONS=256

# Imágenes (elegir uno)
LLM_IMAGE_MODEL=seedream-5.5
# LLM_IMAGE_MODEL=grok-imagine-image-2.0
# LLM_IMAGE_MODEL=gemini-nano-banana-2.1   # solo si se acepta modelo Google vía OpenCode

# TTS
TTS_PROVIDER=auto
TTS_LOCAL_VOICE=5
TTS_LOCAL_SPEED=0.95
TTS_LOCAL_STEPS=5
TTS_LOCAL_MODEL_DIR=/app/models/supertonic-3-int8
TTS_LOCAL_RUNTIME_DIR=/app/vendor/sherpa-onnx

# Voz en directo (fase 5)
DUENDE_LIVE_ENABLED=0
# OPENCODE_LIVE_MODEL=gpt-live-1
```

---

## 6. Dependencias y plataforma (revisión 2026-12-12)

### 6.1 Actualizaciones recomendadas

| Paquete | Instalado | Última | Acción | Riesgo |
|---|---|---|---|---|
| `discord.js` | 14.27.0 | **14.28.1** | Subir a `^14.28.1` | Bajo; 14.28 añade `BaseChannel.permissions`/`appPermissions` y 14.28.1 corrige permisos de interacción. **No saltar a 15**: sigue en `dev` |
| `@discordjs/voice` | 0.19.2 | 0.19.2 | Sin cambios | Ya incluye DAVE (obligatorio desde marzo 2026) |
| `axios` | 1.20.0 | **1.22.0** | Subir | Bajo; corrige `follow-redirects` (high) |
| `better-sqlite3` | 12.2.0 | **13.2.0** | Subir (major) con cuidado | Medio; v13 es N-API (mejor para Node 26), pero **12.11.1 ya rompió la migración 007** (`FOREIGN KEY constraint failed`, ver T-05). Probar `tests/migrations.test.js` y, si falla, arreglar el motor de migraciones (desactivar FK durante el borrado o cambiar el orden) antes de subir |
| `dotenv` | 16.6.1 | **18.0.10** | Subir (major) | Bajo para `config()`; cambios de CLI/parser |
| `eslint` / `@eslint/js` | 9.39.5 | **10.17.0 / 10.0.1** | Opcional, en PR aparte | Medio; eslint 10 cambia configuración/reglas. `npm run check` |
| `prettier` | 3.9.10 | 3.10.2 | Subir | Bajo |
| `globals` | 17.13.0 | 17.15.0 | Subir | Bajo |
| `form-data` | 4.0.6 | 4.0.7 | Subir | Bajo |
| `opusscript` | 0.0.8 | 0.1.1 | Subir | Bajo; probar voz |
| `@google/genai` | 2.30.0 | 3.9.0 | **Eliminar** al terminar | Se va con la migración |

### 6.2 Vulnerabilidades (`npm audit`)

- **Producción: 3 high.** `follow-redirects` (vía axios), `undici` (vía discord.js/@discordjs/rest) y
  `ws` (vía @discordjs/voice/@discordjs/ws).
  - Se corrigen subiendo axios a 1.22.0 y actualizando las transitivas:
    `npm update undici ws` (o `npm audit fix`).
  - Objetivo: `npm audit --omit=dev` sin high/critical.
- **Desarrollo: 1 critical + moderadas.** `cross-spawn` (vía eslint/jest), `glob`/`minimatch` y
  `test-exclude` (vía jest). No afectan a producción. `cross-spawn` 8.0.0 es major y eslint 10 aún
  pide `^7.0.6`; no forzar overrides. Revisar cuando Jest/ESLint publiquen parche.
- `jest` 30.5.2 aparece como vulnerable por transitivas; no hay versión superior que lo arregle
  (la “fix” que propone npm es bajar a 30.4.2). Es dev-only; no bloquear la migración.

### 6.3 Node.js

- Hoy: Docker `node:22-bookworm-slim`, `engines: >=22.12`, CI con Node 22.
- Node 22 está en **Maintenance LTS** y llega a EOL el **30-abr-2027**.
- Node 24 está en Maintenance LTS (EOL 30-abr-2028).
- Node 26 es **Active LTS** (EOL 30-abr-2029) y la opción con más recorrido.
- **Plan:** no mezclar la migración de IA con el salto de Node. Primero dejar la IA en verde con
  Node 22; después un PR `chore/node-26` que cambie Docker, CI y `engines`, y pruebe
  `better-sqlite3` 13 (N-API), `@snazzah/davey` (DAVE) y `sherpa-onnx.node`.
- Si se quiere adelantar, Node 24 es el salto más conservador; Node 26 es el recomendable a medio
  plazo.

### 6.4 Novedades de Discord

- **discord.js 14.28.1** (3-nov-2026): arregla el alcance de permisos resueltos en interacciones.
  14.28.0 añade `BaseChannel.permissions` y `appPermissions`, y tipos de archivo. No hay cambios
  obligatorios para El Duende.
- **discord.js 15** sigue en `dev`; no es estable. No migrar ahora.
- **@discordjs/voice 0.19.2** es la última estable y ya implementa DAVE; el bot lo necesita desde
  marzo de 2026. No hay que hacer nada.
- Los **mensajes de voz** de Discord aceptan Ogg Opus y `MessageFlags.IsVoiceMessage` (8192) sigue
  disponible en la versión actual.

### 6.5 CI y mantenimiento

- `.github/workflows/test.yml` usa `actions/checkout@v4` y `actions/setup-node@v4`; las últimas son
  **v7.0.1** y **v7.2.0** (diciembre de 2026). Actualizar en el PR de dependencias.
- El workflow fija `node-version: "22"`. Cuando se haga el salto a Node 26, cambiar aquí también.
- No hay Dependabot/Renovate. Añadir un `dependabot.yml` para npm y GitHub Actions, con grupos
  (`discord`, `dev`, `actions`) y revisión semanal. Así no se acumulan 3 meses de parches como ahora.
- Añadir `npm audit --omit=dev` al CI (falla solo en high/critical) para no volver a tener
  `follow-redirects`/`undici`/`ws` desactualizados.
- Python del servidor Vosk (`vosk/requirements.txt`): `flask==3.1.2` → `3.1.3`; `vosk==0.3.45` ya
  es la última. Cambio menor, se puede hacer en el mismo PR de dependencias.

### 6.6 Novedades de OpenCode (2026-12-12)

- **DeepSeek V4.1 Flash** está al **60 %**: $0,12/M entrada y $0,48/M salida (precio de lista
  $0,30/$1,20). Soporta tools, visión, temperatura y reasoning effort (`low`/`high`/`max`).
- **GLM-5.3-Flash**: $0,15/$0,50, tools y visión; buen suplente.
- **Gemini 3.8/3.7/3.6 Flash** al 50 % hasta el 31-dic-2026, pero son modelos Google; no entran en
  el objetivo “sin Gemini”.
- **Imágenes**: Seedream 5.5 $0,020-0,035/imagen; Grok Imagine 2.0 $0,04/imagen; Nano Banana 2.1
  $0,034-0,113/imagen; GPT Image 2.5 $1/imagen.
- **Embeddings**: `text-embedding-3-small` $0,02/M; `qwen3-embedding-8b` $0,01/M;
  `gemini-embedding-001` $0,15/M.
- **GPT-Live 1/1.1**: $0,05/min de audio, tools; es la alternativa a Gemini Live.
- **Go** ($10/mes) incluye 31 modelos de chat + 3 de embeddings, pero **no** imagen, TTS ni realtime.
  Su documentación dice que está pensado para OpenCode y agentes de código, con monitorización de
  abuso. Para el bot, **Console pay-as-you-go**.
- Los modelos **free** de Console solo funcionan dentro de OpenCode; desde el bot dan 403.

---

## 7. Plan por fases

### Fase 0 — Spike y decisiones (0,5 día)

- [ ] Crear clave de **Console** (no Go) y guardarla en `.env.test` / entorno, nunca en el chat.
- [ ] `curl` de chat con `deepseek-v4.1-flash`: respuesta simple, tool call y visión.
- [ ] `curl` de embeddings con `text-embedding-3-small` y `dimensions: 256`.
- [ ] `curl` de imagen con Seedream 5.5 (y, si falla, Grok Imagine 2.0).
- [ ] Confirmar endpoint de speech (`grok-voice-tts-1.0`) y de realtime (`gpt-live-1`), o descartar.
- [ ] Medir latencia y coste de 10 llamadas reales.
- [ ] Escuchar las muestras de TTS local y elegir voz.

**Salida:** documento de resultados con modelo elegido, endpoints confirmados y coste estimado.

### Fase 1 — Texto y herramientas (2-3 días)

- [ ] Crear `src/services/llm/` con `opencode.js`, `schemas.js`, `errors.js`, `usage.js`.
- [ ] Convertir las 29 tools de `SchemaType` a JSON Schema.
- [ ] Implementar el bucle de tools y visión.
- [ ] Hacer que `generarConGemini` llame a la fachada sin cambiar su firma.
- [ ] Adaptar `comprobarModelo` y `modeloGemini.js`.
- [ ] Añadir tests del adaptador (mock de `fetch`): texto, tool call, tool error, visión, 429/402,
      timeout, `tool_choice: none`.
- [ ] `npm run check`.

**Aceptación:** el Duende responde, usa `consultar_saldo` y `buscar_en_plex`, entiende una imagen y
no hay regresiones en los tests.

### Fase 2 — Embeddings, Plex, panel y configuración (1 día)

- [ ] Migrar `embeddings.js` a `/embeddings` con 256 dimensiones.
- [ ] Borrar `duende_notas_vectores` (es caché).
- [ ] Migrar `plexTrofeos/nombres.js`.
- [ ] Cambiar panel, alertas y `getUsage` a proveedor neutro + coste.
- [ ] Añadir `LLM_PROVIDER` y las variables nuevas a `.env.example`.
- [ ] Tests de embeddings, trofeos y panel.

**Aceptación:** los trofeos de Plex se renombran, las notas relevantes siguen funcionando y el panel
muestra proveedor/modelo/coste.

### Fase 3 — TTS local y notas de voz (1 día)

- [ ] Copiar runtime + modelo a la imagen (capa propia) o montar volumen de solo lectura.
- [ ] Crear `ttsLocal.js` con cola y troceado; cargar el motor una vez.
- [ ] Hacer `geminiTts.js` fachada con `TTS_PROVIDER=auto|local|opencode`.
- [ ] Crear `ogg.js` con ffmpeg.
- [ ] Enviar una nota de voz de prueba con `MessageFlags.IsVoiceMessage`.
- [ ] Tests de TTS (mock del addon) y de Ogg (ffmpeg real o mock).
- [ ] Probar `/tts` y una respuesta hablada del Duende en Discord.

**Aceptación:** `/tts` funciona sin Gemini; una nota de voz se reproduce en Discord; el coste de TTS
es 0.

### Fase 4 — Imágenes (1 día)

- [ ] Elegir modelo (Seedream 5.5 recomendado) y crear `src/services/llm/imagen.js`.
- [ ] Adaptar `imagenGemini.js` / `/imagen` / tool `generar_imagen` al nuevo contrato.
- [ ] Probar 10 prompts reales, con y sin imagen de referencia.
- [ ] Medir coste y latencia; añadir límite si hace falta.
- [ ] Tests con mock.

**Aceptación:** `/imagen` genera y edita imágenes; no usa Google.

### Fase 5 — Voz en directo (3-7 días o desactivar)

- [ ] Decidir GPT-Live vs pipeline local vs mantener desactivado.
- [ ] Si GPT-Live: spike de WebSocket, eventos, audio PCM, tools y transcripción.
- [ ] Adaptar `liveVoz/conexion.js`, `mensajes.js`, `captura.js`.
- [ ] Probar en un canal de voz real, con dos personas y con herramientas.
- [ ] Si no se hace ahora: `DUENDE_LIVE_ENABLED=0` y aviso “en mantenimiento” en `/conversación`.

**Aceptación:** o hay paridad funcional, o la función queda claramente desactivada sin afectar al
resto.

### Fase 6 — Limpieza y despliegue final (0,5 día)

- [ ] Eliminar `@google/genai`, `geminiClient.js`, `GOOGLE_API_KEY`, `GEMINI_*`, `geminiTts.js`.
- [ ] Actualizar README, `docs/FUNCIONALIDADES.md`, `docs/DEPLOY.md`, `docs/SIGUIENTES_PASOS.md`,
      `.env.example` y `CHANGELOG.md`.
- [ ] `npm audit --omit=dev` sin high/critical.
- [ ] Backup de `banco.db`, Pull and redeploy en Portainer, smoke test y vigilancia de logs 24 h.
- [ ] Borrar la rama de transición y cerrar el plan.

**Total:** 5-7 días sin voz en directo; 8-14 días con GPT-Live.

---

## 8. Pruebas

### Unitarias

- Adaptador de texto: éxito, tool call, varias rondas, tool desconocida, tool que lanza, visión,
  `tool_choice: none`, `finish_reason: length`, 401/402/403/429/500, timeout.
- Embeddings: mismo orden, dimensiones 256, fallo → `null`.
- Imágenes: respuesta con imagen, sin imagen, bloqueo, reintento 429/503.
- TTS: texto corto, texto largo troceado, motor que falla, voz/velocidad.
- Ogg: WAV válido → Ogg Opus; WAV inválido → error.
- Panel/alertas: clave `ia-cuota`, coste acumulado.

### Integración

- `npm run check` (ESLint + Prettier + 3.601 tests en 266 suites).
- `npm run db:check`.
- `npm run plex:check` (Tautulli real, sin tocar BD).
- Arranque con `LLM_PROVIDER=opencode` y con `LLM_PROVIDER=google` (rollback).

### Smoke en Discord

- [ ] Hablar con el Duende y comprobar respuesta y tool call.
- [ ] Pedir saldo/nivel y comprobar que consulta datos reales, no inventa.
- [ ] Pedir una imagen y una edición con referencia.
- [ ] `/tts` en un canal de voz.
- [ ] Nota de voz en un canal de texto (si se implementa).
- [ ] `/paneladmin` → 🩺 Sistema: proveedor, modelo, tokens, coste.
- [ ] Provocar un 429/402 controlado y ver la alerta.
- [ ] Dejar el cron de trofeos de Plex una hora y revisar logs.

---

## 9. Despliegue y rollback

### Antes

1. Backup: `docker exec duende-bot npm run db:backup` o copia de
   `/compose/duende-bot/data/banco.db`.
2. Revisar que la rama está en verde (`npm run check`).
3. Tener la clave de OpenCode Console en el stack de Portainer, no en el repo.
4. `LLM_PROVIDER=opencode`, `TTS_PROVIDER=auto`, `DUENDE_LIVE_ENABLED=0`.

### Después

1. `docker logs -f duende-bot`: buscar “Proveedor IA: opencode”, migraciones y errores.
2. Probar chat, tool call, TTS y una imagen.
3. Vigilar `logs/error-log.txt` y `logs/warn-log.txt` 24 h.
4. Comprobar el coste en Console (`usage`) y el panel del bot.

### Rollback

- Cambiar `LLM_PROVIDER=google` y restaurar `GOOGLE_API_KEY`/`GEMINI_*` (el código de Gemini se
  mantiene hasta la fase 6).
- Si el problema es la TTS, `TTS_PROVIDER=opencode` o volver a Gemini temporalmente.
- Si el problema es una migración de BD, restaurar el backup.

---

## 10. Riesgos y mitigaciones

| Riesgo | Probabilidad | Impacto | Mitigación |
|---|---|---|---|
| El modelo barato no usa bien las 29 tools | Media | Alto | Spike con 5 tools críticas; prompt explícito; fallback a `deepseek-v4-pro`/`glm-5.3` |
| Cambia el tono/personalidad del Duende | Media | Medio | Conservar prompts; probar 20 conversaciones reales; ajustar temperatura |
| Latencia mayor que Gemini | Media | Medio | Medir; `reasoning_effort: low`; timeout; fallback |
| Coste se dispara | Baja | Medio | Límite diario; presupuesto en Console; alerta de coste |
| OpenCode cae o cambia un modelo | Baja | Alto | `LLM_FALLBACK_MODELS`; `LLM_PROVIDER=google` de rollback |
| TTS local suena peor | Media | Medio | Probar voces; Grok Voice TTS como alternativa |
| TTS local consume CPU | Media | Bajo | Cola, 4 hilos, límite de longitud |
| Imagen no-Google peor en texto/caras | Media | Medio | Probar 10 prompts; Nano Banana como plan B |
| GPT-Live no encaja | Media | Alto | Desactivar `/conversación` en la primera release; fase 5 |
| Subida de `better-sqlite3` 13 rompe migraciones | Media | Alto | Probar `tests/migrations.test.js`; arreglar el orden/FK antes de subir |
| Subida de Node rompe nativos | Media | Alto | PR separado; better-sqlite3 13 N-API; probar DAVE y sherpa |
| Fuga de claves en logs | Baja | Alto | `SECRET_ENV_VARS`, no logear prompts con claves, revisar logger |
| Uso de Go para el bot | Media | Medio | No usar Go; Console pay-as-you-go |

---

## 11. Coste estimado

Con el uso real (3-10 respuestas/día, 48 trofeos/día, 53 imágenes/2 meses, 82 TTS/2 meses):

| Concepto | Modelo/precio | Estimación |
|---|---|---|
| Texto con Go | DeepSeek V4.1 Flash dentro de la cuota de Go | 0 $ marginales (Go ya pagado) |
| Texto con Console | DeepSeek V4.1 Flash 60 % ($0,12/$0,48) | ~1-2 $/mes |
| Texto con Console sin descuento | $0,30/$1,20 | ~2-4 $/mes |
| Embeddings | text-embedding-3-small $0,02/M | <0,05 $/mes |
| Imágenes | Seedream 5.5 ~$0,02-0,035/imagen | <1 $/mes |
| TTS | local | 0 $ |
| Voz en directo | local (solo texto) / GPT-Live $0,05/min | ~0 / 0-3 $/mes |
| **Total incremental** | Go + Console imágenes + TTS local | **~1 $/mes** |
| **Total sin Go** | Console texto + imágenes + TTS local | **~2-5 $/mes** |

Go cuesta 10 $/mes y no cubre imagen/TTS/realtime; si ya se paga por otros motivos, el coste
incremental del bot es el de las imágenes (menos de 1 $/mes). Si no se paga Go, Console sigue siendo
barato para este volumen.

---

## 12. Alternativas y recomendación

**Hardware del servidor (2026-12-12):** Intel i3-13100 (4 núcleos/8 hilos), 7,5 GB de RAM y **sin
GPU** (UHD 730). Esto descarta autoalojar FLUX/SD o un LLM grande: la TTS/STT en CPU sí es viable,
la generación de imágenes y el modelo de texto no.

### 12.1 Texto: si no se usa Go

| Opción | Qué da | Coste | Pros | Contras | Cuándo |
|---|---|---|---|---|---|
| **OpenCode Go** | DeepSeek V4.1 Flash, GLM-5.4, Qwen4 Max, etc. | 10 $/mes (ya pagado) | Cuota amplia, tools/visión, un solo proveedor | Política orientada a agentes de código; no cubre imagen/TTS/realtime | **Recomendado para texto** si ya lo pagas |
| **OpenCode Console** | Los mismos modelos, pay-as-you-go | ~1-3 $/mes con este uso | Sin cuota fija, uso permitido para cualquier cliente, mismo adaptador | Otro saldo; puede crecer si el bot se anima | Fallback o si se quiere evitar el uso gris de Go |
| **OpenRouter** | Cientos de modelos con una API | Precio del modelo + comisión | Fallback/routing, mucha variedad | Fees, privacidad variable, otra clave | Tercer fallback o experimentos |
| **Groq** | Modelos abiertos con latencia muy baja | Barato, con free tier | Muy rápido, tools en algunos modelos | Catálogo más corto; límites de free tier | Si la latencia es lo crítico |
| **DeepInfra / Together / Fireworks** | Modelos abiertos, OpenAI-compatible | Similar a Console | Precio competitivo | Otra cuenta y otra clave | Si Console no convence |
| **Mistral API** | Mistral Large 4, multilingual | Más caro (~0,68/2,09 $) | Privacidad europea, buen español | Precio | Si la privacidad UE es requisito |
| **Ollama / llama.cpp local** | Qwen/Gemma pequeños | 0 $ | Privado | Sin GPU, 7,5 GB de RAM y 2,2 GB libres: no aguanta 29 tools con calidad | No recomendado |

**Recomendación:** Go para texto y embeddings; Console/OpenRouter como fallback en el adaptador
(`LLM_PROVIDER` + base URL + modelo).

### 12.2 Imágenes

| Opción | Coste/imagen | Pros | Contras | Cuándo |
|---|---|---|---|---|
| **Seedream 5.5** (OpenCode Console) | ~0,020-0,035 $ | Barato, buena adherencia al prompt, edición con referencias, misma cuenta | Otro saldo (Go no incluye imágenes) | **Recomendado** |
| **Grok Imagine 2.0** (OpenCode Console) | ~0,04 $ | Simple, buena calidad, misma cuenta | API xAI distinta | Fallback |
| **Nano Banana 2.1** (OpenCode Console) | ~0,034-0,113 $ | Mejor texto/consistencia; mismo modelo que ya usas | Es un modelo Google (no “sin Gemini”) | Si se acepta Google vía OpenCode |
| **FLUX.2 [klein]** (BFL/fal/Together) | desde ~0,014 $ | Barato, open weights, buena calidad | Otra cuenta/clave; API distinta | Si se quiere calidad/precio fuera de OpenCode |
| **FLUX.2 [pro]** (BFL/fal) | ~0,03-0,05 $ | Muy buena calidad fotorrealista | Otra cuenta; facturación por megapíxel | Fotos de calidad |
| **Ideogram 4.0** | ~0,03-0,10 $ | El mejor para texto dentro de la imagen | Más caro en calidad alta | Carteles/memes con texto |
| **Recraft V4.1** | ~0,035 $ | Vector, estilos, logos | Menos “foto realista” | Diseño/vector |
| **Reve 2.0** | ~0,0067 $ | Muy barato | Calidad/consistencia por verificar | Volumen alto |
| **Autoalojado (SDXL/FLUX)** | 0 $ + luz | Privado | Sin GPU: en CPU tarda minutos y la calidad baja | No viable en este servidor |

Con 53 imágenes en dos meses, el coste es marginal en cualquiera: Seedream ~1,6 $ total, FLUX ~1,3 $,
Ideogram ~2,6 $, Nano Banana ~6 $, GPT Image ~53 $. **No merece la pena añadir otro proveedor**:
Seedream 5.5 en Console es la opción más simple; Ideogram solo si el texto es importante.

### 12.3 Voz en directo

| Opción | Coste | Protocolo | Pros | Contras | Cuándo |
|---|---|---|---|---|---|
| **Desactivar `/conversación`** | 0 $ | — | 0 trabajo, quita Gemini ya | Se pierde la función | **Primera release** |
| **Pipeline local** (Vosk + OpenCode + Supertonic) | Solo texto (~0,01 $/sesión) | Cascada | Sin coste por minuto, reutiliza STT/TTS, control total | Half-duplex, 2-4 s de latencia, 1-2 semanas | **Recomendado después** |
| **GPT-Live 1** (OpenCode Console) | 0,05 $/min | OpenAI Realtime | Full-duplex, tools, menos código que una cascada | 3-7 días de adaptación; coste por minuto | Si se quiere full-duplex ya |
| **OpenAI gpt-realtime-2.1** | ~0,02-0,08 $/min | OpenAI Realtime | Mejor latencia, ecosistema | Otra cuenta OpenAI | Si se sale de OpenCode |
| **ElevenLabs Realtime v1** | 0,08 $/min + LLM | OpenAI Realtime | Mejor calidad de voz, 90+ idiomas | El más caro | Si la voz es el producto |
| **Deepgram Voice Agent** | 0,075 $/min | WebSocket gestionado | STT+LLM+TTS, BYO LLM/TTS, self-host | Otra cuenta; pipeline gestionado | Si se quiere control sin montarlo |
| **LiveKit / Pipecat** | Infra + componentes | WebRTC/orquestación | Muy flexible, self-host | Overkill para un bot de Discord; otra infra | Si crece a más canales |
| **Qwen-Omni Realtime** | Por confirmar | WebSocket/WebRTC | Omni nativo, 36 idiomas | Otro proveedor; menos documentado | Alternativa a seguir |

**Recomendación:** desactivar `/conversación` en la primera release y hacer **pipeline local** después.
Con 28 sesiones en dos meses, pagar 0,05 $/min por GPT-Live no compensa frente a reutilizar Vosk y
Supertonic. Si se quiere full-duplex sí o sí, GPT-Live es la opción con menos código nuevo.

### 12.4 Resumen de stacks

| Prioridad | Texto | Imágenes | TTS | Live |
|---|---|---|---|---|
| **Más barato y controlable** | Go | Console + Seedream | Local | Local (fase 5) |
| **Más rápido de terminar** | Go | Console + Seedream | Local | Desactivado o GPT-Live |
| **Una sola factura** | Console | Console + Seedream | Local | Desactivado |
| **Sin OpenCode** | OpenRouter/Groq | fal/Together + FLUX | Local | Local o GPT-Live |

---

## 13. Decisiones pendientes

1. **Facturación:** Go para texto/embeddings (recomendado si ya se paga) + Console para imágenes.
   Alternativa: Console para todo (más simple, una sola factura, ~2-5 $/mes). Si es Go, asumir el
   matiz de uso distinto al de “coding agent”.
2. **Modelo de texto:** DeepSeek V4.1 Flash (recomendado) vs GLM-5.4/GLM-5.3-Flash. Empezar con
   DeepSeek y dejar GLM como fallback.
3. **Imágenes:** Seedream 5.5 (recomendado, no Google) vs Grok Imagine 2.0 vs Nano Banana 2.1
   (mínimo cambio, modelo Google). Fuera de OpenCode: FLUX.2 [klein] o Ideogram.
4. **TTS:** local Supertonic (recomendado) vs Grok Voice TTS. La local ya está probada.
5. **Voz en directo:** desactivar en la primera release (recomendado) y después pipeline local;
   GPT-Live solo si se quiere full-duplex y se acepta 0,05 $/min.
6. **Node:** quedarse en 22 durante la migración (recomendado) y saltar a 26 después.
7. **Nombre de variables:** `OPENCODE_*` + `LLM_*` (recomendado) vs reutilizar `OPENAI_API_KEY`.
8. **Modelo por servidor:** dejar `duende.model` con IDs de OpenCode o eliminarlo y usar solo `.env`.

---

## 14. Checklist de ejecución

### Día 1

- [ ] Clave de Console y spike de chat/tools/visión.
- [ ] Spike de embeddings.
- [ ] Spike de imagen Seedream/Grok.
- [ ] Escuchar voces y elegir.
- [ ] Confirmar endpoints de speech/realtime o descartarlos.
- [ ] Rellenar la tabla de resultados y cerrar decisiones.

### Día 2-3

- [ ] Adaptador de texto + tools + tests.
- [ ] `generarConGemini` como fachada.
- [ ] `comprobarModelo` y modelo automático.
- [ ] PR a `developer`/`main` con `npm run check`.

### Día 4

- [ ] Embeddings, Plex, panel, alertas y configuración.
- [ ] Tests y despliegue en modo `LLM_PROVIDER=opencode` con el chat.

### Día 5

- [ ] TTS local + notas de voz.
- [ ] Tests y prueba en Discord.
- [ ] Imágenes.
- [ ] Desactivar `/conversación` o spike de GPT-Live.

### Día 6-7

- [ ] Limpieza de Gemini, docs, `npm audit`, backup y despliegue final.
- [ ] Vigilancia 24 h.

---

## Apéndice A — Ejemplos de API

### Chat con tools

```bash
curl -X POST "https://opencode.ai/inference/openai/v1/chat/completions" \
  -H "Authorization: Bearer $OPENCODE_API_KEY" \
  -H "Content-Type: application/json" \
  -H "User-Agent: el-duende/1.0" \
  -d '{
    "model": "deepseek-v4.1-flash",
    "messages": [
      { "role": "system", "content": "Responde breve." },
      { "role": "user", "content": "¿Cuánto saldo tengo?" }
    ],
    "tools": [{
      "type": "function",
      "function": {
        "name": "consultar_saldo",
        "description": "Consulta el saldo del usuario.",
        "parameters": { "type": "object", "properties": {} }
      }
    }],
    "tool_choice": "auto",
    "max_tokens": 512,
    "temperature": 0.7
  }'
```

### Bucle de tool

```json
{
  "role": "assistant",
  "content": null,
  "tool_calls": [{
    "id": "call_1",
    "type": "function",
    "function": { "name": "consultar_saldo", "arguments": "{}" }
  }]
}
```

```json
{ "role": "tool", "tool_call_id": "call_1", "content": "{\"efectivo\":120,\"banco\":300}" }
```

### Embeddings

```bash
curl -X POST "https://opencode.ai/inference/openai/v1/embeddings" \
  -H "Authorization: Bearer $OPENCODE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "model": "text-embedding-3-small", "input": ["hola"], "dimensions": 256 }'
```

### Imagen (Seedream, verificar payload)

```bash
curl -X POST "https://opencode.ai/inference/openrouter/api/v1/images" \
  -H "Authorization: Bearer $OPENCODE_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "model": "seedream-5.5", "prompt": "Un gato detective", "size": "1024x1024" }'
```

### TTS local

```bash
LD_LIBRARY_PATH=/app/vendor/sherpa-onnx \
  node scripts/tts-local.js "Hola, soy el Duende." 5 0.95 5 salida.wav
```

### Ogg para nota de voz

```bash
ffmpeg -y -i salida.wav -c:a libopus -b:a 32k -ar 48000 -ac 1 -application voip salida.ogg
```

---

## Apéndice B — Conversión de `SchemaType`

```js
// Antes
const { Type: SchemaType } = require("@google/genai");
{ type: SchemaType.OBJECT, properties: { cantidad: { type: SchemaType.NUMBER } } }

// Después
{ type: "object", properties: { cantidad: { type: "number" } } }
```

Valores: `OBJECT → object`, `ARRAY → array`, `STRING → string`, `NUMBER → number`,
`INTEGER → integer`, `BOOLEAN → boolean`, `NULL → null`. Si hay `enum`, se copia tal cual.

---

## Apéndice C — Archivos que hay que tocar

```
src/services/geminiClient.js                 → llm/opencode.js + usage/errors
src/services/duende/gemini.js                → fachada a llm/
src/services/duende/embeddings.js            → llm/opencode.embedTexts
src/services/geminiTts.js                    → llm/ttsLocal.js + fachada
src/services/duende/imagenGemini.js          → llm/imagen.js
src/services/duende/liveVoz/*                → llm/liveOpencode.js (fase 5)
src/systems/duende/modeloGemini.js           → modelo automático proveedor neutro
src/systems/duende/config.js                 → LLM_* / OPENCODE_*
src/systems/plexTrofeos/nombres.js           → llm/opencode.chat
src/adminPanel/sistema.js                    → panel proveedor/coste
src/adminPanel/sistemaAlertas.js             → alerta ia-cuota
src/systems/alertas.js                       → alerta ia-cuota
src/systems/resumenAdmin.js                  → resumen proveedor
src/services/duende/herramientas/*.js        → SchemaType → JSON Schema
package.json                                 → quitar @google/genai, subir deps
Dockerfile                                   → runtime/modelo TTS, Node si se actualiza
.env.example                                 → variables nuevas
docs/*                                       → documentación
tests/*                                      → mocks del adaptador
```

---

## Apéndice D — Referencias

- OpenCode Console, modelos y precios: <https://opencode.ai/console/models>
- OpenCode Go (para comparar): <https://opencode.ai/docs/console/go/>
- OpenCode Inference API: <https://opencode.ai/docs/console/api/inference/>
- OpenCode Harnesses y base URLs: <https://opencode.ai/docs/console/harnesses/>
- OpenBot TTS: `/docker/volumes/openbot-data/_data/OpenBot/Pedidos/voz-pruebas/`
- Muestras: `/tmp/opencode/voice-samples/`
- `discord.js` releases: <https://github.com/discordjs/discord.js/releases>
- Node.js releases: <https://nodejs.org/en/about/previous-releases>
