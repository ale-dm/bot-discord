// 🎁 Ventajas por nivel (#789).
const db = require("../src/core/db");
const ventajas = require("../src/systems/ventajas");
const generar = require("../src/services/duende/chat/generar");
const decir = require("../src/systems/sonidos/decir");
const favoritos = require("../src/systems/sonidos/favoritos");

const G = "guild-ventajas";
const conNivel = (userId, nivel) =>
    db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, nivel) VALUES (?, ?, ?)").run(G, userId, nivel);

test("se toma el escalón más alto que se tiene, y nunca menos que lo de siempre", () => {
    conNivel("n0", 0);
    conNivel("n20", 20);
    expect(ventajas.valor(G, "n0", "duende_respuestas", 15)).toBe(15);
    expect(ventajas.valor(G, "n20", "duende_respuestas", 15)).toBe(40);
    expect(ventajas.valor(G, "n20", "duende_respuestas", 100)).toBe(100);
    expect(ventajas.tiene(G, "nadie", "sin_aprobacion")).toBe(false);
    expect(ventajas.tiene(G, "n20", "sin_aprobacion")).toBe(true);
});

test("el resumen dice lo que se tiene y lo del siguiente nivel", () => {
    conNivel("n10", 10);
    const r = ventajas.resumen(G, "n10");
    expect(r.activas).toEqual(["Respuestas del Duende al día: 25", "Propuestas de sonidos pendientes: 10"]);
    expect(r.siguiente).toEqual([{ nivel: 15, texto: "Favoritos de sonidos: 60" }]);
});

test("el Duende, «Decir» y los favoritos usan el nivel de cada persona", () => {
    conNivel("alto", 35);
    conNivel("bajo", 1);
    expect(generar.topeDeUsuario(G, "alto")).toBeGreaterThanOrEqual(60);
    expect(decir.maximoDe(G, "alto")).toBe(400);
    expect(decir.maximoDe(G, "bajo")).toBe(decir.MAX_FRASE);
    const nuevo = (i) =>
        db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x', 'a', 0)").run(G, `s${i}`)
            .lastInsertRowid;
    const ids = Array.from({ length: 70 }, (_, i) => nuevo(i));
    expect(favoritos.anadir(G, "bajo", ids)).toBe(favoritos.MAX_DEL_SERVIDOR);
    expect(favoritos.anadir(G, "alto", ids)).toBe(70);
});
