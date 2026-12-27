// ⭐ Frases guardadas de /voz (#705): pantalla privada para guardar, lanzar y borrar tus frases (hasta 10 por persona y
// servidor). Lanzar aplica las reglas de ✍️ Decir con tu voz guardada o la del servidor; nadie ve ni lanza las ajenas.
const { ButtonStyle, LabelBuilder, ModalBuilder, StringSelectMenuBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");
const { createLogger } = require("../../core/logger");
const { efimero } = require("../../discord/respuestas");
const tts = require("../../systems/tts");
const vozAjustes = require("../../systems/duende/vozAjustes");
const vozFrases = require("../../systems/vozFrases");
const { SIN_MENCIONES, boton, contenedor, fila, privadoV2, recortar, separador, texto } = require("../../panelSonidos/v2");
const { COLOR_AZUL, IDS } = require("./constantes");
const { limpio, quienDe } = require("./comun");
const { vozDeSiempre } = require("./formularios");
const { filaGuardar, prepararLectura } = require("./guardarSonido");

const log = createLogger("Voz");
const CAMPO_NOMBRE = "nombre";
const CAMPO_TEXTO = "texto";
const AVISO_SIN_FRASE = "Esa frase ya no existe.";

const sistemaDe = (deps) => deps.vozFrases || vozFrases;

/** La voz «de siempre» de esa persona: su voz guardada o, si no, la del servidor. */
function vozParaLanzar(guildId, userId, deps = {}) {
    return vozDeSiempre(guildId, userId, deps);
}

/** Una línea de la lista con nombre y principio del texto, sin menciones ni markdown. */
function lineaFrase(f, i) {
    const nombre = recortar(limpio(f.nombre), 40);
    const cuerpo = recortar(
        limpio(
            String(f.texto ?? "")
                .replace(/\s+/g, " ")
                .trim(),
        ),
        70,
    );
    return `${i + 1}. **${nombre}** — ${cuerpo}`;
}

/** El menú para elegir una frase entre las guardadas. */
function menuFrases(frases, seleccionada) {
    const menu = new StringSelectMenuBuilder()
        .setCustomId(IDS.frasesMenu)
        .setPlaceholder("Elige una frase")
        .addOptions(
            frases.map((f) => ({
                label: recortar(f.nombre, 100),
                value: String(f.id),
                description: recortar(
                    String(f.texto ?? "")
                        .replace(/\s+/g, " ")
                        .trim(),
                    100,
                ),
                ...(seleccionada && String(seleccionada.id) === String(f.id) ? { default: true } : {}),
            })),
        );
    return fila(menu);
}

/** Pantalla privada V2 con las frases guardadas, el menú, el botón de guardar y las acciones de la elegida. */
function pantallaFrases(guildId, userId, { seleccionada = null, aviso = "" } = {}, deps = {}) {
    const frases = sistemaDe(deps).listar(guildId, userId);
    const sel = seleccionada ? frases.find((f) => String(f.id) === String(seleccionada)) : null;
    const hijos = [
        texto("⭐ **Frases guardadas**\nGuarda hasta 10 frases con nombre y lánzalas sin volver a escribirlas. Solo las ves tú."),
        separador(),
    ];
    if (aviso) hijos.push(texto(aviso));
    if (!frases.length) {
        hijos.push(texto("Todavía no tienes frases guardadas."));
        hijos.push(fila(boton(IDS.frasesGuardar, "➕ Guardar frase", ButtonStyle.Primary)));
    } else {
        hijos.push(texto(frases.map(lineaFrase).join("\n")));
        hijos.push(menuFrases(frases, sel));
        if (sel) {
            hijos.push(texto(`▶️ Vas a lanzar **${limpio(sel.nombre)}**: «${limpio(sel.texto)}»`));
            hijos.push(
                fila(
                    boton(`${IDS.frasesLanzar}${sel.id}`, "▶️ Lanzar", ButtonStyle.Primary),
                    boton(`${IDS.frasesBorrar}${sel.id}`, "🗑️ Borrar", ButtonStyle.Danger),
                    boton(IDS.frasesGuardar, "➕ Guardar frase", ButtonStyle.Secondary),
                ),
            );
        } else {
            hijos.push(fila(boton(IDS.frasesGuardar, "➕ Guardar frase", ButtonStyle.Primary)));
        }
    }
    return privadoV2({ components: [contenedor(COLOR_AZUL, ...hijos)], allowedMentions: SIN_MENCIONES });
}

/** Formulario para guardar una frase: nombre y texto. */
function modalFrase() {
    return new ModalBuilder()
        .setCustomId(IDS.modalFrases)
        .setTitle("⭐ Guardar una frase")
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Cómo se llama")
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId(CAMPO_NOMBRE)
                        .setStyle(TextInputStyle.Short)
                        .setMaxLength(vozFrases.NOMBRE_MAX)
                        .setRequired(true),
                ),
            new LabelBuilder()
                .setLabel("Qué digo")
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId(CAMPO_TEXTO)
                        .setStyle(TextInputStyle.Short)
                        .setMaxLength(tts.MAX_TEXTO)
                        .setRequired(true),
                ),
        );
}

/** ⭐ Frases: abre la pantalla privada de tus frases. */
function abrir(interaction, deps = {}) {
    return interaction.reply(pantallaFrases(interaction.guildId, interaction.user?.id, {}, deps));
}

/** Elige una frase del menú: comprueba que es tuya y actualiza la pantalla con sus acciones. */
function elegir(interaction, deps = {}) {
    const id = interaction.values?.[0];
    const frase = sistemaDe(deps).obtener(interaction.guildId, interaction.user?.id, id);
    if (!frase)
        return interaction.update(pantallaFrases(interaction.guildId, interaction.user?.id, { aviso: `❌ ${AVISO_SIN_FRASE}` }, deps));
    return interaction.update(pantallaFrases(interaction.guildId, interaction.user?.id, { seleccionada: frase.id }, deps));
}

/** ➕ Guardar frase: abre el formulario con nombre y texto. */
function abrirGuardar(interaction) {
    return interaction.showModal(modalFrase());
}

/** Envío del formulario: valida, guarda si cabe y actualiza la pantalla privada. */
function enviarModal(interaction, deps = {}) {
    const r = sistemaDe(deps).guardar(interaction.guildId, interaction.user?.id, {
        nombre: interaction.fields?.getTextInputValue(CAMPO_NOMBRE),
        texto: interaction.fields?.getTextInputValue(CAMPO_TEXTO),
    });
    if (!r.ok) return interaction.reply(efimero(`❌ ${r.motivo}`));
    return interaction.reply(
        pantallaFrases(interaction.guildId, interaction.user?.id, { aviso: `✅ Frase «${limpio(r.frase.nombre)}» guardada.` }, deps),
    );
}

/** ▶️ Lanzar la frase elegida con las reglas de ✍️ Decir y la voz de siempre. */
async function lanzar(interaction, id, deps = {}) {
    const guildId = interaction.guildId;
    const frase = sistemaDe(deps).obtener(guildId, interaction.user?.id, id);
    if (!frase) return interaction.reply(efimero(`❌ ${AVISO_SIN_FRASE}`));
    const sistema = deps.tts || tts;
    const aj = deps.vozAjustes || vozAjustes;
    const voz = vozParaLanzar(guildId, interaction.user?.id, deps);
    const textoLimpio = String(frase.texto)
        .trim()
        .slice(0, sistema.MAX_TEXTO || tts.MAX_TEXTO);
    let respondida = null;
    const avisar = (content) =>
        Promise.resolve(respondida)
            .then(() => interaction.followUp(efimero(content)))
            .catch((e) => log.warn(`No pude avisar de una frase de /voz en ${guildId}: ${e.message}`));
    const r = sistema.encolar(
        guildId,
        {
            texto: textoLimpio,
            voz,
            usuarioId: interaction.user?.id,
            autor: quienDe(interaction),
            canal: interaction.member?.voice?.channel ?? null,
            origen: "tts",
            avisar,
        },
        deps.ttsDeps || {},
    );
    if (!r.ok) return interaction.reply(efimero(r.motivo));
    const etiqueta = aj.describir(voz);
    const content = r.arranca
        ? `🔊 Reproduciendo con voz **${etiqueta}**...`
        : `🔁 Añadido a la cola (posición ${r.posicion}) — voz: **${etiqueta}**`;
    const token = prepararLectura(guildId, interaction.user?.id, { texto: textoLimpio, voz }, deps);
    respondida = interaction.reply({ ...efimero({ content, components: [filaGuardar(token)] }) });
    await respondida;
}

/** 🗑️ Borrar la frase elegida: solo la del dueño; actualiza la pantalla privada. */
function borrar(interaction, id, deps = {}) {
    const borrada = sistemaDe(deps).borrar(interaction.guildId, interaction.user?.id, id);
    const aviso = borrada ? "🗑️ Frase borrada." : `❌ ${AVISO_SIN_FRASE}`;
    return interaction.update(pantallaFrases(interaction.guildId, interaction.user?.id, { aviso }, deps));
}

module.exports = {
    CAMPO_NOMBRE,
    CAMPO_TEXTO,
    AVISO_SIN_FRASE,
    pantallaFrases,
    modalFrase,
    abrir,
    elegir,
    abrirGuardar,
    enviarModal,
    lanzar,
    borrar,
};
