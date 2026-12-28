// 📝 Formulario ✍️ Decir del panel /voz (#965, #699) y envío a la cola compartida con origen `tts`.
const { LabelBuilder, MessageFlags, ModalBuilder, StringSelectMenuBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");
const { VOCES_EDGE, vozEdge } = require("../../services/edgeTts");
const vozAjustes = require("../../systems/duende/vozAjustes");
const vozFavorita = require("../../systems/vozFavorita");
const vozEfectos = require("../../systems/vozEfectos");
const vozSonidoDelante = require("../../systems/vozSonidoDelante");
const sonidos = require("../../systems/sonidos");
const tts = require("../../systems/tts");
const { createLogger } = require("../../core/logger");
const { IDS } = require("./constantes");
const { limpio, quienDe } = require("./comun");
const { filaGuardar, prepararLectura } = require("./guardarSonido");

const log = createLogger("Voz");
const CAMPO_VOZ = "voz";
const VOZ_DEFECTO = "de-siempre";
const CAMPO_VELOCIDAD = "velocidad";
const VELOCIDAD_DEFECTO = "de-siempre";
const CAMPO_EFECTO = "efecto";
const EFECTO_DEFECTO = vozEfectos.SIN_EFECTO;
const CAMPO_SONIDO = "sonido";
const nombreDe = (id) => VOCES_EDGE.find((v) => v.id === id)?.nombre || id;
// Velocidades que ofrece el formulario: pocas y dentro de VELOCIDADES (límites de Edge).
const VELOCIDADES_DECIR = [
    { valor: -30, etiqueta: "Más lenta (-30%)" },
    { valor: -10, etiqueta: "Un poco más lenta (-10%)" },
    { valor: 0, etiqueta: "Normal (sin cambio)" },
    { valor: 10, etiqueta: "Un poco más rápida (+10%)" },
    { valor: 30, etiqueta: "Más rápida (+30%)" },
    { valor: 50, etiqueta: "Muy rápida (+50%)" },
];

const signo = (n) => `${n > 0 ? "+" : ""}${n}%`;
const descripcionDeLaDeSiempre = (velocidad) =>
    velocidad ? `La del servidor: velocidad ${signo(velocidad)}` : "La del servidor: velocidad normal";

/** Opciones del selector de velocidad: «La de siempre» marcada y unas pocas velocidades de Edge. */
function opcionesVelocidad(velocidadGlobal) {
    return [
        {
            label: "La de siempre",
            value: VELOCIDAD_DEFECTO,
            description: descripcionDeLaDeSiempre(velocidadGlobal),
            default: true,
        },
        ...VELOCIDADES_DECIR.map((v) => ({ label: v.etiqueta, value: String(v.valor) })),
    ];
}

/** Opciones de voz: «La de siempre» (guardada o del servidor) y las voces de Edge; marca la guardada si hay. */
function opcionesVoz(guildId, userId, deps = {}) {
    const aj = deps.vozAjustes || vozAjustes;
    const aEdge = deps.vozEdge || vozEdge;
    const global = aj.vozGlobal(guildId);
    const guardada = (deps.vozFavorita || vozFavorita).guardada(guildId, userId);
    const deSiempre = aEdge(guardada || global.voz);
    const description = guardada ? `Tu voz guardada: ${nombreDe(deSiempre)}` : `La del servidor: ${nombreDe(deSiempre)}`;
    return [
        { label: "La de siempre", value: VOZ_DEFECTO, description, default: !guardada },
        ...VOCES_EDGE.map((v) => ({ label: `${v.nombre} — ${v.detalle}`, value: v.id, default: v.id === guardada })),
    ];
}

/** Formulario de voz compartido por ✍️ Decir y 🎧 Probar: texto hasta 500, la voz guardada marcada y la velocidad. */
function modalVoz(id, titulo, guildId, userId, deps = {}) {
    const aj = deps.vozAjustes || vozAjustes;
    const global = aj.vozGlobal(guildId);
    const voces = new StringSelectMenuBuilder().setCustomId(CAMPO_VOZ).addOptions(opcionesVoz(guildId, userId, deps));
    const velocidades = new StringSelectMenuBuilder()
        .setCustomId(CAMPO_VELOCIDAD)
        .setRequired(false)
        .addOptions(opcionesVelocidad(global.velocidad));
    const efectos = new StringSelectMenuBuilder().setCustomId(CAMPO_EFECTO).setRequired(false).addOptions(vozEfectos.opciones());
    return new ModalBuilder()
        .setCustomId(id)
        .setTitle(titulo)
        .addLabelComponents(
            new LabelBuilder().setLabel("Qué digo").setTextInputComponent(
                new TextInputBuilder()
                    .setCustomId("texto")
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength((deps.tts || tts).MAX_TEXTO)
                    .setRequired(true),
            ),
            new LabelBuilder().setLabel("Voz").setStringSelectMenuComponent(voces),
            new LabelBuilder().setLabel("Velocidad").setStringSelectMenuComponent(velocidades),
            new LabelBuilder().setLabel("Efecto").setStringSelectMenuComponent(efectos),
            new LabelBuilder().setLabel("Sonido antes").setTextInputComponent(
                new TextInputBuilder()
                    .setCustomId(CAMPO_SONIDO)
                    .setStyle(TextInputStyle.Short)
                    .setMaxLength((deps.sonidos || sonidos).NOMBRE_MAX)
                    .setRequired(false)
                    .setPlaceholder("Nombre del sonido (opcional)"),
            ),
        );
}

/** Formulario de Decir: texto hasta 500 caracteres, la voz guardada (o «La de siempre») marcada y la velocidad. */
function modalDecir(guildId, userId, deps = {}) {
    return modalVoz(IDS.modalDecir, "✍️ Decir en voz alta", guildId, userId, deps);
}

/** Formulario de 🎧 Probar: el mismo que Decir, para escuchar la frase en privado antes de soltarla (#702). */
function modalProbar(guildId, userId, deps = {}) {
    return modalVoz(IDS.modalProbar, "🎧 Probar en privado", guildId, userId, deps);
}

function vozElegida(interaction) {
    const valores =
        typeof interaction.fields?.getStringSelectValues === "function" ? interaction.fields.getStringSelectValues(CAMPO_VOZ) : [];
    const valor = valores?.[0];
    return VOCES_EDGE.some((v) => v.id === valor) ? valor : null;
}

/** La velocidad elegida si es una de las que ofrece el formulario; si no («La de siempre», vacío o manipulado), null. */
function velocidadElegida(interaction, aj) {
    const valores =
        typeof interaction.fields?.getStringSelectValues === "function" ? interaction.fields.getStringSelectValues(CAMPO_VELOCIDAD) : [];
    const valor = Array.isArray(valores) ? valores[0] : valores;
    const n = aj.numeroValido("velocidad", valor);
    return VELOCIDADES_DECIR.some((v) => v.valor === n) ? n : null;
}

/** La voz que toca según el formulario: elegida > guardada > global, con la velocidad elegida o la global. */
function vozDeFormulario(interaction, deps = {}) {
    const aj = deps.vozAjustes || vozAjustes;
    const global = aj.vozGlobal(interaction.guildId);
    const elegida = vozElegida(interaction);
    const velocidad = velocidadElegida(interaction, aj);
    const guardada = (deps.vozFavorita || vozFavorita).guardada(interaction.guildId, interaction.user?.id);
    return { ...global, voz: elegida || guardada || global.voz, velocidad: velocidad ?? global.velocidad };
}

/** El efecto elegido en el formulario, o null si es «Sin efecto» o un valor manipulado. */
function efectoDeFormulario(interaction) {
    const valores =
        typeof interaction.fields?.getStringSelectValues === "function" ? interaction.fields.getStringSelectValues(CAMPO_EFECTO) : [];
    const valor = Array.isArray(valores) ? valores[0] : valores;
    return vozEfectos.normalizar(valor);
}

/** Añade al aviso el efecto elegido, solo si lo hay (sin efecto el texto es el de siempre). */
function conEfecto(efecto, texto) {
    const etiqueta = vozEfectos.etiqueta(efecto);
    return etiqueta ? `${texto} · efecto **${etiqueta}**` : texto;
}

/** El sonido delante elegido en el formulario: vacío = sin sonido; si no existe, es ambiguo o no tiene permiso, avisa. */
function sonidoElegido(interaction, deps = {}) {
    const nombre = interaction.fields?.getTextInputValue?.(CAMPO_SONIDO);
    return vozSonidoDelante.elegir(interaction.guildId, nombre, interaction.member, deps);
}

/** Añade al aviso el sonido delantero, solo si lo hay. */
function conSonido(sonido, texto) {
    return sonido ? `${texto} · sonido **${limpio(sonido.nombre)}** delante` : texto;
}

/** La voz «de siempre» sin formulario: la guardada de la persona o, si no, la del servidor. */
function vozDeSiempre(guildId, userId, deps = {}) {
    const aj = deps.vozAjustes || vozAjustes;
    const global = aj.vozGlobal(guildId);
    const guardada = (deps.vozFavorita || vozFavorita).guardada(guildId, userId);
    return { ...global, voz: guardada || global.voz };
}

/** Encola la lectura con la voz y velocidad elegidas o las globales, avisando en privado del resultado o de un fallo. */
async function decir(interaction, deps = {}) {
    const guildId = interaction.guildId;
    const sistema = deps.tts || tts;
    const aj = deps.vozAjustes || vozAjustes;
    const texto = String(interaction.fields?.getTextInputValue("texto") ?? "");
    const voz = vozDeFormulario(interaction, deps);
    const efecto = efectoDeFormulario(interaction);
    const elegido = sonidoElegido(interaction, deps);
    if (!elegido.ok) return interaction.reply({ content: elegido.motivo, flags: MessageFlags.Ephemeral });
    const sonido = elegido.sonido;
    let respondida = null;
    const avisar = (content) =>
        Promise.resolve(respondida)
            .then(() => interaction.followUp({ content, flags: MessageFlags.Ephemeral }))
            .catch((e) => log.warn(`No pude avisar de una lectura de /voz en ${guildId}: ${e.message}`));
    const r = sistema.encolar(
        guildId,
        {
            texto,
            voz,
            ...(efecto && { efecto }),
            ...(sonido && { sonido, miembro: interaction.member }),
            usuarioId: interaction.user?.id,
            autor: quienDe(interaction),
            canal: interaction.member?.voice?.channel ?? null,
            origen: "tts",
            avisar,
        },
        deps.ttsDeps || {},
    );
    if (!r.ok) {
        await interaction.reply({ content: r.motivo, flags: MessageFlags.Ephemeral });
        return;
    }
    const etiqueta = aj.describir(voz);
    const content = r.arranca
        ? conSonido(sonido, conEfecto(efecto, `🔊 Reproduciendo con voz **${etiqueta}**...`))
        : conSonido(sonido, conEfecto(efecto, `🔁 Añadido a la cola (posición ${r.posicion}) — voz: **${etiqueta}**`));
    const leido = String(texto)
        .trim()
        .slice(0, sistema.MAX_TEXTO || tts.MAX_TEXTO);
    const lectura = { texto: leido, voz, ...(efecto && { efecto }) };
    const token = prepararLectura(guildId, interaction.user?.id, lectura, deps);
    respondida = interaction.reply({ content, flags: MessageFlags.Ephemeral, components: [filaGuardar(token)] });
    await respondida;
}

module.exports = {
    modalDecir,
    modalProbar,
    decir,
    vozDeFormulario,
    efectoDeFormulario,
    sonidoElegido,
    vozDeSiempre,
    opcionesVoz,
    VOZ_DEFECTO,
    VELOCIDADES_DECIR,
    VELOCIDAD_DEFECTO,
    CAMPO_EFECTO,
    EFECTO_DEFECTO,
    CAMPO_SONIDO,
};
