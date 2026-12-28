// 🏆 Los torneos de casino en Discord (#525, dibujados en #1019): publicar el mensaje del torneo con su podio,
// repintarlo solo cuando cambia la clasificación o la fase (cada minuto mientras se juega) y anunciar cuándo empieza,
// si se cancela y quién gana. Cron cada minuto y al arrancar.
const torneos = require("../../systems/torneos");
const { mensajeTorneo, textoAnuncio, vistaTorneo } = require("../../paneles/torneo");
const torneoDibujo = require("../../paneles/torneoDibujo");
const { editarConEscena, enviarConEscena } = require("./salasComun");
const { createLogger } = require("../../core/logger");

const log = createLogger("Torneos");
const NOMBRE_IMAGEN = "torneo.png";
/** torneoId → firma de lo último que se pintó, para no redibujar si no ha cambiado. */
const ultimas = new Map();

function tablaDe(t) {
    if (t.estado === "terminado") return torneos.inscritos(t.id).sort((a, b) => a.puesto - b.puesto);
    if (t.estado === "inscripcion") return torneos.inscritos(t.id);
    if (t.estado === "en_curso") return torneos.clasificacion(t, Date.now());
    return [];
}

/** Firma de todo lo que se ve del torneo, para saltarse el repintado cuando nada ha cambiado. */
function firmaDe(t) {
    const tabla = tablaDe(t).map((f) => [f.userId, f.neto ?? null, f.puesto ?? null, f.premio ?? null]);
    return JSON.stringify({
        id: t.id,
        estado: t.estado,
        juego: t.juego,
        inscripcion: t.inscripcion,
        bote: t.bote,
        empieza: t.empieza,
        termina: t.termina,
        channelId: t.channelId,
        messageId: t.messageId,
        creado: t.creado_en,
        tabla,
    });
}

async function canalDe(client, t) {
    return t.channelId ? client.channels.fetch(t.channelId).catch(() => null) : null;
}

/** Publica el mensaje del torneo en su canal y lo apunta. */
async function publicar(client, t) {
    const canal = await canalDe(client, t);
    if (!canal?.send) return { ok: false, motivo: "No encuentro el canal del torneo o no puedo escribir en él." };
    const m = await enviarConEscena(canal, {
        crearPayload: (conImagen) => mensajeTorneo(t, { conImagen }),
        dibujar: () => torneoDibujo.renderizarEscena(vistaTorneo(t)),
        nombre: NOMBRE_IMAGEN,
        log,
        etiqueta: `el torneo ${t.id}`,
    });
    torneos.guardarMensaje(t.id, canal.id, m.id);
    const actual = torneos.obtener(t.id) || t;
    ultimas.set(actual.id, firmaDe(actual));
    return { ok: true };
}

async function repintar(client, t, { forzar = false } = {}) {
    if (!t?.channelId || !t?.messageId) return false;
    const actual = torneos.obtener(t.id) || t;
    const firma = firmaDe(actual);
    if (!forzar && ultimas.get(actual.id) === firma) return false;
    const vista = vistaTorneo(actual);
    const r = await editarConEscena(client, actual, {
        crearPayload: (conImagen) => mensajeTorneo(actual, { conImagen }),
        dibujar: () => torneoDibujo.renderizarEscena(vista),
        nombre: NOMBRE_IMAGEN,
        log,
        etiqueta: `el torneo ${actual.id}`,
    });
    if (r?.ok !== false) ultimas.set(actual.id, firma);
    return true;
}

async function anunciar(client, t, texto) {
    const canal = await canalDe(client, t);
    await canal?.send?.({ content: texto, allowedMentions: { parse: [] } }).catch((e) => log.debug(e.message));
}

/** Cron: cambia de fase lo que toque y repinta la clasificación de los que están en juego si ha cambiado. */
async function revisar(client, ahora = Date.now()) {
    let cambios = 0;
    for (const id of torneos.pendientes(ahora)) {
        try {
            const r = torneos.avanzar(id, ahora);
            if (!r) continue;
            cambios++;
            log.info(`Torneo ${id}: ${r.paso}`);
            await repintar(client, r.torneo);
            await anunciar(client, r.torneo, textoAnuncio(r));
        } catch (e) {
            log.warn(`Falló el torneo ${id}: ${e.message}`);
        }
    }
    for (const t of torneos.enCurso()) await repintar(client, t);
    return cambios;
}

module.exports = { publicar, repintar, revisar, firmaDe };
