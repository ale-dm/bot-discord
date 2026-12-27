// ⭐ Frases guardadas de /voz (#705): hasta 10 por persona y servidor, en la tabla `voz_frases` (migración 117).
// Solo las ve y las lanza su dueño; el nombre es único en esa lista sin distinguir mayúsculas.
const db = require("../core/db");

const MAX_FRASES = 10;
const NOMBRE_MAX = 32;
const MAX_TEXTO = 500;

const normalizarNombre = (texto) =>
    String(texto ?? "")
        .trim()
        .replace(/\s+/g, " ");

/** El nombre limpio, o un motivo si no sirve. */
function validarNombre(texto) {
    const nombre = normalizarNombre(texto);
    if (!nombre) return { ok: false, motivo: "El nombre no puede estar vacío." };
    if (nombre.length > NOMBRE_MAX) return { ok: false, motivo: `El nombre puede tener como mucho ${NOMBRE_MAX} caracteres.` };
    return { ok: true, nombre };
}

/** El texto limpio, o un motivo si no sirve. */
function validarTexto(texto) {
    const limpio = String(texto ?? "").trim();
    if (!limpio) return { ok: false, motivo: "Escribe algo para guardar." };
    if (limpio.length > MAX_TEXTO) return { ok: false, motivo: `El texto puede tener como mucho ${MAX_TEXTO} caracteres.` };
    return { ok: true, texto: limpio };
}

const listar = (guildId, userId) =>
    db
        .prepare("SELECT id, nombre, texto, creado_en FROM voz_frases WHERE guildId = ? AND userId = ? ORDER BY creado_en, id")
        .all(String(guildId), String(userId));

const obtener = (guildId, userId, id) => {
    const numero = Number(id);
    if (!Number.isInteger(numero) || numero <= 0) return null;
    return (
        db
            .prepare("SELECT id, nombre, texto, creado_en FROM voz_frases WHERE guildId = ? AND userId = ? AND id = ?")
            .get(String(guildId), String(userId), numero) || null
    );
};

/** Guarda una frase si el nombre y el texto valen y cabe en el tope. */
function guardar(guildId, userId, { nombre, texto } = {}) {
    const n = validarNombre(nombre);
    if (!n.ok) return n;
    const t = validarTexto(texto);
    if (!t.ok) return t;
    const frases = listar(guildId, userId);
    if (frases.some((f) => f.nombre.toLocaleLowerCase("es") === n.nombre.toLocaleLowerCase("es"))) {
        return { ok: false, motivo: `Ya tienes una frase que se llama «${n.nombre}».` };
    }
    if (frases.length >= MAX_FRASES) {
        return { ok: false, motivo: `Ya tienes ${MAX_FRASES} frases guardadas: borra una para guardar otra.` };
    }
    const r = db
        .prepare("INSERT INTO voz_frases (guildId, userId, nombre, texto, creado_en) VALUES (?, ?, ?, ?, ?)")
        .run(String(guildId), String(userId), n.nombre, t.texto, Date.now());
    return { ok: true, frase: obtener(guildId, userId, r.lastInsertRowid) };
}

/** Borra una frase del dueño; devuelve si había una fila. */
function borrar(guildId, userId, id) {
    const numero = Number(id);
    if (!Number.isInteger(numero) || numero <= 0) return false;
    return (
        db.prepare("DELETE FROM voz_frases WHERE guildId = ? AND userId = ? AND id = ?").run(String(guildId), String(userId), numero)
            .changes > 0
    );
}

module.exports = { MAX_FRASES, NOMBRE_MAX, MAX_TEXTO, validarNombre, validarTexto, listar, obtener, guardar, borrar };
