// Gráfico del reparto del patrimonio en 💰 Economía (#1075): única imagen de la pestaña, con el apodo del servidor
// dentro. Lo dibuja `perfilDibujo/economia.js`; el nombre se resuelve al preparar como en la cabecera pequeña.
const dibujo = require("../perfilDibujo");
const { nombreDePerfil } = require("./basicos");
const { obtenerMiembro } = require("./imagenBase");

function entero(valor) {
    const n = Number(valor);
    return Number.isFinite(n) ? Math.floor(n) : 0;
}

/** Datos del gráfico: banco, efectivo, negocios y cripto (el total es su suma). */
async function miembroDe(interaction, targetId) {
    const member = await obtenerMiembro(interaction?.guild, targetId);
    if (member) return member;
    return String(targetId) === String(interaction?.user?.id) && interaction?.member ? interaction.member : null;
}

function datosEconomia({ nombre, efectivo = 0, banco = 0, negocios = 0, cripto = 0 } = {}) {
    const valores = {
        efectivo: entero(efectivo),
        banco: entero(banco),
        negocios: entero(negocios),
        cripto: entero(cripto),
    };
    const total = valores.efectivo + valores.banco + valores.negocios + valores.cripto;
    return { tipo: "economia", nombre: String(nombre || "Sin nombre"), ...valores, total };
}

/**
 * Meta de imagen para `pantallaV2.pantalla` con el gráfico del patrimonio. `datos` lleva los importes y el nombre
 * de respaldo; `targetId` permite poner el apodo del servidor al preparar la imagen.
 */
function metaEconomia({ datos, targetId = null, nombre = "Sin nombre", sinImagen }) {
    const base = datosEconomia({ nombre, ...datos });
    return {
        tipo: "imagen",
        etiqueta: "patrimonio",
        prefijo: "perfil-economia",
        datos: base,
        targetId,
        nombre,
        async preparar(interaction) {
            const member = targetId ? await miembroDe(interaction, targetId) : null;
            const nombreVisible = member ? nombreDePerfil(member, targetId) : nombre;
            const resueltos = datosEconomia({ nombre: nombreVisible, ...datos });
            return { datos: resueltos, dibujo: resueltos, cachear: true };
        },
        png: (dibujoDatos) => dibujo.renderizarEconomia(dibujoDatos),
        sinImagen,
    };
}

module.exports = { datosEconomia, metaEconomia };
