// 🖼️ Estilo de la tarjeta de 👤 Perfil (#692), en ⚙️ Mis ajustes. El menú ofrece la automática y los rangos
// anteriores ya alcanzados con diseño; al elegir se dibuja la tarjeta grande real y solo se guarda al confirmar.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder, MessageFlags } = require("discord.js");
const xp = require("../../systems/xpSystem");
const vitrina = require("../../systems/logros/vitrina");
const { asegurar } = require("../../systems/miembrosPresentes");
const perfilTarjeta = require("../../systems/perfilTarjeta");
const { createLogger } = require("../../core/logger");
const { edicionV2, texto: textoV2 } = require("../v2Comun");
const { conImagen } = require("../v2");
const { enviarConImagen } = require("./imagen");
const { conOrigen, origenDeId } = require("./secciones");
const { pantalla } = require("./pantallaV2");
const { aplicarTituloConImagen, cargarAvatar, obtenerMiembro } = require("./imagenBase");
const { nombreDePerfil } = require("./basicos");
const { estiloDeClave } = require("../perfilDibujo/rangos");
const dibujo = require("../perfilDibujo");
const { avisoRapido, esPropia, enPrivado } = require("../../perfil/ajustesComun");
const { AUTOMATICA, estadoTarjeta, validarClave, estiloParaPrevia, textoSinAnteriores, datosDibujoTarjeta } = require("./estiloTarjeta");

const log = createLogger("PerfilTarjeta");
const COLOR = 0x5865f2;
const TITULO = "## 🖼️ Tarjeta del perfil";
const ARCHIVO = "tarjeta-vista-previa.png";
const ORIGENES = ["personal"];
const EXPLICACION =
    "Elige el color y el patrón de tu tarjeta de 👤 Perfil. Solo puedes usar el de tu rango actual o el de un rango " +
    "anterior que ya hayas alcanzado. La elección es por servidor y persona; si bajas de nivel o cambia tu rango, " +
    "vuelve la automática sin borrar tu elección.";

function recortar(valor, max = 100) {
    const s = String(valor ?? "");
    return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

/** El botón de 🖼️ Tarjeta para ⚙️ Mis ajustes. */
const botonTarjeta = (ownerId, targetId) =>
    new ButtonBuilder().setCustomId(`perfil_tarjeta_${ownerId}_${targetId}`).setLabel("🖼️ Tarjeta").setStyle(ButtonStyle.Secondary);

function filaVolver(ownerId, targetId, origen = null) {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId(conOrigen(`perfil_ajustes_${ownerId}_${targetId}`, origen))
            .setLabel("⚙️ Mis ajustes")
            .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId(`perfil_tarjetainfo_${ownerId}_${targetId}`).setLabel("ℹ️").setStyle(ButtonStyle.Secondary),
    );
}

function opcionesMenu(estado) {
    const opciones = [
        {
            label: `🎨 Automática (${estado.automatico.nombre})`,
            value: AUTOMATICA,
            description: "Usa el color y el patrón de tu rango actual",
            default: !estado.elegida,
        },
    ];
    for (const anterior of estado.anteriores) {
        const emoji = anterior.emoji ? `${anterior.emoji} ` : "";
        opciones.push({
            label: recortar(`${emoji}${anterior.titulo} · LVL ${anterior.nivel}`),
            value: anterior.clave,
            description: recortar(`Color y patrón de ${anterior.nombre}`),
            default: estado.elegida?.clave === anterior.clave,
        });
    }
    return opciones;
}

/** La pantalla privada del menú de estilos de tarjeta; sin rangos anteriores, explica por qué no hay menú. */
function pantallaMenu({ guildId, userId, ownerId = userId, targetId = userId, aviso = null, origen = null }) {
    const estado = estadoTarjeta(guildId, userId);
    const elementos = [];
    if (estado.anteriores.length) {
        elementos.push(textoV2("-# Elige el color y el patrón de tu tarjeta."));
        const menu = new StringSelectMenuBuilder()
            .setCustomId(conOrigen(`perfil_tarjetasel_${ownerId}_${targetId}`, origen))
            .setPlaceholder("Elige el estilo de tu tarjeta")
            .addOptions(opcionesMenu(estado));
        elementos.push(new ActionRowBuilder().addComponents(menu));
    } else {
        elementos.push(textoV2(textoSinAnteriores(estado)));
    }
    return pantalla({
        color: COLOR,
        titulo: TITULO,
        aviso,
        elementos,
        filas: [filaVolver(ownerId, targetId, origen)],
        usuarioId: userId,
    });
}

/** El botón de ⚙️ Mis ajustes: abre el menú en privado (en el mismo mensaje si ya lo es). */
function abrir(interaction, ownerId, targetId, origen = null) {
    return enPrivado(interaction, () =>
        pantallaMenu({ guildId: interaction.guildId, userId: interaction.user.id, ownerId, targetId, origen }),
    );
}

/** Dibuja la tarjeta grande real con el estilo elegido, sin crear la fila de XP. */
async function dibujarPrevia({ guild = null, guildId = guild?.id, userId, clave, member = null }) {
    const estado = estadoTarjeta(guildId, userId);
    const estilo = estiloParaPrevia(guildId, estado.nivel, estado.rango, clave);
    if (!estilo) return null;
    const presentes = guild ? await asegurar(guild) : null;
    const perfil = xp.datosTarjetaSinCrear(guildId, userId, presentes);
    const miembro = (guild ? await obtenerMiembro(guild, userId) : null) || member;
    const nombre = nombreDePerfil(miembro, userId);
    const avatarUrl = miembro?.user?.displayAvatarURL?.({ size: 256, extension: "png" }) || null;
    const avatar = avatarUrl ? await cargarAvatar(avatarUrl) : null;
    const titulo = xp.titleForLevel(guildId, perfil.nivel);
    const datos = {
        nombre,
        rango: titulo?.title || "Sin rango",
        estilo: estilo.clave,
        profile: perfil,
        vitrinaNombres: vitrina.visibles(guildId, userId, true).map((a) => a.name),
        evolucion: xp.evolucionXp(guildId, userId),
        avatarUrl,
    };
    return dibujo.renderizarTarjeta(datosDibujoTarjeta(datos, estilo.clave, avatar));
}

function textoPrevia(clave, png) {
    if (!png) {
        return "No he podido dibujar la vista previa, pero puedes elegir ese estilo igualmente. Pulsa ✅ Confirmar.";
    }
    if (clave === AUTOMATICA) {
        return "Así se verá tu tarjeta con el estilo automático de tu rango actual. Pulsa ✅ Confirmar para aplicarlo.";
    }
    return `Así se verá tu tarjeta con el estilo de **${estiloDeClave(clave)?.nombre || clave}** (rango anterior). Pulsa ✅ Confirmar para aplicarlo.`;
}

/** La pantalla privada de confirmación: la vista previa (si hay PNG) y Confirmar / Cancelar. */
function construirPrevia(ownerId, targetId, clave, png = null, { origen = null } = {}) {
    const payload = pantalla({
        color: COLOR,
        titulo: TITULO,
        bloques: [textoPrevia(clave, png)],
        filas: [
            new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setCustomId(conOrigen(`perfil_tarjetaok_${ownerId}_${targetId}_${clave}`, origen))
                    .setLabel("✅ Confirmar")
                    .setStyle(ButtonStyle.Success),
                new ButtonBuilder()
                    .setCustomId(conOrigen(`perfil_tarjetacance_${ownerId}_${targetId}`, origen))
                    .setLabel("↩️ Cancelar")
                    .setStyle(ButtonStyle.Secondary),
            ),
        ],
    });
    if (!png) return payload;
    const conFoto = conImagen(payload, png, { nombre: ARCHIVO });
    return aplicarTituloConImagen(conFoto, { ocultarTitulo: true, tituloPayload: TITULO });
}

/** Acepta la interacción antes de dibujar (o sin dibujar) y devuelve el método de respuesta a usar. */
async function diferir(interaction) {
    if (typeof interaction.deferUpdate === "function") {
        await interaction.deferUpdate();
        return "editReply";
    }
    if (typeof interaction.deferReply === "function") {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        return "editReply";
    }
    return "update";
}

async function responder(interaction, metodo, payload) {
    const cuerpo = (p) => edicionV2(p, { conservarAdjuntos: true });
    return enviarConImagen(interaction, metodo, payload, { cuerpo });
}

/** Envía la vista previa; si Discord rechaza el adjunto, la manda sin imagen. */
async function enviarPrevia(interaction, metodo, ownerId, targetId, clave, png, origen = null) {
    if (png) {
        try {
            return await responder(interaction, metodo, construirPrevia(ownerId, targetId, clave, png, { origen }));
        } catch (e) {
            log.warn(`No se pudo enviar la vista previa de la tarjeta ${clave}: ${e.message}`);
        }
    }
    return responder(interaction, metodo, construirPrevia(ownerId, targetId, clave, null, { origen }));
}

function pantallaResultado(color, texto, userId) {
    return pantalla({ color, titulo: TITULO, bloques: [texto], usuarioId: userId });
}

function datosDe(interaction) {
    const parts = interaction.customId.split("_");
    return { ownerId: parts[2], targetId: parts[3], clave: parts[4] };
}

/** Lo elegido en el menú: se valida que siga alcanzado y se enseña la vista previa antes de confirmar. */
async function elegir(interaction) {
    const { ownerId, targetId } = datosDe(interaction);
    if (!esPropia(interaction, ownerId, targetId)) {
        return interaction.reply(avisoRapido("⛔ Solo puedes cambiar tu propia tarjeta."));
    }
    if (!interaction.guildId) return interaction.reply(avisoRapido("Este ajuste solo funciona en servidores."));
    const clave = interaction.values?.[0];
    if (!clave) return interaction.reply(avisoRapido("❌ Esa opción ya no existe."));
    const nivel = xp.nivelDe(interaction.guildId, interaction.user.id);
    if (!validarClave(interaction.guildId, nivel, clave)) {
        return interaction.reply(avisoRapido("❌ Ese rango ya no está disponible para tu tarjeta."));
    }
    const metodo = await diferir(interaction);
    let png = null;
    try {
        png = await dibujarPrevia({
            guild: interaction.guild,
            guildId: interaction.guildId,
            userId: interaction.user.id,
            clave,
            member: interaction.member,
        });
    } catch (e) {
        log.warn(`No se pudo dibujar la vista previa de la tarjeta ${clave}: ${e.message}`);
    }
    return enviarPrevia(interaction, metodo, ownerId, targetId, clave, png, origenDeId(interaction.customId, ORIGENES));
}

/** ✅ Confirmar: vuelve a validar el rango y guarda la elección (o borra la fila para la automática). */
async function confirmar(interaction) {
    const { ownerId, targetId, clave } = datosDe(interaction);
    if (!esPropia(interaction, ownerId, targetId)) {
        return interaction.reply(avisoRapido("⛔ Solo puedes cambiar tu propia tarjeta."));
    }
    if (!interaction.guildId) return interaction.reply(avisoRapido("Este ajuste solo funciona en servidores."));
    if (!clave) return interaction.reply(avisoRapido("❌ Esa opción ya no existe."));
    const nivel = xp.nivelDe(interaction.guildId, interaction.user.id);
    if (!validarClave(interaction.guildId, nivel, clave)) {
        return interaction.reply(avisoRapido("❌ Ese rango ya no está disponible para tu tarjeta."));
    }
    const metodo = await diferir(interaction);
    let texto;
    if (clave === AUTOMATICA) {
        perfilTarjeta.borrar(interaction.guildId, interaction.user.id);
        texto = "🖼️ Tu tarjeta vuelve a usar el estilo automático de tu rango actual.";
    } else {
        perfilTarjeta.guardar(interaction.guildId, interaction.user.id, clave);
        texto = `🖼️ Tu tarjeta usa ahora el estilo de **${estiloDeClave(clave)?.nombre || clave}** (rango anterior).`;
    }
    return responder(interaction, metodo, pantallaResultado(COLOR, texto, interaction.user.id));
}

/** ↩️ Cancelar la vista previa: vuelve al menú sin guardar nada. */
async function cancelar(interaction) {
    const { ownerId, targetId } = datosDe(interaction);
    if (!esPropia(interaction, ownerId, targetId)) {
        return interaction.reply(avisoRapido("⛔ Solo puedes cambiar tu propia tarjeta."));
    }
    if (!interaction.guildId) return interaction.reply(avisoRapido("Este ajuste solo funciona en servidores."));
    const metodo = await diferir(interaction);
    const menu = pantallaMenu({
        guildId: interaction.guildId,
        userId: interaction.user.id,
        ownerId,
        targetId,
        origen: origenDeId(interaction.customId, ORIGENES),
    });
    return responder(interaction, metodo, menu);
}

module.exports = {
    COLOR,
    EXPLICACION,
    TITULO,
    AUTOMATICA,
    botonTarjeta,
    pantallaMenu,
    dibujarPrevia,
    construirPrevia,
    abrir,
    elegir,
    confirmar,
    cancelar,
};
