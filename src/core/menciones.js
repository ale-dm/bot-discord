// Menciones permitidas en las salidas del Duende: solo personas, nunca roles, @everyone ni @here.
const MENCIONES_DUENDE = { parse: ["users"] };

/** Si el payload no trae ya un allowedMentions más estricto, le pone el del Duende (solo personas). */
function conMencionesSeguras(payload) {
    if (typeof payload === "string") return { content: payload, allowedMentions: MENCIONES_DUENDE };
    if (!payload || typeof payload !== "object" || payload.allowedMentions) return payload;
    return { ...payload, allowedMentions: MENCIONES_DUENDE };
}

module.exports = { MENCIONES_DUENDE, conMencionesSeguras };
