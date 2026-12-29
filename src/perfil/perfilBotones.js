// Ayudas de los botones de /perfil (#1257): de qué página, secretos o filtro viene un botón de logros o
// rankings, el nombre visible de una persona para el título de las pantallas y abrir una sección de Economía o Perfil.
const { MessageFlags } = require("discord.js");
const { actualizar } = require("./respuestaV2");
const logrosPanel = require("../paneles/perfil/logros");
const vitrinaPanel = require("../paneles/perfil/vitrina");
const rankingsPanel = require("../paneles/perfil/rankings");
const pasePanel = require("../paneles/pase");
const avisosPanel = require("../paneles/avisos");
const equiposPanel = require("../paneles/perfil/equipos");
const cumplePanel = require("../paneles/perfil/cumple");
const tarjetaPanel = require("../paneles/perfil/tarjeta");
const recordsPanel = require("../paneles/perfil/records");
const negociosPanel = require("../paneles/negocios");
const seguroPanel = require("../paneles/seguroAntirrobo");
const depositoPanel = require("../paneles/deposito");
const limitePanel = require("../paneles/limitePerdidas");
const encargosPanel = require("../paneles/encargos");
const invitacionesPanel = require("../paneles/invitaciones");
const { seccionAbierta } = require("../paneles/perfil/perfilSecciones");

const EXPLICACIONES = {
    recordsinfo: recordsPanel.EXPLICACION,
    logrosinfo: logrosPanel.EXPLICACION,
    vitrinainfo: vitrinaPanel.EXPLICACION,
    avisosinfo: avisosPanel.EXPLICACION,
    equiposinfo: equiposPanel.EXPLICACION,
    cumpleinfo: cumplePanel.EXPLICACION,
    tarjetainfo: tarjetaPanel.EXPLICACION,
    negociosinfo: negociosPanel.EXPLICACION,
    seguroinfo: seguroPanel.EXPLICACION,
    depositoinfo: depositoPanel.EXPLICACION,
    limiteinfo: limitePanel.EXPLICACION,
    encargosinfo: encargosPanel.EXPLICACION,
    invitacionesinfo: invitacionesPanel.EXPLICACION,
};

/** ℹ️ de Logros, Vitrina, Rankings, Pase, Avisos, Equipos, Cumpleaños y Tarjeta: explicación privada. */
async function atenderInfo(interaction, accion, parts = []) {
    let explicacion = EXPLICACIONES[accion];
    if (!explicacion && accion === "rankinfo") {
        explicacion = rankingsPanel.explicacionRanking(parts[4], interaction.guildId);
    }
    if (!explicacion && accion === "paseinfo") {
        explicacion = pasePanel.explicacionDe(parts[2]);
    }
    if (!explicacion) return false;
    await interaction.reply({ content: explicacion, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
    return true;
}

async function atenderSeccionEconomia(interaction, parts, userId, targetId, pantalla) {
    const seccion = parts[4] || null;
    await actualizar(interaction, () => pantalla(interaction, "eco", userId, targetId, { seccion }));
}

async function atenderSeccionPerfil(interaction, parts, userId, targetId, pantalla) {
    const abierta = seccionAbierta(parts[4] || null);
    await actualizar(interaction, () => pantalla(interaction, "perfil", userId, targetId, { abierta }));
}

function extraDeBoton(accion, parts) {
    if (accion === "logros") {
        return {
            page: Math.max(0, parseInt(parts[4], 10) || 0),
            secretos: parts[5] === "1",
            filtro: parts[6] && parts[6] !== "tab" ? parts[6] : "todos",
        };
    }
    if (accion === "rank") return { tipo: parts[4], page: Math.max(0, parseInt(parts[5], 10) || 0) };
    return {};
}

async function nombreDe(interaction, userId) {
    if (userId === interaction.user.id) return interaction.user.username;
    const member = interaction.guild?.members?.cache?.get(userId) || (await interaction.guild?.members?.fetch?.(userId).catch(() => null));
    return member?.user?.username || (await interaction.client?.users?.fetch?.(userId).catch(() => null))?.username || userId;
}

module.exports = { extraDeBoton, nombreDe, atenderInfo, atenderSeccionEconomia, atenderSeccionPerfil };
