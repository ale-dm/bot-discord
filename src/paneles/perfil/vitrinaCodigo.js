// Código compacto de la selección sin guardar de ⭐ Vitrina (#1077): un hash corto por logro que viaja en el
// customId y sobrevive a reinicios sin migración. El vacío se marca con "-" para distinguirlo de «sin pendiente».
const crypto = require("crypto");
const achievements = require("../../systems/achievementsSystem");

const MAX = 3;
const MARCA_VACIA = "-";
const LARGO_HASH = 7;

function codigoId(id) {
    return crypto.createHash("sha1").update(String(id)).digest("hex").slice(0, LARGO_HASH);
}

function catalogoCompleto(guildId) {
    let dinamico = [];
    try {
        dinamico = require("../../systems/plexTrofeos").catalogo(guildId) || [];
    } catch {
        dinamico = [];
    }
    return [...achievements.CATALOG, ...dinamico];
}

/** Lista de ids elegidos → texto compacto (hasta 3 hashes unidos por puntos, o "-" si está vacía). */
function codificarPendiente(ids) {
    const unicos = [];
    for (const id of Array.isArray(ids) ? ids : []) {
        const valor = String(id || "");
        if (valor && !unicos.includes(valor)) unicos.push(valor);
    }
    if (!unicos.length) return MARCA_VACIA;
    return unicos.slice(0, MAX).map(codigoId).join(".");
}

/** Texto compacto → { ids, invalidos, hay }; `hay` es falso cuando no hay código de pendiente. */
function decodificarPendiente(guildId, codigo) {
    if (codigo === undefined || codigo === null || codigo === "") return { ids: [], invalidos: 0, hay: false };
    if (codigo === MARCA_VACIA) return { ids: [], invalidos: 0, hay: true };
    const partes = String(codigo).split(".").filter(Boolean);
    if (!partes.length) return { ids: [], invalidos: 0, hay: false };
    const porCodigo = new Map();
    for (const logro of catalogoCompleto(guildId)) {
        const hash = codigoId(logro.id);
        if (!porCodigo.has(hash)) porCodigo.set(hash, logro.id);
    }
    const ids = [];
    let invalidos = 0;
    for (const parte of partes) {
        const id = porCodigo.get(parte);
        if (!id) invalidos++;
        else if (!ids.includes(id)) ids.push(id);
    }
    return { ids, invalidos, hay: true };
}

module.exports = { MAX, MARCA_VACIA, LARGO_HASH, codigoId, catalogoCompleto, codificarPendiente, decodificarPendiente };
