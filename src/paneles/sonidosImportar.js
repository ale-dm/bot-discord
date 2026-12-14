// 📺 Traer un sonido de YouTube desde el panel (#750): formulario, vista previa privada y soltarlo, guardarlo o proponerlo.
// La vista previa la usan también los favoritos de MyInstants.
const {
    ActionRowBuilder,
    AttachmentBuilder,
    ButtonBuilder,
    ButtonStyle,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    LabelBuilder,
    MessageFlags,
} = require("discord.js");
const youtube = require("../services/youtubeAudio");
const directo = require("../systems/sonidos/directo");
const ultimo = require("./sonidoUltimo");
const sonidos = require("../systems/sonidos");
const importar = require("../systems/sonidos/importar");
const { esAdmin } = require("../core/permisos");
const ventajas = require("../systems/ventajas");
const { createLogger } = require("../core/logger");
const { efimero } = require("../discord/respuestas");

const log = createLogger("Sonidos");
const enCurso = new Set(); // userId con una descarga a medias

const campo = (id, etiqueta, { obligatorio = true, ejemplo, max = 200 } = {}) => {
    const entrada = new TextInputBuilder().setCustomId(id).setStyle(TextInputStyle.Short).setRequired(obligatorio).setMaxLength(max);
    if (ejemplo) entrada.setPlaceholder(ejemplo);
    return new LabelBuilder().setLabel(etiqueta).setTextInputComponent(entrada);
};

const modalYoutube = () =>
    new ModalBuilder()
        .setCustomId("sonido_modal_imp_youtube")
        .setTitle("📺 Sonido desde YouTube")
        .addLabelComponents(
            campo("enlace", "Enlace del vídeo", { ejemplo: "https://youtu.be/…" }),
            campo("inicio", "Desde (vacío = el principio)", { obligatorio: false, ejemplo: "1:23", max: 8 }),
            campo("fin", `Hasta (como mucho ${youtube.MAX_SEGUNDOS} s después)`, { obligatorio: false, ejemplo: "1:30", max: 8 }),
            campo("nombre", "Cómo se llama", { max: 32 }),
        );

/** Los admins guardan directamente; desde cierto nivel, también el resto (#795). */
const guardaDirecto = (interaction) => esAdmin(interaction) || ventajas.tiene(interaction.guildId, interaction.user.id, "sin_aprobacion");

/** La vista previa privada: el audio adjunto y los botones para guardarlo (o proponerlo). */
function vistaPrevia(interaction, nombre, datos) {
    const token = importar.preparar(interaction.guildId, interaction.user.id, { nombre, datos });
    const boton = (id, texto, estilo) => new ButtonBuilder().setCustomId(`${id}_${token}`).setLabel(texto).setStyle(estilo);
    const guardar = guardaDirecto(interaction) ? "💾 Guardar" : "📥 Proponer";
    return {
        content: `👂 **${nombre}** · escúchalo antes de añadirlo.`,
        files: [new AttachmentBuilder(datos, { name: `${nombre.replace(/[^\p{L}\p{N}]+/gu, "-") || "sonido"}.mp3` })],
        components: [
            new ActionRowBuilder().addComponents(
                boton("sonido_imp_play", "▶ Soltar en el canal", ButtonStyle.Primary),
                boton("sonido_imp_ok", guardar, ButtonStyle.Success),
                boton("sonido_imp_no", "Descartar", ButtonStyle.Secondary),
            ),
        ],
    };
}

/** Hace una descarga de esa persona, de una en una, y contesta con la vista previa o el motivo. */
async function traer(interaction, nombre, descargar) {
    const quien = interaction.user.id;
    if (enCurso.has(quien)) return interaction.editReply({ content: "Ya estoy descargando otro tuyo: espera un momento." });
    enCurso.add(quien);
    try {
        const r = await descargar();
        if (!r.ok) {
            if (r.detalle) log.warn(`No se pudo traer «${nombre}»: ${r.detalle}`);
            return interaction.editReply({ content: `❌ ${r.motivo}`, components: [], files: [] });
        }
        return interaction.editReply(vistaPrevia(interaction, nombre, r.datos));
    } finally {
        enCurso.delete(quien);
    }
}

async function enviarYoutube(interaction, deps) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const leer = (id) => interaction.fields.getTextInputValue(id);
    const enlace = youtube.validarEnlace(leer("enlace"));
    if (!enlace) return interaction.editReply("❌ Pega un enlace de YouTube que empiece por https://.");
    const tramo = youtube.validarTramo(leer("inicio"), leer("fin"));
    if (!tramo.ok) return interaction.editReply(`❌ ${tramo.motivo}`);
    const nombre = sonidos.validarNombre(leer("nombre"));
    if (!nombre.ok) return interaction.editReply(`❌ ${nombre.motivo}`);
    return traer(interaction, nombre.nombre, () => (deps.descargarTramo || youtube.descargarTramo)({ enlace, ...tramo }));
}

/** ▶ Soltar la vista previa en el canal, sin guardarla. */
async function soltar(interaction, token, deps) {
    const motivo = directo.motivoNoPuede(interaction.guildId, interaction.member, { admin: esAdmin(interaction) });
    if (motivo) return interaction.reply(efimero(`🔒 ${motivo}`));
    const p = importar.obtener(token, interaction.user.id);
    if (!p) return interaction.reply(efimero("❌ Ha caducado: vuelve a buscarlo."));
    await interaction.deferUpdate();
    let dejaDeSonar = null;
    const clave = `suelto:${interaction.user.id}`;
    const canal = interaction.member?.voice?.channel ?? null;
    const r = await directo.soltarDatos(
        interaction.guildId,
        canal,
        { clave, datos: p.datos },
        {
            ...deps,
            alEmpezar: () => {
                dejaDeSonar = ultimo.anunciar(interaction, { id: clave, nombre: p.nombre });
            },
        },
    );
    dejaDeSonar?.();
    if (!r.ok) return interaction.followUp(efimero(`❌ ${r.motivo}`));
}

/** Guardar o descartar la vista previa. */
function decidir(interaction, accion, token) {
    if (accion === "no") {
        importar.descartar(token);
        return interaction.update({ content: "Descartado.", components: [], files: [] });
    }
    const r = importar.confirmar(token, interaction.user.id, { admin: guardaDirecto(interaction) });
    if (!r.ok) return interaction.reply(efimero(`❌ ${r.motivo}`));
    const texto = r.propuesto
        ? `📥 **${r.nombre}** enviado. Cuando un admin lo revise, te aviso por DM.`
        : `✅ **${r.nombre}** añadido al panel.`;
    return interaction.update({ content: texto, components: [], files: [] });
}

/** Los botones y el formulario `sonido_imp_*` / `sonido_modal_imp_*`. `deps` es para los tests. */
function manejar(interaction, deps = {}) {
    const id = interaction.customId;
    if (id === "sonido_imp_youtube") return interaction.showModal(modalYoutube());
    if (id === "sonido_modal_imp_youtube") return enviarYoutube(interaction, deps);
    const decision = /^sonido_imp_(ok|no|play)_(.+)$/.exec(id);
    if (!decision) return;
    return decision[1] === "play" ? soltar(interaction, decision[2], deps) : decidir(interaction, decision[1], decision[2]);
}

module.exports = { manejar, modalYoutube, vistaPrevia };
