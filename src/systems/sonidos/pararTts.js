// 🔗 Puente para que ⏹️ Parar de /sonidos pare las lecturas de 🗣️ Decir sin que systems/sonidos dependa de systems/tts
// (#479): tts registra su `pararOrigen` al cargarse y sonidos lo llama a través de aquí.
let pararOrigen = null;

function registrar(fn) {
    pararOrigen = fn;
}

function pararLecturas(guildId, origen) {
    return typeof pararOrigen === "function" ? pararOrigen(guildId, origen) : false;
}

module.exports = { registrar, pararLecturas };
