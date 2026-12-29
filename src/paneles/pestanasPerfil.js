// Fila de pestañas de /perfil, igual en todas sus pantallas: 👤 Perfil · 💰 Economía · 🎲 Juegos · 🏅 Logros ·
// 🏆 Rankings (la actual, resaltada). Todos los ids llevan quién mira (owner, en la posición [2]: solo él
// puede pulsar) y de quién es el perfil (target): así, viendo el perfil de otro, ningún botón lleva al tuyo.
// Las pestañas Logros y Rankings llevan "_tab" al final: sin eso eran iguales que botones de su propia pantalla (◀ a la
// página 1 de logros, 🙈 Ocultar secretos, ⏮️ a la página 1 del ranking) y Discord rechazaba el mensaje
// (COMPONENT_CUSTOM_ID_DUPLICATED). El "_tab" sobra al leer el id: se ignora.
// El desplegable **Más** va debajo de las pestañas solo en tu propio perfil: lo que se abre desde él lo ve solo
// quien pulsa (⚙️ Mis ajustes; #1073 añade 🛡️ Pase, que no sale con el pase desactivado; #999 📌 Pendiente). Para
// añadir una entrada, añádela a MAS_OPCIONES y atiende su valor en handleSelect de src/commands/progresion/perfil.js.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const { ajustes: ajustesPase } = require("../systems/pase/ajustes");

const PESTANAS = [
    { id: "perfil", label: "👤 Perfil", customId: (o, t) => `perfil_ver_${o}_${t}` },
    { id: "eco", label: "💰 Economía", customId: (o, t) => `perfil_eco_${o}_${t}` },
    { id: "juegos", label: "🎲 Juegos", customId: (o, t) => `perfil_juegos_${o}_${t}` },
    { id: "logros", label: "🏅 Logros", customId: (o, t) => `perfil_logros_${o}_${t}_0_0_tab` },
    { id: "rankings", label: "🏆 Rankings", customId: (o, t) => `perfil_rank_${o}_${t}_nivel_0_tab` },
];

/** Las entradas del desplegable Más (solo en tu propio perfil). */
const MAS_OPCIONES = [
    { value: "pase", label: "🛡️ Pase" },
    { value: "pendiente", label: "📌 Pendiente" },
    { value: "ajustes", label: "⚙️ Mis ajustes" },
];

function filaPestanasPerfil(ownerId, targetId, actual) {
    return new ActionRowBuilder().addComponents(
        PESTANAS.map((p) =>
            new ButtonBuilder()
                .setCustomId(p.customId(ownerId, targetId))
                .setLabel(p.label)
                .setStyle(p.id === actual ? ButtonStyle.Primary : ButtonStyle.Secondary),
        ),
    );
}

/** Desplegable **Más** bajo las pestañas (solo en tu propio perfil). `actual` resalta la pantalla abierta. */
function filaMasPerfil(ownerId, targetId, actual = null, guildId = null) {
    const paseActivo = guildId == null || ajustesPase(guildId).activo;
    const opciones = MAS_OPCIONES.filter((o) => o.value !== "pase" || paseActivo);
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`perfil_mas_${ownerId}_${targetId}`)
        .setPlaceholder("Más")
        .addOptions(opciones.map((o) => ({ ...o, default: o.value === actual })));
    return new ActionRowBuilder().addComponents(menu);
}

module.exports = { filaPestanasPerfil, filaMasPerfil, MAS_OPCIONES };
