---
name: comunidad
description: Actividades del servidor de El Duende: sorteos, lotería, encuestas, elecciones y presidente, calendario, cumpleaños, sugerencias, bienvenida, invitaciones y sesiones de cine. Cárgala siempre que la tarea toque sorteos, loteria, encuestas, elecciones/, calendario, cumpleanos, sugerencias, bienvenida, invitaciones o cine. Si mueve dinero, carga economia-dinero; si hay cron, tareas-avisos.
---

## Reglas

1. **Un voto o una participación por persona** (encuestas, elecciones, sugerencias: cambiarlo reemplaza el anterior), garantizado en la BD.
2. **Cerrar y repartir una sola vez**: el cierre y el premio van en la misma transacción, también si se pulsa a mano y salta el cron a la vez.
3. **Sorteos**: los requisitos (rol y nivel) se comprueban al entrar y otra vez al cerrar.
4. **Lotería**: boletos solo con efectivo (con dinero negro sería blanquear); 4 números del 1 al 20; domingo 21:00 de Madrid; sin ganador, el bote pasa entero.
5. **Elecciones**: fases inscripción → primarias → programas → generales → mandato. El voto secreto solo suma en el recuento: no lo muestres ni lo registres. Los poderes del presidente se validan en `elecciones/poderes.js` (nunca sobre bots, admins o staff).
6. **Invitaciones**: no toques las reglas anti-abuso (una vez por persona y servidor, antigüedad de la cuenta, sin invitaciones cruzadas ni ráfagas).
7. Los días y las horas son los de Madrid (`core/zonaMadrid.js`).
8. `systems/` sin Discord; los envíos, en `src/discord/envios/`.

## Tests

Carga `estandar-tests`. Prueba el doble voto, el doble cierre y el caso sin participantes.
