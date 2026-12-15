---
name: release
description: Preparar una release de El Duende (versión, PR developer → main, tag y GitHub Release). Cárgala siempre que te pidan subir a main, sacar una versión, hacer una release, un tag o el PR a main, y cuando haya que sincronizar main con developer. No la cargues para mergear PRs normales a developer (eso es git-pr) ni para desplegar el bot.
---

Cada PR `developer → main` es una release (#835). Tú lo preparas, lo abres, **lo mergeas si se cumplen las condiciones del paso 4** y verificas el resultado, sin esperar a nadie (decidido por `ale-dm` el 2026-12-15, #848). Las reglas de versión están en `CONTRIBUTING.md` («Releases y versiones»); aquí va el procedimiento en orden. Dónde hay **PARA**, te detienes y avisas.

## Reglas no negociables

1. **El PR `developer → main` lo mergeas tú, con merge commit** (`gh pr merge <n> --merge`; nunca squash, nunca `--admin`, nunca `--delete-branch`), **solo si se cumplen todas las condiciones del paso 4**. Si alguna falla, no lo mergees: PARA y avisa.
2. **No crees el tag ni la Release a mano** (`git tag`, `gh release create`): lo hace la Action `release.yml` al mergear. Solo con permiso explícito si la Action falla (paso 6).
3. **Subir a `main` no despliega el bot.** Eso es aparte: lo pide la persona («sube a prod») o lo hace ella en Portainer. No lo hagas tú, ni siquiera tras mergear.
4. **Una versión MAJOR siempre se pregunta** antes de seguir.
5. La orden «prepara la release» autoriza los push, los PR y los merges de este procedimiento (la versión, el PR a `main`, la sincronización posterior), y nada más. Nunca `push` directo a `main` ni a `developer`.

## Procedimiento

### 0. Condiciones previas

- `git fetch origin --tags`, `git checkout developer`, `git pull origin developer`, `git status` limpio.
- `git log origin/main..origin/developer --oneline` no puede estar vacío (si lo está, no hay nada que subir).
- **PARA y pregunta** si hay PRs abiertos hacia `developer` (`gh pr list`) o si el CI de `developer` no está en verde (`gh run list --branch developer --limit 1`).
- **¿Está `main` dentro de `developer`?** `git merge-base --is-ancestor origin/main origin/developer`. Si no (el merge commit de la release anterior solo está en `main`), la protección de `main` (`strict`) rechazaría el PR. Primero sincroniza, como en #827:
  1. `git checkout -b chore/sincroniza-main`, `git merge origin/main` (solo trae commits de merge, no cambia ficheros);
  2. `git push -u origin chore/sincroniza-main`, PR a `developer` titulado `chore: trae main a developer antes de la release`, CI verde y **merge commit** (no squash, o seguiría sin ser ancestro);
  3. `git checkout developer && git pull`.

### 1. Proponer la versión

`npm run release:proponer` dice la versión actual, el último tag, cuántos commits hay desde él y la versión que toca. Enséñale el resultado a la persona.

- Si propone **MAJOR** (un `!`, `BREAKING CHANGE` o una migración destructiva): **PARA** y pregunta si es lo que quiere. Puede fijar otra con `npm run release:aplicar -- X.Y.Z`.
- Si sale algo que no esperabas (muchos `chore`, ningún `feat`), míralo antes de seguir: los títulos de los commits mandan.

### 2. Subir la versión

1. `git checkout -b chore/release-vX.Y.Z` desde `developer` al día.
2. `npm run release:aplicar` (o `-- X.Y.Z` si la persona la fijó). Solo cambian `package.json` y `package-lock.json`: comprueba con `git diff --stat`.
3. `npm run check` en verde, commit `chore(release): vX.Y.Z`, push, PR a `developer` con el mismo título, CI verde y squash.
4. `git checkout developer && git pull`; `npm run release:verificar` debe pasar.

### 3. Abrir el PR a `main`

`gh pr create --base main --head developer`, con:

- **Título**: `release: <resumen en una línea de lo que sale> (#issues)`, como `release: conectar, ventajas por nivel y revisión de instrucciones (#823, #824, #825)`.
- **Cuerpo**: la plantilla de `.github/pull_request_template.md` rellena, y además:
  - `## Qué sale`, con la salida de `npm run release:notas -- X.Y.Z`;
  - `## Versión`: `vX.Y.Z (MINOR)` y por qué;
  - `## Antes de mergear`: migraciones nuevas desde el último tag (`git diff --stat --diff-filter=A <último tag> origin/developer -- src/core/migrations`), variables de entorno nuevas en `.env.example` y las pruebas manuales de `TAREAS.md` que sigan sin hacer;
  - `## Después`: «La Action crea el tag y la Release al mergear. Desplegar es aparte.»

### 4. Mergear, solo si se cumple todo

Comprueba antes de mergear, con `gh pr view <n> --json mergeStateStatus,statusCheckRollup` y `gh pr list`:

- el check `test` del PR está en verde y `mergeStateStatus` es `CLEAN` (sin conflictos ni rama desactualizada);
- la versión es la que propuso `release:proponer` o la que fijó la persona, y no es MAJOR sin que se te haya confirmado;
- el cuerpo no avisa de migraciones destructivas ni de variables de entorno nuevas que no estén ya en `.env.example` y `docs/DEPLOY.md`;
- no hay PRs abiertos hacia `developer` ni nada nuevo en `developer` desde que abriste el PR.

Si **todo** se cumple: `gh pr merge <n> --merge`. Si algo falla, **PARA**: no mergees, di qué falla y qué hace falta. Si el CI falla (por ejemplo, «La versión sube en los PR a main»), arréglalo y vuelve a comprobar. Nunca fuerces la protección de ramas.

### 5. Después del merge

- **Espera a que termine la Action**: `gh run watch $(gh run list --workflow release.yml --limit 1 --json databaseId --jq '.[0].databaseId') --exit-status`. Si todavía no hay ejecución, espera unos segundos y repite; no des la release por buena ni por fallida con la Action en curso.
- `git fetch origin --tags`; `gh release view vX.Y.Z` y `git tag -l vX.Y.Z` confirman que existe, con sus notas.
- **Sincroniza `main` en `developer` ahora** (el procedimiento del paso 0), para que `developer` quede al día y la próxima release no empiece con trabajo previo. Después, `git checkout developer && git pull`.
- Comunica el resultado: versión, enlace de la Release y del PR, y que **el bot sigue con la versión anterior hasta que se despliegue**.

### 6. Si algo falla

- **El CI del PR a `main` falla por la versión**: falta el paso 2 o `package.json` no supera el último tag.
- **El PR a `main` sale «desactualizado»** o con conflictos: falta la sincronización del paso 0.
- **La Action `release.yml` falla** (el PR ya está mergeado): `gh run view --log-failed`, cuéntale el error a la persona y **no crees nada a mano**. Es posible que el fallo esté en el propio workflow, que solo se ejecuta sobre `main`. Con permiso explícito, la salida de emergencia es `gh release create vX.Y.Z --target <sha de main> --title "vX.Y.Z — …" --notes-file <(npm run -s release:notas -- X.Y.Z)`.
- **Ya existe el tag** de esa versión: no se vuelve a crear; sube otra versión con `release:aplicar`.
