// 📊 Récords personales dibujados (#995): mejor día de XP, mejor día en voz y mejor racha, con su fecha (si se
// sabe) y el aviso de desde cuándo cuentan si el historial empezó a medias. Usa el apodo del servidor y separa
// propio/ajeno en los datos (caché y adjunto).
const { formatoNumero } = require("../../systems/casino/dibujo");
const dibujo = require("../perfilDibujo");
const { esperado, nombreResuelto } = require("./imagenPersonas");

function entero(valor) {
    const n = Number(valor);
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

function normalizarFila(fila, claveValor) {
    const valor = entero(fila?.valor ?? fila?.[claveValor]);
    return {
        valor,
        dia: valor > 0 && fila?.dia ? String(fila.dia) : null,
        desde: valor > 0 && fila?.desde ? String(fila.desde) : null,
    };
}

/** Datos que dibuja `perfilDibujo/records.js`: valores, fechas y si el perfil es propio. */
function datosRecords({ nombre = "Sin nombre", propio = true, registros = {} } = {}) {
    const xp = normalizarFila(registros.xp, "valor");
    const vozBase = normalizarFila(registros.voz, "segundos");
    const rachaBase = normalizarFila(registros.racha, "dias");
    return {
        tipo: "records",
        nombre: String(nombre || "Sin nombre"),
        propio: Boolean(propio),
        xp,
        voz: { segundos: vozBase.valor, dia: vozBase.dia, desde: vozBase.desde },
        racha: { dias: rachaBase.valor, dia: rachaBase.dia, desde: rachaBase.desde },
    };
}

function fechaCorta(dia) {
    return dia ? dibujo.etiquetaFechaRecords(dia) : "";
}

function formatearXp(datos) {
    const xp = datos?.xp || {};
    if (!(xp.valor > 0)) return "Sin datos todavía";
    const fecha = fechaCorta(xp.dia);
    return `${formatoNumero(xp.valor)} XP${fecha ? ` · ${fecha}` : ""}`;
}

function formatearVoz(datos) {
    const voz = datos?.voz || {};
    if (!(voz.segundos > 0)) return "Sin datos todavía";
    const horas = (voz.segundos / 3600).toLocaleString("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    const fecha = fechaCorta(voz.dia);
    return `${horas} horas${fecha ? ` · ${fecha}` : ""}`;
}

function formatearRacha(datos) {
    const racha = datos?.racha || {};
    if (!(racha.dias > 0)) return "Sin datos todavía";
    const texto = `${formatoNumero(racha.dias)} ${racha.dias === 1 ? "día" : "días"}`;
    const fecha = fechaCorta(racha.dia);
    return `${texto}${fecha ? ` · ${fecha}` : ""}`;
}

/** Aviso de historial parcial: «Tus/Sus récords cuentan desde el …», o el detalle por fuente. */
function textoDesde(datos) {
    const xp = datos?.xp || {};
    const voz = datos?.voz || {};
    const desdeXp = xp.desde ? fechaCorta(xp.desde) : "";
    const desdeVoz = voz.desde ? fechaCorta(voz.desde) : "";
    if (!desdeXp && !desdeVoz) return null;
    const quien = datos?.propio === false ? "Sus" : "Tus";
    if (desdeXp && desdeVoz && xp.desde === voz.desde) return `${quien} récords cuentan desde el ${desdeXp}`;
    const notas = [];
    if (desdeXp) notas.push(`XP desde el ${desdeXp}`);
    if (desdeVoz) notas.push(`voz desde el ${desdeVoz}`);
    return `${quien} récords: ${notas.join(" · ")}`;
}

function descripcionRecords(datos) {
    const quien = datos.propio ? "Tus" : "Sus";
    const partes = [
        `mejor día de XP: ${formatearXp(datos)}`,
        `mejor día en voz: ${formatearVoz(datos)}`,
        `mejor racha: ${formatearRacha(datos)}`,
    ];
    const desde = textoDesde(datos);
    return `${quien} récords: ${partes.join("; ")}.${desde ? ` ${desde}.` : ""}`;
}

/** Meta de imagen para `pantallaV2.pantalla` con los récords de `targetId`. */
function metaRecords({ guild = null, targetId, nombre = null, registros = {}, propio = true, sinImagen }) {
    const persona = esperado(guild, targetId, nombre ?? targetId);
    const base = datosRecords({ nombre: persona.nombre, propio, registros });
    return {
        tipo: "imagen",
        etiqueta: "récords",
        prefijo: "perfil-records",
        datos: base,
        descripcion: (d) => descripcionRecords(d),
        async preparar(interaction) {
            const visible = await nombreResuelto(interaction, targetId, base.nombre);
            const listos = datosRecords({ nombre: visible, propio, registros });
            return { datos: listos, dibujo: listos, cachear: true };
        },
        png: (d) => dibujo.renderizarRecords(d),
        sinImagen,
    };
}

module.exports = {
    datosRecords,
    formatearXp,
    formatearVoz,
    formatearRacha,
    textoDesde,
    descripcionRecords,
    metaRecords,
};
