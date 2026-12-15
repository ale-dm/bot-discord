// ⭐ Favoritos por persona (#641): sonidos del servidor y de MyInstants juntos.
const db = require("../src/core/db");
const favoritos = require("../src/systems/sonidos/favoritos");
const sonidos = require("../src/systems/sonidos");
const ui = require("../src/paneles/sonidosFavoritos");

const G = "guild-favoritos";
const nuevo = (nombre, guildId = G) =>
    db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)").run(guildId, nombre)
        .lastInsertRowid;
const deFuera = (archivo) => db.prepare("INSERT INTO sonido_favoritos_fuera VALUES ('ana', ?, ?, 0)").run(archivo, archivo);
const ids = (vista) => vista.components.flatMap((f) => f.components.map((c) => c.data.custom_id));
const interaccion = (customId, extra = {}) => ({
    customId,
    guildId: G,
    user: { id: "ana" },
    member: { roles: { cache: new Set() } },
    reply: jest.fn(async () => {}),
    update: jest.fn(async () => {}),
    ...extra,
});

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

test("la vista es privada, sus botones suenan, y añadir ofrece solo lo que falta", async () => {
    const [gong] = [nuevo("Gong"), nuevo("Risa")];
    favoritos.anadir(G, "ana", [gong]);
    deFuera("a.mp3");
    const abrir = interaccion("sonido_fav_abrir");
    await ui.manejar(abrir);
    const vista = abrir.reply.mock.calls[0][0];
    expect(vista.flags).toBeDefined();
    expect(ids(vista)).toEqual([`sonido_play_${gong}`, "sonido_mi_f|a.mp3", "sonido_fav_anadir", "sonido_fav_quitar", "sonido_fav_llevar"]);

    const anadir = interaccion("sonido_fav_anadir");
    await ui.manejar(anadir);
    expect(anadir.update.mock.calls[0][0].components[0].components[0].options.map((o) => o.data.label)).toEqual(["Risa"]);
});

test("con más de 15 sale un solo botón de página que rota", () => {
    favoritos.anadir(
        G,
        "ana",
        Array.from({ length: 23 }, (_, i) => nuevo(`S${String(i).padStart(2, "0")}`)),
    );
    expect(ids(ui.pantallaFavoritos(G, "ana"))).toContain("sonido_fav_p_1");
    expect(ids(ui.pantallaFavoritos(G, "ana", { pagina: 1 })).filter((i) => i.startsWith("sonido_play_"))).toHaveLength(8);
    expect(ids(ui.pantallaFavoritos(G, "ana", { pagina: 1 }))).toContain("sonido_fav_p_0");
});
