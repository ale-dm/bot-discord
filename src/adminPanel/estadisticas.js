// ⚙️ Config Global → 📊 Estadísticas (#538): una gráfica por métrica (mensajes, XP, economía neta, apuestas, horas de
// Plex y comandos, con el top y los que nadie usa) y rango (7, 30 o 90 días), con su resumen. La imagen y el resumen se
// guardan 5 minutos por servidor, métrica y rango: mientras tanto, 🔄 Actualizar está deshabilitado y cambiar de métrica o
// rango reutiliza lo ya calculado. Solo admins (lo comprueba el enrutador del panel) y se audita quién lo abre, no cada
// consulta.
const estadisticas = require("../systems/estadisticas");
const adminAudit = require("../systems/adminAudit");
const { imagen } = require("../paneles/estadisticas");
const { PREFIJO, buildVista: vista, construirVista } = require("./estadisticasVista");
const { createLogger } = require("../core/logger");

const log = createLogger("Estadísticas");
const CACHE_MS = 5 * 60 * 1000;
const cache = new Map(); // `${guildId}:${metrica}:${dias}` -> { png, periodo, ts }

/** Para los tests: el renderizador y el reloj. */
const opciones = { render: null, ahora: () => Date.now() };

/** Lo calculado de esa combinación, o lo calcula (y lo guarda) si no hay o caducó. Si falla el dibujo, `png` es null. */
function calcular(guildId, metrica, dias) {
    const clave = `${guildId}:${metrica}:${dias}`;
    const ahora = opciones.ahora();
    const hit = cache.get(clave);
    if (hit && ahora - hit.ts < CACHE_MS) return hit;
    const periodo = estadisticas.periodo(guildId, metrica, dias, ahora);
    let png = null;
    try {
        png = imagen(periodo, opciones.render);
    } catch (e) {
        log.warn(`No se pudo dibujar la gráfica de ${metrica} (${dias} días): ${e.message}`);
    }
    const nuevo = { periodo, png, ts: ahora };
    cache.set(clave, nuevo);
    for (const [k, v] of cache) if (ahora - v.ts >= CACHE_MS) cache.delete(k);
    return nuevo;
}

function datosVista(guildId, metrica, dias, registrados = []) {
    const datos = calcular(guildId, metrica, dias);
    return {
        periodo: datos.periodo,
        png: datos.png,
        ts: datos.ts,
        caduca: datos.ts + CACHE_MS,
        metrica,
        dias,
        registrados,
        ahora: opciones.ahora(),
    };
}

/** La pantalla de una métrica y un rango, sin cabecera dibujada. */
function buildVista(guildId, metrica = "mensajes", dias = 7, registrados = []) {
    return vista(datosVista(guildId, metrica, dias, registrados));
}

/** «mensajes_30» → { metrica, dias } válidos, o null. */
function leer(valor) {
    const m = /^([a-z]+)_(\d+)$/.exec(valor);
    if (!m || !estadisticas.METRICAS[m[1]] || !estadisticas.RANGOS.includes(Number(m[2]))) return null;
    return { metrica: m[1], dias: Number(m[2]) };
}

async function pintar(interaction, metrica, dias) {
    await interaction.deferUpdate();
    const registrados = [...(interaction.client?.slashCommands?.keys() || [])];
    const payload = await construirVista(interaction, datosVista(interaction.guildId, metrica, dias, registrados));
    await interaction.editReply(payload);
}

/** Botones de 📊 Estadísticas. Devuelve false si no es suyo. */
async function handleEstadisticasButton(interaction) {
    const id = interaction.customId;
    if (id === `${PREFIJO}home`) {
        adminAudit.logAdminAction({
            guildId: interaction.guildId,
            actorId: interaction.user.id,
            action: "consulta.estadisticas",
            details: {},
        });
        await pintar(interaction, "mensajes", 7);
        return true;
    }
    const ver = id.startsWith(`${PREFIJO}ver_`) ? leer(id.slice(`${PREFIJO}ver_`.length)) : null;
    if (ver) {
        await pintar(interaction, ver.metrica, ver.dias);
        return true;
    }
    const act = id.startsWith(`${PREFIJO}actualizar_`) ? leer(id.slice(`${PREFIJO}actualizar_`.length)) : null;
    if (!act) return false;
    const clave = `${interaction.guildId}:${act.metrica}:${act.dias}`;
    if (cache.has(clave) && opciones.ahora() - cache.get(clave).ts >= CACHE_MS) cache.delete(clave);
    await pintar(interaction, act.metrica, act.dias);
    return true;
}

/** El desplegable de métrica (conserva el rango). */
async function handleEstadisticasSelect(interaction) {
    const m = new RegExp(`^${PREFIJO}metrica_(\\d+)$`).exec(interaction.customId);
    if (!m) return false;
    const v = leer(`${interaction.values[0]}_${m[1]}`);
    if (!v) return false;
    await pintar(interaction, v.metrica, v.dias);
    return true;
}

module.exports = {
    PREFIJO,
    CACHE_MS,
    opciones,
    buildVista,
    handleEstadisticasButton,
    handleEstadisticasSelect,
    _vaciarCache: () => cache.clear(),
};
