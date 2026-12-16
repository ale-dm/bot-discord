# Siguientes pasos

Para quien coja el proyecto ahora: dónde está, qué comprobar primero y qué decisiones quedan abiertas. Actualizado el
2026-12-16. Si algo de aquí ya está hecho, borrarlo (y apuntarlo en el [CHANGELOG](CHANGELOG.md)).

Para entender el proyecto en general: [README](../README.md) (puesta en marcha y convenciones),
[FUNCIONALIDADES](FUNCIONALIDADES.md) (qué hace el bot), [DEPLOY](DEPLOY.md) (cómo se despliega) y las ideas, que son
issues en GitHub con la etiqueta `feature-idea` ([FEATURES](planificacion/FEATURES.md) solo redirige allí).

## 1. Dónde estamos

- El panel de sonidos es `src/panelSonidos/`, en **Components V2** (`/sonidos` para cualquier miembro): panel público,
  MyInstants, ⚙️ Opciones, Mi entrada, Favoritos y Escuchar en privado. El panel clásico se retiró en #856 (partes
  #891 y #892). `src/panelSonidos/` es una excepción a las convenciones de `src/paneles/` (ver [AGENTS.md](../AGENTS.md)
  y la referencia de Components V2 de la skill `panel-discord`).
- `/perfil` ha recibido un bloque de mejoras desde la v2.0.0: tu puesto al final de los rankings (#693), horas en voz
  del mes y su ranking (#686, #695), resumen mensual de actividad por DM (#697, con los arreglos #907 y #909), navegar
  y buscar logros (#665, #688), rareza de cada logro (#689) y estimación de días para subir de nivel (#687). Quedan
  abiertas #683, #685 y #690.
- En el servidor principal hay una escalera de diez roles (niveles 2 a 50), cada uno con un permiso, y ventajas dentro del
  bot por nivel (`src/systems/ventajas.js`). Los roles de administración ya solo dan acceso a canales.
- **Releases por versión**: desde #835 cada PR `developer → main` es una release con versión `vX.Y.Z` en `package.json`,
  tag y GitHub Release automáticos al mergear. La última publicada es **v2.0.0**; la siguiente prevista es **v2.1.0**.
  Producción corre `main` y se despliega con «Pull and redeploy» en Portainer (o construyendo la imagen y recreando el
  contenedor con el fichero del stack).
- Migraciones: en `main` (v2.0.0) hasta la `109_panel_sonidos`; en `developer` hasta la `111_resumen_mensual`
  (`110_xp_voz_diaria` y `111_resumen_mensual` aún no están desplegadas). La siguiente libre es la `112`; se mira siempre
  en `src/core/migrations`.
- `npm run check` (ESLint con límites de tamaño, Prettier y Jest): 4.050 tests. Con la máquina cargada fallan a veces
  los de rendimiento y los que lanzan otro proceso (`plex:check`); pasan al repetirlos.

## 2. Lo primero, en este orden

1. **Terminar #869, #683, #685 y #690**: el test de voz robusto frente a carga (`sttCobertura`), comparar `/perfil` con
   otra persona, la gráfica de XP de 30 días y elegir 3 logros para enseñar en `/perfil`.
2. **Release v2.1.0 y despliegue**: preparar el PR de versión (`chore/release-v2.1.0`), abrir y mergear el PR
   `developer → main` siguiendo la skill `release`, verificar tag y GitHub Release, sincronizar `main` en `developer`,
   hacer copia de seguridad (`npm run db:backup` dentro del contenedor) y desplegar con «Pull and redeploy» en Portainer.
3. **Pruebas en Discord**: repasar las tareas manuales de [TAREAS](planificacion/TAREAS.md), en especial el panel de
   sonidos V2 (T-57 a T-61) y las mejoras de `/perfil` (T-62 a T-69), además de las pruebas pendientes de los cambios
   que entren en la release.
4. **#852**: elegir el volumen exacto (desplegable y «Otro valor…») en el menú nuevo de sonidos.
5. **#854**: sonido de salida del canal de voz.
6. **#853**: buscar un sonido por nombre.
7. **#881**: investigar las pausas de hasta 13 s del event loop y las interacciones perdidas.
8. **Limpieza del panel antiguo**: borrar la tabla `sonido_paneles`, la migración 105 y el retiro temporal
   `src/app/panelesSonidosAntiguos.js` (deuda DT-29 en [DEUDA_TECNICA](planificacion/DEUDA_TECNICA.md)).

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
`/conectar`, el chat, `/perfil`, `/tts` y `/conversación` (#638 en adelante). Cada idea nueva se añade como issue con la
etiqueta `feature-idea`; las decisiones pendientes de la sección 4 (roles y recompensa del pase de batalla) siguen sin
respuesta.

Siguen abiertas las ventajas por nivel #799 (fondo o color de perfil, ligada a #692), #802 (bienvenida hablada), #803
(distintivo en rankings), #805 (trato del Duende) y #812 (modo caos, requiere #754).

## 6. Mapa de lo nuevo

| Fichero | Qué hace |
|---|---|
| `src/commands/plex/plex.js`, `src/paneles/plex.js` | `/plex` con botones: cine, para ti, Wrapped y perfil |
| `src/systems/plexWrapped.js` | Wrapped mensual privado: un DM por persona (día 1, desde las 10:00 de Madrid) |
| `src/panelSonidos/` | Panel de `/sonidos` en Components V2: `panel.js`, `v2.js`, `enrutador.js`, `myinstants.js`, `opciones/` (menú, Mi entrada, Favoritos, Escuchar, YouTube, Decir, Proponer) y `antiguos.js` para los botones clásicos |
| `src/app/panelesSonidosAntiguos.js` | Retiro temporal al arrancar de los paneles clásicos registrados en `sonido_paneles` |
| `src/systems/sonidos.js`, `src/systems/presencia.js` | Guardar y reproducir sonidos; la presencia de `/conectar` (15, 30, 60 o 120 min) |
| `src/systems/ocupacion.js` | Quién ocupa el audio de un servidor: `/conectar` es el dueño y los demás reutilizan su conexión |
| `src/commands/voz/sonidos.js`, `src/commands/voz/conectar.js` | `/sonidos` (publica el panel V2) y `/conectar` |
| `src/adminPanel/sonidos.js` | `/paneladmin` → 🔊 Sonidos: subir (modal con archivo) y borrar |
| `src/systems/xp/vozDiaria.js` | Segundos en voz por persona y día (`xp_voz_diaria`) para las horas del mes y el ranking de voz |
| `src/systems/logros/porcentajes.js` | Porcentaje de miembros con actividad (o vinculados a Plex) que tiene cada logro |
| `src/systems/resumenMensual.js` | Resumen mensual privado: mensajes, XP, voz y logros del mes anterior |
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
| `src/paneles/perfil/` | Pantallas de `/perfil`: básicos, embeds (ficha, «A tu ritmo» y top), logros (filtros, búsqueda, página y rareza), ficha, rankings (puestos propios y voz), rankings semanales y color |
| `src/systems/apuestas/ranking.js`, `src/core/migrations/043_resumen_apuestas.js` | Ranking de apostadores: lee `apuestas_resumen`, que se reconstruye al terminar cada liquidación (`liquidacion/orquesta.js`) |
| `src/systems/casino/` | Reglas de ruleta, tragaperras, adivinar y ppt; los cobros del blackjack están en `systems/blackjackCobros.js` |
| `src/services/duende/` | Chat, voz en directo (`liveVoz/`), herramientas del Duende y la generación de imagen (`imagenGemini.js`) |
| `src/systems/plexFichas/`, `src/systems/plexTrofeos/`, `src/systems/duende/perfiles/` | Partes de Plex y de los perfiles del Duende, cada una en su módulo; la fachada conserva el nombre antiguo |
| `src/adminPanel/apuestas/`, `niveles/`, `plex/` | Vistas y botones de cada sección de `/paneladmin` |
| `src/paneles/retos*.js` | Retos: pestaña, pasos, mensaje público y piezas privadas; `paneles/retos.js` es la fachada |

Al partir un fichero, la fachada conserva los nombres que ya usaba el resto del código; así el resto no cambia.

## 7. Recetas

- **Una migración nueva**: el siguiente número libre (hoy el `112`; compruébalo siempre en la carpeta) en `src/core/migrations`, con `up(db)`. Nunca editar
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
- Discord limita las filas de botones (5 por fila, 5 filas por mensaje), los textos de los modales (45 caracteres de
  etiqueta) y, en Components V2, 40 componentes contando los anidados: revisarlo al añadir controles.
- Ojo con `node -e "require('./src/...')"` fuera de los tests: abre `data/banco.db` y aplica las migraciones pendientes.
  Para curiosear, `DB_PATH=:memory:` delante.
- Mensajes de commit en español, explicando el porqué.
