// 💬 Conversación gratis por turnos del panel /voz (#713): escucha a una persona de tu canal de voz,
// transcribe lo que dice (Vosk, local) y el Duende le responde por voz; se re-arma para la siguiente frase.
// Corta tras 5 minutos sin hablar y a los 30 minutos como máximo, sin tope diario.
const { createLogger } = require("../core/logger");
const stt = require("../services/stt");
const { hablar: hablarDuende } = require("../services/duende/chat/hablar");
const presencia = require("./presencia");
const ocupacion = require("./ocupacion");
const conversacionVoz = require("./conversacionVoz");
const perfiles = require("./duende/perfiles");

const log = createLogger("STT");

const SIN_HABLAR_MS = 5 * 60 * 1000;
const MAX_DURACION_MS = 30 * 60 * 1000;
const NO_CANAL = "¡Debes estar en un canal de voz!";
const MISMO_CANAL = "Ese usuario debe estar en tu mismo canal de voz para poder escucharlo.";
const NO_ENTENDIDO = "No pude entender el audio. Habla 2-4s más cerca del micro y deja 1-2s de silencio al final.";
const SIN_PERMISOS = "Me faltan permisos para conectar o hablar en ese canal.";
const MOTIVO_INACTIVIDAD = "5 min sin hablar";
const MOTIVO_MAX = "tope de 30 min de duración";
const MOTIVO_COLGADA = "pedido desde /voz";
const MOTIVO_SIN_CONEXION = "sin conexión de voz";
const MOTIVO_FALLOS = "escucha fallando";
// Fallos seguidos de escucha (no del plazo) antes de rendirse y no entrar en bucle.
const MAX_FALLOS_SEGUIDOS = 3;

// guildId -> sesión de conversación por turnos en curso (una a la vez por servidor).
const activas = new Map();

const { nombreSeguro, AVISO_TOPE_MS } = conversacionVoz;

function estaEscuchando(guildId) {
    return activas.has(String(guildId));
}

function avisoYaEscuchando(sesion) {
    return `💬 Ya hay una conversación por turnos con **${sesion.usuarioNombre}** en este servidor. Espera a que termine o púlsame 📞 Colgar en /voz.`;
}

function pararAudio(sesion) {
    try {
        const cortar = sesion.deps?.detenerVoz || require("../services/duende/voz").detenerVoz;
        cortar(sesion.guildId);
    } catch (e) {
        log.debug(`No se pudo cortar la voz al terminar la conversación: ${e.message}`);
    }
}

/** ¿Sigue viva la conexión de voz del servidor? Se puede sustituir en los tests con `deps.conexionViva`. */
function conexionSigueViva(sesion, deps) {
    if (typeof deps.conexionViva === "function") return Boolean(deps.conexionViva(sesion.guildId));
    try {
        const { getVoiceConnection } = require("@discordjs/voice");
        const conexion = getVoiceConnection(sesion.guildId);
        if (!conexion) return false;
        const estado = conexion.state?.status;
        return estado !== "destroyed" && estado !== "disconnected";
    } catch {
        return false;
    }
}

/** Un abandono de la escucha: el plazo corta; un fallo re-arma si la conexión sigue viva, con un tope de fallos seguidos. */
function manejarAbandono(sesion, turno, deps, razon, motivoPlazo) {
    if (activas.get(sesion.guildId) !== sesion || sesion.cancelada) return;
    if (sesion.turno !== turno) return;
    if (razon === "cancelado") return;
    if (razon === "tiempo") {
        terminarSesion(sesion.guildId, sesion, motivoPlazo);
        return;
    }
    if (razon === "conexion" || !conexionSigueViva(sesion, deps)) {
        terminarSesion(sesion.guildId, sesion, MOTIVO_SIN_CONEXION);
        return;
    }
    sesion.fallosSeguidos += 1;
    if (sesion.fallosSeguidos >= MAX_FALLOS_SEGUIDOS) {
        terminarSesion(sesion.guildId, sesion, MOTIVO_FALLOS);
        return;
    }
    log.warn(`Fallo de escucha en ${sesion.guildId} (${razon}); vuelvo a escuchar (${sesion.fallosSeguidos}/${MAX_FALLOS_SEGUIDOS})`);
    escucharTurno(sesion, false, deps).catch((e) => log.error(`No se pudo reanudar la escucha en el canal ${sesion.canalId}:`, e));
}

/** Cierra la conexión de voz si la abrió esta conversación (no si es la de /voz o la guardia). */
function cerrarConexionPropia(sesion) {
    try {
        const { getVoiceConnection } = require("@discordjs/voice");
        const conexion = getVoiceConnection(sesion.guildId);
        if (!conexion) return;
        const pres = sesion.deps?.presencia || presencia;
        if (pres.esDePresencia?.(sesion.guildId, conexion)) return;
        conexion.destroy();
    } catch (e) {
        log.debug(`No se pudo cerrar la conexión de voz al terminar: ${e.message}`);
    }
}

/** Termina la sesión si sigue siendo esta: una sesión vieja abandonada no libera una más nueva. */
function terminarSesion(guildId, sesion, motivo) {
    const id = String(guildId);
    if (activas.get(id) !== sesion) return false;
    activas.delete(id);
    sesion.cancelada = true;
    clearTimeout(sesion.timerMax);
    clearTimeout(sesion.timerAviso);
    try {
        sesion.aborto?.abort();
    } catch (e) {
        log.debug(`No se pudo cancelar la escucha pendiente: ${e.message}`);
    }
    sesion.aborto = null;
    conversacionVoz.cerrar(id);
    conversacionVoz.avisarEnCanal(sesion.textChannel, conversacionVoz.textoFin("gratis", motivo));
    pararAudio(sesion);
    cerrarConexionPropia(sesion);
    log.info(`Conversación por turnos terminada en el servidor ${id}${motivo ? ` (${motivo})` : ""}`);
    try {
        sesion.onTerminada?.(motivo);
    } catch (e) {
        log.warn(`Error avisando del fin de la conversación: ${e.message}`);
    }
    return true;
}

async function avisarNoEntendido(textChannel) {
    if (!textChannel || !textChannel.isTextBased?.()) return;
    try {
        await textChannel.send(NO_ENTENDIDO);
    } catch (e) {
        log.warn(`No se pudo avisar en el canal de texto: ${e.message}`);
    }
}

function interaccionDeVoz(sesion, ctx, transcript) {
    return {
        guild: ctx.guild,
        guildId: sesion.guildId,
        channelId: sesion.textChannel?.id || null,
        channel: sesion.textChannel,
        user: ctx.user,
        member: ctx.member,
        forceVoiceReply: true,
        silentTextReply: true,
        conversacionGratis: true,
        personalidadId: sesion.personalidadId || null,
        cancelado: () => sesion.cancelada,
        options: {
            getSubcommand: () => "talk",
            getString: (name) => (name === "texto" ? transcript : name === "personality" ? sesion.personalidadId || null : null),
        },
        deferReply: async () => {},
        editReply: async () => {},
        followUp: async () => {},
    };
}

async function alEscuchar(sesion, esPrimero, deps, transcript, ctx) {
    if (activas.get(sesion.guildId) !== sesion || sesion.cancelada) return;
    sesion.fallosSeguidos = 0;
    if (!transcript || !String(transcript).trim()) {
        if (esPrimero) await avisarNoEntendido(sesion.textChannel);
        if (activas.get(sesion.guildId) !== sesion || sesion.cancelada) return;
        // Un ruido o una tos no corta la conversación ni renueva el plazo de 5 min sin hablar.
        await escucharTurno(sesion, false, deps);
        return;
    }
    const hablar = deps.hablar || hablarDuende;
    const interaccion = interaccionDeVoz(sesion, ctx, transcript);
    try {
        await hablar(sesion.client, interaccion);
    } catch (e) {
        log.error("No se pudo responder por voz:", e);
        terminarSesion(sesion.guildId, sesion, "error al responder");
        return;
    }
    // Si ha pedido «vete» y el bot ha salido del canal, la conversación termina limpia: no se re-arma.
    if (interaccion.vozDesconectada) {
        terminarSesion(sesion.guildId, sesion, "pedido por voz");
        return;
    }
    if (activas.get(sesion.guildId) !== sesion) return;
    // Siguiente turno: se renueva el plazo de 5 min sin hablar (el tope de 30 min sigue corriendo).
    sesion.sinHablarHasta = Date.now() + SIN_HABLAR_MS;
    conversacionVoz.marcarActividad(sesion.guildId);
    await escucharTurno(sesion, false, deps);
}

/** Deja escuchando la próxima intervención del usuario hasta el plazo de inactividad o el tope de duración. */
async function escucharTurno(sesion, esPrimero, deps = {}) {
    const sttSvc = deps.stt || stt;
    const ahora = Date.now();
    const hastaInactividad = Math.max(0, sesion.sinHablarHasta - ahora);
    const hastaMax = Math.max(0, sesion.maxHasta - ahora);
    const motivoPlazo = hastaMax <= hastaInactividad ? MOTIVO_MAX : MOTIVO_INACTIVIDAD;
    const timeoutMs = Math.max(1, Math.min(hastaInactividad, hastaMax));
    const turno = { aborto: new AbortController() };
    sesion.turno = turno;
    sesion.aborto = turno.aborto;
    await sttSvc
        .listenAndTranscribe(
            sesion.client,
            sesion.guildId,
            sesion.canalId,
            sesion.usuarioId,
            (transcript, ctx) => alEscuchar(sesion, esPrimero, deps, transcript, ctx),
            {
                timeoutMs,
                signal: turno.aborto.signal,
                alAbandonar: (razon) => manejarAbandono(sesion, turno, deps, razon, motivoPlazo),
            },
        )
        .catch((e) => {
            log.error(`No se pudo empezar a escuchar en el canal ${sesion.canalId}:`, e);
            terminarSesion(sesion.guildId, sesion, "error de escucha");
        });
}

function comprobarInicio(interaction, deps = {}) {
    const guildId = interaction?.guildId;
    if (!guildId) return { error: "Esto solo funciona en un servidor." };
    const actual = activas.get(String(guildId));
    if (actual) return { error: avisoYaEscuchando(actual) };
    const canal = interaction.member?.voice?.channel;
    if (!canal) return { error: NO_CANAL };
    const pres = deps.presencia || presencia;
    const oc = deps.ocupacion || ocupacion;
    const presente = pres.actual(guildId);
    if (presente?.guardia) return { error: pres.avisoGuardia(presente) };
    if (oc.ocupado(guildId, "tts")) return { error: "Ahora mismo estoy leyendo por /voz. Espera a que termine." };
    if (oc.ocupado(guildId, "sonidos")) return { error: "Ahora mismo suena un sonido en el servidor. Espera a que termine." };
    if (oc.ocupado(guildId, "conversacion"))
        return { error: "Ahora mismo hay una conversación de voz en marcha. Púlsame 📞 Colgar en /voz para terminarla." };
    if (presente && String(presente.canalId) !== String(canal.id)) {
        return {
            error: `🔌 Ahora mismo estoy en **${nombreSeguro(presente.canalNombre || presente.canalId)}** por /voz. Entra ahí, o pídeme que me salga con /voz.`,
        };
    }
    const permisos = canal.permissionsFor?.(interaction.guild?.members?.me);
    if (permisos && (!permisos.has("Connect") || !permisos.has("Speak"))) return { error: SIN_PERMISOS };
    return { canal };
}

async function miembroEnCanal(interaction, canal, usuario) {
    let miembro = null;
    try {
        miembro = await interaction.guild?.members?.fetch?.(usuario.id);
    } catch (e) {
        log.warn(`No se pudo obtener el miembro ${usuario.id}: ${e.message}`);
    }
    return miembro && miembro.voice && miembro.voice.channelId === canal.id ? miembro : null;
}

function crearSesion(interaction, canal, usuario, deps, opciones, ahora) {
    return {
        guildId: String(interaction.guildId),
        canalId: canal.id,
        usuarioId: usuario.id,
        usuarioNombre: nombreSeguro(usuario.username || usuario.globalName),
        textChannel: interaction.channel,
        client: interaction.client,
        abiertaPor: interaction.user?.id ?? null,
        abiertaPorNombre: nombreSeguro(interaction.user?.username || interaction.user?.globalName),
        iniciadaEn: ahora,
        sinHablarHasta: ahora + SIN_HABLAR_MS,
        maxHasta: ahora + MAX_DURACION_MS,
        cancelada: false,
        aborto: null,
        turno: null,
        fallosSeguidos: 0,
        deps,
        onTerminada: opciones.onTerminada || null,
        personalidadId: opciones.personalidadId || null,
        timerMax: null,
        timerAviso: null,
    };
}

/**
 * Empieza la conversación gratis por turnos con una persona (por defecto, quien pulsa) en su mismo canal de voz.
 * @returns {Promise<{ok: true, usuario: object} | {ok: false, aviso: string}>}
 */
async function iniciarConversacion(interaction, opciones = {}, deps = {}) {
    const revision = comprobarInicio(interaction, deps);
    if (revision.error) return { ok: false, aviso: revision.error };
    const { canal } = revision;
    const usuario = opciones.usuario || interaction.user;
    if (!(await miembroEnCanal(interaction, canal, usuario))) return { ok: false, aviso: MISMO_CANAL };
    const guildId = String(interaction.guildId);
    // Doble envío a la vez: la que reserva primero sigue; la otra no deja una segunda conversación.
    const otra = activas.get(guildId);
    if (otra) return { ok: false, aviso: avisoYaEscuchando(otra) };
    const ahora = Date.now();
    const personalidad = opciones.personalidadId ? perfiles.obtenerPersonalidad(opciones.personalidadId) : null;
    const sesion = crearSesion(interaction, canal, usuario, deps, { ...opciones, personalidadId: personalidad?.id || null }, ahora);
    activas.set(guildId, sesion);
    conversacionVoz.registrar(guildId, {
        modo: "gratis",
        canalId: canal.id,
        abiertaPor: sesion.abiertaPor,
        abiertaPorNombre: sesion.abiertaPorNombre,
        canalTextoId: interaction.channelId ?? interaction.channel?.id ?? null,
        escuchaA: usuario.id,
        iniciadaEn: ahora,
    });
    conversacionVoz.avisarEnCanal(sesion.textChannel, conversacionVoz.textoInicioGratis(sesion.usuarioNombre, personalidad));
    sesion.timerMax = setTimeout(() => terminarSesion(guildId, sesion, MOTIVO_MAX), MAX_DURACION_MS);
    sesion.timerMax.unref?.();
    const restanteAviso = MAX_DURACION_MS - AVISO_TOPE_MS;
    if (restanteAviso > 0) {
        sesion.timerAviso = setTimeout(() => {
            if (activas.get(guildId) !== sesion || sesion.cancelada) return;
            conversacionVoz.avisarEnCanal(sesion.textChannel, conversacionVoz.textoAvisoPocoTiempo("gratis"));
        }, restanteAviso);
        sesion.timerAviso.unref?.();
    }
    log.info(
        `Conversación por turnos con ${usuario.username || usuario.id} en ${canal.name || canal.id} (pedido por ${interaction.user?.tag || interaction.user?.id})`,
    );
    escucharTurno(sesion, true, deps).catch((e) => log.error(`No se pudo empezar a escuchar en el canal ${canal.id}:`, e));
    return { ok: true, usuario, personalidad };
}

/** Corta la conversación por turnos en curso (📞 Colgar). */
function detener(guildId, motivo = MOTIVO_COLGADA) {
    const sesion = activas.get(String(guildId));
    if (!sesion) return false;
    return terminarSesion(String(guildId), sesion, motivo);
}

/** Solo para tests. */
function _reiniciar() {
    const viejas = [...activas.values()];
    activas.clear();
    for (const sesion of viejas) {
        clearTimeout(sesion.timerMax);
        clearTimeout(sesion.timerAviso);
        sesion.cancelada = true;
        try {
            sesion.aborto?.abort();
        } catch {
            /* ya estaba cerrada */
        }
    }
    conversacionVoz._reiniciar();
}

module.exports = {
    SIN_HABLAR_MS,
    MAX_DURACION_MS,
    MAX_FALLOS_SEGUIDOS,
    MOTIVO_SIN_CONEXION,
    MOTIVO_FALLOS,
    NO_CANAL,
    MISMO_CANAL,
    NO_ENTENDIDO,
    SIN_PERMISOS,
    estaEscuchando,
    avisoYaEscuchando,
    iniciarConversacion,
    iniciarEscucha: iniciarConversacion,
    detener,
    colgar: detener,
    _reiniciar,
};
