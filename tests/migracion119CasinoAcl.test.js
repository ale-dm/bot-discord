// 🆕 Migración 119: /juegos pasa a llamarse /casino (#1015) y sus reglas de command_acl y su uso pasan a casino.
const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");
const { runMigrations } = require("../src/core/migrations");
const { up } = require("../src/core/migrations/119_casino_acl");

function bdAntes() {
    const db = new Database(":memory:");
    runMigrations(db);
    db.prepare("DELETE FROM schema_migrations WHERE version = 119").run();
    return db;
}

const filasAcl = (db, guildId) =>
    db.prepare("SELECT command, enabled, allowedChannels, allowedRoles FROM command_acl WHERE guildId = ? ORDER BY command").all(guildId);

test("pasa las reglas de canal, rol y apagado de juegos a casino sin tocar otros comandos", () => {
    const db = bdAntes();
    const insertar = db.prepare(
        "INSERT INTO command_acl (guildId, command, enabled, allowedChannels, allowedRoles) VALUES (?, ?, ?, ?, ?)",
    );
    insertar.run("g1", "juegos", 0, "c1,c2", "r1");
    insertar.run("g2", "juegos", 1, "", "");
    insertar.run("g3", "tienda", 0, "c9", "r9");

    expect(runMigrations(db)).toBe(1);

    expect(filasAcl(db, "g1")).toEqual([{ command: "casino", enabled: 0, allowedChannels: "c1,c2", allowedRoles: "r1" }]);
    expect(filasAcl(db, "g2")).toEqual([{ command: "casino", enabled: 1, allowedChannels: "", allowedRoles: "" }]);
    expect(filasAcl(db, "g3")).toEqual([{ command: "tienda", enabled: 0, allowedChannels: "c9", allowedRoles: "r9" }]);
    expect(db.prepare("SELECT COUNT(*) AS n FROM command_acl WHERE command = 'juegos'").get().n).toBe(0);
    db.close();
});

test("si ya había regla de casino, junta las dos sin abrir permisos", () => {
    const db = bdAntes();
    const insertar = db.prepare(
        "INSERT INTO command_acl (guildId, command, enabled, allowedChannels, allowedRoles) VALUES (?, ?, ?, ?, ?)",
    );
    // Se solapan: solo lo que permitían las dos.
    insertar.run("g4", "juegos", 1, "c1,c2", "r1,r2");
    insertar.run("g4", "casino", 1, "c2,c3", "r2,r3");
    // Apagado en cualquiera de las dos: queda apagado.
    insertar.run("g5", "juegos", 0, "c1", "");
    insertar.run("g5", "casino", 1, "c1", "r1");
    // Canales sin ninguno en común: apagado, no se abre nada.
    insertar.run("g6", "juegos", 1, "c1", "r1");
    insertar.run("g6", "casino", 1, "c2", "r1");
    // Roles sin ninguno en común: apagado.
    insertar.run("g7", "juegos", 1, "", "r1");
    insertar.run("g7", "casino", 1, "", "r2");
    // Una sin restricción de canal y la otra con uno: vale el restringido.
    insertar.run("g8", "juegos", 1, "", "");
    insertar.run("g8", "casino", 1, "c3", "r3");

    expect(runMigrations(db)).toBe(1);

    expect(filasAcl(db, "g4")).toEqual([{ command: "casino", enabled: 1, allowedChannels: "c2", allowedRoles: "r2" }]);
    expect(filasAcl(db, "g5")).toEqual([{ command: "casino", enabled: 0, allowedChannels: "c1", allowedRoles: "r1" }]);
    expect(filasAcl(db, "g6")).toEqual([{ command: "casino", enabled: 0, allowedChannels: "", allowedRoles: "r1" }]);
    expect(filasAcl(db, "g7")).toEqual([{ command: "casino", enabled: 0, allowedChannels: "", allowedRoles: "" }]);
    expect(filasAcl(db, "g8")).toEqual([{ command: "casino", enabled: 1, allowedChannels: "c3", allowedRoles: "r3" }]);
    db.close();
});

test("suma el uso de juegos en el de casino y no toca los días sin juegos", () => {
    const db = bdAntes();
    const insertar = db.prepare("INSERT INTO comandos_uso (guildId, dia, comando, veces, fallos) VALUES (?, ?, ?, ?, ?)");
    insertar.run("g1", "2026-12-26", "juegos", 3, 1);
    insertar.run("g1", "2026-12-26", "casino", 2, 4);
    insertar.run("g1", "2026-12-25", "juegos", 5, 0);
    insertar.run("g1", "2026-12-24", "casino", 7, 0);
    insertar.run("g2", "2026-12-26", "perfil", 1, 0);

    expect(runMigrations(db)).toBe(1);

    expect(db.prepare("SELECT dia, comando, veces, fallos FROM comandos_uso ORDER BY guildId, dia, comando").all()).toEqual([
        { dia: "2026-12-24", comando: "casino", veces: 7, fallos: 0 },
        { dia: "2026-12-25", comando: "casino", veces: 5, fallos: 0 },
        { dia: "2026-12-26", comando: "casino", veces: 5, fallos: 5 },
        { dia: "2026-12-26", comando: "perfil", veces: 1, fallos: 0 },
    ]);
    up(db);
    expect(db.prepare("SELECT COUNT(*) AS n FROM comandos_uso WHERE comando = 'juegos'").get().n).toBe(0);
    db.close();
});

test("la regla migrada se aplica a /casino y a sus botones, también los de mensajes antiguos", () => {
    const db = require("../src/core/db");
    const guildSettings = require("../src/systems/guildSettings");
    const { createComponentRouter } = require("../src/core/componentRouter");
    const command = require("../src/commands/juegos/juegos");
    const blackjack = require("../src/juegos/casino/blackjack");

    db.prepare("INSERT INTO command_acl (guildId, command, enabled, allowedChannels, allowedRoles) VALUES (?, ?, ?, ?, ?)").run(
        "g119",
        "juegos",
        1,
        "canal-ok",
        "",
    );
    db.prepare("DELETE FROM schema_migrations WHERE version = 119").run();
    expect(runMigrations(db)).toBe(1);

    const miembro = { roles: { cache: new Map() } };
    expect(guildSettings.getCommandAcl("g119", "casino")).toMatchObject({ enabled: true, allowedChannels: ["canal-ok"] });
    expect(guildSettings.isCommandAllowed({ guildId: "g119", channelId: "canal-otro", member: miembro }, "casino").ok).toBe(false);
    expect(guildSettings.isCommandAllowed({ guildId: "g119", channelId: "canal-ok", member: miembro }, "casino").ok).toBe(true);

    const router = createComponentRouter();
    router.register(command, "commands/juegos/juegos");
    router.register(blackjack, "juegos/casino/blackjack");
    const boton = { customId: "juegos_casino", isButton: () => true, isStringSelectMenu: () => false, isModalSubmit: () => false };
    const ruta = router.match(boton);
    expect(ruta.acl).toBe("casino");
    expect(guildSettings.isCommandAllowed({ guildId: "g119", channelId: "canal-otro", member: miembro }, ruta.acl).ok).toBe(false);
});

test("todos los botones de juegos y mis jugadas piden la regla de casino, ninguno la de juegos", () => {
    const files = [];
    const walk = (d) =>
        fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
            const p = path.join(d, e.name);
            if (e.isDirectory()) walk(p);
            else if (e.name.endsWith(".js")) files.push(p);
        });
    walk(path.join(__dirname, "../src/juegos"));
    const modulos = files.map((f) => require(f)).concat(require("../src/paneles/misJugadas"));
    const acls = modulos.flatMap((m) => (m.componentHandlers || []).map((h) => h.acl));
    expect(acls).not.toContain("juegos");
    expect(acls).toContain("casino");
});
