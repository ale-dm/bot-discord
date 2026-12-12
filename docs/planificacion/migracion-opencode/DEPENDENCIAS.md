# Dependencias, Node y CI (aparte de la migración)

Separado de la [migración a OpenCode](../MIGRACION_OPENCODE.md) para no mezclar dos riesgos en el mismo PR. Se puede
hacer antes o después de la F1, pero no en la misma rama.

- **Ramas:** `refactor/<issue>-dependencias` y, después, `refactor/<issue>-node-26`, desde `developer` (CONTRIBUTING no
  tiene prefijo `chore/`).
- **Estimación:** 1 día en total.

Las versiones «última» son las del PR #625 (2026-12-12). Hay que volver a comprobarlas con `npm outdated` y
`npm audit` al empezar.

## PR 1 — Dependencias

| Paquete | Instalado | Objetivo | Nota |
|---|---|---|---|
| `discord.js` | 14.27.0 | `^14.28.1` | No saltar a la 15 (no es estable) |
| `axios` | 1.20.0 | `^1.22.0` | Corrige `follow-redirects` |
| `undici`, `ws` (transitivas) | — | Las que pida `npm audit fix` | Sin `overrides` forzados |
| `dotenv` | 16.6.1 | `^18` | Major; el bot solo usa `config()` |
| `prettier`, `globals`, `form-data` | — | Parche | |
| `opusscript` | 0.0.8 | 0.1.x | Probar la voz en Discord |
| `better-sqlite3` | 12.2.0 | **Se queda** | La 12.11.1 rompe la migración 007 (T-05). Subir solo tras arreglar el motor de migraciones (FK durante el borrado) en otro PR |
| `eslint` 10 | 9.39.5 | **Se queda** | PR propio si se quiere |
| `@google/genai` | 2.30.0 | Se quita en la F6 | No subirla ahora |

Además:

- `vosk/requirements.txt`: `flask==3.1.2` → la última 3.1.x.
- `.github/dependabot.yml` (no existe): npm y GitHub Actions, semanal, con grupos `discord`, `dev` y `actions`.
- `.github/workflows/test.yml`: añadir un paso `npm audit --omit=dev --audit-level=high`.

**Aceptación:** `npm run check` en verde; `npm audit --omit=dev` sin high/critical; smoke de voz (`/conectar`,
`/tts`) y de un panel en Discord.

## PR 2 — Node 26

- `Dockerfile` (`node:22-bookworm-slim`), `.github/workflows/test.yml` (`node-version: "22"`, `actions/checkout@v4`,
  `actions/setup-node@v4` → las últimas) y `package.json` `engines` (`>=22.12`).
- Comprobar los módulos nativos: `better-sqlite3` 12.2.0 **no compila con Node 26** (comprobado el 2026-12-12 en un
  entorno local). Así que este PR depende de subir `better-sqlite3` a la 13 (N-API), y eso, de arreglar la migración
  007. Alternativa conservadora: Node 24.
- Comprobar también `@snazzah/davey` (DAVE) y el addon de sherpa-onnx de la F3.

**Aceptación:** la imagen construye, `npm run check` en verde en CI con la versión nueva, el bot arranca y la voz
funciona.

## Documentación

`CHANGELOG.md`; `DEPLOY.md` (cambio de imagen base); `README.md` y `CONTRIBUTING.md` si dicen la versión de Node;
`TAREAS.md` (T-05: marcar lo hecho).
