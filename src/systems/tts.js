// 🗣️ Cola de lecturas de /voz (#963): una sola cola por servidor, que suena mezclada con los sonidos por la misma
// conexión y el mismo reproductor (systems/sonidos/reproduccion.js). Cada lectura guarda id, autor, texto, estado y origen
// para que el panel de /voz (#965) y 🗣️ Decir (#964) puedan listarlas y parar una o solo las de su origen.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { getVoiceConnection } = require("@discordjs/voice");
const { createLogger } = require("../core/logger");
const ttsService = require("../services/tts");
const vozAjustes = require("./duende/vozAjustes");
const presencia = require("./presencia");
const ocupacion = require("./ocupacion");
const guildSettings = require("./guildSettings");
const reproduccion = require("./sonidos/reproduccion");
const { motivoNoSePuede } = require("./sonidos/reglas");
const { silencioAhora, avisoSilencio } = require("./sonidos/silencio");
const vozUltima = require("./vozUltima");
const vozDiccionario = require("./vozDiccionario");
const vozEfectos = require("./vozEfectos");

const log = createLogger("TTS");
const MAX_TEXTO = 500;
const ORIGEN_POR_DEFECTO = "tts";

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

const colas = new Map(); // guildId -> { pendientes, actual, procesando, retencion }
let siguienteId = 0;
let contadorFicheros = 0;

const claveLectura = (id) => `tts:${id}`;
const textoLimpio = (texto, maximo = MAX_TEXTO) =>
    String(texto ?? "")
        .trim()
        .slice(0, maximo);
const limiteDe = (datos) => (Number.isInteger(datos.limite) && datos.limite > 0 ? datos.limite : MAX_TEXTO);

/** ¿Hay una lectura hablando o en cola en el servidor? (lo miran /voz y «vete» entre frases). */
function estaHablando(guildId) {
    const estado = colas.get(String(guildId));
    return Boolean(estado && (estado.procesando || estado.actual || estado.pendientes.length));
}
ocupacion.registrar("tts", estaHablando, ocupacion.REINTENTO_CORTO_MS);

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

/** Avisa en privado a quien pidió la lectura; un fallo del aviso no tumba la cola. */
function avisar(lectura, content) {
    if (!lectura.avisar) return;
    try {
        const r = lectura.avisar(content);
        if (r && typeof r.catch === "function") {
            r.catch((e) => log.warn(`No se pudo avisar del fallo de una lectura en ${lectura.guildId}: ${e.message}`));
        }
    } catch (e) {
        log.warn(`No se pudo avisar del fallo de una lectura en ${lectura.guildId}: ${e.message}`);
    }
}

/** Avisa a quien pidió la lectura de que ya ha terminado (una sola vez), con su resultado. */
function terminarLectura(lectura, resultado) {
    if (lectura.terminada) return;
    lectura.terminada = true;
    if (!lectura.alTerminar) return;
    try {
        lectura.alTerminar(resultado);
    } catch (e) {
        log.warn(`No se pudo avisar del final de una lectura en ${lectura.guildId}: ${e.message}`);
    }
}

function escribirWav(audio) {
    const ruta = path.join(os.tmpdir(), `duende-tts-${process.pid}-${++contadorFicheros}.wav`);
    fs.writeFileSync(ruta, audio);
    return ruta;
}

function opcionesVoz(guildId, lectura) {
    const v = lectura.voz && typeof lectura.voz === "object" ? lectura.voz : vozAjustes.vozGlobal(guildId);
    return { voice: v.voz, velocidad: v.velocidad, tono: v.tono, volumen: v.volumen };
}

const presenteDe = (guildId, lectura) => (lectura.deps.presencia !== undefined ? lectura.deps.presencia : presencia.actual(guildId));

/** Sintetiza la lectura a un WAV temporal. Null si falla o la lectura se ha parado mientras tanto. */
async function generarAudio(lectura) {
    let audio;
    try {
        const sintetizar = lectura.deps.sintetizar || ttsService.synthesizeSpeech;
        const hablado = (lectura.deps.diccionario || vozDiccionario).aplicar(lectura.guildId, lectura.texto, lectura.limite);
        audio = await sintetizar(hablado, opcionesVoz(lectura.guildId, lectura));
    } catch (e) {
        log.warn(`No se pudo generar la voz de una lectura en ${lectura.guildId}: ${e.message}`);
        if (!lectura.cancelada) avisar(lectura, MSG_FALLO_SINTESIS);
        return null;
    }
    if (lectura.cancelada) return null;
    try {
        return escribirWav(audio);
    } catch (e) {
        log.warn(`No se pudo preparar el audio de una lectura en ${lectura.guildId}: ${e.message}`);
        avisar(lectura, MSG_FALLO_SINTESIS);
        return null;
    }
}

/** Mantiene abierta la sesión de sonidos entre una lectura y la siguiente de la misma cola. */
function asegurarRetencion(guildId, estado) {
    if (estado.retencion?.activa) return;
    estado.retencion?.soltar();
    estado.retencion = reproduccion.retener(guildId);
}

function soltarRetencion(estado) {
    estado.retencion?.soltar();
    estado.retencion = null;
}

/** Suma la lectura ya generada a la mezcla y espera a que acabe. Avisa a quien la pidió si no se puede reproducir. */
async function reproducirLectura(guildId, estado, lectura, ruta) {
    let pendiente;
    try {
        pendiente = reproduccion.sumar(
            guildId,
            {
                canal: lectura.canal,
                presente: presenteDe(guildId, lectura),
                sonidoId: claveLectura(lectura.id),
                ruta,
                volumen: 1,
                efecto: lectura.efecto,
                tipo: "lectura",
                origen: lectura.origen,
            },
            lectura.deps,
        );
        asegurarRetencion(guildId, estado);
        const resultado = await pendiente;
        if (!resultado.ok && !lectura.cancelada) avisar(lectura, `❌ ${resultado.motivo || MSG_FALLO_REPRODUCIR.slice(2)}`);
        return resultado;
    } catch (e) {
        log.warn(`No se pudo reproducir una lectura en ${guildId}: ${e.message}`);
        if (!lectura.cancelada) avisar(lectura, MSG_FALLO_REPRODUCIR);
        return lectura.cancelada ? { ok: true, parado: true } : { ok: false, motivo: MSG_FALLO_REPRODUCIR };
    } finally {
        fs.rmSync(ruta, { force: true });
    }
}

async function procesarLectura(guildId, estado, lectura) {
    const revision = revisar(guildId, lectura, lectura.deps);
    if (!revision.ok) {
        avisar(lectura, revision.motivo);
        return { ok: false, motivo: revision.motivo };
    }
    const ruta = await generarAudio(lectura);
    if (!ruta) return lectura.cancelada ? { ok: true, parado: true } : { ok: false, motivo: MSG_FALLO_SINTESIS };
    try {
        return await reproducirLectura(guildId, estado, lectura, ruta);
    } catch (e) {
        log.warn(`Error procesando una lectura en ${guildId}: ${e.message}`);
        fs.rmSync(ruta, { force: true });
        return lectura.cancelada ? { ok: true, parado: true } : { ok: false, motivo: MSG_FALLO_REPRODUCIR };
    }
}

async function trabajar(guildId, estado) {
    try {
        while (estado.pendientes.length) {
            const lectura = estado.pendientes.shift();
            estado.actual = lectura;
            lectura.estado = "hablando";
            let resultado;
            try {
                resultado = await procesarLectura(guildId, estado, lectura);
            } catch (e) {
                log.warn(`Error en la cola de /voz de ${guildId}: ${e.message}`);
                if (!lectura.cancelada) avisar(lectura, MSG_FALLO_REPRODUCIR);
                resultado = lectura.cancelada ? { ok: true, parado: true } : { ok: false, motivo: MSG_FALLO_REPRODUCIR };
            }
            terminarLectura(lectura, resultado);
            estado.actual = null;
        }
    } finally {
        estado.actual = null;
        soltarRetencion(estado);
        estado.procesando = false;
        if (estado.pendientes.length) iniciar(guildId, estado);
        else if (colas.get(guildId) === estado) colas.delete(guildId);
    }
}

function iniciar(guildId, estado) {
    if (estado.procesando) return;
    estado.procesando = true;
    void trabajar(guildId, estado);
}

/**
 * Encola una lectura y, si la cola estaba libre, empieza a leerla. Devuelve la posición entre las que esperan.
 * @param {object} datos { texto, voz, usuarioId, autor, canal, origen, avisar }
 * @returns {{ ok: boolean, motivo?: string, id?: number, posicion?: number, arranca?: boolean }}
 */
function encolar(guildId, datos, deps = {}) {
    const id = String(guildId);
    const revision = revisar(id, datos, deps);
    if (!revision.ok) return revision;
    const lectura = {
        id: ++siguienteId,
        guildId: id,
        usuarioId: datos.usuarioId ? String(datos.usuarioId) : null,
        autor: datos.autor || datos.username || "",
        texto: revision.texto,
        voz: datos.voz || vozAjustes.vozGlobal(id),
        efecto: vozEfectos.normalizar(datos.efecto),
        canal: datos.canal ?? null,
        origen: datos.origen || ORIGEN_POR_DEFECTO,
        limite: limiteDe(datos),
        estado: "pendiente",
        avisar: datos.avisar || null,
        alTerminar: typeof datos.alTerminar === "function" ? datos.alTerminar : null,
        terminada: false,
        deps,
        cancelada: false,
    };
    let estado = colas.get(id);
    if (!estado) {
        estado = { pendientes: [], actual: null, procesando: false, retencion: null };
        colas.set(id, estado);
    }
    estado.pendientes.push(lectura);
    if (lectura.origen === "tts") vozUltima.guardar(id, lectura);
    const posicion = estado.pendientes.length;
    const arranca = !estado.procesando;
    if (arranca) iniciar(id, estado);
    return { ok: true, id: lectura.id, posicion, arranca };
}

/** Las lecturas activas de ese servidor (la que habla primero y luego las pendientes), como copias. */
function listar(guildId) {
    const estado = colas.get(String(guildId));
    if (!estado) return [];
    const actual = estado.actual ? [estado.actual] : [];
    return [...actual, ...estado.pendientes].map((l) => ({
        id: l.id,
        guildId: l.guildId,
        usuarioId: l.usuarioId,
        autor: l.autor,
        texto: l.texto,
        voz: l.voz && typeof l.voz === "object" ? { ...l.voz } : l.voz,
        ...(l.efecto && { efecto: l.efecto }),
        origen: l.origen,
        estado: l.estado,
    }));
}

/** Para una lectura concreta (por id), sin cortar los sonidos ni las demás lecturas. @returns {boolean} */
function pararLectura(guildId, id) {
    const gid = String(guildId);
    const estado = colas.get(gid);
    if (!estado) return false;
    const buscar = (l) => String(l.id) === String(id);
    const i = estado.pendientes.findIndex(buscar);
    if (i !== -1) {
        const [lectura] = estado.pendientes.splice(i, 1);
        lectura.estado = "parada";
        lectura.cancelada = true;
        terminarLectura(lectura, { ok: true, parado: true });
        return true;
    }
    if (!estado.actual || !buscar(estado.actual) || estado.actual.cancelada) return false;
    estado.actual.cancelada = true;
    estado.actual.estado = "parada";
    reproduccion.quitar(gid, claveLectura(estado.actual.id));
    return true;
}

/** Para las lecturas de ese origen: quita las pendientes y corta la que se esté generando o sonando. @returns {boolean} */
function pararOrigen(guildId, origen) {
    const gid = String(guildId);
    const estado = colas.get(gid);
    if (!estado) return false;
    let parada = false;
    for (let i = estado.pendientes.length - 1; i >= 0; i--) {
        if (estado.pendientes[i].origen !== origen) continue;
        const [lectura] = estado.pendientes.splice(i, 1);
        lectura.estado = "parada";
        lectura.cancelada = true;
        terminarLectura(lectura, { ok: true, parado: true });
        parada = true;
    }
    const actual = estado.actual;
    if (actual && actual.origen === origen && !actual.cancelada) {
        actual.cancelada = true;
        actual.estado = "parada";
        reproduccion.quitar(gid, claveLectura(actual.id));
        parada = true;
    }
    return parada;
}

/** Solo para tests: vacía las colas en memoria. */
function _reiniciar() {
    for (const estado of colas.values()) {
        for (const l of [...estado.pendientes, ...(estado.actual ? [estado.actual] : [])]) {
            l.cancelada = true;
            reproduccion.quitar(l.guildId, claveLectura(l.id));
            terminarLectura(l, { ok: true, parado: true });
        }
        estado.pendientes.length = 0;
        soltarRetencion(estado);
    }
    colas.clear();
    siguienteId = 0;
    vozUltima._reiniciar();
}

module.exports = {
    MAX_TEXTO,
    MENSAJES,
    estaHablando,
    encolar,
    listar,
    pararLectura,
    pararOrigen,
    _reiniciar,
};
