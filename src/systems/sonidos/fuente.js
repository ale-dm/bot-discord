// 🎧 El audio de un archivo como PCM (48 kHz, estéreo, 16 bits), decodificado con ffmpeg según llega, para la mezcla (#743).
const { spawn } = require("child_process");
const prism = require("prism-media");

function crearFuente(ruta) {
    let proceso = null;
    let resto = Buffer.alloc(0);
    const trozos = [];
    let terminado = false;
    let error = null;

    return {
        iniciar() {
            const args = ["-loglevel", "error", "-i", ruta, "-f", "s16le", "-ar", "48000", "-ac", "2", "pipe:1"];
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

module.exports = { crearFuente };
