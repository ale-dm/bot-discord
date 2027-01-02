// 🎭 Vistas V2 de Config Global → Autoroles (#539 y #1357): una fila por rol del menú de /autoroles con su acción
// para quitarlo, paginación de 5 en 5, confirmación de borrado y vuelta a la misma página. Se conservan los ids de
// siempre, el alta y la baja por formulario.
const { ButtonStyle } = require("discord.js");
const autoroles = require("../../systems/autoroles");
const {
    pantallaAdmin,
    pantallaConfirmacionAdmin,
    boton,
    fila,
    filaBotones,
    filaPaginasTexto,
    paginarFilasAdmin,
    paginaDeItemAdmin,
    textoFilaAdmin,
} = require("../pantallaAdmin");

const PREFIJO = "paneladmin_cfg_autoroles";
const PAGINAS = `${PREFIJO}_p_`;
const PREFIJO_QUITAR = `${PREFIJO}_quitar_`;
const PREFIJO_CONFIRMAR = `${PREFIJO}_quitarok_`;
const PREFIJO_CANCELAR = `${PREFIJO}_quitarno_`;
const MAX_POR_PAGINA = 5;
const PRESUPUESTO_LISTA = 1800;
const ETIQUETA_QUITAR = "🗑️ Quitar";

const INTRO =
    "Los roles de este menú aparecen en `/autoroles` y cada persona se los pone o se los quita. " +
    `Máximo **${autoroles.MAX}** roles. Si dos roles comparten **grupo**, solo se puede tener uno de ellos (por ejemplo, colores).`;

function datosAutorol(f, numero) {
    return {
        titulo: `${f.emoji ? `${f.emoji} ` : ""}**${f.etiqueta}**`,
        resumen: [`**${numero}.** <@&${f.roleId}>${f.grupo ? ` · grupo *${f.grupo}*` : " · sin grupo"}`],
    };
}

const costeAutorol = (f) => textoFilaAdmin(datosAutorol(f, 1)).length + ETIQUETA_QUITAR.length;
const OPCIONES_LISTA = { tamano: MAX_POR_PAGINA, presupuesto: PRESUPUESTO_LISTA, textoDe: costeAutorol };

function filaAutorol(f, numero) {
    return fila({
        ...datosAutorol(f, numero),
        boton: boton(`${PREFIJO_QUITAR}${f.roleId}`, ETIQUETA_QUITAR, ButtonStyle.Danger),
    });
}

/** Pantalla V2 de 🎭 Autoroles: una fila por rol con su Quitar, acciones generales abajo y paginación. */
function buildAutorolesPanel(guildId, { pagina = 0, aviso = "", gremio = "" } = {}) {
    const lista = autoroles.lista(guildId);
    const pag = paginarFilasAdmin(lista, pagina, OPCIONES_LISTA);
    const bloques = [aviso, INTRO, ...(lista.length ? [] : ["Ninguno todavía."])].filter(Boolean);
    const filas = [
        filaBotones(
            boton(`${PREFIJO}_add`, "➕ Añadir rol", ButtonStyle.Primary, lista.length >= autoroles.MAX),
            boton(`${PREFIJO}_remove`, "➖ Quitar rol", ButtonStyle.Danger, !lista.length),
            boton(PREFIJO, "🔄 Refrescar", ButtonStyle.Secondary),
        ),
        filaBotones(
            boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
            boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "config",
        titulo: "## 🎭 Autoroles",
        tituloDibujo: "AUTOROLES",
        detalle: "Roles del menú de /autoroles",
        gremio,
        bloques,
        elementos: pag.items.map((f, i) => filaAutorol(f, pag.desde + i)),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** La página de la lista donde está un autorol; si ya no existe, la primera. */
function paginaDeAutorol(guildId, roleId) {
    const lista = autoroles.lista(guildId);
    return paginaDeItemAdmin(lista, (f) => f.roleId === String(roleId), OPCIONES_LISTA);
}

/** Confirmación V2 al quitar un autorol del menú, con su vuelta a la misma página de la lista. */
function buildConfirmarQuitarAutorol(autorol, { pagina = 0, gremio = "" } = {}) {
    return pantallaConfirmacionAdmin({
        titulo: "¿Quitar autorol?",
        detalle:
            `¿Quitar **${autorol.etiqueta}** (<@&${autorol.roleId}>) del menú de /autoroles? ` +
            "Solo deja de aparecer en el menú; quien ya lo tenga conserva el rol.",
        confirmarId: `${PREFIJO_CONFIRMAR}${autorol.roleId}_p_${pagina}`,
        confirmarEtiqueta: "🗑️ Sí, quitar",
        cancelarId: `${PREFIJO_CANCELAR}${autorol.roleId}_p_${pagina}`,
        cancelarEtiqueta: "❌ Cancelar",
        volverId: `${PAGINAS}${pagina}`,
        volverEtiqueta: "◀ Autoroles",
        gremio,
    });
}

module.exports = {
    PREFIJO,
    PAGINAS,
    PREFIJO_QUITAR,
    PREFIJO_CONFIRMAR,
    PREFIJO_CANCELAR,
    OPCIONES_LISTA,
    buildAutorolesPanel,
    paginaDeAutorol,
    buildConfirmarQuitarAutorol,
};
