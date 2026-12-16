// 🧠 Recuerdos caducados, 🎞️ Plex Wrapped y 📅 Resumen mensual de actividad (el día 1, desde las 10:00 de Madrid).
const { cron } = require("../core/tareasRegistro");
const { runJob } = require("../core/interactionLog");
const recuerdosAuto = require("../discord/envios/recuerdos");
const plexWrapped = require("../discord/envios/plexWrapped");
const resumenMensual = require("../discord/envios/resumenMensual");

function programarMensual(client) {
    recuerdosAuto.conectar(client);
    // 🧠 Cada día a las 04:00: las propuestas de recuerdo del Duende sin decidir en 7 días caducan y pierden sus botones (#390).
    cron.schedule("0 4 * * *", () => runJob("Recuerdos del Duende caducados", () => recuerdosAuto.caducarPendientes(client)), {
        timezone: "Europe/Madrid",
        noOverlap: true,
    });
    // 🎞️ Plex Wrapped: el día 1 de cada mes, desde las 10:00 (Madrid), el resumen del mes anterior (cada hora, y al arrancar).
    cron.schedule("0 * * * *", () => runJob("Plex Wrapped", () => plexWrapped.enviarSiToca(client)), {
        timezone: "Europe/Madrid",
        noOverlap: true,
    });
    runJob("Plex Wrapped (arranque)", () => plexWrapped.enviarSiToca(client));
    // 📅 Resumen mensual de actividad: el día 1 desde las 10:00 (Madrid), igual que el Plex Wrapped (cada hora y al arrancar).
    cron.schedule("0 * * * *", () => runJob("Resumen mensual de actividad", () => resumenMensual.enviarSiToca(client)), {
        timezone: "Europe/Madrid",
        noOverlap: true,
    });
    runJob("Resumen mensual de actividad (arranque)", () => resumenMensual.enviarSiToca(client));
}

module.exports = { programarMensual };
