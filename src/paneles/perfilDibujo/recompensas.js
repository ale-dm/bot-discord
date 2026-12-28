// Escalera de rangos de 🎭 Recompensas (#1077), como docs/planificacion/diseno/perfil/imagenes-nuevas.html:
// una barra por rango de `xp_level_titles` (creciendo de izquierda a derecha), con el nivel dentro, el nombre
// debajo y el avatar de la persona sobre el rango en el que está. Los rangos futuros salen atenuados.
const { rect, texto } = require("../../systems/casino/dibujo");
const { APAGADO, AVATAR, DORADO, TEXTO, avatar, crearLienzoPerfil } = require("./comun");
const { estiloRango } = require("./rangos");
const { ajustarTexto, limpiarTexto } = require("./texto");

const ANCHO = 700;
const ALTO = 400;
const ALTO_DOS_FILAS = 424;
const BASE_Y = 350;
const X_INICIO = 36;
const ANCHO_UTIL = 628;
const ALTO_MIN = 60;
const ALTO_MAX = 252;

function entero(valor, minimo = 0) {
    const n = Number(valor);
    return Number.isFinite(n) ? Math.max(minimo, Math.floor(n)) : minimo;
}

function rangosDe(datos = {}) {
    return (Array.isArray(datos.rangos) ? datos.rangos : [])
        .map((r) => ({
            nivel: entero(r?.nivel, -999),
            titulo: String(r?.titulo ?? r?.title ?? ""),
        }))
        .filter((r) => r.nivel >= 0 || r.titulo)
        .sort((a, b) => a.nivel - b.nivel);
}

function indiceActual(rangos, nivel) {
    let actual = -1;
    for (let i = 0; i < rangos.length; i++) if (rangos[i].nivel <= nivel) actual = i;
    return actual;
}

function medidas(cantidad) {
    const hueco = cantidad <= 7 ? 11 : cantidad <= 10 ? 8 : 5;
    const ancho = Math.min(80, Math.max(10, Math.floor((ANCHO_UTIL - hueco * (cantidad - 1)) / cantidad)));
    const usado = cantidad * ancho + (cantidad - 1) * hueco;
    return { hueco, ancho, inicio: X_INICIO + (ANCHO_UTIL - usado) / 2, paso: ancho + hueco };
}

function alturaBarra(indice, cantidad) {
    if (cantidad <= 1) return 156;
    return ALTO_MIN + ((ALTO_MAX - ALTO_MIN) * indice) / (cantidad - 1);
}

function barra(rango, indice, cantidad, actual, m) {
    const alto = alturaBarra(indice, cantidad);
    const x = m.inicio + indice * m.paso;
    const y = BASE_Y - alto;
    const fill = estiloRango(rango.titulo).acento;
    const numero = String(rango.nivel);
    const tamano = Math.max(9, Math.min(28, Math.floor((m.ancho - 6) / (Math.max(1, numero.length) * 0.62))));
    return (
        rect({ x, y, ancho: m.ancho, alto, radio: 8, fill, opacidad: indice > actual ? 0.28 : 1 }) +
        texto({ x: x + m.ancho / 2, y: y + Math.min(34, alto - 8), texto: numero, tamano, color: "#160a26", ancla: "middle" })
    );
}

function etiquetas(rangos, actual, m, dosFilas) {
    const maxAncho = dosFilas ? Math.max(40, 2 * m.paso - 14) : Math.max(24, m.paso - 4);
    const factor = dosFilas ? 0.6 : 0.56;
    const minimo = maxAncho < 70 ? 10 : 13;
    return rangos
        .map((rango, i) => {
            const nombre = limpiarTexto(rango.titulo) || "Sin nombre";
            const ajustado = ajustarTexto(nombre, { maxAncho, max: 19, min: minimo, factor });
            const x = m.inicio + i * m.paso + m.ancho / 2;
            const y = dosFilas && i % 2 === 1 ? 404 : 380;
            return texto({ x, y, texto: ajustado.texto, tamano: ajustado.tamano, color: i > actual ? APAGADO : TEXTO, peso: 400 });
        })
        .join("");
}

function necesitanDosFilas(rangos, m) {
    return rangos.some((r) => [...(limpiarTexto(r.titulo) || "Sin nombre")].length * 19 * 0.56 > m.paso - 4);
}

function avatarEnRango(datos, indice, cantidad, m) {
    const alto = alturaBarra(indice, cantidad);
    const cx = m.inicio + indice * m.paso + m.ancho / 2;
    const cy = Math.max(56, BASE_Y - alto - 34);
    return avatar({
        cx,
        cy,
        radio: 26,
        grosor: 4,
        color: AVATAR,
        anillo: DORADO,
        nombre: datos.nombre || "",
        imagen: datos.avatar || null,
        id: "rangoAvatar",
    });
}

function dibujarRecompensas(datos = {}, opciones = {}) {
    const rangos = rangosDe(datos);
    const m = rangos.length ? medidas(rangos.length) : null;
    const dosFilas = Boolean(m && necesitanDosFilas(rangos, m));
    const alto = dosFilas ? ALTO_DOS_FILAS : ALTO;
    const lienzo = crearLienzoPerfil({ ancho: ANCHO, alto });
    if (opciones.soloFondo) return lienzo.svg();
    const nivel = entero(datos.nivel);
    const actual = indiceActual(rangos, nivel);
    const titulo = datos.propio === false ? "SU CAMINO DE RANGOS" : "TU CAMINO DE RANGOS";
    const piezas = [texto({ x: 36, y: 52, texto: titulo, tamano: 30, color: DORADO, ancla: "start" })];
    if (!rangos.length) {
        piezas.push(texto({ x: 350, y: 210, texto: "Sin rangos configurados", tamano: 24, color: APAGADO, peso: 400 }));
    } else {
        piezas.push(rangos.map((r, i) => barra(r, i, rangos.length, actual, m)).join(""));
        piezas.push(etiquetas(rangos, actual, m, dosFilas));
        piezas.push(avatarEnRango(datos, actual >= 0 ? actual : 0, rangos.length, m));
    }
    lienzo.agregar(...piezas);
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, ALTO_DOS_FILAS, rangosDe, medidas, alturaBarra, dibujarRecompensas };
