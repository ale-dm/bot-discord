// 🔊 Cómo suena el Duende: voz de Edge, velocidad, tono y volumen. Hay un ajuste global por servidor (/paneladmin →
// Config Global → 🤖 Duende) y cada personalidad puede cambiar cualquiera de los cuatro (/duende → 🎭 Personalidad);
// lo que la personalidad deja en null se hereda del global. Velocidad, tono y volumen son porcentajes sobre lo normal.
const guildSettings = require("../guildSettings");
const perfiles = require("./perfiles");
const { VOCES_EDGE, nombreVoz } = require("../../services/edgeTts");

const VOZ_POR_DEFECTO = "es-ES-AlvaroNeural";
const VELOCIDADES = [-50, -30, -20, -10, 0, 10, 20, 30, 50, 75, 100];
const TONOS = [-30, -20, -10, -5, 0, 5, 10, 20, 30];
const VOLUMENES = [-50, -30, -20, -10, 0, 10, 20, 30, 50];
const RANGOS = { velocidad: VELOCIDADES, tono: TONOS, volumen: VOLUMENES };
const CAMPOS = ["velocidad", "tono", "volumen"];

/** Un número válido para `campo` (uno de su lista) o null. */
function numeroValido(campo, valor) {
    if (valor === null || valor === undefined || valor === "") return null;
    const n = Number(valor);
    return RANGOS[campo].includes(n) ? n : null;
}

const vozValida = (voz) => (VOCES_EDGE.some((v) => v.id === voz) ? voz : null);

/** El ajuste global del servidor (si no hay, DUENDE_TTS_VOICE y todo normal). */
function vozGlobal(guildId) {
    const d = (guildId && guildSettings.getSettings(guildId).duende) || {};
    return {
        voz: vozValida(d.voz) || process.env.DUENDE_TTS_VOICE || VOZ_POR_DEFECTO,
        velocidad: numeroValido("velocidad", d.voz_velocidad) ?? 0,
        tono: numeroValido("tono", d.voz_tono) ?? 0,
        volumen: numeroValido("volumen", d.voz_volumen) ?? 0,
    };
}

/** Lo que una personalidad cambia sobre el global (null = hereda). */
function ajustesDePersonalidad(p) {
    return { voz: p?.voz || null, velocidad: p?.velocidad ?? null, tono: p?.tono ?? null, volumen: p?.volumen ?? null };
}

/** Global + lo que cambie la personalidad (o el id de personalidad) dada. */
function combinar(guildId, personalidad) {
    const base = vozGlobal(guildId);
    const p = ajustesDePersonalidad(typeof personalidad === "string" ? perfiles.obtenerPersonalidad(personalidad) : personalidad);
    return {
        voz: p.voz || base.voz,
        velocidad: p.velocidad ?? base.velocidad,
        tono: p.tono ?? base.tono,
        volumen: p.volumen ?? base.volumen,
    };
}

/** Cómo habla el Duende en un canal: el global, con lo que cambie la personalidad del canal o la elegida para una conversación. */
function vozPara(guildId, channelId, personalidadId = null) {
    const propia = personalidadId && perfiles.obtenerPersonalidad(personalidadId) ? personalidadId : null;
    const id = propia || (channelId && perfiles.personalidadDeCanal(channelId));
    return combinar(guildId, id || null);
}

const signo = (n) => `${n > 0 ? "+" : ""}${n}%`;

/** «Álvaro · velocidad +20% · tono -5%» (lo que está a 0 no se nombra). */
function describir(a) {
    const partes = [nombreVoz(a.voz)];
    for (const c of CAMPOS) if (a[c]) partes.push(`${c} ${signo(a[c])}`);
    return partes.join(" · ");
}

/** Opciones para un desplegable de formulario ({ label, value }): las voces o los porcentajes de `campo`. `heredar` añade «Como el global». */
function opciones(campo, heredar = false) {
    const base = heredar ? [{ label: "Como el global", value: "global" }] : [];
    if (campo === "voz") return base.concat(VOCES_EDGE.map((v) => ({ label: `${v.nombre} (${v.detalle})`, value: v.id })));
    return base.concat(RANGOS[campo].map((n) => ({ label: n === 0 ? "Normal" : signo(n), value: String(n) })));
}

/** Lo que queda marcado en el desplegable para el valor guardado (null = «Como el global»). */
const valorOpcion = (actual) => (actual === null || actual === undefined ? "global" : String(actual));

/** Los cuatro desplegables de un formulario de voz con lo que hay guardado marcado (para modalConCampos). */
function camposFormulario(actual, heredar = false) {
    const etiquetas = { voz: "Voz", velocidad: "Velocidad", tono: "Tono (más agudo o más grave)", volumen: "Volumen" };
    return ["voz", ...CAMPOS].map((c) => ({
        id: c,
        label: etiquetas[c],
        tipo: "opciones",
        opciones: opciones(c, heredar),
        valor: valorOpcion(actual[c]),
    }));
}

/** Lee lo elegido en un formulario de voz: { voz, velocidad, tono, volumen } con null donde se eligió «Como el global». */
function leerElegido(valores) {
    const out = { voz: valores.voz === "global" ? null : vozValida(valores.voz) };
    for (const c of CAMPOS) out[c] = valores[c] === "global" ? null : numeroValido(c, valores[c]);
    return out;
}

module.exports = {
    VOZ_POR_DEFECTO,
    VELOCIDADES,
    TONOS,
    VOLUMENES,
    vozGlobal,
    combinar,
    vozPara,
    describir,
    opciones,
    camposFormulario,
    leerElegido,
    numeroValido,
};
