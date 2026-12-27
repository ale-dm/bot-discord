// 🧩 Adaptador común de Components V2 para los paneles de /casino (#1005).
// Convierte un payload clásico { content, embeds, components } a un contenedor V2 sin perder textos ni opciones,
// y recorta el texto si no cabe en el límite de 4.000 caracteres (los botones, selects y opciones se conservan).
const { ActionRowBuilder, ContainerBuilder, ComponentType, MessageFlags, TextDisplayBuilder } = require("discord.js");

const FLAG_V2 = MessageFlags.IsComponentsV2;
const COLOR_V2 = 0x5865f2;
const MAX_CARACTERES = 4000;
const MAX_COMPONENTES = 40;
const RESPUESTA_PUBLICA = Symbol.for("elduende.respuestaPublica");

const esV2 = (payload) => Boolean(payload && (numeroFlags(payload.flags) & FLAG_V2) === FLAG_V2);

function numeroFlags(flags) {
    if (typeof flags === "number") return flags;
    if (typeof flags === "bigint") return Number(flags);
    return Number(flags?.bitfield) || 0;
}

function datoDe(componente) {
    return componente && typeof componente.toJSON === "function" ? componente.toJSON() : componente;
}

function colorDe(embed) {
    const dato = datoDe(embed);
    return typeof dato?.color === "number" ? dato.color : null;
}

/** Solo lo visual del embed: título, autor, descripción, campos y pie (sin imágenes todavía). */
function textoDeEmbed(embed) {
    const e = datoDe(embed) || {};
    const partes = [];
    if (e.author?.name) partes.push(`**${e.author.name}**`);
    if (e.title) partes.push(`## ${e.title}`);
    if (e.description) partes.push(String(e.description));
    for (const campo of Array.isArray(e.fields) ? e.fields : []) {
        partes.push(`**${campo.name}**\n${campo.value ?? ""}`);
    }
    const pie = [];
    if (e.footer?.text) pie.push(e.footer.text);
    if (e.timestamp) {
        const ms = Date.parse(e.timestamp);
        if (!Number.isNaN(ms)) pie.push(`<t:${Math.floor(ms / 1000)}:f>`);
    }
    if (pie.length) partes.push(`-# ${pie.join(" · ")}`);
    return partes.filter(Boolean).join("\n\n");
}

function textoDePayload(payload) {
    const partes = [];
    if (typeof payload.content === "string" && payload.content.length) partes.push(payload.content);
    for (const embed of Array.isArray(payload.embeds) ? payload.embeds : []) {
        const texto = textoDeEmbed(embed);
        if (texto) partes.push(texto);
    }
    return partes.join("\n\n");
}

function colorDelPayload(payload) {
    for (const embed of Array.isArray(payload.embeds) ? payload.embeds : []) {
        const color = colorDe(embed);
        if (color !== null) return color;
    }
    return COLOR_V2;
}

/** Las filas de componentes listas para añadirlas al contenedor (los datos antiguos pueden venir en JSON). */
function normalizarFilas(components) {
    const filas = [];
    for (const componente of Array.isArray(components) ? components : []) {
        const dato = datoDe(componente);
        if (!dato) continue;
        if (dato.type === ComponentType.ActionRow) {
            if (componente instanceof ActionRowBuilder) filas.push(componente);
            else filas.push(ActionRowBuilder.from ? ActionRowBuilder.from(dato) : componente);
        }
    }
    return filas;
}

/** Cuenta las etiquetas de botones y opciones (cuentan para el límite de caracteres de V2). */
function contarEtiquetas(componentes) {
    let total = 0;
    const visitar = (dato) => {
        if (!dato || typeof dato !== "object") return;
        if (dato.type === ComponentType.Button) total += String(dato.label ?? "").length;
        for (const opcion of Array.isArray(dato.options) ? dato.options : []) {
            total += String(opcion?.label ?? "").length;
        }
        for (const hijo of Array.isArray(dato.components) ? dato.components : []) visitar(hijo);
        if (dato.accessory) visitar(dato.accessory);
    };
    for (const componente of componentes) visitar(datoDe(componente));
    return total;
}

function contarNodos(componentes) {
    let total = 0;
    const visitar = (dato) => {
        if (!dato || typeof dato !== "object") return;
        if (typeof dato.type === "number") total++;
        for (const hijo of Array.isArray(dato.components) ? dato.components : []) visitar(hijo);
        if (dato.accessory) visitar(dato.accessory);
    };
    for (const componente of Array.isArray(componentes) ? componentes : [componentes]) visitar(datoDe(componente));
    return total;
}

function recortarTexto(texto, max) {
    if (max <= 0) return "";
    if (texto.length <= max) return texto;
    if (max === 1) return "…";
    return `${texto.slice(0, max - 1)}…`;
}

function copiarPropiedades(payload, cambios) {
    const salida = { ...payload, ...cambios };
    if (payload[RESPUESTA_PUBLICA]) Object.defineProperty(salida, RESPUESTA_PUBLICA, { value: true });
    return salida;
}

function sanearV2(payload) {
    const salida = copiarPropiedades(payload, {
        flags: numeroFlags(payload.flags) | FLAG_V2,
    });
    delete salida.content;
    delete salida.embeds;
    return salida;
}

/**
 * Devuelve el payload en Components V2. Si ya lo es, lo deja (sin content ni embeds). Si no, monta un contenedor con
 * el texto de content y los embeds, las filas de botones/selects y los límites de Discord (40 componentes y 4.000
 * caracteres contando texto y etiquetas).
 */
function tieneContenedor(components) {
    return (Array.isArray(components) ? components : []).some((c) => datoDe(c)?.type === ComponentType.Container);
}

function aV2(payload = {}) {
    if (!payload || typeof payload !== "object") return payload;
    if (esV2(payload) || tieneContenedor(payload.components)) return sanearV2(payload);

    const textos = textoDePayload(payload);
    const filas = normalizarFilas(payload.components);
    const color = colorDelPayload(payload);
    const contenedor = new ContainerBuilder().setAccentColor(color);

    const etiquetas = contarEtiquetas(filas);
    const presupuesto = Math.max(0, MAX_CARACTERES - Math.min(etiquetas, MAX_CARACTERES));
    const texto = recortarTexto(textos, presupuesto);
    if (texto) contenedor.addTextDisplayComponents(new TextDisplayBuilder().setContent(texto));
    for (const fila of filas) contenedor.addActionRowComponents(fila);

    if (contarNodos(contenedor) === 1) {
        contenedor.addTextDisplayComponents(new TextDisplayBuilder().setContent(" "));
    }
    const salida = copiarPropiedades(payload, {
        flags: numeroFlags(payload.flags) | FLAG_V2,
        components: [contenedor],
    });
    delete salida.content;
    delete salida.embeds;
    // Aviso para tests y depuración si alguna pantalla futura se pasara de componentes.
    if (contarNodos(contenedor) > MAX_COMPONENTES) {
        const error = new Error(`La pantalla supera los ${MAX_COMPONENTES} componentes de V2 (${contarNodos(contenedor)})`);
        error.codigo = "V2_LIMITE_COMPONENTES";
        throw error;
    }
    return salida;
}

const METODOS_EDICION = ["update", "editReply"];
const METODOS_NUEVOS = ["reply", "followUp"];

function convertirPayload(payload, siempre) {
    if (typeof payload === "string") return siempre ? aV2({ content: payload }) : payload;
    if (!payload || typeof payload !== "object") return payload;
    if (esV2(payload)) return sanearV2(payload);
    const conPantalla = Array.isArray(payload.embeds) || Array.isArray(payload.components);
    return siempre || conPantalla ? aV2(payload) : payload;
}

/**
 * Envuelve una interacción para que sus respuestas que editan el panel (update/editReply) sean siempre V2, y las
 * respuestas nuevas que traen una pantalla (embed o componentes) también. Los avisos privados de solo texto
 * (reply/followUp efímeros) se dejan como estaban.
 */
function interaccionV2(interaction) {
    if (!interaction || interaction.__v2Casino) return interaction;
    return new Proxy(interaction, {
        get(target, prop) {
            if (prop === "__v2Casino") return true;
            const valor = Reflect.get(target, prop, target);
            if (typeof valor !== "function") return valor;
            if (METODOS_EDICION.includes(prop) || METODOS_NUEVOS.includes(prop)) {
                const siempre = METODOS_EDICION.includes(prop);
                return async (...args) => {
                    if (args.length) {
                        const convertido = convertirPayload(args[0], siempre);
                        if (convertido !== undefined) args[0] = convertido;
                    }
                    return valor.apply(target, args);
                };
            }
            return valor.bind(target);
        },
    });
}

module.exports = { FLAG_V2, COLOR_V2, aV2, esV2, interaccionV2 };
