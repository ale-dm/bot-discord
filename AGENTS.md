# El Duende — instrucciones del proyecto

## Equipo de agentes

- `orquestador` (`primary`): producto, roadmap y decisiones. No escribe código; solo documentación en `docs/**`.
- `explorador` (`all`, solo lectura): mapea el estado actual y propone oportunidades sin decidir el roadmap. Se puede seleccionar directamente o lanzar como subagente.
- `desarrollador` (`all`): implementa en este repositorio, añade tests y ejecuta `npm run check`.
- `revisor` (`all`, solo lectura): audita cambios, riesgos, tests y convenciones. Se puede seleccionar directamente o lanzar como subagente.

Flujo recomendado: `orquestador` → `explorador` (si falta contexto) → `desarrollador` → `revisor` → `orquestador` para decidir y cerrar.

Los mismos cuatro existen en dos herramientas:

- **OpenCode**: `.opencode/agents/<agente>.md`. Es la copia completa del prompt y de los permisos (`permission:`); se cambia de agente con Tab.
- **Claude Code** (terminal o la app de Claude): subagentes en `.claude/agents/<agente>.md`. La sesión principal los lanza cuando el encargo encaja con su `description`, o cuando se le pide («que el revisor mire esto»). Cada uno trabaja con su propio contexto, así que lo que lee no llena la conversación. Sus prompts son cortos y remiten a `.opencode/agents/<agente>.md`, así que hay una sola copia del rol. `explorador` usa `haiku`, `revisor` usa `sonnet` y los otros dos, el modelo de la sesión.

Si cambias el rol de un agente, cámbialo en `.opencode/agents/`. En `.claude/agents/` solo van la `description`, las herramientas (`tools`) y el modelo (`model`).

## Al empezar una sesión

Cuando te digan en qué se va a trabajar, **antes de leer código o proponer nada**: busca el tema en la tabla, carga todas las skills que apliquen y di en una línea cuáles has cargado. Si el tema cambia, carga las nuevas. Si no está claro qué parte se va a tocar, pregúntalo.

| Si dicen… | Carga |
|---|---|
| sonidos, voz, `/conectar`, guardia, TTS, escuchar | `voz-sonidos` |
| Duende, chat, IA, personalidad, recuerdos, imágenes, `/trabajar` | `duende-ia` |
| Plex, Seerr, pedidos, reseñas, Wrapped, trofeos | `plex-seerr` |
| dinero, tienda, banco, mercado, subastas, préstamos, negocios | `economia-dinero` |
| casino, blackjack, ruleta, retos, bingo, póker, carreras, torneos | `casino-juegos` |
| apuestas, quiniela, partidos | `apuestas-liquidacion` |
| cripto, TTCL | `cripto-ttcl` |
| niveles, XP, ventajas, logros, pase, rankings | `niveles-ventajas` |
| sorteos, lotería, elecciones, encuestas, calendario, cumpleaños | `comunidad` |
| moderación, tickets, roles temporales, mantenimiento | `moderacion-soporte` |
| avisos, DM, recordatorios, cron, alertas, copias | `tareas-avisos` |
| `/paneladmin`, ajustes | `admin-panel` |
| botones, embeds, modales | `panel-discord` |
| un comando nuevo o cambiado | `comando-discord` |
| base de datos, migración | `migracion-sqlite` |
| tests | `estandar-tests` |
| Docker, despliegue, variables de entorno | `despliegue-docker` |
| documentación | `docs-proyecto` |
| rama, commit, PR | `git-pr` |
| release, versión, tag, subir a main, sincronizar main | `release` |

## Skills del proyecto y enrutado

Cada agente tiene permitidas solo las skills de su ámbito. No se carga una skill “por si acaso”: se carga cuando la tarea entra en su fila.

| Tarea | Skill | Agente(s) |
|---|---|---|
| Escribir, modificar o revisar tests | `estandar-tests` | `desarrollador`, `revisor`; `explorador` solo para mapear cobertura |
| Configurar OpenCode (agentes, skills, plugins, MCP) | `opencode` | `orquestador`, `desarrollador` |
| Reportar un bug de OpenCode | `report` | `orquestador` |
| Producto, roadmap, ideas, decisiones | — (prompt del orquestador) | `orquestador` |
| Explorar estado, arquitectura y oportunidades | — (prompt del explorador) | `explorador` |
| Migración de BD | `migracion-sqlite` | `desarrollador`, `revisor` |
| Comando nuevo | `comando-discord` | `desarrollador` |
| Panel, botones o modales | `panel-discord` | `desarrollador`, `revisor` |
| Documentación del proyecto | `docs-proyecto` | `desarrollador`, `orquestador` |
| Git, ramas y PR | `git-pr` | `desarrollador` |
| Release: versión, PR a `main`, tag | `release` | `desarrollador` |
| Economía y dinero | `economia-dinero` | `desarrollador`, `revisor` |
| Apuestas y liquidación | `apuestas-liquidacion` | `desarrollador`, `revisor` |
| Plex y Seerr | `plex-seerr` | `desarrollador`, `revisor` |
| Duende e IA | `duende-ia` | `desarrollador`, `revisor` |
| Voz y sonidos | `voz-sonidos` | `desarrollador`, `revisor` |
| Cripto TTCL | `cripto-ttcl` | `desarrollador`, `revisor` |
| XP, niveles, ventajas, logros y pase | `niveles-ventajas` | `desarrollador`, `revisor` |
| Casino, retos y juegos de sala | `casino-juegos` | `desarrollador`, `revisor` |
| Tareas programadas, DM y alertas | `tareas-avisos` | `desarrollador`, `revisor` |
| Sorteos, lotería, elecciones y demás comunidad | `comunidad` | `desarrollador`, `revisor` |
| Moderación, tickets y roles | `moderacion-soporte` | `desarrollador`, `revisor` |
| Panel de administración | `admin-panel` | `desarrollador`, `revisor` |
| Despliegue y Docker | `despliegue-docker` | `desarrollador`, `revisor` |

`opencode` y `report` son skills **integradas** de OpenCode: no viven en `.claude/skills/` y no hay que crearlas. Se mantienen en los permisos de los agentes que las usan.

Reglas:

- Antes de editar, carga las skills de la tabla que toquen.
- No lances subagentes salvo que te lo pidan.
- Carga la skill **solo** si la tarea entra en su fila, y hazlo sin esperar a que te lo pidan: cada agente la activa en cuanto ve que la tarea es suya. Si entran varias, cárgalas todas, empezando por la más específica.
- La activación automática depende de la `description` de cada `SKILL.md`: debe decir cuándo cargarla («Cárgala siempre que…») y cuándo no.
- Si no hay skill aplicable, trabaja con el prompt del agente y este `AGENTS.md`.
- No cargues una skill para una tarea que no sea suya. En OpenCode, el permiso `skill` de cada agente ya lo impide; en Claude Code, depende de esta tabla y de la sección «Skills» de cada agente.
- Al crear una skill nueva: añádela a esta tabla y a los permisos `skill` de los agentes que deban usarla.
- Formato común: la skill vive en `.claude/skills/<nombre>/SKILL.md` y su `name` es ese mismo `<nombre>` (minúsculas y guiones). OpenCode y Claude Code leen esa carpeta, así que hay una sola copia para los dos. En OpenCode, los permisos de cada agente van en `permission:` (singular) con las claves `edit`, `bash`, `task` y `skill`; gana la última regla que coincide, así que `"*"` va primero.
- Mantén `SKILL.md` corto (reglas y un índice) y deja el detalle en `references/`, para que cargar la skill cueste poco contexto.
- Las skills propias del proyecto están solo en `.claude/skills/`, y los agentes, en `.opencode/agents/` (con sus subagentes de Claude Code en `.claude/agents/`). Las integradas (`opencode`, `report`) vienen con OpenCode. Abre OpenCode, o la sesión de la app de Claude, en la raíz de este repositorio: si no, no se cargan ni los agentes ni las skills.

## Dónde está el código

- Este repositorio es `bot-discord` (git, Node >= 22.12, CommonJS, Discord.js v14, better-sqlite3, Jest, ESLint y Prettier).
- Salvo que se indique otra cosa, trabaja siempre dentro de este repositorio.
- Los comandos se ejecutan en la raíz del repositorio.

## Documentación que hay que leer antes de decidir o tocar código

- `docs/SIGUIENTES_PASOS.md`: estado actual, prioridades y decisiones abiertas.
- `docs/planificacion/ERRORES.md` y `DEUDA_TECNICA.md`: problemas conocidos.
- `docs/FUNCIONALIDADES.md`: qué hace el bot y qué comandos existen.
- `README.md` y `CONTRIBUTING.md`: estructura, convenciones y flujo de ramas.

`docs/planificacion/PLAN_ISSUES.md` (plan ya terminado) y `PUNTUACION.md` (línea base del 2026-10-10) son histórico:
solo si la tarea los necesita.

No des por hecho el contenido de memoria: si un dato importa, léelo del repositorio. Algunos números de la documentación pueden estar desfasados; por ejemplo, para migraciones comprueba siempre el número más alto real en `src/core/migrations/`.

## Comandos

Dentro del repositorio:

- `npm test` — Jest, con BD en memoria.
- `npm run check` — ESLint + Prettier + Jest. Es la verificación obligatoria antes de dar algo por terminado.
- `npm run lint`, `npm run format`, `npm run format:check`.
- `npm run db:check`, `npm run db:backup` — solo cuando haga falta; nunca tocar la BD real sin permiso.

## Arquitectura y convenciones clave

- Dependencias: `commands` → `systems`/`services`; nunca al revés.
- Los mensajes/embeds/botones van en `src/paneles/`; los comandos solo reparten. **Excepción**: `src/panelSonidos/` es el panel de `/sonidos` en Components V2 y vive en su propia carpeta (payload, V2 y handlers juntos, aislado de `src/paneles/`; ver la skill `panel-discord` y su referencia de Components V2).
- La lógica compartida va en `src/systems/`; las APIs externas en `src/services/`.
- Rutas siempre desde `src/core/paths.js`, nunca relativas al fichero.
- Logs con `require("../../core/logger").createLogger("Módulo")`.
- Dinero: todo movimiento pasa por `src/systems/dinero.js`. Excepciones documentadas: `systems/casinoTransactions.js` y `adminPanel/bank.js`.
- Base de datos: ninguna tabla se crea desde un comando. Cambios de esquema = migración nueva en `src/core/migrations/NNN_nombre.js`. Nunca editar una migración ya aplicada.
- Ajustes por servidor: `src/systems/guildSettings/definicion.js` (`DEFAULT_FLAT` y `KEY_TYPES`) + control en el panel admin.
- Botones/menús/modales: `componentHandlers` con prefijos propios; cada `customId` debe ser único en el mensaje.
- Límites de Discord: 5 botones por fila, 5 filas por mensaje, 45 caracteres de etiqueta en modales.
- ESLint limita `src/` a 60 líneas por función y 400 por fichero. No subir el límite: partir el fichero y mantener fachadas cuando sea necesario.
- Nada de escribir ficheros en la raíz del proyecto: datos en `data/`, logs en `logs/`, temporales en la carpeta temporal del sistema.
- Los tests usan BD en memoria y no tocan Discord, Odds API, Tautulli, Seerr, TMDB ni Gemini.
- Mensajes de usuario, documentación y commits en español.

## Flujo de trabajo

- Ramas: `feature/<issue>-algo-corto` o `fix/<issue>-algo-corto` desde `developer`; PR contra `developer`; `developer` → `main` con merge commit.
- Nunca push directo a `main` ni a `developer`.
- Antes de commit: `npm run check` en verde.
- Cada cambio: apuntarlo en `docs/CHANGELOG.md`; si cambia lo que ve el usuario, también en `docs/FUNCIONALIDADES.md`; si requiere prueba manual en Discord, en `docs/planificacion/TAREAS.md`; si añade migración o variable de entorno, en `docs/DEPLOY.md`.

## Antes de dar un cambio por terminado

- Recorre el camino que ya existe donde metes lo nuevo (cooldowns, filtros, cachés, salidas tempranas): ¿llega el código
  hasta tu cambio?
- ¿Qué pasa con los datos que ya hay en producción, y con los que empiezan a medias?
- ¿Quién más enseña o usa este mismo dato? Tienen que coincidir.
- Si se ve en Discord: ¿se ve bien mirando lo de otra persona?, ¿funciona dos veces seguidas?
- Escribe al menos un test del caso que podría romperlo, no solo del que funciona.
- En la descripción de la PR, responde en una línea a cada punto que aplique.

## Seguridad

- No leer, imprimir ni commitear secretos. `.env.example` sí se puede leer; `.env` no.
- No tocar `data/banco.db`, `logs/`, `models/` ni credenciales.
- No ejecutar comandos destructivos (`git reset --hard`, `git clean -fd`, borrados recursivos, `npm publish`) sin autorización explícita.
