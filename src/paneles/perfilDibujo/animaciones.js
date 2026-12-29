// Animaciones de las imágenes de /perfil (#1070): planes de fotogramas con los mismos `keyTimes` de
// docs/planificacion/diseno/perfil/animaciones.html (5 s en bucle; los primeros 2 s se mueven y el resto
// aguanta el estado final). Los planes no dependen de los datos para poder probarlos y reutilizarlos.
const { dibujarTarjeta, acentoDeDatos } = require("./tarjeta");
const { dibujarPodio, altoPodio } = require("./podio");
const { dibujarCaminoPase } = require("./caminoPase");
const { dibujarEconomia, ALTO: ALTO_ECONOMIA } = require("./economia");

const DURACION_MS = 5000;
const PASO_MS = 100;

const ANIMACIONES = {
    tarjeta: {
        dibujar: dibujarTarjeta,
        alto: 415,
        finMs: 1500,
        duracionMs: 2800,
        pasoMs: 60,
        paleta: (datos) => ({
            coloresFondo: 64,
            coloresResto: 58,
            pasoResto: 4,
            coloresFijos: [[255, 255, 255], acentoDeDatos(datos)],
        }),
    },
    podio: { dibujar: dibujarPodio, alto: altoPodio, finMs: 1900 },
    pase: { dibujar: dibujarCaminoPase, alto: 320, finMs: 2100 },
    economia: { dibujar: dibujarEconomia, alto: ALTO_ECONOMIA, finMs: 1500, duracionMs: 2800, pasoMs: 60 },
};

function planFotogramas(finMs, pasoMs = PASO_MS, duracionMs = DURACION_MS) {
    const fotogramas = [];
    for (let t = 0; t < finMs; t += pasoMs) {
        fotogramas.push({ t, delay: Math.min(pasoMs, finMs - t) });
    }
    fotogramas.push({ t: finMs, delay: duracionMs - finMs });
    return fotogramas.map((f) => ({ ...f, delay: Math.max(20, Math.round(f.delay / 10) * 10) }));
}

function planDe(tipo) {
    const animacion = ANIMACIONES[tipo];
    if (!animacion) throw new Error(`Animación desconocida: ${tipo}`);
    return planFotogramas(animacion.finMs, animacion.pasoMs || PASO_MS, animacion.duracionMs || DURACION_MS);
}

function definicionDe(tipo) {
    const animacion = ANIMACIONES[tipo];
    if (!animacion) throw new Error(`Animación desconocida: ${tipo}`);
    return animacion;
}

function altoDe(tipo, datos) {
    const animacion = ANIMACIONES[tipo];
    if (!animacion) throw new Error(`Animación desconocida: ${tipo}`);
    return typeof animacion.alto === "function" ? animacion.alto(datos) : animacion.alto;
}

module.exports = { DURACION_MS, PASO_MS, ANIMACIONES, planFotogramas, planDe, definicionDe, altoDe };
