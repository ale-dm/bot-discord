# Cómo trabajamos

Varias personas y agentes de IA escriben en este repo. Para no pisarnos el trabajo ni romper lo que corre en el NAS:

Los agentes siguen además [`AGENTS.md`](AGENTS.md): Claude orquesta desde T3 Code y DeepSeek (`programador`) hace las tareas.

## Ramas

- **`main`** — lo que corre en producción (el NAS). Solo llega aquí por PR desde `developer`, nunca con push directo.
- **`developer`** — rama de integración. Aquí se juntan las features antes de pasar a `main`. Tampoco se le hace push
  directo: cada cosa nueva entra por PR desde su propia rama.
- **`feature/lo-que-sea`** (o `fix/`, `refactor/`, `docs/`, `chore/`) — una rama por cada cosa que se esté haciendo, creada
  desde `developer`. Cuando esté lista, PR contra `developer`.

De vez en cuando (cuando `developer` lleve un rato estable, no cada commit) se abre un PR de `developer` → `main`.

```
feature/x ──┐
             ├─▶ developer ──▶ main (al NAS)
feature/y ──┘
```

**Una rama (y un PR) por cada cosa.** Si varios issues son el mismo refactor troceado (p. ej. #472/#474/#475, «separar
capas»), pueden compartir rama y PR: entonces el nombre los cubre todos (`refactor/472-475-...`) y la descripción pone
`Closes #472, #474, #475`. Fuera de ese caso, nada de mezclar ideas en una rama.

## Flujo del día a día

**Nombre de la rama**: `feature/<nº issue>-algo-corto`, `fix/<nº issue>-algo-corto` o `refactor/<nº issue>-algo-corto`
(p. ej. `feature/12-liga-pronosticos` para el issue #12). Lo que no cierra ninguna issue
(documentación, mantenimiento) va como `docs/algo-corto` o `chore/algo-corto`. Así se ve de un vistazo a qué idea
corresponde sin abrir GitHub.

**Antes de empezar algo nuevo** — parte siempre de `developer` al día (y, si quieres avisar a los demás, asígnate el issue):

```
git checkout developer
git pull origin developer
git checkout -b feature/12-liga-pronosticos
```

**Mientras trabajas**: commits normales, los que necesites. Pasa los tests de lo que tocas (`npx jest tests/x.test.js`) y, al
terminar, `npm run check`. Push cuando quieras (no hace falta esperar a terminar):

```
git push -u origin feature/12-liga-pronosticos
```

**Mensajes de commit**: [Conventional Commits](https://www.conventionalcommits.org/) en español — `tipo(alcance):
descripción`, tipo en minúscula (`feat`, `fix`, `refactor`, `docs`, `test`, `chore`...), alcance opcional (`voz`,
`systems`, `juegos`...) y descripción en minúscula y sin punto final:

```
feat(juegos): quiniela de la jornada (#384)
fix(voz): /conectar elige el tiempo y nada lo desconecta (#499)
refactor(systems): los sistemas no dependen de Discord (#472)
```

Como los PR se mergean con **Squash and merge**, el **título del PR es el commit final** de `developer`: escribe ahí el
mensaje bueno (con el `(#N)` del issue) y deja los «wip» para los commits intermedios de la rama.

**Al terminar**: abre el PR contra `developer` (no contra `main`), con "Closes #12" en la descripción. Espera a que
el check `test` esté verde y a que otra persona lo revise (los PR de agentes tienen su
[excepción](#pull-requests)).

**Al mergear**: en `feature → developer` usa **Squash and merge** (el botón del PR en GitHub) — así `developer` queda
con un commit limpio por feature, en vez de todos los commits intermedios ("wip", "arreglo typo"...). GitHub borra
la rama remota solo; actualiza tu local y borra la tuya:

```
git checkout developer
git pull origin developer
git branch -D feature/12-liga-pronosticos
```

> Con squash la rama **no** queda como ancestro de `developer`, así que `git branch -d` se negaría («not fully
> merged»): hay que borrarla con `-D`. `git fetch --prune` quita la referencia a la remota.

**De `developer` a `main`**: cuando `developer` lleve un rato estable (varias features ya probadas en Discord, no
cada commit), PR de `developer` → `main`. Aquí usa **Merge commit** normal, no squash — así se ve qué features
concretas entraron juntas en ese despliegue, útil si hay que averiguar cuál rompió algo. Tras mergear, se despliega con
«Pull and redeploy» en Portainer (ver [`docs/DEPLOY.md`](docs/DEPLOY.md)).

**Si hay conflicto o `developer` ha avanzado** (GitHub exige la rama al día para mergear): trae `developer` a tu rama y
resuélvelo ahí:

```
git fetch origin
git merge origin/developer
# resolver conflictos, git add, git commit
git push
```

## Pull requests

- Siempre por PR, aunque sea un cambio pequeño — así los demás ven qué ha cambiado y por qué, y los tests corren solos.
- La plantilla de PR pide marcar que `npm run check` (lint + formato + tests) pasa, si se ha probado en Discord y si
  toca migración. Rellenarla de verdad, no por rellenar.
- Apunta el cambio en [`docs/CHANGELOG.md`](docs/CHANGELOG.md) y, si cierra un issue, pon "Closes #N" en la descripción.
  **Ojo**: GitHub solo cierra el issue automáticamente al mergear en la rama por defecto (`main`), y nuestros PRs van a
  `developer`; así que, al mergear el PR a `developer`, **cierra el issue a mano** (comentario con el enlace al PR). El
  `Closes #N` se deja igual por si algún día el PR apunta a `main`.
- Revisa los PR de los demás antes de aprobar, aunque sea rápido.
- **Excepción**: los PRs que abre un agente los mergea un agente (squash) **en cuanto el check
  `test` del CI está verde**, sin esperar revisión — así lo pidió `ale-dm`. El CI es innegociable incluso aquí. Si la
  tarea la encargó Claude, mergea Claude después de leer el diff. La excepción
  cubre cualquier rama de trabajo → `developer` y, desde el 2026-12-15 (#848), también los PR de release `developer → main`, que
  el agente mergea con **merge commit** siguiendo la skill `release`, solo si se cumplen sus condiciones (CI verde, PR `CLEAN`,
  versión no MAJOR sin confirmar, sin avisos en el cuerpo). Si alguna falla, para y avisa. Si ves uno mergeado sin tu
  aprobación, es por esto, no un descuido.

## CI

Cada PR contra `main` o `developer` corre `npm run check` (`.github/workflows/test.yml`): lint y formato con Bun
(`bun lint` / `bun fmt`, que leen `eslint.config.js` y `.prettierrc.json`) y `jest`. Un PR con el check `test` en rojo
no se mergea: la protección de ramas lo impide.

## Configuración de GitHub (ajustes del repo, no código)

**Hecho** (aplicado por API el 2026-10-18): `main` y `developer` están protegidas. Se comprueba con
`gh api repos/ale-dm/bot-discord/branches/main/protection`:

- **PR obligatorio** antes de mergear (bloquea el push directo, **también para admins**: `enforce_admins`).
- **Check `test` obligatorio** (el de `npm run check`), con `strict`: la rama tiene que estar al día con su base.
- **0 aprobaciones**, para no romper la excepción de los agentes (merge sin revisión con el CI verde, también en las
  releases). Si algún día se quiere revisión obligatoria, subir a 1 — pero entonces los agentes ya no podrán mergear solos.
- Solo squash y merge commit (rebase desactivado); la rama se borra sola al mergear.
- Sin force-push ni borrado de ramas; las conversaciones de review hay que resolverlas antes de mergear.

## Issues y etiquetas

El trabajo abierto vive en las [issues del repositorio](https://github.com/ale-dm/bot-discord/issues), no en un tablero.
Lo cerrado se queda en las issues.

- **Prioridad**: etiquetas `P1` (lo siguiente), `P2` (después) y `P3` (algún día).
- **Área**: etiquetas como `sonidos`, `perfil`, `apuestas`, `duende-ia`, `plex-seerr`, `economia` o `administracion`.
- **Tamaño**: etiquetas `esfuerzo-S`, `esfuerzo-M` y `esfuerzo-L`.

Al empezar algo puedes asignarte la issue para coordinarte; un agente no necesita hacerlo para trabajar. Al mergear el PR,
cierra la issue a mano (ver [Pull requests](#pull-requests)).

## Releases y versiones

**Cada PR `developer → main` es una release**, con su versión, su tag y su GitHub Release (#835). Nada de esto se hace a
mano al final: lo hacen un script, un check del CI y una Action.

- Versión `vMAJOR.MINOR.PATCH`. La propone `npm run release:proponer` según los títulos de los commits desde el último tag
  (por eso importa escribirlos bien, ver «Mensajes de commit» en [Flujo del día a día](#flujo-del-día-a-día)):
  - **MAJOR (X)**: algo que rompe datos, configuración o lo que la gente usa. Es:
    - una migración que borra, vacía o renombra datos sin copia (`DROP TABLE`, `DROP COLUMN`, `DELETE FROM` sin `WHERE`,
      `RENAME`): el script la detecta solo y lo avisa. Si reconstruye una tabla con seguridad, se marca con
      `// release: compatible` en la migración;
    - una variable de entorno obligatoria nueva, sin valor por defecto;
    - subir la versión mínima de Node o cambiar el `FROM` del `Dockerfile`;
    - quitar o renombrar un comando o un botón que se usa;
    - o un hito de producto que se decide, forzado con `npm run release:aplicar -- 2.0.0`.

    Lo que el script no puede ver (variables, Node, comandos) se marca con `!` tras el tipo del commit
    (`feat(db)!: …`) o `BREAKING CHANGE` en el título.
  - **MINOR (Y)**: funcionalidad nueva compatible, es decir, hay algún `feat`.
  - **PATCH (Z)**: solo `fix`, `docs`, `test`, `chore`, `refactor` y similares.
  - Quien prepara la release puede poner otra con `npm run release:aplicar -- 1.12.0`.
- **Antes del PR a `main`**, un PR pequeño a `developer` sube la versión (rama `chore/release-vX.Y.Z`, título
  `chore(release): vX.Y.Z`): `npm run release:aplicar` escribe la versión en `package.json` y `package-lock.json`.
- **El CI lo exige**: un PR a `main` falla (paso «La versión sube en los PR a main» de `test.yml`) si la versión de
  `package.json` no es mayor que la del último tag.
- **Al mergear a `main`**, la Action `.github/workflows/release.yml` crea el tag `vX.Y.Z` y su Release, con las notas
  agrupadas en novedades, arreglos y mantenimiento (salen de los títulos de los commits, que llevan el `(#N)`) y el
  enlace a la comparación con la versión anterior. Si el tag ya existe, no hace nada.
- El [CHANGELOG](docs/CHANGELOG.md) sigue por fechas; las notas de una release son sus commits, no ese fichero.
- Ya no se usa un milestone por release.
- Para ver qué tocaría sin crear nada: `npm run release:proponer`; las notas, con `npm run release:notas -- 1.12.0`.
- El procedimiento paso a paso para los agentes está en la skill `release` (`.claude/skills/release/SKILL.md`): un agente prepara
  la versión, abre el PR `developer → main`, **lo mergea con merge commit si se cumplen sus condiciones**, espera a la Action y
  verifica el tag y la Release, sin esperar a nadie (#848). Subir a `main` no despliega el bot.
- Tras cada release, `main` queda con un merge commit que `developer` no tiene; como la protección exige la rama al día, el
  agente sincroniza `main` en `developer` justo después (PR `chore/sincroniza-main`, con merge commit), y la siguiente release
  lo comprueba de nuevo al empezar.

## Quién aporta qué

- **Insights → Contributors** y **Pulse** en el repo: commits, líneas y PRs por persona y por semana.

## Ideas de funcionalidad

Viven en [Issues con label `feature-idea`](https://github.com/ale-dm/bot-discord/issues?q=is%3Aopen+label%3Afeature-idea),
no en un markdown. Se clasifican con las etiquetas de área, esfuerzo y prioridad de
[Issues y etiquetas](#issues-y-etiquetas).

### Formato de una idea

Todas las ideas siguen la misma plantilla (`.github/ISSUE_TEMPLATE/feature-idea.md`), para poder compararlas y
priorizarlas sin abrir cada una:

- **Esfuerzo:** S, M o L, el mismo del label.
- **Qué es:** una o dos frases.
- **Comportamiento:** qué ve y puede hacer el usuario, caso por caso.
- **Detalles técnicos (orientativo):** dónde encaja y qué reutiliza; no es un diseño cerrado.
- **Criterios de aceptación:** lista de comprobación.
- **Decisiones abiertas:** lo que falta por decidir, en preguntas.

No se repiten el título ni las etiquetas en el cuerpo. Si una idea ya está implementada, se comenta con el enlace al
commit o al PR y se cierra; no se reescribe.
