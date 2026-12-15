// 🕘 Lo que suena, a la vista en el panel: el botón en azul mientras suena (#749), «Sonando ahora» (#760) y, al acabar, el
// «Último» (#644), ya que las pulsaciones no dejan mensaje (#638). Se editan los paneles que se han pulsado, como mucho una
// vez cada INTERVALO_MS cada uno: en una ráfaga solo se ve el estado más reciente.
const { EmbedBuilder, ButtonStyle, escapeMarkdown } = require("discord.js");
const { createLogger } = require("../core/logger");
const sonando = require("../systems/sonidos/sonando");

const log = createLogger("Sonidos");
const TITULOS = ["🔊 Sonidos", "🔎 MyInstants"];
const esPanel = (titulo) => TITULOS.some((t) => String(titulo ?? "").startsWith(t));
const INTERVALO_MS = 1000;
const CADUCA_MS = 14 * 60 * 1000; // una interacción deja de poder editar a los 15 minutos

const paneles = new Map(); // id del mensaje -> { guildId, interaction, visto, editado, temporizador }

/** El texto de una entrada cruda, ya escapado para el embed. */
const formatear = (s) => `**${escapeMarkdown(String(s.nombre ?? ""))}** · ${escapeMarkdown(String(s.quien ?? ""))}`;

/** Los ids de los sonidos que suenan ahora. */
const marcados = sonando.marcados;

/** El campo «Sonando ahora» o, sin nada sonando, «Último»; null si desde el arranque no se ha pulsado nada. */
function campo(guildId) {
    const activos = sonando.ahora(guildId);
    if (activos.length) return { name: "Sonando ahora", value: activos.map(formatear).join("\n") };
    const ultimo = sonando.ultimo(guildId);
    return ultimo ? { name: "Último", value: formatear(ultimo) } : null;
}

/** El botón en azul si su sonido está sonando, y en gris si no. */
function pintar(boton, ids) {
    const id = boton.custom_id ?? "";
    const delPanel = /^sonido_play_(\d+)$/.exec(id);
    const deFuera = /^sonido_mi_p\|(.+)$/.exec(id);
    if (!delPanel && !deFuera) return boton;
    const suena = delPanel ? ids.has(Number(delPanel[1])) : ids.has(`mi:${deFuera[1]}`);
    return { ...boton, style: suena ? ButtonStyle.Primary : ButtonStyle.Secondary };
}

async function repintar({ guildId, interaction }) {
    // Se relee: desde la pulsación pueden haber cambiado de página, de categoría o de orden.
    const actual = await interaction.fetchReply();
    const ahora = campo(guildId);
    const embed = EmbedBuilder.from(actual.embeds[0]).setFields(ahora ? [ahora] : []);
    const ids = marcados(guildId);
    const components = actual.components.map((fila) => {
        const json = fila.toJSON?.() ?? fila;
        return { ...json, components: json.components.map((b) => pintar(b, ids)) };
    });
    await interaction.editReply({ embeds: [embed], components });
}

/** Repinta el panel ahora o cuando toque; si ya hay un repintado esperando, ese verá el estado nuevo. */
function programar(panel) {
    if (panel.temporizador) return;
    const lanzar = () => {
        panel.temporizador = null;
        panel.editado = Date.now();
        repintar(panel).catch((e) => log.debug(`No pude actualizar el panel: ${e.message}`));
    };
    const espera = panel.editado + INTERVALO_MS - Date.now();
    if (espera <= 0) return lanzar();
    panel.temporizador = setTimeout(lanzar, espera);
    panel.temporizador.unref?.();
}

/** Repinta todos los paneles vivos del servidor, para que ninguno se quede con una marca vieja. */
function repintarTodos(guildId) {
    for (const [id, panel] of paneles) {
        if (Date.now() - panel.visto > CADUCA_MS) paneles.delete(id);
        else if (panel.guildId === guildId) programar(panel);
    }
}

function apuntarPanel(interaction, guildId) {
    // 🎲 se pulsa desde un mensaje privado: ese no es un panel.
    if (!esPanel(interaction.message?.embeds?.[0]?.title)) return;
    const panel = paneles.get(interaction.message.id) || { guildId, editado: 0, temporizador: null };
    Object.assign(panel, { interaction, visto: Date.now() });
    paneles.set(interaction.message.id, panel);
}

/**
 * Un sonido pedido con un botón ha empezado a sonar.
 * @returns {() => void} hay que llamarla cuando deje de sonar
 */
function anunciar(interaction, sonido) {
    const guildId = String(interaction.guildId);
    const quien = interaction.member?.displayName || interaction.user.globalName || interaction.user.username;
    apuntarPanel(interaction, guildId);
    return sonando.anunciar({ guildId, sonidoId: sonido.id, nombre: sonido.nombre, quien });
}

sonando.cambios.on("cambio", (guildId) => repintarTodos(guildId));

/** Solo para tests. */
function _reiniciar() {
    for (const p of paneles.values()) clearTimeout(p.temporizador);
    paneles.clear();
    sonando._reiniciar();
}

module.exports = { INTERVALO_MS, campo, marcados, anunciar, _reiniciar };
