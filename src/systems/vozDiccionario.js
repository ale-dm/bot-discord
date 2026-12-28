// 🗣️ Diccionario de pronunciación por servidor (#708): pares «se escribe → se pronuncia» de la tabla
// `voz_diccionario` (migración 118). La sustitución es por palabra entera, sin distinguir mayúsculas, sin encadenar
// reemplazos y sin interpretar lo escrito como expresión regular. Solo cambia lo que se oye.
const db = require("../core/db");

const MAX_ENTRADAS = 50;
const MAX_ESCRITO = 50;
const MAX_PRONUNCIADO = 100;
const MAX_SALIDA = 500;

const normalizar = (texto) =>
    String(texto ?? "")
        .trim()
        .replace(/\s+/g, " ");
const claveDe = (texto) => normalizar(texto).toLocaleLowerCase("es");

/** ¿Es letra, número o guion bajo? Marca los límites de una palabra entera. */
const esDePalabra = (caracter) => /[\p{L}\p{N}_]/u.test(caracter || "");

/** Tokens de Discord (menciones, canales, emojis y fechas) que no se sustituyen por dentro. */
const TOKEN_DISCORD = /^<(?:@!?\d+|@&\d+|#\d+|a?:\w+:\d+|t:\d+(?::[tTdDfFR])?)>/;

const listar = (guildId) =>
    db
        .prepare("SELECT id, escrito, pronunciado, creado_en FROM voz_diccionario WHERE guildId = ? ORDER BY escrito COLLATE NOCASE, id")
        .all(String(guildId));

const obtener = (guildId, id) => {
    const numero = Number(id);
    if (!Number.isInteger(numero) || numero <= 0) return null;
    return (
        db
            .prepare("SELECT id, escrito, pronunciado, creado_en FROM voz_diccionario WHERE guildId = ? AND id = ?")
            .get(String(guildId), numero) || null
    );
};

const duplicada = (guildId, clave, exceptoId = null) =>
    db
        .prepare("SELECT id, escrito FROM voz_diccionario WHERE guildId = ?")
        .all(String(guildId))
        .some((e) => e.id !== Number(exceptoId) && claveDe(e.escrito) === clave);

/** Valida el par escrito/pronunciado y lo devuelve normalizado. */
function validar({ escrito, pronunciado } = {}) {
    const e = normalizar(escrito);
    const p = normalizar(pronunciado);
    if (!e) return { ok: false, motivo: "Escribe qué se dice (la palabra o el mote)." };
    if (!p) return { ok: false, motivo: "Escribe cómo se pronuncia." };
    if (e.length > MAX_ESCRITO) return { ok: false, motivo: `Lo que se escribe puede tener como mucho ${MAX_ESCRITO} caracteres.` };
    if (p.length > MAX_PRONUNCIADO)
        return { ok: false, motivo: `Lo que se pronuncia puede tener como mucho ${MAX_PRONUNCIADO} caracteres.` };
    return { ok: true, escrito: e, pronunciado: p };
}

/** Añade una entrada si es válida, no está repetida y cabe en el tope. */
function guardar(guildId, datos = {}) {
    const v = validar(datos);
    if (!v.ok) return v;
    if (duplicada(guildId, claveDe(v.escrito))) return { ok: false, motivo: `Ya hay una entrada para «${v.escrito}».` };
    if (listar(guildId).length >= MAX_ENTRADAS) return { ok: false, motivo: `El diccionario admite como mucho ${MAX_ENTRADAS} entradas.` };
    const r = db
        .prepare("INSERT INTO voz_diccionario (guildId, escrito, pronunciado, creado_en) VALUES (?, ?, ?, ?)")
        .run(String(guildId), v.escrito, v.pronunciado, Date.now());
    return { ok: true, entrada: obtener(guildId, r.lastInsertRowid) };
}

/** Cambia el escrito y/o el pronunciado de una entrada. */
function cambiar(guildId, id, datos = {}) {
    const anterior = obtener(guildId, id);
    if (!anterior) return { ok: false, motivo: "Esa entrada ya no existe." };
    const v = validar({ escrito: datos.escrito, pronunciado: datos.pronunciado });
    if (!v.ok) return v;
    if (duplicada(guildId, claveDe(v.escrito), anterior.id)) return { ok: false, motivo: `Ya hay otra entrada para «${v.escrito}».` };
    db.prepare("UPDATE voz_diccionario SET escrito = ?, pronunciado = ? WHERE guildId = ? AND id = ?").run(
        v.escrito,
        v.pronunciado,
        String(guildId),
        anterior.id,
    );
    return { ok: true, entrada: obtener(guildId, anterior.id), anterior };
}

/** Quita una entrada; devuelve si existía. */
function borrar(guildId, id) {
    const numero = Number(id);
    if (!Number.isInteger(numero) || numero <= 0) return false;
    return db.prepare("DELETE FROM voz_diccionario WHERE guildId = ? AND id = ?").run(String(guildId), numero).changes > 0;
}

/** Corta por una palabra entera si el texto se pasa del máximo. */
function recortar(texto, maximo) {
    if (texto.length <= maximo) return texto;
    const corte = texto.slice(0, maximo);
    const espacio = corte.lastIndexOf(" ");
    return (espacio > maximo / 2 ? corte.slice(0, espacio) : corte).replace(/[,;:\s]+$/, "");
}

/** ¿Cabe la entrada justo en `posicion` como palabra entera? */
function encaja(original, posicion, largo) {
    const antes = original[posicion - 1];
    const despues = original[posicion + largo];
    return !esDePalabra(antes) && !esDePalabra(despues);
}

/**
 * Lo que se dice en voz alta al aplicar el diccionario del servidor. Sin entradas devuelve el texto tal cual.
 * No encadena sustituciones (lo sustituido no se vuelve a mirar) ni toca los tokens de Discord.
 */
function aplicar(guildId, texto, maximo = MAX_SALIDA) {
    const original = String(texto ?? "");
    if (!guildId || !original) return original;
    const entradas = listar(guildId)
        .map((e) => ({ ...e, clave: claveDe(e.escrito), largo: e.escrito.length }))
        .sort((a, b) => b.largo - a.largo);
    if (!entradas.length) return original;
    let salida = "";
    let sustituido = false;
    for (let i = 0; i < original.length;) {
        const token = TOKEN_DISCORD.exec(original.slice(i));
        if (token) {
            salida += token[0];
            i += token[0].length;
            continue;
        }
        const entrada = entradas.find(
            (e) =>
                i + e.largo <= original.length &&
                encaja(original, i, e.largo) &&
                original.slice(i, i + e.largo).toLocaleLowerCase("es") === e.clave,
        );
        if (entrada) {
            salida += entrada.pronunciado;
            sustituido = true;
            i += entrada.largo;
        } else {
            salida += original[i];
            i++;
        }
    }
    return sustituido ? recortar(salida, maximo) : original;
}

module.exports = {
    MAX_ENTRADAS,
    MAX_ESCRITO,
    MAX_PRONUNCIADO,
    MAX_SALIDA,
    validar,
    listar,
    obtener,
    guardar,
    cambiar,
    borrar,
    aplicar,
};
