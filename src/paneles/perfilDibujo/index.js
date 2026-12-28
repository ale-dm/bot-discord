// Dibujo de las imágenes de /perfil (#1070): funciones puras que reciben datos ya preparados y devuelven
// SVG, PNG (resvg en async) o GIF. No hay BD, Discord ni dinero dentro; lo usarán #684, #1074 y #692.
const { renderizarPng } = require("../../systems/casino/dibujo");
const { dibujarTarjeta, ANCHO: ANCHO_TARJETA, ALTO: ALTO_TARJETA } = require("./tarjeta");
const { dibujarCabecera, ANCHO: ANCHO_CABECERA, ALTO: ALTO_CABECERA } = require("./cabecera");
const { dibujarTarjetaRango, ANCHO: ANCHO_RANGO, ALTO: ALTO_RANGO } = require("./tarjetaRango");
const { dibujarPodio, ANCHO: ANCHO_PODIO, ALTO: ALTO_PODIO } = require("./podio");
const { dibujarCaminoPase, ANCHO: ANCHO_PASE, ALTO: ALTO_PASE } = require("./caminoPase");
const { dibujarEconomia, ANCHO: ANCHO_ECONOMIA, ALTO: ALTO_ECONOMIA } = require("./economia");
const { dibujarLogros, ANCHO: ANCHO_LOGROS, ALTO: ALTO_LOGROS } = require("./logros");
const { dibujarMovimientos, ANCHO: ANCHO_MOVIMIENTOS, ALTO: ALTO_MOVIMIENTOS, etiquetaDia } = require("./movimientos");
const {
    dibujarRecompensas,
    ANCHO: ANCHO_RECOMPENSAS,
    ALTO: ALTO_RECOMPENSAS,
    ALTO_DOS_FILAS: ALTO_RECOMPENSAS_DOS_FILAS,
} = require("./recompensas");
const { dibujarComparar, ANCHO: ANCHO_COMPARAR, ALTO: ALTO_COMPARAR } = require("./comparar");
const { dibujarPlex, ANCHO: ANCHO_PLEX, ALTO: ALTO_PLEX, altoPlex } = require("./plex");
const { dibujarVitrina, ANCHO: ANCHO_VITRINA, ALTO: ALTO_VITRINA } = require("./vitrina");
const { ANIMACIONES, DURACION_MS, PASO_MS, planDe } = require("./animaciones");
const { generarGifDe, ANCHO_GIF } = require("./gif");
const { ESTILO_SERIE, RANGOS, CLAVES, estiloRango } = require("./rangos");
const { limpiarTexto, inicialDe, ajustarTexto, recortarTexto } = require("./texto");

const asyncPng = (dibujar, datos, opciones) => renderizarPng(dibujar(datos, opciones));
const generarGifTarjeta = (datos, opciones) => generarGifDe("tarjeta", datos, opciones);
const generarGifPodio = (datos, opciones) => generarGifDe("podio", datos, opciones);
const generarGifPase = (datos, opciones) => generarGifDe("pase", datos, opciones);

module.exports = {
    // Dibujo a SVG
    dibujarTarjeta,
    dibujarCabecera,
    dibujarTarjetaRango,
    dibujarPodio,
    dibujarCaminoPase,
    dibujarEconomia,
    dibujarLogros,
    dibujarMovimientos,
    dibujarRecompensas,
    dibujarComparar,
    dibujarPlex,
    dibujarVitrina,
    // Dibujo a PNG (async)
    renderizarTarjeta: (datos) => asyncPng(dibujarTarjeta, datos),
    renderizarCabecera: (datos, opciones) => asyncPng(dibujarCabecera, datos, opciones),
    renderizarTarjetaRango: (datos) => asyncPng(dibujarTarjetaRango, datos),
    renderizarPodio: (datos) => asyncPng(dibujarPodio, datos),
    renderizarCaminoPase: (datos) => asyncPng(dibujarCaminoPase, datos),
    renderizarEconomia: (datos) => asyncPng(dibujarEconomia, datos),
    renderizarLogros: (datos) => asyncPng(dibujarLogros, datos),
    renderizarMovimientos: (datos) => asyncPng(dibujarMovimientos, datos),
    renderizarRecompensas: (datos) => asyncPng(dibujarRecompensas, datos),
    renderizarComparar: (datos) => asyncPng(dibujarComparar, datos),
    renderizarPlex: (datos) => asyncPng(dibujarPlex, datos),
    renderizarVitrina: (datos) => asyncPng(dibujarVitrina, datos),
    altoPlex,
    renderizarFotograma: (tipo, datos, tiempoMs) => {
        const def = ANIMACIONES[tipo];
        if (!def) throw new Error(`Animación desconocida: ${tipo}`);
        return renderizarPng(def.dibujar(datos, { tiempoMs }));
    },
    // Animaciones
    generarGifDe,
    generarGifTarjeta,
    generarGifPodio,
    generarGifPase,
    DURACION_MS,
    PASO_MS,
    ANCHO_GIF,
    planDe,
    // Rangos y texto
    ESTILO_SERIE,
    RANGOS,
    CLAVES,
    estiloRango,
    limpiarTexto,
    inicialDe,
    ajustarTexto,
    recortarTexto,
    etiquetaDia,
    // Tamaños
    TAMANOS: {
        tarjeta: { ancho: ANCHO_TARJETA, alto: ALTO_TARJETA },
        cabecera: { ancho: ANCHO_CABECERA, alto: ALTO_CABECERA },
        rango: { ancho: ANCHO_RANGO, alto: ALTO_RANGO },
        podio: { ancho: ANCHO_PODIO, alto: ALTO_PODIO },
        pase: { ancho: ANCHO_PASE, alto: ALTO_PASE },
        economia: { ancho: ANCHO_ECONOMIA, alto: ALTO_ECONOMIA },
        logros: { ancho: ANCHO_LOGROS, alto: ALTO_LOGROS },
        movimientos: { ancho: ANCHO_MOVIMIENTOS, alto: ALTO_MOVIMIENTOS },
        recompensas: { ancho: ANCHO_RECOMPENSAS, alto: ALTO_RECOMPENSAS, altoDosFilas: ALTO_RECOMPENSAS_DOS_FILAS },
        comparar: { ancho: ANCHO_COMPARAR, alto: ALTO_COMPARAR },
        plex: { ancho: ANCHO_PLEX, alto: ALTO_PLEX },
        vitrina: { ancho: ANCHO_VITRINA, alto: ALTO_VITRINA },
    },
};
