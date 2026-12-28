// Speech-to-Text para Discord: graba la siguiente intervención de un usuario en un canal
// de voz y la transcribe con el servidor Vosk local (vosk/server.py).
const { joinVoiceChannel, EndBehaviorType, getVoiceConnection } = require("@discordjs/voice");
const fs = require("fs");
const os = require("os");
const path = require("path");
const prism = require("prism-media");
const axios = require("axios");
const FormData = require("form-data");
const { createLogger } = require("../core/logger");
const presencia = require("../systems/presencia");
const { LOGS_DIR } = require("../core/paths");
const { conErrorVigilado } = require("../core/conexionVoz");

const log = createLogger("STT");

const STT_FIXED_USER_ID = String(process.env.STT_FIXED_USER_ID || "").trim();
const LOCAL_STT_URL = process.env.LOCAL_STT_URL || "http://127.0.0.1:5001/transcribe";
// Grabaciones que no se pudieron transcribir: se guardan para poder revisarlas.
const FAILED_WAVS_DIR = path.join(LOGS_DIR, "stt_failed_wavs");

// Añade una cabecera WAV (RIFF) a un fichero PCM 16-bit mono, en streaming.
async function pcmToWav(pcmPath, wavPath, opts = { channels: 1, sampleRate: 16000, bytesPerSample: 2 }) {
    const dataSize = fs.statSync(pcmPath).size;
    const header = Buffer.alloc(44);
    header.write("RIFF", 0);
    header.writeUInt32LE(36 + dataSize, 4);
    header.write("WAVE", 8);
    header.write("fmt ", 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(opts.channels, 22);
    header.writeUInt32LE(opts.sampleRate, 24);
    header.writeUInt32LE(opts.sampleRate * opts.channels * opts.bytesPerSample, 28);
    header.writeUInt16LE(opts.channels * opts.bytesPerSample, 32);
    header.writeUInt16LE(opts.bytesPerSample * 8, 34);
    header.write("data", 36);
    header.writeUInt32LE(dataSize, 40);

    return new Promise((resolve, reject) => {
        const rs = fs.createReadStream(pcmPath);
        const ws = fs.createWriteStream(wavPath);
        ws.on("error", reject);
        rs.on("error", reject);
        ws.write(header);
        rs.pipe(ws);
        ws.on("finish", resolve);
    });
}

// Envía el WAV al servidor Vosk local y devuelve el texto (o null).
async function transcribeWithLocalServer(filename) {
    if (!fs.existsSync(filename)) return null;
    const t0 = Date.now();
    try {
        const data = new FormData();
        data.append("file", fs.createReadStream(filename));
        const res = await axios.post(LOCAL_STT_URL, data, {
            headers: { ...data.getHeaders() },
            maxBodyLength: Infinity,
            maxContentLength: Infinity,
            timeout: 30000,
            validateStatus: () => true,
        });
        if (res.status >= 200 && res.status < 300 && typeof res.data?.text === "string") {
            log.debug(`Vosk transcribió en ${Date.now() - t0} ms: "${res.data.text}"`);
            return res.data.text;
        }
        log.warn(`Vosk respondió ${res.status} (${Date.now() - t0} ms): ${JSON.stringify(res.data)}`);
        return null;
    } catch (e) {
        log.warn(`Servidor Vosk no disponible en ${LOCAL_STT_URL}: ${e.code || ""} ${e.message}`);
        return null;
    }
}

function removeQuietly(file) {
    try {
        if (fs.existsSync(file)) fs.unlinkSync(file);
    } catch (e) {
        log.warn(`No se pudo borrar el temporal ${file}: ${e.message}`);
    }
}

// Guarda un WAV que no se pudo transcribir para revisarlo después (solo en local).
function keepFailedWav(wavFile) {
    try {
        fs.mkdirSync(FAILED_WAVS_DIR, { recursive: true });
        const dest = path.join(FAILED_WAVS_DIR, `${Date.now()}_${path.basename(wavFile)}`);
        fs.renameSync(wavFile, dest);
        log.info(`Audio sin transcripción guardado en ${dest}`);
    } catch (e) {
        log.warn(`No se pudo guardar el audio fallido: ${e.message}`);
        removeQuietly(wavFile);
    }
}

/** Graba el audio de un usuario en pcmFile (PCM 16kHz mono) hasta que calla. Devuelve el stream de escritura. */
function grabarPCM(receiver, userIdSpeaking, pcmFile) {
    const opusStream = receiver.subscribe(userIdSpeaking, {
        end: { behavior: EndBehaviorType.AfterSilence, duration: 1800 }, // 1,8 s de silencio corta
    });
    const pcmStream = opusStream.pipe(new prism.opus.Decoder({ channels: 1, rate: 16000, frameSize: 320 }));
    const out = fs.createWriteStream(pcmFile);
    pcmStream.pipe(out);
    return out;
}

/**
 * Convierte la grabación a WAV, la transcribe y entrega el resultado al callback.
 * Al acabar borra los temporales (guarda el WAV si no hubo transcripción).
 */
async function procesarGrabacion({ client, guild, channel, callback, receiver, userIdSpeaking, pcmFile, wavFile, avisarAbandono }) {
    let transcript = null;
    let llamado = false;
    try {
        await pcmToWav(pcmFile, wavFile);
        transcript = await transcribeWithLocalServer(wavFile);

        let member = null;
        let user = { id: userIdSpeaking };
        try {
            member = await guild.members.fetch(userIdSpeaking);
            user = member.user;
        } catch (e) {
            log.warn(`No se pudo obtener el miembro ${userIdSpeaking}: ${e.message}`);
        }

        try {
            llamado = true;
            await callback(transcript, { client, guild, channel, user, member });
        } catch (cbErr) {
            log.error("Error procesando la transcripción:", cbErr);
        }
    } catch (err) {
        log.error("Error procesando el audio grabado:", err);
        // Si falla antes de llamar al callback (p. ej. al convertir el PCM), la escucha se abandona sin transcripción.
        if (!llamado) avisarAbandono?.("error");
    } finally {
        removeQuietly(pcmFile);
        if (fs.existsSync(wavFile)) {
            if (transcript) removeQuietly(wavFile);
            else keepFailedWav(wavFile);
        }
        delete receiver._recordingUsers[userIdSpeaking];
    }
}

/**
 * Atiende el primer «empieza a hablar» del usuario que se espera: graba su intervención y la procesa.
 * ctx lleva lo que necesita de listenAndTranscribe, y detach para dejar de escuchar.
 */
function atenderInicio(userIdSpeaking, ctx) {
    const { client, guild, channel, callback, receiver, onlyListenUser, detach, avisarAbandono } = ctx;
    if (onlyListenUser && userIdSpeaking !== onlyListenUser) return;
    const maybeMember = guild.members.cache.get(userIdSpeaking);
    if (maybeMember?.user?.bot) return;
    detach();

    if (!receiver._recordingUsers) receiver._recordingUsers = {};
    if (receiver._recordingUsers[userIdSpeaking]) {
        log.debug(`Ya se está grabando a ${userIdSpeaking}, se ignora`);
        avisarAbandono?.("duplicada");
        return;
    }
    receiver._recordingUsers[userIdSpeaking] = true;
    log.debug(`${userIdSpeaking} empieza a hablar`);

    try {
        // Temporales en la carpeta del sistema, no en la raíz del proyecto.
        const pcmFile = path.join(os.tmpdir(), `duende_audio_${userIdSpeaking}_${Date.now()}.pcm`);
        const wavFile = pcmFile.replace(/\.pcm$/, ".wav");
        const out = grabarPCM(receiver, userIdSpeaking, pcmFile);

        // Cierre forzado a los 15 s por si el silencio no llega a detectarse.
        const forceClose = setTimeout(() => {
            if (!out.closed) out.end();
        }, 15000);

        out.on("finish", () => {
            clearTimeout(forceClose);
            return procesarGrabacion({ client, guild, channel, callback, receiver, userIdSpeaking, pcmFile, wavFile, avisarAbandono });
        });
    } catch (e) {
        log.error(`No se pudo empezar a grabar a ${userIdSpeaking}:`, e);
        delete receiver._recordingUsers[userIdSpeaking];
        avisarAbandono?.("error");
    }
}

/** Las salidas sin transcripción avisan una sola vez con su motivo (tiempo, conexion, duplicada, error, otro-canal, cancelado). */
function crearAvisoAbandono(opts) {
    let avisado = false;
    return (razon = "desconocido") => {
        if (avisado) return;
        avisado = true;
        try {
            opts.alAbandonar?.(razon);
        } catch (e) {
            log.warn(`No se pudo avisar del abandono de la escucha: ${e.message}`);
        }
    };
}

// Escucha de un solo uso: invocar Escuchar varias veces seguidas no debe ir acumulando listeners duplicados sobre la
// misma conexión de voz. `opts.signal` (AbortSignal) corta la espera (p. ej. al colgar la conversación) y avisa del abandono.
function prepararEspera({ receiver, connection, onStart, alAbandonar, opts, onlyListenUser }) {
    const timeoutMs = Number(opts.timeoutMs ?? process.env.STT_LISTEN_TIMEOUT_MS ?? 5 * 60 * 1000);
    let timeoutHandle = null;
    let alAbortar = null;
    const detach = () => {
        receiver.speaking.removeListener("start", onStart);
        connection.removeListener?.("destroyed", alDestruir);
        if (timeoutHandle) {
            clearTimeout(timeoutHandle);
            timeoutHandle = null;
        }
        if (opts.signal && alAbortar) opts.signal.removeEventListener("abort", alAbortar);
    };
    const alDestruir = () => {
        log.debug(`Se cerró la conexión de voz; dejo de escuchar`);
        detach();
        alAbandonar("conexion");
    };
    alAbortar = () => {
        detach();
        alAbandonar("cancelado");
    };
    if (opts.signal?.aborted) {
        alAbortar();
        return detach;
    }
    if (opts.signal) opts.signal.addEventListener("abort", alAbortar, { once: true });
    timeoutHandle = setTimeout(() => {
        log.debug(`Tiempo de espera agotado sin que hablara ${onlyListenUser || "(nadie)"}`);
        detach();
        alAbandonar("tiempo");
    }, timeoutMs);
    connection.once?.("destroyed", alDestruir);
    receiver.speaking.on("start", onStart);
    return detach;
}

function conectarEscucha(connection, guild, channel) {
    if (connection) return connection;
    log.debug(`Uniéndose al canal de voz ${channel.name}`);
    return conErrorVigilado(
        joinVoiceChannel({
            channelId: channel.id,
            guildId: guild.id,
            adapterCreator: guild.voiceAdapterCreator,
            selfDeaf: false,
        }),
    );
}

/**
 * Escucha la próxima intervención de un usuario en un canal de voz, la transcribe y
 * llama a callback(transcript, { client, guild, channel, user, member }).
 * La escucha es de un solo uso: se desengancha al detectar al usuario o al vencer el timeout.
 * Si se abandona sin transcripción avisa por `opts.alAbandonar` (también al vencer el timeout o al abortar).
 */
async function listenAndTranscribe(client, guildId, channelId, invokingUserId, callback, opts = {}) {
    let connection = getVoiceConnection(guildId);
    const guild = await client.guilds.fetch(guildId);
    const channel = await guild.channels.fetch(channelId);
    const avisarAbandono = crearAvisoAbandono(opts);
    // Si /voz me ha puesto en otro canal, no escucho ahí: el audio llega del canal de la conexión, no del mío (#499).
    const presente = presencia.actual(guildId);
    if (presente && presente.canalId !== channelId) {
        log.warn(`No escucho en ${channel.name}: estoy en ${presente.canalNombre} por /voz`);
        avisarAbandono("otro-canal");
        return;
    }
    connection = conectarEscucha(connection, guild, channel);
    const receiver = connection.receiver;
    const onlyListenUser = String(process.env.STT_ONLY_USER_ID || STT_FIXED_USER_ID || invokingUserId || "").trim();
    log.debug(`Esperando la próxima intervención de ${onlyListenUser || "(cualquiera)"}`);
    const control = { detach: () => {} };
    const onStart = (userIdSpeaking) =>
        atenderInicio(userIdSpeaking, {
            client,
            guild,
            channel,
            callback,
            receiver,
            onlyListenUser,
            detach: () => control.detach(),
            avisarAbandono,
        });
    control.detach = prepararEspera({ receiver, connection, onStart, alAbandonar: avisarAbandono, opts, onlyListenUser });
}

module.exports = { listenAndTranscribe, transcribeWithLocalServer };
