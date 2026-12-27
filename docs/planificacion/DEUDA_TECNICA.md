# Deuda técnica

Cosas del código o de los datos que **funcionan pero están mal resueltas**, o que pueden dar problemas
más adelante. No son funcionalidad nueva (eso está en [FEATURES.md](FEATURES.md)), ni fallos concretos
(eso está en [ERRORES.md](ERRORES.md)), ni tareas manuales (eso está en [TAREAS.md](TAREAS.md)).

Cuando se resuelva una, borrarla de aquí y apuntarla en [CHANGELOG.md](../CHANGELOG.md). Los IDs no se
reutilizan: los que faltan (DT-02, DT-04, DT-05, DT-06, DT-09...) ya están resueltos o descartados.

**Prioridad:** 🔴 alta (riesgo real de perder datos o de comportamiento incorrecto) · 🟠 media (molesta o
complica el mantenimiento) · 🟢 baja (limpieza). **Esfuerzo:** S (una tarde) · M (un par de días) · L (más).

| ID | Qué | Área | Prioridad | Esfuerzo |
|---|---|---|---|---|
| DT-29 | **Limpieza del panel clásico de sonidos**: eliminar la tabla `sonido_paneles` con una **migración nueva** (la `105_sonido_paneles` no se borra: ya está aplicada) y retirar `src/app/panelesSonidosAntiguos.js` con su llamada al arrancar en `src/index.js`. `src/panelSonidos/` ya usa su propia tabla `panel_sonidos`; hacerlo cuando el despliegue actual haya retirado los paneles antiguos en producción. | Sonidos | 🟢 baja | S |
| DT-30 | **Quitar `eslint` y `prettier` de `devDependencies`**: desde #1027 el lint y el formato los hace Bun (`bun lint` / `bun fmt`), que leen `eslint.config.js` y `.prettierrc.json`. Se dejan instalados un par de semanas por si hay que volver atrás; quitarlos a partir del 2027-01-10. `@eslint/js` y `globals` se quedan porque los carga `eslint.config.js`. | Herramientas | 🟢 baja | S |

El resto de lo pendiente está en las issues de GitHub.

Además: [decisiones tomadas](#decisiones-tomadas) que no son deuda pero conviene recordar.

---

## Decisiones tomadas

- **DT-15 descartado** (ruleta y ppt en `juegos/casino`): no están muertos. Se cargan desde el mapa de
  `commands/juegos/juegos.js`, que la búsqueda por `require` no vio. Ver [#165](https://github.com/ale-dm/bot-discord/issues/165).
- **Economía global.** Banco, inventario, cripto e historial no distinguen servidor (el XP y los logros sí).
  Se deja así mientras el bot esté en un único servidor; cambiarlo implica migrar todos los datos
  económicos.
- **Resultados de fútbol y configuración de servidores de prueba** (antes DT-10 y DT-11): descartados de
  esta lista; se gestionan a mano.
- **Copias de seguridad en el mismo disco y límite diario del Duende global y en memoria** (antes DT-01 y
  DT-03): descartados el 2026-09-25, no hacen falta.
