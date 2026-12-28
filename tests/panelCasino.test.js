// Pestaña Casino de /casino (antes en /perfil): sus pantallas V2 y que al jugar desde él se edite el mensaje del panel.
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const juegos = require("../src/commands/juegos/juegos");
const { FLAG_V2 } = require("../src/paneles/v2");
const { titulo, texto, filas, selects, ids } = require("./helpers/v2");

const G = "guild-casino-panel";
guildSettings.setSetting(G, "casino.global_cooldown_sec", 0);
db.prepare("INSERT INTO banco (userId, saldo, enMano) VALUES ('jugador', 0, 600)").run();

function boton(customId) {
    return {
        customId,
        guildId: G,
        guild: { id: G },
        user: { id: "jugador", username: "jugador", tag: "jugador" },
        message: { interaction: { user: { id: "jugador" } } },
        update: jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
    };
}
const primero = (i) => i.update.mock.calls[0][0];

test.each([
    ["casino_stats", "📊 Estadísticas de jugador"],
    ["casino_historial", "📜 Historial reciente"],
    ["casino_ranking", "🏆 Ranking del casino"],
    ["casino_blackjack", "🃏 Elige tu apuesta"],
    ["casino_ruleta", "🎡 Ruleta — Elige tipo de apuesta"],
    ["casino_pick_ruleta_docenas", "🎡 Ruleta — Docenas"],
    ["casino_pick_ruleta_color_rojo", "🎡 Elige tu apuesta"],
])("%s abre su pantalla en V2", async (id, tituloEsperado) => {
    const i = boton(id);
    await juegos.handleButton(null, i);
    const payload = primero(i);
    expect(payload.flags).toBe(FLAG_V2);
    expect(payload.content).toBeNull();
    expect(payload.embeds).toEqual([]);
    expect(payload.attachments).toEqual([]);
    expect(titulo(payload)).toBe(tituloEsperado);
});

test("casino_home abre la portada limpia en V2 con un Jugar por juego y el acceso 📊", async () => {
    const i = boton("casino_home");
    await juegos.handleButton(null, i);
    const payload = primero(i);
    expect(payload.flags).toBe(FLAG_V2);
    expect(payload.content).toBeNull();
    expect(payload.embeds).toEqual([]);
    expect(payload.attachments).toEqual([]);
    expect(texto(payload)).toContain("en efectivo");
    expect(texto(payload)).toMatch(/Tragaperras/);
    expect(texto(payload)).not.toMatch(/Últimas jugadas|Tus estadísticas/);
    expect(ids(payload)).toEqual(expect.arrayContaining(["casino_stats"]));
});

test("los importes que no se pueden pagar salen desactivados", async () => {
    const i = boton("casino_blackjack");
    await juegos.handleButton(null, i);
    const botones = filas(primero(i))[0].components;
    expect(botones.map((b) => b.custom_id)).toEqual([50, 100, 500, 1000, 5000].map((m) => `casino_play_blackjack_${m}`));
    expect(botones.map((b) => b.disabled)).toEqual([false, false, false, true, true]); // saldo: 600
});

test("jugar al blackjack desde el panel edita el mensaje en V2", async () => {
    const i = boton("casino_play_blackjack_100");
    await juegos.handleButton(null, i);
    expect(i.update).toHaveBeenCalledTimes(1);
    expect(primero(i).flags).toBe(FLAG_V2);
    expect(titulo(primero(i))).toMatch(/Blackjack/);
});

test("el número exacto de la ruleta se elige en dos pasos: rango y luego número", async () => {
    // Paso 1: el rango, en botones (0, 1–12, 13–24, 25–36).
    const rangos = boton("casino_pick_ruleta_numero");
    await juegos.handleButton(null, rangos);
    expect(rangos.showModal).not.toHaveBeenCalled();
    const botonesRango = filas(primero(rangos))[0].components;
    expect(botonesRango.map((b) => b.custom_id)).toEqual([0, 1, 2, 3].map((g) => `casino_pick_ruleta_rango_${g}`));

    // Paso 2: de 1–12, un desplegable con esos doce números; el 0 va directo al importe.
    const docena = boton("casino_pick_ruleta_rango_1");
    await juegos.handleButton(null, docena);
    const desplegable = selects(primero(docena))[0];
    expect(desplegable.custom_id).toBe("casino_ruleta_numero_sel");
    expect(desplegable.options.map((o) => o.value)).toEqual(Array.from({ length: 12 }, (_, n) => String(n + 1)));

    const cero = boton("casino_pick_ruleta_rango_0");
    await juegos.handleButton(null, cero);
    expect(texto(primero(cero))).toMatch(/Número: \*\*0\*\*/);
});

test("el número del desplegable lleva al importe de ese número", async () => {
    const i = { ...boton("casino_ruleta_numero_sel"), values: ["17"] };
    await juegos.handleSelect(null, i);
    expect(texto(primero(i))).toMatch(/Número: \*\*17\*\*/);
});
