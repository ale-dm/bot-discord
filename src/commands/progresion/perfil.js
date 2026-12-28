// /perfil [usuario] [seccion]: todo lo tuyo (o de otra persona, que también se ve entero) en pestañas:
// 👤 Perfil · 💰 Economía · 🎲 Juegos · 🏅 Logros · 🏆 Rankings (y 🍿 Plex, desde 👤 Perfil: una fila de botones no
// admite una sexta pestaña). Sustituye a /nivel, /logros y /banco.
// Las acciones (ingresar, sacar, transferir) solo salen en tu propio perfil. Los ids llevan
// quién mira (owner, posición [2]) y de quién es el perfil (target). Las pantallas están en src/paneles.
const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const xp = require("../../systems/xpSystem");
const perfil = require("../../paneles/perfil");
const logrosPanel = require("../../paneles/perfil/logros");
const compararPanel = require("../../paneles/perfil/comparar");
const vitrinaPanel = require("../../paneles/perfil/vitrina");
const vitrinaSistema = require("../../systems/logros/vitrina");
const economia = require("../../paneles/economia");
const colorNombre = require("../../paneles/perfil/color");
const perfilPrivado = require("../../systems/perfilPrivado");
const { crearMenuVerPerfil } = require("../../perfil/menuVerPerfil");
const { responderPortada } = require("../../juegos/casino/respuesta");
const { actualizar } = require("../../perfil/respuestaV2");
async function nombreDe(interaction, userId) {
    if (userId === interaction.user.id) return interaction.user.username;
    const member = interaction.guild?.members?.cache?.get(userId) || (await interaction.guild?.members?.fetch?.(userId).catch(() => null));
    return member?.user?.username || (await interaction.client?.users?.fetch?.(userId).catch(() => null))?.username || userId;
}

// La pantalla de una pestaña. `extra`: página, secretos y filtro (logros), o tipo y página (rankings).
async function pantalla(interaction, seccion, ownerId, targetId, extra = {}) {
    const guild = interaction.guild;
    switch (seccion) {
        case "eco":
            return economia.buildEconomia({
                viewerId: ownerId,
                targetId,
                nombre: await nombreDe(interaction, targetId),
                guildId: guild.id,
            });
        case "juegos":
            return require("../../paneles/casino").buildHome(ownerId, guild.id);
        case "logros":
            return perfil.buildLogros(guild.id, ownerId, targetId, extra.page || 0, Boolean(extra.secretos), extra.filtro);
        case "rankings":
            return perfil.buildRankings(guild, ownerId, targetId, extra.tipo || "nivel", extra.page || 0);
        case "recompensas":
            return perfil.buildRecompensas(guild, ownerId, targetId);
        case "plex":
            return perfil.buildPlex(guild, ownerId, targetId);
        default:
            return perfil.buildPerfil(guild, ownerId, targetId);
    }
}

// Botones de mensajes de antes (del /perfil anterior, de /nivel y de /logros): a su pestaña nueva.
function traducirAntiguo(id, userId) {
    const p = id.split("_");
    if (id.startsWith("nivel_")) {
        if (id.startsWith("nivel_top")) return { seccion: "rankings", target: userId };
        if (id.startsWith("nivel_logros_")) return { seccion: "logros", target: p[3] || userId };
        if (id.startsWith("nivel_eco_")) return { seccion: "eco", target: p[3] || userId };
        if (id.startsWith("nivel_rewards_")) return { seccion: "recompensas", target: userId };
        return { seccion: "perfil", target: p[3] || userId };
    }
    if (id.startsWith("logros_")) return { seccion: "logros", target: userId };
    if (id.startsWith("perfil_profile_")) return { seccion: "perfil", target: p[3] || userId };
    if (id.startsWith("perfil_casino_")) return { seccion: "juegos", target: userId };
    if (id.startsWith("perfil_top")) return { seccion: "rankings", target: userId, extra: { tipo: "nivel", page: 0 } };
    if (id.startsWith("perfil_recompensas_") && p.length === 3) return { seccion: "recompensas", target: p[2] };
    if (id.startsWith("perfil_logros_") && p.length === 4) return { seccion: "logros", target: p[3] };
    return null;
}

/** La pestaña 🎲 Juegos abre el casino en un mensaje nuevo privado (#1005): el perfil sigue en su embed. */
async function abrirCasino(interaction, userId) {
    const extra = { flags: MessageFlags.Ephemeral, withResponse: true };
    const respuesta = await responderPortada(interaction, "reply", { userId, guildId: interaction.guildId, extra });
    const id = respuesta?.resource?.message?.id || respuesta?.interaction?.responseMessageId || respuesta?.id;
    if (id) perfilPrivado.marcar(id);
}

/** Un botón o menú antiguo de reclamar logros: responde que ya se cobran solos y no paga nada. */
async function avisarLogroCobrado(interaction, userId, filtro) {
    const payload = perfil.buildLogros(interaction.guildId, userId, userId, 0, false, filtro);
    await actualizar(interaction, {
        ...payload,
        content: "✅ Los premios de los logros ya se cobran solos al conseguirlos.",
    });
}

/** Botones de ⭐ Vitrina (abrir privada, cambiar de página, vaciar y buscar). true si lo atendió. */
async function atenderVitrina(interaction, accion, parts, userId, targetId) {
    if (!["vitrina", "vitrinapag", "vitrinavaciar", "vitrinabuscar"].includes(accion)) return false;
    if (String(targetId) !== String(userId)) {
        await interaction.reply({ content: "⛔ Solo puedes editar tu propia vitrina.", flags: MessageFlags.Ephemeral });
        return true;
    }
    if (accion === "vitrina") {
        const page = Math.max(0, parseInt(parts[4], 10) || 0);
        await interaction.reply({
            ...vitrinaPanel.pantalla(interaction.guildId, userId, targetId, { page }),
            flags: MessageFlags.Ephemeral,
        });
        return true;
    }
    if (accion === "vitrinapag") {
        await actualizar(
            interaction,
            vitrinaPanel.pantalla(interaction.guildId, userId, targetId, {
                page: Math.max(0, parseInt(parts[4], 10) || 0),
                busqueda: vitrinaPanel.textoDeToken(parts[5]),
            }),
        );
        return true;
    }
    if (accion === "vitrinavaciar") {
        vitrinaSistema.fijar(interaction.guildId, userId, []);
        await actualizar(interaction, vitrinaPanel.pantalla(interaction.guildId, userId, targetId, { aviso: "🧹 Vitrina vacía." }));
        return true;
    }
    if (accion === "vitrinabuscar") {
        await interaction.showModal(vitrinaPanel.modalBuscar(userId, targetId));
        return true;
    }
    return false;
}
/** Los botones que cambian una preferencia personal (ocultar los logros de Plex, no anunciar los niveles). true si la atendió. */
async function preferencia(interaction, accion, parts, userId, targetId) {
    // perfil_plexoculto_{o}_{t}_{1|0}: ocultar (1) o enseñar (0) tus logros de Plex.
    if (accion === "plexoculto") {
        const ocultar = parts[4] === "1";
        require("../../systems/plexTrofeos").setOculto(interaction.guildId, userId, ocultar);
        const payload = perfil.buildLogros(interaction.guildId, userId, userId);
        await actualizar(interaction, {
            ...payload,
            content: ocultar
                ? "🙈 Tus logros de Plex ya no se anuncian ni los ven los demás en tu perfil."
                : "🍿 Tus logros de Plex vuelven a anunciarse y a verse en tu perfil.",
        });
        return true;
    }
    // perfil_domingo_{o}_{t}_{1|0}: activar (1) o quitar (0) el aviso del domingo si vas primero en la clasificación semanal.
    if (accion === "domingo") {
        require("../../systems/clasificacion/avisoDomingo").fijar(interaction.guildId, userId, parts[4] === "1");
        await actualizar(interaction, await pantalla(interaction, "perfil", userId, targetId));
        return true;
    }
    // perfil_anuncios_{o}_{t}_{1|0}: dejar de anunciar (1) o volver a anunciar (0) tus subidas de nivel en el canal.
    if (accion === "anuncios") {
        xp.setAnunciosOff(interaction.guildId, userId, parts[4] === "1");
        await actualizar(interaction, await pantalla(interaction, "perfil", userId, targetId));
        return true;
    }
    return false;
}

/** Responde con el perfil o la comparación. Lo usa el comando y, en privado, el menú contextual (#990). */
async function abrirPerfil(interaction, { targetId = null, conId = null, seccion = "perfil", privado = false } = {}) {
    if (!interaction.guild) {
        await interaction.reply({ content: "Este comando solo funciona en servidores.", flags: MessageFlags.Ephemeral });
        return;
    }
    const target = targetId || interaction.user.id;
    xp.ensureGuildDefaults(interaction.guild.id);
    require("../../systems/casinoTransactions").registrarUsuario(interaction.user.id, interaction.user.username, interaction.user.tag);
    const flags = privado ? { flags: MessageFlags.Ephemeral } : {};
    let payload;
    if (conId) {
        if (String(conId) === String(target)) {
            await interaction.reply({
                content: "⚖️ Elige a otra persona distinta para comparar dos perfiles.",
                flags: MessageFlags.Ephemeral,
            });
            return;
        }
        payload = await compararPanel.buildComparar(interaction.guild, interaction.user.id, target, conId);
    }
    if (!payload) payload = await pantalla(interaction, seccion, interaction.user.id, target);
    const respuesta = await interaction.reply({ ...payload, ...flags, ...(privado ? { withResponse: true } : {}) });
    const id = respuesta?.resource?.message?.id || respuesta?.interaction?.responseMessageId;
    if (privado && id) perfilPrivado.marcar(id);
}

module.exports = {
    // Menú contextual «Ver perfil» (#990): clic derecho o mantener pulsado en una persona.
    contextMenus: [crearMenuVerPerfil(abrirPerfil)],
    abrirPerfil,
    componentHandlers: [
        { types: ["button"], prefixes: ["perfil_", "nivel_", "logros_"], method: "handleButton", acl: "perfil" },
        {
            types: ["stringSelect"],
            prefixes: ["perfil_ranksel_", "perfil_reclamar_", "perfil_logrosfiltro_", "perfil_colorsel_", "perfil_vitrinasel_", "logros_"],
            method: "handleSelect",
            acl: "perfil",
        },
        {
            types: ["userSelect"],
            prefixes: ["perfil_compararsel_"],
            method: "handleUserSelect",
            acl: "perfil",
        },
        {
            types: ["modal"],
            prefixes: ["perfil_modalpagina_", "perfil_modalbuscarlogros_", "perfil_vitrinamodal_"],
            method: "handleModal",
            acl: "perfil",
        },
    ],
    data: new SlashCommandBuilder()
        .setName("perfil")
        .setDescription("Tu perfil (o el de otra persona): nivel, economía, juegos, logros y rankings")
        .addUserOption((o) => o.setName("usuario").setDescription("De quién (por defecto, el tuyo)").setRequired(false))
        .addUserOption((o) => o.setName("con").setDescription("Otra persona para comparar los dos perfiles lado a lado").setRequired(false))
        .addBooleanOption((o) => o.setName("privado").setDescription("Verlo solo tú (no se publica en el canal)").setRequired(false))
        .addStringOption((o) =>
            o
                .setName("seccion")
                .setDescription("Por dónde empezar")
                .addChoices(
                    { name: "👤 Perfil", value: "perfil" },
                    { name: "💰 Economía", value: "eco" },
                    { name: "🏅 Logros", value: "logros" },
                    { name: "🏆 Rankings", value: "rankings" },
                    { name: "🍿 Plex", value: "plex" },
                )
                .setRequired(false),
        ),

    async run(client, interaction) {
        const target = interaction.options.getUser("usuario") || interaction.user;
        const con = interaction.options.getUser("con");
        const privado = Boolean(interaction.options?.getBoolean?.("privado"));
        const seccion = interaction.options.getString("seccion") || "perfil";
        await abrirPerfil(interaction, { targetId: target.id, conId: con?.id || null, seccion, privado });
    },

    async handleButton(client, interaction) {
        const id = interaction.customId;
        const userId = interaction.user.id;
        if (!interaction.guild) {
            await interaction.reply({ content: "Solo disponible en servidores.", flags: MessageFlags.Ephemeral });
            return;
        }
        // Quién abrió el panel: en los ids nuevos va en [2]; en los antiguos, la metadata del mensaje.
        const parts = id.split("_");
        const antiguo = traducirAntiguo(id, userId);
        const ownerId = antiguo
            ? interaction.message?.interaction?.user?.id || interaction.message?.interactionMetadata?.user?.id || userId
            : parts[2];
        if (ownerId && ownerId !== userId) {
            await interaction.reply({ content: "⛔ Solo quien abrió el panel puede usar estos botones.", flags: MessageFlags.Ephemeral });
            return;
        }
        if (antiguo?.seccion === "juegos" || (!antiguo && parts[1] === "juegos")) {
            await abrirCasino(interaction, userId);
            return;
        }
        if (antiguo) {
            await actualizar(interaction, await pantalla(interaction, antiguo.seccion, userId, antiguo.target, antiguo.extra));
            return;
        }

        const [, accion, , targetId] = parts;
        if (accion === "logrospagina") {
            await interaction.showModal(logrosPanel.modalPaginaLogros(userId, targetId, parts[4] === "1", parts[5] || "todos"));
            return;
        }
        if (accion === "color") return colorNombre.abrir(interaction, userId, targetId);
        if (await atenderVitrina(interaction, accion, parts, userId, targetId)) return;
        if (accion === "comparar") {
            await interaction.reply({
                content: "⚖️ ¿Con quién quieres comparar ese perfil?",
                components: [compararPanel.menuElegir(userId, targetId)],
                flags: MessageFlags.Ephemeral,
            });
            return;
        }
        if (await preferencia(interaction, accion, parts, userId, targetId)) return;
        // perfil_reclamartodo_{o}_{t}_{filtro}: botón antiguo; el premio ya se cobró solo al conseguirlo.
        if (accion === "reclamartodo") return avisarLogroCobrado(interaction, userId, parts[4]);
        // perfil_logros_{o}_{t}_{página}_{secretos}[_{filtro}] · perfil_rank_{o}_{t}_{tipo}_{página} · perfil_plex_{o}_{t}
        const extra =
            accion === "logros"
                ? {
                      page: Math.max(0, parseInt(parts[4], 10) || 0),
                      secretos: parts[5] === "1",
                      filtro: parts[6] && parts[6] !== "tab" ? parts[6] : "todos",
                  }
                : accion === "rank"
                  ? { tipo: parts[4], page: Math.max(0, parseInt(parts[5], 10) || 0) }
                  : {};
        const seccion = { ver: "perfil", rank: "rankings" }[accion] || accion;
        await actualizar(interaction, await pantalla(interaction, seccion, userId, targetId, extra));
    },

    async handleSelect(client, interaction) {
        const userId = interaction.user.id;
        const id = interaction.customId;
        const parts = id.split("_");
        const ownerId = id.startsWith("logros_") ? userId : parts[2];
        if (ownerId !== userId) {
            await interaction.reply({ content: "⛔ Solo quien abrió el panel puede usar estos botones.", flags: MessageFlags.Ephemeral });
            return;
        }
        if (id.startsWith("perfil_colorsel_")) return colorNombre.elegir(interaction);
        if (id.startsWith("perfil_vitrinasel_")) return vitrinaPanel.seleccionar(interaction);
        if (id.startsWith("perfil_ranksel_")) {
            await actualizar(interaction, await pantalla(interaction, "rankings", userId, parts[3], { tipo: interaction.values[0] }));
            return;
        }
        // perfil_logrosfiltro_{o}_{t}_{secretos}[_plex]: qué logros ver (vuelve a la página 1). "_plex" es el menú de
        // dentro de 🍿 Plex: sobra al leerlo. La opción "buscar" abre el formulario de búsqueda por nombre (#688).
        if (id.startsWith("perfil_logrosfiltro_")) {
            if (interaction.values[0] === "buscar") {
                await interaction.showModal(logrosPanel.modalBuscarLogros(userId, parts[3], parts[4] === "1"));
                return;
            }
            if (interaction.values[0] === "vitrina") {
                if (parts[3] !== userId) {
                    await interaction.reply({ content: "⛔ Solo puedes editar tu propia vitrina.", flags: MessageFlags.Ephemeral });
                    return;
                }
                await interaction.reply({
                    ...vitrinaPanel.pantalla(interaction.guildId, userId, parts[3], { page: 0 }),
                    flags: MessageFlags.Ephemeral,
                });
                return;
            }
            await actualizar(
                interaction,
                await pantalla(interaction, "logros", userId, parts[3], {
                    page: 0,
                    secretos: parts[4] === "1",
                    filtro: interaction.values[0],
                }),
            );
            return;
        }
        // perfil_reclamar_{o}_{t}_{filtro}, o logros_reclamar de mensajes antiguos: el premio ya se cobró solo.
        const filtro = id.startsWith("perfil_reclamar_") ? parts[4] : undefined;
        return avisarLogroCobrado(interaction, userId, filtro);
    },

    // perfil_compararsel_{o}_{t}: el menú de usuario que elige a la otra persona para comparar (#683).
    async handleUserSelect(client, interaction) {
        const userId = interaction.user.id;
        const parts = interaction.customId.split("_");
        if (!interaction.guild) {
            await interaction.reply({ content: "Solo disponible en servidores.", flags: MessageFlags.Ephemeral });
            return;
        }
        if (parts[2] !== userId) {
            await interaction.reply({ content: "⛔ Solo quien abrió el panel puede usar estos botones.", flags: MessageFlags.Ephemeral });
            return;
        }
        const targetId = parts[3];
        const otroId = interaction.values?.[0];
        if (!otroId || String(otroId) === String(targetId)) {
            await actualizar(interaction, { content: "⚖️ Elige a otra persona distinta para comparar.", embeds: [], components: [] });
            return;
        }
        await actualizar(interaction, await compararPanel.buildComparar(interaction.guild, userId, targetId, otroId));
    },

    // perfil_modalpagina_{o}_{t}_{secretos}[_{filtro}] (#665) y perfil_modalbuscarlogros_{o}_{t}_{secretos} (#688).
    async handleModal(client, interaction) {
        const userId = interaction.user.id;
        const parts = interaction.customId.split("_");
        if (parts[2] !== userId) {
            await interaction.reply({ content: "⛔ Solo quien abrió el panel puede usar estos botones.", flags: MessageFlags.Ephemeral });
            return;
        }
        const secretos = parts[4] === "1";
        if (interaction.customId.startsWith("perfil_vitrinamodal_")) {
            const texto = interaction.fields.getTextInputValue("texto").trim();
            if (parts[3] !== userId) {
                await interaction.reply({ content: "⛔ Solo puedes editar tu propia vitrina.", flags: MessageFlags.Ephemeral });
                return;
            }
            if (!logrosPanel.tokenBusqueda(texto)) {
                await interaction.reply({ content: "❌ Escribe un nombre para buscar un logro.", flags: MessageFlags.Ephemeral });
                return;
            }
            await actualizar(interaction, vitrinaPanel.pantalla(interaction.guildId, userId, parts[3], { busqueda: texto }));
            return;
        }
        if (interaction.customId.startsWith("perfil_modalbuscarlogros_")) {
            const token = logrosPanel.tokenBusqueda(interaction.fields.getTextInputValue("texto"));
            if (!token) {
                await interaction.reply({ content: "❌ Escribe un nombre para buscar un logro.", flags: MessageFlags.Ephemeral });
                return;
            }
            await actualizar(interaction, perfil.buildLogros(interaction.guildId, userId, parts[3], 0, secretos, `q-${token}`));
            return;
        }
        const texto = interaction.fields.getTextInputValue("pagina").trim();
        const pagina = Number(texto);
        if (!/^\d+$/.test(texto) || pagina < 1) {
            await interaction.reply({ content: "❌ Escribe un número de página (1 o más).", flags: MessageFlags.Ephemeral });
            return;
        }
        await actualizar(interaction, perfil.buildLogros(interaction.guildId, userId, parts[3], pagina - 1, secretos, parts[5] || "todos"));
    },
};
