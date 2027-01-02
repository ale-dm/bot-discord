## 2027-01-02 (🧹 Panel admin: remate de la épica en Components V2, #1369)

- **Últimas pantallas V1 del panel, en Components V2 nativo**: la **🏆 Clasificación semanal** (`clasificacionVista.js`)
  sale con su cabecera dibujada, los mismos campos (canal, premios general y por categoría, última semana y quién ganaría
  ahora) y sus botones, con prompt V2 de canal y resultado de canal guardado en V2; la **vista previa del 📊 resumen
  semanal** (`sistemaVistas.js`) usa los mismos datos que el DM (`datosResumen` en `resumenSemanal.js`, sin cambiar el
  embed del DM) y lleva **◀ Alertas**; el **borrador del sorteo** y su descarte («❌ Sorteo descartado» con vuelta) y los
  **prompts de canal, rol y persona** de Niveles (canal de anuncios, ignorados y recompensas), Apodos, Plex (vincular,
  novedades, canal y anime, este en `plex/anime.js` para no pasar de 400 líneas) y Apuestas (canal de resultados) salen
  en V2 efímero con su selector y vuelta a su pantalla. Se quitaron los `update`/`editReply` con `content`/embeds y ya
  no queda ningún `EmbedBuilder` ni `embeds` en `src/adminPanel/` ni en `paneladmin.js`; `interaccionV2` se conserva
  documentado como red de seguridad (mensajes abiertos antes del cambio y normales) y los avisos/errores de solo texto y
  los adjuntos CSV/audio siguen igual. Se conservan todos los `customId`, permisos, reglas, auditoría y cobros.
- **Cabeceras dibujadas sin recortes**: las cabeceras del panel reducen un poco el tamaño del título y del subtítulo antes
  que recortarlos con «…» (`src/paneles/tiendaDibujo/cabecera.js` admite los ajustes y `src/adminPanel/dibujo/cabecera.js`
  los usa), así que todas las secciones se leen enteras, incluida la de Sonidos («Subir, probar, editar y ajustar los
  sonidos del servidor»); los textos de verdad muy largos se siguen recortando y si falla el dibujo sale el respaldo en
  texto.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1369.test.js` (barrido de `src/adminPanel` y
  `paneladmin.js` sin `EmbedBuilder`/`embeds` ni ediciones con `content`, el adaptador convierte bien un embed y una fila
  antiguos, clasificación semanal, resumen semanal, borrador y descarte de sorteo, prompts en V2, límites de 40
  componentes y 4.000 caracteres y cabeceras sin «…») y actualizados `adminNivelesConfigPanel`, `adminRecompensasPanel`,
  `apodosPanelCobertura` y `plexTrofeos` a V2. Ampliado `scripts/muestra-paneladmin.js` (con `--solo-1369` y la
  ejecución completa llamando también a `guardarPanel1369`) con las muestras en `/var/tmp/dev/opencode/muestras-1369/`
  (`1369-00-cabecera-*` de todas las secciones y de Sonidos, `1369-01-semanal-home` a `1369-15-prompt-canal-apuestas`,
  PNG y HTML). Actualizados `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md` (T-206 y T-207),
  `docs/SIGUIENTES_PASOS.md`, README y la skill `admin-panel` (su mapa y la nota del adaptador). Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (482 suites, 5904 tests).

## 2027-01-02 (🛡️ Panel admin: pase de batalla por filas, #1368)

- **🛡️ Pase de batalla en Components V2 por filas** en `src/adminPanel/paseVistas.js` y `pase.js`: la **portada** lleva
  su cabecera dibujada y una fila por cosa con su botón —estado (🟢 activo o 🔴 desactivado con **⏸️ Desactivar** /
  **▶️ Activar**), **📊 Topes diarios** en una línea por categoría con **📊 Cambiar un tope**, **📈 XP por nivel** con
  **📈 XP por nivel**, **📢 Anuncios de nivel** con su selector de canal (quitar la selección deja de anunciar) y
  **🎒 Objetos por nivel** con **🎒 Objetos**— y abajo solo **🔄 Refrescar** y **◀ Panel principal**. **📊 Cambiar un
  tope** abre un prompt V2 con el desplegable de categorías y vuelta a Pase; los formularios de tope, curva y objetos
  dejan su resultado o error en V2 con título corto, el motivo en el detalle y vuelta **◀ Pase** (validan los mismos
  rangos, incluido tope 0, nivel inexistente o categoría desconocida). Se conservan todos los `customId` (también los
  de mensajes anteriores), los permisos de admin, las reglas, la auditoría y el catálogo de objetos; todo cabe en 40
  componentes y 4.000 caracteres.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1368.test.js` (portada por filas, pase desactivado y
  doble pulsación, tope 0 y tope inválido, prompt de categoría y categoría desconocida, curva válida e inválida,
  objetos con nivel inexistente o borrado y vaciado, canal elegido y quitado, ids anteriores y mensaje en embed y sin
  permiso) y actualizado `tests/paseFase5.test.js` a V2. Ampliado `scripts/muestra-paneladmin.js` (con `--solo-1368` y
  la ejecución completa llamando también a `guardarPanel1368`) con las muestras en
  `/var/tmp/dev/opencode/muestras-1368/` (`1368-01-home` a `1368-13-home-vacio`, PNG y HTML). Actualizados
  `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/planificacion/TAREAS.md` (T-205) y el mapa del panel. Sin
  migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (481 suites, 5890 tests).

## 2027-01-02 (🔊 Panel admin: sonidos y propuestas por filas, #1367)

- **🔊 Sonidos y 📥 Propuestas en Components V2 por filas** en `src/adminPanel/sonidosVistas.js`,
  `sonidosPropuestasVista.js`, `sonidos.js`, `sonidosAjustes.js` y `sonidosPropuestas.js`: la **portada** lleva una
  fila por cosa con su botón (➕ Subir sonido, ▶ Probar, ✏️ Editar, 🗑️ Borrar, 🔔 Eventos, 📊 Más usados,
  📥 Propuestas y ⚙️ Ajustes) y el total, formatos, horario y modo caos; **elegir sonido** para probar, editar,
  borrar o para un evento va en filas paginadas de 6 en 6 con su botón (también con más de 25 sonidos); **editar** enseña
  renombrar, cambiar archivo, volumen, categoría y roles en filas con sus formularios; **⚙️ Ajustes** reúne horario de
  silencio, sonidos de fuera, XP y modo caos; **🔔 Eventos** tiene una fila por evento para elegir su sonido y otra para
  quitarlo, además del intervalo; **📊 Más usados** sale en V2; y **📥 Propuestas** va en filas paginadas de 6 en 6 con
  **Revisar ▸** y detalle con **👂 Escuchar**, **✅ Aprobar** y **❌ Rechazar** (el DM al autor no cambia). **Probar**
  sigue sin editar el mensaje (con `deferUpdate` y followUp efímero V2), los errores llevan título corto y el motivo
  debajo, y las menciones no avisan a nadie (`allowedMentions: { parse: [] }`). Se conservan todos los `customId`
  (también los desplegables y mensajes anteriores), los permisos de admin, las reglas, la auditoría y el borrado en dos
  pasos; todo cabe en 40 componentes y 4.000 caracteres.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1367.test.js` (0 sonidos, más de 25 paginados, elegir y
  editar, sonido borrado mientras se edita, borrar en dos pasos y repetido, probar sin canal y con mención segura,
  eventos, ranking, ajustes, propuestas ya resueltas, fichero de propuesta borrado, 25 propuestas paginadas, mensajes
  anteriores, doble pulsación y sin permiso) y actualizados `tests/adminSonidos.test.js`, `tests/sonidosPaneles.test.js`,
  `tests/sonidoCaos.test.js`, `tests/sonidoPropuestas.test.js`, `tests/menuPaginado.test.js` y
  `tests/adminPanelListasV2.test.js` a V2. Ampliado `scripts/muestra-paneladmin.js` (con `--solo-1367` y la ejecución
  completa llamando también a `guardarPanel1367`) con las muestras en
  `/var/tmp/dev/opencode/muestras-1367/` (`1367-01-home-sin-sonidos` a `1367-22-probar-sin-voz`, PNG y HTML).
  Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/planificacion/TAREAS.md` (T-204) y el mapa
  del panel. Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (480 suites, 5878
  tests).

## 2027-01-02 (🩺 Panel admin: copias, tareas y mensajes programados, #1366)

- **💾 Copias, 🕒 Tareas y ✉️ Mensajes programados en Components V2** en `src/adminPanel/sistemaExtrasVistas.js` y
  `sistemaExtras.js` (las vistas se separan para no pasar de 400 líneas): **💾 Copias** muestra su cabecera dibujada, el
  estado de la copia de hoy (⚠️ o ✅), la explicación de las últimas 7 y la automática de las 04:30, una fila por copia
  con nombre y tamaño y la fila **💾 Hacer copia ahora**; si la de hoy existe, abre la confirmación **¿Sustituir la
  copia de hoy?** con **✅ Sustituir la de hoy**, **❌ Cancelar** y **◀ Sistema**, y al confirmar hace la copia con
  `deferUpdate` + `editReply`, audita `backup.manual` y muestra «✅ Copia hecha», «❌ La copia no pasó la comprobación»
  o «❌ No se pudo hacer la copia» con título corto y el motivo debajo. **🕒 Tareas** va en filas paginadas de 6 en 6
  con estado (⚪ sin ejecutar, ⏳ en curso, ✅ o ❌ con el error), última ejecución, cuánto tardó y la próxima, **Lanzar ▸**
  en cada fila con confirmación y sus avisos (no se repetirá / puede mandar DMs), **🔄 Refrescar**, **📄 Exportar** (CSV
  adjunto igual que antes) y **◀ Sistema**; lanzar mantiene `deferUpdate` + `editReply`, la auditoría `tarea.manual` y
  muestra «✅ Tarea lanzada», «⏳ Esa tarea ya está en marcha» o «❌ La tarea falló» con el error debajo (y «❌ Esa tarea
  ya no existe»). **✉️ Mensajes** va en filas paginadas de 6 en 6 con número, destino, hora y caracteres, sin el texto,
  y **🗑️ Cancelar** en cada fila: abre la confirmación «¿Cancelar el mensaje #N?» con destinatario, hora y caracteres
  (nunca el texto), **🗑️ Sí, cancelar** y **↩️ No, volver** (también desde el desplegable anterior
  `paneladmin_sis_msgs_cancelar`); cancelar solo borra y audita `mensaje.cancelado` al confirmar, repinta la lista con
  el aviso y, si al confirmar ya salió o se canceló, avisa con «❌ Ese mensaje ya no está pendiente» sin auditar de más.
  Se conservan
  todos los `customId` (también el desplegable de tareas, el de cancelar mensajes y la paginación), los permisos, las
  reglas, las auditorías y los tiempos, y todo cabe en 40 componentes y 4.000 caracteres (también con 25 tareas o 20
  mensajes de destino largo).
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1366.test.js` (sin copias, copia de hoy existente y
  confirmación de sustituir, copia hecha con `deferUpdate`, no íntegra y error, tareas con sus estados, confirmación,
  en curso, fallida, inexistente, 25 tareas paginadas y desplegable de antes, 0 mensajes, filas sin el texto, cancelar
  con confirmación y confirmar dos veces, mensaje ya enviado o que sale antes de confirmar, desplegable de antes,
  mensajes viejos, sin permiso y doble pulsación) y
  actualizados `tests/adminFase12.test.js` y `tests/adminPanelListasV2.test.js` a V2. Ampliado
  `scripts/muestra-paneladmin.js` (con `--solo-1366` y la ejecución completa llamando también a `guardarPanel1366`) con
  las muestras en `/var/tmp/dev/opencode/muestras-1366-1798901113/` (`1366-01-copias-sin-copias` a
  `1366-18-mensajes-20-ultima`, incluida `1366-15-mensajes-confirmar`, PNG y HTML). Actualizados
  `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`,
  `docs/planificacion/TAREAS.md` (T-203) y el mapa del panel. Sin migraciones. `nice -n 19 ionice -c 3 npm run check --
  --maxWorkers=2` en verde (479 suites, 5.860 tests).

## 2027-01-02 (🩺 Panel admin: diagnóstico, TTCL, latencias y alertas, #1365)

- **🩺 Sistema en Components V2** en `src/adminPanel/sistemaVistas.js`, `sistema.js` y `sistemaAlertas.js`: el
  **diagnóstico** lleva su cabecera dibujada y va por secciones (**🖥️ Servidor**, **🌐 Externos** y **⚙️ Ajustes**)
  con su color e icono por estado (✅, ⚠️ o ❌): los datos cortos van en una línea (`**Uptime** 0h 0m 0s`) y el último
  error y los valores largos debajo de su nombre; el **selector de nivel de log** va en su fila y los botones se
  agrupan con su encabezado (**📈 Datos**: TTCL, Latencias y Alertas · **🧪 Pruebas**: Probar IA y Probar voz ·
  **🗄️ Programado**: Copias, Tareas y Mensajes). Se pagina si los ajustes o el último error son muy largos, y la base
  de datos caída se ve en rojo con su detalle. **💎 TTCL** y **⏱️ Latencias** salen en bloques legibles con vuelta a
  Sistema (la tabla de latencias en bloque de código). **🔔 Alertas** va en V2 con una fila por acción con título, frase
  corta y botón (**⚙️ Configuración**, **📨 Prueba**, **📊 Resumen semanal**), una fila por categoría con su botón para
  activarla o silenciarla, estado, destinatarios, canal de respaldo, últimas enviadas y la vista previa del resumen
  semanal (también con la semana vacía). **🤖 Probar IA** (OpenCode o Gemini), **📨 Probar** alertas y sus errores salen
  en V2 con título corto, el motivo debajo y vuelta a Sistema. Se conservan todos los `customId`, los permisos, las
  reglas, el cambio de nivel de log con su auditoría, los formularios y las pruebas. Todo cabe en 40 componentes y
  4.000 caracteres contando etiquetas (también el diagnóstico paginado con aviso y las cuatro categorías de alerta).
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1365.test.js` (diagnóstico por secciones y datos en una
  línea, grupos con encabezado, BD caída, último error muy largo, paginación con aviso dentro de límites, nivel de
  log, doble pulsación, sin permiso, Discord que no deja editar, TTCL, latencias en bloque de código, alertas con sus
  cuatro categorías, categorías alternadas, probar alerta, resumen vacío y Gemini/OpenCode caídos) y actualizados
  `tests/adminFase12.test.js`, `tests/adminPanelListasV2.test.js`, `tests/alertas.test.js`,
  `tests/geminiModelo.test.js` y `tests/latencias.test.js` a V2. Ampliado `scripts/muestra-paneladmin.js` (con
  `--solo-1365` y la ejecución completa llamando también a `guardarPanel1365`) con las muestras en
  `/var/tmp/dev/opencode/muestras-1365-final-v2/` (`1365-01-diagnostico` a `1365-13-probar-opencode-caido`, PNG y
  HTML). Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/planificacion/TAREAS.md` (T-202) y
  el mapa del panel. Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (478 suites,
  5.844 tests).

## 2027-01-02 (🍿 Panel admin: Seerr por filas, #1364)

- **🍿 Seerr por filas en Components V2** en `src/adminPanel/seerrVistas.js` (la lógica, los formularios, los ids de
  siempre y la auditoría siguen en `seerr.js`): la **portada** lleva su cabecera dibujada **SEERR** y una fila por
  ajuste con su estado y su botón: 🔌 **Conexión** (servidor, si está configurado o falta la URL/clave, y **Test
  conexión**), 🔢 **Límite diario** (valor en `/día` o **0 (sin límite)** y **Límite diario**), 🔔 **Avisos al llegar**
  (sí por mencionar en el canal de novedades, por DM o no, y **Avisar** / **No avisar**) y 📺 **Canales permitidos**
  (la lista o **todos (sin restricción)**, resumida si son muchísimos, y **Abrir ▸**); debajo la explicación de la
  atribución y, en la última fila, solo **🔄 Refrescar** y **◀ Panel principal**. **📺 Canales de Seerr** enseña el
  estado (lista paginada si es enorme) y una fila por acción (**📺 Permitir canal**, **➖ Quitar canal** y
  **🧹 Sin restricción**, deshabilitadas las que no aplican); **📺 Permitir canal** abre un prompt V2 con su selector de
  canal y **◀ Canales**. El test de conexión, permitir canal, quitar canal, sin restricción, límite guardado o
  inválido y los avisos salen en V2 con **título corto**, el motivo o resultado en el detalle y vuelta a su pantalla
  (el error de la excepción nunca va en el título); se conservan los modales, los `customId` de siempre (también
  `paneladmin_seerr_home_p_N`), los permisos, las reglas y la auditoría. Todo cabe en 40 componentes y 4.000
  caracteres contando etiquetas.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1364.test.js` (portada por filas, sin configurar, límite
  0 y valores inválidos, canales sin/con canales, prompt y selector, test correcto/fallido/sin respuesta, avisos doble
  pulsación, modales intactos, ids anteriores, permisos, 100 canales paginados y límites V2) y actualizado
  `tests/seerrPanelCobertura.test.js` a V2. Ampliado `scripts/muestra-paneladmin.js` (con `--solo-1364` y la ejecución
  completa llamando también a `guardarPanel1364`) con las muestras en
  `/var/tmp/dev/opencode/muestras-1364-1798897269/` (`1364-01-seerr-home` a `1364-18-seerr-home-muchos-canales`, PNG y
  HTML). Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (fase 7 cerrada, siguiente la fase 8
  #1365-#1369), `docs/planificacion/TAREAS.md` (T-201) y el mapa del panel. Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (477 suites, 5.826 tests).

## 2027-01-02 (🎬 Panel admin: Plex por secciones, #1363)

- **🎬 Plex por secciones en Components V2** en `src/adminPanel/plex/` (la lógica, las reglas, los permisos y la
  auditoría siguen en `plex.js` y sus manejadores): la **portada** (nueva `vistaHome.js`) lleva su cabecera dibujada
  **PLEX Y TAUTULLI** y una fila por cosa con su estado y un solo botón: 🔌 **Conexión** (URL y **Test conexión**),
  🔗 **Vínculos** (cuántos, **Abrir ▸**), 📢 **Canales** (novedades, ranking y dónde preguntar, **Abrir ▸**),
  📼 **Historial** (reproducciones y última sincronización, **Sincronizar**), 🏆 **Trofeos** (**Abrir ▸**) y
  ⭐ **Reseñas** (**Abrir ▸**); abajo solo **🔄 Refrescar** y **◀ Panel principal**. A una subpantalla como mucho:
  **🔗 Vínculos** enseña la lista paginada de 5 en 5 en líneas de texto normales (con 100 vínculos se pagina todo sin
  recortes) y ➕ **Vincular**, 🗑️ **Quitar** y 🔄 **Resincronizar IDs**; **📢 Canales** enseña los tres bloques
  (**Novedades**, **Ranking semanal** y **Dónde se puede preguntar**) con sus botones justo debajo. Las acciones
  vuelven a la subpantalla desde la que se pulsaron (Vínculos o Canales) y se conservan todos los `customId`
  anteriores (los mensajes ya abiertos siguen funcionando). **🏆 Trofeos** (`vistaTrofeos.js`) enseña fichas,
  biblioteca repasada, idiomas, anime, importación, roles de Gordos y creados por tipo y dificultad, con los trofeos
  de admin en líneas de texto normales paginadas de 5 en 5 y las acciones agrupadas en bloques con su texto justo
  encima (**Trofeos de admin**: Crear y Borrar · **Datos e importación**: Sincronizar, % de importación y Bibliotecas
  de anime · **Consultas**: Roles de Gordos e Idiomas), sin amontonarlas abajo; **🗑️ Borrar trofeo** ofrece 25
  opciones por página y devuelve el resultado con vuelta. **🎰 Roles de Gordos**, **📣 Ranking semanal** (vuelve a
  Canales), **🎌 Bibliotecas de anime**, **🔍 Idiomas** y **⭐ Reseñas** (`resenasVista.js`, con selector paginado de
  25 en 25 y confirmación con el texto entero) salen en V2 con sus resultados y botón de vuelta. Los **errores de
  Plex** (Tautulli caído, etc.) llevan título corto («❌ No se pudo conectar con Tautulli») y el mensaje de la
  excepción en el detalle. Todo cabe en 40 componentes y 4.000 caracteres contando etiquetas.
- **Tests, muestras y documentación**: actualizado `tests/adminPanel1363.test.js` (portada por filas, subpantallas de
  Vínculos y Canales, vuelta a la subpantalla de origen, 100 vínculos paginados y página fuera de rango, Tautulli
  caído con título y detalle, modales y prompts, 25 trofeos y borrado repetido, bloques de Trofeos, gordos, ranking,
  anime e idiomas, reseñas con 27 del mismo título paginadas, doble pulsación, permisos y límites V2) y los tests de
  Plex y listas V2 afectados. Ampliado `scripts/muestra-paneladmin.js` (con `--solo-1363` y la ejecución completa
  llamando también a `guardarPanel1362`): corrige `ultima_sync` y `biblioteca_revisada` de la muestra a milisegundos
  (salía 21/1/1970) y saca las dos subpantallas nuevas en
  `/var/tmp/dev/opencode/muestras-1363-1798896410/` (`1363-01-plex-home` a `1363-19-test-tautulli-caido`, PNG y
  HTML). Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/planificacion/TAREAS.md` (T-200)
  y el mapa del panel. Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (476 suites, 5.806 tests).

## 2027-01-02 (⚽ Panel admin: apuestas por secciones, #1362)

- **⚽ Apuestas por secciones en Components V2** en `src/adminPanel/apuestas/vistas.js` (la lógica, los formularios,
  los ids de siempre y la auditoría siguen en `apuestas.js` y `apuestas/botones.js`): la
  portada lleva su cabecera dibujada, el resumen por apartados (**⏳ Apuestas pendientes** por deporte, **🧾 Quinielas
  abiertas** con jugadores y bote y **↩️ Caducados (7 días)**) y una fila por acción con su botón (**💸 Liquidar
  ahora**, **🚦 Límites por jugador**, **🏆 Premios de la liga**, **🧾 Crear quiniela** y **📢 Avisos**), más
  **🔄 Refrescar** y **◀ Panel principal**. **🧾 Crear quiniela** enseña los 7 deportes en filas paginadas de 6 en 6
  con su estado y su botón; **📢 Avisos** enseña en filas canal de resultados, no publicar (deshabilitado sin canal),
  recordatorio y partido destacado. **💸 Liquidar ahora** conserva las mismas llamadas, orden y auditoría y pinta el
  resultado en V2 con vuelta a **◀ Apuestas**, con el mismo resumen de siempre (de `resumenLiquidacion` en
  `src/discord/mensajes/apuestas.js`, sin detalle de partidos ni paginación); la liquidación en curso, el error y el
  resultado de crear la quiniela también salen en V2. Los prompts y modales quedan intactos y
  todos los `customId` anteriores siguen funcionando, también desde mensajes ya abiertos; sin permiso de admin no se
  abre ni se ejecuta nada. Las pantallas caben en 40 componentes y 4.000 caracteres contando etiquetas.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1362.test.js` (resumen vacío y con los 7 deportes,
  crear quiniela paginada y con auditoría, avisos, modales con su aviso y validación, liquidación con llamadas y orden
  exactos, resultado con pagos, sin nada pendiente, en curso y error, API de fuera sin responder, doble pulsación,
  mensajes anteriores y permisos). Ampliado `scripts/muestra-paneladmin.js` (con `--solo-1362`) y muestras en
  `/var/tmp/dev/opencode/muestras-1362-1798894248/` (`1362-01-apuestas-home` a `1362-08-liquidar-error`, PNG y HTML).
  Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/planificacion/TAREAS.md` (T-199, más las
  filas que faltaban de T-196 y T-197) y el mapa del panel. Sin migraciones. `nice -n 19 ionice -c 3 npm run check --
  --maxWorkers=2` en verde (475 suites, 5784 tests).

## 2027-01-02 (🏷️💱🎟️ Panel admin: ofertas, precios y códigos por filas, #1361)

- **🏷️ Ofertas, 💱 precios y recompra y 🎟️ códigos por filas** en `src/adminPanel/catalogoExtrasVistas.js` (la lógica
  sigue en `catalogoExtras.js`): la pantalla de **ofertas temporales** enseña los objetos a la venta en filas paginadas
  de 6 en 6 con su estado (oferta activa con precio rebajado, programada, caducada o sin oferta) y **🏷️ Oferta** en
  cada una; desde la **ficha**, **🏷️ Oferta temporal** abre el mismo formulario con el ID del objeto puesto y al
  guardar vuelve a la ficha con el aviso (también con descuento 0 para quitarla y con fechas vacías o en hora de
  Madrid); el id global `paneladmin_cat_oferta` de mensajes anteriores sigue abriendo la pantalla de ofertas. La
  pantalla de **precios y recompra** enseña una fila por ajuste (recompra, subida por compra, bajada por hora y tope)
  con su valor y su estado y **✏️ Editar** abre el formulario de siempre con los cuatro campos. Los **códigos
  canjeables** salen en filas paginadas de 6 en 6 con estado (activo, caducado, agotado o desactivado), premio, usos,
  caducidad y **🚫 Desactivar** en cada fila (deshabilitado si ya no vale), más **➕ Crear**, **🚫 Desactivar** y
  vuelta; crear, guardar o desactivar vuelven a su pantalla con el aviso (o al error con botón de vuelta) y conservan
  los mismos `customId`, formularios, validaciones, permisos, auditoría y aviso a seguidores. Las listas largas se
  paginan sin recortes dentro de 40 componentes y 4.000 caracteres contando etiquetas.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1361.test.js` (ofertas activa/programada/caducada/sin
  oferta, vacía y paginada; oferta desde la ficha con fechas vacías/Madrid, descuento 0, errores con vuelta y aviso a
  seguidores; precios con estados, guardado y error de rango; códigos activo/caducado/agotado/desactivado, desactivar
  dos veces sin auditar de más, crear con fecha Madrid y vacía, error, vacío y lista larga paginada; ids de mensajes
  anteriores, permisos, doble pulsación y límites V2). Ampliado `scripts/muestra-paneladmin.js` (con `--solo-1361`) y
  muestras en `/var/tmp/dev/opencode/muestras-1361/` (`1361-01-ofertas-filas-p1` a `1361-15-codigos-largos-ultima`,
  PNG y HTML). Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/planificacion/TAREAS.md`
  (T-198) y el mapa del panel. Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (474
  suites, 5768 tests).

## 2027-01-02 (🛒 Panel admin: catálogo por filas y ficha dibujada del objeto, #1360)

- **🛒 Catálogo por filas y ficha dibujada** en `src/adminPanel/catalogoVistas.js` (la lógica sigue en `catalogo.js`):
  lista paginada de 4 en 4 con cabecera dibujada `CATÁLOGO DE LA TIENDA` y su resumen (`N objetos · N en oferta · N
  agotados`), una fila por objeto con emoji, nombre, precio, tipo, rareza, stock (0 como «❌ Agotado»), oferta y su
  botón **Abrir ▸**; abajo **➕ Crear objeto**, **🏷️ Ofertas**, **💱 Precios**, **🎟️ Códigos**, paginación y vuelta al
  panel. La **ficha** reutiliza el dibujo de objeto de la tienda (`metaObjetoTienda`, fijo y sin animación) con
  respaldo en texto si falla, y enseña descripción, precio con oferta, stock, efecto, rol, único, estado e imagen;
  botones **✏️ Editar**, **🏷️ A la venta**, **🏷️ Oferta temporal**, **❌ Quitar de la venta**, **🗑️ Eliminar** con
  confirmación y **◀ Catálogo** a la página donde estaba el objeto. Crear, editar, vender, quitar y eliminar vuelven a
  la ficha o a la página (ajustada si desaparece), conservan los mismos `customId` y formularios de siempre, permisos,
  auditoría y el aviso a seguidores; las descripciones y fichas largas se paginan y todo cabe en 40 componentes y
  4.000 caracteres.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1360.test.js` (catálogo vacío, lista con precio/stock
  0/oferta y paginación, ficha dibujada y fallo del dibujo, textos largos paginados, crear/editar/vender/quitar/
  eliminar con aviso a seguidores y auditoría, eliminar bloqueado, objeto inexistente, página que desaparece,
  doble pulsación, ids de siempre y mensajes viejos, permisos y límites V2). Ampliado `scripts/muestra-paneladmin.js`
  (con `--solo-1360`) y muestras en `/var/tmp/dev/opencode/muestras-1360-1798891557/` (`1360-01-catalogo-lista` a
  `1360-12-catalogo-vacio`, PNG y HTML). Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`,
  `docs/planificacion/TAREAS.md` (T-197) y el mapa del panel. Sin migraciones. `nice -n 19 ionice -c 3 npm run check
  -- --maxWorkers=2` en verde (473 suites, 5748 tests).

## 2027-01-02 (📊 Panel admin: Estadísticas del servidor con el diseño nuevo, #1359)

- **📊 Estadísticas por filas** en `src/adminPanel/estadisticasVista.js` (sacado de `estadisticas.js`): cabecera
  dibujada de Estadísticas, gráfica grande debajo del título, resumen por secciones (**📈 Resumen** y, en ⌨️ Comandos,
  **Más usados** y **👻 Sin usar**), aviso de métrica sin datos y selectores de métrica y periodo en filas, con vuelta a
  Config Global. Conserva los mismos `customId`, permisos, caché de 5 minutos, `deferUpdate`+`editReply` y auditoría de
  apertura (`consulta.estadisticas`); si falla el dibujo de la gráfica o el de la cabecera se ve igual el resumen en
  texto. `seccionesResumen` en `src/paneles/estadisticas.js` reutiliza el formateo del resumen de siempre.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1359.test.js` (pantalla con cabecera, gráfica y
  secciones, métrica sin datos, 90 días con comandos y textos largos dentro de 40/4000, fallo de gráfica y de cabecera,
  doble pulsación sin redibujar, auditoría solo al abrir, selectores de mensajes anteriores y sin permiso). Ampliado
  `scripts/muestra-paneladmin.js` (con `--solo-1359`) y muestras en `/var/tmp/dev/opencode/muestras-1359-1798887483/`
  (`1359-01-estadisticas-mensajes` a `1359-05-estadisticas-sin-cabecera`, PNG y HTML). Actualizados
  `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/planificacion/TAREAS.md` (T-196) y el mapa del panel.
  Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (472 suites, 5732 tests).

## 2027-01-02 (⚠️⏳📅🗳️ Panel admin: Moderación, Roles temporales, Calendario y Elecciones por filas, #1358)

- **⚠️ Moderación por filas** en `src/adminPanel/moderacionVista.js` (sacado de `moderacion.js`): portada en
  Components V2 con su cabecera dibujada, **🔎 Consultar a alguien**, las personas con strikes vigentes en filas
  paginadas con **Ver ▸** (o el aviso de que nadie tiene strikes), **📏 Umbrales y caducidad** y **🛡️ Staff y canal**
  con su botón de editar. El historial de una persona sale en filas paginadas sin recortes, con el desplegable de
  siempre para retirar un strike, **🧹 Limpiar todos** con confirmación y vuelta, y la misma auditoría y ids.
- **⏳ Roles temporales por filas** en `src/adminPanel/rolesTemporalesVista.js`: los activos paginados en filas con
  **Ver ▸**, detalle con persona, rol, quién lo dio, vencimiento y aviso por DM, y botones **🔁 Renovar** y
  **➖ Quitar ya** con confirmación que vuelve al detalle y a la lista; conserva el desplegable heredado, el alta, las
  renovaciones y los ids y auditoría de siempre.
- **📅 Calendario por filas** en `src/adminPanel/calendarioVista.js`: recordatorios y competiciones en una fila de
  ajustes con **✏️ Editar**, y los eventos propios en filas paginadas con **🗑️ Borrar** y confirmación que vuelve a la
  misma página (ajustada si deja de existir); las fechas no válidas se marcan como «Sin fecha válida» sin romper la
  pantalla y se conserva el desplegable heredado.
- **🗳️ Elecciones por filas** en `src/adminPanel/eleccionesVista.js`: estado actual con **🔄 Refrescar**, ajustes de
  canal/rol/categoría, duraciones, límites y reelección en filas con su botón, y acciones con los mismos ids y estados
  deshabilitados; en mandato se ve al presidente y se ofrece **⚖️ Destituir** en vez de cancelar, y la confirmación de
  cancelar llama a su vuelta «↩️ No, dejarlas» (no «Cancelar»).
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1358.test.js` (las cuatro pantallas en filas con sus ids y
  permisos, sin strikes, historial y eventos paginados sin recortes, elección en mandato, evento sin fecha válida,
  doble pulsación sin auditar de más, página que desaparece tras borrar, desplegables y formularios heredados, peor
  caso de motivos y nombres largos y límites 40/4000). Actualizados los tests que miraban los embeds viejos. Ampliado
  `scripts/muestra-paneladmin.js` (con `--solo-1358`) y muestras en `/var/tmp/dev/opencode/muestras-1358-1798886317/`
  (`1358-01-moderacion-sin-strikes` a `1358-13-elecciones-confirmar-cancelar`, PNG y HTML). Actualizados
  `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/planificacion/TAREAS.md` (T-195) y el mapa del panel.
  Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (471 suites, 5723 tests).

## 2027-01-02 (📣🎫🎭🎁 Panel admin: Sugerencias, Tickets, Autoroles y Sorteos por filas, #1357)

- **📣 Comunidad por filas** en `src/adminPanel/comunidadVista.js` (sacado de `comunidad.js`): la portada sale en
  Components V2 con su cabecera dibujada y una fila para **🎂 Cumpleaños**, **👋 Bienvenida** (con el texto entero),
  **💡 Buzón de sugerencias**, **📋 Sugerencias pendientes** (con el número) y **🎫 Tickets**, cada una con su botón y
  vuelta a Config Global y al panel; sin pendientes avisa y deshabilita revisar.
- **📋 Sugerencias por filas** en `comunidadVista.js`: lista paginada con una fila por sugerencia (autor, 👍/👎 y
  **Ver ▸**) y detalle con el texto entero y **✅ Aceptar** / **❌ Descartar** / **📋 Volver a la lista**; al decidir
  audita, repinta el mensaje público igual que antes (botones deshabilitados), avisa por DM o dice que no llegó y
  vuelve a la misma página. Una sugerencia ya resuelta (panel viejo, selector heredado o repetida) no se cambia ni
  audita de más; si Discord falla al repintar o al mandar el DM, se comporta como hoy.
- **🎫 Tickets por filas** en `src/adminPanel/ticketsVista.js` (sacado de `tickets.js`): configuración, estado para
  publicar, categorías completas y abiertos paginados en filas, con vuelta a Comunidad y Config Global; el panel
  público que se manda al canal y sus permisos no cambian.
- **🎭 Autoroles por filas** en `src/adminPanel/settings/autorolesVista.js` (sacado de `autoroles.js`): una fila por
  rol con **🗑️ Quitar** (confirmación con vuelta a la misma página), paginados; el alta y la baja por formulario de
  siempre también piden confirmación al quitar.
- **🎁 Sorteos por filas** en `src/adminPanel/settings/sorteosVista.js` (sacado de `sorteos.js`): activos paginados
  con **🛑 Cancelar** y confirmación que vuelve a la misma página; el mensaje público del sorteo y su botón de entrar
  no cambian, y cancelar sigue funcionando si el canal o el mensaje se borraron. Todos los `customId` de siempre se
  conservan y `botones.js` enruta las páginas y confirmaciones nuevas.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1357.test.js` (las cuatro pantallas en filas, 0/25
  pendientes, sugerencia ya resuelta, detalle entero y selector heredado, fallo de repintado y DM, tickets sin
  publicar y con abiertos paginados, autoroles con confirmación y misma página, 21 sorteos paginados, canal borrado,
  sorteo ya terminado al confirmar, sin permiso, panel viejo que cae a privado y cabeceras enteras) y actualizados los
  tests que miraban los embeds viejos. Ampliado `scripts/muestra-paneladmin.js` (con `--solo-1357`) y muestras en
  `/var/tmp/dev/opencode/muestras-1357-1798883343/` (`1357-01-comunidad-filas` a `1357-13-sorteos-cancelado`, PNG y
  HTML). Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (cierra la fase 5 de #1370),
  `docs/planificacion/TAREAS.md` (T-194) y el mapa del panel. Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (470 suites, 5709 tests).

## 2027-01-02 (📈🎰🛒🔐🏅 Panel admin: Cripto, Casino, Tienda, ACL y Logros por filas, #1356)

- **📈 Cripto por filas** en `src/adminPanel/settings/criptoVista.js` (sacado de `vistas.js`): la pantalla sale en
  Components V2 con su cabecera dibujada y una fila por apartado con su botón: **⏸️/▶️ Mercado** (en pausa se ve claro
  que nadie puede comprar ni vender), **💸 Comisiones y avisos** (fees, impacto máximo y canal de eventos, o «solo DM»),
  **💱 Límites y cooldowns** de compra y venta y **🪙 TTCL** (reservas fijas del pool). Pausar/reanudar repinta en V2 y
  conserva auditoría, ids y formularios; los textos largos se recortan para caber en 40/4000.
- **🎰 Casino por filas** en `src/adminPanel/settings/casinoVista.js`: filas de **💰 Límites y frecuencia**, **🎲 RTP**
  (con los decimales tal cual se guardan), **🎯 Tope de apuesta por juego** y **⏱️ Cooldown por juego** («general» o
  «global» si no hay ajuste propio), cada una con su **✏️ Editar** y la explicación del RTP; conserva ids, formularios,
  permisos y auditoría.
- **🛒 Tienda por filas** en `src/adminPanel/settings/tiendaVista.js`: fila de ajustes con estado **Activa** o
  **Desactivada** bien visible, cooldown, límite diario y canal de notificaciones, y su **✏️ Editar tienda**.
- **🔐 ACL por filas** en `src/adminPanel/settings/aclVista.js`: una fila por regla (habilitado/desactivado, canales y
  roles, o «todos»), paginada con presupuesto por 8 en 8, más la fila **✏️ Editar una regla** con el mismo formulario e
  id de siempre; sin reglas avisa de que todo está permitido y una página fuera de rango se ajusta a la última.
- **🏅 Logros por filas** en `src/adminPanel/settings/logrosVista.js`: fila de ajustes con estado, multiplicador y canal
  y su **✏️ Editar logros**, y las categorías desactivadas paginadas sin perder ninguna (aunque sean muy largas); sin
  categorías dice «ninguna». `botones.js` enruta las páginas V2 de ACL y Logros; se conservan todos los `customId`,
  modales, valores, permisos, reglas y auditoría.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1356.test.js` (las cinco pantallas por filas, pausa de
  Cripto y doble pulsación, RTP con decimales, Tienda desactivada, ACL con 22 y 100 reglas paginadas, categorías
  desactivadas largas y una larguísima sin pérdidas, sin permiso de admin, cabeceras enteras y fallback sin imagen) y
  actualizados los tests que miraban los embeds viejos de Cripto, Casino y Logros. Ampliado
  `scripts/muestra-paneladmin.js` con las muestras en `/var/tmp/dev/opencode/muestras-1356-1798882058/` (`1356-01-cripto-filas`
  a `1356-11-logros-categorias-largas-ultima`, PNG y HTML). Actualizados `docs/FUNCIONALIDADES.md`,
  `docs/SIGUIENTES_PASOS.md`, `docs/planificacion/TAREAS.md` (T-193) y el mapa del panel. Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (469 suites, 5689 tests).

## 2027-01-02 (🏷️🧠🗣️ Panel admin: Apodos, Perfiles del Duende y Pronunciación por filas, #1355)

- **🏷️ Apodos por filas** en `src/adminPanel/apodos.js` y `apodosVista.js`: la pantalla sale en Components V2 con su
  cabecera dibujada y **una fila por persona** (mención, nombre y apodos) con su **➕ Apodo** que abre el formulario de
  esa persona; si una persona tiene muchísimos apodos la fila se recorta **con aviso** y su botón pasa a **👁️ Ver**, que
  muestra su detalle completo paginado sin perder nada. Paginada de 6 en 6 con ◀ / ▶; **➕ Añadir**, **🗑️ Quitar**,
  **🔄 Refrescar** y **◀ Duende** abajo. Quitar pide **confirmación** con **🗑️ Sí, quitar** / **❌ Cancelar**, vuelve a
  Apodos con el resultado; pulsar confirmar dos veces o un apodo que ya no existe avisa sin auditar de más. Se conservan
  todos los `customId`, permisos, formularios y auditoría.
- **🧠 Perfiles del Duende por filas** en `src/adminPanel/perfilesDuende.js` y `perfilesVista.js`: una fila por perfil
  con **Ver ▸** (abre la ficha y deja la misma fila `consulta.perfil`), paginada de 6 en 6, con **🔎 Elegir en lista**
  (selector con su paginación y alta de cualquier persona), **🔄 Refrescar** y **◀ Duende**. La **ficha por secciones**
  (**Nombre**, **Descripción**, **Apodos**, **Notas**) enseña Discord, username, nº de perfil y lo que recibe el Duende
  con su aviso si se corta; se pagina sin recortar descripciones de 4.000 y 15 notas, indica sin descripción, sin notas o
  sin vincular, y avisa del nombre largo en la lista y en la ficha. **✏️ Editar todo** guarda y vuelve a la ficha con el
  aviso (o responde en privado V2 si no viene de un mensaje); **🧹 Borrar notas** sigue auditado; **🗑️ Borrar perfil**
  pide confirmación con **🗑️ Sí, borrar todo** / **❌ Cancelar** y el resultado tiene **◀ Perfiles**; repetir o abrir uno
  ya borrado avisa con vuelta y sin auditar de más.
- **🗣️ Pronunciación por filas** en `src/adminPanel/settings/duendeDiccionario.js` y `duendeDiccionarioVista.js`: una
  fila por entrada (`escrito → pronunciado`) con **✏️ Cambiar** directo a su formulario, paginada de 5 en 5; **➕ Añadir**,
  **✏️ Cambiar**, **🗑️ Quitar** (con su selector heredado paginado), **🔄 Refrescar**, **◀ Duende** y **⚙️ Config Global**.
  Añadir y editar vuelven a la **página de la entrada** con su aviso; quitar pide **confirmación** con **🗑️ Sí, quitar** /
  **❌ Cancelar** y vuelve a la página de la entrada; una entrada ya borrada desde otro mensaje o confirmar dos veces avisa
  sin auditar de más. Se conservan todos los `customId`, validaciones y auditoría.
- **Cabeceras sin «…»**: acortados los subtítulos de **Niveles → Usuarios** (`Ajustar, resetear y multiplicador de XP`) y
  **Probabilidad por canal** (`Cuánto contesta el Duende en cada canal`) para que se lean enteros en la cabecera dibujada.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1355.test.js` (filas, acciones, paginación y límites 40/4000
  con 25+ entradas y textos largos, apodos recortados con detalle, ficha vacía/llena/sin vincular/borrada, selector y
  alta de otra persona, confirmaciones y doble pulsación, entradas ya borradas, permisos y cabeceras) y actualizados los
  tests que miraban los embeds viejos de Apodos, Perfiles y Pronunciación. Ampliado `scripts/muestra-paneladmin.js` con
  las muestras en `/var/tmp/dev/opencode/muestras-1355-1798881206/` (`1355-01-apodos-filas` a
  `1355-21-cabecera-probabilidad`, PNG y HTML). Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`,
  `docs/planificacion/TAREAS.md` (T-192) y el mapa del panel. Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (468 suites, 5673 tests).

## 2027-01-02 (🤖 Panel admin: Duende IA, tono, voz y probabilidad por filas, #1354)

- **🤖 Duende IA por filas** en `src/adminPanel/settings/duendeVista.js` (sacado de `vistas.js`): la pantalla sale en
  Components V2 con su cabecera dibujada **DUENDE IA** y una fila por apartado con su botón — **🧠 Modelo** (con
  OpenCode activo enseña su modelo y el de Gemini de respaldo; si no, el del servidor, con temperatura e historial),
  **📺 Canal permitido**, **💬 Mensajes solos**, **🕐 Tono** (madrugada y canales formales), **🔊 Voz** (por defecto o
  los ajustes guardados) y **🎯 Probabilidad por canal** — más **🏷️ Apodos**, **🧠 Perfiles**, **🗣️ Pronunciación**,
  **▶️ Escuchar**, **⚙️ Config Global** y **◀ Panel principal**. Se conservan todos los `customId`, permisos,
  formularios, validaciones y auditoría; los textos muy largos se recortan para no pasar de 40 componentes ni 4.000
  caracteres y, si falla el dibujo, sale sin imagen. Los formularios de Tono y Voz siguen respondiendo al origen
  (`responderAlOrigen`): editan el panel si vienen de su mensaje o contestan en privado con el texto de siempre.
- **🎯 Probabilidad por canal por filas** en `src/adminPanel/settings/probabilidadCanal.js`: una fila por canal
  ajustado con su porcentaje (0 % dice «solo si le hablan»), aviso si el canal ya no existe y **➖ Quitar** que quita
  el ajuste, audita y repinta con aviso; pulsar dos veces avisa sin auditar de más. Paginada de 6 en 6 con ◀ / ▶ (una
  página fuera de rango se ajusta a la última) y los formularios de ajustar/quitar vuelven a la página del canal que
  cambiaron, o contestan en privado como antes si no vienen de un mensaje.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1354.test.js` (panel por filas con Gemini y OpenCode,
  voz sin ajustes, textos largos, fallback sin imagen, permisos, guardado de voz y tono con `responderAlOrigen` en
  mensaje y fuera de él, fallo de ▶️ Escuchar, probabilidad vacía, 0 % y canal borrado, quitar fila dos veces, 20
  canales paginados, formularios desde la página 2 y fuera de mensaje) y actualizados los tests que miraban el panel
  viejo de Duende. Ampliado `scripts/muestra-paneladmin.js` con las muestras en
  `/var/tmp/dev/opencode/muestras-1354-1798879849/` (`1354-01-duende-panel` a `1354-11-voz-guardada`, en PNG y HTML).
  Actualizados `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md` (T-191), `docs/SIGUIENTES_PASOS.md` y el mapa
  del panel. Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (467 suites, 5652 tests).

## 2027-01-02 (⚙️ Panel admin: desplegable «Ir a un apartado…» en Config Global, #1353)

- **Desplegable en todas las páginas de Config Global** (`src/adminPanel/settings/configVista.js`): nuevo selector
  `paneladmin_cfg_ir` con los 18 apartados en el mismo orden, etiquetas y emojis que las filas, para abrir cualquiera
  (también Moderación, Calendario, Elecciones…) en dos pulsaciones desde el panel. Las filas con su botón **Abrir ▸**, la
  paginación y los `customId` existentes se conservan; las filas pasan de 5 a 4 por página para que la pantalla siga
  cabiendo en 40 componentes (antes de bajar filas salía en 41).
- **Mismo reparto y permisos** (`src/commands/admin/paneladmin.js`): el manejador del selector comprueba que el valor sea
  uno de los 18 apartados y lo reparte por `handleButton` con un `customId` equivalente, pasando por el mismo `isAdmin`,
  las mismas secciones, errores y auditoría que su botón; el prefijo `paneladmin_cfg_ir` se añade a `componentHandlers`.
  Un valor ajeno repinta Config Global con aviso.
- **Tests, muestras y documentación**: `tests/adminPanel1353.test.js` cubre el desplegable en todas las páginas, que
  Elecciones y Duende abren su pantalla igual que su botón, un valor no válido y el caso sin permiso de admin; límites con
  textos largos sigue en verde. Ampliada `scripts/muestra-paneladmin.js` con muestras de portada, página 2 y Elecciones y
  Duende abiertos desde el desplegable. Actualizados `docs/FUNCIONALIDADES.md` y `docs/planificacion/TAREAS.md` (T-190).
  Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (466 suites, 5637 tests).

## 2027-01-02 (⚙️ Panel admin: Configuración Global, mantenimiento y eventos por filas, #1353)

- **Configuración Global por filas** en `src/adminPanel/settings/configVista.js` y `vistas.js`: la portada sale en
  Components V2 con su cabecera dibujada **CONFIGURACIÓN GLOBAL**, la fila **Configuración global** con «Sección abierta»
  y **◀ Secciones**, la fila **Mantenimiento** siempre visible (con **🚨 Mantenimiento activo** y el aviso **ACTIVO** cuando
  lo está), y una fila por apartado (Duende IA, Cripto, Casino, Tienda, ACL, Logros, Impuestos, Semanal, Eventos,
  Comunidad, Economía, Autoroles, Sorteos, Roles temporales, Estadísticas, Moderación, Calendario y Elecciones) con su
  resumen y **Abrir ▸**, paginadas de 5 en 5 con ◀ / ▶ y fuera de rango ajustadas a la última. Se conservan todos los
  `customId` (el viejo `paneladmin_cfg_home` refresca y las páginas llevan `paneladmin_cfg_home_p_<n>`), los permisos, las
  reglas, el guardado y la auditoría; los resúmenes son de solo lectura, con respaldo si fallan y recortados para caber
  en 40 componentes y 4.000 caracteres también con textos de módulos largos.
- **Mantenimiento y Eventos en V2**: el interruptor repinta Config Global en V2 con `responderPantallaAdmin` y el mensaje
  de mantenimiento guarda igual y pinta el aviso en la pantalla con vuelta; **🎉 Eventos** pasa a filas en V2 con el estado
  de cada evento (horas, multiplicador, % y **🟢 en marcha**, también cuando la happy hour cruza la medianoche) y sus
  formularios repintan con aviso o responden en privado V2.
- **Paginación por texto**: `paginaDeListaPorTexto` en `src/paneles/menuPaginado.js` admite que `costeDe` devuelva un
  texto (mide su longitud) además de un número, arreglando el presupuesto de `paginarFilasAdmin`/`paginaDeItemAdmin`
  cuando `textoDe` devolvía texto; ninguna pantalla existente cambia mal de página.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1353.test.js` (medida por texto y número, portada por filas
  con todos los destinos y paginación, ajustes sin definir, respaldo sin dibujo, mantenimiento activo y doble pulsación,
  mensaje guardado, eventos activos y cruzando medianoche, casino en fin de semana, límites con textos largos y permisos)
  y actualizados los tests que miraban la Config Global vieja o sus filas. Ampliado `scripts/muestra-paneladmin.js` con
  las muestras en `/var/tmp/dev/opencode/muestras-1353-1798877232/` (`1353-01-config-global` a
  `1353-09-config-global-eventos-en-marcha`, en PNG y HTML). Actualizados `docs/FUNCIONALIDADES.md`,
  `docs/planificacion/TAREAS.md` (T-190), `docs/SIGUIENTES_PASOS.md` y la referencia del mapa del panel. Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (466 suites, 5634 tests).

## 2027-01-02 (🎭 Panel admin: Recompensas y Ventajas por filas, #1352)

- **Recompensas por filas** en `src/adminPanel/niveles/recompensas.js` (pantalla en `recompensasVista.js` para no pasar
  de 400 líneas): cada recompensa sale en su fila con nivel, rol, emoji y descripción (o «Sin descripción · se muestra
  como rango»), aviso si el rol ya no existe en el servidor y su botón **➖ Quitar** de fila, las acciones generales de
  siempre en filas inferiores y paginadas de 5 en 5 sin recortar; pulsar dos veces seguidas el quitar de una fila avisa
  sin romper ni auditar de más, y el **🗑️ Quitar** con rol vacío sigue quitando todas las de un nivel. La búsqueda de rol
  por nombre sale en Components V2 paginada de 25 en 25 conservando su sesión (**Sesión caducada** si no existe) y los
  formularios de añadir por ID, descripción y quitar vuelven a la página de la recompensa con su aviso (o a V2 en privado
  si no vienen de un mensaje). Se conservan todos los `customId`, modales, validaciones y auditoría.
- **Ventajas por filas** en `src/adminPanel/niveles/ventajas.js`: una fila por ventaja con su nombre, escalones legibles
  (los del servidor) y **✏️ Editar**, más el desplegable `paneladmin_levels_ventaja_sel` de siempre (con más de 25
  ventajas muestra las de la página actual); paginadas sin recortar (40 componentes / 4.000 caracteres en el peor caso,
  también con escalones enormes o más de 40 ventajas). Guardar, restablecer por defecto o escalones inválidos responde
  en V2 y vuelve a la página de la ventaja con el aviso o el error, con la misma auditoría y validaciones.
- **Tests, muestras y documentación**: nuevos y actualizados `tests/adminRecompensasPanel.test.js`,
  `tests/adminVentajasPanel.test.js` y `tests/adminPanel1352.test.js` (80 recompensas con descripciones largas, rol
  borrado, sin recompensas, búsqueda paginada y caducada, quitar de fila dos veces, formulario desde la página 3,
  ventajas largas y más de 40, permisos de admin); ampliado `scripts/muestra-paneladmin.js` con las muestras en
  `/var/tmp/dev/opencode/muestras-1352-1798876337/` (`1352-01-recompensas-filas` a `1352-12-ventajas-largas-pagina-2`, en
  PNG y HTML). Actualizados `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md` (T-189) y
  `docs/SIGUIENTES_PASOS.md`. Decisiones: quitar de fila directo como en Ignorados, presupuesto de filas por longitud
  real del texto y desplegable de ventajas por página cuando no caben 25. Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (465 suites, 5623 tests).

## 2027-01-02 (📈 Panel admin: Niveles y XP por secciones, #1351)

- **Portada de Niveles y XP por secciones** en `src/adminPanel/views.js` y `levels.js`: `paneladmin_levels_home` sale en
  Components V2 con la cabecera dibujada **NIVELES Y XP**, la fila de sección abierta con **◀ Secciones** y una fila
  por apartado (**⚙️ Configuración**, **🎭 Recompensas**, **👤 Usuarios**, **🚫 Ignorados** y **🎁 Ventajas por nivel**)
  con su resumen y **Abrir ▸**, más **◀ Panel principal**; sin datos los resúmenes se leen bien (racha desactivada, sin
  ignorados) y si falla el dibujo sale sin imagen. Se conservan los mismos ids de siempre.
- **Configuración por filas** en `src/adminPanel/niveles/config.js` (vista en `configVista.js` para no pasar de 400
  líneas): XP por mensaje y reacción, voz, multiplicador, fórmula, canal de anuncios, racha, tope diario y vista previa,
  cada uno en su fila con su botón (**✏️ Editar** / **📢 Elegir** / **📈 Ver**); si el canal configurado ya no existe lo
  avisa, y la vista previa de la curva sale en privado en V2 paginada con ◀ / ▶, fórmula, LVL, título, coste y XP
  acumulado. Mismos modales, validaciones y auditoría.
- **Usuarios por filas** en `src/adminPanel/niveles/usuarios.js`: ± XP, reset (con su confirmación V2), ver perfil y
  multiplicador de coste, cada acción en su fila con su botón y vuelta a Niveles y al panel; el perfil XP abre en
  privado en V2 con los mismos datos y **◀ Usuarios**.
- **Ignorados por filas y paginados** en `src/adminPanel/niveles/ignorados.js`: un canal ignorado, un rol sin XP o un
  multiplicador de canal por fila con su **➖ Quitar** o **✏️ Editar** (abre el modal con el valor actual), paginados de
  5 en 5 sin recortar, con los botones generales de siempre y vuelta a Niveles y al panel; sin ignorados avisa. Quitar
  canal o rol desde su fila audita y repinta (pulsar dos veces avisa sin romper), **🧹 Limpiar** repinta la pantalla
  vacía con su aviso, y los formularios (quitar canal/rol, multiplicador) vuelven a la página desde la que se abrieron
  repintando el panel o respondiendo en privado V2 si no vienen de un mensaje, con las mismas validaciones y auditoría.
- **Reutilizable para filas de ajustes**: `textoFilaAdmin` en `src/adminPanel/pantallaAdmin.js` mide una fila `{ titulo,
  resumen }` para `paginarFilasAdmin`; las decisiones tomadas (sin piezas nuevas salvo esta, resultados de texto de los
  modales de configuración/usuarios sin tocar y formularios de Ignorados repintando la página de origen) quedan anotadas
  en la PR.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1351.test.js` (portada por filas, resúmenes y fallback,
  configuración por filas con canal existente/borrado/sin configurar y racha desactivada, curva paginada y fuera de
  rango, formularios de config, usuarios y perfil XP, ignorados vacío/con filas/muchos paginados, quitar canal y rol dos
  veces, multiplicador 1 y 3 desde la página 2 volviendo a ella, quitar canal y rol desde la página 2, valores inválidos y
  sin permiso de admin); actualizados `tests/panelNiveles.test.js`, `tests/adminNivelesConfigPanel.test.js` y
  `tests/nivelesUsuariosCobertura.test.js`. Ampliado `scripts/muestra-paneladmin.js` con las muestras en
  `/var/tmp/dev/opencode/muestras-1351/` (`1351-01-niveles-home` a `1351-12-curva-pagina-2`, en PNG y HTML).
  Actualizados `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md` (T-188) y `docs/SIGUIENTES_PASOS.md` (fase 4 en
  marcha). Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (464 suites, 5612 tests).

## 2027-01-02 (🏛️ Panel admin: Impuestos, patrimonio, meta y sueldos por filas, #1350)

- **Impuestos por filas** en `src/adminPanel/impuestos.js`: la pantalla que abre `paneladmin_impuestos_home` sale en
  Components V2 con su cabecera dibujada **MOTOR DE IMPUESTOS**, la explicación, el bote, una fila para la 🎯 meta del
  bote con **✏️ Editar** y una fila por regla con su estado (🟢/🔴), ámbito, porcentaje, destino, tramos (o «Sin
  tramos») y su botón **🔁 Activar** / **🔁 Desactivar**, que abre el mismo modal con el ID de la regla y la acción
  contraria ya puestos (nada cambia con una sola pulsación); si la regla ya no existe al pulsar, avisa sin abrir el
  modal. Se conserva la regla por defecto al abrir, el aviso si no hay ninguna, y los botones generales **➕ Añadir
  regla**, **🔁 Activar/desactivar**, **🗑️ Quitar**, **📊 Tramos**, **🔄 Refrescar**, **🏦 Patrimonio**, **💼 Sueldos**,
  **◀ Config Global** y **◀ Panel principal**. Las reglas se paginan de 4 en 4 (páginas fuera de rango ajustadas a la
  última) para no pasar de 40 componentes ni 4.000 caracteres en el peor caso con cabecera, aviso, meta y tres filas de
  botones; tras activar una regla desde su modal se vuelve a la página en la que estaba. La pantalla de **🏦 Patrimonio**
  va por filas (umbral e impuesto con **✏️ Editar**, interés y ciclo, destino y roles exentos con **🎭 Roles exentos**) y
  **💼 Sueldos** lista cada rol en su fila con **✏️ Editar** (abre el modal con ese rol y su cantidad puestos), paginado
  de 6 en 6, con **✏️ Fijar sueldo** y vuelta a Impuestos, Config Global y el panel; si el rol ya no tiene sueldo al
  pulsar, avisa. Los mismos ids, modales, validaciones, reglas y auditoría; los formularios de regla, tramo, meta,
  patrimonio, roles exentos y sueldo pintan su aviso o error en el mensaje del panel con `responderFormulario` (o en
  privado V2 si no vienen de él).
- **Reutilizable para filas de ajustes**: `paginarFilasAdmin` y `paginaDeItemAdmin` en
  `src/adminPanel/pantallaAdmin.js` reparten listas de filas por número y presupuesto de caracteres y localizan la página
  de un elemento, para las pantallas de ajustes de la fase 4.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1350.test.js` (pantallas por filas con cabecera y botón por
  fila, modal de activar/desactivar y de sueldo con valores puestos, regla y rol que ya no existen al pulsar, activar
  desde la página 2 y volver a ella, peor caso de 40 componentes, regla por defecto y sin reglas, tramos vacíos y con
  tramos, página fuera de rango con 100 reglas y 80 sueldos, sueldo 0, regla con ID inexistente, meta y tramos
  guardados y quitados, patrimonio con exentos, formularios desde el panel y en privado, mensajes antiguos y sin
  permiso); actualizados `tests/adminImpuestosPanel.test.js` y `tests/adminPanelListasV2.test.js`. Ampliado
  `scripts/muestra-paneladmin.js` con las muestras en `/var/tmp/dev/opencode/muestras-1350/`
  (`1350-01-impuestos-home`, `1350-02-impuestos-meta-guardada`, `1350-03-impuestos-regla-inexistente`,
  `1350-04-impuestos-sin-reglas`, `1350-05-patrimonio`, `1350-06-patrimonio-exentos`, `1350-07-sueldos`,
  `1350-08-sueldo-quitado`, `1350-09-impuestos-pagina-2`, `1350-10-regla-ya-no-existe` y
  `1350-11-rol-ya-no-existe`, en PNG y HTML). Actualizados `docs/FUNCIONALIDADES.md`,
  `docs/planificacion/TAREAS.md` (T-187) y `docs/SIGUIENTES_PASOS.md` (fase 3 cerrada). Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (463 suites, 5591 tests).

## 2027-01-02 (🛡️ Panel admin: Economía y Más economía por filas, #1349)

- **Economía y depósito por filas** en `src/adminPanel/settings/economia.js`: la pantalla que abre `paneladmin_cfg_economia`
  (desde 🏦 Banco o ⚙️ Config Global) sale en Components V2 con su cabecera dibujada, una fila por ajuste (seguro
  antirrobo y depósito a plazo) con su botón **✏️ Editar** y otra fila para **🎟️ Más economía** con **Abrir ▸**, más
  vuelta a **◀ Banco**, **⚙️ Config Global** y **◀ Panel principal**. Los formularios de seguro y depósito conservan
  ids, validaciones y auditoría, y al guardar repintan la pantalla con su aviso en el mensaje del panel
  (`responderFormulario`) o en privado V2 si no vienen de un mensaje.
- **Más economía por filas** en `src/adminPanel/economiaExtra.js`: lotería, torneo de casino (crear y cancelar con su
  estado), carreras y bingo salen en filas con cabecera dibujada y sus botones, con la navegación de vuelta a
  **🛡️ Economía**, **◀ Banco**, **⚙️ Config Global** y **◀ Panel principal**. Se conservan ids, formularios,
  validaciones, auditoría, cobros y el repintado del mensaje del torneo; crear y cancelar se deshabilitan cuando
  corresponde y un torneo sin canal se muestra sin romperse. La confirmación de cancelar torneo mantiene sus dos botones
  y el resultado repinta la pantalla con aviso.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1349.test.js` (pantallas por filas y cabecera, fallback sin
  imagen, formularios y valores fuera de rango, torneo en inscripción, en curso, terminado, sin torneo y sin canal,
  confirmación y cancelación con repintado y auditoría, formularios desde el panel y en privado, mensajes antiguos y sin
  permiso); actualizados `tests/adminBancoPanel.test.js`, `tests/seguroAntirrobo.test.js` y `tests/depositoPlazo.test.js`.
  Ampliado `scripts/muestra-paneladmin.js` con las muestras en `/var/tmp/dev/opencode/muestras-1349/`
  (`1349-01-economia-deposito`, `1349-02-mas-economia-sin-torneo`, `1349-03-mas-economia-inscripcion`,
  `1349-04-mas-economia-sin-canal`, `1349-05-mas-economia-en-curso`, `1349-06-mas-economia-terminado`,
  `1349-07-loteria-fuera-de-rango`, `1349-08-loteria-guardada`, `1349-09-confirmar-cancelar-torneo` y
  `1349-10-torneo-cancelado`, en PNG y HTML). Actualizados `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md`
  (T-186) y `docs/SIGUIENTES_PASOS.md`. Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (462 suites, 5569 tests).

## 2027-01-02 (🧾 Panel admin: historial, auditoría y confirmaciones con vuelta, #1348)

- **Historial global y auditoría por filas** en `src/adminPanel/bankVistas.js` y `src/adminPanel/audit.js`: cada movimiento y
  cada acción de auditoría salen en su fila V2 (título y resumen), paginados con las mismas flechas y filtro, sin pasar de
  40 componentes ni 4.000 caracteres con descripciones y detalles largos; `consulta.historial_global` solo se apunta al
  abrir el historial, no al paginar ni al volver.
- **Confirmaciones destructivas con vuelta** en `src/adminPanel/niveles/usuarios.js`, `moderacion.js`, `rolesTemporales.js`,
  `elecciones.js` y `economiaExtra.js`: reset de XP, limpiar strikes, quitar rol temporal, elecciones y cancelar torneo usan
  la confirmación V2 con **Sí** / **Cancelar**; tras confirmar o cancelar siempre queda un botón para volver a su sección
  (resultado con **◀ Usuarios**, **◀ Roles temporales** o la propia portada de la sección). `paneladmin_cancel` se conserva
  para el banco y los mensajes antiguos; el reset de XP usa `paneladmin_levels_cancel` para volver a Niveles. La
  confirmación del reset de XP abierta desde su formulario se pinta en el mismo mensaje del panel si viene de uno y se
  puede editar, y en privado si no (como el banco, con `responderFormulario` ahora en `pantallaAdmin.js`). Se mantienen
  ids, reglas, permisos, auditoría y cobros; confirmar dos veces hace lo mismo que antes.
- **Tests, muestras y documentación**: nuevo `tests/adminPanel1348.test.js` (historial global y auditoría por filas, páginas
  fuera de rango y listas vacías, límites con textos largos, auditoría de consulta solo al abrir, confirmaciones y
  cancelaciones de XP, moderación, roles temporales, elecciones y torneo, doble confirmación, objeto que ya no existe y sin
  permiso); actualizados `tests/auditPanelCobertura.test.js`, `tests/adminFase12.test.js`,
  `tests/nivelesUsuariosCobertura.test.js` y `tests/adminPanelListasV2.test.js`. Ampliado `scripts/muestra-paneladmin.js`
  con las muestras en `/var/tmp/dev/opencode/muestras-1348/` (`1348-01-historial-global-p1`,
  `1348-02-historial-global-p2`, `1348-03-auditoria-p1`, `1348-04-auditoria-p2`, `1348-05-confirmar-reset-xp`,
  `1348-06-cancelada-xp`, `1348-07-resultado-reset-xp`, `1348-08-confirmar-limpiar-strikes`,
  `1348-09-confirmar-quitar-rol`, `1348-10-resultado-quitar-rol`, `1348-11-confirmar-cancelar-elecciones` y
  `1348-12-confirmar-cancelar-torneo`). Actualizados `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md` (T-185) y
  `docs/SIGUIENTES_PASOS.md`. Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (461 suites, 5551 tests).

## 2027-01-02 (🏦 Panel admin: banco por filas en Components V2, #1347)

- **Banco por filas** en `src/adminPanel/bancoHome.js`, nuevo `bankVistas.js` y `bank.js`: `paneladmin_bank_home` conserva
  el resumen de totales (usuarios, banco, efectivo y movimientos totales y de hoy), lista las 5 acciones con **Abrir ▸**
  y añade **🛡️ Economía y depósito** (`paneladmin_cfg_economia`, que ya existía y se pinta en V2) junto a
  **◀ Panel principal**. Las 5 acciones abren ahora su pantalla V2 en el mismo mensaje del panel (o en la respuesta
  privada V2 de los formularios) con **◀ Banco** para volver: prompt con selector de usuario, confirmación con
  **✅ Sí** / **❌ Cancelar**, resultado, cancelación, ficha de búsqueda con sus saldos y últimos movimientos, errores
  y el historial global con sus páginas (paginarlo por filas queda para #1348). Los formularios (modificar saldo y
  buscar usuario) abiertos desde el panel pintan su resultado o error en el mismo mensaje del panel con `update`
  (`isFromMessage()`), y si no vienen de un mensaje o el mensaje ya no se puede editar responden en privado V2 sin
  repetir ni ocultar la operación. Se conservan todos los `customId`,
  las operaciones, los permisos y la auditoría; una cantidad no numérica se avisa en V2 sin tocar nada y confirmar dos
  veces mantiene la regla de hoy. Los mensajes abiertos antes del cambio pasan a V2 o se abren en privado.
- **Piezas comunes** en `src/adminPanel/pantallaAdmin.js`: `pantallaAccionAdmin`, `pantallaConfirmacionAdmin` y
  `pantallaResultadoAdmin`, reutilizables por las confirmaciones y resultados de las secciones siguientes (#1348).
- **Tests, muestras y documentación**: reescrito `tests/adminBancoPanel.test.js` (portada, prompts, confirmaciones,
  cancelaciones, resultados, doble confirmación, buscar con y sin cuenta y sin resultados, cantidad no numérica, destino
  inválido, historial vacío y paginado, mensaje antiguo convertido o abierto en privado, formulario con `deferReply` y
  vuelta, sin permiso, «Economía y depósito» en V2 y límites 40/4000 con textos largos), incluidos los formularios
  abiertos desde el panel que editan el mismo mensaje, el respaldo privado si no se puede editar y el caso de fallo al
  pintar sin repetir la operación. Ampliado `scripts/muestra-paneladmin.js` con las pantallas del banco en
  `/var/tmp/dev/opencode/muestras-1347/` (`01b-banco`, `01b2-banco-modificar-prompt`, `01b3-banco-borrar-prompt`,
  `01b4-banco-historial-global`, `01b5-banco-economia-deposito`, `04-confirmacion-banco`,
  `04b-confirmacion-banco-borrar`, `05-resultado-banco`, `05b-resultado-banco-borrar`, `05c-banco-cancelada`,
  `05d-banco-buscar-usuario`, `05e-banco-buscar-sin-cuenta`, `05f-banco-buscar-no-encontrado`, `05g-banco-saldo-ok`,
  `05h-banco-saldo-tipo-invalido` y `05i-banco-saldo-cantidad-invalida`). Actualizados `docs/FUNCIONALIDADES.md`,
  `docs/planificacion/TAREAS.md` (T-184) y `docs/SIGUIENTES_PASOS.md`. Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (460 suites, 5537 tests).

## 2027-01-02 (🧭 Panel admin: portada por secciones con dibujo, #1346)

- **Portada por secciones** en `src/adminPanel/portada.js` (y `paneladmin.js` usando `responderPantallaAdmin`): cabecera
  dibujada, 🗂️ Secciones con las 7 filas —🏦 Banco y economía, 📈 Niveles y pase, 🛒 Catálogo y tienda, ⚽ Apuestas,
  🎬 Plex, Seerr y comunidad, ⚙️ Configuración global y 🩺 Sistema y sonidos— con su resumen y **Abrir ▸**, y abajo
  **🧾 Auditoría** y **🔄 Refrescar** (`paneladmin_home`). Los resúmenes son consultas de solo lectura y baratas, sin
  auditoría ni APIs de fuera, con singular y plural y ceros legibles; si uno falla, esa fila sale con «Sin resumen
  disponible». La fila de Configuración global deja ver moderación, calendario, elecciones, tickets y sorteos.
- **Pantallas intermedias** (`src/adminPanel/intermedias.js` y `bancoHome.js`): `paneladmin_bank_home` con las 5 acciones
  de banco, `paneladmin_niveles_pase_home` (niveles y pase), `paneladmin_media_home` (Plex, Seerr y comunidad) y
  `paneladmin_sistema_home` (sistema y sonidos); cada destino en su fila con **Abrir ▸** y **◀ Panel principal**. La
  intermedia de banco lleva un resumen de solo lectura con usuarios del banco, total en banco, total en efectivo y
  movimientos totales y de hoy (con texto neutro si falla la consulta). Todo lo que estaba en la portada sigue a dos
  pulsaciones como mucho y se conservan todos los `customId` existentes; la intermedia de banco queda aparte para
  rehacerla en la fase 3. Corregidos los subtítulos de las cabeceras de comunidad y configuración en
  `src/adminPanel/dibujo/cabecera.js` para que digan lo que de verdad hay en cada sección. Si algo falla después de
  diferir o responder una interacción, el panel avisa en privado con `editReply` (tras `deferReply`) o `followUp`
  efímero en vez de quedarse pensando o lanzar otro error.
- **Tests, muestras y documentación**: nuevo `tests/adminPanelPortada.test.js` (portada e intermedias, recorrido a dos
  pulsaciones y vuelta, servidor sin datos y singular/plural, fallo de un resumen y del dibujo, sin permiso, mensaje
  antiguo propio y caída a privado, Refrescar dos veces reutilizando el adjunto por `interaccionV2`, limpieza del
  adjunto al pasar a una pantalla sin imagen, 40/4000 con nombre largo y `customId` únicos); actualizados
  `tests/adminPanelV2.test.js` y `tests/parte8Admin.test.js` para la portada nueva. `scripts/muestra-paneladmin.js` saca
  la portada y las cuatro intermedias en `/var/tmp/dev/opencode/muestras-1346/` (`01-portada`, `01b-banco`,
  `01c-niveles-pase`, `01d-plex-seerr-comunidad` y `01e-sistema-sonidos`, PNG y HTML). Actualizados
  `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md` (T-183) y `docs/SIGUIENTES_PASOS.md` (cierra la fase 2 de
  #1370). Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (460 suites, 5521 tests).

## 2027-01-02 (🎨 Panel admin: base visual V2 y cabeceras dibujadas, #1345)

- **Base común de pantallas del panel** en `src/adminPanel/pantallaAdmin.js`: `pantallaAdmin` monta la pantalla V2 con
  su cabecera dibujada o el respaldo de texto, y la pieza trae filas con texto y botón, botón de vuelta, filas de
  botones extra, avisos y paginación (`menuPaginado`) para las pantallas de las fases siguientes. `responderPantallaAdmin`
  responde antes de dibujar, reutiliza el adjunto si no cambia, cae al respaldo sin imagen si el dibujo falla y manda
  siempre una lista `attachments` nueva en las ediciones (también al pasar de una pantalla con imagen a una clásica
  convertida por el adaptador). Paleta de la tienda (`0xe3bd68`) y límites V2 comprobados con `contarLimites`.
- **Cabeceras dibujadas fijas por sección** en `src/adminPanel/dibujo/`: portada, banco y economía, niveles y pase,
  catálogo y tienda, apuestas, Plex/Seerr/comunidad, configuración global, sistema y sonidos, y moderación, con sus
  iconos (reutiliza el cofre y el carro de la tienda y la cabecera de `tiendaDibujo`, que ahora admite mapa de iconos y
  alto sin cambiar cómo se ve la tienda). Son PNG fijos de 700×210 (portada) o 700×168 (secciones), sin barrido de luz,
  renderizados en async con `renderizarPng`; con nombre de servidor largo se recorta y sin nombre no se dibuja esa línea.
  **La portada actual no cambia en esta PR**: la rehace #1346 sobre esta pieza.
- **Tests, muestras y documentación**: nuevo `tests/adminPanelBaseVisual.test.js` (límites de las 9 secciones con 7
  filas, dibujo fijo y PNG, respaldo sin imagen, nombre largo y servidor sin nombre, sustitución/limpieza de adjunto
  y paso a pantalla clásica por el adaptador, piezas de filas/vuelta/botones/paginación); ampliado
  `scripts/muestra-paneladmin.js` con las 9 cabeceras y los dos casos de nombre en
  `/var/tmp/dev/opencode/muestras-1345/` (`13-cabecera-portada.png` a `21-cabecera-moderacion.png`, además de
  `22-cabecera-sin-nombre.png` y `23-cabecera-nombre-largo.png`); actualizado `docs/SIGUIENTES_PASOS.md`. Sin
  migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (459 suites, 5503 tests).

## 2027-01-02 (📜 Panel admin: listas y textos largos sin recortes, #1344)

- **Ninguna pantalla de `/paneladmin` depende ya del recorte con `…` del adaptador V2**: las listas y textos que no caben
  en 4.000 caracteres contando etiquetas se reparten en páginas con **◀ Página X/Y ▶** (o se reparten por presupuesto),
  sin perder datos y con todas las acciones a mano. Ayudante común reutilizable en `src/paneles/menuPaginado.js`:
  `paginaDeListaPorTexto`, `partirTexto`, `paginaDeTexto` y `filaPaginasTexto` (para las fases siguientes de la épica).
- **Pantallas paginadas o con presupuesto**: perfiles del Duende (lista y ficha con descripción/apodos/notas completos),
  apodos, recompensas y ventajas de niveles, sugerencias pendientes, impuestos y sueldos, Plex (vínculos y trofeos de
  admin), diccionario de pronunciación, probabilidad por canal, ACL, sorteos activos, roles temporales, calendario,
  moderación (personas con strikes e historial), códigos canjeables, tareas, mensajes programados, ignorados de XP,
  Seerr y diagnóstico del bot. Se conservan todos los `customId` anteriores; los botones nuevos son `paneladmin_*_p_*`
  y llegan al enrutador de siempre. Las páginas fuera de rango se ajustan a la última, y el historial global del banco
  ya no deja una página vacía si se borran movimientos.
- **Tests, muestras y documentación**: nuevo `tests/adminPanelListasV2.test.js` con los casos al máximo (25/50 entradas
  de etiqueta larga, descripción de 4.000 y 15 notas, 100 reglas de ACL e impuestos, 40 vínculos de Plex, 30+ elementos
  en sorteos/roles/calendario/moderación, listas vacías, páginas que ya no existen y `customId` ≤100 mediante
  `tests/helpers/limitesV2.js`); ampliado `scripts/muestra-paneladmin.js` con los casos largos (primera y última página)
  en `/var/tmp/dev/opencode/muestras-1344/`; actualizados los tests que esperaban el recorte antiguo y las secciones
  de `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-182). Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (458 suites, 5485 tests).

## 2027-01-02 (🛠️ Panel admin en Components V2, #1343)

- **Todo `/paneladmin` en Components V2**, catálogo de la tienda incluido, con el mismo contenido y los mismos botones:
  el adaptador común `interaccionV2` (con caída a un mensaje privado si Discord no deja editar uno antiguo) se aplica en
  `run` y en el enrutador del panel. Todas las ediciones salen sin `content` ni embeds, con `attachments` nuevos y sin el
  flag `Ephemeral`; los mensajes abiertos antes del cambio pasan a V2 al pulsar o se abren en privado. Permisos,
  auditoría y efectos no cambian; los errores y avisos de solo texto siguen en privado, y las respuestas con fichero
  (CSV de Tareas y muestra de voz) siguen como estaban.
- **📊 Estadísticas nativas en V2**: el resumen, el desplegable de métrica y los botones de rango conservan su
  contenido, y la gráfica va en una galería con `estadisticas.png` nuevo al cambiar de métrica o rango; si el dibujo
  falla, sale el resumen en texto sin imagen. Se conservan el embudo (`deferUpdate` + `editReply`) y la caché de 5 min.
- **Documentación, muestras y tests**: copiado `docs/planificacion/diseno/paneladmin/` (análisis, límites y las 8
  muestras aprobadas, excluido de formato en `.prettierignore` como las demás maquetas), apuntada la épica #1370 en
  `docs/SIGUIENTES_PASOS.md`, actualizados `docs/FUNCIONALIDADES.md` y `docs/planificacion/TAREAS.md` (T-181), nuevo
  `scripts/muestra-paneladmin.js` (salida en `/var/tmp/dev/opencode/muestras-1343/`), nuevo `tests/adminPanelV2.test.js`
  y actualizados los tests del panel que leían embeds a `tests/helpers/v2.js`; sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (457 suites, 5463 tests).

## 2027-01-02 (🛒 Tienda, subastas y préstamos: barrido de luz en portadas y ficha, #1326)

- **Barrido de luz**: la portada de `/tienda`, la cabecera de la lista de `/subastas`, la portada de `/prestamo ver` y
  la ficha dibujada del objeto de la tienda (confirmación de compra y compra realizada) hacen una sola pasada diagonal
  de ~1,5 s (+1,3 s quieta), como la tarjeta de `/perfil` (#1148). El resto de pantallas sigue fija: listas interiores,
  ficha del lote de subasta, ficha del préstamo y DM de propuesta no se animan.
- **Límites y respaldo**: cada GIF se dibuja una sola vez por combinación de datos, con un máximo de dos animaciones a
  la vez, tope de 2 s y tope de 1 MB; si falla, tarda o pesa más, sale la imagen fija (y si falla el dibujo fijo, la
  pantalla sin imagen). Los datos que cambian (precio, existencias, contadores) siguen saliendo del payload actual y no
  de la caché del GIF. Primero se responde a Discord (defer) y después se dibuja; pulsar varias veces la misma pantalla
  reutiliza el GIF o el trabajo en curso sin lanzar otro igual.
- **Medidas con `nice -n 19 ionice -c 3`**: portada de tienda 329 ms / 123,9 KB; cabecera de la lista de subastas
  309 ms / 113,7 KB; portada de préstamos 267 ms / 114,3 KB; ficha de objeto 235 ms / 96,5 KB (bloqueo máximo del
  event loop 12-19 ms). Las cuatro caben bajo los topes y quedan animadas.
- **Código, muestras, tests y documentación**: nuevo `src/paneles/tiendaDibujo/barrido.js` y `animacion.js` (reutiliza
  el motor GIF de `src/paneles/perfilDibujo/gif.js` con `generarGifCon`), `src/paneles/tiendaDibujo/cabecera.js` y
  `objeto.js` admiten `tiempoMs`, `src/paneles/tiendaComun.js` y `prestamosComun.js` añaden la meta animada opcional,
  `src/paneles/tiendaPortada.js`, `tienda.js`, `subastas.js`, `prestamosJugadores.js` la activan solo en las pantallas
  pedidas y `src/perfil/tiendaRespuesta.js` pide la animación tras diferir. Ampliados los scripts de muestras
  (`muestra-tienda-paneles.js`, `muestra-subastas.js`, `muestra-prestamos.js` y `muestrasComun.js`) con GIF y fotograma
  a mitad del barrido en `/var/tmp/dev/opencode/muestras-1326/` (`animacion-portada-tienda`,
  `animacion-lista-subastas`, `animacion-portada-prestamos`, `animacion-ficha-objeto` y sus `-mitad.png`); nuevos
  `tests/tiendaAnimacion.test.js` y `tests/helpers/animacionTienda.js`, y el respaldo fijo en los tests de las pantallas
  afectadas. Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (épica #1327 terminada, solo quedan
  pruebas manuales) y `docs/planificacion/TAREAS.md` (T-180); sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (456 suites, 5453 tests).

## 2027-01-02 (🤝 Préstamos: ficha y propuesta con dibujo, #1325)

- **Ficha de un préstamo**: en Components V2 con la cabecera dibujada **PRÉSTAMO #N** (de quién a quién según quien
  mira, estado y los dos avatares, o su inicial si no hay avatar o falla), **💰 Cantidades** con lo prestado, el interés,
  lo que se devuelve, lo pagado y lo que falta, y el vencimiento o la caducidad de la propuesta a la vista. Conserva
  **✅ Aceptar**, **❌ Rechazar**, **✖️ Cancelar propuesta**, **💸 Pagar todo** con el importe que falta, **💰 Pagar una
  parte** y **⬅️ Volver** a la lista entre jugadores; funciona en propuesta, activo, deuda, devuelto y en préstamos
  antiguos sin vencimiento.
- **DM de propuesta**: en Components V2 con la cabecera dibujada **PROPUESTA DE PRÉSTAMO** (sobre y moneda) y el mismo
  resumen de cantidades, interés, plazo y caducidad, con **✅ Aceptar** y **❌ Rechazar**; el nombre de quien presta sale
  limpio, sin menciones.
- **Respuesta, dibujo y compatibilidad**: la ficha y el DM responden o se envían antes de dibujar y, si falla el dibujo,
  salen sin imagen con todo el texto; un avatar lento o caído no bloquea la respuesta ni el envío del DM y se dibuja la
  inicial. Pulsar dos veces seguidas no cobra ni entrega dos veces y otra persona no puede usar los botones; los
  mensajes publicados antes (DM de propuesta incluidos) se convierten al pulsarlos o se abren en un mensaje privado.
- **Código, muestras, tests y documentación**: nuevo `src/paneles/tiendaDibujo/prestamo.js` (ficha dibujada) e
  `src/paneles/prestamosFicha.js` (ficha, DM y formulario), con el icono `dm` en `tiendaDibujo/iconos.js`, `src/paneles/prestamosComun.js`
  (estados y cabecera de la propuesta), `src/paneles/prestamosJugadores.js` (fachada de la ficha), `src/paneles/perfil/imagen.js`
  (meta que se puede preparar sin servidor), `src/commands/economia/prestamo.js` (todo pasa por `responderPantalla`) y
  `src/discord/envios/prestamosJugadores.js` (DM con imagen y respaldo sin imagen); actualizados `scripts/muestra-prestamos.js`,
  `tests/tiendaDibujo.test.js`, `tests/prestamosV2.test.js`, `tests/prestamosPortada.test.js` y nuevo `tests/prestamosFicha.test.js`;
  actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (queda #1326) y `docs/planificacion/TAREAS.md` (T-179);
  sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (455 suites, 5442 tests).

## 2027-01-02 (🤝 Préstamos: portada por secciones y lista entre jugadores, #1324)

- **Portada de `/prestamo ver`**: en privado y en Components V2, con la cabecera dibujada **PRÉSTAMOS · Del Duende y
  entre jugadores** (flechas y monedas, con su respaldo sin imagen). **🗂️ Secciones** lleva a **🧙 Préstamo del Duende**
  (lo que debes, el vencimiento y **Devolver** si lo hay; si no, aviso) y a **🤝 Entre jugadores** con su resumen
  (recibidos, dados y propuestas pendientes) y **Abrir ▸**; sin ningún préstamo se ven los avisos.
- **Entre jugadores**: lista por filas de cuatro en cuatro con número, de quién es, cantidad, interés, estado, caducidad o
  vencimiento y lo que falta, **Abrir ▸** para la ficha, **◀ / ▶**, **ℹ️ Info** (explicación privada en V2) y
  **◀ Secciones** para volver a la portada. Incluye los préstamos abiertos y los últimos cerrados; sin ninguno sale el
  aviso.
- **Devolver y compatibilidad**: **Devolver** llama a la misma acción que `/perfil` → 💰 Economía (`systems/prestamos`) sin
  cambiar reglas ni importes; pulsar dos veces seguidas o desde los dos sitios cobra una sola vez, otra persona no puede
  usar los botones, y sin efectivo suficiente avisa y deja el préstamo abierto. La portada y la lista responden a Discord
  antes de dibujar y, si falla el dibujo, salen sin imagen con el texto. Los ids publicados (`prest_inicio`,
  `prest_pag_*`, `prest_sel`) y los botones antiguos siguen funcionando y convierten el mensaje a la pantalla nueva (o lo
  abren en privado si Discord no deja editarlo).
- **Código, muestras, tests y documentación**: nuevo `src/paneles/prestamosComun.js` (color, cabecera y botones),
  `src/paneles/prestamosJugadores.js` (portada, lista e info), `src/paneles/tiendaDibujo/iconos.js` y `cabecera.js` con
  el icono de préstamos, `src/commands/economia/prestamo.js` (`prest_devolver`, `prest_entre`, `prest_portada`,
  `prest_ver_*` y `prest_info`, con `responderPantalla`); actualizado `scripts/muestra-prestamos.js` (PNG y HTML con las
  pantallas nuevas) y nuevos `tests/prestamosPortada.test.js` y actualizaciones en `tests/prestamosV2.test.js`,
  `tests/prestamosV2Limites.test.js` y `tests/tiendaDibujo.test.js`; actualizados `docs/FUNCIONALIDADES.md`,
  `docs/SIGUIENTES_PASOS.md` (quedan #1325 y #1326) y `docs/planificacion/TAREAS.md` (T-178); sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (454 suites, 5434 tests).

# Changelog — El Duende

Registro de cambios de esta sesión de trabajo. Se actualiza según se va avanzando.

## 2027-01-02 (🔨 Subastas: ficha con el lote dibujado, #1323)

- **Ficha de subasta**: arriba el lote dibujado (**LOTE #N**, nombre, rareza y dibujo por tipo, con genérico si no se
  conoce y dibujo de 700×220), y a la vista salida, incremento mínimo, puja más alta (o «sin pujas»), cierre y vendedor
  con su estado; mientras está abierta, también la puja mínima. Si el objeto tiene imagen (URL), se ve como miniatura,
  también si falla el dibujo. Funciona en subastas sin pujas, cerradas, vendidas, desiertas y canceladas (en las
  canceladas se enseña cuándo se cancelaron, no el cierre futuro). Se mantienen **💰 Pujar**, **✖️ Cancelar** (en las
  propias sin pujas), **🔄 Actualizar** y **⬅️ Volver**; pujar sobre una subasta cerrada o vencida avisa sin cobrar.
- **Elegir qué subastar**: misma cabecera dibujada y estilo que la lista, con «◀ Secciones», el desplegable de objetos
  (hasta 25 por página, recortado para caber), páginas y **⬅️ Volver**; sin objetos, el aviso.
- **Respuesta y compatibilidad**: la ficha y elegir objeto responden a Discord (defer) antes de dibujar y, si falla el
  dibujo, salen sin imagen con todos sus datos; al pasar de la ficha con imagen a la lista o a elegir objeto no quedan
  adjuntos colgando. Los nombres y descripciones largos, emojis y menciones se limpian; un objeto borrado o una subasta
  antigua no rompen. Se conservan los ids publicados y la respuesta privada de `/subastas`.
- **Código, muestras, tests y documentación**: `src/paneles/subastas.js`, `src/paneles/subastasComun.js`
  (`metaFichaSubasta`), `src/paneles/tiendaComun.js` (`metaObjetoTienda` con `lote`) y
  `src/paneles/tiendaDibujo/objeto.js` (`lote` a 700×220), `src/commands/economia/subastas.js` (cerrada o vencida);
  ampliado `scripts/muestra-subastas.js` (ficha abierta, propia, cerrada, desierta, cancelada, sin imagen y con nombre
  largo; elegir objeto) y nuevo `tests/subastasFicha.test.js` con `tests/tiendaDibujo.test.js` ampliado; actualizados
  `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (fase 3 completa: quedan #1324-#1326) y
  `docs/planificacion/TAREAS.md` (T-177); sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`
  en `developer` (453 suites, 5421 tests).

## 2027-01-02 (🔨 Subastas: lista por filas con cabecera dibujada, #1322)

- **Lista de `/subastas`**: cabecera dibujada nueva (**CASA DE SUBASTAS · Objetos entre jugadores**, con martillo y
  moneda) y cada subasta en su fila con su objeto, puja o salida, cierre y botón **Abrir ▸** que abre la subasta
  correcta en 🔨 Abiertas, 🙋 Mis pujas y 📦 Mis subastas, también en páginas posteriores a la primera. Sin subastas se
  ve un aviso; se mantienen las vistas, **➕ Subastar**, las páginas **◀ / ▶** y **ℹ️ Info** (explicación privada en
  V2). **◀ Secciones** abre un índice de secciones con el resumen de cada vista.
- **Respuesta y compatibilidad**: la lista y la portada responden a Discord (defer) antes de dibujar y, si el dibujo
  falla, salen sin imagen con el texto; los ids publicados (`subastas_vista_*`, `subastas_pag_*`, `subastas_ver_*`…)
  siguen funcionando y los mensajes antiguos se convierten a V2 al pulsarlos (o a un mensaje privado si Discord no deja
  editarlos). Los nombres y tipos raros de objeto se limpian y recortan, y una subasta cerrada o borrada entre listar y
  abrir avisa sin romper.
- **Código, muestras, tests y documentación**: `src/paneles/subastas.js`, nuevo `src/paneles/subastasComun.js`
  (cabecera, color y botones compartidos con la ficha de #1323), `src/paneles/tiendaDibujo/iconos.js` y `cabecera.js`
  con el icono de subastas, `src/commands/economia/subastas.js`, `src/perfil/tiendaRespuesta.js` (respuesta efímera al
  diferir) y `src/systems/subastas.js` (el `SELECT` trae `objeto.tipo`); actualizado `scripts/muestra-subastas.js`
  (muestras en PNG y HTML) y `tests/subastasV2.test.js`, `tests/subastasV2Limites.test.js` y
  `tests/tiendaDibujo.test.js`; actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (fase 3 empieza con
  #1322; quedan #1323-#1326) y `docs/planificacion/TAREAS.md` (T-176); sin migraciones. `nice -n 19 ionice -c 3
  npm run check -- --maxWorkers=2` en verde (452 suites, 5410 tests).

## 2027-01-02 (🧾 Mis compras, ⭐ Mis deseos y su aviso en Components V2, #1321)

- **🧾 Mis compras de `/tienda`**: cada compra va en su fila con su descripción, la fecha y lo gastado, paginada de cinco en
  cinco, con **⬅️ Anterior** y **Siguiente ➡️**; el título muestra la página y el pie el total mostrado en esa página. El
  vacío dice que no hay compras todavía y mantiene **◀ Secciones**.
- **⭐ Mis deseos de `/tienda`**: cada deseo va en su fila con su precio (y «❌ agotado» si lo está) y su botón **✖ Quitar**
  (desaparece el desplegable), paginado de cinco en cinco para que todos los deseos tengan botón (hasta 25). Quitar dos
  veces seguidas ya no vuelve a añadir el deseo: `deseos.quitar` es idempotente. Se mantienen la cabecera con **◀ Secciones**
  y el aviso de qué hace el DM; sin deseos sale «No sigues ningún objeto».
- **DM de la lista de deseos**: el aviso de stock o bajada de precio se envía en Components V2 con los mismos datos que el
  embed anterior (título, objeto, precio con oferta tachada si toca y «Cómpralo en `/tienda`»), respetando `enviarAviso`
  (preferencias de `/avisos`, DMs cerrados y errores).
- **Compatibilidad**: los mensajes publicados en embed y los ids antiguos (`historial_*`, `mercado_deseos` y el desplegable
  `mercado_deseo_quitar_sel`) siguen funcionando y convierten el mensaje a V2 al pulsarlos; otra persona no puede usar los
  botones ni el desplegable de la lista.
- **Código, muestras, tests y documentación**: `src/paneles/tiendaExtras.js` (`buildDeseos` por filas) y
  `src/paneles/tienda.js` (`buildHistorialCompras` por filas), `src/discord/mensajes/tiendaDeseos.js` (`mensajeDeseo`),
  `src/systems/tiendaDeseos.js` (`quitar`), `src/perfil/tiendaExtras.js` y `src/adminPanel/catalogoExtras.js`; ampliado
  `scripts/muestra-tienda-paneles.js` con mis compras (con compras y vacía), mis deseos (con deseos y vacía) y los dos DM;
  nuevo `tests/tiendaComprasDeseos.test.js` (filas, paginación, quitar dos veces, desplegable antiguo, otra persona, DM V2,
  límites) y actualizados `tests/economiaFase7.test.js` y `tests/tiendaV2Limites.test.js`; actualizados
  `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (fase 2 completa, quedan fases 3 a 5: #1322-#1326) y
  `docs/planificacion/TAREAS.md` (T-175); sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`
  en verde (452 suites, 5403 tests).

## 2027-01-02 (🏷️ Mercado y gestionar objetos de la tienda por filas, #1320)

- **Mercado de `/tienda`**: cabecera dibujada nueva (con icono de etiqueta de precio) con la página y el resumen de
  ofertas; cada oferta va en su fila con nombre, precio, tipo, descripción, vendedor y caducidad y su botón **🛒 Comprar**
  (en las propias, **Tu oferta** desactivado), y abajo **◀ / ▶** y **📋 Mis ofertas**. Comprar avisa sin cobrar si la oferta
  ya se vendió o retiró y no cobra ni entrega dos veces al pulsar dos veces seguidas. **Mis ofertas** muestra cada oferta
  en su fila con **↩️ Retirar** (sin desplegable) y pagina de cinco en cinco (máximo 10), con **◀ Mercado** para volver;
  ninguna se queda sin botón.
- **Gestionar objetos**: la lista de **🎁 Gestionar** ya no corta en los 25 más recientes: lista todos los objetos del
  inventario en páginas de cinco, cada uno en su fila con **Elegir ▸**, con **◀ Inventario** y páginas, así que con más de
  25 objetos distintos se llega a cualquiera para regalarlo, venderlo o ponerlo en el mercado (también desde el
  **🎁 Gestionar** de abajo del inventario con filtros o en otra página). Las acciones de un objeto, elegir destinatario y
  las confirmaciones de regalo y venta pasan a filas V2 con los mismos textos y botones, y el doble clic no entrega ni paga
  dos veces.
- **Compatibilidad**: `/tienda` sigue siendo público y solo lo usa quien la abrió; los botones publicados
  (`mercado_ver_*`, `mercado_mias`, `mercado_gestionar`, `mercado_gestion_*`…) y los desplegables antiguos
  (`mercado_gestion_sel`, `mercado_retirar_sel`) siguen funcionando y convierten el mensaje a V2. El mercado responde antes
  de dibujar su cabecera, reutiliza el adjunto si no cambia y, si falla el dibujo, sale sin imagen con el texto.
- **Código, muestras, tests y documentación**: `src/paneles/tiendaMercado.js` y `src/paneles/tiendaGestion.js` (con
  `src/paneles/tiendaExtras.js` como fachada), `src/paneles/tiendaDibujo/iconos.js` con `iconoMercado` y
  `src/perfil/tiendaExtras.js` con las rutas nuevas y las antiguas; ampliado `scripts/muestra-tienda-paneles.js` con
  mercado con y sin imagen, mis ofertas, gestionar (lista, vacío y acciones) y las confirmaciones de regalo y venta; nuevo
  `tests/tiendaMercadoGestion.test.js` (filas, cabecera, paginación, doble clic, oferta vendida o retirada, otra persona,
  más de 25 objetos, gestionar con filtros, mensajes e ids antiguos, dibujo y límites V2) y actualizados
  `tests/tiendaExtrasUI.test.js`, `tests/tiendaInventario.test.js`, `tests/tiendaPortada.test.js`, `tests/tiendaV2.test.js`
  y `tests/tiendaV2Limites.test.js`; actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (fase 2 sigue con
  #1321-#1326) y `docs/planificacion/TAREAS.md` (T-174); sin migraciones. `nice -n 19 ionice -c 3 npm run check
  -- --maxWorkers=2` en verde (451 suites, 5393 tests).

## 2027-01-02 (🧾 Confirmación de compra con la ficha dibujada, #1319)

- **Confirmación y compra realizada de `/tienda`**: las dos pantallas enseñan la ficha dibujada del objeto con su
  nombre, su rareza y un dibujo según el tipo (arma, armadura, consumible, moneda, rol o coleccionable; si no se conoce
  el tipo o falta la rareza, el dibujo genérico y el color por defecto). Antes de confirmar se ven el precio, el stock,
  el efectivo y la política; los botones van en dos filas (**✅ Confirmar compra** arriba y **Cancelar** · **⭐ Seguir**
  abajo) y, con saldo insuficiente y banco, se añade **💵 Sacar del banco**, que vuelve a la misma confirmación con su
  imagen y el efectivo nuevo. La imagen del objeto del catálogo de `/paneladmin` (`item.imagen`) se conserva como
  miniatura junto al título para no perder ese dato. La compra realizada reutiliza la ficha del mensaje de confirmación
  si no ha cambiado.
- **Dibujo y respuesta**: nuevo `src/paneles/tiendaDibujo/objeto.js` (`dibujarObjeto` / `renderizarObjeto`), que recibe
  tipo, rareza y nombre y no depende de la tienda para que lo reutilice la ficha de subasta (#1323); `metaObjetoTienda`
  en `src/paneles/tiendaComun.js` lo conecta con el envío con imagen. La confirmación y la compra realizada responden a
  Discord antes de dibujar (`deferUpdate`), salen sin imagen si falla el dibujo o la subida y quitan el adjunto anterior
  al cambiar de pantalla; la compra cobrada se sigue enseñando (en un privado si falla la edición) sin repetirse. El
  candado de compra cubre también el dibujo y la edición, y los mensajes de confirmación ya publicados se convierten al
  pulsar sus botones. `pantalla()` de `src/paneles/perfil/pantallaV2.js` acepta `conservarTitulo` para no ocultar el
  título cuando la imagen no lo lleva dibujado.
- **Muestras, tests y documentación**: ampliado `scripts/muestra-tienda-paneles.js` con la confirmación normal, la de
  sin saldo con «Sacar del banco», la compra realizada, ambas sin imagen y una lámina con todos los tipos y rarezas;
  actualizados `tests/tiendaCatalogo.test.js`, `tests/tiendaV2.test.js` y `tests/tiendaDibujo.test.js`; nuevo
  `tests/tiendaConfirmacion.test.js` (ficha, precio/stock/efectivo, miniatura, sin saldo y vuelta de Sacar del banco,
  respuesta antes de dibujar con y sin fallo, doble clic con dibujo lento, otra persona, objeto agotado/borrado/cambiado
  de precio, rol que falla, mensajes publicados, cancelar sin adjunto colgando, fallo de dibujo o edición sin repetir el
  cobro y límites de V2 con textos largos); actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (fase 2
  sigue con #1320-#1326) y `docs/planificacion/TAREAS.md` (T-173); sin migraciones. `nice -n 19 ionice -c 3 npm run check
  -- --maxWorkers=2` en verde (450 suites, 5382 tests).

## 2027-01-02 (🎒 Inventario de la tienda por filas, #1318)

- **Inventario de `/tienda`**: cabecera dibujada con el total de objetos y cuántos se pueden usar, y cada objeto en su
  fila con cantidad, nombre, tipo, descripción y rareza, con **✨ Usar** en los usables y **🎁 Gestionar** en el resto
  (abre directamente las acciones de ese objeto: regalar, vender a la tienda o poner en el mercado). Abajo se mantienen
  filtros, **🔍 Buscar** y páginas, y **🎁 Gestionar** solo sale si la página tiene usables para poder gestionarlos.
  Se mantienen los botones `inv_*` publicados de `/inventario` y los mensajes antiguos se convierten al pulsarlos;
  `/tienda` sigue siendo público y solo quien la abrió puede usar sus botones.
- **Dibujo y respuesta**: nuevo `src/paneles/tiendaInventario.js` (el inventario sale de `src/paneles/tienda.js`, que se
  queda por debajo de 400 líneas) reutilizando `filaObjeto`, `metaCabeceraTienda`, `responderPantalla` e
  `iconoInventario`; `responderPantalla` espera la pantalla construida para usar un objeto después de diferir.
  `responderInventario` responde antes de dibujar (también al usar), reutiliza el adjunto si no cambia, quita el adjunto
  al pasar a una pantalla sin imagen y, si el dibujo falla, sale sin imagen con las filas y el texto. En
  `src/paneles/tiendaDibujo/iconos.js` la cabecera del catálogo lleva ya sus dos monedas junto al carro.
- **Muestras, tests y documentación**: ampliado `scripts/muestra-tienda-paneles.js` con el inventario con usables y no
  usables, sin usables, vacío y la cabecera del catálogo con monedas; nuevo `tests/tiendaInventario.test.js` (doble uso,
  objeto ya no disponible, otra persona, vacío/sin resultados, última página vacía, botones `inv_*`, respuesta antes de
  dibujar al abrir y al usar, respaldo sin imagen, reutilización y limpieza del adjunto, y límites de Components V2 con
  la página llena y textos largos) y actualizados `tests/parte7Tienda.test.js`, `tests/tiendaPortada.test.js` y
  `tests/tiendaV2.test.js`; actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (la fase 2 sigue con
  #1319-#1326) y `docs/planificacion/TAREAS.md` (T-172); sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (449 suites, 5366 tests).

## 2027-01-02 (🛒 Catálogo de la tienda por filas, #1317)

- **Catálogo de `/tienda`**: cabecera dibujada nueva con la página y el resumen de objetos y ofertas, y cada objeto en
  su fila con nombre, precio (oferta tachada y rebajada, o precio base si toca), descripción, tipo, rareza, stock y
  avisos, y su propio botón **🛒 Comprar** (en agotados, **Agotado** desactivado; el admin ve además `[#id]`). Se
  mantienen filtros, búsqueda, páginas, deseos y la vista de admin, y `/tienda` sigue siendo público. Comprar desde la
  fila abre la confirmación del objeto correcto también con filtros y en otra página; si el objeto se agota o se borra
  entre pintar y pulsar, avisa sin cobrar. Los botones ya publicados siguen funcionando y convierten el mensaje.
- **Dibujo y respuesta**: `metaCabeceraTienda` y `filaObjeto` en `src/paneles/tiendaComun.js` quedan reutilizables para
  #1318 y #1319; `src/perfil/tiendaRespuesta.js` generaliza `responderPantalla`/`responderCatalogo`. El catálogo
  responde a Discord antes de dibujar (`deferUpdate`/`deferReply`), reutiliza su adjunto si no cambia, quita la imagen
  anterior al entrar desde la portada y, si el dibujo falla, sale sin imagen con la página en texto.
- **Muestras, tests y documentación**: ampliado `scripts/muestra-tienda-paneles.js` con el catálogo lleno con oferta y
  agotado, filtrado sin resultados, sin imagen y vacío (las muestras imitan los emojis del payload); nuevo
  `tests/tiendaCatalogo.test.js` y actualizados `tests/tiendaPortada.test.js`, `tests/tiendaV2.test.js` y
  `tests/tiendaV2Limites.test.js` (página llena con nombres y descripciones largos cabe en 40 componentes y 4.000
  caracteres); actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (fase 2 sigue con #1318-#1326) y
  `docs/planificacion/TAREAS.md` (T-171); sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en
  verde (448 suites, 5353 tests).

## 2027-01-02 (🛒 Portada de la tienda por secciones, #1316)

- **Portada de `/tienda`**: el comando abre una portada corta con cabecera dibujada (título, detalle, nombre del
  servidor y puesto) y 🗂️ Secciones con una fila por sección —🛒 Catálogo, 🎒 Inventario, 🏷️ Mercado, 🧾 Mis compras y
  ⭐ Mis deseos—, su resumen de una línea y **Abrir ▸**, más `🎟️ Canjear código`. Desaparecen las pestañas de abajo;
  dentro de cada sección, **◀ Secciones** vuelve a la portada. Los botones de las pestañas ya publicados siguen
  funcionando y convierten el mensaje al pulsarlos. `/tienda` sigue siendo público y solo quien la abrió puede pulsar
  sus botones.
- **Dibujo y respaldo**: nueva base `src/paneles/tiendaDibujo/` sobre `src/systems/casino/dibujo.js` (fondo, marco,
  monedas, bolsa, iconos y cabecera) reutilizable por las siguientes pantallas. La portada responde a Discord antes de
  dibujar; si el dibujo falla, sale el texto con el título y las secciones, sin imagen. El botón **◀ Secciones** hace
  lo mismo y reutiliza el adjunto si no cambia.
- **Muestras, tests y documentación**: nuevo `scripts/muestra-tienda-paneles.js` para sacar la cabecera, la portada,
  la portada sin imagen y sin datos y las secciones abiertas en PNG y HTML; nuevos `tests/tiendaPortada.test.js` y
  `tests/tiendaDibujo.test.js`, y actualizados `tests/tiendaPanel.test.js`, `tests/parte7Tienda.test.js`,
  `tests/tiendaV2.test.js` y `tests/tiendaV2Limites.test.js` (la portada llena con nombres largos cabe en 40
  componentes y 4.000 caracteres); actualizados `src/commands/general/ayuda.js`, `docs/FUNCIONALIDADES.md`,
  `docs/SIGUIENTES_PASOS.md` (fase 2 empezada con #1316; quedan #1317-#1326) y `docs/planificacion/TAREAS.md` (T-170);
  sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (447 suites, 5342 tests).

## 2027-01-02 (🧙 Propuesta del Duende en Components V2, #1315)

- **Propuestas del Duende**: la propuesta de préstamo que el Duende hace en el chat, su resumen y los mensajes de
  cerrada (rechazada o caducada) salen en Components V2 con los mismos textos y botones ✅ Acepto / ❌ No, sin
  `content`, embeds ni menciones que notifiquen. Los paneles convierten su payload con `aV2`; las propuestas de reto y
  apuesta comparten esas funciones, así que también salen en V2. El envío mantiene las banderas V2 y de efímero. Los
  botones pasan por `interaccionV2` con `caerAPrivado`: una propuesta publicada antes del cambio se acepta una sola
  vez (doble clic incluido), solo por su destinatario (el `userId` de la propuesta), y si Discord no deja editarla, la
  pantalla se abre en un mensaje privado V2.
- **Muestras, tests y documentación**: nuevo `scripts/muestra-duende-economia.js` para sacar las propuestas y su
  resumen en HTML; nuevo `tests/duendePropuestaV2.test.js` y actualizado `tests/duendeEconomia.test.js`; actualizadas
  `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (fase 1 de la épica #1327 terminada; quedan las fases 2-5) y
  `docs/planificacion/TAREAS.md` (T-169); sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en
  verde (445 suites, 5329 tests).

## 2027-01-02 (🤝 Préstamos en Components V2, #1314)

- **Préstamos entre jugadores**: `/prestamo` (lista, ficha, pagar todo o una parte, formularios y errores) y el DM de
  propuesta salen en Components V2 con los mismos textos y botones. Los paneles convierten su payload con `aV2`
  (`allowedMentions` sin menciones) y recortan los campos largos de la lista para no pasar del límite del embed; todas
  las interacciones pasan por `interaccionV2` y, con `caerAPrivado`, si Discord no deja editar un mensaje publicado
  antes del cambio, la pantalla se abre en un mensaje privado (en un DM, un mensaje nuevo en el DM). Los botones,
  desplegables y formularios comprueban quién abrió el panel; los DM de propuesta antiguos no tienen dueño en la
  interacción y siguen funcionando solo para su destinatario; pulsar dos veces seguidas no cobra ni entrega dos veces.
- **Muestras, tests y documentación**: nuevo `scripts/muestra-prestamos.js` para sacar las pantallas, el DM y el
  formulario reales en HTML; nuevos `tests/prestamosV2.test.js` y `tests/prestamosV2Limites.test.js` y actualizado
  `tests/prestamosJugadores.test.js`; actualizadas `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y
  `docs/planificacion/TAREAS.md` (T-168); sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en
  verde (444 suites, 5322 tests).

## 2027-01-02 (🔨 Subastas en Components V2, #1313)

- **Subastas**: `/subastas` (lista de abiertas, mis pujas y mis subastas, ficha, elegir objeto y formularios) sale en
  Components V2 con los mismos textos y botones. Los paneles convierten su payload con `aV2` (`allowedMentions` sin
  menciones), todas las interacciones pasan por `interaccionV2` y, con `caerAPrivado`, si Discord no deja editar un
  mensaje publicado antes del cambio, la pantalla se abre en un mensaje privado V2. Los botones, desplegables y
  formularios comprueban quién abrió el panel, y pulsar dos veces seguidas no cobra ni entrega dos veces.
- **Muestras, tests y documentación**: nuevo `scripts/muestra-subastas.js` para sacar las pantallas y formularios reales
  en HTML; nuevos `tests/subastasV2.test.js` y `tests/subastasV2Limites.test.js` y actualizado `tests/subastas.test.js`;
  actualizadas `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-167); sin
  migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (442 suites, 5312 tests).

## 2027-01-02 (🛒 Tienda en Components V2, #1312)

- **Tienda**: `/tienda` y todos sus extras (catálogo, inventario, confirmación, historial, mercado, deseos, canjear y
  gestionar) salen en Components V2 con los mismos textos y botones. Los paneles convierten su payload con `aV2`
  (`allowedMentions` sin menciones); todas las interacciones pasan por `interaccionV2` y, con `caerAPrivado`, si
  Discord no deja editar un mensaje publicado antes del cambio, la pantalla se abre en un mensaje privado V2.
  `/tienda` sigue siendo público en el canal y `💵 Sacar del banco` repinta la confirmación en V2.
- **Muestras y documentación**: copiadas sin cambios las muestras aprobadas de `docs/planificacion/diseno/tienda/` y
  `scripts/muestra-tienda.js`; apuntada la épica #1312-#1315 en `docs/SIGUIENTES_PASOS.md` (siguen #1313 `/subastas`,
  #1314 `/prestamo` y su DM y #1315 propuesta del Duende) y actualizadas `docs/FUNCIONALIDADES.md` y
  `docs/planificacion/TAREAS.md` (T-166). Nuevos `tests/tiendaV2.test.js` y `tests/tiendaV2Limites.test.js`; sin
  migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (440 suites, 5303 tests).

## 2027-01-01 (🐳 Tope de memoria: 1 MB de swap para que no se pierda el límite, #881)

- **Stack de Portainer y compose local**: `memswap_limit` pasa de `1g` a `1025m` (1 MB de swap) con `mem_limit: 1g`.
  Comprobado el 2027-01-01: con `memswap_limit: 1g` en producción el cgroup tenía `memory.swap.max = max` (el
  contenedor usaba 213 MB de swap); en un contenedor recién creado con `1g` el cgroup daba `0`, pero systemd
  guardaba `MemorySwapMax=infinity`, probablemente porque lo reescribía. Con `1025m` el cgroup y systemd guardan
  `1048576`. Nuevo `tests/deployStacks.test.js` que falla si `memswap_limit` vuelve a ser igual a `mem_limit`.
- **Documentación**: actualizada la sección de `docs/DEPLOY.md` con cómo comprobar `memory.swap.max` tras redesplegar
  y la prueba T-73 de `docs/planificacion/TAREAS.md`. Sin migraciones. `npm run check` en verde.

## 2027-01-01 (🧪 Tests de /perfil sin depender de la fecha en que se ejecutan)

- **Tests**: `perfilEconomiaSubpantallas`, `perfilEconomiaSecciones`, `perfilPaseRankingsDibujo` y `perfilComparar` fijan el reloj a la fecha de sus datos (diciembre de 2026) con `jest.useFakeTimers`, dejando los timers reales donde no toca. Desde el 2027-01-01 fallaban al ejecutarse en otro mes o año porque usaban fechas fijas de diciembre de 2026 como si fueran el mes en curso; el código del bot no tenía el fallo. No se toca `src/` ni se rebaja ninguna comprobación. Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (437 suites, 5283 tests).

## 2026-12-29 (🧹 Limpieza: lógica repetida de avisos, comunidad y scripts, #1279)

- **CSV y comunidad**: `core/csv` reúne `protegerFormula` y `celdaCsv`; movimientos conserva `;`, BOM, saltos a espacio y su lista de prefijos, y apuestas conserva `,`, los saltos y `\r`. `duende/recuerdosAuto.propuestaParaDecidir` comparte las cuatro comprobaciones de propuesta pendiente de `resolver` y `puedeDecidir` (mismos textos; `resolver` lee el texto completo antes de editar). Se descartan #1189 y #1190: en encuestas y porras cambian los máximos (80 y 40), los mensajes y la limpieza de espacios, y unificar votos obligaría a SQL dinámico para tablas y columnas distintas sin ahorrar ni evitar divergencias.
- **Avisos**: `resumenAdmin.agrupar` comparte el agrupado de `errores` y `comandos` (campos `texto`/`comando`, regex, descarte ACL, números→`#` y corte 120; `usoComandos` sigue aparte). `publicacionSemanal` reúne `canalDeTexto`, `esLunesDesde` y `sinSolapar` para liga, clasificación semanal, ranking de Plex y resumen semanal de apuestas; cada flujo conserva su transacción, motivos, logs, el orden publicar → pagar/marcar y la liquidación de liga del 1 de julio.
- **Scripts**: `scripts/muestrasComun.js` comparte `prepararOutDir`, `esc`, `dato`, `aJson`, `json`, `archivosDe` (Buffer) e `imagenesDe` (data URL); `muestra-perfil` mide, guarda y anota con `medirYGuardar` (mismos campos de `medidas-*.json` y `console.log`); `muestra-casino` comparte `retoConMensaje` y usa `azarMuestra(7)` con la semilla 7 y la relectura de siempre; `muestra-perfil-paneles` define una vez las opciones de fuente de `renderAsync`. `systems/casino/gif.codificarFrames` comparte el codificador de los dos scripts de GIF con `omggif`, conservando `MAX_BYTES`, paleta y `loop:0`.
- **Pruebas y documentación**: nuevos `tests/csvComun.test.js`, `tests/publicacionSemanal.test.js` y `tests/casinoGifCodificar.test.js`, y un caso en `tests/ligaPronosticos.test.js` (si publicar falla no se paga ni se marca y el reintento paga una sola vez); actualizado `docs/SIGUIENTES_PASOS.md` (épica #1256 cerrada). Los scripts de muestras y GIF se ejecutaron con salida temporal y `DB_PATH=:memory:` (los GIF sin tocar los assets versionados) y la salida determinista coincide con la de antes; sin migraciones. Lint, formato y Jest equivalentes a `npm run check` con `npx` (esta máquina no tiene `bun`), con `nice -n 19 ionice -c 3` y `--maxWorkers=2`: en verde (437 suites, 5283 tests).

## 2026-12-29 (🧹 Limpieza: lógica repetida de paneles, envíos y admin, #1278)

- **Paneles**: `paneles/repintadoComun.crearRepintado` comparte el debounce de sonidos y voz con un estado propio por panel, `unref`, los mismos textos de log y el `_reiniciar` de voz conservando `dejarEscuchar`; `paneles/v2Comun` reúne `numeroFlags`, `tieneFlag`, `datoDe`, `contarEtiquetas` y `contarNodos` (respuestas conserva `BitField.has` solo para efímero; perfil ahora también visita `accessory`); `panelSonidos/categorias` comparte `opcionCategoria` y `selectorCategoria` con sus `snd_cat`/`snd_op_cat`; `perfil/logrosModales` exporta `sufijoFiltro`; `perfilDibujo/texto` exporta `EMOJIS`; `perfil/basicos.progressBar` sirve a encuesta y pase (10 bloques); `adminPanel/common.filaNavegacion` sirve a Comunidad y Tickets; presidencia usa `apuntarEnLog` de moderación; Plex usa `guildSettings.parseCsvIds`; `core/formato.parsearNumero` reúne el parseo de prestamo, subastas, carreras, poker y exchange.
- **Imágenes y dibujos**: `perfil/imagenBase` reúne `miembroDe`, `urlAvatar`, `entero`, `enteroPositivo` y `LIMITE_ANIMACION_MS` (economía admite negativos; logros recorta a ≥0) y lo usan también las imágenes de comparar, Plex, récords, recompensas, pase y personas; `systems/casino/dibujo` aporta `BORDE`, `recortar`, `tamanoJusto` y `defsFieltro` a carrera, bingo, torneo y póker, con los mismos SVG. En envíos, `salasComun.esperar` lo usan bingo y carreras (elecciones mantiene su copia para no añadir un require); `canalDe` se queda como estaba porque unificarlo añadiría requieres sin ahorrar ni evitar divergencias. En encuesta y pase se cambian las barras; encargos y logros ya no tenían barra tras el rediseño de `/perfil`.
- **Pruebas y documentación**: nuevos `tests/repintadoComun.test.js`, `tests/ayudasV2Comunes.test.js` y `tests/perfilImagenComun.test.js`, y casos en `tests/formato.test.js` (parsearNumero) y `tests/adminPanelCommon.test.js` (filaNavegacion); actualizado `docs/SIGUIENTES_PASOS.md` (épica #1256: #1278 hecho). Sin migraciones. Lint, formato y Jest equivalentes a `npm run check` con `npx` (esta máquina no tiene `bun`), con `nice -n 19 ionice -c 3` y `--maxWorkers=2`: en verde (434 suites, 5275 tests).

## 2026-12-29 (🧹 Limpieza: lógica repetida de Duende, Plex y pedidos, #1277)

- **Duende**: `miembroDe` vive en `services/duende/herramientas/base` y lo usan sonidos y voz; `conMencionesSeguras` y `MENCIONES_DUENDE` pasan a `core/menciones` para compartirlos entre el chat y `core/mensajes` sin ciclos; `services/duende/herramientasComun` reúne las declaraciones filtradas por canal (Plex y Seerr) y el bucle de ejecución de herramientas, conservando el orden de Live (`colgar_llamada` tras las básicas), su log «en voz en directo» y añadiendo `Object.hasOwn` en Live.
- **Resumen en directo**: `liveVoz/resumen` reutiliza `limpiar` de `resumenCanal`, así que también quita menciones de usuario o rol, canales y `@everyone`/`@here`; mismo tope de 1800 caracteres.
- **Plex y Seerr**: `repositorios/canalesPermitidos.controlCanalesPermitidos` centraliza las operaciones de lista y `isChannelAllowed` que repetían los dos clientes (altas sin retorno y lista vacía = sin restricción). En el panel de Plex, `pedirUsuario` y `pedirCanal` comparten los selectores de vincular/desvincular y de novedades/añadir canal con los mismos `customId`, textos, marcadores, límites y tipos de canal.
- **Logs**: `LOG_MAX_FILES` se define solo en `core/logger` y `core/lineasLog` lo importa, con la misma rotación y lectura.
- **Pedidos de Seerr**: `pedidosSeerr.avisarPedidos` comparte el recorrido de `avisarDisponibles` y `avisarRechazados`; se conservan `BASE`/`BASE_RECHAZOS`, los ids negativos de rechazos, el filtro y textos de cada aviso, el log «no sé de quién es» de disponibles, el aviso por envío de disponibles y que rechazados no loguee cada envío.
- **Pruebas y documentación**: nuevos casos en `tests/pedidosSeerr.test.js` (base e ids negativos de rechazos, aviso único), `tests/liveVoz.test.js` (nombre del prototipo como herramienta desconocida, orden de `colgar_llamada` y Plex solo en canal permitido) y `tests/duendeFase11.test.js` (limpieza del resumen en directo); actualizado `docs/SIGUIENTES_PASOS.md` (épica #1256: #1277 hecho). Sin migraciones. Lint, formato y Jest equivalentes a `npm run check` con `npx` (esta máquina no tiene `bun`), con `nice -n 19 ionice -c 3` y `--maxWorkers=2`: en verde (431 suites, 5259 tests).

## 2026-12-29 (🧹 Limpieza: lógica repetida de economía, tienda, cripto y cine, #1276)

- **Impuestos y premios**: `systems/impuestos/regla` reúne `TIPOS_EXCLUIDOS`, `PORCENTAJE_POR_DEFECTO` e `impuestoConTramos` sin cargar `core/db`; `impuestos/tramos` y `premios/calculo` lo usan (mismos tramos, redondeo hacia abajo y regla general del 5 %). `semanaDe` y `temporadaDe` se quedan donde estaban.
- **Tienda**: `systems/objetos.filtroCategoriaRareza` comparte el filtro SQL de categoría y rareza del catálogo y del inventario.
- **Cine y recomendaciones**: `paneles/sugerenciasComun` comparte las líneas «Porque …» y la fila 📥 `recomendar_pedir_*`; se conservan títulos, colores, footers, «visteis»/«viste», el recorte 30/80 y la fila «quiero ver» solo en las recomendaciones.
- **Cripto**: `mercado.tenenciaTtcl` es la única lectura de la tenencia de TTCL (operar, cartera, órdenes, perfil y estadísticas); `mercado.limitesCompra` y `limitesVenta` leen límites y comisiones con la semántica del mercado (mínimo 1, máximo ≥ mínimo, comisión ≥ 0) para panel, órdenes, perfil y ejecución, con los mismos mensajes. Con una comisión negativa en los ajustes, el panel muestra 0 %, como ya aplicaba el mercado.
- **Botón ◀ Economía**: `perfil/secciones.botonVolverEconomia` sirve a Economía y a las seis subpantallas; conserva `perfil_ecosec_*`, `perfil_eco_*` y la ruta antigua `dinero_panel` sin cruzarlas.
- **Pruebas y documentación**: nuevo `tests/criptoComunes.test.js` (tenencia de TTCL, límites y comisiones normales y con comisión negativa, mínimo 0 o vacío y datos guardados) y casos nuevos en `tests/impuestos.test.js`, `tests/premiosAutomaticos.test.js`, `tests/recomendaciones.test.js` y `tests/tiendaPanel.test.js`; actualizado `docs/SIGUIENTES_PASOS.md` (épica #1256: #1276 hecho). Sin migraciones. Lint, formato y Jest equivalentes a `npm run check` con `npx` (esta máquina no tiene `bun`): en verde (431 suites, 5255 tests).

## 2026-12-29 (🧹 Limpieza: lógica repetida de perfil, pase y niveles, #1275)

- **Niveles**: `xp/rankingMes` expone `getTopMes` y `puestoMes` con el SQL común de los rankings mensuales; `getTopXpMes`/`puestoXpMes` y `progreso.getTopVozMes`/`puestoVozMes` los usan conservando alias (`xp`, `voz_segundos`), `HAVING SUM(...) > 0`, desempate por `userId` y filtro de `presentes`.
- **Pase y perfil**: `pase/avisos.sinCobrar` reutiliza `recompensas.nivelesPendientes` (niveles como número, tope `NIVEL_MAX` y ya cobrados fuera); `economiaCampos.avisoPocosDias` comparte el aviso de pocos días de `economia.js` (conserva el salto de línea inicial), `economiaCampos.lineasEvolucion` y `perfil/embeds.js` (`diasConDatos`/`totalDias`).
- **Panel de recompensas**: `adminPanel/niveles/recompensas` comparte `nivelValido`, `idRolValido` y `guardarRecompensa` (guardado, auditoría con `auditar` y respuesta); se conservan los textos exactos (incluido «Datos inválidos.» en la búsqueda), `via: "search"`, los customId de los 5 modales y los ids de los selectores.
- **Sin unificar**: el recorrido por `xp_users` de `encargos.js` y `pase.js` (#1181) y el resolver del objetivo de `duendeAcciones.js` (#1231) se quedan como estaban: sacar un helper costaría más líneas que las copias que ahorra, sin riesgo de que diverjan. El botón duplicado de comparar (#1217) ya no existe tras el rediseño de `/perfil`: solo queda «⚖️ Comparar con otra persona» en `comparar.js` y el «⚖️ Comparar» de la fila de Progreso es otra pieza.
- **Pruebas y documentación**: casos nuevos en `tests/perfilRankingMes.test.js` (empates y `HAVING` en XP y voz, con el puesto), `tests/paseFase5.test.js` (tope de 20 y cobrados en el aviso), `tests/perfilEconomiaSecciones.test.js` (líneas de evolución con pocos días) y `tests/adminRecompensasPanel.test.js` (auditoría con y sin `via: "search"` y nivel inválido de la búsqueda); actualizado `docs/SIGUIENTES_PASOS.md` (épica #1256: #1275 hecho). Sin migraciones. Lint, formato y Jest equivalentes a `npm run check` con `npx` (esta máquina no tiene `bun`): en verde (430 suites, 5247 tests).

## 2026-12-29 (🧹 Limpieza: lógica repetida de casino y juegos, #1274)

- **Casino y retos**: `systems/casinoBloqueo` reúne autoexclusión y límite de pérdidas en el orden de cada sitio (en bingo la autoexclusión va antes de la sala y el límite dentro de la transacción; en póker el límite sigue después de validar el importe); `retos/comun.errorDeCobro` traduce `SinBloqueo`/`SinEfectivo` conservando los textos propios de contraoferta y los avisos de carrera; `activeGames.devolverPartida` comparte devolución, apunte y borrado con `reembolsarPendientes` en una sola transacción; `casinoDatos.estadisticasCasino` consulta y calcula una vez estadísticas y por juego (cada pantalla conserva su formato); `casinoTransactions.registrar` comparte el alta de póker y torneos.
- **Juegos y admin**: `respuestas.duenoDelMensaje` unifica el control de dueño del mensaje en retos, juegos y tienda con los mismos textos, flags y fuente (`interaction` o `interactionMetadata`); `juegos/retos/publicar.publicarReto` comparte update, followUp y guardado entre publicar y revancha; `blackjackVista.clasificarSplit` unifica la clasificación de victorias/empates del split; `systems/casino/ppt.EMOJI` es el único mapa de emojis de gestos; `adminPanel/settings/casinoJuegos` deriva de `JUEGOS_CASINO` los campos, ids `bj/slots/...` y nombres de los formularios y del panel.
- **Pruebas y documentación**: caso nuevo en `tests/casinoTransactions.test.js` (reembolso de partidas activas en una sola transacción: si falla una no cambia nada) y en `tests/retos.test.js` (dueño por `interactionMetadata` y aviso efímero igual); actualizado `docs/SIGUIENTES_PASOS.md` (épica #1256: #1274 hecho). Sin migraciones. Lint, formato y Jest equivalentes a `npm run check` (esta máquina no tiene `bun`): en verde (430 suites, 5242 tests).

## 2026-12-29 (🧹 Limpieza: lógica repetida de sonidos y voz, #1273)

- **Sonidos**: `sonidos/sonidoPersona` parametriza la tabla de entrada y salida (fila, elección, presencia y enfriamiento; `alEntrar` sigue esperando 1 s y rechequeando y `alSalir` no, sin unificar las dos funciones); `sonidos/alta` comparte el alta en base y fichero con vuelta atrás de sonidos y propuestas; `silencioDe` pasa a `sonidos/silencio`; `sonidos.js` reutiliza `validarArchivo` al reemplazar y `motivoNoCabe(..., exceptoId)` al renombrar; «Sonando ahora» vive en `panelSonidos/estado` (el panel sigue cayendo a «Último» y MyInstants no); `sonidosAjustes` exporta `filaVolver` y `responder` para `adminPanel/sonidos`.
- **Voz**: `vozPendientes` reúne el mapa temporal, caducidad, token y copias de voz/sonido de `vozPrueba` (30 pendientes, limpia al obtener), `vozSonido` (50, comprueba en la condición) y `vozUltima` (por servidor); `vozComun` comparte `idValido` y `claveDe` entre diccionario y frases (que siguen filtrando por `userId`); `edgeTts` exporta `vozValida` y `nombreVozCatalogo`; `entrarVoz` comparte la entrada al canal de presencia y reproducción; `paneles/voz/encolar` comparte `avisar` y `encolar` en Repetir, Probar, Frases y Decir; `selectorCanalVoz` sirve el selector de canal de `conexion`, `guardia` y `duendeGuardia`; `services/wav` escribe una sola cabecera WAV de 44 bytes para Gemini TTS y STT.
- **Textos sin menciones**: `panelSonidos/v2` reúne `limpio` y `quienDe` (con respaldo configurable, `""` en acciones) y se usa `quitarMenciones` en panel y MyInstants; sin cambios visibles en textos, componentes, `customId`, flags ni bytes WAV.
- **Pruebas y documentación**: nuevo `tests/sonidosVozComunes.test.js` (vuelta atrás de disco, caducidad y topes, ids de voz, cabecera WAV, encolado, selector de canal, «Sonando ahora», enfriamiento de entrada/salida), casos en `tests/sonidos.test.js` (parar mientras entra destruye su conexión al momento y no se lleva la de otra sesión; fallo de Ready con un solo destroy y sin cortar la conexión de /voz) y comprobación de la cabecera WAV guardada en `tests/sttCobertura.test.js`; actualizado `docs/SIGUIENTES_PASOS.md` (épica #1256: #1273 hecho). Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (430 suites, 5241 tests).

## 2026-12-29 (🧹 Limpieza: lógica repetida de apuestas, #1272)

- **Cuota y partido abierto**: `mercados` reúne `COLUMNA_1X2`, `ELECCIONES_1X2`, `cuotaGuardada` y `cuotas1X2` para la decisión 1X2/mercado/marcador exacto de `apostar`, `combinadas`, `misJugadas`, `cashout`, el panel del exchange y las alertas; `directo.sinEmpezar` unifica el partido abierto y sin empezar de alertas de cuota, cancelar combinada, exchange, alertas y favoritos, y sigue cerrando al empezar aunque `ODDS_DIRECTO=1` (`cashout` mantiene su comprobación de solo estado). `sistemas` usa `combinadas.cuotaTotal` en vez de repetir el redondeo.
- **Quiniela, combinadas y recordatorios**: `misJugadas` exporta `REEMBOLSADA` para el `beneficioEntre` del ranking, usa `limpiar` en `estadisticasCombinadas` y `combinadas` reutiliza `SIN_EFECTIVO` de `quinielaReglas`; `recordatorios` hace un solo barrido del primer servidor activo para minutos y horas de quiniela (mismos topes 5–1440 y 0–72); el ranking comparte `ACIERTO_SQL` y `aciertoDe` sin redondear. Las listas de columnas de `apuestas_partidos` (#1196) se dejan como estaban: son proyecciones distintas y unificarlas cambiaría las filas de cada consulta.
- **Pruebas y documentación**: nuevo `tests/apuestasComunes.test.js` (partido abierto/empezado con `ODDS_DIRECTO=1`, `cashout` en directo, cuota 1X2/mercado/marcador exacto desde cada módulo, desempate por acierto y quiniela devuelta) y casos nuevos en `tests/combinadas.test.js` y `tests/avisosApuestas.test.js` (`SIN_EFECTIVO` y primer servidor activo con el mínimo de 5 minutos); actualizado `docs/SIGUIENTES_PASOS.md` (épica #1256: #1272 hecho). Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (429 suites, 5223 tests).

## 2026-12-29 (🧪 Tests: helpers V2 compartidos, #1271)

- **Un solo lector V2 en los tests**: 19 tests de `panelSonidos` y `voz` usan `json`, `children`/`filas`, `textosDirectos`, `botonesDirectos`, `selects`, `controles` e `idsDirectos` de `tests/helpers/v2.js` en vez de sus copias locales; también `tests/vozRepintado.test.js`, que tenía su propio `textos` con el `json` en línea. Sin cambios en lo que leen: las aserciones de orden, recuento y negativas siguen igual.
- **Ayudantes directos**: `tests/helpers/v2.js` añade `textosDirectos`, `controles`, `botonesDirectos` e `idsDirectos`, que solo miran los hijos directos del contenedor y las filas de primer nivel, como hacían las copias locales; los ayudantes que ya había (`botones`, `ids`, `texto`) siguen recorriendo anidados y `accessory`. Nuevo `tests/helpersV2.test.js` cubre directos frente a anidados y accesorio.
- **Se dejan como estaban**: `tests/casinoSalas.test.js`, `tests/conversacionGratis.test.js`, `tests/vozDiccionario.test.js` y `tests/vozGuardarSonido.test.js`, que solo repetían la línea de `json` y no ahorraban nada (sus otros lectores son propios: `secciones`, `boton`, `buscarComponentes` y el `botones` recursivo).
- **Documentación**: actualizado `docs/SIGUIENTES_PASOS.md` (épica #1256: #1271 hecho). Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (428 suites, 5218 tests).

## 2026-12-29 (🧹 Limpieza: texto, fechas, enteros y barajado en un sitio, #1270)

- **Texto**: `src/core/texto.js` reúne `normalizarTexto` (minúsculas y sin tildes, con opciones de signos, espacios y locale), `limpiarTexto`, `limpiarParrafos` y `validarTexto`. Lo usan vitrina, logros, silencio, favoritos de apuestas (sin depender de retos, helper en core), partidos de retos, recomendaciones, apodos, fichas de Plex, diccionario y frases de voz, sonido delante, sugerencias, tickets, encuestas, retos, presentaciones, candidatos, poderes, ayuda, la herramienta de sonidos y la búsqueda de sonidos. Se conservan las variantes: sugerencias y tickets mantienen dos saltos, los demás colapsan; solo retos bloquea `@everyone`/`@here`; el texto del programa electoral no colapsa espacios; `apuestas/marcador.golesValidos` se queda como estaba porque es otro parser.
- **Fechas y meses**: `src/core/fechas.js` con `MESES`, `fechaCorta`, `rangoSemana`, `fechaConAnio`, `diaValido` y `mesAnterior`; `inicioDiaMadrid` en `core/zonaMadrid.js`. `plexWrapped` y `resumenMensual` comparten `mesAnterior`; rankings, semanales, cumpleaños, trofeos de Plex y calendario comparten meses y fechas cortas. Las fechas y horas de Madrid pasan por `zonaMadrid` en rachas (`madridDateStr` sigue exportada), cine, trofeos con fechas, tono, backups, calendario, estadísticas, cuotas, límites, ranking de apuestas, pase, eventos de TTCL, cartera de apuestas y `plexTrofeos/{datosVistos,sociales}` (sin `require` diferido: se quitan los 4 ciclos de `plexTrofeos` y la lista baja de 6 a 2).
- **Números y azar**: `src/core/numeros.js` (`enteroEnRango` y `enteroEnRangoODefecto`) en depósitos, seguro antirrobo, préstamos entre jugadores, subastas y torneos, con la misma semántica de defecto o predicado; `src/core/azar.js` (`barajar`) en rasca, adivinar (con `rng` opcional), bingo, carreras y sorteos, con la misma secuencia fija.
- **Pruebas y documentación**: nuevo `tests/ayudasComunes.test.js` (texto vacío/nulo, bordes de longitud, cambios de hora, enero, bisiestos, enteros en rango y secuencia fija comparada con la de antes en los cinco barajados); actualizados `docs/planificacion/CICLOS.md`, `docs/planificacion/ciclos-permitidos.json` y `docs/SIGUIENTES_PASOS.md`. Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (427 suites, 5214 tests).

## 2026-12-29 (🧹 Limpieza: ayudas comunes de botones, respuestas, paginación y auditoría, #1269)

- **Una sola ayuda por patrón**: `avisoRapido` y `responderAlOrigen` (editar el mensaje o contestar en privado, con `estricto` para el `isFromMessage?.() === false`) en `discord/respuestas.js`; `ts` y `recortar` en `core/formato.js`; `efimero` de `discord/respuestas` en los antiguos `privado`/`efimero` locales (el de `duendeDiccionario` conserva `allowedMentions`); `auditar` en `adminPanel/common.js`; `boton`/`fila` y `separador` de `paneles/v2Comun`; `paginaDeLista` admite `tamano` y `base` y se exporta `paginaValida` en `paneles/menuPaginado.js`.
- **Dónde se reutilizan**: las copias de `src/perfil/`, `src/paneles/` (incluidos `perfil/`, `voz/`, `plex*`, `subastas`, `tienda`, `cripto`, `casinoComun`/`casinoSalas`, `conectar` y `duendeAcciones`), `src/panelSonidos/` (lista, favoritos, MyInstants, v2), `src/commands/` (perfil, tienda, ayuda, recordar, imágenes) y `src/adminPanel/` (20 ficheros, con `sistemaExtras` sumando el import de `common`). La paginación también cubre `adminPanel/{catalogo,audit,niveles/recompensas}`, `perfil/{logros,vitrina,compararLogros}`, `plexListas` y `cripto/historial`. Sin cambios para quien usa el bot: mismos textos, embeds, flags, `allowedMentions`, `customId`, recortes, tamaños de página, bases 0/1 y filas de `admin_audit`.
- **Qué se deja y por qué**: `panelSonidos/v2` conserva su `separador` (cruza de carpeta y no compensa) y `boton`/`fila` propios; `core/mensajeCitado.recortar` corta con otro contrato (`max` + «…», para el prompt); `systems/vozDiccionario.recortar` corta por palabra; los recortes de `perfilDibujo/texto`, `paneles/v2.recortarTexto` y `perfil/pantallaV2.recortarTextoLargo` van por píxeles, líneas o code points; `juegos/apuestas/exchange.privado` no es un `efimero` simple; `adminPanel/elecciones` mantiene un envoltorio de una línea para su prefijo; `paneles/economia` pagina en SQL sin ajustar página y se queda como estaba; `tiendaExtras` conserva `mercado.listar`. Las variantes de `recortar` con `|| ""` pasan a `String(valor ?? "")` sin cambiar el resultado con los datos reales.
- **Pruebas y documentación**: tests nuevos `tests/formato.test.js`, `tests/respuestasComunes.test.js` y `tests/adminPanelCommon.test.js`, y casos nuevos de `tamano`, `base` y `paginaValida` en `tests/menuPaginado.test.js`; actualizados `docs/SIGUIENTES_PASOS.md` (épica #1256: #1269 hecho). Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (426 suites, 5199 tests).

## 2026-12-29 (🧹 Limpieza: código sin uso en paneles, comandos y juegos, #1268)

- **Paneles y sonidos**: quitados los cinco reenvíos de `paneles/voz/acciones` (referencias directas; los spies de `vozProbar` siguen), el `abrirModal` de una línea de `panelSonidos/opciones/buscar`, `vozParaLanzar` de `paneles/voz/frases`, los envoltorios `abrirMyInstants`/`abrirOpciones` de `panelSonidos/acciones` (referencias directas), el alias `alCambiar` de `panelSonidos/repintado`, las reexportaciones sin uso de `panelSonidos/panel` (`PANEL_ANTIGUO`, `ORDENES`, `ordenValido`) y el alias `eleccionTexto` de `paneles/misJugadasCancelar`. Quitada la reexportación de `esMensajePrivado` en `perfil/ajustesComun`.
- **Casino, cripto y juegos**: borrado el ranking embebido muerto `embedRankingCasino`/`lineaRankingCasino` de `paneles/casino`; `getSaldo` de `paneles/casinoComun` pasa a ser `casinoTx.obtenerSaldo` directo; `paneles/cripto/index` expone solo `PESTANAS`, `fmtMonedas` y `avisoTexto` de `comun`; `responderConImagen` delega en `responderConImagenDetalle` (misma firma y `null` de error); `cuerpoEdicion` de `envios/salasComun` se sustituye por `edicionV2`; quitado el envoltorio `confirmarApuesta` de `juegos/apuestas/partido` y `apuestas.js` usa `payloadApuestaRegistrada`.
- **Restos del rediseño de /perfil**: `paneles/encargos` sin `barra`; `buildAjustes` y `buildCumpleanos` sin la aceptación de opciones en el hueco de `aviso`; quitadas de `src/paneles/perfil/` y `src/perfil/` las exportaciones sin consumidor y las declaraciones muertas del rediseño (`camposDetalles` y `NOMBRES` en `detalles.js`, `nombreVisible` en `comparar.js`, `botonTarjeta` en `tarjeta.js`, `MEDALLAS` en `basicos.js`, `conEfimeroV2` en `respuestaV2.js`, `avisoRapido` en `perfilAntiguo.js`, `PREFIJO_PENDIENTE` en `vitrinaBotones.js`, y los exports internos de imágenes, rankings, secciones, logros, vitrina y pantallas). #1144 (`MEDALLAS` en `rankingsContenido.js`) ya no existía desde el rediseño; se quitó la de `basicos.js`, también sin consumidores.
- **Pruebas y documentación**: `tests/casinoEdicionV2.test.js` cubre el valor devuelto de `responderConImagen` (mensaje y `null` al fallar); actualizado `docs/SIGUIENTES_PASOS.md` (épica #1256: #1268 hecho). Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (423 suites, 5182 tests).

## 2026-12-29 (🧹 Limpieza: código sin uso en sistemas, servicios y admin, #1267)

- **Sistemas y apuestas**: quitados los reenvíos sin valor de `cripto/mercado.getUserSaldo` (el panel de operar usa `dinero.efectivo`), `xp/config.registrarMensaje` (la transacción se exporta directa), `xp/progreso.getVozMes` (alias del export a `vozDiaria.resumenMes`) y `apuestas/misJugadas.maximoDelPartido` (la cartera llama a `mercados.maximoPorMarcador`, y su test usa ese destino). Se conserva `tienda.saldoDe`: es la API de saldo gastable que usan tres llamadores de paneles, comandos y `/perfil`, y quitarla les obligaría a importar `dinero` para lo mismo. Quitados `yaApostoQuiniela` del repositorio de apuestas (se mantiene el de `systems/apuestas/quinielas`), el reenvío `cifrasDeLaSemana` de `resumenSemanal` (llama a `beneficioEntre`) y los nodos escritos a mano de moderación y calendario en `guildSettings/valores` (ahora `nodoPlano`).
- **Panel de administración**: inlineados los adaptadores de `sorteosAcciones` en `settings/botones` (mismos `customId`) y borrado el módulo; `vista(build)` en `common.js` sustituye las 12 acciones que solo repintaban en `settings/botones` y `plex/botones` (sin exportar `accionHome`); `consultarPendientes`/`consultarQuinielas` llaman directo al repositorio; `handleVolver` queda dentro de `handlePerfilesButton` con la regex; `handleSistemaModal` es el alias de `handleAlertasModal`; `buildRolesGordos` comparte el mapa de roles con `textoRolesGordos` sin releer ajustes; `horaDelDia` usa `hora`.
- **Arranque y pruebas**: un solo log de «Conectado como» (servidores y comandos en una línea) en `src/index.js`. Tests nuevos para volver en perfiles, las vistas que solo pintan y sorteos en `adminAjustesBotones` y el modal de Sistema en `alertas`; `tests/carteraApuestas.test.js` usa `mercados.maximoPorMarcador` y `tests/repositorios.test.js` suelta `yaApostoQuiniela`. Actualizado `docs/SIGUIENTES_PASOS.md` (épica #1256: #1267 hecho, sigue #1268).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (423 suites, 5181 tests).

## 2026-12-29 (💰 /perfil: las subpantallas de Economía en bloques y filas, #1263)

- **📜 Movimientos**: la gráfica arriba, `Página x de y · N movimientos`, la lista en líneas pequeñas, los desplegables de tipo y `◀ ▶ ◀ Economía · 📤 Exportar` (solo en tu perfil). Lo que pinta la gráfica (cambio neto, fechas y aviso de pocos días) no se repite en texto; sin imagen sí sale. **🏪 Negocios** separa `### 🏪 Tus negocios`, `### 📊 Tu dinero` y la capacidad de hoy, con el desplegable de comprar o vender y `🧼 Depositar dinero negro · ◀ Economía · ℹ️`. **🛡️ Seguro antirrobo** muestra estado, prima, límites y dinero gastable con `🔁 Renovar seguro · ◀ Economía · ℹ️`. **📈 Depósito** deja `### 🪙 Límites` (límites y banco) y los plazos como botones, sin repetirlos en texto; en curso muestra `### 📈 Depósito en curso` (importe, interés, vencimiento y plazo) con `❌ Cancelar depósito`, y la confirmación mantiene las cantidades a la vista antes de cancelar. **🛡️ Límite de pérdidas** muestra `### 🛡️ Tu límite` con límite, perdido del periodo y cambio pendiente y `✏️ Poner o cambiar · 🗑️ Quitar · ◀ Economía · ℹ️`. **📋 Encargos** muestra un bloque por encargo (dificultad, premio y progreso, sin barra ASCII) con `◀ Economía · ℹ️`. **📨 Invitaciones** separa `### 📊 Resumen`, `### 🎁 Recompensa`, `### 👥 Tus últimos invitados` y `### 🏆 Los que más invitan`, con `◀ Economía · ℹ️`.
- **ℹ️ privado y origen**: las explicaciones largas de Negocios, Seguro, Depósito, Límite, Encargos e Invitaciones se atienden en privado con `atenderInfo` (`src/perfil/perfilBotones.js`); el `◀ Economía` y las acciones conservan `_sec_<sección>` (también al paginar, filtrar, comprar o vender, depositar, renovar, confirmar o cancelar) y los ids antiguos sin sufijo siguen funcionando. El perfil ajeno y la economía oculta se comportan igual que antes y los movimientos largos, negocios, encargos e invitados caben en 40 componentes y 4.000 caracteres sin repetir `customId`.
- **Piezas y pruebas**: cambios en `src/paneles/{economia,economiaSecciones,negocios,seguroAntirrobo,deposito,limitePerdidas,encargos,invitaciones}.js`, `src/perfil/{dinero,dineroComun,dineroVolver,encargos,invitaciones,perfilBotones}.js`. Nuevo `tests/perfilEconomiaSubpantallas.test.js` (las siete pantallas, información privada, origen en cada acción y tras paginar/confirmar/cancelar, doble pulsación sin cobrar dos veces, botones antiguos, economía oculta y perfil ajeno, peor caso de 40 componentes y 4.000 caracteres con movimientos e invitados largos) y expectativas actualizadas en los tests de economía, límite, seguro, depósito, encargos, invitaciones y `/perfil`. Muestras regeneradas en `/var/tmp/dev/muestras-perfil-1076/` (todas las pantallas de `/perfil`, incluidas `06-movimientos`, `20-encargos`, `21-limite`, `22-limite-sin`, `23-negocios`, `24-seguro`, `25-deposito`, `26-deposito-activo`, `27-deposito-confirmar` y `48-invitaciones`) y `todas.html` autocontenido con las 235 imágenes en JPEG base64. Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-165; todas las pantallas de #1076 hechas).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (423 suites, 5178 tests).

## 2026-12-29 (📊 /perfil: las subpantallas de la ficha en secciones, #1262)

- **📊 Más detalles** pasa a una portada con **🗂️ Secciones** y tres filas con **Abrir ▸**: **📈 Progreso** (XP total, logros, premios semanales y XP de los últimos 30 días), **🎁 Ventajas** (las activas y las del siguiente nivel en bloques separados) y **🕒 Hitos y ritmo** (últimos hitos, ⏳ a tu ritmo solo en tu perfil y el evento ⚡ de XP si lo hay). Cada sección lleva **◀ Secciones** y conserva el origen `_sec_<sección>`; los botones antiguos siguen abriendo la portada.
- **📊 Récords**: imagen, **ℹ️** privado (explicación en privado), pestañas y **Más**; con imagen no repite las cifras en texto (sin imagen sí sale) y muestra el mensaje de vacío cuando toca. **🎭 Recompensas**: imagen de la escalera y `### 🔑 Roles y permisos`, sin la escalera en texto; sin imagen sale el texto completo. **🍿 Plex**: cuenta, `### 📺 Series y logros`, `### 🔥 Récords` y `### 🎯 Te falta poco` separados, sin repetir lo visto ni los porcentajes de idioma y con el detalle de VOSE y sin subtítulos en letra pequeña; oculto y sin vínculo, una línea; sin imagen sale el texto completo. **⚖️ Comparar**: un bloque por persona con rango y puesto, XP total y lo que falta, voz del mes, economía y Plex; el aviso de ocultos y los botones conservan `_sec_<sección>`; sin imagen sale el texto completo. Lo que pinta la imagen no se repite en texto y nada de lo que se veía o hacía antes se pierde; los datos ocultos y el perfil ajeno respetan la privacidad de siempre.
- **Piezas y pruebas**: cambios en `src/paneles/perfil/{detalles,records,ficha,comparar}.js`, `src/perfil/{perfilBotones}.js` y `src/commands/progresion/perfil.js`, y nuevas muestras en `scripts/muestra-perfil-paneles.js` generadas en `/var/tmp/dev/muestras-1262/`. Nuevo `tests/perfilSubpantallasRediseno.test.js` (secciones de Más detalles con origen, Récords con ℹ️ privado y respaldo, Recompensas, Plex con idiomas y detalle, Comparar con datos ocultos, peor caso de 40 componentes y 4.000 caracteres con nombres e ids largos, muchas ventajas, hitos, roles, logros y Plex, doble pulsación y otra persona) y expectativas actualizadas en los tests de /perfil y Plex afectados. Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-164).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (422 suites, 5165 tests).

## 2026-12-29 (⚙️ /perfil: el menú Más en filas y secciones, #1261)

- **⚙️ Mis ajustes por secciones**: pasa a una portada con **🗂️ Secciones** y dos filas con **Abrir ▸**: **🔔 Avisos y privacidad** (los cuatro interruptores en su desplegable, **🔔 Avisos por DM** con su resumen y **⭐ Privacidad de reseñas de Plex**) y **🎨 Perfil y lo personal** (Color de nombre, Tarjeta, Presentación, Cumpleaños y Equipos favoritos, cada uno en su fila con su botón y su valor actual). La portada no repite las etiquetas del desplegable; **◀ Secciones** vuelve a ella y las subpantallas conservan su origen `_sec_<sección>` para volver a la sección abierta. Los botones y el desplegable antiguos siguen funcionando.
- **🔔 Avisos por DM**: `🔔 N de 31 encendidos` y una línea por aviso con su estado (🟢/⚪) y su nombre, sin el detalle, que va en la descripción de las opciones de los desplegables; `🌙 No molestar · ⚙️ Mis ajustes · ℹ️` (explicación privada). Se pueden apagar y encender los 31 y el estado sigue a la vista sin pasar de 4.000 caracteres.
- **📌 Pendiente, ⭐ Equipos, 🎂 Cumpleaños, 🎨 Color y 🖼️ Tarjeta**: Pendiente usa un bloque por cosa (sin cobrar, /trabajar, encargos, misiones y racha) y «Solo informa»; Equipos separa `⭐ Tus equipos` y `📅 Próximos partidos`, con desplegable para dejar de seguir, `➕ Seguir equipo · ⚙️ Mis ajustes · ℹ️` y la búsqueda con su desplegable de resultados; Cumpleaños separa el tuyo y los próximos del servidor, con `📝 Cambiar · 🗑️ Borrar · ℹ️ · ⚙️ Mis ajustes`; Color y Tarjeta dejan una línea y el desplegable, con `✅ Confirmar · ↩️ Cancelar` en las vistas previas y el ℹ️ de Tarjeta en privado. Los nombres muy largos de equipos se recortan en la pantalla y las secciones no pierden datos.
- **Piezas y pruebas**: cambios en `src/paneles/perfil/{ajustes,pendiente,equipos,cumple,color,tarjeta,secciones}.js`, `src/paneles/avisos.js`, `src/perfil/{ajustes,avisos,equipos,cumple,presentacion,perfilBotones}.js` y `src/commands/progresion/perfil.js`. Nuevo `tests/perfilMasRediseno.test.js` (secciones, interruptores, los 31 avisos encendidos y apagados, origen `_sec_*`, ℹ️ privado, peor caso de 40 componentes y 4.000 caracteres con avisos, equipos y resultados largos, cumpleaños y ajustes, doble pulsación, otra persona, ids antiguos) y expectativas actualizadas. Nuevas muestras en `scripts/muestra-perfil-paneles.js`, generadas en `/var/tmp/dev/muestras-1261/` (`30`, `30b`, `30c`, `30d`, `30e`, `31`, `31b`, `28`, `29`, `32`, `33`, `35`, `36`, `38` a `41`, `49` a `52`, `66` a `68`). Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-163 y fila índice de T-161).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (421 suites, 5157 tests).

## 2026-12-29 (🛡️ /perfil: Pase por secciones, #1260)

- **Resumen**: la imagen del camino va arriba y debajo quedan `### 🎁 Cobrado` (`N niveles · M 🪙` o «Nada todavía.») y `### 🔥 Racha` separados; se deja de repetir en texto el nivel, la XP y la próxima recompensa que pinta el camino, que sí salen en el respaldo sin imagen. Sin imagen, la pantalla lleva la cabecera pequeña con el título, `Termina en…`, la barra de nivel y la próxima recompensa.
- **Niveles, Misiones, Top, Topes e Historial**: cada vista en bloques cortos con las seis vistas y **ℹ️** en sus botones. **📜 Niveles** tiene `### Niveles 1–10` y `### Niveles 11–20` con estado (✅ 🎁 🔒), monedas y objeto; **🧩 Misiones**, `### 🧩 Hoy` con una línea por misión y su progreso `— x/y` y `### 🏆 Día perfecto` con la racha; **🏆 Top**, el podio en la imagen y `### 📜 Resto del top` desde el 4.º (sin podio o sin imagen salen los diez puestos) y tu puesto si no estás entre los 10; **📊 Topes**, `### 📊 Topes de hoy` con una línea por fuente; **🕰️ Historial**, `### 📜 Temporada N` con participantes y recompensas cobradas, `### 🏆 Top de la temporada` y el desplegable **Otra temporada** (sin temporadas pasadas lo dice y no pierde botones).
- **ℹ️ privado y explicaciones**: la frase del pie que salía en todas las vistas se explica en privado al pulsar `ℹ️` (`pase_info_<vista>`) y en Topes incluye también la del tope diario; se puede pulsar dos veces seguidas y otra persona no ve datos. Los botones y menús `pase_*` de mensajes antiguos siguen funcionando, no hay `customId` repetidos y ver el pase no cobra ni consume nada; con el pase desactivado avisa sin datos ni botones.
- **Piezas y pruebas**: cambios en `src/paneles/pase.js`, `src/perfil/pase.js` y `src/perfil/perfilBotones.js`. Nuevo `tests/perfilPaseRediseno.test.js` (cada vista con y sin imagen, podio con pocas personas y vacío, historial con y sin temporadas y cambio de temporada, ℹ️ privado y doble pulsación, pase desactivado sin cobrar, botones antiguos y peor caso de 20 niveles con objetos de 100 caracteres, top lleno y 25 temporadas en 40 componentes y 4.000 caracteres) y expectativas actualizadas en los tests del pase afectados. Nuevas muestras en `scripts/muestra-perfil-paneles.js`, generadas en `/var/tmp/dev/muestras-1260/` (`42-pase-resumen`, `42b-pase-sin-datos`, `42c-pase-resumen-sin-imagen`, `42d-pase-ultimo-nivel`, `42e-pase-desactivado`, `43-pase-niveles`, `44-pase-misiones`, `45-pase-top`, `45b-pase-top-sin-datos`, `45c-pase-top-sin-imagen`, `46-pase-topes`, `47-pase-historial`, `47b-pase-historial-sin-temporadas`). Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-162).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (420 suites, 5147 tests).

## 2026-12-29 (🏆 /perfil: Rankings separados por bloques, #1259)

- **Rankings con podio**: la imagen del podio va arriba y debajo queda una fila por persona del 4.º al 10.º con su cifra, la flecha (`▲ ▼ = 🆕`) y el detalle en una segunda línea pequeña (`LVL` y rango en Nivel, `💵` y `🏦` en Riqueza, acierto y racha en Apostadores, etc.); en Nivel, la página, el desplegable **Qué ranking** y `⏮️ ⏭️ ℹ️`; después las pestañas y **Más**. Lo que pinta el podio no se repite en texto; sin imagen (si falla el dibujo) sale el podio completo en texto con los diez puestos y la cabecera pequeña.
- **Plex y Valoraciones**: un título `###` por ranking, separados, con las filas numeradas y «Nadie todavía.» donde esté vacío sin soltar el título. **📅 Esta semana** pasa a un top 10 en filas (sin podio) con el aviso ⚠️ de canal sin configurar a la vista o la próxima clasificación si lo hay; **🗓️ Semanas** muestra un bloque por semana.
- **Reglas tras ℹ️**: las reglas que antes iban en el pie se explican en privado al pulsar `ℹ️` (también en Nivel, Voz, Plex, Valoraciones, Esta semana, Semanas, TTCL, Riqueza, Patrimonio neto, Casino, Logros, Apostadores, Rachas y XP del mes); el botón es de quien abrió el panel y otra persona no puede pulsarlo. Los botones y `customId` de mensajes antiguos siguen funcionando y no se repite ninguno.
- **Privacidad y casos**: quien oculta su economía sigue sin salir ni enseñar cifras en texto ni en el podio de Riqueza, Patrimonio neto y TTCL; su «👤 Tu puesto» sale marcado «🙈 oculto para los demás» sin cifras en público y con ellas en privado. Vacío, con una o dos personas, sin foto anterior, canal semanal sin configurar y Plex sin vínculo, sin datos o caído no rompen; si Plex falla al calcular sus rankings se avisa en su pantalla.
- **Piezas y pruebas**: cambios en `src/paneles/perfil/rankings.js`, `rankingsContenido.js`, `rankingsSemana.js`, `rankingsPodio.js`, `embeds.js`, `src/paneles/casino.js`, `src/perfil/perfilBotones.js` y `src/commands/progresion/perfil.js`. Nuevo `tests/perfilRankingsRediseno.test.js` (pantallas, ℹ️ privado, economía oculta en texto y podio, respaldo sin imagen, vacío/una o dos personas, Plex sin datos y caído, peor caso de 40 componentes y 4.000 caracteres con nombres y títulos largos, todos los rankings y ocho semanas, `customId` únicos y de 100 como mucho) y expectativas actualizadas en los tests de /perfil afectados. Nuevas muestras en `scripts/muestra-perfil-paneles.js`, generadas en `/var/tmp/dev/muestras-1259/` (`19-ranking-*`, `19a` a `19g`, `56`, `57`, `58`). Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-161; T-149 al día).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (419 suites, 5137 tests).

## 2026-12-29 (🏅 /perfil: Logros, Logros de Plex, Vitrina y Comparar logros por bloques, #1258)

- **🏅 Logros y 🍿 Logros de Plex**: la imagen de medallas va arriba y debajo queda `Cobrados N · Página x/y` y una fila por logro con su **nombre en negrita**, descripción, categoría (con la dificultad en Plex), rareza (`solo el X %` o `nadie lo tiene todavía`) e importación (`📼 importación X %`), sin barras ASCII ni «Completados»; en 🕒 Últimos conseguidos lleva además la fecha. Después el desplegable **Qué logros ver** (con **⭐ Mi vitrina** y **🔎 Buscar por nombre**), `◀ ▶ 👁️ Ver secretos · 🔢 Ir a página · 🍿 Ocultar/Enseñar mis logros de Plex · ℹ️` y las pestañas y **Más**. Con 🍿 Plex elegido, el bloque `### 🍿 Plex por dificultad` (Fácil, Normal y Gordo del Plex con cuántos tienes de los que hay) y el segundo desplegable de Plex. El botón ℹ️ explica en privado la rareza, los secretos, ocultar Plex y la importación. Sin imagen (si falla el dibujo) salen `Completados N/M (P %)` y el estado y progreso de cada logro en texto. Los secretos sin conseguir siguen sin aparecer ni en texto ni en imagen ni en desplegables, y los logros de Plex ocultos a otra persona no salen.
- **⭐ Vitrina**: vista previa arriba; `Página x/y · N logros`; desplegable «Elige hasta 3 logros»; `◀ ▶ 🔎 Buscar · 🧹 Vaciar`; `👤 Perfil · ℹ️` (privado con la explicación); sin repetir en texto los nombres de la vista previa (sin imagen sí salen). Con cambios, aviso **⏳ Cambios sin guardar** y **✅ Guardar · Cancelar**; la vitrina vacía, la de quien aún no tiene logros, la última página y los botones antiguos siguen funcionando.
- **⚖️ Comparar logros**: `### Solo tiene X (N)`, página, filas con título `nombre · categoría` (y la dificultad en Plex), descripción y **⏳ Tu progreso** en porcentaje en pequeño, «Respeta lo que cada persona haya ocultado», los dos botones «Solo tiene…», `◀ ▶` y **⚖️ Volver a la comparación**; sin diferencias, una línea y el botón de volver. Los botones conservan el origen `_sec_progreso` cuando se abren desde la sección Progreso.
- **Piezas y pruebas**: cambios en `src/paneles/perfil/logros.js`, nuevo `logrosVista.js`, `vitrina.js`, `compararLogros.js`, `comparar.js`, `src/perfil/compararLogros.js`, `src/perfil/perfilBotones.js` y `src/commands/progresion/perfil.js`. Nuevo `tests/perfilLogrosRediseno.test.js` (pantallas, secretos, Plex oculta, ℹ️, vitrina con y sin cambios, comparar con origen, peor caso de 40 componentes y 4.000 caracteres con nombres y descripciones de 60 y 200 caracteres, `customId` únicos y de 100 como mucho) y expectativas actualizadas en los tests de /perfil afectados. Muestras en `scripts/muestra-perfil-paneles.js`, generadas en `/var/tmp/dev/muestras-1258/` (`08-logros`, `08b-logros-sin-imagen`, `09-logros-plex`, `10-logros-secretos`, `11-logros-aviso`, `12-vitrina`, `12b-vitrina-sin-imagen`, `12c-vitrina-vacia-con-logros`, `61-vitrina-vacia`, `64-vitrina-sin-guardar`, `65-vitrina-sin-guardar-vacia` y `73` a `78-comparar-logros-*`). Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-160).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (418 suites, 5129 tests).

## 2026-12-29 (👤 /perfil: la ficha por secciones y barrido de luz, #1148)

- **Portada corta y secciones que se abren**: 👤 Perfil pasa a una portada con la tarjeta, el aviso de la última acción (si lo hay), **🗂️ Secciones** y dos filas con **Abrir ▸**: **📈 Progreso** (próxima recompensa con nivel, rol y niveles que faltan; horas en voz y racha si la hay) y **🙋 Sobre mí** (presentación recortada a una línea; efectivo y banco si se puede ver), con pestañas y **Más**. Cada sección se abre en el mismo mensaje con la tarjeta fija, el aviso, la cabecera con **◀ Secciones** y sus filas: en Progreso, 🎯 Próxima recompensa (con descripción) y **🎭 Rangos**, 🎙️ Voz (total, mes y racha) y **📊 Récords**, **📊 Más detalles** y **⚖️ Comparar**; en Sobre mí, la presentación entera y **✏️ Editar** (solo propio), **💵 Efectivo**, **🏦 Banco**, **🏆 Premios semanales** si los hay, **💰 Economía** con **💰 Ver** y **🍿 Plex** si está vinculado y no oculto. Lo vacío no se enseña (ni «Sin racha activa» ni «Sin recompensa siguiente»), pero sin próxima recompensa queda la fila de 🎭 Rangos y, sin presentación en el perfil propio, «Sin presentación» con ✏️ Editar. Lo que pinta la tarjeta (nombre, rango, nivel, XP, puesto, vitrina y gráfica) no se repite en texto; sin imagen sale todo el dato en texto de respaldo. En el perfil ajeno no hay ✏️ ni Más, ni dinero, premios ni 💰 Ver si oculta su economía, y Plex solo si está vinculado y no oculto; un `customId` manipulado no da datos ni acciones. `💰 Ver` y la pestaña `💰 Economía` llevan `customId` distintos.
- **Volver a la sección**: las subpantallas abiertas desde una sección (Rangos, Récords, Más detalles, Comparar y su elegir, Plex) vuelven con **◀ Progreso** o **◀ Sobre mí** a esa sección, también en privado; los botones antiguos sin sufijo y los de mensajes ya publicados siguen funcionando. Tras **✏️ Editar** se repinta **Sobre mí** con el aviso (modal `presentacion_modal_sec_sobremi`), no la portada; el botón y el modal antiguos de mensajes publicados mantienen su comportamiento.
- **Barrido de luz en la tarjeta**: sustituye la animación anterior de la tarjeta. Una franja de luz diagonal cruza la tarjeta una sola vez (1,5 s en fotogramas de 60 ms y 1,3 s quieta; GIF sin bucle de 700 px y último fotograma igual a la tarjeta fija), con el reflejo y la paleta del color de cada rango. Al abrir `/perfil` se anima una vez; al abrir o cerrar secciones, al volver a la pestaña o al repintar sale fija, y si tarda más de 2 s o falla sale la fija. El nombre del GIF animado lleva la marca de la nueva animación para no reutilizar en caché ni adjuntos la animación antigua. Las animaciones del podio y del pase no cambian.
- **Piezas, pruebas y muestras**: nuevo `src/paneles/perfil/perfilSecciones.js` sobre el soporte común de `secciones.js`, cambios en `ficha.js`, `imagenTarjeta.js`, `perfilDibujo/tarjeta.js`, `animaciones.js`, `gif.js`, `perfil/comparar.js`, `perfil/detalles.js`, `perfil/records.js`, `perfil/embeds.js`, `perfil/presentacion.js`, `perfil/perfilBotones.js` y `commands/progresion/perfil.js`. Nuevo `tests/perfilSecciones.test.js` (portada y secciones propias y ajenas, economía oculta, vacío sin perder botones, límites de Discord y `customId` sin repetir en portada y cada sección, presentación larga con markdown y menciones, barrido por rangos, GIF sin bucle y último fotograma, no reutilizar el GIF viejo, fallo y lentitud, navegación y doble clic, editar vuelve a Sobre mí, subpantallas que vuelven a su sección, botones antiguos e ids manipulados) y expectativas actualizadas en los tests de /perfil afectados. Muestras en `scripts/muestra-perfil.js` y `scripts/muestra-perfil-paneles.js`, generadas en `/var/tmp/dev/muestras-1148/` (`01-perfil-propio`, `01c`/`01d` secciones propias, `02`/`01e`/`01f` ajenas, `02b`/`02d`/`02e` sin presentación, racha ni premios, `02c` economía oculta, `animacion-tarjeta-platino.gif`, `animacion-tarjeta-oro.gif`, sus `-final.png` y `animacion-tarjeta.gif`). Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-159).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (417 suites, 5119 tests).

## 2026-12-29 (💰 /perfil: Economía por secciones y donut animado, #1257)

- **Portada corta y secciones que se abren**: 💰 Economía pasa a una portada con el donut, el aviso de la última acción (si lo hay), **🗂️ Secciones** y cinco filas (💸 Mover y guardar, 🎯 Retos y ajustes, 🛡️ Seguridad y ahorro, 📈 Evolución y patrimonio, 🧾 Fuera del gráfico), con el préstamo del Duende fijo (y 🧙 Devolver si lo hay), pestañas y **Más**. Cada `Abrir ▸` abre la sección en el mismo mensaje con sus filas de acción o dato, **◀ Secciones** y el mismo préstamo. Las acciones nuevas llevan la sección en el `customId` y, al repintar, vuelven a donde estabas (ingresar, sacar, transferir, ocultar/enseñar y devolver el préstamo); el `◀ Economía` de las subpantallas vuelve a su sección (negocios, encargos e invitaciones a Retos; límite, seguro y depósito a Seguridad; Movimientos a Evolución, también ajenos); los botones y `◀ Economía` publicados antes siguen funcionando. La economía ajena solo abre Evolución (con 📜 Movimientos) y Fuera del gráfico, sin acciones; oculta no cambia. El botón `ℹ️` de Dinero negro explica en privado efectivo, banco y dinero negro; lo vacío no se enseña (dinero negro, cartera, próximo cobro y 30 días), y las cifras que pinta el donut solo salen en texto cuando no hay imagen.
- **Soporte común reutilizable (#1257, para #1148 y el resto de pantallas)**: nuevo `src/paneles/perfil/secciones.js` (filas con título `###`, resumen `-#` y botón, bloques, cabecera de sección, índice y botones Abrir/Secciones) y `pantallaV2.pantalla` acepta `elementos` en orden con separadores y la imagen delante; sigue comprobando el tope de 40 componentes. El peor caso medido con préstamo, aviso e imagen es Seguridad con 37 componentes; los tests comprueban portada, cada sección, ajena y oculta. `economiaCampos.js` deja los datos y textos, `economiaSecciones.js` monta las piezas y `dineroComun.js`/`perfilBotones.js` separan piezas para respetar los límites de tamaño. En `buildMovimientos` con economía oculta se quita el `◀ Economía` repetido con la pestaña.
- **Animación del donut**: el anillo se llena y las cifras suben una sola vez al entrar en Economía (GIF sin bucle, 1,5 s de movimiento en 26 fotogramas y 1,3 s quieto; último fotograma igual que la imagen fija) y sale fija al abrir o cerrar secciones o repintar; si tarda más de 2 s o falla, sale fija. Piezas: `perfilDibujo/economia.js` (`tiempoMs`), `animaciones.js`/`gif.js`/`index.js` (`generarGifEconomia`) e `imagenEconomia.js` (`gif`, límite de 2 s).
- **Pruebas y documentación**: nuevo `tests/perfilEconomiaSecciones.test.js` (límites de portada y cada sección con préstamo y aviso, `customId` sin repetir, secciones y datos, vacío oculto, sin imagen, ajena/oculta y `customId` manipulado, navegación y doble clic, acciones que vuelven a su sección, botones antiguos, `ℹ️` privado, animación y caída a fija por fallo o lentitud) y expectativas actualizadas en los tests de /perfil y economía afectados. Muestras en `scripts/muestra-perfil.js` y `scripts/muestra-perfil-paneles.js`, generadas en `/var/tmp/dev/muestras-1257/` (`03-economia-propia`, `03c` a `03g` las cinco secciones, `04-economia-ajena`, `05-economia-oculta`, `animacion-economia.gif` y `animacion-economia-final.png`); el renderizador de muestras pinta ya el accesorio de cada Section a la derecha de su texto y los separadores en su sitio (lo usarán #1148 y #1258-#1263), y los datos de Economía incluyen dinero negro, casino, cobros de patrimonio, próximo cobro y objetos. Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-158).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (416 suites, 5109 tests).

## 2026-12-29 (🧪 Tests: comprobar lo que dicen comprobar, #1266)

- **Tests endurecidos** (cierre de la fase de tests de la épica #1256): cada hallazgo de la auditoría queda protegido con la mutación indicada (el test falla al aplicarla y pasa al revertirla). `tests/bingo.test.js` fija el orden de sorteo con un cartón y un orden explícitos; `tests/mensaje.test.js` exige que un DM fallido no deje fila en `admin_audit`; `tests/herramientasSonidosDuende.test.js` prueba el horario de silencio en la herramienta (01:30, motivo «en silencio hasta las 08:00») además del interruptor; `tests/plexAvisos.test.js` comprueba la fila de `plex_avisos_series` de la persona con DM cerrado y que no se reintenta; `tests/perfilTarjeta.test.js` prueba la animación lenta (>2 s) dentro del flujo de la tarjeta con relojes falsos y su caída a PNG fija; `tests/panelSonidosOpcionesEfecto.test.js` compara el payload de un efecto desconocido con `pantallaEfecto`, sin `content` de error; `tests/panelSonidosOpcionesAnadir.test.js` exige el mensaje exacto de nombre vacío en los tres casos; `tests/paseFase5.test.js` comprueba los dos avisos de `log.warn` del anuncio de nivel; `tests/quinielaFlujo.test.js` exige `update` con la jornada y sus botones al refrescar; `tests/plexModalesCobertura.test.js`, `tests/plexTrofeosErrores.test.js`, `tests/sonidosAvanzados.test.js` y `tests/sttCobertura.test.js` comprueban el log de error con logger simulado; `tests/sonidoCaos.test.js` prueba el silencio del modo caos a la 01:00 con el reloj real fuera; `tests/retosAvisos.test.js` exige el recuento 0 de `revisarRetos`.
- **Documentación**: actualizado `docs/SIGUIENTES_PASOS.md` (fase de tests de la épica #1256 terminada con #1264, #1265 y #1266; sigue el rediseño de `/perfil`, #1257).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (415 suites, 5097 tests).

## 2026-12-29 (🧪 Tests: que fallen en dinero, coste, sorteos y tareas, #1265)

- **Tests endurecidos** (fase de tests de la épica #1256): con la mutación de cada hallazgo de la auditoría el test correspondiente falla; sin ella, todo en verde. `tests/liveVoz.test.js` separa inactividad (corte a los 15 s con el tope de duración a 20 s y motivo «sin actividad») del tope de duración (con actividad real de Gemini); `tests/quinielaFlujo.test.js` comprueba cadena, índice seleccionado, sesión y borrador tras pick, prev, clear, next y pick; `tests/ventajasFunciones.test.js` fija las fronteras 0,74/0,76 (y 0,24/0,26 con pesos 1:3) y prueba que `cerrar` aplica la ventaja de nivel de sorteos; `tests/tareasProgramadas.test.js` exige que cada tarea de cron lance al menos un trabajo y comprueba la lista de nombres programados; `tests/depositoPlazo.test.js` captura el `send` del DM y comprueba 10.000, 10.100 e interés +100; `tests/tragaperrasRamasCobertura.test.js` comprueba la llamada a `buildStats` con «tragaperras» y el texto; `tests/adminPlexResenas.test.js` siembra vínculo de Plex y película vista y compara pendientes con los avisos activos y desactivados; `tests/adminAjustesBotones.test.js` exige al menos 43 botones en `ACCIONES_BOTON`; `tests/trabajarCobertura.test.js` fija impuesto 2 y efectivo +38; `tests/encargos.test.js` comprueba que los encargos cambian con la persona (y con la semana) manteniendo el determinismo; `tests/impuestos.test.js` usa la lista literal de 4 excluidos y comprueba la constante; `tests/panelSonidosOpcionesAnadir.test.js` espía `xpSystem.addXp` con dos personas en el canal para detectar XP real en Decir y Soltar.
- **Documentación**: actualizado `docs/SIGUIENTES_PASOS.md` (tests de la épica #1256: hechos #1264 y #1265; queda #1266).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (415 suites, 5095 tests).

## 2026-12-29 (🧹 Tests: quitar aserciones y casos que no protegen nada, #1264)

- **Tests limpiados** (fase de tests de la épica #1256): quitados los tests y aserciones sin cobertura real de `tests/adminBancoPanel.test.js` (búsqueda por tag que repetía el camino de ID), `tests/combinadaPanel.test.js` (importe no válido que salía por boleto vacío; ya cubierto en `tests/combinadaApuestaCobertura.test.js`), `tests/duendeFase11.test.js` (aserción sobre el `lastInsertRowid` del helper), `tests/perfilRankingMes.test.js` (suma SQL sobre el propio fixture), `tests/panelesCripto.test.js` (`toBeDefined()` sobre una promesa), `tests/blackjackSeguroRendirseConsejo.test.js` (aserción sobre un array de `.map()`), `tests/duendeComandoCobertura.test.js` (identidad de reexportaciones de la fachada), `tests/repositorios.test.js` (`usuariosDelBanco() >= 0`) y `tests/duendeEnviarCobertura.test.js` (cuatro `resolves.toBeUndefined()` que solo pasaban por el `try/catch` externo o que repetía el test siguiente). Quitados también los imports que quedaron sin uso.
- **Documentación**: actualizado `docs/SIGUIENTES_PASOS.md` (tests de la épica #1256 empezados con #1264; quedan #1265 y #1266).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (415 suites, 5094 tests).

## 2026-12-29 (🎙️ /perfil: sin voz registrada no dice «desde hoy», #1096)

- **Aviso de mes parcial**: `textoVoz` de la ficha ya no usa `mes.desde || mes.dia`, que con `desde = null` marcaba el mes como parcial con la fecha de hoy: en un servidor sin voz registrada salía «0,0 h · 0,0 h este mes (desde el 16/12)» y ahora sale «0,0 h · 0,0 h este mes». Con el mes parcial de verdad y voz registrada, el aviso sigue saliendo igual en 👤 Perfil (propio y ajeno), ⚖️ Comparar, 🏆 Rankings → 🎙️ Voz y 📆 XP del mes.
- **Unificado en un sitio**: nuevo `src/paneles/perfil/vozFormato.js` con `horasVoz`, `unDecimal` y `avisoMesParcial`; lo usan `embeds.js`, `comparar.js`, `rankings.js`, `imagenComparar.js`, `rankingsContenido.js`, `rankingsSemana.js`, `imagenRecords.js`, `perfilDibujo/comparar.js` y `perfilDibujo/records.js`, conservando cada texto tal cual.
- **Pruebas y documentación**: nuevos casos en `tests/xpVozDiaria.test.js` (sin voz registrada en el perfil propio y ajeno; persona sin voz en un servidor con voz parcial), `tests/perfilComparar.test.js` y `tests/perfilRankingVoz.test.js`, y título del ranking del mes vacío en `tests/perfilRankingMes.test.js`. Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-156 para #1095 y T-157 para #1096).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (415 suites, 5101 tests).

## 2026-12-29 (🔇 XP de voz: los canales ignorados no suman segundos, #1095)

- **Canales ignorados o con multiplicador 0**: estar, salir o moverse desde uno ya no suma segundos de voz en `xp_users.voz_segundos` ni en `xp_voz_diaria`, y entrar no empieza a contar. Al pasar de un canal normal a uno ignorado se abona solo el tramo del normal; de ignorado a normal se empieza a contar desde ese momento. Quitar el canal de ignorados o cambiar el multiplicador con gente dentro surte efecto en el siguiente tick o cambio de estado. Los segundos ya sumados no se corrigen.
- **Reinicio con datos a medias**: el tick de voz deja de contar y limpia `voz_inicio` sin sumar segundos cuando la persona está en un canal ignorado o con multiplicador 0, igual que con las demás exclusiones (mute, ensordecer, solo o fuera de voz).
- **Pruebas**: `tests/xpActividad.test.js` comprueba `voz_inicio`, `voz_segundos` y `xp_voz_diaria` al entrar, estar, salir y moverse desde o hacia un canal ignorado y con multiplicador 0, además del tramo normal.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (415 suites, 5097 tests).

## 2026-12-29 (🤝 Logros y pase descuentan la deuda con el Duende, #1094)

- **Deuda con el Duende al cobrar logros**: `claimAchievement` usa `dinero.pagarConImpuesto`, así que con un préstamo vencido sin pagar el neto tras impuestos se destina primero a la deuda; el impuesto, el bote y los movimientos quedan igual que antes, y si no hay deuda se cobra lo mismo que antes. No se reclama nada a quien ya cobró con deuda.
- **Recompensas del pase**: `cobrarNiveles` usa `dinero.pagarSinImpuesto`, que mantiene el mismo cobro sin impuesto y además descuenta la deuda con el Duende. Cobrar dos veces seguidas no paga ni descuenta dos veces.
- **Pruebas y documentación**: nuevo `tests/logroDeuda.test.js` (deuda mayor y menor que el premio, sin deuda, doble cobro y nivel del pase) y mocks de `pagarConImpuesto`/`pagarSinImpuesto` en `tests/premiosAutomaticos.test.js`. Actualizados `docs/SIGUIENTES_PASOS.md` (épica #1256 en marcha, por paquetes y sin release hasta que el usuario la pida) y `docs/FUNCIONALIDADES.md`.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (415 suites, 5091 tests).

## 2026-12-28 (🔺 /perfil: flechas en los rankings, #694)

- **Flechas en 🏆 Rankings**: cada puesto visible de 📈 Nivel, 🎙️ Voz (los dos bloques), 💰 Riqueza, 🎰 Casino, 🏅 Logros, 💎 TTCL, ⚽ Apostadores, 🔥 Rachas, 📆 XP del mes y 🏦 Patrimonio neto dice cuánto ha subido o bajado desde la semana pasada: **▲N**, **▼N**, **=** o **🆕** si entra, también en «👤 Tu puesto». El podio dibujado lo lleva con formas y texto propios (triángulo, «=» o NUEVO, sin emojis) y entra en la clave de caché y en la animación; el respaldo sin imagen dice lo mismo. No llevan flechas 🍿 Plex, ⭐ Valoraciones, 📅 Esta semana ni 🗓️ Semanas; 📆 XP del mes y 🎙️ Voz del mes no las llevan la primera semana del mes.
- **Foto semanal**: tabla `ranking_fotos` (migración `122_ranking_fotos`), con el orden de todos los puestos de cada ranking, una sola foto por semana aunque el bot se reinicie (lunes desde las 10:00 en hora de Madrid; si estaba apagado, la toma al arrancar esa misma semana; una semana sin foto no inventa cambios). Se calcula cediendo el evento y pidiendo miembros en bloque como mucho una vez, nunca por persona. Sin foto anterior no hay flechas. Los empates usan el mismo desempate estable en la foto y en la pantalla, y «Tu puesto» compara la posición real en la lista (no el puesto compartido) para que con empates y sin cambios salga «=»; quien se va u oculta su economía después de la foto no aparece; la foto de riqueza, patrimonio y TTCL excluye a quien oculta su economía y las flechas solo salen junto a quien aparece, sin delatar a nadie oculto.
- **Piezas y pruebas**: `src/systems/rankingFotos.js`, `src/paneles/perfil/rankingsCambios.js`, cambios en los rankings de `src/paneles/perfil/` y `src/paneles/casino.js`, `src/paneles/perfilDibujo/podio.js`, `src/paneles/perfil/imagenPodio.js` y `src/app/tareas.js`; desempate estable por `userId` en los rankings que no lo tenían y `getRankingCompleto` para logros / `soloIds` para apuestas. Test nuevo `tests/perfilRankingFlechas.test.js` (migración, una foto por semana y antes/después de las 10:00, recuperación al arrancar, sin llamadas por persona, economía oculta fuera de la foto, flechas en todos los rankings y en los dos bloques de Voz, sin foto/sin flechas donde toca, primera semana del mes, hueco de semana, empates, vacío/una persona/sale u oculta, privacidad, páginas y «Tu puesto», podio con cambios en caché y animación). Muestras en `scripts/muestra-perfil.js` (`podio-cambios`, `podio-cambios-nuevo`, `animacion-podio-cambios.gif` y `medidas-694.json`) y `scripts/muestra-perfil-paneles.js` (`19a-ranking-sin-foto-anterior`, todas las pantallas de rankings con flechas y 🆕, incluida 🎙️ Voz con sus dos bloques), generadas en `/var/tmp/dev/muestras-694/`. Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (paquete 6 terminado y épica #1076 completa en `developer`), `docs/planificacion/TAREAS.md` (T-155) y `docs/DEPLOY.md`. `/ayuda` sin cambios (4094/4096).
- Migración `122_ranking_fotos`. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (414 suites, 5086 tests).

## 2026-12-28 (🏅 /perfil: comparar logros, #994)

- **🏅 Logros que no comparten en ⚖️ Comparar**: nuevo botón **🏅 Logros que no comparten** en la comparación de dos perfiles (también con `/perfil con:@otra`), que abre en Components V2 con la cabecera pequeña dos listas con páginas de 5 logros: **Solo tiene A** y **Solo tiene B**, con ◀ ▶ para pasar de página, cambio de lista y **⚖️ Volver a la comparación**. Las listas salen del mismo criterio de «conseguido» y de las categorías activas que 🏅 Logros de cada persona. Si quien mira es una de las dos personas, en los logros que le faltan sale su **⏳ Tu progreso**; si no es ninguna de las dos, no se muestra su progreso y lo avisa. Sin diferencias lo dice, también comparando a alguien consigo mismo o con una persona sin datos.
- **Privacidad**: no salen los logros de Plex que una persona haya ocultado ni los logros secretos que quien mira no tenga, ni su nombre, ni su descripción, ni en el recuento (el total de cada lista es el de los logros visibles). Los botones solo los usa quien abrió el panel; una página vieja o fuera de rango cae en una válida, un id de lista raro muestra la primera lista y pulsar dos veces seguidas da la misma pantalla.
- **Piezas y pruebas**: pantalla en `src/paneles/perfil/compararLogros.js`, botones en `src/perfil/compararLogros.js` y botón en `comparar.js`; `perfil_clogros_*` y `perfil_compararver_*` atendidos desde `src/commands/progresion/perfil.js`. Test nuevo `tests/perfilCompararLogros.test.js` (listas y progreso, tercero mirando, sin diferencias, secretos/Plex oculto/categoría desactivada, apodo y cabecera, paginación y límites de V2, botones y propiedad) y expectativas de botones actualizadas en `tests/perfilComparar.test.js`, `tests/perfilRecompensasCompararPlexVitrina.test.js`, `tests/perfilCabecera.test.js` y `tests/perfilV2.test.js`. Muestras en `scripts/muestra-perfil-paneles.js` (`73` a `78`, más `13-comparar` con el botón) generadas en `/var/tmp/dev/muestras-994/`. Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/planificacion/TAREAS.md` (T-154) y `docs/CHANGELOG.md`. `/ayuda` sin cambios (4094/4096).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (413 suites, 5073 tests).

## 2026-12-28 (📊 /perfil: récords personales, #995)

- **📊 Récords en 👤 Perfil**: nuevo botón **📊 Récords** en la pestaña 👤 Perfil (también en el perfil de otra persona), que abre la pantalla con las tres mejores marcas: **📈 Mejor día de XP**, **🎙️ Mejor día en voz** y **🔥 Mejor racha**, cada una con su valor y su fecha. Se dibujan en una imagen con la maqueta aprobada (título RÉCORDS, tres bloques MEJOR DÍA / MÁS VOZ / MEJOR RACHA y el apodo del servidor arriba a la derecha; «Tus»/«Sus récords» en la descripción y el aviso si es ajena) y, si falla el dibujo o la subida, sale la pantalla en texto con los mismos datos. Una marca sin fecha (la racha antigua, que nunca la guardó) se dibuja sin fecha, sin inventarla.
- **No se pierde al limpiar los días**: los récords viven en la tabla `perfil_records` (migración `121_perfil_records`), separada de `xp_diaria` (que solo conserva 62 días) y de `xp_voz_diaria`. La migración los rellena con lo que hay: el mejor día de XP de los días que quedan, el mejor día de voz y `streak_max` sin fecha. Al ganar XP, sumar voz o subir la racha, un día o una racha mejor sustituye el récord (si es igual o peor no cambia) y el récord sobrevive a `diaria.limpiar`. Si el historial empezó a contarse a medias (había XP o voz de antes de los días guardados), la pantalla y la imagen avisan «Tus/Sus récords… desde el DD mmm» (por fuente si las fechas no coinciden). No se avisa al batir un récord. Cortar y volver a empezar una sesión de voz no pierde el tramo: se suma al día con `vozDiaria.sumarHoy`, que también actualiza el récord.
- **Piezas y pruebas**: sistema en `src/systems/xp/records.js` (`xpSystem` no cambia de reglas; `diaria.sumar`, `vozDiaria.sumarHoy` y `rachas.updateStreak` llaman a actualizar el récord); imagen en `src/paneles/perfilDibujo/records.js` (SVG con `fill-opacity` por forma, sin `<g opacity>`) y meta en `src/paneles/perfil/imagenRecords.js`; pantalla y botón en `src/paneles/perfil/records.js` y `src/paneles/perfil/ficha.js`; `perfil_records_*` atendido en el comando `/perfil` con los mismos permisos y comprobación de quién abrió el panel. Test nuevo `tests/perfilRecords.test.js` (migración con historial completo y parcial, racha sin fecha, día mejor que sustituye, limpiar días antiguos, voz tras reinicio, racha nueva con fecha, propia y ajena, sin fecha, parcial, sin datos, fallo de dibujo y de subida, doble pulsación con reutilización, botón ajeno). Muestras en `scripts/muestra-perfil.js` (`records-completos`, `records-sin-fechas`, `records-sin-datos`, `records-parcial`, `records-ajeno-nombre-largo` y `medidas-995.json`) y `scripts/muestra-perfil-paneles.js` (`69-records-propio`, `70-records-ajeno-parcial`, `71-records-sin-datos`, `72-records-ajeno-nombre-largo` y el 👤 Perfil con el botón nuevo), generadas en `/var/tmp/dev/muestras-995/`. Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (paquete 6: hecho #995, faltan #994 y #694), `docs/planificacion/TAREAS.md` (T-153), `docs/DEPLOY.md` y `/ayuda` sin cambios (4094/4096).
- Migración `121_perfil_records`. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (412 suites, 5065 tests).

## 2026-12-28 (🖼️ /perfil: tarjeta según el rango y elección de estilo, #692)

- **🎨 Tarjeta grande con el estilo de su rango**: la tarjeta de 👤 Perfil conserva su disposición y contenido, y toma del rango de nivel el degradado de fondo, el patrón al 13 % (cubriendo todo el alto; los rayos del Oro, centrados en el avatar), el marco y el anillo del avatar en el acento, y el acento en rango, barra, «NIVEL», vitrina y gráfica; nombre y número de nivel van en blanco. Sin rango o con un título propio que no sea de la serie usa el estilo de serie gris. Los textos secundarios se ajustan y en los fondos claros (Plata, Oro, Platino…) llevan un contorno oscuro suave para leerse bien. El rango bajo el nombre sigue siendo el real: el estilo solo cambia colores y patrón, y los demás ven tu tarjeta con tu elección y el apodo del servidor. La clave del estilo va en los datos de la tarjeta (caché y adjunto reutilizado se redibujan al cambiar de rango o de elección) y el GIF de la tarjeta lleva el mismo estilo, sin acercarse al límite de 2 s (medido con todos los patrones).
- **🖼️ Elección en ⚙️ Mis ajustes**: nuevo botón **🖼️ Tarjeta** y línea en el resumen. Abre un menú privado con **Automática** y solo los rangos del servidor ya alcanzados, anteriores al actual y con diseño; si no hay rangos anteriores explica por qué en vez de mostrar un menú vacío. Al elegir dibuja la vista previa de la tarjeta grande real con ese estilo y ofrece ✅ Confirmar / ↩️ Cancelar; elegir no guarda hasta confirmar, cancelar no cambia nada y confirmar dos veces seguidas no duplica ni falla. Si falla el dibujo o la subida de la vista previa se puede confirmar igualmente sin imagen. Otra persona no puede usar el menú, la vista previa, Confirmar ni Cancelar. La elección es por servidor y persona y se valida al elegir, al confirmar y al dibujar: si bajas de nivel o el admin cambia los títulos, vuelve la automática sin borrar la elección guardada ni escribir en la BD al leer; un menú antiguo con un rango que ya no está alcanzado se rechaza. Un servidor con títulos propios (conocidos o no), con uno solo o con ninguno y una persona sin fila de XP no rompen.
- **Piezas y pruebas**: estilos y patrones en `src/paneles/perfilDibujo/rangos.js` y `tarjeta.js` (se borra la tarjeta compacta `tarjetaRango.js`, ya sin uso); elección en `src/systems/perfilTarjeta.js` (tabla `perfil_tarjeta`, migración `120_perfil_tarjeta`), validación y estado en `src/paneles/perfil/estiloTarjeta.js`, pantallas y vista previa en `src/paneles/perfil/tarjeta.js` y lectura de nivel/XP sin crear fila en `xp.datosTarjetaSinCrear`/`xp.nivelDe`. Test nuevo `tests/perfilTarjetaRango.test.js` y `tests/perfilDibujo.test.js` actualizado a la tarjeta grande por rango. Muestras en `scripts/muestra-perfil.js` (tarjeta por cada uno de los once estilos, nombre largo sin avatar, GIF y `medidas-692.json`) y `muestra-perfil-paneles.js` (`66-tarjeta-menu`, `67-tarjeta-vista-previa`, `68-tarjeta-sin-anteriores`), generadas en `/var/tmp/dev/muestras-692/`. Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (paquete 5 terminado; sigue el paquete 6), `docs/planificacion/TAREAS.md` (T-152), `docs/DEPLOY.md` y `docs/CHANGELOG.md`. `/ayuda` no cambia.
- Migración `120_perfil_tarjeta`. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (411 suites, 5055 tests).

## 2026-12-28 (🖼️ /perfil: recompensas, comparación, Plex y vitrina dibujados, #1077)

- **🎭 Recompensas con escalera de rangos**: la pantalla muestra la **escalera dibujada** con los títulos de `xp_level_titles` del servidor (cada servidor los suyos), el nivel dentro de cada barra, el nombre debajo y el avatar de la persona del perfil sobre el rango en el que está; los rangos futuros salen atenuados. Con muchos rangos los nombres pasan a dos filas para leerse en el móvil; con uno solo, con ninguno o con nombres largos/emojis no se rompe y el dibujo no pinta emojis. El texto añade el campo **🪜 Rangos de nivel** con el rango actual marcado (coincide con la escalera); al mirar a otra persona dice «SU CAMINO DE RANGOS» y «Su rango actual», y no comparte adjunto con la propia.
- **⚖️ Comparar dibujado**: las dos personas enfrentadas con sus avatares, su apodo del servidor y «VS» encabezan la imagen, seguida de cinco barras comparadas: **Nivel, XP del mes, Logros, Racha y Horas en voz** (el texto añade «📆 XP del mes» para decir lo mismo). La imagen no dibuja economía ni Plex y su descripción alterna tampoco los menciona, así que con la economía o los logros de Plex ocultos no se filtra nada de lo que no se enseña; sin avatares, con nombres largos o cifras a cero no se rompe.
- **🍿 Plex dibujado**: el resumen de Plex enseña **horas, películas y series** con la barra apilada de idiomas y su leyenda («TU PLEX» / «SU PLEX» y el apodo del servidor), sin carátulas ni emojis; sin datos de idioma lo dice y con cinco idiomas la leyenda pasa a dos filas. Si la cuenta no está vinculada o la otra persona oculta sus logros de Plex no se dibuja nada y queda el texto de siempre.
- **⭐ Vitrina sin guardar hasta confirmar**: elegir en el desplegable **no guarda**: repinta la pantalla con la **vista previa dibujada** (avatar, apodo del servidor con su color de nombre, «Color de nombre: …» y la vitrina elegida, o «Vitrina: vacía») y el texto de la selección marcada como «sin guardar», con botones **✅ Guardar** y **Cancelar**; sin cambios pendientes no salen esos botones. Cancelar vuelve a lo guardado sin tocar nada y 🧹 Vaciar sigue como estaba; Guardar vuelve a validar que los logros son tuyos y visibles y pulsarlo dos veces no rompe nada. La selección pendiente viaja en un código corto de hashes en el customId (cabe en 100 caracteres con 3 logros y búsqueda larga y sobrevive a reinicios sin migración), respeta página y búsqueda, y los menús de mensajes ya publicados también enseñan la vista previa. Si falla el dibujo o la subida queda el texto de la vitrina con su desplegable.
- **Piezas y pruebas**: dibujos estáticos (la maqueta no los anima) en `src/paneles/perfilDibujo/recompensas.js`, `comparar.js`, `plex.js` y `vitrina.js`; metas en `src/paneles/perfil/imagenRecompensas.js`, `imagenComparar.js`, `imagenPlex.js` e `imagenVitrina.js`, con `imagenPersonas.js` para apodo/avatar/color, `vitrinaCodigo.js` para el código pendiente y `xp.nivelDe` (sin crear la fila de XP); `imagenBase` e `imagen.js` añaden la **descripción** (texto alternativo) de cada galería conservándola al reutilizar el adjunto; todas reutilizan el adjunto si no cambian y caen al texto si falla el dibujo o la subida. Test nuevo `tests/perfilRecompensasCompararPlexVitrina.test.js` (rangos del servidor, propio/ajeno, uno/ninguno/muchos, avatares y fallo que se reintenta, economía/Plex ocultos, cifras del texto, reutilización y redibujo, fallos de dibujo y subida, doble pulsación, vitrina vacía, vista previa sin guardar y guardar) y ampliado `tests/perfilVitrina.test.js` (elegir no guarda, Guardar guarda y revalida, Cancelar no guarda, sin cambios no hay botones, otra persona no puede, página y búsqueda, customId máximo con 3 logros y búsqueda de 30 caracteres, doble Guardar), con expectativas actualizadas en `tests/perfilCabecera.test.js` y `tests/perfilDesdeV2.test.js`. `scripts/muestra-perfil.js` añade los casos límite y `medidas-1077.json`, y `muestra-perfil-paneles.js` las pantallas propias, ajenas, sin vincular/ocultas y la vitrina sin guardar (`64-vitrina-sin-guardar`, `65-vitrina-sin-guardar-vacia`); muestras generadas en `/var/tmp/dev/muestras-1077/`. Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (paquete 4 terminado) y `docs/planificacion/TAREAS.md` (T-151). `/ayuda` no cambia.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (410 suites, 5041 tests).

## 2026-12-28 (🖼️ /perfil: logros, economía y movimientos dibujados, #1075)

- **🏅 Logros con medallas dibujadas**: en 🏅 Logros, la página lleva seis medallas (3×2) dibujadas con el mismo resumen y la misma lista que el texto: las conseguidas con visto dorado y las pendientes con su aro y porcentaje, y «?» en las secretas. El contador «X de Y» coincide con Completados; al cambiar de página, filtro o búsqueda se redibuja (y el filtro conserva su título en el texto extra). Los logros secretos sin conseguir y los de Plex que otra persona oculta no salen ni en la imagen ni en el texto; con nombres largos o emojis no se rompe y sin resultados no se dibuja la imagen (queda la cabecera pequeña). Si falla el dibujo o la subida sale la lista completa en texto con la cabecera.
- **💰 Economía con el reparto del patrimonio**: 💰 Economía se encabeza con el **gráfico dibujado del patrimonio** como única imagen de la pestaña (sin cabecera aparte): donut de banco, efectivo, negocios (lo pagado) y cripto valorada, con el total en el centro y el apodo del servidor dentro. Las cifras son las mismas que el texto y se añade el campo 🏦 **Patrimonio neto** (efectivo + banco + negocios + cripto, con su desglose) para que imagen y texto coincidan; con cuenta a 0 o valores negativos no rompe. Si falla el dibujo o la subida sale la Economía completa en texto y sin imagen.
- **📜 Movimientos con la línea del dinero en 30 días**: 📜 Movimientos lleva encima la línea dibujada de tu dinero de los últimos 30 días (área dorada, cambio neto arriba y fechas del primer y último dato) con los datos de `patrimonioDiario`; el texto añade el cambio neto y, si hay pocos días, «Pocos días de datos: desde el DD/MM (N de 30 días)», también en la imagen. Con patrimonio a 0 o negativo no se rompe; sin historial queda la cabecera. Con la economía oculta no se dibuja la línea de otra persona ni se enseñan sus movimientos (`buildMovimientos` también lo comprueba). El filtro conserva su título en el texto extra.
- **«TU» o «SU» según de quién**: al mirar el perfil de otra persona, el gráfico y la línea dicen «SU PATRIMONIO» y «SU DINERO · 30 DÍAS» (también en el caso sin línea), igual que el texto «Su dinero», y «TU…» en lo propio. El dato `propio` va en los datos de las imágenes para que el nombre del adjunto y la caché de la propia y la ajena no se compartan. Test que lo vigila y muestras ajenas en `/var/tmp/dev/muestras-1075/` (`economia-grafico-ajeno.png`, `movimientos-linea-ajena.png`, `movimientos-sin-linea-ajena.png`, `04-economia-ajena.png` y `06d-movimientos-ajenos.png`).
- **Piezas y pruebas**: dibujos estáticos en `src/paneles/perfilDibujo/economia.js`, `logros.js` y `movimientos.js` (sin GIF: la maqueta no anima estas pantallas); metas en `src/paneles/perfil/imagenEconomia.js`, `imagenLogros.js` e `imagenMovimientos.js` reutilizando `imagen.js` con caché y reutilización del adjunto; `patrimonioDiario.evolucion` añade `desde`, `hasta`, `parcial` y `puntos`; `patrimonio.valorNegocios` se exporta; `economia.js` se parte en `economiaCampos.js` y los formularios de logros en `logrosModales.js` para respetar el límite de líneas. Test nuevo `tests/perfilEconomiaLogrosDibujo.test.js` (cifras y apodo en Economía, reutilización, cambio de apodo, 0/negativos, economía oculta, fallos de dibujo y subida, doble pulsación; medallas, progreso, secretos y Plex ocultos, sin resultados, nombres largos/emojis, fallos y doble pulsación; línea de 30 días, pocos días con «desde el», 0/negativos, sin historial, oculta, fallos y doble pulsación) y expectativas actualizadas en los tests de cabeceras, tarjeta, V2 y casino. `scripts/muestra-perfil.js` añade los casos límite y `medidas-1075.json`; `muestra-perfil-paneles.js` añade muestras con 30 días, pocos días y cero/negativo. Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-150). `/ayuda` no cambia. Muestras generadas en `/var/tmp/dev/muestras-1075/`.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (409 suites, 5020 tests).

## 2026-12-28 (🖼️ /perfil: podio en Rankings y camino del pase, #1074)

- **Podio en 🏆 Rankings**: los rankings de una sola lista (📈 Nivel en la página 1, 🎙️ Voz con sus dos bloques, 💰 Riqueza, 🎰 Casino, 🏅 Logros, 💎 TTCL, ⚽ Apostadores, 🔥 Rachas, 📅 Esta semana, 📆 XP del mes y 🏦 Patrimonio neto) se encabezan con un podio dibujado con los tres primeros (nombre con el apodo del servidor y su cifra; 3.º, 2.º y 1.º suben al elegir el ranking con un GIF sin bucle cuyo último fotograma es igual a la imagen fija; si la animación tarda más de 2 s o falla sale la fija). El texto empieza en el 4.º puesto y conserva tu puesto; 🍿 Plex, ⭐ Valoraciones y 🗓️ Semanas siguen en texto con la cabecera pequeña. El podio sale de la misma lista que el texto, también con la economía oculta (#997): quien la oculta no sale en el podio ni en el texto de 💰 Riqueza, 🏦 Patrimonio neto ni 💎 TTCL y no deja huecos. Con menos de tres personas solo se pintan las que hay y sin datos no se dibuja podio. Si falla el dibujo o la subida sale la pantalla completa en texto con la cabecera pequeña.
- **Camino del pase y top con podio**: en 🛡️ Pase, el resumen muestra el camino dibujado con diez niveles (1-10 o 11-20 según tu nivel) y su estado (cobrado, alcanzado, por alcanzar), animado una sola vez hasta tu nivel al entrar; 🏆 Top del pase usa el mismo podio con el nivel de cada uno. Las imágenes usan el apodo del servidor y no pintan emojis. Las piezas quedan reutilizables para #1075 y #1077: `imagen.js` prepara imágenes `tipo: "imagen"` con `preparar`, PNG/GIF, límite de animación, caché y reutilización; `imagenPodio.js`, `imagenPase.js` y `rankingsPodio.js`; `pantallaV2` acepta `imagen` y `respuestaV2.actualizar`/`editarMismo` aceptan `animada`.
- **Pruebas, muestras y documentación**: test nuevo `tests/perfilPaseRankingsDibujo.test.js` (podio y texto desde la misma lista, economía oculta, menos de tres/sin datos/nombres largos/emojis, camino del pase con estados y bloque 11-20, GIF sin bucle con último fotograma igual y respaldo fijo si falla o tarda, apodo del servidor y redibujo al cambiarlo, reutilización del adjunto, fallo de dibujo y de subida, top del pase) y expectativas actualizadas en los tests de rankings, pase, cabecera, Plex, casino y puesto; `scripts/muestra-perfil.js` y `muestra-perfil-paneles.js` añaden los casos límite, las muestras de las pantallas y `medidas-1074.json`. Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-149). `/ayuda` no cambia. Muestras generadas en `/var/tmp/dev/muestras-1074/`.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`: en verde (408 suites, 5005 tests).

## 2026-12-28 (🖼️ /perfil: tarjeta dibujada y cabeceras, #684)

- **👤 Perfil con tarjeta dibujada**: la ficha de nivel se encabeza con la tarjeta de #1070 (avatar, apodo del servidor —el mismo nombre que la cabecera y el respaldo en texto, y si cambia se redibuja—, rango del título de nivel sin emoji —«Sin rango» si no hay—, nivel, XP, puesto, vitrina visible y gráfica de XP de 30 días con su media; con 0 XP en 30 días o sin historial, en el hueco de la gráfica pone «Sin XP estos 30 días», también en el último fotograma de la animación). Debajo quedan la racha, la voz, el dinero (si se puede ver), la próxima recompensa y la presentación. Los botones de siempre siguen: 🎭 Recompensas de nivel, 🍿 Plex, ✏️ Presentación (solo propio), ⚖️ Comparar, pestañas, Más y el nuevo **📊 Más detalles** (XP total, logros, premios semanales, ventajas, últimos hitos, ⏳ A tu ritmo solo en tu perfil, el total y aviso de pocos días de la XP de 30 días y el evento de XP activo). Si falla el dibujo o la subida, sale la pantalla sin imagen con todos esos datos en texto. La tarjeta no enseña dinero ni la vitrina de Plex oculta para otros; los nombres largos, con emojis o sin avatar no la rompen; el avatar se descarga con límite de 1,5 s y caché acotada.
- **Animación de la tarjeta**: al abrir 👤 Perfil (comando, menú contextual o entrada desde otro panel que abre mensaje nuevo) se llena la barra y crece la gráfica una sola vez con un GIF sin bucle de 700 px cuyo último fotograma es igual a la imagen fija; al volver a la pestaña o repintar tras una acción sale fija. Si la animación tarda más de 2 s o falla, sale la fija. En el podio (#1074) los números de puesto aparecen cuando su barra ya ha subido.
- **Cabecera pequeña en todas las pantallas del panel sin dibujo propio**: subpestañas, subpantallas, Mis ajustes, avisos, cumpleaños, equipos, color, listas, Más, 📌 Pendiente, Más detalles, pase, rankings, logros, recompensas, comparar, Plex y las subpantallas de 💰 Economía; 💰 Economía (principal) no y los formularios tampoco. Se dibuja en un solo punto con `src/paneles/perfil/imagen*.js`, con el color de nombre elegido si lo tiene. Con la imagen, el título de texto no se repite (tampoco en la vista previa del color); si el título lleva algo que la cabecera no enseña (segunda línea, mención, nombre de servidor, emoji con significado o texto que la cabecera recorta o vacía), se conserva aparte como dato. La segunda línea de la cabecera es siempre la persona del perfil que se mira, no quien pulsa. Si la imagen no cambia entre dos pulsaciones se reutiliza el adjunto ya subido (nombre derivado de los datos, sin redibujar ni resubir) y al cambiar de pestaña se sustituye sin dejar adjuntos huérfanos. El avatar no cachea fallos ni comparte nombre la imagen sin avatar con la que sí lo lleva: falla una vez y la siguiente pulsación sale con avatar. Toda pantalla difiere antes de dibujar o descargar y el dibujo usa resvg en async; `PerfilImagen` registra tiempos de dibujo y envío (ms y KB). La subida y reutilización queda como pieza común en `src/paneles/perfil/imagenBase.js` e `imagen.js` para el resto de imágenes del panel (#1074, #1075, #1077).
- **Pruebas, muestras y documentación**: tests nuevos `tests/perfilTarjeta.test.js` y `tests/perfilCabecera.test.js` (apertura animada, fija y reutilizada, fallo de dibujo y de subida, animación que falla/tarda, privacidad y vitrina, perfil vacío/sin avatar/nombre raro, cabecera en todas las pantallas, título sin repetir y con sus datos extra, vista previa del color sin título repetido, segunda línea de la cabecera en perfil ajeno, apodo del servidor en tarjeta/cabecera/respaldo y su cambio redibuja, gráfica con «Sin XP estos 30 días», color de nombre, avatar que no responde y caché sin fallos, fallo de avatar que se recupera en la siguiente pulsación, reutilización y cambio de pestaña, Más detalles y «a tu ritmo», mensaje antiguo en embed) y expectativas actualizadas en los tests de perfil, Plex, rankings y color; `tests/setupEnv.js` impide red real en los tests. Muestras en `scripts/muestra-perfil.js` y `muestra-perfil-paneles.js` (pantallas con la imagen real, respaldo sin imagen, casos límite, barra de XP a media en 01 y 02, 55 con 0 XP y su mensaje en la gráfica, GIF sin bucle de la tarjeta, fotogramas del podio y `medidas-684.json`); generadas en `/var/tmp/dev/muestras-684/`. Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-148). `/ayuda` no cambia. Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (407 suites, 4996 tests).

## 2026-12-28 (📌 /perfil: pendiente hoy, #999)

- **📌 Pendiente en el desplegable Más**: en tu propio `/perfil` hay **📌 Pendiente** (solo en tu perfil y en privado; `/perfil seccion:pendiente` entra directo y `/perfil usuario:otro seccion:pendiente` avisa de que es solo tuyo). Enseña en Components V2, sin imágenes ni botones para cobrar, `/trabajar` (disponible o cuándo vuelve), los encargos de la semana (hechos, caducidad y completados sin cobrar), las misiones del pase (hechas hoy, cuándo salen las siguientes y recompensas sin cobrar) y la racha de XP (días, si hoy ya cuenta o aún no y próxima oportunidad). Solo informa: no cobra, no consume cooldowns ni crea filas, encargos, misiones ni recompensas; no sale lo desactivado en el servidor (pase, racha) ni lo que no tengas permiso de usar (`trabajar`, `pase`). Los datos salen de las mismas funciones que usan los comandos: `trabajo.estado` (con `estadoLimite` de solo lectura), `encargos.deLaSemanaSinEscribir` y `xp.estadoRacha` sin crear la fila de XP.
- **Pruebas y documentación**: test nuevo `tests/perfilPendiente.test.js` (menú solo propio y privado, `seccion:pendiente`, otra persona, valores que coinciden con cada sistema, todo disponible/en espera, sin cobrar, sin datos y con datos viejos, desactivados y ACL, y que abrirla no cambia saldo, historial ni crea filas) y expectativas del desplegable Más actualizadas en `tests/perfilAjustes.test.js` y `tests/perfilPaseInvitaciones.test.js`. Muestras nuevas en `scripts/muestra-perfil-paneles.js` (49 a 52). Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-147); `/ayuda` menciona 📌 Pendiente sin pasar de 4.096 caracteres. Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (405 suites, 4971 tests).

## 2026-12-28 (🙈 /perfil: ocultar la economía en los rankings de dinero, #997)

- **Ocultar la economía saca de los rankings de dinero**: quien activa **🙈 Ocultar mi economía** deja de salir ante los demás en 💰 Riqueza, 🏦 Patrimonio neto y quién más $TTCL tiene en 🏆 Rankings y en `/cripto` (también en «Quién gana más» con TTCL), sin dejar huecos en la numeración; su puesto tampoco cuenta para el de los demás. Su propio «👤 Tu puesto» sale marcado «🙈 oculto para los demás»: en un mensaje público solo con el puesto y en privado (efímero o abierto desde `/perfil privado:sí`) con las cifras. Si todos los del ranking lo ocultan, la lista vacía lo explica; al dejar de ocultarla vuelve a salir, también si ya la tenía oculta antes del cambio. El texto de ⚙️ Mis ajustes, las respuestas al alternarlo y el botón de 💰 Economía avisan de que saca de los rankings.
- **Lo que no cambia**: el premio semanal «El más rico» sigue contando y premiando igual a quien oculta su economía (`dinero.masRicos` lo incluye para la clasificación semanal) y el ranking del casino tampoco cambia. La ficha 🏆 Ranking y ⚖️ Comparar no enseñan dinero de rankings (la segunda ya respeta la economía oculta), y las herramientas del Duende solo consultan el saldo o el puesto propios, no rankings de dinero ajenos.
- **Pruebas y documentación**: tests nuevos en `tests/perfilPrivacidadRankings.test.js` (listas de los tres rankings, sin huecos, puesto propio marcado con y sin cifras, privacidad en `/perfil` y `/cripto`, otro mirando, todos ocultos, oculta antes del cambio, alternar dos veces, quitar y volver a ocultar y premio semanal intacto). Muestras nuevas en `scripts/muestra-perfil-paneles.js` (ranking con «Tu puesto» oculto, en público y en privado, y Mis ajustes con el texto nuevo). Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (del paquete 3 de #1076 solo falta #684), `docs/planificacion/TAREAS.md` (T-146) y `/ayuda`. Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (404 suites, 4964 tests).

## 2026-12-28 (📆 /perfil: XP del mes, #996)

- **📆 XP del mes en 🏆 Rankings**: nuevo ranking en el menú, junto a 📅 Esta semana, con el top 10 de la XP ganada en el mes en curso y «👤 Tu puesto» al final si participas y no sales en el top (también mirando el perfil de otra persona, donde el puesto es el de quien mira). Suma `xp_diaria` del mes natural en hora de Madrid, empieza de cero el día 1, solo cuenta XP mayor que cero (las filas de solo mensajes no salen) y oculta a quien ya no está en el servidor rellenando el top sin huecos. Si el historial de XP del servidor empezó a mitad de este mes, el título dice «(desde el DD/MM)»; si empezó el día 1 o antes, no. Sin nadie con XP se ve «Nadie ha ganado XP todavía este mes.» Los cálculos viven en `src/systems/xp/rankingMes.js` (expuestos por `xpSystem`) y la pantalla en `src/paneles/perfil/rankingsSemana.js`.
- **Pruebas y documentación**: test nuevo `tests/perfilRankingMes.test.js` (suma del mes, día 1 sin arrastrar el mes anterior, historial parcial, sin nadie con XP, ausentes sin huecos, «Tu puesto» en perfil ajeno y pulsar dos veces el menú); `scripts/muestra-perfil-paneles.js` ya genera la muestra `19-ranking-mes` al recorrer los rankings. Actualizados `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (paquete 2 de #1076 terminado y del paquete 3 queda hecho #996; faltan #997 y #684) y `docs/planificacion/TAREAS.md` (T-145).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (403 suites, 4952 tests).

## 2026-12-28 (🛡️ /perfil: pase e invitaciones, #1073)

- **🛡️ Pase en el desplegable Más**: en tu propio `/perfil`, **Más** ofrece **🛡️ Pase** y **⚙️ Mis ajustes**; la opción 🛡️ Pase solo sale en tu perfil, se abre en un mensaje nuevo privado y desaparece de todas las pantallas que pintan el desplegable cuando el pase está desactivado en `/paneladmin` → 🛡️ Pase. `/perfil seccion:pase` entra directo y en privado; con `/perfil usuario:otro seccion:pase` avisa de que el pase es solo tuyo y nadie ve el de otra persona. Conserva sus seis vistas (resumen, niveles, misiones, top, topes e historial) y el menú de temporadas pasadas, ahora en Components V2 con las pestañas de `/perfil` y el desplegable Más al pie. Los botones y menús `pase_*` ya publicados (también en mensajes antiguos en embed) siguen funcionando y se convierten a V2; pulsar `pase_reclamar` dos veces seguidas no cobra nada dos veces y el pase desactivado avisa sin datos. Conserva la clave ACL `pase` (ahora con el nombre «El pase de batalla») y el comando `/pase` desapareció.
- **📨 Invitaciones en 💰 Economía**: tu propia pestaña 💰 Economía trae un botón **📨 Invitaciones** que abre la pantalla en privado (en la economía de otra persona o si está oculta a los demás no sale); se edita en el mismo mensaje si ya era un perfil privado y ◀ Economía vuelve. Conserva la clave ACL `invitaciones` (nombre «Las invitaciones») y el comando `/invitaciones` desapareció. Los componentes del pase y las invitaciones viven ahora en `src/perfil/pase.js` y `src/perfil/invitaciones.js`; el panel de ACL menciona las dos claves y el de `/paneladmin` ya no nombra `/pase`. `/ayuda` apunta a `/perfil` → **Más** → 🛡️ Pase y a 💰 Economía → 📨 Invitaciones, y la sección Niveles cabe en 4.096 caracteres (4.073). El test vigía `tests/comandosQuitados.test.js` añade `pase` e `invitaciones` (quedan 31 comandos).
- **Presentación desde Mis ajustes**: guardar o borrar la presentación desde ⚙️ Mis ajustes repinta Mis ajustes en privado con el aviso y la presentación nueva, en lugar de dejar la anterior. El botón ✏️ Presentación de 👤 Perfil y el modal `presentacion_modal` ya publicados siguen funcionando sin convertir ni sobrescribir el mensaje público; el modal de Mis ajustes usa su propio id para saber de dónde viene.
- **Pruebas, muestras y documentación**: tests nuevos en `tests/perfilPaseInvitaciones.test.js` y actualizados los de pase, invitaciones, ajustes personales, ayuda, ACL y comandos quitados; `scripts/muestra-perfil-paneles.js` añade las muestras del desplegable Más, las vistas del pase e historial, 💰 Economía con 📨 Invitaciones y la pantalla de invitaciones. `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (paquete 2 de #1076 terminado; sigue el paquete 3: #996, #997 y #684) y `docs/planificacion/TAREAS.md` (T-144). Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (402 suites, 4.945 tests).

## 2026-12-28 (⚙️ /perfil: presentación, cumpleaños y equipos en Mis ajustes, #1072)

- **📋 Presentación, 🎂 Cumpleaños y ⭐ Equipos favoritos en ⚙️ Mis ajustes**: los tres botones salen en su propia
  fila antes de las pestañas y el resumen enseña la presentación, la fecha guardada y cuántos equipos sigues. La
  presentación abre el formulario de siempre (vacío la borra) y sigue saliendo en 👤 Perfil; el botón ✏️ Presentación
  de 👤 Perfil y `presentacion_editar_*` / `presentacion_modal` ya publicados siguen funcionando. El cumpleaños muestra
  el tuyo (o que no hay), lo guarda con un formulario de día y mes, deja borrarlo y enseña los próximos cinco del
  servidor; un día o mes que no es número y una fecha imposible se rechazan con un mensaje claro y el 29 de febrero
  vale, sin cambiar los anuncios. Equipos favoritos lista tus equipos y sus próximos partidos, busca por nombre en un
  formulario y elige de una lista de hasta 25 resultados (sin resultados lo dice), sigue hasta 10 sin duplicar y deja
  de seguir con un desplegable.
- **Desaparecen `/presentacion`, `/cumpleaños` y `/favoritos`**: sus botones y formularios viven ahora en
  `src/perfil/presentacion.js`, `cumple.js` y `equipos.js`, y conservan sus claves ACL `presentacion`, `cumpleaños`
  y `favoritos` (también en los mensajes ya publicados y en la opción ✏️ Presentación de 👤 Perfil); los avisos ya no
  nombran los comandos quitados y apuntan a `/perfil` → ⚙️ Mis ajustes. `/ayuda` y el panel de ACL recogen el sitio
  nuevo, y el test vigía `tests/comandosQuitados.test.js` añade los tres nombres. Los equipos siguen siendo globales
  por cuenta y el cumpleaños por servidor; sin migración.
- Tests nuevos y ampliados en `tests/perfilAjustesPersonales.test.js`, `presentacion.test.js`, `cumpleanos.test.js`,
  `equiposFavoritos.test.js`, `parte8Admin.test.js` y `comandosQuitados.test.js` (quedan 33 comandos). Muestras
  actualizadas en `scripts/muestra-perfil-paneles.js`.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (401 suites, 4938 tests).

## 2026-12-28 (⚙️ /perfil: Mis ajustes con avisos y privacidad, #998)

- **⚙️ Mis ajustes dentro de `/perfil`**: en tu propio perfil aparece debajo de las pestañas el desplegable **Más**
  (solo en tu perfil; las pantallas ajenas no lo llevan), y elegir **⚙️ Mis ajustes** abre siempre un mensaje privado
  nuevo sin tocar el perfil público. `/perfil seccion:ajustes` entra directo y en privado; con `/perfil usuario:otro
  seccion:ajustes` avisa en privado de que los ajustes son solo tuyos. La pantalla reúne en un solo desplegable los
  interruptores de 🔔 aviso del domingo, 📢 anunciar mis niveles, 🙈 ocultar mi economía y 🍿 ocultar mis logros de
  Plex; los botones de domingo, niveles y 🎨 color de nombre salen de 👤 Perfil, y ocultar economía y Plex siguen
  también en 💰 Economía y 🏅 Logros, reflejándose en ambos sitios. Los botones ya publicados de domingo, niveles,
  colores y avisos siguen funcionando.
- **`/avisos` desaparece**: sus botones y menús (`avisos_*`) se mueven a `src/perfil/avisos.js` y el panel pasa a V2
  dentro de Mis ajustes, con su clave ACL `avisos` conservada para canal y rol (también en los mensajes ya
  publicados; el aviso ya no nombra `/avisos`). Los textos del bot que lo mencionaban (`/ayuda`, DM y anuncios)
  apuntan ahora a `/perfil` → ⚙️ Mis ajustes. La privacidad de las reseñas de Plex se enlaza sin moverla.
- **🎨 Color de nombre con vista previa**: al elegir un color se dibuja una vista previa con la base de
  `perfilDibujo` (responde a Discord antes de dibujar; si falla el dibujo o la subida se puede confirmar sin imagen) y
  solo se aplica al pulsar ✅ Confirmar; Cancelar vuelve al menú. Sigue exigiendo el nivel 50 y los menús ya
  publicados llevan a la vista previa. `respuestaV2` reconoce también los paneles V2 de Plex como ajenos.
- Se añade el test vigía `tests/comandosQuitados.test.js`: ningún texto de `src/` debe nombrar los comandos quitados
  por la épica #1076 (ahora `avisos`; las tareas siguientes solo añaden su nombre a la lista). Tests nuevos:
  `tests/perfilAjustes.test.js` (11) y ampliado `tests/avisosDm.test.js`; `scripts/muestra-perfil-paneles.js` añade
  las muestras de Mis ajustes, avisos, vista previa del color y el Perfil sin los botones que se van.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (400 suites, 4935 tests).

## 2026-12-28 (🧩 /perfil: todas las pantallas en Components V2, #1071)

- **Todas las pantallas de `/perfil` pasan a Components V2** en un contenedor con su color, sin embeds ni `content`:
  Perfil, Economía y sus subpantallas (Movimientos, Transferir, Encargos, Límite de pérdidas, Negocios, Seguro
  antirrobo y Depósito), Logros, Vitrina, Comparar, Color, Plex, Recompensas y todos los Rankings. La base común es
  `src/paneles/perfil/pantallaV2.js`: cabecera con miniatura/avatar, bloques de texto, avisos, pie, filas y recorte
  a 4.000 caracteres contando etiquetas; se mantiene por debajo de 40 componentes y con `allowedMentions: { parse: [] }`.
- **La navegación edita el mismo mensaje** (también los mensajes antiguos en embed, que se convierten a V2 al pulsar)
  y solo **◄ Perfil** de la portada V2 del casino abre el perfil en un mensaje nuevo privado; **🎲 Juegos** sigue
  abriendo `/casino` aparte y el menú «Ver perfil» sigue abriendo en privado. Se distingue de dónde viene la pulsación
  en `src/perfil/respuestaV2.js`, que difiere antes del trabajo lento (`deferReply`/`deferUpdate`) y edita siempre con
  `attachments: []`. Los avisos que iban en `content` (logros ya cobrados, ocultar Plex, compara contigo, color) pasan
  a texto del panel.
- **Se mantienen permisos, privacidad y compatibilidad**: solo quien abrió el panel puede pulsar sus botones, menús y
  modales (también los de dinero y encargos), lo oculto sigue oculto al mirar a otra persona y los customIds
  publicados no cambian. Los constructores compartidos que usan `/casino`, `/cripto`, la tienda y `/plex` no cambian
  su salida.
- Tests: nuevo `tests/perfilV2.test.js` (8 tests) y actualizados los tests de `/perfil`, economía, encargos, límite,
  negocios, seguro, depósito, Plex y rankings a V2. `scripts/muestra-perfil.js` amplía las muestras con las 41
  pantallas/estados de `/perfil` en PNG y HTML (`scripts/muestra-perfil-paneles.js`).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (398 suites, 4917 tests).

## 2026-12-28 (🖼️ /perfil: muestras dibujadas de la tarjeta, cabeceras y rangos, #1070)

- **Dibujo nuevo para `/perfil` en `src/paneles/perfilDibujo/`** sin conectar nada aún a `/perfil`: tarjeta grande
  de 👤 Perfil (sin dinero ni datos que se puedan ocultar), cabecera pequeña de las demás pantallas, diez tarjetas
  por rango de serie (Bronce, Hierro, Plata, Oro, Platino, Diamante, Master, Grandmaster, Perro y Mamut) con color y
  patrón propios (sin rango o con un rango desconocido cae al estilo de serie), y las tres animaciones de la maqueta
  (tarjeta, podio y camino del pase) en GIF a 600 px de ancho, con el render async de `src/systems/casino/dibujo.js`
  y la paleta/recorte de `src/systems/casino/gif.js`, cediendo el event loop entre fotogramas.
- **Texto:** los nombres se limpian de emojis y caracteres que Outfit no pinta (no salen cuadrados ni huecos) y los
  largos se recortan con `…`; sin avatar queda la inicial y la vitrina vacía se anuncia en la tarjeta. El script
  `scripts/muestra-perfil.js` saca todas las muestras y casos límite con datos inventados a una carpeta fuera del repo.
- Maquetas aprobadas copiadas tal cual a `docs/planificacion/diseno/perfil/` (sin formato: van en `.prettierignore`).
  `docs/SIGUIENTES_PASOS.md` recoge la épica #1076 (`/perfil`, 6 paquetes, una sola versión al final; mientras dure,
  un arreglo urgente saldría como hotfix desde `main`).
- Tests: nuevo `tests/perfilDibujo.test.js` (5 tests). Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`
  en verde (397 suites, 4908 tests).

## 2026-12-28 (✂️ PPT al mejor de 3: un botón antiguo no juega dos manos, #1061)

- **En un mensaje antiguo de PPT al mejor de 3, pulsar dos veces seguidas juega una sola mano**: el botón sin número de
  mano (`casino_ppt3_sig_{jugada}`) solo vale la primera vez y solo en el mensaje de su serie; la segunda pulsación
  avisa en privado sin tocar la serie ni el mensaje actual. Un botón antiguo pulsado mucho después, o desde el mensaje
  de otra serie, tampoco juega ni pisa la serie en curso. La serie no queda bloqueada: se termina con los botones
  nuevos del mensaje editado, y las series a medias de antes del arreglo aceptan el botón antiguo una vez.
- Tests: nuevo `tests/pptSerieBotonAntiguo.test.js` (6 tests, 4 fallan antes del arreglo); `pptMejorDeTres` usa los
  botones con número de mano al encadenar manos.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (396 suites, 4903 tests).

## 2026-12-28 (🃏 blackjack natural: si falla la respuesta se ve el resultado, #1060)

- **Un blackjack natural enseña el resultado aunque falle la mesa**: si el envío con imagen falla se reintenta solo
  con texto; si tampoco se puede enseñar, se avisa en privado con el resultado y lo cobrado (también tras decidir el
  seguro, con su nota). La mano ya está liquidada y cerrada, así que no se devuelve la apuesta ni se paga o cobra dos
  veces, y el panel del jugador no se borra. `responderNatural` usa `avisoPrivado`; el respaldo de `iniciarPartida`
  sigue solo para las partidas sin resolver.
- Tests: nuevo `tests/blackjackNaturalRespuesta.test.js` (6 tests, 3 fallan antes del arreglo): comando y panel falso
  con reintento de texto y con aviso privado, Discord caído también en el aviso, natural tras el seguro y doble
  pulsación del seguro.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (395 suites, 4897 tests).

## 2026-12-28 (🛡️ respuestas diferidas sin «pensando…» colgado, #1059)

- **Si falla lo que va después de diferir, no queda una respuesta colgada y el aviso es privado**: póker al publicar la
  mesa, cartas y acciones, bingo al publicar la sala, mostrar la sala, ver el cartón o empezar, crear quiniela, la
  lista de apuestas, la portada del casino y la respuesta inicial de blackjack y adivinar limpian su `deferReply` propio
  antes de mandar el aviso efímero. Nunca se borra el panel del jugador: tras `deferUpdate` o en la interacción falsa
  del panel (`makeFakeInteraction`, ahora marcada como diferido de panel) no se llama a `deleteReply`; `avisoPrivado`
  tolera que Discord tampoco responda al borrar o al avisar (lo registra y sigue). `responderInicio` deja reutilizable
  la respuesta inicial para #1060 y el dinero se devuelve una sola vez.
- Tests: nuevo `tests/casinoDiferidoSinColgar.test.js` (14 tests, fallan antes del arreglo): póker y bingo desde
  comando y panel, doble pulsación de Abrir mesa, blackjack y adivinar desde comando y panel falso, Discord caído al
  borrar y avisar, crear quiniela, apuestas y portada.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (394 suites, 4891 tests).

## 2026-12-28 (🛡️ el límite de pérdidas cuenta los retos, #1058)

- **Lo perdido en retos cuenta para el límite de pérdidas**: `perdidasDelPeriodo` suma también el tipo `retos` del
  historial (la entrada retenida en negativo y el premio o la devolución en positivo; el impuesto va como `impuesto` y
  no compensa), así que con un límite de 100 tras perder un reto de 100 no se puede crear ni aceptar otro, y lo
  devuelto o ganado compensa. Los retos en juego cuentan como retenidos hasta que se cobran o devuelven; lo que ya
  estaba en juego se puede terminar y cobrar. El texto del panel de límites y de `/ayuda` y
  `docs/FUNCIONALIDADES.md` lo dicen igual.
- **Subir una contraoferta solo suma la diferencia**: `aceptarContraoferta` comprueba el límite sobre la diferencia
  cuando la cantidad original ya está retenida, no sobre la cantidad nueva entera (#1058). El resto de comprobaciones
  de retos (crear, aceptar, revancha, doblar) ya miraban solo lo que se cobra en ese momento.
- Tests: nuevos `tests/limitePerdidasRetos.test.js` (fallan antes del arreglo): pérdida y ganancia en retos, límite
  para crear y aceptar, contraoferta que sube dentro y fuera del límite, doble clic en aceptar y en la contraoferta,
  reto en juego que termina y cobra, y reto cancelado, rechazado o caducado que devuelve y libera el límite.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (393 suites, 4877 tests).

## 2026-12-28 (🎰 tragaperras: GIF del resultado desde el panel, #1057)

- **La tragaperras conserva el GIF del resultado también lanzada desde el panel**: al tirar con los botones de importe
  (`casino_play_tragaperras_*`) y con **🔄 Repetir**, el mensaje edita solo texto y botones con el adjunto que ya
  subió, sin volver a subirlo ni caer al PNG de respaldo. La interacción falsa del panel (`makeFakeInteraction` en
  `src/commands/juegos/juegos.js`) pasa ahora por `edicionV2` con `conservarAdjuntos`, que respeta la referencia
  `{ id, filename }` solo cuando quien llama la pide; el resto de pantallas sigue mandando `attachments: []`. Si
  Discord rechaza la edición, se sigue usando el PNG final.
- Tests: nuevos casos en `tests/tragaperrasDibujo.test.js` por el camino real del panel, «Repetir», fallo de la
  edición con respaldo PNG, doble pulsación desde el panel y cambio de pantalla sin arrastrar la imagen (el del panel
  falla antes del arreglo).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (392 suites, 4868 tests).

## 2026-12-28 (🎰 respuestas a tiempo y carreras con muchos ganadores, #1049, #1050)

- **Apuestas, quiniela, póker, bingo y portada difieren antes de trabajar (#1049)**: la lista de apuestas (comando y
  botones) y crear quiniela difieren antes de llamar a la Odds API; póker y bingo antes de actuar y dibujar (acciones,
  subir, reparto, cartas privadas, cartón y empezar o publicar la sala); y la portada de `/casino` antes de dibujar la
  cabecera, también al volver con ◄ Casino. Los avisos privados siguen siendo privados después de diferir (followUp
  efímero tras `deferUpdate`, borrado de la respuesta diferida y aviso efímero tras `deferReply`), las respuestas
  públicas abiertas desde un perfil privado siguen siendo públicas y un doble clic no actúa dos veces (turno del póker,
  estado de la sala de bingo y cerrojo al crear la quiniela). Usa los ayudantes `diferir`, `avisoPrivado` y
  `sinEfimero` de `src/discord/respuestas.js`.
- **Carreras con muchos ganadores (#1050)**: la lista de quién cobra se recorta con «…y N más» para que el panel V2
  quepa en los 4.000 caracteres y el anuncio en los 2.000, tanto con imagen como sin ella.
- Tests: `tests/casinoDiferirAntes.test.js` y `tests/carrerasGanadores.test.js` (fallan antes del arreglo) y ajustes
  en `casinoEdicionV2`, `casinoRestoDibujo`, `parte2Juegos` y `tragaperrasDibujo`.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (392 suites, 4863 tests).

## 2026-12-28 (🎰 tragaperras: GIF por tirada que frena en el resultado, #1040)

- **GIF por tirada en la tragaperras**: al tirar, los carretes giran y paran de uno en uno en los símbolos que han
  salido de verdad, con las esquinas redondeadas; el último fotograma ya es la escena del resultado (premio, neto y
  bote actualizado), sin quedarse congelado en símbolos falsos ni saltar un segundo después. La paleta fija y los
  sprites se preparan una sola vez y cada tirada se codifica con omggif cediendo el event loop
  (`src/systems/casino/gif.js`, `src/juegos/casino/tragaperrasGif.js`; las utilidades se mueven de
  `scripts/gif-utils.js` a `src/systems/casino/gif.js`).
- **Se liquida antes de animar**: el premio dibujado es el ya cobrado (incluido RTP y jackpot), el bote del giro es el
  anterior y el final el actualizado; texto, saldo y botones no aparecen hasta que acaba la animación. Al acabar se
  editan solo texto y botones conservando el adjunto (sin resubir), con el `attachments` `{ id, filename }` como en el
  bingo; si no se puede conservar, se recurre al PNG final como antes.
- **Respaldos y automática**: si falla generar el GIF se sigue como antes (GIF genérico y PNG final, o solo texto) y
  se cobra y paga una sola vez; un reinicio a media animación no devuelve además lo apostado porque la tirada ya está
  liquidada. La tirada automática sigue con el GIF genérico, que ahora va en bucle
  (`assets/tragaperras/girando.gif`). `omggif` y `gifenc` pasan a dependencias de producción: hay que reconstruir la
  imagen Docker.
- **Muestras y tests**: `scripts/muestra-casino.js` guarda los GIF de sin premio, doble, triple y jackpot y una hoja
  PNG con varios fotogramas; `tests/tragaperrasDibujo.test.js` comprueba carretes parando de uno en uno, último
  fotograma = resultado, bote anterior durante el giro, esquinas redondeadas, conservación del adjunto, respaldo,
  doble clic, otra persona, reinicio a media animación y fallos de Discord. `docs/FUNCIONALIDADES.md`, `DEPLOY.md` y
  `TAREAS.md` (T-133) al día.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (390 suites, 4849 tests).

## 2026-12-28 (◄ Perfil desde la portada del casino, #1041)

- **◄ Perfil desde la portada V2 del casino**: si el mensaje pulsado es Components V2, los botones y menús de `/perfil`
  ya no intentan editar ese mensaje con embeds (Discord lo rechazaba con 50035); abren el perfil o su pantalla en un
  mensaje nuevo privado y lo marcan para que sus botones sigan en privado. Cubre el ◄ Perfil de la portada (pública o
  privada), las pestañas, la vitrina, los menús, los modales y los botones antiguos de `/perfil`, `/nivel` y `/logros`;
  los mensajes clásicos siguen editándose igual y solo quien abrió el panel puede usar sus botones.
- Tests: `tests/perfilDesdeV2.test.js` (falla antes del arreglo).
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (390 suites, 4846 tests).

## 2026-12-28 (🎰 doble clic en el casino y manos de PPT al mejor de 3, #1045, #1048)

- **Doble clic en rasca y PPT de una mano (#1045)**: cada jugador tiene un turno propio mientras dura su partida; la
  segunda pulsación avisa en privado de que ya hay una partida en curso y no cobra ni juega otra. La respuesta se
  difiere antes de dibujar para responder dentro de los 3 s de Discord, y el turno se suelta al terminar o si falla
  Discord, así que se puede volver a jugar después de ver el resultado. Revisados el resto de botones que juegan: el
  doble o nada retira la oferta antes de cobrar, tragaperras y ruleta ya tenían su turno, y blackjack, adivinar y PPT
  al mejor de 3 ya encolan y comprueban la partida en curso.
- **PPT al mejor de 3 con la mano en el botón (#1048)**: el customId es `casino_ppt3_sig_{mano}_{jugada}`; pulsar dos
  veces la misma mano solo la juega una vez y un botón de una mano ya jugada responde en privado sin tocar el
  mensaje actual ni jugar otra. Los ids antiguos `casino_ppt3_sig_{jugada}` de mensajes que ya estaban en curso
  siguen valiendo para no dejar la serie bloqueada.
- Tests: `tests/casinoDobleClic.test.js` (falla antes del arreglo) y ajustes en `casinoRestoDibujo`, `parte2Juegos` y
  `pptMejorDeTres`.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (389 suites, 4841 tests).

## 2026-12-28 (🃏 seguro del blackjack y respuesta inicial, #1044, #1046)

- **Seguro del blackjack (#1044)**: al pagar el seguro se apunta en la partida activa con su parte de dinero negro y se
  suma a `state.negro`, igual que doblar o separar. Si el bot se reinicia antes de liquidarlo se devuelven apuesta y
  seguro como se pagaron; cuando el seguro ya está liquidado deja de contar como dinero en juego (no se devuelve otra
  vez) y pulsarlo dos veces no cobra dos veces.
- **Respuesta inicial de blackjack y adivinar (#1046)**: la interacción se difiere antes de dibujar para responder
  dentro de los 3 s de Discord aunque el dibujo tarde, sin cambiar los avisos privados (siguen saliendo efímeros). Si
  falla la respuesta inicial, se devuelve la apuesta como se pagó (incluida la parte de dinero negro), se libera la
  partida en memoria y en `casino_partidas_activas`, y se puede empezar otra sin jugar gratis la fallida.
- Tests: `tests/blackjackSeguroReinicio.test.js` y `tests/casinoRespuestaInicial.test.js`.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (388 suites, 4835 tests).

## 2026-12-28 (⚔️ devoluciones de retos y entradas del casino bloqueadas, #1043, #1047)

- **Retos (#1043)**: devolver un reto (cancelar, rechazar, caducar, empate, abandono o contra el Duende) devuelve el
  importe entero al efectivo, sin impuesto de ingreso ni bote. Los premios ganados siguen pagando el impuesto como
  antes. Una devolución no es un ingreso: no cobra la deuda con el Duende, y como los retos cobran solo del efectivo
  no hay parte de dinero negro que devolver. Cancelar dos veces no devuelve dos veces.
- **Entradas del casino (#1047)**: con la autoexclusión activa o el límite de pérdidas alcanzado no se puede inscribir
  ni pagar en torneos, entrar al bingo, sentarse al póker, doblar o separar en el casino (tampoco el doble o nada) ni
  crear, aceptar o doblar en retos; torneos y retos comprueban las dos protecciones y bingo, póker y `descontarExtra`
  el límite que les faltaba. Lo que ya estaba en juego se puede terminar y cobrar.
- Tests: `tests/retosDevolucion.test.js` y `tests/entradasAutoexclusionLimite.test.js`.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (386 suites, 4828 tests).

## 2026-12-28 (🎡 ruleta y 🎰 tragaperras con detalle no JSON, #1039)

- **Últimos números y jackpots aguantan filas antiguas**: `ultimosNumeros` y `ultimosJackpots` comprueban
  `json_valid(detalle)` dentro de un `CASE` antes de hacer `json_extract`, así que una fila de `casino` con `detalle`
  que no es JSON ya no rompe la consulta y se devuelven las demás tiradas; abrir 🎡 Ruleta en `/casino` dos veces
  seguidas funciona con esos datos de antes.
- **Cobro y pago a salvo**: en la ruleta, los últimos números se leen antes de `liquidarTirada` dentro de un
  `try/catch` (así la imagen enseña las 6 tiradas anteriores y no la que acaba de salir) y un fallo al leerlos solo
  deja el aviso en el log; la tirada se cobra y se paga igual.
- Tests: `tests/casinoDetalleNoJson.test.js` cubre los dos selectores con filas de `detalle` no JSON, abrir el panel
  dos veces, una tirada con `ultimosNumeros` fallando y que la imagen no repita el número recién salido.
- Sin migraciones ni cambios en los datos guardados. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en
  verde (384 suites, 4816 tests).

## 2026-12-28 (🃏 póker y 🏆 torneo dibujados, #1019)

- **Póker en Components V2 con la mesa dibujada**: la mesa pública lleva el tapete, las cartas comunitarias (con
  huecos punteados para las que faltan), el bote, los asientos con nombre y fichas, el turno resaltado en verde y, al
  terminar la mano, el ganador resaltado y el resultado; con 6 jugadores y nombres largos los asientos se leen en
  móvil (700×420, textos de 22 px o más y nombres recortados). Las cartas de cada uno siguen siendo privadas: el
  mensaje público nunca las enseña antes del final y **🃏 Mis cartas** responde en privado con las dos cartas dibujadas
  (`poker-cartas.png`). Con imagen no se repiten en texto las cartas ni los asientos; si falla el dibujo o la subida,
  la mano sigue con el texto completo y se paga igual.
- **Torneo en Components V2 con el podio dibujado**: el mensaje público y la vista privada de 🃏 Salas llevan el podio
  de los tres primeros con nombre y, en inscripción y en directo, lo que le tocaría a cada puesto con el bote actual
  (misma regla 50/30/20 y redondeo que paga), con los tres escalones numerados aunque no tengan nadie y sin
  guiones; al terminar se pinta el reparto real y
  se paga como siempre. La línea de horario con fecha y marcas relativas de Discord va siempre en el texto, haya imagen
  o no, y mientras se juega solo se redibuja si ha cambiado la clasificación o la fase (firma por torneo). Si falla el
  dibujo o Discord, el torneo se resuelve y paga igual.
- **Mensajes antiguos en embed**: las mesas y torneos publicados antes del cambio se siguen editando (botones, cron,
  reparto y cierre) y pasan a V2 sin dejar content, embeds ni adjuntos viejos, reutilizando `discord/envios/salasComun.js`.
  Las reglas, cobros, liquidación y DM no cambian. Los nombres de las escenas salen de la tabla `usuarios` (se
  registran al abrir mesa, sentarse e inscribirse).
- **Nombres y primera publicación**: si una persona no tiene nombre en `usuarios` (mesas o torneos anteriores) la
  escena pinta «Jugador» en vez de su id; la primera publicación de mesa y torneo pasa el `conImagen` para no repetir
  en texto lo que ya está en la imagen.
- **Muestras y tests**: `scripts/muestra-casino.js` añade mesa esperando, mesa recién abierta, antes del flop, flop,
  turn, river, final con ganador, retirada, mesa cerrada, cartas privadas y 6 jugadores con nombres largos de póker;
  torneo recién publicado, abierto, en directo con 6 jugadores, terminado con reparto y cancelado. `tests/casinoPokerTorneoDibujo.test.js` cubre escenas
  legibles, privacidad de las cartas antes del final, fallo del dibujo y de Discord, mensajes antiguos desde botones y
  cron, doble clic y permisos, repintado solo si cambia el torneo y límites V2. `docs/FUNCIONALIDADES.md`,
  `TAREAS.md` (T-128) y `SIGUIENTES_PASOS.md` al día.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (383 suites, 4811 tests).

## 2026-12-28 (🎱 bingo y 🏇 carreras dibujados, #1018)

- **Bingo en Components V2 con escena dibujada**: el mensaje público lleva a la izquierda el tablero de los 75
  números (B-I-N-G-O) con los ya cantados marcados en dorado, y a la derecha última bola, anteriores y bote, sin el
  cartón de nadie y legible en móvil; el cartón de 5×5 solo lo ve su dueño con **🎫 Mi cartón** en privado. Las salas
  muestran su estado (esperando, en juego, terminada o cancelada) y, si falla el dibujo o la subida del adjunto, se
  juega, se paga y se anuncia igual.
- **El canto del bingo mantiene su ritmo de 3 segundos** (`PAUSA_MS`): el texto se edita en cada bola y la escena
  pública se redibuja cada 5 bolas y al acabar; entre medias se edita solo el texto conservando el adjunto, listando
  su `{ id, filename }` en `attachments` (el id sale del `attachment_id` de la galería o de su URL de CDN). Si no se
  sabe el id o Discord rechaza la edición, se vuelve a subir la imagen. Con imagen, la pista y el cartón en texto no
  se duplican: solo salen si falla el dibujo o la subida.
- **Carreras en Components V2 con la pista dibujada**: los seis caballos con sus cuotas y lo apostado, los botones de
  apuesta en el mensaje abierto, 5 fotogramas animados con las posiciones y, al resolverse, las posiciones del último
  fotograma con el ganador en la meta y su carril resaltado en dorado y quién cobra. El ganador no se destaca durante
  la animación, los nombres no quedan tapados por los caballos y el carril empieza en x=24 hasta 676. Las reglas,
  cobros y anuncios no cambian.
- **Mensajes antiguos en embed**: las salas y mensajes publicados antes del cambio se siguen editando y pasan a V2 al
  pulsar sus botones o al editarlos el cron/canto (con `edicionV2`: `content: null`, `embeds: []`, `attachments: []` y
  el flag V2), también si la escena se sube con imagen nueva.
- **Piezas comunes para las salas**: `discord/envios/salasComun.js` centraliza publicar/editar con escena, el respaldo
  sin imagen, la edición solo de texto conservando adjuntos y la limpieza de embeds antiguos; queda reutilizable para
  póker y torneo (#1019). Las escenas nuevas están en `paneles/bingoDibujo.js` y `paneles/carreraDibujo.js`, sobre la
  base de dibujo de `systems/casino/dibujo.js`, y los paneles usan `paneles/v2Comun.js`.
- **Muestras y tests**: `scripts/muestra-casino.js` añade sala abierta, sala larga de 6 jugadores, en juego, ganada,
  cartón privado y cancelada de bingo; carrera abierta, con apuestas, en juego (con posiciones variadas), resuelta
  ganando, perdiendo y con muchos ganadores; relee el estado real tras cada cambio y pinta bien los bloques de código
  del HTML. `tests/casinoSalasDibujo.test.js` cubre el cartón privado, el tablero público, el redibujado cada 5 bolas,
  la edición de solo texto con el adjunto validado como Discord, los repliegues a resubir, el ritmo de 3 segundos,
  fallos de dibujo/subida/Discord, doble clic, permisos, mensajes antiguos en embed y los límites de V2.
  `docs/FUNCIONALIDADES.md`, `TAREAS.md` (T-127) y `SIGUIENTES_PASOS.md` al día.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (382 suites, 4793 tests).

## 2026-12-27 (🧹 lint y formato con Bun, #1027)

- **`npm run lint`, `lint:fix`, `format`, `format:check` y `check` usan Bun** (`bun lint --no-script` / `bun fmt --no-script`):
  leen `eslint.config.js` y `.prettierrc.json` sin cambiar reglas ni formato. `npm run check` encadena esos dos pasos
  con Jest, que sigue en Node; el bot sigue en Node y la imagen de producción no instala Bun (`devDependencies`).
- **`bun` fijado a `1.5.0`** en `devDependencies`: la CI y cualquier `npm ci` usan la misma versión, sin instalaciones
  globales. Con `bun lint --doctor`, las 70 reglas corren de forma nativa y ninguna necesita JavaScript.
- **`eslint` y `prettier` se quedan de momento** instalados por si hay que volver atrás; su retirada a partir del
  2027-01-10 queda apuntada como deuda técnica (DT-30). `@eslint/js` y `globals` se quedan porque los carga
  `eslint.config.js`.
- **Comprobado a mano**: un fichero con `var`, `==` y `require("discord.js")` desde `src/systems/` hace fallar
  `npm run lint` con los mismos 3 errores que ESLint, y uno mal formateado hace fallar `npm run format:check`;
  `npm run format` deja los 1.240 ficheros sin cambios. `CONTRIBUTING.md`, `AGENTS.md`, `README.md`, las skills y
  `SIGUIENTES_PASOS.md` al día.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (381 suites, 4776 tests).

## 2026-12-27 (⚔️ retos y «Lo mío» con el panel ordenado, #1012)

- **Pestaña ⚔️ Retos y mensaje público de cada reto en V2 sin imagen**: la pestaña lleva tu efectivo y banco, los grupos
  **TE TOCA A TI**, **ESPERANDO RESPUESTA**, **EN JUEGO** y **ÚLTIMOS**, y cada reto en su bloque con el botón **Ver** al
  lado que abre su mensaje; con más de dos retos por grupo salen dos y «…y N más» (los separadores solo se ponen si
  caben en los 40 componentes). El mensaje público (partido, duelo o porra) mantiene su color por estado: las menciones
  al rival van dentro del texto con `allowedMentions` (solo suena el rival; en un reto abierto no suena nadie) y la
  porra abierta enseña cada opción con su botón al lado. Los retos creados antes del cambio se aceptan, resuelven y
  cancelan editando el mensaje viejo por `channelId`/`messageId` (vacía `content`/`embeds`, manda `attachments: []` y
  pone el flag V2); el cron, la liquidación y el panel admin también editan así.
- **📋 Lo mío en V2**: cabecera con el resumen de Casino, Apuestas y Retos y la cartera; cada partido, quiniela,
  combinada, sistema o alerta en juego va en su bloque con su botón al lado (**Cancelar**, **Ver** o **💸 Retirar**),
  hasta cinco bloques y «…y N más» (los menús de cancelar y cash-out siguen para el resto); las resueltas van por
  grupos y la pantalla de **📊 Stats** pasa también a V2 nativo. Se mantienen los customId y menús antiguos, que al
  pulsarlos convierten el mensaje viejo.
- **Edición de mensajes antiguos**: todo `update`/`editReply` que manda V2 desde casino, apuestas y retos usa
  `edicionV2` y vacía `content`, `embeds` y `attachments` (Discord lo exige al pasar un embed a Components V2); en las
  ediciones con imagen se conserva el adjunto nuevo. Incluye listado, ficha, quiniela, exchange, combinada, liga,
  Retos (pasos, mano de blackjack, porra), Lo mío, Repetir, autoexclusión y portada. Un test recorre esos botones,
  selects y modales con un mensaje viejo en embed.
- **Retos y Lo mío completos**: en cada grupo de Retos, los que no caben con su botón `Ver` salen en su propio bloque
  de líneas compactas dentro del grupo (con su enlace `#id` al mensaje y «…y N más» solo si aún quedan sin listar),
  repartiendo el hueco entre grupos; en Lo mío las jugadas que no caben con botón salen en líneas compactas mientras
  quepan en los 4.000 caracteres. Los nombres largos se recortan antes de montar negritas o enlaces para no dejar
  markdown a medias.
- **Limpieza del adaptador**: las piezas V2 comunes pasan a `paneles/v2Comun.js` (antes `apuestasV2.js`), se retira el
  export `COLOR_V2` sin uso y se dejan de usar `aV2`/`interaccionV2` en lo ya convertido (apuestas, Repetir, Retos,
  Lo mío, Stats, `/casino` y la vuelta de Sacar del banco). Se quitan `filasPartido` (solo lo usaban tests) y
  `embedApuestaRegistrada`. El adaptador `paneles/v2.js` (`aV2`, `interaccionV2`, `conImagen`) sigue siendo necesario
  en las partidas dibujadas de `juegos/casino/*`, porque sus vistas de texto aún se construyen como embed y se
  convierten al responder.
- **Muestras y tests**: `scripts/muestra-casino.js` añade la pestaña de Retos (vacía, llena y larga), bloqueos, pasos,
  mano de blackjack, cara a cara, los mensajes públicos de reto en todos sus estados (partido, duelo, ganado, perdido,
  cancelado, blackjack, porra abierta/cerrada/resuelta/devuelta y largo), Lo mío con aviso y con muchas jugadas
  largas, y Repetir; `tests/casinoRetosYMioV2.test.js` cubre retos antiguos, menciones, límites, vacíos, botones de
  jugadas, líneas compactas y doble clic, y `tests/casinoEdicionV2.test.js` comprueba la edición de mensajes antiguos
  en todos esos módulos (también con imagen). Las muestras releen cada reto de la BD después de cada cambio de estado.
  `docs/FUNCIONALIDADES.md`, `TAREAS.md` (T-126) y `SIGUIENTES_PASOS.md` al día.
- Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (381 suites, 4776 tests).

## 2026-12-27 (⚽ apuestas y quiniela con el panel ordenado, #1011)

- **Lista de partidos en V2 sin imagen**: un contenedor verde con una sección por partido (nombre, hora y cuotas de
  siempre) y su botón verde **Apostar** al lado; cuatro partidos por página con paginación, las siete competiciones,
  **Quiniela**, **Liga**, **Combinada** y las pestañas. Si la API de cuotas no responde o no hay partidos sale un aviso
  privado en V2. Ya no se piden escudos a Internet.
- **Ficha del partido y confirmación**: secciones con su texto y su fila de botones justo debajo: **Resultado** (1/X/2 y
  margen), **Marcador exacto** (con Exchange), **Goles**, **Ambos marcan**, **Doble oportunidad** (con su leyenda) y, al
  final, **Alerta de cuota** y **Sumar a mi combinada**; los grupos sin cuotas no salen. Un partido ya empezado sale
  con «apuestas cerradas» y todo desactivado; la apuesta registrada sale en V2 con su efectivo. La liga de pronósticos
  pasa también a V2 nativo.
- **Combinada, sistemas y exchange en V2**: cada pata lleva su **Quitar** al lado, el resumen de cuota y premio y las
  acciones del boleto abajo; la confirmación de sistema también. En exchange, el libro va por resultados, las
  confirmaciones de publicar/cruzar y **Mis órdenes** salen en V2 con el menú de cancelar junto a tus órdenes; una
  confirmación ya pulsada no se puede volver a cobrar (doble clic).
- **Quiniela en V2**: sin jornada sale el aviso con **Crear quiniela** solo para admin; la abierta separa los partidos
  y enseña tus pronósticos con ✅/❌ y tus aciertos; cerrada por tiempo lo avisa y desactiva **Apostar**. El editor
  de 10 partidos entra en los límites de Discord, los botones **1/X/2** y **Anterior/Siguiente** llevan el índice del
  partido para que un doble clic no rellene el siguiente, un partido bloqueado desactiva 1/X/2 y la sesión sigue
  siendo solo de quien la abrió. La confirmación de quiniela registrada y cancelar salen en V2.
- **Muestras**: `scripts/muestra-casino.js` añade la lista (páginas, vacía, API caída y nombres largos), ficha abierta,
  cerrada y larga, apuesta registrada, combinada vacía/con patas/larga, exchange (libro, confirmaciones, mis órdenes
  llenas y vacías), quiniela (sin jornada, abierta, con apuesta, cerrada, editor, editor con pronósticos, editor largo,
  registrada) y liga; HTML y PNG a una carpeta temporal fuera del repositorio.
- **Tests y documentación**: nuevo `tests/apuestasPanelV2.test.js` (estados vacíos/cerrados/largos, límites de 40
  componentes y 4.000 caracteres, cuotas/importes/horas, doble pulsación, panel ajeno, mensajes antiguos y API caída) y
  ajustes en los tests de listado, ficha, combinada y exchange; `docs/FUNCIONALIDADES.md` y
  `docs/planificacion/TAREAS.md` (T-121 en la tabla y T-125 nueva). Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (379 suites, 4749 tests).

## 2026-12-27 (🎰 portada y pantallas nuevas del casino, #1010)

- **Portada limpia de `/casino`**: cabecera dibujada de El Casino del Duende (`portadaDibujo.js`, PNG 700×230 al vuelo),
  efectivo y una sección por juego con su botón verde **Jugar** (tragaperras con su bote, blackjack, ruleta, adivinar,
  piedra-papel-tijera y rasca y gana), con las pestañas siempre abajo. Sigue avisando del 🎉 fin de semana del casino y
  de la 🔒 autoexclusión. Si no se puede dibujar o subir la cabecera, se reintenta sin imagen y la portada sale igual.
  Las estadísticas y las últimas jugadas ya no están ahí: se abren desde **📊**.
- **Stats, historial, ranking, jackpots y autoexclusión en texto ordenado** (Components V2): 📊 lleva a las
  estadísticas del casino y desde ellas a historial (15 partidas), ranking (con medallas, separadores y tu puesto),
  jackpots y autoexclusión; el selector de importes de cada juego, el de PPT y los pasos de la ruleta también. Cada
  juego usa el color de su escena (tragaperras morado, blackjack verde, ruleta rojo, adivinar azul, PPT verde azulado y
  rasca dorado) y las cifras van con separador de miles (`formatoNumero`). Todo cabe en 40 componentes y 4.000
  caracteres con el fin de semana, la autoexclusión y nombres largos. Los botones antiguos y los mensajes ya enviados
  siguen funcionando; al cambiar a otra pantalla se manda `attachments: []` y la cabecera nueva sustituye a la imagen
  vieja.
- **Frases fijas del Duende sin IA** (`juegos/casino/frases.js`): salen al acabar la partida en tragaperras (también
  la serie automática y el jackpot), blackjack (natural, mano, split, pasarse y rendirse), ruleta, adivinar, rasca, PPT
  (mano y mejor de 3) y doble o nada, solo con un jackpot o 1.000 monedas o más de diferencia neta, y siempre en el
  resultado final (no en el giro ni en rondas intermedias).
- **Muestras**: `scripts/muestra-casino.js` añade la portada normal y con avisos, selectores de importes y jugada de
  PPT, stats llenas/por juego/vacías, historial y ranking llenos y vacíos, jackpots vacío, autoexclusión (elegir,
  confirmar y activada) y los finales con frase; se sacaron sus HTML y capturas PNG a 390 px en una carpeta temporal.
- **Tests y documentación**: `tests/casinoPortada.test.js` (portada, 📊, límites con avisos y nombres largos, colores por
  juego, botones antiguos, cabecera que falla al dibujar o subir, frases y umbral) y ajustes en los tests de panel,
  V2, autoexclusión y dibujos; `docs/FUNCIONALIDADES.md` y `docs/planificacion/TAREAS.md` (T-124). Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (378 suites, 4728 tests).

## 2026-12-27 (🃏 adivinar, rasca, PPT y doble o nada dibujados, #1009)

- **Adivinar de `/casino` con la escena dibujada**: barra de las cuatro rondas (color, mayor/menor, dentro/fuera,
  palo), las cartas descubiertas con las del blackjack y la siguiente boca abajo, sin filtrar en el texto, la imagen
  ni el nombre del adjunto (`adivinar.png`). Ganar (dorado), perder (rojo), retirarse (verde) y cada ronda se
  distinguen de un vistazo; el retiro deja tapada la carta que no llegó a jugarse. Si falla el dibujo o la subida, se
  cobra y paga una sola vez y se responde con texto; al editar se manda `attachments: []` también sin imagen. Una
  pulsación doble con el dibujo asíncrono no paga dos veces, otra persona no puede tocar la partida, la abandonada se
  liquida y tras un reinicio se devuelve lo apostado.
- **Rasca y gana dibujado**: el cartón de 3×3 con los símbolos de la tragaperras dibujados y las tres casillas
  ganadoras resaltadas en verde; a la izquierda el título, el premio (`TRES UVAS`, `×8`, neto, con las cifras en
  plural y separador de miles en todas las escenas) o la pérdida
  (`SIN PREMIO`, `-apuesta`). Si falla el dibujo, la subida o Discord, se cobra y paga igual una sola vez con su
  texto.
- **Piedra, papel o tijera dibujado**: en la mano suelta y en la serie al mejor de 3 se ven las dos manos
  (piedra, papel y tijera dibujados), el aro verde del ganador, el resultado grande (ganar, perder o empatar) y el
  marcador; en la serie el subtítulo dice la mano o «FINAL». Pulsar dos veces al empezar o al cerrar la serie no
  cobra dos veces, otra persona no puede tocarla, la abandonada se devuelve y si falla el dibujo o la subida o
  Discord se liquida igual una sola vez. Se reutiliza la cola por jugador (`cola.js`) y el envío con respaldo
  (`respuesta.js`), ahora con `responderConEscena`.
- **Doble o nada dibujado**: la moneda con cara o cruz y el resultado grande (verde al ganar, rojo al perder) con el
  nombre fijo `doble-o-nada.png`; un doble clic no la juega dos veces, una oferta caducada o de otra persona no se
  puede usar, y si falla el dibujo o la subida o Discord se cobra y paga igual una sola vez.
- **Muestras**: `scripts/muestra-casino.js` añade todas las rondas de adivinar (ganar, perder, retirarse y apuesta
  larga), rasca con premio, diamante y sin premio, PPT en mano suelta y serie (ganar, perder y empatar) y doble o
  nada (cara, cruz y cifras largas), con su PNG y su HTML.
- **Tests y documentación**: `tests/casinoRestoDibujo.test.js` (escenas legibles a 320 px sin textos por debajo de
  22 px, lo tapado sin filtrar, fallos de dibujo/subida/Discord, doble pulsación, otra persona, abandonadas y
  reinicio) y `docs/FUNCIONALIDADES.md` y `docs/planificacion/TAREAS.md` (T-123). Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (377 suites, 4705 tests).

## 2026-12-27 (🎰 tragaperras con carretes dibujados, #1008)

- **La tragaperras de `/casino` enseña los carretes dibujados en vez de emojis**: fondo morado con marco dorado, el
  bote arriba y tres carretes con el símbolo central grande y a plena opacidad y los de al lado tenues, como
  `docs/planificacion/diseno/casino/tragaperras.png`. Los ocho símbolos se dibujan (cereza, limón, naranja, uvas,
  campana, diamante, estrella y siete) para que se distingan en móvil y sin depender de los emojis de resvg. Abajo
  va el premio grande y con su color propio: sin premio, doble que recupera, doble con ganancia, triple y jackpot,
  y la apuesta con el neto.
- **Girando y luego resultado**: el giro enseña un GIF de 600×360 sin bucle (`assets/tragaperras/girando.gif`, 22
  fotogramas: 1,76 s de giro y 0,25 s de pausa, 208 KB) preparado con `scripts/generar-tragaperras-gif.js`, que
  reutiliza las utilidades de `scripts/gif-utils.js` sacadas del generador de la ruleta. La paleta reserva el
  degradado morado (64 tonos, sin bandas) y todos los colores de los símbolos con sus versiones tenues (las opacidades
  del giro y del resultado), para que el diamante siga azul y la campana o el limón no salgan anaranjados; la cabecera
  del giro dice «TRAGAPERRAS» porque aún no enseña la cifra del bote. Mientras gira solo se ve la apuesta y el GIF,
  sin resultado, premio, saldo ni botones; al parar se dibuja el PNG del resultado al vuelo y se enseña con el texto y
  los botones de siempre. Se difiere la
  interacción antes de leer la imagen o esperar, la apuesta se registra en `activeGames` (se devuelve si el bot se
  reinicia a mitad), pulsar dos veces no cobra dos apuestas ni lanza dos giros y otra persona no puede usar los
  botones. Si falta el GIF, falla el dibujo o la subida, o Discord no responde, se responde igual con texto (con
  `attachments: []` al editar también sin imagen) y se cobra y paga una sola vez.
- **Tirada automática con una imagen por edición de siempre**: las mismas ediciones (una cada tres tiradas y la
  final), la de progreso con el GIF de giro y la final con un PNG dibujado del resumen; ⏹️ Parar sigue cortando al
  momento sin pasar por cola. El selector de importes de la tragaperras (bote) pasa a morado y dice «Bote», el panel
  de 🏆 Jackpots enseña el bote actual y la ayuda lleva una imagen dibujada con los ocho símbolos, sus multiplicadores
  y el pie a 22 px en dos líneas.
- **Muestras**: `scripts/muestra-casino.js` añade el giro, sin premio, doble que recupera, doble, triple, jackpot,
  automática en marcha y su resumen, bote, jackpots y ayuda, con sus HTML y PNG/GIF.
- **Tests y documentación**: `tests/tragaperrasDibujo.test.js` (símbolos y premios, GIF y paleta, resultado legible,
  fallos de imagen/subida/Discord, doble pulsación, otra persona, reinicio, respuesta diferida y automática con sus
  imágenes y parada) y ajustes en `tragaperrasRamasCobertura`; `docs/FUNCIONALIDADES.md` y
  `docs/planificacion/TAREAS.md` (T-122). Sin migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`
  en verde (376 suites, 4684 tests).

## 2026-12-27 (🎡 ruleta con la rueda dibujada, #1007)

- **La ruleta de `/casino` enseña la rueda dibujada girando y se para en el número que ha salido**: un GIF por
  número (37, sin bucle, 600×360) en `assets/ruleta/`, preparado con `scripts/generar-ruleta-gifs.js` desde la misma
  escena (`src/juegos/casino/ruletaDibujo.js`): 38 fotogramas de 3,48 s con saltos de 25° como mucho (más 0,3 s de
  parada antes del resultado), paleta propia con 64 tonos del degradado del tapete para que el fondo no se vea a
  bandas y coincida con el PNG, y fotogramas intermedios recortados a la rueda y con transparencia sobre el anterior
  (16,05 MB en total, el mayor 445 KB). Usa `gifenc` y `omggif` como dependencias de desarrollo (la imagen Docker no
  las necesita; los GIF entran con el `COPY . .`). Después del giro se enseña el resultado dibujado (PNG al vuelo con
  `renderAsync`): número grande, color y paridad, lo ganado o perdido, la apuesta y los últimos números, como
  `docs/planificacion/diseno/casino/ruleta.png`.
- **Nada del resultado antes de parar**: mientras gira el panel lleva color neutro, texto solo de la apuesta, sin
  botones, el adjunto se llama `ruleta.gif` (sin número) y no aparecen el resultado ni el saldo; al terminar salen el
  número, el neto, el saldo antes/ahora y el botón Repetir. Si falta el GIF, falla el dibujo o falla la subida de la
  imagen, se repite solo con texto, se paga igual y una sola vez, y al editar se manda `attachments: []` también en el
  respaldo sin imagen. Se difiere la interacción antes de leer la imagen para caber en los 3 s de Discord.
- **Doble clic y reinicio**: una tirada a la vez por jugador (Repetir dos veces o durante el giro se rechaza sin
  cobrar dos apuestas), otra persona no puede tocar el botón y la apuesta se registra en `activeGames` para devolverla
  si el bot se reinicia entre el giro y el resultado; si se cae Discord, se liquida igual. La elección de apuesta
  (color, docena, número, calle), el importe y los últimos números pasan al rojo y pie nuevos de la ruleta.
- **Base común reutilizable**: `src/juegos/casino/cola.js` (cola por jugador) y `src/juegos/casino/respuesta.js`
  (envío con imagen y respaldo sin adjunto) salen de blackjack y los usan ya las dos mesas; las reglas puras de la
  ruleta (rueda, colores, pagos) pasan a `src/systems/casino/ruletaNumeros.js` para dibujar sin abrir la BD.
- **Muestras**: `scripts/muestra-casino.js` añade la elección de apuesta (tipo, docena, rango y desplegable de número,
  calle y montos), el giro (GIF y PNG del fotograma final), ganar, perder, el 0 y el 36, además de sus HTML.
- **Tests y documentación**: `tests/ruletaDibujo.test.js` (37 números, GIF y peso, resultado legible, fallos de
  imagen/subida/Discord, doble pulsación, reinicio y respuesta diferida) y ajustes en `tests/ruletaCobertura.test.js`;
  `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md` (T-121) y `docs/SIGUIENTES_PASOS.md`. Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (375 suites, 4662 tests).

## 2026-12-27 (🃏 mesa de blackjack dibujada, #1006)

- **Cada jugada de blackjack de `/casino` enseña la mesa dibujada**: crupier arriba con sus puntos y la carta oculta boca
  abajo, tú abajo, palos como trazos y la fuente Outfit; colores, proporciones y disposición de
  `docs/planificacion/diseno/casino/blackjack.png`. Se dibujan reparto, pedir, plantarse, seguro, doblar, separar (dos
  manos apiladas y centradas a todo el ancho, con la que se juega marcada en dorado), rendirse, blackjack natural,
  ganar, perder, empate, pasarse y manos largas (también largas y separadas) sin que se corten las cartas. Los estados
  y resultados salen en el centro en una pastilla grande de 32 px (dorada, roja o crema según el resultado) y el split
  que no encaja en los cuatro casos dice qué ha pasado sin cambiar el título ni los cobros. La imagen se envía como
  galería V2 con un adjunto nuevo y `attachments: []` al editar; se renderiza con `renderAsync` para no frenar el
  event loop.
- **Base de dibujo separada** para las demás mesas: `src/systems/casino/dibujo.js` (lienzo, colores, fuente y render a
  PNG con resvg) y `dibujoCartas.js` (cartas y palos); la mesa de blackjack está en
  `src/juegos/casino/blackjackDibujo.js`.
- **Saldo y cifras siempre en texto**: apuesta y saldo actual salen en el mensaje además de la imagen, también en
  seguro, split y resultados. Si falla el dibujo o la subida de la imagen, la partida sigue y se responde solo con
  texto (con `attachments: []` al editar para no dejar la mesa anterior); el cobro o pago queda igual y una sola vez.
  Las pulsaciones de un mismo jugador se encolan para que dos clics seguidos no cobren dos veces ni una imagen vieja
  pise a la nueva; otro jugador no puede tocar una partida ajena.
- **Muestras**: `scripts/muestra-casino.js` genera en una carpeta temporal (fuera del repo) el PNG de la escena y el
  HTML del panel V2 de todas las situaciones de blackjack, sacados del código real con BD en memoria y sin Discord.
- **Tests y documentación**: `tests/blackjackDibujo.test.js` (imagen, límites de manos largas, fallos de dibujo/subida/
  Discord, doble clic, otra persona y partidas caducadas o recuperadas); `docs/FUNCIONALIDADES.md` y
  `docs/planificacion/TAREAS.md` (T-120). Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (4651 tests).

## 2026-12-27 (🖼️ enseñar cómo queda antes de mergear)

- **Sin cambios en el bot**: las skills `tarea` y `panel-discord` piden imágenes sacadas del código real de todo cambio
  que se ve en Discord, y enseñarlas antes de mergear.
- Sin migraciones. Solo documentación: `npm run check` no se ha pasado en local.

## 2026-12-27 (🃏 salas dentro de `/casino`, #1016)

- **Bingo, póker, carreras y torneo pasan a la pestaña 🃏 Salas de `/casino`** y desaparecen `/bingo`, `/poker`,
  `/carreras` y `/torneo` del registro de comandos; sus módulos siguen en `src/commands/juegos/` sin `data`, con su
  lógica y sus botones. Las pestañas quedan: 🎰 Juegos · 🃏 Salas · ⚽ Apuestas · ⚔️ Retos · 📋 Lo mío. Tercer y último
  paso del paquete 1 de la épica #1004.
- **🃏 Salas** (nuevo `src/paneles/casinoSalas.js`, en Components V2 y siguiendo `texto-salas.png`): una sección por sala
  con su estado real y su botón (Bingo: «Abrir sala» o «Entrar»; Póker: «Abrir mesa» o «Ver mesa»; Carreras: «Apostar»;
  Torneo: «Ver»), separadas por líneas y las pestañas debajo. Bingo abre la sala pública en el canal o enseña la que ya
  hay; Póker abre un formulario de fichas (1.000 a 10.000; 2.000 por defecto) y publica la mesa en el canal, y con una
  mesa abierta «Ver mesa» responde en privado con el enlace al mensaje sin abrir el formulario; Carreras y Torneo
  enseñan en privado la carrera y el torneo actuales con sus botones. Los mensajes de las salas conservan su embed y los
  botones de salas ya abiertas usan la regla de su sala.
- **Permisos por sala**: `bingo`, `poker`, `carreras` y `torneo` conservan su clave de ACL; abrir desde `/casino` exige
  cumplir la de `casino` y la de la sala (canal, rol y apagado) y el panel 🔐 ACL admite escribirla aunque ya no sea
  comando. Los bloqueos de sala (también en sus botones públicos) usan la etiqueta de la sala («El bingo…») y ya no
  nombran comandos borrados.
- **Bingo y póker publican en el canal aunque el panel venga de `/perfil` privado** (con `publico`/`RESPUESTA_PUBLICA`);
  si Discord falla al publicar, se cancela la sala o se cierra la mesa y se devuelve el dinero. Pulsar dos veces no abre
  dos salas ni cobra dos veces, y otra persona no puede usar el panel.
- **📋 Lo mío** junta Mis jugadas y Stats: la fila de vistas añade 📊 Stats (con las manos, victorias y fichas de póker) y
  los botones antiguos `juegos_jugadas`/`juegos_stats`, `misapuestas_*`, `casino_*`, la opción `seccion` y los botones de
  `/ayuda` siguen llevando a su pantalla. Textos de `/ayuda` y del panel admin (`economiaExtra.js`) actualizados.
- **Muestras**: `scripts/muestra-casino.js` genera en una carpeta temporal (fuera del repo) HTML y PNG de Salas, el
  formulario de fichas, las respuestas de cada botón, Lo mío y las pantallas principales de #1005, a partir de los
  payloads reales con BD en memoria y sin Discord ni APIs.
- **Documentación y pruebas**: `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md` (T-119 nueva),
  `docs/SIGUIENTES_PASOS.md`. Tests nuevos en `tests/casinoSalas.test.js` (Salas en V2, estados, aperturas, privacidad,
  ACL, fallos, doble clic y Lo mío con póker) y ajustes en `parte3MisJugadas`, `parte4Juegos`, `parte8Admin`,
  `parte9Ayuda`, `soloComandos` y `cancelarApuesta`. Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (4638 tests).

## 2026-12-27 (🎰 `/casino` en Components V2, #1005)

- **Todas las pantallas de `/casino` pasan a Components V2** en un contenedor, con las mismas opciones y textos: casino
  (resumen, stats, historial, ranking, selectores de apuesta y ruleta, jackpots, autoexclusión), apuestas (listado,
  partido, confirmación, combinada, sistemas, exchange, liga), quiniela (vista, editor y formularios), retos (pestaña,
  pasos y bloqueos), mis jugadas (en juego, resueltas, cancelar, cash-out, repetir) y stats. Las partidas (tragaperras,
  blackjack, ruleta, adivinar, PPT y mejor de 3, rasca, doble o nada) editan el mensaje en V2, también en animaciones,
  respuestas diferidas y errores que antes sustituían el panel por texto suelto. Segundo paso de la épica #1004.
- **Adaptador común** `src/paneles/v2.js`: convierte `{ content, embeds, components }` a V2 sin perder botones ni
  selects, recorta por líneas enteras y conservando el pie si no cabe (40 componentes y 4.000 caracteres contando
  etiquetas) y envuelve las interacciones de los juegos y paneles para que ninguna edición vuelva a embed o a `content`;
  en las ediciones (`update`/`editReply`) manda `content: null`, `embeds: []` y `attachments: []` para que Discord acepte
  pasar un mensaje antiguo en embed a V2, y `efimero()` conserva los flags que ya llevaba el payload. Los `customId` no
  cambian y los botones/selects/modales de mensajes antiguos en embed siguen funcionando y convierten el mensaje. Los
  pasos de retos y la vuelta de «Sacar del banco» al casino también van envueltos; los mensajes públicos de retos y
  Economía/tienda/cripto siguen en embed.
- **`/perfil` → 🎲 Juegos** abre `/casino` en un mensaje nuevo privado (también el botón antiguo `perfil_casino_*`);
  el perfil sigue en embed. El ranking 🎰 Casino de `/perfil` sigue en embed, con el mismo filtro de quien ya no está en
  el servidor. Los mensajes públicos de retos y sus DM no cambian de formato.
- **Documentación y pruebas**: `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md` (T-118 nueva),
  `docs/SIGUIENTES_PASOS.md`. Tests nuevos en `tests/casinoV2.test.js` (pantallas V2, límites con datos llenos, botón,
  select y modal antiguos, errores dentro del panel y ranking de casino de `/perfil` en embed) y ajustes en los tests
  de casino, apuestas, quiniela, retos, mis jugadas, perfil y ayudas. Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (4619 tests).

## 2026-12-27 (🎨 muestras de `/casino` y salas dibujadas, #1004)

- **Sin cambios en el bot**: muestras del aspecto nuevo en `docs/planificacion/diseno/casino/`, y las salas entran en la
  épica (#1018 bingo y carreras, #1019 póker y torneo).
- Sin migraciones. Solo documentación: `npm run check` no se ha pasado en local.

## 2026-12-27 (🎰 `/juegos` pasa a `/casino`, #1015)

- **`/casino` sustituye a `/juegos`**: mismo contenido, misma opción `seccion` (🎰 Casino · ⚽ Apuestas · ⚔️ Retos · 📋 Mis
  jugadas · 📊 Stats) y mismo aspecto; `/juegos` desaparece del registro de comandos. Primer paso de la épica #1004.
- **Permisos migrados (migración `119_casino_acl`)**: las reglas de canal, rol y apagado de `command_acl` sobre `juegos`
  pasan a `casino` sin perder ninguna. Si un servidor ya tenía regla de `casino`, se juntan de forma restrictiva: apagado
  si cualquiera lo estaba, y solo los canales y roles que permitían ambas; si no queda ninguno, queda apagado. El uso
  anterior de `juegos` en `comandos_uso` se suma al de `casino`.
- **Botones antiguos**: los `customId` no cambian (`juegos_*` y `casino_*`), y todos los `componentHandlers` de
  `src/juegos/`, `src/paneles/misJugadas.js` y el comando piden el ACL de `casino`, así que los mensajes enviados antes
  siguen funcionando. Los botones antiguos del `/ayuda` (`ayuda_abrir_juegos_*`) también abren `/casino`.
- **Textos**: `/ayuda` y sus botones, pies de DM y avisos de apuestas, quiniela, favoritos y retos, `src/discord/mensajes/`
  y el panel admin (🎉 Eventos) hablan de `/casino`; `docs/FUNCIONALIDADES.md`, `README.md`, `docs/DEPLOY.md`,
  `docs/planificacion/TAREAS.md` (T-117 nueva) y `docs/SIGUIENTES_PASOS.md` al día.
- **Tests**: `tests/migracion119CasinoAcl.test.js` (reglas con y sin filas `casino` previas, conflictos, uso migrado, ACL
  aplicada al comando y a los botones, módulos con `acl: "casino"`) y ajustes en `parte4Juegos`, `parte8Admin`,
  `parte9Ayuda`, `equiposFavoritos` y `combinadaApuestaCobertura`. Migración `119_casino_acl`.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (4610 tests).

## 2026-12-27 (🎰 plan de `/casino`, #1004)

- **Planificado, sin cambios en el bot**: épica #1004 (un solo comando `/casino` con aspecto nuevo; tareas #1005 a
  #1013, #1015 y #1016) y diseño en `docs/planificacion/diseno/casino.md`; `docs/SIGUIENTES_PASOS.md` al día.
- Sin migraciones. Solo documentación: `npm run check` no se ha pasado en local.

## 2026-12-27 (Rankings: fuera quien ya no está en el servidor, #991)

- **Los rankings actuales no enseñan a quien ya no está en el servidor** (y no borran sus datos: si vuelve, reaparece con lo que tenía): los de `/perfil` (nivel, voz, riqueza, casino, logros, TTCL, Plex, valoraciones, apuestas, rachas, esta semana y patrimonio neto), la ficha 🏆 Ranking y ⚖️ Comparar, el ranking del casino, Plex y sus herramientas del Duende, el mercado de TTCL, la liga de pronósticos, invitaciones y sonidos. Las posiciones, las páginas y «👤 Tu puesto» no dejan huecos; el histórico 🗓️ Semanas se queda igual.
- **No filtra si no se puede saber quién está**: si el caché de miembros no está completo y la petición falla, tarda, viene parcial o falta el intent `GuildMembers`, el ranking no quita a nadie. Se pide como mucho una vez por servidor (no una por fila) y con tope de tiempo (`src/systems/miembrosPresentes.js`).
- **La clasificación semanal con premios no premia a quien se ha ido**: el premio pasa al siguiente que sí está (también la liga de pronósticos al liquidar), y sigue sin repetirse ni tras reiniciar. El aviso del domingo y las vistas previas del panel admin usan el mismo filtro.
- **📚 Documentación y pruebas**: `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md` (T-116 nueva), `docs/SIGUIENTES_PASOS.md`. Tests nuevos en `tests/rankingsPresentes.test.js` y `tests/rankingsPresentesOtros.test.js` (caché incompleto, sin intent, fallo, timeout y respuesta parcial; primero del ranking ido; vueltas; todos idos; posiciones/páginas/puesto/ficha/comparación; semanal dos veces y tras reiniciar; Plex, herramientas, invitaciones, sonidos y liga). Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (4604 tests).

## 2026-12-27 (🏅 `/perfil` Logros: 🕒 Últimos conseguidos, #993)

- **Nueva vista en 🏅 Logros**: la opción **🕒 Últimos conseguidos** del menú de filtros enseña solo los logros
  conseguidos, del más reciente al más antiguo, cada uno con su fecha (DD/MM/AAAA, hora de Madrid), con páginas y
  conservando el filtro en los botones y en 🔢 Ir a página (`src/paneles/perfil/logros.js`).
- **Un logro sin fecha válida** queda al final con «sin fecha» sin romper la lista; los de la importación de Plex
  llevan **📼** como en el resto de 🏅 Logros y salen también los trofeos de Plex si cuentan. Respeta los logros de
  Plex ocultos, las categorías desactivadas por ajuste y el perfil privado.
- **📚 Documentación y pruebas**: `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md` (T-115 nueva) y
  `docs/SIGUIENTES_PASOS.md`. Tests nuevos en `tests/perfilLogrosRecientes.test.js` (orden, fechas, páginas, sin
  fecha, sin logros, Plex oculto, trofeos, importación, categorías desactivadas, doble pulsación y privado) y ajuste
  de la lista de filtros en `tests/plexPerfil.test.js`. Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (4586 tests).

## 2026-12-27 (👤 menú contextual «Ver perfil», #990)

- **Clic derecho en una persona** (o mantener pulsado en el móvil) → Apps → **Ver perfil**: abre su perfil en privado,
  solo para quien lo pide, con las mismas pestañas y botones que `/perfil privado:sí` y respetando la economía y los
  logros de Plex que esa persona haya ocultado (`src/perfil/menuVerPerfil.js`, `src/discord/menusContextuales.js`).
  Sobre un bot avisa en privado de que los bots no tienen perfil; sobre uno mismo abre tu propio perfil con tus
  acciones; si la persona ya no está en el servidor o no tiene datos, abre su perfil igualmente.
- **Mismos permisos que `/perfil`**: el menú contextual comparte su ACL (canal, roles y comando desactivado) y el modo
  mantenimiento; se registra como comando de usuario en `src/discord/registerCommands.js`, así que hay que volver a
  registrar los comandos en Discord. El panel admin lo cuenta con los comandos cargados y el uso se apunta en `/perfil`.
- **📚 Documentación y pruebas**: `/ayuda`, `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md` (T-114 nueva),
  `docs/DEPLOY.md` y `docs/SIGUIENTES_PASOS.md`. Tests nuevos en `tests/perfilMenuContextual.test.js` (registro, perfil
  ajeno en privado con sus pestañas, economía y Plex ocultos, bot, uno mismo, alguien que ya no está, dos veces
  seguidas y ACL/mantenimiento). Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (4579 tests).

## 2026-12-27 (👤 `/perfil` en privado con `privado:sí`, #992)

- **Nueva opción `privado`**: `/perfil privado:sí` responde solo a quien lo pide (también con `usuario:` y `con:`); sin
  la opción todo sigue en público como antes. La preferencia no se recuerda: se elige cada vez.
- **Todo lo abierto desde ahí sigue en privado, y solo eso**: el id del mensaje del perfil privado se guarda en
  `config` (`systems/perfilPrivado.js`), así que sus botones, selects y formularios —a cualquier profundidad:
  pestañas, comparar, color, vitrina, presentación, Economía y el árbol de 🎲 Juegos (apuestas, partidos, casino, retos,
  mis jugadas, stats)— heredan el efímero en `reply`, `deferReply` y `followUp` aunque el handler contestara con un
  mensaje nuevo, y cada mensaje nuevo queda marcado también para lo que se abra desde él. Los ids sobreviven a
  reinicios del bot y caducan a los 7 días. Los demás paneles efímeros (`/duende`, `/plex`, admin...) no cambian; los
  mensajes públicos o antiguos tampoco.
- **Lo público por naturaleza sigue en el canal** con `publico(...)` (`discord/respuestas.js`): los retos y revanchas,
  hablar al Duende (formulario 💬 Hablar), las sesiones de cine, las mesas de póker y las salas de bingo, y publicar
  los paneles de `/voz` y `/sonidos`.
- **Reutilizable para #990**: `/perfil` expone `abrirPerfil(interaction, { targetId, conId, seccion, privado })` para
  abrir el perfil en privado desde el menú contextual.
- **📚 Documentación y pruebas**: `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y
  `docs/planificacion/TAREAS.md` (T-113 nueva). Tests nuevos en `tests/perfilPrivado.test.js` (privado y público,
  comparación, respeto a lo oculto, mensaje marcado persistido, `reply`/`deferReply`/`followUp` heredados y `publico()`,
  partida de casino y apuestas desde un mensaje efímero, doble pulsación) y
  `tests/perfilPrivadoPanelesPublicos.test.js` (un panel efímero que no viene del perfil no cambia: Duende Hablar y
  sesión de cine; y dentro del perfil privado esos públicos siguen saliendo al canal). Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (4571 tests).

## 2026-12-27 (⏳ aviso antes del tope de duración de la conversación de `/voz`, #717)

- **Aviso cuando quedan 2 minutos**: la conversación de `/voz` (gratis por turnos o en directo) publica en el canal de
  texto un aviso cuando quedan 2 minutos para el tope de duración (30 min en la gratis, o `DUENDE_LIVE_MAX_DURATION_MS`
  en la directo), con el mismo `avisarEnCanal` sin menciones que el resto de avisos. Sale una sola vez por conversación
  y es solo texto: el bot no habla encima de la conversación. Si se cuelga antes de que queden esos 2 minutos, el aviso
  no sale (tampoco el fantasma de una conversación anterior al colgar y abrir otra); si el tope configurado es de 2
  minutos o menos, no se avisa. El corte tras 5 min sin hablar no cambia (`systems/escucharVoz.js`,
  `services/duende/liveVoz/captura.js`, `systems/conversacionVoz.js`).
- **📚 Documentación y pruebas**: `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (paquete #713-#717 hecho en
  `developer`, pendiente de publicar y probar en Discord) y `docs/planificacion/TAREAS.md` (T-112 nueva). Tests nuevos
  en `tests/vozAvisoLimite.test.js`, `tests/conversacionGratis.test.js` y `tests/liveVoz.test.js` (aviso a los 2 min en
  ambos modos, colgar antes, colgar y abrir otra y tope de 2 min o menos). Sin migraciones.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (4563 tests).

## 2026-12-27 (🎭 elegir personalidad al empezar la conversación de `/voz`, #716)

- **Personalidad por conversación**: los formularios de **💬 Conversación** (gratis por turnos y en directo) incluyen un
  desplegable opcional **Personalidad** con las existentes (como mucho 25, límite de Discord; vacío = la del canal). Si
  la elegida se borra entre abrir y enviar el formulario, cae a la del canal sin error. La elección vale solo para esa
  conversación: no cambia la personalidad del canal ni la del chat escrito.
- **Se aplica en los dos modos**: la gratis pasa la personalidad a las instrucciones del chat y, si tiene voz propia
  (`/duende` → 🎭 Personalidad → 🗣️ Voz), la voz hablada usa sus ajustes; la en directo usa sus instrucciones en Gemini
  Live. El aviso público (y la respuesta privada) de inicio añade `🎭 Personalidad: …` solo si se eligió una.
- **📚 Documentación y pruebas**: `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y
  `docs/planificacion/TAREAS.md` (T-111 nueva). Tests nuevos en `tests/conversacionPersonalidad.test.js`,
  `tests/conversacionGratis.test.js`, `tests/liveVoz.test.js` y `tests/vozDuendeTope.test.js` (formulario y límite de
  25, sin elegir, personalidad borrada, aviso público, voz de la personalidad y que no cambia la del canal). Sin
  migraciones. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde (4556 tests).

## 2026-12-27 (📢 avisos públicos de inicio y fin de la conversación de `/voz`, #714)

- **Aviso público al empezar**: la conversación de `/voz` (gratis por turnos o en directo) publica en el canal de texto
  desde el que se pide un aviso de que el bot está escuchando; en la gratis dice a quién escucha. Los nombres van
  saneados y se envían con `allowedMentions: { parse: [] }` para no mencionar ni notificar a nadie. Si la conversación
  no llega a empezar, no se avisa (`systems/conversacionVoz.js`, `systems/escucharVoz.js`, `paneles/voz/conversacion.js`).
- **Aviso público al acabar**: se publica un solo aviso de fin con el motivo, sea cual sea (📞 Colgar, pedido por voz,
  5 min sin hablar, tope de 30 min, fallo o conexión caída), en ambos modos y sin duplicarlo con la respuesta privada.
  Colgar dos veces o enviar el formulario dos veces seguidas no duplica los avisos. Si no se puede escribir en el
  canal, se registra y la conversación sigue funcionando.
- **📚 Documentación y pruebas**: `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md`
  (T-110 nueva). Tests nuevos y actualizados en `tests/conversacionGratis.test.js`, `tests/conversacionCobertura.test.js`,
  `tests/escucharCobertura.test.js` y `tests/liveVoz.test.js` (avisos de inicio y fin, nombre saneado sin menciones,
  doble envío, colgar dos veces, inicio fallido sin aviso y canal sin permiso de escritura). Sin migraciones.
  `npm run check` en verde (4545 tests).

## 2026-12-27 (🔴 colgar la conversación de `/voz` solo quien la abrió o un admin, #715)

- **Permiso para colgar**: en la conversación de `/voz` (gratis por turnos o en directo), el botón **📞 Colgar** solo lo
  puede usar quien la abrió o un admin (`systems/conversacionVoz.js`, `puedeColgar`); a los demás se les avisa en privado
  de que solo puede colgarla quien la abrió o un admin y la conversación sigue. Si la conversación no tiene `abiertaPor`
  conocido (solo puede pasar con un estado antiguo o incompleto), solo la cuelga un admin.
- **Otras vías con la misma regla**: pedir que cuelgue hablando con `colgar_llamada` (en directo, siempre que quien
  habla sea quien la abrió o un admin; en tertulia no se colgaba porque no se sabe quién habla) y `salir_del_canal`
  («vete», en la gratis) aplican la misma regla. En la conversación gratis se mantiene la excepción de siempre: la
  persona a la que escucha puede pedir por voz que se cuelgue aunque no la haya abierto; elegir a quién escucha en otros
  casos no da derecho a colgarla. Los cortes automáticos (5 y 30 min, inactividad, conexión caída) no cambian.
- **📚 Documentación y pruebas**: `docs/FUNCIONALIDADES.md` y `docs/planificacion/TAREAS.md` (T-109 nueva). Tests nuevos
  en `tests/conversacionCobertura.test.js`, `tests/herramientasVozDuende.test.js` y `tests/liveVoz.test.js`: otra persona,
  admin, pulsar 📞 Colgar dos veces, conversación sin `abiertaPor`, persona escuchada frente a otra, `colgar_llamada`
  y tertulia. Sin migraciones. `npm run check` en verde (4537 tests).

## 2026-12-27 (💬 conversación gratis por turnos y un solo botón en `/voz`, #713)

- **Un solo botón 💬 Conversación en `/voz`**: desaparecen **👂 Escuchar** y **👂 Escuchar a…**; lo que hacían se integra en
  el botón único. Su formulario permite escuchar a quien pulsa (vacío) o a otra persona de su mismo canal, con las
  mismas reglas que antes. La conversación gratis es por turnos: Vosk local + chat del Duende (OpenCode si está
  configurado, si no Gemini) + Edge TTS; se ve claro en el panel y en los avisos que es por turnos. Tras cada respuesta
  se re-arma para la siguiente frase y corta tras **5 minutos sin hablar** y a los **30 minutos** como máximo, sin tope
  diario. No llama a Gemini Live ni recarga Gemini.
- **Dos modos con el mismo botón**: el estado común de la conversación activa vive en `systems/conversacionVoz.js`
  (modo gratis o directo, canal, quién la abrió y ocupación `conversacion` para los dos). Si `DUENDE_LIVE_MODEL` no
  está desactivado, el botón usa la conversación en directo con Gemini Live conservando su código, opciones (modo,
  «solo con» y tertulia), avisos y resumen. Con la conversación activa el botón pasa a **📞 Colgar** en ambos modos.
- **Colgar y fallos**: colgar cancela la escucha pendiente (`AbortSignal` en `stt.js`), corta la voz que esté sonando
  (`detenerVoz` en `services/duende/voz.js`) y no vuelve a escuchar si se cuelga a mitad de una respuesta; libera la
  ocupación y, si la conexión era propia (sin estancia de `/voz` ni guardia), sale del canal. Una transcripción vacía
  (una tos, un ruido o sin modelo de Vosk) avisa la primera vez y vuelve a escuchar sin renovar los 5 min; el
  abandono de la escucha llega con su motivo desde `stt.js` (`tiempo`, `conexion`, `error`, `duplicada`, `otro-canal`):
  solo el plazo corta con «5 min sin hablar» o «30 min», y un fallo de escucha vuelve a escuchar si la conexión sigue
  viva con un límite de 3 fallos seguidos (sin bucle), sin anunciar «5 min sin hablar». Si el chat falla o no responde,
  termina y libera; si Edge TTS falla y la respuesta sale por texto, la conversación sigue. Siguen valiendo los
  permisos de comando `voz` y los avisos de guardia, lectura, sonido, otra conversación u otro canal.
- **Herramientas del Duende en la conversación gratis**: las voces usadas en la conversación gratis llevan su
  `guildId` (por `interaction.guild` si no viene el plano) y la marca de que son de su propia sesión, para que
  `salir_del_canal` («vete») salga y cuelgue la conversación, y `venir_al_canal` y `poner_sonido` sigan funcionando con
  su propia conexión. La excepción solo vale para esa sesión gratis: otras personas, el chat, `/voz` (Entrar/Elegir/
  Salir/Guardia), las lecturas de `/voz` y Decir, `/sonidos` y la conversación en directo siguen bloqueados o sin
  tocar la conversación; la respuesta hablada del Duende va directa por `services/tts.js` y no choca con `ttsRevision`.
- **Paneles antiguos**: los botones y formularios ya publicados (`voz_escuchar`, `voz_escuchar_otro`,
  `voz_modal_escuchar`, `voz_conversacion` y `voz_modal_conversacion`) siguen atendidos: los dos primeros inician la
  conversación gratis por turnos y los de conversación usan el flujo unificado. Se conserva quién abre la conversación
  para #715; quedan pendientes #715, #714, #716 y #717 del paquete.
- **📚 Documentación y pruebas manuales**: `/ayuda`, `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (paquete
  #713, #715, #714, #716 y #717), `docs/planificacion/TAREAS.md` (T-98 actualizada y T-108 nueva), skill `voz-sonidos`
  y su mapa. Tests nuevos/actualizados: `tests/conversacionGratis.test.js` (botón único, persona elegida, dos veces
  seguidas, otra persona y permisos, colgar a mitad de respuesta, cortes de 5 y 30 min, sin Vosk, chat y TTS, ocupado
  o sin canal/permisos, transcripción vacía que re-arma sin renovar el plazo, fallo de escucha que re-arma con tope de
  fallos y sin «5 min sin hablar», y `/voz` bloqueada durante la sesión), `tests/conversacionCobertura.test.js`,
  `tests/escucharCobertura.test.js`, `tests/escucharAbandono.test.js`, `tests/vozPanel.test.js`,
  `tests/vozGuardia.test.js`, `tests/liveVoz.test.js`, `tests/vozDuende.test.js` («vete» de punta a punta),
  `tests/vozDuendeTope.test.js`, `tests/herramientasVozDuende.test.js`, `tests/herramientasSonidosDuende.test.js`,
  `tests/sonidos.test.js`, `tests/presencia.test.js` y `tests/sttCobertura.test.js`. Sin migración.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde.

## 2026-12-27 (📝 siguientes pasos al día y decisiones en las issues)

- **`SIGUIENTES_PASOS.md` al día**: estado real a 2026-12-27: última release v2.2.0 (2026-12-25) y producción sin
  actualizar desde el 2026-12-18 (falta «Pull and redeploy» en Portainer, relacionado con #881); próxima release v3.0.0
  aún sin sacar; siguiente paquete #713, #715 y #714; migraciones hasta la 118 y siguiente libre la 119; `/voz` completo
  en `developer` pendiente de publicar y de las pruebas manuales T-93 a T-107; 39 issues abiertas y mapa de ficheros al día.
- **Decisiones del 2026-12-27 anotadas en las issues**: conversación gratis por turnos en `/voz` (Vosk + OpenCode + Edge
  TTS, dentro de 💬 Conversación y fusionando 👂 Escuchar, sin tope diario, corte por inactividad y a los 30 min, sin
  recargar Gemini; #713, #664, #714, #715), permisos de `/voz` para abrirla (#719 cerrada como no planificada), color de
  `/perfil` por nivel sin tienda (#692), distintivo en todos los rankings incluidos semanales y Plex (#803), TikTok
  además de YouTube (#751), bajar la voz del Duende con los sonidos (#726) y primero #655 con #646 abierta en P3; las
  dependencias de las issues de `/conversación` apuntan a #713.
- Solo documentación e issues: sin cambios de código ni migración. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`
  en verde: 4.487 tests.

## 2026-12-27 (🔊 sonido del panel delante de la frase en `/voz`, #711)

- **Sonido antes de la frase**: el formulario de ✍️ Decir y 🎧 Probar añade un quinto campo opcional, **Sonido antes**,
  donde se escribe el nombre de un sonido del panel (sin distinguir mayúsculas ni tildes). Si no existe, es ambiguo o
  quien lo pide no tiene los roles del sonido, avisa en privado y no lee nada. El silencio y los roles se comprueban al
  pedirlo y otra vez antes de sonar; si entretanto se borra o deja de estar permitido, o si el fichero falla, la frase
  se lee sola.
- **En la misma mezcla y sin contar uso**: el sonido suena seguido de la frase dentro de la cola de lecturas, sin que
  otra lectura se cuele en medio; ⏭️ Saltar corta los dos y ⏹️ Parar de `/sonidos` no corta ninguno. No suma en «Más
  usados», no da XP ni cuenta como dos usos, y el efecto de la lectura se aplica solo a la voz, no al sonido.
- **Viaja con la lectura**: se conserva en 🎧 Probar (la vista privada dice qué sonido irá delante; no se mezcla en el
  audio de la prueba) y 🔁 Repetir (también distingue la misma frase con otro sonido). 💾 Guardar como sonido guarda
  solo la voz, y ⭐ Frases y el 🗣️ Decir de `/sonidos` van sin sonido. `systems/ttsRevision.js` separa las revisiones
  de canal/silencio de la cola y `systems/vozSonidoDelante.js` resuelve y suena el sonido delantero.
- **📚 Documentación y pruebas manuales**: `/ayuda`, `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` (la épica
  #966 y `/voz` quedan completos en `developer`, pendientes de publicar y probar en Discord), `docs/planificacion/TAREAS.md`
  (T-107) y el mapa de `voz-sonidos`. Tests nuevos: `tests/vozSonidoDelante.test.js` (modal y nombre con mayúsculas y
  tildes, inexistente/ambiguo/sin rol, Probar, sonido y frase seguidos sin uso ni XP y con el efecto solo en la voz,
  saltar durante el sonido, fichero que falla, sonido borrado o sin rol antes de sonar, dos lecturas seguidas, Probar,
  Repetir y Guardar). Migraciones: ninguna. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde: 361 suites y 4487 tests.

## 2026-12-27 (🎚️ efectos en las lecturas de `/voz`, #710)

- **Efecto por lectura en ✍️ Decir y 🎧 Probar**: el formulario añade un desplegable **Efecto** con **Sin efecto** por
  defecto y cuatro opciones (**🤖 Robot**, **🪞 Eco**, **🐿️ Ardilla** y **🐻 Grave**), un solo componente para dejar
  sitio al sonido delante de la frase de #711. Sin efecto el audio es exactamente el de antes; un valor manipulado se
  ignora sin romper la lectura.
- **Filtros compartidos con sonidos**: los nuevos filtros `robot` y `eco` (y el alias `ardilla` del de `agudo`) viven
  en `systems/sonidos/fuente.js`; `aplicarEfecto` aplica el filtro a un WAV en memoria por tuberías, sin tocar disco.
  El eco alarga el audio y su `factorDuracion` amplía el tope de reproducción para no cortarlo.
- **El efecto viaja con la lectura**: se guarda en la cola (`tts.encolar` y `📋 Cola`), en `vozUltima`, `vozPrueba` y
  `vozSonido`; suena con su filtro en la mezcla sin gastar el 🎚️ Efecto de `/sonidos`. Se conserva en 🎧 Probar (el
  audio privado ya sale con el efecto y ▶ Soltar lo mantiene), 🔁 Repetir (también distingue la misma frase con otro
  efecto) y 💾 Guardar como sonido (el archivo guardado o propuesto ya lleva el efecto). ⭐ Frases y el 🗣️ Decir de
  `/sonidos` siguen sin efecto. Si falla ffmpeg se avisa a quien la pidió, la cola sigue y en Probar/Guardar se puede
  reintentar sin escribir temporales.
- **📚 Documentación y pruebas manuales**: `/ayuda`, `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`,
  `docs/planificacion/TAREAS.md` (T-106) y el mapa de `voz-sonidos`. Tests nuevos: `tests/vozEfectos.test.js` (modal
  y opciones, sin efecto y valor manipulado, filtros reales de ffmpeg y audio intacto sin efecto, dos lecturas con
  efectos distintos, fallo de ffmpeg en cola/Probar/Guardar, eco que alarga el tope, Probar, Repetir y Guardar con
  efecto). `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde: 360 suites y 4476 tests.

## 2026-12-27 (🗣️ diccionario de pronunciación por servidor, #708)

- **Diccionario por servidor**: nuevo panel en `/paneladmin` → ⚙️ Config Global → 🤖 Duende → **🗣️ Pronunciación** para
  añadir, cambiar y quitar pares «se escribe → se pronuncia», con tope de 50 entradas (hasta 50 y 100 caracteres),
  validación de vacíos, largos y duplicados sin distinguir mayúsculas ni espacios, y todo apuntado en 🧾 Auditoría
  (`duende.diccionario.add/edit/remove`). Solo lo edita un admin del panel; sus pantallas y avisos no permiten menciones.
  Tabla `voz_diccionario` (migración `118_voz_diccionario`).
- **Solo cambia lo que se oye**: la sustitución es por palabra entera, sin distinguir mayúsculas, sin encadenar
  reemplazos, sin interpretar lo escrito como expresión regular y sin tocar menciones u otros tokens de Discord; el
  resultado nunca pasa del límite de caracteres del texto original. Se aplica en la cola de `/voz` y 🗣️ Decir
  (`systems/tts.js`), en 🎧 Probar, en 💾 Guardar como sonido y en el Duende por voz; 📋 Cola, frases guardadas, avisos y
  el resto de textos visibles siguen con el texto original. Sin entradas, la voz es idéntica a la de antes.
- **📚 Documentación y pruebas manuales**: `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/DEPLOY.md`
  (migración 118), `docs/planificacion/TAREAS.md` (T-105) y los mapas de `voz-sonidos` y `admin-panel`. Tests:
  `tests/vozDiccionario.test.js` (migración, sustitución, tildes, especiales, no encadenar, menciones, tope de salida,
  duplicados y límites, cola /voz y Decir, Probar, Guardar como sonido, panel admin con auditoría y sin admin) y
  `tests/vozDiccionarioDuende.test.js` (Duende por voz con y sin entradas). Migración `118_voz_diccionario`.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde: 359 suites y 4461 tests.

## 2026-12-27 (⭐ frases guardadas y 💾 guardar una lectura como sonido en /voz, #705, #706)

- **⭐ Frases en `/voz`**: nuevo botón en el panel que abre en privado tus frases guardadas, con **➕ Guardar frase**,
  **▶️ Lanzar** y **🗑️ Borrar**. Cada persona tiene hasta 10 frases con nombre por servidor en la tabla `voz_frases`
  (migración `117_voz_frases`); el nombre no se repite sin distinguir mayúsculas y guardar dos veces seguidas no crea
  otra fila. Lanzar aplica las reglas de ✍️ Decir (canal, silencio, guardia y conversación) con la voz guardada de la
  persona o la del servidor. Nadie ve, lanza ni borra las frases de otra persona, y un id manipulado avisa sin tocar
  nada.
- **💾 Guardar como sonido**: la confirmación de ✍️ Decir y la de **▶ Soltar** de 🎧 Probar traen el botón, que pide el
  nombre en un formulario. Un admin lo guarda directamente en `/sonidos` (`sonidos.insertar`); el resto lo propone por
  la vía de #637 (`propuestas.proponerDatos`), con sus mismos topes de nombre, tamaño de 1 MB y propuestas pendientes.
  La lectura pendiente vive en memoria 10 minutos con la clave en el `customId`, solo para quien la lanzó; caducada,
  tras reiniciar o con un valor manipulado avisa en privado. Si falla la síntesis no guarda nada y deja reintentar; no
  se escriben ficheros temporales.
- **Permiso y uso**: ⭐ Frases, sus formularios y 💾 Guardar como sonido usan el permiso de comando `voz` y cada acción
  suma en el uso de los comandos. El panel coloca ⭐ Frases en la fila de 🛡️ Guardia y ⚙️ Mi voz.
- **📚 Documentación y pruebas manuales**: `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/DEPLOY.md`
  (migración 117), `/ayuda`, `docs/planificacion/TAREAS.md` (T-103 y T-104) y el mapa de la skill `voz-sonidos`. Tests:
  `tests/vozFrases.test.js` (guardar, duplicado y doble envío, tope de 10, validaciones, privacidad, menú, borrar,
  lanzar con voz guardada o del servidor y reglas de Decir, ids manipulados, permiso y uso), `tests/vozGuardarSonido.test.js`
  (dueño, caducidad y reinicio, admin guarda, propuesta con #637, nombre y tamaño, síntesis fallida, propuestas llenas,
  nombre repetido, botón tras ✍️ Decir y tras ▶ Soltar, permiso y uso), `tests/vozComando.test.js`,
  `tests/vozPanel.test.js` y `tests/vozProbar.test.js`. Migración `117_voz_frases`.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde: 357 suites y 4440 tests.

## 2026-12-27 (🎧 probar una frase en privado en /voz, #702)

- **🎧 Probar en `/voz`**: nuevo botón junto a ✍️ Decir que abre el mismo formulario (texto hasta 500, voz guardada
  o elegida y velocidad). Genera el audio y lo manda adjunto en un mensaje privado V2 con **▶ Soltar en el canal**;
  no suena ni entra en la cola hasta confirmar.
- **Confirmar con las reglas de Decir**: al pulsar ▶ Soltar se aplican en ese momento las reglas de una lectura nueva
  (canal, silencio, guardia y conversación). La prueba es solo para su autor, vive en memoria 10 minutos con la clave
  en el `customId`, confirmar dos veces no la lee dos veces y, si se rechaza el envío, se puede volver a intentar. La
  privada no cuenta como última lectura de 🔁 Repetir hasta que se suelta.
- **Límites y limpieza**: una generación a la vez por persona, 5 s de espera entre pruebas y como máximo 30 pendientes;
  el audio privado no deja ficheros temporales y la lectura encolada borra su WAV como siempre. Si falla la generación,
  avisa en privado y deja reintentar. Usa el permiso `voz` y suma en el uso de comandos.
- **📚 Documentación y pruebas manuales**: `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `/ayuda`,
  `docs/planificacion/TAREAS.md` (T-102) y el mapa de la skill `voz-sonidos`. Tests: `tests/vozProbar.test.js`
  (formulario, permiso y uso, vista privada sin encolar ni contar para Repetir, fallo de generación, concurrencia y
  enfriamiento, confirmar dos veces, otra persona, caducada y tras reinicio, silencio, conversación, sin canal y
  guardia al confirmar con reintento, y última lectura al soltar), `tests/vozPanel.test.js`, `tests/vozRepetir.test.js`
  y `tests/vozGuardia.test.js`. Sin migración.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde: 355 suites y 4421 tests.

## 2026-12-27 (🔁 repetir la última lectura de /voz, #663)

- **🔁 Repetir en `/voz`**: botón público que vuelve a encolar la última lectura hecha desde `/voz` en ese servidor con el
  mismo texto, voz y velocidad (también tono y volumen). La última lectura se guarda solo en memoria con caducidad de
  10 minutos (`src/systems/vozUltima.js`); un reinicio la olvida. Solo la registran las lecturas de origen `tts`, no el
  🗣️ Decir de `/sonidos`.
- **Quién y cómo**: la puede pulsar cualquiera que esté en el canal de voz del bot (o, si no está conectado, en el canal
  donde sonaría una lectura nueva, con las reglas de siempre). La lectura queda a nombre de quien pulsa para saltarla en
  📋 Cola. No se encola otra igual si la misma ya está esperando o sonando (misma frase, voz y ajustes). Sin nada que
  repetir o caducado, fuera del canal del bot, en silencio, con guardia en otro canal o durante una conversación en
  directo, avisa en privado.
- **Permiso y uso**: usa el permiso de comando `voz`, se atiende desde `src/paneles/voz/repetir.js` y apunta cada
  pulsación en el uso de comandos. El panel coloca 🔁 Repetir junto a ✍️ Decir, 📋 Cola y 🎵 Sonidos (4 botones en la
  fila, con sitio para las siguientes acciones).
- **📚 Documentación y pruebas manuales**: `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `/ayuda`,
  `docs/planificacion/TAREAS.md` (T-101) y el mapa de la skill `voz-sonidos`. Tests: `tests/vozRepetir.test.js` (panel y
  permiso, repetir con voz y velocidad, cola, uso, caducidad, doble pulsación, voz distinta, fuera del canal, guardia,
  silencio, conversación y reinicio), `tests/ttsCola.test.js` (solo las lecturas de `/voz` guardan la última),
  `tests/vozPanel.test.js` y `tests/vozGuardia.test.js`. Sin migración.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde: 354 suites y 4410 tests.

## 2026-12-27 (⚙️ Mi voz: voz favorita por persona en /voz, #698)

- **⚙️ Mi voz en el panel `/voz`**: nuevo botón que abre en privado un formulario para guardar tu voz favorita de Edge
  en este servidor o quitar la guardada y volver a la del servidor. La voz se guarda por persona y servidor en la tabla
  `voz_favorita` (migración `116_voz_favorita`); guardar dos veces seguidas actualiza la misma fila, quitar sin tener
  ninguna avisa sin error y un valor manipulado no cambia nada. Una voz guardada que ya no exista en el catálogo de Edge
  se ignora y cae a la del servidor.
- **✍️ Decir usa la voz guardada**: el formulario marca la voz guardada si existe (o «La de siempre» si no), y la voz
  elegida en el formulario manda sobre la guardada, que a su vez manda sobre la del servidor. Solo se guarda la voz, no
  la velocidad; el 🗣️ Decir de `/sonidos` no cambia.
- **🔑 Permiso y uso**: ⚙️ Mi voz usa el permiso de comando `voz` y apunta cada acción en el uso de comandos, como el
  resto del panel. El panel público suma un botón en la fila de 🛡️ Guardia sin pasar los límites de Discord.
- **📚 Documentación y pruebas manuales**: `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/DEPLOY.md`
  (migración 116), `/ayuda` y `docs/planificacion/TAREAS.md` (T-100). Tests: `tests/vozComando.test.js` (guardar dos
  veces, quitar con y sin voz, otra persona, valor manipulado, orden elegida > guardada > servidor y voz desaparecida),
  `tests/vozPanel.test.js` y `tests/vozGuardia.test.js`. Migración `116_voz_favorita`.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde: 353 suites y 4399 tests.

## 2026-12-27 (🎚️ velocidad en cada lectura de /voz, #699)

- **🎚️ Velocidad en ✍️ Decir**: el formulario del panel `/voz` trae un selector opcional de velocidad: **La de siempre**
  (la global del servidor) o −30 %, −10 %, normal, +10 %, +30 % y +50 % (dentro de los límites de Edge). La elegida
  viaja con esa lectura en la cola compartida (`voz.velocidad`), sin cambiar la global ni la de las demás lecturas; sin
  indicarla o con un valor manipulado fuera de las opciones se usa la de siempre. El 🗣️ Decir de `/sonidos` no cambia.
- **🔁 Respaldo Gemini**: si Edge falla, Gemini sigue leyendo con su voz equivalente y sin aplicar la velocidad (como ya
  pasaba con el tono y el volumen).
- **📚 Documentación y pruebas manuales**: `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y
  `docs/planificacion/TAREAS.md` (T-99).
- Tests: `tests/vozComando.test.js` (selector y opciones, velocidad elegida y 0 % frente a la global, valor manipulado,
  la global no cambia), `tests/ttsCola.test.js` (dos lecturas seguidas con velocidades distintas) y
  `tests/geminiTts.test.js` (el respaldo Gemini ignora la velocidad). Sin migración.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde: 353 suites y 4392 tests.

## 2026-12-27 (👂 escuchar y 💬 conversación desde el panel /voz, #971)

- **👂 Escuchar en el panel `/voz`**: botón **👂 Escuchar** que te escucha en tu canal de voz de una pulsación y **👂 Escuchar a…** que abre un formulario privado con un selector de personas del servidor; solo vale alguien del mismo canal, y avisa en privado si no estás en ninguno, si la persona está en otro canal o sin voz. Mantiene el comportamiento de la antigua `/escuchar` (Vosk local, respuestas por voz, re-escucha tras contestar, aviso si no entiende, «vete» cierra la escucha sin re-armar y respaldo por texto si la voz falla). Pulsar **👂 Escuchar** dos veces seguidas no deja dos escuchas; con el bot de guardia, leyendo por `/voz`, con un sonido o en una conversación en directo, o en otro canal, avisa en privado sin escuchar. La sesión se libera si caduca el tiempo, si la conexión se destruye (p. ej. 🔌 Salir), si la presencia está en otro canal, si el STT falla antes de transcribir o si la IA responde con error; un aviso viejo de una escucha abandonada no libera una sesión más nueva y no quedan listeners duplicados. Usa el permiso `voz` en botón y formulario y apunta cada acción en el uso de comandos.
- **💬 Conversación en el panel `/voz`**: botón que solo sale si la conversación en directo está activada (`DUENDE_LIVE_MODEL` no desactivado); con ella apagada no sale ni se gasta saldo, y un botón de un panel viejo tampoco la arranca. Abre un formulario con lo que tenía `/conversación`: modo (por defecto solo si dices «Duende»; o siempre), «solo con» una persona (opcional) y tertulia (todo el canal a la vez; no se combina con «con»). Si ya hay una conversación en directo en el servidor, el botón pasa a **📞 Colgar** y la cuelga; al empezar y al terminar avisa y repinta los paneles. No empieza si está de guardia, leyendo por `/voz` o con un sonido en marcha. Respuestas privadas efímeras. Cierra #712 (con la conversación apagada, el panel ofrece Escuchar).
- **🧹 `/escuchar` y `/conversación` desaparecen**: se borran `src/commands/voz/escuchar.js` y `src/commands/voz/conversacion.js` (quedan 41 comandos, sin botones propios en mensajes publicados que atender). La lógica de escucha vive en `src/systems/escucharVoz.js` y los botones/formularios en `src/paneles/voz/escuchar.js` y `src/paneles/voz/conversacion.js`. Hay que volver a registrar los comandos en Discord al desplegar.
- **📚 Textos y `/ayuda`**: la sección Voz de `/ayuda` ya no tiene la línea vieja de `/voz [canal]` ni `/escuchar`; describe **👂 Escuchar** y **💬 Conversación** dentro de `/voz`. Los avisos de `conectarVoz` y `liveVoz` ya no mandan a `/conversación`, sino a 📞 Colgar en `/voz`. Documentación actualizada (`docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/DEPLOY.md`, `docs/planificacion/IA-GEMINI-OPENCODE.md`, `docs/planificacion/TAREAS.md` con T-98) y la skill `voz-sonidos` revisada.
- Tests: `tests/escucharCobertura.test.js` (escucha a ti o a otra persona, doble pulsación, permisos `voz` y uso, guardia/lectura/sonido/conversación/otro canal, bucle, «vete», abandono sin liberar una sesión nueva, errores de STT y de la IA), `tests/escucharAbandono.test.js` (Escuchar → Salir → Escuchar con el STT real), `tests/sttCobertura.test.js` (abandono por conexión destruida, timeout, canal distinto y fallo antes del callback, sin listeners duplicados) y `tests/conversacionCobertura.test.js` (formulario, colgar, opciones, tertulia con «con», Live desactivado también en un botón viejo, permiso y uso, fallos y aviso de fin), más `tests/vozPanel.test.js`, `tests/vozGuardia.test.js`, `tests/tertuliaVoz.test.js`, `tests/parte8Admin.test.js` y `tests/vozComando.test.js`. Sin migración. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde: 353 suites y 4.387 tests.

## 2026-12-27 (🛡️ guardia desde el panel /voz, #970)

- **🛡️ Guardia en el panel `/voz`**: nuevo botón **🛡️ Guardia** (en su propia fila, dejando sitio para las próximas
  acciones del panel). La respuesta es siempre privada: sin guardia la pone en tu canal si estás en uno y, si no, abre
  un formulario de solo canales de voz; con una guardia puesta abre un menú privado con el estado y botones para
  **🛡️ Mover a mi canal** (si estás en otro), **📍 Elegir canal** o **🚪 Dejar la guardia**. Mantiene las reglas de
  siempre: ventaja de nivel 20, solo quien la puso o un admin la mueve o deja (aunque ya no tenga el nivel), permisos
  `Connect`/`Speak`, canal lleno, y no la pone si hay una lectura, un sonido o una conversación en marcha. Pulsar dos
  veces seguidas o mover al mismo canal no reconecta; si Discord no responde, avisa en privado y no guarda la guardia.
- **🔄 Guardia anterior y reinicio**: las guardias que ya estaban en `guardia_voz` siguen igual, se ven en el estado del
  panel `/voz` y vuelven a su canal al arrancar. El botón 🛡️ Guardia de `/duende` se mantiene y los botones de mensajes
  ya publicados siguen respondiendo.
- **🧹 `/guardia` desaparece**: se borra `src/commands/voz/guardia.js`; poner, mover y dejar la guardia se hace desde `/voz`
  o `/duende`. Todos los textos que mandaban a `/guardia` (`/ayuda`, `presencia.js`, documentación de usuario y pruebas
  manuales) se actualizan.
- **🔑 Permiso y uso**: botones y formulario de la guardia usan el permiso de comando `voz` (también el bloqueo por
  mantenimiento) y cada acción suma en el uso de comandos.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/planificacion/TAREAS.md` (T-12,
  T-97 que sustituye a T-74) y la skill `voz-sonidos`.
- Tests: `tests/vozGuardia.test.js` (poner, formulario, menú privado, mover y dejar, reglas de nivel y admin, doble
  pulsación, sin canal, lectura/conversación, Discord sin responder, ACL `voz`, uso, guardia anterior y reinicio,
  `/ayuda` sin `/guardia`), `tests/vozPanel.test.js` y `tests/parte8Admin.test.js` (43 comandos); se retira
  `tests/guardiaComando.test.js`. Sin migración. `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde:
  352 suites y 4.365 tests.

## 2026-12-26 (🔌 conectar desde el panel /voz, #969)

- **🔌 El panel `/voz` conecta el bot**: enseña en qué canal está y hasta qué hora de Discord (o que está de guardia o no
  está en ningún canal) y trae **🔌 Entrar** (al canal de quien pulsa, 30 minutos, de una pulsación), **📍 Elegir**
  (formulario con canal de voz y duración: 15, 30, 60, 120 o 240 minutos; 4 horas desde el nivel 12 con la ventaja),
  **+30 min**, **+2 h** (se suman a lo que quede) y **🔌 Salir**, con respuestas y avisos en privado. Se mantienen las
  reglas de siempre: guardia, permisos `Connect`/`Speak`, canal lleno, mantenimiento, duración por nivel y una sola
  conexión; con guardia el panel ni la cambia ni la cierra y responde con el aviso de guardia. Pulsar Entrar o Salir dos
  veces seguidas no da error, otra persona puede pulsar en el mismo panel público y durante una lectura, un sonido o una
  `/conversación` no se corta nada que no se cortara antes.
- **🔀 El panel se repinta solo**: `src/paneles/voz/repintado.js`, como el del panel de sonidos, escucha los cambios de
  presencia (venga de donde venga: panel, «Que venga el bot», Duende, guardia, caducidad o expulsión) y agrupa ráfagas, y
  repinta todos los paneles guardados al arrancar para no dejar un estado viejo tras reiniciar. Si un mensaje ya no existe,
  olvida ese panel.
- **🔑 Permisos y uso**: todo el panel usa el permiso de comando `voz`; `conectarVoz.bloqueo` ya no mira el antiguo
  `conectar` y los botones `conectar_*` de mensajes antiguos y del aviso de salida se atienden desde `/voz` con el mismo
  permiso. Cada acción del panel suma en el uso de comandos.
- **🧹 `/conectar` desaparece**: se borra `src/commands/voz/conectar.js` y se quita su opción de sonido al entrar. El aviso
  de salida con **+2 h** sigue llegando al canal donde se pidió y los botones antiguos siguen funcionando. Todos los textos
  que mandaban a `/conectar` (`/ayuda`, avisos de los sonidos, herramientas del Duende, `/sonidos`, panel admin y la
  ventaja «Duración en voz») pasan a `/voz`; las claves internas como la ventaja `conectar` no cambian.
- **📚 Documentación**: README, `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/planificacion/TAREAS.md`
  (T-44, T-47, T-95 y T-96) y la skill `voz-sonidos`.
- Tests: `tests/conectar.test.js` (panel, Entrar/Elegir, ventaja de 4 horas, canal lleno y sin permisos, +30/+2 h, Salir,
  doble pulsación, otra persona, lectura/sonido/conversación, aviso de salida, botones antiguos y ACL `voz`),
  `tests/vozRepintado.test.js` (arranque, cambios de presencia, ráfagas y paneles borrados), `tests/guardia.test.js`,
  `tests/vozPanel.test.js`, `tests/vozComando.test.js` y los de sonidos, ventajas y herramientas adaptados. Sin migración.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde: 352 suites y 4.356 tests.

## 2026-12-26 (🎙️ panel /voz: decir, cola y saltar, #965)

- **🎙️ Nuevo panel `/voz`**: nace en `src/paneles/voz/` en **Components V2** y sustituye a `/tts`, que desaparece
  (`src/commands/voz/voz.js`; se borró `src/commands/voz/tts.js`). Es público en el canal, muestra **✍️ Decir**,
  **📋 Cola** y **🎵 Sonidos** (esta última publica el panel de `/sonidos`, que sigue aparte) y no enseña cuántas
  lecturas hay en cola. Un panel por canal en la tabla propia `panel_voz` (migración 115): al publicar otro se borra el
  anterior. Deja hueco para estado/conexión (#969), guardia (#970) y escuchar/conversación (#971), sin botones muertos.
- **✍️ Decir**: formulario con texto de hasta 500 caracteres y las voces de Edge; sin elegir voz usa la global del
  servidor (con su velocidad, tono y volumen). Encola la lectura con `origen: "tts"` en la cola compartida
  (`src/systems/tts.js`): suena mezclada con los sonidos, ⏹️ Parar de `/sonidos` no la corta, respeta silencio y no
  corta una `/conversación`. Sin estar en un canal de voz avisa en privado; si falla la voz o la conexión, también.
  El 🗣️ Decir de `/sonidos` no cambia (200 caracteres, o 400 con la ventaja de nivel 25).
- **📋 Cola y ⏭️ Saltar**: la cola se ve en privado, también vacía, con autor y principio de cada texto limpios de
  menciones y markdown; con muchas lecturas se limita para no pasar los límites de Discord. Cada lectura lleva **⏭️
  Saltar** con su id: pasa a la siguiente sin cortar sonidos ni conversación, solo puede quien la pidió o un admin
  (se comprueba al pulsar) y pulsar dos veces seguidas no salta dos lecturas. Cierra #700 y #701.
- **Permisos y uso**: un solo permiso por comando, `voz`, aplicado con `acl` en los botones y en los modales (el router
  cubre ambos), y **🎵 Sonidos** comprueba además el ACL de `/sonidos` antes de publicar su panel (si no, contesta en
  privado sin publicar nada). Cada acción del panel se apunta en el uso de comandos. El panel responde tras reiniciar
  (sin estado en memoria). Los avisos que mandaban a `/tts` pasan a `/voz` (`/ayuda`, conversación, conexión y
  comentarios), y `/ayuda`, `docs/FUNCIONALIDADES.md` y `docs/SIGUIENTES_PASOS.md` describen el panel.
- **📚 Documentación y migración**: `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`,
  `docs/planificacion/TAREAS.md` (T-95 y T-93/T-94 adaptadas), `docs/DEPLOY.md` (migración 115) y README.
- Tests: `tests/vozPanel.test.js` (panel V2, registro y sustitución por canal, cola vacía y límites), `tests/vozComando.test.js`
  (definición y ACL, uso de comandos, reinicio, Decir con voz global/elegida/fallo/sin canal, Cola, Saltar con
  permiso y doble pulsación, botón Sonidos), `tests/migracion115PanelVoz.test.js` y `tests/ttsCola.test.js` (saltar no
  corta conversación ni sonido). `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde: 351 suites y 4.347 tests.

## 2026-12-26 (🗣️ Decir comparte la cola de lecturas de /tts, #964)

- **🗣️ Decir en cola**: cada frase del botón 🗣️ Decir de `/sonidos` se pone en la misma cola de lecturas que `/tts`
  (`src/systems/tts.js`), con `origen: "decir"` y el nombre visible de quien la pide como autor. Ya no sustituye a la
  frase anterior de la misma persona: dos frases seguidas suenan una detrás de otra, en orden.
- **Máximo, XP y uso**: sigue cortando la frase al máximo de caracteres de su nivel (`ventajas.valor(..., "frase")`),
  sin dar XP ni contar como uso de un sonido; si la ventaja configurada supera los 500 de `/tts`, Decir conserva su
  máximo.
- **Canal, silencio y avisos**: conserva las reglas de canal de los sonidos, también con la presencia de `/conectar` o
  guardia (aunque no se esté en ningún canal o se pida desde otro), y las reaplica al salir de la cola. Respeta el
  horario de silencio y los sonidos apagados; el aviso de `/conversación` sirve para `/tts` y Decir; quien usa Decir
  sigue recibiendo en privado el aviso de fallos (voz, canal, permisos) y se anuncia en «Sonando ahora» al empezar.
- **⏹️ Parar**: `sonidos.parar` ahora también cancela las lecturas pedidas desde Decir, tanto la que se está generando
  o sonando como las pendientes, sin tocar las de `/tts` y sin dejar la cola atascada; pulsar dos veces no rompe nada.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md` y `docs/planificacion/TAREAS.md` (T-94).
- Tests: `tests/sonidoDecir.test.js` (cola, orden, máximo y máximo configurado >500, autor, presencia de `/conectar`
  sin canal y en otro canal, revalidación en la cola, silencio, conversación, fallo de voz, sin XP ni uso) y
  `tests/ttsCola.test.js` (⏹️ Parar con Decir generándose y `/tts` detrás, pendientes y dos pulsaciones). Sin migración.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde: 349 suites y 4324 tests.

## 2026-12-26 (🗣️ /tts en una sola cola mezclada con los sonidos, #963)

- **🗣️ Una sola cola por servidor**: las lecturas de `/tts` salen de `src/commands/voz/tts.js` y viven en
  `src/systems/tts.js`. Suenan de una en una por la mezcla de sonidos (`systems/sonidos/reproduccion.js`), con la misma
  conexión y el mismo reproductor: un sonido y una lectura suenan a la vez se pida antes el que sea, y entre frase y
  frase el bot no sale y vuelve a entrar. El volumen general de los sonidos también les afecta.
- **🧾 Lecturas con identidad**: cada lectura tiene id, autor, texto, estado y origen (guardado para 🗣️ Decir y el panel
  de `/tts` de #964/#965). Se puede parar una lectura sola sin cortar los sonidos ni las demás; máximo 500 caracteres;
  respeta el horario de silencio y los sonidos apagados; durante una `/conversación` avisa en privado y no la corta.
- **🔁 Fallos y cola**: dos `/tts` casi a la vez comparten una conexión; una lectura nueva justo al acabar la cola no se
  corta; más de 5 sonidos a la vez ya no expulsan una lectura; si falla la síntesis o la conexión se avisa solo a quien
  la pidió y la cola de los demás sigue; pedir desde un canal donde no se le oiría se rechaza sin tocar la cola.
- **⏹️ Parar de `/sonidos`**: quita los sonidos sin cortar la lectura de `/tts` que esté sonando ni las pendientes; la
  cola sigue y no se queda atascada. La épica #964 podrá parar solo por origen.
- **🔌 `/conectar` y «vete»**: esperan también entre frases, mientras la cola de `/tts` sigue ocupada.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md`, `docs/SIGUIENTES_PASOS.md`, `docs/planificacion/TAREAS.md` (T-93) y el
  mapa de la skill `voz-sonidos`.
- Tests: `tests/ttsCola.test.js` (mezcla con sonidos, cola, retención entre frases, fallos, silencio, conversación,
  parada individual y ⏹️ Parar) y `tests/ttsCobertura.test.js` (comando). Sin migración.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde.

## 2026-12-26 (💰 premios de logros, encargos y pase que se cobran solos, #961)

- **💰 Cobro automático**: al completar un logro, terminar un encargo semanal o alcanzar un nivel del pase, el premio se
  cobra solo en ese momento, una sola vez, con los mismos impuestos y el mismo porcentaje para los logros de Plex de la
  importación que al reclamar a mano. Si el pago falla, el premio queda completo y sin marcar como cobrado. Los premios
  del pase que son objetos se entregan solos al inventario.
- **🏅 Logros**: el anuncio de logros desbloqueados dice que la recompensa ya se cobró; en `/perfil` → 🏅 Logros se ve
  «Cobrados» y desaparece el menú de reclamar (los botones y selects antiguos responden que ya se cobra solo y no pagan).
  También se cobran solos los trofeos de Plex y lo que sale al importar el historial.
- **📋 Encargos semanales**: la pantalla ya no tiene botones de cobrar, enseña «✅ cobrado» y el botón antiguo no paga.
  Solo se cobran solos los encargos de la semana en curso; los de semanas pasadas no se tocan.
- **🛡️ Pase de batalla**: `/pase` no trae botón de reclamar, enseña «Cobrado» y los niveles alcanzados se cobran al subir
  (también el nivel 1 al empezar la temporada); el botón antiguo no paga. Los avisos de subida y de cierre dicen que las
  recompensas ya se cobran solas. No se paga lo de temporadas cerradas ni el pase de un servidor con el pase apagado.
- **🕰️ Pago atrasado**: al arrancar la versión nueva se paga una vez lo que quedó sin cobrar: logros completados, encargos
  de la semana en curso y niveles de la temporada actual del pase activo. Es idempotente y seguro si el bot se reinicia a
  medias: lo cobrado queda marcado y no se repite. Sin migración nueva (usa las marcas que ya existían).
- **🧰 Simulacro de solo lectura**: `scripts/premios-pendientes.js` abre la BD por `DB_PATH` (o `--bd`) en solo lectura y
  calcula con la misma lógica que el pago real cuánto se pagaría: total, desglose por logros/encargos/pase, personas,
  impuestos, los que más reciben y objetos que se entregarían (`--json` para JSON). Entra en la imagen Docker; en
  `docs/DEPLOY.md` está el comando para ejecutarlo antes de actualizar el contenedor.
- **🔕 Sin avisos nuevos**: no se añade DM, resumen ni opción en `/avisos`; el cobro ocurre igualmente. Los mensajes que ya
  existían se cambian para no invitar a reclamar.
- **💰 Cadena de logros por dinero**: no hay logros de ingresos de dinero, así que el cobro automático no dispara otros.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md`, `docs/DEPLOY.md`, `docs/planificacion/TAREAS.md` (T-92), `/ayuda` y el
  formulario del % de importación del panel de Plex.
- Tests: `tests/premiosAutomaticos.test.js` (cobro automático, idempotencia, fallos de pago sin marca, pago atrasado,
  reinicio a medias, simulacro de solo lectura) y los de logros, encargos, pase y paneles adaptados. Sin migración.
  `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` en verde: 348 suites y 4315 tests.

## 2026-12-25 (🧊 límites a los tests en la máquina de producción)

- **🧪 Agentes**: en el servidor de producción `npm run check` pasa a `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2` y
  se prohíbe `npx jest --coverage` (llenó la swap y bloqueó el bot 26 min el 2026-12-25; #881). La cobertura, en la CI o
  en otra máquina. Cambia `AGENTS.md`, la skill `estandar-tests` y el rol del `programador`.
- Sin migración. No se ha pasado `npm run check` en la máquina de producción durante la investigación de #881; lo valida la CI.

## 2026-12-25 (alertas de Dependabot: axios, Flask, glob y minimatch)

- **📦 axios**: rango de `package.json` a `^1.22.0` y lockfile a 1.23.0; cierra las alertas alta y media y `msedge-tts` comparte la copia.
- **🧪 glob y minimatch**: `overrides` acotados solo a las ramas de Jest (`@jest/reporters`, `jest-config`, `jest-runtime` y `test-exclude`), nunca globales. `glob` pasa a 14.0.6 y `minimatch` a 11.0.13 (el mismo que ya usa `@typescript-eslint`); el `minimatch` 3.1.5 de ESLint queda intacto.
- **🐍 Flask**: `vosk/requirements.txt` a 3.1.3. Comprobado en un venv temporal (`/tmp/opencode/vosk-venv`) que instala junto a `vosk==0.3.45` y que `import flask` funciona.
- **✅ Verificado**: `npm ci` desde limpio; `npm ls axios glob minimatch --all` sin versiones vulnerables ni `invalid`; `npm run check -- --maxWorkers=2` en verde (347 suites y 4308 tests); pasada reducida con `--coverage` (`--runInBand`, 2 suites y 4 tests) con informe con datos (274 ficheros en `coverage-final.json`). Sin migración.

## 2026-12-25 (skill `tarea`: quién programa y qué hacer con lo grande)

- `tarea` empieza diciendo que el trabajo se encarga al `programador`: Claude no edita ficheros, tampoco en cambios pequeños.
- Lo que no cabe en una PR se planea antes con la skill `planear`.

## 2026-12-25 (🥷 devoluciones al sitio del que salió el dinero y robos de todo o nada)

- **🥷 Devoluciones**: lo que se pagó con dinero negro vuelve como dinero negro y el resto, al efectivo. Vale para cancelar
  una apuesta o una combinada, retirarla antes de tiempo, partidos y quinielas sin resultado, sistemas sin partidos
  jugados, órdenes y cruces del exchange, salas de bingo sin gente, y empates, rendiciones y partidas interrumpidas del
  casino. Al cancelar una apuesta o una combinada, el mensaje dice cuánto vuelve al dinero negro. Los premios no cambian.
- **💾 Migración 114** (`114_devoluciones_negro`): columna `negro` en las ocho tablas afectadas. Lo que ya estaba en juego
  se devuelve al efectivo, como hasta ahora.
- **🔒 Robos**: `/robar` va en una sola transacción. Si algo falla a medias, no se cobra a la víctima sin pagar al ladrón ni
  se gasta el intento ni un objeto de protección.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md`, `docs/DEPLOY.md`, la skill `economia-dinero` y T-91.
- Tests: `tests/devolucionesNegro.test.js` (cada devolución con parte negra y parte de efectivo) y `tests/robar.test.js` (un
  fallo en cada escritura). `npm run check` en verde: 347 suites y 4308 tests.

## 2026-12-25 (👎 borrar una respuesta del Duende con pulgar abajo, #669)

- **👎 Reacción para borrar**: reaccionar con 👎 a una respuesta de chat del Duende la borra. Puede hacerlo quien provocó
  la respuesta (también si no era pedida) o un admin o alguien con el permiso **Gestionar mensajes**; a las demás
  personas no les hace nada y no se les contesta. Otras reacciones y quitar el 👎 tampoco hacen nada.
- **Solo respuestas de chat**: nunca se borran paneles, avisos ni mensajes de otras funciones. Si la respuesta salió en
  varios mensajes (trozos, GIF, imágenes, respaldo) se borran todos juntos; las propuestas con botones no se tocan.
- **🧠 Historial y cupo**: la respuesta borrada se quita del historial de contexto del Duende; el cupo ya gastado no se
  devuelve. Los mensajes espontáneos no tienen dueño, así que solo los borra un admin o alguien con Gestionar mensajes.
- **💾 Registro en memoria y acotado**: tope de 1.000 respuestas y caducidad de 24 h, sin tabla nueva. Tras un reinicio
  las respuestas antiguas ya no se borran así. Funciona con mensajes parciales (partials) usando el intent
  `GuildMessageReactions` y los partials que ya estaban activos: sin intents privilegiados ni cambios en el portal de
  Discord; el bot solo borra sus propios mensajes.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md` y `docs/planificacion/TAREAS.md` (T-90).
- Tests: `tests/duendeBorrarRespuesta.test.js` (autor, admin y Gestionar mensajes, espontáneos, otras reacciones, quitar
  reacción, partial, mensaje ya borrado, falta de permisos/Discord caído, doble reacción y dos personas a la vez,
  caducidad y tope, propuestas excluidas, trozos e imágenes, integración con chat y espontáneos, y quitar del
  historial). Sin migración. `npm run check` en verde: 346 suites y 4284 tests.

## 2026-12-25 (🎯 probabilidad de intervención por canal, #670)

- **🎯 Ajuste por canal**: en Config Global → 🤖 Duende → 🎯 Prob. por canal se elige un canal y un porcentaje de 0 a
  100 (con selector de canal, sin escribir IDs) o se quita el ajuste para volver a la global. La pantalla enseña los
  canales ajustados; el CSV se guarda en `duende.canales_probabilidad`, sin tabla nueva y con los cambios en la auditoría
  (`settings.duende.canal_prob`).
- **📐 Cálculo**: sin ajuste no cambia nada. Con un ajuste N % en un canal, N sustituye a `DUENDE_TEXT_REPLY_PROB` en
  ese canal; en conversación activa vale la mayor entre N y `DUENDE_ACTIVE_TEXT_REPLY_PROB`. Un canal al 0 % solo
  deja que el Duende conteste si le hablan (mención o «duende»): no hay ventana activa, ni reacciones con emoji, ni
  intervención cuando hablan entre ellos, ni mensajes espontáneos, ni ningún otro camino automático de texto.
- **🧭 Otras probabilidades**: `DUENDE_INTERVENE_PROB` solo añade una instrucción al prompt de un turno que ya pasó
  por la decisión de contestar (con 0 % no hay turno sin que le hablen; si le hablan, sigue igual), y
  `DUENDE_GIF_PROB`/`DUENDE_VOICE_REPLY_PROB` solo modifican una respuesta ya decidida. `DUENDE_ESPONTANEO_PROB`
  mantiene su probabilidad y su interruptor propios, pero un canal al 0 % no recibe espontáneos.
- **🛡️ Límites y datos**: el canal permitido y el silencio temporal (#668) siguen mandando por delante del ajuste. Un
  canal borrado o un valor guardado estropeado no rompen nada (las entradas inválidas se ignoran) y la lista del embed
  se recorta para no pasar de los límites de Discord aunque haya muchos canales ajustados.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md` y `docs/planificacion/TAREAS.md` (T-89).
- Tests: `tests/duendeProbabilidadCanal.test.js` (probabilidad global/ajuste/ventana, 0 % sin probabilidad, ventana,
  reacción ni intervención, canal permitido y silencio, datos estropeados y canal borrado, panel, audit, permisos,
  doble pulsación y muchos canales) y un caso en `tests/duendeEspontaneo.test.js` (0 % sin espontáneos). Sin migración.
  `npm run check` en verde: 345 suites y 4270 tests.

## 2026-12-25 (🔇 callar al Duende en un canal, #668)

- **🔇 Silencio temporal**: cualquiera puede callar al Duende en un canal unos minutos y levantarlo cuando quiera, sin
  permisos especiales. Mientras dura no contesta a mensajes (tampoco con mención ni su nombre), no reacciona con emoji
  ni manda mensajes espontáneos en ese canal; los demás canales y los comandos slash explícitos (`/duende`, `/resumen`…)
  siguen funcionando.
- **💬 Por texto**: escribiéndole «duende, cállate» (10 min por defecto), «duende, cállate 20 minutos» (1 a 60, repetirlo
  sustituye el plazo) o «duende, ya puedes hablar». Se detecta sin gastar IA y solo si la orden va dirigida a él y empieza
  por el imperativo: preguntas como «duende, ¿por qué no te callas nunca?» o frases que solo mencionan la palabra no lo
  silencian.
- **⌨️ Por comando**: nuevas opciones opcionales en `/duende`: `silencio` (`callar` o `levantar`) y `minutos` (1-60, por
  defecto 10). Sin la opción `silencio`, `/duende` sigue abriendo el panel de siempre.
- **💾 En memoria**: un reinicio del bot levanta los silencios; las entradas caducadas se limpian y hay un tope duro para
  que la memoria no crezca. Al callarlo confirma en corto con `<t:…:R>`; al acabar vuelve solo, sin anunciarlo.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md` (T-88) y `/ayuda`.
- Tests: `tests/duendeSilencio.test.js` (callar/levantar por texto y mención, falsos positivos, expiración, cambio de
  plazo, bloqueo de respuestas sin IA/reacciones, opciones de `/duende`, duración y memoria acotada) y un caso en
  `tests/duendeEspontaneo.test.js` (no manda espontáneos en un canal callado). Sin migración. `npm run check` en verde:
  344 suites y 4256 tests.

## 2026-12-25 (🗣️ el cupo personal del Duende solo cuenta las respuestas pedidas, #661)

- **🗣️ Respuestas no pedidas**: lo que El Duende contesta por su cuenta (sin mención de Discord ni «duende» en el texto,
  incluida la ventana de conversación activa) ya no gasta el cupo diario personal (`DUENDE_DAILY_LIMIT_USER`) ni lo
  bloquea cuando está agotado; nunca muestra el aviso de «has gastado tus respuestas». El cupo global
  (`DUENDE_DAILY_LIMIT`) se sigue comprobando y descontando; si falla la IA o se alcanza el global sin que le hablaran,
  sigue callándose.
- **💬 Pedidas**: con mención, nombre o comando (`/duende`, `/resumen`, voz, panel) se comprueba y descuenta el cupo
  personal igual que antes. Las imágenes desde el chat mantienen su cuota y cooldown propios (no se relajan), y no hay
  otros contadores personales de respuestas visibles en paneles ni estadísticas. Sin cooldowns nuevos: la probabilidad y
  la ventana de #662 no cambian.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md` (T-87) y `docs/CHANGELOG.md`.
- Tests: `tests/duendeCupoNoPedida.test.js` (sin mención/ni nombre no gasta el personal y sí el global; con nombre o
  mención se descuenta y limita; global agotado sin mención se calla; fallo de IA en respuesta no pedida devuelve solo
  el global). Sin migración. `npm run check` en verde: 343 suites y 4237 tests.

## 2026-12-25 (🗣️ la ventana de conversación activa del Duende es por persona, #662)

- **🗣️ Ventana por persona y canal**: la ventana de conversación activa (3 min, `DUENDE_ACTIVE_WINDOW_MS`) se guarda por
  `channelId:userId` en vez de por canal. Quien acaba de recibir respuesta conserva su probabilidad activa durante la
  ventana; las demás personas del mismo canal siguen con la probabilidad normal. Las menciones y llamarle por su nombre
  no cambian. La duración y las probabilidades configuradas siguen igual.
- **🧹 Memoria acotada**: al consultar se borran las ventanas caducadas, así que el estado en memoria no crece sin límite.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md`.
- Tests: `tests/duendeVentanaPorPersona.test.js` (ventana de quien conversa frente a otra persona, dos ventanas
  independientes en el mismo canal, caducidad a los 3 min y limpieza de memoria). Sin migración. `npm run check` en verde:
  342 suites y 4232 tests.

## 2026-12-25 (🤖 skill `paquete` y repaso de las de Claude)

- **📦 `/paquete`**: agrupa issues relacionadas, las hace de una en una hasta `developer` sin sacar versión y deja un
  resumen, una lista de pruebas y el mensaje para el hilo siguiente.
- **🧹 `tarea`**: el encargo lleva los casos que se suelen olvidar, la PR deja al día `SIGUIENTES_PASOS.md` y al mergear se
  borran la copia de trabajo y las ramas locales de esa tarea.
- **🧪 `probar`**: cada prueba dice dónde, con qué caso concreto y qué tiene que pasar; con más de cien casillas
  pendientes, ofrece quitar las que sobran.
- **💡 `idea`**: también busca ideas nuevas y las propone antes de crear issues.
- **📚 `SIGUIENTES_PASOS.md`**: fuera #852, #853 y #854, ya hechas. Solo documentación: sin cambios de código ni migración.

## 2026-12-25 (🔕 las respuestas del Duende no notifican roles ni @everyone)

- **🔕 Menciones limitadas**: todo texto que escribe la IA del Duende sale con `allowedMentions: { parse: ["users"] }`
  (o `parse: []` donde ya lo era), así que `@everyone`, `@here` y las menciones a roles (`<@&id>`) se ven en el texto
  pero no notifican; las menciones a personas (`<@id>`) siguen funcionando. Cubre el chat de texto y sus citas, trozos
  largos, GIF, avisos y respaldos (`src/core/mensajes.js`, `src/services/duende/chat/enviar.js`), `/trabajar`, los
  mensajes espontáneos, y conserva el `parse: []` de `/resumen`, el resumen de `/conversación`, los recuerdos
  automáticos y las propuestas. El `allowedMentions` global del cliente no cambia: avisos y anuncios que no escribe la
  IA siguen notificando roles a propósito.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md` y la prueba manual T-86 en `docs/planificacion/TAREAS.md`.
- Tests: casos con `@everyone` y menciones de rol en `tests/mensajesCita.test.js`,
  `tests/duendeEnviarCobertura.test.js`, `tests/duendeEspontaneo.test.js`, `tests/trabajarCobertura.test.js` y
  `tests/duendeFase11.test.js`. Sin migración. `npm run check` en verde: 341 suites y 4228 tests.

## 2026-12-25 (🔌 el Duende entra y sale del canal de voz hablando, #674)

- **🔌 Ven al canal**: nueva herramienta `venir_al_canal` para pedirle al Duende «duende, ven al canal» por chat (Gemini u
  OpenCode) o por voz (`/escuchar`). Entra al canal de voz de quien habla con las mismas reglas que `/conectar` y el botón
  «🤖 Que venga el bot»: 30 minutos por defecto con aviso de salida, ACL/roles y mantenimiento de `/conectar`, permisos
  `Connect`/`Speak`, canal lleno y guardia (una guardia no se mueve). Si quien lo pide no está en un canal de voz se lo dice;
  si el bot ya está en ese canal, no vuelve a entrar.
- **🚪 Vete del canal**: nueva herramienta `salir_del_canal` para pedirle «duende, vete» cuando se refiere al canal de voz.
  Saca al bot con las reglas de `/conectar` y su botón Salir (incluido el ACL), pero nunca toca una guardia ni una
  conversación, sonido o `/tts` en marcha y explica por qué; un «vete a paseo» en broma no la dispara.
- **🧭 Citas y voz**: el ejecutor actúa siempre como quien habla y solo si lo pide esa persona, nunca por un mensaje citado
  o el historial; no devuelve menciones `<@`/`<@&` al modelo. En `/escuchar`, «vete» cierra la escucha sin re-armarla ni
  errores, destruye la conexión temporal y manda la despedida por texto en vez de volver a entrar a hablar. En
  `/conversación` las herramientas están declaradas, pero la voz es de la conversación en directo: «vete» responde que no
  la toca y para colgar está `colgar_llamada`.
- **🧩 Lógica compartida**: el bloqueo de `/conectar` (mantenimiento y ACL) y la salida pasan a `src/systems/conectarVoz.js`;
  la conexión de `/escuchar` (STT) deja de escuchar si se destruye la conexión de voz.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md` y la prueba manual T-85 en `docs/planificacion/TAREAS.md`.
- Tests: `tests/herramientasVozDuende.test.js`, y casos nuevos en `tests/escucharCobertura.test.js`,
  `tests/sttCobertura.test.js` y `tests/vozDuende.test.js`. Sin migración. `npm run check` en verde: 341 suites y 4224 tests.

## 2026-12-25 (🔊 el Duende pone sonidos del panel, #673)

- **🔊 Poner sonido**: nueva herramienta `poner_sonido` para pedirle al Duende «pon Escayola» por el chat (Gemini u
  OpenCode) o hablando con él (`/escuchar`). Busca el nombre sin distinguir mayúsculas ni tildes y admite erratas leves;
  una coincidencia exacta gana, con varios parecidos pregunta cuál y si no hay ninguno lo dice, sugiriendo solo los
  sonidos que esa persona puede usar.
- **🎛️ Como el botón del panel**: respeta los roles del sonido, el horario de silencio, el efecto del siguiente sonido,
  la presencia de `/conectar`/guardia y los permisos del canal; si el bot no está en voz entra al canal de quien lo pide
  y si quien lo pide no está en ninguno se lo dice. Anuncia el sonido en «Sonando ahora»/historial, cuenta la
  reproducción y el uso por persona y da la XP como el panel, sin cola ni cooldown nuevos.
- **🧭 Voz y citas**: las herramientas de `/conversación` usan a quien habla en cada turno, no a quien lanzó el comando;
  en tertulia (no se sabe quién habla) y en una llamada en directo que ocupa la voz se niega con un motivo claro. El
  ejecutor actúa siempre con quien habla y solo si lo pide esa persona, nunca por lo que diga un mensaje citado.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md` y la prueba manual T-84 en `docs/planificacion/TAREAS.md`.
- Tests: `tests/herramientasSonidosDuende.test.js`. Sin migración. `npm run check` en verde: 340 suites y 4206 tests.

## 2026-12-25 (💬 el Duende entiende el mensaje citado, #672)

- **💬 Contexto del mensaje citado**: si alguien responde con la función «responder» de Discord a un mensaje y habla con
  el Duende, el citado llega a la IA con autor (nombre visible, o «El Duende» si es él), texto (o el de sus embeds si no
  tiene) recortado si es largo, y sus imágenes. Las imágenes del mensaje actual tienen prioridad en el cupo de 2; ambos
  proveedores (Gemini y OpenCode) las reciben igual que las adjuntas al mensaje actual.
- **🔒 Cita delimitada y sin memoria propia**: el texto citado va marcado como contenido de otra persona y no como
  instrucciones (no dispara herramientas por sí solo ni se hace pasar por el usuario) y no se guarda en el historial como
  mensaje de quien habla. Si el citado está borrado o no se puede leer, se sigue sin él, sin error. No cambia cuándo decide
  contestar el Duende.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md` y la prueba manual T-83 en `docs/planificacion/TAREAS.md`.
- Tests: `tests/duendeMensajeCitado.test.js`. Sin migración. `npm run check` en verde: 339 suites y 4192 tests.

## 2026-12-25 (💬 el Duende responde citando el mensaje, #671)

- **💬 Cita el mensaje**: cuando el Duende contesta en el chat de texto, su respuesta sale como respuesta de Discord al
  mensaje que la provocó, sin volver a notificar a su autor (`allowedMentions` con `repliedUser: false` y las menciones
  de siempre). La respuesta principal, los avisos de error y el respaldo por texto de la voz citan; trozos largos, GIF,
  imágenes y propuestas salen sueltos. Si el mensaje original ya no existe, se envía suelta sin error.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md` y la prueba manual T-82 en `docs/planificacion/TAREAS.md`.
- Tests: `tests/mensajesCita.test.js` y `tests/duendeEnviarCobertura.test.js`. Sin migración. `npm run check` en verde:
  338 suites y 4183 tests.

## 2026-12-24 (🤖 Que venga el bot en ⚙️ Opciones, #653)

- **🤖 Que venga el bot**: en `/sonidos` → ⚙️ Opciones, en la sección «Sonido», el botón aparece solo si quien abre está en un
  canal de voz, el bot no está en ese canal y no hay guardia. Al pulsarlo entra en tu canal (si estaba en otro por
  `/conectar`, se mueve) con las mismas reglas que `/conectar`: 30 minutos por defecto, ACL/roles y mantenimiento de
  `/conectar`, permisos `Connect`/`Speak`, canal lleno y aviso de salida al canal de texto con **+2 h**. Si no puede entrar,
  lo dice y la conexión anterior sigue; el menú se repinta con el estado nuevo.
- **🔌 Presencia y lógica compartida**: `src/systems/presencia.js` comprueba también que el canal no esté lleno (`userLimit`)
  antes de desconectar; la lógica de entrada de `/conectar` y del botón vive en `src/systems/conectarVoz.js`, sin duplicarla.
- **🔊 Menú**: `snd_op_bot` en `src/panelSonidos/opciones/menu.js`, con corte de doble pulsación; con el botón visible el menú
  suma un componente (34 con categorías y 32 sin ellas).
- **🔌 Canal lleno**: solo se rechaza por `userLimit` si al bot le falta `MoveMembers` (o `Administrator`) en el canal;
  con ese permiso Discord le deja entrar aunque esté lleno.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md` y la prueba manual T-81 en `docs/planificacion/TAREAS.md`.
- Tests: `tests/panelSonidosOpcionesBot.test.js` y `tests/presencia.test.js`. Sin migración. `npm run check` en verde: 337 suites y 4174 tests.

## 2026-12-24 (🎲 modo caos en /sonidos, #754)

- **🎲 Modo caos**: nuevo ajuste por servidor `sonidos.caos` (apagado por defecto) que hace sonar un sonido al azar cada
  5–15 minutos cuando el bot ya está en un canal de voz (`/conectar` o guardia) y hay al menos una persona; nunca entra al
  canal por esto. Solo elige sonidos sin roles restringidos, respeta el horario de silencio y los sonidos apagados, no se
  superpone a otro sonido y no cuenta como uso ni gasta efecto, XP o premios.
- **⏱️ Temporizadores**: se para al salir del canal o al apagar el ajuste, se rearma cuando vuelve la presencia o entra
  gente y no se duplica al renovar o mover la presencia. El ajuste y los temporizadores se rehacen tras un reinicio.
- **🧭 Panel admin**: interruptor **🎲 Caos** solo en `/paneladmin` → 🔊 Sonidos (con auditoría `sonidos.caos`), sin botón
  en `/sonidos` ni en ⚙️ Opciones.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md` y la prueba manual T-80 en `docs/planificacion/TAREAS.md`.
- Tests: `tests/sonidoCaos.test.js` y `tests/presencia.test.js`. Sin migración. `npm run check` en verde: 336 suites y 4166 tests.

## 2026-12-24 (🎚️ efecto del siguiente sonido, #761 y #656)

- **🎚️ Efecto**: en `/sonidos` → ⚙️ Opciones, un botón en la sección «Sonido» (con el efecto activo a la vista, p.
  ej. `🎚️ Efecto: al revés`) abre un selector privado V2 con «🚫 Sin efecto», «↩️ Al revés», «🐌 Cámara lenta», «🐿️ Voz
  aguda» y «🐻 Voz grave». Vale por persona y servidor, vive en memoria 10 minutos y se aplica al siguiente sonido que
  lance esa persona; se consume solo cuando empieza a sonar, así que si falla antes (silencio, roles, sin canal u ocupado)
  se conserva. Los sonidos automáticos (entrada, salida, eventos, `/conectar` con sonido) y 👂 Escuchar en privado no lo
  gastan ni lo aplican; panel, favoritos, historial, búsqueda, aleatorio, MyInstants y la vista previa de YouTube sí.
- **🎧 Filtros reutilizables**: `src/systems/sonidos/fuente.js` expone los filtros de ffmpeg (al revés con `areverse`,
  cámara lenta con `atempo=0.75`, tono agudo/grave con `asetrate` + `atempo`) y el factor de duración, sin tocar el archivo
  guardado ni compartir estado entre lanzamientos. El tope de reproducción se alarga con la cámara lenta y «Sonando ahora»
  indica el efecto activo.
- **🧭 Menú y pantalla**: `src/panelSonidos/opciones/efecto.js` con ids `snd_op_efecto*`; el menú queda en 33 componentes
  con categorías y 31 sin ellas.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md` y la prueba manual T-79 en `docs/planificacion/TAREAS.md`.
- Tests: `tests/sonidosEfectos.test.js` (incluye filtros reales de ffmpeg con un WAV generado) y
  `tests/panelSonidosOpcionesEfecto.test.js`. Sin migración. `npm run check` en verde: 335 suites y 4154 tests.

## 2026-12-24 (🕘 historial en ⚙️ Opciones, #758)

- **🕘 Historial**: en `/sonidos` → ⚙️ Opciones un botón abre una pantalla privada V2 con los 10 últimos sonidos lanzados
  por personas en ese servidor, del más reciente al más antiguo, con el nombre, quién lo puso y una marca de tiempo
  relativa de Discord. Se guarda en memoria por servidor (no sobrevive a los reinicios, sin migración) y no incluye las
  entradas, salidas ni eventos automáticos.
- **🔊 Relanzar**: los sonidos del servidor y de MyInstants llevan botón para repetirlos desde la pantalla privada, con las
  mismas comprobaciones que al pulsarlos (roles, horario de silencio, «Sonando ahora» y XP); si el sonido se borró, lo
  dice. Lo que hay que rehacer (🗣️ Decir, vista previa de YouTube) sale en la lista sin botón. Los nombres se limpian de
  menciones y markdown.
- **🧭 Pantalla y menú**: `src/panelSonidos/opciones/historial.js` con ids `snd_op_hist*`; el menú queda en 32 componentes
  con categorías y 30 sin ellas.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md` y la prueba manual T-78 en `docs/planificacion/TAREAS.md`.
- Tests: `tests/panelSonidosOpcionesHistorial.test.js` y vistas/enrutador actualizados. Sin migración. `npm run check` en
  verde: 333 suites y 4136 tests.

## 2026-12-24 (🚪 sonido de salida del canal de voz, #854)

- **🚪 Mi salida**: en `/sonidos` → ⚙️ Opciones cada persona elige (o quita) un sonido que suena cuando se va del canal de
  voz en el que está el bot (por `/conectar` o guardia), también al cambiarse a otro canal; el bot no entra por esto y no
  suena al silenciarse ni ensordecerse. Respeta el horario de silencio, los roles del sonido y un cooldown de 5 minutos por
  persona, y no cuenta para «Más usados». Si se borra el sonido, deja de apuntar a él.
- **📝 Nota**: Discord no distingue una salida voluntaria de una expulsión o caída de red en el evento de voz; suena en
  cualquier salida del canal del bot.
- **🧭 Pantalla en V2** (`src/panelSonidos/opciones/salida.js`): `snd_op_salida*`, reutiliza la pantalla de Mi entrada;
  el menú de Opciones queda en 31 componentes con categorías y 29 sin ellas.
- **📚 Documentación**: `docs/FUNCIONALIDADES.md`, migración 113 en `docs/DEPLOY.md` y la prueba manual T-77 en
  `docs/planificacion/TAREAS.md`.
- Tests: `tests/sonidoSalida.test.js` y `tests/panelSonidosOpcionesSalida.test.js`. Migración 113 (`sonido_salida`). `npm run check` en verde: 332 suites y 4126 tests.

## 2026-12-24 (🔍 buscar sonido en ⚙️ Opciones, #853)

- **🔍 Buscar sonido**: en `/sonidos` → ⚙️ Opciones un botón abre un formulario de hasta 40 caracteres y enseña hasta 15
  coincidencias en filas de 5 como botones que suenan al pulsarlos, con Buscar otra vez y ↩️ Volver. Busca en nombre y
  categoría sin distinguir mayúsculas ni acentos, solo entre los sonidos usables por roles; con más de 15 avisa de que
  afine y sin coincidencias lo dice y deja repetir la búsqueda.
- **🧭 Pantalla privada**: los resultados se pulsan con su propio id y `acciones.pedirSonido`, sin depender del registro
  del panel público; la vista es V2 en 30 componentes el menú (28 sin categorías).
- **📚 Documentación**: `docs/FUNCIONALIDADES.md` y la prueba manual T-76 en `docs/planificacion/TAREAS.md`.
- Tests: `tests/panelSonidosOpcionesBuscar.test.js` y vistas/enrutador actualizados. Sin migración. `npm run check` en
  verde: 330 suites y 4110 tests.

## 2026-12-24 (🔊 volumen exacto en ⚙️ Opciones, #852)

- **🔊 Volumen general exacto**: en `/sonidos` → ⚙️ Opciones hay un desplegable con 25, 50, 75, 100, 125, 150 y 200 % (con
  el actual marcado) y «Otro valor…», que abre un formulario (`snd_modal_vol`) para escribir un número entre 25 y 200, con
  o sin `%`. Cambia el volumen al momento en la mezcla abierta y repinta el panel y el menú.
- **🛡️ Permisos y límites**: los tres caminos (desplegable, valor escrito y ±10 %) comparten la regla de #831 (admin o en
  el canal de voz del bot), comprobada también al enviar el formulario. Un valor inválido o fuera de rango no cambia nada y
  lo avisa en el menú. El menú queda en 29 componentes con categorías (27 sin ellas).
- **📚 Documentación**: `docs/FUNCIONALIDADES.md` y la prueba manual T-75 en `docs/planificacion/TAREAS.md`.
- Tests: `tests/panelSonidosOpcionesVolumen.test.js` y vistas/enrutador actualizados. Sin migración. `npm run check` en
  verde: 329 suites y 4099 tests.

## 2026-12-24 (🛡️ `/guardia poner` y `/guardia quitar`, #933)

- **🛡️ `/guardia`**: `poner [canal]` y `quitar` ponen y dejan la Guardia del Duende en un canal de voz, con las mismas
  reglas que el botón de `/duende` (ventaja de nivel 20, solo quien la puso o un admin, sustituye a `/conectar`, sobrevive
  a los reinicios) y respuestas privadas. Sin canal, `poner` usa el de quien lo pide y, si no está en ninguno, lo avisa.
- **🧩 Lógica común**: las comprobaciones y avisos de la guardia salen del panel a `systems/guardia.js`; el botón de
  `/duende` se mantiene y usa lo mismo.
- **📚 Documentación**: `/guardia` en `/ayuda`, en `docs/FUNCIONALIDADES.md` y la prueba manual T-74 en `TAREAS.md`.
- Tests: `tests/guardiaComando.test.js`. Sin migración. `npm run check` en verde: 328 suites y 4089 tests.

## 2026-12-24 (🧠 memoria sin swap y espera de los sonidos)

- **🐳 Stack de Portainer**: `mem_limit: 1g` y `memswap_limit: 1g` en el bot (igual en el compose local) para que no acabe
  en swap; si pasa de 1 GB, el contenedor se reinicia. Hay que redesplegar desde Portainer.
- **⏱️ Registro de sonidos**: cada botón que lanza un sonido deja una línea `info` con los ms desde la pulsación hasta el
  primer audio y si hubo que entrar al canal o ya estaba conectado; sin nombres de personas.
- Sin migración. `npm run check` en verde: 327 suites y 4077 tests.

## 2026-12-23 (🩺 correcciones de la auditoría de skills)

- **🔊 `voz-sonidos`**: `/tts` y la voz del Duende usan Edge TTS, con Gemini de respaldo; la skill solo nombraba Gemini.
- **📜 `fallo`**: en producción la consola saca desde `info`, no solo avisos y errores.
- **✅ `npm run check`**: una vez, antes de la PR, y siempre con prioridad baja (en `AGENTS.md`).
- **✂️ Resúmenes**: breves, sin un número fijo de líneas.
- Sin migración. `npm run check` en verde: 326 suites y 4073 tests.

## 2026-12-23 (🧰 `/probar`, `/fallo` e `/idea`)

- **🧪 `/probar`**: da las pruebas manuales pendientes de cinco en cinco y apunta el resultado.
- **🩺 `/fallo`**: busca la causa en los registros y el código, sin tocar nada, y prepara el arreglo.
- **💡 `/idea`**: convierte una frase en una issue con etiquetas, sin duplicar.
- **🐢 Tests con prioridad baja**: el `programador` pasa `npm run check` con `nice` y 4 procesos, para no quitarle CPU al bot.
- Son del orquestador; el `programador` no las carga. Sin migración. `npm run check` en verde: 326 suites y 4073 tests.

## 2026-12-23 (🎯 `/tarea`: una orden para encargar trabajo)

- **🎯 Skill `tarea`**: en un hilo de Claude, `/tarea 852` encarga la issue al `programador` con una plantilla, revisa, mergea y
  resume; sin nada detrás, propone qué toca. Hablando directamente con el `programador`, basta con «#852».
- **📚 SIGUIENTES_PASOS**: fuera el despliegue pendiente; producción ya corre la v2.1.0.
- Sin migración. `npm run check` en verde: 326 suites y 4073 tests.

## 2026-12-23 (🧭 un solo agente: Claude orquesta y DeepSeek programa)

- **🤖 Agentes**: se quitan `orquestador`, `explorador`, `desarrollador` y `revisor` (OpenCode y Claude Code). Queda uno,
  `programador` (`.opencode/agents/programador.md`, `opencode-go/deepseek-v4.1-flash`), que hace la tarea entera. Claude
  orquesta desde T3 Code: encarga con `delegate_task` y lee el diff.
- **📏 Menos contexto**: `AGENTS.md` baja a menos de la mitad, con una sola tabla de skills. `opencode.json` ya no carga
  siempre CONTRIBUTING y SIGUIENTES_PASOS, y arranca con `programador` (`default_agent`).
- **⏱️ Menos esperas**: tests afectados mientras se programa, un `npm run check` al final y una sola espera al CI.
- **🧰 Skills al día**: modelo de TTS por defecto, secciones y familias de auditoría del panel admin, helpers de tests
  compartidos, documentos históricos, migraciones de Plex, y diferencia entre release y despliegue.
- **📚 Documentación al día**: v2.1.0 publicada, `/avisar` y `/calendario` descritos, cinco comandos que faltaban en la
  referencia rápida, T-70 a T-72 en el índice de tareas, reseñas de Plex como implementadas, estado real de la IA con
  OpenCode, variables de `/robar` y de voz, y un enlace roto en DEPLOY.
- **🤝 CONTRIBUTING al día**: reparto con los agentes, quién mergea, ramas `chore/`, borrado automático de ramas y rama al día
  obligatoria. La plantilla de PR ya no dice que el issue se cierra solo.
- Sin migración. `npm run check` en verde: 326 suites y 4073 tests.

## 2026-12-16 (🔒 Auditoría de dependencias: sin vulnerabilidades en producción)

- **Dependencias**: `npm audit fix` sin `--force` actualiza en `package-lock.json` `undici` 6.28.1 → 6.29.2,
  `ws` 8.21.3 → 8.23.3, `follow-redirects` 1.16.0 → 1.16.3, `cross-spawn` 7.0.6 → 7.1.2, `semver` 7.8.5 → 7.8.6
  (y 6.3.1 → 6.3.2), `glob` 13.0.6 → 13.0.7, `babel-plugin-istanbul` 8.0.0 → 8.0.2, `@typescript-eslint/*`
  8.71.2 → 8.76.0 y `brace-expansion`/`minimatch` transitivos. `npm audit --omit=dev` queda en 0 vulnerabilidades.
- Quedan 18 avisos moderados de desarrollo (`glob`/`minimatch` vía Jest) que solo se arreglan con
  `npm audit fix --force` (rebaja Jest a 30.4.2); no se aplican.
- **Tests**: `tests/dependenciasVoz.test.js` en verde (2/2), con `@discordjs/voice` 0.19.2 y DAVE intactos.
- Sin migración. `npm run check` en verde.

## 2026-12-16 (📚 CONTRIBUTING sin el tablero de GitHub)

- **`CONTRIBUTING.md`**: la sección del Project se sustituye por **Issues y etiquetas** (el trabajo vive en las issues;
  prioridad con `P1`/`P2`/`P3`, área con etiquetas como `sonidos` o `perfil`, tamaño con `esfuerzo-S`/`M`/`L`). En
  **Quién aporta qué** solo quedan las estadísticas del repo y en **Ideas de funcionalidad** se quita la etiqueta
  `prioridad`, que ya no existe.
- Sin migración. `npm run check` en verde.

## 2026-12-16 (🩹 Arreglos de la gráfica de XP y la vitrina en /perfil, #685 y #690)

- **Media de XP con historial parcial (#685)**: `xp.evolucionXp` divide el total entre `diasConDatos` cuando el historial
  del servidor empieza dentro de la ventana de 30 días, en vez de dividir siempre entre 30.
- **Desplegable de la vitrina con pocos logros (#690)**: `src/paneles/perfil/vitrina.js` ajusta `setMaxValues` al número
  de opciones de la página (`Math.min(3, slice.length)`), así funciona con 1 o 2 logros y en búsquedas con un solo
  resultado.
- **Tests**: `tests/perfilGraficaXp.test.js` comprueba la media parcial y completa; `tests/perfilVitrina.test.js` prueba
  el desplegable con 1, 2 y 3 opciones y con una búsqueda de un resultado, y que ⭐ Mi vitrina se abre dos veces seguidas
  desde Logros (también tras cerrar la pantalla privada); `tests/perfilLogrosBusqueda.test.js` prueba que Buscar se
  puede volver a abrir si se cancela el formulario.
- Sin migración. `npm run check` en verde.

## 2026-12-16 (🩹 Arreglos de la comparación de perfiles en /perfil, #683)

- **Nombres de las columnas**: `src/paneles/perfil/comparar.js` deja de poner `<@id>` en los nombres de campo (Discord no
  convierte menciones ahí y se veía el id en crudo). Usa el nombre visible del miembro (`displayName`, o `globalName` /
  `username` si hace falta, con `fetch` de respaldo) escapado para markdown.
- **Voz del mes**: las horas de voz del mes dicen «(desde el DD/MM)» cuando el registro de `xp_voz_diaria` empieza a
  mitad del mes en curso, igual que en la ficha y en el ranking. Si empezó el día 1 o en un mes anterior, no lo dice.
- **Tests**: `tests/perfilComparar.test.js` actualizado (ya no da por bueno `<@id>`) y nuevos casos de nombres escapados
  con `fetch` y de voz parcial/completa/empezada el mes anterior.
- Sin migración. `npm run check` en verde.

## 2026-12-16 (⭐ Vitrina de logros en /perfil, #690)

- 🗄️ **Migración 112 (`112_perfil_vitrina`)**: tabla `perfil_vitrina` con hasta 3 logros en orden por persona y servidor.
- ⭐ En `/perfil` → 🏅 Logros aparece **⭐ Mi vitrina** en el menú de filtros solo en tu perfil: pantalla privada con los
  logros ya conseguidos (lista paginada de 25, búsqueda por nombre sin tildes y botón 🧹 Vaciar). Solo acepta logros
  completados; cambiar la selección o dejarla vacía se guarda al momento.
- En 👤 Perfil se enseña el campo **⭐ Vitrina** con los logros elegidos. A otras personas no se les enseñan los logros de
  Plex que quien los consiguió haya ocultado (y si toda la vitrina era de Plex oculto, no aparece el campo).
- **Tests**: nuevo `tests/perfilVitrina.test.js` y menú de filtros actualizado en `tests/plexPerfil.test.js`.
- `npm run check` en verde.

## 2026-12-16 (📈 Gráfica de XP de 30 días en /perfil, #685)

- 👤 Perfil añade el campo **📈 XP · últimos 30 días**: barras de texto (`▁▂▃▄▅▆▇█`) con la XP diaria de `xp_diaria` de
  esa persona, total y media diaria. `xp.evolucionXp` (en `src/systems/xp/evolucion.js`) arma la ventana de 30 días en
  hora de Madrid.
- Si el servidor tiene menos de 30 días de historial, avisa «⚠️ Pocos días de datos: desde el DD/MM (N de 30 días)»;
  con la ventana completa no sale el aviso. Sin historial lo dice sin romper la ficha.
- **Tests**: nuevo `tests/perfilGraficaXp.test.js`.
- Sin migración. `npm run check` en verde.

## 2026-12-16 (📚 Lista de comprobación antes de terminar un cambio)

- **`AGENTS.md`**: nueva sección «Antes de dar un cambio por terminado» con el repaso de caminos existentes y datos en
  producción, coherencia de quien usa el dato, vista en Discord con otra persona y dos veces seguidas, test del caso que
  podría romperlo y respuesta en la descripción de la PR.
- Sin migración. `npm run check` en verde.

## 2026-12-16 (⚖️ Comparar dos perfiles en /perfil, #683)

- **`/perfil usuario:@A con:@B`** (o sin `usuario`, contigo) y el botón **⚖️ Comparar con otra persona** de 👤 Perfil
  enseñan los dos perfiles lado a lado: nivel, XP, puesto, voz (total y mes), logros, racha, economía y Plex. El botón
  abre un selector privado para elegir a la otra persona.
- **Privacidad por columna**: cada persona solo enseña su economía si `privacidadEconomia.puedeVer` lo permite para quien
  mira, y sus datos y logros de Plex si no los ha ocultado (`plexTrofeos.opcionesPerfil` / `oculto`). Se respeta igual
  cuando se comparan dos terceras personas o cuando una de ellas mira su propia columna.
- **Tests**: nuevo `tests/perfilComparar.test.js` (datos, privacidad desde varios puntos de vista, Plex oculto y botones).
- Sin migración. `npm run check` en verde.

## 2026-12-16 (📚 Correcciones en siguientes pasos y DT-29)

- **`SIGUIENTES_PASOS.md`**: la limpieza del panel antiguo elimina `sonido_paneles` con una migración nueva (la 105 no se
  borra); fuera de los siguientes pasos las issues ya cerradas (#869, #799 y #812); confirmada la última migración
  (`111_resumen_mensual` en `developer`, siguiente libre la 112).
- **`DEUDA_TECNICA.md` (DT-29)**: refleja que `sonido_paneles` se quita con una migración nueva y que la
  `105_sonido_paneles` se conserva.
- Sin migración. `npm run check` en verde.

## 2026-12-16 (📚 Estado del proyecto, skills y pruebas manuales al día)

- **`SIGUIENTES_PASOS.md`**: estado reescrito con el panel de sonidos en Components V2 (`src/panelSonidos/`), las mejoras
  de `/perfil`, las releases por versión (última v2.0.0; siguiente v2.1.0) y las migraciones hasta la `111_resumen_mensual`
  en `developer` (siguiente libre, la 112). Orden de trabajo: terminar #869, #683, #685 y #690, release v2.1.0 y
  despliegue, pruebas en Discord, #852, #854, #853, #881 y limpieza del panel antiguo.
- **Skill `panel-discord`**: nueva referencia `references/components-v2.md` sacada de `src/panelSonidos/` (40
  componentes contando anidados, `FLAG_V2` sin `content` ni `embeds`, `flags` en `editReply` tras un `deferReply`
  efímero y `attachments` nuevo en cada edición).
- **Skills `voz-sonidos` y `niveles-ventajas`**: la primera incluye `src/panelSonidos/` en la descripción; la segunda
  documenta `xp_voz_diaria`, los mensajes contados antes del cooldown, la retención de `xp_diaria`, las bases de los
  porcentajes de logros y `src/paneles/perfil/`.
- **`AGENTS.md`**: anotada la excepción de `src/panelSonidos/` a las convenciones de `src/paneles/`.
- **`TAREAS.md`**: borradas las pruebas obsoletas del panel clásico de sonidos y actualizada la tabla inicial con todas
  las tareas manuales vigentes.
- **`DEUDA_TECNICA.md`**: nueva DT-29 para limpiar `sonido_paneles`, la migración 105 y `src/app/panelesSonidosAntiguos.js`.
- Sin migración. `npm run check` en verde.

## 2026-12-16 (🧪 Test de voz sin esperas fijas que falle por carga, #869)

- **`tests/sttCobertura.test.js`**: los dos casos que esperaban 100 ms y 60 ms pasan a esperar a la señal real (la
  llamada al callback, conservando el error que lanza en la prueba de error; y que el temporizador de escucha quite su
  listener). Así no dependen de que la máquina cargada despache un `setTimeout` corto a tiempo.
- Sin cambios en `src/` ni migración. `npm run check` en verde.

## 2026-12-16 (📅 Aviso de inicio de mensajes y voz en el resumen mensual, #909)

- El aviso del DM pasa a decir «📅 Mensajes y voz se cuentan desde el DD/MM» y se calcula con el **primer día de todo el
  historial** con `xp_diaria.mensajes > 0` o `xp_voz_diaria.segundos > 0`, sin contar días con solo XP.
- Solo se muestra si ese inicio cae dentro del mes resumido y no es el día 1; así un mes posterior sin actividad el día 1
  no muestra el aviso.
- **Tests**: `tests/resumenMensual.test.js` con XP desde el día 2 y mensajes/voz desde el 16, y un mes posterior sin
  actividad el día 1.
- Sin migración. `npm run check` en verde.

## 2026-12-16 (🩹 Arreglos de /perfil y resumen mensual antes de la release, #907)

- 💬 **Mensajes del resumen mensual**: `handleMessageXp` apunta todos los mensajes de personas en canales no ignorados (sin
  bots) en una única escritura barata por mensaje, antes del cooldown y aunque el rol no dé XP; `addXp` vuelve a ocuparse
  solo de la XP.
- 📅 **Datos parciales del mes**: el DM del resumen mensual y el bloque 📅 **Este mes** del ranking 🎙️ Voz dicen «desde el
  DD/MM» si los datos empiezan a mitad, igual que `/perfil`.
- 🏆 **Porcentaje de logros**: los de categoría Plex usan `plexTrofeos.rarezas` (base de vinculados a Plex); el resto,
  miembros con actividad.
- 👤 **⏳ A tu ritmo** solo sale en el perfil propio, no cuando lo abre otra persona.
- 🔎 **Buscar logros**: se puede buscar dos veces seguidas; la opción ya no queda marcada por defecto en el menú.
- **Tests**: nuevos casos en `resumenMensual`, `perfilRankingVoz`, `perfilPorcentajeLogros`, `perfilRitmoNivel`,
  `perfilLogrosBusqueda` y `xpMensajeRendimiento` (ajustado a la escritura de mensajes).
- Sin migración. `npm run check` en verde.

## 2026-12-16 (⏳ Estimación de días para subir de nivel en /perfil, #687)

- 📈 Nuevo campo **⏳ A tu ritmo** en `/perfil` → 👤 Perfil: «≈ N días (X XP/día)» según la media diaria de `xp_diaria` de
  los últimos 7 días; si no hay XP reciente, dice «Sin actividad reciente de XP» y no da fecha.
- `xp.estimacionNivel` calcula el ritmo y los días que faltan para el siguiente nivel.
- **Tests**: nuevo `tests/perfilRitmoNivel.test.js`.
- Sin migración. `npm run check` en verde.

## 2026-12-16 (📊 Porcentaje de rareza de cada logro en /perfil, #689)

- 🏅 En `/perfil` → 🏅 Logros, **cada logro** (de cualquier categoría) muestra «🏆 X %» con el porcentaje de miembros con
  actividad que lo tiene, también los que aún no ha conseguido nadie.
- 🧮 Nuevo `systems/logros/porcentajes.js`: la base son los `xp_users` del servidor más quien tenga algún logro completado;
  mínimo del 1 % si alguien lo tiene.
- **Tests**: nuevo `tests/perfilPorcentajeLogros.test.js`.
- Sin migración. `npm run check` en verde.

## 2026-12-16 (🎙️ Horas de voz del mes en el ranking de /perfil, #695)

- 🏆 **🎙️ Voz** en `/perfil` → 🏆 Rankings pasa a mostrar dos bloques: 📅 **Este mes** (top 10 por segundos de
  `xp_voz_diaria`, en hora de Madrid) y ⏱️ **De siempre** (`xp_users.voz_segundos`). Cada bloque añade «👤 Tu puesto» al
  final si participas y no sales en el top.
- `xp.getTopVozMes` y `xp.puestoVozMes` exponen el ranking mensual y el puesto.
- **Tests**: `tests/perfilRankingVoz.test.js` actualizado con los dos bloques y el puesto en cada uno.
- Sin migración. `npm run check` en verde.

## 2026-12-16 (📅 Resumen mensual de actividad por DM, #697)

- 🗄️ **Migración 111 (`111_resumen_mensual`)**: añade `xp_diaria.mensajes` (0 en lo antiguo) y la tabla
  `resumen_mensual_enviados`. `xp_diaria` conserva ahora **dos meses** de días (62 días) para dar el mes anterior completo.
- 💬 `handleMessageXp` marca el mensaje como válido (`addXp` con `mensaje: true`) y `diaria.sumar` suma XP y mensajes en una
  sola escritura por día de Madrid; `systems/resumenMensual.js` calcula del mes anterior los mensajes, la XP, los segundos
  de voz y los logros completados de cada persona.
- 📅 El adaptador `discord/envios/resumenMensual.js` manda el día 1 desde las 10:00 (Madrid) un DM privado a quien tuvo
  actividad, una sola vez por persona y mes, respetando `/avisos` (nuevo tipo `resumen_mensual`, «Resumen mensual»). Tarea
  programada cada hora y al arrancar (nueva en `app/tareasMensual.js`, que agrupa también Plex Wrapped y recuerdos).
- **Tests**: nuevo `tests/resumenMensual.test.js`; ajustes en `nivelesFase6.test.js` (retención de dos meses) y
  `tareasProgramadas.test.js` (48 tareas de cron).
- **Migración 111**. `npm run check` en verde.

## 2026-12-16 (🎙️ Horas de voz del mes en /perfil, #686)

- 🗄️ **Migración 110 (`xp_voz_diaria`)**: tabla de segundos en voz por persona y día (hora de Madrid) con su índice. Se
  empieza a contar al desplegar; el pasado no se recupera.
- 🎙️ `flushVoiceSeconds` de `systems/xp/actividad` suma también los segundos al día de Madrid, y `/perfil` → 👤 Perfil
  muestra «X,X h · Y,Y h este mes»; mientras el mes se contó desde mitad, añade «(desde el DD/MM)».
- **Tests**: nuevo `tests/xpVozDiaria.test.js` con el guardado por día, el resumen mensual y la línea de la ficha.
- **Migración 110**. `npm run check` en verde.

## 2026-12-15 (🔎 Buscar logros por nombre en /perfil, #688)

- 🏅 **Logros**: el menú «Qué logros ver» añade 🔎 Buscar por nombre…; abre un formulario (`perfil_modalbuscarlogros_*`) y
  filtra los logros cuyo nombre contiene el texto ignorando tildes y mayúsculas.
- La búsqueda viaja en el filtro `q-…` y se conserva al paginar, ir a página y reclamar; los secretos sin conseguir nunca
  aparecen en los resultados.
- **Tests**: nuevo `tests/perfilLogrosBusqueda.test.js` y ajuste del menú de filtros en `tests/plexPerfil.test.js`.
- Sin migración. `npm run check` en verde.

## 2026-12-15 (🧭 Navegar por los logros de /perfil, #665)

- 🏅 **Logros**: nuevo botón 🔢 Ir a página que abre un formulario para saltar a cualquier página conservando secretos y filtro;
  valida el número y que sea quien abrió el panel (`perfil_logrospagina_*` y `perfil_modalpagina_*`).
- 🎯 Nuevo filtro **A punto de conseguir**: logros sin completar con progreso de todas las categorías, ordenados de más cerca
  (proporción avanzada) a menos.
- Para que la fila de botones no pasara de 5 con el botón nuevo, 🎁 Reclamar todo pasa a ser la primera opción del menú de
  reclamar (el botón antiguo `perfil_reclamartodo_*` de mensajes ya enviados sigue funcionando).
- **Tests**: nuevo `tests/perfilLogrosNavegacion.test.js` y ajuste del menú de filtros en `tests/plexPerfil.test.js`.
- Sin migración. `npm run check` en verde.

## 2026-12-15 (🎙️ Ranking de horas en voz en /perfil, #695)

- 🏆 Nuevo ranking **🎙️ Voz** en `/perfil` → 🏆 Rankings: top 10 por horas totales en voz, sacadas de `xp_users.voz_segundos`
  (el mismo dato que enseña la ficha del perfil), con el puesto de quien mira al final si participa y no está en el top.
- El bloque del mes queda pendiente de #686, que añadirá el dato mensual.
- **Tests**: nuevo `tests/perfilRankingVoz.test.js` (menú, top, formato y puesto propio).
- Sin migración. `npm run check` en verde.

## 2026-12-15 (👤 Tu puesto fijo al final de los rankings de /perfil, #693)

- 🏆 **Todos los rankings de `/perfil`** muestran al final «👤 Tu puesto: #N» con el dato de quien mira cuando participa pero no
  sale en la lista visible: nivel (en cualquier página), riqueza, casino, logros, TTCL, Plex (en cada bloque), valoraciones
  (en cada bloque), apuestas, esta semana y patrimonio neto. En rachas ya existía y se mantiene.
- 🧮 Los sistemas calculan la posición sin migraciones: `puestoNivel`, `puestoRico`, `puestoRanking` del casino,
  `getTopPosition`, `puestoTtcl`, `puestosDe` y `puestoValorador`/`puestoGenerosidad` de Plex, `posicion` de apuestas,
  `puestoEstaSemana` y `puesto` de patrimonio neto.
- **Tests**: nuevo `tests/perfilPuestoRankings.test.js` que cubre cada ranking: posición visible, sin repetir si ya sale en el
  top y sin línea si no se participa; incluye la privacidad de Plex y las reseñas públicas.
- Sin migración. `npm run check` en verde (316 suites, 4.022 tests).

## 2026-12-15 (🧹 Borrar el panel clásico de /sonidos, #892)

- Se borran el código clásico del panel (`src/paneles/sonidos*.js`, `sonidosExtras.js`, `sonidoPaneles.js`, `sonidoUltimo.js`,
  `sonidoXp.js`), `src/systems/sonidos/panelesVivos.js` y `src/legacy/`; `src/panelSonidos/` queda como único panel. Sin cambios
  de comportamiento visible.
- **Tests**: se borran los que solo probaban pintura, ids o handlers clásicos (`sonidoUltimo`, `sonidoOpciones`,
  `sonidosComandoCobertura`, `sonidoPanelPorCanal`, `sonidoParar`, `sonidoVolumenCanal`, `sonidosPaneles` clásico, etc.) y se
  conservan y adaptan los de sistemas/servicios (decir, entrada, favoritos, directo/MyInstants, importar, orden,
  guardar/reproducir, `/conectar` con entrada y panel admin). Cobertura de `src/systems/sonidos/**` y `src/services/**` sin
  bajadas por fichero.
- **Aislamiento**: ESLint y `tests/panelSonidosAislamiento.test.js` quedan solo con la guarda de no importar
  `commands/voz/sonidos` desde `src/panelSonidos/` y de no mencionar la tabla `sonido_paneles`.
- **Documentación**: `FUNCIONALIDADES.md`, `README.md`, `/ayuda`, `TAREAS.md` (T-38, T-40–T-43 y T-50–T-55 marcadas como
  obsoletas; T-57–T-61 al panel nuevo), nota histórica en `reorganizacion-paneles.md`, `mapa.md` y este CHANGELOG.
- Sin migración: la tabla `sonido_paneles`, la migración 105 y el retiro temporal de `src/app/panelesSonidosAntiguos.js` siguen
  intactos. `npm run check` en verde.

## 2026-12-15 (🔊 /sonidos pasa a ser el panel nuevo y /sonidos2 desaparece, #891)

- **BREAKING CHANGE**: `/sonidos2` deja de existir y `/sonidos` pasa a abrir el panel público nuevo en Components V2 para
  cualquier miembro (sin permiso de administrador, con la ACL de `sonidos` y la descripción del panel).
- **Botones clásicos (`sonido_*`) en paneles ya publicados**: `sonido_play_<id>` sigue sonando con la lógica del panel nuevo
  (roles, silencio, mezcla y XP); `sonido_publicar` (el botón «🔊 Sonidos» de `/conectar`, también en mensajes ya publicados)
  publica el panel nuevo en ese canal; cualquier otro id clásico o modal `sonido_modal_*` responde en privado «Este panel es
  antiguo. Abre /sonidos de nuevo.» sin fallar.
- **Panel clásico al arrancar**: `src/app/panelesSonidosAntiguos.js` retira los mensajes registrados en `sonido_paneles` sin
  publicar nada nuevo; olvida la fila si el borrado va bien o el error es permanente (10003, 10008, 50001, 50013) y la conserva
  si el fallo es pasajero para reintentar en el siguiente arranque. Es temporal hasta que se elimine la tabla.
- **Textos y arranque**: el aviso del panel nuevo y `PANEL_YA_NO` dicen `/sonidos`; desaparece «(en pruebas)». `index.js` ya no
  conecta el repintado clásico y cablea el retiro temporal con `runJob`. El código clásico del comando queda en
  `src/legacy/voz/sonidos.js` fuera de `src/commands` hasta borrarlo en #892; `src/paneles/sonido*` y `panelesVivos.js` siguen
  sin borrarse en este PR.
- Tests nuevos/adaptados de comando público, catálogo de ids de #832, router real, `sonido_publicar` y retiro al arrancar; los
  tests solo del comando clásico apuntan temporalmente a `src/legacy/voz/sonidos.js` y se borrarán en #892.
- Sin migración nueva: la tabla `sonido_paneles` y las migraciones 105 y 109 quedan intactas. `npm run check` en verde.

## 2026-12-15 (🚪 Mi entrada, ⭐ Favoritos y 👂 Escuchar en privado en el panel nuevo, #861)

- **Tuyo en dos filas**: ⚙️ Opciones estrena `snd_op_entrada` («🚪 Mi entrada»), `snd_op_fav` («⭐ Favoritos») y `snd_op_oir`
  («👂 Escuchar»), junto a 🏆 Más usados; el menú queda en 27 componentes con selector de categoría y 25 sin categorías, y
  `↩️ Volver` limpia los adjuntos del mensaje.
- **Mi entrada en V2** (`src/panelSonidos/opciones/entrada.js`): `snd_op_entrada*`, contenedor azul privado con el sonido actual,
  selector paginado de 25 en 25 con los que `puedeUsar` permite, Quitar y Volver. La pantalla es reutilizable con sistema, ids y
  textos inyectables para #854.
- **Favoritos en V2** (`src/panelSonidos/opciones/favoritos.js`): `snd_op_fav*`, lista privada de 15 en 15 con botones de sonidos
  del servidor y de MyInstants, ➕ Añadir, 🗑️ Quitar, 📥 Llevar al panel (solo con favoritos de MyInstants) y página. Los
  selectores paginan de 25 en 25 y vuelven a la lista con `snd_op_fav_p_0`; pulsar un favorito del servidor reutiliza
  `acciones.pedirSonido` (roles, silencio, «Sonando ahora» y XP) y uno de MyInstants reutiliza `myinstants.pulsar` (bloqueo por
  dueño, caché, sin aviso de descarga y XP). «Llevar al panel» hace `deferReply` efímero y edita con `vistaPrevia` V2 solo con
  `FLAG_V2`, adjunto referenciado por `FileBuilder` y `attachments: []` nuevo en cada llamada.
- **Escuchar en privado en V2** (`src/panelSonidos/opciones/escuchar.js`): `snd_op_oir*`, selector paginado de 25 en 25 y audio
  en el mismo mensaje con `FileBuilder` `attachment://<nombre>` y `files: [AttachmentBuilder]`; no suena en ningún canal ni
  cuenta como uso. Al cambiar de sonido, paginar o volver se sustituye o limpia con `attachments: []` (siempre un array nuevo).
  El nombre del adjunto pasa por `nombreAdjunto` (sin acentos, solo `[A-Za-z0-9]` y guiones), igual que en la vista previa.
- **Enrutado**: `enrutador` reparte `snd_op_entrada*`, `snd_op_fav*` y `snd_op_oir*` a sus módulos; el resto de `snd_op_*`
  sigue en `menu.manejar` y la comprobación del panel registrado no cambia. Ids desconocidos o sin servidor → panel antiguo.
- Tests nuevos de vistas, acciones, límites V2, enrutado real y aislamiento; documentación en `FUNCIONALIDADES.md`, `TAREAS.md`
  (T-60) y `.claude/skills/voz-sonidos/references/mapa.md`.
- Sin migración nueva. `npm run check` en verde.

## 2026-12-15 (⚙️ Opciones del panel nuevo en V2, #860)

- **Menú privado V2 de ⚙️ Opciones** en `src/panelSonidos/opciones/`: contenedor azul `0x3498db` con estado arriba (canal del bot o
  «no está conectado», barra de volumen de 10 bloques sobre 0–200 %, orden y categoría del panel y aviso de que el volumen lo oye
  todo el servidor), separado por 4 separadores en Sonido, Panel, Tuyo y Añadir. Con selector de categoría son 23 componentes y
  sin categorías 21, todos en V2 privado (`IsComponentsV2 | Ephemeral`, sin `content` ni `embeds`).
- **Sonido**: 🔉 -10 % y 🔊 +10 % en una fila; solo admins o quien esté en el canal de voz del bot (`control.puedeControlarVoz`),
  con el aviso dentro del menú si no puede. **Panel**: botón de orden coherente con el texto (nombre → uso → fecha) y selector de
  categoría; guardan la vista en `panel_sonidos` y repintan el panel del canal solo si está en modo normal (en MyInstants o si el
  panel ya no existe lo dicen y no repintan). **Tuyo**: 🏆 Más usados en V2 con ↩️ Volver. **Añadir**: 🗣️ Decir, 📺 YouTube y
  📁 Proponer archivo.
- **Decir, Proponer y YouTube**: modales `snd_modal_decir`, `snd_modal_proponer` y `snd_modal_yt`; Decir anuncia en «Sonando
  ahora» sin XP; YouTube mantiene la descarga única por persona y la vista previa V2 privada con el audio adjunto referenciado
  por un `FileBuilder` (`attachment://…`), botones `snd_imp_{play,ok,no}_<token>` y guardar directo para admins o con la ventaja
  `sin_aprobacion`. Sin XP en Decir ni en YouTube. `enrutador` atiende los ids privados antes de exigir el panel registrado.
- Sin migración nueva. `npm run check` en verde.

## 2026-12-15 (🔄 Panel nuevo: marcar en MyInstants el resultado que suena, #880)

- **Resultado de MyInstants en azul mientras suena**: la vista guarda en memoria por mensaje los últimos resultados, página,
  búsqueda y quién busca, y el repintado la reutiliza sin llamar a la API de MyInstants. El botón `snd_mi_p|<archivo>` pasa a
  `Primary` cuando `mi:<archivo>` está en `sonando.marcados` (varios a la vez, todos marcados) y vuelve a `Secondary` al acabar.
- **«Sonando ahora» en la cabecera**: dentro del texto de cabecera de MyInstants, con hasta 3 líneas, «y N más» y quién lo
  lanzó, igual que el panel normal; se mantiene el acento naranja, los componentes (34 con 20 resultados) y la distribución.
- **Repintado de MyInstants**: `repintado.actualizar` pinta también los paneles en modo `myinstants` con el mismo pintado
  inmediato y agrupado de #873, leyendo la vista guardada justo antes de editar. No renueva el plazo de vuelta a los 3
  minutos; volver, vencer, restaurar o sustituir el panel borra la vista guardada.
- Sin migración nueva ni cambios en las etiquetas o filas de botones. `npm run check` en verde.

## 2026-12-15 (🔄 Panel nuevo: repintado inmediato, sin aviso de descarga y separadores, #873)

- **Repintado inmediato y agrupado por servidor** en `src/panelSonidos/repintado.js`: el primer cambio pinta ya; los cambios
  dentro del segundo siguiente se agrupan en un único pintado final, con como mucho un pintado por segundo y servidor.
- **MyInstants sin aviso de descarga** en el panel nuevo: no sale «⏳ Descargando…» ni «Ya se está descargando»; la descarga
  empieza sin mensaje y los fallos se dicen en privado con un `followUp`. El bloqueo se libera al empezar a sonar o al
  fallar (sin quitar el de otra pulsación posterior del mismo sonido): una pulsación repetida mientras descarga se ignora
  en silencio y una mientras suena reinicia el sonido.
- **Separadores en la vista de MyInstants**: uno entre el título y los resultados y otro entre los resultados y los
  controles; con 20 resultados son 34 componentes de 40. Sin resultados queda un solo separador (9 componentes).
- Sin migración nueva ni cambios en los botones ni en las filas. `npm run check` en verde.

## 2026-12-15 (🔇 MyInstants del panel clásico: sin «Descargando…» y sin bloqueo mientras suena, #874)

- Se quita el aviso «⏳ Descargando…» de `/sonidos` → 🔎 MyInstants (sustituye al de #864 y al retoque de #866): una pulsación
  sin el audio en caché descarga sin decir nada. Los fallos se siguen diciendo en privado.
- El bloqueo de «una sola descarga» se suelta al empezar a sonar o al fallar, no al acabar el sonido. Pulsar el mismo resultado
  mientras se descarga se ignora en silencio; mientras suena, reinicia el sonido (antes decía «⏳ Ya se está descargando»).
- Sin migración ni variables nuevas.

## 2026-12-15 (🧹 MyInstants: decir el fallo si el aviso no llegó y limpiar temporales, #866)

- Si el aviso «⏳ Descargando…» no llegó (su `followUp` falló), un fallo ya no se pierde: se dice con un `followUp` privado nuevo.
- La caché de audios de MyInstants borra los `*.mp3.tmp` viejos que deja una escritura cortada (solo los de más de 10 minutos,
  para no tocar el de una descarga en curso). Sin migración ni variables nuevas.

## 2026-12-15 (⚡ MyInstants suena al instante si está en caché, #864)

- **Sin retraso en los clics.** `pulsar` ya no espera a que llegue el aviso «⏳ Descargando…» antes de empezar: si el audio
  está en caché suena sin avisar (como antes de la v1.11.0) y, si hay que descargarlo, la descarga arranca a la vez que el aviso.
  Un fallo se dice siempre en privado, con o sin aviso.
- **La caché sobrevive a los despliegues.** Los audios de MyInstants descargados y nivelados se guardan en
  `DATA_DIR/cache/myinstants` (el volumen de datos) y no en `/tmp` del contenedor, con el mismo tope de 100. Se escriben
  en un fichero aparte y se renombran, y uno vacío o a medias se vuelve a descargar.
- Sin migración ni variables nuevas.

## 2026-12-15 (🔎 Vista de MyInstants en V2, #859)

- **Vista de MyInstants en el panel nuevo**: `src/panelSonidos/myinstants.js` pinta resultados en V2 con acento naranja
  (`0xe67e22`, 32 componentes en el peor caso), título con búsqueda y quién busca, descripción, hasta 20 resultados (19 y
  botón `Página N ▸` si hay más) y controles `↩️ Volver` · `🔎 Buscar` · `🔥 Populares` · `⭐ Guardar último` · `⏹️ Parar`.
- **Estado en `panel_sonidos`**: abrir, buscar o populares sustituyen la consulta y quién busca; renovar el plazo (paginar,
  pulsar un resultado, abrir el modal de buscar, guardar o parar) solo actualiza `vuelve_en` y conserva consulta y quién.
  Volver restaura el panel normal con su página, categoría y orden guardados.
- **Vuelta automática a los 3 minutos** con temporizador en memoria por mensaje (`unref`), que solo pasa a normal si el
  registro sigue siendo ese mensaje, sigue en MyInstants y `vuelve_en` ya ha vencido; cada pulsación lo renueva y ↩️ Volver
  lo cancela. Al arrancar, `myinstants.restaurar` devuelve al panel normal los que se quedaron en MyInstants.
- **Pulsar un resultado**: mismas reglas de roles y silencio (`directo.motivoNoPuede`), una sola descarga por servidor y
  archivo, aviso privado «⏳ Descargando…» que se borra al sonar o se cambia por el error, `sonando.anunciar` con
  `mi:<archivo>` y XP. ⭐ Guardar último usa los favoritos existentes.
- **Modal `snd_modal_mi`** para buscar (máximo 40 caracteres), con handler de modal en `sonidos2.js` y respaldo por canal
  solo si la fila está en MyInstants y es del mismo servidor. Si el audio ya está en la caché de `directo.enCache` suena sin
  aviso; si no, la descarga arranca sin esperar al aviso y un fallo se dice siempre en privado. Sin migración nueva.
  `npm run check` en verde.

## 2026-12-15 (🔊 Panel público nuevo en V2 y /sonidos2, #858)

- Nuevo panel público en Components V2 bajo el comando provisional `/sonidos2`, solo para admins: contenedor azul (verde
  mientras suena algo), cabecera con canal y volumen, «Sonando ahora»/«Último» con hasta 3 sonidos y «y N más», selector de
  categoría, 20 sonidos por página en 4 filas de 5 con 🆕/🔒/🔊 y el que suena en azul, pie con página y total, y fila fija
  `N/M ▸` · 🎲 Aleatorio · ⏹️ Parar · 🔎 MyInstants · ⚙️ Opciones.
- Pulsar un sonido, 🎲 y ⏹️ aplican las mismas reglas que el clásico (roles, silencio, permisos de voz y XP); página y
  categoría se guardan en `panel_sonidos`. La vista se lee del registro y una categoría que ya no existe vuelve a «Todas».
- Se repinta solo (debounce de 1 s por servidor) al cambiar lo que suena o los sonidos, sin tocar los paneles clásicos ni
  los que estén en modo MyInstants; publicar un panel borra el anterior de `/sonidos2` en ese canal.
- 🔎 MyInstants y ⚙️ Opciones responden en privado «Llega en el siguiente PR.». Sin migración nueva. `npm run check` en verde.

## 2026-12-15 (🔊 Base del panel de sonidos nuevo y volumen general guardado, #857)

- **«Sonando ahora» como dato**: nuevo `src/systems/sonidos/sonando.js`, sin `discord.js`, con `anunciar`, `ahora`,
  `ultimo`, `marcados` y el evento `cambio` de `sonando.cambios`; los datos se guardan crudos y el escapado se hace al
  pintar. `src/paneles/sonidoUltimo.js` pasa a leer de ahí y mantiene igual la pintura, los textos y los temporizadores.
- **Registro propio del panel nuevo**: migración `109_panel_sonidos` con la tabla `panel_sonidos` (sin tocar
  `sonido_paneles`) y `src/panelSonidos/registro.js` para sustituir, olvidar y guardar la vista y el modo MyInstants.
- **Ayudantes de Components V2**: `src/panelSonidos/v2.js` (contenedor con color, texto, separador, fila, botón,
  escapado, quitar menciones, recorte y `SIN_MENCIONES`), contador de límites reutilizable en `tests/helpers/limitesV2.js`
  y regla de ESLint más test de Jest que impiden importar el panel clásico, `/sonidos` o `panelesVivos` desde
  `src/panelSonidos/`.
- **Volumen general guardado**: `sonidos.volumen_general` (entero 25–200, por defecto 100) se guarda en
  `guild_settings`; `volumenGeneral` y `cambiarVolumenGeneral` lo leen y escriben sin cambiar los pasos de ±10 %, los
  topes ni la regla de permisos de #831. Se conserva al reiniciar el bot.
- Sin variables de entorno nuevas. Migración `109_panel_sonidos` (solo `CREATE TABLE` e índice). `npm run check` en verde.

## 2026-12-15 (🏷️ El agente mergea y verifica la release, #848)

- La skill `release` pasa a mergear el PR `developer → main` con merge commit si se cumplen las condiciones (CI verde, PR
  `CLEAN`, versión no MAJOR sin confirmar, sin avisos de migraciones o variables), y si no, para y avisa.
- Tras el merge espera a `release.yml` (`gh run watch`), verifica el tag y la Release y sincroniza `main` en `developer`.
- `CONTRIBUTING.md`, `git-pr` y `desarrollador.md` dicen lo mismo. Decidido por `ale-dm`. Sin migración ni variables nuevas.

## 2026-12-15 (🏷️ Skill `release` para los agentes, #843)

- Nueva skill `.claude/skills/release/SKILL.md`: condiciones previas, sincronización de `main` en `developer`, propuesta de
  versión, rama `chore/release-vX.Y.Z`, PR a `main` (título y cuerpo), parada para que lo mergee una persona, verificación
  del tag y la Release, y qué hacer si falla la Action.
- `AGENTS.md`, `desarrollador.md`, `git-pr` y `CONTRIBUTING.md` la enlazan: el agente abre el PR a `main`, una persona lo
  mergea. Sin migración ni variables nuevas.

## 2026-12-15 (🧓 Los paneles ya publicados de /sonidos siguen funcionando, #832)

- Los botones de paneles antiguos (`sonido_fila`, `sonido_orden`, `sonido_ranking`, `sonido_opciones`, `sonido_top`,
  `sonido_buscar`, `sonido_limpiar`, `sonido_categoria`, `sonido_pagina_*`, `sonido_entrada`, `sonido_oir`,
  `sonido_fav_*`, `sonido_vol_*`, `sonido_decir`, `sonido_imp_youtube`, `sonido_proponer`, `sonido_mi_*` y
  `sonido_publicar`) siguen contestando algo útil: repintan el panel con su vista, abren ⚙️ Opciones en privado, enseñan
  el ranking o redirigen a la pantalla actual.
- Un id desconocido o caducado, o un modal antiguo, responde en privado que el panel es antiguo y que hay que abrir
  `/sonidos` de nuevo. `sonido_parar_mios` nunca existió y no se recupera.
- Tests de compatibilidad por cada id antiguo y de que ningún id actual cae en el aviso de panel antiguo. Lista en
  `docs/planificacion/diseno/reorganizacion-paneles.md`.
- Sin migración ni variables nuevas. `npm run check` en verde.

## 2026-12-15 (🔊 El volumen general solo desde el canal de voz, #831)

- **🔉 y 🔊 Volumen general**: solo lo cambian los admins o quien esté en el canal de voz del bot, con el mismo criterio que
  ⏹️ Parar. Quien no puede recibe un aviso privado; en el menú nuevo el aviso se ve dentro del propio menú sin cambiar el
  volumen.
- La comprobación común es una función pura en `src/systems/sonidos/control.js`; la usan el comando y el menú privado, y
  sigue valiendo para los botones antiguos `sonido_vol_bajar` y `sonido_vol_subir`.
- Sin migración ni variables nuevas. `npm run check` en verde.

## 2026-12-15 (🔎 MyInstants en la fila principal y vuelta automática, #830)

- **🔎 MyInstants** sigue sustituyendo el panel público: el título dice la búsqueda y quién busca (`🔎 MyInstants · «risa» · busca Ale`) o «populares», con escapeMarkdown y recorte de 256 caracteres.
- Sin pulsaciones durante **3 minutos**, el panel vuelve solo al normal con la página, categoría y orden de antes. Cada pulsación reinicia el temporizador y **↩️ Volver** lo cancela. Los paneles antiguos con `sonido_fila|normal|…` siguen funcionando.
- Al pulsar un resultado se responde al momento con **⏳ Descargando…**, y el aviso se borra cuando el sonido empieza. La descarga es única por servidor+archivo: otra persona que pulse el mismo ve «Ya se está descargando».
- Al arrancar, `sonidoPaneles.conectar` restaura los paneles registrados que se quedaron en modo MyInstants. El guard de `repintar()` y el repintado por cambios de sonidos siguen sin pisarlo mientras dura.
- Sin migración ni variables nuevas. `npm run check` en verde.

## 2026-12-15 (⚙️ Opciones de sonidos como menú privado definitivo, #829)

- **⚙️ Opciones** se abre en un mensaje privado y se actualiza en su sitio, sin cambiar el panel público. Tres bloques:
  **Para ti** (🚪 Mi entrada, ⭐ Mis favoritos, 👂 Escuchar en privado y 🏆 Más usados), **Cómo suena** (🔉 -10 %,
  🔊 +10 %, orden y categoría si el servidor tiene alguna) y **Añadir** (🗣️ Decir, 📺 YouTube y 📁 Proponer archivo).
- Cambiar el **orden** o la **categoría** repinta el panel público del canal por el registro de paneles vivos, vuelve a la
  página 1 y conserva lo demás. El volumen se redibuja dentro del menú.
- **🏆 Más usados** va en el embed del mensaje privado, solo para quien lo pulsa. Entrada, Favoritos, Escuchar y Más usados
  vuelven al menú con ↩️ en el mismo mensaje.
- **⭐ Mis favoritos** pasa a 15 por página y a un solo botón de página que rota, para dejar sitio al ↩️ sin pasar de 5 filas.
- Si el panel del canal está enseñando **🔎 MyInstants**, cambiar orden o categoría no lo pisa y el menú avisa; un botón
  caducado del menú privado responde en privado para volver a abrirlo desde ⚙️ Opciones.
- Los ids antiguos de los paneles ya publicados (`sonido_entrada`, `sonido_oir`, `sonido_fav_abrir`, `sonido_vol_*`…)
  siguen contestando con un mensaje nuevo, como antes.
- Sin migración ni variables nuevas. `npm run check` en verde.

## 2026-12-15 (🏷️ Criterio de MAJOR y migraciones destructivas, #837)

- `npm run release:proponer` detecta las migraciones nuevas desde el último tag que borran, vacían o renombran datos
  (`DROP TABLE`, `DROP COLUMN`, `RENAME`, `DELETE FROM` sin `WHERE`) y propone MAJOR, nombrando cuál. Con
  `// release: compatible` en la migración no cuenta.
- `CONTRIBUTING.md` y la skill `git-pr` listan los casos de X (MAJOR), Y (MINOR) y Z (PATCH). Sin migración ni variables nuevas.

## 2026-12-15 (🏷️ Releases automáticas: versión, tag y notas, #835)

- Cada PR `developer → main` es una release: `scripts/release.js` propone la versión según los títulos de los commits
  (`feat` MINOR, el resto PATCH, `!` o `BREAKING CHANGE` MAJOR) y escribe las notas agrupadas.
- `npm run release:proponer`, `release:aplicar`, `release:notas` y `release:verificar`.
- Un PR a `main` falla el CI si no sube la versión de `package.json` por encima del último tag.
- La Action `release.yml` crea el tag y la GitHub Release al mergear a `main`; si el tag ya existe, no hace nada.
- Reglas en `CONTRIBUTING.md`, `AGENTS.md` y la skill `git-pr`. Sin migración ni variables nuevas.

## 2026-12-15 (🔊 Panel de sonidos de 4 filas y fila fija, #828)

- El panel público de `/sonidos` pasa a **20 sonidos por página** (4 filas) y una **última fila fija**: la página
  (`1/2 ▸`, solo si hay más de una), 🎲 Aleatorio, ⏹️ Parar, 🔎 MyInstants y ⚙️ Opciones. Con una sola página quedan 4
  botones, sin huecos.
- Salen del panel el **menú de categorías** y la fila **➕ Otros sonidos**. ⚙️ Opciones se abre en **privado**, sin cambiar
  el panel público; de momento reúne Mi entrada, Favoritos, Escuchar en privado, Más usados (también privado), Volumen,
  Decir, YouTube y Proponer archivo. El menú definitivo llega con #829.
- El orden por defecto pasa a ser **por nombre**; el ciclo del botón queda **nombre → uso → fecha**. Los paneles ya
  publicados conservan página, categoría y orden al repintarse.
- Sin migración ni variables nuevas. `npm run check` en verde.

## 2026-12-14 (🔊 Opciones de sonidos: escuchar en privado y volumen general, #755, #757)

- **👂 Escuchar en privado** (#757): eliges un sonido en ⚙️ Opciones y recibes su audio adjunto en privado, sin sonar en ningún
  canal ni contar como uso; solo salen los sonidos que puedes usar.
- **🔉 y 🔊 Volumen general** (#755): suben o bajan un 10 % todo lo que suena o vaya a sonar en el servidor, entre el 25 y el
  200 %; se aplica al momento a la mezcla abierta y no toca el volumen guardado de cada sonido. Se recuerda por servidor
  mientras el bot siga arrancado.
- ⚙️ Opciones ocupa dos filas; el panel pasa a 15 sonidos por página (10 con categorías) para no superar las 5 filas de Discord.
  Es provisional: el rediseño del panel (#828) lo devuelve a 20 y pasa Opciones a un menú privado (#829).
- Descartado: «Parar los míos» (#756).
- Sin migración ni variables nuevas. `npm run check` en verde.

## 2026-12-14 (docs: revisión de instrucciones y skills)

- **🧹 Correcciones**: despliegue por Portainer, notas de release, documentos obligatorios, skills de IA (OpenCode), voz (mezcla),
  tests y Plex/Seerr, y README.
- **🧩 Skills nuevas**: `niveles-ventajas`, `casino-juegos`, `tareas-avisos`, `comunidad` y `moderacion-soporte`; `AGENTS.md` dice
  cuál cargar según el tema al empezar la sesión.
- **🤝 Flujo**: OpenCode también mergea sus PR a `developer` con la CI en verde; los pasos del Project son opcionales.
- **📚 Historial**: lo anterior a diciembre pasa a [CHANGELOG-ARCHIVO](CHANGELOG-ARCHIVO.md). `opencode.json` carga CONTRIBUTING y
  SIGUIENTES_PASOS en cada sesión.
- Sin migraciones ni variables nuevas. `npm run check` en verde (295 suites, 3771 tests).

## 2026-12-14 (🎁 Ventajas por nivel editables y las que faltaban, #789, #792, #793, #794, #804, #806, #807, #808, #809 y #810)

- **🎁 Panel de ventajas**: `/paneladmin` → Niveles → 🎁 Ventajas lista cada ventaja con sus escalones y permite cambiarlos
  (`nivel:valor` separados por comas) o volver a los de por defecto; todo se audita. Los escalones se guardan por servidor en
  el ajuste `ventajas.escalones`.
- **🏦 Banco** (#792): interés de depósitos y del ciclo semanal más alto en los niveles 12, 20 y 30 (+10, +20 y +30 %).
- **🛒 Tienda** (#793): 5 % de descuento desde el nivel 12 y 10 % desde el 25, también en la confirmación de compra.
- **🎰 Casino** (#794): apuesta máxima +25 % desde el nivel 16 y +50 % desde el 30, sobre el tope del servidor o del juego.
- **💼 `/trabajar`** (#809): 20 % menos de espera desde el nivel 8 y 40 % desde el 20.
- **🛡️ Seguro antirrobo** (#810): 25 % más barato desde el nivel 16.
- **🍿 Pedidos de Plex/Seerr** (#806): 1, 2 o 3 pedidos extra al día en los niveles 8, 16 y 25; un límite del servidor
  de 0 sigue siendo sin límite.
- **🎬 Sesión de cine** (#807): convocar una sesión exige el nivel 20 (también al enviar el formulario).
- **🎟️ Sorteos y lotería** (#808): una o dos oportunidades extra desde los niveles 20 y 30 (más boletos de lotería y más
  peso al elegir ganador en los sorteos).
- **🧠 Memoria del Duende** (#804): desde el nivel 12 guarda hasta 25 notas (en vez de 15), pasa más notas relevantes al
  modelo y amplía el espacio del perfil en el prompt; editar el perfil en el panel conserva todas las notas.
- Quedan abiertas las ventajas #799 (fondo o color de perfil, ligada a #692), #802, #803, #805 y #812 (requiere #754).
- Sin migración ni variables nuevas. `npm run check` en verde (295 suites, 3771 tests).

## 2026-12-14 (🔌 /conectar: aviso, permanencia y ventajas, #650, #651 y #797)

- **⏰ Aviso antes de salir**: 5 minutos antes de caducar, si hay gente en el canal, el bot avisa en el canal donde se pidió con un botón **+2 h**; un solo aviso por caducidad, sin aviso en guardia ni con el canal vacío.
- **👥 No se sale con gente**: al caducar, si queda alguna persona en el canal (los bots no cuentan), el bot se queda y vuelve a mirar cada minuto; sale cuando el canal se queda vacío y aguanta que se borre el canal o que lo expulsen.
- **🎁 Ventajas**: `/conectar` permite **4 horas desde el nivel 12** y la **Guardia del Duende** se desbloquea en el **nivel 20** (las guardias que ya existan no se quitan).
- Sin migración ni variables nuevas. `npm run check` en verde (292 suites, 3750 tests).

## 2026-12-14 (📄 Páginas en MyInstants, #777)

- 🔎 MyInstants pasa de página en los populares y en las búsquedas: 19 sonidos y un botón para la siguiente.

## 2026-12-14 (🎨 Color de nombre propio, #800)

- 🎨 Color de nombre, en tu `/perfil`, elige el color del nombre como ventaja del nivel 50.

## 2026-12-14 (🧙 El Duende se calla si falla sin que le hablaran, #659 y #660)

- Si nadie le había hablado y no puede responder (o no queda cupo), no publica nada.
- Una respuesta que no llega no gasta cupo diario.

## 2026-12-14 (🎁 Ventajas ajustadas a la escalera nueva, #789)

- Los escalones pasan a los niveles 10, 15, 20, 25, 30 y 35, los de los roles del servidor.

## 2026-12-14 (🎁 Ventajas por nivel, #789)

- Más respuestas del Duende, más favoritos y propuestas, guardar sonidos sin aprobación y frases más largas según el nivel;
  se ven en `/perfil`.

## 2026-12-14 (🧙 El Duende no se apropia de tu nivel)

- La consulta de nivel dice de quién son los datos y cuánto falta de verdad, y pide contestar solo lo preguntado.

## 2026-12-14 (🤫 El Duende, más corto y menos pesado, #785)

- Contesta con una frase corta, sin preguntas para alargar, y saca los temas de cada perfil solo de vez en cuando.
- Sin que le hablen responde al 10 % de los mensajes (30 % con la conversación activa).

## 2026-12-14 (✨ XP por usar sonidos)

- 15 XP por sonido (uno cada 5 s, con alguien escuchando) y 5 XP para quien lo subió; categoría 🔊 Sonidos en el pase.
  Configurable en `/paneladmin` → 🔊 Sonidos → ✨ XP.

## 2026-12-14 (🔌 Botones en /conectar, #643 y #652)

- La respuesta de `/conectar` permite alargar (+30 min, +2 h), salir y publicar el panel de sonidos.

## 2026-12-14 (⭐ Favoritos, #641)

- ⭐ Mis favoritos junta los sonidos del servidor que elijas y los de MyInstants. Migración 108.

## 2026-12-14 (📊 Sonidos por persona, #647)

- Se apunta quién pide cada sonido. 🏆 Más usados enseña quién pone más cada uno, quién más lanza y tu top. Cuenta desde
  ahora. Migración 107.

## 2026-12-14 (🆕 Los recién subidos se ven, #759)

- El botón de un sonido lleva 🆕 durante sus primeras 36 horas.

## 2026-12-14 (⚡ Sonidos de fuera sin guardarlos y favoritos, #773)

- 🔎 MyInstants muestra los resultados como botones en el propio panel; YouTube permite soltar la vista previa.
  Favoritos personales, volumen nivelado e interruptor de administración. Migración 106.

## 2026-12-14 (🔇 Los sonidos se oyen al entrar el bot al canal)

- El bot espera a que el cifrado de voz esté listo antes de soltar el sonido; antes, lo enviado entretanto no se oía.

## 2026-12-14 (📺🔎 Sonidos desde YouTube y MyInstants, #750 y #752)

- ➕ Otros sonidos → 📺 YouTube (enlace y tramo de hasta 20 s) y 🔎 MyInstants (búsqueda). Vista previa en privado; un
  admin guarda y el resto propone. La imagen incluye `yt-dlp`.

## 2026-12-14 (🎛️ Fila de controles nueva y un panel por canal, #766 y #648)

- Solo cambia la fila de abajo: ⚙️ Opciones y ➕ Otros sonidos la sustituyen sin mensajes nuevos, y ↩️ vuelve. La
  página es un solo botón que rota.
- Un panel por canal (el anterior se borra) que se repinta solo al cambiar los sonidos. Migración 105.

## 2026-12-14 (🗣️ Decir algo desde el panel de sonidos, #753)

- ⚙️ Opciones → 🗣️ Decir algo: escribes una frase, eliges voz y suena junto a los sonidos.

## 2026-12-14 (🔵 El botón se marca mientras suena, #749 y #760)

- El botón de cada sonido se pone azul mientras suena y el panel enseña «Sonando ahora» con quién lo puso; al acabar,
  vuelve a gris y queda como «Último».

## 2026-12-14 (⚙️ Opciones y orden en el panel de sonidos, #748)

- Se quita 🔍 Buscar. **⚙️ Opciones** reúne Aleatorio, Mi entrada, Más usados y Proponer, y un botón cambia el orden
  (fecha, uso, nombre). Caben 20 sonidos por página (15 con categorías).

## 2026-12-14 (🔁 El mismo sonido empieza de cero, #745)

- Pulsar un sonido que ya está sonando lo reinicia, en vez de sonar dos veces a la vez. Los demás siguen.

## 2026-12-14 (🎚️ Varios sonidos a la vez, sin cola ni espera, #743)

- El bot mezcla los sonidos: cada uno empieza al pulsarlo, hasta 5 a la vez. Se quitan la cola y la espera de 10 s entre
  pulsaciones de una persona. ⏹️ Parar corta todos.

## 2026-12-14 (🎛️ Aleatorio, Mi entrada y Proponer en el panel, #741)

- Los tres tienen su botón en el panel; 🏆 Más usados enseña solo el ranking. Para hacer sitio, el panel pasa a 15
  sonidos por página (10 si hay categorías).

## 2026-12-14 (🕘 El panel dice cuál fue el último, #644)

- El panel enseña qué sonido sonó por última vez y quién lo puso, sin mensajes nuevos ni menciones.

## 2026-12-14 (📶 El panel ordena por uso, #640)

- Los sonidos más usados salen primero. El orden se recalcula una vez por semana (desde el lunes, hora de Madrid) y lo
  subido entretanto va al final. Migración 104.

## 2026-12-14 (♾️ Sin tope de sonidos, #658)

- Se quita el límite de 40 sonidos por servidor. La lista de `/paneladmin` → 🔊 Sonidos va por páginas.

## 2026-12-14 (💾 Copia de los audios, #642)

- La copia diaria incluye los audios de `/sonidos` (`data/backups/sonidos-AAAA-MM-DD/`), con la misma retención.

## 2026-12-14 (⏹️ Parar los sonidos, #639)

- Botón ⏹️ Parar en el panel: corta el sonido y vacía la cola. Para admins y para quien esté en el canal del bot.
- 🎲 Aleatorio pasa al menú de 🏆 Más usados.

## 2026-12-14 (🤫 Los sonidos suenan sin dejar mensaje, #638)

- Pulsar un sonido (o 🎲) ya no responde «Sonando…». Solo hay mensaje privado si falla o si queda en cola, y el de la
  cola se borra al llegar el turno.

## 2026-12-13 (➕ Proponer sonidos, #637)

- Cualquiera propone un sonido en `/sonidos` → 🏆 Más usados → ➕ Proponer un sonido (mismos límites que la subida de
  admin; 3 pendientes por persona). Un admin lo escucha, lo aprueba o lo rechaza en `/paneladmin` → 🔊 Sonidos →
  📥 Propuestas, y quien lo propuso recibe un DM. Migración 103 (`sonido_propuestas`).

## 2026-12-13 (🚪 Sonido de entrada, #636)

- Cada persona elige en `/sonidos` → 🏆 Más usados → 🚪 Mi entrada un sonido que suena cuando entra al canal de voz en el
  que ya está el bot (`/conectar` o guardia). Como mucho uno cada 5 minutos por persona; respeta el silencio, los roles del
  sonido y la cola, y no cuenta para el ranking. Migración 102 (`sonido_entrada`).

## 2026-12-13 (🧹 Limpieza: `src/commands` solo con comandos, #635)

- Los botones de listas, reseñas y ruleta de `/plex` pasan a `src/paneles/plexAcciones/`; al arrancar ya no salen los 3
  avisos de «no exporta un comando».
- Fuera `scratch_y.py`, un script temporal que iba dentro de la imagen.

## 2026-12-13 (🔔 Las alertas que no llegan dejan rastro, #634)

- Cada DM de alerta que falla deja un aviso en el log con el destinatario y el motivo.

## 2026-12-13 (🌐 Los errores de red ya no reinician el bot, #633)

- El handshake vencido de un websocket que `@discordjs/ws` ya había abandonado se registra como aviso en vez de
  reiniciar el proceso. El resto de excepciones no capturadas reinician como antes.
- Todas las conexiones de voz escuchan `error` (`core/conexionVoz.js`); antes solo la de `/conversación`.

## 2026-12-12 (⌨️ Uso de comandos en 📊 Estadísticas)

- **⌨️ Comandos** es una métrica más de `/paneladmin` → ⚙️ Config Global → 📊 Estadísticas: gráfica por día, top 10 del
  periodo (con los que dieron error) y los comandos que nadie usó. Cada comando se apunta en `comandos_uso` (servidor,
  día de Madrid, comando, veces y fallos; migración 101), en vez de depender solo de los logs, que rotan.
- **Importación de los logs**: al primer arranque se pasa a la BD lo que aún queda en `logs/app-log*.txt` (una sola vez,
  apuntado en `config`). Lo de servidores en los que ya no está el bot se descarta.
- `lineasDesde` (leer los logs por fecha) pasa de `systems/resumenAdmin` a `core/lineasLog`, para compartirla sin ciclos.

## 2026-12-12 (Duende: trato según quién habla, más fino con OpenCode)

- **🧑 Perfiles al final del prompt**: el perfil de quien habla (y de quien se menciona) va ahora justo antes de la
  orden de responder, que además pide cumplir lo fijo del perfil (idioma, apodo...). Con `hy4-flash` sin razonar, las
  órdenes del perfil (p. ej. «responde en catalán») se cumplen bastante más.
- **⚡ Sin consultar el perfil que ya tiene**: `consultar_perfil_persona` ya no se usa para quien aparece en «Perfiles a
  tener en cuenta ahora mismo»; un saludo pasa de 2 llamadas (~5 s) a 1 (~2,5 s).
- **✂️ Recorte de frases**: `limitToSentences` ya no parte «104.268» ni «0.54» (solo corta en `. ! ?` seguido de
  espacio o en un salto de línea).
- **🈲 Sin palabras en chino colándose**: de la respuesta de OpenCode se quitan los caracteres chinos/japoneses/coreanos
  si el mensaje no traía ninguno.
- **📝 Log neutro**: «Respuesta del Duende» en vez de «Respuesta de Gemini».
- **🧠 Recuerdos automáticos que de verdad salten**: miran a cada persona cada 8 mensajes de 30 caracteres o más (antes
  10 de 60, y lo acumulado caducaba en 1 h; ahora 12 h). Sin `alertas.admin_ids`, la propuesta va al dueño del servidor
  (como las alertas), que puede guardarla o descartarla. Desde que existen no se había propuesto ninguno.
- **🔔 Avisos de gasto en Gemini**: DM a los admins si OpenCode falla y responde Gemini (como mucho cada 3 h) y cuando se
  llega a `GEMINI_MAX_LLAMADAS_DIA`.
- **🧱 Medidor de bloqueos del event loop**: cada minuto mira cuánto se ha quedado parado el proceso y, si pasa de
  `BLOQUEO_UMBRAL_MS` (500), lo deja en `warn-log.txt`. El último valor sale en 🩺 Sistema → ⏱️ Latencias. Para
  averiguar de dónde salían los «Unknown interaction» de `/sonidos`.
- **🤖 Probar IA** (antes Probar Gemini) prueba OpenCode si es quien responde, sin gastar Gemini.
- **🔇 `/conversación` con Live apagado** (`DUENDE_LIVE_MODEL=desactivado`) lo dice claro en vez de fallar al conectar.
- **🔊 Voz con Edge TTS, gratis**: `/tts`, el Duende por voz y 🔊 Probar voz usan Edge TTS (`msedge-tts`, voces
  neuronales de Microsoft; ~1 s por frase) y solo si falla, Gemini TTS. Las voces de Gemini se traducen a la española
  más parecida (Charon → Álvaro, Kore → Elvira...). `TTS_PROVIDER=auto|edge|gemini`. Probado en el contenedor de
  producción: audio → Opus → Vosk lo transcribe bien. Antes se usaba `edge-tts-node`, que dejó de funcionar.
- **🎚️ Voz a medida**: voz, velocidad, tono y volumen globales en `/paneladmin` → 🤖 Duende → 🔊 Voz, y por
  personalidad en `/duende` → 🎭 Personalidad → 🗣️ Voz (lo que no cambie la personalidad, lo hereda del global). ▶️
  Escuchar manda una muestra. `/tts` ofrece las voces de Edge (Álvaro, Elvira, Ximena, Jorge, Dalia, Andrew, Ava) y usa
  la global por defecto. Edge reintenta hasta 3 veces si corta el audio (le pasa a veces a Andrew), antes de gastar Gemini. Migración 100 (`voz_velocidad`, `voz_tono`,
  `voz_volumen` en `duende_personalidades`).
- **🤖 Config Global → Duende → Modelo** enseña el modelo de OpenCode cuando es quien responde (el de Gemini, de respaldo).

## 2026-12-12 (IA: el chat y los embeddings también por OpenCode)

- **💬 `OPENCODE_CHAT=1`**: el chat del Duende va primero por OpenCode con las mismas herramientas (sus declaraciones
  se pasan a JSON Schema y el bucle es el de siempre: 4 vueltas y la última sin herramientas). También `/resumen`, el
  resumen de `/conversación` y el resto de lo que pasa por `generarConGemini`. Si OpenCode falla antes de ejecutar
  ninguna herramienta, responde Gemini; si ya ejecutó alguna, no se repite con Gemini (no se pide dos veces a Seerr).
  Modelo en `OPENCODE_CHAT_MODEL` (por defecto el de `OPENCODE_MODEL`). Cada respuesta deja en el log los tokens.
- **🧭 `OPENCODE_EMBEDDINGS=1`**: los vectores de las notas se piden a OpenCode (`OPENCODE_EMBEDDING_MODEL`, por
  defecto `text-embedding-3-small` a 256 dimensiones). La caché los guarda aparte de los de Gemini; si OpenCode
  falla, se usan las últimas notas, sin mezclar vectores.
- **🧠 Sin razonar y con menos vueltas**: a OpenCode se le manda `reasoning_effort: "none"` (`OPENCODE_REASONING`):
  con `hy4-flash` la respuesta de una pregunta con herramienta pasa de ~346 a ~57 tokens de salida y elige las mismas
  herramientas. Como mucho 2 vueltas con herramientas (`OPENCODE_MAX_RONDAS`) antes de obligar a contestar.
- **🤖 Comprobación del modelo al arrancar**: con el chat en OpenCode no se gasta la llamada a Gemini.
- Sigue en Gemini lo que OpenCode Go no tiene: `/imagen`, la voz (TTS) y `/conversación` en directo.

## 2026-12-12 (IA: arreglos de OpenCode de fondo y modelos más baratos)

- **⏱️ `OPENCODE_TIMEOUT_MS` se usa de verdad** (antes estaba fijo a 45 s) y baja a **15 s**: si OpenCode no
  contesta, `/trabajar` no hace esperar 45 + 20 s antes de pasar a Gemini.
- **↩️ Respaldo a Gemini como antes**: el texto de fondo (nuevo `src/services/llm/fondoTexto.js`) vuelve a pasar por
  `generarConGemini`, con la instrucción de brevedad, los filtros `BLOCK_NONE` y el error si responde vacío. Si
  OpenCode responde vacío también se pasa a Gemini. A OpenCode se le piden al menos 1024 tokens por si razona.
- **🏆 Trofeos de Plex** funcionan aunque solo haya clave de OpenCode (antes exigían `GOOGLE_API_KEY`).
- **🧠 Pensamiento por modelo** (`src/services/duende/geminiAjustes.js`): `thinkingBudget` en los 2.x y
  `thinkingLevel` MINIMAL/LOW en los 3.x, que no admiten `thinkingBudget: 0`.
- **💰 Los más baratos por defecto**: `GEMINI_MODEL` `gemini-2.5-flash-lite` (respaldos `3.1-flash-lite` y
  `3.5-flash-lite`), `/imagen` `gemini-3.1-flash-lite-image`, TTS `gemini-3.8-flash-lite-tts` y OpenCode `hy4-flash`
  ($0,07/$0,28 por 1M; `deepseek-v4.1-flash` cuesta el doble y exige región Global).
- **🛑 Topes diarios de todo el bot** que sobreviven a los reinicios, para que el saldo de prepago no se vacíe de golpe:
  `GEMINI_MAX_LLAMADAS_DIA` (300 llamadas de texto; las que fallan no cuentan) e `IMAGE_GEN_DAILY_LIMIT_GLOBAL` (15
  imágenes). Revisado qué hace el bot al encender tras días sin saldo: no reprocesa nada (los recuerdos fallidos se
  descartan, los mensajes de mientras estaba apagado no se contestan, los trofeos van con tope de 150 nombres por
  sincronización y el Wrapped no usa IA); solo la comprobación del modelo hace una llamada.
- **📚 Restauradas** las entradas del 2026-12-12 sobre el análisis de la migración, que se habían borrado.
- **✅ Verificación**: tests nuevos en `tests/opencodeFondo.test.js`; `npm run check` en verde.

## 2026-12-12 (IA: Gemini barato + OpenCode de fondo)

- **🧭 Migración descartada**: la migración completa a OpenCode queda en pausa. Gemini sigue siendo el proveedor
  principal (chat, tools, `/imagen`, TTS y `/conversación`) y **OpenCode Go** se usa solo para tareas de fondo.
  Plan y coste en [IA-GEMINI-OPENCODE.md](planificacion/IA-GEMINI-OPENCODE.md).
- **🧩 OpenCode de fondo**: nuevos `src/services/llm/opencode.js` y `src/services/llm/fondo.js`. Con
  `OPENCODE_FONDO=1` y `OPENCODE_API_KEY`, los trofeos de Plex, los mensajes espontáneos, los recuerdos automáticos
  y `/trabajar` usan OpenCode Go; si OpenCode falla, la tarea vuelve a Gemini. Sin flag, todo sigue igual.
- **💰 Modelos de Gemini**: producción pasa a `gemini-2.5-flash-lite` (texto), `gemini-3.1-flash-lite-image`
  (imágenes) y `gemini-3.8-flash-lite-tts` (voz). `gemini-2.5-flash` está deprecado y `gemini-3-pro-image-preview`
  figura con shutdown; el mapa antes/después está en el plan.
- **🔐 Logger**: `OPENCODE_API_KEY` entra en los secretos y se tapa `Authorization: Bearer ...` (DT-28).
- **📚 Documentación**: fuera `MIGRACION_OPENCODE.md` y `planificacion/migracion-opencode/`; el índice,
  [SIGUIENTES_PASOS](SIGUIENTES_PASOS.md) y [TAREAS](planificacion/TAREAS.md) apuntan al plan híbrido. T-36 para
  probarlo en Discord.
- **✅ Verificación**: `npm run check` en verde (3.609 tests en 267 suites). Sin migraciones.

## 2026-12-12 (docs: revisión de la migración a OpenCode y planes por fase)

- **🧭 `MIGRACION_OPENCODE.md` (retirado) reescrito** tras auditar el PR #625 contra el
  código: inventario fichero a fichero (54 JS de `src/` y `scripts/`, 41 tests), variables reales, datos guardados que
  cambian (**migración 100** en la F1: `duende.model` de Gemini y `duende_notas_vectores`; **101** en la F3: voces de
  `duende_personalidades`), arquitectura con **fachada** sobre `geminiClient`, una sola recomendación (**Console**),
  ramas contra `developer`, rollback realista (sin volver a Gemini) y una fe de erratas del PR.
- **📋 Planes de implementación** en `planificacion/migracion-opencode/` (retirado):
  F0 (spike) a F6 (limpieza) y uno aparte para dependencias, Node y CI. Cada uno con rama, ficheros y líneas, pasos,
  tests, criterios de aceptación, documentación y rollback.
- **🔎 Hallazgos nuevos**: `modeloGemini.js:15` tiene modelos de Gemini como respaldo por defecto (se cambia en la F1);
  `/tts`, el panel de personalidades y `duende_personalidades.voz` usan voces de Gemini; `liveVoz` importa
  `@google/genai` (`/conversación` pasa a mantenimiento en la F5 antes de quitar el SDK); el id de alerta `gemini` se
  mantiene porque está guardado en `alertas.tipos`.
- **🐞 Registrados**: E-16 (`/ayuda` lista `/ia`), E-17 (`scripts/voz-test.js`) y DT-28 (el logger no tapa `Bearer`).
- **📚 Coherencia**: [SIGUIENTES_PASOS](SIGUIENTES_PASOS.md) (siguiente migración, la 100; referencia a la sección 4;
  estado de la migración de IA), [README](README.md) y la nota de T-05 en [TAREAS](planificacion/TAREAS.md).
- **✅ Verificación**: solo documentación, sin migraciones. `npm run check` no se ha podido ejecutar (el entorno local
  tiene Node 26 y `better-sqlite3` 12.2.0 no compila); Prettier ignora los `.md`. Enlaces relativos revisados a mano.

## 2026-12-12 (docs: análisis de la migración a OpenCode + TTS local)

- **🧭 Análisis cerrado para dejar Gemini**: nuevo `MIGRACION_OPENCODE.md` (retirado) con
  inventario de los 273 usos de Gemini en 49 archivos, arquitectura objetivo (Go/Console para texto y embeddings,
  Console para imágenes, TTS local Supertonic 3, live local o desactivado), fases, riesgos, coste y checklist.
- **🔊 TTS local probada en el contenedor de producción**: Supertonic 3 + sherpa-onnx genera español inteligible
  (218 caracteres → 20,8 s de audio en 4,5 s); WAV → Ogg Opus con el ffmpeg del bot; transcripción exacta con Vosk.
- **📰 Novedades y dependencias**: `discord.js` 14.28.1 disponible (v15 sigue en dev), 3 vulnerabilidades high de
  producción (`follow-redirects`, `undici`, `ws`), `better-sqlite3` 13 con el aviso de la migración 007, Node 26 LTS,
  acciones de CI desactualizadas (checkout/setup-node v4 → v7) y sin Dependabot. Precios actuales de OpenCode
  (DeepSeek V4.1 Flash al 60 %, Seedream 5.5, GPT-Live, etc.).
- **📚 Índice y siguientes pasos**: enlazado desde [README](README.md), [SIGUIENTES_PASOS](SIGUIENTES_PASOS.md) y
  [TAREAS](planificacion/TAREAS.md) (T-05 queda cubierta por el nuevo plan).
- **✅ Verificación**: `npm run check` en verde (3.601 tests en 266 suites). Sin cambios de código ni migraciones.

## 2026-11-07 (test de trofeos de Plex con fecha que caducó en noviembre)

- **🧪 `tests/plexTrofeosFechas.test.js`**: fallaba desde el 1 de noviembre de 2026. Los trofeos de prueba tienen ventana de octubre y, pasada su fecha de fin, uno sin completar deja de verse (`visibleHasta`, `systems/plexTrofeos/candidatos.js`), así que el test recibía `undefined`. Ahora el bloque fija `Date` al 31 de octubre de 2026 (solo `Date`; los temporizadores siguen siendo reales). Sin cambios en el código del bot.
- **✅ Verificación**: `npm run check` en verde.

---

Lo anterior a diciembre de 2026 está en [CHANGELOG-ARCHIVO](CHANGELOG-ARCHIVO.md).
