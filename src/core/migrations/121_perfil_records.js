// 📊 Récords personales del perfil (#995): mejor día de XP, mejor día en voz y mejor racha, separados de los días
// que se limpian (xp_diaria solo conserva 62 días) para que no se pierdan. Se rellena con lo que hay ahora mismo:
// los días de xp_diaria y xp_voz_diaria disponibles y `streak_max` (sin fecha, porque nunca se guardó).
function personas(db) {
    const mapa = new Map();
    const columnas = new Set(
        db
            .prepare("PRAGMA table_info(xp_users)")
            .all()
            .map((c) => c.name),
    );
    const col = (nombre) => (columnas.has(nombre) ? nombre : "0");
    const sql = `SELECT guildId, userId, ${col("xp_total")} AS xp_total, ${col("voz_segundos")} AS voz_segundos,
        ${col("streak_max")} AS streak_max FROM xp_users`;
    for (const fila of db.prepare(sql).all()) mapa.set(`${fila.guildId}\u0000${fila.userId}`, fila);
    return mapa;
}

function mejores(db, tabla, columna) {
    const mapa = new Map();
    const sql = `SELECT guildId, userId, dia, ${columna} AS valor FROM ${tabla} WHERE ${columna} > 0
        ORDER BY guildId, userId, ${columna} DESC, dia ASC`;
    for (const fila of db.prepare(sql).all()) {
        const clave = `${fila.guildId}\u0000${fila.userId}`;
        const actual = mapa.get(clave);
        if (!actual) {
            mapa.set(clave, {
                guildId: fila.guildId,
                userId: fila.userId,
                valor: fila.valor,
                dia: fila.dia,
                suma: fila.valor,
                minDia: fila.dia,
            });
        } else {
            actual.suma += fila.valor;
            if (fila.dia < actual.minDia) actual.minDia = fila.dia;
        }
    }
    return mapa;
}

function rellenar(db, insertar) {
    const gente = personas(db);
    const xp = mejores(db, "xp_diaria", "xp");
    for (const r of xp.values()) {
        const total = Number(gente.get(`${r.guildId}\u0000${r.userId}`)?.xp_total) || 0;
        insertar.run(r.guildId, r.userId, "xp", r.valor, r.dia, total > r.suma ? r.minDia : null);
    }
    const voz = mejores(db, "xp_voz_diaria", "segundos");
    for (const r of voz.values()) {
        const total = Number(gente.get(`${r.guildId}\u0000${r.userId}`)?.voz_segundos) || 0;
        insertar.run(r.guildId, r.userId, "voz", r.valor, r.dia, total > r.suma ? r.minDia : null);
    }
    // 🔥 `streak_max` no guarda el día en que se consiguió: se queda sin fecha (no se inventa).
    for (const u of gente.values()) {
        const mejor = Number(u.streak_max) || 0;
        if (mejor > 0) insertar.run(u.guildId, u.userId, "racha", mejor, null, null);
    }
}

function up(db) {
    db.exec(`
        CREATE TABLE IF NOT EXISTS perfil_records (
            guildId TEXT NOT NULL,
            userId TEXT NOT NULL,
            tipo TEXT NOT NULL,
            valor INTEGER NOT NULL,
            dia TEXT,
            desde TEXT,
            PRIMARY KEY (guildId, userId, tipo)
        );
    `);
    rellenar(db, db.prepare(`INSERT OR IGNORE INTO perfil_records (guildId, userId, tipo, valor, dia, desde) VALUES (?, ?, ?, ?, ?, ?)`));
}

module.exports = { up };
