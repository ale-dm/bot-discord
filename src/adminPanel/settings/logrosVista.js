// 🏅 Config Global → Logros (#1356): pantalla V2 por filas de ajustes con su botón de editar (estado, multiplicador y
// canal) y las categorías desactivadas paginadas sin perder ninguna, más vuelta a Config Global y al panel. Mismos ids,
// formulario, permisos y auditoría.
const { ButtonStyle } = require("discord.js");
const guildSettings = require("../../systems/guildSettings");
const { recortar } = require("../../core/formato");
const { paginaDeTexto } = require("../../paneles/menuPaginado");
const { pantallaAdmin, responderPantallaAdmin, boton, fila, filaBotones, filaPaginasTexto } = require("../pantallaAdmin");

const PAGINAS_LOGROS = "paneladmin_cfg_logros_p_";
const PRESUPUESTO_CATEGORIAS = 2200;
const gremioDe = (interaction) => interaction.guild?.name || "";
const canalAnuncios = (id) => (id ? `<#${recortar(id, 40)}>` : "No configurado");

/** Las categorías desactivadas guardadas como CSV, sin espacios sobrantes. */
function categoriasDe(l) {
    const crudo = String(l.disabled_categories || "").trim();
    if (!crudo) return [];
    return crudo
        .split(",")
        .map((categoria) => categoria.trim())
        .filter(Boolean);
}

function filaAjustes(l) {
    const categorias = categoriasDe(l);
    return fila({
        titulo: "🏅 Logros",
        resumen: [
            `Estado: **${l.enabled ? "Activo" : "Desactivado"}** · Multiplicador: **x${l.reward_multiplier}**`,
            `Canal de anuncios: ${canalAnuncios(l.notify_channel_id)}`,
            categorias.length ? `Categorías desactivadas: **${categorias.length}**` : "Categorías desactivadas: **ninguna**",
        ],
        boton: boton("paneladmin_cfg_logros_edit", "✏️ Editar logros", ButtonStyle.Primary),
    });
}

/** Pantalla V2 de 🏅 Logros: sus ajustes en una fila y, si hay categorías desactivadas, su lista paginada. */
function buildLogrosPanel(guildId, pagina = 0, { gremio = "", aviso = "" } = {}) {
    const l = guildSettings.getSettings(guildId).logros;
    const categorias = categoriasDe(l);
    const lineas = categorias.map((categoria) => `• ${categoria}`).join("\n");
    const pag = paginaDeTexto(lineas, PRESUPUESTO_CATEGORIAS, pagina);
    const bloques = [aviso, "Configura estado del sistema de logros, canal de anuncios y categorías desactivadas."].filter(Boolean);
    const elementos = [filaAjustes(l)];
    if (categorias.length) {
        elementos.push(
            fila({
                titulo: `🚫 Categorías desactivadas (${categorias.length})`,
                resumen: pag.texto.split("\n"),
            }),
        );
    }
    const filas = [
        filaBotones(
            boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
            boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
        ),
    ];
    const paginas = categorias.length ? filaPaginasTexto(PAGINAS_LOGROS, pag) : null;
    if (paginas) filas.unshift(paginas);
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🏅 Logros",
        tituloDibujo: "LOGROS",
        detalle: "Estado, recompensas y categorías",
        gremio,
        bloques,
        elementos,
        pie: categorias.length && pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Abre la pantalla de Logros editando el panel, con su cabecera dibujada. */
async function mostrarLogros(interaction, pagina = 0) {
    await responderPantallaAdmin(interaction, () => buildLogrosPanel(interaction.guildId, pagina, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
    return true;
}

module.exports = { PAGINAS_LOGROS, buildLogrosPanel, mostrarLogros };
