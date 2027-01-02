// 🗣️ Config Global → 🤖 Duende → Pronunciación (#708 y #1355): diccionario por servidor de pares «se escribe → se
// pronuncia» para la voz de /voz, 🗣️ Decir y el Duende por voz. Pantalla V2 por filas con su acción, paginada, borrado
// con confirmación y vuelta a la página de la entrada cambiada. Solo lo edita un admin y cada cambio queda en auditoría.
const vozDiccionario = require("../../systems/vozDiccionario");
const { modalConCampos, auditar } = require("../common");
const { efimero: efimeroComun } = require("../../discord/respuestas");
const { paginaDeId } = require("../../paneles/menuPaginado");
const { responderPantallaAdmin, responderFormulario, paginaDeItemAdmin } = require("../pantallaAdmin");
const {
    PREFIJO,
    PAGINAS,
    PREFIJO_EDITAR_FILA,
    PREFIJO_CONFIRMAR,
    PREFIJO_CANCELAR,
    OPCIONES_LISTA,
    buildDiccionarioPanel,
    buildElegirEntrada,
    buildConfirmarQuitar,
} = require("./duendeDiccionarioVista");

const SIN_MENCIONES = { parse: [] };
const efimero = (content) => efimeroComun({ content, allowedMentions: SIN_MENCIONES });
const gremioDe = (interaction) => interaction.guild?.name || "";

async function responder(interaction, content) {
    return interaction.reply(efimero(content)).catch(() => null);
}

async function mostrarPanel(interaction, guildId, aviso = "", pagina = 0) {
    await responderPantallaAdmin(interaction, () => buildDiccionarioPanel(guildId, { aviso, pagina, gremio: gremioDe(interaction) }), {
        edicion: true,
    });
}

const paginaEntrada = (guildId, id, lista = vozDiccionario.listar(guildId)) =>
    paginaDeItemAdmin(lista, (e) => String(e.id) === String(id), OPCIONES_LISTA);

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
    return responderFormulario(interaction, () => buildDiccionarioPanel(guildId, { aviso, pagina, gremio: gremioDe(interaction) }));
}

/** Guarda una entrada nueva o los cambios de una existente, con su auditoría y aviso en su página. */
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
    const pagina = paginaEntrada(guildId, r.entrada.id);
    const aviso = id
        ? `✅ **${r.entrada.escrito}** ahora se pronuncia «${r.entrada.pronunciado}».`
        : `✅ Añadida **${r.entrada.escrito}** → «${r.entrada.pronunciado}».`;
    return responderPanel(interaction, guildId, aviso, pagina);
}

async function guardarNueva(interaction) {
    await guardarEntrada(interaction);
    return true;
}

async function accionPanel(interaction, id, guildId) {
    await mostrarPanel(interaction, guildId);
    return true;
}

/** Quita una entrada tras la confirmación, con auditoría y vuelta a su página. */
async function quitarEntrada(interaction, entradaId) {
    const guildId = interaction.guildId;
    const entrada = vozDiccionario.obtener(guildId, entradaId);
    if (!entrada) return mostrarPanel(interaction, guildId, "❌ Esa entrada ya no existe.");
    const pagina = paginaEntrada(guildId, entrada.id);
    vozDiccionario.borrar(guildId, entrada.id);
    auditar(interaction, "duende.diccionario.remove", {
        id: entrada.id,
        escrito: entrada.escrito,
        pronunciado: entrada.pronunciado,
    });
    return mostrarPanel(interaction, guildId, `🗑️ Quitada **${entrada.escrito}** → «${entrada.pronunciado}».`, pagina);
}

async function abrirSelector(interaction, modo, pagina) {
    await responderPantallaAdmin(
        interaction,
        () => buildElegirEntrada(interaction.guildId, modo, pagina, { gremio: gremioDe(interaction) }),
        { edicion: true },
    );
}

async function handlePaginaSelector(interaction, id) {
    for (const modo of ["edit", "remove"]) {
        const pag = new RegExp(`^${PREFIJO}_${modo}_p_(\\d+)$`).exec(id);
        if (!pag) continue;
        await abrirSelector(interaction, modo, Number(pag[1]));
        return true;
    }
    return false;
}

async function handleAccionFila(interaction, id) {
    const guildId = interaction.guildId;
    const editRow = new RegExp(`^${PREFIJO_EDITAR_FILA}(\\d+)$`).exec(id);
    if (editRow) {
        const entrada = vozDiccionario.obtener(guildId, editRow[1]);
        if (!entrada) await mostrarPanel(interaction, guildId, "❌ Esa entrada ya no existe.");
        else await interaction.showModal(modalCambiar(entrada));
        return true;
    }
    const confirmar = new RegExp(`^${PREFIJO_CONFIRMAR}(\\d+)$`).exec(id);
    if (confirmar) {
        await quitarEntrada(interaction, confirmar[1]);
        return true;
    }
    const cancelar = new RegExp(`^${PREFIJO_CANCELAR}(\\d+)$`).exec(id);
    if (cancelar) {
        await mostrarPanel(interaction, guildId, "❌ No se ha quitado nada.");
        return true;
    }
    return false;
}

/** Botones con id fijo del diccionario: van por ACCIONES_BOTON; aquí los dinámicos y páginas. */
async function handleButton(interaction) {
    const id = interaction.customId || "";
    const guildId = interaction.guildId;
    if (await handleAccionFila(interaction, id)) return true;
    if (id === `${PREFIJO}_add`) {
        if (vozDiccionario.listar(guildId).length >= vozDiccionario.MAX_ENTRADAS) {
            await responder(interaction, `❌ El diccionario ya tiene ${vozDiccionario.MAX_ENTRADAS} entradas.`);
            return true;
        }
        await interaction.showModal(modalAnadir());
        return true;
    }
    if (id === `${PREFIJO}_edit` || id === `${PREFIJO}_remove`) {
        if (!vozDiccionario.listar(guildId).length) {
            await responder(interaction, "No hay entradas en el diccionario.");
            return true;
        }
        await abrirSelector(interaction, id === `${PREFIJO}_edit` ? "edit" : "remove", 0);
        return true;
    }
    if (await handlePaginaSelector(interaction, id)) return true;
    const pag = paginaDeId(PAGINAS, id);
    if (pag !== null) {
        await mostrarPanel(interaction, guildId, "", pag);
        return true;
    }
    return false;
}

/** Selector de la pantalla de cambiar o quitar: abre el formulario o pide confirmación al quitar. */
async function handleStringSelect(interaction) {
    const id = interaction.customId || "";
    if (id !== `${PREFIJO}_edit_sel` && id !== `${PREFIJO}_remove_sel`) return false;
    const guildId = interaction.guildId;
    const entrada = vozDiccionario.obtener(guildId, interaction.values?.[0]);
    if (!entrada) {
        await mostrarPanel(interaction, guildId, "❌ Esa entrada ya no existe.");
        return true;
    }
    if (id === `${PREFIJO}_edit_sel`) {
        await interaction.showModal(modalCambiar(entrada));
        return true;
    }
    await responderPantallaAdmin(interaction, () => buildConfirmarQuitar(entrada, { gremio: gremioDe(interaction) }), { edicion: true });
    return true;
}

/** Formulario de cambiar una entrada (el de añadir va en MODALES). */
async function handleModal(interaction) {
    const m = new RegExp(`^${PREFIJO}_edit_modal_(\\d+)$`).exec(interaction.customId || "");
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
