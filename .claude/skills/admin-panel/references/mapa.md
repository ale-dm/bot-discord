# Mapa del panel de administración

## Secciones y prefijos

| Botón de inicio | Prefijo | Fichero(s) |
|---|---|---|
| Portada (`paneladmin_home` y intermedias `paneladmin_bank_home`, `paneladmin_niveles_pase_home`, `paneladmin_media_home`, `paneladmin_sistema_home`) | `paneladmin_` | `src/adminPanel/portada.js`, `bancoHome.js`, `intermedias.js` (cabeceras en `dibujo/`); `views.js` solo reúne Niveles |
| ✏️ Modificar saldo, 🔄 Resetear, 🗑️ Borrar historial, 📜 Historial global, 🔎 Buscar usuario | `paneladmin_bank_` | `bank.js` |
| 📈 Niveles / XP | `paneladmin_levels_` | `levels.js` (fachada) y `niveles/` (`config`, `configVista`, `ignorados`, `recompensas`, `usuarios`, `ventajas`) |
| ⚙️ Config Global | `paneladmin_cfg_` | `settings.js` (fachada) y `settings/` (`botones`, `modales`, `vistas`, `configVista`, `duendeVista`, `duendeVoz`, `probabilidadCanal`, `criptoVista`, `casinoVista`, `tiendaVista`, `aclVista`, `logrosVista`, `autoroles`, `autorolesVista`, `sorteos`, `sorteosVista`, `guardar`, `duendeDiccionario`, `duendeDiccionarioVista`); de aquí cuelgan `apodos.js` y `apodosVista.js` (`paneladmin_apodos_`), `perfilesDuende.js` y `perfilesVista.js` (`paneladmin_perfiles_`), `impuestos*.js` (`paneladmin_impuestos_`), `clasificacion.js` y `clasificacionVista.js` (`paneladmin_semanal_`), `comunidad.js` y `comunidadVista.js` (`paneladmin_com_`; dentro, `tickets.js` y `ticketsVista.js`, `paneladmin_tic_`), `rolesTemporales.js` y `rolesTemporalesVista.js` (`paneladmin_rtemp_`), `estadisticas.js` y `estadisticasVista.js` (`paneladmin_stats_`), `moderacion.js` y `moderacionVista.js` (`paneladmin_mod_`), `calendario.js` y `calendarioVista.js` (`paneladmin_cal_`), `elecciones.js` y `eleccionesVista.js` (`paneladmin_elec_`) y `economiaExtra.js` (`paneladmin_ecox_`) |
| 🧾 Auditoría | `paneladmin_audit_` | `audit.js` (últimas 100 acciones, de 10 en 10, filtro por familia en el `customId`) |
| 🎬 Plex | `paneladmin_plex_` | `plex.js` y `plex/` (`vistas.js` fachada; `vistaHome.js` portada, vínculos y canales; `vistaTrofeos.js`, `resenasVista.js`; `botones.js`, `anime.js`, `enrutadorBotones.js`, `modales.js`, `selects.js`, `resenas.js`) |
| 🍿 Seerr | `paneladmin_seerr_` | `seerr.js` y `seerrVistas.js` (portada, canales, prompt y resultados) |
| ⚽ Apuestas | `paneladmin_apu_` | `apuestas.js` y `apuestas/` (`vistas.js`, `botones.js`: liquidar, crear quiniela, canal de resultados, límites, premios y avisos) |
| 🛒 Catálogo | `paneladmin_cat_` | `catalogo.js`, `catalogoVistas.js`, `catalogoExtras.js`, `catalogoExtrasVistas.js` |
| 🩺 Sistema | `paneladmin_sis_` | `sistema.js`, `sistemaVistas.js`, `sistemaExtras.js`, `sistemaExtrasVistas.js`, `sistemaAlertas.js` (diagnóstico por secciones, 💎 TTCL, ⏱️ latencias, nivel de log, 🔔 alertas a admins y vista previa del resumen, 💾 copias, 🕒 tareas y ✉️ mensajes programados por filas, 🔊 Probar voz, probar IA) |
| 🔊 Sonidos | `paneladmin_sonidos_` | `sonidos.js`, `sonidosVistas.js`, `sonidosComunVista.js`, `sonidosAjustes.js`, `sonidosPropuestas.js`, `sonidosPropuestasVista.js` (portada, elegir, editar, eventos, ranking, ajustes y propuestas por filas) |
| 🛡️ Pase | `paneladmin_pase_` | `pase.js`, `paseVistas.js` (portada por filas, prompt de categoría de topes y resultados o errores en V2) |

Comunes: `paneladmin_home` (volver al inicio), `paneladmin_cancel`. `portada.js`, `bancoHome.js` e `intermedias.js` montan la portada y sus pantallas intermedias con `pantallaAdmin`; `common.js` tiene los formularios y la lectura de selectores (`canalElegido`, `rolesElegidos`, `usuarioElegido`, `opcionElegida`…).

## Enrutado (`src/commands/admin/paneladmin.js`)

- `componentHandlers`: botones y modales con prefijo `paneladmin_`; los selects (string, usuario, rol, canal) con su lista de prefijos concretos.
- `handleButton`, `handleModal`, `handleUserSelect`, `handleRoleSelect`, `handleChannelSelect`, `handleStringSelect`: cada uno es `manejador(nombre, mensajeError, [secciones…], antes)`. Comprueba `isAdmin`, prueba `antes` (`handleInicioButton` atiende la portada y las intermedias), prueba las secciones en orden y captura el error.

## Auditoría (`src/systems/adminAudit.js`)

`logAdminAction({ guildId, actorId, action, details })`. Familias del filtro: las de `FAMILIAS` en `src/adminPanel/audit.js`; mira ahí la lista actual antes de añadir una. Hasta las consultas sensibles se auditan (`consulta.historial_global`).

## Añadir algo al panel

1. Elegir dónde va (casi siempre dentro de una sección existente) y su prefijo.
2. Vista (embed + filas) en la sección; botón de volver.
3. Manejador que devuelve `true`/`false`; añadirlo a las listas de `paneladmin.js` que toque y, si es un select con prefijo nuevo, a `componentHandlers`.
4. Ajuste en `definicion.js` si hace falta; guardar con `guardarAuditado` o auditar a mano.
5. Tests con admin y sin admin; documentación (`FUNCIONALIDADES.md`, `TAREAS.md`).
