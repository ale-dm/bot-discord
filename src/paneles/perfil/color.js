// 🎨 El color de nombre propio (#800), en /perfil → ⚙️ Mis ajustes. El menú ya publicado (`perfil_colorsel_*`)
// sigue funcionando: al elegir un color se dibuja una vista previa y solo se aplica al pulsar ✅ Confirmar.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, MessageFlags, escapeMarkdown } = require("discord.js");
const { COLORES, ponerColor, quitarColor } = require("../../discord/envios/colores");
const ventajas = require("../../systems/ventajas");
const { edicionV2 } = require("../v2Comun");
const { conImagen } = require("../v2");
const { enviarConImagen } = require("./imagen");
const { responderPrivado } = require("../../perfil/respuestaV2");
const { pantalla } = require("./pantallaV2");
const { aplicarTituloConImagen } = require("./imagenBase");
const dibujo = require("../perfilDibujo");
const { createLogger } = require("../../core/logger");

const log = createLogger("Colores");
const SIN_COLOR = "quitar";
const COLOR = 0x9b59b6;
const COLOR_ERROR = 0xe74c3c;
const ARCHIVO = "color-vista-previa.png";
const TITULO = "## 🎨 Color de nombre";

const nivelNecesario = (guildId) => ventajas.nivelMinimo(guildId, "color");
const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
const esColorValido = (nombre) => Object.prototype.hasOwnProperty.call(COLORES, nombre);
const aHex = (nombre) => `#${COLORES[nombre].toString(16).padStart(6, "0")}`;

/** El botón de 🎨 Color de nombre para ⚙️ Mis ajustes. */
const botonColor = (ownerId, targetId) =>
    new ButtonBuilder().setCustomId(`perfil_color_${ownerId}_${targetId}`).setLabel("🎨 Color de nombre").setStyle(ButtonStyle.Secondary);

/** La pantalla del menú de colores (privada). Sin el nivel, solo deja quitarlo. */
function pantallaMenu({ guildId, userId, ownerId = userId, targetId = userId }) {
    const tiene = ventajas.tiene(guildId, userId, "color");
    const colores = tiene ? Object.keys(COLORES).map((c) => ({ label: c, value: c })) : [];
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`perfil_colorsel_${ownerId}_${targetId}`)
        .setPlaceholder("Tu color")
        .addOptions([...colores, { label: "Quitar mi color", value: SIN_COLOR }]);
    const texto = tiene ? "-# Elige el color de tu nombre." : `🔒 El color propio se desbloquea en el nivel ${nivelNecesario(guildId)}.`;
    return pantalla({
        color: tiene ? COLOR : COLOR_ERROR,
        titulo: TITULO,
        bloques: [texto],
        filas: [new ActionRowBuilder().addComponents(menu)],
        usuarioId: userId,
    });
}

/** El botón: un menú privado con los colores. Sin el nivel, solo deja quitar el que se tuviera. */
function abrir(interaction, ownerId, targetId) {
    return responderPrivado(
        interaction,
        () => pantallaMenu({ guildId: interaction.guildId, userId: interaction.user.id, ownerId, targetId }),
        { marcar: false },
    );
}

/** Dibuja la vista previa del nombre con el color elegido (PNG con la base de perfilDibujo). */
function dibujarPrevia({ nombre, color }) {
    if (!esColorValido(color)) return null;
    return dibujo.renderizarCabecera({ titulo: "Color de nombre", nombre, avatar: null }, { colorNombre: aHex(color) });
}

/** La pantalla privada de confirmación: la vista previa (si hay PNG) y Confirmar / Cancelar. */
function construirPrevia(ownerId, targetId, color, png = null) {
    const texto = png
        ? `Así se verá tu nombre con **${color}**. Pulsa ✅ Confirmar para aplicarlo.`
        : `No he podido dibujar la vista previa, pero puedes poner tu nombre de **${color}** igualmente. Pulsa ✅ Confirmar.`;
    const payload = pantalla({
        color: COLOR,
        titulo: TITULO,
        bloques: [texto],
        filas: [
            new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(`perfil_colorok_${ownerId}_${targetId}_${color}`)
                    .setLabel("✅ Confirmar")
                    .setStyle(ButtonStyle.Success),
                new ButtonBuilder()
                    .setCustomId(`perfil_colorcance_${ownerId}_${targetId}`)
                    .setLabel("↩️ Cancelar")
                    .setStyle(ButtonStyle.Secondary),
            ),
        ],
    });
    if (!png) return payload;
    const conFoto = conImagen(payload, png, { nombre: ARCHIVO });
    return aplicarTituloConImagen(conFoto, { ocultarTitulo: true, tituloPayload: TITULO });
}

/** Acepta la interacción antes de dibujar (o sin dibujar) y devuelve el método de respuesta a usar. */
async function diferir(interaction) {
    if (typeof interaction.deferUpdate === "function") {
        await interaction.deferUpdate();
        return "editReply";
    }
    if (typeof interaction.deferReply === "function") {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        return "editReply";
    }
    return "update";
}

async function responder(interaction, metodo, payload) {
    const cuerpo = (p) => edicionV2(p, { conservarAdjuntos: true });
    return enviarConImagen(interaction, metodo, payload, { cuerpo });
}

/** Envía la vista previa; si Discord rechaza el adjunto, la manda sin imagen. */
async function enviarPrevia(interaction, metodo, ownerId, targetId, color, png) {
    if (png) {
        try {
            return await responder(interaction, metodo, construirPrevia(ownerId, targetId, color, png));
        } catch (e) {
            log.warn(`No se pudo enviar la vista previa del color ${color}: ${e.message}`);
        }
    }
    return responder(interaction, metodo, construirPrevia(ownerId, targetId, color, null));
}

function esPropia(interaction, ownerId, targetId) {
    return ownerId === interaction.user.id && targetId === interaction.user.id;
}

function pantallaResultado(color, texto, userId) {
    return pantalla({ color, titulo: TITULO, bloques: [texto], usuarioId: userId });
}

async function quitarAhora(interaction, metodo) {
    try {
        const aviso = (await quitarColor(interaction.member)) ? "🎨 Color quitado." : "No tenías ningún color.";
        return responder(interaction, metodo, pantallaResultado(COLOR, aviso, interaction.user.id));
    } catch (e) {
        log.warn(`No pude quitar el color a ${interaction.user.id} en ${interaction.guildId}: ${e.message}`);
        return responder(
            interaction,
            metodo,
            pantallaResultado(COLOR_ERROR, "❌ No pude cambiar el color: me falta permiso para gestionar ese rol.", interaction.user.id),
        );
    }
}

/** Lo elegido en el menú: con color, vista previa dibujada antes de confirmar; «quitar» se aplica al momento. */
async function elegir(interaction) {
    const parts = interaction.customId.split("_");
    const [ownerId, targetId] = [parts[2], parts[3]];
    if (!esPropia(interaction, ownerId, targetId)) {
        return interaction.reply(avisoRapido("⛔ Solo puedes cambiar tu propio color."));
    }
    const elegido = interaction.values[0];
    if (elegido !== SIN_COLOR && !esColorValido(elegido)) {
        return interaction.reply(avisoRapido("❌ Ese color ya no existe."));
    }
    // Quitarse el color siempre se puede; ponérselo, con el nivel.
    if (elegido !== SIN_COLOR && !ventajas.tiene(interaction.guildId, interaction.user.id, "color")) {
        return interaction.reply(avisoRapido(`🔒 El color propio se desbloquea en el nivel ${nivelNecesario(interaction.guildId)}.`));
    }
    const metodo = await diferir(interaction);
    if (elegido === SIN_COLOR) return quitarAhora(interaction, metodo);
    const nombre = interaction.member?.displayName || interaction.user?.username || "Tu nombre";
    let png = null;
    try {
        png = await dibujarPrevia({ nombre, color: elegido });
    } catch (e) {
        log.warn(`No se pudo dibujar la vista previa del color ${elegido}: ${e.message}`);
    }
    return enviarPrevia(interaction, metodo, ownerId, targetId, elegido, png);
}

/** El botón ✅ Confirmar de la vista previa: aplica el color (comprobando otra vez el nivel). */
async function confirmar(interaction) {
    const parts = interaction.customId.split("_");
    const [ownerId, targetId, elegido] = [parts[2], parts[3], parts[4]];
    if (!esPropia(interaction, ownerId, targetId)) {
        return interaction.reply(avisoRapido("⛔ Solo puedes cambiar tu propio color."));
    }
    if (elegido !== SIN_COLOR && !esColorValido(elegido)) {
        return interaction.reply(avisoRapido("❌ Ese color ya no existe."));
    }
    if (elegido !== SIN_COLOR && !ventajas.tiene(interaction.guildId, interaction.user.id, "color")) {
        return interaction.reply(avisoRapido(`🔒 El color propio se desbloquea en el nivel ${nivelNecesario(interaction.guildId)}.`));
    }
    const metodo = await diferir(interaction);
    if (elegido === SIN_COLOR) return quitarAhora(interaction, metodo);
    try {
        await ponerColor(interaction.member, elegido);
        return responder(
            interaction,
            metodo,
            pantallaResultado(COLOR, `🎨 Tu nombre ahora es **${escapeMarkdown(elegido)}**.`, interaction.user.id),
        );
    } catch (e) {
        log.warn(`No pude poner el color a ${interaction.user.id} en ${interaction.guildId}: ${e.message}`);
        return responder(
            interaction,
            metodo,
            pantallaResultado(COLOR_ERROR, "❌ No pude cambiar el color: me falta permiso para gestionar ese rol.", interaction.user.id),
        );
    }
}

/** ↩️ Cancelar la vista previa: vuelve al menú de colores. */
async function cancelar(interaction) {
    const parts = interaction.customId.split("_");
    const [ownerId, targetId] = [parts[2], parts[3]];
    if (!esPropia(interaction, ownerId, targetId)) {
        return interaction.reply(avisoRapido("⛔ Solo puedes cambiar tu propio color."));
    }
    const metodo = await diferir(interaction);
    const menu = pantallaMenu({ guildId: interaction.guildId, userId: interaction.user.id, ownerId, targetId });
    return responder(interaction, metodo, menu);
}

module.exports = {
    SIN_COLOR,
    botonColor,
    pantallaMenu,
    dibujarPrevia,
    construirPrevia,
    abrir,
    elegir,
    confirmar,
    cancelar,
};
