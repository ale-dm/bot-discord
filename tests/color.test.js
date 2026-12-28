// 🎨 El color de nombre desde /perfil (#800), sin Discord.
const db = require("../src/core/db");
const perfilCmd = require("../src/commands/progresion/perfil");
const { ponerColor, quitarColor } = require("../src/discord/envios/colores");
const { texto: textoV2, selects: selectsV2 } = require("./helpers/v2");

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

const conNivel = (nivel) => db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, nivel) VALUES (?, 'ana', ?)").run(G, nivel);
const interaccion = (customId, extra = {}) => {
    const { member, guild } = persona();
    return { customId, guild, guildId: G, member, user: { id: "ana" }, reply: jest.fn(async () => {}), ...extra };
};
const opciones = (i) => selectsV2(i.reply.mock.calls[0][0])[0].options.map((o) => o.value);

test("el botón abre el menú en privado; sin el nivel 50 solo deja quitar", async () => {
    conNivel(49);
    const sin = interaccion("perfil_color_ana_ana");
    await perfilCmd.handleButton({}, sin);
    expect(textoV2(sin.reply.mock.calls[0][0])).toMatch(/nivel 50/);
    expect(opciones(sin)).toEqual(["quitar"]);

    conNivel(50);
    const con = interaccion("perfil_color_ana_ana");
    await perfilCmd.handleButton({}, con);
    expect(opciones(con)).toHaveLength(13);
});

test("elegir un color sin el nivel no lo pone", async () => {
    conNivel(10);
    const i = interaccion("perfil_colorsel_ana_ana", { values: ["Rojo"], deferUpdate: jest.fn() });
    await perfilCmd.handleSelect({}, i);
    expect(i.deferUpdate).not.toHaveBeenCalled();
    expect(i.member.roles.add).not.toHaveBeenCalled();
});
