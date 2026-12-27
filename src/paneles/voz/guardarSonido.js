// 💾 Guardar una lectura de /voz como sonido del panel de /sonidos (#706): un admin lo guarda directamente y el resto
// lo propone con las reglas de #637. La lectura pendiente vive en memoria y la clave va en el customId.
const { LabelBuilder, MessageFlags, ModalBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");
const { createLogger } = require("../../core/logger");
const { esAdmin } = require("../../core/permisos");
const { efimero } = require("../../discord/respuestas");
const ttsService = require("../../services/tts");
const sonidos = require("../../systems/sonidos");
const propuestas = require("../../systems/sonidos/propuestas");
const vozSonido = require("../../systems/vozSonido");
const vozDiccionario = require("../../systems/vozDiccionario");
const vozEfectos = require("../../systems/vozEfectos");
const { boton, fila } = require("../../panelSonidos/v2");
const { IDS } = require("./constantes");

const log = createLogger("Voz");
const AVISO_CADUCADO = "❌ Esta lectura ya no está disponible: vuelve a lanzarla y prueba otra vez.";
const MSG_FALLO_SINTESIS = "❌ No he podido generar el audio ahora mismo. Prueba otra vez en un rato.";
const NOMBRE_MODAL = "nombre";

const sistemaDe = (deps) => deps.vozSonido || vozSonido;

/** El botón de guardar como sonido para una lectura pendiente concreta. */
const botonGuardar = (token) => boton(`${IDS.sonidoGuardar}${token}`, "💾 Guardar como sonido");

/** La fila con el botón para añadir a una confirmación privada. */
const filaGuardar = (token) => fila(botonGuardar(token));

/** Apunta la lectura en memoria y devuelve su token. */
function prepararLectura(guildId, userId, lectura, deps = {}) {
    return sistemaDe(deps).preparar(guildId, userId, lectura, deps.ahora);
}

/** Formulario para pedir el nombre del sonido. */
function modalGuardar(token) {
    return new ModalBuilder()
        .setCustomId(`${IDS.modalSonido}${token}`)
        .setTitle("💾 Guardar como sonido")
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Cómo se llama")
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId(NOMBRE_MODAL)
                        .setStyle(TextInputStyle.Short)
                        .setMaxLength(sonidos.NOMBRE_MAX)
                        .setRequired(true),
                ),
        );
}

/** 💾 Guardar como sonido: valida que el botón siga vigente y es de quien pulsa, y pide el nombre. */
function abrirModal(interaction, token, deps = {}) {
    const p = sistemaDe(deps).obtener(token, {
        guildId: interaction.guildId,
        userId: interaction.user?.id,
        ahora: deps.ahora,
    });
    if (!p) return interaction.reply(efimero(AVISO_CADUCADO));
    return interaction.showModal(modalGuardar(token));
}

/** Sintetiza la lectura en WAV (con su efecto si lo tiene); devuelve { ok, wav, motivo }. */
async function sintetizarLectura(p, deps = {}, guildId = null) {
    try {
        const sintetizar = deps.sintetizar || ttsService.synthesizeSpeech;
        const hablado = (deps.diccionario || vozDiccionario).aplicar(guildId, p.texto);
        let wav = await sintetizar(hablado, {
            voice: p.voz?.voz,
            velocidad: p.voz?.velocidad,
            tono: p.voz?.tono,
            volumen: p.voz?.volumen,
        });
        if (p.efecto) wav = await (deps.aplicarEfecto || vozEfectos.aplicar)(wav, p.efecto);
        return { ok: true, wav };
    } catch (e) {
        log.warn(`No pude generar el sonido de una lectura: ${e.message}`);
        return { ok: false, motivo: MSG_FALLO_SINTESIS };
    }
}

/** Guarda directamente (admin) o propone (#637) el audio ya validado, por las vías de siempre. */
function guardarOProponer(interaction, nombre, formato, wav, deps = {}) {
    const guildId = interaction.guildId;
    const userId = interaction.user.id;
    const datos = { nombre: nombre.nombre, ext: formato.ext, datos: wav, userId };
    if ((deps.esAdmin || esAdmin)(interaction)) return { ...(deps.sonidos || sonidos).insertar(guildId, datos), directo: true };
    return { ...(deps.propuestas || propuestas).proponerDatos(guildId, datos), directo: false };
}

/** Envío del formulario: comprueba de nuevo la lectura, valida nombre y tamaño, y guarda o propone. */
async function enviarModal(interaction, token, deps = {}) {
    const sistema = sistemaDe(deps);
    const p = sistema.obtener(token, {
        guildId: interaction.guildId,
        userId: interaction.user?.id,
        ahora: deps.ahora,
    });
    if (!p) return interaction.reply(efimero(AVISO_CADUCADO));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const snd = deps.sonidos || sonidos;
    const nombre = snd.validarNombre(interaction.fields?.getTextInputValue(NOMBRE_MODAL));
    if (!nombre.ok) return interaction.editReply(`❌ ${nombre.motivo}`);
    const audio = await sintetizarLectura(p, deps, interaction.guildId);
    if (!audio.ok) return interaction.editReply(audio.motivo);
    const formato = snd.validarArchivo({ nombreArchivo: "lectura.wav", tamano: audio.wav?.length ?? 0 });
    if (!formato.ok) return interaction.editReply(`❌ ${formato.motivo}`);
    const r = guardarOProponer(interaction, nombre, formato, audio.wav, deps);
    if (!r.ok) return interaction.editReply(`❌ ${r.motivo}`);
    sistema.consumir(token);
    const mensaje = r.directo
        ? `✅ **${nombre.nombre}** añadido a /sonidos.`
        : `📥 **${nombre.nombre}** enviado. Cuando un admin lo revise, te aviso por DM.`;
    return interaction.editReply(mensaje);
}

module.exports = {
    AVISO_CADUCADO,
    MSG_FALLO_SINTESIS,
    NOMBRE_MODAL,
    botonGuardar,
    filaGuardar,
    prepararLectura,
    modalGuardar,
    abrirModal,
    enviarModal,
};
