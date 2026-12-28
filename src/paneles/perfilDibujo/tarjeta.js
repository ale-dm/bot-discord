// Tarjeta grande de 👤 Perfil (#684/#1070), como docs/planificacion/diseno/perfil/perfil-economia-logros.html
// y animaciones.html. Solo pinta lo que se le pasa: no conoce BD, Discord, dinero ni ajustes de privacidad.
const { formatoNumero, rect, texto } = require("../../systems/casino/dibujo");
const { APAGADO, DORADO, TEXTO, avatar, crearLienzoPerfil, progresoEntre } = require("./comun");
const { ajustarTexto, limpiarTexto, recortarTexto } = require("./texto");

const ANCHO = 700;
const ALTO = 415;
const BARRA = { x: 172, y: 122, ancho: 400, alto: 18 };
const GRAFICA = { x: 36, yBase: 390, paso: 21, ancho: 15, altoMax: 78 };
const MAX_BARRAS = 30;

function normalizarBarras(valores) {
    const lista = (Array.isArray(valores) ? valores : []).slice(-MAX_BARRAS).map((v) => Math.max(0, Number(v) || 0));
    while (lista.length < MAX_BARRAS) lista.unshift(0);
    return lista;
}

function encabezado(datos) {
    const nombre = ajustarTexto(datos.nombre, { maxAncho: 400, max: 34, min: 22, porDefecto: "Sin nombre" });
    const nivel = Math.max(0, Math.floor(Number(datos.nivel) || 0));
    return (
        avatar({
            cx: 92,
            cy: 92,
            radio: 57,
            grosor: 5,
            anillo: DORADO,
            nombre: datos.nombre,
            imagen: datos.avatar,
        }) +
        texto({ x: 172, y: 68, texto: nombre.texto, tamano: nombre.tamano, color: TEXTO, ancla: "start" }) +
        texto({ x: 664, y: 70, texto: "NIVEL", tamano: 23, color: APAGADO, ancla: "end" }) +
        texto({ x: 664, y: 120, texto: String(nivel), tamano: 54, color: DORADO, ancla: "end" })
    );
}

function subtitulo(datos) {
    const textoLimpio = limpiarTexto(datos.rango ?? datos.subtitulo) || "Sin rango";
    const ajustado = ajustarTexto(textoLimpio, { maxAncho: 400, max: 22, min: 22 });
    return texto({ x: 172, y: 104, texto: ajustado.texto, tamano: 22, color: DORADO, peso: 400, ancla: "start" });
}

function barraXp(datos, u) {
    const xp = Math.max(0, Number(datos.xp) || 0);
    const necesidad = Math.max(0, Number(datos.xpNecesidad) || 0);
    const ratio = necesidad > 0 ? Math.max(0, Math.min(1, xp / necesidad)) : 0;
    const avance = progresoEntre(u, 0.04, 0.28) * ratio;
    const lineaXp = necesidad > 0 ? `${formatoNumero(xp)} / ${formatoNumero(necesidad)} XP` : `${formatoNumero(xp)} XP`;
    const puesto = Number(datos.puesto) > 0 ? `puesto #${Math.floor(Number(datos.puesto))}` : "sin puesto";
    return (
        rect({ x: BARRA.x, y: BARRA.y, ancho: BARRA.ancho, alto: BARRA.alto, radio: 9, fill: "#00000066" }) +
        (avance > 0 ? rect({ x: BARRA.x, y: BARRA.y, ancho: BARRA.ancho * avance, alto: BARRA.alto, radio: 9, fill: DORADO }) : "") +
        texto({ x: 172, y: 166, texto: lineaXp, tamano: 23, color: APAGADO, peso: 400, ancla: "start" }) +
        texto({ x: 572, y: 166, texto: puesto, tamano: 23, color: APAGADO, peso: 400, ancla: "end" })
    );
}

function pastillas(vitrina) {
    const nombres = (Array.isArray(vitrina) ? vitrina : [])
        .map((v) => limpiarTexto(v))
        .filter(Boolean)
        .slice(0, 3);
    if (!nombres.length) {
        return texto({ x: 36, y: 248, texto: "Sin logros en la vitrina", tamano: 22, color: APAGADO, peso: 400, ancla: "start" });
    }
    let x = 36;
    let salida = "";
    for (const nombre of nombres) {
        const ancho = Math.max(120, Math.min(200, Math.round([...nombre].length * 23 * 0.56 + 44)));
        const visible = recortarTexto(nombre, ancho - 28, 23);
        salida +=
            `<rect x="${x}" y="222" width="${ancho}" height="38" rx="19" fill="#ffffff14" ` +
            `stroke="${DORADO}" stroke-opacity=".5"/>` +
            texto({ x: x + ancho / 2, y: 248, texto: visible, tamano: 23, color: TEXTO, peso: 400 });
        x += ancho + 12;
    }
    return salida;
}

function barrasGrafica(valores, u, media) {
    const barras = normalizarBarras(valores);
    const maximo = Math.max(...barras, 1);
    const sinXp = !barras.some((valor) => valor > 0);
    const piezas = sinXp
        ? []
        : barras.map((valor, i) => {
              const final = valor > 0 ? Math.max(4, (GRAFICA.altoMax * valor) / maximo) : 0;
              const inicio = 0.06 + i * 0.006;
              const factor = progresoEntre(u, inicio, inicio + 0.1);
              const alto = final * factor;
              if (alto <= 0) return "";
              const opacidad = i === barras.length - 1 ? 1 : 0.65;
              return rect({
                  x: GRAFICA.x + i * GRAFICA.paso,
                  y: GRAFICA.yBase - alto,
                  ancho: GRAFICA.ancho,
                  alto,
                  radio: 4,
                  fill: DORADO,
                  opacidad,
              });
          });
    const mensaje = sinXp
        ? texto({ x: 350, y: 362, texto: "Sin XP estos 30 días", tamano: 24, color: APAGADO, peso: 400, ancla: "middle" })
        : "";
    return (
        texto({ x: 36, y: 298, texto: "XP · ÚLTIMOS 30 DÍAS", tamano: 22, color: APAGADO, ancla: "start" }) +
        texto({
            x: 664,
            y: 298,
            texto: `media ${formatoNumero(media)} al día`,
            tamano: 22,
            color: APAGADO,
            peso: 400,
            ancla: "end",
        }) +
        mensaje +
        piezas.join("")
    );
}

/** SVG de la tarjeta grande; `opciones.tiempoMs` (0..5000) anima barra y barras como en la maqueta. */
function dibujarTarjeta(datos = {}, opciones = {}) {
    const lienzo = crearLienzoPerfil({ ancho: ANCHO, alto: ALTO });
    if (opciones.soloFondo) return lienzo.svg();
    const u = opciones.tiempoMs === undefined ? 1 : Math.max(0, Math.min(1, opciones.tiempoMs / 5000));
    const barras = normalizarBarras(datos.xpDias);
    const media = Number.isFinite(Number(datos.media)) ? Number(datos.media) : Math.round(barras.reduce((a, b) => a + b, 0) / MAX_BARRAS);
    lienzo.agregar(
        encabezado(datos),
        subtitulo(datos),
        barraXp(datos, u),
        texto({ x: 36, y: 210, texto: "VITRINA", tamano: 22, color: APAGADO, ancla: "start" }),
        pastillas(datos.vitrina),
        barrasGrafica(datos.xpDias, u, media),
    );
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, BARRA, GRAFICA, dibujarTarjeta };
