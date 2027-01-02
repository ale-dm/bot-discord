// ⚙️ Config Global → 🗳️ Elecciones: abrir unas elecciones a la presidencia, cerrar ya la fase en curso, cancelarlas (o
// destituir al presidente) y los ajustes: canal del panel, rol y categoría del presidente, duraciones, límites de sus poderes,
// reelección y reinicio automático. Lo destructivo pide confirmación y todo se audita (familia `elecciones`). La
// presentación V2 vive en eleccionesVista.js.
const { ChannelType } = require("discord.js");
const { ajustes: reglas, repo } = require("../systems/elecciones");
const envios = require("../discord/envios/elecciones");
const adminAudit = require("../systems/adminAudit");
const { guardarAuditado } = require("./settings/guardar");
const { modalConCampos, SI_NO, canalElegido, rolElegido } = require("./common");
const { responderPantallaAdmin, responderFormulario } = require("./pantallaAdmin");
const { PREFIJO, CONFIRMAR, buildEleccionesHome, buildConfirmarEleccion } = require("./eleccionesVista");

const gremioDe = (interaction) => interaction.guild?.name || "";

/** Compatibilidad con la firma de siempre: (guildId, aviso). */
const buildHome = (guildId, aviso = "", opciones = {}) => buildEleccionesHome(guildId, { aviso, ...opciones });

function modalCanales(a) {
    return modalConCampos(`${PREFIJO}canales_modal`, "Canal, rol y categoría", [
        { id: "canal", label: "Canal donde se publica el panel", tipo: "canal", required: false, valor: a.canal },
        { id: "rol", label: "Rol del presidente (vacío = ninguno)", tipo: "rol", required: false, valor: a.rolPresidente },
        {
            id: "categoria",
            label: "Categoría de sus canales (vacío = no crea)",
            tipo: "canal",
            tiposCanal: [ChannelType.GuildCategory],
            required: false,
            valor: a.categoria,
        },
    ]);
}

function modalDuraciones(a) {
    const campo = (fase, label) => ({ id: fase, label, value: String(a.dias[fase]), maxLength: 6 });
    return modalConCampos(`${PREFIJO}duraciones_modal`, "Duración de cada fase (días)", [
        campo("inscripcion", "Inscripción de candidatos"),
        campo("primarias", "Primarias"),
        campo("programas", "Programas electorales"),
        campo("generales", "Elecciones generales"),
        campo("mandato", "Mandato del presidente"),
    ]);
}

function modalLimites(a) {
    const campo = (id, valor) => ({ id, label: reglas.LIMITES[id].nombre, value: String(valor), maxLength: 4 });
    return modalConCampos(`${PREFIJO}limites_modal`, "Límites", [
        campo("antiguedad_dias", a.antiguedadDias),
        campo("max_canales", a.maxCanales),
        campo("max_sancion_min", a.maxSancionMin),
        campo("cooldown_min", a.cooldownMin),
    ]);
}

function modalReglas(a) {
    return modalConCampos(`${PREFIJO}reglas_modal`, "Reelección y reinicio", [
        {
            id: "reeleccion",
            label: "¿El presidente puede volver a presentarse?",
            tipo: "radio",
            opciones: SI_NO,
            valor: a.reeleccion ? "si" : "no",
        },
        { id: "auto", label: "¿Abrir otras al acabar el mandato?", tipo: "radio", opciones: SI_NO, valor: a.autoReiniciar ? "si" : "no" },
    ]);
}

async function mostrarHome(interaction, aviso = "") {
    await responderPantallaAdmin(interaction, () => buildEleccionesHome(interaction.guildId, { aviso, gremio: gremioDe(interaction) }), {
        edicion: true,
    });
}

const avisoHome = (interaction, aviso) =>
    responderFormulario(interaction, () => buildEleccionesHome(interaction.guildId, { aviso, gremio: gremioDe(interaction) }));

/** Las acciones sobre la elección en marcha, ya confirmadas. Pueden tardar (anuncios, DM): primero se reconoce el botón. */
async function ejecutar(interaction, accion) {
    const { client, guildId, user } = interaction;
    const gremio = gremioDe(interaction);
    await responderPantallaAdmin(
        interaction,
        async () => {
            let r;
            if (accion === "abrir") r = await envios.abrirYPublicar(client, guildId, user.id);
            else if (accion === "adelantar") r = await envios.adelantarFase(client, guildId, user.id);
            else r = await envios.cancelar(client, guildId, user.id);
            if (r.ok && accion === "abrir")
                adminAudit.logAdminAction({
                    guildId,
                    actorId: user.id,
                    action: "elecciones.abrir",
                    details: { eleccionId: r.eleccion.id },
                });
            const hecho = { abrir: "🗳️ Elecciones abiertas.", adelantar: "⏭️ Fase cerrada.", cancelar: "✖️ Hecho." }[accion] || "✅ Hecho.";
            const aviso = r.ok ? `${hecho}${r.aviso ? ` ⚠️ ${r.aviso}` : ""}` : `❌ ${r.motivo}`;
            return buildEleccionesHome(guildId, { aviso, gremio });
        },
        { edicion: true },
    );
}

async function republicar(interaction) {
    const { client, guildId } = interaction;
    const gremio = gremioDe(interaction);
    await responderPantallaAdmin(
        interaction,
        async () => {
            const eleccion = repo.activa(guildId);
            const canal = reglas.ajustes(guildId).canal;
            if (!eleccion || !canal) return buildEleccionesHome(guildId, { aviso: "❌ No hay elecciones o falta el canal.", gremio });
            const r = await envios.publicar(client, { ...eleccion, channelId: canal }).catch((e) => ({ ok: false, motivo: e.message }));
            return buildEleccionesHome(guildId, { aviso: r.ok ? "📌 Panel publicado." : `❌ ${r.motivo}`, gremio });
        },
        { edicion: true },
    );
}

/** Botones de 🗳️ Elecciones. Devuelve false si no es suyo. */
async function handleEleccionesButton(interaction) {
    const id = interaction.customId;
    if (!id.startsWith(PREFIJO)) return false;
    const accion = id.slice(PREFIJO.length);
    const a = reglas.ajustes(interaction.guildId);
    const modales = { canales: modalCanales, duraciones: modalDuraciones, limites: modalLimites, reglas: modalReglas };
    if (accion === "home") await mostrarHome(interaction);
    else if (modales[accion]) await interaction.showModal(modales[accion](a));
    else if (accion === "abrir") await ejecutar(interaction, "abrir");
    else if (accion === "republicar") await republicar(interaction);
    else if (accion.startsWith("confirmar_") && CONFIRMAR[accion.slice(10)])
        await responderPantallaAdmin(interaction, () => buildConfirmarEleccion(accion.slice(10), gremioDe(interaction)), { edicion: true });
    else if (accion.startsWith("si_") && CONFIRMAR[accion.slice(3)]) await ejecutar(interaction, accion.slice(3));
    else return false;
    return true;
}

function valoresDelModal(interaction) {
    const campo = (x) => interaction.fields.getTextInputValue(x);
    switch (interaction.customId.slice(PREFIJO.length)) {
        case "canales_modal":
            return {
                ok: true,
                valores: {
                    canal: canalElegido(interaction.fields, "canal"),
                    rol_presidente: rolElegido(interaction.fields, "rol"),
                    categoria_presidente: canalElegido(interaction.fields, "categoria"),
                },
            };
        case "duraciones_modal":
            return reglas.validarDuraciones(Object.fromEntries(Object.keys(reglas.AJUSTE_DURACION).map((f) => [f, campo(f)])));
        case "limites_modal":
            return reglas.validarLimites(Object.fromEntries(Object.keys(reglas.LIMITES).map((k) => [k, campo(k)])));
        case "reglas_modal":
            return {
                ok: true,
                valores: {
                    reeleccion: interaction.fields.getRadioGroup("reeleccion") === "si",
                    auto_reiniciar: interaction.fields.getRadioGroup("auto") === "si",
                },
            };
        default:
            return null;
    }
}

/** Formularios de 🗳️ Elecciones. */
async function handleEleccionesModal(interaction) {
    if (!interaction.customId.startsWith(PREFIJO)) return false;
    const r = valoresDelModal(interaction);
    if (!r) return false;
    if (!r.ok) {
        await avisoHome(interaction, `❌ ${r.motivo}`);
        return true;
    }
    const valores = Object.fromEntries(Object.entries(r.valores).map(([k, v]) => [`elecciones.${k}`, v]));
    guardarAuditado(interaction.guildId, interaction.user.id, "elecciones.ajustes", valores);
    await avisoHome(interaction, "✅ Ajustes guardados.");
    return true;
}

module.exports = { PREFIJO, buildHome, handleEleccionesButton, handleEleccionesModal };
