// 🗣️ TTS desde el panel de sonidos (#753, #964): la frase entra en la misma cola de lecturas que /tts y suena mezclada
// con los sonidos, con su máximo de caracteres por nivel y sin contar como uso ni dar XP.
const tts = require("../tts");
const vozAjustes = require("../duende/vozAjustes");
const ventajas = require("../ventajas");

const MAX_FRASE = 200;

/** Los caracteres que puede decir esa persona (#798). */
const maximoDe = (guildId, userId) => ventajas.valor(guildId, userId, "frase", MAX_FRASE);

/** Conserva los avisos de Decir (sin el prefijo de la cola de /tts, que ya lo pone el panel). */
function motivoDe(resultado) {
    if (!resultado || resultado.ok) return resultado;
    const motivo = String(resultado.motivo ?? "");
    if (motivo.includes("generar el audio")) return { ...resultado, motivo: "No pude generar la voz. Vuelve a intentarlo." };
    if (motivo.includes("reproducir el audio")) return { ...resultado, motivo: "No pude reproducirlo. Vuelve a intentarlo." };
    if (motivo.includes("canal de voz para usar TTS"))
        return { ...resultado, motivo: "Entra en un canal de voz, o pide al bot que se quede con /conectar." };
    if (motivo.includes("No tengo permisos")) return { ...resultado, motivo: "Me faltan permisos para entrar a ese canal o hablar en él." };
    return { ...resultado, motivo: motivo.replace(/^❌\s*/, "") };
}

/**
 * Dice la frase en el canal por la cola compartida con /tts (canal, horario de silencio, ⏹️ Parar y autor visible).
 * Se resuelve cuando termina de decirla. `deps` es para los tests.
 * @returns {Promise<{ ok: boolean, motivo?: string }>}
 */
async function decir(guildId, canal, { texto, voz, userId, autor }, deps = {}) {
    const maximo = maximoDe(guildId, userId);
    const frase = String(texto ?? "")
        .trim()
        .slice(0, maximo);
    if (!frase) return { ok: false, motivo: "Escribe algo para decir." };
    const ajustes = vozAjustes.vozGlobal(guildId);
    const vozElegida = { voz: voz || ajustes.voz, velocidad: ajustes.velocidad, tono: ajustes.tono, volumen: ajustes.volumen };
    return new Promise((resolve) => {
        const r = tts.encolar(
            guildId,
            {
                texto: frase,
                voz: vozElegida,
                usuarioId: userId,
                autor: autor || "",
                canal,
                origen: "decir",
                limite: maximo,
                alTerminar: (resultado) => resolve(motivoDe(resultado)),
            },
            deps,
        );
        if (!r.ok) resolve(motivoDe(r));
    });
}

module.exports = { MAX_FRASE, maximoDe, decir };
