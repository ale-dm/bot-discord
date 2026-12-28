// 🔊 Sonido del panel que va delante de una lectura de /voz (#711): se elige por nombre y solo suena si sigue
// existiendo y quien la pidió puede usarlo; no cuenta como uso ni XP, no lleva el efecto de la lectura y, si falla o
// ya no está permitido, la frase se lee sola.
const presencia = require("./presencia");
const ajustes = require("./sonidos/ajustes");
const reproduccion = require("./sonidos/reproduccion");
const { createLogger } = require("../core/logger");

const log = createLogger("TTS");

/** Texto comparable: sin mayúsculas, tildes ni espacios de más. */
const normalizar = (texto) =>
    String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("es")
        .replace(/\s+/g, " ")
        .trim();

const sistemaDe = (deps) => deps.sonidos || require("./sonidos");
const ajustesDe = (deps) => deps.ajustes || ajustes;

/**
 * Busca el sonido por su nombre (sin distinguir mayúsculas ni tildes) entre los del servidor y comprueba que quien lo
 * pide puede usarlo. Vacío = sin sonido. @returns {{ ok: boolean, sonido?: object|null, motivo?: string }}
 */
function elegir(guildId, nombre, miembro, deps = {}) {
    const consulta = normalizar(nombre);
    if (!consulta) return { ok: true, sonido: null };
    const iguales = sistemaDe(deps)
        .listar(guildId)
        .filter((s) => normalizar(s.nombre) === consulta);
    const escrito = String(nombre ?? "").trim();
    if (!iguales.length) return { ok: false, motivo: `❌ No hay ningún sonido que se llame «${escrito}».` };
    if (iguales.length > 1) return { ok: false, motivo: `❌ Hay varios sonidos que se llaman «${escrito}»: escribe otro nombre.` };
    const [sonido] = iguales;
    const acceso = ajustesDe(deps).puedeUsar(sonido.id, miembro);
    if (!acceso.ok) return { ok: false, motivo: `🔒 Ese sonido es solo para ${acceso.roles.map((r) => `<@&${r}>`).join(", ")}.` };
    return { ok: true, sonido: { id: sonido.id, nombre: sonido.nombre } };
}

/** El sonido listo para sonar antes de la lectura, o null si ya no existe o ya no se puede usar. */
function paraSonar(guildId, lectura, deps = {}) {
    if (!lectura.sonido?.id) return null;
    const sistema = sistemaDe(deps);
    const sonido = sistema.obtener(guildId, lectura.sonido.id);
    if (!sonido) return null;
    if (!ajustesDe(deps).puedeUsar(sonido.id, lectura.miembro).ok) return null;
    return { sonido, ruta: sistema.rutaDe(sonido), volumen: (sonido.volumen ?? 100) / 100 };
}

/**
 * Suena delante de la lectura en la misma mezcla, como parte de ella (⏹️ Parar de /sonidos no lo corta y ⏭️ Saltar
 * sí). Sin contar uso, sin efecto y sin avisar a quien pidió la lectura si falla. `asegurar` mantiene viva la sesión.
 */
async function reproducir(guildId, lectura, deps = {}, asegurar = () => {}) {
    const previo = paraSonar(guildId, lectura, deps);
    if (!previo) return null;
    const presente = deps.presencia !== undefined ? deps.presencia : presencia.actual(guildId);
    try {
        const pendiente = reproduccion.sumar(
            guildId,
            {
                canal: lectura.canal,
                presente,
                sonidoId: `tts:${lectura.id}`,
                ruta: previo.ruta,
                volumen: previo.volumen,
                tipo: "lectura",
                origen: lectura.origen,
            },
            deps,
        );
        asegurar();
        return await pendiente;
    } catch (e) {
        log.warn(`No se pudo reproducir el sonido previo de una lectura en ${guildId}: ${e.message}`);
        return null;
    }
}

module.exports = { normalizar, elegir, paraSonar, reproducir };
