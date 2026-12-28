// #1050: una carrera con muchos ganadores recorta la lista con «…y N más» en el panel y en el anuncio para no pasar
// de los límites de Discord (4.000 en los textos de V2 y 2.000 en el content del anuncio).
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const carreras = require("../src/systems/carreras");
const envios = require("../src/discord/envios/carreras");
const carreraDibujo = require("../src/paneles/carreraDibujo");
const { mensajeCarrera } = require("../src/paneles/carrera");
const { contarLimites } = require("./helpers/limitesV2");
const { texto } = require("./helpers/v2");

const G = "g-carreras-ganadores";
const AHORA = Date.UTC(2026, 11, 28, 12, 5);
const SALIDA = Date.UTC(2026, 11, 28, 12, 15);
const fijo = (v) => () => v;
const GANADORES = 130;
const ids = () => Array.from({ length: GANADORES }, (_, k) => `90000000000000${String(k).padStart(4, "0")}`);

function carreraConGanadores() {
    const c = carreras.asegurarAbierta(G, "c-car", { azar: fijo(0.99), ahora: AHORA }).carrera;
    carreras.guardarMensaje(c.id, "m-car");
    for (const id of ids()) {
        dinero.asegurarCuenta(id);
        db.prepare("UPDATE banco SET enMano = 1000, negro = 0 WHERE userId = ?").run(id);
        expect(carreras.apostar(c.id, id, 0, 100, AHORA).ok).toBe(true);
    }
    return c;
}

beforeEach(() => {
    db.prepare("DELETE FROM carrera_apuestas").run();
    db.prepare("DELETE FROM carreras").run();
    db.prepare("DELETE FROM banco WHERE userId LIKE '90000000000000%'").run();
    db.prepare("DELETE FROM historial WHERE userId LIKE '90000000000000%'").run();
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    guildSettings.invalidarAjustes(G);
});

afterEach(() => jest.restoreAllMocks());

test("el panel de la carrera recorta la lista de ganadores con «…y N más» y cabe en 4.000 caracteres", () => {
    const c = carreraConGanadores();
    const r = carreras.resolver(c.id, { azar: fijo(0), ahora: SALIDA });
    expect(r.ganadores).toHaveLength(GANADORES);
    const payload = mensajeCarrera(r.carrera, null, r.ganadores);
    const cuerpo = texto(payload);
    expect(cuerpo).toMatch(/…y \d+ más/);
    expect(contarLimites(payload).caracteres).toBeLessThanOrEqual(4000);
    expect(cuerpo).toContain(ids()[0]);
    expect(cuerpo).not.toContain(ids().at(-1));
});

test("el anuncio de la carrera recorta la lista de ganadores con «…y N más» y cabe en 2.000 caracteres", async () => {
    jest.spyOn(carreraDibujo, "renderizarEscena").mockResolvedValue(null);
    const c = carreraConGanadores();
    const canal = {
        send: jest.fn(async () => ({ id: "m-envio" })),
        messages: { edit: jest.fn(async () => ({})) },
    };
    const client = { channels: { fetch: jest.fn(async () => canal) } };
    await envios.correr(client, c.id, { ahora: SALIDA, azar: fijo(0), animar: false });
    const anuncio = canal.send.mock.calls.map(([p]) => p.content || "").find((t) => /Carrera #\d+\*\*: gana/.test(t));
    expect(anuncio).toBeDefined();
    expect(anuncio.length).toBeLessThanOrEqual(2000);
    expect(anuncio).toMatch(/…y \d+ más/);
    expect(anuncio).toContain(ids()[0]);
    expect(anuncio).not.toContain(ids().at(-1));
});
