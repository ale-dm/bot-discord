// Pantalla del 📈 depósito a plazo (#518), dentro de /perfil → 💰 Economía: abrir uno con el dinero del
// banco (7, 30 o 90 días), ver el que está activo y cancelarlo antes de tiempo. Las reglas, en systems/depositos.
const { ActionRowBuilder, ButtonStyle } = require("discord.js");
const depositos = require("../systems/depositos");
const dinero = require("../systems/dinero");
const { fmtNumero } = require("../core/formato");
const { boton, texto } = require("./v2Comun");
const { bloque, conOrigen } = require("./perfil/secciones");
const { pantalla } = require("./perfil/pantallaV2");
const { ABIERTAS } = require("./economiaSecciones");

const EXPLICACION =
    "Guarda dinero del **banco** durante un plazo y recupéralo con intereses. El efectivo no se toca. " +
    "El dinero queda bloqueado hasta el vencimiento; al vencer vuelve solo al banco. Si lo cancelas antes, recuperas el " +
    "principal pero pierdes el interés. Solo un depósito activo por persona. El interés de cada plazo es el porcentaje " +
    "que muestra su botón y se suma al principal al vencer.";

const volver = (userId, seccion) => boton(`perfil_ecosec_${userId}_${userId}_${seccion}`, "◀ Economía", ButtonStyle.Secondary);
const info = (userId) => boton(`perfil_depositoinfo_${userId}_${userId}`, "ℹ️", ButtonStyle.Secondary);

function datosActivo(e, cfg, aviso, { origen, seccion, userId }) {
    const vence = Math.floor(e.vencimiento / 1000);
    const elementos = [];
    if (aviso) elementos.push(texto(aviso));
    if (e.vencido) {
        elementos.push(texto("Ha vencido: vuelve solo al banco con el interés en el próximo chequeo (cada 5 minutos)."));
    }
    elementos.push(
        bloque("📈 Depósito en curso", [
            `Importe: **${fmtNumero(e.importe)}** 🪙 · interés: **+${fmtNumero(e.interes)}** 🪙 (${cfg.pct[e.dias]} %) · al vencer: **${fmtNumero(e.total)}** 🪙`,
            `Vence: <t:${vence}:f> (<t:${vence}:R>) · plazo: **${e.dias} días**`,
        ]),
    );
    const fila = new ActionRowBuilder().addComponents(
        boton(conOrigen("dinero_deposito_cancelar", origen), "❌ Cancelar depósito", ButtonStyle.Danger, e.vencido),
        volver(userId, seccion),
        info(userId),
    );
    return { color: 0x3498db, titulo: "## 📈 Depósito a plazo", elementos, filas: [fila] };
}

function datosNuevo(cfg, userId, aviso) {
    const elementos = [];
    if (aviso) elementos.push(texto(aviso));
    elementos.push(
        bloque("🪙 Límites", [
            `De **${fmtNumero(cfg.min)}** a **${fmtNumero(cfg.max)}** 🪙`,
            `Tienes en el banco: **${fmtNumero(dinero.banco(userId))}** 🪙`,
        ]),
    );
    return { color: 0x3498db, titulo: "## 📈 Depósito a plazo", elementos };
}

/** Botones para abrir un depósito: un plazo por botón, desactivados si no llega el banco para el mínimo. */
function filaNuevo(cfg, userId, origen, seccion) {
    return new ActionRowBuilder().addComponents(
        ...depositos.PLAZOS.map((d) =>
            boton(
                conOrigen(`dinero_deposito_abrir_${d}`, origen),
                `${d} días · ${cfg.pct[d]} %`,
                ButtonStyle.Primary,
                dinero.banco(userId) < cfg.min,
            ),
        ),
        volver(userId, seccion),
        info(userId),
    );
}

/** Pantalla del depósito. `aviso` es el resultado de abrir o cancelar (o el motivo de que no se pueda). */
function buildDeposito(userId, guildId, aviso = null, { origen = null } = {}) {
    const cfg = depositos.config(guildId);
    const e = depositos.estado(userId);
    const origenValido = ABIERTAS.includes(origen) ? origen : null;
    const seccion = origenValido || "seguridad";
    if (e) {
        return pantalla({
            ...datosActivo(e, cfg, aviso, { origen: origenValido, seccion, userId }),
            usuarioId: userId,
        });
    }
    return pantalla({
        ...datosNuevo(cfg, userId, aviso),
        filas: [filaNuevo(cfg, userId, origenValido, seccion)],
        usuarioId: userId,
    });
}

/** Confirmación antes de cancelar: enseña lo que se pierde de interés. */
function buildConfirmar(userId, guildId, { origen = null } = {}) {
    const e = depositos.estado(userId);
    const cfg = depositos.config(guildId);
    const origenValido = ABIERTAS.includes(origen) ? origen : null;
    if (!e) return buildDeposito(userId, guildId, "❌ No tienes ningún depósito activo.", { origen: origenValido });
    const row = new ActionRowBuilder().addComponents(
        boton(conOrigen("dinero_deposito_confirmar", origenValido), "✅ Sí, cancelar", ButtonStyle.Danger),
        boton(conOrigen("dinero_deposito", origenValido), "◀ No, seguir", ButtonStyle.Secondary),
    );
    return pantalla({
        color: 0xe74c3c,
        titulo: "## ❌ Cancelar depósito",
        elementos: [
            texto(
                `Si lo cancelas ahora, vuelven **${fmtNumero(e.importe)}** 🪙 al banco y pierdes **${fmtNumero(e.interes)}** 🪙 de interés ` +
                    `(${cfg.pct[e.dias]} %). El depósito acabaría el <t:${Math.floor(e.vencimiento / 1000)}:f>.`,
            ),
        ],
        filas: [row],
        usuarioId: userId,
    });
}

module.exports = { EXPLICACION, buildDeposito, buildConfirmar };
