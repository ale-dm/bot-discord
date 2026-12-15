// 🎚️ Mezcla de sonidos (#743): suma el audio de todas las voces en tramas de 20 ms y las entrega ya en Opus, para que un solo
// reproductor suene con varios sonidos a la vez. Guarda muy poco por delante: lo que se pulsa entra casi al momento.
const { Readable } = require("stream");

const MUESTRAS = 960; // por canal y trama (20 ms a 48 kHz)
const BYTES_TRAMA = MUESTRAS * 2 * 2; // estéreo, 16 bits
const TRAMAS_DE_CORTESIA = 25; // medio segundo sin voces antes de dar la mezcla por acabada

function crearCodificador() {
    const OpusScript = require("opusscript");
    const opus = new OpusScript(48000, 2, OpusScript.Application.AUDIO);
    return { codificar: (pcm) => opus.encode(pcm, MUESTRAS), cerrar: () => opus.delete() };
}

/**
 * Una voz es { fuente, volumen (1 = original), sonando(), acabada(error) }. La fuente tiene iniciar(), leer(bytes) (null si
 * aún no hay datos), agotada(), error() y destruir().
 */
class Mezcla extends Readable {
    constructor({ alVaciar, codificador = null }) {
        super({ objectMode: true, highWaterMark: 1 });
        this.voces = new Set();
        this.alVaciar = alVaciar;
        this.codificador = codificador;
        this.tramasVacias = 0;
        this.volumenGeneral = 1;
    }

    /** Factor general del servidor: multiplica a todas las voces sin cambiar el volumen guardado de cada sonido (#755). */
    fijarVolumenGeneral(factor) {
        this.volumenGeneral = Number.isFinite(factor) ? factor : 1;
    }

    anadir(voz) {
        this.tramasVacias = 0;
        this.voces.add(voz);
    }

    quitar(voz) {
        if (this.voces.delete(voz)) voz.fuente.destruir();
    }

    /** La siguiente trama de PCM: la suma de lo que tenga cada voz, recortada a 16 bits. */
    siguienteTrama() {
        const suma = new Float64Array(BYTES_TRAMA / 2);
        for (const voz of [...this.voces]) this.sumar(suma, voz);
        const trama = Buffer.alloc(BYTES_TRAMA);
        for (let i = 0; i < suma.length; i++) trama.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(suma[i]))), i * 2);
        if (this.voces.size) this.tramasVacias = 0;
        else if (++this.tramasVacias === TRAMAS_DE_CORTESIA) setImmediate(() => !this.voces.size && this.alVaciar());
        return trama;
    }

    sumar(suma, voz) {
        if (!voz.iniciada) {
            voz.iniciada = true;
            voz.fuente.iniciar();
        }
        const trozo = voz.fuente.leer(BYTES_TRAMA);
        if (trozo?.length) {
            voz.sonando();
            const factor = voz.volumen * this.volumenGeneral;
            for (let i = 0; i + 1 < trozo.length; i += 2) suma[i / 2] += trozo.readInt16LE(i) * factor;
        }
        if (!voz.fuente.agotada()) return;
        this.voces.delete(voz);
        voz.acabada(voz.fuente.error());
    }

    _read() {
        try {
            this.codificador ||= crearCodificador();
            this.push(this.codificador.codificar(this.siguienteTrama()));
        } catch (e) {
            this.destroy(e);
        }
    }

    _destroy(error, callback) {
        for (const voz of [...this.voces]) this.quitar(voz);
        this.codificador?.cerrar?.();
        this.codificador = null;
        callback(error);
    }
}

module.exports = { Mezcla, BYTES_TRAMA, TRAMAS_DE_CORTESIA };
