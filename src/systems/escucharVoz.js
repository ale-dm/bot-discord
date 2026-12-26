// 👂 Escuchar por voz desde el panel /voz (#971): escucha a una persona de tu canal de voz, transcribe lo que
// dice (Vosk, local) y el Duende le responde por voz; tras cada respuesta se re-arma para la siguiente frase.
const { createLogger } = require("../core/logger");
const stt = require("../services/stt");
const { hablar: hablarDuende } = require("../services/duende/chat/hablar");
const presencia = require("./presencia");
const ocupacion = require("./ocupacion");

const log = createLogger("STT");

// Tras cada respuesta hablada, el Duende se re-arma solo para tu siguiente frase durante
// esta ventana, sin que haga falta volver a pulsar Escuchar en mitad de la charla.
const DUENDE_VOICE_ACTIVE_WINDOW_MS = Number(process.env.DUENDE_VOICE_ACTIVE_WINDOW_MS || 60 * 1000);
const NO_CANAL = "¡Debes estar en un canal de voz!";
const MISMO_CANAL = "Ese usuario debe estar en tu mismo canal de voz para poder escucharlo.";
const NO_ENTENDIDO = "No pude entender el audio. Habla 2-4s más cerca del micro y deja 1-2s de silencio al final.";

// guildId -> sesión de escucha en curso (una a la vez por servidor).
const activas = new Map();

const nombreSeguro = (nombre) =>
    String(nombre ?? "")
        .replace(/[*_~`|>]/g, "")
        .trim() || "alguien";

function estaEscuchando(guildId) {
    return activas.has(String(guildId));
}

function avisoYaEscuchando(sesion) {
    return `👂 Ya estoy escuchando a **${sesion.usuarioNombre}** en este servidor. Espera a que termine.`;
}

/** Termina la sesión activa (si sigue siendo esta): no deja escuchas colgadas de un tiempo agotado o un fallo. */
function terminarSesion(guildId, sesion) {
    if (sesion?.temporizador) {
        clearTimeout(sesion.temporizador);
        sesion.temporizador = null;
    }
    if (activas.get(guildId) === sesion) activas.delete(guildId);
}

/** Los tiempos de espera de stt y de la propia sesión son los mismos: si nadie habla, se libera la escucha. */
function programarCaducidad(sesion, esperaMs) {
    if (sesion.temporizador) clearTimeout(sesion.temporizador);
    sesion.temporizador = setTimeout(() => terminarSesion(sesion.guildId, sesion), esperaMs);
    sesion.temporizador.unref?.();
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
        channel: sesion.textChannel,
        user: ctx.user,
        member: ctx.member,
        forceVoiceReply: true,
        silentTextReply: true,
        options: {
            getSubcommand: () => "talk",
            getString: (name) => (name === "texto" ? transcript : null),
        },
        deferReply: async () => {},
        editReply: async () => {},
        followUp: async () => {},
    };
}

async function alEscuchar(sesion, esPrimero, deps, transcript, ctx) {
    if (activas.get(sesion.guildId) !== sesion) return;
    if (sesion.temporizador) {
        clearTimeout(sesion.temporizador);
        sesion.temporizador = null;
    }
    if (!transcript || !String(transcript).trim()) {
        if (esPrimero) await avisarNoEntendido(sesion.textChannel);
        // En un turno de re-arme, el silencio termina la sesión en silencio (hay que volver a pulsar Escuchar).
        terminarSesion(sesion.guildId, sesion);
        return;
    }
    const hablar = deps.hablar || hablarDuende;
    const interaccion = interaccionDeVoz(sesion, ctx, transcript);
    try {
        await hablar(sesion.client, interaccion);
    } catch (e) {
        log.error("No se pudo responder por voz:", e);
        terminarSesion(sesion.guildId, sesion);
        return;
    }
    // Si ha pedido «vete» y el bot ha salido del canal, la escucha termina limpia: no se re-arma.
    if (interaccion.vozDesconectada) {
        terminarSesion(sesion.guildId, sesion);
        return;
    }
    if (activas.get(sesion.guildId) !== sesion) return;
    // Charla activa: se re-arma solo para la siguiente frase (ventana más corta).
    await escucharTurno(sesion, false, deps);
}

/** Deja escuchando la próxima intervención del usuario; con timeoutMs acota el turno de re-arme. */
async function escucharTurno(sesion, esPrimero, deps = {}) {
    const sttSvc = deps.stt || stt;
    const timeoutMs = esPrimero ? undefined : DUENDE_VOICE_ACTIVE_WINDOW_MS;
    const espera = Number(timeoutMs ?? process.env.STT_LISTEN_TIMEOUT_MS ?? 5 * 60 * 1000);
    programarCaducidad(sesion, espera);
    await sttSvc
        .listenAndTranscribe(
            sesion.client,
            sesion.guildId,
            sesion.canalId,
            sesion.usuarioId,
            (transcript, ctx) => alEscuchar(sesion, esPrimero, deps, transcript, ctx),
            { timeoutMs },
        )
        .catch((e) => {
            log.error(`No se pudo empezar a escuchar en el canal ${sesion.canalId}:`, e);
            terminarSesion(sesion.guildId, sesion);
        });
}

/**
 * Empieza a escuchar a una persona (por defecto, quien pulsa) en su mismo canal de voz.
 * @returns {Promise<{ok: true, usuario: object} | {ok: false, aviso: string}>}
 */
async function iniciarEscucha(interaction, opciones = {}, deps = {}) {
    const guildId = interaction?.guildId;
    if (!guildId) return { ok: false, aviso: "Esto solo funciona en un servidor." };
    const actual = activas.get(guildId);
    if (actual) return { ok: false, aviso: avisoYaEscuchando(actual) };
    const canal = interaction.member?.voice?.channel;
    if (!canal) return { ok: false, aviso: NO_CANAL };
    const pres = deps.presencia || presencia;
    const oc = deps.ocupacion || ocupacion;
    const presente = pres.actual(guildId);
    if (presente?.guardia) return { ok: false, aviso: pres.avisoGuardia(presente) };
    if (oc.ocupado(guildId, "tts")) return { ok: false, aviso: "Ahora mismo estoy leyendo por /voz. Espera a que termine." };
    if (oc.ocupado(guildId, "sonidos")) return { ok: false, aviso: "Ahora mismo suena un sonido en el servidor. Espera a que termine." };
    if (oc.ocupado(guildId, "conversacion"))
        return {
            ok: false,
            aviso: "Ahora mismo hay una conversación de voz en directo en marcha. Pídeme que cuelgue o púlsame 📞 Colgar en /voz.",
        };
    if (presente && String(presente.canalId) !== String(canal.id)) {
        return {
            ok: false,
            aviso: `🔌 Ahora mismo estoy en **${nombreSeguro(presente.canalNombre || presente.canalId)}** por /voz. Entra ahí, o pídeme que me salga con /voz.`,
        };
    }
    const usuario = opciones.usuario || interaction.user;
    let targetMember = null;
    try {
        targetMember = await interaction.guild?.members?.fetch?.(usuario.id);
    } catch (e) {
        log.warn(`No se pudo obtener el miembro ${usuario.id}: ${e.message}`);
    }
    if (!targetMember || !targetMember.voice || targetMember.voice.channelId !== canal.id) {
        return { ok: false, aviso: MISMO_CANAL };
    }
    // Doble pulsación a la vez: la que reserva primero sigue; la otra no deja una segunda escucha.
    const otra = activas.get(guildId);
    if (otra) return { ok: false, aviso: avisoYaEscuchando(otra) };
    const sesion = {
        guildId,
        canalId: canal.id,
        usuarioId: usuario.id,
        usuarioNombre: nombreSeguro(usuario.username || usuario.globalName),
        textChannel: interaction.channel,
        client: interaction.client,
        temporizador: null,
    };
    activas.set(guildId, sesion);
    log.info(
        `Escuchando a ${usuario.username || usuario.id} en ${canal.name || canal.id} (pedido por ${interaction.user?.tag || interaction.user?.id})`,
    );
    escucharTurno(sesion, true, deps).catch((e) => log.error(`No se pudo empezar a escuchar en el canal ${canal.id}:`, e));
    return { ok: true, usuario };
}

/** Solo para tests. */
function _reiniciar() {
    for (const sesion of activas.values()) {
        if (sesion.temporizador) clearTimeout(sesion.temporizador);
    }
    activas.clear();
}

module.exports = {
    DUENDE_VOICE_ACTIVE_WINDOW_MS,
    NO_CANAL,
    MISMO_CANAL,
    NO_ENTENDIDO,
    estaEscuchando,
    avisoYaEscuchando,
    iniciarEscucha,
    _reiniciar,
};
