// ⚙️ Config Global → ⚠️ Moderación (#542): los ajustes (rol de staff, canal de log, caducidad y umbrales), quién tiene strikes
// vigentes, y consultar el historial de una persona para retirar un strike o limpiarlos todos (con confirmación). Todo cambio
// se audita (familia `moderacion`). Avisar se hace con /avisar; aquí solo se consulta y se corrige.
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const moderacion = require("../systems/moderacion");
const guildSettings = require("../systems/guildSettings");
const { modalConCampos, usuarioElegido, rolElegido, canalElegido, auditar } = require("./common");
const { ts, recortar: corto } = require("../core/formato");
const { responderAlOrigen } = require("../discord/respuestas");
const { paginaDeListaPorTexto, filaPaginas, paginaDeId } = require("../paneles/menuPaginado");
const { pantallaConfirmacionAdmin } = require("./pantallaAdmin");

const gremioDe = (interaction) => interaction.guild?.name || "";

const PREFIJO = "paneladmin_mod_";
const PAGINAS_MOD_HOME = "paneladmin_mod_home_p_";
const COLOR = 0xe67e22;
const PRESUPUESTO_HOME = 900; // el valor de un campo clásico no puede pasar de 1024 caracteres
const PRESUPUESTO_PERSONA = 3300;
const ICONO = { vigente: "🟠", caducado: "⚪", retirado: "✖️" };

const lineaStrike = (s) => `${ICONO[s.situacion]} **#${s.id}** · ${ts(s.creado, "d")} · por <@${s.staffId}> · ${corto(s.motivo, 120)}`;
const opcionStrike = (s) => ({ label: corto(`#${s.id} · ${s.motivo}`, 100), value: String(s.id) });
const lineaPersonaConStrikes = (c) => `<@${c.userId}> · **${c.n}**`;

/** La pantalla: ajustes y quién tiene strikes vigentes. */
function buildHome(guildId, aviso = "", pagina = 0) {
    const a = moderacion.ajustes(guildId);
    const con = moderacion.conStrikes(guildId, Date.now(), 1000);
    const pag = paginaDeListaPorTexto(con, pagina, {
        tamano: 200,
        presupuesto: PRESUPUESTO_HOME,
        costeDe: (c) => lineaPersonaConStrikes(c).length + 1,
    });
    const embed = new EmbedBuilder()
        .setTitle("⚠️ Moderación")
        .setColor(COLOR)
        .setDescription(
            (aviso ? `${aviso}\n\n` : "") +
                "El staff avisa con `/avisar`: al avisado le llega un DM y suma un strike. Al cruzar un umbral se avisa a los " +
                "admins con la medida sugerida, pero **el bot no sanciona solo**.",
        )
        .addFields(
            {
                name: "Ajustes",
                value:
                    `Rol de staff: ${a.staffRol ? `<@&${a.staffRol}>` : "ninguno (solo Moderar miembros y admins)"}\n` +
                    `Canal de log: ${a.canalLog ? `<#${a.canalLog}>` : "ninguno"}\n` +
                    `Caducidad: **${a.caducidadDias}** días por strike`,
                inline: true,
            },
            { name: "Umbrales", value: a.umbrales.map((u) => `**${u.n}** → ${u.texto}`).join("\n"), inline: true },
            {
                name: "Con strikes vigentes",
                value: pag.items.length ? pag.items.map(lineaPersonaConStrikes).join("\n") : "Nadie.",
            },
        );
    if (pag.paginas > 1) embed.setFooter({ text: `Página ${pag.pagina + 1}/${pag.paginas}` });
    const fila = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`${PREFIJO}consultar`).setLabel("🔎 Consultar a alguien").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(`${PREFIJO}ajustes`).setLabel("📏 Umbrales y caducidad").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`${PREFIJO}staff`).setLabel("🛡️ Staff y canal").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("paneladmin_cfg_home").setLabel("⚙️ Config Global").setStyle(ButtonStyle.Secondary),
    );
    const paginas = filaPaginas(PAGINAS_MOD_HOME, pag);
    return { content: "", embeds: [embed], components: paginas ? [fila, paginas] : [fila], allowedMentions: { parse: [] } };
}

/** El historial de una persona, con el menú para retirar uno y el botón de limpiar. */
function buildPersona(guildId, userId, aviso = "", pagina = 0) {
    const lista = moderacion.historial(guildId, userId);
    const vigentes = lista.filter((s) => s.situacion === "vigente").length;
    const medida = moderacion.medidaPara(guildId, vigentes);
    const pag = paginaDeListaPorTexto(lista, pagina, {
        tamano: 25,
        presupuesto: PRESUPUESTO_PERSONA,
        costeDe: (s) => lineaStrike(s).length + (s.estado === "vigente" ? opcionStrike(s).label.length : 0) + 2,
    });
    const lineas = pag.items.map(lineaStrike);
    const embed = new EmbedBuilder()
        .setTitle("🔎 Strikes")
        .setColor(COLOR)
        .setDescription(
            (aviso ? `${aviso}\n\n` : "") +
                `<@${userId}>: **${vigentes}** vigentes${medida ? ` · umbral alcanzado: ${medida.texto}` : ""}.\n` +
                "🟠 vigente · ⚪ caducado · ✖️ retirado\n\n" +
                (lineas.length ? lineas.join("\n") : "Sin avisos."),
        );
    if (pag.paginas > 1) embed.setFooter({ text: `Página ${pag.pagina + 1}/${pag.paginas}` });
    const retirables = pag.items.filter((s) => s.estado === "vigente");
    const hayVigentes = lista.some((s) => s.estado === "vigente");
    const filas = [];
    if (retirables.length) {
        filas.push(
            new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId(`${PREFIJO}retirar_${userId}`)
                    .setPlaceholder("Retirar un strike")
                    .addOptions(retirables.map(opcionStrike)),
            ),
        );
    }
    filas.push(
        new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`${PREFIJO}limpiar_${userId}`)
                .setLabel("🧹 Limpiar todos")
                .setStyle(ButtonStyle.Danger)
                .setDisabled(!hayVigentes),
            new ButtonBuilder().setCustomId(`${PREFIJO}home`).setLabel("⚠️ Moderación").setStyle(ButtonStyle.Secondary),
        ),
    );
    const paginas = filaPaginas(`${PREFIJO}p_${userId}_`, pag);
    if (paginas) filas.push(paginas);
    return { content: "", embeds: [embed], components: filas, allowedMentions: { parse: [] } };
}

function buildConfirmarLimpiar(userId, gremio = "") {
    return pantallaConfirmacionAdmin({
        titulo: "¿Limpiar todos los strikes?",
        detalle: `¿Retirar **todos** los strikes de <@${userId}>? Quedan en el historial como retirados.`,
        confirmarId: `${PREFIJO}limpiarsi_${userId}`,
        confirmarEtiqueta: "✅ Sí, limpiar",
        cancelarId: `${PREFIJO}ver_${userId}`,
        cancelarEtiqueta: "✖️ Cancelar",
        volverId: `${PREFIJO}home`,
        volverEtiqueta: "◀ Moderación",
        gremio,
    });
}

function modalAjustes(guildId) {
    const a = moderacion.ajustes(guildId);
    const umbral = (clave) => String(a.umbrales.find((u) => u.clave === clave).n);
    return modalConCampos(`${PREFIJO}ajustes_modal`, "Umbrales y caducidad", [
        { id: "caducidad", label: "Días que cuenta cada strike", value: String(a.caducidadDias), maxLength: 4 },
        { id: "aviso", label: "Strikes para un aviso serio", value: umbral("aviso"), maxLength: 3 },
        { id: "mute", label: "Strikes para sugerir silenciar 24 h", value: umbral("mute"), maxLength: 3 },
        { id: "expulsion", label: "Strikes para sugerir expulsión", value: umbral("expulsion"), maxLength: 3 },
        { id: "ban", label: "Strikes para sugerir ban", value: umbral("ban"), maxLength: 3 },
    ]);
}

function modalStaff(guildId) {
    const a = moderacion.ajustes(guildId);
    return modalConCampos(`${PREFIJO}staff_modal`, "Staff y canal de log", [
        { id: "rol", label: "Rol de staff (vacío = ninguno)", tipo: "rol", required: false, valor: a.staffRol },
        { id: "canal", label: "Canal de log (vacío = ninguno)", tipo: "canal", required: false, valor: a.canalLog },
    ]);
}

const modalConsultar = () =>
    modalConCampos(`${PREFIJO}consultar_modal`, "Consultar strikes", [{ id: "usuario", label: "Persona", tipo: "usuario" }]);

/** Responde en el mismo mensaje si llega de él; si no, en privado. */
const pintar = (interaction, payload) => responderAlOrigen(interaction, payload, { estricto: true });

async function guardarAjustes(interaction) {
    const campo = (id) => interaction.fields.getTextInputValue(id);
    const r = moderacion.validarAjustes({
        caducidad: campo("caducidad"),
        aviso: campo("aviso"),
        mute: campo("mute"),
        expulsion: campo("expulsion"),
        ban: campo("ban"),
    });
    if (!r.ok) return pintar(interaction, buildHome(interaction.guildId, `❌ ${r.motivo}`));
    const antes = guildSettings.getSettings(interaction.guildId).moderacion;
    for (const [clave, valor] of Object.entries(r.valores)) guildSettings.setSetting(interaction.guildId, `moderacion.${clave}`, valor);
    auditar(interaction, "moderacion.ajustes", {
        antes: Object.fromEntries(Object.keys(r.valores).map((k) => [k, antes[k]])),
        despues: r.valores,
    });
    return pintar(interaction, buildHome(interaction.guildId, "✅ Umbrales y caducidad guardados."));
}

async function guardarStaff(interaction) {
    const rol = rolElegido(interaction.fields, "rol");
    const canal = canalElegido(interaction.fields, "canal");
    guildSettings.setSetting(interaction.guildId, "moderacion.staff_rol", rol);
    guildSettings.setSetting(interaction.guildId, "moderacion.canal_log", canal);
    auditar(interaction, "moderacion.staff", { staffRol: rol || null, canalLog: canal || null });
    return pintar(interaction, buildHome(interaction.guildId, "✅ Staff y canal de log guardados."));
}

/** Botones de ⚠️ Moderación. Devuelve false si no es suyo. */
async function handleModeracionButton(interaction) {
    const id = interaction.customId;
    if (!id.startsWith(PREFIJO)) return false;
    const accion = id.slice(PREFIJO.length);
    const guildId = interaction.guildId;
    const m = /^(ver|limpiar|limpiarsi)_(\w+)$/.exec(accion);
    const mp = /^p_(\w+)_(\d+)$/.exec(accion);
    const paginaHome = paginaDeId(PAGINAS_MOD_HOME, id);
    if (accion === "home") await interaction.update(buildHome(guildId, "", 0));
    else if (paginaHome !== null) await interaction.update(buildHome(guildId, "", paginaHome));
    else if (mp) await interaction.update(buildPersona(guildId, mp[1], "", Number(mp[2])));
    else if (accion === "consultar") await interaction.showModal(modalConsultar());
    else if (accion === "ajustes") await interaction.showModal(modalAjustes(guildId));
    else if (accion === "staff") await interaction.showModal(modalStaff(guildId));
    else if (m?.[1] === "ver") await interaction.update(buildPersona(guildId, m[2]));
    else if (m?.[1] === "limpiar") await interaction.update(buildConfirmarLimpiar(m[2], gremioDe(interaction)));
    else if (m?.[1] === "limpiarsi") {
        const n = moderacion.limpiar(guildId, m[2], interaction.user.id);
        if (n) auditar(interaction, "moderacion.limpiar", { userId: m[2], retirados: n });
        await interaction.update(buildPersona(guildId, m[2], n ? `🧹 Retirados ${n} strikes.` : "No quedaba ninguno."));
    } else return false;
    return true;
}

/** Formularios de ⚠️ Moderación. */
async function handleModeracionModal(interaction) {
    const id = interaction.customId;
    if (id === `${PREFIJO}ajustes_modal`) await guardarAjustes(interaction);
    else if (id === `${PREFIJO}staff_modal`) await guardarStaff(interaction);
    else if (id === `${PREFIJO}consultar_modal`) {
        const userId = usuarioElegido(interaction.fields, "usuario");
        await pintar(
            interaction,
            userId ? buildPersona(interaction.guildId, userId) : buildHome(interaction.guildId, "❌ Elige a alguien."),
        );
    } else return false;
    return true;
}

/** El menú para retirar un strike. */
async function handleModeracionSelect(interaction) {
    const m = new RegExp(`^${PREFIJO}retirar_(\\w+)$`).exec(interaction.customId);
    if (!m) return false;
    const s = moderacion.retirar(interaction.guildId, interaction.values[0], interaction.user.id);
    if (s) auditar(interaction, "moderacion.retirar", { id: s.id, userId: s.userId, motivo: s.motivo });
    await interaction.update(
        buildPersona(interaction.guildId, m[1], s ? `✖️ Retirado el strike #${s.id}.` : "Ese strike ya estaba retirado."),
    );
    return true;
}

module.exports = { PREFIJO, buildHome, buildPersona, handleModeracionButton, handleModeracionModal, handleModeracionSelect };
