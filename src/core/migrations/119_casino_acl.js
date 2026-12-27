// 🎰 /juegos pasa a llamarse /casino (#1015): las reglas de canal, rol y apagado de `command_acl` pasan a `casino`,
// sin perder ninguna. Si un servidor ya tenía regla de `casino`, se juntan las dos de forma restrictiva: apagado si
// cualquiera lo estaba, y solo los canales y roles que permitían ambas (si no queda ninguno, se queda apagado). El uso
// apuntado en `comandos_uso` se suma al de `casino`.

function aIds(texto) {
    return String(texto || "")
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
}

function aCsv(ids) {
    return ids.join(",");
}

function interseccion(a, b) {
    const uno = aIds(a);
    const dos = aIds(b);
    if (!uno.length) return dos;
    if (!dos.length) return uno;
    return uno.filter((id) => dos.includes(id));
}

function juntarReglas(juegos, casino) {
    let enabled = Number(juegos.enabled) !== 0 && Number(casino.enabled) !== 0;
    const canales = interseccion(juegos.allowedChannels, casino.allowedChannels);
    const roles = interseccion(juegos.allowedRoles, casino.allowedRoles);
    if (aIds(juegos.allowedChannels).length && aIds(casino.allowedChannels).length && !canales.length) enabled = false;
    if (aIds(juegos.allowedRoles).length && aIds(casino.allowedRoles).length && !roles.length) enabled = false;
    return {
        enabled: enabled ? 1 : 0,
        allowedChannels: aCsv(canales),
        allowedRoles: aCsv(roles),
    };
}

function migrarAcl(db) {
    const filas = db
        .prepare("SELECT guildId, command, enabled, allowedChannels, allowedRoles FROM command_acl WHERE command IN ('juegos', 'casino')")
        .all();
    const porGuild = new Map();
    for (const fila of filas) {
        const actual = porGuild.get(fila.guildId) || {};
        actual[fila.command] = fila;
        porGuild.set(fila.guildId, actual);
    }
    for (const [guildId, { juegos, casino }] of porGuild) {
        if (juegos && !casino) {
            db.prepare("UPDATE command_acl SET command = 'casino' WHERE guildId = ? AND command = 'juegos'").run(guildId);
            continue;
        }
        if (!juegos || !casino) continue;
        const regla = juntarReglas(juegos, casino);
        db.prepare(
            "UPDATE command_acl SET enabled = ?, allowedChannels = ?, allowedRoles = ? WHERE guildId = ? AND command = 'casino'",
        ).run(regla.enabled, regla.allowedChannels, regla.allowedRoles, guildId);
        db.prepare("DELETE FROM command_acl WHERE guildId = ? AND command = 'juegos'").run(guildId);
    }
}

function migrarUso(db) {
    db.prepare(
        `UPDATE comandos_uso SET
            veces = veces + (SELECT j.veces FROM comandos_uso j
                WHERE j.guildId = comandos_uso.guildId AND j.dia = comandos_uso.dia AND j.comando = 'juegos'),
            fallos = fallos + (SELECT j.fallos FROM comandos_uso j
                WHERE j.guildId = comandos_uso.guildId AND j.dia = comandos_uso.dia AND j.comando = 'juegos')
         WHERE comando = 'casino'
           AND EXISTS (SELECT 1 FROM comandos_uso j
               WHERE j.guildId = comandos_uso.guildId AND j.dia = comandos_uso.dia AND j.comando = 'juegos')`,
    ).run();
    db.prepare(
        `DELETE FROM comandos_uso WHERE comando = 'juegos'
           AND EXISTS (SELECT 1 FROM comandos_uso c
               WHERE c.guildId = comandos_uso.guildId AND c.dia = comandos_uso.dia AND c.comando = 'casino')`,
    ).run();
    db.prepare("UPDATE comandos_uso SET comando = 'casino' WHERE comando = 'juegos'").run();
}

function up(db) {
    migrarAcl(db);
    migrarUso(db);
}

module.exports = { up };
