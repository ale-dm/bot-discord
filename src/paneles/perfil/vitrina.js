// ⭐ Vitrina de logros (#690): elegir hasta 3 logros conseguidos en una pantalla privada y enseñarlos en /perfil.
// La pantalla se abre desde 🏅 Logros, con lista paginada, búsqueda por nombre y botón para vaciarla.
const {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    MessageFlags,
} = require("discord.js");
const vitrina = require("../../systems/logros/vitrina");
const { actualizar } = require("../../perfil/respuestaV2");
const { tokenBusqueda } = require("./logros");
const { pantalla } = require("./pantallaV2");
const { metaVitrina } = require("./imagenVitrina");

const POR_PAGINA = 25;
const MAX = vitrina.MAX;

const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });

const normalizar = (texto) =>
    String(texto || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();

/** El texto de búsqueda de un trozo de customId `q-...`, o "". */
function textoDeToken(part) {
    return typeof part === "string" && part.startsWith("q-") ? part.slice(2).replace(/\+/g, " ") : "";
}

function sufijoBusqueda(busqueda) {
    const token = tokenBusqueda(busqueda);
    return token ? `_q-${token}` : "";
}

/** Los logros elegibles filtrados por nombre (sin mayúsculas ni tildes). */
function filtrar(guildId, userId, busqueda) {
    const todos = vitrina.elegibles(guildId, userId);
    const q = normalizar(busqueda).replace(/\s+/g, " ").trim();
    if (!q) return todos;
    return todos.filter((a) => normalizar(a.name).includes(q));
}

/** El trozo de la lista que cabe en los 25 desplegables de Discord. */
function pagina(filtrados, page) {
    const maxPage = Math.max(0, Math.ceil(filtrados.length / POR_PAGINA) - 1);
    const safePage = Math.max(0, Math.min(maxPage, Number(page) || 0));
    const slice = filtrados.slice(safePage * POR_PAGINA, (safePage + 1) * POR_PAGINA);
    return { maxPage, safePage, slice };
}

function boton(customId, label, style = ButtonStyle.Secondary, disabled = false) {
    return new ButtonBuilder().setCustomId(customId).setLabel(label).setStyle(style).setDisabled(disabled);
}

function textoVitrina(propios, elegidos, filtrados, busqueda, aviso) {
    const porId = new Map(propios.map((a) => [a.id, a]));
    const partes = [];
    if (aviso) partes.push(aviso);
    if (!propios.length) {
        partes.push("Aún no has conseguido logros. Cuando consigas alguno, podrás enseñarlo aquí.");
    } else {
        partes.push(
            `Marca hasta **${MAX} logros conseguidos** para enseñarlos en tu /perfil. ` + "Los de Plex ocultos no se enseñan a los demás.",
        );
        const nombres = elegidos.map((id) => `**${porId.get(id)?.name || id}**`);
        partes.push(nombres.length ? `En tu vitrina: ${nombres.join(" · ")}` : "Tu vitrina está vacía.");
        if (busqueda)
            partes.push(`🔎 Buscando: «${busqueda}» (${filtrados.length} ${filtrados.length === 1 ? "resultado" : "resultados"})`);
        if (!filtrados.length) partes.push("No hay logros que coincidan con la búsqueda.");
    }
    return partes.join("\n\n");
}

function filaMenuVitrina(ownerId, targetId, safePage, sufijo, slice, elegidos) {
    if (!slice.length) return null;
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`perfil_vitrinasel_${ownerId}_${targetId}_${safePage}${sufijo}`)
        .setPlaceholder(`Elige hasta ${MAX} logros (${elegidos.length}/${MAX})`)
        .setMinValues(0)
        .setMaxValues(Math.min(MAX, slice.length))
        .addOptions(
            slice.map((a) => ({
                label: a.name.slice(0, 100),
                description: (a.desc || "").slice(0, 100) || undefined,
                value: a.id,
                default: elegidos.includes(a.id),
            })),
        );
    return new ActionRowBuilder().addComponents(menu);
}

/** La pantalla privada de la vitrina de `targetId`, en la página y búsqueda dadas. */
function pantallaVitrina(guildId, ownerId, targetId, { page = 0, busqueda = "", aviso = null, sinDibujo = false, guild = null } = {}) {
    const propios = vitrina.elegibles(guildId, targetId);
    const idsValidos = new Set(propios.map((a) => a.id));
    const elegidos = vitrina.obtener(guildId, targetId).filter((id) => idsValidos.has(id));
    const filtrados = filtrar(guildId, targetId, busqueda);
    const { maxPage, safePage, slice } = pagina(filtrados, page);
    const sufijo = sufijoBusqueda(busqueda);
    const filas = [];
    const menu = filaMenuVitrina(ownerId, targetId, safePage, sufijo, slice, elegidos);
    if (menu) filas.push(menu);
    const nav = new ActionRowBuilder().addComponents(
        boton(`perfil_vitrinapag_${ownerId}_${targetId}_${safePage - 1}${sufijo}`, "◀", ButtonStyle.Secondary, safePage <= 0),
        boton(`perfil_vitrinapag_${ownerId}_${targetId}_${safePage + 1}${sufijo}`, "▶", ButtonStyle.Secondary, safePage >= maxPage),
        boton(`perfil_vitrinabuscar_${ownerId}_${targetId}`, "🔎 Buscar"),
        boton(`perfil_vitrinavaciar_${ownerId}_${targetId}`, "🧹 Vaciar", ButtonStyle.Danger, !elegidos.length),
        boton(`perfil_ver_${ownerId}_${targetId}`, "👤 Perfil"),
    );
    filas.push(nav);
    const nombresElegidos = vitrina.visibles(guildId, targetId, String(ownerId) === String(targetId)).map((a) => a.name);
    const sinImagen = () => pantallaVitrina(guildId, ownerId, targetId, { page: safePage, busqueda, aviso, sinDibujo: true, guild });
    const imagen = sinDibujo ? null : metaVitrina({ guild, targetId, vitrina: nombresElegidos, sinImagen });
    return pantalla({
        color: 0xf1c40f,
        titulo: "## ⭐ Vitrina de logros",
        bloques: [textoVitrina(propios, elegidos, filtrados, busqueda, aviso)],
        pie: `-# Página ${safePage + 1}/${maxPage + 1} · ${filtrados.length} logros`,
        filas,
        ...(imagen ? { imagen } : { usuarioId: targetId }),
    });
}

/** El formulario para buscar un logro por nombre dentro de la vitrina. */
function modalBuscar(ownerId, targetId) {
    const input = new TextInputBuilder()
        .setCustomId("texto")
        .setLabel("Nombre del logro")
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(40);
    return new ModalBuilder()
        .setCustomId(`perfil_vitrinamodal_${ownerId}_${targetId}`)
        .setTitle("Buscar logros para la vitrina")
        .addComponents(new ActionRowBuilder().addComponents(input));
}

/** Guarda lo marcado en el desplegable de la página actual, conservando lo elegido en otras páginas. */
async function seleccionar(interaction) {
    const parts = interaction.customId.split("_");
    const [ownerId, targetId] = [parts[2], parts[3]];
    if (ownerId !== interaction.user.id || targetId !== interaction.user.id) {
        return interaction.reply(avisoRapido("⛔ Solo puedes editar tu propia vitrina."));
    }
    const page = Math.max(0, parseInt(parts[4], 10) || 0);
    const busqueda = textoDeToken(parts[5]);
    const propios = vitrina.elegibles(interaction.guildId, targetId);
    const idsValidos = new Set(propios.map((a) => a.id));
    const actuales = vitrina.obtener(interaction.guildId, targetId).filter((id) => idsValidos.has(id));
    const { safePage, slice } = pagina(filtrar(interaction.guildId, targetId, busqueda), page);
    const idsPagina = new Set(slice.map((a) => a.id));
    const marcados = (interaction.values || []).map(String);
    const resultado = actuales.filter((id) => (idsPagina.has(id) ? marcados.includes(id) : true));
    for (const id of marcados) if (!resultado.includes(id)) resultado.push(id);
    if (resultado.length > MAX) {
        return interaction.reply(avisoRapido(`❌ Puedes enseñar como mucho ${MAX} logros. Quita alguno antes de añadir otro.`));
    }
    const r = vitrina.fijar(interaction.guildId, targetId, resultado);
    if (!r.ok) return interaction.reply(avisoRapido(`❌ ${r.msg}`));
    return actualizar(interaction, () =>
        pantallaVitrina(interaction.guildId, ownerId, targetId, {
            page: safePage,
            busqueda,
            aviso: "✅ Vitrina guardada.",
            guild: interaction.guild,
        }),
    );
}

module.exports = {
    POR_PAGINA,
    textoDeToken,
    sufijoBusqueda,
    filtrar,
    pagina,
    filaMenuVitrina,
    pantalla: pantallaVitrina,
    modalBuscar,
    seleccionar,
};
