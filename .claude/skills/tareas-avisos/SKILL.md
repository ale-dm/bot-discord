---
name: tareas-avisos
description: Tareas programadas (cron), DM y alertas de El Duende. Cárgala siempre que la tarea toque src/app/tareas*.js, src/core/tareasRegistro.js, src/discord/envios/, avisosDm, avisosCooldown, mensajesProgramados, recordarPersonal, alertas, resumenAdmin o backups, o añada algo que ocurre solo a una hora o que manda un DM. Carga también la skill del dominio.
---

## Tareas programadas

1. Se programan en `src/app/` (`tareas.js`; lo que mira cada pocos minutos si algo venció, en `tareasPorMinuto.js`). Cada una va en `runJob("Nombre", fn)` y sin solaparse (`noOverlap`); las que dependen de la hora, con `timezone: "Europe/Madrid"`.
2. `runJob` registra el error y devuelve `undefined`: no esperes que una excepción llegue más arriba.
3. **Un reinicio no puede perder ni repetir**: lo pendiente vive en la BD, lo vencido con el bot apagado se resuelve al arrancar y marcar como hecho va con el pago o el envío.
4. El orden de registro decide qué se publica primero en las tareas «(arranque)»: no lo reordenes sin motivo.
5. El modo mantenimiento no para las tareas.

## Avisos

6. Un DM a una persona pasa por `avisosDm.enviarAviso(client, userId, tipo, payload)`, que respeta `/avisos`. Solo las alertas de administración van con `sendDm`. Un tipo nuevo se declara en `TIPOS`.
7. Los DM cerrados no rompen nada: se anota en el log y se sigue.
8. Las alertas a admins salen de `systems/alertas.js` (con `clave`, cooldown y tope por hora). Dentro de ese camino no registres nada como error: generaría otra alerta.
9. `systems/` decide y no usa Discord; quien envía está en `src/discord/envios/`.

## Tests

Carga `estandar-tests`. Reloj controlado; comprueba que ejecutarla dos veces no repite el efecto y que con los avisos apagados no llega el DM.
