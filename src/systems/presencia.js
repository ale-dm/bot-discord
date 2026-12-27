// 🔌 Presencia de /voz: el bot entra a un canal de voz y se queda el tiempo que elija quien lo pide (30 min por
// defecto). Es el dueño de esa conexión: los demás consumidores de voz (/voz, el Duende por voz, la conversación en
// directo, /sonidos) la reutilizan en su canal o se niegan, y nunca la destruyen (#499). Si empieza una conversación de
// voz con el Duende, esta se retira (la conversación manda). La salida automática espera a que acabe un sonido, un /voz
// que esté hablando o una conversación en marcha.
// 🛡️ Guardia (#553): la misma presencia, pero con `guardia: { porUserId, desde }` y sin salida automática. /voz no
// la sustituye, ni la renueva, ni la cierra; solo otra guardia la sustituye. El registro persistido vive en
// systems/guardia.js, que pasa `alTerminar` para borrarlo cuando la presencia se acaba.
const { joinVoiceChannel, entersState, VoiceConnectionStatus } = require("@discordjs/voice");
const { createLogger } = require("../core/logger");
const ocupacion = require("./ocupacion");
const conversacionVoz = require("./conversacionVoz");
const { conErrorVigilado } = require("../core/conexionVoz");

const log = createLogger("Presencia");
const MINUTOS = 30;
// Lo que se puede elegir en /voz (en minutos). Las 4 horas son ventaja desde el nivel 12 (#797).
const DURACIONES = [15, 30, 60, 120, 240];
// Tras un corte (me mueven o hay un fallo de red), cuánto se espera a que la conexión se recupere sola.
const RECONEXION_MS = 5 * 1000;
// Unos minutos antes de que caduque la estancia se avisa con un botón para alargarla (#650).
const AVISO_MINUTOS = 5;
const AVISO_MS = AVISO_MINUTOS * 60 * 1000;
// Si al caducar queda gente en el canal de voz, se vuelve a mirar más tarde (#651).
const REVISION_CON_GENTE_MS = 60 * 1000;

const presencias = new Map(); // guildId -> { conexion, canalId, canalNombre, canalVoz, expira, timer, timerAviso, avisado, alAvisar, guardia, alTerminar }
const oyentes = new Set(); // funciones (guildId, cambio) avisadas al conectar, renovar o desconectar la presencia

/** La presencia activa de un servidor, o null. */
function actual(guildId) {
    return presencias.get(String(guildId)) || null;
}

/** ¿Es esta conexión la que puso /voz? Quien no sea el dueño no la destruye. */
function esDePresencia(guildId, conexion) {
    return !!conexion && presencias.get(String(guildId))?.conexion === conexion;
}

/** El aviso de que el bot está de guardia (para quien intenta usar /voz mientras dura). */
function avisoGuardia(p) {
    return `🛡️ Estoy de guardia en **${p.canalNombre}**. Solo quien la puso o un admin puede quitarla, desde el panel de /voz o /duende.`;
}

const listaMiembros = (miembros) => {
    if (!miembros) return [];
    if (Array.isArray(miembros)) return miembros;
    if (typeof miembros.values === "function") return [...miembros.values()];
    try {
        return [...miembros];
    } catch {
        return [];
    }
};

// ¿Hay alguna persona (no cuenta el bot) en el canal de voz? Si el canal ya no existe o falla, se trata como vacío.
function hayPersonas(p) {
    try {
        const canal = p?.canalVoz;
        if (!canal || canal.deleted) return false;
        const cache = canal.guild?.channels?.cache;
        if (cache && typeof cache.has === "function" && !cache.has(p.canalId)) return false;
        return listaMiembros(canal.members).some((m) => !m?.user?.bot);
    } catch {
        return false;
    }
}

function limpiarTimers(p) {
    clearTimeout(p.timer);
    clearTimeout(p.timerAviso);
    p.timer = null;
    p.timerAviso = null;
}

// Avisa a quien siga los cambios de presencia: "conectado", "renovado" o "desconectado". Un fallo de un oyente no rompe la presencia.
function avisarCambio(guildId, cambio) {
    const id = String(guildId);
    for (const oyente of oyentes) {
        try {
            oyente(id, cambio);
        } catch (e) {
            log.warn(`Error avisando del cambio de presencia de ${id}: ${e.message}`);
        }
    }
}

/** Registra un oyente de cambios de presencia. Devuelve una función para dejar de escuchar. */
function alCambiar(oyente) {
    if (typeof oyente !== "function") return () => {};
    oyentes.add(oyente);
    return () => oyentes.delete(oyente);
}

// La presencia se acaba: se olvida y, si es una guardia, se avisa a quien la guarda (para borrar su registro).
function olvidar(guildId, p) {
    limpiarTimers(p);
    presencias.delete(String(guildId));
    avisarCambio(guildId, "desconectado");
    try {
        p.alTerminar?.();
    } catch (e) {
        log.warn(`Error cerrando la presencia de ${guildId}: ${e.message}`);
    }
}

/** Se sale del canal y se olvida la presencia (también una guardia). @returns {boolean} si había una presencia */
function desconectar(guildId) {
    const p = presencias.get(String(guildId));
    if (!p) return false;
    olvidar(guildId, p);
    try {
        p.conexion.destroy();
    } catch {
        /* ya estaba cerrada */
    }
    log.info(`Me salgo de ${p.canalNombre} (${guildId})`);
    return true;
}

function programarSalida(guildId, p, ms) {
    if (p.guardia) return; // La guardia no caduca.
    p.timer = setTimeout(() => {
        if (presencias.get(String(guildId)) !== p) return;
        // No se corta nada en curso: ni una conversación, ni un sonido a mitad, ni un /voz que está hablando.
        const espera = ocupacion.esperaPendiente(guildId);
        if (espera) return programarSalida(guildId, p, espera);
        // #651: con gente en el canal, el bot se queda y vuelve a mirar más tarde; sale cuando se queda vacío.
        if (hayPersonas(p)) return programarSalida(guildId, p, REVISION_CON_GENTE_MS);
        desconectar(guildId);
    }, ms);
    p.timer.unref?.();
}

// #650: un solo aviso por caducidad (si hay gente en el canal), con el botón +2 h. La guardia no avisa.
function programarAviso(guildId, p) {
    if (p.guardia) return;
    const ms = Math.max(0, p.expira - Date.now() - AVISO_MS);
    p.timerAviso = setTimeout(() => {
        if (presencias.get(String(guildId)) !== p || p.guardia || p.avisado) return;
        p.avisado = true;
        if (!hayPersonas(p) || !p.alAvisar) return;
        try {
            Promise.resolve(p.alAvisar({ canalNombre: p.canalNombre, expira: p.expira, minutos: AVISO_MINUTOS })).catch((e) =>
                log.warn(`No pude avisar de la salida de ${p.canalNombre} (${guildId}): ${e.message}`),
            );
        } catch (e) {
            log.warn(`No pude avisar de la salida de ${p.canalNombre} (${guildId}): ${e.message}`);
        }
    }, ms);
    p.timerAviso.unref?.();
}

// Si Discord me echa del canal o se cierra la conexión, la presencia se olvida sola. Una guardia, además, espera un
// poco a que un corte se recupere solo (me han movido de canal, un fallo de red) y, si no, cierra la conexión.
function vigilarConexion(guildId, p, deps) {
    const { conexion } = p;
    conexion.on?.(VoiceConnectionStatus.Destroyed, () => {
        if (presencias.get(String(guildId)) !== p) return;
        olvidar(guildId, p);
        log.info(`La conexión de ${p.canalNombre} (${guildId}) se ha cerrado${p.guardia ? ": se acaba la guardia" : ""}`);
    });
    if (!p.guardia) return;
    const recuperar =
        deps.esperarReconexion ||
        ((c) =>
            Promise.race([
                entersState(c, VoiceConnectionStatus.Signalling, RECONEXION_MS),
                entersState(c, VoiceConnectionStatus.Connecting, RECONEXION_MS),
            ]));
    conexion.on?.(VoiceConnectionStatus.Disconnected, async () => {
        try {
            await recuperar(conexion);
        } catch {
            if (presencias.get(String(guildId)) !== p) return;
            log.warn(`Me han sacado de ${p.canalNombre} (${guildId}): se acaba la guardia`);
            try {
                conexion.destroy();
            } catch {
                /* ya estaba cerrada */
            }
        }
    });
}

// ¿El canal está lleno? (userLimit 0 es sin límite; no cuenta al propio bot si ya estaba dentro).
function canalLleno(canal) {
    const limite = Number(canal?.userLimit) || 0;
    if (limite <= 0) return false;
    const yo = canal.guild?.members?.me?.id;
    const miembros = listaMiembros(canal.members).filter((m) => !yo || m?.id !== yo);
    return miembros.length >= limite;
}

// Con MoveMembers (o Administrator) Discord deja entrar al bot aunque el canal esté lleno.
function puedeEntrarLleno(permisos) {
    return !!permisos?.has?.("MoveMembers") || !!permisos?.has?.("Administrator");
}

// Lo que impide entrar ahora mismo (o null si se puede).
function motivoNoEntra(canal, guardia, permitirConversacionPropia = false) {
    const guildId = canal.guild.id;
    const previa = presencias.get(String(guildId));
    if (previa?.guardia && !guardia) return avisoGuardia(previa);
    const enConversacion = ocupacion.ocupado(guildId, "conversacion");
    if (enConversacion && !(permitirConversacionPropia && conversacionVoz.esGratis(guildId)))
        return "Ahora mismo hay una conversación de voz con el Duende en el servidor.";
    if (ocupacion.ocupado(guildId, "sonidos")) return "Ahora mismo suena un sonido en el servidor. Prueba en un momento.";
    if (ocupacion.ocupado(guildId, "tts")) return "Ahora mismo estoy hablando por /voz. Prueba en un momento.";
    const permisos = canal.permissionsFor(canal.guild.members.me);
    if (!permisos || !permisos.has("Connect") || !permisos.has("Speak"))
        return "Me faltan permisos para entrar a ese canal o hablar en él.";
    if (canalLleno(canal) && !puedeEntrarLleno(permisos)) return "El canal de voz está lleno.";
    return null;
}

/**
 * Entra al canal y se queda `minutos`. Sustituye a la presencia que hubiera en el servidor, salvo una guardia (solo otra
 * guardia la sustituye). Con `guardia: { porUserId }` se queda indefinidamente; `alTerminar` se llama cuando se acaba y
 * `alAvisar` cuando faltan unos minutos para salir (#650).
 * @returns {Promise<{ ok: boolean, motivo?: string, expira?: number|null, canal?: string }>}
 */
async function conectar(
    canal,
    { minutos = MINUTOS, guardia = null, alTerminar = null, alAvisar = null, deps = {}, permitirConversacionPropia = false } = {},
) {
    const guildId = canal.guild.id;
    const motivo = motivoNoEntra(canal, guardia, permitirConversacionPropia);
    if (motivo) return { ok: false, motivo };
    desconectar(guildId);
    const conexion = conErrorVigilado(
        (deps.unirse || joinVoiceChannel)({
            channelId: canal.id,
            guildId,
            adapterCreator: canal.guild.voiceAdapterCreator,
            selfDeaf: true,
        }),
    );
    try {
        await (deps.esperarListo || ((c) => entersState(c, VoiceConnectionStatus.Ready, 10 * 1000)))(conexion);
    } catch (e) {
        try {
            conexion.destroy();
        } catch {
            /* ya estaba cerrada */
        }
        log.warn(`No pude entrar a ${canal.name} (${guildId}): ${e.message}`);
        return { ok: false, motivo: "No pude entrar al canal. Vuelve a intentarlo." };
    }
    const p = {
        conexion,
        canalId: canal.id,
        canalNombre: canal.name,
        canalVoz: canal,
        expira: guardia ? null : Date.now() + minutos * 60 * 1000,
        timer: null,
        timerAviso: null,
        avisado: false,
        alAvisar,
        guardia: guardia ? { porUserId: String(guardia.porUserId), desde: guardia.desde ?? Date.now() } : null,
        alTerminar,
    };
    presencias.set(String(guildId), p);
    programarSalida(guildId, p, minutos * 60 * 1000);
    programarAviso(guildId, p);
    vigilarConexion(guildId, p, deps);
    avisarCambio(guildId, "conectado");
    log.info(`Entro en ${canal.name} (${guildId}) ${guardia ? `de guardia (la pone ${guardia.porUserId})` : `por ${minutos} minutos`}`);
    return { ok: true, expira: p.expira, canal: canal.name };
}

/**
 * Renueva el tiempo de la presencia activa: se queda `minutos` desde ahora (no suma al tiempo que quedaba). Una guardia
 * no se renueva: no caduca.
 * @returns {{ ok: boolean, motivo?: string, expira?: number, canal?: string }}
 */
function renovar(guildId, minutos = MINUTOS) {
    const p = presencias.get(String(guildId));
    if (!p) return { ok: false, motivo: "No estoy conectado." };
    if (p.guardia) return { ok: false, motivo: avisoGuardia(p) };
    limpiarTimers(p);
    p.expira = Date.now() + minutos * 60 * 1000;
    p.avisado = false;
    programarSalida(guildId, p, minutos * 60 * 1000);
    programarAviso(guildId, p);
    avisarCambio(guildId, "renovado");
    log.info(`Renuevo ${p.canalNombre} (${guildId}) por ${minutos} minutos`);
    return { ok: true, expira: p.expira, canal: p.canalNombre };
}

module.exports = {
    MINUTOS,
    DURACIONES,
    AVISO_MINUTOS,
    REVISION_CON_GENTE_MS,
    actual,
    conectar,
    desconectar,
    renovar,
    esDePresencia,
    avisoGuardia,
    hayPersonas,
    alCambiar,
};
