// 🔉 Deja un audio de fuera a un volumen parejo y corto, para que no reviente el canal.
const { spawn } = require("child_process");
const prism = require("prism-media");

const MAX_SEGUNDOS = 20;

function nivelar(datos) {
    return new Promise((resolve, reject) => {
        const args = ["-v", "error", "-i", "pipe:0", "-t", String(MAX_SEGUNDOS), "-vn", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11"];
        const ffmpeg = spawn(prism.FFmpeg.getInfo().command, [...args, "-ar", "44100", "-b:a", "128k", "-f", "mp3", "pipe:1"]);
        const salida = [];
        let error = "";
        ffmpeg.stdout.on("data", (d) => salida.push(d));
        ffmpeg.stderr.on("data", (d) => (error = `${error}${d}`.slice(-200)));
        ffmpeg.on("error", reject);
        ffmpeg.on("close", (codigo) =>
            codigo === 0 ? resolve(Buffer.concat(salida)) : reject(new Error(error || `ffmpeg: código ${codigo}`)),
        );
        ffmpeg.stdin.on("error", () => {});
        ffmpeg.stdin.end(datos);
    });
}

module.exports = { MAX_SEGUNDOS, nivelar };
