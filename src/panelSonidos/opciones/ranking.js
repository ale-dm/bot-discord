// 🏆 Más usados en V2 (#860): el ranking del servidor y el top personal, con vuelta al menú.
const { ButtonStyle } = require("discord.js");
const ajustes = require("../../systems/sonidos/ajustes");
const { COLOR_AZUL } = require("../constantes");
const { boton, fila, recortar, texto } = require("../v2");
const { pantallaPrivada } = require("./comun");

const MAX_RANKING = 3800;

/** Pantalla privada del ranking, recortada para no pasar de 4.000 caracteres con el título. */
function pantallaRanking(guildId, userId, deps = {}, presentes = null) {
    const aj = deps.ajustes || ajustes;
    const cuerpo = recortar(aj.textoRankingCompleto(guildId, userId, presentes), MAX_RANKING);
    return pantallaPrivada(
        COLOR_AZUL,
        texto("🏆 **Más usados**"),
        texto(cuerpo),
        fila(boton("snd_op_volver", "↩️ Volver", ButtonStyle.Primary)),
    );
}

module.exports = { MAX_RANKING, pantallaRanking };
