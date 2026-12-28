// /casino → 🎰 Tragaperras: cobra la apuesta, enseña los carretes dibujados girando (GIF) hasta parar y después
// el resultado dibujado con el premio destacado. Las reglas y los cobros viven en systems/casino/tragaperras; las
// imágenes, en tragaperrasDibujo/tragaperrasImagen, y los mensajes, en tragaperrasVista.
const { MessageFlags } = require("discord.js");
const { interaccionV2 } = require("../../paneles/v2");
const { registrarUsuario, descontarApuesta, obtenerSaldo } = require("../../systems/casinoTransactions");
const activeGames = require("../../systems/activeGames");
const { calcularGanancia, obtenerJackpot, liquidarGiro, jugarSerie, TIRADAS_AUTO } = require("../../systems/casino/tragaperras");
const { createLogger } = require("../../core/logger");
const casino = require("../../paneles/casino");
const respuesta = require("./respuesta");
const imagen = require("./tragaperrasImagen");
const vista = require("./tragaperrasVista");

const log = createLogger("Tragaperras");

// Una partida o serie a la vez por jugador: un doble clic no cobra dos apuestas ni pisa el mensaje.
const enCurso = new Set();
// Series automáticas en marcha (#354): userId -> { parar }. El botón ⏹️ Parar pone `parar` y la serie lo mira antes
// de cada tirada. Se atiende sin cola para que pare aunque la serie esté ocupada.
const seriesAuto = new Map();

function duenoDelMensaje(interaction) {
    return interaction.message?.interaction?.user?.id || interaction.message?.interactionMetadata?.user?.id || null;
}

function tomarTurno(userId) {
    if (enCurso.has(userId)) return false;
    enCurso.add(userId);
    return true;
}

function soltarTurno(userId) {
    enCurso.delete(userId);
}

async function diferir(interaction, metodo) {
    try {
        await interaction[metodo]();
    } catch (e) {
        log.warn(`No se pudo diferir la tragaperras (${metodo}): ${e.message}`);
    }
}

// Primeros fotogramas: el GIF de carretes girando (sin resultado, premio ni saldo) y la espera a que pare.
async function mostrarGiro(interaction, apuesta) {
    const gif = imagen.leerGifGiro();
    await respuesta.responderConImagen(interaction, "editReply", {
        payload: vista.payloadGiro(apuesta),
        imagen: gif,
        nombre: imagen.NOMBRE_GIF,
        log,
        etiqueta: "tragaperras",
    });
    await imagen.esperarGiro();
}

// Con los carretes parados se enseña el resultado dibujado y el texto; si falla el dibujo o la subida se responde
// solo con texto; si Discord no admite los botones se reintenta sin ellos. El pago ya está hecho una sola vez.
async function mostrarResultado(interaction, datos, userId) {
    const saldoFinal = obtenerSaldo(userId);
    const payload = vista.payloadResultado({ ...datos, saldoFinal, userId });
    const png = await imagen.dibujarResultado(vista.vistaResultado(datos));
    const opciones = { imagen: png, nombre: imagen.NOMBRE_PNG, log, etiqueta: "tragaperras" };
    const enviado = await respuesta.responderConImagen(interaction, "editReply", { payload, ...opciones });
    if (enviado) return;
    log.warn("Resultado ya liquidado; falló mostrarlo con botones, se reintenta sin ellos");
    await respuesta.responderConImagen(interaction, "editReply", { payload: { ...payload, components: [] }, ...opciones });
}

// GIF por tirada (#1040): el giro frena en los carretes que ya se han liquidado y el último fotograma es el
// resultado; al acabar la animación solo se editan texto y botones conservando el adjunto. Si algo falla, se
// continúa como antes (GIF genérico y PNG final, o solo texto).
async function mostrarGiroYResultado(interaction, datos, userId, boteAntes) {
    const giro = await imagen.generarGifGiro({
        carretes: datos.carretes,
        tipo: datos.resultado.tipo,
        multiplicador: datos.resultado.multiplicador,
        apuesta: datos.apuesta,
        neto: datos.resultado.ganancia - datos.apuesta,
        boteAntes,
        bote: datos.jackpot,
    });
    if (!giro) {
        await mostrarGiro(interaction, datos.apuesta);
        await mostrarResultado(interaction, datos, userId);
        return;
    }
    const envio = await respuesta.responderConImagenDetalle(interaction, "editReply", {
        payload: vista.payloadGiro(datos.apuesta),
        imagen: giro,
        nombre: imagen.NOMBRE_GIF,
        log,
        etiqueta: "tragaperras",
    });
    await imagen.esperarGiro(imagen.DURACION_GIF_MS);
    if (envio.conImagen && envio.mensaje) {
        const adjunto = respuesta.adjuntoDe(envio.mensaje, imagen.NOMBRE_GIF);
        if (adjunto) {
            const saldoFinal = obtenerSaldo(userId);
            const payload = vista.payloadResultado({ ...datos, saldoFinal, userId });
            const ok = await respuesta.editarSoloTextoConAdjunto(interaction, "editReply", {
                payload,
                adjunto,
                nombre: imagen.NOMBRE_GIF,
                log,
                etiqueta: "tragaperras",
            });
            if (ok) return;
            log.warn("No se pudo conservar el GIF del resultado; se reenvía el resultado dibujado");
        }
    }
    await mostrarResultado(interaction, datos, userId);
}

async function jugar(interaction, apuesta, userId, username, yaDiferido = false, turnoYaTomado = false) {
    interaction = interaccionV2(interaction);
    if (!turnoYaTomado && !tomarTurno(userId)) {
        if (!yaDiferido) {
            await interaction.reply({
                content: "⏳ Ya tienes una tragaperras en curso. Espera a que termine.",
                flags: MessageFlags.Ephemeral,
            });
        }
        return;
    }
    try {
        registrarUsuario(userId, username, interaction.user.tag);
        // Se cobra antes de tocar el mensaje: si no se puede (saldo, límite, espera), el aviso sale aparte
        // y el panel sigue ahí para cambiar la apuesta. Antes lo sustituía un texto sin botones.
        const descuento = descontarApuesta(userId, apuesta, interaction.guildId, "tragaperras");
        if (!descuento.exito) {
            const aviso = { content: descuento.mensaje, flags: MessageFlags.Ephemeral };
            await (yaDiferido ? interaction.followUp(aviso) : interaction.reply(aviso));
            return;
        }
        activeGames.registrar(userId, "tragaperras", interaction.guildId, apuesta, descuento.negro || 0);
        if (!yaDiferido) await diferir(interaction, "deferReply");

        // Se liquida ANTES de animar (#1040): lo dibujado es el premio ya cobrado (con RTP y jackpot) y un
        // reinicio a media animación no devuelve además lo apostado. El bote del giro es el de antes.
        const boteAntes = obtenerJackpot();
        const { carretes, resultado, nuevoJackpot } = liquidarGiro(userId, interaction.guildId, username, apuesta);
        activeGames.cerrar(userId, "tragaperras");
        const datos = { carretes, resultado, apuesta, jackpot: nuevoJackpot, usuario: username };
        await mostrarGiroYResultado(interaction, datos, userId, boteAntes);
    } finally {
        soltarTurno(userId);
    }
}

// 🔁 Serie automática (#354): varias tiradas seguidas con la misma apuesta, con un solo resumen al final.
// Las ediciones son las de siempre (una cada tres tiradas y la final), cada una con una imagen como mucho.
async function jugarAuto(interaction, apuesta, tiradas, userId, username, turnoYaTomado = false) {
    interaction = interaccionV2(interaction);
    if (!turnoYaTomado && !tomarTurno(userId)) {
        await interaction.reply({ content: "⏳ Ya estás girando una tragaperras. Espera un momento.", flags: MessageFlags.Ephemeral });
        return;
    }
    const control = { parar: false };
    seriesAuto.set(userId, control);
    const gif = imagen.leerGifGiro();
    let colaEdiciones = Promise.resolve();
    const encolar = (tarea) => {
        colaEdiciones = colaEdiciones.then(tarea, tarea).catch((e) => log.warn(`No se pudo editar la serie: ${e.message}`));
        return colaEdiciones;
    };
    const editarProgreso = (r) =>
        respuesta.responderConImagen(interaction, "editReply", {
            payload: vista.payloadSerie(r, username, 0, true, userId),
            imagen: gif,
            nombre: imagen.NOMBRE_GIF,
            log,
            etiqueta: "la tirada automática",
        });
    const editarFinal = async (r, saldo) => {
        const png = await imagen.dibujarResumen(vista.vistaResumenSerie(r));
        return respuesta.responderConImagen(interaction, "editReply", {
            payload: vista.payloadSerie(r, username, saldo, false, userId),
            imagen: png,
            nombre: imagen.NOMBRE_RESUMEN,
            log,
            etiqueta: "la tirada automática",
        });
    };
    try {
        registrarUsuario(userId, username, interaction.user.tag);
        const resumen = await jugarSerie(
            { userId, guildId: interaction.guildId, username, apuesta, tiradas },
            {
                debeParar: () => control.parar,
                // Una edición cada tres tiradas: Discord limita las ediciones de un mismo mensaje.
                alProgreso: (r) => (r.hechas % 3 === 0 ? encolar(() => editarProgreso(r)) : null),
            },
        );
        if (resumen.hechas === 0) {
            const motivo = resumen.motivo || "No se ha hecho ninguna tirada.";
            await interaction.followUp({ content: motivo, flags: MessageFlags.Ephemeral });
            return;
        }
        await colaEdiciones;
        const saldo = obtenerSaldo(userId);
        await editarFinal(resumen, saldo);
    } finally {
        seriesAuto.delete(userId);
        soltarTurno(userId);
    }
}

async function mostrarAyuda(interaction) {
    const payload = { embeds: [vista.crearEmbedAyuda()], components: [], flags: MessageFlags.Ephemeral };
    const png = await imagen.dibujarAyuda();
    await respuesta.responderConImagen(interaction, "reply", {
        payload,
        imagen: png,
        nombre: imagen.NOMBRE_AYUDA,
        log,
        etiqueta: "la ayuda de la tragaperras",
    });
}

module.exports = {
    componentHandlers: [{ types: ["button", "stringSelect"], prefixes: ["tragaperras_"], method: "handleButton", acl: "casino" }],

    async run(client, interaction) {
        interaction = interaccionV2(interaction);
        const apuesta = interaction.options.getInteger("apuesta");
        const userId = interaction.user.id;
        const username = interaction.user.username;

        // Sin apuesta, el selector de importes del casino (como desde el panel), con el bote.
        if (!apuesta) {
            await interaction.reply(casino.buildPickApuesta(userId, "tragaperras", vista.lineaBote(obtenerJackpot())));
            return;
        }
        await jugar(interaction, apuesta, userId, username);
    },

    jugar,

    async handleButton(client, interaction) {
        interaction = interaccionV2(interaction);
        const userId = interaction.user.id;
        const username = interaction.user.username;
        const id = interaction.customId;
        const dueno = duenoDelMensaje(interaction);
        if (dueno && dueno !== userId) {
            await interaction.reply({ content: vista.PROPIA, flags: MessageFlags.Ephemeral });
            return;
        }

        if (id === "tragaperras_parar") {
            const serie = seriesAuto.get(userId);
            if (serie) serie.parar = true;
            await interaction.deferUpdate();
            return;
        }

        // 🔁 Repetir y 🎲 jugar con una cantidad, o una serie automática: se gira de uno en uno por persona.
        const girar = /^tragaperras_(repetir|jugar|auto)_(\d+)$/.exec(id);
        if (girar) {
            const apuesta = parseInt(girar[2]);
            const tiradas = girar[1] === "auto" ? parseInt(interaction.values?.[0]) : 1;
            if (girar[1] === "auto" && (!TIRADAS_AUTO.includes(tiradas) || !(apuesta > 0))) return;
            if (!tomarTurno(userId)) {
                await interaction.reply({
                    content: "⏳ Ya estás girando una tragaperras. Espera un momento.",
                    flags: MessageFlags.Ephemeral,
                });
                return;
            }
            await diferir(interaction, "deferUpdate");
            if (girar[1] === "auto") await jugarAuto(interaction, apuesta, tiradas, userId, username, true);
            else await jugar(interaction, apuesta, userId, username, true, true);
            return;
        }

        // Botón de ayuda
        if (id === "tragaperras_ayuda") {
            await mostrarAyuda(interaction);
            return;
        }

        // Botón de estadísticas de mensajes antiguos: las del casino, solo de la tragaperras.
        if (id === "tragaperras_stats") {
            await interaction.reply({ ...casino.buildStats(userId, username, "tragaperras"), flags: MessageFlags.Ephemeral });
            return;
        }
    },
};

module.exports.__test = {
    calcularGanancia,
};
