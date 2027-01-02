// En los tests de las pantallas que ya tienen barrido de luz, la animación se desactiva para probar el respaldo
// fijo sin dibujar GIF de verdad en cada caso; las animaciones tienen sus propias pruebas.
const dibujo = require("../../src/paneles/tiendaDibujo");

function sinAnimacionTienda() {
    const error = new Error("animación desactivada en este test");
    jest.spyOn(dibujo, "generarGifCabecera").mockRejectedValue(error);
    jest.spyOn(dibujo, "generarGifObjeto").mockRejectedValue(error);
}

module.exports = { sinAnimacionTienda };
