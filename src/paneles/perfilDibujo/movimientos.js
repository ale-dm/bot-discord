// Línea del dinero de los últimos 30 días en 📜 Movimientos (#1075), como
// docs/planificacion/diseno/perfil/imagenes-nuevas.html: área dorada, cambio neto arriba a la derecha y las fechas
// del primer y último dato abajo. Con pocos días la fecha izquierda dice desde cuándo hay datos.
const { texto } = require("../../systems/casino/dibujo");
const { fmtNumero } = require("../../core/formato");
const { APAGADO, DORADO, TEXTO, crearLienzoPerfil } = require("./comun");
const { ajustarTexto } = require("./texto");

const ANCHO = 700;
const ALTO = 340;
const GRAFICA = { x0: 40, x1: 660, yTop: 90, yBottom: 265, base: 300 };
const MAX_PUNTOS = 30;
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const GANANCIA = "#7dffa8";
const PERDIDA = "#ff8a8a";

function puntosDe(datos = {}) {
    const crudos = Array.isArray(datos.puntos)
        ? datos.puntos
        : Array.isArray(datos.valores)
          ? datos.valores.map((valor, i) => ({ dia: (datos.dias || [])[i], total: valor }))
          : [];
    return crudos.slice(-MAX_PUNTOS).map((punto) => {
        if (punto && typeof punto === "object") {
            return { dia: String(punto.dia ?? ""), total: Number(punto.total) || 0 };
        }
        return { dia: "", total: Number(punto) || 0 };
    });
}

function diaNumero(dia) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dia || ""));
    if (!m) return null;
    return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86400000;
}

function etiquetaDia(dia) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dia || ""));
    if (!m) return String(dia || "").slice(0, 10);
    return `${Number(m[3])} ${MESES[Number(m[2]) - 1] || ""}`.trim();
}

function tituloDe(datos) {
    return datos.propio === false ? "SU DINERO · 30 DÍAS" : "TU DINERO · 30 DÍAS";
}

function textoNeto(neto) {
    const n = Math.round(Number(neto) || 0);
    return `${n > 0 ? "+" : ""}${fmtNumero(n)}`;
}

function colorNeto(neto) {
    if (neto > 0) return GANANCIA;
    if (neto < 0) return PERDIDA;
    return TEXTO;
}

function coordenadas(puntos) {
    const n = puntos.length;
    const valores = puntos.map((p) => p.total);
    const dias = puntos.map((p) => diaNumero(p.dia));
    const fechasValidas = dias.every((d) => d !== null);
    const primero = dias[0];
    const ultimo = dias[n - 1];
    const min = Math.min(...valores);
    const max = Math.max(...valores);
    const medio = (GRAFICA.yTop + GRAFICA.yBottom) / 2;
    return puntos.map((punto, i) => {
        let x;
        if (n === 1) x = (GRAFICA.x0 + GRAFICA.x1) / 2;
        else if (fechasValidas && ultimo > primero) x = GRAFICA.x0 + ((dias[i] - primero) / (ultimo - primero)) * (GRAFICA.x1 - GRAFICA.x0);
        else x = GRAFICA.x0 + (i / (n - 1)) * (GRAFICA.x1 - GRAFICA.x0);
        const y = max === min ? medio : GRAFICA.yBottom - ((valores[i] - min) / (max - min)) * (GRAFICA.yBottom - GRAFICA.yTop);
        return { x, y };
    });
}

/** SVG de la línea del dinero; `opciones.soloFondo` deja solo el lienzo. */
function dibujarMovimientos(datos = {}, opciones = {}) {
    const lienzo = crearLienzoPerfil({ ancho: ANCHO, alto: ALTO });
    if (opciones.soloFondo) return lienzo.svg();
    const puntos = puntosDe(datos);
    const tituloBase = tituloDe(datos);
    if (!puntos.length) {
        lienzo.agregar(
            texto({ x: 36, y: 52, texto: tituloBase, tamano: 30, color: DORADO, ancla: "start" }),
            texto({ x: 350, y: 190, texto: "Sin historial de dinero todavía", tamano: 24, color: APAGADO, peso: 400 }),
        );
        return lienzo.svg();
    }
    const n = puntos.length;
    const valores = puntos.map((p) => p.total);
    const neto = n > 1 ? valores[n - 1] - valores[0] : 0;
    const coords = coordenadas(puntos);
    const puntosLinea = coords.map((c) => `${c.x.toFixed(2)},${c.y.toFixed(2)}`).join(" ");
    const area =
        n > 1
            ? `<polygon points="${coords[0].x.toFixed(2)},${GRAFICA.base} ${puntosLinea} ${coords[n - 1].x.toFixed(2)},${GRAFICA.base}" ` +
              `fill="${DORADO}" opacity=".18"/>`
            : "";
    const linea =
        n > 1
            ? `<polyline points="${puntosLinea}" fill="none" stroke="${DORADO}" stroke-width="6" stroke-linejoin="round"/>`
            : `<circle cx="${coords[0].x.toFixed(2)}" cy="${coords[0].y.toFixed(2)}" r="6" fill="${DORADO}"/>`;
    const textoDelNeto = textoNeto(neto);
    const tamanoNeto = Math.min(30, Math.max(16, Math.floor(280 / (Math.max(1, textoDelNeto.length) * 0.56))));
    const titulo = ajustarTexto(tituloBase, { maxAncho: 380, max: 30, min: 22 });
    const izquierda = etiquetaDia(puntos[0].dia);
    const derecha = etiquetaDia(puntos[n - 1].dia);
    const fechas =
        (izquierda ? texto({ x: GRAFICA.x0, y: 326, texto: izquierda, tamano: 20, color: APAGADO, peso: 400, ancla: "start" }) : "") +
        (n > 1 && derecha && derecha !== izquierda
            ? texto({ x: GRAFICA.x1, y: 326, texto: derecha, tamano: 20, color: APAGADO, peso: 400, ancla: "end" })
            : "");
    const parcial =
        n < MAX_PUNTOS && izquierda
            ? texto({
                  x: 350,
                  y: 326,
                  texto: `desde el ${izquierda} (${n} de ${MAX_PUNTOS} días)`,
                  tamano: 18,
                  color: APAGADO,
                  peso: 400,
              })
            : "";
    lienzo.agregar(
        texto({ x: 36, y: 52, texto: titulo.texto, tamano: titulo.tamano, color: DORADO, ancla: "start" }),
        texto({ x: 664, y: 52, texto: textoDelNeto, tamano: tamanoNeto, color: colorNeto(neto), ancla: "end" }),
        area,
        linea,
        fechas,
        parcial,
    );
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, GRAFICA, puntosDe, etiquetaDia, textoNeto, dibujarMovimientos };
