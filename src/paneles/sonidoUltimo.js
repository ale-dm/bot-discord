// 🕘 «Último» en el panel de sonidos (#644): qué ha sonado y quién lo puso, ya que las pulsaciones no dejan mensaje (#638).
// Se edita el panel pulsado, como mucho una vez cada INTERVALO_MS: en una ráfaga solo se ve el que va ganando.
const { EmbedBuilder, escapeMarkdown } = require("discord.js");
const { createLogger } = require("../core/logger");

const log = createLogger("Sonidos");
const TITULO = "🔊 Sonidos";
const INTERVALO_MS = 3000;

const ultimos = new Map(); // guildId -> texto
const paneles = new Map(); // id del mensaje -> { editado, pendiente, temporizador }

/** El campo «Último» del servidor, o null si desde el arranque no se ha pulsado nada. */
const campo = (guildId) => (ultimos.has(String(guildId)) ? { name: "Último", value: ultimos.get(String(guildId)) } : null);

/** Ejecuta `editar` ahora, o cuando toque; si mientras tanto llega otro, solo cuenta el último. */
function programar(mensajeId, editar) {
    const panel = paneles.get(mensajeId) || { editado: 0, pendiente: null, temporizador: null };
    paneles.set(mensajeId, panel);
    panel.pendiente = editar;
    if (panel.temporizador) return;
    const lanzar = () => {
        panel.temporizador = null;
        panel.editado = Date.now();
        panel.pendiente().catch((e) => log.debug(`No pude actualizar el panel: ${e.message}`));
    };
    const espera = panel.editado + INTERVALO_MS - Date.now();
    if (espera <= 0) return lanzar();
    panel.temporizador = setTimeout(lanzar, espera);
    panel.temporizador.unref?.();
}

/** Un sonido pedido con un botón ha empezado a sonar. */
function anunciar(interaction, sonido) {
    const quien = interaction.member?.displayName || interaction.user.globalName || interaction.user.username;
    ultimos.set(String(interaction.guildId), `**${escapeMarkdown(sonido.nombre)}** · ${escapeMarkdown(String(quien))}`);
    // 🎲 se pulsa desde un mensaje privado: ahí no hay panel que actualizar.
    if (interaction.message?.embeds?.[0]?.title !== TITULO) return;
    programar(interaction.message.id, async () => {
        // Se relee: desde la pulsación pueden haber cambiado de página o de categoría.
        const actual = await interaction.fetchReply();
        const embed = EmbedBuilder.from(actual.embeds[0]).setFields(campo(interaction.guildId));
        await interaction.editReply({ embeds: [embed] });
    });
}

/** Solo para tests. */
function _reiniciar() {
    for (const p of paneles.values()) clearTimeout(p.temporizador);
    paneles.clear();
    ultimos.clear();
}

module.exports = { INTERVALO_MS, campo, anunciar, _reiniciar };
