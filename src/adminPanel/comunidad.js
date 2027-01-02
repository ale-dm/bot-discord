// Panel admin → ⚙️ Config Global → 📣 Comunidad (#427, #435, #428 y #1357): los canales de las felicitaciones de
// cumpleaños, de la bienvenida con su texto y del buzón de sugerencias, y la revisión de las sugerencias pendientes
// (aceptarlas o descartarlas con un motivo opcional; quien las envió lo recibe por DM y la decisión queda en la
// auditoría). El botón 🎫 Tickets lleva a adminPanel/tickets.js. La presentación en filas vive en comunidadVista.js.
const guildSettings = require("../systems/guildSettings");
const sugerencias = require("../systems/sugerencias");
const bienvenida = require("../systems/bienvenida");
const { repintar, avisarResultado } = require("../paneles/sugerencia");
const { modalConCampos, simpleModal, canalElegido, auditar } = require("./common");
const { createLogger } = require("../core/logger");
const { paginaDeId } = require("../paneles/menuPaginado");
const { responderPantallaAdmin, responderFormulario } = require("./pantallaAdmin");
const { PAGINAS_REVISAR, PREFIJO_VER, buildComunidadHome, buildRevisar, buildDetalle, paginaDeSugerencia } = require("./comunidadVista");

const log = createLogger("PanelAdmin");
const gremioDe = (interaction) => interaction.guild?.name || "";

/** Los ajustes que son solo un canal: su clave, su formulario y lo que se dice al guardarlos. */
const AJUSTES_CANAL = {
    cumple: {
        clave: "avisos.cumple_channel_id",
        titulo: "Cumpleaños",
        etiqueta: "Canal de felicitaciones",
        accion: "comunidad.cumple",
        con: (c) => `✅ Las felicitaciones saldrán en <#${c}>.`,
        sin: "🔕 Ya no se felicita.",
        actual: (cfg) => cfg.avisos.cumple_channel_id,
    },
    buzon: {
        clave: "sugerencias.canal_id",
        titulo: "Buzón de sugerencias",
        etiqueta: "Canal de las sugerencias",
        accion: "comunidad.buzon",
        con: (c) => `✅ Las sugerencias irán a <#${c}>.`,
        sin: "🔕 El buzón queda sin canal.",
        actual: (cfg) => cfg.sugerencias.canal_id,
    },
};

async function mostrarHome(interaction, aviso = "") {
    await responderPantallaAdmin(interaction, () => buildComunidadHome(interaction.guildId, { aviso, gremio: gremioDe(interaction) }), {
        edicion: true,
    });
}

async function mostrarRevisar(interaction, aviso = "", pagina = 0) {
    await responderPantallaAdmin(interaction, () => buildRevisar(interaction.guildId, aviso, pagina, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });
}

/** Abre el formulario de un ajuste de canal o el de la bienvenida (canal y texto). */
async function abrirFormulario(interaction, ajuste) {
    const cfg = guildSettings.getSettings(interaction.guildId);
    const canal = (id, etiqueta, valor) => ({ id, label: etiqueta, tipo: "canal", required: false, valor: valor || "" });
    if (ajuste === "bienvenida") {
        await interaction.showModal(
            modalConCampos("paneladmin_com_bienvenida_modal", "Bienvenida", [
                canal("canal", "Canal de bienvenida", cfg.bienvenida.canal_id),
                {
                    id: "texto",
                    label: "Texto ({usuario} y {miembros})",
                    paragraph: true,
                    required: false,
                    maxLength: bienvenida.MAX_TEXTO,
                    placeholder: "Vacío = el texto por defecto",
                    value: cfg.bienvenida.texto || "",
                },
            ]),
        );
        return;
    }
    const a = AJUSTES_CANAL[ajuste];
    await interaction.showModal(modalConCampos(`paneladmin_com_${ajuste}_modal`, a.titulo, [canal("canal", a.etiqueta, a.actual(cfg))]));
}

/** La respuesta a una sugerencia ya resuelta: vuelve a su página de la lista con el aviso de siempre. */
async function avisarYaResuelta(interaction, sugerencia) {
    const pagina = sugerencia ? paginaDeSugerencia(interaction.guildId, sugerencia) : 0;
    await mostrarRevisar(interaction, "Esa sugerencia ya está resuelta.", pagina);
}

async function handleComunidadButton(interaction) {
    const id = interaction.customId;
    if (id === "paneladmin_com_home") {
        await mostrarHome(interaction);
        return true;
    }
    const ajuste = id.replace(/^paneladmin_com_/, "");
    if (ajuste === "bienvenida" || AJUSTES_CANAL[ajuste]) {
        await abrirFormulario(interaction, ajuste);
        return true;
    }
    if (id === "paneladmin_com_revisar") {
        await mostrarRevisar(interaction, "", 0);
        return true;
    }
    const paginaRevisar = paginaDeId(PAGINAS_REVISAR, id);
    if (paginaRevisar !== null) {
        await mostrarRevisar(interaction, "", paginaRevisar);
        return true;
    }
    const ver = new RegExp(`^${PREFIJO_VER}(\\d+)$`).exec(id);
    if (ver) {
        const s = sugerencias.obtener(ver[1]);
        if (!s || s.estado !== "pendiente") await avisarYaResuelta(interaction, s);
        else
            await responderPantallaAdmin(interaction, () => buildDetalle(s, { gremio: gremioDe(interaction) }), {
                edicion: true,
            });
        return true;
    }
    // paneladmin_com_sug_{aceptada|descartada}_{id}: el formulario del motivo (opcional).
    const m = /^paneladmin_com_sug_(aceptada|descartada)_(\d+)$/.exec(id);
    if (!m) return false;
    const s = sugerencias.obtener(m[2]);
    if (!s || s.estado !== "pendiente") {
        await avisarYaResuelta(interaction, s);
        return true;
    }
    await interaction.showModal(
        simpleModal(`paneladmin_com_sugmodal_${m[1]}_${m[2]}`, m[1] === "aceptada" ? "Aceptar sugerencia" : "Descartar sugerencia", [
            { id: "motivo", label: "Motivo (opcional)", paragraph: true, required: false, maxLength: sugerencias.MAX_MOTIVO },
        ]),
    );
    return true;
}

async function handleComunidadStringSelect(interaction) {
    if (interaction.customId !== "paneladmin_com_sug_sel") return false;
    const s = sugerencias.obtener(interaction.values[0]);
    if (!s || s.estado !== "pendiente") {
        await avisarYaResuelta(interaction, s);
        return true;
    }
    await responderPantallaAdmin(interaction, () => buildDetalle(s, { gremio: gremioDe(interaction) }), { edicion: true });
    return true;
}

/** Guarda el canal de un ajuste, lo deja en la auditoría y repinta el panel. */
async function guardarCanal(interaction, a) {
    const canal = canalElegido(interaction.fields, "canal");
    guildSettings.setSetting(interaction.guildId, a.clave, canal);
    auditar(interaction, a.accion, { canal: canal || null });
    const aviso = canal ? a.con(canal) : a.sin;
    await responderFormulario(interaction, () => buildComunidadHome(interaction.guildId, { aviso, gremio: gremioDe(interaction) }));
}

/** La decisión de un admin sobre una sugerencia: se guarda, se repinta su mensaje, se avisa al autor y queda en la auditoría. */
async function decidirSugerencia(interaction, estado, id) {
    const guildId = interaction.guildId;
    const r = sugerencias.resolver(id, estado, interaction.user.id, interaction.fields.getTextInputValue("motivo"));
    if (!r.ok) {
        const s = sugerencias.obtener(id);
        const pagina = s ? paginaDeSugerencia(guildId, s) : 0;
        return responderFormulario(interaction, () => buildRevisar(guildId, r.mensaje, pagina, { gremio: gremioDe(interaction) }));
    }
    const s = r.sugerencia;
    auditar(interaction, `sugerencia.${estado === "aceptada" ? "aceptar" : "descartar"}`, { id: s.id, autor: s.userId, motivo: s.motivo });
    log.info(`Sugerencia ${s.id} ${estado} por ${interaction.user.tag}`);
    await repintar(interaction.client, s);
    const avisado = await avisarResultado(interaction.client, s);
    const aviso = `${estado === "aceptada" ? "✅" : "❌"} Sugerencia #${s.id} ${estado}${avisado ? " y avisada por DM" : " (sin DM: lo tiene cerrado o apagado)"}.`;
    const pagina = paginaDeSugerencia(guildId, s);
    return responderFormulario(interaction, () => buildRevisar(guildId, aviso, pagina, { gremio: gremioDe(interaction) }));
}

async function handleComunidadModal(interaction) {
    const id = interaction.customId;
    const guildId = interaction.guildId;
    for (const [ajuste, a] of Object.entries(AJUSTES_CANAL)) {
        if (id !== `paneladmin_com_${ajuste}_modal`) continue;
        await guardarCanal(interaction, a);
        return true;
    }
    if (id === "paneladmin_com_bienvenida_modal") {
        const canal = canalElegido(interaction.fields, "canal");
        const texto = interaction.fields.getTextInputValue("texto").trim();
        guildSettings.setManySettings(guildId, { "bienvenida.canal_id": canal, "bienvenida.texto": texto });
        auditar(interaction, "comunidad.bienvenida", { canal: canal || null, texto: texto || null });
        const aviso = canal ? `✅ Bienvenida en <#${canal}>.` : "🔕 Ya no se da la bienvenida.";
        await responderFormulario(interaction, () => buildComunidadHome(guildId, { aviso, gremio: gremioDe(interaction) }));
        return true;
    }
    const m = /^paneladmin_com_sugmodal_(aceptada|descartada)_(\d+)$/.exec(id);
    if (!m) return false;
    await decidirSugerencia(interaction, m[1], m[2]);
    return true;
}

module.exports = {
    buildComunidadHome,
    buildRevisar,
    buildDetalle,
    handleComunidadButton,
    handleComunidadStringSelect,
    handleComunidadModal,
};
