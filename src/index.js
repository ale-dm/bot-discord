// Importar discord.js
const { Client, GatewayIntentBits, Collection, MessageFlags, Partials } = require("discord.js");
const path = require("path");
require("dotenv").config();
const { createLogger, logErrorSync, flushLogs, registerSecret } = require("./core/logger");
const { performance } = require("node:perf_hooks");
const { whoWhere, describeCommand, componentKind, describeComponentInput, runJob } = require("./core/interactionLog");
const latencias = require("./core/latencias");
const { esHandshakeAbandonado } = require("./core/erroresRed");
const usoComandos = require("./systems/usoComandos");
const sonidoEntrada = require("./systems/sonidos/entrada");
const sonidoSalida = require("./systems/sonidos/salida");
const sonidoCaos = require("./systems/sonidos/caos");

// Cada error registrado desde aquí puede acabar en una alerta por DM a los admins (se envían al conectar).
const alertas = require("./systems/alertas");
alertas.escucharErrores();

const log = createLogger("Bot");
const cmdLog = createLogger("Comando");
const compLog = createLogger("Componente");
const gwLog = createLogger("Discord");

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildMessageReactions,
    ],
    // Para recibir las reacciones a mensajes que no están en caché (XP por reacciones recibidas, #358).
    partials: [Partials.Message, Partials.Channel, Partials.Reaction],
});

// Los logros que se calculan sin el servidor a mano (casino, cripto) lo buscan aquí para anunciarse.
require("./systems/achievementsSystem").setClient(client);
// 🔔 Los sonidos ligados a eventos (#326) los toca el reproductor de sonidos en la presencia de /voz.
// 🛡️ Subir de nivel en el pase se anuncia en el canal que elija un admin (#344).
require("./systems/pase/pase").alSubirDeNivel((subida) => require("./systems/pase/avisos").anunciarNivel(client, subida));
// 🏦 El impuesto de patrimonio pregunta aquí qué roles tiene alguien para eximirle (#397).
require("./systems/patrimonio").usarResolutorDeRoles((guildId, userId) => [
    ...(client.guilds.cache.get(guildId)?.members.cache.get(userId)?.roles.cache.keys() ?? []),
]);
// 🔔 Las alertas de cuota (#345) se miran cada vez que se guardan cuotas nuevas.
require("./services/oddsApi").alRefrescarCuotas(() => require("./systems/apuestas/alertasCuota").comprobar(client));
// ⭐ Los equipos favoritos (#530) se avisan al aparecer partidos nuevos, con las cuotas que ya se han guardado.
require("./services/oddsApi").alRefrescarCuotas(() => require("./systems/apuestas/favoritos").avisarPartidos(client));
require("./systems/sonidos/eventos").conectar({ sonidos: require("./systems/sonidos"), presencia: require("./systems/presencia") });
// 🎲 El modo caos (#754) suena solo con la presencia activa y se rearma cuando vuelve a haber gente.
sonidoCaos.conectar({ sonidos: require("./systems/sonidos"), presencia: require("./systems/presencia") });

const cripto = require("./systems/cripto/mercado");
const xpSystem = require("./systems/xpSystem");
const guildSettings = require("./systems/guildSettings");
const activeGames = require("./systems/activeGames");
const bienvenida = require("./systems/bienvenida");
const mantenimiento = require("./systems/mantenimiento");
const { createComponentRouter } = require("./core/componentRouter");
const { menusDe, atenderMenuContextual } = require("./discord/menusContextuales");
const { replySafe, protegerPerfilPrivado } = require("./discord/respuestas");
// Mensajes de texto y filtros: src/core/mensajes.js
const { registrarMensajes } = require("./core/mensajes");
const { programarTareas } = require("./app/tareas");

const db = require("./core/db");
const { ROOT, COMMANDS_DIR, JUEGOS_DIR, PERFIL_DIR, PANELES_DIR } = require("./core/paths");

const { getAllJsFiles } = require("./core/cargarModulos");

// Cargar slash commands, menús contextuales y los componentes (botones, selects, modales) que declara cada módulo
client.slashCommands = new Collection();
client.contextMenus = new Collection();
const componentRouter = createComponentRouter();
try {
    const slashCommandsFiles = getAllJsFiles(COMMANDS_DIR);
    for (const file of slashCommandsFiles) {
        // Evita cargar archivos que no exportan un comando válido
        try {
            const slash = require(file);
            if (slash && slash.data && slash.data.name) {
                client.slashCommands.set(slash.data.name, slash);
            }
            for (const menu of menusDe(slash)) client.contextMenus.set(menu.data.name, menu);
            componentRouter.register(slash, path.relative(ROOT, file));
        } catch (e) {
            log.error(`No se pudo cargar el módulo ${path.relative(ROOT, file)}:`, e);
        }
    }
    // Los juegos, las apuestas, el dinero y los paneles no son comandos (se entra por /casino y /perfil), pero sus
    // botones sí se atienden. Los paneles solo tienen componentes cuando el panel los atiende (ver misJugadas).
    for (const file of [...getAllJsFiles(JUEGOS_DIR), ...getAllJsFiles(PERFIL_DIR), ...getAllJsFiles(PANELES_DIR)]) {
        try {
            componentRouter.register(require(file), path.relative(ROOT, file));
        } catch (e) {
            log.error(`No se pudo cargar el módulo ${path.relative(ROOT, file)}:`, e);
        }
    }
    log.info(`Cargados ${client.slashCommands.size} comandos, ${client.contextMenus.size} menús y ${componentRouter.size} rutas.`);
} catch (err) {
    log.error("Error cargando los comandos:", err);
}

// Claves guardadas desde el panel (Plex/Seerr): también se ocultan en los logs.
try {
    for (const row of db.prepare("SELECT value FROM guild_settings WHERE key IN ('plex.tautulli_api_key', 'seerr.api_key')").all()) {
        registerSecret(row.value);
    }
} catch (e) {
    log.debug("No se pudieron cargar las claves del panel para ocultarlas en los logs:", e.message);
}

// Apodos del Duende pendientes de importar (data/duende-apodos.seed.json), si los hay.
require("./systems/apodos").importarFicheroSiExiste();
// Personalidades y perfiles del Duende de los JSON antiguos (data/duende-personalities.json,
// data/duende-config.json), si quedan por importar a la BD.
require("./systems/duende/perfiles").importarJsonSiExiste();

// El estado de las partidas de casino vive en memoria: lo que quedara apostado en
// partidas a medias antes de este arranque se devuelve antes de aceptar interacciones.
const reembolsadas = activeGames.reembolsarPendientes();
if (reembolsadas > 0) log.info(`${reembolsadas} partidas de casino interrumpidas por el reinicio reembolsadas.`);

// Conecta el repintado de los paneles nuevos de sonidos y de voz, y restaura los de MyInstants.
function conectarPanelesSonidos(cliente) {
    require("./panelSonidos/repintado").conectar(cliente);
    require("./paneles/voz/repintado").conectar(cliente);
    require("./panelSonidos/myinstants")
        .restaurar(cliente)
        .catch((e) => log.warn(`No pude restaurar los paneles nuevos de MyInstants: ${e.message}`));
}

// Evento cuando el bot está listo
// "clientReady" (antes "ready", que discord.js 14 marca como obsoleto y quita en la 15).
client.once("clientReady", async () => {
    const guilds = [...client.guilds.cache.values()].map((g) => `${g.name} (${g.id})`).join(", ");
    log.info(`Conectado como ${client.user.tag} · ${client.guilds.cache.size} servidor(es): ${guilds}`);
    // Única línea de consola al arrancar; el detalle va a logs/app-log.txt.
    const n = client.guilds.cache.size;
    log.info(`Conectado como ${client.user.tag} · ${n} servidor${n === 1 ? "" : "es"} · ${client.slashCommands.size} comandos`);
    programarTareas(client);
    latencias.iniciarLog();
    latencias.iniciarBloqueos();
    // 🔊 El panel de sonidos se repinta cuando cambian los sonidos y vuelve de MyInstants (#858, #859, #891).
    conectarPanelesSonidos(client);
    // 🧹 Temporal (#891): retira los paneles clásicos registrados en sonido_paneles, sin publicar nada nuevo.
    runJob("Sonidos: retirar paneles clásicos (arranque)", () => require("./app/panelesSonidosAntiguos").retirar(client));
    // 🛡️ Las guardias de voz (#553) vuelven a su canal tras un reinicio; si el canal ya no está, se descartan.
    runJob("Guardias de voz (arranque)", () => require("./systems/guardia").recuperarAlArrancar(client));
    // 📅 Recordatorios del calendario (#540), cada minuto.
    require("./app/tareasCalendario").programarCalendario(client);
    // 🔁 Exchange (#533): lo no cruzado de los partidos que empiezan se devuelve (cada minuto).
    require("./app/tareasExchange").programarExchange();
    // 📨 Invitaciones (#522): la foto de los usos de cada invitación, para saber al entrar alguien cuál usó.
    runJob("Invitaciones (arranque)", () => require("./discord/envios/invitaciones").cargar(client));
    // ⌨️ El uso de comandos que aún queda en los logs pasa a la BD (solo la primera vez).
    runJob("Uso de comandos (importar logs)", () => usoComandos.importarDeLogs(client));

    // ¿El modelo de Gemini de cada servidor existe y usa herramientas? Mejor saberlo al arrancar que por un dato
    // inventado en el chat (una llamada a Gemini por modelo distinto). Si no existe o no usa herramientas, se cambia
    // solo por uno que funcione (GEMINI_FALLBACK_MODELS) y se avisa a los admins. Con el chat en OpenCode
    // (OPENCODE_CHAT=1) Gemini solo es el respaldo y no se gasta una llamada en probarlo.
    runJob("Comprobación del modelo de Gemini", async () => {
        if (!process.env.GOOGLE_API_KEY || require("./services/llm/opencode").chatActivo()) return;
        await require("./systems/duende/modeloGemini").comprobarAlArrancar([...client.guilds.cache.keys()]);
    });
    // Backfill roles para usuarios que subieron nivel antes de tener las recompensas configuradas
    for (const guild of client.guilds.cache.values()) {
        runJob(
            `Backfill de roles (${guild.name})`,
            async () => {
                const asignados = await require("./discord/envios/roles").backfillRoles(guild);
                if (asignados > 0) log.info(`Backfill: ${asignados} roles de nivel asignados en ${guild.name}`);
                // Después del backfill, que ya ha cargado los miembros del servidor: pedirlos otra vez
                // a la vez hacía que Discord limitara la petición ("opcode 8 was rate limited").
                await require("./systems/duende/perfiles").vincularPerfiles(guild);
            },
            { slowMs: 120_000 },
        );
    }
    setInterval(
        () =>
            runJob("Ticker TTCL", () => {
                // Con el servidor: sin él se usaba el precio base por defecto e ignoraba el configurado
                // en el panel, y la gráfica saltaba entre los dos precios cada 10 minutos.
                const currentPrice = cripto.getTtclPrecio();
                db.prepare("INSERT INTO cripto_ttcl_precios (precio, timestamp) VALUES (?, ?)").run(currentPrice, Date.now());
                createLogger("Cripto").debug(`Ticker TTCL: precio registrado ${Number(currentPrice).toFixed(2)}`);
            }),
        10 * 60 * 1000,
    );
});

// Función para actualizar la actividad del bot

// Estado de la conexión con Discord. Sin esto, una caída/reconexión del gateway o un
// rate limit no dejaban ningún rastro en los logs.
client.on("error", (e) => gwLog.error("Error del cliente de Discord:", e));
client.on("warn", (m) => gwLog.warn(m));
// Al apagar (Ctrl+C, docker stop) el propio bot cierra la conexión con código 1000: no es un aviso.
client.on("shardDisconnect", (ev, id) => {
    const code = ev?.code ?? "?";
    if (shuttingDown || code === 1000) gwLog.debug(`Shard ${id} desconectado (código ${code}, cierre normal)`);
    else gwLog.warn(`Shard ${id} desconectado inesperadamente (código ${code})`);
});
client.on("shardReconnecting", (id) => gwLog.info(`Shard ${id} reconectando...`));
client.on("shardResume", (id, replayed) => gwLog.info(`Shard ${id} reanudado (${replayed} eventos repetidos)`));
client.on("shardError", (e, id) => gwLog.error(`Error en el shard ${id}:`, e));
client.on("invalidated", () => gwLog.error("Sesión de Discord invalidada"));
client.on("guildCreate", (g) => gwLog.info(`Añadido a un servidor: ${g.name} (${g.id})`));
// 👋 Bienvenida a quien entra al servidor (#435): en el canal configurado; los bots no generan mensaje.
client.on("guildMemberAdd", (member) => {
    bienvenida.enviarBienvenida(member).catch((e) => gwLog.warn(`Error dando la bienvenida a ${member.id}:`, e));
    // 📨 Quién le invitó (#522).
    require("./discord/envios/invitaciones")
        .alEntrar(member)
        .catch((e) => gwLog.warn(`No se pudo apuntar la invitación de ${member.id}: ${e.message}`));
});
// ⏳ Un rol borrado cancela sus roles temporales activos (#543).
client.on("roleDelete", (role) => {
    try {
        require("./discord/envios/rolesTemporales").alBorrarRol(role.guild.id, role.id);
    } catch (e) {
        log.warn(`No se pudieron cancelar los roles temporales del rol borrado ${role.id}: ${e.message}`);
    }
});
client.on("guildDelete", (g) => gwLog.warn(`Expulsado o eliminado de un servidor: ${g.name ?? "?"} (${g.id})`));
client.rest.on("rateLimited", (info) =>
    gwLog.warn(
        `Rate limit de la API de Discord: ${info.method} ${info.route} · espera ${info.timeToReset} ms${info.global ? " (GLOBAL)" : ""}`,
    ),
);

// Con el modo mantenimiento activo, quien no es admin recibe el mensaje y no se sigue procesando su interacción.
async function frenarPorMantenimiento(interaction) {
    const mensaje = mantenimiento.mensajeSiBloquea(interaction);
    if (!mensaje) return false;
    log.info(
        `Mantenimiento: bloqueado ${interaction.commandName ? `/${interaction.commandName}` : interaction.customId} · ${whoWhere(interaction)}`,
    );
    await replySafe(interaction, { content: mensaje, flags: MessageFlags.Ephemeral });
    return true;
}

// Autocompletado de las opciones de un comando: lo responde el propio comando, sin ACL ni registro.
async function responderAutocompletado(interaction) {
    try {
        await client.slashCommands.get(interaction.commandName)?.autocomplete?.(client, interaction);
    } catch (e) {
        cmdLog.warn(`Autocompletado de /${interaction.commandName} falló: ${e.message}`);
    }
}

// ACL de un comando: si no se permite, avisa en privado y devuelve true.
async function denyByAcl(interaction, commandName, logger, what) {
    const acl = guildSettings.isCommandAllowed(interaction, commandName);
    if (acl.ok) return false;
    logger.info(`${what} denegado por ACL de /${commandName} · ${whoWhere(interaction)} · ${acl.message || ""}`);
    await replySafe(interaction, { content: acl.message || "⛔ Acción no permitida aquí.", flags: MessageFlags.Ephemeral });
    return true;
}

// Manejo de interacciones (slash commands)
client.on("interactionCreate", async (interaction) => {
    if (!interaction.isAutocomplete?.() && (await frenarPorMantenimiento(interaction))) return; // modo mantenimiento
    // ─── Botones, selects y formularios ───────────────────────────────────
    const route = componentRouter.match(interaction);
    if (route) {
        const what = `${componentKind(interaction)} ${interaction.customId}`;
        if (route.acl && (await denyByAcl(interaction, route.acl, compLog, what))) return;
        const t0 = Date.now();
        const medida = performance.now();
        try {
            await route.mod[route.method](client, protegerPerfilPrivado(interaction));
            compLog.info(`${what}${describeComponentInput(interaction)} · ${whoWhere(interaction)} · ${Date.now() - t0} ms`);
        } catch (e) {
            compLog.error(`${what} falló (${route.source}.${route.method}) · ${whoWhere(interaction)} · ${Date.now() - t0} ms`, e);
            await replySafe(interaction, { content: "Hubo un error al procesar esta acción.", flags: MessageFlags.Ephemeral });
        }
        latencias.registrar("componente", latencias.prefijoDe(interaction.customId), performance.now() - medida);
        return;
    }

    if (interaction.isAutocomplete?.()) return responderAutocompletado(interaction);

    // ─── Menús contextuales (clic derecho / mantener pulsado → Apps) ──────
    if (interaction.isContextMenuCommand?.()) {
        await atenderMenuContextual(client, interaction);
        return;
    }

    if (!interaction.isChatInputCommand()) {
        if (interaction.customId)
            compLog.warn(`Sin ruta para ${componentKind(interaction)} ${interaction.customId} · ${whoWhere(interaction)}`);
        return;
    }

    // ─── Slash commands ───────────────────────────────────────────────────
    const commandText = describeCommand(interaction);
    if (await denyByAcl(interaction, interaction.commandName, cmdLog, commandText)) return;
    const slashCommand = client.slashCommands.get(interaction.commandName);
    if (!slashCommand) {
        cmdLog.warn(`Comando desconocido ${commandText} (¿registrado en Discord pero sin módulo?) · ${whoWhere(interaction)}`);
        return;
    }

    const t0 = Date.now();
    try {
        await slashCommand.run(client, interaction);
        cmdLog.info(`${commandText} · ${whoWhere(interaction)} · ${Date.now() - t0} ms`);
        usoComandos.registrar(interaction.guildId, interaction.commandName);
        // Discord da 3 s para el primer acuse: si no se respondió ni se difirió, el usuario vio "la aplicación no respondió".
        if (!interaction.deferred && !interaction.replied) {
            cmdLog.warn(`${commandText} terminó sin responder ni diferir la interacción · ${whoWhere(interaction)}`);
        }
    } catch (e) {
        cmdLog.error(`${commandText} falló · ${whoWhere(interaction)} · ${Date.now() - t0} ms`, e);
        usoComandos.registrar(interaction.guildId, interaction.commandName, false);
        await replySafe(interaction, { content: "Hubo un error al ejecutar el comando.", flags: MessageFlags.Ephemeral });
    }
});

registrarMensajes(client);

// Manejo de errores globales
process.on("unhandledRejection", (reason) => {
    log.error("Promesa rechazada sin capturar (unhandledRejection):", reason);
});
process.on("warning", (w) => log.warn("Aviso de Node:", w));

// Apagado ordenado: vacía los logs, cierra Discord y la BD (hace checkpoint del WAL).
let shuttingDown = false;
async function shutdown(motivo, exitCode) {
    if (shuttingDown) return;
    shuttingDown = true;
    log.info(`Apagando El Duende (${motivo})...`);
    // Por si algo se cuelga cerrando: el proceso muere igualmente a los 5 s.
    setTimeout(() => process.exit(exitCode), 5000).unref();
    // Cerrar Discord cierra la voz: las guardias siguen guardadas para el siguiente arranque.
    require("./systems/guardia").apagando();
    try {
        await client.destroy();
    } catch (e) {
        log.warn("Error cerrando la conexión con Discord:", e);
    }
    try {
        // El historial del Duende se guarda en diferido (#486): lo pendiente se escribe antes de salir.
        require("./systems/duende/memoria").vaciarPendiente();
    } catch (e) {
        log.warn("Error guardando el historial del Duende:", e);
    }
    try {
        db.close();
    } catch (e) {
        log.warn("Error cerrando la base de datos:", e);
    }
    await flushLogs();
    process.exit(exitCode);
}

// Tras una excepción no capturada el proceso queda en un estado imposible de garantizar:
// se registra (de forma síncrona, para que no se pierda) y se sale con error. Docker
// (restart: unless-stopped) lo vuelve a levantar limpio.
process.on("uncaughtException", (err) => {
    // Salvo el socket abandonado de una reconexión, que no deja nada a medias (#633).
    if (esHandshakeAbandonado(err)) return gwLog.warn(`Handshake de un websocket abandonado: ${err.message}`);
    logErrorSync("[Bot] Excepción no capturada (uncaughtException), el proceso se reinicia:", err);
    void shutdown("uncaughtException", 1);
});
process.on("SIGTERM", () => void shutdown("SIGTERM", 0));
process.on("SIGINT", () => void shutdown("SIGINT", 0));

// Iniciar sesión con el token del archivo .env
client
    .login(process.env.TOKEN)
    .then(() => log.info("Sesión iniciada en Discord."))
    .catch((err) => {
        log.error("Error al iniciar sesión en Discord:", err);
    });

client.on("messageReactionAdd", (reaction, user) => {
    xpSystem
        .handleReactionXp(reaction, user)
        .then((xp) => {
            if (xp) return require("./discord/envios/xp").procesarResultadoXp(xp.guild, xp.member, xp.resultado);
        })
        .catch((e) => createLogger("XP").error(`Error procesando una reacción de ${user?.id}:`, e));
});

client.on("voiceStateUpdate", (oldState, newState) => {
    try {
        xpSystem.handleVoiceStateUpdate(oldState, newState);
    } catch (e) {
        createLogger("XP").error(`Error procesando cambio de estado de voz de ${newState?.id}:`, e);
    }
    sonidoEntrada.alEntrar(oldState, newState).catch((e) => log.warn(`Error con el sonido de entrada de ${newState?.id}: ${e.message}`));
    sonidoSalida.alSalir(oldState, newState).catch((e) => log.warn(`Error con el sonido de salida de ${newState?.id}: ${e.message}`));
    sonidoCaos.alCambiarVoz(oldState, newState);
});
