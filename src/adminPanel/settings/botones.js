const guildSettings = require("../../systems/guildSettings");
const adminAudit = require("../../systems/adminAudit");
const { guardarAuditado } = require("./guardar");
const duendeVoz = require("./duendeVoz");
const duendeDiccionario = require("./duendeDiccionario");
const probabilidadCanal = require("./probabilidadCanal");
const { simpleModal, modalConCampos, SI_NO_NUMERICO } = require("../common");
const { buildEconomiaPanel, abrirModalSeguro, abrirModalDeposito } = require("./economia");
const { buildAutorolesPanel, abrirModalAnadir, abrirModalQuitar } = require("./autoroles");
const {
    accionSorteos,
    accionSorteosNew,
    accionSorteosReq,
    accionSorteosOk,
    accionSorteosCancel,
    accionSorteosCancelarUno,
} = require("./sorteosAcciones");

// Las horas de 0 a 23 (Madrid) en un desplegable.
const HORAS = Array.from({ length: 24 }, (_, h) => ({ label: `${String(h).padStart(2, "0")}:00`, value: String(h) }));
const {
    buildConfigHome,
    buildDuendePanel,
    buildCriptoPanel,
    buildCasinoPanel,
    buildTiendaPanel,
    buildAclPanel,
    buildLogrosPanel,
    buildEventosPanel,
} = require("./vistas");

async function accionEventos(interaction, id, guildId) {
    await interaction.update(buildEventosPanel(guildId));
    return true;
}

async function accionEventosXp(interaction, id, guildId) {
    const { xp } = guildSettings.getSettings(guildId).eventos;
    await interaction.showModal(
        modalConCampos("paneladmin_cfg_eventos_xp_modal", "Happy hour de XP", [
            { id: "activo", label: "Happy hour activa", tipo: "radio", opciones: SI_NO_NUMERICO, valor: xp.activo ? "1" : "0" },
            { id: "mult", label: "Multiplicador de XP (1 a 5, p. ej. 2)", value: String(xp.mult) },
            { id: "desde", label: "Desde la hora (Madrid)", tipo: "opciones", opciones: HORAS, valor: String(xp.desde) },
            { id: "hasta", label: "Hasta la hora (Madrid)", tipo: "opciones", opciones: HORAS, valor: String(xp.hasta) },
        ]),
    );
    return true;
}

async function accionEventosCasino(interaction, id, guildId) {
    const { casino } = guildSettings.getSettings(guildId).eventos;
    await interaction.showModal(
        modalConCampos("paneladmin_cfg_eventos_casino_modal", "Fin de semana del casino", [
            { id: "activo", label: "Fin de semana activo", tipo: "radio", opciones: SI_NO_NUMERICO, valor: casino.activo ? "1" : "0" },
            { id: "pct", label: "Premios en % (100 a 300, p. ej. 150)", value: String(casino.pct) },
        ]),
    );
    return true;
}

async function accionHome(interaction, id, guildId) {
    await interaction.update(buildConfigHome(guildId));
    return true;
}

/** 🛠️ Enciende o apaga el modo mantenimiento (#425) y vuelve a pintar Config Global. */
async function accionMantenimiento(interaction, id, guildId) {
    const activar = !guildSettings.getSettings(guildId).mantenimiento.activo;
    guardarAuditado(guildId, interaction.user.id, activar ? "mantenimiento.activar" : "mantenimiento.desactivar", {
        "mantenimiento.activo": activar,
    });
    await interaction.update(buildConfigHome(guildId));
    return true;
}

async function accionMantenimientoMensaje(interaction, id, guildId) {
    await interaction.showModal(
        simpleModal("paneladmin_cfg_mantenimiento_modal", "Mensaje de mantenimiento", [
            {
                id: "mensaje",
                label: "Lo que ven los demás mientras dura",
                value: guildSettings.getSettings(guildId).mantenimiento.mensaje,
                paragraph: true,
                maxLength: 300,
            },
        ]),
    );
    return true;
}

async function accionDuende(interaction, id, guildId) {
    await interaction.update(buildDuendePanel(guildId));
    return true;
}

async function accionCripto(interaction, id, guildId) {
    await interaction.update(buildCriptoPanel(guildId));
    return true;
}

async function accionCasino(interaction, id, guildId) {
    await interaction.update(buildCasinoPanel(guildId));
    return true;
}

async function accionTienda(interaction, id, guildId) {
    await interaction.update(buildTiendaPanel(guildId));
    return true;
}

async function accionAcl(interaction, id, guildId) {
    await interaction.update(buildAclPanel(guildId));
    return true;
}

async function accionLogros(interaction, id, guildId) {
    await interaction.update(buildLogrosPanel(guildId));
    return true;
}

async function accionDuendeEdit(interaction, id, guildId) {
    const d = guildSettings.getSettings(guildId).duende;
    const modal = simpleModal("paneladmin_cfg_duende_modal", "Duende IA", [
        { id: "model", label: "Modelo (vacío = default)", required: false, value: d.model || "" },
        { id: "temperature", label: "Temperatura (0-2)", required: true, value: String(d.temperature) },
        { id: "history", label: "Límite historial", required: true, value: String(d.history_limit) },
    ]);
    await interaction.showModal(modal);
    return true;
}

async function accionDuendeChannel(interaction, id, guildId) {
    const d = guildSettings.getSettings(guildId).duende;
    const modal = modalConCampos("paneladmin_cfg_duende_channel_modal", "Canal Duende", [
        { id: "channel", label: "Canal permitido (vacío = cualquiera)", tipo: "canal", required: false, valor: d.allowed_channel_id || "" },
    ]);
    await interaction.showModal(modal);
    return true;
}

async function accionDuendeTono(interaction, id, guildId) {
    const d = guildSettings.getSettings(guildId).duende;
    await interaction.showModal(
        modalConCampos("paneladmin_cfg_duende_tono_modal", "Tono del Duende", [
            {
                id: "activa",
                label: "Más borde de madrugada",
                tipo: "radio",
                opciones: SI_NO_NUMERICO,
                valor: d.madrugada_activa ? "1" : "0",
            },
            { id: "desde", label: "Madrugada desde", tipo: "opciones", opciones: HORAS, valor: String(d.madrugada_desde) },
            { id: "hasta", label: "Madrugada hasta", tipo: "opciones", opciones: HORAS, valor: String(d.madrugada_hasta) },
            {
                id: "formales",
                label: "Canales formales",
                tipo: "canal",
                multiple: true,
                required: false,
                valores: guildSettings.parseCsvIds(d.canales_formales || ""),
            },
        ]),
    );
    return true;
}

async function accionDuendeEspontaneo(interaction, id, guildId) {
    const d = guildSettings.getSettings(guildId).duende;
    const modal = modalConCampos("paneladmin_cfg_duende_espontaneo_modal", "Duende: mensajes solos", [
        {
            id: "enabled",
            label: "Mensajes solos activos",
            tipo: "radio",
            opciones: SI_NO_NUMERICO,
            valor: d.espontaneo_enabled ? "1" : "0",
        },
        { id: "channel", label: "Canal (vacío = no sale ninguno)", tipo: "canal", required: false, valor: d.espontaneo_channel_id || "" },
    ]);
    await interaction.showModal(modal);
    return true;
}

async function accionCriptoMarket(interaction, id, guildId) {
    const c = guildSettings.getSettings(guildId).cripto;
    const modal = modalConCampos("paneladmin_cfg_cripto_market_modal", "Cripto: comisiones y avisos", [
        { id: "feeBuy", label: "Fee compra %", value: String(c.fee_buy_pct) },
        { id: "feeSell", label: "Fee venta %", value: String(c.fee_sell_pct) },
        { id: "impacto", label: "Impacto máx. por operación % (0 = sin tope)", value: String(c.max_impacto_pct || 0) },
        { id: "canal", label: "Canal de anuncios de eventos", tipo: "canal", required: false, valor: c.eventos_canal || "" },
    ]);
    await interaction.showModal(modal);
    return true;
}

async function accionCriptoLimits(interaction, id, guildId) {
    const c = guildSettings.getSettings(guildId).cripto;
    const modal = simpleModal("paneladmin_cfg_cripto_limits_modal", "Cripto: Límites", [
        { id: "minBuy", label: "Compra mínima", value: String(c.min_buy) },
        { id: "maxBuy", label: "Compra máxima", value: String(c.max_buy) },
        { id: "buyCd", label: "Cooldown compra (s)", value: String(c.cooldown_buy_sec) },
        { id: "minSell", label: "Venta mínima", value: String(c.min_sell) },
        { id: "maxSell", label: "Venta máxima", value: String(c.max_sell) },
    ]);
    await interaction.showModal(modal);
    return true;
}

/** Pausa o reanuda las compras y ventas de TTCL (#453) y vuelve a pintar el panel con el estado nuevo. */
async function accionCriptoPausa(interaction, id, guildId) {
    const pausar = !guildSettings.getSettings(guildId).cripto.pausa;
    guildSettings.setSetting(guildId, "cripto.pausa", pausar);
    adminAudit.logAdminAction({
        guildId,
        actorId: interaction.user.id,
        action: pausar ? "settings.cripto.pausar" : "settings.cripto.reanudar",
    });
    await interaction.update(buildCriptoPanel(guildId));
    return true;
}

async function accionCasinoLimits(interaction, id, guildId) {
    const c = guildSettings.getSettings(guildId).casino;
    const modal = simpleModal("paneladmin_cfg_casino_limits_modal", "Casino: Límites", [
        { id: "min", label: "Apuesta mínima", value: String(c.min_bet) },
        { id: "max", label: "Apuesta máxima", value: String(c.max_bet) },
        { id: "cooldown", label: "Cooldown global (s)", value: String(c.global_cooldown_sec) },
        { id: "daily", label: "Límite diario (0 sin límite)", value: String(c.daily_limit) },
    ]);
    await interaction.showModal(modal);
    return true;
}

async function accionCasinoRtp(interaction, id, guildId) {
    const c = guildSettings.getSettings(guildId).casino;
    const modal = simpleModal("paneladmin_cfg_casino_rtp_modal", "Casino: RTP", [
        { id: "bj", label: "Blackjack RTP %", value: String(c.rtp_blackjack) },
        { id: "slots", label: "Tragaperras RTP %", value: String(c.rtp_tragaperras) },
        { id: "ruleta", label: "Ruleta RTP %", value: String(c.rtp_ruleta) },
        { id: "adivinar", label: "Adivinar RTP %", value: String(c.rtp_adivinar) },
        { id: "rasca", label: "Rasca y gana RTP %", value: String(c.rtp_rasca) },
    ]);
    await interaction.showModal(modal);
    return true;
}

// Los juegos del casino en los formularios de tope y cooldown por juego (#460, #461): id del campo → juego.
const CAMPOS_JUEGO = [
    ["bj", "blackjack", "Blackjack"],
    ["slots", "tragaperras", "Tragaperras"],
    ["ruleta", "ruleta", "Ruleta"],
    ["ppt", "ppt", "Piedra, papel o tijera"],
    ["adivinar", "adivinar", "Adivinar la carta"],
];

async function accionCasinoTopes(interaction, id, guildId) {
    const c = guildSettings.getSettings(guildId).casino;
    const modal = simpleModal(
        "paneladmin_cfg_casino_topes_modal",
        "Casino: tope de apuesta por juego",
        CAMPOS_JUEGO.map(([campo, juego, nombre]) => ({
            id: campo,
            label: `${nombre} (0 = el general)`.slice(0, 45),
            value: String(c[`max_bet_${juego}`] || 0),
        })),
    );
    await interaction.showModal(modal);
    return true;
}

async function accionCasinoEsperas(interaction, id, guildId) {
    const c = guildSettings.getSettings(guildId).casino;
    const modal = simpleModal(
        "paneladmin_cfg_casino_esperas_modal",
        "Casino: cooldown por juego (s)",
        CAMPOS_JUEGO.map(([campo, juego, nombre]) => ({
            id: campo,
            label: `${nombre} (0 = el global)`.slice(0, 45),
            value: String(c[`cooldown_sec_${juego}`] || 0),
        })),
    );
    await interaction.showModal(modal);
    return true;
}

async function accionTiendaEdit(interaction, id, guildId) {
    const t = guildSettings.getSettings(guildId).tienda;
    const modal = modalConCampos("paneladmin_cfg_tienda_modal", "Tienda", [
        { id: "enabled", label: "Tienda activa", tipo: "radio", opciones: SI_NO_NUMERICO, valor: t.enabled ? "1" : "0" },
        { id: "buyCd", label: "Cooldown compra (s)", value: String(t.buy_cooldown_sec) },
        { id: "daily", label: "Límite diario (0 sin límite)", value: String(t.daily_limit) },
        { id: "channel", label: "Canal de notificaciones", tipo: "canal", required: false, valor: t.notif_channel_id || "" },
    ]);
    await interaction.showModal(modal);
    return true;
}

async function accionAclEdit(interaction, id, guildId) {
    const modal = modalConCampos("paneladmin_cfg_acl_modal", "ACL comando", [
        { id: "command", label: "Comando o sala (sin /)", value: "" },
        { id: "enabled", label: "Comando habilitado", tipo: "radio", opciones: SI_NO_NUMERICO, valor: "1" },
        { id: "channels", label: "Canales permitidos (vacío = todos)", tipo: "canal", multiple: true, required: false },
        { id: "roles", label: "Roles permitidos (vacío = todos)", tipo: "rol", multiple: true, required: false },
    ]);
    await interaction.showModal(modal);
    return true;
}

async function accionLogrosEdit(interaction, id, guildId) {
    const l = guildSettings.getSettings(guildId).logros;
    const modal = modalConCampos("paneladmin_cfg_logros_modal", "Logros", [
        { id: "enabled", label: "Logros activos", tipo: "radio", opciones: SI_NO_NUMERICO, valor: l.enabled ? "1" : "0" },
        { id: "mult", label: "Multiplicador recompensas", value: String(l.reward_multiplier || 1) },
        { id: "channel", label: "Canal de anuncios", tipo: "canal", required: false, valor: l.notify_channel_id || "" },
        { id: "disabled", label: "Categorías off (csv)", required: false, value: l.disabled_categories || "" },
    ]);
    await interaction.showModal(modal);
    return true;
}

async function accionEconomia(interaction, id, guildId) {
    await interaction.update(buildEconomiaPanel(guildId));
    return true;
}

async function accionAutoroles(interaction, id, guildId) {
    await interaction.update(buildAutorolesPanel(guildId));
    return true;
}

const ACCIONES_BOTON = new Map([
    ["paneladmin_cfg_eventos", accionEventos],
    ["paneladmin_cfg_eventos_xp", accionEventosXp],
    ["paneladmin_cfg_eventos_casino", accionEventosCasino],
    ["paneladmin_cfg_home", accionHome],
    ["paneladmin_cfg_mantenimiento", accionMantenimiento],
    ["paneladmin_cfg_mantenimiento_msg", accionMantenimientoMensaje],
    ["paneladmin_cfg_duende", accionDuende],
    ["paneladmin_cfg_cripto", accionCripto],
    ["paneladmin_cfg_casino", accionCasino],
    ["paneladmin_cfg_tienda", accionTienda],
    ["paneladmin_cfg_economia", accionEconomia],
    ["paneladmin_cfg_economia_seguro_edit", (interaction, id, guildId) => abrirModalSeguro(interaction, guildId)],
    ["paneladmin_cfg_economia_deposito_edit", (interaction, id, guildId) => abrirModalDeposito(interaction, guildId)],
    ["paneladmin_cfg_autoroles", accionAutoroles],
    ["paneladmin_cfg_autoroles_add", (interaction, id, guildId) => abrirModalAnadir(interaction, guildId)],
    ["paneladmin_cfg_autoroles_remove", (interaction, id, guildId) => abrirModalQuitar(interaction, guildId)],
    ["paneladmin_cfg_sorteos", accionSorteos],
    ["paneladmin_cfg_sorteos_new", accionSorteosNew],
    ["paneladmin_cfg_sorteos_draft_req", accionSorteosReq],
    ["paneladmin_cfg_sorteos_draft_ok", accionSorteosOk],
    ["paneladmin_cfg_sorteos_draft_cancel", accionSorteosCancel],
    ["paneladmin_cfg_acl", accionAcl],
    ["paneladmin_cfg_logros", accionLogros],
    ["paneladmin_cfg_duende_edit", accionDuendeEdit],
    ["paneladmin_cfg_duende_channel", accionDuendeChannel],
    ["paneladmin_cfg_duende_tono", accionDuendeTono],
    ...duendeVoz.BOTONES,
    ...duendeDiccionario.BOTONES,
    ...probabilidadCanal.BOTONES,
    ["paneladmin_cfg_duende_espontaneo", accionDuendeEspontaneo],
    ["paneladmin_cfg_cripto_market", accionCriptoMarket],
    ["paneladmin_cfg_cripto_limits", accionCriptoLimits],
    ["paneladmin_cfg_cripto_pausa", accionCriptoPausa],
    ["paneladmin_cfg_casino_limits", accionCasinoLimits],
    ["paneladmin_cfg_casino_rtp", accionCasinoRtp],
    ["paneladmin_cfg_casino_topes", accionCasinoTopes],
    ["paneladmin_cfg_casino_esperas", accionCasinoEsperas],
    ["paneladmin_cfg_tienda_edit", accionTiendaEdit],
    ["paneladmin_cfg_acl_edit", accionAclEdit],
    ["paneladmin_cfg_logros_edit", accionLogrosEdit],
]);

async function handleSettingsButton(interaction) {
    const id = interaction.customId;
    const guildId = interaction.guildId;
    const accion = ACCIONES_BOTON.get(id);
    if (accion) return accion(interaction, id, guildId);
    if (await duendeDiccionario.handleButton(interaction)) return true;
    // Botones con id dinámico: cancelar un sorteo concreto (#541).
    if (id.startsWith("paneladmin_cfg_sorteos_cancel_")) {
        return accionSorteosCancelarUno(interaction, id, guildId, Number(id.replace("paneladmin_cfg_sorteos_cancel_", "")));
    }
    return false;
}

module.exports = {
    accionHome,
    ACCIONES_BOTON,
    handleSettingsButton,
};
