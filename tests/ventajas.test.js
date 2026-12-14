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
    expect(r.activas).toEqual([
        "Respuestas del Duende al día: 25",
        "Propuestas de sonidos pendientes: 10",
        "Espera en /trabajar: 20 % menos",
        "Pedidos extra de Plex/Seerr al día: +1",
    ]);
    expect(r.siguiente).toEqual([
        { nivel: 12, texto: "Duración de /conectar: 4 horas" },
        { nivel: 12, texto: "Interés del banco: +10 %" },
        { nivel: 12, texto: "Descuento en la tienda: 5 %" },
        { nivel: 12, texto: "Recuerdos guardados de ti: 25" },
    ]);
});

test("#797: /conectar llega a 4 horas desde el nivel 12 y la guardia desde el 20", () => {
    conNivel("n11", 11);
    conNivel("n12", 12);
    conNivel("n19", 19);
    conNivel("n20", 20);
    expect(ventajas.valor(G, "n11", "conectar", 120)).toBe(120);
    expect(ventajas.valor(G, "n12", "conectar", 120)).toBe(240);
    expect(ventajas.tiene(G, "n19", "guardia")).toBe(false);
    expect(ventajas.tiene(G, "n20", "guardia")).toBe(true);
    expect(ventajas.resumen(G, "n12").activas).toContain("Duración de /conectar: 4 horas");
    expect(ventajas.resumen(G, "n20").activas).toContain("Guardia del Duende");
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

test("los escalones se pueden cambiar por servidor y volver a los de por defecto", () => {
    const G2 = "guild-ventajas-override";
    db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, nivel) VALUES (?, ?, ?)").run(G2, "n15", 15);
    expect(
        ventajas.guardarEscalones(G2, "frase", [
            [10, 300],
            [25, 900],
        ]),
    ).toBe(true);
    expect(ventajas.nivelMinimo(G2, "frase")).toBe(10);
    expect(ventajas.valor(G2, "n15", "frase", decir.MAX_FRASE)).toBe(300);
    expect(ventajas.resumen(G2, "n15").activas).toContain("Caracteres en «Decir»: 300");
    expect(ventajas.parsearEscalones("10:300, 25:900")).toEqual([
        [10, 300],
        [25, 900],
    ]);
    expect(ventajas.parsearEscalones("25:900, 10:300")).toBeNull();
    expect(ventajas.parsearEscalones("10:0")).toBeNull();
    expect(ventajas.restablecerEscalones(G2, "frase")).toBe(true);
    expect(ventajas.nivelMinimo(G2, "frase")).toBe(25);
    expect(ventajas.valor(G2, "n15", "frase", decir.MAX_FRASE)).toBe(decir.MAX_FRASE);
});
