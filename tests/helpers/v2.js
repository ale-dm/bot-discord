// Lectura de payloads de Components V2 en los tests de /casino (#1005).
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));

/** Extrae textos, filas, botones y selects de un payload V2 (o clásico, para no romper utilidades). */
function panel(payload) {
    const j = json(payload || {});
    const cont = Array.isArray(j.components) ? j.components[0] : null;
    const hijos = cont?.type === 17 ? cont.components || [] : Array.isArray(j.components) ? j.components : [];
    const textos = [];
    const recorrerTexto = (c) => {
        if (!c || typeof c !== "object") return;
        if (c.type === 10) textos.push(c.content || "");
        for (const hijo of Array.isArray(c.components) ? c.components : []) recorrerTexto(hijo);
    };
    for (const hijo of hijos) recorrerTexto(hijo);
    const filas = hijos.filter((c) => c.type === 1);
    const botones = filas.flatMap((f) => f.components.filter((c) => c.type === 2));
    const selects = filas.flatMap((f) => f.components.filter((c) => c.type === 3 || c.type === 5));
    return { j, cont, hijos, textos, texto: textos.join("\n"), filas, botones, selects };
}

const texto = (payload) => panel(payload).texto;
const children = (payload) => panel(payload).hijos;
const filas = (payload) => panel(payload).filas;
function botones(payload) {
    const { hijos } = panel(payload);
    const lista = [];
    const recoger = (c) => {
        if (!c || typeof c !== "object") return;
        if (c.type === 2) lista.push(c);
        for (const hijo of Array.isArray(c.components) ? c.components : []) recoger(hijo);
        if (c.accessory) recoger(c.accessory);
    };
    for (const hijo of hijos) recoger(hijo);
    return lista;
}
const selects = (payload) => panel(payload).selects;
const ids = (payload) => {
    const lista = [];
    const recorrer = (c) => {
        if (!c || typeof c !== "object") return;
        if (c.custom_id) lista.push(c.custom_id);
        for (const hijo of Array.isArray(c.components) ? c.components : []) recorrer(hijo);
        if (c.accessory) recorrer(c.accessory);
    };
    const { hijos } = panel(payload);
    for (const hijo of hijos) recorrer(hijo);
    return lista;
};

function titulo(payload) {
    const m = /^## (.+)$/m.exec(texto(payload));
    return m?.[1];
}

function campo(payload, nombre) {
    const escapado = String(nombre).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const m = new RegExp(`\\*\\*${escapado}\\*\\*\\n([\\s\\S]*?)(?=\\n\\n\\*\\*|\\n\\n-#|$)`).exec(texto(payload));
    return m?.[1];
}

module.exports = { json, panel, texto, children, filas, botones, selects, ids, titulo, campo };
