# IA híbrida: Gemini principal + OpenCode de fondo

> **Estado:** decisión tomada el **2026-12-12**. La migración completa a OpenCode queda **descartada**.
> **Objetivo:** seguir con Gemini (modelos baratos) y usar **OpenCode Go** solo para tareas de fondo,
> como complemento y red de seguridad. El chat, las herramientas, `/imagen`, `/tts` y la conversación en directo
> siguen en Gemini.
> **Después de esta decisión:** el chat, `/resumen` y los embeddings también pueden ir por OpenCode (`OPENCODE_CHAT=1`,
> `OPENCODE_EMBEDDINGS=1`) y así están en producción, con Gemini de respaldo en el chat. Las secciones 1, 6 y 7 son la
> decisión original; lo vigente es la [sección 3](#3-opencode-de-fondo) y [SIGUIENTES_PASOS](../SIGUIENTES_PASOS.md).

---

## 1. Decisión

| Pieza | Proveedor | Por qué |
|---|---|---|
| Chat del Duende, herramientas, visión | **Gemini** | Es donde está la personalidad, el bucle de tools y el contexto; no se toca |
| Trofeos de Plex, espontáneos, recuerdos, `/trabajar` | **OpenCode Go** (si `OPENCODE_FONDO=1`) | Son llamadas de un turno, sin tools; descargan Gemini y no se caen si Gemini falla |
| `/imagen` | **Gemini** | Ya funciona; el modelo se actualiza a uno barato |
| `/tts` y respuestas habladas | **Gemini** | Ya funciona; se usa el modelo Lite, más barato |
| Conversación en directo (Live) | **Gemini** | No hay sustituto barato directo; se queda como está |
| Embeddings de notas | **Gemini** | Sin uso real hoy; no compensa duplicar |

**No se migra.** La migración completa costaba 5-7 días, obligaba a cambiar 54 ficheros y a decidir
qué hacer con la voz en directo. Con los modelos baratos de Gemini y OpenCode Go para el fondo, el
coste es de unos pocos dólares al mes y el riesgo es mucho menor.

---

## 2. Gemini: modelos de producción

### 2.1 Antes y después de los deprecados

| Antes | Fecha | Después | Precio |
|---|---|---|---|
| `gemini-2.5-flash` | 2026-12-01 (auto) | `gemini-3.5-flash-lite` | $0,30 / $2,50 |
| `gemini-2.5-pro` | 2026-12-01 (auto) | `gemini-3.8-flash` | $0,75 / $3,75 hasta 2026-12-31 |
| `gemini-3-pro-image-preview` | 2026-06-25 | `gemini-3-pro-image` | ~$0,134/imagen |
| `gemini-2.5-flash-image` | 2027-03-15 | `gemini-3.1-flash-lite-image` | ~$0,0336/imagen |
| `gemini-2.5-flash-preview-tts` | 2026-12-18 | `gemini-3.8-flash-tts` / `-lite-tts` | $0,00225 / $0,0015 por 10 s |
| `gemini-3.1-flash-tts-preview` | 2026-12-18 | `gemini-3.8-flash-tts` / `-lite-tts` | igual |
| `gemini-3.8-live` | sin shutdown | `gemini-4-live` (recomendado) | $0,005 / $0,018 por minuto |
| `gemini-embedding-001` | 2028-05-14 | `gemini-embedding-2` | $0,15 → $0,20/M |

`gemini-2.5-flash-lite` **no está deprecado** y sigue disponible a **$0,10 / $0,40**. Es la opción
más barata y usa la API antigua, así que no obliga a cambiar el código.

### 2.2 Configuración recomendada en producción

```dotenv
GEMINI_MODEL=gemini-2.5-flash-lite
GEMINI_FALLBACK_MODELS=gemini-2.5-flash-lite,gemini-3.1-flash-lite,gemini-3.5-flash-lite
IMAGE_GEN_MODEL=gemini-3.1-flash-lite-image
GEMINI_TTS_MODEL=gemini-3.8-flash-lite-tts
GEMINI_TTS_FALLBACK_MODELS=gemini-3.8-flash-tts
DUENDE_LIVE_MODEL=gemini-3.8-live
DUENDE_EMBEDDING_MODEL=gemini-embedding-001
```

- `GEMINI_MODEL`: si `2.5-flash-lite` se queda corto con las 29 tools, subir a `3.1-flash-lite` ($0,25/$1,50) o `3.5-flash-lite`
  ($0,30/$2,50) o `3.8-flash` ($0,75/$3,75 hasta el 31-dic). El texto sigue siendo barato.
- `IMAGE_GEN_MODEL`: `3.1-flash-lite-image` es la opción barata; `3-pro-image` (~$0,134) si se
  quiere más calidad.
- `GEMINI_TTS_MODEL`: `3.8-flash-lite-tts` es más barato que `3.8-flash-tts`.
- No cambiar a `3.8-flash` sin adaptar el código: `thinking_budget` pasa a `thinking_level`, hay que
  quitar `temperature`/`top_p`/`top_k` y revisar los `call_id` de las tools.

---

## 3. OpenCode de fondo

### 3.1 Qué tareas van a OpenCode

| Tarea | Archivo | Por qué |
|---|---|---|
| Nombres de trofeos de Plex | `src/systems/plexTrofeos/nombres.js` | 48 llamadas/día, sin tools, respuesta JSON |
| Mensajes espontáneos | `src/systems/duende/espontaneo.js` | Una frase corta, sin tools |
| Recuerdos automáticos | `src/systems/duende/recuerdosAuto.js` | Extraer un recuerdo de un texto |
| `/trabajar` | `src/systems/duende/trabajo.js` | Una frase corta, sin tools |

Con `OPENCODE_CHAT=1` van también el **chat principal** (con sus 30 herramientas), `/resumen` y el resumen
de la conversación en directo: todo lo que pasa por `generarConGemini`. Con `OPENCODE_EMBEDDINGS=1`, los **embeddings** de
las notas. Probado en vivo con Go: `hy4-flash` y `gpt-6-luna` llaman bien a las herramientas, leen imágenes y los
embeddings (`text-embedding-3-small`, 256 dimensiones) se cobran de la cuota de Go.

Siguen en Gemini porque Go no los tiene: `/imagen`, la voz (TTS) y la conversación en directo (Live).

### 3.2 Cómo funciona

- `src/services/llm/opencode.js`: cliente mínimo OpenAI-compatible.
  - `POST {OPENCODE_BASE_URL}/openai/v1/chat/completions`.
  - `Authorization: Bearer`, `x-opencode-session`, `User-Agent: el-duende/1.0`.
  - Modelo por defecto `hy4-flash` (el más barato de Go: $0,07/$0,28 por 1M, sin retención y sin región
    Global); JSON con `response_format`. `deepseek-v4.1-flash` ($0,15/$0,60, el doble en horas punta) exige
    activar la región Global en Settings › Privacy.
  - Timeout `OPENCODE_TIMEOUT_MS` (15 s): si OpenCode no contesta, se pasa a Gemini sin hacer esperar a `/trabajar`.
- `src/services/llm/fondo.js`: fachada.
  - Si `OPENCODE_FONDO=1` y hay `OPENCODE_API_KEY`, prueba OpenCode.
  - Si OpenCode falla o responde vacío, **cae a Gemini** con el mismo prompt; la tarea no se pierde.
  - Si el flag está apagado, todo sigue en Gemini como antes (`generarConGemini`, con la instrucción de
    brevedad y los filtros de seguridad de siempre).
  - A OpenCode se le pide al menos 1024 tokens de salida, por si el modelo razona antes de contestar.
- `src/services/llm/fondoTexto.js`: texto de fondo (espontáneos, recuerdos, `/trabajar`).
- Chat (`OPENCODE_CHAT=1`): `generarConGemini` prueba primero `opencode.conversar`, con las mismas declaraciones
  de herramientas pasadas a JSON Schema, como mucho 2 vueltas con herramientas (`OPENCODE_MAX_RONDAS`) y
  `tool_choice: "none"` en la última. Sin razonar (`reasoning_effort: "none"`, `OPENCODE_REASONING`): ~6 veces menos
  tokens de salida con `hy4-flash`. Si falla antes de ejecutar
  ninguna herramienta, responde Gemini; si ya ejecutó alguna, no se repite (no se pide dos veces a Seerr). Con el
  chat en OpenCode, al arrancar no se prueba el modelo de Gemini.
- Embeddings (`OPENCODE_EMBEDDINGS=1`): la caché de vectores de las notas lleva el modelo en el hash, así que se
  recalculan una vez y no se mezclan con los de Gemini. Si OpenCode falla, se usan las últimas notas.
- `src/services/duende/geminiAjustes.js`: instrucción breve, filtros y pensamiento por modelo
  (`thinkingBudget` en los 2.x; `thinkingLevel` MINIMAL/LOW en los 3.x, que no aceptan `thinkingBudget: 0`).
- El logger tapa `OPENCODE_API_KEY` y `Authorization: Bearer ...` (DT-28 resuelto).

### 3.3 Variables

```dotenv
OPENCODE_FONDO=1
OPENCODE_API_KEY=
OPENCODE_BASE_URL=https://opencode.ai/inference/go
OPENCODE_MODEL=hy4-flash
OPENCODE_TIMEOUT_MS=15000
OPENCODE_SESSION=el-duende-fondo
OPENCODE_CHAT=1
OPENCODE_EMBEDDINGS=1
# OPENCODE_CHAT_MODEL=hy4-flash          # el más barato; no cambiar sin mirar el precio
# OPENCODE_REASONING=none
# OPENCODE_MAX_RONDAS=2
# OPENCODE_EMBEDDING_MODEL=text-embedding-3-small
```

Con Go se usa `/inference/go`; con Console, `https://opencode.ai/inference`. La misma clave sirve
para los dos, pero el saldo y la cuota son distintos.

---

## 4. Coste

Con el histórico real antes de los 402 (24-sep a 26-oct, 33 días): 121 respuestas, 273 trofeos,
8 imágenes, 28 TTS y 72,5 min de Live.

| Configuración | Texto | Imágenes | TTS | Live | Total/mes |
|---|---:|---:|---:|---:|---:|
| Producción anterior (2.5 Flash + 3 Pro Image + 3.8 TTS) | $0,24 | $0,97 | $0,06 | $1,52 | **~$2,78** |
| Gemini barato + OpenCode de fondo | $0,06 | $0,24 | $0,04 | $1,52 | **~$1,86** |
| Gemini barato, sin Live | $0,06 | $0,24 | $0,04 | $0,00 | **~$0,35** |

- El texto es calderilla; el gasto real es **Live** (~$1,52/mes) y las **imágenes** (~$0,24-0,97).
- Con el cron actual de trofeos (48/día), añade ~$0,10/mes con 2.5 Flash-Lite.
- 10 € (≈$10,8) duran **~5 meses** con Live y **mucho más** sin Live.
- OpenCode Go ya está pagado: las tareas de fondo consumen una parte mínima de la cuota.

---

## 5. Puesta en marcha

1. **Recargar 10 € en Google AI Studio** (es puntual, no suscripción).
2. **Actualizar el `.env` de Portainer** con la configuración de la sección 2.2.
3. **Añadir `OPENCODE_API_KEY`** y poner `OPENCODE_FONDO=1` cuando se quiera probar el fondo.
4. **Probar en Discord**:
   - hablar con el Duende y una tool real (`consultar_saldo`);
   - `/imagen` con y sin referencia;
   - `/tts` en un canal de voz;
   - dejar el cron de trofeos y comprobar que los nombres salen;
   - forzar un fallo de OpenCode (clave mala) y ver que cae a Gemini.
5. **Copilot:** si se cancela Pro+ (40 €), mantener OpenCode Go (10 $). Si se necesita
   autocompletado en el IDE, bajar a Copilot Pro (10 $) o usar el free tier.

---

## 6. Lo que no se hace

- No se migra el chat a OpenCode: la personalidad, las tools y el contexto están en Gemini.
- No se usa Go para el chat principal: su política está pensada para agentes de código.
- No se duplican embeddings ni memoria semántica.
- No se toca la conversación en directo; se queda en Gemini.
- No se hace un LLM local: el servidor no tiene GPU y 7,5 GB de RAM.

---

## 7. Siguiente paso opcional

Si el fondo funciona, el siguiente complemento es un **fallback de texto para el chat**: Gemini
primero y, si da 402/429/503/timeout, OpenCode con el mismo bucle de tools. Eso requeriría convertir
las 29 tools a JSON Schema y compartir el bucle, pero es la red de seguridad que habría evitado el
apagón actual. No es necesario para la primera versión.
