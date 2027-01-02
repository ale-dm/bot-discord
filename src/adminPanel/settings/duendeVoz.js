// 🔊 Config Global → 🤖 Duende → voz global del Duende y de /voz: 🔊 Voz (formulario con voz, velocidad, tono y volumen)
// y ▶️ Escuchar (una muestra con lo guardado). Cada personalidad puede cambiarla en /duende → 🎭 Personalidad.
const vozAjustes = require("../../systems/duende/vozAjustes");
const { enviarMuestra } = require("../../services/vozMuestra");
const { modalConCampos, opcionElegida } = require("../common");
const { guardarAuditado } = require("./guardar");
const { buildDuendePanel, responderAlOrigenDuende } = require("./duendeVista");

// 🔊 La voz global del Duende y de /voz (systems/duende/vozAjustes.js).
async function accionDuendeVoz(interaction, id, guildId) {
    await interaction.showModal(
        modalConCampos("paneladmin_cfg_duende_voz_modal", "Voz del Duende", vozAjustes.camposFormulario(vozAjustes.vozGlobal(guildId))),
    );
    return true;
}

async function accionDuendeVozMuestra(interaction, id, guildId) {
    const ajustes = vozAjustes.vozGlobal(guildId);
    return enviarMuestra(interaction, ajustes, `🔊 Voz global (${vozAjustes.describir(ajustes)})`);
}

// 🔊 Voz global: lo elegido en los cuatro desplegables (systems/duende/vozAjustes.js valida cada uno).
async function modalDuendeVoz(interaction, id, guildId) {
    const a = vozAjustes.leerElegido(
        Object.fromEntries(["voz", "velocidad", "tono", "volumen"].map((c) => [c, opcionElegida(interaction.fields, c)])),
    );
    guardarAuditado(guildId, interaction.user.id, "settings.duende.voz", {
        "duende.voz": a.voz || "",
        "duende.voz_velocidad": a.velocidad ?? 0,
        "duende.voz_tono": a.tono ?? 0,
        "duende.voz_volumen": a.volumen ?? 0,
    });
    await responderAlOrigenDuende(
        interaction,
        () => buildDuendePanel(guildId, { gremio: interaction.guild?.name || "" }),
        "✅ Voz del Duende actualizada.",
    );
    return true;
}

const BOTONES = [
    ["paneladmin_cfg_duende_voz", accionDuendeVoz],
    ["paneladmin_cfg_duende_voz_muestra", accionDuendeVozMuestra],
];

module.exports = { BOTONES, accionDuendeVoz, accionDuendeVozMuestra, modalDuendeVoz };
