// ➕ Proponer un sonido (#637): cualquiera sube uno y un admin lo aprueba o lo rechaza. Mientras está pendiente, su fichero
// vive en la carpeta `propuestas` del servidor y no sale en /sonidos ni puede sonar desde él.
const fs = require("fs");
const path = require("path");
const db = require("../../core/db");
const sonidos = require("../sonidos");
const { createLogger } = require("../../core/logger");

const ventajas = require("../ventajas");
const log = createLogger("Sonidos");

const MAX_POR_PERSONA = 3;
// Un menú de Discord admite 25 opciones: todas las pendientes caben en una pantalla.
const MAX_PENDIENTES = 25;

const carpeta = (guildId) => path.join(sonidos.carpetaDe(guildId), "propuestas");
const rutaDe = (p) => path.join(carpeta(p.guildId), p.archivo);

const listar = (guildId) => db.prepare("SELECT * FROM sonido_propuestas WHERE guildId = ? ORDER BY creado_en, id").all(String(guildId));
const obtener = (guildId, id) =>
    db.prepare("SELECT * FROM sonido_propuestas WHERE guildId = ? AND id = ?").get(String(guildId), Number(id)) || null;

/** Por qué no se puede proponer ahora con ese nombre, o null. */
function motivoNoCabe(guildId, userId, nombre) {
    const pendientes = listar(guildId);
    const maximo = ventajas.valor(guildId, userId, "propuestas", MAX_POR_PERSONA);
    if (pendientes.filter((p) => p.userId === String(userId)).length >= maximo)
        return `Ya tienes ${maximo} propuestas pendientes: espera a que un admin las revise.`;
    if (pendientes.length >= MAX_PENDIENTES) return "Hay demasiadas propuestas sin revisar: prueba más adelante.";
    const igual = (s) => s.nombre.toLocaleLowerCase("es") === nombre.toLocaleLowerCase("es");
    if (sonidos.listar(guildId).some(igual) || pendientes.some(igual)) return `Ya hay un sonido o una propuesta que se llama «${nombre}».`;
    return null;
}

/** Descarga y guarda la propuesta, con las mismas reglas de nombre, formato y tamaño que la subida de un admin. */
async function proponer(guildId, { nombre, archivo, userId }) {
    const n = sonidos.validarNombre(nombre);
    if (!n.ok) return n;
    const formato = sonidos.validarArchivo(archivo);
    if (!formato.ok) return formato;
    const antes = motivoNoCabe(guildId, userId, n.nombre);
    if (antes) return { ok: false, motivo: antes };

    const descargado = await sonidos.descargar(archivo);
    if (!descargado.ok) return descargado;
    // proponerDatos vuelve a mirar si cabe: durante la descarga puede haber entrado otra propuesta.
    return proponerDatos(guildId, { nombre: n.nombre, ext: formato.ext, datos: descargado.datos, userId });
}

/** Guarda como propuesta un audio que ya se tiene (subido, o traído de fuera). */
function proponerDatos(guildId, { nombre, ext, datos, userId }) {
    const motivo = motivoNoCabe(guildId, userId, nombre);
    if (motivo) return { ok: false, motivo };
    const { lastInsertRowid } = db
        .prepare("INSERT INTO sonido_propuestas (guildId, userId, nombre, archivo, creado_en) VALUES (?, ?, ?, ?, ?)")
        .run(String(guildId), String(userId), nombre, "pendiente", Date.now());
    const fichero = `${lastInsertRowid}${ext}`;
    try {
        fs.mkdirSync(carpeta(guildId), { recursive: true });
        fs.writeFileSync(path.join(carpeta(guildId), fichero), datos);
    } catch (e) {
        db.prepare("DELETE FROM sonido_propuestas WHERE id = ?").run(lastInsertRowid);
        log.warn(`No se pudo guardar la propuesta ${nombre}: ${e.message}`);
        return { ok: false, motivo: "No pude guardar el archivo." };
    }
    db.prepare("UPDATE sonido_propuestas SET archivo = ? WHERE id = ?").run(fichero, lastInsertRowid);
    log.info(`Sonido «${nombre}» propuesto en ${guildId} por ${userId}`);
    return { ok: true, propuesta: obtener(guildId, lastInsertRowid) };
}

function quitar(propuesta) {
    db.prepare("DELETE FROM sonido_propuestas WHERE id = ?").run(propuesta.id);
    fs.rmSync(rutaDe(propuesta), { force: true });
}

/** La pasa a sonido del servidor, a nombre de quien la propuso. Si no se puede (tope, nombre), sigue pendiente. */
function aprobar(guildId, id) {
    const propuesta = obtener(guildId, id);
    if (!propuesta) return { ok: false, motivo: "Esa propuesta ya no está pendiente." };
    let datos;
    try {
        datos = fs.readFileSync(rutaDe(propuesta));
    } catch (e) {
        log.warn(`No se pudo leer la propuesta ${propuesta.nombre}: ${e.message}`);
        return { ok: false, motivo: "No encuentro su archivo: recházala." };
    }
    const r = sonidos.insertar(guildId, {
        nombre: propuesta.nombre,
        ext: path.extname(propuesta.archivo),
        datos,
        userId: propuesta.userId,
    });
    if (r.ok) quitar(propuesta);
    return { ...r, propuesta };
}

function rechazar(guildId, id) {
    const propuesta = obtener(guildId, id);
    if (!propuesta) return { ok: false, motivo: "Esa propuesta ya no está pendiente." };
    quitar(propuesta);
    return { ok: true, propuesta };
}

module.exports = { MAX_POR_PERSONA, MAX_PENDIENTES, listar, obtener, rutaDe, proponer, proponerDatos, aprobar, rechazar };
