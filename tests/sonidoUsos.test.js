// 📊 Quién usa cada sonido (#647).
const db = require("../src/core/db");
const usos = require("../src/systems/sonidos/usos");
const ajustes = require("../src/systems/sonidos/ajustes");
const sonidos = require("../src/systems/sonidos");
const reproduccion = require("../src/systems/sonidos/reproduccion");

const G = "guild-usos";
const nuevo = (nombre) =>
    db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)").run(G, nombre)
        .lastInsertRowid;

beforeEach(() => {
    db.prepare("DELETE FROM sonido_usos").run();
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
});
afterEach(() => jest.restoreAllMocks());

test("solo cuenta lo que alguien pide a propósito, y el total del sonido sigue igual", async () => {
    jest.spyOn(reproduccion, "sumar").mockResolvedValue({ ok: true });
    const id = nuevo("Gong");
    const pedir = (deps) => sonidos.reproducir(G, null, sonidos.obtener(G, id), { presencia: { conexion: {} }, ...deps });
    await pedir({ userId: "ana" });
    await pedir({});
    await pedir({ userId: "ana", sinContar: true });
    expect(usos.topDe(G, "ana")).toEqual([{ nombre: "Gong", veces: 1 }]);
    expect(sonidos.obtener(G, id).reproducciones).toBe(2);
});

test("el ranking dice quién pone más cada sonido, quién más lanza y el top de quien pregunta", () => {
    const [gong, risa] = [nuevo("Gong"), nuevo("Risa")];
    for (const [sonido, quien, veces] of [
        [gong, "ana", 3],
        [gong, "bea", 1],
        [risa, "bea", 5],
    ]) {
        for (let i = 0; i < veces; i++) {
            usos.apuntar(sonido, quien);
            ajustes.contar(sonido);
        }
    }
    const texto = ajustes.textoRankingCompleto(G, "ana");
    expect(texto).toContain("Risa — 5 veces · sobre todo <@bea>");
    expect(texto).toContain("Gong — 4 veces · sobre todo <@ana>");
    expect(texto).toContain("Quién más lanza:** <@bea> 6 · <@ana> 3");
    expect(texto).toContain("Top de <@ana>:** Gong (3)");
});

test("borrar un sonido borra sus usos", () => {
    const id = nuevo("Fuera");
    usos.apuntar(id, "ana");
    sonidos.borrar(G, id);
    expect(db.prepare("SELECT COUNT(*) AS n FROM sonido_usos WHERE sonidoId = ?").get(id).n).toBe(0);
});
