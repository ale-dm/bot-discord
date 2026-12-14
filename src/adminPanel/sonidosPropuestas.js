// 📥 /paneladmin → 🔊 Sonidos → Propuestas (#637): escuchar, aprobar o rechazar lo que proponen los demás.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, MessageFlags } = require("discord.js");
const propuestas = require("../systems/sonidos/propuestas");
const { intentarDm } = require("../systems/avisosDm");
const { createLogger } = require("../core/logger");

const log = createLogger("PanelAdmin").child("Sonidos");

const botonVolver = () =>
    new ButtonBuilder().setCustomId("paneladmin_sonidos_home").setLabel("◀ Volver a sonidos").setStyle(ButtonStyle.Secondary);

/** La lista de pendientes, con un menú para abrir una. */
function buildPropuestas(guildId, aviso = "") {
    const lista = propuestas.listar(guildId);
    const embed = new EmbedBuilder()
        .setTitle("📥 Sonidos propuestos")
        .setColor(0x3498db)
        .setDescription(lista.length ? lista.map((p) => `🔊 ${p.nombre} · <@${p.userId}>`).join("\n") : "No hay ninguno pendiente.");
    const components = [];
    if (lista.length) {
        const menu = new StringSelectMenuBuilder()
            .setCustomId("paneladmin_sonidos_prop_select")
            .setPlaceholder("Qué propuesta revisar")
            .addOptions(lista.map((p) => ({ label: p.nombre.slice(0, 100), value: String(p.id) })));
        components.push(new ActionRowBuilder().addComponents(menu));
    }
    components.push(new ActionRowBuilder().addComponents(botonVolver()));
    return { content: aviso, embeds: [embed], components, allowedMentions: { parse: [] } };
}

function buildPropuesta(p) {
    const embed = new EmbedBuilder()
        .setTitle(`📥 ${p.nombre}`)
        .setColor(0xf1c40f)
        .setDescription(`Propuesto por <@${p.userId}> <t:${Math.floor(p.creado_en / 1000)}:R>.`);
    const boton = (accion, label, style) =>
        new ButtonBuilder().setCustomId(`paneladmin_sonidos_prop_${accion}_${p.id}`).setLabel(label).setStyle(style);
    const fila = new ActionRowBuilder().addComponents(
        boton("oir", "👂 Escuchar", ButtonStyle.Primary),
        boton("ok", "✅ Aprobar", ButtonStyle.Success),
        boton("no", "❌ Rechazar", ButtonStyle.Danger),
        new ButtonBuilder().setCustomId("paneladmin_sonidos_prop").setLabel("◀ Otras").setStyle(ButtonStyle.Secondary),
    );
    return { content: "", embeds: [embed], components: [fila] };
}

/** Aprueba o rechaza, repinta la lista y se lo cuenta por DM a quien la propuso. */
async function decidir(interaction, accion, id) {
    const guildId = interaction.guildId;
    const aprobada = accion === "ok";
    const r = aprobada ? propuestas.aprobar(guildId, id) : propuestas.rechazar(guildId, id);
    if (!r.ok) return interaction.update(buildPropuestas(guildId, `❌ ${r.motivo}`));
    const { nombre, userId } = r.propuesta;
    log.info(`${interaction.user.tag} ${aprobada ? "aprobó" : "rechazó"} el sonido «${nombre}» en ${guildId}`);
    await interaction.update(buildPropuestas(guildId, aprobada ? `✅ **${nombre}** ya sale en /sonidos.` : `🗑️ Rechazado **${nombre}**.`));
    const servidor = interaction.guild?.name ?? "el servidor";
    await intentarDm(interaction.client, userId, {
        content: aprobada
            ? `✅ Han aprobado tu sonido **${nombre}** en ${servidor}: ya está en /sonidos.`
            : `❌ No han aprobado tu sonido **${nombre}** en ${servidor}.`,
        allowedMentions: { parse: [] },
    });
}

/** Los botones de las propuestas. Devuelve true si era uno de ellos. */
async function handlePropuestasButton(interaction) {
    const id = interaction.customId;
    if (id === "paneladmin_sonidos_prop") {
        await interaction.update(buildPropuestas(interaction.guildId));
        return true;
    }
    const m = /^paneladmin_sonidos_prop_(oir|ok|no)_(\d+)$/.exec(id);
    if (!m) return false;
    if (m[1] !== "oir") {
        await decidir(interaction, m[1], m[2]);
        return true;
    }
    const p = propuestas.obtener(interaction.guildId, m[2]);
    if (!p) await interaction.update(buildPropuestas(interaction.guildId, "Esa propuesta ya no está pendiente."));
    // Se adjunta el fichero para escucharlo sin que suene en ningún canal.
    else await interaction.reply({ files: [propuestas.rutaDe(p)], flags: MessageFlags.Ephemeral });
    return true;
}

/** El menú de la lista. Devuelve true si era suyo. */
async function handlePropuestasSelect(interaction) {
    if (interaction.customId !== "paneladmin_sonidos_prop_select") return false;
    const p = propuestas.obtener(interaction.guildId, interaction.values[0]);
    await interaction.update(p ? buildPropuesta(p) : buildPropuestas(interaction.guildId, "Esa propuesta ya no está pendiente."));
    return true;
}

module.exports = { buildPropuestas, handlePropuestasButton, handlePropuestasSelect };
