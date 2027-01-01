# Despliegue

El bot corre en Docker en el servidor **elements** (OpenMediaVault + Portainer), como stack de Portainer
**desde el repositorio de GitHub** (`ale-dm/bot-discord`, privado): Portainer clona el repo y construye la
imagen él mismo. En el servidor no hay que copiar código a mano.

Los datos del bot en el servidor viven en **`/compose/duende-bot`** (y solo ahí):

```
/compose/duende-bot/
├── data/      BD, backups y JSON del Duende → /app/data en el contenedor
└── logs/      logs → /app/logs en el contenedor
```

La configuración (`.env`) se guarda en el propio stack de Portainer, no en un fichero del servidor.

## Primera vez

1. **Token de GitHub** para que Portainer pueda leer el repo privado: GitHub → Settings → Developer
   settings → Personal access tokens → **Fine-grained tokens** → Generate. Repository access: *Only select
   repositories* → `bot-discord`. Permissions → Repository → **Contents: Read-only**. Copiar el token.
2. Carpetas de datos: `mkdir -p /compose/duende-bot/data /compose/duende-bot/logs`.
3. Portainer → Stacks → **Add stack** → nombre `el-duende` → **Repository**:
   - Repository URL: `https://github.com/ale-dm/bot-discord`
   - Repository reference: `refs/heads/main`
   - Compose path: `deploy/portainer-stack.yml`
   - **Authentication**: activado; usuario `ale-dm` y el token del paso 1.
   - Environment variables → **Load variables from .env file** → subir el `.env` (Portainer las guarda en `stack.env`, en la raíz del repo clonado).
4. **Deploy the stack**. La primera vez tarda varios minutos (dependencias del sistema, modelo de voz de
   ~40 MB, módulos de Node).
5. Comprobar: `docker logs -f duende-bot` y, en Discord, `/paneladmin` → 🩺 Sistema.

## Actualizar

1. En el PC: `npm run check` y `git push -u origin <rama>` (tu rama `feature/fix/refactor`, **no** `main`). Eso no
   despliega nada: el servidor sigue en `main`, y solo se mueve al mergear el PR `developer → main` (ver
   [CONTRIBUTING](../CONTRIBUTING.md)). Para probar en Discord, con el bot local parado (con el mismo token
   responderían los dos).
2. **Copia de la BD** en el servidor:

       cp /compose/duende-bot/data/banco.db /compose/duende-bot/data/banco.db.bak-$(date +%F)

3. Portainer → Stacks → `el-duende` → **Pull and redeploy**. Baja el último commit de `main`, reconstruye
   la imagen (`pull_policy: build`) y recrea el contenedor. (`docker restart` no sirve: sigue con la
   imagen anterior.)
4. `docker logs -f duende-bot` y probar en Discord (lista en [TAREAS.md](planificacion/TAREAS.md#t-02-desplegar-y-probar-en-discord)).

Para cambiar una variable del `.env`: editarla en las Environment variables del stack y **Update the stack**.

Opcional: en el stack, **GitOps updates** → Polling (p. ej. cada 5 min) despliega solo cada `git push` a
`main`. Mejor no activarlo si se sube a menudo sin probar.

Al arrancar se aplican solas las **migraciones** de BD pendientes (`src/core/migrations/`); en
`docker logs` / `logs/app-log.txt` aparece cada una como `[Migraciones] Aplicada NNN_...`.

### Fotos semanales de los rankings de `/perfil` (migración 122, 2026-12-28)

La migración `122_ranking_fotos` crea la tabla `ranking_fotos`, que guarda el orden de todos los puestos de cada
ranking de `/perfil` una vez por semana (clave del lunes en hora de Madrid) para enseñar las flechas de subida y bajada
(#694). La foto se toma los lunes desde las 10:00 o, si el bot estaba apagado, al arrancar esa misma semana; las
semanas sin foto no inventan cambios. No hay variables de entorno nuevas ni comandos nuevos.

### Récords personales de `/perfil` (migración 121, 2026-12-28)

La migración `121_perfil_records` crea la tabla `perfil_records` para guardar los récords personales de #995 (mejor
día de XP, mejor día en voz y mejor racha) fuera de los días que se limpian. Al aplicarse la rellena con lo que hay en
`xp_diaria` (los días que conserve ese servidor), `xp_voz_diaria` y `xp_users.streak_max`; no pide nada más ni cambia
variables de entorno. La racha antigua queda sin fecha (no se inventa) y, si había XP o voz de antes de los días
guardados, la pantalla avisa desde cuándo cuentan los récords.

### Tarjeta de `/perfil` por rango (migración 120, 2026-12-28)

La migración `120_perfil_tarjeta` crea la tabla `perfil_tarjeta` para guardar por servidor y persona el estilo de rango
elegido para la tarjeta de 👤 Perfil (#692). Se aplica sola al arrancar el contenedor nuevo; no hay variables de entorno
nuevas ni que reconstruir la imagen por dependencias. Los datos de la tabla son opcionales: sin fila, cada tarjeta usa
el estilo automático de su rango actual.

### Tragaperras con GIF por tirada (sin migración, 2026-12-28)

- El bot genera ahora un GIF de los carretes en cada tirada (#1040) con `omggif` y `gifenc`, que pasan de
  `devDependencies` a `dependencies` en `package.json` y el lock. La imagen Docker anterior se construyó con
  `npm install --omit=dev` y no los tiene: **hay que reconstruir la imagen** (Portainer → **Pull and redeploy**;
  `docker restart` sigue con la imagen vieja). No hay migración ni variables de entorno nuevas.

### Premios automáticos de logros, encargos y pase (sin migración, 2026-12-26)

Desde #961 los premios de logros, encargos semanales y niveles del pase se cobran solos al conseguirlos. Al arrancar
esta versión se paga **una sola vez** lo que ya estaba conseguido y sin cobrar: logros completados, encargos de la
semana en curso y niveles alcanzados de la temporada actual del pase (en servidores con el pase activo). No se paga lo
de semanas o temporadas cerradas, que ya no se podía reclamar. Si el bot se reinicia a medias, lo cobrado queda marcado
y no se repite. No hay migración nueva ni variables de entorno.

**Antes de actualizar el contenedor**, para ver cuánto se va a pagar sin tocar la BD (la abre en solo lectura y
funciona contra la BD tal como está, sin las migraciones nuevas):

    DB_PATH=/compose/duende-bot/data/banco.db node scripts/premios-pendientes.js

Se ejecuta desde una copia del repo con las dependencias instaladas (la rama nueva). Admite `--bd /ruta/banco.db`,
`--json` y `--ahora <ms>`; imprime el total bruto, impuestos y neto, el desglose de logros / encargos / pase, las
personas, los que más reciben y los objetos que se entregarían. El script entra en la imagen Docker (`scripts/` no está
en `.dockerignore`), así que también se puede probar desde una imagen construida con este código sin recrear el
contenedor:

    docker build -t el-duende:premios .
    docker run --rm --entrypoint node -v /compose/duende-bot/data:/app/data:ro el-duende:premios \
        scripts/premios-pendientes.js --bd /app/data/banco.db

Al arrancar, en `docker logs` / `logs/app-log.txt` aparece `[Premios] Premios atrasados: ...` con el resumen de lo
pagado (si había algo pendiente). No se envían avisos nuevos por DM: los mensajes que ya existían de logros y pase
ahora dicen que el premio ya está cobrado.

### IA híbrida: Gemini barato + OpenCode de fondo (2026-12-12)

Sin migración. Gemini sigue siendo el proveedor principal y OpenCode Go solo se usa para tareas de fondo.

- **Variables de Gemini** (recomendadas en el stack):

      GEMINI_MODEL=gemini-2.5-flash-lite
      GEMINI_FALLBACK_MODELS=gemini-2.5-flash-lite,gemini-3.1-flash-lite,gemini-3.5-flash-lite
      IMAGE_GEN_MODEL=gemini-3.1-flash-lite-image
      GEMINI_TTS_MODEL=gemini-3.8-flash-lite-tts
      GEMINI_TTS_FALLBACK_MODELS=gemini-3.8-flash-tts
      DUENDE_LIVE_MODEL=gemini-3.8-live
      DUENDE_DAILY_LIMIT=50
      GEMINI_MAX_LLAMADAS_DIA=300
      IMAGE_GEN_DAILY_LIMIT_GLOBAL=15

- **OpenCode** (opcional, para trofeos, espontáneos, recuerdos y `/trabajar`):

      OPENCODE_FONDO=1
      OPENCODE_API_KEY=<clave>
      OPENCODE_BASE_URL=https://opencode.ai/inference/go
      OPENCODE_MODEL=hy4-flash
      OPENCODE_TIMEOUT_MS=15000
      OPENCODE_SESSION=el-duende-fondo
      OPENCODE_CHAT=1
      OPENCODE_EMBEDDINGS=1

- `OPENCODE_CHAT=1` pasa también el chat (con herramientas), `/resumen` y el resumen de la conversación en directo;
  `OPENCODE_EMBEDDINGS=1`, los vectores de las notas. `/imagen`, la voz y la conversación en directo siguen en Gemini.
- Son los valores por defecto del código (los más baratos); ponerlos en el stack solo deja claro qué se usa.
- Con `OPENCODE_FONDO=0` o sin clave, todo sigue en Gemini como antes. Si OpenCode falla, tarda más de
  `OPENCODE_TIMEOUT_MS` o responde vacío, la tarea vuelve a Gemini.
- Los trofeos de Plex funcionan aunque solo haya clave de OpenCode.
- Detalle, modelos antes/después y coste en [IA-GEMINI-OPENCODE.md](planificacion/IA-GEMINI-OPENCODE.md).

### Póker Texas hold'em (migración 099, 2026-10-28)

- **099** crea `poker_mesas`, `poker_asientos` y `poker_stats`.
- Comando nuevo `/poker`: hay que volver a registrar los comandos. Al arrancar se cierran las mesas que dejó abiertas el reinicio, devolviendo las fichas; una tarea cada minuto («Póker») empieza o cierra las mesas en espera.

### Recompensa por invitar (migración 098, 2026-10-28)

- **098** crea `invitaciones`. Solo cuentan las entradas desde el despliegue.
- **Permiso**: el bot necesita **Gestionar servidor** para ver las invitaciones; sin él, no se apunta nada (lo dice el log una vez por servidor).
- Comando nuevo `/invitaciones`: hay que volver a registrar los comandos. Tarea nueva cada hora («Invitaciones»).

### Bingo de sala (migración 097, 2026-10-28)

- **097** crea `bingo_partidas` y `bingo_jugadores`. No hay que rellenar nada.
- Comando nuevo `/bingo`: hay que volver a registrar los comandos. Una tarea nueva cada minuto («Bingo») empieza o cancela las salas que agotan la espera y termina las que cortó un reinicio.

### Carreras con cuotas (migración 096, 2026-10-28)

- **096** crea `carreras` y `carrera_apuestas`. Están apagadas hasta que un admin elige su canal.
- Comando nuevo `/carreras`: hay que volver a registrar los comandos. Una tarea nueva cada minuto («Carreras») las abre y las corre.

### Torneos de casino (migración 095, 2026-10-28)

- **095** crea `torneos` y `torneo_inscritos`. No hay que rellenar nada.
- Comando nuevo `/torneo`: hay que volver a registrar los comandos. Una tarea nueva cada minuto («Torneos de casino») los empieza, los cierra y repinta la clasificación.

### Encargos semanales (migración 094, 2026-10-28)

- **094** crea `encargos`. Los encargos de cada persona se asignan solos la primera vez que hace algo en la semana o abre la pantalla.

### Préstamos entre jugadores (migración 093, 2026-10-28)

- **093** crea `prestamos_jugadores`. No hay que rellenar nada.
- Comando nuevo `/prestamo`: hay que volver a registrar los comandos. Una tarea nueva cada 10 minutos cobra los vencidos.

### Casa de subastas (migración 092, 2026-10-28)

- **092** crea `subastas` y `subasta_pujas`. No hay que rellenar nada.
- Comando nuevo `/subastas`: hay que volver a registrar los comandos. Una tarea nueva cada minuto («Subastas») cierra las vencidas.

### Lotería semanal (migración 091, 2026-10-28)

- **091** crea `loteria_sorteos` y `loteria_boletos`. El primer sorteo se abre solo.
- Comando nuevo `/loteria`: hay que volver a registrar los comandos. El canal de anuncios se elige en ⚙️ Config Global → 🛡️ Economía → 🎟️ Más economía.

### Listas de películas de Plex (migración 090, 2026-10-28)

- **090** crea `plex_listas` y `plex_lista_items`. No hay que rellenar nada ni registrar comandos: es un botón nuevo de
  `/plex` → ⭐ Reseñas.

### Partido y eslogan en las elecciones (migración 089, 2026-10-26)

- **089** añade `partido` y `eslogan` a `elecciones_candidatos`. No hay que rellenar nada: los escriben los finalistas.

### Elecciones a la presidencia (migración 088, 2026-10-25)

- **088** crea `elecciones`, `elecciones_candidatos`, `elecciones_votos`, `presidencia_canales`, `presidencia_sanciones` y
  `presidencia_acciones`. No hay que rellenar nada.
- **Comandos nuevos** `/elecciones` y `/presidente`: hay que volver a registrar los comandos en Discord.
- **Permisos del bot** para los poderes del presidente: Mover miembros, Silenciar miembros, Ensordecer miembros, Gestionar
  canales (en la categoría del presidente) y Gestionar roles (con su rol por encima del de presidente). Sin ellos, el comando
  responde que Discord no le deja.
- Dos tareas nuevas cada minuto: «Elecciones» (cambia de fase) y «Castigos del presidente» (deshace silencios y sorderas).

### Exchange de apuestas (migración 086, 2026-10-25)

- **086** crea `exchange_ordenes` y `exchange_cruces`. No hay que rellenar nada. Una tarea nueva cada minuto devuelve lo no
  cruzado de los partidos que empiezan.

### Apuestas de sistema (migración 085, 2026-10-25)

- **085** crea `sistemas`, `sistema_patas` y `sistema_combinaciones`. No hay que rellenar nada.

### Cash-out anticipado (migración 084, 2026-10-24)

- **084** añade `apuestas_partidos.cuotas_ts`, `apuestas_usuario.retirada_en` y `combinadas.retirada_en`. No hay que
  rellenar nada: los partidos ya guardados no ofrecen retirada hasta que se vuelvan a pedir sus cuotas. Para retirar en
  directo hace falta `ODDS_DIRECTO=1` (las cuotas en juego se refrescan cada 10 minutos).

### Calendario de eventos (migración 082, 2026-10-24)

- **082** crea `calendario_eventos` y `calendario_recordatorios`. No hay que rellenar nada. Comando nuevo **`/calendario`**:
  hay que volver a registrar los comandos. Los recordatorios no salen hasta elegir canal en ⚙️ Config Global → 📅 Calendario.

### Avisos y strikes de moderación (migración 080, 2026-10-24)

- **080** crea `strikes`. No hay que rellenar nada. Comando nuevo **`/avisar`**: hay que volver a registrar los comandos en
  Discord al desplegar. Para que lleguen los avisos de umbral, los admins tienen que estar en `alertas.admin_ids`
  (🩺 Sistema → alertas).

### Estadísticas del servidor (migración 083, 2026-10-24)

- **083** crea `estadisticas_diarias` (mensajes y XP por día), la rellena con la XP de `xp_diaria` (dos semanas) y añade un
  índice en `historial(fecha)`. Puede tardar unos segundos si el historial es grande. Las gráficas de mensajes empiezan
  vacías: se cuentan desde este despliegue.

### Roles temporales (migración 079, 2026-10-24)

- **079** crea `roles_temporales`. No hay que rellenar nada. El bot necesita el permiso **Gestionar roles** y que los roles
  que se den estén por debajo del suyo. Al arrancar quita los que vencieron mientras estaba apagado.

### Ambos marcan y doble oportunidad (migración 087, 2026-10-24)

- **087** añade a `apuestas_partidos` las cuotas `cuota_ambos_si`, `cuota_ambos_no`, `cuota_dc_1x`, `cuota_dc_12`,
  `cuota_dc_x2` y `extras_ts`. No hay que rellenar nada.
- Los mercados nacen **apagados**. Para activarlos, en `.env`: `ODDS_MERCADOS_EXTRA=btts,double_chance`. Cuesta 1 crédito
  por mercado y partido: con los valores por defecto (10 partidos, cada 6 horas) son hasta 20 créditos por competición y
  actualización de cuotas. Ajustar `ODDS_EXTRA_MAX` y `ODDS_EXTRA_MINUTOS` al plan de la Odds API.

### Tickets de soporte (migración 077, 2026-10-24)

- **077** crea `tickets` (autor, categoría, asunto, hilo, mensaje de bienvenida, estado, fechas de apertura y cierre y quién lo
  cerró) con un índice único parcial que impide dos tickets abiertos de la misma persona. No hay que rellenar nada.
- Para usarlo: `/paneladmin` → ⚙️ Config Global → 📣 Comunidad → 🎫 Tickets → elegir canal de tickets, rol de staff y canal de
  transcripciones, y 📤 Publicar panel. En el canal de tickets el bot necesita «Ver canal», «Enviar mensajes», «Insertar
  enlaces», «Crear hilos privados», «Enviar mensajes en hilos» y «Gestionar hilos»; en el de transcripciones, «Ver canal»,
  «Enviar mensajes», «Insertar enlaces» y «Adjuntar archivos». Si el rol de staff no es mencionable, también «Mencionar
  @everyone, @here y todos los roles» (si no, mete a mano en el hilo a los del staff que conozca).

### Duración de las películas de Plex (migración 078, 2026-10-24)

- **078** añade `plex_fichas.duracion` (minutos; vacía hasta que se sabe), para el filtro de duración máxima de la
  🎲 Ruleta de `/plex` → ⭐ Reseñas (#576). No hay que rellenar nada: las fichas nuevas la guardan al pedirse
  (`get_metadata`) y las que ya había, cuando se refrescan: cada ficha de película se vuelve a pedir cuando tiene más de
  30 días, así que en un mes como mucho estarán todas (📼 Sincronizar en `/paneladmin` → 🎬 Plex solo adelanta la cola,
  no refresca las de menos de 30 días). Mientras ninguna película la tenga, el menú de duración no sale. Si 077 llega después, se
  aplica igual (el orden de llegada no importa).

### Guardia del Duende (migración 076, 2026-10-24)

- **076** crea `guardia_voz` (servidor, canal, quién la puso y fecha). No hay que rellenar nada. Al arrancar, el bot vuelve
  a los canales de guardia guardados; en el log sale `[Guardia] Guardias al arrancar: N recuperadas, M descartadas` (y un
  aviso por cada una descartada porque el canal ya no existe o faltan permisos).

### Reseñas de Plex (migración 075, 2026-10-23)

- **075** crea `plex_resenas` y `plex_resenas_pedidas` y añade `plex_preferencias.ocultar_resenas`. No hay que rellenar
  nada. Los avisos por DM nacen apagados (`plex.resenas_activo`); se activarán cuando lleguen el DM (#566) y su panel
  (#571).

### Sorteos programados (migración 074, 2026-10-22)

- **074** crea `sorteos`, `sorteos_participantes` y `sorteos_ganadores`. Los sorteos activos sobreviven a un reinicio:
  el cron los cierra al minuto siguiente y reparte el premio. No hay que rellenar nada.

### Depósito a plazo (migración 073, 2026-10-22)

- **073** crea `depositos_plazo` (importe, interés, plazo, vencimiento y estado) con un índice único para que cada
  persona tenga como mucho uno activo. Se ajusta en **Config Global → 🛡️ Economía → ✏️ Editar depósito** (mínimo,
  máximo e interés de 7, 30 y 90 días). Los depósitos vencidos se pagan solos cada 5 minutos.

### Seguro antirrobo (migración 072, 2026-10-22)

- **072** crea `seguros_antirrobo` (quién lo tiene, desde cuándo, hasta cuándo y cuándo lo compró). No hay que rellenar
  nada: la prima y la duración salen de **Config Global → 🛡️ Economía**, con 2.000 🪙 y 24 h por defecto.

### Equipos favoritos y aviso de partidos (migración 071, 2026-10-20)

- **071** crea `equipos_favoritos` (los equipos que sigue cada persona, con su nombre normalizado) y
  `equipos_favoritos_avisos` (los partidos ya avisados, para no repetir el DM). No hay que copiar ni rellenar nada: el
  catálogo sale de los partidos que ya sincroniza el bot y el comando `/favoritos` se registra al arrancar.

### Primera actualización a la versión con migraciones (2026-09-24)

Los apodos del Duende ya no están en el código sino en la BD. Para no perderlos, **antes de arrancar
esta versión** hay que copiar `data/duende-apodos.seed.json` del repo local a
`/compose/duende-bot/data/`. Al arrancar se importa (sin pisar apodos que ya existan) y se renombra a
`.importado`. Si se olvida, el Duende funciona pero sin apodos: basta con copiarlo después y reiniciar,
o añadirlos en Panel admin → Config Global → Duende → Apodos.

### Actualización con el Duende en la BD (migraciones 007 y 008)

- **007** borra 19 tablas antiguas que no usa nada (juego de roles, prototipo del pase de batalla...).
  Antes guarda su contenido en `data/backups/tablas-antiguas-AAAA-MM-DD.json`.
- **008** crea las tablas del Duende. Al arrancar, `data/duende-personalities.json` y
  `data/duende-config.json` (que ya están en el servidor) se importan a la BD y se renombran a
  `.importado`: no hay que copiar nada. En el log: `Importadas N personalidades y N perfiles`.
- Los perfiles antiguos iban por username; al conectar se vinculan a su Discord ID
  (`Perfiles del Duende: N vinculados`). Los que no se encuentren se vinculan cuando esa persona hable.
- Para volver atrás: restaurar el backup de la BD y quitar el `.importado` a los dos JSON.

### Resumen del ranking y /ia (migración 043, 2026-10-10)

- **043** crea `apuestas_resumen`, la tabla del ranking de apostadores (#285). No hay que copiar nada. Se llena sola: la
  primera vez que alguien abre el ranking, y después al terminar cada liquidación. Esa primera reconstrucción tarda
  unos 0,7 s con 50.000 apostadores.
- **`/ia` se ha eliminado.** Al desplegar, el registro de comandos sustituye la lista entera y el comando desaparece de
  Discord. No hace falta limpiar nada a mano.

### Recompensa diaria, avisos y alertas (migración 011, 2026-10-02)

- **011** crea `recompensa_diaria` (🎁 Diario) y `seerr_avisos` (peticiones de Seerr ya avisadas), y añade
  `recordado` a `apuestas_usuario`. No hay que copiar nada.
- La primera comprobación de Seerr tras desplegar solo fija la base (`Avisos de pedidos: base fijada...`): lo
  que ya estaba disponible no se avisa.
- Las alertas por DM van, sin configurar nada, al **dueño del servidor**. Para cambiarlo: `/paneladmin` →
  🩺 Sistema → 🔔 Alertas.
- Al conectar, el bot prueba el modelo de Gemini (`Modelo de Gemini ...: funciona y usa herramientas`).

### Retos entre jugadores (migración 012, 2026-10-02)

- **012** crea `retos` y `retos_participantes` (⚔️ Retos en `/juegos`). No hay que copiar nada.
- El comando `/juegos` cambia (opción `seccion: ⚔️ Retos`): se vuelve a registrar solo al arrancar.
- Si hay reglas de canales/roles (ACL) sobre `juegos`, también valen para los botones de los retos.

### Logros de Plex (migración 013, 2026-10-02)

- **013** crea `plex_reproducciones` (copia del historial de Tautulli) y `plex_sync`. No hay que copiar nada.
- Como mucho media hora después de arrancar (o al pulsar Panel admin → Plex → 📼 Sincronizar historial) se importa el historial entero
  de Tautulli: según cuánto haya, puede tardar un poco (en el log, `Historial de ...: N reproducciones nuevas ...
  (primera importación)`). Los logros de Plex que ya tenía cada vinculado se anuncian en el canal de logros, un
  mensaje por persona.

### Trofeos de Plex, fases 2 y 3 (migración 015, 2026-10-02)

- **015** crea `plex_fichas`, `plex_trofeos` y `plex_preferencias`, y añade `biblioteca_revisada` a `plex_sync`. No hay
  que copiar nada ni cambiar el stack.
- En cada sincronización (cada 30 min) se piden como mucho 300 fichas a Tautulli; la primera vez repasa la lista de
  películas de cada biblioteca de películas (`get_library_media_info`: con muchas películas, la primera llamada puede
  tardar hasta un minuto). Hasta tener todas, los trofeos van saliendo poco a poco y los de director y sagas esperan.
  Para ir más rápido, Panel admin → Plex → 🏆 Trofeos → 📼 Sincronizar ahora (1.200 por pulsación). En el log:
  `Fichas de Plex de ...: N actualizadas, ... pendientes`.
- Los nombres de los trofeos los pone Gemini (`GOOGLE_API_KEY`, el modelo del Duende): la primera vez pueden ser
  muchos, en lotes de 40 y como mucho 150 por sincronización. Si falla, se quedan con un nombre por defecto.
- Comprobar en 🏆 Trofeos que 🎌 Anime coge las bibliotecas buenas; si no, elegirlas con 🎌 Bibliotecas de anime.

### Logros de Plex por idioma y dificultad (migración 016, 2026-10-03)

- **016** añade `audio`, `subs` e `idioma_revisado` a `plex_reproducciones` y `dificultad` a `plex_trofeos`. No hay que
  copiar nada; los trofeos ya creados toman la dificultad de su tipo.
- Después de las fichas, en cada sincronización se revisa el idioma de 1.500 reproducciones vistas por los vinculados
  (5.000 con 📼 Sincronizar ahora); con muchas, tarda unas horas en tenerlas todas. En el log:
  `Idiomas de Plex de ...: N reproducciones revisadas, ... pendientes`. Las que vienen de antes de Tautulli no tienen
  idioma y no cuentan.

### Ranking semanal de Plex (migración 017, 2026-10-03)

- **017** pone `874776941000020018` como canal del ranking semanal en el servidor que lo usa para los niveles o los
  logros (en el log: `...: el ranking semanal de Plex se publica en 874776941000020018`). Si no lo encuentra, avisa y se
  elige en Panel admin → Plex → 📣 Ranking semanal.
- El bot necesita permiso para escribir en ese canal. Se publica el lunes a las 10:00 (Madrid); para probarlo antes,
  📣 Publicar ahora (cuenta como el de esa semana: el lunes ya no saldría otro).

### Importación, trofeos sociales y roles de Gordos (migración 018, 2026-10-06)

- **018** crea `plex_importacion`, y añade `importado` a `achievements_progress` y `alta` y `altas` a `plex_fichas`. No
  hay que copiar nada ni cambiar el stack. Desplegar **018 a la vez que 015–017** (o antes de que se calcule lo de
  Plex con ellas): lo que se desbloquea en la primera importación de cada uno da el 50 % de las monedas, pero solo
  desde que existe 018. Lo que ya estuviera desbloqueado antes, da todo.
- El % se cambia antes de que se cobren en Panel admin → Plex → 🏆 Trofeos → 🪙 % de la importación (0 = nada,
  100 = todo; cuenta al cobrarlo). En el log: `Importación de Plex de ...: empieza` y `...: terminada`.
- Las fechas de llegada a Plex (para "Sin spoilers" y "Primero del servidor") llegan con las fichas: las nuevas ya las
  traen; las de antes, cuando se vuelven a pedir (series vistas en el último mes, cada 3 días; películas, cada 30).
- 🎰 Roles de Gordos: elegirlos en 🏆 Trofeos. El bot necesita "Gestionar roles" y estar por encima de esos roles en la
  lista (como con los de nivel).
- Antes de desplegar (o justo después), `docker exec -it duende-bot npm run plex:check` comprueba contra el Tautulli de
  verdad lo que se ha supuesto de sus datos (idiomas, anime, temporadas, fechas de llegada, horas), sin tocar la BD.

### Voz con DAVE y Node 22 (2026-10-02)

- Discord exige DAVE (cifrado de extremo a extremo) en los canales de voz desde marzo de 2026. El bot usa ahora
  `@discordjs/voice` 0.19.2, que lo trae, y la imagen pasa a **`node:22-bookworm-slim`**. Hay que **reconstruir la
  imagen** (`docker build`); no basta con reiniciar el contenedor.
- Para comprobarlo: en un canal de voz, `/voz` y ✍️ Decir «hola». Si sigue fallando, con el nivel de log en `debug` (🩺 Sistema) sale
  el paso a paso de la conexión (`[Duende:Voz]`).

### Voz con Gemini 3.8 TTS (2026-10-02)

- Si en las variables del stack está `GEMINI_TTS_MODEL=gemini-2.5-flash-preview-tts`, **quitarla** (o poner
  `gemini-3.8-flash-tts`): ese modelo responde sin audio. Aunque se deje, el bot prueba también el nuevo.
- Para comprobarlo sin entrar a un canal de voz: `/paneladmin` → 🩺 Sistema → 🔊 Probar voz (adjunta el audio).

### Anuncio de logros (migración 014, 2026-10-02)

- **014** pone `874776941000020018` (el canal de las subidas de nivel) como canal de logros en el servidor que lo usa
  para los niveles (en el log, `...: los logros se anuncian en 874776941000020018`). Si sale el aviso de que ningún
  servidor lo usa, ponerlo a mano en `/paneladmin` → ⚙️ Config Global → 🏅 Logros.
- Desde esta versión se anuncian también los logros del casino y la cripto (antes se completaban sin aviso).

Al arrancar, el contenedor registra los slash commands (los nuevos o eliminados aparecen solos),
arranca el servidor de voz (Vosk) y después el bot. Si el bot se reinició con partidas de casino
a medias, devuelve lo apostado.

## Qué hace el contenedor

- `deploy/docker-entrypoint.sh`, bajo `tini`: registra comandos → Vosk en segundo plano → bot.
- `docker stop` y las actualizaciones lo paran limpio (vacía logs, cierra la BD). Si el bot se cae por
  un error no controlado, sale con código 1 y Docker (`restart: unless-stopped`) lo vuelve a levantar.
- Voz: `STT_ENABLED=0` en `.env` para no arrancar Vosk.
- Liquidación de apuestas automática cada hora (minuto 15); `ODDS_API_KEY` es obligatoria.
- Copia de la BD cada día a las 04:30 en `data/backups/banco-AAAA-MM-DD.db` (se guardan 7, `BACKUP_KEEP`).
  Está en el mismo disco. Es una decisión registrada (ver [DEUDA_TECNICA](planificacion/DEUDA_TECNICA.md), «Decisiones tomadas»): para tener copias fuera del servidor hay que copiar la carpeta a mano.
  Para restaurar: parar el stack, sustituir `data/banco.db` por la copia y borrar `banco.db-wal` / `banco.db-shm`.
- Los audios de `/sonidos` se copian a la vez en `data/backups/sonidos-AAAA-MM-DD/`, con la misma retención. Para
  restaurarlos: parar el stack y copiar el contenido de la carpeta de ese día en `data/sonidos/`. Conviene usar la BD y
  los audios de la misma fecha.

## Logs

- `logs/app-log.txt` (todo), `warn-log.txt` y `error-log.txt`, con rotación (5 MB × 5 ficheros por defecto).
- `LOG_LEVEL` (por defecto `info`; `debug` para detalle paso a paso) y `LOG_CONSOLE_LEVEL` (por defecto
  `warn`: lo que sale en `docker logs`). El nivel también se cambia en caliente en `/paneladmin` → 🩺 Sistema (vuelve al de `.env` al reiniciar).
- Las claves de API y el token se ocultan automáticamente.

### Sonido de entrada (migración 102, 2026-12-13)

La tabla `sonido_entrada` se crea sola. No hay comandos ni variables nuevas.

### Propuestas de sonidos (migración 103, 2026-12-13)

La tabla `sonido_propuestas` se crea sola; los ficheros pendientes van en `data/sonidos/<servidor>/propuestas/`.

### Orden del panel de sonidos por uso (migración 104, 2026-12-14)

Añade `sonidos.orden` y la tabla `sonido_orden`. No hay variables nuevas.

### Panel de sonidos por canal (migración 105, 2026-12-14)

La tabla `sonido_paneles` se crea sola. No hay variables nuevas.

### yt-dlp en la imagen (2026-12-14)

«📺 YouTube» del panel de sonidos usa `yt-dlp`, que la imagen instala en `/opt/ytdlp` (`YTDLP_PATH` si está en otro sitio).
Hay que **reconstruir la imagen**. YouTube cambia a menudo: si las descargas fallan, subir la versión en el `Dockerfile`.

### Favoritos de sonidos de fuera (migración 106, 2026-12-14)

La tabla `sonido_favoritos_fuera` se crea sola. No hay variables nuevas.

### Usos de sonidos por persona (migración 107, 2026-12-14)

La tabla `sonido_usos` se crea sola y cuenta desde el despliegue. No hay variables nuevas.

### Favoritos de sonidos del servidor (migración 108, 2026-12-14)

La tabla `sonido_favoritos` se crea sola. No hay variables nuevas.

### Panel de sonidos nuevo: registro (migración 109, 2026-12-15)

La tabla `panel_sonidos` y su índice se crean solos. No se toca `sonido_paneles` ni hay variables nuevas. El volumen
general de `/sonidos` pasa a guardarse en `guild_settings` sin migración (se conserva al reiniciar).

### Horas en voz del mes (migración 110, 2026-12-16)

La tabla `xp_voz_diaria` y su índice se crean solos. Las horas de voz por día empiezan a contarse en el despliegue: el
pasado no se puede recuperar, y `/perfil` indica «desde el DD/MM» mientras el mes esté a medias. No hay variables nuevas.

### Resumen mensual de actividad (migración 111, 2026-12-16)

Añade `xp_diaria.mensajes` (los días anteriores quedan a 0) y la tabla `resumen_mensual_enviados`. Los mensajes por día y
el resumen por DM empiezan a contarse en este despliegue; el primer mes puede salir incompleto porque antes no se
guardaban los mensajes ni se conservaba la XP diaria más de dos semanas. `xp_diaria` pasa a guardar dos meses. No hay
variables nuevas.

### Vitrina de logros del perfil (migración 112, 2026-12-16)

La tabla `perfil_vitrina` se crea sola y empieza vacía; cada persona elige hasta 3 logros en su /perfil. No hay variables
nuevas.

### Sonido de salida (migración 113, 2026-12-24)

La tabla `sonido_salida` se crea sola. No hay comandos ni variables nuevas.

### Devoluciones al dinero negro (migración 114, 2026-12-25)

Añade la columna `negro` (por defecto 0) a las tablas de lo que se puede devolver: apuestas, combinadas, sistemas,
quinielas, exchange, bingo y partidas de casino en curso. Lo que esté en juego al desplegar se devuelve al efectivo, como
antes. No hay variables nuevas.

### Panel /voz (migración 115, 2026-12-26)

La tabla `panel_voz` y su índice se crean solos; guarda un panel por canal y sustituye al anterior al publicar otro. Se
quita `/tts` y se registra `/voz` en Discord (como siempre al cambiar comandos). No hay variables nuevas.

### Voz favorita por persona (migración 116, 2026-12-27)

La tabla `voz_favorita` se crea sola; guarda una voz de Edge por persona y servidor, elegida en `/voz` → ⚙️ Mi voz. No
hay comandos ni variables nuevas.

### Frases guardadas de /voz (migración 117, 2026-12-27)

La tabla `voz_frases` con su índice se crea sola; guarda hasta 10 frases con nombre por persona y servidor, elegidas en
`/voz` → ⭐ Frases. **💾 Guardar como sonido** no añade tablas: usa las de sonidos y propuestas que ya existen. No hay
comandos ni variables nuevas.

### Diccionario de pronunciación (migración 118, 2026-12-27)

La tabla `voz_diccionario` con sus índices se crea sola; guarda los pares «se escribe → se pronuncia» por servidor,
editados en `/paneladmin` → Config Global → 🤖 Duende → 🗣️ Pronunciación. No hay comandos ni variables nuevas.

### Menú contextual «Ver perfil» (sin migración, 2026-12-27)

El menú contextual «Ver perfil» (#990) se registra como un comando más: hay que **volver a registrar los comandos** en
Discord (`npm run commands` o el arranque del contenedor). No hay tablas ni variables nuevas.

### Tope de memoria de 1 GB con 1 MB de swap (2026-12-24, corregido 2027-01-01)

El servicio del bot en `deploy/portainer-stack.yml` lleva `mem_limit: 1g` y `memswap_limit: 1025m` (lo mismo en
`deploy/docker-compose.local.yml`). No es `memswap_limit: 1g` (swap a 0) porque, comprobado el 2027-01-01:
con `1g` en producción el cgroup tenía `memory.swap.max = max` (y el contenedor usaba swap); en un contenedor recién
creado con `1g` el cgroup daba `0`, pero systemd guardaba `MemorySwapMax=infinity`, probablemente porque lo
reescribía. Con `1025m` el cgroup y systemd guardan `1048576` (1 MB de swap). Se aplica al **redesplegar desde
Portainer** (Pull and redeploy o Update the stack); si el contenedor pasa de 1 GB, Docker lo reinicia. No hay
migración ni variables nuevas.

Tras redesplegar, comprobarlo en el servidor:

    docker inspect duende-bot --format '{{.HostConfig.Memory}} {{.HostConfig.MemorySwap}}'
    cat /sys/fs/cgroup/system.slice/docker-$(docker inspect -f '{{.Id}}' duende-bot).scope/memory.swap.max

Tiene que dar `1073741824` de memoria y `1074790400` de swap en `docker inspect`, y `1048576` en
`memory.swap.max` (no `max`).

### `/juegos` pasa a `/casino` (migración 119, 2026-12-27)

La migración `119_casino_acl` pasa a `casino` las reglas de canal, rol y apagado de `command_acl` que hubiera sobre
`juegos` (si un servidor ya tenía regla de `casino`, se juntan de forma restrictiva: apagado si cualquiera lo estaba y
solo los canales y roles que permitían ambas; si no queda ninguno, queda apagado) y suma en `casino` el uso anterior de
`juegos` en `comandos_uso`. `/juegos` desaparece y hay que **volver a registrar los comandos** en Discord
(`npm run commands` o al arrancar el contenedor). Los botones de mensajes antiguos (`juegos_*` y `casino_*`) siguen
funcionando. No hay variables nuevas.

## Probar la imagen en local

    docker compose -f deploy/docker-compose.local.yml up --build

Usa `.env`, `data/` y `logs/` del propio repo.

## Variables antiguas que se pueden quitar del `.env`

- `OPENAI_API_KEY` — ya no se usa (la voz va con Vosk local).
- `XP_SLOWED_USER_ID` / `XP_SLOWED_USER_COST_MULTIPLIER` — solo se leían una vez para sembrar el
  multiplicador de XP de un usuario; ahora se gestiona en Panel admin → Niveles → Usuarios.
