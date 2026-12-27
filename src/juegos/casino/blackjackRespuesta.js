// Envía la mesa de blackjack dibujada con el texto y los botones. Si falla el dibujo o la subida de la imagen,
// la partida sigue: el dinero ya se movió y se responde igual con el texto, sin adjunto.
const { createLogger } = require("../../core/logger");
const { conImagen } = require("../../paneles/v2");
const dibujoMesa = require("./blackjackDibujo");

const log = createLogger("Blackjack");
const NOMBRE_IMAGEN = "mesa.png";

async function dibujar(vista) {
    if (!vista) return null;
    try {
        return await dibujoMesa.renderizarMesa(vista);
    } catch (e) {
        log.warn(`No se pudo dibujar la mesa de blackjack: ${e.message}`);
        return null;
    }
}

async function enviar(interaction, metodo, payload) {
    // Al editar sin imagen hay que vaciar los adjuntos para que no quede pegada la mesa anterior.
    const cuerpo = metodo === "update" ? { ...payload, attachments: [] } : payload;
    try {
        return await interaction[metodo](cuerpo);
    } catch (e) {
        log.warn(`No se pudo responder al jugador de blackjack: ${e.message}`);
        return null;
    }
}

async function responderConMesa(interaction, metodo, { payload, vista }) {
    const png = await dibujar(vista);
    if (png) {
        try {
            return await interaction[metodo](conImagen(payload, png, { nombre: NOMBRE_IMAGEN }));
        } catch (e) {
            log.warn(`No se pudo enviar la mesa dibujada de blackjack: ${e.message}`);
        }
    }
    return enviar(interaction, metodo, payload);
}

module.exports = { NOMBRE_IMAGEN, responderConMesa };
