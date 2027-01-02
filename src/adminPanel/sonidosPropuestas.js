// 📥 /paneladmin → 🔊 Sonidos → Propuestas (#637 y #1367): escuchar, aprobar o rechazar lo que proponen los demás,
// en V2 por filas. Conserva ids, reglas, DM y menciones seguras; las vistas están en sonidosPropuestasVista.js.
const fs = require("fs");
const { MessageFlags } = require("discord.js");
const propuestas = require("../systems/sonidos/propuestas");
const { intentarDm } = require("../systems/avisosDm");
const { createLogger } = require("../core/logger");
const { COLOR_ERROR, COLOR_EXITO, responderPantallaAdmin } = require("./pantallaAdmin");
const { buildResultadoSonidos, limpio } = require("./sonidosComunVista");
const { ID_PROPUESTAS, PAGINAS_PROPUESTAS, VOLVER_PROPUESTAS, buildPropuestas, buildPropuesta } = require("./sonidosPropuestasVista");

const log = createLogger("PanelAdmin").child("Sonidos");
const gremioDe = (interaction) => interaction.guild?.name || "";
const volverPropuestas = { volverId: ID_PROPUESTAS, volverEtiqueta: VOLVER_PROPUESTAS };

const resultado = (interaction, { titulo, detalle = "", color = COLOR_EXITO }) =>
    buildResultadoSonidos({ titulo, detalle, color, gremio: gremioDe(interaction), ...volverPropuestas });

const noPendiente = (interaction) =>
    responderPantallaAdmin(
        interaction,
        () =>
            resultado(interaction, {
                titulo: "❌ Esa propuesta ya no está pendiente",
                detalle: "Puede que ya se haya aprobado o rechazado.",
                color: COLOR_ERROR,
            }),
        { edicion: true },
    );

const mostrarLista = (interaction, aviso = "", pagina = 0) =>
    responderPantallaAdmin(interaction, () => buildPropuestas(interaction.guildId, aviso, pagina, { gremio: gremioDe(interaction) }), {
        edicion: true,
    });

const mostrarDetalle = (interaction, p) =>
    responderPantallaAdmin(interaction, () => buildPropuesta(p, { gremio: gremioDe(interaction) }), { edicion: true });

/** Aprueba o rechaza, repinta la lista y se lo cuenta por DM a quien la propuso. */
async function decidir(interaction, accion, id) {
    const guildId = interaction.guildId;
    const aprobada = accion === "ok";
    const r = aprobada ? propuestas.aprobar(guildId, id) : propuestas.rechazar(guildId, id);
    if (!r.ok) {
        if (/archivo/i.test(r.motivo || "")) {
            await responderPantallaAdmin(
                interaction,
                () =>
                    resultado(interaction, {
                        titulo: "❌ No se pudo aprobar la propuesta",
                        detalle: r.motivo,
                        color: COLOR_ERROR,
                    }),
                { edicion: true },
            );
        } else await noPendiente(interaction);
        return;
    }
    const { nombre, userId } = r.propuesta;
    log.info(`${interaction.user.tag} ${aprobada ? "aprobó" : "rechazó"} el sonido «${nombre}» en ${guildId}`);
    await mostrarLista(interaction, aprobada ? `✅ **${limpio(nombre)}** ya sale en /sonidos.` : `🗑️ Rechazado **${limpio(nombre)}**.`);
    const servidor = interaction.guild?.name ?? "el servidor";
    await intentarDm(interaction.client, userId, {
        content: aprobada
            ? `✅ Han aprobado tu sonido **${nombre}** en ${servidor}: ya está en /sonidos.`
            : `❌ No han aprobado tu sonido **${nombre}** en ${servidor}.`,
        allowedMentions: { parse: [] },
    });
}

/** Adjunta el fichero de la propuesta para escucharlo sin que suene en ningún canal. */
async function escuchar(interaction, id) {
    const p = propuestas.obtener(interaction.guildId, id);
    if (!p) return noPendiente(interaction);
    const ruta = propuestas.rutaDe(p);
    if (!fs.existsSync(ruta)) {
        await responderPantallaAdmin(
            interaction,
            () =>
                resultado(interaction, {
                    titulo: "❌ No se pudo escuchar la propuesta",
                    detalle: "No encuentro su archivo: recházala o vuelve a revisarla.",
                    color: COLOR_ERROR,
                }),
            { edicion: true },
        );
        return;
    }
    await interaction.reply({ files: [ruta], flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
}

/** Los botones de las propuestas. Devuelve true si era uno de ellos. */
async function handlePropuestasButton(interaction) {
    const id = interaction.customId;
    if (id === ID_PROPUESTAS) {
        await mostrarLista(interaction);
        return true;
    }
    const pagina = /^paneladmin_sonidos_prop_p_(\d+)$/.exec(id);
    if (pagina) {
        await mostrarLista(interaction, "", Number(pagina[1]));
        return true;
    }
    const ver = /^paneladmin_sonidos_prop_ver_(\d+)$/.exec(id);
    if (ver) {
        const p = propuestas.obtener(interaction.guildId, ver[1]);
        if (!p) await noPendiente(interaction);
        else await mostrarDetalle(interaction, p);
        return true;
    }
    const m = /^paneladmin_sonidos_prop_(oir|ok|no)_(\d+)$/.exec(id);
    if (!m) return false;
    if (m[1] === "oir") await escuchar(interaction, m[2]);
    else await decidir(interaction, m[1], m[2]);
    return true;
}

/** El menú de la lista de antes (sigue funcionando en V2). Devuelve true si era suyo. */
async function handlePropuestasSelect(interaction) {
    if (interaction.customId !== "paneladmin_sonidos_prop_select") return false;
    const p = propuestas.obtener(interaction.guildId, interaction.values[0]);
    if (!p) await noPendiente(interaction);
    else await mostrarDetalle(interaction, p);
    return true;
}

module.exports = {
    ID_PROPUESTAS,
    PAGINAS_PROPUESTAS,
    buildPropuestas,
    handlePropuestasButton,
    handlePropuestasSelect,
};
