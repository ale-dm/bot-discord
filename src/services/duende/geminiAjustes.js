// Ajustes de Gemini compartidos por el chat del Duende y las tareas de fondo. Sin dependencias, para que
// services/llm/fondo pueda usarlos sin cargar services/duende/gemini (que arrastra las herramientas y haría un ciclo).

const INSTRUCCION_BREVE = "Responde siempre de forma breve y concisa, máximo 1-2 frases. No te extiendas.";

const SAFETY_SETTINGS = [
    { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
    { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
    { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
    { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" },
];

/**
 * thinkingConfig según el modelo: los 2.x usan thinkingBudget (0 = sin pensar) y los 3.x/4.x thinkingLevel. Con
 * thinkingBudget 0, a un 3.x se le pide el nivel más bajo que admite (MINIMAL en los flash-lite y los flash hasta el
 * 3.6; LOW en el resto, que no aceptan MINIMAL).
 */
function configPensamiento(modelo, thinkingBudget) {
    if (thinkingBudget == null) return {};
    if (/^gemini-2\./.test(String(modelo))) return { thinkingConfig: { thinkingBudget } };
    if (thinkingBudget !== 0) return {};
    const minimo = /flash-lite|^gemini-3(\.[1-6])?-flash/.test(String(modelo)) ? "MINIMAL" : "LOW";
    return { thinkingConfig: { thinkingLevel: minimo } };
}

function buildPromptFromParts(parts) {
    return (parts || [])
        .map((p) => (typeof p === "string" ? p : p?.text))
        .filter(Boolean)
        .join("\n");
}

module.exports = { INSTRUCCION_BREVE, SAFETY_SETTINGS, configPensamiento, buildPromptFromParts };
