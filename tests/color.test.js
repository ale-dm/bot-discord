// 🎨 /color (#800), sin Discord.
const db = require("../src/core/db");
const comando = require("../src/commands/general/color");
const { ponerColor, quitarColor } = require("../src/discord/envios/colores");

const G = "guild-color";

function rol(id, name, miembros = []) {
    return {
        id,
        name,
        members: { filter: (f) => new Map(miembros.filter((m) => f({ id: m })).map((m) => [m, m])) },
        delete: jest.fn(async () => {}),
        setPosition: jest.fn(async () => {}),
    };
}

function persona(roles = []) {
    const cache = new Map(roles.map((r) => [r.id, r]));
    const creados = [];
    const guild = {
        id: G,
        members: { me: { roles: { highest: { position: 30 } } } },
        roles: {
            cache: { find: (f) => [...cache.values()].find(f) },
            create: jest.fn(async (datos) => {
                const nuevo = rol(`n${creados.length}`, datos.name);
                creados.push({ datos, nuevo });
                return nuevo;
            }),
        },
    };
    const member = { id: "ana", guild, roles: { cache, add: jest.fn(async () => {}), remove: jest.fn(async () => {}) } };
    return { member, guild, creados };
}

test("crea el rol sin permisos, bajo el del bot, y quita el color anterior borrándolo si no lo usa nadie", async () => {
    const viejo = rol("v", "🎨 Azul", ["ana"]);
    const { member, creados } = persona([viejo]);
    await ponerColor(member, "Rojo");
    expect(creados[0].datos).toMatchObject({ name: "🎨 Rojo", permissions: [] });
    expect(creados[0].nuevo.setPosition).toHaveBeenCalledWith(29);
    expect(member.roles.remove).toHaveBeenCalledWith(viejo, "Color propio");
    expect(viejo.delete).toHaveBeenCalled();
});

test("un color que usa otra persona no se borra, y sin colores no se quita nada", async () => {
    const compartido = rol("c", "🎨 Verde", ["ana", "bea"]);
    const { member } = persona([compartido]);
    expect(await quitarColor(member)).toBe(true);
    expect(compartido.delete).not.toHaveBeenCalled();
    expect(await quitarColor(persona([rol("x", "Otro")]).member)).toBe(false);
});

test("sin el nivel 50 no se puede poner, y dice cuál hace falta", async () => {
    db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, nivel) VALUES (?, 'ana', 49)").run(G);
    const { member, guild } = persona();
    const i = { guild, member, options: { getString: () => "Rojo" }, reply: jest.fn(async () => {}), deferReply: jest.fn() };
    await comando.run({}, i);
    expect(i.reply.mock.calls[0][0].content).toMatch(/nivel 50/);
    expect(i.deferReply).not.toHaveBeenCalled();
});
