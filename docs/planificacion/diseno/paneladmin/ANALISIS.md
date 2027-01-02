# Panel de administración a Components V2 — análisis y muestras

**Fecha:** 2027-01-02
**Alcance:** todo `/paneladmin` (`src/commands/admin/paneladmin.js`, `src/adminPanel/` y sus manejadores),
incluido el catálogo de la tienda (`catalogo.js`, `catalogoExtras.js`), que quedó fuera de #1327.
**Naturaleza del cambio:** solo presentación. No cambian permisos (`Administrator` + `isAdmin`), reglas, auditoría,
cobros ni la acción de ningún botón.

**Muestras:** [`01-panel-portada.png`](01-panel-portada.png) … [`08-sistema-estadisticas.png`](08-sistema-estadisticas.png).
Los límites de cada una están en [`limites.json`](limites.json). El script que las generó está fuera del repositorio
(`/var/tmp/dev/opencode/paneladmin-muestras/generar.js`) y usa el mismo método que [`../tienda/`](../tienda/).

**Cifras del inventario:** 132 entradas del panel (pantallas, prompts, confirmaciones, resultados y grupos de
modales; algunas filas agrupan varias respuestas del mismo flujo), ~115 modales/formularios (muchos con
`customId` dinámico) y 6 mensajes publicados o repintados externos que siguen vivos. 80 ficheros de test
mencionan `adminPanel`/`paneladmin` (34 de ellos llaman directamente a `src/commands/admin/paneladmin.js`).

---

## 0. Cómo leer el inventario

- **Mensaje principal (P):** el panel entero se abre con `/paneladmin` como **mensaje efímero**. Casi todas las
  secciones se abren **editando ese mismo mensaje** con `interaction.update` (o `deferUpdate` + `editReply`).
  Por eso todas las pantallas marcadas `P` comparten mensaje y, una vez es V2, todas las ediciones tienen que ser V2.
- **E (efímero nuevo):** algunas acciones responden con `interaction.reply({ ..., flags: Ephemeral })` y crean
  **otro mensaje efímero** (prompts de usuario/canal/rol, confirmaciones, resultados). Ese mensaje puede tener su
  propia navegación (`update` sobre sí mismo), pero no es el principal.
- **Todo es efímero.** No hay mensajes públicos del propio panel ni IDs de mensaje guardados en BD. Los únicos
  mensajes que siguen vivos y se publican o repintan desde el panel son los de la sección [1.13](#113-mensajes-publicados-o-repintados-desde-el-panel-vivos).
- **Vuelta:** `paneladmin_home` (portada), `<sección>_home` (inicio de sección) o el botón de navegación que
  corresponda. Las pantallas de resultado/cancelación no tienen vuelta hoy (se quedan en el mensaje de resultado).
- **Modales:** se agrupan por sección; todos se abren con `showModal` y responden en privado (texto o pantalla).
  Los campos de texto libre / selectores de canal, rol, usuario y opciones cerradas salen de
  `adminPanel/common.js` (`simpleModal`, `modalConCampos`, `campoSelector`).

---

## 1. Inventario

### 1.1 Portada y comunes

| # | Fichero:función | Qué enseña | Botones / selects / modales y `customId` | Cómo se llega → vuelve | Msg |
|---|---|---|---|---|---|
| 1 | `src/commands/admin/paneladmin.js:run` + `src/adminPanel/views.js:buildMainEmbed/buildMainRows` | Resumen (usuarios banco, total banco, efectivo, movimientos) y 15 botones en 4 filas | `paneladmin_bank_modificar`, `_bank_resetear`, `_bank_borrarhistorial`, `_bank_historialglobal`, `_bank_buscarusuario`; `paneladmin_levels_home`, `_cfg_home`, `_audit`, `_plex_home`, `_seerr_home`, `_apu_home`, `_cat_home`, `_sis_home`, `_sonidos_home`, `_pase_home` | `/paneladmin` → es la portada | E |
| 2 | `paneladmin.js:handleButton` (`antes`) | La misma portada | `paneladmin_home` (desde cualquier sección) | Botón «◀ Panel principal» → `update` de P | P |
| 3 | `src/adminPanel/bank.js:accionPaneladminCancel` | «❌ Acción cancelada» (embed sin botones) | `paneladmin_cancel` | Confirmaciones de banco y de reset de XP → `update` del mensaje de confirmación (se queda muerto, sin vuelta) | E (del confirm) |
| 4 | `paneladmin.js:manejador` | «No tienes permisos.» / «Error al procesar botón/formulario/selector.» | — | Cualquier interacción sin admin o con error → `reply` efímero de texto | E |

> Nota: `manejador()` prueba las secciones en orden para botones, modales, user/role/channel/string select.
> Los prefijos y listas exactos están en `src/commands/admin/paneladmin.js` (`componentHandlers`) y en
> `.claude/skills/admin-panel/references/mapa.md`.

### 1.2 Banco (`src/adminPanel/bank.js`)

| # | Fichero:función | Qué enseña | Botones / selects / modales y `customId` | Cómo se llega → vuelve | Msg |
|---|---|---|---|---|---|
| 5 | `bank.js:accionModificar` | «Selecciona el usuario a modificar» + `UserSelect` | `paneladmin_bank_modificar_select` (min/max 1) | Portada o `paneladmin_home` → botón → `reply` nuevo | E |
| 6 | `bank.js:accionResetear` | «Selecciona el usuario a resetear» + `UserSelect` | `paneladmin_bank_resetear_select` | Botón resetear → `reply` nuevo | E |
| 7 | `bank.js:accionBorrarhistorial` | «Selecciona el usuario cuyo historial quieres borrar» + `UserSelect` | `paneladmin_bank_borrarhistorial_select` | Botón borrar historial → `reply` nuevo | E |
| 8 | `bank.js:accionBuscarusuario` | Modal «Buscar usuario» (campo persona `busqueda_usuario`) | Modal `paneladmin_bank_buscarusuario_modal` | Botón buscar usuario → `showModal` | — |
| 9 | `bank.js:accionHistorialglobal` | Embed «📜 Historial global» con 10 movimientos por página y pie de página | `paneladmin_bank_historialglobal` (abrir, audita `consulta.historial_global`), `paneladmin_bank_historialglobal_page_{n}` (◀ ⏭️) | Botón historial → `reply` efímero; páginas → `update` de ese mensaje | E |
| 10 | `bank.js:handleBankUserSelect` (reset) | Embed «¿Confirmar reseteo?» + `✅ Sí` / `❌ Cancelar` | `paneladmin_bank_confirm_reset_{userId}`, `paneladmin_cancel` | Elegir usuario → `reply` nuevo | E |
| 11 | `bank.js:handleBankUserSelect` (borrar) | Embed «¿Confirmar borrado?» + `✅ Sí` / `❌ Cancelar` | `paneladmin_bank_confirm_borrar_{userId}`, `paneladmin_cancel` | Elegir usuario → `reply` nuevo | E |
| 12 | `bank.js:accionConfirmReset` | «✅ Usuario reseteado» (embed sin botones) | `paneladmin_bank_confirm_reset_{userId}` | Confirmar → `update` del confirm | E |
| 13 | `bank.js:accionConfirmBorrar` | «🗑️ Historial borrado» (embed sin botones) | `paneladmin_bank_confirm_borrar_{userId}` | Confirmar → `update` del confirm | E |
| 14 | `bank.js:buscarUsuario` | Embed «🔎 tag» con efectivo, banco, dinero negro y últimos 5 movimientos; audita `consulta.buscar_usuario` | `paneladmin_bank_buscarusuario_modal` (`busqueda_usuario`) | Modal buscar usuario → `reply` efímero | E |
| 15 | `bank.js:modificarSaldo` | Texto «✅ Saldo actualizado para …» o error de tipo | Modal `paneladmin_bank_modificar_modal_{userId}` (campos `cantidad`, `tipo`: `efectivo`/`banco`/`negro`) | Elegir usuario → modal → `reply` efímero | E |
| 16 | `bank.js:handleBankUserSelect` (modificar) | Modal «Modificar saldo» | Modal `paneladmin_bank_modificar_modal_{userId}` | Elegir usuario → `showModal` | — |

### 1.3 Niveles (`src/adminPanel/levels.js` y `niveles/`)

| # | Fichero:función | Qué enseña | Botones / selects / modales y `customId` | Cómo se llega → vuelve | Msg |
|---|---|---|---|---|---|
| 17 | `views.js:buildXpHome` + `levelsHomeRows` (`levels.js:handleLevelsButton`) | Embed resumen (XP mensaje, voz, multiplicador, cooldown, recompensas, ignorados, anuncios, fórmula, racha) | `paneladmin_levels_config`, `_levels_rewards`, `_levels_users`, `_levels_ignored`, `_levels_ventajas`, `paneladmin_levels_home` (🔄), `paneladmin_home` | Portada → `update` de P; `levels_home` refresca P | P |
| 18 | `niveles/config.js:accionConfig` | Embed «⚙️ Configuración XP» con 9 campos | `paneladmin_levels_cfg_msg`, `_cfg_voice`, `_cfg_mult`, `_cfg_formula`, `_cfg_channel`, `_cfg_streak`, `_cfg_cap`, `paneladmin_levels_formula_preview`, `paneladmin_levels_home` | `levels_config` → `update` de P | P |
| 19 | `niveles/config.js:accionFormulaPreview` | Embed «📈 Vista previa de la curva de XP» (títulos y coste por nivel) | — | Botón vista previa → `reply` efímero | E |
| 20 | `niveles/config.js:accionCfgChannel` | Texto «Configura el canal de anuncios» + `ChannelSelect` + `Quitar canal` | `paneladmin_levels_cfg_channel_select`, `paneladmin_levels_cfg_channel_clear` | Botón canal → `reply` nuevo | E |
| 21 | `niveles/config.js:accionCfgChannelClear` | Texto «✅ Canal de anuncios eliminado.» | `paneladmin_levels_cfg_channel_clear` | Botón quitar → `update` del prompt | E |
| 22 | `niveles/config.js:modalMensajes/modalVoz/modalMultiplicador/modalFormula/modalRacha/modalTope` | Resultados de texto efímeros (éxito/validación) | Modales `paneladmin_levels_cfg_msg_modal`, `_cfg_voice_modal`, `_cfg_mult_modal`, `_cfg_formula_modal`, `_cfg_streak_modal`, `_cfg_cap_modal`; campo `enabled` con radio Sí/No en racha | Botones de config → `showModal` → `reply` efímero | E |
| 23 | `niveles/config.js:selectCanal` | Texto «✅ Canal anuncio:…» | `paneladmin_levels_cfg_channel_select` | Elegir canal → `reply` efímero | E |
| 24 | `niveles/recompensas.js:vistaRecompensas` | Embed «🎭 Recompensas de niveles» (lista LVL → rol + descripción) y nota «No aparece un rol» | `paneladmin_levels_reward_add`, `_reward_search`, `_reward_add_manual`, `_reward_remove`, `_reward_desc`, `paneladmin_levels_home` | Botón recompensas → `update` de P | P |
| 25 | `niveles/recompensas.js:accionAddModal` | Texto «Selecciona rol para LVL n» + `RoleSelect` | `paneladmin_levels_reward_role_{nivel}` | Modal añadir → `reply` nuevo | E |
| 26 | `niveles/recompensas.js:accionSearchModal` / `paginarBusqueda` | Texto con resultados de búsqueda + `StringSelect` de roles (25) + paginación ◀ ▶ | `paneladmin_levels_reward_search_pick_{nivel}`, `paneladmin_levels_reward_search_page_{nivel}_{page}` | Modal buscar rol → `reply`; páginas → `update` del mensaje de búsqueda; «Sesión caducada» si expira | E |
| 27 | `niveles/recompensas.js:guardarRecompensa` y acciones de modales (`accionDescModal`, `accionRemoveModal`, `accionAddManualModal`) | Textos de éxito/error (guardar, descripción, quitar, añadir por ID) | Modales `paneladmin_levels_reward_add_modal`, `_reward_desc_modal`, `_reward_remove_modal`, `_reward_search_modal`, `_reward_add_manual_modal`; selects `paneladmin_levels_reward_role_{n}` y `paneladmin_levels_reward_search_pick_{n}` | Botones/modales → `reply` efímero | E |
| 28 | `niveles/usuarios.js:vistaUsuarios` | Embed «👤 Gestión XP usuarios» + fila de 5 botones | `paneladmin_levels_user_adjust`, `_user_reset`, `_user_view`, `_user_mult`, `paneladmin_levels_home` | Botón usuarios → `update` de P | P |
| 29 | `niveles/usuarios.js:modalConfirmarReset` | Embed «¿Confirmar reseteo de XP?» + `✅ Sí` / `❌ Cancelar` | `paneladmin_levels_confirm_reset_{userId}`, `paneladmin_cancel` | Modal reset → `reply` nuevo | E |
| 30 | `niveles/usuarios.js:confirmarReset` | Embed «✅ XP reseteada» | `paneladmin_levels_confirm_reset_{userId}` | Confirmar → `update` del confirm | E |
| 31 | `niveles/usuarios.js:modalVerPerfil` | Embed «👤 Perfil XP» (nivel, XP, total, ranking, multiplicador) | Modal `paneladmin_levels_user_view_modal` | Botón ver perfil → `showModal` → `reply` efímero | E |
| 32 | `niveles/usuarios.js:modalAjustar/modalMultiplicador` | Textos de resultado / error | Modales `paneladmin_levels_user_adjust_modal`, `_user_reset_modal`, `_user_view_modal`, `_user_mult_modal` | Botones → `showModal` → `reply` efímero | E |
| 33 | `niveles/ignorados.js:pantallaIgnorados` | Embed con canales ignorados, roles sin XP y multiplicadores por canal + 2 filas de botones | `paneladmin_levels_ignored_add`, `_ignored_remove`, `_ignored_clear`, `_ignored_role_add`, `_ignored_role_remove`, `_ignored_mult`, `paneladmin_levels_home` | Botón ignorados → `update` de P | P |
| 34 | `niveles/ignorados.js:pedirCanal` / `ACCIONES` | Prompts de texto + `ChannelSelect` o `RoleSelect` | `paneladmin_levels_ignored_add_select`, `paneladmin_levels_ignored_role_select`, `paneladmin_levels_mult_select` | Botones añadir/quitar → `reply` nuevo; resultados → `reply` efímero | E |
| 35 | `niveles/ignorados.js:modal` / `selectCanal` / `selectRol` | Textos de éxito/error (quitar canal/rol, multiplicador, añadir canal/rol) | Modales `paneladmin_levels_ignored_remove_modal`, `paneladmin_levels_ignored_role_remove_modal`, `paneladmin_levels_mult_modal_{channelId}` | Botones/selectores → `reply` efímero | E |
| 36 | `niveles/ventajas.js:vistaVentajas` | Embed «🎁 Ventajas por nivel» con escalones + `StringSelect` de ventajas | `paneladmin_levels_ventaja_sel` | Botón ventajas → `update` de P | P |
| 37 | `niveles/ventajas.js:selectTexto/modal` | Modal con escalones + resultado de texto | Modal `paneladmin_levels_ventaja_modal_{clave}` | Elegir ventaja → `showModal`; guardar → `reply` efímero | E |

### 1.4 Config Global (`src/adminPanel/settings.js` y `settings/`, más subs secciones)

| # | Fichero:función | Qué enseña | Botones / selects / modales y `customId` | Cómo se llega → vuelve | Msg |
|---|---|---|---|---|---|
| 38 | `settings/vistas.js:buildConfigHome` + `settings/botones.js` (`vista`) | Embed «⚙️ Configuración Global» con resumen de Duende, Cripto, Casino, Tienda, ACL, Logros, semanal, eventos, impuestos y mantenimiento | 4 filas: `paneladmin_cfg_duende`, `_cfg_cripto`, `_cfg_casino`, `_cfg_tienda`, `_cfg_acl`, `_cfg_logros`, `paneladmin_impuestos_home`, `paneladmin_semanal_home`, `_cfg_eventos`, `paneladmin_com_home`; `_cfg_mantenimiento`, `_cfg_mantenimiento_msg`, `_cfg_economia`, `_cfg_autoroles`, `_cfg_sorteos`, `paneladmin_rtemp_home`, `paneladmin_stats_home`, `paneladmin_mod_home`, `paneladmin_cal_home`, `paneladmin_elec_home`; nav `paneladmin_cfg_home` / `paneladmin_home` | Portada → `paneladmin_cfg_home` → `update` de P | P |
| 39 | `settings/botones.js:accionMantenimiento` | Vuelve a pintar Config Global con el interruptor cambiado | `paneladmin_cfg_mantenimiento` | Botón mantenimiento → `update` de P | P |
| 40 | `settings/botones.js:accionMantenimientoMensaje` | Modal «Mensaje de mantenimiento» (`mensaje`) | `paneladmin_cfg_mantenimiento_modal` | Botón mensaje → `showModal`; guardar → `reply` efímero | E |
| 41 | `settings/vistas.js:buildDuendePanel` | Embed «🤖 Duende IA» (modelo, temperatura, historial, canal, mensajes solos, tono, voz global) | Fila 1: `paneladmin_cfg_duende_edit`, `_cfg_duende_channel`, `_cfg_duende_espontaneo`, `paneladmin_apodos_home`, `paneladmin_perfiles_home`; fila 2: `_cfg_duende_tono`, `_cfg_duende_voz`, `_cfg_duende_voz_muestra`, `_cfg_duende_dicc`, `_cfg_duende_prob`; nav | Botón Duende → `update` de P | P |
| 42 | `settings/botones.js:accionDuendeEdit/Channel/Espontaneo/Tono` | Modales de Duende IA, canal, mensajes solos, tono (radios y horas); resultados | Modales `paneladmin_cfg_duende_modal`, `_cfg_duende_channel_modal`, `_cfg_duende_espontaneo_modal`, `_cfg_duende_tono_modal` | Botones → `showModal`; resultados: `reply` efímero o `responderAlOrigen` (edita P si viene de mensaje) | E/P |
| 43 | `settings/duendeVoz.js:accionDuendeVoz/accionDuendeVozMuestra/modalDuendeVoz` | Modal de voz (voz, velocidad, tono, volumen) y muestra adjunta `.wav` | Modales `paneladmin_cfg_duende_voz_modal`; botón `paneladmin_cfg_duende_voz_muestra` | Botones → `showModal`/muestra; muestra = `deferReply` efímero + `editReply` texto+audio | E |
| 44 | `settings/duendeDiccionario.js:buildDiccionarioPanel` | Embed «🗣️ Pronunciación» con entradas (25/página) y aviso | `paneladmin_cfg_duende_dicc_add`, `_edit`, `_remove`, `paneladmin_cfg_duende_dicc_p_{n}`, `paneladmin_cfg_duende`, `paneladmin_cfg_home`, `paneladmin_cfg_duende_dicc` (refrescar) | Botón pronunciación → `update` de P | P |
| 45 | `settings/duendeDiccionario.js:buildElegirEntrada` | Embed «✏️ Cambiar una entrada» / «🗑️ Quitar una entrada» + `StringSelect` + paginación | `paneladmin_cfg_duende_dicc_edit_sel`, `_remove_sel`, `paneladmin_cfg_duende_dicc_edit_p_{n}`, `_remove_p_{n}`, volver `paneladmin_cfg_duende_dicc` | Botón cambiar/quitar → `update` de P | P |
| 46 | `settings/duendeDiccionario.js:modalAnadir/modalCambiar/guardarEntrada` | Modales de alta/edición y aviso en el panel | Modales `paneladmin_cfg_duende_dicc_add_modal`, `paneladmin_cfg_duende_dicc_edit_modal_{id}` | `add` → `showModal`; elegir para cambiar → `showModal`; guardar → `responderAlOrigen` (P con aviso o reply efímero) | E/P |
| 47 | `settings/probabilidadCanal.js:buildProbabilidadCanalPanel` | Embed «🎯 Probabilidad por canal» (global y lista de canales ajustados) | `paneladmin_cfg_duende_prob_set`, `_prob_remove`, `paneladmin_cfg_duende`, `paneladmin_cfg_home` | Botón prob. por canal → `update` de P | P |
| 48 | `settings/probabilidadCanal.js:modalAjustar/modalQuitar` | Modales canal+porcentaje / canal; guardar repinta Probabilidad | Modales `paneladmin_cfg_duende_prob_set_modal`, `_prob_remove_modal`; botón `paneladmin_cfg_duende_prob` (refrescar) | Botones → `showModal`; guardar → `responderAlOrigen` (P si viene de mensaje, si no reply efímero) | E/P |
| 49 | `apodos.js:buildApodosHome` | Embed «🏷️ Apodos del Duende» con personas, nombre y apodos | `paneladmin_apodos_add`, `_apodos_remove`, `_apodos_home` (refrescar), `paneladmin_cfg_duende` | Duende → apodos → `update` de P | P |
| 50 | `apodos.js:handleApodosButton/handleApodosUserSelect/handleApodosModal` | Prompt usuario + modales añadir/quitar + resultados | `paneladmin_apodos_add_select`, modal `paneladmin_apodos_add_modal_{id}`, modal `paneladmin_apodos_remove_modal`; resultados `reply` efímero | Botones → `showModal`/`reply` | E |
| 51 | `perfilesDuende.js:buildPerfilesHome` | Embed «🧠 Perfiles del Duende» con lista de perfiles (usuario, nombre, notas) | `paneladmin_perfiles_elegir`, `paneladmin_perfiles_home` (refrescar), `paneladmin_cfg_duende` | Duende → perfiles → `update` de P | P |
| 52 | `perfilesDuende.js:buildSelector` | Texto «Elige de quién ver el perfil» + `StringSelect` de perfiles (paginado) + `UserSelect` de cualquier persona | `paneladmin_perfiles_pick`, `paneladmin_perfiles_pick_p_{n}`, `paneladmin_perfiles_user` | Botón «Ver / editar» (`elegir`) → `reply` efímero; páginas → `update` de ese selector; «Otra persona» → `update` de P | E/P |
| 53 | `perfilesDuende.js:buildFicha` | Embed «🧠 Perfil de X» (descripción, Discord, username, nombre, apodos, notas, lo que recibe el Duende) con aviso opcional (`content`) | `paneladmin_perfiles_editar_{id}`, `_notas_{id}`, `_borrar_{id}`, `_elegir_otro`; volver `paneladmin_perfiles_volver_{id}` | Elegir perfil / usuario → `update` de P (o selector) | P |
| 54 | `perfilesDuende.js:handlePerfilesButton` (borrar) | Texto de confirmación «⚠️ ¿Borrar el perfil entero de …?» + `Sí, borrar todo` / `Cancelar`; luego texto «🗑️ Borrado …» + selector | `paneladmin_perfiles_borrarok_{id}`, `paneladmin_perfiles_volver_{id}`; `paneladmin_perfiles_borrar_{id}` | Botón borrar → `update` de P; confirmar → `update` de P | P |
| 55 | `perfilesDuende.js:handlePerfilesModal` | Modal «Perfil de X» (nombre, username, persona vinculada, descripción, notas) | Modal `paneladmin_perfiles_modal_{id}` | Editar → `showModal`; guardar → `responderAlOrigen` (ficha con aviso) | P |
| 56 | `settings/vistas.js:buildCriptoPanel` | Embed «📈 Cripto» (mercado, TTCL, fees, impacto, límites) | `paneladmin_cfg_cripto_market`, `_config_cripto_limits`, `_cfg_cripto_pausa`, nav | Config Global → `update` de P | P |
| 57 | `settings/botones.js:accionCriptoMarket/Limits/Pausa` | Modales fees/anuncios y límites; pausa actualiza el panel | Modales `paneladmin_cfg_cripto_market_modal`, `_cripto_limits_modal`; botón `paneladmin_cfg_cripto_pausa` | Botones → `showModal`/`update` P; resultados `reply` efímero | E/P |
| 58 | `settings/vistas.js:buildCasinoPanel` | Embed «🎰 Casino» (límites, frecuencia, RTP, tope/cooldown por juego) | `paneladmin_cfg_casino_limits`, `_casino_rtp`, `_casino_topes`, `_casino_esperas`, nav | Config Global → `update` de P | P |
| 59 | `settings/botones.js:accionCasinoLimits/Rtp/Topes/Esperas` | Modales de límites, RTP, topes por juego y cooldowns por juego | Modales `paneladmin_cfg_casino_limits_modal`, `_casino_rtp_modal`, `_casino_topes_modal`, `_casino_esperas_modal` | Botones → `showModal`; guardar → `reply` efímero | E |
| 60 | `settings/vistas.js:buildTiendaPanel` | Embed «🛒 Tienda» (estado, cooldown, límite diario, canal) | `paneladmin_cfg_tienda_edit`, nav | Config Global → `update` de P | P |
| 61 | `settings/botones.js:accionTiendaEdit` | Modal «Tienda» (radio activa, cooldown, límite, canal) | Modal `paneladmin_cfg_tienda_modal` | Botón editar → `showModal`; guardar → `reply` efímero | E |
| 62 | `settings/vistas.js:buildAclPanel` | Embed «🔐 ACL de comandos y salas» con 10 reglas | `paneladmin_cfg_acl_edit`, nav | Config Global → `update` de P | P |
| 63 | `settings/botones.js:accionAclEdit` | Modal «ACL comando» (comando, radio, canales múltiples, roles múltiples) | Modal `paneladmin_cfg_acl_modal` | Botón editar → `showModal`; guardar → `reply` efímero | E |
| 64 | `settings/vistas.js:buildLogrosPanel` | Embed «🏅 Logros» (estado, multiplicador, canal, categorías off) | `paneladmin_cfg_logros_edit`, nav | Config Global → `update` de P | P |
| 65 | `settings/botones.js:accionLogrosEdit` | Modal «Logros» | Modal `paneladmin_cfg_logros_modal` | Botón editar → `showModal`; guardar → `reply` efímero | E |
| 66 | `settings/vistas.js:buildEventosPanel` | Embed «🎉 Eventos temporales» (happy hour XP, fin de semana casino, si están en marcha) | `paneladmin_cfg_eventos_xp`, `paneladmin_cfg_eventos_casino`, nav | Config Global → `update` de P | P |
| 67 | `settings/botones.js:accionEventosXp/Casino` | Modales con horas (desplegable 0-23), radio activo y multiplicador/% | Modales `paneladmin_cfg_eventos_xp_modal`, `_cfg_eventos_casino_modal` | Botones → `showModal`; guardar → `responderAlOrigen` (P con aviso o reply) | E/P |
| 68 | `settings/economia.js:buildEconomiaPanel` | Embed «🛡️ Economía» (seguro prima/duración/cooldown/tope; depósito importes/interés) | `paneladmin_cfg_economia_seguro_edit`, `_cfg_economia_deposito_edit`, `paneladmin_ecox_home`, nav | Config Global → `update` de P | P |
| 69 | `settings/economia.js:abrirModalSeguro/abrirModalDeposito/guardar*` | Modales de seguro y depósito + resultado | Modales `paneladmin_cfg_economia_seguro_modal`, `_cfg_economia_deposito_modal` | Botones → `showModal`; resultado `reply` efímero | E |
| 70 | `settings/autoroles.js:buildAutorolesPanel` | Embed «🎭 Autoroles» (roles en el menú, máximo, grupos) | `paneladmin_cfg_autoroles_add`, `_cfg_autoroles_remove`, nav | Config Global → `update` de P | P |
| 71 | `settings/autoroles.js:abrirModal*/guardar*` | Modales añadir/quitar autorol + resultados | Modales `paneladmin_cfg_autoroles_add_modal`, `_cfg_autoroles_remove_modal` | Botones → `showModal`; resultado `reply` efímero | E |
| 72 | `settings/sorteos.js:buildSorteosPanel` | Embed «🎁 Sorteos» (activos, premio, participantes, canal, fin) | `paneladmin_cfg_sorteos_new`; `paneladmin_cfg_sorteos_cancel_{id}` (hasta 4 filas de cancelar); nav | Config Global → `update` de P | P |
| 73 | `settings/sorteos.js:abrirModalNuevo/guardarNuevo/abrirModalRequisitos/guardarRequisitos/publicar*` | Modal de nuevo sorteo; respuesta con borrador + `✅ Publicar sin requisitos` / `🎯 Añadir requisitos` / `❌ Cancelar`; modal de requisitos; resultado con enlace | Modales `paneladmin_cfg_sorteos_new_modal`, `paneladmin_cfg_sorteos_req_modal`; botones `paneladmin_cfg_sorteos_draft_ok`, `_draft_req`, `_draft_cancel` | Botones/modales → `reply` efímero; publicar envía mensaje público nuevo (ver 1.13) | E |
| 74 | `settings/sorteos.js:cancelarBorrador/cancelarSorteo` | «❌ Sorteo descartado.» (update del borrador) / repinta panel y edita el mensaje público del sorteo | `paneladmin_cfg_sorteos_draft_cancel`; `paneladmin_cfg_sorteos_cancel_{id}` | Desde borrador / panel → `update` de P | E/P |
| 75 | `impuestos.js:buildImpuestosHome` + `impuestosExtras.js` | Embed «🏛️ Motor de impuestos» (reglas, bote, meta) + 2 filas | `paneladmin_impuestos_add`, `_impuestos_toggle`, `_impuestos_remove`, `_impuestos_home`, `paneladmin_cfg_home`; `paneladmin_impuestos_patrimonio`, `_impuestos_tramo`, `_impuestos_meta`, `_impuestos_sueldos` | Config Global → `update` de P | P |
| 76 | `impuestos.js:buildPatrimonio` / `impuestosExtras.js:buildSueldos` | Embed «🏦 Impuesto de patrimonio» y «💼 Sueldo diario por rol» | Patrimonio: `paneladmin_impuestos_patrimonio_edit`, `_impuestos_exentos`, `_impuestos_home`; Sueldos: `paneladmin_impuestos_sueldo_fijar`, `_impuestos_home` | Botones → `update` de P | P |
| 77 | `impuestos.js:h*Modal` / `impuestosExtras.js:modal` | Modales de regla, patrimonio, exentos, tramo, meta y sueldo + resultados | Modales `paneladmin_impuestos_add_modal`, `_remove_modal`, `_toggle_modal`, `_patrimonio_modal`, `_exentos_modal`, `_tramo_modal`, `_meta_modal`, `_sueldo_modal` | Botones → `showModal`; tramo/meta `reply` privado; sueldo `responderAlOrigen` (panel de sueldos) | E/P |
| 78 | `clasificacion.js:buildClasificacionHome` | Embed «🏆 Clasificación semanal» (canal, premios, última, ganadores si fuera ahora) | `paneladmin_semanal_canal`, `_canal_quitar`, `_premio`, `_premios`, `paneladmin_cfg_home` | Config Global → `update` de P | P |
| 79 | `clasificacion.js:handleClasificacionButton/handleClasificacionModal/handleClasificacionChannelSelect` | Prompt de canal + modales premio general/por categoría; resultados | Select `paneladmin_semanal_canal_select`; modales `paneladmin_semanal_premio_modal`, `_semanal_premios_modal`; botón `paneladmin_semanal_home` | Botones → `reply` efímero / `showModal`; modal → `responderAlOrigen` (P) | E/P |
| 80 | `comunidad.js:buildComunidadHome` | Embed «📣 Comunidad» (cumpleaños, bienvenida, sugerencias, tickets) | `paneladmin_com_cumple`, `_com_bienvenida`, `_com_buzon`, `paneladmin_tic_home`, `paneladmin_com_revisar`, `paneladmin_cfg_home` | Config Global → `update` de P | P |
| 81 | `comunidad.js:buildRevisar` / `buildDetalle` | Embed «📋 Sugerencias pendientes» + `StringSelect` (25); embed «💡 Sugerencia #id» con votos | `paneladmin_com_sug_sel`; `paneladmin_com_sug_aceptada_{id}`, `_descartada_{id}`, `paneladmin_com_revisar`; nav `filaNavegacion()` (`paneladmin_com_home`, `paneladmin_cfg_home`) | Botón revisar → `update` de P; elegir → `update` de P; detalle → `update` de P | P |
| 82 | `comunidad.js:abrirFormulario/handleComunidadModal` | Modales cumpleaños, bienvenida, buzón y motivo de aceptar/descartar; resultados | Modales `paneladmin_com_cumple_modal`, `_com_bienvenida_modal`, `_com_buzon_modal`, `paneladmin_com_sugmodal_{aceptada|descartada}_{id}` | Botones/modales → `responderAlOrigen` (P con aviso); además repinta el mensaje público de la sugerencia y manda DM | P |
| 83 | `tickets.js:buildTicketsPanel` | Embed «🎫 Tickets» (canales, rol de staff, categorías, abiertos, estado) | `paneladmin_tic_cfg`, `_tic_cat`, `_tic_publicar`, `filaNavegacion()` | Comunidad → tickets → `update` de P | P |
| 84 | `tickets.js:abrirConfiguracion/abrirCategorias` | Modales de canales/rol y de categorías | Modales `paneladmin_tic_cfg_modal`, `_tic_cat_modal`; botón `paneladmin_tic_home` | Botones → `showModal`; guardar → `responderAlOrigen` (P con aviso) | P |
| 85 | `tickets.js:publicarPanel` | Publica el panel público en el canal de tickets y muestra aviso con enlace (o error) | `paneladmin_tic_publicar` | Botón publicar → `update` de P + `channel.send(panelPublico())` (ver 1.13) | P |
| 86 | `rolesTemporales.js:buildHome` / `buildDetalle` / `buildConfirmarQuitar` | Embed «⏳ Roles temporales» (lista de activos + select), detalle de uno, confirmación de quitarlo (texto) | `paneladmin_rtemp_sel`, `paneladmin_rtemp_dar`, `paneladmin_cfg_home`; `paneladmin_rtemp_renovar_{id}`, `_quitar_{id}`; `paneladmin_rtemp_quitarsi_{id}`, `paneladmin_rtemp_home` | Config Global → `update` de P | P |
| 87 | `rolesTemporales.js:modalDar/modalRenovar` | Modales dar/renovar + resultado en panel | Modales `paneladmin_rtemp_dar_modal`, `paneladmin_rtemp_renovar_modal_{id}` | Botones → `showModal`; guardar → `responderAlOrigen` estricto (P o privado) | P/E |
| 88 | `estadisticas.js:buildVista` | Embed «📊 métrica · N días» con resumen y **imagen adjunta** `estadisticas.png`, `StringSelect` de métrica, botones de rango y actualizar | `paneladmin_stats_metrica_{dias}`, `paneladmin_stats_ver_{metrica}_{d}`, `paneladmin_stats_actualizar_{metrica}_{dias}`, `paneladmin_cfg_home`; botón `paneladmin_stats_home` | Config Global → `update` (deferUpdate + editReply) de P | P |
| 89 | `estadisticas.js:pintar/handle*` | Misma pantalla con métrica/rango nuevo; audita solo la apertura (`consulta.estadisticas`) | Mismos ids (dinámicos) | Botones/select → `deferUpdate` + `editReply` sobre P | P |
| 90 | `moderacion.js:buildHome` / `buildPersona` / `buildConfirmarLimpiar` | Embed «⚠️ Moderación» (ajustes, umbrales, con strikes); embed «🔎 Strikes» con historial y select para retirar; confirmación de limpiar (texto) | `paneladmin_mod_consultar`, `_mod_ajustes`, `_mod_staff`, `paneladmin_cfg_home`; `paneladmin_mod_retirar_{userId}`, `_mod_limpiar_{userId}`, `_mod_home`; `paneladmin_mod_limpiarsi_{userId}`, `_mod_ver_{userId}` | Config Global → `update` de P | P |
| 91 | `moderacion.js:modalAjustes/modalStaff/modalConsultar` + handlers | Modales de umbrales, staff/canal y consultar persona; resultados | Modales `paneladmin_mod_ajustes_modal`, `_mod_staff_modal`, `_mod_consultar_modal`; botón `paneladmin_mod_ver_{userId}` | Botones → `showModal`/`update`; modal → `responderAlOrigen` estricto (P o privado) | P/E |
| 92 | `calendario.js:buildHome` | Embed «📅 Calendario» (recordatorios, competiciones, eventos propios) + `StringSelect` para borrar | `paneladmin_cal_borrar`, `paneladmin_cal_nuevo`, `_cal_ajustes`, `paneladmin_cfg_home` | Config Global → `update` de P | P |
| 93 | `calendario.js:guardarNuevo/guardarAjustes/handleCalendarioSelect` | Modales nuevo evento y ajustes + borrar desde select; resultados en el panel | Modales `paneladmin_cal_nuevo_modal`, `_cal_ajustes_modal`; botón `paneladmin_cal_home` | Botones → `showModal`; modal/select → `update` de P | P |
| 94 | `elecciones.js:buildHome` / `buildConfirmar` | Embed «🗳️ Elecciones a la presidencia» (estado, ajustes, aviso) + 2 filas; confirmación destructiva (texto) | `paneladmin_elec_abrir`, `_confirmar_adelantar`, `_confirmar_destituir`/`_confirmar_cancelar`, `_republicar`, `_elec_canales`, `_elec_duraciones`, `_elec_limites`, `_elec_reglas`, `paneladmin_cfg_home`; `paneladmin_elec_si_{accion}`, `_elec_home`; `paneladmin_elec_home` | Config Global → `update` de P | P |
| 95 | `elecciones.js:ejecutar/republicar/modal*` | `deferUpdate` + trabajo y `editReply` con el panel y aviso; modales de canales, duraciones, límites y reglas; republicar panel público | Modales `paneladmin_elec_canales_modal`, `_duraciones_modal`, `_limites_modal`, `_reglas_modal` | Botones → `showModal` / `deferUpdate`+`editReply`; modal → `responderAlOrigen` estricto | P/E |
| 96 | `economiaExtra.js:buildHome` / `confirmarCancelar` | Embed «🎟️ Más economía» (lotería, torneo, carreras, bingo) + 2 filas; confirmar cancelar torneo (texto) | `paneladmin_ecox_loteria`, `_torneo`, `_torneo_cancelar`, `_carreras`, `_bingo`, `paneladmin_cfg_economia`; `paneladmin_ecox_torneo_cancelar_si`, `paneladmin_ecox_home` | Economía → Más economía → `update` de P | P |
| 97 | `economiaExtra.js:modal*/guardar*` | Modales lotería, torneo, carreras y bingo + resultados; cancelar torneo repinta torneo público | Modales `paneladmin_ecox_loteria_modal`, `_torneo_modal`, `_carreras_modal`, `_bingo_modal` | Botones → `showModal`; guardar → `responderAlOrigen` estricto (+ `enviosTorneos.repintar`) | P/E |

### 1.5 Auditoría (`src/adminPanel/audit.js`)

| # | Fichero:función | Qué enseña | Botones / selects / modales y `customId` | Cómo se llega → vuelve | Msg |
|---|---|---|---|---|---|
| 98 | `audit.js:buildAuditPayload` + `handleAuditButton/handleAuditSelect` | Embed «🧾 Auditoría Admin» (últimas 100 acciones, 10/página, filtro por familia) y pie con página/filtro | `paneladmin_audit` (abrir/refrescar), `paneladmin_audit_page_{n}` (+ `_{familia}`), `paneladmin_audit_refresh` (+ `_{familia}`), `paneladmin_audit_filtro`, `paneladmin_home` | Portada → auditoría → `update` de P; páginas/refresco/filtro → `update` de P | P |

### 1.6 Plex (`src/adminPanel/plex.js` y `plex/`)

| # | Fichero:función | Qué enseña | Botones / selects / modales y `customId` | Cómo se llega → vuelve | Msg |
|---|---|---|---|---|---|
| 99 | `plex/vistas.js:buildPlexHome` | Embed «🎬 Plex / Tautulli» (servidor, canal novedades, ranking, canales permitidos, historial, vinculados) | Fila 1: `paneladmin_plex_link`, `_unlink`, `_test`, `_resync`, `_trofeos`; fila 2: `_novedades_channel`, `_novedades_clear`, `_historial`, `_ranking`; fila 3: `_channel_add`, `_channel_remove`, `_channel_clear`, `_resenas`; nav `paneladmin_plex_home`, `paneladmin_home` | Portada → Plex → `update` de P | P |
| 100 | `plex/vistas.js:buildPlexTrofeos` | Embed «🏆 Trofeos de Plex» (fichas, idiomas, anime, importación, roles Gordos, creados por tipo/dificultad, admin, condiciones) | `paneladmin_plex_trofeo_crear`, `_trofeo_borrar`, `_anime`, `_historial`; `_importacion`, `_gordos`, `_idiomas`; nav `_trofeos`, `_plex_home` | Botón trofeos → `update` de P | P |
| 101 | `plex/botones.js:accionTrofeoBorrar` / `selects.js:handlePlexStringSelect` | Texto + `StringSelect` de trofeos de admin (25/página) | `paneladmin_plex_trofeo_borrar_select`, `paneladmin_plex_trofeo_borrar_p_{n}`; resultado «✅ Trofeo borrado.» | Botón borrar trofeo → `reply`; páginas → `update`; elegir → `update` del selector | E |
| 102 | `plex/botones.js:accionAnime` / `selects.js` | Texto + `StringSelect` de bibliotecas (auto o marcadas) | `paneladmin_plex_anime_select` | Botón anime → `reply`; elegir → `update` con aviso | E |
| 103 | `plex/botones.js:accionGordos` / `vistas.js:buildRolesGordos` | Texto «🎰 Roles por Gordos…» + 3 `RoleSelect` (umbrales 1, 5, 10) | `paneladmin_plex_gordos_rol_{1|5|10}` | Botón gordos → `reply` efímero; elegir → `update` (quita flags) | E |
| 104 | `plex/botones.js:accionRanking` / `vistas.js:buildRankingSemanal` | Texto «📣 El ranking de Plex…» con vista previa + `ChannelSelect` + publicar | `paneladmin_plex_ranking_canal_select`, `paneladmin_plex_ranking_publicar` | Botón ranking → `reply` efímero; canal → `update` (quita flags); publicar → `deferReply` + `editReply` texto + mensaje público | E |
| 105 | `plex/vistas.js:buildDiagnosticoIdiomas` | Embed «🔍 Idiomas detectados en Plex» (audio, subtítulos, raros) | — | Botón idiomas → `deferReply` + `editReply` | E |
| 106 | `plex/resenas.js:buildResenasAdmin` | Embed «⭐ Reseñas de Plex» (avisos, tope, votos, canal, contadores) | `paneladmin_plex_resenas_toggle`, `_max_dia`, `_min_votos`, `_borrar`; `paneladmin_plex_resenas_canal_select`; `paneladmin_plex_resenas` (refrescar), `_canal_quitar`, `paneladmin_plex_home` | Botón reseñas → `update` de P | P |
| 107 | `plex/resenas.js:buscarParaBorrar/elegirParaBorrar/confirmarBorrado` | Texto + `StringSelect` de reseñas; embed de confirmación; resultado | `paneladmin_plex_resenas_pick`, `paneladmin_plex_resenas_si_{token}`, `_no`; modal `paneladmin_plex_resenas_borrar_modal` (título/año) | Botón borrar reseña → `showModal` → `reply`; elegir → `update`; sí/no → `update` del mensaje | E |
| 108 | `plex/botones.js` + `modales.js` + `selects.js` (link, test, resync, novedades, históricos, canales, publicar ranking) | Prompts de usuario/canal, modales de vincular/quitar canal/crear trofeo/importación y textos de resultado | UserSelect `paneladmin_plex_link_select`, `_unlink_select`; ChannelSelect `_novedades_channel_select`, `_channel_add_select`; modales `paneladmin_plex_link_modal_{discordId}`, `_channel_remove_modal`, `_trofeo_modal`, `_importacion_modal`; botón `paneladmin_plex_test`, `_resync`, `_historial`, `_novedades_clear`, `_channel_clear`, `_ranking_publicar` | Botones → `reply`/`showModal`/`deferReply`+`editReply`; resultados `reply` efímero | E |

### 1.7 Seerr (`src/adminPanel/seerr.js`)

| # | Fichero:función | Qué enseña | Botones / selects / modales y `customId` | Cómo se llega → vuelve | Msg |
|---|---|---|---|---|---|
| 109 | `seerr.js:buildSeerrHome` | Embed «🍿 Seerr» (servidor, límite diario, canales, avisos) | `paneladmin_seerr_test`, `_limit`, `_avisos`, `_channel_add`, `_channel_remove`, `_channel_clear`; nav `paneladmin_seerr_home`, `paneladmin_home` | Portada → Seerr → `update` de P | P |
| 110 | `seerr.js:selectorCanalPermitido/handleSeerrModal/handleSeerrChannelSelect/probarConexion` | Prompts de canal, modales de límite y quitar canal, test de conexión y resultados | `paneladmin_seerr_channel_add_select`; modales `paneladmin_seerr_limit_modal`, `_channel_remove_modal`; botón `_channel_clear` | Botones → `reply`/`showModal`; test → `deferReply`+`editReply`; resultados `reply` efímero | E |

### 1.8 Apuestas (`src/adminPanel/apuestas.js` y `apuestas/`)

| # | Fichero:función | Qué enseña | Botones / selects / modales y `customId` | Cómo se llega → vuelve | Msg |
|---|---|---|---|---|---|
| 111 | `apuestas/vistas.js:buildApuestasHome` | Embed «⚽ Apuestas» (pendientes, quinielas abiertas, caducados, límites, premios liga, avisos) | `paneladmin_apu_liquidar`, `_apu_premios`, `_apu_home`, `paneladmin_home`; `paneladmin_apu_quiniela_{deporte}`; `_apu_canal`, `_apu_canal_quitar`, `_apu_recordatorio`, `_apu_limites`, `_apu_destacado` | Portada → Apuestas → `update` de P | P |
| 112 | `apuestas/botones.js:liquidarAhora/crearQuiniela` | `deferReply` + `editReply` con embed resumen de liquidación o texto de quiniela/errores | `paneladmin_apu_liquidar`, `paneladmin_apu_quiniela_{deporte}` | Botones → `deferReply` efímero + `editReply` | E |
| 113 | `apuestas/botones.js` + `apuestas.js:handleApuestasModal` | Prompt canal + modales de recordatorio, límites y premios + resultados | `paneladmin_apu_canal_select`; modales `paneladmin_apu_recordatorio_modal`, `_apu_limites_modal`, `_apu_premios_modal` | Botones → `showModal`/`reply`; modal → `responderAlOrigen` (P con aviso o privado) | E/P |

### 1.9 Catálogo (`src/adminPanel/catalogo.js` y `catalogoExtras.js`)

| # | Fichero:función | Qué enseña | Botones / selects / modales y `customId` | Cómo se llega → vuelve | Msg |
|---|---|---|---|---|---|
| 114 | `catalogo.js:buildCatalogo` | Embed «🛒 Catálogo de objetos» (8 objetos/página con tipo, categoría, rareza, único, efecto, rol, precio/stock) y aviso | `paneladmin_cat_crear`, `_cat_editar`, `_cat_eliminar`, `_cat_vender`, `_cat_quitar`; `_cat_oferta`, `_cat_precios`, `_cat_codigos`; `paneladmin_cat_pag_{n}`, `paneladmin_home` | Portada → Catálogo → `update` de P; páginas → `update` de P | P |
| 115 | `catalogo.js:handleCatalogoButton/handleCatalogoModal` | Modales crear, editar, eliminar, vender y quitar; resultado/aviso en el catálogo | Modales `paneladmin_cat_crear_modal`, `_editar_modal`, `_eliminar_modal`, `_vender_modal`, `_quitar_modal`; botón `paneladmin_cat_home` | Botones → `showModal`; guardar → `responderAlOrigen` (P con aviso o privado) + aviso por DM a seguidores | P/E |
| 116 | `catalogoExtras.js:buildCodigos` | Embed «🎟️ Códigos canjeables» | `paneladmin_cat_codigo_crear`, `_cat_codigo_off`, `paneladmin_cat_home` | Catálogo → códigos → `update` de P | P |
| 117 | `catalogoExtras.js:boton/modal` | Modales oferta temporal, precios/recompra, crear código y desactivar código; resultados privados | Modales `paneladmin_cat_oferta_modal`, `_precios_modal`, `_codigo_crear_modal`, `_codigo_off_modal` | Botones → `showModal`; resultado `reply` privado + DM a seguidores si cambia precio/stock | E |

> `catalogoExtras.js:avisarSeguidores` envía el DM `mensajeDeseo` (ya V2, `src/discord/mensajes/tiendaDeseos.js`) desde el panel.

### 1.10 Sistema (`src/adminPanel/sistema.js`, `sistemaExtras.js`, `sistemaAlertas.js`)

| # | Fichero:función | Qué enseña | Botones / selects / modales y `customId` | Cómo se llega → vuelve | Msg |
|---|---|---|---|---|---|
| 118 | `sistema.js:buildDiagnostico` | Embed «🩺 Diagnóstico del bot» (uptime, memoria, comandos, DB, guilds, logs, último error, Gemini, Odds API, mantenimiento, alertas, ajustes) + aviso opcional | `paneladmin_sis_log`; fila 1: `_sis_home`, `_sis_ttcl`, `_sis_alertas`, `_sis_gemini`, `paneladmin_home`; fila 2: `_sis_voz`, `_sis_latencias`, `_sis_copias`, `_sis_tareas`, `_sis_msgs` | Portada → Sistema → `update` de P; select de log → `update` de P con aviso | P |
| 119 | `sistema.js:buildTtcl` / `buildLatencias` | Embed «💎 Diagnóstico TTCL» y «⏱️ Latencias por manejador» (tabla en bloque de código) | `paneladmin_sis_ttcl` / `_sis_latencias` refrescar + `paneladmin_sis_home` | Botones → `update` de P | P |
| 120 | `sistemaAlertas.js:buildAlertas` | Embed «🔔 Alertas por DM» (estado, destinatarios, categorías, canal, últimas) + botones de categoría | `paneladmin_sis_alertas_editar`, `_probar`, `_sis_resumen`, `_sis_home`; `paneladmin_sis_alertas_tipo_{c}` | Botón alertas → `update` de P; categoría → `update` de P; editar → modal; probar → `deferReply`+`editReply`; resumen → `reply` efímero con embed | P/E |
| 121 | `sistema.js:handleSistemaButton` (gemini/voz/resumen) | Pruebas de IA (texto), voz (audio adjunto) y vista previa de resumen semanal (embed) | `paneladmin_sis_gemini`, `_sis_voz`, `paneladmin_sis_resumen`; modal `paneladmin_sis_alertas_modal` | Botones → `deferReply`+`editReply` / `enviarMuestra` / `reply`; modal → `responderAlOrigen` | E/P |
| 122 | `sistemaExtras.js:buildCopias` | Embed «💾 Copias de seguridad» (lista, aviso de copia de hoy, confirmar sustituir) | `paneladmin_sis_copias`, `_sis_copia_hacer`, `_sis_copia_confirmar`, `paneladmin_sis_home` | Botón copias → `update` de P; si existe copia de hoy → estado confirmar; hacer copia → `deferUpdate`+`editReply` | P |
| 123 | `sistemaExtras.js:buildTareas` / `buildConfirmarTarea` | Embed «🕒 Tareas programadas» (25/página) + select para lanzar + paginación; confirmación de lanzar | `paneladmin_sis_tarea_sel`, `paneladmin_sis_tareas_p{n}`, `paneladmin_sis_tareas`, `_sis_tareas_csv`, `paneladmin_sis_tarea_ok_{indice}`, `paneladmin_sis_home` | Botón tareas → `update` de P; select → `update` de P; confirmar → `deferUpdate`+`editReply`; CSV → `reply` efímero con adjunto | P/E |
| 124 | `sistemaExtras.js:buildMensajes` | Embed «✉️ Mensajes programados» (pendientes, 25 por select) | `paneladmin_sis_msgs_cancelar`, `paneladmin_sis_msgs`, `paneladmin_sis_home` | Botón mensajes → `update` de P; select → `update` de P con aviso | P |

### 1.11 Sonidos (`src/adminPanel/sonidos.js`, `sonidosAjustes.js`, `sonidosPropuestas.js`)

| # | Fichero:función | Qué enseña | Botones / selects / modales y `customId` | Cómo se llega → vuelve | Msg |
|---|---|---|---|---|---|
| 125 | `sonidos.js:buildSonidosHome` | Embed «🔊 Sonidos» (total, formatos, estado de silencio/caos, lista 25/página) + 3 filas de botones | `paneladmin_sonidos_subir`, `_probar`, `_editar`, `_borrar`, `paneladmin_home`; `_horario`, `_eventos`, `_ranking`, `_fuera`, `_prop`; `_xp`, `_caos`; `paneladmin_sonidos_home_p_{n}` | Portada → Sonidos → `update` de P | P |
| 126 | `sonidos.js:buildElegir` / `buildPantallaElegir` / `buildElegirEvento` / `buildOpcionesEditar` | Pantalla de elegir sonido (borrar/probar/editar/evento) con `StringSelect` paginado; pantalla de opciones de un sonido | Selects `paneladmin_sonidos_{borrar|probar|editar}_select`, `paneladmin_sonidos_evento_{evento}_select`; páginas `..._p_{n}`; opciones: `paneladmin_sonidos_renombrar_{id}`, `_archivo_{id}`, `_volumen_{id}`, `_categoria_{id}`, `_roles_{id}`, `_editar`, `_home` | Botones/selects → `update` de P | P |
| 127 | `sonidos.js:handleSonidosButton/handleSonidosStringSelect/probar` | Modales subir/renombrar/archivo; probar suena en voz (deferUpdate + followUp efímero); borrar borra y vuelve a home con aviso | Modales `paneladmin_sonidos_modal_subir`, `_modal_renombrar_{id}`, `_modal_archivo_{id}` | Botones/select → `showModal`/`update`/`deferUpdate`+`followUp`; resultados `reply` efímero | E/P |
| 128 | `sonidosAjustes.js:buildEventos` | Embed «🔔 Sonidos de eventos» (logro, apuesta grande) + botones de asignar/quitar + intervalo | `paneladmin_sonidos_evento_{evento}`, `_evento_quitar_{evento}`, `_intervalo` | Botón eventos → `update` de P | P |
| 129 | `sonidosAjustes.js:buildRanking` / ajustes | Embed «📊 Sonidos más usados»; modales horario, fuera, XP, intervalo; caos alterna y vuelve a home con aviso | `paneladmin_sonidos_ranking`, `_horario`, `_fuera`, `_xp`, `_intervalo`; modales `paneladmin_sonidos_modal_horario`, `_modal_fuera`, `_modal_xp`, `_modal_intervalo`, `_modal_volumen_{id}`, `_modal_categoria_{id}`, `_modal_roles_{id}` | Botones → `update`/`showModal`; guardar → `reply` efímero | P/E |
| 130 | `sonidosPropuestas.js:buildPropuestas/buildPropuesta` | Embed «📥 Sonidos propuestos» con `StringSelect`; detalle de una propuesta | `paneladmin_sonidos_prop`, `paneladmin_sonidos_prop_select`, `_prop_oir_{id}`, `_prop_ok_{id}`, `_prop_no_{id}` | Botón propuestas → `update` de P; select → `update`; oír → `reply` efímero con fichero; aprobar/rechazar → `update` de P + DM | P/E |

### 1.12 Pase (`src/adminPanel/pase.js`)

| # | Fichero:función | Qué enseña | Botones / selects / modales y `customId` | Cómo se llega → vuelve | Msg |
|---|---|---|---|---|---|
| 131 | `pase.js:buildPaseHome` | Embed «🛡️ Pase de batalla» (estado, topes diarios, XP por nivel, canal de anuncios, objetos por nivel) | `paneladmin_pase_activo`, `_pase_topes`, `_pase_curva`, `_pase_objetos`, `paneladmin_home`; `paneladmin_pase_canal_select` | Portada → Pase → `update` de P | P |
| 132 | `pase.js:handlePaseButton/Select/Modal` | Prompt de categoría de topes + modales tope/curva/objetos + resultados | `paneladmin_pase_tope_sel`; modales `paneladmin_pase_modal_tope_{categoria}`, `_modal_curva`, `_modal_objetos`; `paneladmin_pase_home` | Botones → `reply`/`showModal`; guardar → `responderAlOrigen` (P o privado) | P/E |

### 1.13 Mensajes publicados o repintados desde el panel (vivos)

Estos mensajes **no comparten mensaje con el panel** (son mensajes nuevos en canales), pero conviene tenerlos
en cuenta porque el panel los crea, edita o repinta:

| Mensaje | Quién lo crea/edita | Estado | Relación con V2 |
|---|---|---|---|
| **Sorteo público** `buildSorteo` (`src/paneles/sorteo.js`) | Lo publica `adminPanel/settings/sorteos.js:publicar`; lo edita `cancelarSorteo` (panel), `commands/general/sorteos.js` al entrar/salir y `discord/envios/sorteos.js` (cron de cierre). | V1 (embed + botón `sorteo_entrar_{id}`) | Si se migra, hay que hacerlo a la vez en los 3 sitios, con `edicionV2`/`attachments: []`; fuera de esta épica. |
| **Panel público de tickets** `panelPublico` (`src/paneles/tickets.js`) | Lo publica `adminPanel/tickets.js:publicarPanel`; lo usan los botones de `paneles/ticketsAcciones.js`. | V1 (embed + botón `ticket_abrir`) | No lo edita el panel tras publicarlo; migración independiente. |
| **Mensaje público de una sugerencia** `mensajeSugerencia` (`src/paneles/sugerencia.js`) | Lo crea `/sugerencia`; el panel lo repinta al aceptar/descartar con `repintar` (canal.messages.edit). | V1 (embed + voto) | `repintar` hace un edit directo, no por interacción; si se migra debe hacerse con el resto del módulo. |
| **Panel público de elecciones** `mensajeEleccion` (`src/paneles/elecciones/panel.js`) | Lo publica/repinta `discord/envios/elecciones.js` desde el panel (`abrir`, `republicar`) y el cron; botones en `commands/general/elecciones.js`. | V1 (embed + botones) | Mismo caso: mensaje compartido con comando y cron; fuera de esta épica. |
| **Mensaje público de torneo** `mensajeTorneo` (`src/paneles/torneo.js`) | Lo publica/cancela/repinta `discord/envios/torneos.js` desde el panel (`economiaExtra.js`) y el cron; botón `torneo_inscribir_{id}`. | **V2 ya** (con podio dibujado) | No requiere cambio; sigue el patrón de `editarConEscena`. |
| **Ranking semanal de Plex** `plexRankingSemanal.publicar` | Lo publica `adminPanel/plex/botones.js:accionRankingPublicar` y el cron. | V1 (embed/mensaje) | No lo edita el panel después; migración aparte. |

Otros usos de paneles compartidos dentro del panel:
- `menús` / paginación: `src/paneles/menuPaginado.js` (`paginaDeLista`, `filaPaginas`, `paginaDeId`), `src/paneles/filas.js` (`trozos`), `src/paneles/v2Comun.js` (`boton`) — utilidades sin payload propio.
- `src/paneles/estadisticas.js` (`textoResumen`, `imagen`): genera el PNG de la gráfica para `adminPanel/estadisticas.js`.
- `src/discord/mensajes/apuestas.js` (`resumenLiquidacion`): resultado de `liquidarAhora`.
- `src/discord/mensajes/resumenSemanal.js` (`embedResumen`): vista previa de `paneladmin_sis_resumen`.
- `src/services/vozMuestra.js` (`enviarMuestra`): audio adjunto en `paneladmin_sis_voz` y `paneladmin_cfg_duende_voz_muestra`.
- `src/paneles/duendeAcciones.js`, `src/perfil/tiendaExtras.js` y `src/commands/admin/mensaje.js`: solo mencionan `/paneladmin` en textos; no pintan en el panel.

**Collectors:** no hay `createMessageComponentCollector` ni `awaitMessages` en `src/adminPanel/` ni en `src/commands/admin/paneladmin.js`.

---

## 2. Qué impide migrar cada parte

### 2.1 Un solo mensaje compartido y la regla de #1041

- Discord **no deja pasar un mensaje V2 a embed/content** al editarlo. En el panel, el mensaje principal (P) es el
  mismo para todas las pantallas marcadas `P` que hacen `interaction.update` / `deferUpdate`+`editReply`; además
  hay ~12 subgrupos de mensajes efímeros creados con `reply` y editados después (historial global, confirmaciones
  de banco/niveles, búsqueda de roles, selector de perfiles, borrado de reseñas, selector de trofeos de Plex,
  panel de ranking de Plex, gordos, borradores de sorteo, etc.).
- Consecuencia: **no se puede convertir una pantalla a V2 de forma aislada** mientras otra edite el mismo mensaje
  con embed: la primera edición que devuelva V2 bloquea a la siguiente que devuelva V1. Hay que:
  1. **Aplicar un adaptador común una sola vez** en `src/commands/admin/paneladmin.js`: envolver la interacción con
     `interaccionV2` de `src/paneles/v2.js` (`caerAPrivado: true`, `log`) dentro de `manejador` y en `run`. Ese
     adaptador convierte cualquier payload clásico (`{ content, embeds, components }`) en un `ContainerBuilder` V2
     con `aV2`, vacía `content`/`embeds` y manda `attachments: []` nueva en cada edición. Al ser idempotente, una
     pantalla que ya devuelva V2 sigue igual. Es el mismo patrón que ya usan `/tienda`, `/subastas` y `/prestamo`
     (`src/paneles/v2.js`, `interaccionV2`).
  2. Como el panel es efímero y no guarda IDs, no hay que migrar mensajes publicados de antes: si quedara algún
     mensaje efímero antiguo en pantalla al desplegar, la primera edición lo convierte a V2; si Discord no lo
     permite, `caerAPrivado` abre la misma pantalla en un mensaje privado nuevo.
  3. Mantener `flags: MessageFlags.Ephemeral` solo en respuestas nuevas; en `update`/`editReply` de un mensaje ya
     efímero va **solo `FLAG_V2`** (el efímero no se puede cambiar). Hay sitios que ya quitan `flags` a mano
     (`plex/selects.js`, `niveles/recompensas.js:paginarBusqueda`); conviene que el adaptador lo normalice.

**Subgrupos de mensajes que deben moverse juntos dentro de sí mismos** (todos quedan cubiertos por el adaptador,
pero si alguna vez se editan a mano sin él, hay que respetarlo):
- Banco: `historialglobal` + `historialglobal_page_`; `resetear_select` → `confirm_reset_` → `cancel`;
  `borrarhistorial_select` → `confirm_borrar_` → `cancel`.
- Niveles: `cfg_channel` → `cfg_channel_clear`; `reward_add_modal` → `reward_role_`; `reward_search_modal` →
  `reward_search_page_`; `user_reset_modal` → `confirm_reset_` → `cancel`.
- Config: `sorteo` borrador (`draft_ok`/`draft_req`/`draft_cancel`); `duendeDiccionario` (panel ↔ elegir ↔
  modales con `responderAlOrigen`); `probabilidadCanal`; `perfilesDuende` (selector ↔ ficha ↔ confirmación).
- Plex: `trofeo_borrar` (selector/páginas), `anime` (selector), `gordos` (3 role selects), `ranking` (canal +
  publicar), `resenas` (pick → confirmación → resultado); `plex_ranking` y `plex_gordos` ya hacen `update` sin flags.
- Sistema: `copias` (confirmar sustituir), `tareas` (selector → confirmar → resultado), `mensajes` (select).
- Sonidos: home ↔ elegir ↔ editar/eventos/ranking/propuestas (todo con `update`); `probar` es `deferUpdate` +
  `followUp` (no edita).
- Pase: `topes` → `tope_sel` → modal.
- Resto de secciones: **todo el flujo usa el mensaje principal P** (`interaction.update` o `responderAlOrigen`
  editando P); cualquier cambio de formato tiene que ser compatible con todas a la vez.

### 2.2 Límites de V2 y casos concretos

- **40 componentes** contando anidados (`Container`, `TextDisplay`, `Separator`, `Section` + accessory, `ActionRow`
  + hijos…). El peor caso actual tras `aV2` es la portada (~21 nodos), configuración global (~29), apuestas (~22),
  sonidos home (~21), Plex home (~21), sorteo con muchos activos (hasta 6 filas de botones: ya puede superar el
  máximo de 5 filas permitido). La interfaz nueva debe seguir midiendo con `tests/helpers/limitesV2.js`.
- **4.000 caracteres** entre texto y etiquetas de botones/opciones (`contarLimites`/`v2Comun.contarEtiquetas`).
  Riesgo real hoy al pasar por `aV2` (que recorta por líneas con `…`, perdiendo texto):
  - `perfilesDuende.js:buildFicha` (descripción hasta 3000 + notas 1024 + campos),
  - `apodos.js:buildApodosHome` (hasta 3800 + intro),
  - `perfilesDuende.js:buildPerfilesHome` (hasta 3500 + intro),
  - `comunidad.js:buildRevisar` (25 sugerencias con texto y select; texto + etiquetas cerca/por encima de 4000),
  - `niveles/recompensas.js:vistaRecompensas` (sin paginar),
  - `niveles/ventajas.js:vistaVentajas` (`.slice(0, 4096)`, se pasa de 4000),
  - `impuestos.js:buildImpuestosHome` (reglas sin paginar), `impuestosExtras.js:buildSueldos`,
  - `plex/vistas.js:buildPlexHome` (lista de vinculados), `buildPlexTrofeos` (ya corta admin a 1500, pero suma más),
  - `audit.js` (10 filas × JSON de 90 car.; normalmente < 4000, vigilar con detalles largos),
  - `settings/duendeDiccionario.js` (25 entradas recortadas), `sonidosPropuestas.js:buildPropuestas` (lista sin paginar),
  - `sistema.js:buildDiagnostico` (muchos campos; vigilar con nombres largos).
  En fase 1 el adaptador recorta con `…`; para no perder datos en producción conviene un presupuesto por lista y
  paginar (tarea 1.3) antes o a la vez que el rediseño.
- **Adjuntos y ediciones**: al editar hay que pasar un array `attachments` **nuevo** (`[]` si la pantalla nueva no
  lleva imagen) y declarar el archivo con `FileBuilder`/`MediaGallery` (`attachment://…`). `aV2` no traslada
  `embed.setImage` ni `files` a componentes V2: **la pantalla de estadísticas** (`estadisticas.js:buildVista`,
  `embed.setImage("attachment://estadisticas.png")` + `files`) perdería la gráfica si se deja al adaptador; hay que
  pasarla a `MediaGallery`/`conImagen` (tarea 1.2). `sistemaExtras` (CSV), `vozMuestra` (audio),
  `sonidosPropuestas:oir` (fichero) son **respuestas nuevas efímeras** con `flags: Ephemeral`, no ediciones V2:
  pueden seguir siendo mensajes clásicos; el adaptador solo convierte las que llevan `embeds`/`components`, y
  `responderAlOrigen`/`reply` de texto no se toca.
- **Botones y selects**: siguen 5 por fila, 25 opciones por select, `customId` ≤ 100; las secciones con botón
  (`Section` + accessory) no admiten selects como accessory (solo botón), así que los `StringSelect` van en su
  `ActionRow` (como en tienda/inventario). `buildPantallaElegir`/`buildRolesGordos`/`paneladmin_plex_ranking`
  tienen selects que miden bien.
- **Mensajes de una línea y ediciones**: hay flujos que editan P con `content` en vez de un embed
  (`niveles/config.js:accionCfgChannelClear`, `perfilesDuende.js:noExiste`, `perfilesDuende.js` borrar,
  `rolesTemporales.js:buildConfirmarQuitar`, `moderacion.js:buildConfirmarLimpiar`, `elecciones.js:buildConfirmar`,
  `economiaExtra.js:confirmarCancelar`, `settings/sorteos.js:cancelarBorrador`, `comunidad.js` avisos). Con V2
  pasan a un `TextDisplay` dentro de contenedor (el adaptador ya lo hace); hay que comprobar que no se pierdan los
  botones ni el color/estado.

### 2.3 Sitios que leen `interaction.message.embeds` / `.content`

- **Código del bot:** ninguno en `src/adminPanel/` ni en `src/commands/admin/paneladmin.js` (tampoco en el resto de
  `src/` hay lecturas de `interaction.message.embeds` o `.content` del panel). Lo más cercano:
  - `src/discord/respuestas.js:responderAlOrigen` usa `interaction.isFromMessage()` (no embeds) para decidir si
    editar o responder en privado; el proxy de `interaccionV2` funciona con él.
  - `src/discord/respuestas.js:esMensajePrivado` y `protegerPerfilPrivado` miran `message.flags` (no embeds).
  - `src/paneles/perfil/imagenBase.js:adjuntoEnMensaje` lee `interaction.message.attachments` (reutilización de
    adjuntos en `/perfil`); si alguna pantalla del panel empieza a usar `prepararImagen`, al editar el adaptador
    debe conservar los adjuntos viejos que sigan usándose o los quitará.
  - `src/commands/general/sorteos.js` edita el mensaje del sorteo con `interaction.message.edit(buildSorteo(...))`
    (mensaje V1 independiente, no el panel).
  - `src/paneles/sugerencia.js:repintar` y `src/discord/envios/elecciones.js:repintar` editan mensajes públicos
    V1 independientes del panel.
- **Tests:** ~80 ficheros mencionan `adminPanel`/`paneladmin`; 34 llaman a `commands/admin/paneladmin.js` y ~70
  hacen aserciones sobre `.embeds`/`.content` (p. ej. `adminBancoPanel`, `adminAjustesBotones`, `adminFase12`,
  `adminNivelesConfigPanel`, `adminRecompensasPanel`, `adminImpuestosPanel`, `adminSonidos`, `adminTickets`,
  `auditPanelCobertura`, `alertas`, `calendario`, `eleccionesDiscord`, `estadisticas`, `moderacion`,
  `plexTrofeosPaneles`, `sugerencias`). Ya existe `tests/helpers/v2.js` (`texto`, `campos`, `filas`, `botones`,
  `ids`, etc.) y `tests/helpers/limitesV2.js` (`contarLimites`); conviene usarlos al actualizar tests y añadir una
  comprobación común (`FLAG_V2`, `content: null`, `embeds: []`, `attachments: []` en edición, ≤40 y ≤4000) como la
  de `tests/casinoRetosYMioV2.test.js`.

### 2.4 Utilidades comunes que hay que crear o completar

Ya existen y se reutilizan:
- `src/paneles/v2.js`: `aV2`, `esV2`, `interaccionV2`, `conImagen`, `FLAG_V2`.
- `src/paneles/v2Comun.js`: `contenedor`, `texto`, `separador`, `seccion`, `fila`, `boton`, `v2`, `edicionV2`,
  `contarNodos`, `contarEtiquetas`.
- `src/paneles/perfil/pantallaV2.js` (`pantalla`, `pantallaAviso`, `textoCampos`) y
  `src/paneles/perfil/secciones.js` (`indiceSecciones`, `cabeceraSeccion`, `fila`, `filaTexto`, `bloque`).
  Están pensadas para reutilizarse fuera de `/perfil`.
- `src/paneles/tiendaComun.js`: `metaCabeceraTienda`, `metaObjetoTienda`, `filaObjeto`, `conCabeceraSeccion`,
  `recortarCaja` (local; conviene exportarla o llevarla a `v2Comun`).

Conviene crear/ajustar:
1. **Adaptador del panel**: no hace falta un módulo nuevo si se usa `interaccionV2` en `paneladmin.js`; sí
   conviene un pequeño `panelV2.js` (o `adminPanel/v2.js`) con:
   - `editar/interaccionAdmin` que fuerza `FLAG_V2`, quita `Ephemeral` en `update`/`editReply` y manda
     `attachments: []` fresco;
   - `avisoV2(texto)` para sustituciones de `update({ content })`;
   - `metaDibujo`/colores comunes del panel (paleta dorada `0xe3bd68` de la tienda, icono por sección).
2. **Recorte por presupuesto**: `recortarCaja` (hoy en `tiendaComun.js`) y un ayudante para calcular el presupuesto
   por fila (como `presupuestoFilasCatalogo` de `src/paneles/tienda.js`) para las listas largas de admin.
3. **Dibujos del panel** (fase 2): `src/adminPanel/dibujo/` con base en `src/paneles/perfilDibujo` /
   `src/paneles/tiendaDibujo` (`crearLienzoTienda`/`crearLienzoPerfil`, `moneda`, `bolsa`, `rect`, `texto`,
   `renderizarPng` async): cabecera del panel y por sección, iconos (banco, niveles, configuración, catálogo,
   apuestas, Plex, sistema, moderación, sonidos). Para la ficha de un objeto se puede reutilizar ya
   `src/paneles/tiendaDibujo.renderizarObjeto` (y `metaObjetoTienda`).
4. **Helper de tests** `tests/helpers/adminV2.js` (o ampliar `tests/helpers/v2.js` con `comprobarV2(payload,
   { edicion, efimero })`).

### 2.5 Límite de lint (60 líneas/función, 400/fichero)

Ficheros ya muy cerca del tope (no se puede añadir V2 dentro sin partir):
- `src/adminPanel/settings/vistas.js` (397 líneas), `sonidosAjustes.js` (375), `niveles/config.js` (361),
  `sonidos.js` (341), `plex/botones.js` (339), `settings/botones.js` (331), `sistema.js` (323),
  `niveles/recompensas.js` (321), `perfilesDuende.js` (317), `plex/resenas.js` (311), `settings/modales.js` (309),
  `plex/vistas.js` (296), `bank.js` (286), `comunidad.js` (252).
Funciones ya largas: `buildConfigHome`/`buildDuendePanel`, `buildCatalogo`, `buildApuestasHome`,
`buildPlexTrofeos`, `buildResenasAdmin`, `buildDiagnostico`, `buildHome` de varias secciones.
Estrategia: dejar la fachada del manejador como está y crear `*VistasV2.js` (o `vistas.js` por sección) con
funciones cortas por fila/sección, como ya se hizo con `settings/` y `plex/`. Los ficheros nuevos tampoco deben
pasar de 400 líneas; si una sección tiene muchas pantallas, se parte por subsección.

---

## 3. Propuesta de troceado en tareas (pequeñas o medianas)

Orden pensado para que **cada PR a `developer` deje todo el panel funcionando**. Ninguna tarea es grande.
La Fase 1 deja **todas** las pantallas en V2 sin rediseñarlas (el adaptador lo hace de una vez y no hay que
tocar una por una: así se evita el problema de mezclar V1 y V2 en el mismo mensaje). Las fases 2–8 sustituyen
los builders por V2 nativo **al mismo tiempo que aplican el rediseño**, para no reescribir dos veces; si se quiere
un V2 nativo “tal cual” antes del rediseño, cada tarea de rediseño se puede partir en dos (cambio de payload +
cambio visual), pero no es necesario para el objetivo.

### Fase 1 · V2 tal cual (mismo contenido, sin rediseñar)

- **1.1 Adaptador V2 en el enrutador del panel (M)** — `src/commands/admin/paneladmin.js`, `src/paneles/v2.js`
  (quitar `Ephemeral` en edición si hace falta), `tests/helpers/v2.js` y tests que llaman a `paneladmin.*`.
  Criterios: `run` y `manejador` envuelven con `interaccionV2({ caerAPrivado: true, log })`; toda edición/respuesta
  con pantalla sale `FLAG_V2`, sin `content`/`embeds` y con `attachments: []` nueva; los errores y avisos de solo
  texto siguen siendo texto efímero; permisos, auditoría y efectos intactos; los 34 tests que pasan por
  `paneladmin.*` leen el payload con `tests/helpers/v2.js` (over `.embeds`/`.components[].data`). Casos raros:
  mensaje viejo en embed → se convierte a V2 al pulsar; si Discord no deja editarlo, cae a privado; `update`/`editReply`
  llevan solo `FLAG_V2` (sin `Ephemeral`); `showModal` y `deferReply`/`deferUpdate` no se tocan; textos > 4000 se
  recortan (lo arregla 1.3). Depende de: nada.
- **1.2 Estadísticas con gráfica en V2 (S)** — `src/adminPanel/estadisticas.js`, `src/paneles/v2.js`/`v2Comun.js`.
  Criterios: la pantalla `buildVista` sale V2 con galería/`FileBuilder` `estadisticas.png` (y texto), `files`
  adjunto nuevo y `attachments: []` en cada edición; al cambiar de rango/métrica se sustituye la gráfica; si falla
  el dibujo sale el texto sin imagen; se conserva el embudo (`deferUpdate`+`editReply`) y la caché de 5 min.
  Casos raros: editar sin imagen después de una con imagen (limpiar adjuntos), PDF/PNG grande, primera carga vs
  cambio de métrica. Depende de: 1.1.
- **1.3 Listas y textos largos dentro de 4.000 (M)** — `perfilesDuende.js`, `apodos.js`, `duendeDiccionario.js`,
  `niveles/recompensas.js`, `niveles/ventajas.js`, `comunidad.js`, `impuestos.js`, `impuestosExtras.js`,
  `plex/vistas.js`, `sonidosPropuestas.js`, `auditoria`/`audit.js`, `sistema.js` y sus vistas. Criterios: ninguna
  pantalla supera 40 nodos ni 4.000 caracteres contando etiquetas; se fija presupuesto y se recorta con `…` o se
  pagina (con `paginaDeLista`/`filaPaginas`) sin perder el acceso a los datos; tests con listas al máximo (25
  entradas/líneas, descripciones de 3000/4000, 100 reglas, 40 vínculos). Casos raros: select de 25 opciones con
  etiquetas de 100 caracteres (2.500 solo de etiquetas), títulos con `###`, descripciones con saltos, avisos que
  suman texto, `buildVista` con aviso largo. Depende de: 1.1.

### Fase 2 · Base del diseño nuevo

- **2.1 Base visual V2 del panel y dibujos (M)** — nuevo `src/adminPanel/pantallaAdmin.js` (o `v2.js`), nuevo
  `src/adminPanel/dibujo/` (`cabecera.js`, `iconos.js`, `index.js`), reutiliza `pantalla`/`indiceSecciones` de
  `src/paneles/perfil/` y `tiendaDibujo.renderizarObjeto`; tests de límites, fallback sin imagen y no bloqueo
  (render async). Criterios: paleta dorada de la tienda (`0xe3bd68`) y lienzo morado/dorado; cabeceras e iconos de
  las 7 secciones de la portada y de catálogo/banco/niveles/configuración/moderación/sistema; `meta` compatible con
  `prepararImagen` (caché, reutilizar adjunto, `sinImagen`); cada `pantallaAdmin` mide 40/4000. Casos raros:
  fallo de resvg, nombres largos (ajustarTexto), guild sin nombre, edición que sustituye/limpia adjunto. Depende
  de: 1.1.
- **2.2 Portada por secciones con dibujo (M)** — `src/commands/admin/paneladmin.js` (`run` y `paneladmin_home`),
  `src/adminPanel/views.js`. Criterios: portada como `01-panel-portada.png`: cabecera dibujada, 7 filas con resumen
  y `Abrir ▸` (Banco y economía, Niveles y pase, Catálogo y tienda, Apuestas, Plex/Seerr/comunidad, Configuración
  global, Sistema y sonidos) más `🧾 Auditoría` y `🔄 Refrescar`; cada fila lleva a un id existente (se conservan
  todos los `paneladmin_*`); todo lo que había en la portada actual sigue a ≤2 pulsaciones; respaldo sin imagen.
  Casos raros: guild sin datos (contadores a 0), mensaje antiguo, 40/4000, navegación desde cualquier sección
  vuelve a `paneladmin_home`. Depende de: 2.1.

### Fase 3 · Banco y economía

- **3.1 Banco: portada, búsqueda y saldos por filas (M)** — `bank.js` (o `bankVistas.js` + `bank.js`).
  Criterios: pantalla como `05-economia-banco.png` con resumen y una fila por acción con su botón; prompts de
  usuario y confirmaciones en V2 con vuelta; el resumen de usuario (`buscarUsuario`) con color y aviso; se
  mantienen ids, auditoría y operaciones exactas. Casos raros: usuario sin cuenta, destino inválido, cantidad no
  numérica, reset/borrar con `paneladmin_cancel`, historial sin movimientos. Depende de: 2.1.
- **3.2 Historial global y confirmaciones destructivas (S)** — `bank.js`, `niveles/usuarios.js` (confirm reset),
  `moderacion.js` (confirm limpiar), `rolesTemporales.js` (confirm quitar), `elecciones.js`, `economiaExtra.js`.
  Criterios: listas por filas o paginadas con botones ◀ ▶; confirmaciones en contenedor con `Sí`/`Cancelar` y
  botón de vuelta tras el resultado (sin dejar el mensaje muerto); audit `consulta.historial_global` solo al
  abrir. Casos raros: página fuera de rango, mensaje ya no existe, doble pulsación de confirmar (idempotencia
  actual: no tocar reglas). Depende de: 3.1.
- **3.3 Economía: seguro, depósito y más economía (M)** — `settings/economia.js`, `economiaExtra.js`.
  Criterios: pantalla de ajustes con filas (seguro, depósito, lotería, torneo, carreras, bingo), cada una con su
  botón; dibujo de cabecera; confirmación de cancelar torneo con vuelta; mismos ids y repintado del torneo.
  Casos raros: torneo en inscripción vs en curso vs terminado (botón cancelar deshabilitado), torneo sin canal,
  valores fuera de rango. Depende de: 2.1.
- **3.4 Impuestos, patrimonio, tramos, meta y sueldos (M)** — `impuestos.js`, `impuestosExtras.js`.
  Criterios: reglas por filas con estado y tramos; patrimonio y sueldos por filas con botones; modales intactos;
  listas largas paginadas/recortadas; auditoría igual. Casos raros: 0 reglas, regla por defecto, tramos vacíos,
  regla con ID inexistente, sueldo 0 (quitar). Depende de: 2.1.

### Fase 4 · Niveles

- **4.1 Niveles: portada, configuración y usuarios/ignorados (M)** — `views.js:buildXpHome/levelsHomeRows`,
  `niveles/config.js`, `niveles/usuarios.js`, `niveles/ignorados.js`. Criterios: pantalla como `06-niveles-xp.png`
  con filas y botón por sección; config en filas de ajustes con su botón; usuarios e ignorados en filas con acción;
  vista previa de curva con tabla legible; mismas validaciones y auditoría. Casos raros: sin canal de anuncios,
  racha desactivada, sin recompensas/ignorados, canal ya no existe, niveles con títulos repetidos.
  Depende de: 2.1.
- **4.2 Recompensas y ventajas con listas por filas (M)** — `niveles/recompensas.js`, `niveles/ventajas.js`.
  Criterios: cada recompensa en su fila (LVL, rol, emoji/descripción) y acciones en filas inferiores; búsqueda y
  selector de rol paginados; ventajas en filas o bloques con escalones legibles; 40/4000 en el peor caso; no se
  pierde la sesión de búsqueda ni el «quitar todos». Casos raros: 80 recompensas, nombres de rol largos, sesión
  caducada, lista de ventajas > 40, descripción vacía. Depende de: 4.1.

### Fase 5 · Config Global

- **5.1 Config Global: portada por secciones, mantenimiento y eventos (M)** — `settings/vistas.js`,
  `settings/botones.js`, `settings/guardar.js` (sin cambios de guardado). Criterios: pantalla como
  `04-config-ajustes.png` con filas de secciones y botón por fila; mantenimiento con estado claro y confirmación;
  eventos con estado visible; todos los ids existentes. Casos raros: mantenimiento activo (aviso visible), eventos
  activos de madrugada, textos de módulos largos. Depende de: 2.1.
- **5.2 Duende IA: panel, tono, voz y probabilidad (M)** — `settings/vistas.js:buildDuendePanel`,
  `settings/botones.js`, `settings/duendeVoz.js`, `settings/probabilidadCanal.js`. Criterios: panel con secciones
  (modelo/tono/voz/mensajes solos) y botón por cosa; voz con ▶ Escuchar; probabilidad por canal por filas; mismo
  comportamiento de `responderAlOrigen`. Casos raros: OpenCode activo vs Gemini, voz sin ajustes, 20 canales
  ajustados, `0 %` en un canal, fallo de TTS en la muestra. Depende de: 5.1.
- **5.3 Apodos, perfiles y pronunciación (M)** — `apodos.js`, `perfilesDuende.js`, `settings/duendeDiccionario.js`.
  Criterios: apodos y perfiles en filas con acciones por fila/persona; ficha de perfil con secciones legibles y
  aviso de recorte; pronunciación con filas (escrito → pronunciado) y paginación; 40/4000. Casos raros: perfil
  sin descripción/notas, perfil sin vincular, 25+ entradas, nombres muy largos, borrado con confirmación y vuelta.
  Depende de: 5.1.
- **5.4 Cripto, Casino, Tienda, ACL y Logros (M)** — `settings/vistas.js`, `settings/botones.js`.
  Criterios: cada pantalla en filas de ajustes con su botón de editar (patrón de `04-config-ajustes.png`);
  misma información y mismos modales; pausa de cripto con estado claro; ACL con reglas por filas. Casos raros:
  pausa activa, muchas reglas ACL (más de 10), tienda desactivada, RTP con decimales, categorías off largas.
  Depende de: 5.1.
- **5.5 Comunidad, tickets, autoroles y sorteos (M)** — `comunidad.js`, `tickets.js`, `settings/autoroles.js`,
  `settings/sorteos.js`. Criterios: sugerencias revisables por filas con voto y decisión, cada una con botón;
  tickets con estado y botones; autoroles por filas; sorteos activos por filas con cancelar y confirmación;
  repintado de la sugerencia pública y DM intactos. Casos raros: 0 pendientes, 25 pendientes, sugerencia ya
  resuelta, panel de tickets sin publicar, sorteo cuyo canal se borró, 21 sorteos activos (filas máximas: paginar).
  Depende de: 5.1.
- **5.6 Moderación, roles temporales, calendario y elecciones (M)** — `moderacion.js`, `rolesTemporales.js`,
  `calendario.js`, `elecciones.js`. Criterios: personas con strikes en filas con botón Ver; historial de strikes en
  filas con select para retirar; roles temporales y eventos propios en filas; elecciones con estado y ajustes por
  filas; confirmaciones con vuelta; todos los ids y auditan igual. Casos raros: persona sin strikes, 20 activos,
  evento sin fecha válida, elección en mandato (destituir vs cancelar), panel público sin canal. Depende de: 5.1.
- **5.7 Estadísticas del servidor (S)** — `estadisticas.js`. Criterios: pantalla `08-sistema-estadisticas` /
  diseño con gráfica grande, resumen por secciones y selectores de métrica/rango en filas; caché y auditoría de
  apertura iguales. Casos raros: métrica sin datos, 90 días con leyenda larga, PNG grande, fallo de render.
  Depende de: 1.2 y 2.1.

### Fase 6 · Catálogo

- **6.1 Catálogo: lista por filas y ficha dibujada del objeto (M)** — `catalogo.js` y nueva `catalogoVistas.js`,
  reutiliza `tiendaDibujo.renderizarObjeto` y `tiendaComun.metaObjetoTienda`. Criterios: lista como
  `02-catalogo-lista.png` (cabecera dibujada, 4-5 objetos por página con `Abrir ▸`, filtros/acciones en filas y
  paginación); ficha como `03-catalogo-ficha.png` con dibujo del objeto, datos, botones de editar/oferta/quitar/
  eliminar y vuelta; creación/edición/eliminación/venta sin cambios de lógica; aviso a seguidores intacto. Casos
  raros: catálogo vacío, objeto único, objeto con rol/efecto largos, objeto a la venta con stock 0, eliminar
  bloqueado por inventario/venta, fallo de dibujo. Depende de: 2.1.
- **6.2 Ofertas, precios y códigos (S)** — `catalogoExtras.js`. Criterios: códigos por filas con estado y acción;
  oferta/precios con pantallas de ajustes o mención clara; modales intactos; aviso a seguidores. Casos raros:
  código caducado/agotado/desactivado, fechas Madrid vacías, descuento 0, lista larga de códigos. Depende de: 6.1.

### Fase 7 · Apuestas, Plex y Seerr

- **7.1 Apuestas (M)** — `apuestas/vistas.js`, `apuestas/botones.js`, `apuestas.js`. Criterios: pantalla con
  resumen por secciones (pendientes, quinielas, caducados, límites, premios, avisos) y una fila por acción;
  crear quiniela por deporte en filas; resultado de liquidación en V2; prompts y modales intactos. Casos raros:
  sin partidos, 7 deportes, liquidación en curso, error de liquidación, resultado con muchos partidos. Depende de: 2.1.
- **7.2 Plex (M)** — `plex/vistas.js`, `plex/botones.js`, `plex/modales.js`, `plex/selects.js`, `plex/resenas.js`.
  Criterios: home por secciones con botón por cosa; trofeos con contadores y acciones por filas; gordos, ranking,
  anime, idiomas y reseñas en V2 (incluida la lista de reseñas a borrar y confirmación); textos largos paginados.
  Casos raros: sin vínculos, 100 vinculados, Tautulli no responde, sin canales permitidos, trofeo borrado a la vez,
  reseña inexistente/caducada, 25 trofeos. Depende de: 2.1.
- **7.3 Seerr (S)** — `seerr.js`. Criterios: home con ajustes por filas y su botón, prompts y modales en V2;
  conexión y errores claros. Casos raros: Seerr no configurado, límite 0, sin canales, test fallido. Depende de: 2.1.

### Fase 8 · Sistema, sonidos y pase

- **8.1 Sistema: diagnóstico, TTCL, latencias y alertas (M)** — `sistema.js`, `sistemaAlertas.js`.
  Criterios: diagnóstico en secciones (servidor, externos, ajustes) con color por estado y selector de log en fila;
  TTCL/latencias en bloques legibles; alertas por filas con categorías con botón propio y vista previa del
  resumen; no cambia el cambio de nivel de log ni las pruebas. Casos raros: DB error, último error muy largo,
  Gemini/OpenCode caído, resumen vacío, 6 categorías de alerta. Depende de: 2.1.
- **8.2 Copias, tareas y mensajes programados (S)** — `sistemaExtras.js`. Criterios: copias con estado y
  confirmación de sustituir; tareas en filas con paginación y confirmación de lanzar; mensajes programados en
  filas con cancelar; CSV conserva attachment; mismos tiempos (`deferUpdate`+`editReply`). Casos raros: sin
  copias, copia de hoy existe, tarea en curso/fallida, 0 mensajes, 25 tareas, cancelar mensaje ya enviado.
  Depende de: 8.1.
- **8.3 Sonidos y propuestas (M)** — `sonidos.js`, `sonidosAjustes.js`, `sonidosPropuestas.js`.
  Criterios: home con secciones y filas; elegir sonido, opciones de editar (volumen/categoría/roles), eventos,
  ranking y propuestas con botones por fila; probar sigue sin editar el mensaje; @menciones seguras. Casos
  raros: 0 sonidos, 25+ sonidos, sonido borrado mientras se edita, sin canal de voz al probar, propuesta ya
  resuelta, fichero de propuesta borrado. Depende de: 2.1.
- **8.4 Pase de batalla (S)** — `pase.js`. Criterios: home con estado, topes y curva por filas con su botón;
  selector de canal y modales en V2; mismos ids y auditorías. Casos raros: pase desactivado, tope en 0, objetos
  con nivel inexistente, categoría desconocida. Depende de: 2.1.

### Fase 9 · Remate

- **9.1 Limpieza final, docs y pruebas manuales (S)** — quitar helpers V1 muertos si quedan, revisar que `aV2`
  no se usa ya para pantallas del panel (o dejarlo como red de seguridad documentado), actualizar
  `docs/FUNCIONALIDADES.md`, `docs/planificacion/TAREAS.md` (pruebas manuales en Discord) y `CHANGELOG.md` en el
  PR final; `npm run check` completo y una versión al cerrar la épica. Criterios: ninguna pantalla del panel emite
  `content`/`embeds`/`attachments` antiguos; todas ≤40 y ≤4000 con datos reales; documentación al día. Depende de:
  todas las fases anteriores.
- **9.2 (Opcional, épica aparte) Mensajes publicados desde el panel (M)** — `paneles/sorteo.js`,
  `paneles/tickets.js`, `paneles/sugerencia.js`, `paneles/elecciones/panel.js` y sus llamadores
  (`commands/general/sorteos.js`, `commands/general/sugerencia.js`, `commands/general/elecciones.js`,
  `discord/envios/*`, `adminPanel/settings/sorteos.js`, `adminPanel/comunidad.js`, `adminPanel/tickets.js`).
  Criterios: cada mensaje se migra en su módulo con sus botones/cron/comandos a la vez y con `edicionV2`; no es
  necesario para que el panel funcione y mezclarlo aquí agrandaría el alcance. Depende de: nada (propuesta de
  issue separada).

---

## 4. Decisiones abiertas y recomendación

1. **¿Adaptador primero o pantalla a pantalla?** El panel comparte un único mensaje efímero y no se puede volver
   de V2 a embed (#1041); convertir una pantalla aislada rompería las demás.
   **Recomendación:** adaptador común con `interaccionV2` en `paneladmin.js` desde la tarea 1.1; después rediseño
   por áreas. No reescribir dos veces las pantallas.
2. **¿Se mantiene `/paneladmin` privado (efímero)?** Los datos incluyen saldos, historial y auditoría.
   **Recomendación:** sí, todo efímero como hoy; solo cambia el formato de presentación.
3. **¿Se conservan todos los `customId` y el contrato de los manejadores?** Los mensajes del panel no se guardan
   en BD (caducan), pero conservarlos simplifica los tests y evita romper enlaces entre subpantallas.
   **Recomendación:** sí, conservar íntegros todos los `paneladmin_*` y prefijos; las tareas de diseño solo cambian
   qué botón pinta cada vista y dónde se coloca, no sus ids ni las reglas.
4. **¿Qué paleta y estilo de dibujo?** Hay que parecerse a `/perfil` y tienda.
   **Recomendación:** paleta dorada de la tienda (`0xe3bd68`) con lienzo morado/dorado de `perfilDibujo`/
   `tiendaDibujo`, un color de acento y cabecera dibujada por sección; reutilizar la ficha de objeto de la tienda
   para el catálogo. Muestras 01–08 como referencia aprobada.
5. **¿Portada por secciones o mantener las 4 filas de 15 botones?** Las 4 filas actuales ya rozan el máximo de
   filas y mezclan Banco con Niveles/Config.
   **Recomendación:** portada por secciones (7 filas con `Abrir ▸` + Auditoría/Refrescar) como `01-panel-portada.png`;
   dentro de cada sección, una fila por cosa con su botón. Mantener todos los accesos a ≤2 pulsaciones.
6. **¿Dibujos animados (barrido de luz) o fijos?** La tienda usa barrido en portada y ficha; aquí son mensajes
   efímeros de admin y hay que no cargar el bot de producción (#881).
   **Recomendación:** cabeceras/fichas **fijas** con `renderizarPng` async y respaldo sin imagen; si más adelante
   se quiere animación, solo en portada y con límite de tiempo, como opción aparte.
7. **¿Dónde van las listas largas: recortar o paginar?** El límite de V2 es 4.000 caracteres y 40 nodos.
   **Recomendación:** paginar con `paginaDeLista`/`filaPaginas` en catálogo, recompensas, pronunciación, auditoría,
   sugerencias, Plex, tareas y propuestas; en fase 1 recorte explícito con `…` en lugar de perder texto en silencio.
8. **¿Se migran los mensajes publicados desde el panel (sorteo, tickets, elecciones, sugerencia)?**
   Son mensajes V1 independientes, compartidos con comandos y cron; el panel solo los crea/edita en algunos casos.
   **Recomendación:** dejarlos fuera de esta épica (tarea 9.2 como épica aparte). Si se migran después, cada uno
   debe hacerse con sus 3-4 llamadores y con `edicionV2`, no desde `sorteos.js`/`tickets.js` sueltos.
9. **¿Cambiar la navegación de vuelta?** Hoy las confirmaciones y resultados dejan el mensaje sin botones; en el
   rediseño se propone que cada pantalla tenga vuelta a su sección/portada.
   **Recomendación:** añadir el botón de vuelta en las pantallas de resultado/confirmación, manteniendo `cancelar`
   y el comportamiento actual (no toca datos).
10. **¿Qué hacer con los tests que miran `.embeds`?** Hay ~80 ficheros afectados y `tests/helpers/v2.js` ya existe.
    **Recomendación:** no reescribir tests a ciegas: en 1.1 actualizar los que pasan por `paneladmin.*` a
    `helpers/v2.js`; en cada tarea de rediseño, convertir las aserciones de su área a `texto`/`campos`/`botones`/
    `ids` y añadir `contarLimites` (≤40, ≤4000) y la comprobación de edición (`content: null`, `embeds: []`,
    `attachments: []`).

### Fuera de alcance / avisos para quien implemente

- No tocar `isAdmin`, `auditar`, `guardarAuditado`, pagos/cobros ni validaciones de negocio.
- No abrir `data/banco.db` en pruebas ni scripts (`DB_PATH=:memory:`).
- No lanzar `npx jest --coverage` en esta máquina; al final `nice -n 19 ionice -c 3 npm run check -- --maxWorkers=2`.
- Los dibujos nuevos deben renderizarse en async (`renderizarPng`), con respaldo sin imagen si falla.
- Las muestras de esta entrega son propuestas con datos inventados; las definitivas de cada tarea deben salir del
  código real.
