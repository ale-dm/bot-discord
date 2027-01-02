// 📣 Vistas V2 de Config Global → Comunidad (#1357): portada por filas con su acción, lista de sugerencias pendientes
// paginada con una fila por sugerencia y detalle con el texto entero para aceptar o descartar. Se conservan los ids de
// siempre y la navegación a Config Global, Comunidad y Tickets.
const { ButtonStyle } = require("discord.js");
const guildSettings = require("../systems/guildSettings");
const sugerencias = require("../systems/sugerencias");
const { recortar } = require("../core/formato");
const {
    pantallaAdmin,
    boton,
    fila,
    filaBotones,
    filaPaginasTexto,
    paginarFilasAdmin,
    paginaDeItemAdmin,
    textoFilaAdmin,
} = require("./pantallaAdmin");

const PAGINAS_REVISAR = "paneladmin_com_revisar_p_";
const PREFIJO_VER = "paneladmin_com_sug_ver_";
const MAX_POR_PAGINA = 5;
const PRESUPUESTO_LISTA = 2000;
const LIMITE_TEXTO = 120;
const ETIQUETA_VER = "Ver ▸";

const INTRO_COMUNIDAD = "Los avisos generales del servidor. Cada uno solo funciona con su canal elegido; sin canal, el bot no hace nada.";
const INTRO_REVISAR = "Elige una sugerencia para leerla entera, ver sus votos y aceptarla o descartarla.";

const canalTexto = (id) => (id ? `<#${id}>` : "Sin canal: no se publica nada");

function filaCumple(cfg) {
    return fila({
        titulo: "🎂 Cumpleaños",
        resumen: `Felicitaciones diarias en: ${canalTexto(cfg.avisos.cumple_channel_id)}`,
        boton: boton("paneladmin_com_cumple", "✏️ Cambiar", ButtonStyle.Primary),
    });
}

function filaBienvenida(cfg) {
    const texto = cfg.bienvenida.texto ? `«${cfg.bienvenida.texto}»` : "el de por defecto";
    return fila({
        titulo: "👋 Bienvenida",
        resumen: [`Canal: ${canalTexto(cfg.bienvenida.canal_id)}`, `Texto: ${texto}`],
        boton: boton("paneladmin_com_bienvenida", "✏️ Editar", ButtonStyle.Primary),
    });
}

function filaBuzon(cfg) {
    return fila({
        titulo: "💡 Buzón de sugerencias",
        resumen: `Las ideas se envían a: ${canalTexto(cfg.sugerencias.canal_id)}`,
        boton: boton("paneladmin_com_buzon", "✏️ Cambiar", ButtonStyle.Primary),
    });
}

function filaPendientes(pendientes) {
    return fila({
        titulo: "📋 Sugerencias pendientes",
        resumen: `Pendientes: **${pendientes}**.`,
        boton: boton(
            "paneladmin_com_revisar",
            pendientes ? `📋 Revisar (${pendientes})` : "📋 Revisar",
            ButtonStyle.Success,
            pendientes === 0,
        ),
    });
}

function filaTickets(cfg) {
    return fila({
        titulo: "🎫 Tickets",
        resumen: cfg.tickets.canal_id ? `Hilos privados en <#${cfg.tickets.canal_id}>` : "Sin configurar",
        boton: boton("paneladmin_tic_home", "🎫 Abrir", ButtonStyle.Primary),
    });
}

/** Pantalla V2 de 📣 Comunidad: los avisos, el buzón, la revisión de sugerencias y los tickets, cada uno con su botón. */
function buildComunidadHome(guildId, opciones = "") {
    const { aviso = "", gremio = "" } = typeof opciones === "string" ? { aviso: opciones } : opciones || {};
    const cfg = guildSettings.getSettings(guildId);
    const pendientes = sugerencias.pendientes(guildId, 1000).length;
    return pantallaAdmin({
        seccion: "comunidad",
        titulo: "## 📣 Comunidad",
        tituloDibujo: "COMUNIDAD",
        detalle: "Cumpleaños, bienvenida, buzón y tickets",
        gremio,
        bloques: [aviso, INTRO_COMUNIDAD].filter(Boolean),
        elementos: [filaCumple(cfg), filaBienvenida(cfg), filaBuzon(cfg), filaPendientes(pendientes), filaTickets(cfg)],
        filas: [
            filaBotones(
                boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

function datosSugerencia(s) {
    const m = sugerencias.marcador(s.id);
    const linea = recortar(
        String(s.texto || "")
            .replace(/\s+/g, " ")
            .trim(),
        LIMITE_TEXTO,
    );
    return { titulo: `**#${s.id}** · <@${s.userId}>`, resumen: [`👍 ${m.favor} · 👎 ${m.contra}`, linea] };
}

const costeSugerencia = (s) => textoFilaAdmin(datosSugerencia(s)).length + ETIQUETA_VER.length;
const OPCIONES_LISTA = { tamano: MAX_POR_PAGINA, presupuesto: PRESUPUESTO_LISTA, textoDe: costeSugerencia };

function filaSugerencia(s) {
    return fila({
        ...datosSugerencia(s),
        boton: boton(`${PREFIJO_VER}${s.id}`, ETIQUETA_VER, ButtonStyle.Secondary),
    });
}

/** Las sugerencias pendientes en filas paginadas, cada una con su botón para abrir el detalle completo. */
function buildRevisar(guildId, aviso = "", pagina = 0, { gremio = "" } = {}) {
    const lista = sugerencias.pendientes(guildId, 1000);
    const pag = paginarFilasAdmin(lista, pagina, OPCIONES_LISTA);
    const bloques = [aviso, INTRO_REVISAR, ...(lista.length ? [] : ["No queda ninguna pendiente."])].filter(Boolean);
    const filas = [
        filaBotones(
            boton("paneladmin_com_home", "◀ Comunidad", ButtonStyle.Secondary),
            boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
            boton("paneladmin_com_revisar", "🔄 Refrescar", ButtonStyle.Primary),
        ),
    ];
    const paginas = filaPaginasTexto(PAGINAS_REVISAR, pag);
    if (paginas) filas.push(paginas);
    return pantallaAdmin({
        seccion: "comunidad",
        titulo: "## 📋 Sugerencias pendientes",
        tituloDibujo: "SUGERENCIAS",
        detalle: "Revisa, acepta o descarta ideas",
        gremio,
        bloques,
        elementos: pag.items.map(filaSugerencia),
        pie: pag.paginas > 1 ? `-# Página ${pag.pagina + 1}/${pag.paginas}` : null,
        filas,
    });
}

/** Una sugerencia con su texto entero, sus votos y los botones para aceptarla o descartarla. */
function buildDetalle(s, { gremio = "" } = {}) {
    const m = sugerencias.marcador(s.id);
    return pantallaAdmin({
        seccion: "comunidad",
        titulo: `## 💡 Sugerencia #${s.id}`,
        tituloDibujo: `SUGERENCIA #${s.id}`,
        detalle: "Léela entera y decide",
        gremio,
        bloques: [`**Enviada por** <@${s.userId}> · 👍 ${m.favor} · 👎 ${m.contra}`, s.texto],
        filas: [
            filaBotones(
                boton(`paneladmin_com_sug_aceptada_${s.id}`, "✅ Aceptar", ButtonStyle.Success),
                boton(`paneladmin_com_sug_descartada_${s.id}`, "❌ Descartar", ButtonStyle.Danger),
                boton("paneladmin_com_revisar", "📋 Volver a la lista", ButtonStyle.Secondary),
            ),
        ],
    });
}

/** La página de la lista que contiene (o contendría) a una sugerencia, para volver a ella tras decidir. */
function paginaDeSugerencia(guildId, sugerencia) {
    const actuales = sugerencias.pendientes(guildId, 1000).filter((s) => s.id !== sugerencia.id);
    const indice = actuales.findIndex((s) => s.id > sugerencia.id);
    const corte = indice === -1 ? actuales.length : indice;
    const lista = [...actuales.slice(0, corte), sugerencia, ...actuales.slice(corte)];
    return paginaDeItemAdmin(lista, (s) => s.id === sugerencia.id, OPCIONES_LISTA);
}

module.exports = {
    PAGINAS_REVISAR,
    PREFIJO_VER,
    OPCIONES_LISTA,
    buildComunidadHome,
    buildRevisar,
    buildDetalle,
    paginaDeSugerencia,
};
