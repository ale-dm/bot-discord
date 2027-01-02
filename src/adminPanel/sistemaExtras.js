// Panel admin → 🩺 Sistema, lo de administración del propio bot: 💾 copias de seguridad (#417), 🕒 tareas programadas con su
// última ejecución y lanzarlas a mano (#420, #421) y ✉️ mensajes programados (#424), en filas V2 (#1366). Conserva ids,
// permisos, reglas y auditoría; las vistas están en sistemaExtrasVistas.js.
const { MessageFlags, AttachmentBuilder } = require("discord.js");
const backups = require("../systems/backups");
const programados = require("../systems/mensajesProgramados");
const tareas = require("../core/tareasRegistro");
const { createLogger } = require("../core/logger");
const { auditar } = require("./common");
const { COLOR_AVISO, COLOR_ERROR, responderPantallaAdmin, cuerpoEdicion } = require("./pantallaAdmin");
const {
    ID_COPIAS,
    ID_COPIA_HACER,
    ID_COPIA_CONFIRMAR,
    ID_TAREAS,
    ID_MSGS,
    kb,
    gremioDe,
    resultadoCopia,
    buildConfirmarCopia,
    buildCopias,
    buildTareas,
    buildConfirmarTarea,
    resultadoTarea,
    tareaNoExiste,
    buildMensajes,
    resultadoMensajeNoPendiente,
    buildConfirmarCancelarMensaje,
} = require("./sistemaExtrasVistas");

const log = createLogger("Sistema");
const BOM = String.fromCharCode(0xfeff); // para que Excel abra bien los acentos

async function hacerCopiaAhora(interaction) {
    const gremio = gremioDe(interaction);
    await interaction.deferUpdate();
    const sustituye = backups.hayCopiaDeHoy();
    let payload;
    try {
        const r = await backups.hacerBackup();
        auditar(interaction, "backup.manual", { fichero: r.fichero, bytes: r.bytes, ms: r.ms, sustituida: sustituye, integra: r.integra });
        payload = r.integra
            ? resultadoCopia({ titulo: "✅ Copia hecha", detalle: `Copia \`${r.fichero}\` hecha (${kb(r.bytes)}, ${r.ms} ms).`, gremio })
            : resultadoCopia({
                  titulo: "❌ La copia no pasó la comprobación",
                  detalle: `Se descartó (${String(r.motivo).slice(0, 200)}). Las anteriores se conservan.`,
                  color: COLOR_ERROR,
                  gremio,
              });
    } catch (e) {
        log.warn(`La copia manual de ${interaction.user.tag} falló: ${e.message}`);
        payload = resultadoCopia({
            titulo: "❌ No se pudo hacer la copia",
            detalle: String(e.message || e).slice(0, 200),
            color: COLOR_ERROR,
            gremio,
        });
    }
    await interaction.editReply(cuerpoEdicion(payload));
    return true;
}

async function lanzarTarea(interaction, indice) {
    const gremio = gremioDe(interaction);
    const t = tareas.listar().find((x) => x.indice === indice);
    if (!t) {
        await responderPantallaAdmin(interaction, () => tareaNoExiste(gremio), { edicion: true });
        return true;
    }
    await interaction.deferUpdate();
    const r = await tareas.lanzar(indice);
    if (r.estado === "en_curso") {
        const payload = resultadoTarea({
            titulo: "⏳ Esa tarea ya está en marcha",
            detalle: `**${t.nombre}** ya está en marcha: espera a que termine.`,
            color: COLOR_AVISO,
            gremio,
        });
        await interaction.editReply(cuerpoEdicion(payload));
        return true;
    }
    auditar(interaction, "tarea.manual", { tarea: t.nombre });
    const despues = tareas.listar().find((x) => x.indice === indice);
    const fallo = despues?.ultima && !despues.ultima.ok;
    const payload = fallo
        ? resultadoTarea({
              titulo: "❌ La tarea falló",
              detalle: `**${t.nombre}**: ${String(despues.ultima.error ?? "").slice(0, 1500)}`,
              color: COLOR_ERROR,
              gremio,
          })
        : resultadoTarea({ titulo: "✅ Tarea lanzada", detalle: `**${t.nombre}** lanzada.`, gremio });
    await interaction.editReply(cuerpoEdicion(payload));
    return true;
}

/** 📄 El registro de tareas como CSV (`;`, con BOM para Excel). */
function csvDeTareas() {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const filas = tareas
        .listar()
        .map((t) =>
            [
                esc(t.nombre),
                esc(t.expr),
                esc(t.ultima ? new Date(t.ultima.inicio).toISOString() : "sin ejecutar"),
                esc(t.ultima ? (t.ultima.ok ? "OK" : "ERROR") : ""),
                t.ultima ? t.ultima.ms : "",
                esc(t.ultima?.error),
            ].join(";"),
        );
    return BOM + `${["tarea;horario;ultima_ejecucion;resultado;ms;error", ...filas].join("\n")}\n`;
}

async function mostrarConfirmacionCancelar(interaction, id) {
    const gremio = gremioDe(interaction);
    const m = programados.listarPendientes(interaction.guildId).find((x) => x.id === Number(id));
    await responderPantallaAdmin(
        interaction,
        () => (m ? buildConfirmarCancelarMensaje(m, { gremio }) : resultadoMensajeNoPendiente(gremio)),
        { edicion: true },
    );
}

async function cancelarMensaje(interaction, id) {
    const gremio = gremioDe(interaction);
    const r = programados.cancelar(Number(id), interaction.guildId);
    if (!r) {
        await responderPantallaAdmin(interaction, () => resultadoMensajeNoPendiente(gremio), { edicion: true });
        return;
    }
    auditar(interaction, "mensaje.cancelado", { id: r.id, destinatario: r.destinoId, caracteres: r.caracteres });
    await responderPantallaAdmin(interaction, () => buildMensajes(interaction.guildId, `🗑️ Mensaje #${r.id} cancelado.`, 0, { gremio }), {
        edicion: true,
    });
}

// Botones que solo cambian de vista: id → vista.
const VISTAS = [
    [(id) => id === ID_COPIAS, (id, i) => buildCopias("", false, { gremio: gremioDe(i) })],
    [(id) => id === ID_COPIA_HACER && backups.hayCopiaDeHoy(), (id, i) => buildConfirmarCopia(gremioDe(i))],
    [(id) => id === ID_TAREAS, (id, i) => buildTareas(0, "", { gremio: gremioDe(i) })],
    [(id) => /^paneladmin_sis_tareas_p\d+$/.test(id), (id, i) => buildTareas(Number(/(\d+)$/.exec(id)[1]), "", { gremio: gremioDe(i) })],
    [(id) => id === ID_MSGS, (id, i) => buildMensajes(i.guildId, "", 0, { gremio: gremioDe(i) })],
    [
        (id) => /^paneladmin_sis_msgs_p\d+$/.test(id),
        (id, i) => buildMensajes(i.guildId, "", Number(/(\d+)$/.exec(id)[1]), { gremio: gremioDe(i) }),
    ],
];

async function mostrarConfirmacionTarea(interaction, indice) {
    const gremio = gremioDe(interaction);
    const t = tareas.listar().find((x) => x.indice === indice);
    await responderPantallaAdmin(interaction, () => (t ? buildConfirmarTarea(t, { gremio }) : tareaNoExiste(gremio)), {
        edicion: true,
    });
}

async function handleExtrasButton(interaction) {
    const id = interaction.customId;
    const vista = VISTAS.find(([encaja]) => encaja(id));
    if (vista) {
        await responderPantallaAdmin(interaction, () => vista[1](id, interaction), { edicion: true });
        return true;
    }
    if (id === ID_COPIA_HACER || id === ID_COPIA_CONFIRMAR) return hacerCopiaAhora(interaction);
    if (id === "paneladmin_sis_tareas_csv") {
        const fichero = new AttachmentBuilder(Buffer.from(csvDeTareas(), "utf8"), { name: "tareas.csv" });
        await interaction.reply({ content: "📄 El registro de tareas:", files: [fichero], flags: MessageFlags.Ephemeral });
        return true;
    }
    const selTarea = /^paneladmin_sis_tarea_sel_(\d+)$/.exec(id);
    if (selTarea) {
        await mostrarConfirmacionTarea(interaction, Number(selTarea[1]));
        return true;
    }
    const lanzar = /^paneladmin_sis_tarea_ok_(\d+)$/.exec(id);
    if (lanzar) return lanzarTarea(interaction, Number(lanzar[1]));
    const confirmarCancelar = /^paneladmin_sis_msgs_cancelar_ok_(\d+)$/.exec(id);
    if (confirmarCancelar) {
        await cancelarMensaje(interaction, Number(confirmarCancelar[1]));
        return true;
    }
    const cancelar = /^paneladmin_sis_msgs_cancelar_(\d+)$/.exec(id);
    if (cancelar) {
        await mostrarConfirmacionCancelar(interaction, Number(cancelar[1]));
        return true;
    }
    return false;
}

async function handleExtrasSelect(interaction) {
    const id = interaction.customId;
    if (id === "paneladmin_sis_tarea_sel") {
        await mostrarConfirmacionTarea(interaction, Number(interaction.values[0]));
        return true;
    }
    if (id === "paneladmin_sis_msgs_cancelar") {
        await mostrarConfirmacionCancelar(interaction, Number(interaction.values[0]));
        return true;
    }
    return false;
}

module.exports = { buildCopias, buildTareas, buildMensajes, csvDeTareas, handleExtrasButton, handleExtrasSelect };
