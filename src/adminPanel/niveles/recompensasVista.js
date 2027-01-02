// Panel admin → Niveles → 🎭 Recompensas (#1352): pantalla V2 por filas y su lista paginada, para que
// recompensas.js quepa en los límites del lint.
const { ButtonStyle } = require("discord.js");
const xp = require("../../systems/xpSystem");
const {
    pantallaAdmin,
    boton: botonAdmin,
    fila,
    filaBotones,
    paginarFilasAdmin,
    textoFilaAdmin,
    filaPaginasTexto,
} = require("../pantallaAdmin");

const PAGINAS_RECOMPENSAS = "paneladmin_levels_rewards_p_";
const PREFIJO_QUITAR_FILA = "paneladmin_levels_reward_rowremove_";
const OPCIONES_RECOMPENSAS = { tamano: 5, presupuesto: 2000, textoDe: (item) => textoFilaAdmin(item.datos).length };

/** Titular y resumen de una recompensa para su fila: nivel, rol, emoji y descripción (o rol de rango). */
function datosRecompensa(r, guild) {
    const cache = guild?.roles?.cache;
    const existeRol = !cache || typeof cache.has !== "function" || cache.has(r.roleId);
    const descripcion = r.descripcion ? `${r.emoji || "🔓"} ${r.descripcion}` : "Sin descripción · se muestra como rango";
    return {
        titulo: `🎭 LVL ${r.nivel} → <@&${r.roleId}>`,
        resumen: existeRol ? descripcion : [descripcion, "El rol ya no existe en el servidor"],
    };
}

function itemsRecompensas(guildId, guild) {
    return xp.getRewards(guildId).map((r) => ({ ...r, datos: datosRecompensa(r, guild) }));
}

function filaRecompensa(item) {
    return fila({
        titulo: item.datos.titulo,
        resumen: item.datos.resumen,
        boton: botonAdmin(`${PREFIJO_QUITAR_FILA}${item.nivel}_${item.roleId}`, "➖ Quitar", ButtonStyle.Danger),
    });
}

/** Pantalla V2 de recompensas: una fila por recompensa con su acción, acciones generales abajo y paginación. */
function buildRecompensas(guildId, { guild = null, pagina = 0, aviso = "", gremio = "" } = {}) {
    const items = itemsRecompensas(guildId, guild);
    const pag = paginarFilasAdmin(items, pagina, OPCIONES_RECOMPENSAS);
    const bloques = [
        aviso,
        ...(items.length ? [] : ["No hay recompensas configuradas."]),
        "No aparece un rol: usa **Añadir por ID** para asignarlo por mención/ID cuando no salga en el selector.",
    ].filter(Boolean);
    const filas = [
        filaBotones(
            botonAdmin("paneladmin_levels_reward_add", "➕ Añadir/editar", ButtonStyle.Primary),
            botonAdmin("paneladmin_levels_reward_search", "🔎 Buscar rol", ButtonStyle.Secondary),
            botonAdmin("paneladmin_levels_reward_add_manual", "🆔 Añadir por ID", ButtonStyle.Secondary),
            botonAdmin("paneladmin_levels_reward_remove", "🗑️ Quitar", ButtonStyle.Danger),
        ),
        filaBotones(
            botonAdmin("paneladmin_levels_reward_desc", "📝 Descripción", ButtonStyle.Secondary),
            botonAdmin("paneladmin_levels_home", "◀ Niveles", ButtonStyle.Secondary),
            botonAdmin("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS_RECOMPENSAS, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "niveles",
        titulo: "## 🎭 Recompensas de niveles",
        tituloDibujo: "RECOMPENSAS",
        detalle: "Roles que se dan al llegar a un nivel",
        gremio,
        bloques,
        elementos: pag.items.map(filaRecompensa),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

module.exports = { PAGINAS_RECOMPENSAS, PREFIJO_QUITAR_FILA, OPCIONES_RECOMPENSAS, itemsRecompensas, buildRecompensas };
