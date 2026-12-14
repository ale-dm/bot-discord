const db = require("../src/core/db");
const entrada = require("../src/systems/sonidos/entrada");
const sonidos = require("../src/systems/sonidos");
const { pantallaEntrada } = require("../src/paneles/sonidosExtras");

const G = "guild-entrada";
const CANAL = { id: "canal-1" };
const miembro = { id: "u1", user: { bot: false }, roles: { cache: new Map() } };
const estado = (channelId, extra = {}) => ({ channelId, channel: CANAL, member: miembro, guild: { id: G }, ...extra });
const deps = (extra = {}) => ({
    presencia: () => ({ canalId: CANAL.id }),
    esperar: async () => {},
    reproducir: jest.fn(async () => ({ ok: true })),
    ...extra,
});

let sonidoId;
beforeEach(() => {
    entrada._reiniciar();
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_entrada WHERE guildId = ?").run(G);
    sonidoId = db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, 'Hola', '1.mp3', 'a', 0)")
        .run(G).lastInsertRowid;
    entrada.elegir(G, "u1", sonidoId);
});

test("suena al entrar al canal del bot, sin contar para el ranking", async () => {
    const d = deps();
    expect(await entrada.alEntrar(estado(null), estado(CANAL.id), d)).toBe(true);
    expect(d.reproducir).toHaveBeenCalledWith(G, CANAL, expect.objectContaining({ nombre: "Hola" }), {
        presencia: { canalId: CANAL.id },
        sinContar: true,
    });
});

test.each([
    ["solo se silencia (mismo canal)", estado(CANAL.id), estado(CANAL.id), {}],
    ["sale del canal", estado(CANAL.id), estado(null), {}],
    ["entra a otro canal", estado(null), estado("canal-2"), {}],
    ["el bot no está en ningún canal", estado(null), estado(CANAL.id), { presencia: () => null }],
    ["es un bot", estado(null), estado(CANAL.id, { member: { ...miembro, user: { bot: true } } }), {}],
])("no suena si %s", async (_caso, antes, despues, extra) => {
    const d = deps(extra);
    expect(await entrada.alEntrar(antes, despues, d)).toBe(false);
    expect(d.reproducir).not.toHaveBeenCalled();
});

test("salir y volver a entrar no lo repite hasta que pasa el cooldown", async () => {
    const d = deps();
    await entrada.alEntrar(estado(null), estado(CANAL.id), { ...d, ahora: 1000 });
    await entrada.alEntrar(estado(null), estado(CANAL.id), { ...d, ahora: 2000 });
    await entrada.alEntrar(estado(null), estado(CANAL.id), { ...d, ahora: 1000 + entrada.COOLDOWN_MS });
    expect(d.reproducir).toHaveBeenCalledTimes(2);
});

test("un sonido con roles que no tiene no suena ni se le ofrece", async () => {
    db.prepare("INSERT INTO sonido_roles (sonidoId, roleId) VALUES (?, 'r1')").run(sonidoId);
    const d = deps();
    expect(await entrada.alEntrar(estado(null), estado(CANAL.id), d)).toBe(false);
    expect(pantallaEntrada(G, miembro).components).toEqual([]);
});

test("quitarlo, o borrar el sonido, deja a la persona sin entrada", () => {
    entrada.quitar(G, "u1");
    expect(entrada.actual(G, "u1")).toBeNull();
    entrada.elegir(G, "u1", sonidoId);
    sonidos.borrar(G, sonidoId);
    expect(db.prepare("SELECT COUNT(*) AS n FROM sonido_entrada WHERE guildId = ?").get(G).n).toBe(0);
});
