# El Duende — instrucciones del proyecto

Bot de Discord: Node >= 22.12, CommonJS, discord.js v14, better-sqlite3, Jest y lint y formato con Bun (`bun lint` / `bun fmt`, que leen `eslint.config.js` y `.prettierrc.json`). Los comandos se ejecutan en la raíz del repositorio. Todo en español: textos de usuario, documentación y commits.

## Quién hace qué

Se trabaja desde T3 Code con dos papeles:

- **Claude, orquestador**: habla con el usuario, decide y encarga. No escribe código del bot.
- **DeepSeek, `programador`** (`.opencode/agents/programador.md`, en OpenCode Go): hace la tarea entera, de buscar a abrir la PR. Si eres tú, salta a [Skills](#skills).

Para un cambio evidente, el usuario puede hablar directamente con el `programador`, sin Claude.

### Si eres Claude

Para hacer una tarea o elegir la siguiente, carga la skill `tarea` (`/tarea 852`): trae el orden y la plantilla del encargo.

1. **Gasta poco contexto.** Abre como mucho 2 o 3 ficheros para entender la petición; si hace falta buscar más, que lo haga el `programador`. No cargues las skills técnicas: nómbralas en el encargo.
2. **Encarga con `delegate_task`**, con `target`: `{ "providerInstanceId": "opencode", "model": "opencode-go/deepseek-v4.1-flash", "options": { "variant": "high" } }`. Una tarea, un encargo; en paralelo solo si son independientes y con `isolation: "worktree"`. No uses subagentes de Claude salvo que el usuario los pida.
3. **El encargo se entiende solo**: el `programador` no ve la conversación. T3 ya lo arranca con su rol (`default_agent` en `opencode.json`), pero en `full-access` no cuentes con los permisos de su cabecera. Pon: objetivo, ficheros o área, skills, criterios de aceptación, qué no tocar y si abre PR.
4. **Espera el aviso de T3**, sin consultar el estado. Al terminar, lee el diff una vez (`gh pr diff <n>` o `git diff`): entero si toca dinero, migraciones, permisos o releases; si es enorme, las partes delicadas. No repitas sus pruebas si el CI está verde.
5. **Si hay fallos, una ronda de correcciones** con la lista completa. Si sigue mal, replantea el encargo. Si está bien, mergea como dice `git-pr`.
6. Si OpenCode Go falla o se queda sin cuota, dilo y pregunta; no cambies de modelo ni programes tú.
7. Al cerrar una tarea, sugiere abrir un hilo nuevo para la siguiente.

## Skills

Viven en `.claude/skills/` y las leen Claude Code y OpenCode. Quien hace el trabajo carga las que toquen antes de editar, y solo esas.

| Tema | Skill |
|---|---|
| Encargar una tarea de principio a fin (solo Claude) | `tarea` |
| Varias issues seguidas, sin sacar versión (solo Claude) | `paquete` |
| Investigar un fallo del bot en producción (solo Claude) | `fallo` |
| Apuntar una idea como issue o buscar ideas nuevas (solo Claude) | `idea` |
| Pruebas manuales pendientes en Discord (solo Claude) | `probar` |
| Sonidos, voz, `/conectar`, guardia, TTS, escuchar | `voz-sonidos` |
| Duende, chat, IA, personalidad, recuerdos, imágenes, `/trabajar` | `duende-ia` |
| Plex, Seerr, pedidos, reseñas, Wrapped, trofeos | `plex-seerr` |
| Dinero, tienda, banco, mercado, subastas, préstamos, negocios | `economia-dinero` |
| Casino, retos, bingo, póker, carreras, torneos | `casino-juegos` |
| Apuestas, quiniela, partidos, liquidación | `apuestas-liquidacion` |
| Cripto, TTCL | `cripto-ttcl` |
| Niveles, XP, ventajas, logros, pase, rankings | `niveles-ventajas` |
| Sorteos, lotería, elecciones, encuestas, calendario, cumpleaños | `comunidad` |
| Moderación, tickets, roles, mantenimiento | `moderacion-soporte` |
| Avisos, DM, recordatorios, cron, alertas, copias | `tareas-avisos` |
| `/paneladmin`, ajustes | `admin-panel` |
| Botones, embeds, menús, modales | `panel-discord` |
| Un comando nuevo o cambiado | `comando-discord` |
| Base de datos, migraciones | `migracion-sqlite` |
| Tests | `estandar-tests` |
| Docker, despliegue, variables de entorno | `despliegue-docker` |
| Documentación (y al cerrar cualquier cambio) | `docs-proyecto` |
| Rama, commit, PR | `git-pr` |
| Release, versión, tag, subir a `main` | `release` |

Una skill nueva: `.claude/skills/<nombre>/SKILL.md` con `name` igual a la carpeta, una `description` que diga cuándo cargarla y cuándo no, el detalle en `references/` y su fila en esta tabla.

## Dónde mirar

- `docs/SIGUIENTES_PASOS.md`: estado, prioridades y decisiones abiertas. `docs/planificacion/ERRORES.md` y `DEUDA_TECNICA.md`: problemas conocidos.
- `docs/FUNCIONALIDADES.md`: qué hace el bot. `README.md`: estructura. `CONTRIBUTING.md`: ramas, PR y releases.
- `PLAN_ISSUES.md`, `PUNTUACION.md`, `CHANGELOG-ARCHIVO.md` y los diseños de `diseno/` son históricos.

Si un dato importa, compruébalo en el código: la documentación puede ir por detrás.

## Convenciones

- Dependencias: `commands` → `systems`/`services`; nunca al revés. APIs externas, en `src/services/`; SQL, en `src/repositorios/` o `src/systems/`.
- Embeds, botones y modales en `src/paneles/`; los comandos solo reparten. Excepción: `src/panelSonidos/` (Components V2).
- Dinero: siempre por `src/systems/dinero.js`. Excepciones: `systems/casinoTransactions.js` y `adminPanel/bank.js`.
- Esquema: solo con una migración nueva en `src/core/migrations/`; nunca se edita una aplicada.
- Ajustes por servidor: `src/systems/guildSettings/definicion.js` (`DEFAULT_FLAT` y `KEY_TYPES`) y su control en el panel admin.
- Rutas desde `src/core/paths.js`; logs con `createLogger("Módulo")`. Nada de ficheros en la raíz.
- El lint (`eslint.config.js`, con `bun lint`) limita `src/` a 60 líneas por función y 400 por fichero: se parte el fichero, no se sube el límite.
- Tests con BD en memoria, sin Discord ni APIs reales.
- `npm run check` se pasa aquí como `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: el bot de producción corre en esta misma máquina y a plena carga se puede congelar. **No lances `npx jest --coverage` aquí**: llenó la swap y bloqueó el bot 26 min el 2026-12-25 (#881); la cobertura, en la CI o en otra máquina.

## Antes de dar un cambio por terminado

- ¿Llega el código hasta tu cambio (cooldowns, filtros, cachés, salidas tempranas)?
- ¿Qué pasa con los datos que ya hay en producción y con los que empiezan a medias?
- ¿Quién más enseña o usa ese dato? Tienen que coincidir.
- En Discord: ¿se ve bien mirando lo de otra persona?, ¿funciona dos veces seguidas?
- Al menos un test del caso que podría romperlo, `npm run check` en verde y el cambio en `docs/CHANGELOG.md`.
- En la PR, una línea por cada punto que aplique.

## Seguridad

- No leas, imprimas ni subas secretos: `.env` no, `.env.example` sí.
- No toques `data/banco.db`, `logs/`, `models/` ni credenciales. `node -e "require('./src/...')"` abre la BD real: pon `DB_PATH=:memory:` delante.
- Nada de `git reset --hard`, `git clean -fd`, borrados recursivos ni `npm publish` sin permiso explícito.
- Nunca push directo a `main` ni a `developer`. No despliegues.
