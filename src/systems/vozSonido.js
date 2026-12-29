// 💾 Lecturas pendientes de guardar como sonido (#706): en memoria, diez minutos, solo para su autor y con la clave
// en el customId. No guarda ficheros temporales; al confirmar se sintetiza y se pasa por la vía de sonidos.
const { CADUCIDAD_MS, crear } = require("./vozPendientes");

const MAX_PENDIENTES = 50;

const { preparar, obtener, consumir, _reiniciar } = crear({ maximo: MAX_PENDIENTES, limpiarAlObtener: false });

module.exports = { CADUCIDAD_MS, MAX_PENDIENTES, preparar, obtener, consumir, _reiniciar };
