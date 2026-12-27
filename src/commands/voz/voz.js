// 🎙️ /voz (#965, #969): panel público en Components V2 para conectar el bot, leer, ver la cola y abrir los sonidos.
// También atiende los botones conectar_* de mensajes antiguos y del aviso de salida.
const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const usoComandos = require("../../systems/usoComandos");
const acciones = require("../../paneles/voz/acciones");
const { publicar } = require("../../paneles/voz/publicar");
const { IDS, PREFIJO_BOTON, PREFIJO_MODAL, PANEL_ANTIGUO } = require("../../paneles/voz/constantes");

async function registrarUso(interaction, accion) {
    try {
        const r = await accion();
        usoComandos.registrar(interaction.guildId, "voz");
        return r;
    } catch (e) {
        usoComandos.registrar(interaction.guildId, "voz", false);
        throw e;
    }
}

const responderAntiguo = (interaction) => interaction.reply({ content: PANEL_ANTIGUO, flags: MessageFlags.Ephemeral });

module.exports = {
    componentHandlers: [
        { types: ["button", "stringSelect"], prefixes: [PREFIJO_BOTON], method: "handleButton", acl: "voz" },
        { types: ["modal"], prefixes: [PREFIJO_MODAL], method: "handleModal", acl: "voz" },
        { types: ["button"], prefixes: ["conectar_"], method: "handleConectar", acl: "voz" },
    ],

    data: new SlashCommandBuilder()
        .setName("voz")
        .setDescription("🎙️ Panel de voz: conecta el bot, di algo en voz alta, escucha, conversa o abre los sonidos"),

    async run(client, interaction) {
        return publicar(interaction);
    },

    async handleButton(client, interaction) {
        const id = String(interaction.customId ?? "");
        if (id === IDS.entrar) return registrarUso(interaction, () => acciones.entrar(interaction));
        if (id === IDS.elegir) return registrarUso(interaction, () => acciones.abrirElegir(interaction));
        if (id === IDS.salir) return registrarUso(interaction, () => acciones.salir(interaction));
        if (id.startsWith(IDS.mas)) {
            const mas = Number(id.slice(IDS.mas.length));
            if (mas === 30 || mas === 120) return registrarUso(interaction, () => acciones.alargar(interaction, mas));
        }
        if (id === IDS.decir) return registrarUso(interaction, () => acciones.abrirDecir(interaction));
        if (id === IDS.probar) return registrarUso(interaction, () => acciones.abrirProbar(interaction));
        if (id.startsWith(IDS.probarSoltar)) {
            const token = id.slice(IDS.probarSoltar.length);
            return registrarUso(interaction, () => acciones.confirmarPrueba(interaction, token));
        }
        if (id === IDS.repetir) return registrarUso(interaction, () => acciones.repetirLectura(interaction));
        if (id === IDS.cola) return registrarUso(interaction, () => acciones.abrirCola(interaction));
        if (id === IDS.sonidos) return registrarUso(interaction, () => acciones.abrirSonidos(interaction));
        if (id === IDS.miVoz) return registrarUso(interaction, () => acciones.abrirMiVoz(interaction));
        if (id === IDS.guardia) return registrarUso(interaction, () => acciones.abrirGuardia(interaction));
        if (id === IDS.guardiaMover) return registrarUso(interaction, () => acciones.moverGuardia(interaction));
        if (id === IDS.guardiaElegir) return registrarUso(interaction, () => acciones.abrirElegirGuardia(interaction));
        if (id === IDS.guardiaDejar) return registrarUso(interaction, () => acciones.dejarGuardia(interaction));
        if (id === IDS.escuchar) return registrarUso(interaction, () => acciones.abrirEscuchar(interaction));
        if (id === IDS.escucharOtro) return registrarUso(interaction, () => acciones.abrirEscucharOtro(interaction));
        if (id === IDS.conversacion) return registrarUso(interaction, () => acciones.abrirConversacion(interaction));
        if (id === IDS.frases) return registrarUso(interaction, () => acciones.abrirFrases(interaction));
        if (id === IDS.frasesMenu) return registrarUso(interaction, () => acciones.elegirFrase(interaction));
        if (id === IDS.frasesGuardar) return registrarUso(interaction, () => acciones.abrirGuardarFrase(interaction));
        if (id.startsWith(IDS.frasesLanzar)) {
            const fraseId = id.slice(IDS.frasesLanzar.length);
            return registrarUso(interaction, () => acciones.lanzarFrase(interaction, fraseId));
        }
        if (id.startsWith(IDS.frasesBorrar)) {
            const fraseId = id.slice(IDS.frasesBorrar.length);
            return registrarUso(interaction, () => acciones.borrarFrase(interaction, fraseId));
        }
        if (id.startsWith(IDS.sonidoGuardar)) {
            const tokenSonido = id.slice(IDS.sonidoGuardar.length);
            return registrarUso(interaction, () => acciones.abrirGuardarSonido(interaction, tokenSonido));
        }
        if (id.startsWith(IDS.saltar)) {
            const lecturaId = id.slice(IDS.saltar.length);
            return registrarUso(interaction, () => acciones.saltarLectura(interaction, lecturaId));
        }
        return responderAntiguo(interaction);
    },

    async handleModal(client, interaction) {
        const id = String(interaction.customId ?? "");
        if (id === IDS.modalDecir) return registrarUso(interaction, () => acciones.enviarDecir(interaction));
        if (id === IDS.modalProbar) return registrarUso(interaction, () => acciones.enviarProbar(interaction));
        if (id === IDS.modalElegir) return registrarUso(interaction, () => acciones.enviarElegir(interaction));
        if (id === IDS.modalMiVoz) return registrarUso(interaction, () => acciones.enviarMiVoz(interaction));
        if (id === IDS.modalGuardia) return registrarUso(interaction, () => acciones.enviarGuardia(interaction));
        if (id === IDS.modalEscuchar) return registrarUso(interaction, () => acciones.enviarEscuchar(interaction));
        if (id === IDS.modalConversacion) return registrarUso(interaction, () => acciones.enviarConversacion(interaction));
        if (id === IDS.modalFrases) return registrarUso(interaction, () => acciones.enviarFrase(interaction));
        if (id.startsWith(IDS.modalSonido)) {
            const tokenSonido = id.slice(IDS.modalSonido.length);
            return registrarUso(interaction, () => acciones.enviarGuardarSonido(interaction, tokenSonido));
        }
        return responderAntiguo(interaction);
    },

    async handleConectar(client, interaction) {
        return registrarUso(interaction, () => acciones.cambiarAntiguo(interaction));
    },
};
