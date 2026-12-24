// 📺 YouTube en Opciones (#860): formulario, descarga única por persona y vista previa V2 con el audio adjunto.
const {
    AttachmentBuilder,
    ButtonStyle,
    FileBuilder,
    LabelBuilder,
    MessageFlags,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
} = require("discord.js");
const youtube = require("../../services/youtubeAudio");
const { efimero } = require("../../discord/respuestas");
const { esAdmin } = require("../../core/permisos");
const { createLogger } = require("../../core/logger");
const directo = require("../../systems/sonidos/directo");
const importar = require("../../systems/sonidos/importar");
const sonando = require("../../systems/sonidos/sonando");
const { registrarEspera } = require("../../systems/sonidos/latencia");
const sonidos = require("../../systems/sonidos");
const ventajas = require("../../systems/ventajas");
const { COLOR_AZUL, PANEL_ANTIGUO } = require("../constantes");
const { FLAG_V2, SIN_MENCIONES, boton, contenedor, escapeMarkdown, fila, quitarMenciones, texto } = require("../v2");
const { nombreAdjunto, pantallaAviso, quienDe } = require("./comun");

const log = createLogger("Sonidos");
const enCurso = new Set(); // userId con una descarga a medias

const campo = (id, etiqueta, { obligatorio = true, ejemplo, max = 200 } = {}) => {
    const entrada = new TextInputBuilder().setCustomId(id).setStyle(TextInputStyle.Short).setRequired(obligatorio).setMaxLength(max);
    if (ejemplo) entrada.setPlaceholder(ejemplo);
    return new LabelBuilder().setLabel(etiqueta).setTextInputComponent(entrada);
};

/** Formulario de YouTube con enlace, tramo y nombre. */
const modalYoutube = () =>
    new ModalBuilder()
        .setCustomId("snd_modal_yt")
        .setTitle("📺 Sonido desde YouTube")
        .addLabelComponents(
            campo("enlace", "Enlace del vídeo", { ejemplo: "https://youtu.be/…" }),
            campo("inicio", "Desde (vacío = el principio)", { obligatorio: false, ejemplo: "1:23", max: 8 }),
            campo("fin", `Hasta (como mucho ${youtube.MAX_SEGUNDOS} s después)`, { obligatorio: false, ejemplo: "1:30", max: 8 }),
            campo("nombre", "Cómo se llama", { max: 32 }),
        );

const nombreArchivoDe = (nombre) => nombreAdjunto(nombre, ".mp3");
const guardaDirecto = (interaction, deps = {}) =>
    esAdmin(interaction) || (deps.ventajas || ventajas).tiene(interaction.guildId, interaction.user.id, "sin_aprobacion");

/** La vista previa privada en V2: texto, audio adjunto referenciado por un FileBuilder y tres botones. */
function vistaPrevia(interaction, nombre, datos, deps = {}) {
    const imp = deps.importar || importar;
    const token = imp.preparar(interaction.guildId, interaction.user.id, { nombre, datos });
    const archivo = nombreArchivoDe(nombre);
    const etiqueta = escapeMarkdown(quitarMenciones(nombre));
    const guardar = guardaDirecto(interaction, deps) ? "💾 Guardar" : "📥 Proponer";
    const hijos = [
        texto(`👂 **${etiqueta}** · escúchalo antes de añadirlo.`),
        new FileBuilder().setURL(`attachment://${archivo}`),
        fila(
            boton(`snd_imp_play_${token}`, "▶ Soltar en el canal", ButtonStyle.Primary),
            boton(`snd_imp_ok_${token}`, guardar, ButtonStyle.Success),
            boton(`snd_imp_no_${token}`, "Descartar", ButtonStyle.Secondary),
        ),
    ];
    return {
        components: [contenedor(COLOR_AZUL, ...hijos)],
        files: [new AttachmentBuilder(datos, { name: archivo })],
        allowedMentions: SIN_MENCIONES,
        flags: FLAG_V2,
    };
}

/** Hace una descarga de esa persona, de una en una, y responde con la vista previa o el motivo. */
async function traer(interaction, nombre, descargar, deps = {}) {
    const quien = interaction.user.id;
    if (enCurso.has(quien)) return interaction.editReply("Ya estoy descargando otro tuyo: espera un momento.");
    enCurso.add(quien);
    try {
        const r = await descargar();
        if (!r.ok) {
            if (r.detalle) log.warn(`No se pudo traer «${nombre}»: ${r.detalle}`);
            return interaction.editReply(`❌ ${r.motivo}`);
        }
        return interaction.editReply(vistaPrevia(interaction, nombre, r.datos, deps));
    } finally {
        enCurso.delete(quien);
    }
}

/** 📺 YouTube: valida el formulario y arranca la descarga única. */
async function enviarYoutube(interaction, deps = {}) {
    if (!interaction.guildId) return interaction.reply(efimero(PANEL_ANTIGUO));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const leer = (id) => interaction.fields.getTextInputValue(id);
    const yt = deps.youtube || youtube;
    const enlace = yt.validarEnlace(leer("enlace"));
    if (!enlace) return interaction.editReply("❌ Pega un enlace de YouTube que empiece por https://.");
    const tramo = yt.validarTramo(leer("inicio"), leer("fin"));
    if (!tramo.ok) return interaction.editReply(`❌ ${tramo.motivo}`);
    const nombre = (deps.sonidos || sonidos).validarNombre(leer("nombre"));
    if (!nombre.ok) return interaction.editReply(`❌ ${nombre.motivo}`);
    return traer(interaction, nombre.nombre, () => (deps.descargarTramo || yt.descargarTramo)({ enlace, ...tramo }), deps);
}

/** ▶ Soltar en el canal la vista previa, sin guardarla y sin dar XP. */
async function soltar(interaction, p, deps = {}) {
    const dir = deps.directo || directo;
    const motivo = dir.motivoNoPuede(interaction.guildId, interaction.member, { admin: esAdmin(interaction) });
    if (motivo) return interaction.reply(efimero(`🔒 ${motivo}`));
    await interaction.deferUpdate();
    let dejaDeSonar = null;
    const clave = `suelto:${interaction.user.id}`;
    const canal = interaction.member?.voice?.channel ?? null;
    const r = await dir.soltarDatos(
        interaction.guildId,
        canal,
        { clave, datos: p.datos },
        {
            ...deps,
            userId: interaction.user.id,
            alEmpezar: (info) => {
                registrarEspera(interaction, info);
                dejaDeSonar = (deps.sonando || sonando).anunciar({
                    guildId: interaction.guildId,
                    sonidoId: clave,
                    nombre: p.nombre,
                    quien: quienDe(interaction),
                    ...(info?.efecto && { efecto: info.efecto }),
                });
            },
        },
    );
    dejaDeSonar?.();
    if (!r.ok) return interaction.followUp(efimero(`❌ ${r.motivo}`));
}

/** Guardar o proponer la vista previa; actualiza el mismo mensaje con un contenedor V2 de una línea. */
function decidir(interaction, accion, token, deps = {}) {
    const imp = deps.importar || importar;
    if (accion === "no") {
        imp.descartar(token);
        return interaction.update({ ...pantallaAviso("Descartado."), attachments: [] });
    }
    const r = imp.confirmar(token, interaction.user.id, { admin: guardaDirecto(interaction, deps) });
    if (!r.ok) return interaction.reply(efimero(`❌ ${r.motivo}`));
    const mensaje = r.propuesto
        ? `📥 **${r.nombre}** enviado. Cuando un admin lo revise, te aviso por DM.`
        : `✅ **${r.nombre}** añadido al panel.`;
    return interaction.update({ ...pantallaAviso(mensaje), attachments: [] });
}

/** Atiende snd_imp_(play|ok|no)_<token> con validación de dueño y servidor. */
function manejar(interaction, deps = {}) {
    const id = String(interaction.customId ?? "");
    const m = /^snd_imp_(play|ok|no)_(.+)$/.exec(id);
    if (!m) return interaction.reply(efimero(PANEL_ANTIGUO));
    const [, accion, token] = m;
    const imp = deps.importar || importar;
    const p = imp.obtener(token, interaction.user.id);
    if (!p || String(p.guildId) !== String(interaction.guildId)) {
        return interaction.reply(efimero("❌ Ha caducado: vuelve a buscarlo."));
    }
    return accion === "play" ? soltar(interaction, p, deps) : decidir(interaction, accion, token, deps);
}

/** Solo para tests. */
function _reiniciar() {
    enCurso.clear();
}

module.exports = { modalYoutube, enviarYoutube, traer, vistaPrevia, manejar, _reiniciar };
