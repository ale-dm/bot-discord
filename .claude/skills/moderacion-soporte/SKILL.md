---
name: moderacion-soporte
description: Moderación y soporte de El Duende: avisos y strikes (/avisar), tickets, roles temporales, autoroles, modo mantenimiento y las acciones que tocan a miembros. Cárgala siempre que la tarea toque moderacion, tickets*, rolesTemporales, autoroles o mantenimiento, o dé o quite roles, silencie o expulse.
---

## Reglas

1. **El bot no sanciona solo**: al cruzar un umbral de strikes sugiere una medida y decide una persona.
2. El histórico de avisos no se borra: se retiran o caducan (`moderacion.caducidad_dias`).
3. **Permisos y jerarquía** se comprueban en quien ve el servidor (comando o envío), no te fíes del botón. No des un rol por encima del rol del bot ni con permisos de administración.
4. **Tickets**: hilo privado, uno abierto por persona y una hora de espera tras cerrarlo; la transcripción va al canal de logs.
5. **Roles temporales**: la asignación vive en la BD hasta que vence o se quita; si el rol ya no existe, se cancela.
6. **Mantenimiento**: solo atiende a admins, también en botones y formularios ya publicados. Una vía de entrada nueva tiene que respetarlo.
7. Toda acción de staff se audita.
8. `systems/` sin Discord; los envíos, en `src/discord/envios/`.

## Tests

Carga `estandar-tests`. Con y sin permiso, rol borrado y repetición de la acción.
