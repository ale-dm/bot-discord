// 🗣️ Config Global → 🤖 Duende → Pronunciación (#708): diccionario por servidor de pares «se escribe → se pronuncia»
// para la voz de /voz, 🗣️ Decir y el Duende por voz. Solo lo edita un admin y cada cambio queda en la auditoría.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, MessageFlags } = require("discord.js");
const vozDiccionario = require("../../systems/vozDiccionario");
const adminAudit = require("../../systems/adminAudit");
const { paginaDeLista, filaPaginas } = require("../../paneles/menuPaginado");
const { modalConCampos } = require("../common");

const PREFIJO = "paneladmin_cfg_duende_dicc";
const EFIMERO = MessageFlags.Ephemeral;
const SIN_MENCIONES = { parse: [] };

const efimero = (content) => ({ content, flags: EFIMERO, allowedMentions: SIN_MENCIONES });
const recorta = (texto, maximo) => (texto.length > maximo ? `${texto.slice(0, maximo - 1)}…` : texto);
const lineaEntrada = (e) => `• ${recorta(e.escrito, 45)} → ${recorta(e.pronunciado, 75)}`;
const boton = (id, label, estilo = ButtonStyle.Secondary, disabled = false) =>
    new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(estilo).setDisabled(disabled);

async function responder(interaction, content) {
    return interaction.reply(efimero(content)).catch(() => null);
}

function auditar(interaction, action, details) {
    adminAudit.logAdminAction({ guildId: interaction.guildId, actorId: interaction.user?.id, action, details });
}

/** La pantalla del diccionario con las entradas (25 por página) y sus botones. */
function buildDiccionarioPanel(guildId, { pagina = 0, aviso = "" } = {}) {
    const lista = vozDiccionario.listar(guildId);
    const pag = paginaDeLista(lista, pagina);
    const embed = new EmbedBuilder()
        .setTitle("🗣️ Pronunciación")
        .setDescription(
            (aviso ? `${aviso}\n\n` : "") +
                "Diccionario por servidor para que la voz diga bien nombres y motes. Se aplica a lo que se oye en /voz, " +
                "🗣️ Decir y el Duende por voz; lo que se ve sigue con el texto original. " +
                `Máximo **${vozDiccionario.MAX_ENTRADAS}** entradas (de ${vozDiccionario.MAX_ESCRITO} y ` +
                `${vozDiccionario.MAX_PRONUNCIADO} caracteres).\n\n` +
                (lista.length ? pag.items.map(lineaEntrada).join("\n") : "Todavía no hay entradas: la voz suena igual que siempre."),
        )
        .setColor(0x6c5ce7);
    const acciones = new ActionRowBuilder().addComponents(
        boton(`${PREFIJO}_add`, "➕ Añadir", ButtonStyle.Primary, lista.length >= vozDiccionario.MAX_ENTRADAS),
        boton(`${PREFIJO}_edit`, "✏️ Cambiar", ButtonStyle.Secondary, !lista.length),
        boton(`${PREFIJO}_remove`, "🗑️ Quitar", ButtonStyle.Danger, !lista.length),
    );
    const nav = new ActionRowBuilder().addComponents(
        boton("paneladmin_cfg_duende", "◀ Duende"),
        boton("paneladmin_cfg_home", "⚙️ Config Global"),
        boton(PREFIJO, "🔄 Refrescar", ButtonStyle.Primary),
    );
    const paginas = filaPaginas(`${PREFIJO}_p_`, pag);
    return {
        content: "",
        embeds: [embed],
        components: [acciones, ...(paginas ? [paginas] : []), nav],
        allowedMentions: SIN_MENCIONES,
    };
}

/** Pantalla para elegir entrada a cambiar o quitar, por páginas de 25. */
function buildElegirEntrada(guildId, modo, pagina = 0) {
    const lista = vozDiccionario.listar(guildId);
    const pag = paginaDeLista(lista, pagina);
    const editando = modo === "edit";
    const embed = new EmbedBuilder()
        .setTitle(editando ? "✏️ Cambiar una entrada" : "🗑️ Quitar una entrada")
        .setDescription(
            editando ? "Elige qué entrada cambiar: se abrirá con sus valores actuales." : "Elige qué entrada quitar del diccionario.",
        )
        .setColor(editando ? 0x6c5ce7 : 0xe74c3c);
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`${PREFIJO}_${modo}_sel`)
        .setPlaceholder(editando ? "Entrada a cambiar" : "Entrada a quitar")
        .addOptions(pag.items.map((e) => ({ label: recorta(`${e.escrito} → ${e.pronunciado}`, 100), value: String(e.id) })));
    const paginas = filaPaginas(`${PREFIJO}_${modo}_p_`, pag);
    const nav = new ActionRowBuilder().addComponents(boton(PREFIJO, "◀ Pronunciación"));
    return {
        content: "",
        embeds: [embed],
        components: [new ActionRowBuilder().addComponents(menu), ...(paginas ? [paginas] : []), nav],
        allowedMentions: SIN_MENCIONES,
    };
}

const modalAnadir = () =>
    modalConCampos(`${PREFIJO}_add_modal`, "🗣️ Añadir pronunciación", [
        {
            id: "escrito",
            label: "Se escribe (palabra o mote)",
            placeholder: "Ej.: coneyo",
            maxLength: vozDiccionario.MAX_ESCRITO,
        },
        {
            id: "pronunciado",
            label: "Se pronuncia",
            placeholder: "Ej.: co-ne-yo",
            maxLength: vozDiccionario.MAX_PRONUNCIADO,
        },
    ]);

const modalCambiar = (entrada) =>
    modalConCampos(`${PREFIJO}_edit_modal_${entrada.id}`, "✏️ Cambiar pronunciación", [
        {
            id: "escrito",
            label: "Se escribe (palabra o mote)",
            value: entrada.escrito,
            maxLength: vozDiccionario.MAX_ESCRITO,
        },
        {
            id: "pronunciado",
            label: "Se pronuncia",
            value: entrada.pronunciado,
            maxLength: vozDiccionario.MAX_PRONUNCIADO,
        },
    ]);

async function responderPanel(interaction, guildId, aviso = "", pagina = 0) {
    const payload = buildDiccionarioPanel(guildId, { aviso, pagina });
    if (interaction.isFromMessage?.()) return interaction.update(payload);
    return interaction.reply({ ...payload, flags: EFIMERO });
}

/** Guarda una entrada nueva o los cambios de una existente, con su auditoría y aviso. */
async function guardarEntrada(interaction, id = null) {
    const guildId = interaction.guildId;
    const datos = {
        escrito: interaction.fields?.getTextInputValue("escrito"),
        pronunciado: interaction.fields?.getTextInputValue("pronunciado"),
    };
    const r = id ? vozDiccionario.cambiar(guildId, id, datos) : vozDiccionario.guardar(guildId, datos);
    if (!r.ok) return responder(interaction, `❌ ${r.motivo}`);
    if (id) auditar(interaction, "duende.diccionario.edit", { id: r.entrada.id, antes: r.anterior, despues: r.entrada });
    else
        auditar(interaction, "duende.diccionario.add", {
            id: r.entrada.id,
            escrito: r.entrada.escrito,
            pronunciado: r.entrada.pronunciado,
        });
    const aviso = id
        ? `✅ **${r.entrada.escrito}** ahora se pronuncia «${r.entrada.pronunciado}».`
        : `✅ Añadida **${r.entrada.escrito}** → «${r.entrada.pronunciado}».`;
    return responderPanel(interaction, guildId, aviso);
}

async function guardarNueva(interaction) {
    await guardarEntrada(interaction);
    return true;
}

async function accionPanel(interaction, id, guildId) {
    await interaction.update(buildDiccionarioPanel(guildId));
    return true;
}

/** Botones con id fijo del diccionario: van por ACCIONES_BOTON; aquí los dinámicos. */
async function handleButton(interaction) {
    const id = interaction.customId || "";
    const guildId = interaction.guildId;
    if (id === `${PREFIJO}_add`) {
        if (vozDiccionario.listar(guildId).length >= vozDiccionario.MAX_ENTRADAS) {
            await responder(interaction, `❌ El diccionario ya tiene ${vozDiccionario.MAX_ENTRADAS} entradas.`);
            return true;
        }
        await interaction.showModal(modalAnadir());
        return true;
    }
    for (const modo of ["edit", "remove"]) {
        if (id === `${PREFIJO}_${modo}`) {
            if (!vozDiccionario.listar(guildId).length) {
                await responder(interaction, "No hay entradas en el diccionario.");
                return true;
            }
            await interaction.update(buildElegirEntrada(guildId, modo, 0));
            return true;
        }
        const pag = /^paneladmin_cfg_duende_dicc_(edit|remove)_p_(\d+)$/.exec(id);
        if (pag && pag[1] === modo) {
            await interaction.update(buildElegirEntrada(guildId, modo, Number(pag[2])));
            return true;
        }
    }
    const pag = /^paneladmin_cfg_duende_dicc_p_(\d+)$/.exec(id);
    if (pag) {
        await interaction.update(buildDiccionarioPanel(guildId, { pagina: Number(pag[1]) }));
        return true;
    }
    return false;
}

/** Selector de la pantalla de cambiar o quitar: abre el formulario o borra la entrada. */
async function handleStringSelect(interaction) {
    const id = interaction.customId || "";
    if (id !== `${PREFIJO}_edit_sel` && id !== `${PREFIJO}_remove_sel`) return false;
    const guildId = interaction.guildId;
    const entrada = vozDiccionario.obtener(guildId, interaction.values?.[0]);
    if (!entrada) {
        await interaction.update(buildDiccionarioPanel(guildId, { aviso: "❌ Esa entrada ya no existe." }));
        return true;
    }
    if (id === `${PREFIJO}_edit_sel`) {
        await interaction.showModal(modalCambiar(entrada));
        return true;
    }
    vozDiccionario.borrar(guildId, entrada.id);
    auditar(interaction, "duende.diccionario.remove", {
        id: entrada.id,
        escrito: entrada.escrito,
        pronunciado: entrada.pronunciado,
    });
    await interaction.update(buildDiccionarioPanel(guildId, { aviso: `🗑️ Quitada **${entrada.escrito}** → «${entrada.pronunciado}».` }));
    return true;
}

/** Formulario de cambiar una entrada (el de añadir va en MODALES). */
async function handleModal(interaction) {
    const m = /^paneladmin_cfg_duende_dicc_edit_modal_(\d+)$/.exec(interaction.customId || "");
    if (!m) return false;
    await guardarEntrada(interaction, Number(m[1]));
    return true;
}

const BOTONES = [[PREFIJO, accionPanel]];
const MODALES = [[`${PREFIJO}_add_modal`, guardarNueva]];

module.exports = {
    PREFIJO,
    BOTONES,
    MODALES,
    buildDiccionarioPanel,
    buildElegirEntrada,
    modalAnadir,
    modalCambiar,
    handleButton,
    handleStringSelect,
    handleModal,
};
