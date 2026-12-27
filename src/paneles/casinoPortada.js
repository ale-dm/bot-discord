// 🎰 Portada de /casino (#1010): cabecera dibujada, saldo, una línea por juego con su botón «Jugar» y las pestañas.
// Los avisos del fin de semana y de la autoexclusión siguen arriba; las estadísticas y lo demás quedan tras «📊».
const {
    ActionRowBuilder,
    AttachmentBuilder,
    ButtonBuilder,
    ButtonStyle,
    ContainerBuilder,
    MediaGalleryBuilder,
    MediaGalleryItemBuilder,
    SectionBuilder,
    TextDisplayBuilder,
} = require("discord.js");
const { createLogger } = require("../core/logger");
const { formatoNumero } = require("../systems/casino/dibujo");
const eventos = require("../systems/eventos");
const { mensajeBloqueo } = require("../systems/casinoAutoexclusion");
const { obtenerJackpot } = require("../systems/casino/tragaperras");
const { filaPestanas } = require("./pestanasJuegos");
const { COLOR_PORTADA, getSaldo, separador, textoEfectivo } = require("./casinoComun");
const { FLAG_V2 } = require("./v2Comun");
const portadaDibujo = require("../juegos/casino/portadaDibujo");

const log = createLogger("Casino");
const NOMBRE_CABECERA = "casino-portada.png";

const JUEGOS = [
    { emoji: "🎰", nombre: "Tragaperras", id: "casino_tragaperras", detalle: () => `Bote: ${formatoNumero(obtenerJackpot())}` },
    { emoji: "🃏", nombre: "Blackjack", id: "casino_blackjack", detalle: () => "Gana al crupier" },
    { emoji: "🎡", nombre: "Ruleta", id: "casino_ruleta", detalle: () => "Hasta ×36" },
    { emoji: "🔮", nombre: "Adivinar", id: "casino_pick_adivinar", detalle: () => "Hasta ×20" },
    { emoji: "✂️", nombre: "Piedra, papel o tijera", id: "casino_pick_ppt", detalle: () => "Contra el Duende" },
    { emoji: "🎟️", nombre: "Rasca y gana", id: "casino_rasca", detalle: () => "Hasta ×50" },
];

function backToPerfilBtn(userId) {
    return new ButtonBuilder().setCustomId(`perfil_ver_${userId}_${userId}`).setLabel("◄ Perfil").setStyle(ButtonStyle.Secondary);
}

function seccionJuego({ emoji, nombre, id, detalle }) {
    return new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**${emoji} ${nombre}**\n${detalle()}`))
        .setButtonAccessory(new ButtonBuilder().setCustomId(id).setLabel("Jugar").setStyle(ButtonStyle.Success));
}

function textoPortada(userId, guildId) {
    const avisos = [eventos.lineaCasino(guildId), mensajeBloqueo(userId)].filter(Boolean);
    const saldo = textoEfectivo(getSaldo(userId));
    return avisos.length ? `${avisos.join("\n")}\n\n${saldo}` : saldo;
}

async function dibujarCabecera() {
    try {
        return await portadaDibujo.renderizarPortada();
    } catch (e) {
        log.warn(`No se pudo dibujar la cabecera de la portada: ${e.message}`);
        return null;
    }
}

/** La portada en V2. Si `cabecera` es false (o el dibujo falla) sale sin imagen. */
async function buildHome(userId, guildId = null, { cabecera = true } = {}) {
    const png = cabecera ? await dibujarCabecera() : null;
    const contenedor = new ContainerBuilder().setAccentColor(COLOR_PORTADA);
    if (png) {
        contenedor.addMediaGalleryComponents(
            new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(`attachment://${NOMBRE_CABECERA}`)),
        );
    }
    contenedor.addTextDisplayComponents(new TextDisplayBuilder().setContent(textoPortada(userId, guildId)));
    contenedor.addSeparatorComponents(separador());
    JUEGOS.forEach((juego, indice) => {
        if (indice > 0) contenedor.addSeparatorComponents(separador());
        contenedor.addSectionComponents(seccionJuego(juego));
    });
    contenedor.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId("casino_stats").setLabel("📊").setStyle(ButtonStyle.Secondary),
            backToPerfilBtn(userId),
        ),
    );
    contenedor.addActionRowComponents(filaPestanas(userId, "casino"));
    const payload = { components: [contenedor], flags: FLAG_V2, allowedMentions: { parse: [] }, attachments: [] };
    if (png) payload.files = [new AttachmentBuilder(png, { name: NOMBRE_CABECERA })];
    return payload;
}

module.exports = { NOMBRE_CABECERA, buildHome };
