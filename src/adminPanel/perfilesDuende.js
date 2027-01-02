// Panel admin → Config Global → Duende → Perfiles: lo que sabe el Duende de cada persona (#1355).
// Lista en filas con Ver ▸, ficha por secciones paginada sin recortes, borrado con confirmación y vuelta.
// Ver systems/duende/perfiles.js.
const { MessageFlags } = require("discord.js");
const perfiles = require("../systems/duende/perfiles");
const apodos = require("../systems/apodos");
const { modalConCampos, usuarioElegido, auditar } = require("./common");
const { recortar: cortar } = require("../core/formato");
const { paginaDeId } = require("../paneles/menuPaginado");
const { cuerpoEdicion, responderPantallaAdmin, responderFormulario } = require("./pantallaAdmin");
const {
    P,
    PAGINAS_PERFILES,
    buildPerfilesHome,
    buildSelector,
    buildFicha,
    buildConfirmBorrar,
    buildResultadoBorrado,
    buildAvisoPerfil,
} = require("./perfilesVista");

const gremioDe = (interaction) => interaction.guild?.name || "";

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

async function noExiste(interaction) {
    const payload = buildAvisoPerfil("❌ Ese perfil ya no existe.", gremioDe(interaction));
    await interaction.update(cuerpoEdicion(payload));
}

async function mostrarLista(interaction, pagina = 0, aviso = "") {
    await responderPantallaAdmin(interaction, () => buildPerfilesHome(pagina, { aviso, gremio: gremioDe(interaction) }), { edicion: true });
}

async function mostrarFicha(interaction, p, { aviso = null, pagina = 0 } = {}) {
    await responderPantallaAdmin(interaction, () => buildFicha(p, interaction.guildId, { aviso, pagina, gremio: gremioDe(interaction) }), {
        edicion: true,
    });
}

/** Abre la ficha de un perfil y deja el rastro de consulta (#402): quién y qué perfil, no su contenido. */
async function abrirFicha(interaction, perfilId) {
    const p = perfiles.perfilPorId(perfilId);
    if (!p) return noExiste(interaction);
    auditar(interaction, "consulta.perfil", { perfilId: p.id, discordId: p.discordId });
    return mostrarFicha(interaction, p);
}

async function navegacionPerfiles(interaction, id) {
    const gremio = gremioDe(interaction);
    if (id === `${P}home`) {
        await mostrarLista(interaction, 0);
        return true;
    }
    const paginaLista = paginaDeId(PAGINAS_PERFILES, id);
    if (paginaLista !== null) {
        await mostrarLista(interaction, paginaLista);
        return true;
    }
    if (id === `${P}elegir`) {
        await responderPantallaAdmin(interaction, () => buildSelector(0, { gremio }), { edicion: false, efimero: true });
        return true;
    }
    const pagina = paginaDeId(`${P}pick_p_`, id);
    if (pagina !== null) {
        await responderPantallaAdmin(interaction, () => buildSelector(pagina, { gremio }), { edicion: true });
        return true;
    }
    if (id === `${P}elegir_otro`) {
        await responderPantallaAdmin(interaction, () => buildSelector(0, { gremio }), { edicion: true });
        return true;
    }
    const ver = new RegExp(`^${P}ver_(\\d+)$`).exec(id);
    if (ver) {
        await abrirFicha(interaction, ver[1]);
        return true;
    }
    const paginaFicha = new RegExp(`^${P}pagina_(\\d+)_(\\d+)$`).exec(id);
    if (!paginaFicha) return false;
    const p = perfiles.perfilPorId(paginaFicha[1]);
    if (!p) await noExiste(interaction);
    else await mostrarFicha(interaction, p, { pagina: Number(paginaFicha[2]) });
    return true;
}

async function accionPerfil(interaction, accion, p) {
    if (accion === "volver") return mostrarFicha(interaction, p);
    if (accion === "editar") {
        await interaction.showModal(formularioEdicion(p));
        return undefined;
    }
    if (accion === "notas") {
        perfiles.borrarNotasPorId(p.id);
        auditar(interaction, "duende.perfil.notas_clear", {
            perfilId: p.id,
            discordId: p.discordId,
            nombre: p.name,
            notas: p.notas,
        });
        return mostrarFicha(interaction, perfiles.perfilPorId(p.id), { aviso: `🧹 Borradas ${p.notas.length} notas.` });
    }
    if (accion === "borrar") {
        await responderPantallaAdmin(interaction, () => buildConfirmBorrar(p, gremioDe(interaction)), { edicion: true });
        return undefined;
    }
    perfiles.borrarPerfilPorId(p.id);
    auditar(interaction, "duende.perfil.delete", {
        perfilId: p.id,
        discordId: p.discordId,
        username: p.username,
        nombre: p.name,
        descripcion: p.description,
        notas: p.notas,
    });
    await responderPantallaAdmin(interaction, () => buildResultadoBorrado(p, gremioDe(interaction)), { edicion: true });
    return undefined;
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
    await accionPerfil(interaction, accion, p);
    return true;
}

async function handlePerfilesStringSelect(interaction) {
    if (interaction.customId !== `${P}pick`) return false;
    const p = perfiles.perfilPorId(interaction.values[0]);
    if (!p) await noExiste(interaction);
    else await abrirFicha(interaction, p.id);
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
    await mostrarFicha(
        interaction,
        p,
        yaTenia ? {} : { aviso: `🆕 Perfil creado para <@${user.id}>. Pulsa **Editar todo** para rellenarlo.` },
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
    await responderFormulario(interaction, () =>
        buildFicha(despues, interaction.guildId, { aviso: avisos.join(" "), gremio: gremioDe(interaction) }),
    );
    return true;
}

module.exports = {
    handlePerfilesButton,
    handlePerfilesStringSelect,
    handlePerfilesUserSelect,
    handlePerfilesModal,
};
