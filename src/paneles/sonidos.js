// 🔊 El panel de sonidos (/sonidos): un botón por sonido (de 15 en 15, o de 10 en 10 si hay categorías), un menú de categorías
// (#325) y la zona de controles, la única que cambia (#766): la normal, la de ⚙️ Opciones (dos filas desde #755 y #757) o ➕ Otros
// sonidos. La vista (página, categoría y orden) viaja en los customId, así que el panel no guarda estado.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const sonidos = require("../systems/sonidos");
const ajustes = require("../systems/sonidos/ajustes");
const orden = require("../systems/sonidos/orden");
const ultimo = require("./sonidoUltimo");
const { trozos } = require("./filas");

const POR_PAGINA = 15; // tres filas de sonidos y una de controles (dos si es ⚙️ Opciones)
const POR_PAGINA_CON_CATEGORIAS = 10; // dos filas de sonidos, el menú de categorías y las de controles
const TODAS = "*";
const NUEVO_MS = 36 * 60 * 60 * 1000;

/** 🔒 si es solo para algunos roles, 🆕 sus primeras 36 horas (#759), y si no 🔊. */
const icono = (s, restringidos) => (restringidos.has(s.id) ? "🔒" : Date.now() - s.creado_en < NUEVO_MS ? "🆕" : "🔊");

/** Los órdenes del panel, en el ciclo del botón: `texto` va al pie y `boton` es la etiqueta para pasar a ese orden. */
const ORDENES = {
    fecha: { texto: "más nuevos primero", boton: "📅 Por fecha", siguiente: "usados" },
    usados: { texto: "más usados primero", boton: "🔥 Por uso", siguiente: "nombre" },
    nombre: { texto: "por nombre", boton: "🔤 Por nombre", siguiente: "fecha" },
};
const ordenValido = (o) => (Object.hasOwn(ORDENES, o) ? o : "usados");

function ordenados(guildId, filtro) {
    const lista = sonidos.listar(guildId, { categoria: filtro.categoria });
    if (filtro.orden === "nombre") return lista;
    if (filtro.orden === "fecha") return lista.sort((a, b) => b.creado_en - a.creado_en || b.id - a.id);
    return orden.ordenar(guildId, lista);
}

/** El filtro en el customId: vacío si es el de siempre (sin categoría y por uso). */
const sufijo = ({ categoria, orden: o }) => (categoria || o !== "usados" ? `|${categoria}|${o}` : "");

function menuCategorias(guildId, filtro) {
    const existentes = ajustes.categorias(guildId).slice(0, 23);
    const opciones = [
        { label: "Todas", value: TODAS },
        ...existentes.map((c) => ({ label: c, value: c })),
        { label: ajustes.SIN_CATEGORIA, value: ajustes.SIN_CATEGORIA },
    ];
    return new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId(`sonido_categoria|${filtro.orden}`)
            .setPlaceholder("Categoría")
            .addOptions(opciones.map((o) => ({ ...o, default: o.value === (filtro.categoria || TODAS) }))),
    );
}

const boton = (id, texto, estilo = ButtonStyle.Secondary) => new ButtonBuilder().setCustomId(id).setLabel(texto).setStyle(estilo);

/** La vista en un customId: `<página>|<categoría>|<orden>`. */
const estado = (filtro, p) => `${p}|${filtro.categoria}|${filtro.orden}`;

/** La fila normal: opciones, otros sonidos, parar, pasar de página (un solo botón que rota) y uno al azar. */
function filaNormal(filtro, p, paginas) {
    const botones = [
        boton(`sonido_fila|opciones|${estado(filtro, p)}`, "⚙️ Opciones", ButtonStyle.Primary),
        boton(`sonido_fila|otros|${estado(filtro, p)}`, "➕ Otros sonidos", ButtonStyle.Primary),
        boton("sonido_parar", "⏹️ Parar"),
    ];
    if (paginas > 1) botones.push(boton(`sonido_pagina_${(p + 1) % paginas}${sufijo(filtro)}`, `${p + 1}/${paginas} ▸`));
    botones.push(boton("sonido_azar", "🎲 Aleatorio", ButtonStyle.Success));
    return botones;
}

const volver = (filtro, p) => boton(`sonido_fila|normal|${estado(filtro, p)}`, "↩️ Volver", ButtonStyle.Primary);

/** ⚙️ Opciones ocupa dos filas para que quepan todas sin pasar de las 5 filas de Discord (#755 y #757). */
function filaOpciones(filtro, p) {
    const siguiente = ORDENES[filtro.orden].siguiente;
    return [
        [
            volver(filtro, p),
            boton("sonido_entrada", "🚪 Mi entrada"),
            boton(`sonido_ranking|${estado(filtro, p)}`, "🏆 Más usados"),
            boton("sonido_oir", "👂 Escuchar en privado"),
            boton("sonido_fav_abrir", "⭐ Mis favoritos"),
        ],
        [
            boton(`sonido_orden|${siguiente}|${filtro.categoria}`, ORDENES[siguiente].boton),
            boton("sonido_vol_bajar", "🔉 -10 %"),
            boton("sonido_vol_subir", "🔊 +10 %"),
        ],
    ];
}

const filaOtros = (filtro, p) => [
    volver(filtro, p),
    boton(`sonido_decir|${estado(filtro, p)}`, "🗣️ Decir"),
    boton("sonido_imp_youtube", "📺 YouTube"),
    boton(`sonido_mi_abrir|${estado(filtro, p)}`, "🔎 MyInstants"),
    boton("sonido_proponer", "📁 Proponer archivo"),
];

/** Las filas de controles que tocan. Sin ningún sonido en el servidor solo quedan los «otros sonidos», para añadir. */
function filaControles(filtro, p, paginas, { fila, haySonidos }) {
    let grupos;
    if (fila === "otros") grupos = [filaOtros(filtro, p)];
    else if (!haySonidos) grupos = [[boton(`sonido_fila|otros|${estado(filtro, p)}`, "➕ Otros sonidos", ButtonStyle.Primary)]];
    else grupos = fila === "opciones" ? filaOpciones(filtro, p) : [filaNormal(filtro, p, paginas)];
    return grupos.map((botones) => new ActionRowBuilder().addComponents(...botones));
}

/** La vista de un panel ya publicado, leída de sus botones: { pagina, categoria, orden, fila }. */
function leerVista(componentes = []) {
    for (const fila of componentes) {
        for (const c of fila.components ?? []) {
            const partes = String(c.customId ?? c.custom_id ?? c.data?.custom_id ?? "").split("|");
            if (partes[0] !== "sonido_fila") continue;
            const [, destino, pagina, categoria, o] = partes;
            // El botón lleva la fila a la que va: en un submenú es «volver» (a la normal).
            const abierta = destino === "normal" ? (hayBoton(fila, "sonido_decir") ? "otros" : "opciones") : "normal";
            return { pagina: Number(pagina) || 0, categoria, orden: o, fila: abierta };
        }
    }
    return { pagina: 0, categoria: "", orden: "usados", fila: "normal" };
}

const hayBoton = (fila, prefijo) =>
    fila.components.some((c) => String(c.customId ?? c.custom_id ?? c.data?.custom_id ?? "").startsWith(prefijo));

function descripcion(total, categoria) {
    if (total) return "Pulsa uno: suena en el canal donde esté el bot (con /conectar), o entra a tu canal, lo toca y se sale.";
    if (categoria) return `No hay sonidos en la categoría «${categoria}». Elige otra en el menú.`;
    return "Todavía no hay sonidos. Un admin puede añadirlos desde /paneladmin → 🔊 Sonidos.";
}

/**
 * La pantalla de /sonidos. `filtro` = { categoria, orden, fila, ranking }: sin categoría salen todos; sin orden, los más
 * usados primero; `fila` es la de controles que se enseña y `ranking` añade los más usados al texto (#297).
 * Un sonido con roles asignados lleva 🔒 (quien no tiene el rol recibe un aviso al pulsarlo).
 */
function pantallaSonidos(guildId, pagina = 0, filtro = {}) {
    const f = { categoria: filtro.categoria || "", orden: ordenValido(filtro.orden) };
    const hayCategorias = ajustes.categorias(guildId).length > 0;
    const porPagina = hayCategorias ? POR_PAGINA_CON_CATEGORIAS : POR_PAGINA;
    const lista = ordenados(guildId, f);
    const paginas = Math.max(1, Math.ceil(lista.length / porPagina));
    const p = Math.min(Math.max(0, Number(pagina) || 0), paginas - 1);
    const ranking = filtro.ranking ? `\n\n🏆 **Los más usados**\n${ajustes.textoRankingCompleto(guildId, filtro.userId)}` : "";
    const embed = new EmbedBuilder()
        .setTitle("🔊 Sonidos")
        .setColor(0x3498db)
        .setDescription(descripcion(lista.length, f.categoria) + ranking);
    if (lista.length) {
        const deCategoria = f.categoria ? ` · categoría «${f.categoria}»` : "";
        embed.setFooter({ text: `Página ${p + 1} de ${paginas} · ${lista.length} sonidos${deCategoria} · ${ORDENES[f.orden].texto}` });
    }

    const anterior = ultimo.campo(guildId);
    if (anterior) embed.addFields(anterior);

    const restringidos = ajustes.conRestriccion(guildId);
    const sonando = ultimo.marcados(guildId);
    const botones = lista.slice(p * porPagina, (p + 1) * porPagina).map((s) =>
        new ButtonBuilder()
            .setCustomId(`sonido_play_${s.id}`)
            .setLabel(`${icono(s, restringidos)} ${s.nombre}`.slice(0, 80))
            .setStyle(sonando.has(s.id) ? ButtonStyle.Primary : ButtonStyle.Secondary),
    );
    const filas = trozos(botones).map((grupo) => new ActionRowBuilder().addComponents(...grupo));
    if (hayCategorias) filas.unshift(menuCategorias(guildId, f));
    filas.push(...filaControles(f, p, paginas, { fila: filtro.fila, haySonidos: Boolean(lista.length || f.categoria) }));
    return { content: "", embeds: [embed], components: filas };
}

module.exports = { pantallaSonidos, leerVista, POR_PAGINA, POR_PAGINA_CON_CATEGORIAS, TODAS };
