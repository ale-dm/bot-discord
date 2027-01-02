// ⚙️ Config Global → 📅 Calendario (#540 y #1358): el canal fijo de los recordatorios, cuántos minutos antes avisan y
// qué competiciones salen; añadir eventos manuales (título y fecha en hora de Madrid) y borrar los próximos con
// confirmación. Todo se audita (familia `calendario`). Lo ve todo el mundo con /calendario. La presentación V2 vive en
// calendarioVista.js.
const calendario = require("../systems/calendario");
const guildSettings = require("../systems/guildSettings");
const { DEPORTES } = require("../services/oddsApi");
const { paginaDeId } = require("../paneles/menuPaginado");
const { modalConCampos, canalElegido, auditar } = require("./common");
const { ts, recortar: corto } = require("../core/formato");
const { responderPantallaAdmin, responderFormulario } = require("./pantallaAdmin");
const {
    PAGINAS,
    PREFIJO_BORRAR,
    PREFIJO_CONFIRMAR,
    PREFIJO_CANCELAR,
    buildCalendarioHome,
    buildConfirmarBorrarEvento,
} = require("./calendarioVista");

const PREFIJO = "paneladmin_cal_";
const MINUTOS_MAX = 10080;
const gremioDe = (interaction) => interaction.guild?.name || "";

/** Compatibilidad con la firma de siempre: (guildId, aviso, pagina). */
const buildHome = (guildId, aviso = "", pagina = 0, opciones = {}) => buildCalendarioHome(guildId, { aviso, pagina, ...opciones });

const modalNuevo = () =>
    modalConCampos(`${PREFIJO}nuevo_modal`, "Nuevo evento", [
        { id: "titulo", label: "Título", maxLength: calendario.TITULO_MAX },
        { id: "fecha", label: "Fecha (DD/MM/AAAA HH:MM, hora de Madrid)", placeholder: "31/12/2026 22:00", maxLength: 16 },
    ]);

function modalAjustes(guildId) {
    const a = calendario.ajustes(guildId);
    return modalConCampos(`${PREFIJO}ajustes_modal`, "Ajustes del calendario", [
        { id: "canal", label: "Canal de los recordatorios", tipo: "canal", required: false, valor: a.canal },
        { id: "minutos", label: `Minutos antes (0 = sin recordatorios)`, value: String(a.recordatorioMin), maxLength: 5 },
        {
            id: "competiciones",
            label: "Competiciones (separadas por comas)",
            value: a.competiciones.join(", "),
            required: false,
            maxLength: 200,
        },
    ]);
}

async function mostrarHome(interaction, aviso = "", pagina = 0) {
    await responderPantallaAdmin(
        interaction,
        () => buildCalendarioHome(interaction.guildId, { aviso, pagina, gremio: gremioDe(interaction) }),
        { edicion: true },
    );
}

const avisoHome = (interaction, aviso) =>
    responderFormulario(interaction, () => buildCalendarioHome(interaction.guildId, { aviso, gremio: gremioDe(interaction) }));

const buscarEvento = (guildId, id) => calendario.manualesProximos(guildId).find((e) => Number(e.id) === Number(id)) || null;

async function guardarNuevo(interaction) {
    const r = calendario.crearManual({
        guildId: interaction.guildId,
        titulo: interaction.fields.getTextInputValue("titulo"),
        fecha: interaction.fields.getTextInputValue("fecha"),
        porId: interaction.user.id,
    });
    if (r.ok) auditar(interaction, "calendario.crear", { id: r.id, inicio: r.inicio });
    await avisoHome(interaction, r.ok ? `✅ Evento #${r.id} el ${ts(r.inicio, "f")}.` : `❌ ${r.motivo}`);
}

async function guardarAjustes(interaction) {
    const f = interaction.fields;
    const texto = f.getTextInputValue("minutos").trim();
    const minutos = Number(texto);
    if (!/^\d+$/.test(texto) || minutos > MINUTOS_MAX) {
        await avisoHome(interaction, `❌ Los minutos van de 0 a ${MINUTOS_MAX}.`);
        return;
    }
    const escritas = String(f.getTextInputValue("competiciones") || "")
        .split(",")
        .map((c) => c.trim().toLowerCase())
        .filter(Boolean);
    const validas = calendario.competicionesDe(escritas.join(","));
    const malas = escritas.filter((c) => !DEPORTES[c]);
    if (malas.length) {
        await avisoHome(interaction, `❌ No conozco: ${malas.join(", ")}. Valen: ${Object.keys(DEPORTES).join(", ")}.`);
        return;
    }
    const valores = {
        "calendario.canal": canalElegido(f, "canal"),
        "calendario.recordatorio_min": minutos,
        "calendario.competiciones": validas.join(","),
    };
    for (const [clave, valor] of Object.entries(valores)) guildSettings.setSetting(interaction.guildId, clave, valor);
    auditar(interaction, "calendario.ajustes", valores);
    await avisoHome(interaction, "✅ Ajustes guardados.");
}

async function pedirConfirmarBorrar(interaction, id, pagina) {
    const e = buscarEvento(interaction.guildId, id);
    if (!e) {
        await mostrarHome(interaction, "❌ Ese evento ya no existe.", pagina);
        return;
    }
    await responderPantallaAdmin(interaction, () => buildConfirmarBorrarEvento(e, { pagina, gremio: gremioDe(interaction) }), {
        edicion: true,
    });
}

async function confirmarBorrar(interaction, id, pagina) {
    const e = calendario.borrarManual(interaction.guildId, id);
    if (e) auditar(interaction, "calendario.borrar", { id: e.id, titulo: e.titulo });
    const aviso = e ? `🗑️ Borrado «${corto(e.titulo, 80)}».` : "Ese evento ya no existe.";
    await mostrarHome(interaction, aviso, pagina);
}

/** Botones de 📅 Calendario. Devuelve false si no es suyo. */
async function handleCalendarioButton(interaction) {
    const id = interaction.customId;
    if (!id.startsWith(PREFIJO)) return false;
    const pagina = paginaDeId(PAGINAS, id);
    if (id === `${PREFIJO}home`) await mostrarHome(interaction);
    else if (pagina !== null) await mostrarHome(interaction, "", pagina);
    else if (id === `${PREFIJO}nuevo`) await interaction.showModal(modalNuevo());
    else if (id === `${PREFIJO}ajustes`) await interaction.showModal(modalAjustes(interaction.guildId));
    else {
        const borrar = new RegExp(`^${PREFIJO_BORRAR}(\\d+)_p_(\\d+)$`).exec(id);
        const confirmar = new RegExp(`^${PREFIJO_CONFIRMAR}(\\d+)_p_(\\d+)$`).exec(id);
        const cancelar = new RegExp(`^${PREFIJO_CANCELAR}(\\d+)_p_(\\d+)$`).exec(id);
        if (borrar) await pedirConfirmarBorrar(interaction, borrar[1], Number(borrar[2]));
        else if (confirmar) await confirmarBorrar(interaction, confirmar[1], Number(confirmar[2]));
        else if (cancelar) await mostrarHome(interaction, "❌ No se ha borrado nada.", Number(cancelar[2]));
        else return false;
    }
    return true;
}

/** Formularios de 📅 Calendario. */
async function handleCalendarioModal(interaction) {
    if (interaction.customId === `${PREFIJO}nuevo_modal`) await guardarNuevo(interaction);
    else if (interaction.customId === `${PREFIJO}ajustes_modal`) await guardarAjustes(interaction);
    else return false;
    return true;
}

/** Borrar un evento propio desde el desplegable de mensajes anteriores al cambio de filas. */
async function handleCalendarioSelect(interaction) {
    if (interaction.customId !== `${PREFIJO}borrar`) return false;
    const e = calendario.borrarManual(interaction.guildId, interaction.values[0]);
    if (e) auditar(interaction, "calendario.borrar", { id: e.id, titulo: e.titulo });
    await mostrarHome(interaction, e ? `🗑️ Borrado «${corto(e.titulo, 80)}».` : "Ese evento ya no existe.");
    return true;
}

module.exports = {
    PREFIJO,
    PAGINAS,
    PREFIJO_BORRAR,
    buildHome,
    handleCalendarioButton,
    handleCalendarioModal,
    handleCalendarioSelect,
};
