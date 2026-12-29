// Tarjeta grande de 👤 Perfil (#684/#692), como docs/planificacion/diseno/perfil/perfil-economia-logros.html y
// tarjetas-por-rango.html. El fondo, marco, avatar, rango, barra, «NIVEL», vitrina y gráfica usan el estilo del
// rango (o el elegido); nombre y número de nivel van en blanco. No conoce BD, Discord, dinero ni privacidad.
const { formatoNumero, rect, texto } = require("../../systems/casino/dibujo");
const { avatar, crearLienzoPerfil, progresoEntre } = require("./comun");
const { capaPatron, defsPatron, estiloDeClave, estiloRango } = require("./rangos");
const { ajustarTexto, limpiarTexto, recortarTexto } = require("./texto");

const ANCHO = 700;
const ALTO = 415;
const BARRA = { x: 172, y: 122, ancho: 400, alto: 18 };
const GRAFICA = { x: 36, yBase: 390, paso: 21, ancho: 15, altoMax: 78 };
const MAX_BARRAS = 30;
const BARRIDO_MS = 1500;
const BLANCO = "#ffffff";
const SECUNDARIO = "#f4ecd8";
const TRAZO = "#00000066";
const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);

function luminancia(hex) {
    const n = parseInt(String(hex || "").replace("#", ""), 16);
    if (!Number.isFinite(n)) return 0;
    const canales = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
        const c = v / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * canales[0] + 0.7152 * canales[1] + 0.0722 * canales[2];
}

// En los fondos claros (Plata, Oro, Platino…) el texto lleva un contorno oscuro suave para leerse también encima
// de la parte más luminosa del degradado.
const necesitaTrazo = (estilo) => luminancia(estilo.fondo[0]) > 0.18;

function textoTarjeta(estilo, props) {
    const extra = necesitaTrazo(estilo) ? { trazo: TRAZO, grosorTrazo: props.tamano >= 40 ? 4 : 3 } : {};
    return texto({ peso: 400, ...props, ...extra });
}

function defsTarjeta(estilo) {
    const gradiente =
        `<linearGradient id="rangoFondo" x1="0" y1="0" x2="1" y2="1">` +
        `<stop offset="0" stop-color="${estilo.fondo[0]}"/><stop offset="1" stop-color="${estilo.fondo[1]}"/>` +
        `</linearGradient>`;
    const patron = defsPatron(estilo, "tarjetaPatron");
    const recorte = `<clipPath id="tarjetaClip"><rect width="${ANCHO}" height="${ALTO}" rx="18"/></clipPath>`;
    return gradiente + patron + recorte;
}

function estiloDeDatos(datos) {
    const porClave = estiloDeClave(datos.estilo);
    if (porClave) return porClave;
    return estiloRango(limpiarTexto(datos.rango ?? datos.subtitulo).toUpperCase());
}

/** El color de acento del rango como [r, g, b], para fijar la paleta del GIF. */
function acentoDeDatos(datos) {
    const hex = String(estiloDeDatos(datos).acento || "").replace("#", "");
    const n = parseInt(hex, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Franja de luz diagonal que cruza la tarjeta una sola vez (0..1500 ms); después, la tarjeta quieta. */
function barridoLuz(estilo, tiempoMs) {
    if (!(tiempoMs >= 0) || tiempoMs >= BARRIDO_MS) return { defs: "", svg: "" };
    const defs =
        `<linearGradient id="brilloBarrido" x1="0" y1="0" x2="1" y2="0">` +
        `<stop offset="0" stop-color="#ffffff" stop-opacity="0"/>` +
        `<stop offset="0.32" stop-color="#ffffff" stop-opacity="0.08"/>` +
        `<stop offset="0.5" stop-color="#ffffff" stop-opacity="0.46"/>` +
        `<stop offset="0.68" stop-color="#ffffff" stop-opacity="0.08"/>` +
        `<stop offset="1" stop-color="#ffffff" stop-opacity="0"/>` +
        `</linearGradient>`;
    const p = easeInOut(Math.max(0, Math.min(1, tiempoMs / BARRIDO_MS)));
    const x = -300 + p * (ANCHO + 640);
    const svg =
        `<g clip-path="url(#tarjetaClip)"><g transform="rotate(-18 350 207)">` +
        `<rect x="${(x + 110).toFixed(1)}" y="-160" width="70" height="760" fill="${estilo.acento}" opacity="0.16"/>` +
        `<rect x="${x.toFixed(1)}" y="-160" width="240" height="760" fill="url(#brilloBarrido)"/>` +
        `</g></g>`;
    return { defs, svg };
}

function normalizarBarras(valores) {
    const lista = (Array.isArray(valores) ? valores : []).slice(-MAX_BARRAS).map((v) => Math.max(0, Number(v) || 0));
    while (lista.length < MAX_BARRAS) lista.unshift(0);
    return lista;
}

function encabezado(datos, estilo) {
    const nombre = ajustarTexto(datos.nombre, { maxAncho: 400, max: 34, min: 22, porDefecto: "Sin nombre" });
    const nivel = Math.max(0, Math.floor(Number(datos.nivel) || 0));
    return (
        avatar({
            cx: 92,
            cy: 92,
            radio: 57,
            grosor: 5,
            anillo: estilo.acento,
            nombre: datos.nombre,
            imagen: datos.avatar,
        }) +
        textoTarjeta(estilo, {
            x: 172,
            y: 68,
            texto: nombre.texto,
            tamano: nombre.tamano,
            color: BLANCO,
            peso: 700,
            ancla: "start",
        }) +
        textoTarjeta(estilo, { x: 664, y: 70, texto: "NIVEL", tamano: 23, color: estilo.acento, peso: 700, ancla: "end" }) +
        textoTarjeta(estilo, {
            x: 664,
            y: 120,
            texto: String(nivel),
            tamano: 54,
            color: BLANCO,
            peso: 700,
            ancla: "end",
        })
    );
}

function subtitulo(datos, estilo) {
    const textoLimpio = limpiarTexto(datos.rango ?? datos.subtitulo) || "Sin rango";
    const ajustado = ajustarTexto(textoLimpio, { maxAncho: 400, max: 22, min: 22 });
    return textoTarjeta(estilo, {
        x: 172,
        y: 104,
        texto: ajustado.texto,
        tamano: 22,
        color: estilo.acento,
        ancla: "start",
    });
}

function barraXp(datos, u, estilo) {
    const xp = Math.max(0, Number(datos.xp) || 0);
    const necesidad = Math.max(0, Number(datos.xpNecesidad) || 0);
    const ratio = necesidad > 0 ? Math.max(0, Math.min(1, xp / necesidad)) : 0;
    const avance = progresoEntre(u, 0.04, 0.28) * ratio;
    const lineaXp = necesidad > 0 ? `${formatoNumero(xp)} / ${formatoNumero(necesidad)} XP` : `${formatoNumero(xp)} XP`;
    const puesto = Number(datos.puesto) > 0 ? `puesto #${Math.floor(Number(datos.puesto))}` : "sin puesto";
    return (
        rect({ x: BARRA.x, y: BARRA.y, ancho: BARRA.ancho, alto: BARRA.alto, radio: 9, fill: "#00000066" }) +
        (avance > 0 ? rect({ x: BARRA.x, y: BARRA.y, ancho: BARRA.ancho * avance, alto: BARRA.alto, radio: 9, fill: estilo.acento }) : "") +
        textoTarjeta(estilo, { x: 172, y: 166, texto: lineaXp, tamano: 23, color: SECUNDARIO, ancla: "start" }) +
        textoTarjeta(estilo, { x: 572, y: 166, texto: puesto, tamano: 23, color: SECUNDARIO, ancla: "end" })
    );
}

function pastillas(vitrina, estilo) {
    const nombres = (Array.isArray(vitrina) ? vitrina : [])
        .map((v) => limpiarTexto(v))
        .filter(Boolean)
        .slice(0, 3);
    if (!nombres.length) {
        return textoTarjeta(estilo, {
            x: 36,
            y: 248,
            texto: "Sin logros en la vitrina",
            tamano: 22,
            color: SECUNDARIO,
            ancla: "start",
        });
    }
    let x = 36;
    let salida = "";
    for (const nombre of nombres) {
        const ancho = Math.max(120, Math.min(200, Math.round([...nombre].length * 23 * 0.56 + 44)));
        const visible = recortarTexto(nombre, ancho - 28, 23);
        salida +=
            `<rect x="${x}" y="222" width="${ancho}" height="38" rx="19" fill="#ffffff14" ` +
            `stroke="${estilo.acento}" stroke-opacity=".5"/>` +
            textoTarjeta(estilo, { x: x + ancho / 2, y: 248, texto: visible, tamano: 23, color: BLANCO });
        x += ancho + 12;
    }
    return salida;
}

function barrasGrafica(valores, u, media, estilo) {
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
                  fill: estilo.acento,
                  opacidad,
              });
          });
    const mensaje = sinXp
        ? textoTarjeta(estilo, { x: 350, y: 362, texto: "Sin XP estos 30 días", tamano: 24, color: SECUNDARIO, ancla: "middle" })
        : "";
    return (
        textoTarjeta(estilo, { x: 36, y: 298, texto: "XP · ÚLTIMOS 30 DÍAS", tamano: 22, color: SECUNDARIO, peso: 700, ancla: "start" }) +
        textoTarjeta(estilo, {
            x: 664,
            y: 298,
            texto: `media ${formatoNumero(media)} al día`,
            tamano: 22,
            color: SECUNDARIO,
            ancla: "end",
        }) +
        mensaje +
        piezas.join("")
    );
}

/**
 * SVG de la tarjeta grande. La tarjeta va siempre completa y quieta; con `opciones.tiempoMs` (0..1500) se le
 * añade encima el barrido de luz diagonal (una sola pasada), y desde 1500 ms es la tarjeta fija.
 */
function dibujarTarjeta(datos = {}, opciones = {}) {
    const estilo = estiloDeDatos(datos);
    const barrido = opciones.soloFondo ? { defs: "", svg: "" } : barridoLuz(estilo, opciones.tiempoMs);
    const lienzo = crearLienzoPerfil({
        ancho: ANCHO,
        alto: ALTO,
        defs: defsTarjeta(estilo) + barrido.defs,
        fondo: "url(#rangoFondo)",
        radio: 18,
        borde: null,
    });
    const patron = capaPatron(estilo, "tarjetaPatron", { ancho: ANCHO, alto: ALTO, cx: 92, cy: 92 });
    lienzo.agregar(
        patron ? `<g clip-path="url(#tarjetaClip)">${patron}</g>` : "",
        rect({ x: 9, y: 9, ancho: ANCHO - 18, alto: ALTO - 18, radio: 13, fill: "none", stroke: estilo.acento, grosor: 4 }),
    );
    if (opciones.soloFondo) return lienzo.svg();
    const barras = normalizarBarras(datos.xpDias);
    const media = Number.isFinite(Number(datos.media)) ? Number(datos.media) : Math.round(barras.reduce((a, b) => a + b, 0) / MAX_BARRAS);
    lienzo.agregar(
        encabezado(datos, estilo),
        subtitulo(datos, estilo),
        barraXp(datos, 1, estilo),
        textoTarjeta(estilo, { x: 36, y: 210, texto: "VITRINA", tamano: 22, color: SECUNDARIO, peso: 700, ancla: "start" }),
        pastillas(datos.vitrina, estilo),
        barrasGrafica(datos.xpDias, 1, media, estilo),
        barrido.svg,
    );
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, BARRA, GRAFICA, BARRIDO_MS, dibujarTarjeta, acentoDeDatos };
