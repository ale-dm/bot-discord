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
const textosDirectos = (payload) =>
    children(payload)
        .filter((c) => c && c.type === 10)
        .map((c) => c.content);
const filas = (payload) => panel(payload).filas;
const controles = (payload) => filas(payload).flatMap((f) => f.components.filter((c) => c.type === 2 || c.type === 3));
const botonesDirectos = (payload) => filas(payload).flatMap((f) => f.components.filter((c) => c.type === 2));
const idsDirectos = (payload) => controles(payload).map((c) => c.custom_id);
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

/** Los campos de texto con formato `**Nombre**\nvalor` o `**Nombre** valor · **Otro** valor`. */
function listaCampos(payload) {
    const lineas = texto(payload).split("\n");
    const salida = [];
    for (let i = 0; i < lineas.length; i++) {
        const linea = lineas[i];
        if (/^\*\*[^*]+\*\*$/.test(linea)) {
            const name = linea.slice(2, -2);
            const vals = [];
            let j = i + 1;
            while (j < lineas.length && lineas[j].trim() !== "" && !/^\*\*[^*]+\*\*$/.test(lineas[j]) && !lineas[j].startsWith("-# ")) {
                vals.push(lineas[j]);
                j++;
            }
            salida.push({ name, value: vals.join("\n") });
            i = j - 1;
            continue;
        }
        if (/^\*\*[^*]+\*\* /.test(linea)) {
            for (const parte of linea.split(/\s·\s(?=\*\*[^*]+\*\* )/)) {
                const m = /^\*\*([^*]+)\*\* (.*)$/.exec(parte);
                if (m) salida.push({ name: m[1], value: m[2] });
            }
        }
    }
    return salida;
}

const campos = (payload) => Object.fromEntries(listaCampos(payload).map((c) => [c.name, c.value]));

function campo(payload, nombre) {
    return campos(payload)[nombre];
}

module.exports = {
    json,
    panel,
    texto,
    children,
    textosDirectos,
    filas,
    controles,
    botonesDirectos,
    botones,
    selects,
    idsDirectos,
    ids,
    titulo,
    campo,
    listaCampos,
    campos,
};
