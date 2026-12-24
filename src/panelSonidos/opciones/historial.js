// 🕘 Historial en ⚙️ Opciones (#758): los 10 últimos sonidos que ha lanzado alguien en el servidor, con quién y cuándo,
// y botones para relanzar los que se pueden repetir (del servidor y de MyInstants).
const { ButtonStyle } = require("discord.js");
const sonidos = require("../../systems/sonidos");
const sonando = require("../../systems/sonidos/sonando");
const { efimero } = require("../../discord/respuestas");
const { trozos } = require("../../paneles/filas");
const { COLOR_AZUL } = require("../constantes");
const { boton, fila, recortar, separador, texto } = require("../v2");
const { caducado, limpio, pantallaPrivada } = require("./comun");
const acciones = require("../acciones");
const myinstants = require("../myinstants");

const IDS = {
    abrir: "snd_op_hist",
    play: "snd_op_hist_p_",
    volver: "snd_op_volver",
};
const MAX_ENTRADAS = 10;
const ANCHO_NOMBRE = 40;
const ANCHO_QUIEN = 32;
const SIN_ENTRADA = "Ese sonido ya no está en el historial: vuelve a abrir 🕘 Historial.";

/** Lee del módulo inyectado si trae historial; si solo inyecta otras funciones (p. ej. anunciar), usa el real. */
function historialDe(guildId, deps) {
    const fuente = deps.sonando;
    if (fuente && typeof fuente.historial === "function") return fuente.historial(guildId);
    return sonando.historial(guildId);
}

/** «servidor», «myinstants» o null si esa entrada no se puede relanzar sin rehacerla. */
function tipoDe(sonidoId) {
    if (sonidoId === null || sonidoId === undefined) return null;
    const valor = String(sonidoId);
    if (valor.startsWith("mi:")) return "myinstants";
    if (/^\d+$/.test(valor)) return "servidor";
    return null;
}

const nombreSeguro = (valor) => recortar(limpio(valor).replace(/@/g, "@\u200b").trim(), ANCHO_NOMBRE) || "Sonido";
const quienSeguro = (valor) => recortar(limpio(valor).replace(/@/g, "@\u200b").trim(), ANCHO_QUIEN) || "alguien";
const cuandoDe = (ms) => `<t:${Math.floor(Number(ms) / 1000)}:R>`;

function linea(entrada, indice) {
    const nombre = nombreSeguro(entrada.nombre);
    const quien = quienSeguro(entrada.quien);
    return `${indice + 1}. **${nombre}** · ${quien} · ${cuandoDe(entrada.cuando)}`;
}

function botonDe(entrada) {
    const etiqueta = `🔊 ${recortar(nombreSeguro(entrada.nombre), 70)}`;
    return boton(`${IDS.play}${entrada.clave}`, etiqueta);
}

/** Pantalla privada V2 del historial: cabecera, lista de los últimos 10 y botones de relanzar y Volver. */
function pantallaHistorial(guildId, deps = {}) {
    const lista = historialDe(guildId, deps).slice(0, MAX_ENTRADAS);
    const cabecera = lista.length
        ? "🕘 **Historial**\nLos últimos sonidos que han sonado en el servidor. Pulsa uno para relanzarlo."
        : "🕘 **Historial**\nTodavía no ha sonado ningún sonido en el servidor.";
    const cuerpo = lista.length ? lista.map(linea).join("\n") : "Aquí saldrán los últimos 10 con quién los puso y cuándo.";
    const hijos = [texto(cabecera), separador(), texto(cuerpo)];
    const relanzables = lista.filter((e) => tipoDe(e.sonidoId));
    if (relanzables.length) {
        hijos.push(separador());
        for (const grupo of trozos(relanzables.map(botonDe))) hijos.push(fila(...grupo));
    }
    hijos.push(separador(), fila(boton(IDS.volver, "↩️ Volver", ButtonStyle.Primary)));
    return { ...pantallaPrivada(COLOR_AZUL, ...hijos), attachments: [] };
}

function entradaDe(guildId, clave, deps) {
    return historialDe(guildId, deps).find((e) => String(e.clave) === String(clave)) || null;
}

/** Relanza un sonido del servidor con las mismas comprobaciones que al pulsarlo. */
function relanzarServidor(interaction, entrada, deps) {
    const sonido = (deps.sonidos || sonidos).obtener(interaction.guildId, Number(entrada.sonidoId));
    if (!sonido || String(sonido.guildId) !== String(interaction.guildId)) {
        return interaction.reply(efimero("Ese sonido ya no existe."));
    }
    return (deps.pedirSonido || acciones.pedirSonido)(interaction, sonido, deps);
}

function relanzar(interaction, clave, deps) {
    const entrada = entradaDe(interaction.guildId, clave, deps);
    if (!entrada) return interaction.reply(efimero(SIN_ENTRADA));
    const tipo = tipoDe(entrada.sonidoId);
    if (tipo === "servidor") return relanzarServidor(interaction, entrada, deps);
    if (tipo === "myinstants") {
        const archivo = String(entrada.sonidoId).slice("mi:".length);
        return (deps.pulsarMyInstants || myinstants.pulsar)(interaction, archivo, deps, { nombre: entrada.nombre });
    }
    return interaction.reply(efimero("Ese sonido no se puede relanzar desde el historial."));
}

/** Atiende 🕘 Historial y los botones de relanzar de la pantalla privada. */
function manejar(interaction, deps = {}) {
    if (!interaction.guildId) return caducado(interaction);
    const id = String(interaction.customId ?? "");
    if (id === IDS.abrir) return interaction.update(pantallaHistorial(interaction.guildId, deps));
    if (id.startsWith(IDS.play)) return relanzar(interaction, id.slice(IDS.play.length), deps);
    return caducado(interaction);
}

module.exports = {
    IDS,
    MAX_ENTRADAS,
    tipoDe,
    pantallaHistorial,
    manejar,
};
