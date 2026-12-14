const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const {
    createAudioResource,
    createAudioPlayer,
    joinVoiceChannel,
    getVoiceConnection,
    entersState,
    VoiceConnectionStatus,
    AudioPlayerStatus,
    StreamType,
} = require("@discordjs/voice");
const { getTtsAudioStream } = require("../../services/tts");
const { VOCES_EDGE } = require("../../services/edgeTts");
const vozAjustes = require("../../systems/duende/vozAjustes");
const { logInfo, logError } = require("../../core/logger");
const presencia = require("../../systems/presencia");
const ocupacion = require("../../systems/ocupacion");
const { conErrorVigilado } = require("../../core/conexionVoz");

// Cola por guild: guildId -> Array<{text, voice, username}>; voice = { voz, velocidad, tono, volumen }
const queues = new Map();
// Player activo por guild
const players = new Map();

async function getEdgeStream(text, a) {
    return getTtsAudioStream(text, { voice: a.voz, velocidad: a.velocidad, tono: a.tono, volumen: a.volumen });
}

/** ¿Hay un /tts hablando o texto en cola en el servidor? (lo mira /conectar para no salir en mitad de una frase). */
function estaHablando(guildId) {
    const id = String(guildId);
    return players.has(id) || (queues.get(id)?.length ?? 0) > 0;
}
ocupacion.registrar("tts", estaHablando, ocupacion.REINTENTO_CORTO_MS);

/**
 * Cuando la cola se vacía, la conexión se cierra un poco después (por si llega otro mensaje enseguida).
 * No se cierra si la conexión es la de /conectar: esa la decide su presencia (#499).
 */
function desconectarTrasCola(connection) {
    if (presencia.esDePresencia(connection.joinConfig?.guildId, connection)) return;
    setTimeout(() => {
        try {
            connection.destroy();
        } catch (e) {
            logInfo(`[TTS] La conexión ya estaba destruida: ${e.message}`);
        }
    }, 2000);
}

async function processQueue(guildId, connection) {
    const queue = queues.get(guildId);
    if (!queue || queue.length === 0) {
        players.delete(guildId);
        desconectarTrasCola(connection);
        return;
    }

    const { text, voice, username, avisar } = queue.shift();
    logInfo(`[TTS] Reproduciendo para ${username}: "${text.slice(0, 40)}..." con ${vozAjustes.describir(voice)}`);

    const player = createAudioPlayer();
    players.set(guildId, player);
    connection.subscribe(player);

    try {
        const stream = await getEdgeStream(text, voice);
        const resource = createAudioResource(stream, {
            inputType: StreamType.Arbitrary,
            inlineVolume: true,
        });
        resource.volume.setVolume(1.0);
        player.play(resource);
    } catch (err) {
        logError("[TTS] Error generando el audio:", err);
        // Antes no se avisaba: el bot entraba al canal y no decía nada.
        avisar?.("❌ No he podido generar el audio ahora mismo. Prueba otra vez en un rato.");
        processQueue(guildId, connection);
        return;
    }

    player.on(AudioPlayerStatus.Idle, () => {
        processQueue(guildId, connection);
    });
    player.on("error", (err) => {
        logError("[TTS] Error en reproductor:", err);
        processQueue(guildId, connection);
    });
}

/**
 * Devuelve la conexión de voz del servidor lista para hablar, reutilizándola si existe o uniéndose al canal.
 * Si no se puede conectar, avisa al usuario y devuelve null.
 */
async function obtenerConexion(interaction, channel, guildId) {
    // Si /conectar me ha puesto en un canal, hablo por esa conexión si es el mismo canal, y no me muevo de allí (#499).
    const presente = presencia.actual(guildId);
    if (presente) {
        if (presente.canalId === channel.id) return presente.conexion;
        queues.delete(guildId);
        await interaction.editReply({
            content: presente.guardia
                ? `❌ Ahora mismo estoy de guardia en **${presente.canalNombre}**. Entra ahí para oírme.`
                : `❌ Ahora mismo estoy en **${presente.canalNombre}** por /conectar. Entra ahí, o pide que me salga con /conectar.`,
        });
        return null;
    }
    // Conectar o reutilizar conexión
    let connection = getVoiceConnection(guildId);
    // Si la conexión existente no está lista, es probable que quedara colgada
    // tras un timeout anterior; la destruimos para forzar una reconexión limpia.
    if (connection && connection.state.status !== VoiceConnectionStatus.Ready) {
        try {
            connection.destroy();
        } catch (e) {
            logInfo(`[TTS] La conexión ya estaba destruida: ${e.message}`);
        }
        connection = null;
    }
    if (connection) return connection;

    try {
        connection = conErrorVigilado(
            joinVoiceChannel({
                channelId: channel.id,
                guildId,
                adapterCreator: channel.guild.voiceAdapterCreator,
                selfDeaf: false,
            }),
        );
        // 20s: el handshake UDP de voz puede tardar más de lo normal en algunas redes/hosts.
        await entersState(connection, VoiceConnectionStatus.Ready, 20_000);
        return connection;
    } catch (err) {
        logError("[TTS] Error conectando al canal:", err);
        try {
            connection?.destroy();
        } catch (e) {
            logInfo(`[TTS] La conexión ya estaba destruida: ${e.message}`);
        }
        await interaction.editReply({ content: "❌ No pude conectarme al canal de voz." });
        queues.delete(guildId);
        return null;
    }
}

module.exports = {
    estaHablando,
    data: new SlashCommandBuilder()
        .setName("tts")
        .setDescription("El bot lee en voz alta el texto en tu canal de voz.")
        .addStringOption((option) => option.setName("texto").setDescription("Texto que quieres que lea el bot").setRequired(true))
        .addStringOption((option) =>
            option
                .setName("voz")
                .setDescription("Voz a utilizar (por defecto, la del servidor en /paneladmin → 🤖 Duende).")
                .setRequired(false)
                .addChoices(...VOCES_EDGE.map((v) => ({ name: `${v.nombre} — ${v.detalle}`, value: v.id }))),
        ),

    async run(client, interaction) {
        const text = interaction.options.getString("texto");
        // La voz elegida (o la global), con la velocidad, el tono y el volumen globales del servidor.
        const global = vozAjustes.vozGlobal(interaction.guild?.id);
        const elegida = interaction.options.getString("voz");
        const voice = elegida ? { ...global, voz: elegida } : global;
        const member = interaction.member;
        const channel = member?.voice?.channel;

        if (!channel) {
            await interaction.reply({ content: "❌ Debes estar en un canal de voz para usar TTS.", flags: MessageFlags.Ephemeral });
            return;
        }

        const permissions = channel.permissionsFor(interaction.guild.members.me);
        if (!permissions.has("Connect") || !permissions.has("Speak")) {
            await interaction.reply({ content: "❌ No tengo permisos para entrar o hablar en ese canal.", flags: MessageFlags.Ephemeral });
            return;
        }

        const guildId = interaction.guild.id;

        // Añadir a la cola
        if (!queues.has(guildId)) queues.set(guildId, []);
        const avisar = (content) =>
            interaction
                .followUp({ content, flags: MessageFlags.Ephemeral })
                .catch((e) => logError("[TTS] No se pudo avisar del fallo:", e));
        queues.get(guildId).push({ text, voice, username: interaction.user.username, avisar });

        const position = queues.get(guildId).length;
        const voiceLabel = vozAjustes.describir(voice);

        // Si ya hay un player activo, confirmar que se ha encolado
        if (players.has(guildId)) {
            await interaction.reply({
                content: `🔁 Añadido a la cola (posición ${position}) — voz: **${voiceLabel}**`,
                flags: MessageFlags.Ephemeral,
            });
            return;
        }

        await interaction.reply({
            content: `🔊 Reproduciendo con voz **${voiceLabel}**...`,
            flags: MessageFlags.Ephemeral,
        });

        const connection = await obtenerConexion(interaction, channel, guildId);
        if (!connection) return;

        processQueue(guildId, connection);
    },
};
