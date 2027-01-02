// ⚙️ Config Global / 🏦 Banco → 🛡️ Economía → 🎟️ Más economía: los ajustes de las funciones de economía nuevas (#524
// y #1349), cada una en su fila con botón y cabecera dibujada: la 🎟️ lotería semanal (canal, precio del boleto y tope
// por persona) y los 🏆 torneos de casino (crear uno y cancelarlo antes de que empiece, con confirmación), las 🏇
// carreras (canal y apuesta máxima) y el 🎱 bingo (entrada). Mismos ids, formularios, validaciones y auditoría.
const { ButtonStyle } = require("discord.js");
const loteria = require("../systems/loteria");
const torneos = require("../systems/torneos");
const carreras = require("../systems/carreras");
const bingo = require("../systems/bingo");
const enviosTorneos = require("../discord/envios/torneos");
const adminAudit = require("../systems/adminAudit");
const { fmtNumero } = require("../core/formato");
const { modalConCampos, canalElegido, opcionElegida } = require("./common");
const { guardarAuditado } = require("./settings/guardar");
const {
    pantallaAdmin,
    pantallaConfirmacionAdmin,
    responderPantallaAdmin,
    responderFormulario,
    boton,
    fila,
    filaBotones,
} = require("./pantallaAdmin");

const PREFIJO = "paneladmin_ecox_";
const gremioDe = (interaction) => interaction.guild?.name || "";
const INTRO = "Ajustes de las funciones de economía nuevas. La gente las usa desde `/casino`: las salas, en 🃏 Salas.";

const entero = (texto, min, max) => {
    const n = Number(String(texto ?? "").trim());
    return Number.isInteger(n) && n >= min && n <= max ? n : null;
};

function textoLoteria(l, sorteo) {
    return [
        `Canal de los anuncios: ${l.canal ? `<#${l.canal}>` : "ninguno (se sortea igual, sin anuncio)"}`,
        `Boleto: **${fmtNumero(l.precio)}** 🪙 · hasta **${l.maxBoletos}** por persona`,
        `Bote ahora: **${fmtNumero(sorteo.bote)}** 🪙 · sorteo <t:${Math.floor(sorteo.sorteo_en / 1000)}:R>`,
    ];
}

function textoTorneo(t) {
    if (!t) return "Ninguno en marcha. Crea uno con 🏆 Crear torneo.";
    const cuando =
        t.estado === "inscripcion" ? `empieza <t:${Math.floor(t.empieza / 1000)}:R>` : `acaba <t:${Math.floor(t.termina / 1000)}:R>`;
    return [
        `#${t.id} · ${t.juego} · inscripción ${fmtNumero(t.inscripcion)} 🪙 · bote ${fmtNumero(t.bote)} 🪙 · ${cuando}`,
        `Canal: ${t.channelId ? `<#${t.channelId}>` : "sin canal"}`,
    ];
}

function textoCancelarTorneo(t) {
    if (!t) return "No hay ningún torneo en marcha.";
    if (t.estado === "inscripcion") return "Se devuelve la inscripción a todos antes de que empiece.";
    return "El torneo ya ha empezado: no se puede cancelar.";
}

function textoCarreras(c) {
    return c.canal
        ? `Cada 15 minutos en <#${c.canal}> · apuesta máxima **${fmtNumero(c.maxApuesta)}** 🪙`
        : "Apagadas: elige un canal para que haya carreras cada 15 minutos.";
}

function textoBingo(guildId) {
    return (
        `Entrada **${fmtNumero(bingo.entrada(guildId))}** 🪙 por sala · de ${bingo.MIN_JUGADORES} a ${bingo.MAX_JUGADORES} ` +
        `jugadores · ${bingo.CUPO_DIARIO} partidas al día por persona`
    );
}

/** La pantalla: una fila por función con sus ajustes y su botón. */
function buildHome(guildId, aviso = "", gremio = "") {
    const l = loteria.ajustes(guildId);
    const sorteo = loteria.abierto(guildId);
    const torneo = torneos.activo(guildId);
    const c = carreras.ajustes(guildId);
    const cancelarDeshabilitado = torneo?.estado !== "inscripcion";
    return pantallaAdmin({
        seccion: "banco",
        titulo: "## 🎟️ Más economía",
        tituloDibujo: "MÁS ECONOMÍA",
        detalle: "Lotería, torneo, carreras y bingo",
        gremio,
        bloques: [aviso, INTRO].filter(Boolean),
        elementos: [
            fila({
                titulo: "🎟️ Lotería",
                resumen: textoLoteria(l, sorteo),
                boton: boton(`${PREFIJO}loteria`, "✏️ Editar", ButtonStyle.Primary),
            }),
            fila({
                titulo: "🏆 Torneo de casino",
                resumen: textoTorneo(torneo),
                boton: boton(`${PREFIJO}torneo`, "🏆 Crear torneo", ButtonStyle.Success, Boolean(torneo)),
            }),
            fila({
                titulo: "✖️ Cancelar torneo",
                resumen: textoCancelarTorneo(torneo),
                boton: boton(`${PREFIJO}torneo_cancelar`, "✖️ Cancelar torneo", ButtonStyle.Danger, cancelarDeshabilitado),
            }),
            fila({
                titulo: "🏇 Carreras",
                resumen: textoCarreras(c),
                boton: boton(`${PREFIJO}carreras`, "✏️ Editar", ButtonStyle.Primary),
            }),
            fila({
                titulo: "🎱 Bingo",
                resumen: textoBingo(guildId),
                boton: boton(`${PREFIJO}bingo`, "✏️ Editar", ButtonStyle.Primary),
            }),
        ],
        filas: [
            filaBotones(
                boton("paneladmin_cfg_economia", "🛡️ Economía", ButtonStyle.Secondary),
                boton("paneladmin_bank_home", "◀ Banco", ButtonStyle.Secondary),
                boton("paneladmin_cfg_home", "⚙️ Config Global", ButtonStyle.Secondary),
                boton("paneladmin_home", "◀ Panel principal", ButtonStyle.Secondary),
            ),
        ],
    });
}

function modalLoteria(guildId) {
    const l = loteria.ajustes(guildId);
    return modalConCampos(`${PREFIJO}loteria_modal`, "Lotería semanal", [
        { id: "canal", label: "Canal de los anuncios (vacío = ninguno)", tipo: "canal", required: false, valor: l.canal },
        { id: "precio", label: "Precio del boleto (1 a 100.000)", value: String(l.precio), maxLength: 6 },
        { id: "max", label: "Boletos por persona y sorteo (1 a 50)", value: String(l.maxBoletos), maxLength: 2 },
    ]);
}

function modalCarreras(guildId) {
    const c = carreras.ajustes(guildId);
    return modalConCampos(`${PREFIJO}carreras_modal`, "Carreras de caballos", [
        { id: "canal", label: "Canal de las carreras (vacío = apagadas)", tipo: "canal", required: false, valor: c.canal },
        { id: "max", label: "Apuesta máxima por persona (10 a 1.000.000)", value: String(c.maxApuesta), maxLength: 7 },
    ]);
}

/** Pinta el resultado de un formulario en el panel (o en privado si no viene de su mensaje), con su aviso. */
async function pintar(interaction, guildId, aviso) {
    await responderFormulario(interaction, () => buildHome(guildId, aviso, gremioDe(interaction)));
    return true;
}

async function guardarCarreras(interaction) {
    const max = entero(interaction.fields.getTextInputValue("max"), carreras.MIN_APUESTA, 1_000_000);
    if (max === null) {
        return pintar(interaction, interaction.guildId, "❌ La apuesta máxima va de 10 a 1.000.000.");
    }
    guardarAuditado(interaction.guildId, interaction.user.id, "settings.carreras.update", {
        "carreras.canal": canalElegido(interaction.fields, "canal"),
        "carreras.max_apuesta": max,
    });
    return pintar(interaction, interaction.guildId, "✅ Carreras actualizadas.");
}

function modalBingo(guildId) {
    return modalConCampos(`${PREFIJO}bingo_modal`, "Bingo", [
        { id: "entrada", label: "Entrada de cada sala (1 a 100.000)", value: String(bingo.entrada(guildId)), maxLength: 6 },
    ]);
}

async function guardarBingo(interaction) {
    const valor = entero(interaction.fields.getTextInputValue("entrada"), 1, 100_000);
    if (valor === null) return pintar(interaction, interaction.guildId, "❌ La entrada va de 1 a 100.000.");
    guardarAuditado(interaction.guildId, interaction.user.id, "settings.bingo.update", { "bingo.entrada": valor });
    return pintar(interaction, interaction.guildId, "✅ Bingo actualizado.");
}

function modalTorneo() {
    return modalConCampos(`${PREFIJO}torneo_modal`, "Nuevo torneo de casino", [
        { id: "canal", label: "Canal donde se publica el torneo", tipo: "canal" },
        {
            id: "juego",
            label: "Juego",
            tipo: "opciones",
            opciones: [{ label: "Todos los del casino", value: "todos" }, ...torneos.JUEGOS.map((j) => ({ label: j, value: j }))],
            valor: "todos",
        },
        { id: "inscripcion", label: "Inscripción (monedas)", value: "500", maxLength: 7 },
        { id: "empieza", label: "Empieza dentro de (minutos)", value: "60", maxLength: 5 },
        { id: "horas", label: "Dura (horas, de 1 a 72)", value: "1", maxLength: 2 },
    ]);
}

async function crearTorneo(interaction) {
    const campo = (id) => Number(String(interaction.fields.getTextInputValue(id)).trim());
    const r = torneos.crear({
        guildId: interaction.guildId,
        porId: interaction.user.id,
        juego: opcionElegida(interaction.fields, "juego") || "todos",
        inscripcion: campo("inscripcion"),
        empiezaEnMin: campo("empieza"),
        horas: campo("horas"),
        channelId: canalElegido(interaction.fields, "canal") || null,
    });
    if (!r.ok) return pintar(interaction, interaction.guildId, `❌ ${r.motivo}`);
    const { guildId, user } = interaction;
    adminAudit.logAdminAction({ guildId, actorId: user.id, action: "settings.torneo.crear", details: { id: r.torneo.id } });
    const p = await enviosTorneos.publicar(interaction.client, r.torneo).catch((e) => ({ ok: false, motivo: e.message }));
    return pintar(interaction, guildId, `🏆 Torneo #${r.torneo.id} creado.${p.ok ? "" : ` ⚠️ ${p.motivo}`}`);
}

function confirmarCancelar(gremio = "") {
    return pantallaConfirmacionAdmin({
        titulo: "¿Cancelar el torneo?",
        detalle: "¿Cancelar el torneo? Se devuelve la inscripción a todos.",
        confirmarId: `${PREFIJO}torneo_cancelar_si`,
        confirmarEtiqueta: "✖️ Sí, cancelar",
        cancelarId: `${PREFIJO}home`,
        cancelarEtiqueta: "❌ Cancelar",
        volverId: null,
        gremio,
    });
}

async function cancelarTorneo(interaction) {
    const { guildId, user } = interaction;
    const r = torneos.cancelar(guildId);
    if (r.ok) {
        adminAudit.logAdminAction({ guildId, actorId: user.id, action: "settings.torneo.cancelar", details: { id: r.torneo.id } });
        await enviosTorneos.repintar(interaction.client, r.torneo);
    }
    const aviso = r.ok ? "✖️ Torneo cancelado y devuelto." : `❌ ${r.motivo}`;
    await responderPantallaAdmin(interaction, () => buildHome(guildId, aviso, gremioDe(interaction)), { edicion: true });
    return true;
}

async function guardarLoteria(interaction) {
    const precio = entero(interaction.fields.getTextInputValue("precio"), 1, 100_000);
    const max = entero(interaction.fields.getTextInputValue("max"), 1, 50);
    if (precio === null || max === null) {
        return pintar(interaction, interaction.guildId, "❌ Precio de 1 a 100.000 y de 1 a 50 boletos (números enteros).");
    }
    guardarAuditado(interaction.guildId, interaction.user.id, "settings.loteria.update", {
        "loteria.canal": canalElegido(interaction.fields, "canal"),
        "loteria.precio": precio,
        "loteria.max_boletos": max,
    });
    return pintar(interaction, interaction.guildId, "✅ Lotería actualizada.");
}

/** Botones de 🎟️ Más economía. Devuelve false si no es suyo. */
async function handleEconomiaExtraButton(interaction) {
    const id = interaction.customId;
    if (!id.startsWith(PREFIJO)) return false;
    const accion = id.slice(PREFIJO.length);
    if (accion === "home") {
        await responderPantallaAdmin(interaction, () => buildHome(interaction.guildId, "", gremioDe(interaction)), {
            edicion: true,
        });
    } else if (accion === "loteria") await interaction.showModal(modalLoteria(interaction.guildId));
    else if (accion === "torneo") await interaction.showModal(modalTorneo());
    else if (accion === "carreras") await interaction.showModal(modalCarreras(interaction.guildId));
    else if (accion === "bingo") await interaction.showModal(modalBingo(interaction.guildId));
    else if (accion === "torneo_cancelar") await interaction.update(confirmarCancelar(gremioDe(interaction)));
    else if (accion === "torneo_cancelar_si") await cancelarTorneo(interaction);
    else return false;
    return true;
}

/** Formularios de 🎟️ Más economía. */
async function handleEconomiaExtraModal(interaction) {
    if (interaction.customId === `${PREFIJO}loteria_modal`) await guardarLoteria(interaction);
    else if (interaction.customId === `${PREFIJO}torneo_modal`) await crearTorneo(interaction);
    else if (interaction.customId === `${PREFIJO}carreras_modal`) await guardarCarreras(interaction);
    else if (interaction.customId === `${PREFIJO}bingo_modal`) await guardarBingo(interaction);
    else return false;
    return true;
}

module.exports = { PREFIJO, buildHome, handleEconomiaExtraButton, handleEconomiaExtraModal };
