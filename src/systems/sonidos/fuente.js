// 🎧 El audio de un archivo como PCM (48 kHz, estéreo, 16 bits), decodificado con ffmpeg según llega, para la mezcla (#743).
// Los filtros de efecto (#761, #656) son piezas reutilizables para /tts (#710): nunca modifican el archivo en disco.
const { spawn } = require("child_process");
const prism = require("prism-media");

// Filtros de ffmpeg por efecto. Voz aguda/grave cambian el tono y compensan con atempo para conservar la duración.
const FILTROS = {
    reves: "areverse",
    lento: "atempo=0.75",
    agudo: "aresample=48000,asetrate=48000*1.25,aresample=48000,atempo=0.8",
    grave: "aresample=48000,asetrate=48000*0.8,aresample=48000,atempo=1.25",
};
// Cuánto dura el audio resultante respecto al original (la cámara lenta alarga; el resto conserva la duración).
const FACTORES_DURACION = {
    reves: 1,
    lento: 1 / 0.75,
    agudo: 1,
    grave: 1,
};

/** El filtro de ffmpeg del efecto, o null si no hay efecto o no se conoce. */
const filtroDe = (efecto) => FILTROS[efecto] || null;

/** El factor de duración del efecto (1 si no alarga ni acorta). */
const factorDuracion = (efecto) => FACTORES_DURACION[efecto] || 1;

/** Los argumentos de ffmpeg para decodificar un archivo a PCM, con el filtro de efecto si toca. */
function argumentos(ruta, { efecto = null } = {}) {
    const filtro = filtroDe(efecto);
    return ["-loglevel", "error", "-i", ruta, ...(filtro ? ["-af", filtro] : []), "-f", "s16le", "-ar", "48000", "-ac", "2", "pipe:1"];
}

function crearFuente(ruta, opciones = {}) {
    let proceso = null;
    let resto = Buffer.alloc(0);
    const trozos = [];
    let terminado = false;
    let error = null;

    return {
        iniciar() {
            const args = argumentos(ruta, opciones);
            proceso = spawn(prism.FFmpeg.getInfo().command, args, { stdio: ["ignore", "pipe", "pipe"] });
            let detalle = "";
            proceso.stdout.on("data", (d) => trozos.push(d));
            proceso.stderr.on("data", (d) => (detalle = `${detalle}${d}`.slice(-300)));
            proceso.on("error", (e) => {
                error = e;
                terminado = true;
            });
            proceso.on("close", (codigo) => {
                if (codigo) error = new Error(detalle.trim() || `ffmpeg acabó con código ${codigo}`);
                terminado = true;
            });
        },
        /** Hasta `bytes` de audio; null si todavía no hay una trama entera y el archivo no ha terminado. */
        leer(bytes) {
            while (resto.length < bytes && trozos.length) resto = Buffer.concat([resto, trozos.shift()]);
            if (!resto.length || (resto.length < bytes && !terminado)) return null;
            const trozo = resto.subarray(0, bytes);
            resto = resto.subarray(trozo.length);
            return trozo;
        },
        agotada: () => terminado && !resto.length && !trozos.length,
        error: () => error,
        destruir() {
            if (proceso && !terminado) proceso.kill("SIGKILL");
        },
    };
}

module.exports = { FILTROS, FACTORES_DURACION, filtroDe, factorDuracion, argumentos, crearFuente };
