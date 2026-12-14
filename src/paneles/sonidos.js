// 🔊 El panel de sonidos (/sonidos): un botón por sonido (de 20 en 20, o de 15 en 15 si hay categorías), un menú de categorías
// (#325) y una fila de controles: ⚙️ Opciones (lo de cada persona), parar (#639), cambiar el orden (#748) y las páginas. La
// categoría y el orden viajan en los customId (`sonido_pagina_<n>|<categoría>|<orden>`), así que el panel no guarda estado.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const sonidos = require("../systems/sonidos");
const ajustes = require("../systems/sonidos/ajustes");
const orden = require("../systems/sonidos/orden");
const ultimo = require("./sonidoUltimo");
const { trozos } = require("./filas");

const POR_PAGINA = 20;
const POR_PAGINA_CON_CATEGORIAS = 15; // una fila menos de sonidos, para el menú de categorías
const TODAS = "*";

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

const botonOpciones = () => new ButtonBuilder().setCustomId("sonido_opciones").setLabel("⚙️ Opciones").setStyle(ButtonStyle.Primary);

/** La fila de abajo: opciones, parar, pasar al siguiente orden y, si hay varias páginas, ◀ y ▶. */
function filaControles(filtro, p, paginas) {
    const siguiente = ORDENES[filtro.orden].siguiente;
    const botones = [
        botonOpciones(),
        new ButtonBuilder().setCustomId("sonido_parar").setLabel("⏹️ Parar").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
            .setCustomId(`sonido_orden|${siguiente}|${filtro.categoria}`)
            .setLabel(ORDENES[siguiente].boton)
            .setStyle(ButtonStyle.Secondary),
    ];
    if (paginas > 1) {
        botones.push(
            new ButtonBuilder()
                .setCustomId(`sonido_pagina_${p - 1}${sufijo(filtro)}`)
                .setLabel("◀")
                .setStyle(ButtonStyle.Primary)
                .setDisabled(p === 0),
            new ButtonBuilder()
                .setCustomId(`sonido_pagina_${p + 1}${sufijo(filtro)}`)
                .setLabel("▶")
                .setStyle(ButtonStyle.Primary)
                .setDisabled(p >= paginas - 1),
        );
    }
    return new ActionRowBuilder().addComponents(...botones);
}

function descripcion(total, categoria) {
    if (total) return "Pulsa uno: suena en el canal donde esté el bot (con /conectar), o entra a tu canal, lo toca y se sale.";
    if (categoria) return `No hay sonidos en la categoría «${categoria}». Elige otra en el menú.`;
    return "Todavía no hay sonidos. Un admin puede añadirlos desde /paneladmin → 🔊 Sonidos.";
}

/**
 * La pantalla de /sonidos. `filtro` = { categoria, orden }: sin categoría salen todos, y sin orden, los más usados primero.
 * Un sonido con roles asignados lleva 🔒 (quien no tiene el rol recibe un aviso al pulsarlo).
 */
function pantallaSonidos(guildId, pagina = 0, filtro = {}) {
    const f = { categoria: filtro.categoria || "", orden: ordenValido(filtro.orden) };
    const hayCategorias = ajustes.categorias(guildId).length > 0;
    const porPagina = hayCategorias ? POR_PAGINA_CON_CATEGORIAS : POR_PAGINA;
    const lista = ordenados(guildId, f);
    const paginas = Math.max(1, Math.ceil(lista.length / porPagina));
    const p = Math.min(Math.max(0, Number(pagina) || 0), paginas - 1);
    const embed = new EmbedBuilder().setTitle("🔊 Sonidos").setColor(0x3498db).setDescription(descripcion(lista.length, f.categoria));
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
            .setLabel(`${restringidos.has(s.id) ? "🔒" : "🔊"} ${s.nombre}`.slice(0, 80))
            .setStyle(sonando.has(s.id) ? ButtonStyle.Primary : ButtonStyle.Secondary),
    );
    const filas = trozos(botones).map((grupo) => new ActionRowBuilder().addComponents(...grupo));
    if (hayCategorias) filas.unshift(menuCategorias(guildId, f));
    // Sin ningún sonido en el servidor no hay nada que controlar: solo las opciones, para proponer uno.
    filas.push(lista.length || f.categoria ? filaControles(f, p, paginas) : new ActionRowBuilder().addComponents(botonOpciones()));
    return { content: "", embeds: [embed], components: filas };
}

module.exports = { pantallaSonidos, POR_PAGINA, POR_PAGINA_CON_CATEGORIAS, TODAS };
