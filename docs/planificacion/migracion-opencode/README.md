# Planes de implementación de la migración a OpenCode

Planes por fase del documento [MIGRACION_OPENCODE.md](../MIGRACION_OPENCODE.md). Cada plan es un PR
propio contra `developer`, con su rama `feature/<issue>-ia-…`, y no empieza hasta que la fase
anterior está mergeada y probada.

| Fase | Plan | Depende de | Migración |
|---|---|---|---|
| F0 | [Spike y decisiones](F0-spike.md) | — | — |
| F1 | [Texto y herramientas](F1-texto-herramientas.md) | F0 | 100 |
| F2 | [Embeddings, panel y alertas](F2-embeddings-plex-panel.md) | F1 | — |
| F3 | [TTS local](F3-tts-local.md) | F1 | 101 |
| F4 | [Imágenes](F4-imagenes.md) | F1 | — |
| F5 | [`/conversación`](F5-conversacion.md) | F1 | — |
| F6 | [Limpieza y despliegue final](F6-limpieza.md) | F2-F5 | — |
| Aparte | [Dependencias y Node](DEPENDENCIAS.md) | — | — |

Reglas comunes:

- `npm run check` en verde antes de cada PR.
- Los tests no llaman a ninguna API real: se mockea `fetch` o el cliente.
- Cada PR apunta su entrada en `docs/CHANGELOG.md`; si añade variable o migración, también en
  `docs/DEPLOY.md` y `.env.example`.
- Lo que haya que probar a mano en Discord va a `docs/planificacion/TAREAS.md`, en una tarea nueva por fase.
