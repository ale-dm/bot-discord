// 📌 Pendiente (#999): reúne lo que se puede hacer o cobrar ahora y cuándo vuelve lo demás, sin cobrar ni consumir nada.
const guildSettings = require("./guildSettings");
const trabajo = require("./duende/trabajo");
const encargos = require("./encargos");
const pase = require("./pase/pase");
const { ajustes: ajustesPase } = require("./pase/ajustes");
const xp = require("./xpSystem");

const permitido = (interaccion, comando) => !interaccion || guildSettings.isCommandAllowed(interaccion, comando).ok;

/** Los datos de las cuatro cosas que enseña 📌 Pendiente, ya filtrados por lo activo en el servidor y sus permisos. */
function reunir(guildId, userId, { interaccion = null, ahora = Date.now() } = {}) {
    const datos = { trabajo: null, encargos: null, pase: null, racha: null };
    if (permitido(interaccion, "trabajar")) datos.trabajo = trabajo.estado(guildId, userId, ahora);
    datos.encargos = encargos.deLaSemanaSinEscribir(guildId, userId, ahora);
    if (permitido(interaccion, "pase") && ajustesPase(guildId).activo) {
        const e = pase.estado(guildId, userId, ahora);
        datos.pase = { misiones: e.misiones, pendientes: e.pendientes.length };
    }
    const racha = xp.estadoRacha(guildId, userId, ahora);
    if (racha.habilitada) datos.racha = racha;
    return datos;
}

module.exports = { reunir };
