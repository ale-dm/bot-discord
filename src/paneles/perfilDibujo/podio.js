// Podio del top de XP semanal/mensual (#1074/#1070), como docs/planificacion/diseno/perfil/animaciones.html:
// tres columnas con las barras creciendo de abajo arriba (3.º, después 2.º y por último 1.º).
const { formatoNumero, rect, texto } = require("../../systems/casino/dibujo");
const { AVATAR, DORADO, TEXTO, avatar, crearLienzoPerfil, progresoEntre } = require("./comun");
const { ajustarTexto, limpiarTexto } = require("./texto");

const ANCHO = 700;
const ALTO = 350;
const BASE_Y = 300;
const COLUMNAS = [
    {
        puesto: 3,
        x: 505,
        cy: 178,
        nombreY: 230,
        barX: 440,
        alto: 60,
        color: "#cd8b52",
        numeroY: 282,
        inicio: 0.04,
        fin: 0.16,
    },
    {
        puesto: 2,
        x: 195,
        cy: 158,
        nombreY: 210,
        barX: 130,
        alto: 80,
        color: "#c9d1d9",
        numeroY: 262,
        inicio: 0.14,
        fin: 0.26,
    },
    {
        puesto: 1,
        x: 350,
        cy: 128,
        nombreY: 180,
        barX: 285,
        alto: 110,
        color: DORADO,
        numeroY: 232,
        inicio: 0.26,
        fin: 0.38,
    },
];

function persona(datos, puesto) {
    const clave = puesto === 1 ? "primero" : puesto === 2 ? "segundo" : "tercero";
    const valor = datos[clave] || {};
    const nombre = ajustarTexto(valor.nombre, { maxAncho: 140, max: 22, min: 22, porDefecto: "—" });
    return {
        nombre: nombre.texto,
        inicial: limpiarTexto(valor.nombre),
        xp: Math.max(0, Number(valor.xp) || 0),
        imagen: valor.avatar || null,
    };
}

function columna(col, datos, u) {
    const p = persona(datos, col.puesto);
    const factor = progresoEntre(u, col.inicio, col.fin);
    const alto = col.alto * factor;
    const barra = alto > 0 ? rect({ x: col.barX, y: BASE_Y - alto, ancho: 130, alto, radio: 8, fill: col.color }) : "";
    const numero =
        factor >= 1 ? texto({ x: col.x, y: col.numeroY, texto: String(col.puesto), tamano: 36, color: "#160a26", ancla: "middle" }) : "";
    const xp = texto({ x: col.x, y: 328, texto: `${formatoNumero(p.xp)} XP`, tamano: 23, color: TEXTO, peso: 400 });
    return (
        barra +
        avatar({
            cx: col.x,
            cy: col.cy,
            radio: 32,
            grosor: 4,
            color: AVATAR,
            anillo: col.color,
            nombre: p.inicial,
            imagen: p.imagen,
            id: `podioAvatar${col.puesto}`,
        }) +
        texto({ x: col.x, y: col.nombreY, texto: p.nombre, tamano: 22, color: TEXTO, ancla: "middle" }) +
        numero +
        xp
    );
}

function dibujarPodio(datos = {}, opciones = {}) {
    const lienzo = crearLienzoPerfil({ ancho: ANCHO, alto: ALTO });
    if (opciones.soloFondo) return lienzo.svg();
    const u = opciones.tiempoMs === undefined ? 1 : Math.max(0, Math.min(1, opciones.tiempoMs / 5000));
    const titulo = ajustarTexto(datos.titulo, { maxAncho: 620, max: 30, min: 22, porDefecto: "XP DEL MES" });
    lienzo.agregar(
        texto({ x: 350, y: 52, texto: titulo.texto, tamano: titulo.tamano, color: DORADO, ancla: "middle" }),
        COLUMNAS.map((col) => columna(col, datos, u)).join(""),
    );
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, COLUMNAS, dibujarPodio };
