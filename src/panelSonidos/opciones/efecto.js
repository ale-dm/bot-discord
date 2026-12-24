// 🎚️ Efecto del siguiente sonido en ⚙️ Opciones (#761, #656): pantalla privada con los cuatro efectos y «sin efecto».
const { ButtonStyle, StringSelectMenuBuilder } = require("discord.js");
const efectos = require("../../systems/sonidos/efectos");
const { COLOR_AZUL } = require("../constantes");
const { boton, fila, texto } = require("../v2");
const { caducado, pantallaPrivada } = require("./comun");

const IDS = {
    abrir: "snd_op_efecto",
    select: "snd_op_efecto_sel",
    volver: "snd_op_volver",
};
const NINGUNO = "ninguno";
const TEXTO = "🎚️ **Efecto**\nElige cómo suena tu siguiente sonido. Vale solo para el siguiente que lances tú y caduca a los 10 minutos.";

function opcion(valor, actual) {
    return { label: efectos.opcion(valor), value: valor || NINGUNO, default: (valor || null) === actual };
}

/** Pantalla privada V2 del selector de efecto, con el activo marcado y Volver. */
function pantallaEfecto(guildId, userId, deps = {}) {
    const actual = (deps.efectos || efectos).actual(guildId, userId);
    const opciones = [opcion(null, actual), ...Object.keys(efectos.EFECTOS).map((id) => opcion(id, actual))];
    const selector = new StringSelectMenuBuilder()
        .setCustomId(IDS.select)
        .setPlaceholder("Elige efecto")
        .addOptions(...opciones);
    const cabecera = `${TEXTO}\nAhora: **${actual ? efectos.etiqueta(actual) : "sin efecto"}**.`;
    return pantallaPrivada(COLOR_AZUL, texto(cabecera), fila(selector), fila(boton(IDS.volver, "↩️ Volver", ButtonStyle.Primary)));
}

/** Guarda el efecto elegido («ninguno» lo quita) o avisa si el valor no existe. */
function elegir(interaction, deps = {}) {
    const valor = String(interaction.values?.[0] ?? "");
    const efecto = valor === NINGUNO ? null : valor;
    if (efecto && !efectos.esEfecto(efecto)) return interaction.update(pantallaEfecto(interaction.guildId, interaction.user.id, deps));
    (deps.efectos || efectos).elegir(interaction.guildId, interaction.user.id, efecto);
    return interaction.update(pantallaEfecto(interaction.guildId, interaction.user.id, deps));
}

function manejar(interaction, deps = {}) {
    if (!interaction.guildId) return caducado(interaction);
    if (String(interaction.customId ?? "") === IDS.select) return elegir(interaction, deps);
    return interaction.update(pantallaEfecto(interaction.guildId, interaction.user.id, deps));
}

module.exports = { IDS, NINGUNO, TEXTO, pantallaEfecto, manejar };
