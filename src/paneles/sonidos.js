// 🔊 El panel de sonidos (/sonidos): 4 filas de sonidos (20 por página) y una última fila fija con página, aleatorio,
// parar, MyInstants y ⚙️ Opciones (#828). La vista (página, categoría y orden) viaja en los customId; el panel no guarda estado.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const sonidos = require("../systems/sonidos");
const ajustes = require("../systems/sonidos/ajustes");
const orden = require("../systems/sonidos/orden");
const ultimo = require("./sonidoUltimo");
const { trozos } = require("./filas");

const POR_PAGINA = 20; // cuatro filas de cinco sonidos y una fila fija
const TODAS = "*";
const NUEVO_MS = 36 * 60 * 60 * 1000;
const PANEL_ANTIGUO = "Este panel es antiguo. Abre /sonidos de nuevo para ver el panel actual.";

/** 🔒 si es solo para algunos roles, 🆕 sus primeras 36 horas (#759), y si no 🔊. */
const icono = (s, restringidos) => (restringidos.has(s.id) ? "🔒" : Date.now() - s.creado_en < NUEVO_MS ? "🆕" : "🔊");

/** Los órdenes del panel, en el ciclo del botón: `texto` va al pie y `boton` es la etiqueta para pasar a ese orden. */
const ORDENES = {
    nombre: { texto: "por nombre", boton: "🔤 Por nombre", siguiente: "usados" },
    usados: { texto: "más usados primero", boton: "🔥 Por uso", siguiente: "fecha" },
    fecha: { texto: "más nuevos primero", boton: "📅 Por fecha", siguiente: "nombre" },
};
const ordenValido = (o) => (Object.hasOwn(ORDENES, o) ? o : "nombre");

function ordenados(guildId, filtro) {
    const lista = sonidos.listar(guildId, { categoria: filtro.categoria });
    if (filtro.orden === "nombre") return lista;
    if (filtro.orden === "fecha") return lista.sort((a, b) => b.creado_en - a.creado_en || b.id - a.id);
    return orden.ordenar(guildId, lista);
}

/** El filtro en el customId: vacío si es el de siempre (sin categoría y por nombre). */
const sufijo = ({ categoria, orden: o }) => (categoria || o !== "nombre" ? `|${categoria}|${o}` : "");

const boton = (id, texto, estilo = ButtonStyle.Secondary) => new ButtonBuilder().setCustomId(id).setLabel(texto).setStyle(estilo);

/** La vista en un customId: `<página>|<categoría>|<orden>`. */
const estado = (filtro, p) => `${p}|${filtro.categoria}|${filtro.orden}`;

/** La última fila, siempre igual: la página (si hay más de una), aleatorio, parar, MyInstants y ⚙️ Opciones. */
function filaFija(filtro, p, paginas) {
    const botones = [];
    if (paginas > 1) botones.push(boton(`sonido_pagina_${(p + 1) % paginas}${sufijo(filtro)}`, `${p + 1}/${paginas} ▸`));
    botones.push(
        boton("sonido_azar", "🎲 Aleatorio", ButtonStyle.Success),
        boton("sonido_parar", "⏹️ Parar"),
        boton(`sonido_mi_abrir|${estado(filtro, p)}`, "🔎 MyInstants"),
        boton(`sonido_menu|${estado(filtro, p)}`, "⚙️ Opciones", ButtonStyle.Primary),
    );
    return new ActionRowBuilder().addComponents(...botones);
}

const idDe = (c) => String(c.customId ?? c.custom_id ?? c.data?.custom_id ?? "");
const idsDe = (componentes = []) => componentes.flatMap((fila) => (fila.components ?? []).map((c) => idDe(c)));

function leerMenu(ids) {
    const id = ids.find((x) => x.startsWith("sonido_menu|"));
    if (!id) return null;
    const [, p, categoria = "", o] = id.split("|");
    return { pagina: Number(p) || 0, categoria, orden: ordenValido(o) };
}

/** MyInstants (#830): la vista está en `sonido_mi_volver`. */
function leerMiVolver(ids) {
    const id = ids.find((x) => x.startsWith("sonido_mi_volver|"));
    if (!id) return null;
    const [, p, categoria = "", o] = id.split("|");
    return { pagina: Number(p) || 0, categoria, orden: ordenValido(o) };
}

/** Paneles publicados antes de #828: la vista está en el botón `sonido_fila`. */
function leerAntiguo(ids) {
    const id = ids.find((x) => x.startsWith("sonido_fila|"));
    if (!id) return null;
    const [, , p, categoria = "", o] = id.split("|");
    return { pagina: Number(p) || 0, categoria, orden: ordenValido(o) };
}

/** Si no queda menú (por ejemplo, un panel sin sonidos muy antiguo), al menos conserva categoría y orden de la página. */
function leerPagina(ids) {
    const id = ids.find((x) => /^sonido_pagina_\d+(?:\||$)/.test(x));
    if (!id) return null;
    const [, , categoria = "", o] = /^sonido_pagina_(\d+)(?:\|([^|]*)\|([^|]*))?$/.exec(id) ?? [];
    return { pagina: 0, categoria, orden: ordenValido(o) };
}

/** La vista de un panel ya publicado, leída de sus botones: { pagina, categoria, orden }. */
function leerVista(componentes = []) {
    const ids = idsDe(componentes);
    return leerMenu(ids) ?? leerMiVolver(ids) ?? leerAntiguo(ids) ?? leerPagina(ids) ?? { pagina: 0, categoria: "", orden: "nombre" };
}

function descripcion(total, categoria) {
    if (total) return "Pulsa uno: suena en el canal donde esté el bot (con /conectar), o entra a tu canal, lo toca y se sale.";
    if (categoria) return `No hay sonidos en la categoría «${categoria}». Elige otra en ⚙️ Opciones.`;
    return "Todavía no hay sonidos. Un admin puede añadirlos desde /paneladmin → 🔊 Sonidos.";
}

/**
 * La pantalla de /sonidos. `filtro` = { categoria, orden }: sin categoría salen todos; sin orden, por nombre.
 * Un sonido con roles asignados lleva 🔒 (quien no tiene el rol recibe un aviso al pulsarlo).
 */
function pantallaSonidos(guildId, pagina = 0, filtro = {}) {
    const f = { categoria: filtro.categoria || "", orden: ordenValido(filtro.orden) };
    const lista = ordenados(guildId, f);
    const paginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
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
    const botones = lista.slice(p * POR_PAGINA, (p + 1) * POR_PAGINA).map((s) =>
        new ButtonBuilder()
            .setCustomId(`sonido_play_${s.id}`)
            .setLabel(`${icono(s, restringidos)} ${s.nombre}`.slice(0, 80))
            .setStyle(sonando.has(s.id) ? ButtonStyle.Primary : ButtonStyle.Secondary),
    );
    const filas = trozos(botones).map((grupo) => new ActionRowBuilder().addComponents(...grupo));
    filas.push(filaFija(f, p, paginas));
    return { content: "", embeds: [embed], components: filas };
}

module.exports = { pantallaSonidos, leerVista, POR_PAGINA, TODAS, ORDENES, PANEL_ANTIGUO };
