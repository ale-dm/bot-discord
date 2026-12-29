// 🔔 Botones y desplegables de los avisos por DM (prefijo avisos_): se cargan sin el comando /avisos, que
// desapareció en #998. Conservan su clave de permisos `avisos` en el router, como las salas de /casino, para que
// las restricciones de canal o rol de /avisos sigan valiendo también en los mensajes ya publicados. El origen
// `_sec_avisos` hace que ⚙️ Mis ajustes vuelva a su sección.
const { MessageFlags } = require("discord.js");
const avisosDm = require("../systems/avisosDm");
const { buildAvisos } = require("../paneles/avisos");
const { origenDeId } = require("../paneles/perfil/secciones");
const { actualizar } = require("./respuestaV2");

const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

function alternar(userId, tipo) {
    if (!avisosDm.tipoValido(tipo)) return false;
    const actual = avisosDm.estado(userId).tipos.find((t) => t.id === tipo).activo;
    avisosDm.fijar(userId, tipo, !actual);
    return true;
}

function sinOrigen(id, origen) {
    return origen ? id.slice(0, -String(`_sec_${origen}`).length) : id;
}

module.exports = {
    componentHandlers: [
        { types: ["button"], prefixes: ["avisos_"], method: "handleButton", acl: "avisos" },
        { types: ["stringSelect"], prefixes: ["avisos_"], method: "handleSelect", acl: "avisos" },
    ],

    /** El desplegable: enciende o apaga el aviso elegido y repinta el panel. */
    async handleSelect(client, interaction) {
        const userId = interaction.user.id;
        const origen = origenDeId(interaction.customId, ["avisos"]);
        if (!alternar(userId, interaction.values[0])) return interaction.reply(avisoRapido("❌ Ese aviso ya no existe."));
        return actualizar(interaction, () => buildAvisos(userId, { origen }));
    },

    /** «No molestar» y los botones antiguos avisos_t_<tipo> de los mensajes ya publicados. */
    async handleButton(client, interaction) {
        const userId = interaction.user.id;
        const id = interaction.customId;
        const origen = origenDeId(id, ["avisos"]);
        const base = sinOrigen(id, origen);
        if (base === "avisos_nm") {
            avisosDm.fijarNoMolestar(userId, !avisosDm.noMolestar(userId));
        } else if (base.startsWith("avisos_t_")) {
            if (!alternar(userId, base.slice("avisos_t_".length))) {
                return interaction.reply(avisoRapido("❌ Ese aviso ya no existe."));
            }
        }
        return actualizar(interaction, () => buildAvisos(userId, { origen }));
    },
};
