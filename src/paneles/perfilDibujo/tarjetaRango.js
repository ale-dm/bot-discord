// Tarjeta compacta por rango (#692/#1070), como docs/planificacion/diseno/perfil/tarjetas-por-rango.html.
// El estilo sale de `estiloRango(titulo)`: si el título no es de la serie o no hay título, cae al de serie.
const { crearLienzo, rect, texto } = require("../../systems/casino/dibujo");
const { AVATAR, avatar } = require("./comun");
const { capaPatron, defsPatron, estiloRango } = require("./rangos");
const { ajustarTexto, limpiarTexto } = require("./texto");

const ANCHO = 700;
const ALTO = 210;
const BARRA = { x: 172, y: 140, ancho: 380, alto: 18 };

function defsTarjeta(estilo) {
    const gradiente =
        `<linearGradient id="rangoFondo" x1="0" y1="0" x2="1" y2="1">` +
        `<stop offset="0" stop-color="${estilo.fondo[0]}"/><stop offset="1" stop-color="${estilo.fondo[1]}"/>` +
        `</linearGradient>`;
    const patron = defsPatron(estilo, "rangoPatron");
    const recorte = `<clipPath id="rangoClip"><rect width="${ANCHO}" height="${ALTO}" rx="20"/></clipPath>`;
    return gradiente + patron + recorte;
}

function ratioDe(datos) {
    if (Number.isFinite(Number(datos.progreso))) return Math.max(0, Math.min(1, Number(datos.progreso)));
    const xp = Math.max(0, Number(datos.xp) || 0);
    const necesidad = Math.max(0, Number(datos.xpNecesidad) || 0);
    return necesidad > 0 ? Math.max(0, Math.min(1, xp / necesidad)) : 0;
}

function dibujarTarjetaRango(datos = {}, opciones = {}) {
    const tituloRank = limpiarTexto(datos.rango ?? datos.titulo).toUpperCase();
    const estilo = estiloRango(tituloRank);
    const lienzo = crearLienzo({
        ancho: ANCHO,
        alto: ALTO,
        defs: defsTarjeta(estilo),
        fondo: "url(#rangoFondo)",
        radio: 20,
        borde: null,
    });
    if (opciones.soloFondo) return lienzo.svg();
    const nombre = ajustarTexto(datos.nombre, { maxAncho: 380, max: 36, min: 22, porDefecto: "Sin nombre" });
    const rango = ajustarTexto(tituloRank, { maxAncho: 380, max: 25, min: 22, porDefecto: "SIN RANGO" });
    const nivel = Math.max(0, Math.floor(Number(datos.nivel) || 0));
    const ratio = ratioDe(datos);
    lienzo.agregar(
        `<g clip-path="url(#rangoClip)">${capaPatron(estilo, "rangoPatron")}</g>`,
        rect({ x: 9, y: 9, ancho: 682, alto: 192, radio: 14, fill: "none", stroke: estilo.acento, grosor: 4 }),
        avatar({
            cx: 92,
            cy: 105,
            radio: 55,
            grosor: 7,
            anillo: estilo.acento,
            color: AVATAR,
            nombre: datos.nombre,
            imagen: datos.avatar,
            id: "rangoAvatar",
        }),
        texto({ x: 172, y: 82, texto: nombre.texto, tamano: nombre.tamano, color: "#ffffff", ancla: "start" }),
        texto({
            x: 172,
            y: 118,
            texto: rango.texto,
            tamano: rango.tamano,
            color: estilo.acento,
            ancla: "start",
        }),
        rect({ x: BARRA.x, y: BARRA.y, ancho: BARRA.ancho, alto: BARRA.alto, radio: 9, fill: "#00000077" }),
        ratio > 0 ? rect({ x: BARRA.x, y: BARRA.y, ancho: BARRA.ancho * ratio, alto: BARRA.alto, radio: 9, fill: estilo.acento }) : "",
        texto({ x: 664, y: 60, texto: "NIVEL", tamano: 22, color: estilo.acento, ancla: "end" }),
        texto({ x: 664, y: 118, texto: String(nivel), tamano: 56, color: "#ffffff", ancla: "end" }),
    );
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, BARRA, dibujarTarjetaRango };
