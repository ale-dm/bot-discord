---
name: git-pr
description: Ramas, commits y pull requests de El Duende según CONTRIBUTING.md. Cárgala solo cuando la tarea sea crear una rama, hacer commit, push o abrir, actualizar o mergear un PR. No hagas commit ni push si no te lo han pedido.
---

Resumen operativo de `CONTRIBUTING.md`; si hay duda, manda ese fichero.

## Ramas

- `main` = producción (NAS). `developer` = integración. **Nunca push directo a ninguna de las dos.**
- Una rama por cosa, desde `developer` al día: `feature/<issue>-algo-corto`, `fix/<issue>-...`, `refactor/<issue>-...`; solo documentación sin issue: `docs/algo-corto`.
- Antes de crear: `git status` limpio, `git checkout developer`, `git pull origin developer`, `git checkout -b <rama>`.
- Conflictos: en tu rama, `git fetch origin` y `git merge origin/developer`; nunca rebase ni force-push sobre ramas compartidas.

## Commits

- Conventional Commits en español: `tipo(alcance): descripción` en minúscula y sin punto final. Tipos: `feat`, `fix`, `refactor`, `docs`, `test`, `chore`.
- Antes del push final y de la PR: `npm run check` en verde (cómo pasarlo, en `AGENTS.md`). Los commits intermedios no lo necesitan.
- No incluyas `.env`, `data/`, `logs/`, `models/` ni ficheros temporales. Revisa `git diff --staged` antes.

## Pull requests

- Siempre contra `developer` (salvo el PR `developer` → `main`: lo abre y lo mergea un agente con la skill `release`, solo si se cumplen sus condiciones).
- **El título del PR es el commit final** (squash): `tipo(alcance): descripción (#N)`.
- Rellena de verdad `.github/pull_request_template.md`: qué cambia, por qué, cómo se ha probado y las casillas (check, Discord, CHANGELOG, migración `NNN_...`). Pon `Closes #N`.
- Merge `feature/fix/refactor → developer`: **Squash and merge**, y solo con el check `test` en verde. Después cierra el issue a mano (GitHub no lo cierra al mergear en `developer`) y borra la rama.
- `developer → main`: **Merge commit**, nunca squash. Lo mergea un agente con la skill `release` solo si se cumplen sus condiciones (CI verde, PR `CLEAN`, versión no MAJOR sin confirmar…); si no, para y avisa.

## Releases (#835)

El procedimiento completo, en orden y con sus paradas, está en la skill `release`: cárgala cuando te pidan subir a `main`, una versión o un tag. Aquí solo el criterio:

- Cada PR `developer → main` es una release. El título de los commits manda: `feat` sube MINOR (Y), `fix`/`docs`/`test`/`chore`/`refactor` PATCH (Z), y MAJOR (X) si rompe datos, configuración o algo que se usa: migración con `DROP`/`RENAME`/`DELETE FROM` sin `WHERE` (el script la detecta; si es segura, `// release: compatible`), variable de entorno obligatoria nueva, subir Node o el `FROM` del `Dockerfile`, o quitar o renombrar un comando o botón. Esos últimos se marcan con `!` tras el tipo (`feat(db)!:`) o `BREAKING CHANGE`. Escríbelos bien.
- Antes de pedir el PR a `main`: `npm run release:proponer` para ver la versión que toca; si hay que subirla, rama `chore/release-vX.Y.Z` desde `developer`, `npm run release:aplicar` (o `-- X.Y.Z` para fijarla), `npm run check` y PR a `developer` titulado `chore(release): vX.Y.Z`.
- Un PR a `main` que no sube la versión falla el CI. El tag y la Release los crea solo la Action al mergear: no los crees a mano ni hagas `git tag`.
- El PR `developer → main` solo lo mergeas siguiendo la skill `release` (merge commit, sin `--admin` ni `--delete-branch`).

## Permisos

Commit, push y PR solo si te lo han pedido («súbelo», «abre la PR»); esa orden vale para toda la tarea. Al CI se le espera una vez, con `gh pr checks <n> --watch`. Si te encarga el trabajo Claude, mergea él después de leer el diff.

Prohibido sin permiso explícito: `git reset --hard`, `git clean`, `git push --force`, `git branch -D` de ramas ajenas y cualquier cambio en la protección de ramas.
