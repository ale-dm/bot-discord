// 🆕 Migración 115: crea panel_voz desde cero y sobre una BD que ya tenía el esquema y panel_sonidos.
const Database = require("better-sqlite3");
const { runMigrations } = require("../src/core/migrations");

const tablas = (db) =>
    new Set(
        db
            .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
            .all()
            .map((r) => r.name),
    );
const columnas = (db, tabla) =>
    db
        .prepare(`PRAGMA table_info(${tabla})`)
        .all()
        .map((c) => c.name);
const indices = (db, tabla) =>
    db
        .prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = ? AND sql IS NOT NULL")
        .all(tabla)
        .map((r) => r.name);

describe("migración 115 panel_voz (#965)", () => {
    test("crea la tabla y su índice desde cero", () => {
        const db = new Database(":memory:");
        runMigrations(db);
        expect(tablas(db).has("panel_voz")).toBe(true);
        expect(columnas(db, "panel_voz")).toEqual(["canalId", "guildId", "mensajeId"]);
        expect(indices(db, "panel_voz")).toContain("idx_panel_voz_guildId");
        db.close();
    });

    test("se aplica sobre una BD existente sin tocar panel_sonidos", () => {
        const db = new Database(":memory:");
        runMigrations(db);
        db.exec("DROP TABLE panel_voz; DELETE FROM schema_migrations WHERE version = 115");
        db.prepare("INSERT INTO panel_sonidos (canalId, guildId, mensajeId) VALUES ('c1', 'g1', 'm1')").run();
        expect(runMigrations(db)).toBe(1);
        expect(tablas(db).has("panel_voz")).toBe(true);
        expect(db.prepare("SELECT * FROM panel_sonidos").all()).toEqual([
            expect.objectContaining({ canalId: "c1", guildId: "g1", mensajeId: "m1" }),
        ]);
        db.close();
    });
});
