// 🧩 Base común de las pantallas de /perfil en Components V2: un contenedor con su color, cabecera (con hueco para
// una miniatura o futura imagen), bloques de texto, aviso opcional, pie y filas de botones o menús. Deja todo dentro de
// los límites de Discord (40 componentes y 4.000 caracteres contando etiquetas).
const { ComponentType, SectionBuilder, ThumbnailBuilder } = require("discord.js");
const { contenedor, separador, texto, v2, FLAG_V2 } = require("../v2Comun");
const { marcarMeta } = require("./imagenBase");
const { analizarTitulo } = require("./tituloCabecera");

const MAX_CARACTERES = 4000;
const MAX_COMPONENTES = 40;
const COLOR_AVISO = 0xe74c3c;

const datoDe = (componente) => (componente && typeof componente.toJSON === "function" ? componente.toJSON() : componente);

/** Caracteres que ocupan las etiquetas de botones y opciones (cuentan para el límite de V2). */
function contarEtiquetas(filas) {
    let total = 0;
    const visitar = (componente) => {
        const dato = datoDe(componente);
        if (!dato || typeof dato !== "object") return;
        if (dato.type === ComponentType.Button) total += String(dato.label ?? "").length;
        for (const opcion of Array.isArray(dato.options) ? dato.options : []) total += String(opcion?.label ?? "").length;
        for (const hijo of Array.isArray(dato.components) ? dato.components : []) visitar(hijo);
    };
    for (const fila of filas || []) visitar(fila);
    return total;
}

function contarNodos(componentes) {
    let total = 0;
    const visitar = (componente) => {
        const dato = datoDe(componente);
        if (!dato || typeof dato !== "object") return;
        if (typeof dato.type === "number") total++;
        for (const hijo of Array.isArray(dato.components) ? dato.components : []) visitar(hijo);
        if (dato.accessory) visitar(dato.accessory);
    };
    for (const componente of Array.isArray(componentes) ? componentes : [componentes]) visitar(componente);
    return total;
}

/** Recorta por líneas enteras (o por el final) sin pasarse de `max`. */
function recortarTextoLargo(valor, max) {
    const s = String(valor ?? "");
    if (max <= 0) return "";
    if (s.length <= max) return s;
    const recorte = s.slice(0, Math.max(0, max - 1));
    const corte = recorte.lastIndexOf("\n");
    const base = corte > max * 0.5 ? recorte.slice(0, corte) : recorte;
    return `${base.trimEnd()}…`;
}

function agregarTitulo(caja, titulo, miniatura) {
    if (!titulo) return;
    if (!miniatura) {
        caja.addTextDisplayComponents(texto(titulo));
        return;
    }
    const seccion = new SectionBuilder().addTextDisplayComponents(texto(titulo));
    seccion.setThumbnailAccessory(new ThumbnailBuilder().setURL(miniatura));
    caja.addSectionComponents(seccion);
}

function agregarElemento(caja, elemento) {
    const tipo = datoDe(elemento)?.type;
    if (tipo === ComponentType.Section) caja.addSectionComponents(elemento);
    else if (tipo === ComponentType.TextDisplay) caja.addTextDisplayComponents(elemento);
    else if (tipo === ComponentType.ActionRow) caja.addActionRowComponents(elemento);
    else if (tipo === ComponentType.MediaGallery) caja.addMediaGalleryComponents(elemento);
    else {
        const error = new Error(`Elemento no admitido en la pantalla de perfil (tipo ${tipo})`);
        error.codigo = "V2_ELEMENTO_NO_ADMITIDO";
        throw error;
    }
}

/** Añade elementos en orden, con separador entre ellos; `antes` separa el primero de lo que ya hubiera. */
function agregarElementos(caja, elementos, { antes = false } = {}) {
    if (antes) caja.addSeparatorComponents(separador());
    elementos.forEach((elemento, i) => {
        if (i) caja.addSeparatorComponents(separador());
        agregarElemento(caja, elemento);
    });
}

/**
 * Monta una pantalla V2 de /perfil.
 * - `titulo`: texto de la cabecera (si `miniatura` tiene URL, va en una sección con esa miniatura al lado).
 * - `bloques`: textos separados por una línea en blanco; `aviso` va primero.
 * - `pie`: línea final pequeña (`-# ...`).
 * - `filas`: ActionRowBuilder con botones o menús, al final.
 * - `elementos`: componentes V2 en orden (secciones, textos...) con separadores entre ellos; si hay imagen, lleva
 *   uno delante para separarla del contenido. Es lo que usan las pantallas por secciones (#1257, #1148).
 * - `efimero`: para respuestas nuevas privadas (no para editar un mensaje).
 * - `usuarioId`: si se pasa, la pantalla lleva la cabecera pequeña dibujada de esa persona (#684).
 * - `imagen`: meta de una imagen propia de la pantalla (podio, camino del pase... #1074); sustituye a la cabecera.
 * - `sinCabecera`: la pantalla no lleva cabecera (p. ej. 💰 Economía, que va aparte).
 */
function pantalla({
    color = 0x5865f2,
    titulo = null,
    bloques = [],
    aviso = null,
    pie = null,
    miniatura = null,
    filas = [],
    efimero = false,
    usuarioId = null,
    imagen = null,
    sinCabecera = false,
    tituloCabecera = null,
    elementos = [],
} = {}) {
    const caja = contenedor(color);
    const partes = [aviso, ...(Array.isArray(bloques) ? bloques : [bloques])].filter(Boolean);
    const etiquetas = contarEtiquetas(filas);
    const fijo = (titulo ? String(titulo).length : 0) + (pie ? String(pie).length + 2 : 0);
    const maxCuerpo = Math.max(0, MAX_CARACTERES - etiquetas - fijo - 20);
    const cuerpo = recortarTextoLargo(partes.join("\n\n"), maxCuerpo);
    const conElementos = Array.isArray(elementos) && elementos.length > 0;

    agregarTitulo(caja, titulo, miniatura);
    if (cuerpo) caja.addTextDisplayComponents(texto(cuerpo));
    if (pie) caja.addTextDisplayComponents(texto(pie));
    if (conElementos) agregarElementos(caja, elementos, { antes: Boolean(titulo || cuerpo || pie || imagen) });
    if (filas.length && (titulo || cuerpo || pie || conElementos)) caja.addSeparatorComponents(separador());
    for (const fila of filas) caja.addActionRowComponents(fila);

    if (contarNodos(caja) > MAX_COMPONENTES) {
        const error = new Error(`La pantalla de perfil supera los ${MAX_COMPONENTES} componentes de V2 (${contarNodos(caja)})`);
        error.codigo = "V2_LIMITE_COMPONENTES";
        throw error;
    }
    const payload = v2(caja, efimero);
    if (imagen) {
        marcarMeta(payload, { ...imagen, ocultarTitulo: Boolean(titulo), tituloPayload: titulo || null });
    } else if (usuarioId && !sinCabecera) {
        const analisis = analizarTitulo(tituloCabecera || titulo || "Perfil");
        marcarMeta(payload, {
            tipo: "cabecera",
            usuarioId,
            titulo: analisis.titulo,
            extraTitulo: analisis.extra,
            ocultarTitulo: Boolean(titulo),
            tituloPayload: titulo || null,
        });
    }
    return payload;
}

/** Un aviso V2 de una sola línea: para respuestas privadas nuevas o para repintar una pantalla sin contenido. */
function pantallaAviso(mensaje, { color = COLOR_AVISO, efimero = true } = {}) {
    return pantalla({ color, bloques: [mensaje], efimero });
}

/** Campos al estilo de los embeds de antes: los `inline` seguidos van en la misma línea; el resto, en bloque. */
function textoCampos(campos) {
    const salida = [];
    let enLinea = [];
    const volcar = () => {
        if (enLinea.length) {
            salida.push(enLinea.join(" · "));
            enLinea = [];
        }
    };
    for (const campo of campos || []) {
        if (!campo) continue;
        if (campo.inline && !String(campo.value).includes("\n")) enLinea.push(`**${campo.name}** ${campo.value}`);
        else {
            volcar();
            salida.push(`**${campo.name}**\n${campo.value}`);
        }
    }
    volcar();
    return salida.join("\n\n");
}

module.exports = {
    FLAG_V2,
    MAX_CARACTERES,
    MAX_COMPONENTES,
    COLOR_AVISO,
    contarEtiquetas,
    contarNodos,
    recortarTextoLargo,
    pantalla,
    pantallaAviso,
    textoCampos,
};
