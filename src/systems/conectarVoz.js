// 🔌 Lógica compartida de /conectar y del botón «🤖 Que venga el bot» (#653): duración, ventaja de 4 horas,
// comprobación de guardia y entrada por systems/presencia.js.
const presencia = require("./presencia");
const ventajas = require("./ventajas");

// La opción de 4 horas es ventaja desde el nivel 12 (#797); sin ella, el tope es 2 horas.
const MAX_SIN_VENTAJA = 120;
const NO_CANAL = "🔌 Entra a un canal de voz, o elige uno en la opción *canal*.";
const NO_CANAL_BOTON = "🔌 Entra a un canal de voz y vuelve a pulsar el botón.";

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
    return `🔒 ${etiquetaDuracion(minutos)} es una ventaja de /conectar desde el nivel ${nivel}. Elige hasta ${etiquetaDuracion(maximo)}.`;
}

/**
 * Lo que impide entrar ahora mismo por las reglas de /conectar (guardia, canal o duración): null si se puede.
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

/** Entra al canal con la duración y el aviso de salida indicados, igual que /conectar. */
function entrar(canal, { minutos = presencia.MINUTOS, alAvisar = null, deps = null } = {}) {
    const opciones = { minutos };
    if (alAvisar) opciones.alAvisar = alAvisar;
    if (deps) opciones.deps = deps;
    return presencia.conectar(canal, opciones);
}

module.exports = {
    MAX_SIN_VENTAJA,
    MINUTOS: presencia.MINUTOS,
    NO_CANAL,
    NO_CANAL_BOTON,
    etiquetaDuracion,
    hasta,
    motivoDuracion,
    revisarEntrada,
    entrar,
};
