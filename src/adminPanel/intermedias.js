// 🗂️ Pantallas intermedias de la portada del panel admin (#1346): cada sección que agrupa varias cosas tiene su
// pantalla con cabecera dibujada, una fila por destino con «Abrir ▸» y vuelta a la portada. La de banco vive aparte
// en bancoHome.js para que la fase 3 (#1347) la rehaga sin tocar las demás.
const { pantallaAdmin, indiceSecciones, filaVolver, responderPantallaAdmin } = require("./pantallaAdmin");
const { ID: ID_BANCO_HOME, buildBancoHome } = require("./bancoHome");
const { buildPortada } = require("./portada");

const INTERMEDIAS = {
    paneladmin_niveles_pase_home: {
        seccion: "niveles",
        intro: "Elige si quieres niveles y XP o el pase de batalla.",
        entradas: [
            {
                customId: "paneladmin_levels_home",
                titulo: "📈 Niveles y XP",
                resumen: "Config XP, recompensas, usuarios, ignorados y ventajas",
            },
            {
                customId: "paneladmin_pase_home",
                titulo: "🛡️ Pase de batalla",
                resumen: "Estado, topes diarios, XP por nivel, canal y objetos",
            },
        ],
    },
    paneladmin_media_home: {
        seccion: "comunidad",
        intro: "Elige entre Plex, Seerr y comunidad.",
        entradas: [
            {
                customId: "paneladmin_plex_home",
                titulo: "🎬 Plex",
                resumen: "Vínculos, trofeos, ranking, reseñas y novedades",
            },
            {
                customId: "paneladmin_seerr_home",
                titulo: "🍿 Seerr",
                resumen: "Pedidos, canales permitidos y avisos",
            },
            {
                customId: "paneladmin_com_home",
                titulo: "📣 Comunidad",
                resumen: "Cumpleaños, bienvenida, buzón y revisar sugerencias",
            },
        ],
    },
    paneladmin_sistema_home: {
        seccion: "sistema",
        intro: "Elige entre el sistema del bot y los sonidos.",
        entradas: [
            {
                customId: "paneladmin_sis_home",
                titulo: "🩺 Sistema",
                resumen: "Diagnóstico, TTCL, alertas, copias, tareas y mensajes",
            },
            {
                customId: "paneladmin_sonidos_home",
                titulo: "🔊 Sonidos",
                resumen: "Subir, probar, editar, eventos, ranking y propuestas",
            },
        ],
    },
};

function esIntermedia(id) {
    return id === ID_BANCO_HOME || Object.prototype.hasOwnProperty.call(INTERMEDIAS, id);
}

function buildIntermedia(id, { gremio = "" } = {}) {
    if (id === ID_BANCO_HOME) return buildBancoHome(gremio);
    const definicion = INTERMEDIAS[id];
    if (!definicion) return null;
    return pantallaAdmin({
        seccion: definicion.seccion,
        gremio,
        elementos: indiceSecciones({
            titulo: "🗂️ Secciones",
            intro: definicion.intro,
            entradas: definicion.entradas,
            customIdDe: (entrada) => entrada.customId,
        }),
        filas: [filaVolver()],
    });
}

const datosDe = (interaction) => ({ gremio: interaction.guild?.name || "" });
const construirPortada = (interaction) => buildPortada({ guildId: interaction.guildId, ...datosDe(interaction) });

/** Atiende la portada (`paneladmin_home` y Refrescar) y las pantallas intermedias; false si es otra cosa. */
async function handleInicioButton(interaction) {
    const id = interaction.customId;
    if (id === "paneladmin_home") {
        await responderPantallaAdmin(interaction, () => construirPortada(interaction), { edicion: true });
        return true;
    }
    if (!esIntermedia(id)) return false;
    await responderPantallaAdmin(interaction, () => buildIntermedia(id, datosDe(interaction)), { edicion: true });
    return true;
}

module.exports = {
    esIntermedia,
    buildIntermedia,
    handleInicioButton,
    construirPortada,
    ID_INTERMEDIAS: [ID_BANCO_HOME, ...Object.keys(INTERMEDIAS)],
};
