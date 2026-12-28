// /casino: todo lo que es apostar monedas, en pestañas: 🎰 Juegos · 🃏 Salas · ⚽ Apuestas · ⚔️ Retos · 📋 Lo mío. Sustituye a
// /juegos y a los antiguos comandos de casino y salas: su lógica sigue en src/juegos y en los módulos de salas de esta
// carpeta (sin `data`), y aquí se reparten los botones del casino (casino_*), las pestañas (juegos_*) y las salas
// (juegos_sala_*). Los paneles están en src/paneles.
const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const casino = require("../../paneles/casino");
const casinoSalas = require("../../paneles/casinoSalas");
const { modalAbrirMesa } = require("../../paneles/poker");
const mesas = require("../../systems/poker/mesas");
const { buildMisJugadas } = require("../../paneles/misJugadas");
const { buildStatsJuegos } = require("../../paneles/juegos");
const { buildRetos } = require("../../paneles/retos");
const apuestas = require("../../juegos/apuestas/apuestas");
const bingo = require("./bingo");
const carreras = require("./carreras");
const torneo = require("./torneo");
const guildSettings = require("../../systems/guildSettings");
const mantenimiento = require("../../systems/mantenimiento");
const { efimero, marcarDiferidoUpdate } = require("../../discord/respuestas");
const { FLAG_V2, edicionV2 } = require("../../paneles/v2Comun");
const { responderPortada } = require("../../juegos/casino/respuesta");
const { asegurar } = require("../../systems/miembrosPresentes");

// Cómo se abre cada sala desde 🃏 Salas y el texto que sale si su regla ACL la bloquea (sin nombrar un comando que ya no existe).
const SALAS = {
    bingo: { etiqueta: "El bingo", abrir: (client, base) => bingo.run(client, base) },
    poker: { etiqueta: "El póker", abrir: (_client, base, interaction) => abrirPoker(base, interaction) },
    carreras: { etiqueta: "Las carreras", abrir: (client, base) => carreras.run(client, base) },
    torneo: { etiqueta: "El torneo", abrir: (client, base) => torneo.run(client, base) },
};

/** Con una mesa ya abierta, «Ver mesa» responde en privado con su enlace; si no, abre el formulario de fichas. */
function abrirPoker(base, interaction) {
    const mesa = mesas.activa(base.guildId);
    if (!mesa) return interaction.showModal(modalAbrirMesa());
    const donde = `<#${mesa.channelId}>`;
    const enlace = mesa.messageId ? `: https://discord.com/channels/${mesa.guildId}/${mesa.channelId}/${mesa.messageId}` : ".";
    return base.reply(efimero(`🃏 La mesa de póker está abierta en ${donde}${enlace}`));
}

// Opciones antiguas de `seccion` que siguen llevando a su pestaña (o a Stats de Lo mío).
const SECCIONES = {
    casino: "juegos",
    juegos: "juegos",
    salas: "salas",
    apuestas: "apuestas",
    retos: "retos",
    jugadas: "lomio",
    lomio: "lomio",
    stats: "stats",
};

module.exports = {
    componentHandlers: [
        { types: ["button"], prefixes: ["casino_", "juegos_"], method: "handleButton", acl: "casino" },
        { types: ["stringSelect"], ids: ["casino_ruleta_numero_sel", "casino_ruleta_calle_sel"], method: "handleSelect", acl: "casino" },
    ],
    data: new SlashCommandBuilder()
        .setName("casino")
        .setDescription("Casino, salas, apuestas deportivas, quiniela y retos: juega, mira tus jugadas y tus estadísticas")
        .addStringOption((o) =>
            o
                .setName("seccion")
                .setDescription("Por dónde empezar")
                .addChoices(
                    { name: "🎰 Juegos", value: "juegos" },
                    { name: "🃏 Salas", value: "salas" },
                    { name: "⚽ Apuestas", value: "apuestas" },
                    { name: "⚔️ Retos", value: "retos" },
                    { name: "📋 Lo mío", value: "lomio" },
                )
                .setRequired(false),
        ),

    async run(client, interaction) {
        const userId = interaction.user.id;
        const seccion = SECCIONES[interaction.options.getString("seccion") || "juegos"] || "juegos";
        if (seccion === "apuestas") {
            await apuestas.run(client, interaction, 1, "laliga");
            return;
        }
        if (seccion === "juegos") {
            await responderPortada(interaction, "reply", { userId, guildId: interaction.guildId });
            return;
        }
        const payload =
            seccion === "salas"
                ? casinoSalas.buildSalas(interaction.guildId)
                : seccion === "lomio"
                  ? buildMisJugadas(userId, "activas")
                  : seccion === "stats"
                    ? buildStatsJuegos(userId, interaction.user.username)
                    : buildRetos(userId);
        await interaction.reply(payload);
    },

    async handleButton(client, interaction) {
        const base = interaction;
        // Solo quien abrió el panel (por la metadata del mensaje).
        const ownerId = interaction.message.interaction?.user?.id || interaction.message.interactionMetadata?.user?.id;
        if (ownerId && ownerId !== interaction.user.id) {
            await interaction.reply({ content: "⛔ Solo quien usó el comando puede interactuar.", flags: MessageFlags.Ephemeral });
            return;
        }
        const id = interaction.customId;
        if (id === "juegos_casino") {
            await responderPortada(interaction, "update", {
                userId: interaction.user.id,
                guildId: interaction.guildId,
                extra: { content: null, embeds: [], attachments: [] },
            });
            return;
        }
        if (id === "juegos_salas") {
            await interaction.update(edicionV2(casinoSalas.buildSalas(interaction.guildId)));
            return;
        }
        if (id === "juegos_jugadas" || id === "juegos_lomio") {
            await interaction.update(edicionV2(buildMisJugadas(interaction.user.id, "activas")));
            return;
        }
        if (id === "juegos_stats") {
            await interaction.update(edicionV2(buildStatsJuegos(interaction.user.id, interaction.user.username)));
            return;
        }
        if (id === "juegos_retos") {
            await interaction.update(edicionV2(buildRetos(interaction.user.id)));
            return;
        }
        // juegos_apuestas_{competición}: la lista de partidos de esa competición.
        if (id.startsWith("juegos_apuestas_")) {
            await apuestas.run(client, interaction, 1, id.replace("juegos_apuestas_", "") || "laliga");
            return;
        }
        if (id.startsWith("juegos_sala_")) {
            await abrirSala(client, base, interaction, id.slice("juegos_sala_".length));
            return;
        }
        await botonCasino(client, interaction);
    },

    // Número exacto o calle de la ruleta (desplegables) → importe.
    async handleSelect(client, interaction) {
        const n = Number(interaction.values[0]);
        const tipo = interaction.customId === "casino_ruleta_calle_sel" ? "calle" : "numero";
        await interaction.update(edicionV2(casino.buildPickMontoRuleta(interaction.user.id, tipo, n)));
    },
};

// Pantallas del casino que no juegan (sin tocar dinero): customId → panel.
const PANTALLAS_CASINO = {
    casino_stats: (i) => casino.buildStats(i.user.id, i.user.username),
    casino_historial: (i) => casino.buildHistorial(i.user.id),
    casino_ranking: async (i) => casino.buildRanking(i.user.id, await asegurar(i.guild)),
    // Botones de mensajes antiguos: cada juego pasa por su selector de importes.
    casino_tragaperras: (i) => casino.buildPickApuesta(i.user.id, "tragaperras"),
    casino_blackjack: (i) => casino.buildPickApuesta(i.user.id, "blackjack"),
    casino_adivinar: (i) => casino.buildPickApuesta(i.user.id, "adivinar"),
    casino_rasca: (i) => casino.buildPickApuesta(i.user.id, "rasca"),
    casino_ruleta: (i) => casino.buildPickRuleta(i.user.id),
    casino_jackpots: () => casino.buildJackpots(),
    casino_pick_ruleta_docenas: (i) => casino.buildPickDocenas(i.user.id),
};

// Cómo se juega cada uno desde un botón casino_play_{juego}_{apuesta}[_...]: el módulo del juego y las
// opciones con las que se llama a su run() (como si fuera el comando).
const JUEGOS = {
    tragaperras: { modulo: "../../juegos/casino/tragaperras", opciones: (apuesta) => ({ apuesta }) },
    blackjack: { modulo: "../../juegos/casino/blackjack", opciones: (apuesta) => ({ apuesta }) },
    adivinar: { modulo: "../../juegos/casino/adivinar", opciones: (apuesta) => ({ apuesta }) },
    rasca: { modulo: "../../juegos/casino/rasca", opciones: (apuesta) => ({ apuesta }) },
    // casino_play_ruleta_{apuesta}_{tipo}_{valor}
    ruleta: {
        modulo: "../../juegos/casino/ruleta",
        opciones: (apuesta, [tipo = "color", valor = "rojo"]) => ({ apuesta, tipo: `${tipo}:${valor}`, numero: null }),
    },
    // casino_play_ppt_{apuesta}_{jugada}
    ppt: { modulo: "../../juegos/casino/ppt", opciones: (apuesta, [jugada]) => ({ cantidad: apuesta, jugada }) },
};

// Pantallas que dependen del resto del customId, sin tocar dinero. Gana la primera que encaja (por eso los ids exactos y los
// prefijos más largos van antes que los más cortos): { id } es un id exacto y { prefijo } deja el resto en `resto`.
const RUTAS_CASINO = [
    // Stats de un juego (botón 📊 al acabar una partida).
    { prefijo: "casino_stats_", panel: (i, resto) => casino.buildStats(i.user.id, i.user.username, resto) },
    // Número exacto: el rango (casino_pick_ruleta_numero), y luego el rango elegido (casino_pick_ruleta_rango_{g}).
    { id: "casino_pick_ruleta_numero", panel: (i) => casino.buildPickRangoNumero(i.user.id) },
    { prefijo: "casino_pick_ruleta_rango_", panel: (i, resto) => casino.buildPickNumeroRuleta(i.user.id, Number(resto)) },
    // Calle: la fila (casino_pick_ruleta_calle) y luego el desplegable de las 12 calles.
    { id: "casino_pick_ruleta_calle", panel: (i) => casino.buildPickCalle(i.user.id) },
    // Autoexclusión (#463): los periodos (casino_autoex), confirmar uno (casino_autoex_{periodo}) y activarlo (casino_autoex_ok_{periodo}).
    { id: "casino_autoex", panel: (i) => casino.buildAutoexclusion(i.user.id) },
    { prefijo: "casino_autoex_ok_", panel: (i, resto) => casino.buildAutoexclusionActivada(i.user.id, resto) },
    { prefijo: "casino_autoex_", panel: (i, resto) => casino.buildConfirmarAutoexclusion(i.user.id, resto) },
    // Tipo de ruleta elegido (casino_pick_ruleta_color_rojo, …) → importe.
    {
        prefijo: "casino_pick_ruleta_",
        panel: (i, resto) => {
            const [tipo, valor] = resto.split("_");
            return casino.buildPickMontoRuleta(i.user.id, tipo, valor);
        },
    },
    { prefijo: "casino_pick_", panel: (i, resto) => casino.buildPickApuesta(i.user.id, resto) },
];

async function botonCasino(client, interaction) {
    const id = interaction.customId;
    const userId = interaction.user.id;

    if (id === "casino_home" || id === "casino_refresh") {
        await responderPortada(interaction, "update", {
            userId,
            guildId: interaction.guildId,
            extra: { content: null, embeds: [], attachments: [] },
        });
        return;
    }
    if (PANTALLAS_CASINO[id]) {
        await interaction.update(edicionV2(await PANTALLAS_CASINO[id](interaction)));
        return;
    }
    const ruta = RUTAS_CASINO.find((r) => (r.id ? r.id === id : id.startsWith(r.prefijo)));
    if (ruta) {
        await interaction.update(edicionV2(ruta.panel(interaction, ruta.prefijo ? id.slice(ruta.prefijo.length) : "")));
        return;
    }

    if (id.startsWith("casino_play_")) {
        const [juego, apuestaTxt, ...resto] = id.replace("casino_play_", "").split("_");
        const apuesta = parseInt(apuestaTxt);
        // En ppt, con el importe elegido falta la jugada.
        if (juego === "ppt" && !resto.length) {
            await interaction.update(edicionV2(casino.buildPickJugadaPpt(userId, apuesta)));
            return;
        }
        const def = JUEGOS[juego];
        if (def) await require(def.modulo).run(client, makeFakeInteraction(interaction, def.opciones(apuesta, resto)));
    }
}

// Abre una sala desde 🃏 Salas: comprueba el mantenimiento y la regla de `casino` y la de la sala (canal, rol y apagado).
async function abrirSala(client, base, interaction, sala) {
    const def = SALAS[sala];
    if (!def) return;
    if (!base.guildId) {
        await base.reply(efimero("Esto solo funciona en un servidor."));
        return;
    }
    const bloqueo = mantenimiento.mensajeSiBloquea(base);
    if (bloqueo) {
        await base.reply(efimero(bloqueo));
        return;
    }
    for (const [regla, etiqueta] of [
        ["casino", null],
        [sala, def.etiqueta],
    ]) {
        const acl = guildSettings.isCommandAllowed(base, regla, etiqueta);
        if (!acl.ok) {
            await base.reply(efimero(acl.message || "⛔ Acción no permitida aquí."));
            return;
        }
    }
    await def.abrir(client, base, interaction);
}

// Adapta reply/deferReply a update/deferUpdate para que los juegos editen el mensaje del panel en
// lugar de crear uno nuevo. Al editar se quitan los flags: lo privado no se puede cambiar al editar
// (antes era `ephemeral: true`, que update() ignoraba; los flags sí llegan a Discord).
// Un aviso privado sin embeds ("no te llega el saldo"...) no sustituye al panel: va aparte, solo para ti,
// para que puedas cambiar la apuesta sin volver a empezar.
function makeFakeInteraction(interaction, optionsMap) {
    let replied = false;
    const opcion = (name) => (optionsMap[name] !== undefined ? optionsMap[name] : null);
    const esAviso = (p) => Boolean(p.flags) && !(p.flags & FLAG_V2) && !p.embeds?.length;
    // Conserva los adjuntos solo si el payload ya los pide (la referencia `{ id, filename }` de conservar un GIF).
    const editarV2 = (payload) => (payload && payload.flags & FLAG_V2 ? edicionV2(payload, { conservarAdjuntos: true }) : payload);
    const fake = {
        ...interaction,
        options: { getInteger: opcion, getString: opcion, getBoolean: opcion },
        reply: async (payload) => {
            if (!replied && esAviso(payload)) {
                replied = true;
                return interaction.reply({ ...payload, flags: MessageFlags.Ephemeral });
            }
            if (!replied) {
                replied = true;
                if (payload.flags & FLAG_V2) return interaction.update(editarV2(payload));
                const { flags: _flags, ...edicion } = payload;
                return interaction.update(edicion);
            }
            return interaction.followUp({ ...payload, flags: MessageFlags.Ephemeral });
        },
        editReply: async (payload) => interaction.editReply(editarV2(payload)),
        deferReply: async () => interaction.deferUpdate(),
        followUp: async (payload) => interaction.followUp(payload),
    };
    // Su deferReply es un deferUpdate: borrar el diferido borraría el panel del jugador.
    return marcarDiferidoUpdate(fake);
}
