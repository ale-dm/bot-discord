// 🧰 Piezas comunes de las tablas de voz (diccionario y frases): id válido y texto comparable.
const { limpiarTexto } = require("../core/texto");
const { enteroEnRangoODefecto } = require("../core/numeros");

/** El id como entero positivo, o null si no sirve. */
const idValido = (id) => enteroEnRangoODefecto(id, null, 1, Infinity);

/** Texto comparable para nombres: limpio y en minúsculas en español. */
const claveDe = (texto) => limpiarTexto(texto).toLocaleLowerCase("es");

module.exports = { idValido, claveDe };
