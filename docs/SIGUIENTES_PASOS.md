# Siguientes pasos

Para quien coja el proyecto ahora: dónde está, qué comprobar primero y qué decisiones quedan abiertas. Actualizado el
2027-01-02. Si algo de aquí ya está hecho, borrarlo (y apuntarlo en el [CHANGELOG](CHANGELOG.md)).

Para entender el proyecto en general: [README](../README.md) (puesta en marcha y convenciones),
[FUNCIONALIDADES](FUNCIONALIDADES.md) (qué hace el bot), [DEPLOY](DEPLOY.md) (cómo se despliega) y las ideas, que son
issues en GitHub con la etiqueta `feature-idea` ([FEATURES](planificacion/FEATURES.md) solo redirige allí).

## 1. Dónde estamos

- El panel de sonidos es `src/panelSonidos/`, en **Components V2** (`/sonidos` para cualquier miembro): panel público,
  MyInstants, ⚙️ Opciones, Mi entrada, Favoritos y Escuchar en privado. El panel clásico se retiró en #856 (partes
  #891 y #892). `src/panelSonidos/` es una excepción a las convenciones de `src/paneles/` (ver [AGENTS.md](../AGENTS.md)
  y la referencia de Components V2 de la skill `panel-discord`).
- **Panel `/voz`** (#699, #965, #969, #970, #971, `src/paneles/voz/`): público en Components V2 con el **estado** de la estancia en voz
  (en qué canal y hasta cuándo, de guardia o fuera), **🔌 Entrar** (al canal de quien pulsa, 30 minutos), **📍 Elegir**
  (formulario con canal y duración, con la ventaja de 4 horas del nivel 12), **+30 min**, **+2 h** y **🔌 Salir**, además de
  **✍️ Decir** (formulario de hasta 500 caracteres, voz y velocidad opcional para esa lectura; sin elegir, tu voz
  guardada o, si no, la del servidor), **⚙️ Mi voz** en privado (guarda o quita tu voz favorita por servidor) y
  **📋 Cola** en privado (autor y
  principio de cada texto, con **⏭️ Saltar** sobre una lectura concreta para quien la pidió o un admin), **🎵 Sonidos**
  (publica `/sonidos`, que sigue aparte) y **🛡️ Guardia** (en privado: la pone en tu canal o en uno elegido y, si ya está
  puesta, deja moverla o dejarla con las reglas de siempre). Sustituye a `/tts`, `/conectar` y `/guardia` y guarda un
  panel por canal en `panel_voz`
  (migración 115) y la voz favorita por persona y servidor en `voz_favorita` (migración 116). Un solo permiso por
  comando, `voz`, para botones y modales, y cada acción se apunta en el uso de
  comandos; los botones `conectar_*` antiguos y el aviso de salida siguen funcionando. El panel se repinta solo al cambiar
  la presencia y al arrancar (`paneles/voz/repintado.js`). Comparte con 🗣️ Decir una sola cola por servidor en
  `src/systems/tts.js` (#963, #964) que suena mezclada con los sonidos: cada lectura guarda id, autor, texto, estado y
  origen `tts`; ⏹️ Parar de `/sonidos` no las corta y no cortan una conversación. Con #971/`/escuchar` y `/conversación`
  desaparecieron como comandos; con #713 el panel trae un solo botón **💬 Conversación** (y **📞 Colgar** con la
  conversación activa): gratis y por turnos con Vosk local + chat del Duende + Edge TTS (corta tras 5 min sin hablar y
  a los 30 min como máximo, sin tope diario; el formulario permite elegir a otra persona del canal, lo que antes era
  👂 Escuchar a…), y solo si `DUENDE_LIVE_MODEL` no está desactivado usa la conversación en directo con Gemini Live
  (modo, «solo con», tertulia). **👂 Escuchar** y **👂 Escuchar a…** ya no salen del panel, pero los botones de paneles
  antiguos siguen atendidos. Con #699 ✍️ Decir elige la velocidad de cada lectura dentro de los límites de Edge y el respaldo Gemini
  no la aplica; con #698 ⚙️ Mi voz guarda tu voz favorita y ✍️ Decir la usa si no eliges otra, con lo que la fase 1 de
  la épica #966 queda completa. La fase 2 empieza con #663: **🔁 Repetir** vuelve a encolar la última lectura de `/voz`
  del servidor (mismo texto, voz y velocidad) durante 10 minutos desde `src/systems/vozUltima.js`, en memoria, a nombre
  de quien pulsa y sin duplicarla si ya está en la cola o sonando. Sigue #702: **🎧 Probar** abre el mismo formulario que
  ✍️ Decir y manda el audio en privado con **▶ Soltar en el canal** para escucharlo antes sin sonar ni encolar; la prueba
  caduca a los 10 minutos, es solo para su autor, no cuenta para 🔁 Repetir hasta soltarla y al confirmar aplica las
  reglas de una lectura nueva. Sigue #705: **⭐ Frases** abre en privado hasta 10 frases con nombre por persona y
  servidor (`voz_frases`, migración 117) para guardar, lanzar y borrar solo las propias, con las reglas de ✍️ Decir y
  la voz guardada o la del servidor. Sigue #706: tras ✍️ Decir o ▶ Soltar, **💾 Guardar como sonido** guarda esa
  lectura en `/sonidos` (un admin directamente; el resto la propone con las reglas de #637), solo para su dueño y
  con el pendiente en memoria 10 minutos. Sigue #708: **🗣️ Pronunciación** en Config Global → 🤖 Duende edita el
  diccionario por servidor de pares «se escribe → se pronuncia» (`voz_diccionario`, migración 118); se aplica por
  palabra entera a `/voz`, 🗣️ Decir, 🎧 Probar, 💾 Guardar como sonido y el Duende por voz, sin cambiar lo que se ve.
  Sigue #710: **✍️ Decir** y **🎧 Probar** eligen un efecto para la lectura (**Sin efecto** por defecto, 🤖 Robot,
  🪞 Eco, 🐿️ Ardilla o 🐻 Grave) con los filtros ffmpeg compartidos de `sonidos/fuente.js`; el efecto viaja con la
  lectura (dos lecturas seguidas con efectos distintos suenan cada una con el suyo), se conserva en 🎧 Probar,
  🔁 Repetir y 💾 Guardar como sonido, y ⭐ Frases y el 🗣️ Decir de `/sonidos` van sin efecto. Sigue #711, que cierra
  la épica #966: **✍️ Decir** y **🎧 Probar** admiten un **sonido del panel delante** de la frase escribiendo su
  nombre (sin distinguir mayúsculas ni tildes); respeta los roles del sonido y no se salta el silencio, no cuenta como
  uso ni XP, no lleva el efecto, suena seguido de la frase en la misma mezcla (⏭️ Saltar corta los dos y ⏹️ Parar de
  `/sonidos` no lo corta) y si se borra, se quita el rol o falla el fichero antes de sonar, la frase se lee sola.
  Viaja con la lectura en 🎧 Probar (la vista privada dice qué sonido irá delante) y 🔁 Repetir; 💾 Guardar como
  sonido guarda solo la voz y ⭐ Frases y el 🗣️ Decir de `/sonidos` van sin sonido. **Con esto el paquete de la
  conversación en `/voz` (#713-#717) está hecho en `developer`: queda publicarlo en la próxima release (v3.0.0) y
  hacer las pruebas manuales en Discord (T-93 a T-112).**
- `/perfil` ha recibido un bloque de mejoras desde la v2.0.0: tu puesto al final de los rankings (#693), horas en voz
  del mes y su ranking (#686, #695), resumen mensual de actividad por DM (#697, con los arreglos #907 y #909), navegar
  y buscar logros (#665, #688), rareza de cada logro (#689), estimación de días para subir de nivel (#687), comparar dos
  perfiles (#683), gráfica de XP de 30 días (#685), vitrina de 3 logros (#690), `/perfil privado:sí` (#992), el menú
  contextual «Ver perfil» (#990), la vista 🕒 Últimos conseguidos en 🏅 Logros (#993) y los rankings sin quien ya no
  está en el servidor (#991). Salió en la v2.1.0 (las tres penúltimas, en `developer`, pendientes de la próxima
  release).
- **Épica #1076: `/perfil`, todo lo tuyo en un comando y con imágenes.** Se hará en 6 paquetes y **una sola versión
  al final**; mientras dure, un arreglo urgente de producción saldría como hotfix desde `main`. Quita `/pase`,
  `/avisos`, `/presentacion`, `/cumpleaños`, `/favoritos` y `/invitaciones` (pasan a `/perfil`: ⚙️ Mis ajustes,
  💰 Economía y el desplegable **Más**). El paquete 1 empieza por #1070 (muestra de las imágenes dibujadas con datos
  inventados, pendiente del visto bueno del usuario; no toca todavía `/perfil`) y #1071 (todas las pantallas en Components
  V2, hecho en `developer`; quedan sus pruebas manuales, T-141). Del paquete 2 ya están hechos #998 (⚙️ Mis ajustes,
  el desplegable **Más**, la vista previa del color y la desaparición de `/avisos`, en `developer`; prueba manual
  T-142), #1072 (presentación, cumpleaños y equipos favoritos dentro de Mis ajustes, y la desaparición de
  `/presentacion`, `/cumpleaños` y `/favoritos`, también en `developer`; prueba manual T-143) y #1073 (🛡️ Pase
  en Más e invitaciones en 💰 Economía, con `/pase` e `/invitaciones` fuera, en `developer`; prueba manual T-144).
  **Paquete 2 terminado en `developer`; paquete 3 terminado con #996 (📆 XP del mes en 🏆 Rankings, prueba manual T-145),
  #997 (ocultar la economía te saca de los rankings de dinero, prueba manual T-146) y #684 (tarjeta de 👤 Perfil y
  cabecera pequeña en todas las pantallas del panel, prueba manual T-148). **Paquete 4 terminado en `developer` con
  #1074 (podio de 🏆 Rankings y camino del pase, prueba manual T-149), #1075 (logros, economía y movimientos dibujados,
  prueba manual T-150) y #1077 (recompensas, comparación, Plex y vitrina dibujados, prueba manual T-151). **Paquete 5
  terminado en `developer` con #999 (📌 Pendiente en `/perfil`, prueba manual T-147) y #692 (tarjeta con el color y
  el patrón de su rango y elección de un rango anterior, prueba manual T-152).**
- **Épica #1327 del paso a Components V2 de la tienda** (#1312-#1326), terminada en `developer`: la fase 1 está completa: #1312 deja
  `/tienda` y sus extras (catálogo, inventario, confirmación, historial, mercado, deseos, canjear y gestionar) en
  Components V2 con los mismos textos y botones, #1313 deja `/subastas` (lista, ficha, elegir objeto y formularios),
  #1314 deja `/prestamo` y el DM de propuesta y #1315 deja la propuesta del Duende (préstamo, reto y apuesta) y su
  resumen; los mensajes publicados antes pasan al formato nuevo al pulsarlos (o a un mensaje privado si Discord no deja
  editarlos). La fase 2 empieza con #1316, en `developer`: `/tienda` abre una portada por secciones (🛒 Catálogo,
  🎒 Inventario, 🏷️ Mercado, 🧾 Mis compras y ⭐ Mis deseos) con su resumen, «Abrir ▸» y «🎟️ Canjear código», con
  cabecera dibujada (y respaldo sin imagen si falla el dibujo); desaparecen las pestañas de abajo y «◀ Secciones»
  vuelve a la portada, manteniendo funcionando sus botones publicados. La fase 2 sigue con #1317, en `developer`: el
  catálogo lleva cabecera dibujada (página y objetos/ofertas), un objeto por fila con precio, oferta, stock y su botón
  «🛒 Comprar» (Agotado desactivado) y conserva filtros, búsqueda, páginas y deseos, con compra desde la fila y
  respuesta antes de dibujar. La fase 2 sigue con #1318, en `developer`: el inventario lleva cabecera dibujada (cuántos
  objetos y cuántos se pueden usar), un objeto por fila con «✨ Usar» (usables) o «🎁 Gestionar» (el resto) y
  «🎁 Gestionar» abajo solo si la página tiene usables, manteniendo filtros, búsqueda, páginas y los botones `inv_*`
  publicados. La fase 2 sigue con #1319, en `developer`: la confirmación y la compra realizada enseñan la ficha dibujada
  del objeto (nombre, rareza y dibujo por tipo, con genérico si no se conoce; la imagen del catálogo queda como miniatura),
  con precio, stock y efectivo antes de confirmar, respuesta antes de dibujar y respaldo sin imagen; «💵 Sacar del banco»
  vuelve a la confirmación con su imagen. La fase 2 sigue con #1320, en `developer`: el mercado lleva cabecera dibujada y
  cada oferta en su fila con «🛒 Comprar» (las propias desactivadas), Mis ofertas pone cada una en su fila con «↩️ Retirar»
  y pagina, y Gestionar lista todos los objetos del inventario en páginas de cinco (ya no corta en 25), manteniendo las
  confirmaciones de regalo y venta, los botones publicados y los ids antiguos. La fase 2 se cierra con #1321, en
  `developer`: Mis compras y Mis deseos van por filas (cada compra en la suya, cada deseo con su botón de quitar y
  paginación, sin desplegable), el DM de deseos llega en Components V2 y los mensajes publicados y el desplegable antiguo
  siguen funcionando y pasan a V2. Queda pendiente la prueba manual de la tienda (T-170 a T-175). La fase 3 empieza
  con #1322, en `developer`: la lista de `/subastas` lleva cabecera dibujada (martillo y moneda), cada subasta va en su
  fila con su puja o salida, cierre y «Abrir ▸» (que abre la subasta correcta en las tres vistas y en cualquier página),
  conserva Abiertas, Mis pujas, Mis subastas, Subastar, las páginas y ℹ️ Info, añade un índice de secciones con
  «◀ Secciones», responde antes de dibujar (si falla el dibujo, sale sin imagen) y mantiene funcionando los ids
  publicados; queda pendiente su prueba manual (T-176). La fase 3 se cierra con #1323, en `developer`: la ficha de una
  subasta enseña el lote dibujado («LOTE #N», nombre, rareza y dibujo de su tipo) con la salida, el incremento, la puja
  más alta o «sin pujas», la puja mínima, el cierre, el vendedor y el estado, también en cerrada, vendida, desierta y
  cancelada, con Pujar, Cancelar, Actualizar y Volver; elegir qué subastar sigue el mismo estilo con cabecera dibujada,
  «◀ Secciones» y el desplegable, se responde antes de dibujar y, si falla, se ve sin imagen; queda pendiente su prueba
  manual (T-177). La fase 3 sigue con #1324, en `developer`: `/prestamo ver` abre en privado la portada por secciones con
  cabecera dibujada (PRÉSTAMOS, flechas y monedas), **🧙 Préstamo del Duende** con **Devolver** (la misma acción que
  `/perfil`, una sola vez) y **🤝 Entre jugadores** con **Abrir ▸** a la lista por filas de cuatro en cuatro con
  **Abrir ▸**, **◀ / ▶**, **ℹ️ Info** y **◀ Secciones**; sin préstamos avisa, responde antes de dibujar (si falla, sale
  sin imagen), mantiene los botones publicados y el desplegable antiguo y conserva los últimos cerrados; queda pendiente
  su prueba manual (T-178). La fase 3 sigue con #1325, en `developer`: la ficha de un préstamo y el DM de propuesta
  llevan su cabecera dibujada (**PRÉSTAMO #N** con avatares, de quién a quién y estado, y **PROPUESTA DE PRÉSTAMO** con
  el sobre), cantidades y vencimiento a la vista, **💸 Pagar todo** con su importe, sin imagen si falla el dibujo, y
  mantienen los botones publicados y el DM antiguo; queda pendiente su prueba manual (T-179). La cierra #1326, en
  `developer`: la portada de tienda, la cabecera de la lista de subastas, la portada de préstamos y la ficha de objeto de
  la tienda (confirmación y compra realizada) hacen un barrido de luz diagonal de ~1,5 s como `/perfil` (#1148), con su
  respaldo fijo si falla, tarda más de 2 s o pesa más de 1 MB, respuesta antes de dibujar, caché por datos y sin acumular
  trabajos repetidos; las cuatro medidas quedan por debajo de los topes y se animan (235-329 ms y 96,5-123,9 KB). El resto
  de pantallas sigue fija. La fase 1 no rediseñó ni añadió imágenes. **Solo quedan las pruebas manuales en Discord
  (T-166 a T-180).**
- **Épica #1370: panel de administración en Components V2** (#1343-#1369), en marcha: #1343 deja todo `/paneladmin`
  (catálogo de la tienda incluido) en Components V2 con el mismo contenido y los mismos botones mediante el adaptador
  común `interaccionV2` en `run` y en el enrutador, la gráfica de Estadísticas en V2 con su respaldo en texto, las
  ediciones sin `content`/embeds, con `attachments` nuevos y sin `Ephemeral`, y los mensajes abiertos antes del cambio
  pasan a V2 o se abren en privado. #1344 pagina las listas y textos largos (ayudante común en
  `src/paneles/menuPaginado.js`) para que ninguna pantalla pase de 40 componentes ni 4.000 caracteres contando
  etiquetas sin perder datos. Los mensajes publicados desde el panel quedan fuera de la épica. #1345 deja la base
  visual V2 del panel (`src/adminPanel/pantallaAdmin.js`) y las cabeceras dibujadas fijas por sección
  (`src/adminPanel/dibujo/`), con respaldo sin imagen. #1346 rehace la portada con cabecera dibujada, 7 filas de
  secciones con su resumen y «Abrir ▸», Auditoría y Refrescar, y cuatro pantallas intermedias (banco, niveles y pase,
  Plex/Seerr/comunidad y sistema/sonidos); con ella cierra la fase 2. #1347 rehace el banco por filas
  (`bancoHome.js`, `bankVistas.js` y `bank.js`): resumen de totales, 5 acciones con su botón, «Economía y depósito» y
  pantallas V2 de prompts, confirmaciones, resultados, búsqueda, errores e historial global dentro del panel o en la
  respuesta privada de los formularios, todas con vuelta al banco y con las mismas operaciones y auditoría. #1348 pinta
  por filas el historial global y la auditoría y las confirmaciones destructivas (banco, XP, strikes, roles temporales,
  elecciones y torneo) con Sí/Cancelar y vuelta a su sección, conservando ids, reglas y auditoría. #1349 rehace por filas
  🛡️ Economía y depósito y 🎟️ Más economía (lotería, torneo, carreras y bingo) con su cabecera dibujada, cada ajuste
  con su botón, vuelta al banco, a Config Global y al panel, los formularios pintando su aviso en el panel o en privado
  y el repintado del torneo intacto. #1350 rehace por filas 🏛️ Impuestos (reglas con estado y tramos), la meta del bote,
  🏦 Patrimonio y 💼 Sueldos por rol con su cabecera dibujada, cada cosa con su botón, vuelta a Impuestos, Config Global
  y el panel, cada regla y cada sueldo con su botón de fila, y los formularios pintando su aviso en el panel o en privado;
  con ella cierra la fase 3 de la épica. #1351 rehace por filas 🛡️ Niveles y XP: portada por secciones con una fila
  por apartado y **Abrir ▸**, configuración por filas con su botón (canal borrado avisado), usuarios en filas con su
  acción y perfil en V2 privada, ignorados en filas paginadas de 5 en 5 con **➖ Quitar** / **✏️ Editar** y vuelta a la
  página de origen desde sus formularios, y vista previa de la curva paginada; conserva ids, validaciones, permisos y
  auditoría, con `textoFilaAdmin` en `pantallaAdmin.js` para medir filas en las listas de la fase 4. #1352 rehace por
  filas 🎭 Recompensas (una fila por recompensa con **➖ Quitar**, acciones generales abajo, búsqueda de rol paginada y
  formularios que vuelven a su página) y 🎁 Ventajas (una fila por ventaja con **✏️ Editar** y escalones legibles,
  paginadas, más el selector de todas); conserva ids, búsqueda y «quitar todos». #1353 rehace por filas ⚙️ Config Global:
  cabecera dibujada, fila de sección abierta, mantenimiento siempre visible con su estado bien marcado, una fila por
  apartado con su resumen y **Abrir ▸** paginadas de 5 en 5, y **🎉 Eventos** en V2 por filas con su estado (también en
  marcha si cruza la medianoche); `paginaDeListaPorTexto` mide también textos, no solo números. Conserva ids, permisos,
  reglas y auditoría. #1354 rehace por filas 🤖 Duende IA (modelo, canal permitido, mensajes solos, tono, voz con
  **▶️ Escuchar** y probabilidad por canal, más accesos a Apodos, Perfiles y Pronunciación) y 🎯 Probabilidad por canal
  en filas paginadas con **➖ Quitar** y vuelta a la página de su canal desde los formularios; conserva ids, permisos,
  auditoría y `responderAlOrigen`. #1355 rehace por filas 🏷️ Apodos (una fila por persona con **➕ Apodo** o **👁️ Ver**
  si se recortan, paginadas de 6 en 6, quitar con confirmación y vuelta), 🧠 Perfiles (una fila por perfil con **Ver ▸**,
  ficha por secciones paginada sin recortes, borrado con confirmación y vuelta y alta de cualquier persona) y
  🗣️ Pronunciación (una fila por entrada con **✏️ Cambiar**, paginadas de 5 en 5, quitar con confirmación y vuelta a
  la página de la entrada cambiada), conservando ids, permisos, reglas y auditoría; también acorta los subtítulos de
  Niveles → Usuarios y Probabilidad por canal que salían con «…». #1356 rehace por filas 📈 Cripto (mercado abierto o
  en pausa bien visible), 🎰 Casino (límites y frecuencia, RTP con decimales y topes/cooldowns por juego), 🛒 Tienda
  (estado, cooldown, límite y canal), 🔐 ACL (una fila por regla, paginada) y 🏅 Logros (categorías desactivadas
  paginadas sin perder ninguna), cada pantalla con su botón de editar y vuelta a Config Global y al panel; conserva
  ids, permisos, reglas y auditoría. #1357 rehace por filas 📣 Comunidad (canales, bienvenida, buzón, revisión de
  sugerencias paginada con **Ver ▸**, texto entero, votos y decisión con vuelta a su página; el mensaje público y el
  DM no cambian), 🎫 Tickets (estado, categorías, panel público, abiertos paginados), 🎭 Autoroles (una fila por rol con
  **🗑️ Quitar** y confirmación) y 🎁 Sorteos (activos por filas paginados con **🛑 Cancelar** y confirmación con
  vuelta a la misma página, aunque el canal se haya borrado), conservando ids, permisos, reglas, auditoría y cobros.
  Con ella queda cerrada la fase 5 de #1370. #1358 rehace por filas ⚠️ Moderación (ajustes y personas con strikes con
  **Ver ▸**, historial paginado con desplegable para retirar y limpiar con confirmación), ⏳ Roles temporales (activos en
  filas con **Ver ▸**, detalle, renovar y quitar con confirmación), 📅 Calendario (recordatorios y competiciones en una
  fila y eventos propios en filas con **🗑️ Borrar** y confirmación, también con fechas no válidas) y 🗳️ Elecciones
  (estado y ajustes en filas con su botón y acciones; confirmación de cancelar con vuelta «No, dejarlas»), conservando
  ids, permisos, reglas y auditoría. #1359 rehace por filas 📊 Estadísticas del servidor (cabecera dibujada, gráfica
  grande, resumen por secciones y selectores de métrica y periodo en filas; conserva ids, caché y auditoría de
  apertura). #1360 rehace por filas 🛒 Catálogo de la tienda: lista paginada de 4 en 4 con cabecera dibujada y
  **Abrir ▸** en cada objeto (precio, stock con 0 como agotado, oferta y estado), y ficha con el dibujo de objeto de la
  tienda (fijo, con respaldo en texto si falla), sus datos completos, **✏️ Editar**, **🏷️ A la venta**, **🏷️ Oferta
  temporal**, **❌ Quitar de la venta**, **🗑️ Eliminar** con confirmación y **◀ Catálogo** a la página donde estaba;
  crear, editar, vender, quitar y eliminar vuelven a la ficha o a la página (ajustada si desaparece) y conservan los
  ids, el aviso a seguidores y la auditoría. #1361 rehace por filas 🏷️ Ofertas temporales, 💱 Precios y recompra y
  🎟️ Códigos canjeables en `catalogoExtrasVistas.js` (la lógica sigue en `catalogoExtras.js`): ofertas y códigos en
  filas paginadas de 6 en 6 con su estado y su botón, pantalla de ajustes de precios por filas, formularios intactos y
  **🏷️ Oferta temporal** desde la ficha con el ID puesto que vuelve a la ficha al guardar; con ella queda cerrada la
  fase 6 de #1370. #1362 rehace por filas ⚽ Apuestas en `apuestas/vistas.js` (la lógica sigue en `apuestas.js` y
  `apuestas/botones.js`): cabecera dibujada, resumen por apartados (pendientes, quinielas abiertas y caducados) y una
  fila por acción con su botón (límites, premios, crear quiniela, avisos y liquidar); crear quiniela con los 7 deportes
  en filas paginadas de 6 en 6 y avisos en su pantalla; resultado de liquidar en V2 con el mismo resumen de siempre y
  vuelta, errores y liquidación en curso también en V2, conservando ids, formularios, reglas, cobros y auditoría. #1363
  rehace por secciones 🎬 Plex en `plex/` (`vistaHome.js`, `vistaTrofeos.js`, `resenasVista.js`, la fachada `vistas.js` y
  los manejadores `botones.js`, `enrutadorBotones.js`, `modales.js`, `selects.js` y `resenas.js`): portada con una fila
  por cosa y un solo botón (Conexión, Vínculos, Canales, Historial, Trofeos y Reseñas) y subpantallas de Vínculos
  (lista paginada de 5 en 5 con Vincular, Quitar y Resincronizar) y Canales (novedades, ranking y dónde preguntar, cada
  uno con sus botones), sin más de una subpantalla desde la portada y con las acciones volviendo a su subpantalla;
  trofeos con contadores, admin en líneas normales paginadas de 5 en 5 y acciones en bloques con su texto encima;
  gordos, ranking, anime e idiomas en V2; reseñas con el selector de reseñas a borrar paginado de 25 en 25, el texto
  entero en la confirmación y resultados con vuelta; errores con título corto y detalle. Conserva ids, reglas,
  permisos y auditoría. #1364 rehace por filas 🍿 Seerr en `seerrVistas.js` (la lógica sigue en `seerr.js`): portada
  con una fila por ajuste y su botón (Conexión con su estado y Test conexión, Límite diario con 0 como sin límite,
  Avisos al llegar y Canales permitidos con Abrir ▸), explicación de la atribución y solo Refrescar y Panel principal
  abajo; subpantalla de Canales con una fila por acción (Permitir, Quitar y Sin restricción, deshabilitadas las que no
  aplican) y lista paginada, prompt V2 de canal y resultados o errores V2 con título corto, motivo en el detalle y
  vuelta; conserva ids, modales, permisos, reglas y auditoría. #1365 rehace por secciones y filas 🩺 Sistema en
  `sistemaVistas.js` y `sistemaAlertas.js` (la lógica y los manejadores siguen en `sistema.js` y `sistemaExtras.js`):
  diagnóstico por secciones (Servidor, Externos y Ajustes) con color e icono por estado, paginado si hace falta, y el
  selector de nivel de log en su fila; TTCL y latencias en bloques legibles; alertas con una fila por acción con su
  botón, una por categoría con el suyo y la vista previa del resumen semanal; resultados y errores de las pruebas con
  título corto y detalle, sin pasar de 40 componentes ni 4.000 caracteres; conserva ids, permisos, reglas y auditoría.
  #1366 pone en filas V2 💾 Copias, 🕒 Tareas y ✉️ Mensajes programados en `sistemaExtras.js`: copias con su estado, la
  lista y Hacer copia ahora con confirmación de sustituir; tareas paginadas de 6 en 6 con su estado, Lanzar ▸ con
  confirmación y Exportar (CSV adjunto); mensajes paginados con Cancelar y sin enseñar el texto; resultados y errores
  con título corto y detalle, conservando ids, permisos, reglas y auditoría. #1367 pone en filas V2 🔊 Sonidos y
  📥 Propuestas en `sonidosVistas.js`, `sonidosPropuestasVista.js` y sus manejadores: portada con una fila por cosa y su
  botón, elegir sonido, opciones de editar, eventos, ranking, ajustes y propuestas paginadas de 6 en 6 con su botón y su
  detalle; probar sigue sin editar el mensaje y los errores llevan título corto y detalle, conservando ids, permisos,
  reglas y auditoría. #1368 pone en filas V2 🛡️ Pase de batalla en `paseVistas.js` y `pase.js`: portada con una fila
  por cosa y su botón (estado, topes diarios, XP por nivel, canal de anuncios y objetos), selector de canal y prompt de
  categoría en V2, modales con resultado o error de título corto y detalle, conservando ids, permisos, reglas y
  auditoría. Solo queda de la fase 8 #1369 (limpieza) y las pruebas manuales en Discord (T-181 a T-205).
- En el servidor principal hay una escalera de diez roles (niveles 2 a 50), cada uno con un permiso, y ventajas dentro del
  bot por nivel (`src/systems/ventajas.js`). Los roles de administración ya solo dan acceso a canales.
- **Releases por versión**: desde #835 cada PR `developer → main` es una release con versión `vX.Y.Z` en `package.json`,
  tag y GitHub Release automáticos al mergear. La última publicada es **v2.2.0** (2026-12-25: opciones de sonidos,
  control del Duende y devoluciones al dinero negro; #933, #852-#854, #668-#674); la v2.1.1 es del 2026-12-23 y la v2.1.0
  del 2026-12-16. En `developer` hay desde entonces #959-#983, sobre todo `/voz`; la próxima release será **v3.0.0**
  (por los cambios incompatibles de `/voz`), **aún sin sacar** porque el usuario quiere meter antes más issues.
  Producción corre `main` y se despliega con «Pull and redeploy» en Portainer (o construyendo la imagen y recreando el
  contenedor con el fichero del stack). **Producción lleva en marcha desde el 2026-12-18 y todavía no tiene la
  v2.2.0**: falta «Pull and redeploy» en Portainer (relacionado con #881).
- Migraciones: la última en `main` es `114_devoluciones_negro` y en `developer` la `120_perfil_tarjeta` (la v2.1.0 trajo la
  `110_xp_voz_diaria`, la `111_resumen_mensual` y la `112_perfil_vitrina`; la v2.2.0 trajo la `113_sonido_salida` y la
  `114_devoluciones_negro`; desde ella, en `developer` han entrado la `115_panel_voz`, la `116_voz_favorita`, la
  `117_voz_frases`, la `118_voz_diccionario`, la `119_casino_acl` y la `120_perfil_tarjeta`); la siguiente libre es la
  `121`; se mira siempre en `src/core/migrations`.
- **Agentes**: Claude orquesta desde T3 Code y DeepSeek (`programador`) hace las tareas; se empieza con `/tarea <issue>`. Ver [AGENTS.md](../AGENTS.md).
- `npm run check` (lint y formato con Bun, con los límites de `eslint.config.js`, y Jest): 5.806 tests. Con la máquina cargada fallan a veces
  los de rendimiento y los que lanzan otro proceso (`plex:check`); pasan al repetirlos.

## 2. Lo primero, en este orden

1. **Desplegar y probar en Discord**: producción no tiene la v2.2.0; falta «Pull and redeploy» en Portainer (relacionado
   con #881). Después, repasar las tareas manuales pendientes de [TAREAS](planificacion/TAREAS.md), en especial `/voz`
   (T-93 a T-112), el panel de sonidos V2 (T-57 a T-61) y las mejoras de `/perfil` (T-62 a T-72, T-113 y T-114), además de las pruebas
   pendientes de los cambios que entren en la release.
2. **Paquete de la conversación en `/voz` (#713-#717) hecho en `developer`, pendiente de publicar y probar en
   Discord**: #713 metió la conversación gratis por turnos (Vosk + OpenCode + Edge TTS) dentro del botón **💬
   Conversación** y fundió **👂 Escuchar** con ella en un solo botón; #715 permite colgarla desde el panel (quien la
   abrió o un admin); #714 avisa públicamente en el canal al empezar y al acabar; #716 deja elegir la personalidad del
   Duende al empezar (sin elegir, la del canal) y #717 avisa por texto cuando quedan 2 minutos para el tope de
   duración. No se recarga Gemini; la conversación de pago no vuelve. Sin tope diario: corta tras un rato sin hablar
   (5 min) y a los 30 minutos. Valen los permisos por rol y canal de todo `/voz` (#719 cerrada como no planificada).
   Queda publicarlo en la próxima release (v3.0.0) y hacer sus pruebas manuales (T-108 a T-112).
3. **#881**: investigar las pausas de hasta 13 s del event loop y las interacciones perdidas.
4. **Limpieza del panel antiguo**: eliminar la tabla `sonido_paneles` con una migración nueva (la 105 no se borra: ya está
   aplicada) y quitar el retiro temporal `src/app/panelesSonidosAntiguos.js` (deuda DT-29 en
   [DEUDA_TECNICA](planificacion/DEUDA_TECNICA.md)).

5. **`/casino`, un solo comando de juegos con aspecto nuevo** ([#1004](https://github.com/ale-dm/bot-discord/issues/1004),
   tareas #1005-#1012 y #1015-#1019): sustituye a `/juegos`, `/bingo`, `/poker`, `/carreras` y `/torneo`. La épica está
   completa y sale en la v3.0.0: el paquete 1 es el comando y el panel nuevos (#1015, #1005, #1016); el 2, la muestra
   del dibujo con el blackjack (#1006); el 3, las demás partidas dibujadas y la portada (#1007-#1010); el 4, apuestas,
   retos y Lo mío (#1011, #1012), y el 5, las salas dibujadas (#1018, #1019). Faltan sus pruebas manuales (T-117 a
   T-128). El bot de pruebas (#1013) está **aparcado** y no bloquea. El porqué, en
   [el diseño](planificacion/diseno/casino.md).

6. **Épica #1076 de `/perfil`, en 6 paquetes y con una sola versión al final**: mientras dure, un arreglo urgente de
   producción saldría como hotfix desde `main`. Empieza por el paquete 1: #1070 (muestra de la tarjeta, cabeceras,
   tarjetas por rango y las tres animaciones, pendiente de aprobar por el usuario; ya deja las maquetas en el repo) y
   #1071 (todo en Components V2, hecho en `developer`; quedan sus pruebas manuales, T-141). Del paquete 2 están hechos
   en `developer` #998 (⚙️ Mis ajustes con avisos y privacidad, incluido el desplegable Más y la desaparición de
   `/avisos`; prueba manual T-142), #1072 (presentación, cumpleaños y equipos favoritos; T-143) y #1073 (🛡️ Pase e
   invitaciones; T-144). Del paquete 3 están hechos #996 (📆 XP del mes; prueba manual T-145), #997 (ocultar la
   economía te saca de los rankings de dinero; prueba manual T-146) y #684 (tarjeta de 👤 Perfil y cabeceras del
   panel; prueba manual T-148). El paquete 4 está terminado en `developer` con #1074 (podio de 🏆 Rankings y camino del
   pase; T-149), #1075 (logros, economía y movimientos dibujados; T-150) y #1077 (recompensas, comparación, Plex y
   vitrina dibujados; T-151). El paquete 5 está terminado en `developer` con #999 (📌 Pendiente en `/perfil`; prueba
   manual T-147) y #692 (tarjeta con el color y el patrón de su rango y elección de un rango anterior; T-152).
   El paquete 6 está terminado en `developer` con #995 (📊 Récords personales; prueba manual T-153), #994 (comparar
   logros; prueba manual T-154) y #694 (flechas en los rankings; prueba manual T-155). La épica #1076 queda completa
   en `developer`, pendiente de publicar en una sola versión y de sus pruebas manuales.

## 3. IA híbrida: Gemini + OpenCode de fondo

La migración completa a OpenCode **queda descartada** (2026-12-12). El plan, los modelos y el coste están en
[planificacion/IA-GEMINI-OPENCODE.md](planificacion/IA-GEMINI-OPENCODE.md).

- En producción el chat y los embeddings van por **OpenCode** (`OPENCODE_CHAT=1`, `OPENCODE_EMBEDDINGS=1`), igual que
  las tareas de fondo (`OPENCODE_FONDO=1`); Gemini queda de respaldo. La voz usa Edge TTS.
- **Gemini está sin saldo** (error 402): `/imagen` y el respaldo no funcionan hasta recargar en AI Studio.
- La conversación en directo de pago está apagada (`DUENDE_LIVE_MODEL=desactivado`): su código se conserva, pero el
  botón **💬 Conversación** de `/voz` usa el modo gratis por turnos. Decidido el 2026-12-27: no se recarga Gemini para
  esto; la conversación es la gratis de #713 (Vosk + OpenCode + Edge TTS, por turnos), dentro de **💬 Conversación** y
  con **👂 Escuchar** fusionado en ese mismo botón (si `DUENDE_LIVE_MODEL` está activado, el botón usa el directo).
  Sin tope diario: corta tras un rato sin hablar (5 min) y a los 30 min. Valen los permisos por rol y canal de todo
  `/voz`; no habrá ajuste propio (#719 cerrada como no planificada).

## 4. Decisiones pendientes y tomadas

### Pendientes

Ninguna de estas se ha implementado; cada una necesita una respuesta antes de tocar código.

- **Roles de Discord en el pase de batalla.** El diseño los proponía (moderación, emojis…) y no se han concedido, porque
  los permisos del servidor los decide el servidor. Si se quieren, se harían uno a uno y con confirmación explícita.
- **Recompensa del pase**: ahora son monedas (80…2.500, más un bonus de 2.000 al final). Se podría cambiar a TTCL.

### Tomadas el 2026-12-27

- **Comandos y aspecto de los juegos** (#1004): un solo `/casino` para todo lo de jugar, en panel V2 y con las partidas
  dibujadas. Detalle en [el diseño](planificacion/diseno/casino.md).
- **Conversación en `/voz`** (#713, #664, #714, #715, #716, #717): vuelve solo la versión gratis por turnos (Vosk +
  OpenCode + Edge TTS), dentro de **💬 Conversación**; **👂 Escuchar** se funde con ella en un solo botón. Sin tope
  diario; corta tras un rato sin hablar (5 min) y a los 30 minutos. No se recarga Gemini ni vuelve la de pago. Quién
  puede abrirla: valen los permisos por rol y canal de todo `/voz`; #719 cerrada como no planificada. El paquete
  #713, #715, #714, #716 y #717 está hecho en `developer`, pendiente de publicar (v3.0.0) y probar en Discord (T-108 a
  T-112).
- **Tarjeta de `/perfil` por rango** (#692): cada rango de la serie tiene su color y su patrón; se puede elegir el de un rango anterior en ⚙️ Mis ajustes, solo por nivel y sin compra en la tienda.
- **Distintivo en rankings** (#803): el emoji sale en todos los rankings, incluidos los semanales y los de Plex.
- **Crear sonidos desde webs** (#751): además de YouTube, de momento solo TikTok.
- **Sonidos en la conversación** (#726): la voz del Duende se baja mientras suena el sonido.
- **Recortar audio o importar de Discord** (#646, #655): primero #655; #646 sigue abierta con prioridad baja (etiqueta
  P3).

## 5. Ideas abiertas y plan

El [plan de las issues](planificacion/PLAN_ISSUES.md) está **terminado**; después se han abierto issues nuevas de sonidos,
`/voz`, el chat, `/perfil` y la conversación en directo (#638 en adelante). Cada idea nueva se añade como issue con la
etiqueta `feature-idea`; las decisiones pendientes de la sección 4 (roles y recompensa del pase de batalla) siguen sin
respuesta.

A 2026-12-28 quedan 47 issues abiertas (cerrada ya la épica de `/casino`, #1004): la épica #1076 de `/perfil` (6
paquetes completos en `developer`, pendiente de publicar en una sola versión),
el bot de pruebas
(#1013, aparcado), las de la conversación en `/voz` (#718, #720, #721, #723 y #726, más #664 con la decisión ya tomada;
#719 cerrada como no planificada), sonidos (#646, #649, #655, #657 y #751), Duende y `/voz` (#654, #675-#682, #703,
#704, #707 y #709), #667, #696 y el bug #881. El paquete de la conversación en `/voz` (#713-#717) está hecho en
`developer`, pendiente de publicar y probar en Discord. Siguen abiertas las ventajas por nivel #802 (bienvenida
hablada), #803 (distintivo en rankings) y #805 (trato del Duende).

## 6. Mapa de lo nuevo

| Fichero | Qué hace |
|---|---|
| `src/commands/plex/plex.js`, `src/paneles/plex.js` | `/plex` con botones: cine, para ti, Wrapped y perfil |
| `src/paneles/perfil/pantallaV2.js`, `src/paneles/perfil/secciones.js`, `src/paneles/perfil/perfilSecciones.js`, `src/perfil/respuestaV2.js` | Base de las pantallas de `/perfil` en Components V2: contenedor con límites, secciones que se abren, avisos y edición del mismo mensaje (#1071, #1257, #1148) |
| `src/systems/plexWrapped.js` | Wrapped mensual privado: un DM por persona (día 1, desde las 10:00 de Madrid) |
| `src/panelSonidos/` | Panel de `/sonidos` en Components V2: `panel.js`, `v2.js`, `enrutador.js`, `myinstants.js`, `opciones/` (menú, Mi entrada, Favoritos, Escuchar, YouTube, Decir, Proponer) y `antiguos.js` para los botones clásicos |
| `src/app/panelesSonidosAntiguos.js` | Retiro temporal al arrancar de los paneles clásicos registrados en `sonido_paneles` |
| `src/systems/sonidos.js`, `src/systems/presencia.js` | Guardar y reproducir sonidos; la presencia de `/voz` (15, 30, 60, 120 o 240 min) |
| `src/paneles/voz/`, `src/systems/vozPanel.js` | Panel `/voz` en Components V2: `panel.js` (estado y botones), `publicar.js`, `conexion.js` (🔌 Entrar, 📍 Elegir, +30/+2 h y Salir), `conversacion.js` (el único botón 💬 Conversación / 📞 Colgar: gratis por turnos o en directo según `DUENDE_LIVE_MODEL`), `escuchar.js` (botones y formulario antiguos de 👂 Escuchar y 👂 Escuchar a… atendidos por compatibilidad), `repintado.js` (repintado por presencia y al arrancar), `formularios.js` (✍️ Decir), `cola.js` (📋 Cola y ⏭️ Saltar), `repetir.js` (🔁 Repetir), `probar.js` (🎧 Probar), `frases.js` (⭐ Frases, tabla `voz_frases`), `guardarSonido.js` (💾 Guardar como sonido), `miVoz.js` (⚙️ Mi voz) y `acciones.js`; el registro de un panel por canal (tabla `panel_voz`) vive en `systems/vozPanel.js` |
| `src/systems/tts.js`, `ttsRevision.js`, `vozSonidoDelante.js`, `vozUltima.js`, `vozPrueba.js`, `vozFrases.js`, `vozEfectos.js`, `vozFavorita.js`, `vozDiccionario.js` | Cola de lecturas de `/voz` y 🗣️ Decir (#963), mezclada con los sonidos; id, autor, texto, estado y origen por lectura; revisiones de canal/silencio y sonido del panel delante (#711); repetir, probar, frases, efectos, voz favorita y diccionario |
| `src/systems/ocupacion.js` | Quién ocupa el audio de un servidor: la presencia de `/voz` es la dueña y los demás reutilizan su conexión |
| `src/commands/voz/sonidos.js`, `src/commands/voz/voz.js` | `/sonidos` (publica el panel V2) y `/voz` (panel de voz, incluye los botones `conectar_*` antiguos). `src/systems/escucharVoz.js` tiene el bucle de la conversación gratis por turnos (Vosk, chat del Duende y voz) y `src/systems/conversacionVoz.js` el estado común de la conversación activa (modo, quién la abrió y ocupación) para los dos modos |
| `src/adminPanel/sonidos.js` | `/paneladmin` → 🔊 Sonidos: subir (modal con archivo) y borrar |
| `src/systems/xp/vozDiaria.js` | Segundos en voz por persona y día (`xp_voz_diaria`) para las horas del mes y el ranking de voz |
| `src/systems/logros/porcentajes.js` | Porcentaje de miembros con actividad (o vinculados a Plex) que tiene cada logro |
| `src/systems/resumenMensual.js` | Resumen mensual privado: mensajes, XP, voz y logros del mes anterior |
| `src/systems/pase/pase.js`, `src/paneles/pase.js`, `src/perfil/pase.js` | Pase de batalla dentro de `/perfil` |
| `src/systems/achievementsSystem.js` | Cada logro completado da XP de pase (no los de la importación de Plex) |
| `src/systems/apuestas/misJugadas.js`, `src/paneles/misJugadas.js` | Combinadas en 📋 Mis jugadas y en las estadísticas |
| `src/adminPanel/apuestas.js` | `/paneladmin` → ⚽ Apuestas, incluidos los premios de la liga |
| `src/systems/duende/recuerdosAuto.js` | Recuerdos automáticos del Duende (las admins deciden por DM) |
| `src/systems/retos/` | Retos separados por tipo (crear, duelos, porras, partidos, cobros, persistencia y revisión). `systems/retos.js` es la fachada |
| `src/services/duende/chat/`, `src/paneles/duendeAcciones.js` | El flujo de «hablar» del Duende y las acciones de su panel. `commands/duende/duende.js` es la fachada del comando |
| `src/services/duende/liveVoz/` | Voz en directo: constantes, sesión, declaraciones de herramientas, conexión con Gemini y captura (la tertulia); registra la conversación activa en `systems/conversacionVoz.js` |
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

- **Una migración nueva**: el siguiente número libre (hoy el `121`; compruébalo siempre en la carpeta) en `src/core/migrations`, con `up(db)`. Nunca editar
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

- `npm run check` antes de abrir la PR (lint y formato con Bun y Jest).
- Merges: los PRs de una feature a `developer` se hacen con squash, como dice [CONTRIBUTING](../CONTRIBUTING.md); de `developer` a `main`, con merge commit.
- El lint (`eslint.config.js`, con `bun lint`) limita el tamaño en `src/` a 60 líneas por función y 400 por fichero, que es la meta de la puntuación (el catálogo de logros queda fuera por ser datos). No se sube el límite para pasar un fichero: se parte.
- Cada cambio, en el [CHANGELOG](CHANGELOG.md) y, si cambia lo que ve la gente, en
  [FUNCIONALIDADES](FUNCIONALIDADES.md); lo que haya que probar a mano, en [TAREAS](planificacion/TAREAS.md); las
  migraciones, en [DEPLOY](DEPLOY.md).
- Discord limita las filas de botones (5 por fila, 5 filas por mensaje), los textos de los modales (45 caracteres de
  etiqueta) y, en Components V2, 40 componentes contando los anidados: revisarlo al añadir controles.
- Ojo con `node -e "require('./src/...')"` fuera de los tests: abre `data/banco.db` y aplica las migraciones pendientes.
  Para curiosear, `DB_PATH=:memory:` delante.
- Mensajes de commit en español, explicando el porqué.
