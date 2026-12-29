// Piezas que comparten los demás ficheros de retos: el error de respuesta, el cobro que se queda sin efectivo, cómo
// se describe un reto, si alguien participa y el azar (inyectable en los tests con setRng).
const { JUEGOS, PPT, DUENDE, SIN_EFECTIVO } = require("./constantes");
const { recortar } = require("../../core/formato");
const { partidoDe } = require("./persistencia");
const { motivoBloqueo } = require("../casinoBloqueo");

let fuente = Math.random;
const azar = () => fuente();
const fijarAzar = (fn) => {
    fuente = fn || Math.random;
};

class SinEfectivo extends Error {}
class SinBloqueo extends Error {}

const error = (mensaje) => ({ ok: false, mensaje });

/** Respuesta de error de un `SinBloqueo` o `SinEfectivo`; null si el error es otro. `sinEfectivo` puede personalizarse. */
function errorDeCobro(e, { sinEfectivo = SIN_EFECTIVO } = {}) {
    if (e instanceof SinBloqueo) return error(`❌ ${e.message}`);
    if (e instanceof SinEfectivo) return error(typeof sinEfectivo === "function" ? sinEfectivo(e) : sinEfectivo);
    return null;
}

/** "Betis vs Sevilla", "duelo de Dados" o 'porra "¿llegará Jorge tarde?"': para el historial y los DMs. */
function descripcion(reto) {
    const contraDuende = reto.creador === DUENDE || reto.rival === DUENDE ? " contra el Duende" : "";
    if (reto.tipo === "partido") {
        const p = partidoDe(reto.match_id);
        return `${p ? `${p.home_team} vs ${p.away_team}` : "un partido"}${contraDuende}`;
    }
    if (reto.tipo === "duelo") return `duelo de ${JUEGOS[reto.juego]?.nombre || reto.juego}${contraDuende}`;
    return `porra "${recortar(reto.pregunta || "", 60)}"`;
}

const esParticipante = (reto, userId) => reto.participantes.some((p) => p.userId === String(userId));

/** Una jugada de piedra-papel-tijera al azar (la del Duende). */
const jugadaAlAzar = () => Object.keys(PPT)[Math.min(2, Math.floor(azar() * 3))];

module.exports = {
    SinEfectivo,
    SinBloqueo,
    motivoBloqueo,
    error,
    errorDeCobro,
    descripcion,
    esParticipante,
    jugadaAlAzar,
    azar,
    fijarAzar,
};
