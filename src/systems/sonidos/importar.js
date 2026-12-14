// 📥 Sonidos traídos de fuera (#750, #752), a la espera de que quien los pidió los confirme tras oírlos. Viven en memoria diez
// minutos; al confirmar, un admin lo guarda como sonido y cualquier otra persona lo deja propuesto.
const sonidos = require("../sonidos");
const propuestas = require("./propuestas");

const CADUCA_MS = 10 * 60 * 1000;
const MAX_PENDIENTES = 30;
const pendientes = new Map(); // token -> { guildId, userId, nombre, datos, creado }
let contador = 0;

/** Lo guarda en espera. @returns {string} el token para confirmarlo */
function preparar(guildId, userId, { nombre, datos }, ahora = Date.now()) {
    for (const [token, p] of pendientes) if (ahora - p.creado >= CADUCA_MS) pendientes.delete(token);
    while (pendientes.size >= MAX_PENDIENTES) pendientes.delete(pendientes.keys().next().value);
    const token = `${ahora.toString(36)}-${++contador}`;
    pendientes.set(token, { guildId: String(guildId), userId: String(userId), nombre, datos, creado: ahora });
    return token;
}

/** El pendiente de ese token si es de esa persona y no ha caducado. */
function obtener(token, userId, ahora = Date.now()) {
    const p = pendientes.get(token);
    return p && p.userId === String(userId) && ahora - p.creado < CADUCA_MS ? p : null;
}

const descartar = (token) => pendientes.delete(token);

/** @returns {{ ok: boolean, motivo?: string, propuesto?: boolean, nombre?: string }} */
function confirmar(token, userId, { admin }) {
    const p = obtener(token, userId);
    if (!p) return { ok: false, motivo: "Ha caducado: vuelve a buscarlo." };
    const datos = { nombre: p.nombre, ext: ".mp3", datos: p.datos, userId: p.userId };
    const r = admin ? sonidos.insertar(p.guildId, datos) : propuestas.proponerDatos(p.guildId, datos);
    if (!r.ok) return r;
    pendientes.delete(token);
    return { ok: true, propuesto: !admin, nombre: p.nombre };
}

/** Un nombre de sonido válido a partir de uno cualquiera (los de MyInstants pueden ser muy largos). */
function acortar(nombre) {
    return (
        String(nombre ?? "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 32)
            .trim() || "Sonido"
    );
}

module.exports = { CADUCA_MS, preparar, obtener, descartar, confirmar, acortar };
