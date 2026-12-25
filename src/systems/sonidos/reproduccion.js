// 🔊 La reproducción de un servidor (#743): una conexión, un reproductor y una mezcla a la que se van sumando sonidos. Se abre
// con el primero y se cierra cuando acaba el último. Si el bot no estaba con /conectar, entra al abrirla y sale al cerrarla.
const {
    joinVoiceChannel,
    createAudioPlayer,
    createAudioResource,
    entersState,
    AudioPlayerStatus,
    VoiceConnectionStatus,
    StreamType,
} = require("@discordjs/voice");
const { createLogger } = require("../../core/logger");
const { conErrorVigilado, cifradoListo, esperarCifrado } = require("../../core/conexionVoz");
const presencia = require("../presencia");
const guildSettings = require("../guildSettings");
const { Mezcla } = require("./mezcla");
const { crearFuente, factorDuracion } = require("./fuente");
const efectos = require("./efectos");

const log = createLogger("Sonidos");
const MAX_A_LA_VEZ = 5;
const VOLUMEN_MIN = 0.25;
const VOLUMEN_MAX = 2;
const PASO_VOLUMEN = 0.1;
// Un archivo de 1 MB suena como mucho un par de minutos; el tope solo está por si el reproductor se atasca.
const TIEMPO_MAX_MS = 4 * 60 * 1000;
const FALLO = { ok: false, motivo: "No pude reproducirlo. Vuelve a intentarlo." };

const abiertas = new Map(); // guildId -> sesión
const PORCENTAJE_MIN = Math.round(VOLUMEN_MIN * 100);
const PORCENTAJE_MAX = Math.round(VOLUMEN_MAX * 100);

/** El porcentaje guardado (25–200), o 100 si no es un número válido. */
function porcentajeGuardado(guildId) {
    const valor = Number(guildSettings.getSettings(guildId).sonidos.volumen_general);
    if (!Number.isFinite(valor)) return 100;
    return Math.min(PORCENTAJE_MAX, Math.max(PORCENTAJE_MIN, Math.round(valor)));
}

/** ¿Suena algo en el servidor? */
const hay = (guildId) => abiertas.has(String(guildId));
/** ¿Está sonando ese sonido? */
const sonandoEste = (guildId, sonidoId) => Boolean(abiertas.get(String(guildId))?.voces.some((v) => v.sonidoId === sonidoId));
/** El canal al que entró para sonar (null si no suena nada o si usa la conexión de /conectar). */
const canalTemporal = (guildId) => {
    const sesion = abiertas.get(String(guildId));
    return sesion?.temporal ? sesion.canalId : null;
};
/** El volumen general de ese servidor (1 = original), guardado en los ajustes del servidor. */
const volumenGeneral = (guildId) => porcentajeGuardado(guildId) / 100;

/** Sube o baja el volumen general de ese servidor, lo guarda y lo aplica al momento a la mezcla abierta (#755, #857). */
function cambiarVolumenGeneral(guildId, delta) {
    const id = String(guildId);
    const nuevo = Math.round(Math.min(VOLUMEN_MAX, Math.max(VOLUMEN_MIN, volumenGeneral(id) + delta)) * 100) / 100;
    guildSettings.setSetting(id, "sonidos.volumen_general", Math.round(nuevo * 100));
    abiertas.get(id)?.mezcla.fijarVolumenGeneral(nuevo);
    return nuevo;
}

function acabarVoz(sesion, voz, resultado) {
    const i = sesion.voces.indexOf(voz);
    if (i === -1) return;
    sesion.voces.splice(i, 1);
    clearTimeout(voz.tope);
    sesion.mezcla.quitar(voz);
    voz.resolve(resultado);
}

/** Cierra la reproducción: acaba todas las voces y, si entró solo para sonar, se sale del canal. */
function cerrar(sesion, { error = null, parada = false } = {}) {
    if (sesion.cerrada) return;
    sesion.cerrada = true;
    if (abiertas.get(sesion.id) === sesion) abiertas.delete(sesion.id);
    if (error) log.warn(`No se pudo reproducir en ${sesion.id}: ${error.message}`);
    for (const voz of [...sesion.voces]) {
        acabarVoz(sesion, voz, error ? FALLO : { ok: true, ...(parada && !voz.oida && { parado: true }) });
    }
    sesion.limpiar?.();
    sesion.mezcla.destroy();
    // Si entretanto /conectar se ha quedado con la conexión, no se corta.
    if (sesion.temporal && presencia.actual(sesion.id)?.conexion !== sesion.conexion) {
        try {
            sesion.conexion?.destroy();
        } catch {
            /* ya estaba cerrada */
        }
    }
}

/** Pone a sonar la mezcla en la conexión, entrando antes al canal si hace falta. */
async function arrancar(sesion, canal, deps) {
    try {
        if (sesion.temporal) {
            sesion.conexion = conErrorVigilado(
                (deps.unirse || joinVoiceChannel)({
                    channelId: canal.id,
                    guildId: sesion.id,
                    adapterCreator: canal.guild.voiceAdapterCreator,
                    selfDeaf: true,
                }),
            );
            await (deps.esperarListo || ((c) => entersState(c, VoiceConnectionStatus.Ready, 10 * 1000)))(sesion.conexion);
        }
        // Sin esto, el principio de un sonido (o uno corto entero) no se oye al acabar de entrar.
        if (!cifradoListo(sesion.conexion)) await esperarCifrado(sesion.conexion);
        // Pueden haber pulsado ⏹️ mientras entraba: cerrar() no tenía aún qué destruir.
        if (sesion.cerrada) return void (sesion.temporal && sesion.conexion?.destroy());
        conectarReproductor(sesion, deps);
    } catch (e) {
        cerrar(sesion, { error: e });
    }
}

function conectarReproductor(sesion, deps) {
    const { conexion, mezcla } = sesion;
    const recurso = (deps.crearRecurso || createAudioResource)(mezcla, { inputType: StreamType.Opus });
    const reproductor = (deps.crearReproductor || createAudioPlayer)();
    const alCerrar = () => cerrar(sesion);
    reproductor.once(AudioPlayerStatus.Playing, () => sesion.voces.forEach((v) => v.sonando()));
    reproductor.once(AudioPlayerStatus.Idle, () => cerrar(sesion));
    reproductor.on("error", (error) => cerrar(sesion, { error }));
    conexion.once?.(VoiceConnectionStatus.Destroyed, alCerrar);
    const suscripcion = conexion.subscribe(reproductor);
    sesion.limpiar = () => {
        conexion.off?.(VoiceConnectionStatus.Destroyed, alCerrar);
        suscripcion?.unsubscribe?.();
        reproductor.stop?.(true);
    };
    reproductor.play(recurso);
}

function crearSesion(id, canal, presente, deps) {
    const sesion = { id, canalId: canal?.id ?? null, temporal: !presente, conexion: presente?.conexion ?? null, voces: [] };
    sesion.mezcla = new Mezcla({ alVaciar: () => cerrar(sesion) });
    sesion.mezcla.fijarVolumenGeneral(volumenGeneral(id));
    sesion.mezcla.on("error", (error) => cerrar(sesion, { error }));
    abiertas.set(id, sesion);
    return sesion;
}

/**
 * Suma un sonido a lo que esté sonando (o abre la reproducción). Se resuelve cuando deja de sonar. Si ya sonaba ese mismo,
 * empieza de cero; con MAX_A_LA_VEZ sonando, se quita el más antiguo. `deps.alEmpezar` se llama cuando empieza a oírse.
 */
function sumar(guildId, { canal, presente, sonidoId, ruta, volumen, efecto = null, usuarioEfecto = null }, deps = {}) {
    const id = String(guildId);
    const nueva = !abiertas.has(id);
    const sesion = abiertas.get(id) || crearSesion(id, canal, presente, deps);
    const entroAlCanal = nueva && Boolean(sesion.temporal);
    return new Promise((resolve) => {
        const voz = { sonidoId, volumen, resolve, oida: false, efecto, usuarioEfecto };
        voz.sonando = () => {
            if (voz.oida) return;
            voz.oida = true;
            const aplicado = voz.efecto && voz.usuarioEfecto ? voz.efecto : null;
            if (aplicado) efectos.consumir(voz.usuarioEfecto.guildId, voz.usuarioEfecto.userId, aplicado);
            deps.alEmpezar?.({ entroAlCanal, ...(aplicado && { efecto: aplicado }) });
        };
        voz.acabada = (error) => {
            if (error) log.warn(`No se pudo reproducir ${ruta}: ${error.message}`);
            acabarVoz(sesion, voz, error ? FALLO : { ok: true });
        };
        voz.fuente = (deps.crearFuente || crearFuente)(ruta, { efecto });
        // El mismo sonido no se oye dos veces encima: el que sonaba se corta y empieza de cero.
        const anterior = sesion.voces.find((v) => v.sonidoId === sonidoId);
        if (anterior) acabarVoz(sesion, anterior, { ok: true, ...(!anterior.oida && { parado: true }) });
        voz.tope = setTimeout(
            () => {
                acabarVoz(sesion, voz, { ok: true });
                if (!sesion.voces.length) cerrar(sesion);
            },
            TIEMPO_MAX_MS * factorDuracion(efecto),
        );
        sesion.voces.push(voz);
        sesion.mezcla.anadir(voz);
        if (sesion.voces.length > MAX_A_LA_VEZ) acabarVoz(sesion, sesion.voces[0], { ok: true });
        if (nueva) arrancar(sesion, canal, deps);
    });
}

/** Corta todo lo que suena. @returns {boolean} si había algo que parar */
function parar(guildId) {
    const sesion = abiertas.get(String(guildId));
    if (!sesion) return false;
    cerrar(sesion, { parada: true });
    return true;
}

module.exports = {
    MAX_A_LA_VEZ,
    VOLUMEN_MIN,
    VOLUMEN_MAX,
    PASO_VOLUMEN,
    hay,
    sonandoEste,
    canalTemporal,
    volumenGeneral,
    cambiarVolumenGeneral,
    sumar,
    parar,
};
