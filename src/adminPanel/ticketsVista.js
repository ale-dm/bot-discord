// 🎫 Vista V2 de Config Global → 📣 Comunidad → Tickets (#537 y #1357): estado de la configuración y del panel
// público en filas con su botón, categorías completas y tickets abiertos paginados en filas. Se conservan todos los
// ids y la lógica de publicación y permisos.
const { ButtonStyle } = require("discord.js");
const tickets = require("../systems/tickets");
const { pantallaAdmin, boton, fila, bloque, filaBotones, filaPaginasTexto, paginarFilasAdmin, textoFilaAdmin } = require("./pantallaAdmin");

const PAGINAS_TICKETS = "paneladmin_tic_p_";
const MAX_POR_PAGINA = 5;
const PRESUPUESTO_LISTA = 1200;
const INTRO =
    "Cada ticket es un hilo privado entre quien lo abre y el staff. Uno abierto por persona y una hora de espera tras " +
    "cerrarlo. Al cerrarlo, la conversación va en un .txt al canal de transcripciones.";

const canalTexto = (id) => (id ? `<#${id}>` : "Sin elegir");

function datosTicket(t) {
    const hilo = t.threadId ? `<#${t.threadId}>` : "creándose";
    return { titulo: `**#${t.id}** · ${t.categoria}`, resumen: `<@${t.autorId}> · ${hilo}` };
}

const costeTicket = (t) => textoFilaAdmin(datosTicket(t)).length;
const OPCIONES_LISTA = { tamano: MAX_POR_PAGINA, presupuesto: PRESUPUESTO_LISTA, textoDe: costeTicket };

const filaTicket = (t) => fila(datosTicket(t));

function filaConfiguracion(cfg) {
    return fila({
        titulo: "⚙️ Canales y accesos",
        resumen: [
            `📂 Canal de tickets: ${canalTexto(cfg.canalId)}`,
            `🛡️ Rol de staff: ${cfg.rolStaff ? `<@&${cfg.rolStaff}>` : "Sin elegir"} · 📜 Transcripciones: ${canalTexto(cfg.canalLogs)}`,
        ],
        boton: boton("paneladmin_tic_cfg", "✏️ Canales y rol", ButtonStyle.Primary),
    });
}

function filaCategorias(cfg) {
    return fila({
        titulo: "🏷️ Categorías",
        resumen: cfg.categorias.join(" · "),
        boton: boton("paneladmin_tic_cat", "✏️ Editar", ButtonStyle.Secondary),
    });
}

function filaPublicar(cfg) {
    const estado = cfg.lista ? "✅ Listo para publicar el panel." : `⚠️ Falta ${cfg.falta.join(", ")}.`;
    return fila({
        titulo: "📤 Panel público",
        resumen: estado,
        boton: boton("paneladmin_tic_publicar", "📤 Publicar panel", ButtonStyle.Success, !cfg.lista),
    });
}

function filaAbiertos(pag, total) {
    const resumen = !total ? "Ninguno." : pag.paginas > 1 ? `Mostrando ${pag.desde}–${pag.hasta} de ${total}.` : "";
    return bloque(`📬 Abiertos (${total})`, resumen);
}

/** Pantalla V2 de 🎫 Tickets: la configuración, lo que falta, los abiertos paginados y los botones de siempre. */
function buildTicketsPanel(guildId, aviso = "", pagina = 0, opciones = {}) {
    if (aviso && typeof aviso === "object") {
        opciones = aviso;
        aviso = opciones.aviso || "";
        pagina = opciones.pagina || 0;
    }
    const { gremio = "" } = opciones || {};
    const cfg = tickets.configuracion(guildId);
    const todos = tickets.abiertos(guildId, 1000);
    const total = tickets.cuentaAbiertos(guildId);
    const pag = paginarFilasAdmin(todos, pagina, OPCIONES_LISTA);
    const filas = [
        filaBotones(
            boton("paneladmin_tic_home", "🔄 Refrescar", ButtonStyle.Primary),
            boton("paneladmin_com_home", "◀ Comunidad", ButtonStyle.Secondary),
            boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS_TICKETS, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "comunidad",
        titulo: "## 🎫 Tickets",
        tituloDibujo: "TICKETS",
        detalle: "Hilos privados, categorías y panel público",
        gremio,
        bloques: [aviso, INTRO].filter(Boolean),
        elementos: [filaConfiguracion(cfg), filaCategorias(cfg), filaPublicar(cfg), filaAbiertos(pag, total), ...pag.items.map(filaTicket)],
        filas,
    });
}

module.exports = { PAGINAS_TICKETS, OPCIONES_LISTA, buildTicketsPanel };
