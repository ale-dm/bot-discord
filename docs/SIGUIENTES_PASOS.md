# Siguientes pasos

Para quien coja el proyecto ahora: dónde está, qué comprobar primero y qué decisiones quedan abiertas. Actualizado el
2026-12-14 (tarde). Si algo de aquí ya está hecho, borrarlo (y apuntarlo en el [CHANGELOG](CHANGELOG.md)).

Para entender el proyecto en general: [README](../README.md) (puesta en marcha y convenciones),
[FUNCIONALIDADES](FUNCIONALIDADES.md) (qué hace el bot), [DEPLOY](DEPLOY.md) (cómo se despliega) y las ideas, que son
issues en GitHub con la etiqueta `feature-idea` ([FEATURES](planificacion/FEATURES.md) solo redirige allí).

## 1. Dónde estamos

- El panel de sonidos se rehízo el 2026-12-14: opciones y «otros sonidos» en la fila de abajo, mezcla (varios a la vez),
  YouTube, MyInstants, TTS, favoritos, un panel por canal y XP por sonido. Lo pendiente está en las issues.
- En el servidor principal hay una escalera de diez roles (niveles 2 a 50), cada uno con un permiso, y ventajas dentro del
  bot por nivel (`src/systems/ventajas.js`). Los roles de administración ya solo dan acceso a canales.
- Producción corre `main`. Se despliega con «Pull and redeploy» en Portainer (o construyendo la imagen y recreando el
  contenedor con el fichero del stack).
- Migraciones: en `main` hasta la `108_sonido_favoritos`. La siguiente libre se mira siempre en `src/core/migrations`.
- `npm run check` (ESLint con límites de tamaño, Prettier y Jest): unos 3.700 tests. Con la máquina cargada fallan a veces
  los de rendimiento y los que lanzan otro proceso (`plex:check`); pasan al repetirlos.

## 2. Lo primero, en este orden

1. **Probar en Discord** lo del 2026-12-14: la lista está en [TAREAS](planificacion/TAREAS.md), de T-37 a T-48.
2. **Copia de seguridad** de `data/banco.db` antes de cada despliegue (`npm run db:backup` dentro del contenedor).
3. **Ventajas por nivel**: ya se cambian sus escalones desde `/paneladmin` → Niveles → 🎁 Ventajas (#789) y están hechas
   #792, #793, #794, #804, #806, #807, #808, #809 y #810. Quedan abiertas #799 (fondo o color de perfil, ligada a #692),
   #802 (bienvenida hablada), #803 (distintivo en rankings), #805 (trato del Duende) y #812 (modo caos, requiere #754).

## 3. IA híbrida: Gemini + OpenCode de fondo

La migración completa a OpenCode **queda descartada** (2026-12-12). El plan, los modelos y el coste están en
[planificacion/IA-GEMINI-OPENCODE.md](planificacion/IA-GEMINI-OPENCODE.md).

- En producción el chat y los embeddings van por **OpenCode** (`OPENCODE_CHAT=1`, `OPENCODE_EMBEDDINGS=1`), igual que
  las tareas de fondo (`OPENCODE_FONDO=1`); Gemini queda de respaldo. La voz usa Edge TTS.
- **Gemini está sin saldo** (error 402): `/imagen` y el respaldo no funcionan hasta recargar en AI Studio.
- `/conversación` está apagado (`DUENDE_LIVE_MODEL=desactivado`).

## 4. Decisiones pendientes

Ninguna de estas se ha implementado; cada una necesita una respuesta antes de tocar código.

- **Roles de Discord en el pase de batalla.** El diseño los proponía (moderación, emojis…) y no se han concedido, porque
  los permisos del servidor los decide el servidor. Si se quieren, se harían uno a uno y con confirmación explícita.
- **Recompensa del pase**: ahora son monedas (80…2.500, más un bonus de 2.000 al final). Se podría cambiar a TTCL.

## 5. Ideas abiertas y plan

El [plan de las issues](planificacion/PLAN_ISSUES.md) está **terminado**; después se han abierto issues nuevas de sonidos,
`/conectar`, el chat, `/perfil`, `/tts` y `/conversación` (#638 en adelante). Cada idea nueva se añade como issue con la etiqueta `feature-idea`; las decisiones pendientes de la sección 4 (roles y
recompensa del pase de batalla) siguen sin respuesta.

## 6. Mapa de lo nuevo

| Fichero | Qué hace |
|---|---|
| `src/commands/plex/plex.js`, `src/paneles/plex.js` | `/plex` con botones: cine, para ti, Wrapped y perfil |
| `src/systems/plexWrapped.js` | Wrapped mensual privado: un DM por persona (día 1, desde las 10:00 de Madrid) |
| `src/systems/sonidos.js`, `src/systems/presencia.js` | Guardar y reproducir sonidos; la presencia de `/conectar` (15, 30, 60 o 120 min) |
| `src/systems/ocupacion.js` | Quién ocupa el audio de un servidor: `/conectar` es el dueño y los demás reutilizan su conexión |
| `src/commands/voz/sonidos.js`, `src/commands/voz/conectar.js` | `/sonidos` (tablero de botones) y `/conectar` |
| `src/adminPanel/sonidos.js` | `/paneladmin` → 🔊 Sonidos: subir (modal con archivo) y borrar |
| `src/systems/pase/pase.js`, `src/paneles/pase.js`, `src/commands/progresion/pase.js` | Pase de batalla; `/pase` |
| `src/systems/achievementsSystem.js` | Cada logro completado da XP de pase (no los de la importación de Plex) |
| `src/systems/apuestas/misJugadas.js`, `src/paneles/misJugadas.js` | Combinadas en 📋 Mis jugadas y en las estadísticas |
| `src/adminPanel/apuestas.js` | `/paneladmin` → ⚽ Apuestas, incluidos los premios de la liga |
| `src/systems/duende/recuerdosAuto.js` | Recuerdos automáticos del Duende (las admins deciden por DM) |
| `src/systems/retos/` | Retos separados por tipo (crear, duelos, porras, partidos, cobros, persistencia y revisión). `systems/retos.js` es la fachada |
| `src/services/duende/chat/`, `src/paneles/duendeAcciones.js` | El flujo de «hablar» del Duende y las acciones de su panel. `commands/duende/duende.js` es la fachada del comando |
| `src/services/duende/liveVoz/` | Voz en directo: constantes, sesión, declaraciones de herramientas, conexión con Gemini y captura (la tertulia) |
| `src/systems/guildSettings/` | Ajustes: la lista (`definicion.js`), los valores, el acceso con caché, los permisos de comandos y los límites |
| `src/juegos/apuestas/quiniela/`, `src/systems/apuestas/liquidacion/` | Editor y botones de la quiniela; la liquidación en partes (caducidad, partidos, quinielas, orquesta y anuncios) |
| `src/paneles/perfil/` | Pantallas de `/perfil`: básicos, embeds, logros, ficha y rankings |
| `src/systems/apuestas/ranking.js`, `src/core/migrations/043_resumen_apuestas.js` | Ranking de apostadores: lee `apuestas_resumen`, que se reconstruye al terminar cada liquidación (`liquidacion/orquesta.js`) |
| `src/systems/casino/` | Reglas de ruleta, tragaperras, adivinar y ppt; los cobros del blackjack están en `systems/blackjackCobros.js` |
| `src/services/duende/` | Chat, voz en directo (`liveVoz/`), herramientas del Duende y la generación de imagen (`imagenGemini.js`) |
| `src/systems/plexFichas/`, `src/systems/plexTrofeos/`, `src/systems/duende/perfiles/` | Partes de Plex y de los perfiles del Duende, cada una en su módulo; la fachada conserva el nombre antiguo |
| `src/adminPanel/apuestas/`, `niveles/`, `plex/` | Vistas y botones de cada sección de `/paneladmin` |
| `src/paneles/retos*.js` | Retos: pestaña, pasos, mensaje público y piezas privadas; `paneles/retos.js` es la fachada |

Al partir un fichero, la fachada conserva los nombres que ya usaba el resto del código; así el resto no cambia.

## 7. Recetas

- **Una migración nueva**: el siguiente número libre (hoy el `109`; compruébalo siempre en la carpeta) en `src/core/migrations`, con `up(db)`. Nunca editar
  una que ya se haya aplicado en producción. En `tests/plexImportacion.test.js` el número de migraciones se cuenta solo
  (`runMigrations(bd)`), así que no hay que tocarlo.
- **Un comando nuevo**: el módulo en `src/commands/…`, con `data` y `run`, y su nombre en la lista de
  `tests/parte8Admin.test.js`. Si tiene botones, `componentHandlers` con un prefijo propio. Añadirlo a `/ayuda`
  (`src/commands/general/ayuda.js`) y a [FUNCIONALIDADES](FUNCIONALIDADES.md).
- **Un ajuste nuevo**: su clave y tipo en `src/systems/guildSettings/definicion.js` (las dos listas, `DEFAULT_FLAT` y
  `KEY_TYPES`), y su control en el panel admin correspondiente.
- **Un logro de pase**: si el evento da XP de pase, usar `pase.registrarSeguro(guildId, userId, categoria, cantidad)`
  con una categoría de `CATEGORIAS` (`src/systems/pase/pase.js`), con su tope diario.

## 8. Convenciones (resumen)

- `npm run check` antes de cada commit (ESLint, Prettier y Jest).
- Merges: los PRs de una feature a `developer` se hacen con squash, como dice [CONTRIBUTING](../CONTRIBUTING.md); de `developer` a `main`, con merge commit.
- ESLint limita el tamaño en `src/` a 60 líneas por función y 400 por fichero, que es la meta de la puntuación (el catálogo de logros queda fuera por ser datos). No se sube el límite para pasar un fichero: se parte.
- Cada cambio, en el [CHANGELOG](CHANGELOG.md) y, si cambia lo que ve la gente, en
  [FUNCIONALIDADES](FUNCIONALIDADES.md); lo que haya que probar a mano, en [TAREAS](planificacion/TAREAS.md); las
  migraciones, en [DEPLOY](DEPLOY.md).
- Discord limita las filas de botones (5 por fila, 5 filas por mensaje) y los textos de los modales (45 caracteres de
  etiqueta): revisarlo al añadir controles.
- Ojo con `node -e "require('./src/...')"` fuera de los tests: abre `data/banco.db` y aplica las migraciones pendientes.
  Para curiosear, `DB_PATH=:memory:` delante.
- Mensajes de commit en español, explicando el porqué.
