// /perfil [usuario] [seccion]: todo lo tuyo (o de otra persona, que también se ve entero) en pestañas:
// 👤 Perfil · 💰 Economía · 🎲 Juegos · 🏅 Logros · 🏆 Rankings (y 🍿 Plex, desde 👤 Perfil: una fila de botones no
// admite una sexta pestaña), más el desplegable Más (solo en tu perfil: ajustes, pase y pendiente). Sustituye a
// /nivel, /logros y /banco. Las acciones (ingresar, sacar, transferir) solo salen en tu propio perfil. Los ids llevan
// quién mira (owner, posición [2]) y de quién es el perfil (target). Las pantallas están en src/paneles.
const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const xp = require("../../systems/xpSystem");
const perfil = require("../../paneles/perfil");
const logrosPanel = require("../../paneles/perfil/logros");
const compararPanel = require("../../paneles/perfil/comparar");
const { atenderCompararLogros } = require("../../perfil/compararLogros");
const vitrinaPanel = require("../../paneles/perfil/vitrina");
const economia = require("../../paneles/economia");
const colorNombre = require("../../paneles/perfil/color");
const tarjetaNombre = require("../../paneles/perfil/tarjeta");
const perfilPrivado = require("../../systems/perfilPrivado");
const { crearMenuVerPerfil } = require("../../perfil/menuVerPerfil");
const { responderPortada } = require("../../juegos/casino/respuesta");
const { actualizar, responderInicial, responderPrivado } = require("../../perfil/respuestaV2");
const { esMensajePrivado } = require("../../discord/respuestas");
const { pantallaAviso } = require("../../paneles/perfil/pantallaV2");
const { origenDeId } = require("../../paneles/perfil/perfilSecciones");
const { origenDeId: origenDeSeccion } = require("../../paneles/perfil/secciones");
const { buildAjustes } = require("../../paneles/perfil/ajustes");
const { buildPendiente } = require("../../paneles/perfil/pendiente");
const { traducirAntiguo, preferencia } = require("../../perfil/perfilAntiguo");
const { pantallaPase } = require("../../paneles/pase");
const { atenderMas } = require("../../perfil/mas");
const { atenderVitrina, atenderVitrinaPendiente } = require("../../perfil/vitrinaBotones");
const { decodificarPendiente } = require("../../paneles/perfil/vitrinaCodigo");
const guildSettings = require("../../systems/guildSettings");
const avisoRapido = (content) => ({ content, flags: MessageFlags.Ephemeral, allowedMentions: { parse: [] } });
const { extraDeBoton, nombreDe, atenderInfo, atenderSeccionEconomia, atenderSeccionPerfil } = require("../../perfil/perfilBotones");

// La pantalla de una pestaña. `extra`: página, secretos, filtro o aviso (logros), o tipo y página (rankings).
async function pantalla(interaction, seccion, ownerId, targetId, extra = {}) {
    const guild = interaction.guild;
    const origen = extra.origen || null;
    switch (seccion) {
        case "eco":
            return economia.buildEconomia({
                viewerId: ownerId,
                targetId,
                nombre: await nombreDe(interaction, targetId),
                guildId: guild.id,
                guild,
                aviso: extra.aviso || null,
                seccion: extra.seccion || null,
            });
        case "juegos":
            return require("../../paneles/casino").buildHome(ownerId, guild.id);
        case "logros":
            return perfil.buildLogros(
                guild.id,
                ownerId,
                targetId,
                extra.page || 0,
                Boolean(extra.secretos),
                extra.filtro,
                extra.aviso || null,
            );
        case "rankings": {
            const privado = extra.privado ?? esMensajePrivado(interaction);
            return perfil.buildRankings(guild, ownerId, targetId, extra.tipo || "nivel", extra.page || 0, privado);
        }
        case "recompensas":
            return perfil.buildRecompensas(guild, ownerId, targetId, { origen });
        case "plex":
            return perfil.buildPlex(guild, ownerId, targetId, { origen });
        case "detalles":
            return perfil.buildDetalles(guild, ownerId, targetId, { origen, seccion: extra.seccion || null });
        case "records":
            return perfil.buildRecords(guild, ownerId, targetId, { origen });
        case "pase":
            return pantallaPase(guild.id, ownerId, "resumen", { guild });
        case "pendiente":
            return buildPendiente(guild.id, ownerId, { interaccion: interaction });
        default:
            return perfil.buildPerfil(guild, ownerId, targetId, extra.aviso || null, {
                tarjeta: true,
                seccion: extra.abierta || null,
            });
    }
}

/** La vuelta desde un botón antiguo (mensaje de /nivel, /logros o /perfil anterior). */
async function atenderAntiguo(interaction, antiguo, userId) {
    await actualizar(interaction, () => pantalla(interaction, antiguo.seccion, userId, antiguo.target, antiguo.extra), {
        animada: antiguo.seccion === "eco",
    });
}

/** La pestaña 🎲 Juegos abre el casino en un mensaje nuevo privado (#1005): el perfil sigue en su mensaje. */
async function abrirCasino(interaction, userId) {
    const extra = { flags: MessageFlags.Ephemeral, withResponse: true };
    const respuesta = await responderPortada(interaction, "reply", { userId, guildId: interaction.guildId, extra });
    const id = respuesta?.resource?.message?.id || respuesta?.interaction?.responseMessageId || respuesta?.id;
    if (id) perfilPrivado.marcar(id);
}
/** Un botón o menú antiguo de reclamar logros: responde que ya se cobran solos y no paga nada. */
async function avisarLogroCobrado(interaction, userId, filtro) {
    const aviso = "✅ Los premios de los logros ya se cobran solos al conseguirlos.";
    await actualizar(interaction, () => perfil.buildLogros(interaction.guildId, userId, userId, 0, false, filtro, aviso));
}

/** Responde con el perfil o la comparación. Lo usa el comando y, en privado, el menú contextual (#990). */
async function abrirPerfil(interaction, { targetId = null, conId = null, seccion = "perfil", privado = false } = {}) {
    if (!interaction.guild) {
        await interaction.reply(avisoRapido("Este comando solo funciona en servidores."));
        return;
    }
    const target = targetId || interaction.user.id;
    const esAjustes = seccion === "ajustes";
    const esPendiente = seccion === "pendiente";
    if ((esAjustes || esPendiente) && String(target) !== String(interaction.user.id)) {
        const aviso = esAjustes ? "⛔ Solo puedes ver y cambiar tus propios ajustes." : "⛔ Solo puedes ver tu propio pendiente.";
        await interaction.reply(avisoRapido(aviso));
        return;
    }
    const esPase = seccion === "pase";
    if (esPase && String(target) !== String(interaction.user.id)) {
        await interaction.reply(avisoRapido("⛔ Solo puedes ver tu propio pase."));
        return;
    }
    if (esPase) {
        const acl = guildSettings.isCommandAllowed(interaction, "pase");
        if (!acl.ok) {
            await interaction.reply(avisoRapido(acl.message || "⛔ Acción no permitida aquí."));
            return;
        }
    }
    if (!esAjustes && !esPase && !esPendiente && conId && String(conId) === String(target)) {
        await interaction.reply(avisoRapido("⚖️ Elige a otra persona distinta para comparar dos perfiles."));
        return;
    }
    const construir = async () => {
        if (esPendiente) return buildPendiente(interaction.guild.id, interaction.user.id, { interaccion: interaction });
        xp.ensureGuildDefaults(interaction.guild.id);
        require("../../systems/casinoTransactions").registrarUsuario(interaction.user.id, interaction.user.username, interaction.user.tag);
        if (esAjustes) return buildAjustes(interaction.guild.id, interaction.user.id);
        if (esPase) return pantalla(interaction, "pase", interaction.user.id, interaction.user.id);
        if (conId) return compararPanel.buildComparar(interaction.guild, interaction.user.id, target, conId);
        return pantalla(interaction, seccion, interaction.user.id, target, { privado: privado || esAjustes || esPase });
    };
    await responderInicial(interaction, construir, { privado: privado || esAjustes || esPase || esPendiente });
}

module.exports = {
    // Menú contextual «Ver perfil» (#990): clic derecho o mantener pulsado en una persona.
    contextMenus: [crearMenuVerPerfil(abrirPerfil)],
    abrirPerfil,
    componentHandlers: [
        { types: ["button"], prefixes: ["perfil_", "nivel_", "logros_"], method: "handleButton", acl: "perfil" },
        {
            types: ["stringSelect"],
            prefixes: [
                "perfil_ranksel_",
                "perfil_reclamar_",
                "perfil_logrosfiltro_",
                "perfil_colorsel_",
                "perfil_tarjetasel_",
                "perfil_vitrinasel_",
                "perfil_mas_",
                "perfil_ajustesel_",
                "logros_",
            ],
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
                    { name: "⚙️ Mis ajustes", value: "ajustes" },
                    { name: "🛡️ Pase", value: "pase" },
                    { name: "📌 Pendiente", value: "pendiente" },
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
            await interaction.reply(avisoRapido("Solo disponible en servidores."));
            return;
        }
        // Quién abrió el panel: en los ids nuevos va en [2]; en los antiguos, la metadata del mensaje.
        const parts = id.split("_");
        const antiguo = traducirAntiguo(id, userId);
        const ownerId = antiguo
            ? interaction.message?.interaction?.user?.id || interaction.message?.interactionMetadata?.user?.id || userId
            : parts[2];
        if (ownerId && ownerId !== userId) {
            await interaction.reply(avisoRapido("⛔ Solo quien abrió el panel puede usar estos botones."));
            return;
        }
        if (antiguo?.seccion === "juegos" || (!antiguo && parts[1] === "juegos")) {
            await abrirCasino(interaction, userId);
            return;
        }
        if (antiguo) return atenderAntiguo(interaction, antiguo, userId);
        if (parts[1] === "vtr") return atenderVitrinaPendiente(interaction, parts, userId);
        const [, accion, , targetId] = parts;
        const origen = origenDeId(id);
        if (accion === "ecosec") return atenderSeccionEconomia(interaction, parts, userId, targetId, pantalla);
        if (accion === "psec") return atenderSeccionPerfil(interaction, parts, userId, targetId, pantalla);
        if (await atenderInfo(interaction, accion, parts)) return;
        if (accion === "logrospagina") {
            await interaction.showModal(logrosPanel.modalPaginaLogros(userId, targetId, parts[4] === "1", parts[5] || "todos"));
            return;
        }
        if (accion === "color") return colorNombre.abrir(interaction, userId, targetId);
        if (accion === "colorok") return colorNombre.confirmar(interaction);
        if (accion === "colorcance") return colorNombre.cancelar(interaction);
        if (accion === "tarjeta") return tarjetaNombre.abrir(interaction, userId, targetId, origenDeSeccion(id));
        if (accion === "tarjetaok") return tarjetaNombre.confirmar(interaction);
        if (accion === "tarjetacance") return tarjetaNombre.cancelar(interaction);
        if (await atenderVitrina(interaction, accion, parts, userId, targetId)) return;
        if (accion === "comparar") {
            await responderPrivado(interaction, () => compararPanel.pantallaElegir(userId, targetId, origen), { marcar: false });
            return;
        }
        if (await atenderCompararLogros(interaction, accion, parts, userId, targetId)) return;
        if (accion === "masdetalles" || accion === "detsec") {
            const seccion = accion === "detsec" ? parts[4] || null : null;
            await actualizar(interaction, () => pantalla(interaction, "detalles", userId, targetId, { origen, seccion }));
            return;
        }
        if (await preferencia(interaction, accion, parts, userId, targetId)) return;
        // perfil_reclamartodo_{o}_{t}_{filtro}: botón antiguo; el premio ya se cobró solo al conseguirlo.
        if (accion === "reclamartodo") return avisarLogroCobrado(interaction, userId, parts[4]);
        // perfil_logros_{o}_{t}_{página}_{secretos}[_{filtro}] · perfil_rank_{o}_{t}_{tipo}_{página} · perfil_plex_{o}_{t}
        const extra = { ...extraDeBoton(accion, parts), origen };
        const seccion = { ver: "perfil", rank: "rankings" }[accion] || accion;
        await actualizar(interaction, () => pantalla(interaction, seccion, userId, targetId, extra), {
            animada: seccion === "rankings" || seccion === "eco",
        });
    },

    async handleSelect(client, interaction) {
        const userId = interaction.user.id;
        const id = interaction.customId;
        const parts = id.split("_");
        const ownerId = id.startsWith("logros_") ? userId : parts[2];
        if (ownerId !== userId) {
            await interaction.reply(avisoRapido("⛔ Solo quien abrió el panel puede usar estos botones."));
            return;
        }
        if (id.startsWith("perfil_colorsel_")) return colorNombre.elegir(interaction);
        if (id.startsWith("perfil_tarjetasel_")) return tarjetaNombre.elegir(interaction);
        if (id.startsWith("perfil_vitrinasel_") || id.startsWith("perfil_vtr_")) return vitrinaPanel.seleccionar(interaction);
        if (await atenderMas(interaction, parts, userId)) return;
        if (id.startsWith("perfil_ranksel_")) {
            await actualizar(interaction, () => pantalla(interaction, "rankings", userId, parts[3], { tipo: interaction.values[0] }), {
                animada: true,
            });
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
                    await interaction.reply(avisoRapido("⛔ Solo puedes editar tu propia vitrina."));
                    return;
                }
                await responderPrivado(interaction, () =>
                    vitrinaPanel.pantalla(interaction.guildId, userId, parts[3], { page: 0, guild: interaction.guild }),
                );
                return;
            }
            await actualizar(interaction, () =>
                pantalla(interaction, "logros", userId, parts[3], {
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
            await interaction.reply(avisoRapido("Solo disponible en servidores."));
            return;
        }
        if (parts[2] !== userId) {
            await interaction.reply(avisoRapido("⛔ Solo quien abrió el panel puede usar estos botones."));
            return;
        }
        const targetId = parts[3];
        const otroId = interaction.values?.[0];
        const origen = origenDeId(interaction.customId);
        if (!otroId || String(otroId) === String(targetId)) {
            await actualizar(interaction, () =>
                pantallaAviso("⚖️ Elige a otra persona distinta para comparar.", { color: 0x1abc9c, efimero: false }),
            );
            return;
        }
        await actualizar(interaction, () => compararPanel.buildComparar(interaction.guild, userId, targetId, otroId, { origen }));
    },

    // perfil_modalpagina_{o}_{t}_{secretos}[_{filtro}] (#665) y perfil_modalbuscarlogros_{o}_{t}_{secretos} (#688).
    async handleModal(client, interaction) {
        const userId = interaction.user.id;
        const parts = interaction.customId.split("_");
        if (parts[2] !== userId) {
            await interaction.reply(avisoRapido("⛔ Solo quien abrió el panel puede usar estos botones."));
            return;
        }
        const secretos = parts[4] === "1";
        if (interaction.customId.startsWith("perfil_vitrinamodal_")) {
            const texto = interaction.fields.getTextInputValue("texto").trim();
            if (parts[3] !== userId) {
                await interaction.reply(avisoRapido("⛔ Solo puedes editar tu propia vitrina."));
                return;
            }
            if (!logrosPanel.tokenBusqueda(texto)) {
                await interaction.reply(avisoRapido("❌ Escribe un nombre para buscar un logro."));
                return;
            }
            const codigo = parts[4];
            const dec = codigo !== undefined ? decodificarPendiente(interaction.guildId, codigo) : null;
            await actualizar(interaction, () =>
                vitrinaPanel.pantalla(interaction.guildId, userId, parts[3], {
                    busqueda: texto,
                    pendiente: dec && dec.hay && !dec.invalidos ? dec.ids : null,
                    aviso: dec?.invalidos ? "⚠️ No se pudo recuperar parte de la selección sin guardar; vuelve a marcar los logros." : null,
                    guild: interaction.guild,
                }),
            );
            return;
        }
        if (interaction.customId.startsWith("perfil_modalbuscarlogros_")) {
            const token = logrosPanel.tokenBusqueda(interaction.fields.getTextInputValue("texto"));
            if (!token) {
                await interaction.reply(avisoRapido("❌ Escribe un nombre para buscar un logro."));
                return;
            }
            await actualizar(interaction, () => perfil.buildLogros(interaction.guildId, userId, parts[3], 0, secretos, `q-${token}`));
            return;
        }
        const texto = interaction.fields.getTextInputValue("pagina").trim();
        const pagina = Number(texto);
        if (!/^\d+$/.test(texto) || pagina < 1) {
            await interaction.reply(avisoRapido("❌ Escribe un número de página (1 o más)."));
            return;
        }
        await actualizar(interaction, () =>
            perfil.buildLogros(interaction.guildId, userId, parts[3], pagina - 1, secretos, parts[5] || "todos"),
        );
    },
};
