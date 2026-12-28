// 🃏 Pestaña «Salas» de /casino: bingo, póker, carreras y torneo, cada uno con su estado real y su botón.
// Sigue la muestra docs/planificacion/diseno/casino/texto-salas.png (#1016). Los mensajes de las salas
// (paneles/bingo, carrera, poker y torneo) van en Components V2 con su escena dibujada; aquí solo se decide a dónde
// lleva cada botón.
const {
    ButtonBuilder,
    ButtonStyle,
    ContainerBuilder,
    SectionBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    TextDisplayBuilder,
} = require("discord.js");
const { v2 } = require("./v2Comun");
const { filaPestanas } = require("./pestanasJuegos");
const { fmtNumero } = require("../core/formato");
const bingo = require("../systems/bingo");
const mesas = require("../systems/poker/mesas");
const carreras = require("../systems/carreras");
const torneos = require("../systems/torneos");

const COLOR = 0x5865f2;

function capitalizar(texto) {
    return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : texto;
}

function estadoBingo(guildId) {
    const p = bingo.activa(guildId);
    if (!p) return "Ninguna sala abierta";
    const dentro = bingo.jugadores(p.id).length;
    const estado = p.estado === "jugando" ? "Sala en juego" : "Sala abierta";
    return `${estado} · ${dentro}/${bingo.MAX_JUGADORES} · bote ${fmtNumero(p.bote)}`;
}

function estadoPoker(guildId) {
    const m = mesas.activa(guildId);
    if (!m) return "Ninguna mesa abierta";
    return `Mesa abierta · ${mesas.asientos(m.id).length}/${mesas.MAX_JUGADORES}`;
}

function estadoCarreras(guildId) {
    const c = carreras.abierta(guildId);
    if (c) {
        const minutos = Math.max(1, Math.ceil((c.empieza - Date.now()) / 60000));
        return `La próxima sale en ${minutos} min`;
    }
    return carreras.ajustes(guildId).canal ? "La próxima sale en unos minutos" : "No hay carreras abiertas";
}

function estadoTorneo(guildId) {
    const t = torneos.activo(guildId);
    if (!t) return "Ningún torneo en marcha";
    const juego = t.juego === "todos" ? "Todos los juegos" : capitalizar(t.juego);
    const estado = t.estado === "en_curso" ? "en curso" : "inscripción abierta";
    return `${juego} · ${estado}`;
}

/** Una sección con su texto (título y estado) y el botón a la derecha. */
function seccion(emoji, nombre, estado, accesorio) {
    return new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**${emoji} ${nombre}**\n${estado}`))
        .setButtonAccessory(accesorio);
}

function botonSala(id, etiqueta) {
    return new ButtonBuilder().setCustomId(`juegos_sala_${id}`).setLabel(etiqueta).setStyle(ButtonStyle.Success);
}

function separador() {
    return new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);
}

/** El panel de Salas con el estado real de cada una. */
function buildSalas(guildId) {
    const contenedor = new ContainerBuilder().setAccentColor(COLOR);
    contenedor.addTextDisplayComponents(new TextDisplayBuilder().setContent("## 🃏 Salas"));
    contenedor.addSeparatorComponents(separador());
    const hayBingo = Boolean(bingo.activa(guildId));
    const hayMesa = Boolean(mesas.activa(guildId));
    const salas = [
        seccion("🎱", "Bingo", estadoBingo(guildId), botonSala("bingo", hayBingo ? "Entrar" : "Abrir sala")),
        seccion("🃏", "Póker", estadoPoker(guildId), botonSala("poker", hayMesa ? "Ver mesa" : "Abrir mesa")),
        seccion("🏇", "Carreras", estadoCarreras(guildId), botonSala("carreras", "Apostar")),
        seccion("🏆", "Torneo", estadoTorneo(guildId), botonSala("torneo", "Ver")),
    ];
    salas.forEach((s, i) => {
        if (i > 0) contenedor.addSeparatorComponents(separador());
        contenedor.addSectionComponents(s);
    });
    contenedor.addSeparatorComponents(separador());
    contenedor.addActionRowComponents(filaPestanas(null, "salas"));
    return v2(contenedor);
}

module.exports = { buildSalas };
