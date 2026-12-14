// 📺🔎 Traer un sonido de YouTube o de MyInstants desde el panel (#750, #752): formulario, vista previa privada y confirmar.
const {
    ActionRowBuilder,
    AttachmentBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    LabelBuilder,
    MessageFlags,
} = require("discord.js");
const youtube = require("../services/youtubeAudio");
const myinstants = require("../services/myinstants");
const sonidos = require("../systems/sonidos");
const importar = require("../systems/sonidos/importar");
const { esAdmin } = require("../core/permisos");
const { createLogger } = require("../core/logger");
const { efimero } = require("../discord/respuestas");

const log = createLogger("Sonidos");
const busquedas = new Map(); // userId -> resultados de su última búsqueda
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

const modalMyInstants = () =>
    new ModalBuilder()
        .setCustomId("sonido_modal_imp_mi")
        .setTitle("🔎 Buscar en MyInstants")
        .addLabelComponents(campo("consulta", "Qué buscas", { ejemplo: "bruh", max: 50 }));

/** La vista previa privada: el audio adjunto y los botones para guardarlo (o proponerlo). */
function vistaPrevia(interaction, nombre, datos) {
    const token = importar.preparar(interaction.guildId, interaction.user.id, { nombre, datos });
    const boton = (id, texto, estilo) => new ButtonBuilder().setCustomId(`${id}_${token}`).setLabel(texto).setStyle(estilo);
    const guardar = esAdmin(interaction) ? "💾 Guardar" : "📥 Proponer";
    return {
        content: `👂 **${nombre}** · escúchalo antes de añadirlo.`,
        files: [new AttachmentBuilder(datos, { name: `${nombre.replace(/[^\p{L}\p{N}]+/gu, "-") || "sonido"}.mp3` })],
        components: [
            new ActionRowBuilder().addComponents(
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

async function enviarBusqueda(interaction, deps) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const r = await (deps.buscar || myinstants.buscar)(interaction.fields.getTextInputValue("consulta"));
    if (!r.ok) return interaction.editReply(`❌ ${r.motivo}`);
    if (!r.resultados.length) return interaction.editReply("No hay ningún sonido con ese nombre en MyInstants.");
    busquedas.set(interaction.user.id, r.resultados);
    const menu = new StringSelectMenuBuilder()
        .setCustomId("sonido_imp_elegir")
        .setPlaceholder("Elige uno para escucharlo")
        .addOptions(r.resultados.map((s, i) => ({ label: s.nombre.slice(0, 100), value: String(i) })));
    return interaction.editReply({ content: "🔎 Esto he encontrado:", components: [new ActionRowBuilder().addComponents(menu)] });
}

async function elegir(interaction, deps) {
    const elegido = busquedas.get(interaction.user.id)?.[Number(interaction.values[0])];
    if (!elegido) return interaction.reply(efimero("La búsqueda ha caducado: vuelve a buscar."));
    await interaction.deferUpdate();
    const archivo = { nombreArchivo: "s.mp3", url: elegido.url };
    return traer(interaction, importar.acortar(elegido.nombre), () => (deps.descargar || sonidos.descargar)(archivo));
}

/** Guardar o descartar la vista previa. */
function decidir(interaction, accion, token) {
    if (accion === "no") {
        importar.descartar(token);
        return interaction.update({ content: "Descartado.", components: [], files: [] });
    }
    const r = importar.confirmar(token, interaction.user.id, { admin: esAdmin(interaction) });
    if (!r.ok) return interaction.reply(efimero(`❌ ${r.motivo}`));
    const texto = r.propuesto
        ? `📥 **${r.nombre}** enviado. Cuando un admin lo revise, te aviso por DM.`
        : `✅ **${r.nombre}** añadido al panel.`;
    return interaction.update({ content: texto, components: [], files: [] });
}

/** Los botones, el menú y los formularios `sonido_imp_*` / `sonido_modal_imp_*`. `deps` es para los tests. */
function manejar(interaction, deps = {}) {
    const id = interaction.customId;
    if (id === "sonido_imp_youtube") return interaction.showModal(modalYoutube());
    if (id === "sonido_imp_mi") return interaction.showModal(modalMyInstants());
    if (id === "sonido_modal_imp_youtube") return enviarYoutube(interaction, deps);
    if (id === "sonido_modal_imp_mi") return enviarBusqueda(interaction, deps);
    if (id === "sonido_imp_elegir") return elegir(interaction, deps);
    const decision = /^sonido_imp_(ok|no)_(.+)$/.exec(id);
    if (decision) return decidir(interaction, decision[1], decision[2]);
}

module.exports = { manejar, modalYoutube, modalMyInstants };
