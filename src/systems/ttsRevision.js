// 🗣️ Revisiones de una lectura de /voz antes de encolarla o sonarla (#963): texto, conversación en directo, horario de
// silencio y reglas de canal (las de /voz o las de 🗣️ Decir), con los mismos avisos de siempre.
const { getVoiceConnection } = require("@discordjs/voice");
const presencia = require("./presencia");
const ocupacion = require("./ocupacion");
const guildSettings = require("./guildSettings");
const reproduccion = require("./sonidos/reproduccion");
const { motivoNoSePuede } = require("./sonidos/reglas");
const { silencioAhora, avisoSilencio } = require("./sonidos/silencio");

const MAX_TEXTO = 500;

const MSG_SIN_TEXTO = "❌ Escribe algo para que lo lea.";
const MSG_SIN_CANAL = "❌ Debes estar en un canal de voz para usar /voz.";
const MSG_PERMISOS = "❌ No tengo permisos para entrar o hablar en ese canal.";
const MSG_OTRO_CANAL = "❌ Estoy tocando sonidos en otro canal de voz.";
const MSG_OTRA_VOZ = "❌ Estoy en otra conversación de voz en este servidor.";
const MSG_CONVERSACION =
    "⚠️ Ahora mismo hay una conversación de voz con el Duende en marcha; no la corto. Espera a que termine para usar /voz o Decir.";
const MSG_FALLO_SINTESIS = "❌ No he podido generar el audio ahora mismo. Prueba otra vez en un rato.";
const MSG_FALLO_REPRODUCIR = "❌ No he podido reproducir el audio. Prueba otra vez en un rato.";
const MENSAJES = Object.freeze({
    SIN_TEXTO: MSG_SIN_TEXTO,
    SIN_CANAL: MSG_SIN_CANAL,
    PERMISOS: MSG_PERMISOS,
    OTRO_CANAL: MSG_OTRO_CANAL,
    OTRA_VOZ: MSG_OTRA_VOZ,
    CONVERSACION: MSG_CONVERSACION,
    FALLO_SINTESIS: MSG_FALLO_SINTESIS,
    FALLO_REPRODUCIR: MSG_FALLO_REPRODUCIR,
});

const textoLimpio = (texto, maximo = MAX_TEXTO) =>
    String(texto ?? "")
        .trim()
        .slice(0, maximo);
const limiteDe = (datos) => (Number.isInteger(datos.limite) && datos.limite > 0 ? datos.limite : MAX_TEXTO);

/** El estado de los ajustes de silencio de los sonidos, o `deps.silencio` en los tests. */
function silencioDe(guildId, deps) {
    if (deps.silencio) return deps.silencio;
    const { apagado, silencio_desde: desde, silencio_hasta: hasta } = guildSettings.getSettings(guildId).sonidos;
    return { apagado, desde, hasta };
}

const enConversacion = (guildId, deps) =>
    deps.conversacion !== undefined ? Boolean(deps.conversacion) : ocupacion.ocupado(guildId, "conversacion");

/** Las mismas reglas de canal que los sonidos, conservando los avisos de /voz para la presencia de /voz. */
function motivoCanal(guildId, canal, deps) {
    if (!canal) return MSG_SIN_CANAL;
    const permisos = canal.permissionsFor?.(canal.guild?.members?.me);
    if (!permisos || !permisos.has("Connect") || !permisos.has("Speak")) return MSG_PERMISOS;
    const presente = deps.presencia !== undefined ? deps.presencia : presencia.actual(guildId);
    if (presente) {
        if (presente.canalId === canal.id) return null;
        return presente.guardia
            ? `❌ Ahora mismo estoy de guardia en **${presente.canalNombre}**. Entra ahí para oírme.`
            : `❌ Ahora mismo estoy en **${presente.canalNombre}** por /voz. Entra ahí, o pide que me salga con /voz.`;
    }
    const sonandoEn = (deps.canalTemporal || reproduccion.canalTemporal)(guildId);
    if (sonandoEn) return String(sonandoEn) === String(canal.id) ? null : MSG_OTRO_CANAL;
    const conexion = (deps.getConnection || getVoiceConnection)(guildId);
    return conexion ? MSG_OTRA_VOZ : null;
}

/** Las lecturas de Decir siguen las reglas de los sonidos; las de /voz, las de siempre. */
function motivoCanalDe(guildId, canal, datos, deps) {
    if (datos.origen === "decir") {
        const presente = deps.presencia !== undefined ? deps.presencia : presencia.actual(guildId);
        return motivoNoSePuede(guildId, canal, presente, deps);
    }
    return motivoCanal(guildId, canal, deps);
}

/** Valida texto, conversación, silencio y canal. Devuelve el texto limpio si se puede encolar. */
function revisar(guildId, datos, deps = {}) {
    const texto = textoLimpio(datos.texto, limiteDe(datos));
    if (!texto) return { ok: false, motivo: MSG_SIN_TEXTO };
    if (enConversacion(guildId, deps)) return { ok: false, motivo: MSG_CONVERSACION };
    const silencio = silencioAhora(silencioDe(guildId, deps), deps.ahora);
    if (silencio.silencio) return { ok: false, motivo: avisoSilencio(silencio) };
    const canal = datos.canal ?? null;
    const motivo = motivoCanalDe(guildId, canal, datos, deps);
    if (motivo) return { ok: false, motivo };
    return { ok: true, texto };
}

module.exports = { MAX_TEXTO, MENSAJES, textoLimpio, limiteDe, revisar };
