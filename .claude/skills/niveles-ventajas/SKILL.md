---
name: niveles-ventajas
description: XP, niveles, roles por nivel, ventajas por nivel (src/systems/ventajas.js), logros, pase de batalla, clasificación semanal y rankings de /perfil de El Duende. Cárgala siempre que la tarea toque src/systems/xp/, xpSystem.js, ventajas.js, pase/, logros/, achievementsSystem.js o src/paneles/perfil/, añada o cambie una ventaja o un límite que dependa del nivel, o revise un cambio ahí. Si además mueve dinero, carga economia-dinero.
---

## Ventajas por nivel

1. **Una sola tabla**: `VENTAJAS` en `src/systems/ventajas.js`, con escalones `[nivel, valor]` (enteros positivos, niveles en orden). No escribas un nivel a mano en otro sitio: pregunta con `ventajas.valor(guildId, userId, clave, base)`, `ventajas.tiene` o `ventajas.nivelMinimo`.
2. **Nunca quitan**: si el valor de siempre es mayor, se queda el de siempre.
3. **Cambiables por servidor** desde `/paneladmin` → Niveles → 🎁 Ventajas (ajuste `ventajas.escalones`). Los textos que ve el usuario salen de los escalones del servidor, no de los de por defecto.
4. **«0 = sin límite»**: si el ajuste base usa 0 para quitar el tope, no le sumes la ventaja (la limitaría).
5. **Si una ventaja amplía algo que se guarda** (notas, favoritos, propuestas), busca **todos** los caminos que escriben o recortan ese dato, incluido el panel admin: el que use el tope antiguo borra lo de más.
6. Los escalones por defecto acompañan a la escalera de roles del servidor (niveles 2 a 50): si cambias unos, avisa de que hay que revisar los roles.

## XP, logros y pase

- La XP se usa a través de la fachada `src/systems/xpSystem.js`. Sale de `xp/actividad.js`; los totales por día (hora de Madrid), de `xp/diaria.js`.
- **`xp_diaria`** guarda la XP final diaria y los mensajes del día; se conserva **dos meses** (`DIAS_CONSERVADOS = 62` en `xp/diaria.js`) para que el resumen mensual pueda leer el mes anterior completo. `limpiar` borra lo anterior y se llama desde `rachas.limpiarDiaria`.
- **Mensajes contados antes del cooldown**: en `handleMessageXp`, `diaria.sumarMensaje` apunta cada mensaje de una persona (no de bots) en un canal no ignorado **antes** de mirar el cooldown y aunque su rol no dé XP; el cooldown solo frena la XP, los logros y el pase. Los canales ignorados o con multiplicador 0 y los bots no cuentan.
- **`xp_voz_diaria`** (migración 110) guarda los segundos en voz por persona y día de Madrid; se rellena en `flushVoiceSeconds` (`xp/actividad.js`) a la vez que `xp_users.voz_segundos`, y solo cuenta desde que se aplica la migración. La lee `xp/vozDiaria.js` para las horas del mes en `/perfil`, el ranking 🎙️ Voz «Este mes» y el resumen mensual; `xp_users.voz_segundos` sigue siendo el total de siempre.
- **Bases de los porcentajes de logros** (`src/systems/logros/porcentajes.js`): los de categoría distinta de `plex` usan como base los **miembros con actividad** del servidor (unión de `xp_users` y quien tenga algún logro completado). Los de `plex` usan `plexTrofeos.rarezas`, cuya base son los **vinculados a Plex**. En ambos casos hay mínimo del 1 % si alguien lo tiene; sin datos, «nadie lo tiene todavía».
- Los logros se avisan con `achievements.applyEvent(guildId, userId, evento, cantidad)`.
- El pase de batalla, con `pase.registrarSeguro(guildId, userId, categoria, cantidad)` y una categoría de `CATEGORIAS`, con su tope diario. No concede roles de Discord.

## Pantallas de `/perfil`

Están en `src/paneles/perfil/`: `embeds.js` (ficha, «A tu ritmo», ventajas y top), `logros.js` (filtros, búsqueda, navegación,
rareza y reclamar), `rankings.js` y `rankingsSemana.js` (puestos propios, 🎙️ Voz del mes y de siempre), `ficha.js`,
`color.js` y `basicos.js`. Los comandos solo reparten; los cálculos viven en `systems/`. Al tocar una cifra o un texto de
`/perfil`, revisa también su prueba manual en `docs/planificacion/TAREAS.md`.

## Tests

Carga `estandar-tests`. Prueba por debajo, en y por encima del nivel, con escalones cambiados en el servidor y sin ficha de XP (nivel 0). Referencias: `tests/ventajas.test.js`, `ventajasFunciones`, `ventajasEconomia`, `xpActividad`, `xpRolesCobertura`.

## Al terminar

`docs/FUNCIONALIDADES.md` (la lista de ventajas) y prueba manual en `docs/planificacion/TAREAS.md`.
