// 🎧 Cabecera WAV (RIFF / fmt / data) de 44 bytes para audio PCM: la comparten Gemini TTS y el STT.

/** La cabecera WAV de 44 bytes con el tamaño `dataSize` de los datos PCM (en bytes). */
function cabeceraWav(dataSize, { sampleRate, channels = 1, bitDepth = 16 } = {}) {
    const bytesPorMuestra = bitDepth / 8;
    const header = Buffer.alloc(44);
    header.write("RIFF", 0);
    header.writeUInt32LE(36 + dataSize, 4);
    header.write("WAVE", 8);
    header.write("fmt ", 12);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(channels, 22);
    header.writeUInt32LE(sampleRate, 24);
    header.writeUInt32LE(sampleRate * channels * bytesPorMuestra, 28);
    header.writeUInt16LE(channels * bytesPorMuestra, 32);
    header.writeUInt16LE(bitDepth, 34);
    header.write("data", 36);
    header.writeUInt32LE(dataSize, 40);
    return header;
}

module.exports = { cabeceraWav };
