// 📊 Récords personales (#995): mejor día de XP, mejor día en voz y mejor racha, guardados aparte de xp_diaria
// (que se limpia a los dos meses) para que no se pierdan al borrar los días antiguos. Solo se actualiza el récord
// cuando un día/racha es estrictamente mejor; una marca sin fecha (racha antigua) se queda sin fecha.
const db = require("../../core/db");

const TIPOS = ["xp", "voz", "racha"];

function normalizar(fila) {
    return {
        valor: fila ? Math.max(0, Number(fila.valor) || 0) : 0,
        dia: fila?.dia || null,
        desde: fila?.desde || null,
    };
}

/** Los tres récords de `userId` en `guildId`; sin fila o a 0, valor 0 y fechas null. */
function resumen(guildId, userId) {
    const filas = db
        .prepare("SELECT tipo, valor, dia, desde FROM perfil_records WHERE guildId = ? AND userId = ?")
        .all(String(guildId), String(userId));
    const porTipo = new Map(filas.map((f) => [f.tipo, f]));
    const salida = {};
    for (const tipo of TIPOS) salida[tipo] = normalizar(porTipo.get(tipo));
    return salida;
}

function filaDe(guildId, userId, tipo) {
    return db
        .prepare("SELECT valor, dia, desde FROM perfil_records WHERE guildId = ? AND userId = ? AND tipo = ?")
        .get(String(guildId), String(userId), tipo);
}

function teniaHistorialAnterior(guildId, userId, tipo) {
    if (tipo === "xp") {
        const total = db
            .prepare("SELECT xp_total FROM xp_users WHERE guildId = ? AND userId = ?")
            .get(String(guildId), String(userId))?.xp_total;
        if (!(Number(total) > 0)) return false;
        const suma = db
            .prepare("SELECT COALESCE(SUM(xp), 0) AS s FROM xp_diaria WHERE guildId = ? AND userId = ?")
            .get(String(guildId), String(userId)).s;
        return Number(total) > Number(suma);
    }
    if (tipo === "voz") {
        const total = db
            .prepare("SELECT voz_segundos FROM xp_users WHERE guildId = ? AND userId = ?")
            .get(String(guildId), String(userId))?.voz_segundos;
        if (!(Number(total) > 0)) return false;
        const suma = db
            .prepare("SELECT COALESCE(SUM(segundos), 0) AS s FROM xp_voz_diaria WHERE guildId = ? AND userId = ?")
            .get(String(guildId), String(userId)).s;
        return Number(total) > Number(suma);
    }
    return false;
}

function guardarMejor(tipo, guildId, userId, valor, dia) {
    if (!(valor > 0)) return;
    const actual = filaDe(guildId, userId, tipo);
    if (actual && Number(actual.valor) >= Number(valor)) return;
    let desde = actual?.desde || null;
    if (!actual && tipo !== "racha" && teniaHistorialAnterior(guildId, userId, tipo)) desde = dia;
    if (actual) {
        db.prepare("UPDATE perfil_records SET valor = ?, dia = ? WHERE guildId = ? AND userId = ? AND tipo = ?").run(
            Math.floor(Number(valor)),
            dia || null,
            String(guildId),
            String(userId),
            tipo,
        );
        return;
    }
    db.prepare("INSERT INTO perfil_records (guildId, userId, tipo, valor, dia, desde) VALUES (?, ?, ?, ?, ?, ?)").run(
        String(guildId),
        String(userId),
        tipo,
        Math.floor(Number(valor)),
        dia || null,
        desde,
    );
}

/** Un día de XP ha llegado a `valor` en `dia` («AAAA-MM-DD»): sustituye el récord solo si es mejor. */
function actualizarXp(guildId, userId, dia, valor) {
    guardarMejor("xp", guildId, userId, valor, dia);
}

/** Un día de voz ha llegado a `segundos` en `dia`: sustituye el récord solo si es mejor. */
function actualizarVoz(guildId, userId, dia, segundos) {
    guardarMejor("voz", guildId, userId, segundos, dia);
}

/** Una racha ha llegado a `dias` en `dia`: sustituye el récord solo si es mejor. */
function actualizarRacha(guildId, userId, dias, dia) {
    guardarMejor("racha", guildId, userId, dias, dia);
}

module.exports = { resumen, actualizarXp, actualizarVoz, actualizarRacha };
