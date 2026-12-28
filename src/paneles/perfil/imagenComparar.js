// Comparación dibujada de ⚖️ Comparar (#1077): las dos personas enfrentadas con su avatar, su apodo del servidor
// y cinco cifras comparadas (nivel, XP del mes, logros, racha y horas en voz). No pinta economía ni Plex.
const { fmtNumero } = require("../../core/formato");
const dibujo = require("../perfilDibujo");
const { esperado, resolver } = require("./imagenPersonas");

function entero(valor) {
    const n = Number(valor);
    return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
}

function normalizarPersona(persona, nombreRespaldo) {
    const p = persona || {};
    return {
        nombre: String(p.nombre ?? nombreRespaldo ?? "Sin nombre"),
        nivel: entero(p.nivel),
        xpMes: entero(p.xpMes),
        logros: entero(p.logros),
        racha: entero(p.racha),
        voz: entero(p.voz),
        avatarUrl: p.avatarUrl || null,
        avatar: Boolean(p.avatar),
    };
}

/** Datos que dibuja `perfilDibujo/comparar.js`; `voz` va en segundos totales, como en el texto. */
function datosComparar({ a = {}, b = {} } = {}) {
    return {
        tipo: "comparar",
        a: normalizarPersona(a, "A"),
        b: normalizarPersona(b, "B"),
    };
}

function horasTexto(segundos) {
    return (entero(segundos) / 3600).toLocaleString("es", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

function descripcionComparar(datos) {
    const { a, b } = datos;
    return (
        `Comparación entre ${a.nombre} y ${b.nombre}: nivel ${a.nivel} y ${b.nivel}; ` +
        `XP del mes ${fmtNumero(a.xpMes)} y ${fmtNumero(b.xpMes)}; logros ${a.logros} y ${b.logros}; ` +
        `racha ${a.racha} y ${b.racha} días; horas en voz ${horasTexto(a.voz)} y ${horasTexto(b.voz)}.`
    );
}

/** Meta de imagen para `pantallaV2.pantalla` con la comparación de `a` y `b` (cifras ya filtradas por privacidad). */
function metaComparar({ guild = null, aId, bId, a = {}, b = {}, sinImagen }) {
    const personaA = esperado(guild, aId, a.nombre ?? aId);
    const personaB = esperado(guild, bId, b.nombre ?? bId);
    const avatarUrlA = personaA.avatarUrl || a.avatarUrl || null;
    const avatarUrlB = personaB.avatarUrl || b.avatarUrl || null;
    const base = datosComparar({
        a: { ...a, nombre: personaA.nombre, avatarUrl: avatarUrlA, avatar: Boolean(avatarUrlA) },
        b: { ...b, nombre: personaB.nombre, avatarUrl: avatarUrlB, avatar: Boolean(avatarUrlB) },
    });
    return {
        tipo: "imagen",
        etiqueta: "comparación",
        prefijo: "perfil-comparar",
        datos: base,
        descripcion: (d) => descripcionComparar(d),
        async preparar(interaction) {
            const [pa, pb] = await Promise.all([
                resolver(interaction, aId, { nombreRespaldo: base.a.nombre }),
                resolver(interaction, bId, { nombreRespaldo: base.b.nombre }),
            ]);
            const datos = datosComparar({
                a: { ...a, nombre: pa.nombre, avatarUrl: pa.avatarUrl, avatar: Boolean(pa.avatar) },
                b: { ...b, nombre: pb.nombre, avatarUrl: pb.avatarUrl, avatar: Boolean(pb.avatar) },
            });
            const dibujoDatos = {
                tipo: "comparar",
                a: { ...datos.a, avatar: pa.avatar },
                b: { ...datos.b, avatar: pb.avatar },
            };
            return { datos, dibujo: dibujoDatos, cachear: !pa.falloAvatar && !pb.falloAvatar };
        },
        png: (d) => dibujo.renderizarComparar(d),
        sinImagen,
    };
}

module.exports = { datosComparar, descripcionComparar, metaComparar };
