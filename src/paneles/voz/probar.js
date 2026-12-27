// 🎧 Probar una frase en /voz (#702): el mismo formulario que ✍️ Decir, audio en privado y «▶ Soltar en el canal».
// Nada suena ni entra en la cola hasta confirmar; la prueba vive en memoria con caducidad, solo para su autor.
const { AttachmentBuilder, ButtonStyle, FileBuilder, MessageFlags } = require("discord.js");
const { createLogger } = require("../../core/logger");
const { efimero } = require("../../discord/respuestas");
const vozAjustes = require("../../systems/duende/vozAjustes");
const tts = require("../../systems/tts");
const vozPrueba = require("../../systems/vozPrueba");
const vozDiccionario = require("../../systems/vozDiccionario");
const vozEfectos = require("../../systems/vozEfectos");
const ttsService = require("../../services/tts");
const { FLAG_V2, SIN_MENCIONES, boton, contenedor, fila, texto } = require("../../panelSonidos/v2");
const { COLOR_AZUL, IDS, PANEL_ANTIGUO } = require("./constantes");
const { limpio, pantallaAviso, quienDe } = require("./comun");
const { vozDeFormulario, efectoDeFormulario, sonidoElegido } = require("./formularios");
const { filaGuardar, prepararLectura } = require("./guardarSonido");

const log = createLogger("Voz");
const ARCHIVO = "prueba-voz.wav";
const MSG_SIN_TEXTO = "❌ Escribe algo para que lo lea.";
const MSG_FALLO_SINTESIS = "❌ No he podido generar el audio ahora mismo. Prueba otra vez en un rato.";
const AVISO_EN_CURSO = "🎧 Ya estoy preparando otra prueba tuya: espera un momento.";
const AVISO_CADUCADA = "❌ Esta prueba ya no está disponible. Pídela de nuevo con 🎧 Probar.";
const enCurso = new Set(); // userId con una prueba generándose

/** Vista privada V2 con el audio adjunto y el botón de confirmar (deja sitio para más botones). */
function vistaPrueba(frase, etiqueta, datos, token, efecto = null, sonido = null) {
    const suEfecto = vozEfectos.etiqueta(efecto);
    const suSonido = sonido ? ` · sonido **${limpio(sonido.nombre)}** delante` : "";
    const hijos = [
        texto(
            `🎧 **Prueba en privado**\n«${limpio(frase)}»\nVoz: **${limpio(etiqueta)}**${suEfecto ? ` · efecto **${limpio(suEfecto)}**` : ""}${suSonido}. ` +
                "Escúchala aquí y pulsa **▶ Soltar en el canal** cuando quieras.",
        ),
        new FileBuilder().setURL(`attachment://${ARCHIVO}`),
        fila(boton(`${IDS.probarSoltar}${token}`, "▶ Soltar en el canal", ButtonStyle.Primary)),
    ];
    return {
        components: [contenedor(COLOR_AZUL, ...hijos)],
        files: [new AttachmentBuilder(datos, { name: ARCHIVO })],
        allowedMentions: SIN_MENCIONES,
        attachments: [],
        flags: FLAG_V2,
    };
}

/** Reserva el enfriamiento si el sistema lo tiene (para los tests con un doble mínimo). */
function reservarSiPuede(sistema, userId, deps) {
    return typeof sistema.reservar === "function" ? sistema.reservar(userId, deps.ahora) : { ok: true };
}

/** Envía el formulario: genera el audio (con límite de abuso) y lo adjunta en privado sin encolarlo. */
async function enviarModal(interaction, deps = {}) {
    if (!interaction.guildId) return interaction.reply(efimero(PANEL_ANTIGUO));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const sistema = deps.tts || tts;
    const maximo = sistema.MAX_TEXTO || tts.MAX_TEXTO;
    const frase = String(interaction.fields?.getTextInputValue("texto") ?? "")
        .trim()
        .slice(0, maximo);
    if (!frase) return interaction.editReply(MSG_SIN_TEXTO);
    const elegido = sonidoElegido(interaction, deps);
    if (!elegido.ok) return interaction.editReply(elegido.motivo);
    const sonido = elegido.sonido;
    const userId = String(interaction.user?.id ?? "");
    if (enCurso.has(userId)) return interaction.editReply(AVISO_EN_CURSO);
    const prueba = deps.vozPrueba || vozPrueba;
    const reserva = reservarSiPuede(prueba, userId, deps);
    if (!reserva.ok) return interaction.editReply(`⏳ Espera **${reserva.faltan}s** antes de probar otra frase.`);
    enCurso.add(userId);
    try {
        const voz = vozDeFormulario(interaction, deps);
        const efecto = efectoDeFormulario(interaction);
        const etiqueta = (deps.vozAjustes || vozAjustes).describir(voz);
        let wav;
        try {
            const sintetizar = deps.sintetizar || ttsService.synthesizeSpeech;
            const hablado = (deps.diccionario || vozDiccionario).aplicar(interaction.guildId, frase, maximo);
            wav = await sintetizar(hablado, { voice: voz.voz, velocidad: voz.velocidad, tono: voz.tono, volumen: voz.volumen });
            if (efecto) wav = await (deps.aplicarEfecto || vozEfectos.aplicar)(wav, efecto);
        } catch (e) {
            log.warn(`No pude generar la prueba de voz en ${interaction.guildId}: ${e.message}`);
            if (typeof prueba.liberar === "function") prueba.liberar(userId);
            return interaction.editReply(MSG_FALLO_SINTESIS);
        }
        const lectura = { texto: frase, voz, ...(efecto && { efecto }), ...(sonido && { sonido }) };
        const token = prueba.preparar(interaction.guildId, userId, lectura, deps.ahora);
        return interaction.editReply(vistaPrueba(frase, etiqueta, wav, token, efecto, sonido));
    } finally {
        enCurso.delete(userId);
    }
}

/** Confirma la prueba: encola la lectura con las reglas de Decir de ese momento y consume la prueba. */
async function confirmar(interaction, token, deps = {}) {
    const prueba = deps.vozPrueba || vozPrueba;
    const p = prueba.obtener(token, { guildId: interaction.guildId, userId: interaction.user?.id, ahora: deps.ahora });
    if (!p) return interaction.reply(efimero(AVISO_CADUCADA));
    let respondida = null;
    const avisar = (content) =>
        Promise.resolve(respondida)
            .then(() => interaction.followUp(efimero(content)))
            .catch((e) => log.warn(`No pude avisar de una prueba de /voz en ${interaction.guildId}: ${e.message}`));
    const r = (deps.tts || tts).encolar(
        interaction.guildId,
        {
            texto: p.texto,
            voz: p.voz,
            ...(p.efecto && { efecto: p.efecto }),
            ...(p.sonido && { sonido: p.sonido, miembro: interaction.member }),
            usuarioId: interaction.user?.id,
            autor: quienDe(interaction),
            canal: interaction.member?.voice?.channel ?? null,
            origen: "tts",
            avisar,
        },
        deps.ttsDeps || {},
    );
    if (!r.ok) return interaction.reply(efimero(r.motivo));
    prueba.consumir(token);
    const etiqueta = (deps.vozAjustes || vozAjustes).describir(p.voz);
    const suEfecto = vozEfectos.etiqueta(p.efecto);
    const adorno = `${suEfecto ? ` · efecto **${suEfecto}**` : ""}${p.sonido ? ` · sonido **${limpio(p.sonido.nombre)}** delante` : ""}`;
    const content = r.arranca
        ? `🔊 Soltada en el canal con voz **${etiqueta}**${adorno}.`
        : `🔁 Añadida a la cola (posición ${r.posicion}) — voz: **${etiqueta}**${adorno}`;
    const lectura = { texto: p.texto, voz: p.voz, ...(p.efecto && { efecto: p.efecto }) };
    const tokenSonido = prepararLectura(interaction.guildId, interaction.user?.id, lectura, deps);
    respondida = interaction.update({ ...pantallaAviso(content, filaGuardar(tokenSonido)), attachments: [] });
    return respondida;
}

/** Solo para tests: olvida las generaciones en curso. */
function _reiniciar() {
    enCurso.clear();
}

module.exports = {
    ARCHIVO,
    MSG_SIN_TEXTO,
    MSG_FALLO_SINTESIS,
    AVISO_EN_CURSO,
    AVISO_CADUCADA,
    vistaPrueba,
    enviarModal,
    confirmar,
    _reiniciar,
};
