# F5 — `/conversación` en mantenimiento

Parte de la [migración a OpenCode](../MIGRACION_OPENCODE.md). Gemini Live no tiene sustituto directo y barato, así que
`/conversación` responde «en mantenimiento» y deja de cargar `liveVoz`. Así la F6 puede quitar `@google/genai` sin
romper el arranque. El sustituto (pipeline local Vosk + OpenCode + TTS local, o GPT-Live) es un plan aparte.

- **Rama:** `feature/<issue>-conversacion-mantenimiento` desde `developer`.
- **Depende de:** F1 (para no dejar el bot sin ninguna IA a la vez). Es independiente de F2-F4.
- **Migración:** ninguna.
- **Estimación:** 0,5 día.

## Situación

- Solo `src/commands/voz/conversacion.js:5` hace `require` de `services/duende/liveVoz`.
- `liveVoz/conexion.js:14-15` importa `Modality` de `@google/genai` y `getGenAI`; `liveVoz/declaraciones.js:3`, `Type`.
- `liveVoz/constantes.js:3` importa `GEMINI_TTS_VOICE` de `geminiTts` (la F3 mantiene ese nombre).
- `liveVoz/sesion.js` y `captura.js` usan `duende/mezclador.js`.
- `tests/guardia.test.js:8` importa `comprobarInicio` de `liveVoz/sesion` (el test dice que «/conectar y
  /conversación no tocan la guardia»).

## Pasos

1. `commands/voz/conversacion.js`: quitar el `require` de `liveVoz` (l.5). `run` responde, efímero:
   «🛠️ La conversación en directo está en mantenimiento mientras cambiamos de proveedor de IA. Puedes seguir usando
   /tts y hablar con el Duende por texto o por voz.» Se mantienen el nombre, las opciones y la descripción del
   comando, para no tener que volver a registrarlo dos veces; si se prefiere quitarlo de la lista, borrar el fichero
   y volver a registrar los comandos.
2. Variables `DUENDE_LIVE_*` (`.env.example` l.67-73): comentario «sin uso mientras `/conversación` esté en
   mantenimiento».
3. `liveVoz/`, `mezclador.js` y sus tests **no se tocan** en esta fase: siguen pasando porque cargan los módulos
   directamente.

## Tests

- `conversacionCobertura` (12): se sustituye por 2-3 casos del stub (responde efímero, no carga `liveVoz`: comprobar
  con `jest.isolateModules` que `require.cache` no tiene `liveVoz`).
- `liveVoz` (30), `tertuliaVoz` (3), `guardia` (18): sin cambios en esta fase.
- `npm run check` en verde.

## Criterios de aceptación

- [ ] `/conversación` responde el mensaje de mantenimiento y no entra al canal.
- [ ] Al arrancar, `liveVoz` no está en `require.cache`.
- [ ] `/conectar`, `/escuchar`, `/tts` y la guardia siguen funcionando.

## Documentación

`CHANGELOG.md`; `FUNCIONALIDADES.md` (`/conversación` en mantenimiento); `TAREAS.md` (comprobar el mensaje);
`SIGUIENTES_PASOS.md` (decisión pendiente: sustituto de la voz en directo).

## Rollback

Desplegar la imagen anterior. Sin migración. Con la versión anterior `/conversación` vuelve a fallar por la cuota de
Gemini.
