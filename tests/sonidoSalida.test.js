const db = require("../src/core/db");
const salida = require("../src/systems/sonidos/salida");
const sonidos = require("../src/systems/sonidos");

const G = "guild-salida";
const CANAL = { id: "canal-1", guild: { id: G } };
const miembro = { id: "u1", user: { bot: false }, roles: { cache: new Map() } };
const estado = (channelId, extra = {}) => ({ channelId, channel: channelId ? CANAL : null, member: miembro, guild: { id: G }, ...extra });
const deps = (extra = {}) => ({
    presencia: () => ({ canalId: CANAL.id }),
    reproducir: jest.fn(async () => ({ ok: true })),
    ...extra,
});

let sonidoId;
beforeEach(() => {
    salida._reiniciar();
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_salida WHERE guildId = ?").run(G);
    sonidoId = db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, 'Adiós', '1.mp3', 'a', 0)")
        .run(G).lastInsertRowid;
    salida.elegir(G, "u1", sonidoId);
});

test("suena al salir del canal del bot, sin contar para el ranking", async () => {
    const d = deps();
    expect(await salida.alSalir(estado(CANAL.id), estado(null), d)).toBe(true);
    expect(d.reproducir).toHaveBeenCalledWith(G, CANAL, expect.objectContaining({ nombre: "Adiós" }), {
        presencia: { canalId: CANAL.id },
        sinContar: true,
    });
});

test("suena al cambiarse a otro canal si el bot estaba en el que deja", async () => {
    const d = deps();
    expect(await salida.alSalir(estado(CANAL.id), estado("canal-2"), d)).toBe(true);
    expect(d.reproducir).toHaveBeenCalledTimes(1);
});

test.each([
    ["solo se silencia o ensordece (mismo canal)", estado(CANAL.id), estado(CANAL.id), {}],
    ["entra al canal del bot", estado(null), estado(CANAL.id), {}],
    ["sale de un canal en el que no está el bot", estado("canal-2"), estado(null), {}],
    ["el bot no está en ningún canal", estado(CANAL.id), estado(null), { presencia: () => null }],
    ["es un bot", estado(CANAL.id), estado(null, { member: { ...miembro, user: { bot: true } } }), {}],
])("no suena si %s", async (_caso, antes, despues, extra) => {
    const d = deps(extra);
    expect(await salida.alSalir(antes, despues, d)).toBe(false);
    expect(d.reproducir).not.toHaveBeenCalled();
});

test("salir dos veces seguidas no lo repite hasta que pasa el cooldown", async () => {
    const d = deps();
    await salida.alSalir(estado(CANAL.id), estado(null), { ...d, ahora: 1000 });
    await salida.alSalir(estado(CANAL.id), estado(null), { ...d, ahora: 2000 });
    await salida.alSalir(estado(CANAL.id), estado(null), { ...d, ahora: 1000 + salida.COOLDOWN_MS });
    expect(d.reproducir).toHaveBeenCalledTimes(2);
});

test("un sonido con roles que no tiene no suena", async () => {
    db.prepare("INSERT INTO sonido_roles (sonidoId, roleId) VALUES (?, 'r1')").run(sonidoId);
    const d = deps();
    expect(await salida.alSalir(estado(CANAL.id), estado(null), d)).toBe(false);
    expect(d.reproducir).not.toHaveBeenCalled();
});

test("quitarlo, o borrar el sonido, deja a la persona sin salida", () => {
    salida.quitar(G, "u1");
    expect(salida.actual(G, "u1")).toBeNull();
    salida.elegir(G, "u1", sonidoId);
    sonidos.borrar(G, sonidoId);
    expect(db.prepare("SELECT COUNT(*) AS n FROM sonido_salida WHERE guildId = ?").get(G).n).toBe(0);
});
