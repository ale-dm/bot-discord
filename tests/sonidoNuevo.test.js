const db = require("../src/core/db");
const ajustes = require("../src/systems/sonidos/ajustes");
const { pantallaSonidos } = require("../src/paneles/sonidos");

const G = "guild-nuevos";
const HORA = 60 * 60 * 1000;
const nuevo = (nombre, creado) =>
    db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', ?)")
        .run(G, nombre, creado).lastInsertRowid;

test("los sonidos de las últimas 36 horas llevan 🆕, y 🔒 manda sobre ella (#759)", () => {
    nuevo("Viejo", Date.now() - 37 * HORA);
    nuevo("Reciente", Date.now() - 35 * HORA);
    ajustes.fijarRoles(nuevo("Privado", Date.now()), ["r1"]);
    const etiquetas = pantallaSonidos(G, 0, { orden: "nombre" }).components[0].components.map((b) => b.data.label);
    expect(etiquetas).toEqual(["🔒 Privado", "🆕 Reciente", "🔊 Viejo"]);
});
