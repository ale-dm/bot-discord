// 🔍 Buscar sonido en ⚙️ Opciones (#853): modal, coincidencias por nombre o categoría y botones que suenan.
const { ButtonStyle, LabelBuilder, ModalBuilder, TextInputBuilder, TextInputStyle } = require("discord.js");
const sonidos = require("../../systems/sonidos");
const { efimero } = require("../../discord/respuestas");
const { COLOR_AZUL } = require("../constantes");
const { FLAG_V2, boton, fila, quitarMenciones, recortar, separador, texto } = require("../v2");
const { caducado, limpio, pantallaPrivada, usables } = require("./comun");
const acciones = require("../acciones");

const IDS = {
    abrir: "snd_op_buscar",
    modal: "snd_modal_buscar",
    play: "snd_op_buscar_play_",
    volver: "snd_op_volver",
};
const MAX_RESULTADOS = 15;
const MAX_CONSULTA = 40;

/** Texto comparable: sin mayúsculas ni acentos y sin espacios en los extremos. */
function normalizar(valor) {
    return String(valor ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLocaleLowerCase("es")
        .trim();
}

/** Coincidencias usables (roles) por nombre o categoría; devuelve total y como mucho 15. */
function buscar(guildId, miembro, consulta, deps = {}) {
    const buscado = normalizar(consulta);
    if (!buscado) return { total: 0, resultados: [] };
    const coincidencias = usables(guildId, miembro, deps).filter(
        (s) => normalizar(s.nombre).includes(buscado) || normalizar(s.categoria).includes(buscado),
    );
    return { total: coincidencias.length, resultados: coincidencias.slice(0, MAX_RESULTADOS) };
}

function modalBuscar() {
    return new ModalBuilder()
        .setCustomId(IDS.modal)
        .setTitle("🔍 Buscar sonido")
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Nombre o categoría")
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId("consulta")
                        .setStyle(TextInputStyle.Short)
                        .setMaxLength(MAX_CONSULTA)
                        .setRequired(true),
                ),
        );
}

function textoCabecera(consulta, total) {
    const titulo = consulta ? `🔍 **Buscar sonido**: «${recortar(limpio(consulta), 100)}»` : "🔍 **Buscar sonido**";
    if (!normalizar(consulta)) return `${titulo}\nEscribe parte del nombre o de la categoría.`;
    if (!total) return `${titulo}\nNo hay coincidencias. Prueba con otra búsqueda.`;
    if (total > MAX_RESULTADOS) {
        return `${titulo}\nHay ${total} coincidencias: se muestran ${MAX_RESULTADOS}. Afina la búsqueda para ver el resto.`;
    }
    return `${titulo}\nPulsa uno y suena en el canal.`;
}

/** Pantalla privada V2: cabecera, hasta 15 botones en filas de 5 y Buscar otra vez / Volver. */
function pantallaResultados(guildId, miembro, consulta, deps = {}) {
    const { total, resultados } = buscar(guildId, miembro, consulta, deps);
    const hijos = [texto(textoCabecera(consulta, total))];
    for (let i = 0; i < resultados.length; i += 5) {
        const grupo = resultados.slice(i, i + 5).map((s) => boton(`${IDS.play}${s.id}`, `🔊 ${quitarMenciones(s.nombre)}`));
        hijos.push(fila(...grupo));
    }
    if (resultados.length) hijos.push(separador());
    hijos.push(fila(boton(IDS.abrir, "🔍 Buscar otra vez"), boton(IDS.volver, "↩️ Volver", ButtonStyle.Primary)));
    return { ...pantallaPrivada(COLOR_AZUL, ...hijos), attachments: [] };
}

/** Envía el modal para escribir la búsqueda. */
function abrirModal(interaction) {
    return interaction.showModal(modalBuscar());
}

/** Pulsa un resultado: reproduce ese sonido con las reglas de acciones.pedirSonido. */
function pulsar(interaction, id, deps = {}) {
    const sonido = (deps.sonidos || sonidos).obtener(interaction.guildId, id);
    if (!sonido || String(sonido.guildId) !== String(interaction.guildId)) {
        return interaction.reply(efimero("Ese sonido ya no existe."));
    }
    return (deps.pedirSonido || acciones.pedirSonido)(interaction, sonido, deps);
}

/** Al enviar el modal, busca y edita el mensaje privado con los resultados. */
async function enviarBusqueda(interaction, deps = {}) {
    if (!interaction.guildId) return caducado(interaction);
    const consulta = String(interaction.fields.getTextInputValue("consulta") ?? "")
        .trim()
        .slice(0, MAX_CONSULTA);
    await interaction.deferUpdate();
    const payload = {
        ...pantallaResultados(interaction.guildId, interaction.member, consulta, deps),
        flags: FLAG_V2,
        attachments: [],
    };
    return interaction.editReply(payload);
}

/** Atiende 🔍 Buscar sonido y los botones de resultado de la pantalla privada. */
function manejar(interaction, deps = {}) {
    if (!interaction.guildId) return caducado(interaction);
    const id = String(interaction.customId ?? "");
    if (id === IDS.abrir) return abrirModal(interaction);
    if (id.startsWith(IDS.play)) return pulsar(interaction, id.slice(IDS.play.length), deps);
    return caducado(interaction);
}

module.exports = {
    IDS,
    MAX_RESULTADOS,
    MAX_CONSULTA,
    normalizar,
    buscar,
    modalBuscar,
    pantallaResultados,
    enviarBusqueda,
    manejar,
};
