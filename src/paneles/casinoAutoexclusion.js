// 🔒 Autoexclusión del casino (#463): desde la portada, elegir el periodo y confirmarlo (no se puede deshacer antes
// de tiempo). Solo construye mensajes; las reglas están en systems/casinoAutoexclusion. Desde #1010 va en texto V2.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, ContainerBuilder, TextDisplayBuilder } = require("discord.js");
const autoexclusion = require("../systems/casinoAutoexclusion");
const { aV2 } = require("./v2");

const COLOR_AUTOEX = 0x95a5a6;
const COLOR_PELIGRO = 0xe74c3c;

const texto = (contenido) => new TextDisplayBuilder().setContent(contenido);
const volver = () => new ButtonBuilder().setCustomId("casino_home").setLabel("◄ Casino").setStyle(ButtonStyle.Secondary);

function pantalla(titulo, cuerpo, hija) {
    const contenedor = new ContainerBuilder().setAccentColor(COLOR_AUTOEX);
    contenedor.addTextDisplayComponents(texto(`## ${titulo}`));
    contenedor.addTextDisplayComponents(texto(cuerpo));
    if (hija) contenedor.addActionRowComponents(hija);
    return aV2({ components: [contenedor] });
}

/** Paso 1: los periodos, o la fecha de fin si ya está autoexcluido. */
function buildAutoexclusion(userId) {
    const hasta = autoexclusion.hastaDe(userId);
    if (hasta) {
        return pantalla(
            "🔒 Autoexclusión",
            `Estás autoexcluido del casino hasta ${autoexclusion.textoHasta(hasta)}.\nNo se puede levantar antes: al acabar, el casino vuelve solo.`,
            new ActionRowBuilder().addComponents(volver()),
        );
    }
    const botones = Object.entries(autoexclusion.PERIODOS).map(([id, p]) =>
        new ButtonBuilder().setCustomId(`casino_autoex_${id}`).setLabel(p.nombre).setStyle(ButtonStyle.Danger),
    );
    return pantalla(
        "🔒 Autoexclusión",
        "Bloquea tu acceso al casino. **No se puede levantar antes de tiempo.**\n\n" +
            "Si notas que juegas de más, bloquearte el casino te obliga a parar: mientras dure, ningún juego te cobrará " +
            "apuestas. Al acabar, vuelve a funcionar sin hacer nada.\n\nElige cuánto tiempo:",
        new ActionRowBuilder().addComponents(...botones, volver()),
    );
}

/** Paso 2: confirmar el periodo elegido. */
function buildConfirmarAutoexclusion(userId, periodo) {
    const p = autoexclusion.PERIODOS[periodo];
    if (!p) return buildAutoexclusion(userId);
    const contenedor = new ContainerBuilder().setAccentColor(COLOR_PELIGRO);
    contenedor.addTextDisplayComponents(texto("## 🔒 ¿Seguro?"));
    contenedor.addTextDisplayComponents(
        texto(`Te vas a bloquear el casino **${p.nombre}**. No podrás deshacerlo antes de que pase ese tiempo.`),
    );
    contenedor.addActionRowComponents(
        new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`casino_autoex_ok_${periodo}`).setLabel("Sí, bloquearme").setStyle(ButtonStyle.Danger),
            new ButtonBuilder().setCustomId("casino_autoex").setLabel("Cancelar").setStyle(ButtonStyle.Secondary),
        ),
    );
    return aV2({ components: [contenedor] });
}

/** Tras confirmar: lo que dice la pantalla (la fecha de fin, o por qué no se pudo). */
function buildAutoexclusionActivada(userId, periodo) {
    const r = autoexclusion.activar(userId, periodo);
    if (!r.ok) return pantalla("🔒 Autoexclusión", r.mensaje);
    return pantalla(
        "🔒 Autoexclusión activada",
        `Casino bloqueado hasta ${autoexclusion.textoHasta(r.hasta)}. Cuídate.`,
        new ActionRowBuilder().addComponents(volver()),
    );
}

module.exports = { buildAutoexclusion, buildConfirmarAutoexclusion, buildAutoexclusionActivada };
