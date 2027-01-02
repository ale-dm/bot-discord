// 🛡️ Vistas V2 de /paneladmin → Pase de batalla (#1368): portada por filas con su botón (estado, topes, XP por
// nivel, canal de anuncios y objetos), selector de canal, prompt de categoría de topes y resultados o errores con
// título corto y detalle. Conserva datos, ids, reglas y auditoría; la lógica vive en pase.js.
const { ActionRowBuilder, ButtonStyle, ChannelSelectMenuBuilder, ChannelType, StringSelectMenuBuilder } = require("discord.js");
const catalogo = require("../repositorios/catalogo");
const { CATEGORIAS, ETIQUETAS, XP_NIVEL_BASE, XP_NIVEL_PASO } = require("../systems/pase/constantes");
const { ajustes } = require("../systems/pase/ajustes");
const { fmtNumero } = require("../core/formato");
const { COLOR_EXITO, pantallaAdmin, pantallaResultadoAdmin, boton, fila, filaBotones } = require("./pantallaAdmin");

const ID_HOME = "paneladmin_pase_home";
const VOLVER_PASE = "◀ Pase";

/** Los objetos por nivel con su nombre actual: "5: Candado · 10: Trampa". */
function textoObjetos(objetos) {
    const lineas = Object.entries(objetos)
        .sort(([a], [b]) => a - b)
        .map(([nivel, id]) => `${nivel}: ${catalogo.objetoPorId(Number(id))?.nombre ?? "(objeto borrado)"}`);
    return lineas.length ? lineas.join(" · ") : "ninguno";
}

const lineasTopes = (cfg) =>
    Object.entries(CATEGORIAS).map(([c, { tope: porDefecto }]) => {
        const cambiado = cfg.topes[c] !== porDefecto;
        return `${ETIQUETAS[c]}: **${fmtNumero(cfg.topes[c])}** XP/día${cambiado ? ` (por defecto ${fmtNumero(porDefecto)})` : ""}`;
    });

const filaEstado = (cfg) =>
    fila({
        titulo: cfg.activo ? "🟢 Pase activo" : "🔴 Pase desactivado",
        resumen: cfg.activo ? "Los jugadores suman XP y ven su sección en /perfil." : "Nadie suma XP y su sección no sale en /perfil.",
        boton: boton(
            "paneladmin_pase_activo",
            cfg.activo ? "⏸️ Desactivar" : "▶️ Activar",
            cfg.activo ? ButtonStyle.Danger : ButtonStyle.Success,
        ),
    });

const filaTopes = (cfg) =>
    fila({
        titulo: "📊 Topes diarios",
        resumen: lineasTopes(cfg),
        boton: boton("paneladmin_pase_topes", "📊 Cambiar un tope", ButtonStyle.Primary),
    });

const filaCurva = (cfg) => {
    const cambiado = cfg.xpBase !== XP_NIVEL_BASE || cfg.xpPaso !== XP_NIVEL_PASO;
    const resumen =
        `${fmtNumero(cfg.xpBase)} el primero y ${fmtNumero(cfg.xpPaso)} más cada vez` +
        `${cambiado ? ` (por defecto ${XP_NIVEL_BASE} y ${XP_NIVEL_PASO})` : ""}`;
    return fila({
        titulo: "📈 XP por nivel",
        resumen,
        boton: boton("paneladmin_pase_curva", "📈 XP por nivel", ButtonStyle.Primary),
    });
};

const filaCanal = (cfg) =>
    fila({
        titulo: "📢 Anuncios de nivel",
        resumen: cfg.canalNivel ? `<#${cfg.canalNivel}>` : "no se anuncian",
    });

const selectorCanal = () =>
    new ActionRowBuilder().addComponents(
        new ChannelSelectMenuBuilder()
            .setCustomId("paneladmin_pase_canal_select")
            .setPlaceholder("Canal de anuncios de nivel (quitar la selección: no anunciar)")
            .setMinValues(0)
            .setMaxValues(1)
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
    );

const filaObjetos = (cfg) =>
    fila({
        titulo: "🎒 Objetos por nivel",
        resumen: textoObjetos(cfg.objetos),
        boton: boton("paneladmin_pase_objetos", "🎒 Objetos", ButtonStyle.Primary),
    });

/** Pantalla V2 de 🛡️ Pase de batalla: estado, topes, XP, canal y objetos, cada cosa en su fila. */
function buildPaseHome(guildId, { aviso = "", gremio = "", sinDibujo = false } = {}) {
    const cfg = ajustes(guildId);
    return pantallaAdmin({
        seccion: "pase",
        titulo: "## 🛡️ Pase de batalla",
        tituloDibujo: "PASE DE BATALLA",
        detalle: "Estado, topes diarios, XP por nivel y objetos",
        gremio,
        sinDibujo,
        bloques: [aviso].filter(Boolean),
        elementos: [filaEstado(cfg), filaTopes(cfg), filaCurva(cfg), filaCanal(cfg), selectorCanal(), filaObjetos(cfg)],
        filas: [
            filaBotones(
                boton(ID_HOME, "🔄 Refrescar", ButtonStyle.Primary),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** Prompt V2 para elegir la categoría cuyo tope diario se cambia. */
function buildPromptCategorias({ gremio = "" } = {}) {
    const menu = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId("paneladmin_pase_tope_sel")
            .setPlaceholder("¿El tope de qué categoría?")
            .addOptions(Object.keys(CATEGORIAS).map((c) => ({ label: ETIQUETAS[c], value: c }))),
    );
    return pantallaAdmin({
        seccion: "pase",
        titulo: "## 📊 Cambiar un tope diario",
        tituloDibujo: "CAMBIAR UN TOPE",
        detalle: "Elige la categoría del pase",
        gremio,
        sinDibujo: true,
        bloques: ["Elige la categoría cuyo tope diario quieres cambiar."],
        filas: [menu, filaBotones(boton(ID_HOME, VOLVER_PASE, ButtonStyle.Secondary))],
    });
}

/** Resultado (o error) de una acción del pase en V2, con título corto, detalle y vuelta a Pase. */
function buildResultadoPase({
    titulo,
    detalle = "",
    color = COLOR_EXITO,
    volverId = ID_HOME,
    volverEtiqueta = VOLVER_PASE,
    gremio = "",
} = {}) {
    return pantallaResultadoAdmin({ titulo, detalle, color, volverId, volverEtiqueta, gremio });
}

module.exports = {
    ID_HOME,
    VOLVER_PASE,
    textoObjetos,
    buildPaseHome,
    buildPromptCategorias,
    buildResultadoPase,
};
