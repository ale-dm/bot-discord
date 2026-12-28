// Estilos de las tarjetas por rango (#692): color de fondo, color de acento y patrón propios de cada rango
// de la serie aprobada (docs/planificacion/diseno/perfil/tarjetas-por-rango.html). Sin rango o con un nombre
// que no sea de la serie se usa el estilo de serie (gris, sin patrón).
const { limpiarTexto } = require("./texto");

const PATRON_BRONCE = { ancho: 36, alto: 36, contenido: `<path d="M-9 9L9 -9M0 36L36 0M27 45L45 27" stroke="#ffffff" stroke-width="9"/>` };
const PATRON_HIERRO = {
    ancho: 70,
    alto: 70,
    contenido:
        `<path d="M0 0H70V70H0Z" fill="none" stroke="#000" stroke-width="5"/>` +
        `<circle cx="12" cy="12" r="6" fill="#ffffff"/><circle cx="58" cy="12" r="6" fill="#ffffff"/>` +
        `<circle cx="12" cy="58" r="6" fill="#ffffff"/><circle cx="58" cy="58" r="6" fill="#ffffff"/>`,
};
const PATRON_PLATA = { ancho: 120, alto: 14, contenido: `<path d="M0 3H80M40 10H120" stroke="#ffffff" stroke-width="2"/>` };
const PATRON_ORO = { tipo: "rayos" };
const PATRON_PLATINO = {
    ancho: 56,
    alto: 97,
    contenido: `<path d="M28 0L56 16V48L28 64L0 48V16ZM28 64V97M0 48M56 48" fill="none" stroke="#ffffff" stroke-width="3"/>`,
};
const PATRON_DIAMANTE = {
    ancho: 60,
    alto: 90,
    contenido: `<path d="M30 0L60 45L30 90L0 45ZM0 45H60M30 0L18 45L30 90L42 45Z" fill="none" stroke="#ffffff" stroke-width="2.5"/>`,
};
const PATRON_MASTER = {
    ancho: 80,
    alto: 40,
    contenido:
        `<circle cx="40" cy="40" r="38" fill="none" stroke="#ffffff" stroke-width="3"/>` +
        `<circle cx="40" cy="40" r="24" fill="none" stroke="#ffffff" stroke-width="3"/>` +
        `<circle cx="0" cy="40" r="24" fill="none" stroke="#ffffff" stroke-width="3"/>` +
        `<circle cx="80" cy="40" r="24" fill="none" stroke="#ffffff" stroke-width="3"/>`,
};
const PATRON_GRANDMASTER = {
    ancho: 90,
    alto: 60,
    contenido: `<path d="M15 44L12 16L30 29L45 8L60 29L78 16L75 44Z" fill="#ffffff"/>`,
};
const PATRON_PERRO = {
    ancho: 100,
    alto: 90,
    contenido:
        `<g fill="#ffffff"><ellipse cx="40" cy="48" rx="16" ry="13"/><circle cx="18" cy="30" r="7"/>` +
        `<circle cx="32" cy="18" r="7"/><circle cx="50" cy="18" r="7"/><circle cx="64" cy="30" r="7"/></g>`,
};
const PATRON_MAMUT = {
    ancho: 130,
    alto: 70,
    contenido:
        `<path d="M10 10C10 55 55 70 70 40C55 52 28 45 26 10ZM120 10C120 55 75 70 60 40" ` +
        `fill="none" stroke="#ffffff" stroke-width="7" stroke-linecap="round"/>`,
};

const ESTILO_SERIE = {
    clave: "sin-rango",
    nombre: "SIN RANGO",
    fondo: ["#4a4d55", "#1e1f24"],
    acento: "#b9bcc4",
    patron: null,
};

const RANGOS = {
    BRONCE: { clave: "bronce", nombre: "BRONCE", fondo: ["#a5632f", "#3a1d0c"], acento: "#f0a868", patron: PATRON_BRONCE },
    HIERRO: { clave: "hierro", nombre: "HIERRO", fondo: ["#5d666d", "#1d2226"], acento: "#c3ced6", patron: PATRON_HIERRO },
    PLATA: { clave: "plata", nombre: "PLATA", fondo: ["#9aa7b5", "#323b48"], acento: "#eef4fb", patron: PATRON_PLATA },
    ORO: { clave: "oro", nombre: "ORO", fondo: ["#c8951f", "#4a3004"], acento: "#ffe28a", patron: PATRON_ORO },
    PLATINO: { clave: "platino", nombre: "PLATINO", fondo: ["#3f9d9a", "#0b2f37"], acento: "#aef5ee", patron: PATRON_PLATINO },
    DIAMANTE: { clave: "diamante", nombre: "DIAMANTE", fondo: ["#2f7fd6", "#0a1e4d"], acento: "#a9dcff", patron: PATRON_DIAMANTE },
    MASTER: { clave: "master", nombre: "MASTER", fondo: ["#7a3fc4", "#1f0a3f"], acento: "#d9b3ff", patron: PATRON_MASTER },
    GRANDMASTER: {
        clave: "grandmaster",
        nombre: "GRANDMASTER",
        fondo: ["#b3243b", "#26030d"],
        acento: "#ffd36e",
        patron: PATRON_GRANDMASTER,
    },
    PERRO: { clave: "perro", nombre: "PERRO", fondo: ["#c9783a", "#4a2412"], acento: "#ffe0bd", patron: PATRON_PERRO },
    MAMUT: { clave: "mamut", nombre: "MAMUT", fondo: ["#6b5141", "#160e0a"], acento: "#f3e6cf", patron: PATRON_MAMUT },
};

const CLAVES = Object.keys(RANGOS);

function normalizarTitulo(titulo) {
    return limpiarTexto(titulo)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toUpperCase();
}

/** Estilo del rango por su título (como lo guarda `xp_level_titles`); desconocido o vacío, el de serie. */
function estiloRango(titulo) {
    return RANGOS[normalizarTitulo(titulo)] || ESTILO_SERIE;
}

/** Estilo por su clave guardada (`bronce`, `oro`…); desconocida o vacía, `null`. */
function estiloDeClave(clave) {
    if (!clave) return null;
    if (clave === ESTILO_SERIE.clave) return ESTILO_SERIE;
    return RANGOS[String(clave).toUpperCase()] || null;
}

/** `<pattern>` del rango; `null` si no tiene (serie) o si es el de rayos del oro, que se dibuja aparte. */
function defsPatron(estilo, id = "patron") {
    const patron = estilo.patron;
    if (!patron || patron.tipo === "rayos") return "";
    return (
        `<pattern id="${id}" width="${patron.ancho}" height="${patron.alto}" patternUnits="userSpaceOnUse">` +
        `${patron.contenido}</pattern>`
    );
}

function rayosOro(cx, cy) {
    const radio = 900;
    const piezas = [];
    for (let i = 0; i < 24; i++) {
        const a1 = ((i * 15 - 90) * Math.PI) / 180;
        const a2 = ((i * 15 + 7.5 - 90) * Math.PI) / 180;
        const x1 = (cx + radio * Math.cos(a1)).toFixed(2);
        const y1 = (cy + radio * Math.sin(a1)).toFixed(2);
        const x2 = (cx + radio * Math.cos(a2)).toFixed(2);
        const y2 = (cy + radio * Math.sin(a2)).toFixed(2);
        // Sin `<g opacity>`: resvg recorta mal los triángulos enormes dentro de un grupo con opacidad y solo
        // pintaba las puntas de arriba. Cada rayo lleva su propio `fill-opacity` (no se solapan).
        piezas.push(`<path d="M${cx} ${cy}L${x1} ${y1}L${x2} ${y2}Z" fill="#fff" fill-opacity=".13"/>`);
    }
    return piezas.join("");
}

/** Capa de patrón (al 13 %) que va encima del degradado y recortada por la tarjeta. */
function capaPatron(estilo, id = "patron", { ancho = 700, alto = 210, cx = 92, cy = 105 } = {}) {
    if (!estilo.patron) return "";
    if (estilo.patron.tipo === "rayos") return rayosOro(cx, cy);
    return `<g opacity=".13"><rect width="${ancho}" height="${alto}" fill="url(#${id})"/></g>`;
}

module.exports = {
    ESTILO_SERIE,
    RANGOS,
    CLAVES,
    estiloRango,
    estiloDeClave,
    defsPatron,
    capaPatron,
};
