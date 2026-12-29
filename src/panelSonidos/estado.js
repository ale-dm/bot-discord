// 🔊 Texto de «Sonando ahora» compartido por el panel y MyInstants: top 3, «y N más» y nombres sin menciones.
const efectos = require("../systems/sonidos/efectos");
const { limpio } = require("./v2");

/** Una línea de un sonido que suena: nombre, autor y efecto si lo hay. */
function lineaSonido(dato) {
    const efecto = dato.efecto ? ` · 🎚️ ${limpio(efectos.etiqueta(dato.efecto))}` : "";
    return `**${limpio(dato.nombre)}** · ${limpio(dato.quien)}${efecto}`;
}

/** El bloque «Sonando ahora» de los primeros 3 (y «y N más»), o null si no suena nada. */
function textoEstado(activos) {
    if (!activos?.length) return null;
    const visibles = activos.slice(0, 3).map(lineaSonido);
    if (activos.length > 3) visibles.push(`y ${activos.length - 3} más`);
    return `**Sonando ahora**\n${visibles.join("\n")}`;
}

module.exports = { limpio, lineaSonido, textoEstado };
