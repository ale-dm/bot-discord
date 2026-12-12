// Personalidades del Duende y la personalidad asignada a cada canal (tablas duende_personalidades y duende_canales).
const db = require("../../../core/db");
const { VOCES_EDGE } = require("../../../services/edgeTts");

const instruccionDefault = "Eres un bot de discord asistente , no añadas al principio ni tu nombre ni el de que te hable con los ':'...";
const PERSONALIDADES_INICIALES = [
    { id: "default", title: "Inútil y malhumorado", systemInstructions: instruccionDefault },
    {
        id: "inteligente",
        title: "Inteligente y resolutivo",
        systemInstructions: "Eres un asistente eficiente, claro y resolutivo. Responde con precisión y amabilidad.",
    },
];

// ─── Personalidades ──────────────────────────────────────────────────────────

/** Las voces de síntesis que se pueden asignar a una personalidad (#396): las de Edge (services/edgeTts.js). */
const VOCES = VOCES_EDGE.map((v) => v.id);
const COLUMNAS = "id, titulo, instrucciones, voz, voz_velocidad, voz_tono, voz_volumen, actualizado_en";

const aPersonalidad = (r) =>
    r && {
        id: r.id,
        title: r.titulo,
        systemInstructions: r.instrucciones,
        voz: r.voz || null,
        // Porcentajes sobre lo normal; null = el ajuste global del servidor.
        velocidad: r.voz_velocidad ?? null,
        tono: r.voz_tono ?? null,
        volumen: r.voz_volumen ?? null,
    };

function listarPersonalidades() {
    return db.prepare(`SELECT ${COLUMNAS} FROM duende_personalidades ORDER BY rowid`).all().map(aPersonalidad);
}

function obtenerPersonalidad(id) {
    if (!id) return null;
    return aPersonalidad(db.prepare(`SELECT ${COLUMNAS} FROM duende_personalidades WHERE id = ?`).get(id)) || null;
}

/** @returns {boolean} true si ya existía (se ha actualizado) */
function guardarPersonalidad({ id, title, systemInstructions }) {
    const existia = !!obtenerPersonalidad(id);
    db.prepare(
        `INSERT INTO duende_personalidades (id, titulo, instrucciones, actualizado_en) VALUES (?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET titulo = excluded.titulo, instrucciones = excluded.instrucciones, actualizado_en = excluded.actualizado_en`,
    ).run(id, title, systemInstructions, Date.now());
    return existia;
}

/** Asigna una voz a una personalidad (null = la global). Solo vale una de VOCES. @returns {boolean} true si se ha cambiado */
function fijarVoz(id, voz) {
    if (voz !== null && !VOCES.includes(voz)) return false;
    return db.prepare("UPDATE duende_personalidades SET voz = ? WHERE id = ?").run(voz, id).changes > 0;
}

/**
 * Voz, velocidad, tono y volumen de una personalidad de una vez (null en cualquiera = el global). La voz tiene que ser
 * una de VOCES; los números ya vienen validados (systems/duende/vozAjustes.js). @returns {boolean} false si no existe.
 */
function fijarAjustesVoz(id, { voz = null, velocidad = null, tono = null, volumen = null }) {
    if (voz !== null && !VOCES.includes(voz)) return false;
    return (
        db
            .prepare("UPDATE duende_personalidades SET voz = ?, voz_velocidad = ?, voz_tono = ?, voz_volumen = ? WHERE id = ?")
            .run(voz, velocidad, tono, volumen, id).changes > 0
    );
}

/** La voz con la que habla el Duende en un canal: la de su personalidad si tiene, o null (la global). */
function vozDeCanal(channelId) {
    const id = personalidadDeCanal(channelId);
    return (id && obtenerPersonalidad(id)?.voz) || null;
}

/** @returns {boolean} true si existía */
function borrarPersonalidad(id) {
    return db.transaction(() => {
        db.prepare("DELETE FROM duende_canales WHERE personalidad_id = ?").run(id);
        return db.prepare("DELETE FROM duende_personalidades WHERE id = ?").run(id).changes > 0;
    })();
}

function personalidadDeCanal(channelId) {
    return db.prepare("SELECT personalidad_id FROM duende_canales WHERE channel_id = ?").pluck().get(channelId) || null;
}

function asignarPersonalidadCanal(channelId, personalidadId) {
    db.prepare(
        "INSERT INTO duende_canales (channel_id, personalidad_id) VALUES (?, ?) ON CONFLICT(channel_id) DO UPDATE SET personalidad_id = excluded.personalidad_id",
    ).run(channelId, personalidadId);
}

module.exports = {
    VOCES,
    fijarVoz,
    fijarAjustesVoz,
    vozDeCanal,
    instruccionDefault,
    PERSONALIDADES_INICIALES,
    listarPersonalidades,
    obtenerPersonalidad,
    guardarPersonalidad,
    borrarPersonalidad,
    personalidadDeCanal,
    asignarPersonalidadCanal,
};
