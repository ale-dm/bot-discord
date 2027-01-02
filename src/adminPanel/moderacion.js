// ⚙️ Config Global → ⚠️ Moderación (#542 y #1358): los ajustes (rol de staff, canal de log, caducidad y umbrales), quién
// tiene strikes vigentes, y consultar el historial de una persona para retirar un strike o limpiarlos todos (con
// confirmación). Todo cambio se audita (familia `moderacion`). Avisar se hace con /avisar; aquí solo se consulta y se
// corrige. La presentación V2 vive en moderacionVista.js.
const moderacion = require("../systems/moderacion");
const guildSettings = require("../systems/guildSettings");
const { modalConCampos, usuarioElegido, rolElegido, canalElegido, auditar } = require("./common");
const { paginaDeId } = require("../paneles/menuPaginado");
const { responderPantallaAdmin, responderFormulario, pantallaConfirmacionAdmin } = require("./pantallaAdmin");
const { PAGINAS_HOME, PAGINAS_PERSONA, buildModeracionHome, buildModeracionPersona } = require("./moderacionVista");

const gremioDe = (interaction) => interaction.guild?.name || "";

const PREFIJO = "paneladmin_mod_";

/** Compatibilidad con la firma de siempre: (guildId, aviso, pagina). */
const buildHome = (guildId, aviso = "", pagina = 0, opciones = {}) => buildModeracionHome(guildId, { aviso, pagina, ...opciones });

/** Compatibilidad con la firma de siempre: (guildId, userId, aviso, pagina). */
const buildPersona = (guildId, userId, aviso = "", pagina = 0, opciones = {}) =>
    buildModeracionPersona(guildId, userId, { aviso, pagina, ...opciones });

function buildConfirmarLimpiar(userId, gremio = "") {
    return pantallaConfirmacionAdmin({
        titulo: "¿Limpiar todos los strikes?",
        detalle: `¿Retirar **todos** los strikes de <@${userId}>? Quedan en el historial como retirados.`,
        confirmarId: `${PREFIJO}limpiarsi_${userId}`,
        confirmarEtiqueta: "✅ Sí, limpiar",
        cancelarId: `${PREFIJO}ver_${userId}`,
        cancelarEtiqueta: "✖️ Cancelar",
        volverId: `${PREFIJO}home`,
        volverEtiqueta: "◀ Moderación",
        gremio,
    });
}

function modalAjustes(guildId) {
    const a = moderacion.ajustes(guildId);
    const umbral = (clave) => String(a.umbrales.find((u) => u.clave === clave).n);
    return modalConCampos(`${PREFIJO}ajustes_modal`, "Umbrales y caducidad", [
        { id: "caducidad", label: "Días que cuenta cada strike", value: String(a.caducidadDias), maxLength: 4 },
        { id: "aviso", label: "Strikes para un aviso serio", value: umbral("aviso"), maxLength: 3 },
        { id: "mute", label: "Strikes para sugerir silenciar 24 h", value: umbral("mute"), maxLength: 3 },
        { id: "expulsion", label: "Strikes para sugerir expulsión", value: umbral("expulsion"), maxLength: 3 },
        { id: "ban", label: "Strikes para sugerir ban", value: umbral("ban"), maxLength: 3 },
    ]);
}

function modalStaff(guildId) {
    const a = moderacion.ajustes(guildId);
    return modalConCampos(`${PREFIJO}staff_modal`, "Staff y canal de log", [
        { id: "rol", label: "Rol de staff (vacío = ninguno)", tipo: "rol", required: false, valor: a.staffRol },
        { id: "canal", label: "Canal de log (vacío = ninguno)", tipo: "canal", required: false, valor: a.canalLog },
    ]);
}

const modalConsultar = () =>
    modalConCampos(`${PREFIJO}consultar_modal`, "Consultar strikes", [{ id: "usuario", label: "Persona", tipo: "usuario" }]);

async function mostrarHome(interaction, aviso = "", pagina = 0) {
    await responderPantallaAdmin(
        interaction,
        () => buildModeracionHome(interaction.guildId, { aviso, pagina, gremio: gremioDe(interaction) }),
        { edicion: true },
    );
}

async function mostrarPersona(interaction, userId, aviso = "", pagina = 0) {
    await responderPantallaAdmin(
        interaction,
        () => buildModeracionPersona(interaction.guildId, userId, { aviso, pagina, gremio: gremioDe(interaction) }),
        { edicion: true },
    );
}

const avisoHome = (interaction, aviso) =>
    responderFormulario(interaction, () => buildModeracionHome(interaction.guildId, { aviso, gremio: gremioDe(interaction) }));

async function guardarAjustes(interaction) {
    const campo = (id) => interaction.fields.getTextInputValue(id);
    const r = moderacion.validarAjustes({
        caducidad: campo("caducidad"),
        aviso: campo("aviso"),
        mute: campo("mute"),
        expulsion: campo("expulsion"),
        ban: campo("ban"),
    });
    if (!r.ok) return avisoHome(interaction, `❌ ${r.motivo}`);
    const antes = guildSettings.getSettings(interaction.guildId).moderacion;
    for (const [clave, valor] of Object.entries(r.valores)) guildSettings.setSetting(interaction.guildId, `moderacion.${clave}`, valor);
    auditar(interaction, "moderacion.ajustes", {
        antes: Object.fromEntries(Object.keys(r.valores).map((k) => [k, antes[k]])),
        despues: r.valores,
    });
    return avisoHome(interaction, "✅ Umbrales y caducidad guardados.");
}

async function guardarStaff(interaction) {
    const rol = rolElegido(interaction.fields, "rol");
    const canal = canalElegido(interaction.fields, "canal");
    guildSettings.setSetting(interaction.guildId, "moderacion.staff_rol", rol);
    guildSettings.setSetting(interaction.guildId, "moderacion.canal_log", canal);
    auditar(interaction, "moderacion.staff", { staffRol: rol || null, canalLog: canal || null });
    return avisoHome(interaction, "✅ Staff y canal de log guardados.");
}

/** Botones de ⚠️ Moderación. Devuelve false si no es suyo. */
async function handleModeracionButton(interaction) {
    const id = interaction.customId;
    if (!id.startsWith(PREFIJO)) return false;
    const accion = id.slice(PREFIJO.length);
    const guildId = interaction.guildId;
    const m = /^(ver|limpiar|limpiarsi)_(\w+)$/.exec(accion);
    const mp = /^p_(\w+)_(\d+)$/.exec(accion);
    const paginaHome = paginaDeId(PAGINAS_HOME, id);
    if (accion === "home") await mostrarHome(interaction);
    else if (paginaHome !== null) await mostrarHome(interaction, "", paginaHome);
    else if (mp) await mostrarPersona(interaction, mp[1], "", Number(mp[2]));
    else if (accion === "consultar") await interaction.showModal(modalConsultar());
    else if (accion === "ajustes") await interaction.showModal(modalAjustes(guildId));
    else if (accion === "staff") await interaction.showModal(modalStaff(guildId));
    else if (m?.[1] === "ver") await mostrarPersona(interaction, m[2]);
    else if (m?.[1] === "limpiar")
        await responderPantallaAdmin(interaction, () => buildConfirmarLimpiar(m[2], gremioDe(interaction)), { edicion: true });
    else if (m?.[1] === "limpiarsi") {
        const n = moderacion.limpiar(guildId, m[2], interaction.user.id);
        if (n) auditar(interaction, "moderacion.limpiar", { userId: m[2], retirados: n });
        await mostrarPersona(interaction, m[2], n ? `🧹 Retirados ${n} strikes.` : "No quedaba ninguno.");
    } else return false;
    return true;
}

/** Formularios de ⚠️ Moderación. */
async function handleModeracionModal(interaction) {
    const id = interaction.customId;
    if (id === `${PREFIJO}ajustes_modal`) await guardarAjustes(interaction);
    else if (id === `${PREFIJO}staff_modal`) await guardarStaff(interaction);
    else if (id === `${PREFIJO}consultar_modal`) {
        const userId = usuarioElegido(interaction.fields, "usuario");
        await responderFormulario(interaction, () =>
            userId
                ? buildModeracionPersona(interaction.guildId, userId, { gremio: gremioDe(interaction) })
                : buildModeracionHome(interaction.guildId, { aviso: "❌ Elige a alguien.", gremio: gremioDe(interaction) }),
        );
    } else return false;
    return true;
}

/** El menú para retirar un strike. */
async function handleModeracionSelect(interaction) {
    const m = new RegExp(`^${PREFIJO}retirar_(\\w+)$`).exec(interaction.customId);
    if (!m) return false;
    const s = moderacion.retirar(interaction.guildId, interaction.values[0], interaction.user.id);
    if (s) auditar(interaction, "moderacion.retirar", { id: s.id, userId: s.userId, motivo: s.motivo });
    await mostrarPersona(interaction, m[1], s ? `✖️ Retirado el strike #${s.id}.` : "Ese strike ya estaba retirado.");
    return true;
}

module.exports = {
    PREFIJO,
    PAGINAS_HOME,
    PAGINAS_PERSONA,
    buildHome,
    buildPersona,
    handleModeracionButton,
    handleModeracionModal,
    handleModeracionSelect,
};
