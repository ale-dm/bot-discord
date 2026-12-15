// 🎨 Constantes del panel nuevo de sonidos en Components V2 (#858).
const COLOR_AZUL = 0x3498db;
const COLOR_VERDE = 0x2ecc71;
const COLOR_NARANJA = 0xe67e22;
const POR_PAGINA = 20;
const NUEVO_MS = 36 * 60 * 60 * 1000;
const PREFIJO = "snd_";
const TODAS = "*";
const PANEL_ANTIGUO = "Este panel es antiguo. Abre /sonidos2 de nuevo.";
const VISTA_POR_DEFECTO = { pagina: 0, categoria: "", orden: "nombre" };

// El orden del panel: el botón que lo cambia llegará en ⚙️ Opciones (#860). Aquí ya se lee la vista guardada.
const ORDENES = {
    nombre: { texto: "por nombre", siguiente: "usados" },
    usados: { texto: "más usados primero", siguiente: "fecha" },
    fecha: { texto: "más nuevos primero", siguiente: "nombre" },
};

const ordenValido = (orden) => (Object.hasOwn(ORDENES, orden) ? orden : "nombre");

module.exports = {
    COLOR_AZUL,
    COLOR_VERDE,
    COLOR_NARANJA,
    POR_PAGINA,
    NUEVO_MS,
    PREFIJO,
    TODAS,
    PANEL_ANTIGUO,
    VISTA_POR_DEFECTO,
    ORDENES,
    ordenValido,
};
