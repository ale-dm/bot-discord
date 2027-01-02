// 🎯 Config Global → 🤖 Duende → 🎯 Probabilidad por canal (#670 y #1354): ajusta la probabilidad de que el Duende
// conteste sin que le hablen en cada canal (0-100 %) o quita el ajuste para que vuelva a la probabilidad global. La
// pantalla sale en Components V2 con una fila por canal ajustado y su ➖ Quitar, paginada; los formularios vuelven a la
// página del canal que cambiaron y responden al origen como antes (o en privado si no vienen de un mensaje).
const { ButtonStyle, MessageFlags } = require("discord.js");
const guildSettings = require("../../systems/guildSettings");
const probabilidadCanal = require("../../systems/duende/probabilidadCanal");
const { DUENDE_TEXT_REPLY_PROB, DUENDE_ACTIVE_TEXT_REPLY_PROB, DUENDE_ACTIVE_WINDOW_MS } = require("../../systems/duende/config");
const { modalConCampos, canalElegido } = require("../common");
const { guardarAuditado } = require("./guardar");
const {
    pantallaAdmin,
    responderPantallaAdmin,
    vieneDeMensaje,
    boton,
    fila,
    filaBotones,
    filaPaginasTexto,
    paginarFilasAdmin,
    paginaDeItemAdmin,
    textoFilaAdmin,
} = require("../pantallaAdmin");

const PAGINAS_PROB = "paneladmin_cfg_duende_prob_p_";
const PREFIJO_QUITAR_FILA = "paneladmin_cfg_duende_prob_row_";
const MAX_POR_PAGINA = 6; // con cabecera, aviso y 3 filas de botones cabe en 40 componentes
const PRESUPUESTO_LISTA = 2200;
const pct = (prob) => `${Math.round(prob * 100)} %`;
const minutos = Math.round(DUENDE_ACTIVE_WINDOW_MS / 60000);
const gremioDe = (interaction) => interaction.guild?.name || "";
const INTRO_PROBABILIDAD =
    `Sin ajuste, el Duende usa la probabilidad global: **${pct(DUENDE_TEXT_REPLY_PROB)}** para cualquier mensaje y ` +
    `**${pct(DUENDE_ACTIVE_TEXT_REPLY_PROB)}** durante los ${minutos} min de conversación activa.\n` +
    "Un ajuste **N %** sustituye a la global en ese canal; en conversación activa vale la mayor entre N y la activa. " +
    "**0 %** solo contesta si le hablan (mención o «duende»), sin ventana activa, reacciones, intervenciones ni mensajes espontáneos.";

const lineaCanal = (e) => `• <#${e.canalId}> — **${e.porcentaje} %**${e.porcentaje === 0 ? " (solo si le hablan)" : ""}`;

/** La lista de canales ajustados, sin recortes (para quien la quiera como texto suelto). */
const listaCanales = (entradas) =>
    entradas.length ? entradas.map(lineaCanal).join("\n") : "Ninguno: todos los canales usan la probabilidad global.";

const canalBorrado = (guild, canalId) => {
    const cache = guild?.channels?.cache;
    if (!cache || typeof cache.has !== "function") return false;
    if (typeof cache.size === "number" && cache.size === 0) return false;
    return !cache.has(canalId);
};

/** Titular y resumen de una fila: canal, porcentaje y aviso si ya no existe en el servidor. */
function datosEntrada(e, guild) {
    const resumen = [`**${e.porcentaje} %**${e.porcentaje === 0 ? " (solo si le hablan)" : ""}`];
    if (canalBorrado(guild, e.canalId)) resumen.push("El canal ya no existe en el servidor");
    return { titulo: `🎯 <#${e.canalId}>`, resumen };
}

const textoFilaProb = (e, guild) => textoFilaAdmin(datosEntrada(e, guild));
const opcionesPagina = (guild) => ({
    tamano: MAX_POR_PAGINA,
    presupuesto: PRESUPUESTO_LISTA,
    textoDe: (e) => textoFilaProb(e, guild),
});

const filaEntrada = (e, guild) => {
    const { titulo, resumen } = datosEntrada(e, guild);
    return fila({
        titulo,
        resumen,
        boton: boton(`${PREFIJO_QUITAR_FILA}${e.canalId}`, "➖ Quitar", ButtonStyle.Secondary),
    });
};

/** Pantalla V2 de probabilidad por canal: filas con su acción, paginadas y con vuelta a Duende y Config Global. */
function buildProbabilidadCanalPanel(guildId, pagina = 0, { gremio = "", aviso = "", guild = null } = {}) {
    const entradas = probabilidadCanal.listar(guildId);
    const pag = paginarFilasAdmin(entradas, pagina, opcionesPagina(guild));
    const bloques = [
        aviso,
        INTRO_PROBABILIDAD,
        `**Canales ajustados (${entradas.length})**`,
        ...(entradas.length ? [] : ["Ninguno: todos los canales usan la probabilidad global."]),
    ].filter(Boolean);
    const filas = [
        filaBotones(
            boton("paneladmin_cfg_duende_prob_set", "➕ Ajustar canal", ButtonStyle.Primary),
            boton("paneladmin_cfg_duende_prob_remove", "🗑️ Quitar ajuste", ButtonStyle.Danger),
        ),
        filaBotones(
            boton("paneladmin_cfg_duende", "◀ Duende", ButtonStyle.Secondary),
            boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS_PROB, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🎯 Probabilidad por canal",
        tituloDibujo: "PROBABILIDAD POR CANAL",
        detalle: "Cuánto contesta el Duende sin que le hablen en cada canal",
        gremio,
        bloques,
        elementos: pag.items.map((e) => filaEntrada(e, guild)),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Abre la pantalla de probabilidad editando el panel, con su cabecera dibujada. */
async function mostrarPanel(interaction, pagina = 0) {
    await responderPantallaAdmin(
        interaction,
        () =>
            buildProbabilidadCanalPanel(interaction.guildId, pagina, {
                gremio: gremioDe(interaction),
                guild: interaction.guild || null,
            }),
        { edicion: true },
    );
    return true;
}

async function accionProbabilidad(interaction) {
    return mostrarPanel(interaction, 0);
}

async function accionAjustar(interaction) {
    await interaction.showModal(
        modalConCampos("paneladmin_cfg_duende_prob_set_modal", "Probabilidad en un canal", [
            { id: "canal", label: "Canal", tipo: "canal" },
            { id: "porcentaje", label: "Porcentaje (0 a 100)", placeholder: "0 = solo si le hablan", maxLength: 3 },
        ]),
    );
    return true;
}

async function accionQuitar(interaction) {
    await interaction.showModal(
        modalConCampos("paneladmin_cfg_duende_prob_remove_modal", "Quitar probabilidad del canal", [
            { id: "canal", label: "Canal (vuelve a la global)", tipo: "canal" },
        ]),
    );
    return true;
}

function leerPorcentaje(texto) {
    const t = String(texto ?? "").trim();
    if (!/^\d{1,3}$/.test(t)) return null;
    const n = Number(t);
    return n >= 0 && n <= 100 ? n : null;
}

/** Responde como `responderAlOrigen`: edita el panel con la página pedida o contesta en privado con el aviso. */
async function responderTrasGuardar(interaction, guildId, content, pagina = 0) {
    const construir = () =>
        buildProbabilidadCanalPanel(guildId, pagina, {
            gremio: gremioDe(interaction),
            guild: interaction.guild || null,
        });
    if (!vieneDeMensaje(interaction)) {
        await interaction.reply({ content, flags: MessageFlags.Ephemeral });
        return true;
    }
    await responderPantallaAdmin(interaction, construir, { edicion: true });
    return true;
}

/** Repinta la pantalla con el aviso en la página indicada (botones de fila). */
async function responderConAviso(interaction, guildId, aviso, pagina = 0) {
    await responderPantallaAdmin(
        interaction,
        () =>
            buildProbabilidadCanalPanel(guildId, pagina, {
                gremio: gremioDe(interaction),
                aviso,
                guild: interaction.guild || null,
            }),
        { edicion: true },
    );
    return true;
}

async function modalAjustar(interaction, id, guildId) {
    const canal = canalElegido(interaction.fields, "canal");
    const porcentaje = leerPorcentaje(interaction.fields.getTextInputValue("porcentaje"));
    if (!canal || !probabilidadCanal.esIdCanal(canal) || porcentaje === null) {
        await interaction.reply({
            content: "❌ Elige un canal y un porcentaje entero de 0 a 100.",
            flags: MessageFlags.Ephemeral,
        });
        return true;
    }
    const actual = guildSettings.getSettings(guildId).duende.canales_probabilidad;
    const nuevo = probabilidadCanal.textoConAjuste(actual, canal, porcentaje);
    guardarAuditado(guildId, interaction.user.id, "settings.duende.canal_prob", { "duende.canales_probabilidad": nuevo });
    const pagina = paginaDeItemAdmin(probabilidadCanal.entradasDeCsv(nuevo), (e) => e.canalId === canal, opcionesPagina(interaction.guild));
    const aviso =
        porcentaje === 0
            ? `✅ En <#${canal}> el Duende solo contestará si le hablan (0 %).`
            : `✅ En <#${canal}> el Duende contestará sin que le hablen con un **${porcentaje} %**.`;
    return responderTrasGuardar(interaction, guildId, aviso, pagina);
}

async function modalQuitar(interaction, id, guildId) {
    const canal = canalElegido(interaction.fields, "canal");
    if (!canal || !probabilidadCanal.esIdCanal(canal)) {
        await interaction.reply({ content: "❌ Elige un canal.", flags: MessageFlags.Ephemeral });
        return true;
    }
    const actual = guildSettings.getSettings(guildId).duende.canales_probabilidad;
    if (probabilidadCanal.porcentajeEnCsv(actual, canal) === null) {
        await interaction.reply({
            content: `❌ <#${canal}> no tiene ajuste: ya usa la probabilidad global.`,
            flags: MessageFlags.Ephemeral,
        });
        return true;
    }
    const antes = probabilidadCanal.entradasDeCsv(actual);
    const pagina = paginaDeItemAdmin(antes, (e) => e.canalId === canal, opcionesPagina(interaction.guild));
    const nuevo = probabilidadCanal.textoSinAjuste(actual, canal);
    guardarAuditado(guildId, interaction.user.id, "settings.duende.canal_prob", { "duende.canales_probabilidad": nuevo });
    return responderTrasGuardar(interaction, guildId, `✅ <#${canal}> vuelve a usar la probabilidad global.`, pagina);
}

/** ➖ Quitar de una fila: quita el ajuste de ese canal y repinta su página con aviso. */
async function quitarFila(interaction, canalId) {
    const guildId = interaction.guildId;
    const antes = probabilidadCanal.listar(guildId);
    const coincide = (e) => e.canalId === String(canalId);
    if (!antes.some(coincide)) {
        const aviso = `❌ <#${canalId}> no tiene ajuste: ya usa la probabilidad global.`;
        return responderConAviso(interaction, guildId, aviso, 0);
    }
    const pagina = paginaDeItemAdmin(antes, coincide, opcionesPagina(interaction.guild));
    const actual = guildSettings.getSettings(guildId).duende.canales_probabilidad;
    const nuevo = probabilidadCanal.textoSinAjuste(actual, canalId);
    guardarAuditado(guildId, interaction.user.id, "settings.duende.canal_prob", { "duende.canales_probabilidad": nuevo });
    return responderConAviso(interaction, guildId, `✅ <#${canalId}> vuelve a usar la probabilidad global.`, pagina);
}

const BOTONES = [
    ["paneladmin_cfg_duende_prob", accionProbabilidad],
    ["paneladmin_cfg_duende_prob_set", accionAjustar],
    ["paneladmin_cfg_duende_prob_remove", accionQuitar],
];
const MODALES = [
    ["paneladmin_cfg_duende_prob_set_modal", modalAjustar],
    ["paneladmin_cfg_duende_prob_remove_modal", modalQuitar],
];

module.exports = {
    PAGINAS_PROB,
    PREFIJO_QUITAR_FILA,
    BOTONES,
    MODALES,
    buildProbabilidadCanalPanel,
    mostrarPanel,
    quitarFila,
    listaCanales,
    modalAjustar,
    modalQuitar,
};
