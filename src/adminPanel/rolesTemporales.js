// ⚙️ Config Global → ⏳ Roles temporales (#543 y #1358): la lista de los activos (persona, rol, quién lo dio y cuándo
// vence) en filas paginadas, dar uno nuevo (persona, rol, días y si se avisa por DM), y renovar o quitar antes de
// tiempo uno con confirmación. Las reglas están en systems/rolesTemporales.js y lo que toca Discord, en
// discord/envios/rolesTemporales.js. La presentación V2 vive en rolesTemporalesVista.js.
const rolesTemporales = require("../systems/rolesTemporales");
const envios = require("../discord/envios/rolesTemporales");
const { modalConCampos, simpleModal, SI_NO, usuarioElegido, rolElegido } = require("./common");
const { ts: cuando } = require("../core/formato");
const { paginaDeId } = require("../paneles/menuPaginado");
const { responderPantallaAdmin, responderFormulario } = require("./pantallaAdmin");
const {
    PAGINAS,
    PREFIJO_VER,
    buildRolesTempHome,
    buildRolesTempDetalle,
    buildConfirmarQuitar,
    buildResultadoRol,
} = require("./rolesTemporalesVista");

const PREFIJO = "paneladmin_rtemp_";
const gremioDe = (interaction) => interaction.guild?.name || "";

/** Compatibilidad con la firma de siempre: (guild, aviso, pagina). */
const buildHome = (guild, aviso = "", pagina = 0, opciones = {}) => buildRolesTempHome(guild, { aviso, pagina, ...opciones });

function modalDar() {
    return modalConCampos(`${PREFIJO}dar_modal`, "Dar rol temporal", [
        { id: "usuario", label: "Persona", tipo: "usuario" },
        { id: "rol", label: "Rol", tipo: "rol" },
        { id: "dias", label: `Días (1 a ${rolesTemporales.DIAS_MAX})`, value: String(rolesTemporales.DIAS_DEFECTO), maxLength: 3 },
        { id: "avisar", label: "¿Avisar por DM al darlo y al quitarlo?", tipo: "radio", opciones: SI_NO, valor: "si" },
    ]);
}

const modalRenovar = (id) =>
    simpleModal(`${PREFIJO}renovar_modal_${id}`, "Renovar rol temporal", [
        { id: "dias", label: `Días más (1 a ${rolesTemporales.DIAS_MAX})`, value: String(rolesTemporales.DIAS_DEFECTO), maxLength: 3 },
    ]);

/** Una asignación activa de este servidor, o null. */
function deEsteServidor(interaction, id) {
    const r = rolesTemporales.get(id);
    return r && r.guildId === interaction.guildId && r.estado === "activo" ? r : null;
}

const avisoHome = (interaction, aviso) => responderFormulario(interaction, () => buildRolesTempHome(interaction.guild, { aviso }));

async function guardarDar(interaction) {
    const f = interaction.fields;
    const userId = usuarioElegido(f, "usuario");
    const roleId = rolElegido(f, "rol");
    const dias = rolesTemporales.diasValidos(f.getTextInputValue("dias"));
    if (!userId || !roleId) return avisoHome(interaction, "❌ Elige la persona y el rol.");
    if (!dias) return avisoHome(interaction, `❌ Los días van de 1 a ${rolesTemporales.DIAS_MAX}.`);
    const r = await envios.dar(
        interaction.guild,
        { userId, roleId, dias, porId: interaction.user.id, avisar: f.getRadioGroup("avisar") !== "no" },
        { client: interaction.client },
    );
    const aviso = r.ok ? `✅ <@&${roleId}> para <@${userId}> durante ${dias} días (vence ${cuando(r.vence)}).` : `❌ ${r.motivo}`;
    return avisoHome(interaction, aviso);
}

async function guardarRenovar(interaction, id) {
    const dias = rolesTemporales.diasValidos(interaction.fields.getTextInputValue("dias"));
    if (!dias) return avisoHome(interaction, `❌ Los días van de 1 a ${rolesTemporales.DIAS_MAX}.`);
    const r = envios.renovar(interaction.guildId, id, dias, interaction.user.id);
    return avisoHome(interaction, r.ok ? `🔁 Renovado #${id}: vence ${cuando(r.vence)}.` : `❌ ${r.motivo}`);
}

async function mostrarDetalle(interaction, r) {
    await responderPantallaAdmin(interaction, () => buildRolesTempDetalle(r, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
}

async function mostrarResultado(interaction, datos) {
    await responderPantallaAdmin(interaction, () => buildResultadoRol({ ...datos, gremio: gremioDe(interaction) }), { edicion: true });
}

async function accionRol(interaction, tipo, num) {
    const r = deEsteServidor(interaction, num);
    if (!r) {
        await mostrarResultado(interaction, { titulo: "❌ Ese rol temporal ya no está activo", ok: false });
        return;
    }
    if (tipo === "ver") await mostrarDetalle(interaction, r);
    else if (tipo === "renovar") await interaction.showModal(modalRenovar(r.id));
    else if (tipo === "quitar")
        await responderPantallaAdmin(interaction, () => buildConfirmarQuitar(r, gremioDe(interaction)), {
            edicion: true,
        });
    else {
        const res = await envios.quitar(interaction.guild, r.id, interaction.user.id, { client: interaction.client });
        await mostrarResultado(interaction, {
            titulo: res.ok ? "➖ Quitado" : "❌ No se pudo quitar",
            detalle: res.ok ? `Quitado <@&${r.roleId}> a <@${r.userId}>.` : res.motivo,
            ok: res.ok,
        });
    }
}

/** Botones de ⏳ Roles temporales. Devuelve false si no es suyo. */
async function handleRolesTempButton(interaction) {
    const id = interaction.customId;
    if (!id.startsWith(PREFIJO)) return false;
    const accion = id.slice(PREFIJO.length);
    const pagina = paginaDeId(PAGINAS, id);
    if (accion === "home") {
        await responderPantallaAdmin(interaction, () => buildRolesTempHome(interaction.guild, { aviso: "" }), {
            edicion: true,
        });
    } else if (pagina !== null) {
        await responderPantallaAdmin(interaction, () => buildRolesTempHome(interaction.guild, { aviso: "", pagina }), {
            edicion: true,
        });
    } else if (accion === "dar") await interaction.showModal(modalDar());
    else {
        const m = /^(ver|renovar|quitar|quitarsi)_(\d+)$/.exec(accion);
        if (!m) return false;
        await accionRol(interaction, m[1], m[2]);
    }
    return true;
}

/** Formularios de dar y renovar. */
async function handleRolesTempModal(interaction) {
    const id = interaction.customId;
    if (id === `${PREFIJO}dar_modal`) {
        await guardarDar(interaction);
        return true;
    }
    const m = new RegExp(`^${PREFIJO}renovar_modal_(\\d+)$`).exec(id);
    if (!m) return false;
    await guardarRenovar(interaction, Number(m[1]));
    return true;
}

/** El desplegable de la lista (mensajes anteriores al cambio de filas). */
async function handleRolesTempSelect(interaction) {
    if (interaction.customId !== `${PREFIJO}sel`) return false;
    const r = deEsteServidor(interaction, interaction.values[0]);
    if (r) await mostrarDetalle(interaction, r);
    else
        await responderPantallaAdmin(
            interaction,
            () => buildRolesTempHome(interaction.guild, { aviso: "Ese rol temporal ya no está activo." }),
            { edicion: true },
        );
    return true;
}

module.exports = {
    PREFIJO,
    PAGINAS,
    PREFIJO_VER,
    buildHome,
    handleRolesTempButton,
    handleRolesTempModal,
    handleRolesTempSelect,
};
