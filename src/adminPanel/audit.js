// 🧾 Auditoría: las últimas 100 acciones de los admins, de 10 en 10, con un filtro por familia de acción (el prefijo antes del
// primer punto: bank.*, settings.*...). El filtro viaja en el customId de los botones, así que ◀ ▶ y 🔄 lo conservan.
const { ActionRowBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const adminAudit = require("../systems/adminAudit");
const { paginaDeListaPorTexto } = require("../paneles/menuPaginado");
const { pantallaAdmin, fila, filaBotones, boton } = require("./pantallaAdmin");

const FAMILIAS = {
    bank: "🏦 Banco",
    settings: "⚙️ Ajustes",
    alertas: "🔔 Alertas",
    logs: "📜 Logs",
    mensaje: "✉️ Mensajes",
    duende: "🧙 Duende",
    xp: "⭐ Niveles y XP",
    plex: "🎬 Plex",
    seerr: "📥 Seerr",
    apuestas: "⚽ Apuestas",
    quiniela: "🎟️ Quiniela",
    impuestos: "🧾 Impuestos",
    clasificacion: "🏆 Clasificación",
    objeto: "🛒 Catálogo",
    consulta: "👁️ Consultas",
    backup: "💾 Copias",
    tarea: "🕒 Tareas",
    mantenimiento: "🛠️ Mantenimiento",
    tickets: "🎫 Tickets",
    roles: "⏳ Roles temporales",
    moderacion: "⚠️ Moderación",
    calendario: "📅 Calendario",
    elecciones: "🗳️ Elecciones",
    sonidos: "🔊 Sonidos",
};

/** Una fila de la auditoría: quién y qué acción de título, cuándo y los detalles recortados de resumen. */
function filaAuditoria(row) {
    const when = new Date(row.createdAt).toLocaleString("es");
    const details = row.details ? ` · ${JSON.stringify(row.details).slice(0, 90)}` : "";
    return { titulo: `• <@${row.actorId}> · **${row.action}**`, resumen: `${when}${details}` };
}

const costeFila = (row) => {
    const { titulo, resumen } = filaAuditoria(row);
    return titulo.length + resumen.length + 12;
};

function buildAuditPayload(guildId, page = 0, pageSize = 10, familia = null) {
    const fam = FAMILIAS[familia] ? familia : null;
    // 100 es lo máximo que devuelve adminAudit.listRecent (también con filtro).
    const rows = adminAudit.listRecent(guildId, 100, fam);
    const pag = paginaDeListaPorTexto(rows, page, { tamano: pageSize, presupuesto: 3000, costeDe: costeFila });
    const maxPage = pag.paginas - 1;
    const safePage = pag.pagina;
    const pageRows = pag.items;
    const elementos = pageRows.map((row) => fila(filaAuditoria(row)));
    const vacio = fam ? `Sin registros de ${FAMILIAS[fam]}.` : "Sin registros todavía.";

    const sufijo = fam ? `_${fam}` : "";
    const nav = filaBotones(
        boton(`paneladmin_audit_page_${safePage - 1}${sufijo}`, "◀", ButtonStyle.Secondary, safePage <= 0),
        boton(`paneladmin_audit_refresh${sufijo}`, "🔄 Refrescar", ButtonStyle.Primary),
        boton(`paneladmin_audit_page_${safePage + 1}${sufijo}`, "▶", ButtonStyle.Secondary, safePage >= maxPage),
        boton("paneladmin_home", "◀ Panel", ButtonStyle.Secondary),
    );
    const filtro = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId("paneladmin_audit_filtro")
            .setPlaceholder(fam ? `Filtro: ${FAMILIAS[fam]}` : "Filtrar por familia de acción")
            .addOptions([
                { label: "Todas las acciones", value: "todas", default: !fam },
                ...Object.entries(FAMILIAS).map(([value, label]) => ({ label, value, default: value === fam })),
            ]),
    );

    return pantallaAdmin({
        seccion: "portada",
        sinDibujo: true,
        color: 0x34495e,
        titulo: "## 🧾 Auditoría Admin",
        ...(elementos.length ? { elementos } : { bloques: [vacio] }),
        pie: `-# Página ${safePage + 1}/${maxPage + 1}${fam ? ` · Filtro: ${FAMILIAS[fam]}` : ""}`,
        filas: [nav, filtro],
    });
}

/** `paneladmin_audit_page_3_bank` → { pagina: 3, familia: "bank" } (la familia es opcional). */
function leerPagina(id) {
    const m = /^paneladmin_audit_page_([^_]*)(?:_([a-z_]+))?$/.exec(id);
    return m ? { pagina: parseInt(m[1], 10) || 0, familia: m[2] || null } : null;
}

async function handleAuditButton(interaction) {
    const id = interaction.customId;
    const refresco = /^paneladmin_audit(?:_refresh(?:_([a-z_]+))?)?$/.exec(id);
    if (refresco) {
        await interaction.update(buildAuditPayload(interaction.guildId, 0, 10, refresco[1] || null));
        return true;
    }
    const p = leerPagina(id);
    if (!p) return false;
    await interaction.update(buildAuditPayload(interaction.guildId, p.pagina, 10, p.familia));
    return true;
}

async function handleAuditSelect(interaction) {
    if (interaction.customId !== "paneladmin_audit_filtro") return false;
    await interaction.update(buildAuditPayload(interaction.guildId, 0, 10, interaction.values[0]));
    return true;
}

module.exports = { handleAuditButton, handleAuditSelect, buildAuditPayload, FAMILIAS };
