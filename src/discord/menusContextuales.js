// Menús contextuales de Discord (clic derecho o mantener pulsado → Apps), como «Ver perfil» (#990).
// Un módulo de src/commands puede exportar `contextMenus: [{ data, command, run }]`:
// - `data`: ContextMenuCommandBuilder que se registra en Discord (src/discord/registerCommands.js).
// - `command`: slash command del que hereda permisos, ACL (canales, roles, desactivado) y mantenimiento.
// - `run(client, interaction)`: igual que el `run` de un slash command.
const { MessageFlags } = require("discord.js");
const guildSettings = require("../systems/guildSettings");
const mantenimiento = require("../systems/mantenimiento");
const usoComandos = require("../systems/usoComandos");
const { createLogger } = require("../core/logger");
const { whoWhere } = require("../core/interactionLog");
const { replySafe } = require("./respuestas");

const log = createLogger("Menú contextual");

/** Los menús contextuales válidos que exporta un módulo (con nombre, `toJSON` y `run`). */
function menusDe(mod) {
    if (!mod || !Array.isArray(mod.contextMenus)) return [];
    return mod.contextMenus.filter((m) => m && m.data && typeof m.data.toJSON === "function" && m.data.name && typeof m.run === "function");
}

/** Atiende un menú contextual. El modo mantenimiento se mira también aquí por si se llama fuera de index.js. */
async function atenderMenuContextual(client, interaction) {
    const menu = client.contextMenus?.get?.(interaction.commandName);
    const what = `menú «${interaction.commandName}»`;
    if (!menu) {
        log.warn(`${what} desconocido · ${whoWhere(interaction)}`);
        return false;
    }
    const bloqueo = mantenimiento.mensajeSiBloquea(interaction);
    if (bloqueo) {
        log.info(`${what} bloqueado por mantenimiento · ${whoWhere(interaction)}`);
        await replySafe(interaction, { content: bloqueo, flags: MessageFlags.Ephemeral });
        return true;
    }
    if (menu.command) {
        const acl = guildSettings.isCommandAllowed(interaction, menu.command);
        if (!acl.ok) {
            log.info(`${what} denegado por ACL de /${menu.command} · ${whoWhere(interaction)} · ${acl.message || ""}`);
            await replySafe(interaction, { content: acl.message || "⛔ Acción no permitida aquí.", flags: MessageFlags.Ephemeral });
            return true;
        }
    }
    const t0 = Date.now();
    const destino = interaction.targetUser ? ` @${interaction.targetUser.username}` : "";
    try {
        await menu.run(client, interaction);
        log.info(`${what}${destino} · ${whoWhere(interaction)} · ${Date.now() - t0} ms`);
        usoComandos.registrar(interaction.guildId, menu.command || interaction.commandName);
        if (!interaction.deferred && !interaction.replied) {
            log.warn(`${what} terminó sin responder ni diferir la interacción · ${whoWhere(interaction)}`);
        }
    } catch (e) {
        log.error(`${what} falló · ${whoWhere(interaction)} · ${Date.now() - t0} ms`, e);
        usoComandos.registrar(interaction.guildId, menu.command || interaction.commandName, false);
        await replySafe(interaction, { content: "Hubo un error al procesar esta acción.", flags: MessageFlags.Ephemeral });
    }
    return true;
}

module.exports = { menusDe, atenderMenuContextual };
