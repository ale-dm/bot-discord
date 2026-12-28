// Reglas de la ruleta europea (0-36): las casillas y pagos viven en ruletaNumeros.js; aquí la tirada que cobra y los
// últimos números de la tabla del casino. juegos/casino/ruleta anima la rueda y pinta los mensajes; sin Discord.
const db = require("../../core/db");
const { procesarGanancia, procesarPerdida, applyRtp } = require("../casinoTransactions");
const numeros = require("./ruletaNumeros");

const { calcularPago, infoNum } = numeros;

// Cobra la tirada: paga la ganancia neta con el RTP del servidor, o registra la pérdida (la apuesta ya se
// descontó al empezar). Devuelve si la transacción salió bien y la ganancia neta (negativa si se pierde).
function liquidarTirada(userId, guildId, { apuesta, tipo, valor, numero }) {
    let gananciaNet = calcularPago(tipo, valor, numero, apuesta);
    let exito;
    if (gananciaNet > 0) {
        gananciaNet = applyRtp(guildId, "ruleta", apuesta, apuesta + gananciaNet) - apuesta;
        exito = procesarGanancia(userId, "ruleta", apuesta, apuesta + gananciaNet, `Ruleta: ganaste ${gananciaNet} (${tipo}:${valor})`, {
            n: numero,
            tipo,
            valor,
        });
    } else {
        exito = procesarPerdida(userId, "ruleta", apuesta, `Ruleta: perdiste ${apuesta} (${tipo}:${valor})`, {
            n: numero,
            tipo,
            valor,
        });
    }
    return { exito, gananciaNet };
}

/**
 * Los últimos números que han salido en la ruleta, del más reciente al más antiguo (#458). Salen de la tabla del casino
 * (el número va en el detalle de cada tirada), así que cuentan las tiradas de todo el servidor. Vacío si no ha habido.
 * @returns {{ n: number, color: "rojo" | "negro" | "verde" }[]}
 */
function ultimosNumeros(limite = 10) {
    // json_extract falla en toda la consulta si una fila tiene detalle no JSON; json_valid dentro de CASE evita que se
    // evalúe sobre ella (SQLite no garantiza el orden de evaluación de un AND).
    return db
        .prepare(
            `SELECT CASE WHEN json_valid(detalle) THEN json_extract(detalle, '$.n') END AS n FROM casino
             WHERE juego = 'ruleta' AND CASE WHEN json_valid(detalle) THEN json_extract(detalle, '$.n') END IS NOT NULL
             ORDER BY id DESC LIMIT ?`,
        )
        .all(limite)
        .map((f) => ({ n: Number(f.n), color: infoNum(Number(f.n)).colorNombre }));
}

module.exports = {
    ...numeros,
    liquidarTirada,
    ultimosNumeros,
};
