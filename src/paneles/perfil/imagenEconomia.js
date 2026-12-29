// Gráfico del reparto del patrimonio en 💰 Economía (#1075): única imagen de la pestaña, con el apodo del servidor
// dentro. Lo dibuja `perfilDibujo/economia.js`; el nombre se resuelve al preparar como en la cabecera pequeña.
const dibujo = require("../perfilDibujo");
const { nombreDePerfil } = require("./basicos");
const { obtenerMiembro } = require("./imagenBase");

const LIMITE_ANIMACION_MS = 2000;

function entero(valor) {
    const n = Number(valor);
    return Number.isFinite(n) ? Math.floor(n) : 0;
}

async function miembroDe(interaction, targetId) {
    const member = await obtenerMiembro(interaction?.guild, targetId);
    if (member) return member;
    return String(targetId) === String(interaction?.user?.id) && interaction?.member ? interaction.member : null;
}

/** Datos del gráfico: banco, efectivo, negocios y cripto (el total es su suma) y si es el perfil propio. */
function datosEconomia({ nombre, efectivo = 0, banco = 0, negocios = 0, cripto = 0, propio = true } = {}) {
    const valores = {
        efectivo: entero(efectivo),
        banco: entero(banco),
        negocios: entero(negocios),
        cripto: entero(cripto),
    };
    const total = valores.efectivo + valores.banco + valores.negocios + valores.cripto;
    return { tipo: "economia", nombre: String(nombre || "Sin nombre"), ...valores, total, propio: Boolean(propio) };
}

/**
 * Meta de imagen para `pantallaV2.pantalla` con el gráfico del patrimonio. `datos` lleva los importes y el nombre
 * de respaldo; `targetId` permite poner el apodo del servidor al preparar la imagen.
 */
function metaEconomia({ datos, targetId = null, nombre = "Sin nombre", propio = true, sinImagen }) {
    const base = datosEconomia({ nombre, ...datos, propio });
    return {
        tipo: "imagen",
        etiqueta: "patrimonio",
        prefijo: "perfil-economia",
        prefijoAnimada: "perfil-economia-animada",
        datos: base,
        targetId,
        nombre,
        propio: Boolean(propio),
        async preparar(interaction) {
            const member = targetId ? await miembroDe(interaction, targetId) : null;
            const nombreVisible = member ? nombreDePerfil(member, targetId) : nombre;
            const resueltos = datosEconomia({ nombre: nombreVisible, ...datos, propio });
            return { datos: resueltos, dibujo: resueltos, cachear: true };
        },
        png: (dibujoDatos) => dibujo.renderizarEconomia(dibujoDatos),
        gif: (dibujoDatos) => dibujo.generarGifEconomia(dibujoDatos, { bucle: false, ancho: 700 }),
        limiteAnimacionMs: LIMITE_ANIMACION_MS,
        sinImagen,
    };
}

module.exports = { LIMITE_ANIMACION_MS, datosEconomia, metaEconomia };
