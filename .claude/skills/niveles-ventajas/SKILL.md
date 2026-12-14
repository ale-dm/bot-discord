---
name: niveles-ventajas
description: XP, niveles, roles por nivel, ventajas por nivel (src/systems/ventajas.js), logros, pase de batalla, clasificación semanal y rankings de /perfil de El Duende. Cárgala siempre que la tarea toque src/systems/xp/, xpSystem.js, ventajas.js, pase/, logros/ o achievementsSystem.js, añada o cambie una ventaja o un límite que dependa del nivel, o revise un cambio ahí. Si además mueve dinero, carga economia-dinero.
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
- Los logros se avisan con `achievements.applyEvent(guildId, userId, evento, cantidad)`.
- El pase de batalla, con `pase.registrarSeguro(guildId, userId, categoria, cantidad)` y una categoría de `CATEGORIAS`, con su tope diario. No concede roles de Discord.

## Tests

Carga `estandar-tests`. Prueba por debajo, en y por encima del nivel, con escalones cambiados en el servidor y sin ficha de XP (nivel 0). Referencias: `tests/ventajas.test.js`, `ventajasFunciones`, `ventajasEconomia`, `xpActividad`, `xpRolesCobertura`.

## Al terminar

`docs/FUNCIONALIDADES.md` (la lista de ventajas) y prueba manual en `docs/planificacion/TAREAS.md`.
