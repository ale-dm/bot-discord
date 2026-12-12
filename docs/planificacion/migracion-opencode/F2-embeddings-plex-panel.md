# F2 — Embeddings, panel y alertas

Parte de la [migración a OpenCode](../MIGRACION_OPENCODE.md). Después de esta fase, la memoria de notas del Duende
vuelve a usar embeddings y nada de lo que ve un admin dice «Gemini».

- **Rama:** `feature/<issue>-ia-embeddings-panel` desde `developer`.
- **Depende de:** F1 (`ia/cliente.js`, `ia/config.js` y la migración 100, que ya vació `duende_notas_vectores`).
- **Migración:** ninguna.
- **Estimación:** 1 día.

## Pasos

### Embeddings

1. `ia/cliente.js`: añadir `embeddings(textos, { modelo, dimensiones })` → `POST /embeddings` con
   `{ model, input, dimensions }`; devuelve `data[].embedding` en el mismo orden (ordenar por `index`).
2. `src/services/duende/embeddings.js`: `embedTexts` (l.19) usa `ia/cliente.embeddings` en vez de
   `getGenAI().models.embedContent` (l.22). Se mantienen el contrato (`number[][]` o `null` si falla),
   `EMBEDDING_DIMENSIONS = 256` y `cosineSimilarity`. El modelo sale de `LLM_EMBEDDING_MODEL` (alias
   `DUENDE_EMBEDDING_MODEL`), con el valor por defecto que fije la F0. Si el vector no mide 256, devolver `null` y
   avisar en el log: mezclar tamaños rompe `cosineSimilarity`.
3. Comentarios de cabecera (l.1-2) y de `perfiles/notas.js` (l.1-8, l.42): «la IA» en vez de «Gemini».

### Panel de administración (🩺 Sistema)

4. `adminPanel/sistema.js`:
   - botón de la l.39: etiqueta «🤖 Probar IA»; el `customId` `paneladmin_sis_gemini` **se queda** (l.39 y l.272)
     para no romper mensajes ya enviados;
   - campo de la l.93-99: «IA (desde el arranque)»; si `getUsage` trae coste (paso 7), añadirlo;
   - `probarGemini` (l.208): el log dice «modelo de IA».
5. `adminPanel/sistemaAlertas.js` l.22 y l.26: «IA sin cuota», «un modelo de IA que no funciona», «IA y Odds API».
6. `systems/alertas.js`: `CATEGORIAS.gemini` (l.25) pasa a «🤖 IA (cuota o modelo roto)». La clave `gemini` no cambia
   (vive en `alertas.tipos` guardado y en `definicion.js:99`).

### Uso y resumen semanal

7. `geminiClient.getUsage` (l.78) mantiene sus 5 campos y añade `coste` (suma de `usage.cost` si OpenCode lo
   devuelve; si no, `null`).
8. `discord/mensajes/resumenSemanal.js` l.28: campo «🤖 IA»; mostrar el coste si no es `null`.
9. `systems/resumenAdmin.js` l.5, l.80-84: comentarios y nombres internos (`usoGemini` puede quedarse hasta la F6).

### Modelo por servidor

10. Según la decisión 6 de la F0:
    - **si se mantiene `duende.model`:** el modal de ✏️ Editar IA (`adminPanel/settings/botones.js:121`,
      `modales.js:18-36`) ya prueba el modelo al guardarlo con `comprobarModelo`; solo cambia el texto de ayuda para
      dar un ejemplo de ID de OpenCode;
    - **si se quita:** borrar la clave de `DEFAULT_FLAT`/`KEY_TYPES` (`definicion.js:10`, l.139), el campo del modal y
      la línea de `vistas.js:19`, y añadir una migración que borre las filas `duende.model` (sería la siguiente libre).

## Tests

- `notasEmbeddings` (4): simular `ia/cliente.embeddings` en vez de `getGenAI`; caso de vector con tamaño distinto.
- `alertas`, `resumenAdmin`, `adminFase12`, `guardiaPanel`: textos nuevos; `getUsage` con `coste`.
- Nuevo caso en `tests/iaCliente.test.js` para `embeddings` (orden por `index`, error 4xx).
- `npm run check` en verde.

## Criterios de aceptación

- [ ] Con más notas que el umbral de `perfiles/notas.js`, el Duende elige las relacionadas y
      `duende_notas_vectores` se llena con vectores de 256.
- [ ] 🩺 Sistema muestra «IA», el botón «🤖 Probar IA» funciona y el resumen semanal dice «🤖 IA».
- [ ] Un servidor con `alertas.tipos` = `error,gemini,odds,backup` sigue recibiendo las alertas de cuota.
- [ ] `grep -rn "Gemini" src/adminPanel src/discord/mensajes src/systems/alertas.js` solo devuelve nombres internos.

## Documentación

`CHANGELOG.md`; `FUNCIONALIDADES.md` (panel de Sistema, alertas, resumen semanal); `DEPLOY.md` y `.env.example`
(`LLM_EMBEDDING_MODEL`); `TAREAS.md` (prueba manual del panel y de las notas).

## Rollback

Desplegar la imagen anterior. Los vectores nuevos se quedan en la tabla y, con la versión anterior, los embeddings
fallan por cuota y `notasRelevantes` cae a las últimas notas; si vuelve el modelo de antes, vaciar la tabla con una
migración nueva.
