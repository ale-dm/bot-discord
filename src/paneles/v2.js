// 🧩 Adaptador común de Components V2 para los paneles de /casino (#1005).
// Convierte un payload clásico { content, embeds, components } a un contenedor V2 sin perder textos ni opciones,
// y recorta el texto si no cabe en el límite de 4.000 caracteres (los botones, selects y opciones se conservan).
const {
    ActionRowBuilder,
    AttachmentBuilder,
    ContainerBuilder,
    ComponentType,
    MediaGalleryBuilder,
    MediaGalleryItemBuilder,
    MessageFlags,
    TextDisplayBuilder,
} = require("discord.js");
const { FLAG_V2, contarEtiquetas, contarNodos, datoDe, numeroFlags } = require("./v2Comun");

const MAX_CARACTERES = 4000;
const MAX_COMPONENTES = 40;
const RESPUESTA_PUBLICA = Symbol.for("elduende.respuestaPublica");

const esV2 = (payload) => Boolean(payload && (numeroFlags(payload.flags) & FLAG_V2) === FLAG_V2);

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
    return 0x5865f2;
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

const ES_PIE = (linea) => linea.startsWith("-# ");

/** Recorta por líneas enteras y conserva el pie (las líneas `-# ...`), sin partir menciones ni marcas de tiempo. */
function recortarTexto(texto, max) {
    if (max <= 0) return "";
    if (texto.length <= max) return texto;
    const lineas = texto.split("\n");
    const pie = lineas.filter(ES_PIE);
    const cuerpo = lineas.filter((linea) => !ES_PIE(linea));
    let pieTexto = pie.join("\n");
    if (pieTexto.length >= max) {
        const recorte = [];
        for (const linea of pie) {
            const prueba = [...recorte, linea];
            if (prueba.join("\n").length > max) break;
            recorte.push(linea);
        }
        pieTexto = recorte.join("\n");
        if (!pieTexto) pieTexto = max === 1 ? "…" : `${pie.join("\n").slice(0, max - 1)}…`;
        return pieTexto.slice(0, max);
    }
    const disponibles = max - (pieTexto ? pieTexto.length + 1 : 0);
    const cuerpoRecortado = [];
    for (const linea of cuerpo) {
        const prueba = [...cuerpoRecortado, linea];
        if (prueba.join("\n").length > disponibles) break;
        cuerpoRecortado.push(linea);
    }
    while (cuerpoRecortado.length && cuerpoRecortado.at(-1) === "") cuerpoRecortado.pop();
    let cuerpoTexto = cuerpoRecortado.join("\n");
    const conMarcador = cuerpoTexto ? `${cuerpoTexto}\n…` : "…";
    if (conMarcador.length <= disponibles) cuerpoTexto = conMarcador;
    const resultado = pieTexto ? (cuerpoTexto ? `${cuerpoTexto}\n${pieTexto}` : pieTexto) : cuerpoTexto;
    return resultado.length <= max ? resultado : resultado.slice(0, max);
}

function copiarPropiedades(payload, cambios) {
    const salida = { ...payload, ...cambios };
    if (payload[RESPUESTA_PUBLICA]) Object.defineProperty(salida, RESPUESTA_PUBLICA, { value: true });
    return salida;
}

function marcarEdicion(salida) {
    salida.flags = numeroFlags(salida.flags) & ~MessageFlags.Ephemeral;
    salida.content = null;
    salida.embeds = [];
    // Si el payload conserva a propósito un adjunto ya subido (lista `{ id, filename }`), no se vacía.
    salida.attachments = Array.isArray(salida.attachments) ? [...salida.attachments] : [];
    return salida;
}

function sanearV2(payload, edicion = false) {
    const salida = copiarPropiedades(payload, {
        flags: numeroFlags(payload.flags) | FLAG_V2,
    });
    delete salida.content;
    delete salida.embeds;
    if (edicion) marcarEdicion(salida);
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

function aV2(payload = {}, { edicion = false } = {}) {
    if (!payload || typeof payload !== "object") return payload;
    if (esV2(payload) || tieneContenedor(payload.components)) return sanearV2(payload, edicion);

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
    if (edicion) marcarEdicion(salida);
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
const METODOS_DIFERIR = ["deferReply", "deferUpdate"];

function convertirPayload(payload, edicion) {
    if (typeof payload === "string") return edicion ? aV2({ content: payload }, { edicion }) : payload;
    if (!payload || typeof payload !== "object") return payload;
    if (esV2(payload) || tieneContenedor(payload.components)) return sanearV2(payload, edicion);
    const conPantalla =
        (Array.isArray(payload.embeds) && payload.embeds.length > 0) ||
        (Array.isArray(payload.components) && payload.components.length > 0);
    return edicion || conPantalla ? aV2(payload, { edicion }) : payload;
}

/** Si el payload trae ya una pantalla (V2 o clásica con embeds/filas) que hay que convertir. */
function tienePantallaPayload(payload) {
    if (!payload || typeof payload !== "object") return false;
    return (
        esV2(payload) ||
        tieneContenedor(payload.components) ||
        (Array.isArray(payload.embeds) && payload.embeds.length > 0) ||
        (Array.isArray(payload.components) && payload.components.length > 0)
    );
}

/** La misma pantalla como mensaje nuevo privado en Components V2. */
function privadoV2(payload) {
    if (typeof payload === "string") return { ...aV2({ content: payload }), flags: FLAG_V2 | MessageFlags.Ephemeral };
    if (!payload || typeof payload !== "object") return payload;
    const convertido = convertirPayload(payload, false);
    const base =
        convertido && typeof convertido === "object" && (esV2(convertido) || tieneContenedor(convertido.components))
            ? convertido
            : aV2(typeof convertido === "string" ? { content: convertido } : convertido || {});
    return { ...base, flags: numeroFlags(base.flags) | FLAG_V2 | MessageFlags.Ephemeral };
}

async function caerAPrivado(target, prop, original) {
    if (original === undefined) throw new Error("Sin pantalla que mostrar");
    const aviso = privadoV2(original);
    if (prop === "editReply" && typeof target.followUp === "function") return target.followUp(aviso);
    if (typeof target.reply === "function") return target.reply(aviso);
    throw new Error("No se pudo abrir el mensaje privado");
}

/**
 * Envuelve una interacción para que sus respuestas que editan el panel (update/editReply) sean siempre V2, y las
 * respuestas nuevas que traen una pantalla (embed o componentes) también. Los avisos privados de solo texto
 * (reply/followUp efímeros) se dejan como estaban.
 * Con `caerAPrivado`, si Discord no deja editar el mensaje pulsado (por ejemplo, uno publicado antes de V2), la misma
 * pantalla se abre en un mensaje privado nuevo.
 * En /paneladmin se conserva como red de seguridad desde #1369: todas sus pantallas ya son V2 nativo y no dependen
 * de la conversión de embeds/content; el adaptador cubre mensajes abiertos antes del cambio y una pantalla futura
 * que volviera a un payload clásico.
 */
function interaccionV2(interaction, { caerAPrivado: conCaida = false, log = null } = {}) {
    if (!interaction || interaction.__v2Casino) return interaction;
    // Recuerda si la respuesta se difirió con deferUpdate (edita el mensaje) o deferReply (abre uno nuevo):
    // el editReply de un deferReply sin pantalla (texto y/o fichero) es una respuesta nueva y sigue igual.
    let diferido = null;
    return new Proxy(interaction, {
        get(target, prop) {
            if (prop === "__v2Casino") return true;
            const valor = Reflect.get(target, prop, target);
            if (typeof valor !== "function") return valor;
            if (METODOS_DIFERIR.includes(prop)) {
                return async (...args) => {
                    const resultado = await valor.apply(target, args);
                    diferido = prop;
                    return resultado;
                };
            }
            if (!METODOS_EDICION.includes(prop) && !METODOS_NUEVOS.includes(prop)) return valor.bind(target);
            const edicion = METODOS_EDICION.includes(prop);
            return async (...args) => {
                const original = args[0];
                const respuestaNueva = prop === "editReply" && diferido === "deferReply";
                // El editReply de un deferReply que solo manda texto y/o un fichero (CSV, audio) es una respuesta nueva
                // clásica: no se convierte. Si trae pantalla (o es un deferUpdate), se edita ya en V2.
                const comoEdicion = edicion && !(respuestaNueva && !tienePantallaPayload(original));
                if (args.length) {
                    const convertido = convertirPayload(original, comoEdicion);
                    if (convertido !== undefined) args[0] = convertido;
                }
                try {
                    return await valor.apply(target, args);
                } catch (e) {
                    if (!conCaida || !edicion) throw e;
                    log?.warn?.(`No se pudo editar el mensaje (${String(prop)}); se abre en privado: ${e.message}`);
                    try {
                        return await caerAPrivado(target, prop, original);
                    } catch {
                        throw e;
                    }
                }
            };
        },
    });
}

/** Añade una imagen a un payload (clásico o V2) dentro del contenedor: galería antes de los botones y adjunto nuevo. */
function conImagen(payload, png, { nombre = "imagen.png" } = {}) {
    const base = esV2(payload) || tieneContenedor(payload?.components) ? sanearV2(payload) : aV2(payload);
    const archivos = { files: [new AttachmentBuilder(png, { name: nombre })], attachments: [] };
    const contenedor = base?.components?.[0];
    if (!contenedor || typeof contenedor.spliceComponents !== "function") return copiarPropiedades(base, archivos);
    const galeria = new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(`attachment://${nombre}`));
    const indice = contenedor.components.findIndex((c) => datoDe(c)?.type === ComponentType.ActionRow);
    contenedor.spliceComponents(indice < 0 ? contenedor.components.length : indice, 0, galeria);
    return copiarPropiedades(base, archivos);
}

module.exports = { FLAG_V2, aV2, esV2, interaccionV2, conImagen };
