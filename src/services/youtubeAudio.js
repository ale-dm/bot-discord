// 📺 Un tramo de un vídeo de YouTube como mp3 (#750): yt-dlp baja el audio de ese tramo y ffmpeg lo recorta y lo nivela.
// yt-dlp va en su venv de la imagen (ver Dockerfile) y usa Node para el JavaScript de YouTube. Si YouTube cambia algo, hay
// que subir la versión de yt-dlp. Descargar de YouTube va contra sus condiciones de uso: queda a criterio de quien lo usa.
const { execFile } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const prism = require("prism-media");

const YTDLP = () => process.env.YTDLP_PATH || "/opt/ytdlp/bin/yt-dlp";
const MAX_SEGUNDOS = 20;
const TIEMPO_MAX_MS = 90 * 1000;
const DOMINIOS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"]);

/** El enlace si es de YouTube por https, o null. */
function validarEnlace(texto) {
    try {
        const url = new URL(String(texto ?? "").trim());
        return url.protocol === "https:" && DOMINIOS.has(url.hostname) ? url.toString() : null;
    } catch {
        return null;
    }
}

/** «83», «1:23» o «1:02:03» en segundos; null si no se entiende. */
function segundos(texto) {
    const t = String(texto ?? "").trim();
    if (!/^(\d{1,2}:){0,2}\d{1,5}$/.test(t)) return null;
    return t.split(":").reduce((total, parte) => total * 60 + Number(parte), 0);
}

/** El tramo pedido como { inicio, duracion }, o el motivo por el que no vale. */
function validarTramo(textoInicio, textoFin) {
    const inicio = String(textoInicio ?? "").trim() ? segundos(textoInicio) : 0;
    if (inicio === null) return { ok: false, motivo: "No entiendo el minuto de inicio (vale «83» o «1:23»)." };
    if (!String(textoFin ?? "").trim()) return { ok: true, inicio, duracion: MAX_SEGUNDOS };
    const fin = segundos(textoFin);
    if (fin === null) return { ok: false, motivo: "No entiendo el minuto de fin (vale «90» o «1:30»)." };
    if (fin <= inicio) return { ok: false, motivo: "El fin tiene que ser después del inicio." };
    if (fin - inicio > MAX_SEGUNDOS) return { ok: false, motivo: `Como mucho ${MAX_SEGUNDOS} segundos.` };
    return { ok: true, inicio, duracion: fin - inicio };
}

const ejecutar = (comando, args) =>
    new Promise((resolve, reject) => {
        execFile(comando, args, { timeout: TIEMPO_MAX_MS, maxBuffer: 4 * 1024 * 1024 }, (error, stdout, stderr) =>
            error ? reject(Object.assign(error, { stderr })) : resolve(stdout),
        );
    });

/** Lo que se le cuenta a quien lo pidió a partir del error de yt-dlp. */
function motivoDeFallo(e) {
    const texto = `${e.stderr || ""} ${e.message || ""}`;
    if (e.code === "ENOENT") return "Falta yt-dlp en el servidor.";
    if (/private video|members-only/i.test(texto)) return "Ese vídeo es privado o solo para miembros.";
    if (/confirm your age|age.restricted/i.test(texto)) return "Ese vídeo tiene restricción de edad.";
    if (/not a bot/i.test(texto)) return "YouTube está pidiendo verificación y no deja descargar ahora.";
    if (/unavailable|removed|does not exist/i.test(texto)) return "Ese vídeo no está disponible.";
    if (e.killed) return "La descarga ha tardado demasiado.";
    return "No pude descargar ese vídeo.";
}

/** El mp3 del tramo (Buffer). `deps.ejecutar` es para los tests. */
async function descargarTramo({ enlace, inicio, duracion }, deps = {}) {
    const correr = deps.ejecutar || ejecutar;
    const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), "duende-yt-"));
    try {
        await correr(YTDLP(), [
            "--ignore-config",
            "--no-playlist",
            "--js-runtimes",
            "node",
            "-f",
            "bestaudio/best",
            "--max-filesize",
            "50M",
            "--download-sections",
            `*${inicio}-${inicio + duracion}`,
            "-o",
            path.join(carpeta, "origen.%(ext)s"),
            "--",
            enlace,
        ]);
        const origen = fs.readdirSync(carpeta).find((f) => f.startsWith("origen."));
        if (!origen) return { ok: false, motivo: "No pude descargar ese tramo (¿es más corto el vídeo?)." };
        const salida = path.join(carpeta, "sonido.mp3");
        const filtro = "loudnorm=I=-16:TP=-1.5:LRA=11";
        await correr(prism.FFmpeg.getInfo().command, [
            ...["-v", "error", "-i", path.join(carpeta, origen), "-t", String(duracion), "-vn"],
            ...["-af", filtro, "-ar", "44100", "-b:a", "128k", salida],
        ]);
        return { ok: true, datos: fs.readFileSync(salida) };
    } catch (e) {
        return { ok: false, motivo: motivoDeFallo(e), detalle: String(e.stderr || e.message).slice(-300) };
    } finally {
        fs.rmSync(carpeta, { recursive: true, force: true });
    }
}

module.exports = { MAX_SEGUNDOS, validarEnlace, segundos, validarTramo, descargarTramo };
