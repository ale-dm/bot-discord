// ⭐ Vitrina de logros (#690): elegir hasta 3 logros conseguidos en una pantalla privada y enseñarlos en /perfil.
// La pantalla se abre desde 🏅 Logros, con lista paginada, búsqueda por nombre y botón para vaciarla. Elegir en el
// menú deja una selección pendiente con vista previa: solo ✅ Guardar la confirma; Cancelar vuelve a lo guardado.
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
const achievements = require("../../systems/achievementsSystem");
const vitrina = require("../../systems/logros/vitrina");
const { actualizar } = require("../../perfil/respuestaV2");
const { tokenBusqueda } = require("./logros");
const { texto: textoV2 } = require("../v2Comun");
const { pantalla } = require("./pantallaV2");
const { metaVitrina } = require("./imagenVitrina");
const { codificarPendiente, decodificarPendiente } = require("./vitrinaCodigo");

const POR_PAGINA = 25;
const MAX = vitrina.MAX;
const PREFIJO_PENDIENTE = "perfil_vtr_";
const EXPLICACION =
    `Marca hasta **${MAX} logros conseguidos** para enseñarlos en tu /perfil. Elige en la lista y pulsa ` +
    "**✅ Guardar** para confirmar; **Cancelar** vuelve a lo guardado. Los de Plex ocultos no se enseñan a los demás.";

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

function igualesVitrina(a, b) {
    return a.length === b.length && a.every((id, i) => id === b[i]);
}

function nombreLogro(porId, guildId, id) {
    return porId.get(id)?.name || achievements.getById(id, guildId)?.name || "Logro no disponible";
}

function elementosVitrina({ propios, guardados, mostrados, filtrados, busqueda, aviso, pendienteActivo, guildId, sinDibujo, resumen }) {
    const elementos = [];
    if (aviso) elementos.push(textoV2(aviso));
    if (pendienteActivo) {
        elementos.push(
            textoV2("⏳ **Cambios sin guardar.** Pulsa **✅ Guardar** para confirmar o **Cancelar** para volver a lo guardado."),
        );
    }
    elementos.push(textoV2(resumen));
    if (!propios.length) {
        elementos.push(textoV2("Aún no has conseguido logros. Cuando consigas alguno, podrás enseñarlo aquí."));
        return elementos;
    }
    if (sinDibujo) {
        const porId = new Map(propios.map((a) => [a.id, a]));
        const ids = pendienteActivo ? mostrados : guardados;
        const nombres = ids.map((id) => `**${nombreLogro(porId, guildId, id)}**`);
        elementos.push(
            textoV2(
                nombres.length
                    ? `En tu vitrina${pendienteActivo ? " (sin guardar)" : ""}: ${nombres.join(" · ")}`
                    : pendienteActivo
                      ? "En tu vitrina (sin guardar): vacía."
                      : "Tu vitrina está vacía.",
            ),
        );
    }
    if (busqueda)
        elementos.push(textoV2(`🔎 Buscando: «${busqueda}» (${filtrados.length} ${filtrados.length === 1 ? "resultado" : "resultados"})`));
    if (!filtrados.length) elementos.push(textoV2("No hay logros que coincidan con la búsqueda."));
    return elementos;
}

function idPendiente(ownerId, accion, page, codigo, sufijo = "") {
    return `${PREFIJO_PENDIENTE}${ownerId}_${accion}_${page}_${codigo}${sufijo}`;
}

function filaMenuVitrina(customId, slice, elegidos) {
    if (!slice.length) return null;
    const menu = new StringSelectMenuBuilder()
        .setCustomId(customId)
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

function filaPendiente(ownerId, safePage, sufijo, codigo) {
    return new ActionRowBuilder().addComponents(
        boton(idPendiente(ownerId, "g", safePage, codigo, sufijo), "✅ Guardar", ButtonStyle.Success),
        boton(`${PREFIJO_PENDIENTE}${ownerId}_c_${safePage}${sufijo}`, "Cancelar"),
    );
}

function filaNavVitrina({ ownerId, targetId, safePage, maxPage, sufijo, codigo, pendienteActivo, vaciarDisabled }) {
    const idPagina = (paginaDestino) =>
        pendienteActivo
            ? idPendiente(ownerId, "p", paginaDestino, codigo, sufijo)
            : `perfil_vitrinapag_${ownerId}_${targetId}_${paginaDestino}${sufijo}`;
    const idBuscar = pendienteActivo ? idPendiente(ownerId, "b", safePage, codigo, sufijo) : `perfil_vitrinabuscar_${ownerId}_${targetId}`;
    return new ActionRowBuilder().addComponents(
        boton(idPagina(safePage - 1), "◀", ButtonStyle.Secondary, safePage <= 0),
        boton(idPagina(safePage + 1), "▶", ButtonStyle.Secondary, safePage >= maxPage),
        boton(idBuscar, "🔎 Buscar"),
        boton(`perfil_vitrinavaciar_${ownerId}_${targetId}`, "🧹 Vaciar", ButtonStyle.Danger, vaciarDisabled),
    );
}

function filaPerfilInfo(ownerId, targetId) {
    return new ActionRowBuilder().addComponents(
        boton(`perfil_ver_${ownerId}_${targetId}`, "👤 Perfil"),
        boton(`perfil_vitrinainfo_${ownerId}_${targetId}`, "ℹ️"),
    );
}

function estadoVitrina(guildId, targetId, page, busqueda, pendiente) {
    const propios = vitrina.elegibles(guildId, targetId);
    const idsValidos = new Set(propios.map((a) => a.id));
    const guardados = vitrina.obtener(guildId, targetId).filter((id) => idsValidos.has(id));
    const pendienteActivo = Array.isArray(pendiente) && !igualesVitrina(pendiente, guardados);
    const mostrados = pendienteActivo ? pendiente : guardados;
    const filtrados = filtrar(guildId, targetId, busqueda);
    const { maxPage, safePage, slice } = pagina(filtrados, page);
    const sufijo = sufijoBusqueda(busqueda);
    const codigo = pendienteActivo ? codificarPendiente(mostrados) : null;
    return { propios, guardados, pendienteActivo, mostrados, filtrados, maxPage, safePage, slice, sufijo, codigo };
}

/** Filas de la vitrina: selector, Guardar/Cancelar si hay cambios, navegación, Perfil e ℹ️. */
function filasVitrina(ownerId, targetId, { slice, mostrados, guardados, pendienteActivo, safePage, maxPage, sufijo, codigo }) {
    const filas = [];
    const menuId = pendienteActivo
        ? idPendiente(ownerId, "s", safePage, codigo, sufijo)
        : `perfil_vitrinasel_${ownerId}_${targetId}_${safePage}${sufijo}`;
    const menu = filaMenuVitrina(menuId, slice, mostrados);
    if (menu) filas.push(menu);
    if (pendienteActivo) filas.push(filaPendiente(ownerId, safePage, sufijo, codigo));
    filas.push(
        filaNavVitrina({ ownerId, targetId, safePage, maxPage, sufijo, codigo, pendienteActivo, vaciarDisabled: !guardados.length }),
    );
    filas.push(filaPerfilInfo(ownerId, targetId));
    return filas;
}

/** La pantalla privada de la vitrina de `targetId`, en la página y búsqueda dadas; `pendiente` es una selección sin guardar. */
function pantallaVitrina(
    guildId,
    ownerId,
    targetId,
    { page = 0, busqueda = "", aviso = null, sinDibujo = false, guild = null, pendiente = null } = {},
) {
    const { propios, guardados, pendienteActivo, mostrados, filtrados, maxPage, safePage, slice, sufijo, codigo } = estadoVitrina(
        guildId,
        targetId,
        page,
        busqueda,
        pendiente,
    );
    const filas = filasVitrina(ownerId, targetId, {
        slice,
        mostrados,
        guardados,
        pendienteActivo,
        safePage,
        maxPage,
        sufijo,
        codigo,
    });
    const porId = new Map(propios.map((a) => [a.id, a]));
    const nombresMostrados = mostrados.map((id) => nombreLogro(porId, guildId, id));
    const sinImagen = () =>
        pantallaVitrina(guildId, ownerId, targetId, {
            page: safePage,
            busqueda,
            aviso,
            sinDibujo: true,
            guild,
            pendiente: pendienteActivo ? mostrados : null,
        });
    const imagen = sinDibujo ? null : metaVitrina({ guild, targetId, vitrina: nombresMostrados, sinImagen });
    const resumen = `-# Página ${safePage + 1}/${maxPage + 1} · ${filtrados.length} logros`;
    const elementos = elementosVitrina({
        propios,
        guardados,
        mostrados,
        filtrados,
        busqueda,
        aviso,
        pendienteActivo,
        guildId,
        sinDibujo,
        resumen,
    });
    return pantalla({
        color: 0xf1c40f,
        titulo: "## ⭐ Vitrina de logros",
        elementos,
        filas,
        ...(imagen ? { imagen } : { usuarioId: targetId }),
    });
}

/** El formulario para buscar un logro por nombre dentro de la vitrina. */
function modalBuscar(ownerId, targetId, codigo = null) {
    const input = new TextInputBuilder()
        .setCustomId("texto")
        .setLabel("Nombre del logro")
        .setStyle(TextInputStyle.Short)
        .setRequired(true)
        .setMaxLength(40);
    const customId = codigo ? `perfil_vitrinamodal_${ownerId}_${targetId}_${codigo}` : `perfil_vitrinamodal_${ownerId}_${targetId}`;
    return new ModalBuilder()
        .setCustomId(customId)
        .setTitle("Buscar logros para la vitrina")
        .addComponents(new ActionRowBuilder().addComponents(input));
}

function leerSeleccion(interaction) {
    const parts = interaction.customId.split("_");
    if (parts[1] === "vtr") {
        const dec = decodificarPendiente(interaction.guildId, parts[5]);
        return {
            ownerId: parts[2],
            targetId: parts[2],
            page: Math.max(0, parseInt(parts[4], 10) || 0),
            busqueda: textoDeToken(parts[6]),
            base: dec.hay ? dec.ids : null,
            aviso: dec.invalidos ? "⚠️ No se pudo recuperar parte de la selección sin guardar; vuelve a marcar los logros." : null,
        };
    }
    return {
        ownerId: parts[2],
        targetId: parts[3],
        page: Math.max(0, parseInt(parts[4], 10) || 0),
        busqueda: textoDeToken(parts[5]),
        base: null,
        aviso: null,
    };
}

/** Elegir en el desplegable solo deja una selección pendiente; no guarda hasta pulsar ✅ Guardar. */
async function seleccionar(interaction) {
    const { ownerId, targetId, page, busqueda, base, aviso } = leerSeleccion(interaction);
    if (ownerId !== interaction.user.id || targetId !== interaction.user.id) {
        return interaction.reply(avisoRapido("⛔ Solo puedes editar tu propia vitrina."));
    }
    const propios = vitrina.elegibles(interaction.guildId, targetId);
    const idsValidos = new Set(propios.map((a) => a.id));
    const guardados = vitrina.obtener(interaction.guildId, targetId).filter((id) => idsValidos.has(id));
    const actuales = base !== null ? base : guardados;
    const { safePage, slice } = pagina(filtrar(interaction.guildId, targetId, busqueda), page);
    const idsPagina = new Set(slice.map((a) => a.id));
    const marcados = (interaction.values || []).map(String);
    const resultado = actuales.filter((id) => (idsPagina.has(id) ? marcados.includes(id) : true));
    for (const id of marcados) if (!resultado.includes(id)) resultado.push(id);
    if (resultado.length > MAX) {
        return interaction.reply(avisoRapido(`❌ Puedes enseñar como mucho ${MAX} logros. Quita alguno antes de añadir otro.`));
    }
    const pendiente = igualesVitrina(resultado, guardados) ? null : resultado;
    return actualizar(interaction, () =>
        pantallaVitrina(interaction.guildId, ownerId, targetId, {
            page: safePage,
            busqueda,
            pendiente,
            aviso: pendiente ? aviso : null,
            guild: interaction.guild,
        }),
    );
}

module.exports = {
    EXPLICACION,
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
