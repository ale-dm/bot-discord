// 🔊 /sonidos: el panel de sonidos del servidor (como el de Discord). Público: cualquiera pulsa un sonido y el bot lo toca.
// Los sonidos se suben y se borran desde /paneladmin → 🔊 Sonidos. Si el bot está en un canal por /conectar, suena ahí.
// Varios sonidos pueden sonar a la vez, sin cola ni espera entre pulsaciones (#743).
const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const sonidos = require("../../systems/sonidos");
const ajustes = require("../../systems/sonidos/ajustes");
const { pantallaSonidos, TODAS } = require("../../paneles/sonidos");
const { menuOpciones, pantallaEntrada, modalProponer, modalDecir } = require("../../paneles/sonidosExtras");
const frases = require("../../systems/sonidos/decir");
const vozAjustes = require("../../systems/duende/vozAjustes");
const propuestas = require("../../systems/sonidos/propuestas");
const ultimo = require("../../paneles/sonidoUltimo");
const entrada = require("../../systems/sonidos/entrada");
const { efimero } = require("../../discord/respuestas");
const { esAdmin } = require("../../core/permisos");

const PAGINA = /^sonido_pagina_(\d+)(?:\|([^|]*)\|([^|]*))?$/;

/**
 * Pide un sonido en nombre de quien pulsó; suena junto a lo que ya esté sonando (#743). Si suena bien no se dice nada
 * (#638): solo hay mensaje, privado, si no se puede tocar.
 */
async function pedirSonido(interaction, sonido) {
    const acceso = ajustes.puedeUsar(sonido.id, interaction.member);
    if (!acceso.ok) return interaction.reply(efimero(`🔒 Ese sonido es solo para ${acceso.roles.map((r) => `<@&${r}>`).join(", ")}.`));

    await interaction.deferUpdate();
    const canal = interaction.member?.voice?.channel ?? null;
    let dejaDeSonar = null;
    // Se resuelve cuando el sonido termina: entonces se le quita la marca.
    const r = await sonidos.reproducir(interaction.guildId, canal, sonido, {
        alEmpezar: () => {
            dejaDeSonar = ultimo.anunciar(interaction, sonido);
        },
    });
    dejaDeSonar?.();
    if (!r.ok) return interaction.followUp(efimero(`❌ ${r.motivo}`));
}

/** 🗣️ Decir algo (#753): sin mensaje si suena bien; la frase sale en «Sonando ahora» como un sonido más. */
async function decirFrase(interaction) {
    await interaction.deferUpdate();
    const texto = interaction.fields.getTextInputValue("frase");
    const voz = interaction.fields.getStringSelectValues("voz")?.[0];
    const resumen = texto.length > 40 ? `${texto.slice(0, 40)}…` : texto;
    let dejaDeSonar = null;
    const r = await frases.decir(
        interaction.guildId,
        interaction.member?.voice?.channel ?? null,
        { texto, voz, userId: interaction.user.id },
        {
            alEmpezar: () => {
                dejaDeSonar = ultimo.anunciar(interaction, { id: null, nombre: `🗣️ «${resumen}»` });
            },
        },
    );
    dejaDeSonar?.();
    if (!r.ok) return interaction.followUp(efimero(`❌ ${r.motivo}`));
}

/** ⏹️ Parar (#639): los admins, o quien esté en el canal de voz del bot. */
async function pararSonidos(interaction) {
    const suyo = interaction.member?.voice?.channel?.id;
    const delBot = interaction.guild?.members?.me?.voice?.channelId;
    if (!esAdmin(interaction) && !(suyo && suyo === delBot)) {
        return interaction.reply(efimero("Para parar los sonidos, entra en el canal de voz donde estoy."));
    }
    if (!sonidos.parar(interaction.guildId)) return interaction.reply(efimero("No está sonando nada."));
    return interaction.deferUpdate();
}

/** Un sonido de los que esta persona puede usar, al azar. */
function sonidoAlAzar(interaction) {
    const usables = sonidos.listar(interaction.guildId).filter((s) => ajustes.puedeUsar(s.id, interaction.member).ok);
    return usables[Math.floor(Math.random() * usables.length)] ?? null;
}

/** Categoría, orden y páginas: cambian el propio panel. Devuelve null si el botón no es de esos. */
function cambiarVista(interaction) {
    const { customId: id, guildId } = interaction;
    const ver = (pagina, filtro) => interaction.update(pantallaSonidos(guildId, pagina, filtro));
    if (id.startsWith("sonido_categoria")) {
        const elegida = interaction.values[0];
        return ver(0, { categoria: elegida === TODAS ? "" : elegida, orden: id.split("|")[1] });
    }
    const pagina = PAGINA.exec(id);
    if (pagina) return ver(Number(pagina[1]), { categoria: pagina[2], orden: pagina[3] });
    const [accion, primero, segundo] = id.split("|");
    if (accion === "sonido_orden") return ver(0, { orden: primero, categoria: segundo });
    // Botones de paneles publicados antes de quitar la búsqueda (#748).
    if (accion === "sonido_buscar" || accion === "sonido_limpiar") return ver(0, { categoria: primero });
    return null;
}

/** 🚪 Mi entrada: abrir el menú, pasar de página, elegir un sonido o quitarlo. */
function manejarEntrada(interaction) {
    const { customId: id, guildId, member } = interaction;
    // Se abre desde el panel público: en un mensaje privado, para no sustituirlo.
    if (id === "sonido_entrada") return interaction.reply({ ...pantallaEntrada(guildId, member), flags: MessageFlags.Ephemeral });
    const pagina = /^sonido_entrada_p_(\d+)$/.exec(id);
    if (pagina) return interaction.update(pantallaEntrada(guildId, member, Number(pagina[1])));
    if (id === "sonido_entrada_quitar") entrada.quitar(guildId, member.id);
    else {
        const sonido = sonidos.obtener(guildId, interaction.values[0]);
        if (sonido && ajustes.puedeUsar(sonido.id, member).ok) entrada.elegir(guildId, member.id, sonido.id);
    }
    return interaction.update(pantallaEntrada(guildId, member));
}

/** El formulario de proponer: la descarga puede tardar, así que primero se contesta. */
async function enviarPropuesta(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const subido = interaction.fields.getUploadedFiles("archivo")?.first?.();
    if (!subido) return interaction.editReply("❌ No llegó ningún archivo.");
    const r = await propuestas.proponer(interaction.guildId, {
        nombre: interaction.fields.getTextInputValue("nombre"),
        archivo: { nombreArchivo: subido.name, url: subido.url, tamano: subido.size },
        userId: interaction.user.id,
    });
    return interaction.editReply(
        r.ok ? `📥 **${r.propuesta.nombre}** enviado. Cuando un admin lo revise, te aviso por DM.` : `❌ ${r.motivo}`,
    );
}

module.exports = {
    componentHandlers: [
        { types: ["button", "stringSelect"], prefixes: ["sonido_"], method: "handleButton", acl: "sonidos" },
        { types: ["modal"], prefixes: ["sonido_modal_"], method: "handleModal", acl: "sonidos" },
    ],
    data: new SlashCommandBuilder().setName("sonidos").setDescription("🔊 Panel de sonidos: pulsa uno y el bot lo reproduce"),

    async run(client, interaction) {
        // El panel es público: cualquiera lo puede pulsar, y lo que pasa al pulsar se ve solo a quien lo pulsa.
        return interaction.reply(pantallaSonidos(interaction.guildId, 0));
    },

    async handleButton(client, interaction) {
        const id = interaction.customId;
        if (id.startsWith("sonido_entrada")) return manejarEntrada(interaction);
        const vista = cambiarVista(interaction);
        if (vista) return vista;
        if (id === "sonido_proponer") return interaction.showModal(modalProponer());
        if (id === "sonido_parar") return pararSonidos(interaction);
        if (id === "sonido_decir") return interaction.showModal(modalDecir(vozAjustes.vozGlobal(interaction.guildId).voz));
        // `sonido_top` es el botón «Más usados» de los paneles publicados antes de «⚙️ Opciones».
        if (id === "sonido_opciones" || id === "sonido_top") return interaction.reply(menuOpciones(interaction.guildId));
        if (id === "sonido_ranking") return interaction.update(menuOpciones(interaction.guildId, { conRanking: true }));
        if (id === "sonido_azar") {
            const sonido = sonidoAlAzar(interaction);
            return sonido ? pedirSonido(interaction, sonido) : interaction.reply(efimero("Todavía no hay sonidos para elegir."));
        }

        const play = /^sonido_play_(\d+)$/.exec(id);
        if (!play) return;
        const sonido = sonidos.obtener(interaction.guildId, play[1]);
        if (!sonido) return interaction.reply(efimero("Ese sonido ya no existe."));
        return pedirSonido(interaction, sonido);
    },

    async handleModal(client, interaction) {
        if (interaction.customId === "sonido_modal_proponer") return enviarPropuesta(interaction);
        if (interaction.customId === "sonido_modal_decir") return decirFrase(interaction);
    },
};
