// 📥 Vistas V2 de /paneladmin → 🔊 Sonidos → Propuestas (#1367): lista paginada con una fila por propuesta y su
// botón para revisarla, y detalle con escuchar, aprobar y rechazar. Conserva ids, datos, DM y menciones seguras.
const { ButtonStyle } = require("discord.js");
const propuestas = require("../systems/sonidos/propuestas");
const { pantallaAdmin, boton, fila, filaBotones, filaPaginasTexto, paginarFilasAdmin, textoFilaAdmin } = require("./pantallaAdmin");
const { ID_HOME, VOLVER_HOME, MAX_FILAS, PRESUPUESTO, limpio } = require("./sonidosComunVista");

const ID_PROPUESTAS = "paneladmin_sonidos_prop";
const PAGINAS_PROPUESTAS = "paneladmin_sonidos_prop_p_";
const VOLVER_PROPUESTAS = "◀ Propuestas";

const datosPropuesta = (p) => ({ titulo: `🔊 ${limpio(p.nombre)}`, resumen: `Por <@${p.userId}>` });
const textoFilaPropuesta = (p) => textoFilaAdmin(datosPropuesta(p));

const filaPropuesta = (p) =>
    fila({
        ...datosPropuesta(p),
        boton: boton(`paneladmin_sonidos_prop_ver_${p.id}`, "Revisar ▸", ButtonStyle.Primary),
    });

/** Lista paginada de propuestas pendientes, con una fila por propuesta y su botón para abrirla. */
function buildPropuestas(guildId, aviso = "", pagina = 0, { gremio = "", sinDibujo = false } = {}) {
    const lista = propuestas.listar(guildId);
    const pag = paginarFilasAdmin(lista, pagina, {
        tamano: MAX_FILAS,
        presupuesto: PRESUPUESTO,
        textoDe: (p) => textoFilaPropuesta(p).length + "Revisar ▸".length + 1,
    });
    const filas = [];
    const paginas = filaPaginasTexto(PAGINAS_PROPUESTAS, pag);
    if (paginas) filas.push(paginas);
    filas.push(filaBotones(boton(ID_PROPUESTAS, "🔄 Refrescar", ButtonStyle.Primary), boton(ID_HOME, VOLVER_HOME, ButtonStyle.Secondary)));
    return pantallaAdmin({
        seccion: "sonidos",
        titulo: "## 📥 Sonidos propuestos",
        tituloDibujo: "SONIDOS PROPUESTOS",
        detalle: "Lo que proponen los demás, para escuchar y revisar",
        gremio,
        sinDibujo,
        bloques: [
            aviso,
            lista.length ? "Elige una propuesta para escucharla, aprobarla o rechazarla." : "No hay ninguno pendiente.",
        ].filter(Boolean),
        elementos: pag.items.map(filaPropuesta),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Detalle V2 de una propuesta: escuchar, aprobar y rechazar, cada acción en su fila, y vuelta a las demás. */
function buildPropuesta(p, { gremio = "" } = {}) {
    const botonAccion = (accion, label, estilo) => boton(`paneladmin_sonidos_prop_${accion}_${p.id}`, label, estilo);
    const elementos = [
        fila({
            titulo: "👂 Escuchar",
            resumen: "Se adjunta el archivo para oírlo sin que suene en ningún canal.",
            boton: botonAccion("oir", "👂 Escuchar", ButtonStyle.Primary),
        }),
        fila({
            titulo: "✅ Aprobar",
            resumen: "Pasa a /sonidos a nombre de quien lo propuso.",
            boton: botonAccion("ok", "✅ Aprobar", ButtonStyle.Success),
        }),
        fila({
            titulo: "❌ Rechazar",
            resumen: "Se borra la propuesta y su archivo.",
            boton: botonAccion("no", "❌ Rechazar", ButtonStyle.Danger),
        }),
    ];
    return pantallaAdmin({
        seccion: "sonidos",
        titulo: `## 📥 ${limpio(p.nombre)}`,
        tituloDibujo: "PROPUESTA DE SONIDO",
        detalle: "Escuchar, aprobar o rechazar",
        gremio,
        bloques: [`Propuesto por <@${p.userId}> <t:${Math.floor(p.creado_en / 1000)}:R>.`],
        elementos,
        filas: [filaBotones(boton(ID_PROPUESTAS, "◀ Otras", ButtonStyle.Secondary))],
    });
}

module.exports = {
    ID_PROPUESTAS,
    PAGINAS_PROPUESTAS,
    VOLVER_PROPUESTAS,
    buildPropuestas,
    buildPropuesta,
};
