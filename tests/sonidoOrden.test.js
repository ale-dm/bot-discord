const db = require("../src/core/db");
const orden = require("../src/systems/sonidos/orden");
const sonidos = require("../src/systems/sonidos");
const { pantallaPanel } = require("../src/panelSonidos/panel");

const G = "guild-orden";
const LUNES = Date.parse("2026-12-14T10:00:00Z");
const DOMINGO = Date.parse("2026-12-20T20:00:00Z");
const SIGUIENTE = Date.parse("2026-12-21T10:00:00Z");

const nuevo = (nombre, usos = 0) =>
    db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, reproducciones, creado_por, creado_en) VALUES (?, ?, 'x.mp3', ?, 'a', 0)")
        .run(G, nombre, usos).lastInsertRowid;
const nombres = (ahora) => orden.ordenar(G, sonidos.listar(G), ahora).map((s) => s.nombre);
const usar = (id, usos) => db.prepare("UPDATE sonidos SET reproducciones = ? WHERE id = ?").run(usos, id);

describe("orden del panel por uso (#640)", () => {
    beforeEach(() => {
        db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
        db.prepare("DELETE FROM sonido_orden WHERE guildId = ?").run(G);
    });

    test("los más usados van primero y el orden no cambia en toda la semana", () => {
        const avast = nuevo("Avast", 2);
        nuevo("Tubo", 43);
        expect(nombres(LUNES)).toEqual(["Tubo", "Avast"]);
        usar(avast, 100);
        expect(nombres(DOMINGO)).toEqual(["Tubo", "Avast"]);
        expect(nombres(SIGUIENTE)).toEqual(["Avast", "Tubo"]);
    });

    test("lo subido después va al final hasta el siguiente cálculo, aunque su nombre vaya antes", () => {
        nuevo("Zumbido", 1);
        nombres(LUNES);
        nuevo("Zeta");
        nuevo("Alarma");
        expect(nombres(DOMINGO)).toEqual(["Zumbido", "Zeta", "Alarma"]);
        expect(nombres(SIGUIENTE)).toEqual(["Zumbido", "Alarma", "Zeta"]);
    });

    test("el panel puede usar ese orden, y por defecto va por nombre", () => {
        nuevo("Gol A", 1);
        nuevo("Gol B", 9);
        const etiquetas = (p) => {
            const j = JSON.parse(JSON.stringify(p, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
            const ids = [];
            const recorrer = (c) => {
                if (c.custom_id?.startsWith("snd_play_")) ids.push(c.label);
                for (const h of c.components ?? []) recorrer(h);
            };
            recorrer(j);
            return ids;
        };
        expect(etiquetas(pantallaPanel(G, { orden: "usados" }))).toEqual(["🔊 Gol B", "🔊 Gol A"]);
        expect(etiquetas(pantallaPanel(G, {}))).toEqual(["🔊 Gol A", "🔊 Gol B"]);
    });
});
