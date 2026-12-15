// ⭐ Favoritos por persona (#641): sonidos del servidor y de MyInstants juntos.
const db = require("../src/core/db");
const favoritos = require("../src/systems/sonidos/favoritos");
const sonidos = require("../src/systems/sonidos");

const G = "guild-favoritos";
const nuevo = (nombre, guildId = G) =>
    db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)").run(guildId, nombre)
        .lastInsertRowid;
const deFuera = (archivo) => db.prepare("INSERT INTO sonido_favoritos_fuera VALUES ('ana', ?, ?, 0)").run(archivo, archivo);

beforeEach(() => {
    for (const tabla of ["sonido_favoritos", "sonido_favoritos_fuera"]) db.prepare(`DELETE FROM ${tabla}`).run();
    db.prepare("DELETE FROM sonidos WHERE guildId IN (?, 'otro')").run(G);
});

test("se añaden sonidos de este servidor, se juntan con los de MyInstants y se quitan", () => {
    const [gong, ajeno] = [nuevo("Gong"), nuevo("Ajeno", "otro")];
    deFuera("a.mp3");
    expect(favoritos.anadir(G, "ana", [gong, ajeno, gong])).toBe(1);
    expect(favoritos.listar(G, "ana").map((f) => f.valor)).toEqual([`s:${gong}`, "m:a.mp3"]);
    expect(favoritos.listar(G, "bea")).toEqual([]);
    expect(favoritos.quitar("ana", "m:a.mp3")).toBe(true);
    expect(favoritos.quitar("ana", `s:${gong}`)).toBe(true);
    expect(favoritos.listar(G, "ana")).toEqual([]);
});

test("borrar un sonido lo quita de los favoritos", () => {
    const id = nuevo("Fuera");
    favoritos.anadir(G, "ana", [id]);
    sonidos.borrar(G, id);
    expect(db.prepare("SELECT COUNT(*) AS n FROM sonido_favoritos").get().n).toBe(0);
});
