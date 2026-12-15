// 🆕 Migración 109: crea panel_sonidos desde cero y sobre una BD que ya tenía el esquema y sonido_paneles.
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

describe("migración 109 panel_sonidos (#857)", () => {
    test("crea la tabla y su índice desde cero", () => {
        const db = new Database(":memory:");
        runMigrations(db);
        expect(tablas(db).has("panel_sonidos")).toBe(true);
        expect(columnas(db, "panel_sonidos")).toEqual([
            "canalId",
            "guildId",
            "mensajeId",
            "pagina",
            "categoria",
            "orden",
            "modo",
            "mi_consulta",
            "mi_quien",
            "vuelve_en",
        ]);
        expect(indices(db, "panel_sonidos")).toContain("idx_panel_sonidos_guildId");
        db.close();
    });

    test("se aplica sobre una BD existente sin tocar sonido_paneles", () => {
        const db = new Database(":memory:");
        runMigrations(db);
        db.exec("DROP TABLE panel_sonidos; DELETE FROM schema_migrations WHERE version = 109");
        db.prepare("INSERT INTO sonido_paneles (canalId, guildId, mensajeId) VALUES ('c1', 'g1', 'm1')").run();
        expect(runMigrations(db)).toBe(1);
        expect(tablas(db).has("panel_sonidos")).toBe(true);
        expect(db.prepare("SELECT * FROM sonido_paneles").all()).toEqual([{ canalId: "c1", guildId: "g1", mensajeId: "m1" }]);
        db.close();
    });
});
