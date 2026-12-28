// Podio del top de XP semanal/mensual y de los rankings de /perfil (#1074/#1070), como
// docs/planificacion/diseno/perfil/animaciones.html: tres columnas con las barras creciendo de abajo arriba
// (3.º, después 2.º y por último 1.º). Si recibe `bloques`, pinta varios podios apilados (🎙️ Voz).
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

/** Normaliza el modelo antiguo ({titulo, primero, segundo, tercero}) y el nuevo ({bloques:[{titulo, filas}]}). */
function bloquesDe(datos = {}) {
    if (Array.isArray(datos.bloques) && datos.bloques.length) {
        return datos.bloques.map((b) => ({
            titulo: b.titulo,
            filas: Array.isArray(b.filas) ? b.filas : [b.primero, b.segundo, b.tercero],
        }));
    }
    return [{ titulo: datos.titulo, filas: [datos.primero, datos.segundo, datos.tercero] }];
}

function altoPodio(datos = {}) {
    return ALTO * bloquesDe(datos).length;
}

function persona(fila) {
    const vacia = !fila || typeof fila !== "object";
    const existe =
        !vacia &&
        (fila.nombre !== undefined || fila.userId !== undefined || fila.valor !== undefined || fila.xp !== undefined || fila.avatar);
    if (!existe) return null;
    const nombre = ajustarTexto(fila.nombre, { maxAncho: 140, max: 22, min: 22, porDefecto: "—" });
    const valorTexto =
        fila.valor !== undefined && fila.valor !== null
            ? ajustarTexto(fila.valor, { maxAncho: 200, max: 23, min: 23 }).texto
            : `${formatoNumero(Math.max(0, Number(fila.xp) || 0))} XP`;
    const cambio = fila.cambio && typeof fila.cambio === "object" ? fila.cambio : null;
    return {
        nombre: nombre.texto,
        inicial: limpiarTexto(fila.nombre),
        valor: valorTexto,
        imagen: fila.avatar || fila.imagen || null,
        cambio,
    };
}

/** Flecha de cambio junto al avatar: triángulo para subir/bajar, «=» o «NUEVO» (resvg no pinta los emojis). */
function marcaCambio(col, cambio, factor, offset) {
    if (!cambio || factor < 1) return "";
    const x = col.x + 42;
    const y = col.cy + offset;
    if (cambio.tipo === "sube" || cambio.tipo === "baja") {
        const n = Math.abs(Number(cambio.n) || 0);
        if (!n) return "";
        const color = cambio.tipo === "sube" ? "#2ecc71" : "#e74c3c";
        const triangulo =
            cambio.tipo === "sube"
                ? `${x},${y - 8} ${x - 8},${y + 6} ${x + 8},${y + 6}`
                : `${x},${y + 8} ${x - 8},${y - 6} ${x + 8},${y - 6}`;
        return (
            `<polygon points="${triangulo}" fill="${color}"/>` +
            texto({ x: x + 13, y: y + 6, texto: String(n), tamano: 18, color, ancla: "start" })
        );
    }
    if (cambio.tipo === "igual") {
        return texto({ x, y: y + 8, texto: "=", tamano: 22, color: "#b7a9cc", ancla: "middle" });
    }
    if (cambio.tipo === "nuevo") {
        return texto({ x: x - 2, y: y + 5, texto: "NUEVO", tamano: 14, color: DORADO, ancla: "start" });
    }
    return "";
}

function columna(col, fila, u, offset, bloque) {
    const p = persona(fila);
    if (!p) return "";
    const factor = progresoEntre(u, col.inicio, col.fin);
    const alto = col.alto * factor;
    const baseY = BASE_Y + offset;
    const barra = alto > 0 ? rect({ x: col.barX, y: baseY - alto, ancho: 130, alto, radio: 8, fill: col.color }) : "";
    const numero =
        factor >= 1
            ? texto({ x: col.x, y: col.numeroY + offset, texto: String(col.puesto), tamano: 36, color: "#160a26", ancla: "middle" })
            : "";
    const valorXp = texto({ x: col.x, y: 328 + offset, texto: p.valor, tamano: 23, color: TEXTO, peso: 400 });
    return (
        barra +
        avatar({
            cx: col.x,
            cy: col.cy + offset,
            radio: 32,
            grosor: 4,
            color: AVATAR,
            anillo: col.color,
            nombre: p.inicial,
            imagen: p.imagen,
            id: `podioAvatar${bloque}${col.puesto}`,
        }) +
        texto({ x: col.x, y: col.nombreY + offset, texto: p.nombre, tamano: 22, color: TEXTO, ancla: "middle" }) +
        numero +
        marcaCambio(col, p.cambio, factor, offset) +
        valorXp
    );
}

function bloquePodio({ titulo, filas }, u, offset, indice) {
    const ajustado = ajustarTexto(titulo, { maxAncho: 620, max: 30, min: 22, porDefecto: "XP DEL MES" });
    const separador = indice > 0 ? `<line x1="36" y1="${offset}" x2="664" y2="${offset}" stroke="#ffffff22" stroke-width="2"/>` : "";
    return (
        separador +
        texto({ x: 350, y: 52 + offset, texto: ajustado.texto, tamano: ajustado.tamano, color: DORADO, ancla: "middle" }) +
        COLUMNAS.map((col) => {
            const fila = col.puesto === 1 ? filas[0] : col.puesto === 2 ? filas[1] : filas[2];
            return columna(col, fila, u, offset, indice);
        }).join("")
    );
}

/** SVG del podio (uno o varios apilados); `opciones.tiempoMs` (0..5000) anima las barras como en la maqueta. */
function dibujarPodio(datos = {}, opciones = {}) {
    const bloques = bloquesDe(datos);
    const lienzo = crearLienzoPerfil({ ancho: ANCHO, alto: ALTO * bloques.length });
    if (opciones.soloFondo) return lienzo.svg();
    const u = opciones.tiempoMs === undefined ? 1 : Math.max(0, Math.min(1, opciones.tiempoMs / 5000));
    lienzo.agregar(...bloques.map((bloque, i) => bloquePodio(bloque, u, i * ALTO, i)));
    return lienzo.svg();
}

module.exports = { ANCHO, ALTO, COLUMNAS, bloquesDe, altoPodio, dibujarPodio };
