// 🧮 Contador para tests de límites de Components V2 (#857): componentes totales y caracteres.
// Nota: que el contenedor cuente dentro de los 40 y que los 4.000 incluyan o no las etiquetas no está
// verificado contra Discord; por eso se devuelven las dos cifras de caracteres por separado.
const { ComponentType } = require("discord.js");

const aDato = (componente) => (componente && typeof componente.toJSON === "function" ? componente.toJSON() : componente);

function contarNodo(componente, total) {
    const dato = aDato(componente);
    if (!dato || typeof dato !== "object") return;
    if (typeof dato.type === "number") {
        total.componentes++;
        if (dato.type === ComponentType.TextDisplay) total.caracteres += String(dato.content ?? "").length;
        if (dato.type === ComponentType.Button) total.caracteresEtiquetas += String(dato.label ?? "").length;
        for (const opcion of Array.isArray(dato.options) ? dato.options : []) {
            total.caracteresEtiquetas += String(opcion?.label ?? "").length;
        }
    }
    for (const hijo of Array.isArray(dato.components) ? dato.components : []) contarNodo(hijo, total);
    if (dato.accessory) contarNodo(dato.accessory, total);
}

/** Cuenta todos los nodos con `type` numérico de un payload (builders o JSON), recursivamente. */
function contarLimites(payload) {
    const total = { componentes: 0, caracteres: 0, caracteresEtiquetas: 0 };
    const dato = aDato(payload);
    if (Array.isArray(dato)) for (const hijo of dato) contarNodo(hijo, total);
    else contarNodo(dato, total);
    return total;
}

module.exports = { contarLimites };
