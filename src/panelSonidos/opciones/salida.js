// 🚪 Mi salida en el panel nuevo (#854): misma pantalla V2 que Mi entrada con el sistema de salida y sus ids.
const salida = require("../../systems/sonidos/salida");
const pantalla = require("./entrada");

const IDS = {
    abrir: "snd_op_salida",
    select: "snd_op_salida_select",
    quitar: "snd_op_salida_quitar",
    paginas: "snd_op_salida_p_",
};

const TEXTOS = {
    titulo: "🚪 **Tu sonido de salida**",
    ayuda: "Suena cuando sales del canal de voz en el que está el bot (o te cambias a otro canal).",
    vacio: "Todavía no hay sonidos para elegir.",
};

function opcionesDe(extra = {}) {
    const deps = extra.deps || extra;
    return {
        ...extra,
        ids: IDS,
        textos: TEXTOS,
        volverId: "snd_op_volver",
        sistema: extra.sistema || deps.salida || salida,
    };
}

/** Pantalla privada V2 de Mi salida, con el elegido, selector paginado, Quitar si hay y Volver. */
function pantallaSalida(guildId, miembro, pagina = 0, opciones = {}) {
    return pantalla.pantallaEntrada(guildId, miembro, pagina, opcionesDe(opciones));
}

/** Atiende botones y selectores de Mi salida. */
function manejar(interaction, deps = {}) {
    return pantalla.manejar(interaction, opcionesDe(deps));
}

module.exports = { IDS, TEXTOS, pantallaSalida, manejar };
