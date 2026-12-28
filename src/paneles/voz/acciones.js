// 🎬 Acciones de los botones y modales del panel /voz (#965, #969): un envoltorio pequeño sobre las piezas del panel.
const publicarSonidos = require("../../panelSonidos/publicar");
const guildSettings = require("../../systems/guildSettings");
const conectarVoz = require("../../systems/conectarVoz");
const { efimero } = require("../../discord/respuestas");
const { modalDecir, modalProbar, decir } = require("./formularios");
const { repetir } = require("./repetir");
const probarVoz = require("./probar");
const { pantallaCola, saltar } = require("./cola");
const conexion = require("./conexion");
const guardiaVoz = require("./guardia");
const escucharVoz = require("./escuchar");
const conversacionVoz = require("./conversacion");
const miVoz = require("./miVoz");
const frasesVoz = require("./frases");
const guardarSonido = require("./guardarSonido");

const abrirDecir = (interaction, deps = {}) => interaction.showModal(modalDecir(interaction.guildId, interaction.user?.id, deps));
const abrirProbar = (interaction, deps = {}) => interaction.showModal(modalProbar(interaction.guildId, interaction.user?.id, deps));
const abrirCola = (interaction, deps = {}) => interaction.reply(pantallaCola(interaction.guildId, deps));

function abrirSonidos(interaction, deps = {}) {
    const acl = (deps.guildSettings || guildSettings).isCommandAllowed(interaction, "sonidos");
    if (!acl.ok) return interaction.reply(efimero(acl.message || "⛔ Acción no permitida aquí."));
    return (deps.publicarSonidos || publicarSonidos.publicar)(interaction);
}

function abrirElegir(interaction, deps = {}) {
    const bloqueo = (deps.conectarVoz || conectarVoz).bloqueo(interaction, deps);
    if (bloqueo) return interaction.reply(efimero(bloqueo));
    return interaction.showModal(conexion.modalElegir(interaction.guildId, interaction.user?.id, deps));
}

const enviarDecir = (interaction, deps = {}) => decir(interaction, deps);
const enviarProbar = (interaction, deps = {}) => probarVoz.enviarModal(interaction, deps);
const confirmarPrueba = (interaction, token, deps = {}) => probarVoz.confirmar(interaction, token, deps);
const repetirLectura = (interaction, deps = {}) => repetir(interaction, deps);
const saltarLectura = (interaction, id, deps = {}) => saltar(interaction, id, deps);

module.exports = {
    abrirDecir,
    abrirProbar,
    abrirCola,
    abrirSonidos,
    abrirElegir,
    enviarDecir,
    enviarProbar,
    confirmarPrueba,
    repetirLectura,
    saltarLectura,
    entrar: conexion.entrar,
    enviarElegir: conexion.enviarElegir,
    alargar: conexion.alargar,
    salir: conexion.salir,
    cambiarAntiguo: conexion.cambiarAntiguo,
    abrirMiVoz: miVoz.abrir,
    enviarMiVoz: miVoz.enviarModal,
    abrirGuardia: guardiaVoz.abrir,
    moverGuardia: guardiaVoz.mover,
    abrirElegirGuardia: guardiaVoz.abrirElegir,
    dejarGuardia: guardiaVoz.dejar,
    enviarGuardia: guardiaVoz.enviarModal,
    abrirEscuchar: escucharVoz.aMi,
    abrirEscucharOtro: escucharVoz.abrirModal,
    enviarEscuchar: escucharVoz.enviarModal,
    abrirConversacion: conversacionVoz.abrir,
    enviarConversacion: conversacionVoz.enviarModal,
    abrirFrases: frasesVoz.abrir,
    elegirFrase: frasesVoz.elegir,
    abrirGuardarFrase: frasesVoz.abrirGuardar,
    enviarFrase: frasesVoz.enviarModal,
    lanzarFrase: frasesVoz.lanzar,
    borrarFrase: frasesVoz.borrar,
    abrirGuardarSonido: guardarSonido.abrirModal,
    enviarGuardarSonido: guardarSonido.enviarModal,
};
