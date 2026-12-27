// Ruleta europea (0-36): orden de la rueda, colores, paridad, mitades, docenas, calles y pagos. Sin BD ni Discord,
// para que el dibujo y los generadores de GIF puedan usar las reglas sin abrir la base de datos.
const ROJOS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

// Orden real de la ruleta europea (sentido horario)
const WHEEL = [
    0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3,
    26,
];

function esRojo(n) {
    return ROJOS.has(n);
}

// Datos de un número. El 0 es verde: no tiene color rojo o negro, paridad, mitad ni docena.
function infoNum(n) {
    if (n === 0) return { colorNombre: "verde", par: false, mitad: null, docena: null };
    return {
        colorNombre: ROJOS.has(n) ? "rojo" : "negro",
        par: n % 2 === 0,
        mitad: n <= 18 ? "bajo" : "alto",
        docena: n <= 12 ? 1 : n <= 24 ? 2 : 3,
    };
}

// Calle (#459): tres números seguidos de una misma fila del tapete (1-2-3, 4-5-6… 34-35-36). Se elige por su primer número,
// así que un valor válido es 1, 4, 7… 34. Paga 11 a 1.
const CALLES = Array.from({ length: 12 }, (_, i) => 1 + i * 3);

function esCalleValida(valor) {
    return CALLES.includes(Number(valor)) && String(valor).trim() !== "";
}

/** Los tres números de una calle, o [] si el valor no es la primera casilla de una fila. */
function numerosDeCalle(valor) {
    return esCalleValida(valor) ? [Number(valor), Number(valor) + 1, Number(valor) + 2] : [];
}

// Retorna ganancia NETA (negativo = pierde apuesta)
function calcularPago(tipo, valor, n, apuesta) {
    const info = infoNum(n);
    let mult = -1;
    switch (tipo) {
        case "numero":
            mult = Number(valor) === n ? 35 : -1;
            break;
        case "color":
            mult = n !== 0 && valor === info.colorNombre ? 1 : -1;
            break;
        case "paridad":
            mult = n !== 0 && (valor === "par") === info.par ? 1 : -1;
            break;
        case "mitad":
            mult = n !== 0 && valor === info.mitad ? 1 : -1;
            break;
        case "calle":
            mult = numerosDeCalle(valor).includes(n) ? 11 : -1;
            break;
        case "docena":
            mult = n !== 0 && Number(valor) === info.docena ? 2 : -1;
            break;
    }
    return mult * apuesta;
}

// El número que sale: el único azar de la tirada.
function tirarNumero() {
    return Math.floor(Math.random() * 37);
}

module.exports = {
    WHEEL,
    CALLES,
    esRojo,
    infoNum,
    esCalleValida,
    numerosDeCalle,
    calcularPago,
    tirarNumero,
};
