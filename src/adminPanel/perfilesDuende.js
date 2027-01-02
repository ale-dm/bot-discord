// Panel admin → Config Global → Duende → Perfiles: lo que sabe el Duende de cada persona.
// Se elige a alguien, se ve su ficha completa (Discord ID, username, nombre, apodos, descripción,
// notas y lo que recibe el modelo) y desde ahí se edita todo en un formulario. Ver
// systems/duende/perfiles.js.
const {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    UserSelectMenuBuilder,
    StringSelectMenuBuilder,
    MessageFlags,
} = require("discord.js");
const perfiles = require("../systems/duende/perfiles");
const { buildPersonProfileText } = require("../systems/duende/personas");
const apodos = require("../systems/apodos");
const { modalConCampos, usuarioElegido, auditar } = require("./common");
const { paginaDeLista, filaPaginas, filaPaginasTexto, paginaDeId, paginaDeTexto } = require("../paneles/menuPaginado");
const { recortar: cortar } = require("../core/formato");
const { responderAlOrigen } = require("../discord/respuestas");

const P = "paneladmin_perfiles_";
const INTRO_PERFILES =
    "Lo que el Duende sabe de cada persona y usa para decidir cómo tratarla cuando habla con ella o se habla de ella.\n" +
    "Pulsa **Ver / editar** para ver todo lo que hay de alguien y cambiarlo.\n" +
    "*Sin vincular*: perfil antiguo guardado por username; se vincula solo en cuanto esa persona habla con el Duende " +
    "(o poniéndole el Discord ID al editarlo).\n\n";
const PRESUPUESTO_PERFILES = 2900;
const PRESUPUESTO_FICHA = 3000;

// ─── Lista ───────────────────────────────────────────────────────────────────

const lineaPerfil = (p) => {
    const quien = p.discordId ? `<@${p.discordId}>` : `\`${p.username}\` *(sin vincular)*`;
    const desc = p.description ? `${p.description.length} car.` : "sin descripción";
    return `• ${quien} — **${p.name}** · ${desc} · ${p.notas.length} notas`;
};

function buildPerfilesHome(pagina = 0) {
    const lista = perfiles.listarPerfiles();
    const lineas = lista.length ? lista.map(lineaPerfil).join("\n") : "No hay perfiles todavía.";
    const pag = paginaDeTexto(lineas, PRESUPUESTO_PERFILES, pagina);
    const embed = new EmbedBuilder()
        .setTitle("🧠 Perfiles del Duende")
        .setDescription(INTRO_PERFILES + pag.texto)
        .setColor(0x6c5ce7)
        .setTimestamp();
    if (pag.paginas > 1) embed.setFooter({ text: `Página ${pag.pagina + 1}/${pag.paginas}` });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`${P}elegir`).setLabel("🔎 Ver / editar").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(`${P}home`).setLabel("🔄 Refrescar").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("paneladmin_cfg_duende").setLabel("◀ Duende").setStyle(ButtonStyle.Secondary),
    );
    const paginas = filaPaginasTexto(`${P}home_p_`, pag);
    return { embeds: [embed], components: paginas ? [row, paginas] : [row] };
}

function buildSelector(pagina = 0) {
    const lista = perfiles.listarPerfiles();
    const pag = paginaDeLista(lista, pagina);
    const rows = [];
    if (lista.length) {
        rows.push(
            new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId(`${P}pick`)
                    .setPlaceholder("Perfiles que ya existen")
                    .addOptions(
                        pag.items.map((p) => ({
                            label: cortar(p.name, 100),
                            description: cortar(
                                `${p.username || "sin username"}${p.discordId ? "" : " · sin vincular"} · ${p.notas.length} notas`,
                                100,
                            ),
                            value: String(p.id),
                        })),
                    ),
            ),
        );
        const paginas = filaPaginas(`${P}pick_p_`, pag);
        if (paginas) rows.push(paginas);
    }
    rows.push(
        new ActionRowBuilder().addComponents(
            new UserSelectMenuBuilder()
                .setCustomId(`${P}user`)
                .setPlaceholder("…o cualquier persona del servidor (crea su perfil)")
                .setMaxValues(1),
        ),
    );
    return {
        content: `Elige de quién ver el perfil.${pag.paginas > 1 ? " (La primera lista va por páginas: usa ◀ / ▶ o la segunda lista.)" : ""}`,
        embeds: [],
        components: rows,
    };
}

// ─── Ficha ───────────────────────────────────────────────────────────────────

function cuerpoFicha(p, guildId) {
    const apodosDe = p.discordId ? apodos.porPersona(guildId).find((a) => a.discordId === p.discordId) : null;
    const textoApodos = apodosDe ? [apodosDe.nombre && `**${apodosDe.nombre}**`, ...apodosDe.apodos].filter(Boolean).join(", ") : "—";
    const desc = p.description || "*(sin descripción)*";
    const notas = p.notas.length ? p.notas.map((n, i) => `${i + 1}. ${n}`).join("\n") : "*(sin notas)*";
    return (
        `**Descripción**\n${desc}\n\n` +
        `**Apodos (se editan en 🏷️ Apodos)**\n${textoApodos}\n\n` +
        `**Notas (${p.notas.length})**\n${notas}`
    );
}

function buildFicha(p, guildId, aviso = null, pagina = 0) {
    const textoModelo = buildPersonProfileText(p);
    const recortado = textoModelo.length > perfiles.MAX_PERFIL_PROMPT;
    const pag = paginaDeTexto(cuerpoFicha(p, guildId), PRESUPUESTO_FICHA, pagina);

    const embed = new EmbedBuilder()
        .setTitle(`🧠 Perfil de ${p.name}`)
        .setDescription(pag.texto)
        .addFields(
            { name: "Discord", value: p.discordId ? `<@${p.discordId}> · \`${p.discordId}\`` : "⚠️ Sin vincular", inline: true },
            { name: "Username", value: p.username ? `\`${p.username}\`` : "—", inline: true },
            { name: "Nombre", value: p.name, inline: true },
            {
                name: "Lo que recibe el Duende",
                value:
                    `${textoModelo.length.toLocaleString("es")} de ${perfiles.MAX_PERFIL_PROMPT.toLocaleString("es")} caracteres` +
                    (recortado
                        ? ` ⚠️ **se corta**: lo que pase de ahí no lo ve (las notas van al final, son lo primero que se pierde).`
                        : "."),
            },
        )
        .setColor(recortado ? 0xe67e22 : 0x6c5ce7)
        .setFooter({
            text: `Perfil #${p.id}${p.actualizadoEn ? " · actualizado" : ""}${pag.paginas > 1 ? ` · página ${pag.pagina + 1}/${pag.paginas}` : ""}`,
        });
    if (p.actualizadoEn) embed.setTimestamp(p.actualizadoEn);

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`${P}editar_${p.id}`).setLabel("✏️ Editar todo").setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId(`${P}notas_${p.id}`)
            .setLabel("🧹 Borrar notas")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(!p.notas.length),
        new ButtonBuilder().setCustomId(`${P}borrar_${p.id}`).setLabel("🗑️ Borrar perfil").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId(`${P}elegir_otro`).setLabel("◀ Otra persona").setStyle(ButtonStyle.Secondary),
    );
    const paginas = filaPaginasTexto(`${P}pagina_${p.id}_`, pag);
    return { content: aviso || "", embeds: [embed], components: paginas ? [row, paginas] : [row] };
}

function formularioEdicion(p) {
    return modalConCampos(`${P}modal_${p.id}`, cortar(`Perfil de ${p.name}`, 45), [
        { id: "nombre", label: "Nombre (cómo le llama el Duende)", value: p.name.slice(0, 60), maxLength: 60 },
        { id: "username", label: "Username (se actualiza solo al hablar)", value: p.username || "", maxLength: 32, required: false },
        { id: "discordId", label: "Persona vinculada (vacío = ninguna)", tipo: "usuario", required: false, valor: p.discordId || "" },
        {
            id: "descripcion",
            label: "Descripción (cómo es, cómo tratarle)",
            value: (p.description || "").slice(0, 4000),
            paragraph: true,
            maxLength: 4000,
            required: false,
        },
        {
            id: "notas",
            label: "Notas: una por línea (200 car. cada una)",
            value: p.notas.join("\n").slice(0, 4000),
            paragraph: true,
            maxLength: 4000,
            required: false,
        },
    ]);
}

const noExiste = (interaction) => interaction.update({ content: "❌ Ese perfil ya no existe.", embeds: [], components: [] });

// ─── Handlers ────────────────────────────────────────────────────────────────

async function navegacionPerfiles(interaction, id) {
    if (id === `${P}home`) {
        await interaction.update(buildPerfilesHome(0));
        return true;
    }
    const paginaLista = paginaDeId(`${P}home_p_`, id);
    if (paginaLista !== null) {
        await interaction.update(buildPerfilesHome(paginaLista));
        return true;
    }
    if (id === `${P}elegir`) {
        await interaction.reply({ ...buildSelector(), flags: MessageFlags.Ephemeral });
        return true;
    }
    const pagina = paginaDeId(`${P}pick_p_`, id);
    if (pagina !== null) {
        await interaction.update(buildSelector(pagina));
        return true;
    }
    if (id === `${P}elegir_otro`) {
        await interaction.update(buildSelector());
        return true;
    }
    const paginaFicha = /^paneladmin_perfiles_pagina_(\d+)_(\d+)$/.exec(id);
    if (!paginaFicha) return false;
    const p = perfiles.perfilPorId(paginaFicha[1]);
    if (!p) await noExiste(interaction);
    else await interaction.update(buildFicha(p, interaction.guildId, null, Number(paginaFicha[2])));
    return true;
}

async function handlePerfilesButton(interaction) {
    const id = interaction.customId;
    if (!id.startsWith(P)) return false;
    if (await navegacionPerfiles(interaction, id)) return true;

    const m = /^paneladmin_perfiles_(editar|notas|borrar|borrarok|volver)_(\d+)$/.exec(id);
    if (!m) return false;
    const [, accion, perfilId] = m;
    const p = perfiles.perfilPorId(perfilId);
    if (!p) {
        await noExiste(interaction);
        return true;
    }

    if (accion === "volver") await interaction.update(buildFicha(p, interaction.guildId));
    else if (accion === "editar") await interaction.showModal(formularioEdicion(p));
    else if (accion === "notas") {
        perfiles.borrarNotasPorId(p.id);
        auditar(interaction, "duende.perfil.notas_clear", { perfilId: p.id, discordId: p.discordId, nombre: p.name, notas: p.notas });
        await interaction.update(buildFicha(perfiles.perfilPorId(p.id), interaction.guildId, `🧹 Borradas ${p.notas.length} notas.`));
    } else if (accion === "borrar") {
        const confirmar = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`${P}borrarok_${p.id}`).setLabel("Sí, borrar todo").setStyle(ButtonStyle.Danger),
            new ButtonBuilder().setCustomId(`${P}volver_${p.id}`).setLabel("Cancelar").setStyle(ButtonStyle.Secondary),
        );
        await interaction.update({
            content: `⚠️ ¿Borrar el perfil entero de **${p.name}** (descripción y ${p.notas.length} notas)? No se puede deshacer (queda copia en la auditoría).`,
            components: [confirmar],
        });
    } else if (accion === "borrarok") {
        perfiles.borrarPerfilPorId(p.id);
        auditar(interaction, "duende.perfil.delete", {
            perfilId: p.id,
            discordId: p.discordId,
            username: p.username,
            nombre: p.name,
            descripcion: p.description,
            notas: p.notas,
        });
        await interaction.update({ content: `🗑️ Borrado el perfil de **${p.name}**.`, embeds: [], components: buildSelector().components });
    }
    return true;
}

async function handlePerfilesStringSelect(interaction) {
    if (interaction.customId !== `${P}pick`) return false;
    const p = perfiles.perfilPorId(interaction.values[0]);
    if (!p) await noExiste(interaction);
    else {
        // 👁️ Abrir una ficha deja rastro (#402): quién y qué perfil, no su contenido.
        auditar(interaction, "consulta.perfil", { perfilId: p.id, discordId: p.discordId });
        await interaction.update(buildFicha(p, interaction.guildId));
    }
    return true;
}

async function handlePerfilesUserSelect(interaction) {
    if (interaction.customId !== `${P}user`) return false;
    const user = interaction.users.first();
    const yaTenia = !!perfiles.perfilDe(user);
    const nombre = apodos.nombreDe(interaction.guildId, user.id) || user.globalName || user.username;
    const p = perfiles.asegurarPerfil(user, nombre);
    if (!yaTenia) auditar(interaction, "duende.perfil.create", { perfilId: p.id, discordId: user.id, nombre });
    else auditar(interaction, "consulta.perfil", { perfilId: p.id, discordId: user.id });
    await interaction.update(
        buildFicha(p, interaction.guildId, yaTenia ? null : `🆕 Perfil creado para <@${user.id}>. Pulsa **Editar todo** para rellenarlo.`),
    );
    return true;
}

async function handlePerfilesModal(interaction) {
    const m = /^paneladmin_perfiles_modal_(\d+)$/.exec(interaction.customId);
    if (!m) return false;
    const antes = perfiles.perfilPorId(m[1]);
    const campo = (k) => interaction.fields.getTextInputValue(k);
    const notas = campo("notas").split("\n");
    const r = perfiles.actualizarPerfil(m[1], {
        nombre: campo("nombre"),
        username: campo("username"),
        discordId: usuarioElegido(interaction.fields, "discordId"),
        descripcion: campo("descripcion"),
        notas,
    });
    if (!r.ok) {
        await interaction.reply({ content: `❌ ${r.error} No se ha guardado nada.`, flags: MessageFlags.Ephemeral });
        return true;
    }
    const despues = perfiles.perfilPorId(m[1]);
    auditar(interaction, "duende.perfil.edit", {
        perfilId: despues.id,
        antes: antes && {
            discordId: antes.discordId,
            username: antes.username,
            nombre: antes.name,
            descripcion: antes.description,
            notas: antes.notas,
        },
        despues: {
            discordId: despues.discordId,
            username: despues.username,
            nombre: despues.name,
            chars: (despues.description || "").length,
            notas: despues.notas.length,
        },
    });

    const escritas = notas.map((n) => n.trim()).filter(Boolean);
    const avisos = ["✅ Guardado."];
    if (escritas.some((n) => n.length > 200)) avisos.push("Alguna nota pasaba de 200 caracteres y se ha recortado.");

    const ficha = buildFicha(despues, interaction.guildId, avisos.join(" "));
    await responderAlOrigen(interaction, ficha);
    return true;
}

module.exports = {
    handlePerfilesButton,
    handlePerfilesStringSelect,
    handlePerfilesUserSelect,
    handlePerfilesModal,
};
