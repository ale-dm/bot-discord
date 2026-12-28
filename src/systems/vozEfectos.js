// 🎚️ Efectos de las lecturas de /voz (#710): los cuatro que se pueden elegir en ✍️ Decir y 🎧 Probar, con sus filtros
// compartidos de `sonidos/fuente.js`. El efecto viaja con la lectura; sin efecto el audio es el de siempre.
const { aplicarEfecto, filtroDe } = require("./sonidos/fuente");

const SIN_EFECTO = "sin-efecto";
const EFECTOS = {
    robot: { etiqueta: "robot", opcion: "🤖 Robot" },
    eco: { etiqueta: "eco", opcion: "🪞 Eco" },
    ardilla: { etiqueta: "ardilla", opcion: "🐿️ Ardilla" },
    grave: { etiqueta: "voz grave", opcion: "🐻 Grave" },
};

/** El efecto válido tal cual, o null si es «sin efecto», vacío o un valor manipulado. */
function normalizar(valor) {
    if (typeof valor !== "string" || !Object.hasOwn(EFECTOS, valor)) return null;
    return filtroDe(valor) ? valor : null;
}

const esEfecto = (valor) => normalizar(valor) !== null;

/** El nombre visible del efecto («robot»…), o vacío si no hay efecto. */
const etiqueta = (efecto) => EFECTOS[normalizar(efecto)]?.etiqueta ?? "";

/** Opciones del desplegable: «Sin efecto» marcada por defecto y los cuatro efectos. */
function opciones() {
    return [
        { label: "Sin efecto", value: SIN_EFECTO, description: "La voz de siempre", default: true },
        ...Object.entries(EFECTOS).map(([id, efecto]) => ({ label: efecto.opcion, value: id })),
    ];
}

/** Aplica el efecto a un WAV en memoria; sin efecto (o con uno desconocido) devuelve el mismo audio intacto. */
function aplicar(wav, efecto) {
    const valido = normalizar(efecto);
    return valido ? aplicarEfecto(wav, valido) : Promise.resolve(wav);
}

module.exports = { SIN_EFECTO, EFECTOS, normalizar, esEfecto, etiqueta, opciones, aplicar };
