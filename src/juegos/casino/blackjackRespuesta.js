// Envía la mesa de blackjack dibujada con el texto y los botones. Si falla el dibujo o la subida de la imagen,
// la partida sigue: el dinero ya se movió y se responde igual con el texto, sin adjunto.
const { createLogger } = require("../../core/logger");
const { responderConImagen } = require("./respuesta");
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

async function responderConMesa(interaction, metodo, { payload, vista }) {
    const png = await dibujar(vista);
    return responderConImagen(interaction, metodo, {
        payload,
        imagen: png,
        nombre: NOMBRE_IMAGEN,
        log,
        etiqueta: "blackjack",
    });
}

module.exports = { NOMBRE_IMAGEN, responderConMesa };
