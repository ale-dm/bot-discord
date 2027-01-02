// Cabeceras dibujadas del panel admin (#1345): misma base morada/dorada y textos que la tienda, con el icono y los
// textos de cada sección. Son fijas (sin barrido de luz) y reutilizan la cabecera de tiendaDibujo con sus iconos.
const { ANCHO, ALTO: ALTO_PORTADA, dibujarCabecera: dibujarBase } = require("../../paneles/tiendaDibujo");
const { ICONOS } = require("./iconos");

const ALTO_SECCION = 168;

// Texto dibujado y texto de respaldo visible (cuando no hay imagen) de cada cabecera del panel.
const CABECERAS = {
    portada: {
        icono: "portada",
        titulo: "PANEL DE ADMINISTRACIÓN",
        detalle: "Banco, niveles, configuración y sistema",
        tituloTexto: "## 🛠️ Panel Admin",
    },
    banco: {
        icono: "banco",
        titulo: "BANCO Y ECONOMÍA",
        detalle: "Saldos, historial y movimientos",
        tituloTexto: "## 🏦 Banco y economía",
    },
    niveles: {
        icono: "niveles",
        titulo: "NIVELES Y PASE",
        detalle: "XP, recompensas, ventajas y pase de batalla",
        tituloTexto: "## 📈 Niveles y pase",
    },
    catalogo: {
        icono: "catalogo",
        titulo: "CATÁLOGO Y TIENDA",
        detalle: "Objetos, ofertas, precios y códigos",
        tituloTexto: "## 🛒 Catálogo y tienda",
    },
    apuestas: {
        icono: "apuestas",
        titulo: "APUESTAS",
        detalle: "Liquidación, quinielas, límites y avisos",
        tituloTexto: "## ⚽ Apuestas",
    },
    comunidad: {
        icono: "comunidad",
        titulo: "PLEX, SEERR Y COMUNIDAD",
        detalle: "Plex, Seerr, cumpleaños, bienvenida y sugerencias",
        tituloTexto: "## 🎬 Plex, Seerr y comunidad",
    },
    config: {
        icono: "config",
        titulo: "CONFIGURACIÓN GLOBAL",
        detalle: "Duende, casino, tienda, ACL, impuestos y comunidad",
        tituloTexto: "## ⚙️ Configuración global",
    },
    sistema: {
        icono: "sistema",
        titulo: "SISTEMA Y SONIDOS",
        detalle: "Salud del bot, copias, tareas y sonidos",
        tituloTexto: "## 🩺 Sistema y sonidos",
    },
    moderacion: {
        icono: "moderacion",
        titulo: "MODERACIÓN",
        detalle: "Avisos, strikes y ajustes del staff",
        tituloTexto: "## ⚠️ Moderación",
    },
};

// Nombres alternativos que pueden usar las pantallas de las siguientes fases.
const ALIAS = {
    plex: "comunidad",
    seerr: "comunidad",
    tickets: "comunidad",
    pase: "niveles",
    tienda: "catalogo",
    sonidos: "sistema",
    configuracion: "config",
    admin: "portada",
};

/** La clave canónica de cabecera para una sección o nombre alternativo; `portada` si no se conoce. */
function resolverSeccion(seccion) {
    const clave = String(seccion || "portada").toLowerCase();
    if (CABECERAS[clave]) return clave;
    return ALIAS[clave] || "portada";
}

function cabeceraDeSeccion(seccion) {
    return CABECERAS[resolverSeccion(seccion)] || CABECERAS.portada;
}

function datosCabecera(datos = {}) {
    const clave = resolverSeccion(datos.seccion || datos.icono || "portada");
    const base = CABECERAS[clave] || CABECERAS.portada;
    const icono = datos.icono && ICONOS[datos.icono] ? datos.icono : base.icono;
    return {
        titulo: datos.titulo || base.titulo,
        detalle: datos.detalle ?? base.detalle,
        gremio: datos.gremio || "",
        icono,
        ...(datos.escala ? { escala: datos.escala } : {}),
    };
}

/** SVG de la cabecera del panel; las de sección miden 700×168 y la portada 700×210. */
function dibujarCabecera(datos = {}, opciones = {}) {
    const clave = resolverSeccion(datos.seccion || datos.icono || "portada");
    const alto = opciones.alto || (clave === "portada" ? ALTO_PORTADA : ALTO_SECCION);
    // En el panel los subtítulos son más largos que en la tienda: se reduce un poco el tamaño antes que recortarlos
    // con «…» (los muy largos de verdad se siguen recortando).
    const textos = { titulo: { min: 16 }, detalle: { min: 10 }, ...(opciones.textos || {}) };
    return dibujarBase(datosCabecera(datos), { ...opciones, alto, iconos: ICONOS, textos });
}

module.exports = {
    ANCHO,
    ALTO_PORTADA,
    ALTO_SECCION,
    CABECERAS,
    ICONOS,
    resolverSeccion,
    cabeceraDeSeccion,
    datosCabecera,
    dibujarCabecera,
};
