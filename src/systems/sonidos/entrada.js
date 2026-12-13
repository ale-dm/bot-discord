// 🚪 Sonido de entrada (#636): cada persona elige uno y suena cuando entra al canal en el que ya está el bot (/conectar o
// guardia). El bot nunca entra por esto. El silencio, los roles del sonido y la cola son los de siempre.
const db = require("../../core/db");
const sonidos = require("../sonidos");
const presencia = require("../presencia");
const ajustes = require("./ajustes");
const { createLogger } = require("../../core/logger");

const log = createLogger("Sonidos");

// Entre dos entradas de la misma persona, para que salir y volver a entrar no lo repita.
const COOLDOWN_MS = 5 * 60 * 1000;
// Quien entra tarda un momento en oír el canal.
const ESPERA_MS = 1000;

const ultimas = new Map(); // `${guildId}:${userId}` -> ms de la última entrada que sonó

/** El sonido de entrada de esa persona, o null. */
function actual(guildId, userId) {
    const fila = db.prepare("SELECT sonidoId FROM sonido_entrada WHERE guildId = ? AND userId = ?").get(String(guildId), String(userId));
    return fila ? sonidos.obtener(guildId, fila.sonidoId) : null;
}

function elegir(guildId, userId, sonidoId) {
    db.prepare(
        "INSERT INTO sonido_entrada (guildId, userId, sonidoId) VALUES (?, ?, ?) ON CONFLICT (guildId, userId) DO UPDATE SET sonidoId = excluded.sonidoId",
    ).run(String(guildId), String(userId), Number(sonidoId));
}

function quitar(guildId, userId) {
    db.prepare("DELETE FROM sonido_entrada WHERE guildId = ? AND userId = ?").run(String(guildId), String(userId));
}

/** La presencia del bot si está justo en ese canal, o null. */
const presenciaEn = (guildId, canalId, deps) => {
    const p = (deps.presencia || presencia.actual)(guildId);
    return p && p.canalId === canalId ? p : null;
};

/**
 * Al cambiar el estado de voz de alguien: si acaba de entrar (o de moverse) al canal del bot, suena su sonido.
 * @returns {Promise<boolean>} si ha sonado
 */
async function alEntrar(antes, despues, deps = {}) {
    const { channelId: canalId, member: miembro } = despues;
    // Silenciarse o compartir pantalla también cambia el estado, pero no de canal.
    if (!canalId || canalId === antes.channelId || !miembro || miembro.user.bot) return false;
    const guildId = String(despues.guild.id);
    if (!presenciaEn(guildId, canalId, deps)) return false;
    const sonido = actual(guildId, miembro.id);
    if (!sonido || !ajustes.puedeUsar(sonido.id, miembro).ok) return false;

    const clave = `${guildId}:${miembro.id}`;
    const ahora = deps.ahora ?? Date.now();
    if (ahora - (ultimas.get(clave) ?? -COOLDOWN_MS) < COOLDOWN_MS) return false;
    ultimas.set(clave, ahora);

    await (deps.esperar || ((ms) => new Promise((r) => setTimeout(r, ms))))(ESPERA_MS);
    const presente = presenciaEn(guildId, canalId, deps);
    if (!presente) return false;
    // No cuenta para «Más usados»: no lo ha pulsado nadie.
    const r = await (deps.reproducir || sonidos.reproducir)(guildId, despues.channel, sonido, { presencia: presente, sinContar: true });
    if (!r.ok) log.debug(`Sonido de entrada de ${miembro.id} en ${guildId}: ${r.motivo}`);
    return r.ok;
}

const _reiniciar = () => ultimas.clear();

module.exports = { COOLDOWN_MS, actual, elegir, quitar, alEntrar, _reiniciar };
