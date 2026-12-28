// Conversación por voz en directo con el Duende (Gemini Live API): audio bidireccional real,
// no por turnos como /escuchar (Vosk + TTS por lotes, que sigue igual y sin tocar — esto es
// una funcionalidad nueva y aparte, /conversación).
//
// El coste por minuto es bajo (~$0,005/min entrada + $0,018/min salida), pero se cobra
// mientras la conexión esté abierta, no solo cuando alguien habla — por eso hay un corte por
// inactividad y un tope de duración, los dos obligatorios, no opcionales.

const { createLogger } = require("../../core/logger");

const log = createLogger("Duende").child("VozEnVivo");

const { sesiones, hayConversacionActiva, pararConversacion, comprobarInicio, crearSesion, limpiarSesion } = require("./liveVoz/sesion");
const {
    construirDeclaracionesHerramientas,
    construirInstruccionesSistema,
    responderLlamadasHerramientas,
} = require("./liveVoz/declaraciones");
const { conectarVoz, conectarSalida, conectarGemini, saludar } = require("./liveVoz/conexion");
const { escucharHablantes, programarLimites } = require("./liveVoz/captura");
const { LIVE_MODEL, LIVE_VOICE } = require("./liveVoz/constantes");
const { publicar: publicarResumen } = require("./liveVoz/resumen");
const conversacionVoz = require("../../systems/conversacionVoz");
const perfiles = require("../../systems/duende/perfiles");

async function empezarConversacion(
    interaction,
    { onTerminada, soloSiLeLlaman = true, soloEscuchaA = null, tertulia = false, personalidadId = null } = {},
) {
    const comprobacion = comprobarInicio(interaction, { tertulia, soloEscuchaA });
    if (comprobacion.error) return { ok: false, error: comprobacion.error };
    const { voiceChannel } = comprobacion;

    const guildId = interaction.guildId;
    // El canal de TEXTO desde donde se pide, igual que con las herramientas del chat normal.
    const channelId = interaction.channelId;
    const toolContext = {
        guildId,
        userId: interaction.user.id,
        member: interaction.member || null,
        guild: interaction.guild,
        channel: interaction.channel || null,
        channelId,
        ...(tertulia && { tertulia: true }),
    };
    const declaraciones = construirDeclaracionesHerramientas(guildId, channelId);
    const personalidad = personalidadId ? perfiles.obtenerPersonalidad(personalidadId) : null;
    const systemInstruction = construirInstruccionesSistema(channelId, { tertulia, personalidadId: personalidad?.id || null });

    const sesion = crearSesion({ onTerminada, soloSiLeLlaman, soloEscuchaA, tertulia });
    sesion.toolContext = toolContext;
    sesion.textChannel = interaction.channel || null;
    // Al terminar, un resumen en el canal de texto desde el que se pidió (#395; sin transcripciones, nada).
    sesion.resumir = (transcripcion) => void publicarResumen(interaction.client, channelId, transcripcion);
    sesiones.set(guildId, sesion);
    conversacionVoz.registrar(guildId, {
        modo: "directo",
        canalId: voiceChannel.id,
        abiertaPor: interaction.user?.id ?? null,
        abiertaPorNombre: interaction.user?.username ?? null,
        canalTextoId: channelId,
    });

    try {
        sesion.connection = await conectarVoz(interaction, voiceChannel);
        conectarSalida(sesion.connection, sesion);
        sesion.liveSession = await conectarGemini(interaction, voiceChannel, sesion, { systemInstruction, declaraciones, toolContext });
        log.info(`Sesión de Gemini Live conectada (modelo ${LIVE_MODEL}, voz ${LIVE_VOICE}).`);
        saludar(sesion.liveSession);
        escucharHablantes(interaction, sesion);
        programarLimites(sesion, guildId);
        return { ok: true, voiceChannel, personalidad };
    } catch (err) {
        sesiones.delete(guildId);
        conversacionVoz.cerrar(guildId);
        limpiarSesion(sesion);
        log.warn(`No se pudo empezar la conversación en directo: ${err.stack || err.message}`);
        return { ok: false, error: err.aviso ?? "No se pudo conectar. Inténtalo otra vez en un momento." };
    }
}

module.exports = {
    hayConversacionActiva,
    empezarConversacion,
    pararConversacion,
    construirDeclaracionesHerramientas,
    construirInstruccionesSistema,
    responderLlamadasHerramientas,
};
