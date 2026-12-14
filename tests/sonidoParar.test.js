const sonidos = require("../src/systems/sonidos");
const sonidosCmd = require("../src/commands/voz/sonidos");

const G = "guild-parar";

describe("parar los sonidos (#639)", () => {
    afterEach(() => jest.restoreAllMocks());

    const boton = ({ suyo, delBot }) => ({
        customId: "sonido_parar",
        guildId: G,
        user: { id: "u1" },
        member: { voice: { channel: suyo ? { id: suyo } : null }, roles: { cache: new Set() }, permissions: { has: () => false } },
        memberPermissions: { has: () => false },
        guild: { members: { me: { voice: { channelId: delBot } } } },
        reply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
    });

    test("quien no está en el canal del bot no puede parar", async () => {
        const parar = jest.spyOn(sonidos, "parar");
        const i = boton({ suyo: "otro", delBot: "c1" });
        await sonidosCmd.handleButton({}, i);
        expect(i.reply.mock.calls[0][0].content).toMatch(/entra en el canal de voz/);
        expect(parar).not.toHaveBeenCalled();
    });

    test("desde el canal del bot para sin dejar mensaje", async () => {
        jest.spyOn(sonidos, "parar").mockReturnValue(true);
        const i = boton({ suyo: "c1", delBot: "c1" });
        await sonidosCmd.handleButton({}, i);
        expect(i.deferUpdate).toHaveBeenCalled();
        expect(i.reply).not.toHaveBeenCalled();
    });
});
