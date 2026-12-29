// Nombres de meses, fechas cortas y el mes anterior, en español y en hora de Madrid (#1168, #1169).
const { momentoMadrid, aFecha } = require("./zonaMadrid");

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/** «14 de octubre» de un día AAAA-MM-DD (solo para contar días; se lee en UTC como `aFecha`). */
function fechaCorta(dia) {
    const d = aFecha(dia);
    return `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
}

/** «del 14 de octubre al 20 de octubre» de una semana { lunes, domingo }. */
const rangoSemana = ({ lunes, domingo }) => `del ${fechaCorta(lunes)} al ${fechaCorta(domingo)}`;

/** «14 de octubre de 2026» de un día AAAA-MM-DD. */
function fechaConAnio(dia) {
    const [y, m, d] = String(dia).split("-").map(Number);
    return `${d} de ${MESES[m - 1]} de ${y}`;
}

/** ¿Es un día AAAA-MM-DD que existe de verdad (incluidos los 29 de febrero bisiestos)? */
function diaValido(dia) {
    const t = /^\d{4}-\d{2}-\d{2}$/.test(dia) ? Date.parse(`${dia}T00:00:00Z`) : NaN;
    return !isNaN(t) && new Date(t).toISOString().slice(0, 10) === dia;
}

/** El mes anterior al de `ahora` (hora de Madrid): { mes: "2026-09", inicio, fin, etiqueta }. */
function mesAnterior(ahora = Date.now()) {
    const { anio, mes } = momentoMadrid(ahora);
    const py = mes === 1 ? anio - 1 : anio;
    const pm = mes === 1 ? 12 : mes - 1;
    const clave = `${py}-${String(pm).padStart(2, "0")}`;
    const ultimo = new Date(Date.UTC(py, pm, 0)).getUTCDate();
    return {
        mes: clave,
        inicio: `${clave}-01`,
        fin: `${clave}-${String(ultimo).padStart(2, "0")}`,
        etiqueta: `${MESES[pm - 1]} de ${py}`,
    };
}

module.exports = { MESES, fechaCorta, rangoSemana, fechaConAnio, diaValido, mesAnterior };
