# Integración Plex / Tautulli con el Duende

**Implementado, con la lista completa cargada y probado en vivo** (2026-09-23)
contra el Tautulli real (`https://tautulli.xelements.es`) — 12 personas
vinculadas (11 de la lista + la cuenta de prueba), con sus apodos
reconocidos por el Duende. Cualquier vínculo nuevo o cambio se gestiona
desde el panel admin (🎬 Plex).

**Seerr (Jellyseerr) también implementado** (2026-09-23), contra el
servidor real (`https://requests.xelements.es`) — ver sección 4.

## 1) Resumen

Meter la actividad de Plex (vía Tautulli) como otra fuente de datos que el
Duende puede consultar con function calling, igual que ya hace con
nivel/racha/saldo/logros. Objetivo: preguntas en lenguaje natural tipo
*"¿qué ha visto Raúl esta semana?"* o *"¿cuánto lleva visto Javier de The
Boys?"* y que el Duende conteste con datos reales, resumidos con su propia
personalidad.

Es amigos entre sí y sin problema de privacidad, así que **no hay
restricciones de visibilidad**: cualquiera puede preguntar por la actividad
de cualquiera de los usuarios vinculados. Solo se vincula un subconjunto de
los usuarios que existen en Tautulli (la lista la da el admin), no todos
automáticamente.

## 2) Arquitectura

```
Discord (Duende) ──function calling──▶ tautulliClient.js ──HTTP──▶ Tautulli API ──▶ Plex
                                              │
                                              ▼
                                       plex_links (SQLite)
                                  Discord userId ↔ usuario Tautulli
```

### 2.1 Cliente Tautulli — `src/services/tautulliClient.js`

Tautulli expone una API REST simple: `GET {TAUTULLI_URL}/api/v2?apikey={KEY}&cmd={comando}&...params`.
Respuesta siempre `{ response: { result, message, data } }`.

Config nueva en `.env` (mismo patrón que `ODDS_API_KEY`/`GIPHY_API_KEY`):

```
TAUTULLI_URL=http://host:puerto
TAUTULLI_API_KEY=...
```

Y, para que sea **personalizable por servidor** (varios Discord podrían
apuntar a distintos Tautulli en el futuro), override opcional vía
`guildSettings` igual que `duende.model`: `plex.tautulli_url`,
`plex.tautulli_api_key`. Si no hay override, usa el `.env`.

Funciones que expone el cliente (envoltorio fino sobre la API, una función
por `cmd`):

- `getUsers()` → `cmd=get_users` — lista de usuarios Tautulli conoce
  (`user_id`, `username`, `friendly_name`, `email`, `is_active`).
- `getHistory({ userId, afterDate, limit })` → `cmd=get_history` — filas de
  reproducción (`title`, `full_title`, `grandparent_title` para episodios,
  `media_type`, `started` unix ts, `date`, `percent_complete`, `duration`).
- `getUserWatchTimeStats(userId, queryDays)` → `cmd=get_user_watch_time_stats`
  — tiempo total visto agregado (`queryDays`: 0/7/30/90/365).
- `getActivity()` → `cmd=get_activity` — qué se está reproduciendo *ahora
  mismo* en el server (stream en directo, usuario, progreso).
- `getRecentlyAdded(count)` → `cmd=get_recently_added` — últimas
  pelis/episodios añadidos a la librería.
- `getLibraries()` → `cmd=get_libraries` — nº de items por librería
  (pelis, series, música...).

Para los logros y trofeos (apartado 6):

- `getHistoryPage({ start, length, after })` → `cmd=get_history` sin agrupar
  (`grouping=0`), por páginas de 1.000, de la más reciente a la más antigua.
- `getMetadata(ratingKey)` → `cmd=get_metadata` — la ficha (géneros,
  directores, colecciones, biblioteca). `null` si Plex ya no lo tiene
  (Tautulli responde `{}` o con un error).
- `getChildrenMetadata(ratingKey, mediaType)` → `cmd=get_children_metadata`
  — temporadas de una serie o episodios de una temporada (`media_index`).
- `getLibraryMediaInfo(sectionId, { start, length })` →
  `cmd=get_library_media_info` — lo que hay en una biblioteca (timeout de
  60 s: la primera vez Tautulli lo calcula).
- `getStreamData(rowId)` → `cmd=get_stream_data` — de una reproducción del
  historial, el audio (`stream_audio_language_code`, `audio_language`...) y
  los subtítulos (`subtitles`, `stream_subtitle_language`,
  `subtitle_forced`). `null` si no hay datos (reproducciones de antes de
  Tautulli).

Todas devuelven JSON ya limpio (solo `data`), con manejo de error uniforme
(timeout, `result !== "success"` → excepción controlada). Las excepciones
por un error de Tautulli (respondió, pero con `result: "error"`) llevan
`respuestaDeTautulli: true`, para distinguirlas de un fallo de red.

### 2.2 Vinculación Discord ↔ Plex

Tabla nueva:

```sql
CREATE TABLE plex_links (
    guildId TEXT NOT NULL,
    discordUserId TEXT NOT NULL,
    tautulliUserId TEXT NOT NULL,
    plexUsername TEXT,
    linkedAt INTEGER NOT NULL,
    PRIMARY KEY (guildId, discordUserId)
);
```

**Gestión desde el panel admin** (no autoservicio, porque la lista la
controla el admin y es un grupo cerrado y pequeño): nueva sección
"🎬 Plex" en `/paneladmin`, con:

- ⭐ Reseñas (`src/adminPanel/plex/resenas.js`): activar o desactivar los avisos por DM (al activar, `plex.resenas_desde`
  es ahora: sin backfill), el tope diario y el mínimo de votos (con rango y auditoría), los contadores (todas las reseñas,
  también las ocultas, y los avisos sin respuesta) y 🗑️ Borrar una reseña: se busca por título (y año), se elige a la
  persona y se confirma. La auditoría es `plex.resena_borrar`, la misma de la moderación. También el canal del feed
  (`paneladmin_plex_resenas_canal_select`, enrutado por id exacto en `paneladmin.js`) y 🚫 Quitar canal del feed, con
  la auditoría `plex.resenas.canal` (`{ antes, ahora }`).

- 📣 Feed de reseñas (#573): con `plex.resenas_canal` (vacío = no se publica), cada reseña nueva sale en ese canal justo
  después de guardarla, desde el formulario del DM o el de la ficha (`paneles/plexAcciones/resenas.js`, tras contestar a la
  interacción). Qué se publica lo decide `systems/plexResenas/feed.js` (`aPublicar`): solo si `guardar()` devuelve
  `nueva: true` (no había reseña de esa persona en ese título), no está oculta (`plex_resenas.oculto`) y la persona no
  oculta las suyas (`plex_preferencias.ocultar_resenas`). El mensaje (`discord/mensajes/resenaFeed.js`) lleva título,
  estrellas, un extracto de 300 caracteres y el autor con `allowedMentions: { parse: [] }`; con spoilers, ningún texto,
  solo «⚠️ contiene spoilers». El envío (`discord/envios/resenaFeed.js`) es best-effort: un canal borrado, de otro
  servidor, que no es de texto o sin permisos se registra en el log y la reseña queda guardada. **Sin migración**: una
  edición no se republica porque `guardar()` sabe si la fila ya existía; no se recuerda lo publicado aparte, así que
  borrar una reseña y escribirla de nuevo cuenta como nueva, y lo reseñado sin canal (o con el envío fallido) no se
  publica más tarde (sin backfill ni reintentos).

- Reseñas de series (#572): `systems/plexResenas/series.js` reutiliza `plexTrofeos.datosUsuario` (con `rango` desde la
  activación) para saber qué temporadas y series están terminadas. Una temporada guarda su clave `serie:<titulo>|t<n>` y
  el título visible `Serie · temporada N`; la serie entera, `serie:<titulo>`. Un episodio suelto no cuenta.

- 📊 Mi cine (#574): botón `plex_resenas_cine` en la fila de vistas de `/plex` → ⭐ Reseñas (5 botones, el máximo).
  Las cifras las calcula `systems/plexResenas/miCine.js` (`calcular`, sin Discord y con `deps` inyectables) a partir de
  la BD: las reseñas propias (`deUsuario`, también las ocultas, porque son suyas), la media del servidor con
  `mediaPublica` (`consultas.js`, el mismo filtro `PUBLICAS`: no cuentan las reseñas ocultas ni las de quien oculta las
  suyas), el género y la década con `plexTrofeos.datosUsuario` (películas como en los trofeos y, además, las series con
  algún episodio visto, una vez por título), la racha con `datosVistos.diasVistos` (la actual llega hasta hoy o ayer; la
  mejor, `rachaMasLarga`) y la media del servidor con `mejorRacha` de cada vinculado que haya visto algo, sin quien oculta
  sus logros (`plex_preferencias.ocultar`). El año es el **en curso** (hora de Madrid, del 1 de enero a hoy): reseñas por
  `creado_en` y horas, películas, episodios y series con `plexWrapped.resumenPersonal`. 🖼️ Imagen del año
  (`plex_resenas_cine_imagen`) reutiliza `plexWrapped.graficoPersonal` con ese periodo y la manda aparte, efímera; solo se
  ofrece si hay series ese año (la imagen es de series). El mensaje está en `paneles/plexMiCine.js`; la pantalla es la de
  `/plex`, que es efímera. Sin migración.

- 🎲 Ruleta de películas (#576): botón `plex_ruleta` en la fila de navegación de `/plex` → ⭐ Reseñas (la de vistas ya
  tiene 5). La tirada está en `systems/plexRuleta.js` (`tirar`, sin Discord y con `azar` inyectable) y sale **solo de la
  BD**, sin llamadas a Tautulli por tirada: las películas de `plex_fichas` con `encontrada = 1` (las que ya tienen ficha y
  las que el repaso de la biblioteca con `get_library_media_info` ha apuntado y aún no la tienen; estas, sin géneros, solo
  salen sin filtro de género), una vez por título y año (`clavePelicula`: la copia 4K no cuenta aparte). Lo visto es lo de
  `plex_reproducciones` con `visto = 1` del `tautulliUserId` de `plexLinks`, por `rating_key` o por título y año (otra
  copia de la misma película), el mismo criterio que `plexResenas.haVisto`: lo que la ruleta propone nunca se puede
  reseñar todavía, así que ⭐ Puntuar va desactivado. Filtros: género (el id es `slug(canonico(g))`, así «Horror» y
  «Terror» son el mismo), década y duración máxima; los menús (`plex_sel_ruleta_<campo>_…`) solo ofrecen las opciones con
  algo sin ver con los otros filtros, como mucho 24 más «todos». 🎬 Otra (`plex_ruleta_otra_…`) excluye la que había en
  pantalla; si es la única, lo dice y se desactiva. Los filtros y la película en pantalla viajan en el `customId`
  (`<genero>_<decada>_<duracion>_<rating_key>`, `paneles/plexRuleta.js` → `estadoId`/`leerEstado`). 📝 Quiero ver
  (`plex_ruleta_quiero_…`) usa `plexAvisos.apuntarDePlex`: la misma tabla `plex_quiero_ver` con el id de TMDB de la ficha,
  sin preguntar a Seerr y ya con `disponible_en` (está en Plex, así que no llega el DM de «ya ha llegado»); sin id de TMDB
  en la ficha el botón va desactivado. **Duración**: `get_library_media_info` no la da, así que sale de la ficha:
  `fichaPelicula` guarda en `plex_fichas.duracion` (migración 078) el `duration` de `get_metadata` (ms) redondeado a
  minutos, o null si no lo trae. Las fichas pedidas antes de la 078 no la tienen hasta que se refrescan
  (`REFRESCAR_PELICULA`: cada ficha de película, al cumplir 30 días; 📼 Sincronizar no adelanta las más recientes). Con un máximo elegido, lo que no tiene duración no pasa el filtro
  (`plexRuleta.cumple`), y el menú de duración solo sale cuando alguna película sin ver la tiene.

- 📚 Listas (#575, la última de la épica #536): botón `plex_listas` en la fila de navegación de ⭐ Reseñas, junto a la
  Ruleta. Reglas en `systems/plexListas.js`, pantallas en `paneles/plexListas.js` y botones en `paneles/plexAcciones/listas.js`.
  Tablas `plex_listas` y `plex_lista_items` (migración 090). Cada título guarda la clave de las reseñas (`peli:<título>|<año>`
  o `serie:<título>`), así ⭐ Ficha abre `pantallaTitulo`; si el título no tiene reseñas, el título y el año salen de
  `plexListas.enPlex` (y también el formulario de puntuar). **Solo se añade lo que hay en Plex**: `buscar` y `anadir` miran
  `plex_fichas` con `encontrada = 1` (películas y series), una vez por clave; si un título deja Plex después, sigue en la
  lista. Los títulos se eligen por posición (`plex_lista_<sub|baj|quitar|ficha>_<lista>_<pos>`), no por clave, para no
  pasar de 100 caracteres en el `customId`; en la búsqueda, el valor del desplegable es la clave y se descarta la que no
  quepa. Las privadas solo las ve su dueño, y solo él edita, ordena o borra. Topes: 10 listas por persona y 50 títulos.

- Ver vínculos actuales (Discord user → usuario Tautulli).
- Añadir/editar vínculo (selector de usuario de Discord + selector de
  usuario de Tautulli, sacado de `getUsers()` — igual que el buscador de
  roles que ya existe en Niveles).
- Quitar vínculo.

Cuando me pases la lista inicial, la cargo directamente en la tabla; el
panel es para mantenerla después sin tener que pedírmelo cada vez.

### 2.3 Resolución de nombres en las herramientas

Igual que las herramientas ya existentes nunca dejan que el modelo invente
un `userId`, aquí el modelo solo puede referirse a personas por **nombre**
(ej. "Raúl"), y el ejecutor resuelve ese nombre a un Discord userId
reutilizando el mismo mapa que usa `systems/duende/personas.js` para menciones
(`nombresUsuarios` + notas de `/duende recuerda`), y de ahí busca el vínculo
en `plex_links`. Si el nombre no resuelve a nadie vinculado, la herramienta
devuelve `{ error: "No encuentro a esa persona vinculada a Plex" }` y el
Duende lo dice tal cual en vez de inventarse datos — el mismo patrón que ya
evitó el bug de datos falsos que vimos con el modelo `flash-lite`.

## 3) Catálogo de herramientas para el Duende

Diseñadas para que sea fácil añadir más sin tocar el resto (mismo patrón
`DUENDE_TOOL_DECLARATIONS` / `DUENDE_TOOL_EXECUTORS` que ya existe):

| Herramienta | Qué hace | Parámetros |
|---|---|---|
| `consultar_actividad_plex` | Historial de alguien en los últimos N días, agrupado (series con nº de capítulos, pelis sueltas) | `persona`, `dias` (por defecto 7) |
| `consultar_viendo_ahora` | Qué se está reproduciendo en el server ahora mismo, y quién | — |
| `consultar_tiempo_visto` | Horas totales vistas por alguien en un periodo | `persona`, `periodo` (semana/mes/año/total) |
| `consultar_ultima_conexion` | Última vez que alguien vio algo | `persona` |
| `consultar_novedades_plex` | Últimas pelis/capítulos añadidos a la librería | `cantidad` (opcional) |
| `comparar_actividad_plex` | Compara tiempo visto entre dos personas en un periodo | `persona1`, `persona2`, `periodo` |
| `consultar_top_visto_server` | Top pelis/series más vistas del server entero en un periodo (vía `get_home_stats`, con reproducciones y horas totales) | `periodo` |
| `buscar_en_plex` | Busca si una peli/serie existe en la biblioteca, con sinopsis, año y nota | `titulo` |
| `consultar_ranking_plex` | Ranking de quién más ha visto Plex en el server (todo el mundo, no solo vinculados) en un periodo | `periodo` |
| `consultar_bibliotecas_plex` | Nº de items por biblioteca (pelis, series, anime, música...) | — |
| `consultar_patron_visionado` | Qué día de la semana y a qué hora se ve más Plex en el server | `periodo` |
| `consultar_trofeos_plex` | Logros y trofeos de Plex del bot: los de alguien (con rareza y dificultad), quién tiene el de una serie, saga o director (`plexTrofeos.buscar`), o quién tiene más (`plexRankings`). Respeta a quien oculta los suyos | `persona`, `titulo` (los dos opcionales) |
| `consultar_resenas_plex` | Reseñas de Plex del servidor, solo las públicas: las de una persona (sin texto de las que tienen spoilers), la media y las reseñas de un título (`anio` si hay varios con el mismo nombre), o las mejor valoradas si no se pasa nada. Quien oculta las suyas no sale | `persona`, `titulo`, `anio` (todos opcionales) |

Todas de solo lectura — coherente con el mismo criterio que ya se aplicó a
las herramientas de nivel/saldo/logros (primero demostrar que funcionan
bien antes de plantear nada que "escriba" algo, algo que importó cuando se
integró Seerr).

### 3.1 Canal de novedades automático

Además de las herramientas (que responden cuando alguien pregunta), hay un
`node-cron` (`*/30 * * * *`, mismo mecanismo que ya usa la racha de
niveles) que revisa `get_recently_added` cada 30 min y publica solo lo
nuevo en un canal de Discord configurable desde el panel admin (🎬 Plex →
📢 Canal novedades). La primera vez que se activa fija la biblioteca
actual como línea base sin avisar de nada retroactivo — solo anuncia lo
que se añade *a partir de* activarlo.

### 3.1 Por qué "agrupado" y no JSON en crudo

`get_history` puede devolver decenas de filas (una por episodio visto). Se
le pasan al modelo ya resumidas server-side (ej. *"The Boys: 4 episodios
(S3E1-S3E4), última vez hace 2 días"* en vez de 4 líneas sueltas) para que
la respuesta final sea legible y no gaste de más en tokens.

## 4) Seerr (Jellyseerr) — implementado (2026-09-23)

Servidor real: **Jellyseerr v3.4.1**, backend Plex (`https://requests.xelements.es`).
Primera herramienta de IA de este bot con capacidad de **escritura real**
sobre un sistema externo (crea una solicitud de descarga de verdad), así
que lleva más guardarraíles que ninguna otra tool hasta ahora.

### 4.1 Cliente — `src/services/seerrClient.js`

API REST con header `X-Api-Key` (no query param, a diferencia de
Tautulli) — cliente separado, no reusa `tautulliClient`. Config en `.env`:

```
SEERR_URL=https://requests.xelements.es
SEERR_API_KEY=...
```

Con override opcional por servidor vía `guildSettings` (`seerr.url`,
`seerr.api_key`, `seerr.daily_request_limit`), mismo patrón que Plex.

### 4.2 Atribución automática de quién pide qué

Descubierto al explorar la API real: **Jellyseerr ya guarda el Discord ID
de cada usuario en su propio perfil** (`GET /api/v1/user/{id}` →
`settings.discordIds`). Cadena de resolución, sin necesidad de vincular
nada a mano en la mayoría de los casos:

1. `resolveSeerrUserByDiscordId` — busca el Discord ID de quien habla entre
   los `discordIds` que cada usuario tiene puestos en Seerr. Ya estaba
   relleno para varios de los 15 usuarios probados en real.
2. Si no está, fallback a la vinculación de Plex ya existente
   (`plex_links`): coge el `plexUsername` vinculado y busca un usuario de
   Seerr con ese mismo `plexUsername` (`resolveSeerrUserByPlexUsername`).
3. Si ninguna de las dos resuelve, la herramienta devuelve un error legible
   pidiendo que se vincule con un admin — nunca se pide en nombre de nadie
   sin poder identificarlo de verdad.

Los 15 usuarios se cachean 10 min en memoria (`getUsersDetailed`) para no
golpear la API de Seerr en cada mensaje.

### 4.3 Herramientas del Duende

| Herramienta | Qué hace | Parámetros |
|---|---|---|
| `buscar_contenido_seerr` | Busca título en TMDB vía Seerr: si existe, si ya está disponible en Plex, o si hace falta pedirlo | `titulo` |
| `solicitar_contenido_seerr` | Crea la solicitud real de descarga | `tmdbId`, `mediaType` (solo válidos si vienen de una búsqueda reciente, ver 4.4), `persona` opcional (para pedir en nombre de otra persona) |
| `consultar_solicitudes_seerr` | Lista las últimas solicitudes (título, estado, quién la pidió, fecha) | `cantidad` (por defecto 5) |

Gating por canal independiente del de Plex (`seerr_allowed_channels`,
mismo patrón: lista vacía = sin restricción), configurable desde
`/paneladmin` → 🍿 Seerr, para poder permitir consultar Plex en más
canales de los que se permite pedir contenido nuevo.

### 4.4 Guardarraíles de la herramienta de escritura

Mismo principio que ya rige `userId` en el resto del bot (nunca lo inventa
el modelo, siempre sale del contexto real de Discord) extendido a
`tmdbId`:

- **Caché de búsquedas reciente por canal** (`cacheSearchResults` /
  `getCachedSearchResult`, TTL 15 min): `solicitar_contenido_seerr` solo
  acepta un `tmdbId`+`mediaType` que hayan salido literalmente de una
  llamada reciente a `buscar_contenido_seerr` **en ese mismo canal**. Si el
  modelo se inventa un ID o usa uno de otra conversación, la herramienta lo
  rechaza sin llamar a la API real. Verificado en vivo y con test directo
  del caché (hit/miss).
- **Atajo de estado antes de pedir**: si el resultado cacheado ya está
  `disponible` o ya tiene una solicitud en curso (`pendiente`/`procesando`/
  `parcialmente disponible`), la herramienta devuelve eso directamente y
  **no llega a llamar a la API de creación** — verificado en vivo con
  Daredevil (ya disponible): la tool se ejecutó, devolvió `ya_disponible`,
  y no se generó ninguna solicitud real.
- **Límite diario por quien pide, no por a quién se atribuye**
  (`guildSettings.checkAndConsumeLimit`, scope `seerr_request`, clave
  `ctx.userId`): por defecto 5 peticiones/día, configurable en el panel
  admin (0 = sin límite). Los niveles 8, 16 y 25 suman 1, 2 o 3 peticiones
  extra al día (`ventajas.seerr`, #806); si el límite del servidor es 0,
  sigue siendo sin límite y no se suma nada. Deliberado: protege contra que una sola persona spamee peticiones
  aunque las reparta "en nombre de" varios amigos distintos — el límite es
  de quien manda el mensaje, no de a quién se le atribuye.
- **Se puede pedir para otra persona, con resolución de nombre real**:
  `solicitar_contenido_seerr` acepta un `persona` opcional (nombre o
  apodo). Si se omite, se atribuye a quien habla (`ctx.userId`); si se da,
  se resuelve con `resolveNameToDiscordId` (el mismo resolutor que ya usan
  las tools de Plex — nunca un ID inventado por el modelo, siempre un
  miembro real del server) y la petición se crea a nombre de esa persona
  en Seerr. Tiene sentido porque Seerr ya notifica a quien tiene vinculado
  el contenido pedido vía su propio Discord ID (ver 4.2) — si Alex pide
  "para Ddrakon", es Ddrakon quien recibe el aviso cuando esté listo, no
  Alex. Verificado: `resolverSeerrUsuarioPorId` resuelve correctamente dos
  identidades reales distintas (Ddrakon → usuario Seerr #4 "Ddrakon", Alex
  → usuario Seerr #1 "SrAaleeeo") sin disparar ninguna petición real.

**Actualización**: el camino de éxito real acabó probándose en vivo (sin
buscarlo a propósito, como efecto colateral de verificar el arreglo de la
codificación de búsquedas de 4.6) — solicitud real #362 creada, atribuida
correctamente a la persona nombrada y no a quien escribió el mensaje.
Confirma que la atribución funciona de extremo a extremo contra
producción. Todo lo demás (búsqueda,
listado, atajo de "ya disponible", rechazo de tmdbId no verificado, límite
diario) sí está verificado contra el servidor real.

### 4.6 Dos bugs reales encontrados probando en producción

Detectados por el usuario probando "pide X en nombre de Y" en el canal real, con el bot ya reiniciado con el código de atribución por persona:

- **Codificación de búsquedas rota para títulos con espacio**: `axios` serializa espacios como `+` por defecto; Jellyseerr valida estrictamente `%20` y rechaza `+` con `400 "Parameter 'query' must be url encoded"`. Cualquier búsqueda de más de una palabra fallaba (`buscar_contenido_seerr({"titulo":"Barbie 2"})` → error). Arreglado con un `paramsSerializer` propio en `seerrClient.js` usando `encodeURIComponent` (RFC3986, siempre `%20`).
- **Frase no reconocida**: "haz que el hustlehard pida barbie 2" no disparaba la herramienta — la descripción de `solicitar_contenido_seerr` solo cubría literalmente "pide X para/en nombre de Y". Ampliada con varias construcciones equivalentes y una frase explícita contra la duda de "no puedo actuar en nombre de otro".
- Recordatorio de arquitectura (no es bug, pero costó tiempo de depuración): el historial de conversación vive **en memoria** (`conversationHistory`, en `systems/duende/memoria.js`, cargado una vez al arrancar) — limpiar `data/duende-history.json` a mano mientras el bot está corriendo no tiene efecto hasta el siguiente reinicio, porque `saveHistory()` sobreescribe el archivo con la copia en memoria en cuanto se genera una respuesta más.

### 4.7 Idea futura: `terminate_session` ligado a la tienda

Tautulli permite cortar el stream de alguien en directo
(`terminate_session`). Demasiado intrusivo para dársela al Duende sin
más, pero como **ítem de tienda** (comprado con monedas del propio bot,
`tienda`/`objeto`/`usar` ya existen) tiene gracia: algo tipo "🔌 Corte de
luz" que gasta el stream de otro vinculado durante unos segundos, con
cooldown y coste alto para que no sea spameable. Anotado para más
adelante — no implementado, y no debería estar detrás de una tool de IA
en ningún caso, solo detrás de un comando/botón explícito de compra y uso.

## 5) Estado

- ✅ `TAUTULLI_URL`/`TAUTULLI_API_KEY` configurados en `.env` y verificados
  (conexión real, `get_users`/`get_history`/`get_activity` funcionando).
- ✅ Tautulli accesible públicamente desde donde corre el bot (URL propia,
  sin problema de red).
- ✅ Las **11 herramientas** del apartado 3 implementadas en `services/duende/herramientas/plex.js` y
  probadas en vivo contra datos reales: actividad, viendo ahora, tiempo
  visto, última conexión, novedades, comparar dos personas, top del
  server (vía `get_home_stats`), buscar en Plex, ranking de usuarios, nº
  de items por biblioteca, y patrón de visionado (día/hora más activos).
- ✅ Panel admin (🎬 Plex en `/paneladmin`) para vincular/desvincular,
  probar la conexión, y configurar el canal de novedades automático.
- ✅ Canal de novedades automático: `node-cron` cada 30 min, publica solo
  lo añadido desde que se activó (sin backfill retroactivo).
- ✅ **12 vínculos cargados** (11 personas + la cuenta de prueba):
  asierbernabugimnez, Ddrakon, jorgealfonso939, jorgevilellaadsuar,
  laurap215, mario4424, martinbernabeu, miryam_diezz, paulaalfonso922,
  raulalfonsoferrandez, tomsibarralled, SrAaleeeo.
- ✅ Apodos cargados en el código (`APODOS_DISCORD_ID`, hoy en la tabla `duende_apodos`, migración 003, y `systems/apodos.js`;
  resuelto por ID directo — el más fiable, se comprueba antes que
  cualquier otra fuente), con normalización de tildes para que "Raúl" y
  "raul" resuelvan igual. Verificado en vivo: preguntar por "Raúl" y "el
  perro" en la misma frase resolvió a las dos personas correctas con datos
  reales (32,5h para Raúl, 0h para Javier/Ddrakon).
- Nuevos vínculos o apodos que hagan falta más adelante, o desde el panel
  admin (vínculos) o desde el panel (apodos, que hoy están en la BD).
- ✅ **Seerr**: `SEERR_URL`/`SEERR_API_KEY` en `.env`, conexión verificada
  (`get_status`, versión 3.4.1). Las **3 herramientas** del apartado 4.3
  implementadas y probadas en vivo: búsqueda real (Daredevil, con estado
  "disponible" correcto), listado de últimas solicitudes con títulos
  reales, y el atajo "ya disponible" de `solicitar_contenido_seerr`
  disparado de verdad sin tocar la API de creación.
- ✅ Guardarraíl de `tmdbId` (nunca inventado por el modelo) verificado con
  test directo de caché hit/miss, además de en el flujo real.
- ✅ Panel admin (🍿 Seerr en `/paneladmin`): test de conexión, límite
  diario de peticiones, gestión de canales permitidos.
- ⏳ Pendiente probar en vivo el camino de éxito real de
  `solicitar_contenido_seerr` (crear una solicitud de verdad) — decisión
  deliberada de no disparar una descarga real ni notificar a otra persona
  sin avisar antes.

## 6) Logros y trofeos de Plex (2026-10-02 / 2026-10-06)

Qué se consigue y con qué recompensa está en
[FUNCIONALIDADES.md](../FUNCIONALIDADES.md#5-logros); aquí, cómo funciona.

### 6.1 Flujo (cada 30 min y botón 📼 Sincronizar)

`index.js` (cron `*/30`, después de novedades y Seerr) →
`plexHistorial.sincronizarTodos` → por cada servidor con Tautulli y
vinculados, `sincronizarYCalcular(guild, { boton })`:

1. **Historial** (`systems/plexHistorial.js`, tabla `plex_reproducciones`,
   migración 013): copia lo nuevo de `get_history` (la primera vez, entero;
   después, desde dos días antes de lo último copiado). De todos los
   usuarios de Tautulli: si alguien se vincula después, ya está.
2. **Fichas** (`systems/plexFichas.js`, tabla `plex_fichas`, migración 015):
   cada 6 h la lista de películas de las bibliotecas de películas; las fichas
   que faltan (primero series vistas, luego películas vistas, luego el
   resto) y las viejas (series vistas en el último mes, cada 3 días;
   películas, al mes; series no encontradas, a la semana). Presupuesto: 300
   llamadas (1.200 con el botón), 4 en paralelo.
3. **Idiomas** (`systems/plexIdiomas.js`, columnas `audio`, `subs` e
   `idioma_revisado`, migración 016): `get_stream_data` de lo visto por los
   vinculados que falte, lo más reciente primero. 1.500 por vez (5.000 con el
   botón); solo lee la BD de Tautulli.
4. **Logros** (`plexHistorial.actualizarLogros`): estadísticas de la fase 1,
   y `plexTrofeos.eventosDe` (contadores de anime, series terminadas, idiomas
   y sociales, trofeos automáticos y de admin —los que tienen fechas, con
   `datosUsuario(..., rango)`—, y los nombres de Gemini que faltaban con
   `renombrar`). Se aplican con `achievementsSystem.applyEvents` (una
   transacción por persona; con `importado` si esa persona está en su
   primera importación, `plexImportacion`) y, después de calcular a todos,
   se anuncia lo nuevo de cada uno en un mensaje (salvo quien lo ha ocultado,
   `plex_preferencias`) y se dan los roles de Gordos (`plexGordos.repartir`,
   solo con el servidor de Discord, no con su id).

Con la categoría `plex` o los logros desactivados no se piden fichas ni
idiomas, ni se crean trofeos.

### 6.2 Decisiones

- **Qué es anime**: por biblioteca. `plex.bibliotecas_anime` (ids separados
  por comas, desde el panel) o, si está vacío, las que tienen "anime" en el
  nombre y lo que tenga el género Anime.
- **La misma película** se reconoce por título y año (normalizados): así
  cuenta una vez aunque esté en la biblioteca normal y en la 4K, o se haya
  vuelto a añadir con otro `rating_key`. Una **serie vuelta a añadir**: si
  la ficha de su clave ya no está, se usa la que tenga el mismo título.
- **Temporadas**: de `get_children_metadata`, sin la 0 (especiales). Una
  serie está terminada si están vistos (Tautulli la da por vista) todos los
  episodios de todas sus temporadas.
- **"Todas las de un director" y sagas** (colecciones de Plex) esperan a que
  estén todas las fichas de películas; si no, faltarían películas.
- **Plex caído con Tautulli en pie**: antes de pedir fichas se pide la de
  una película que seguro que existe; si no la da, no se marca nada como
  perdido. Una lista vacía de una biblioteca que tiene películas tampoco
  las da por borradas.
- **Idiomas**: audio del stream (o el original) y subtítulos mostrados; los
  forzados no cuentan. Códigos (`spa`, `eng`, `jpn`, `es-419`...) o nombres
  en español e inglés. El latino se distingue si la pista lo dice
  ("Latino", "Latinoamérica"...) y no cuenta como castellano.
- **Trofeos** (`plex_trofeos`, id `plext:<tipo>:…` en `achievements_progress`):
  se crean la primera vez que alguien los consigue. Los de temporada, serie,
  saga y director con nombre de Gemini (el modelo del Duende, lotes de 40,
  como mucho 150 por sincronización; si falla, uno por defecto). Solo los
  ve quien los tiene, salvo los de admin.
- **Dificultad**: `facil`, `normal` o `gordo` (Gordo del Plex) en cada logro
  fijo de Plex y en `plex_trofeos.dificultad`; los trofeos guardados sin
  ella la toman de su tipo.
- **Rareza**: % de los vinculados que lo tienen.
- **Primera importación** (`plexImportacion`, tabla `plex_importacion`,
  migración 018): por vinculado, `inicio` (su primer cálculo) y `fin`. Termina
  después de un cálculo en el que ya no quedaban fichas del servidor
  (`plexFichas.estado().pendientes`, con la biblioteca repasada) ni idiomas
  suyos por revisar, o a los 7 días. Lo desbloqueado mientras tanto queda con
  `achievements_progress.importado = 1`, y `rewardCoinsFor` lo multiplica por
  `plex.importacion_pct` al reclamarlo (el % de ese momento: el admin puede
  decidir después de desplegar, antes de que se reclame). `plexLinks.setLink`
  con otra cuenta de Tautulli borra su fila: es otra importación.
- **Nombres de Gemini que faltan** (F-PX-14): `renombrar` pide, después de
  crear los nuevos, hasta 40 de los que tienen `nombre_ia = 0` (de los tipos
  con nombre de Gemini, también los de idioma), sin los que se acaban de
  pedir en esa sincronización (si Gemini acaba de fallar con ellos, se
  prueba en la siguiente). Usa la descripción del trofeo como pista.
- **Trofeos con fecha** (F-PX-11): `desde:`/`hasta:` en la condición
  (`parsearCondicion` las quita y las devuelve aparte). `rangoDe` las pasa a
  unix con la medianoche de Madrid (busca el desfase, +1 o +2, que da las
  00:00 ese día; así va bien con el cambio de hora). Pasado `hasta`, el
  logro lleva `visibleHasta` y `listUserAchievements` solo lo enseña a quien
  lo completó.
- **Sociales** (F-PX-12, `plexTrofeos.sociales`): con todas las
  reproducciones vistas del servidor (también de quien no está vinculado,
  para "primero del servidor") y `alta`/`altas` de las fichas (`added_at` de
  `get_metadata` y de cada episodio en `get_children_metadata`, migración
  018). Película compartida: misma `clavePelicula` el mismo día de Madrid
  entre dos vinculados. Sin spoilers: `0 ≤ inicio − alta ≤ 24 h`. Primero: la
  reproducción con menor `inicio` de lo que tenga `alta` y se viera en su
  primera semana. Sin `alta` no cuenta.
- **Roles de Gordos** (F-PX-13): `plex.rol_gordos_1/5/10`; `plexGordos.contar`
  cuenta los logros de Plex completados de dificultad `gordo` (fijos y
  trofeos). Solo se dan; a quien oculta lo suyo, no.
- **Quien no tiene Plex vinculado**: `plexTrofeos.opcionesPerfil` le quita
  los pendientes de la categoría `plex` (`ocultarPendientes`) en su perfil,
  su resumen y para el Duende.

### 6.3 Ranking semanal

`systems/plexRankingSemanal.js`: cron `0 * * * 1` (Madrid) y al arrancar →
`enviarSiToca`. Solo los lunes desde las 10:00; por servidor con canal
(`plex.ranking_canal`, migración 017) y vinculados, si la semana anterior no
está apuntada en `plex.ranking_ultima_semana`: `plexHistorial.sincronizar`
(lo último de Tautulli; si falla, se sigue con lo que hay), suma de
`segundos` de `plex_reproducciones` con `inicio` de lunes a domingo en hora
de Madrid, y el mensaje (mención y aviso solo al primero,
`allowedMentions`). Una llamada en curso a la vez (cron y arranque).

### 6.4 Perfil, rankings y diagnóstico (2026-10-06)

- **🍿 Plex en `/perfil`** (`paneles/perfil.buildPlex`, datos en
  `systems/plexResumen.js`): `estadisticas`, `datosUsuario` (series a medias
  con `porModo` para decir la versión), el reparto de `audio`/`subs` y los
  logros de Plex más avanzados. Es un botón de 👤 Perfil, no una pestaña: la
  fila de pestañas ya tiene los cinco botones que admite Discord.
- **Filtro de 🏅 Logros**: la clave del filtro va al final de los ids
  (`perfil_logros_{o}_{t}_{página}_{secretos}_{filtro}`, sin "_"); sin filtro
  los ids son los de antes. El menú es `perfil_logrosfiltro_{o}_{t}_{secretos}`.
- **🍿 Rankings** (`systems/plexRankings.js`): cuentas sobre
  `achievements_progress` (logros, Gordos y de idioma: evento
  `plex_idioma_*` o trofeo de tipo `idioma`) y sumas de `segundos` (el mes,
  desde el día 1 en Madrid).
- **Diagnóstico** (`systems/plexDiagnostico.js`): `idiomasGuardados` y
  `noReconocidos` para Panel admin → 🔍 Idiomas, y `comprobar` para
  `scripts/plex-check.js`. El script lee la configuración de la BD de verdad
  en solo lectura y, como el resto del bot abre su BD (y le aplicaría las
  migraciones) al cargarse, pone antes `DB_PATH=:memory:`.

### 6.5 Pruebas

`tests/plexHistorial`, `plexFichas`, `plexIdiomas`, `plexTrofeos*`, `plexRankingSemanal`, `plexImportacion`,
`plexPerfil`, `plexGordos`, `plexSociales`, `plexDuendeTrofeos`, `plexDiagnostico` (el script de verdad, en otro
proceso, contra un Tautulli de mentira por HTTP) y
`plexTautulliHttp` (el cliente real contra un Tautulli de mentira por HTTP,
con las respuestas con la forma de Tautulli, y el flujo entero sin mocks).
`plexTrofeosCarga`: 12 vinculados, 3.000 películas, 300 series y ~30.000
reproducciones, ~1 s por sincronización.
