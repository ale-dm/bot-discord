// 📋 Lista del panel nuevo (#858): filtros por categoría, órdenes y páginas.
const db = require("../src/core/db");
const ajustes = require("../src/systems/sonidos/ajustes");
const lista = require("../src/panelSonidos/lista");

const G = "g-panel-lista";

function nuevo(nombre, { categoria = null, reproducciones = 0, creadoEn = 0 } = {}) {
    const id = db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, reproducciones, creado_por, creado_en) VALUES (?, ?, 'x.mp3', ?, 'a', ?)")
        .run(G, nombre, reproducciones, creadoEn).lastInsertRowid;
    if (categoria) ajustes.fijarCategoria(G, id, categoria);
    return id;
}

beforeEach(() => {
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_orden WHERE guildId = ?").run(G);
});

describe("lista del panel nuevo (#858)", () => {
    test("filtra por categoría, todo y sin categoría", () => {
        const a = nuevo("Alfa", { categoria: "memes" });
        const b = nuevo("Beta", { categoria: "ambiente" });
        const c = nuevo("Gamma");
        expect(lista.preparar(G, {}).items.map((s) => s.nombre)).toEqual(["Alfa", "Beta", "Gamma"]);
        expect(lista.preparar(G, { categoria: "memes" }).items.map((s) => s.id)).toEqual([a]);
        expect(lista.preparar(G, { categoria: ajustes.SIN_CATEGORIA }).items.map((s) => s.id)).toEqual([c]);
        expect(lista.preparar(G, { categoria: "ambiente" }).items.map((s) => s.id)).toEqual([b]);
    });

    test("ordena por nombre, por uso y por fecha", () => {
        const zeta = nuevo("Zeta", { reproducciones: 9, creadoEn: 10 });
        const alfa = nuevo("Alfa", { reproducciones: 1, creadoEn: 20 });
        const media = nuevo("Media", { reproducciones: 5, creadoEn: 30 });
        expect(lista.preparar(G, { orden: "nombre" }).items.map((s) => s.id)).toEqual([alfa, media, zeta]);
        expect(lista.preparar(G, { orden: "fecha" }).items.map((s) => s.id)).toEqual([media, alfa, zeta]);
        expect(lista.preparar(G, { orden: "usados" }).items.map((s) => s.id)).toEqual([zeta, media, alfa]);
    });

    test("pagina de 20 en 20 y ajusta una página fuera de rango a la última", () => {
        for (let i = 0; i < 21; i++) nuevo(`Sonido ${String(i).padStart(2, "0")}`);
        const primera = lista.preparar(G, { pagina: 0 });
        expect(primera.items).toHaveLength(20);
        expect(primera.paginas).toBe(2);
        expect(primera.vista.pagina).toBe(0);
        const ultima = lista.preparar(G, { pagina: 99 });
        expect(ultima.items).toHaveLength(1);
        expect(ultima.vista.pagina).toBe(1);
        expect(lista.preparar(G, { pagina: -4 }).vista.pagina).toBe(0);
    });

    test("una categoría o un orden que no existen se normalizan a todos y por nombre", () => {
        nuevo("Alfa", { categoria: "memes" });
        expect(lista.categoriaValida(G, "memes")).toBe(true);
        expect(lista.categoriaValida(G, ajustes.SIN_CATEGORIA)).toBe(true);
        expect(lista.categoriaValida(G, "ya-no-existe")).toBe(false);
        const r = lista.preparar(G, { categoria: "ya-no-existe", orden: "inventado" });
        expect(r.vista).toEqual({ pagina: 0, categoria: "", orden: "nombre" });
        expect(r.ordenTexto).toBe("por nombre");
        expect(r.items).toHaveLength(1);
    });
});
