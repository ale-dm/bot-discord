// 🔌 Lógica compartida del panel /voz, el botón «🤖 Que venga el bot» (#653) y el Duende: duración, ventaja de 4 horas,
// comprobación de guardia y entrada por systems/presencia.js.
const { getVoiceConnection } = require("@discordjs/voice");
const presencia = require("./presencia");
const ventajas = require("./ventajas");
const ocupacion = require("./ocupacion");
const conversacionVoz = require("./conversacionVoz");
const mantenimiento = require("./mantenimiento");
const guildSettings = require("./guildSettings");

// La opción de 4 horas es ventaja desde el nivel 12 (#797); sin ella, el tope es 2 horas.
const MAX_SIN_VENTAJA = 120;
const NO_CANAL = "🔌 Entra a un canal de voz, o elige uno con 📍 Elegir.";
const NO_CANAL_BOTON = "🔌 Entra a un canal de voz y vuelve a pulsar el botón.";
const NO_CANAL_DUENDE = "🔌 Entra en un canal de voz y vuelve a pedírmelo.";

// Cómo se nombra una duración en minutos: "15 minutos", "1 hora", "2 horas".
function etiquetaDuracion(minutos) {
    if (minutos < 60) return `${minutos} minutos`;
    return minutos === 60 ? "1 hora" : `${minutos / 60} horas`;
}

const hasta = (expira) => `<t:${Math.floor(expira / 1000)}:t>`;

/** Null si la duración está permitida para quien pide; si no, el motivo (la de 4 horas es ventaja del nivel 12, #797). */
function motivoDuracion(guildId, userId, minutos) {
    if (minutos <= MAX_SIN_VENTAJA) return null;
    const maximo = ventajas.valor(guildId, userId, "conectar", MAX_SIN_VENTAJA);
    if (minutos <= maximo) return null;
    const nivel = ventajas.nivelMinimo(guildId, "conectar");
    return `🔒 ${etiquetaDuracion(minutos)} es una ventaja de /voz desde el nivel ${nivel}. Elige hasta ${etiquetaDuracion(maximo)}.`;
}

/**
 * Lo que impide entrar ahora mismo por las reglas de /voz (guardia, canal o duración): null si se puede.
 * Los permisos, el canal lleno y la ocupación los comprueba después `presencia.conectar` antes de desconectar.
 */
function revisarEntrada(canal, { guildId, userId, minutos = presencia.MINUTOS, presencia: pres = presencia } = {}) {
    const p = pres.actual(guildId);
    if (p?.guardia) return { ok: false, aviso: pres.avisoGuardia(p), guardia: true };
    if (!canal) return { ok: false, aviso: NO_CANAL };
    const fallo = motivoDuracion(guildId, userId, minutos);
    if (fallo) return { ok: false, aviso: fallo };
    return { ok: true };
}

/** Entra al canal con la duración y el aviso de salida indicados, igual que desde /voz. */
function entrar(canal, { minutos = presencia.MINUTOS, alAvisar = null, deps = null, permitirConversacionPropia = false } = {}) {
    const opciones = { minutos };
    if (alAvisar) opciones.alAvisar = alAvisar;
    if (deps) opciones.deps = deps;
    if (permitirConversacionPropia) opciones.permitirConversacionPropia = true;
    return presencia.conectar(canal, opciones);
}

/** Lo que impide usar las acciones de voz en esta interacción (mantenimiento o ACL de voz), o null si puede. */
function bloqueo(interaction, deps = {}) {
    const espera = (deps.mantenimiento || mantenimiento).mensajeSiBloquea(interaction);
    if (espera) return espera;
    const acl = (deps.guildSettings || guildSettings).isCommandAllowed(interaction, "voz");
    return acl.ok ? null : acl.message || "⛔ Acción no permitida aquí.";
}

/**
 * Sale del canal de voz como /voz, pero sin tocar una guardia ni una conversación, sonido o /voz en marcha.
 * Si no hay presencia de /voz, cierra la conexión temporal (p. ej. 💬 Conversación) si existe.
 * @returns {{ ok: boolean, canal?: string, aviso?: string, guardia?: boolean }}
 */
function salir(
    guildId,
    { presencia: pres = presencia, ocupacion: oc = ocupacion, getConnection = getVoiceConnection, permitirConversacionPropia = false } = {},
) {
    const p = pres.actual(guildId);
    if (p?.guardia) return { ok: false, aviso: pres.avisoGuardia(p), guardia: true };
    const enConversacion = oc.ocupado(guildId, "conversacion");
    if (enConversacion && !(permitirConversacionPropia && conversacionVoz.esGratis(guildId)))
        return {
            ok: false,
            aviso: "Ahora mismo hay una conversación de voz en marcha. Púlsame 📞 Colgar en /voz para terminarla.",
        };
    if (oc.ocupado(guildId, "sonidos"))
        return { ok: false, aviso: "Ahora mismo suena un sonido en el servidor. Espera a que acabe para que me salga." };
    if (oc.ocupado(guildId, "tts")) return { ok: false, aviso: "Ahora mismo estoy hablando por /voz. Espera a que termine." };
    if (p) {
        pres.desconectar(guildId);
        return { ok: true, canal: p.canalNombre };
    }
    const conexion = getConnection(guildId);
    if (!conexion) return { ok: false, aviso: "Ahora mismo no estoy en ningún canal de voz." };
    try {
        conexion.destroy();
    } catch {
        /* ya estaba cerrada */
    }
    return { ok: true };
}

module.exports = {
    MAX_SIN_VENTAJA,
    MINUTOS: presencia.MINUTOS,
    NO_CANAL,
    NO_CANAL_BOTON,
    NO_CANAL_DUENDE,
    etiquetaDuracion,
    hasta,
    motivoDuracion,
    revisarEntrada,
    entrar,
    bloqueo,
    salir,
};
