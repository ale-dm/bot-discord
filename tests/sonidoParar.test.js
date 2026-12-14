const sonidos = require("../src/systems/sonidos");
const paradas = require("../src/systems/sonidos/parar");
const cola = require("../src/systems/sonidos/cola");
const sonidosCmd = require("../src/commands/voz/sonidos");

const G = "guild-parar";

describe("parar los sonidos (#639)", () => {
    afterEach(() => jest.restoreAllMocks());

    test("sin nada sonando no hay nada que parar", () => {
        expect(paradas.parar(G)).toBe(false);
    });

    test("corta el que suena y vacía la cola, avisando a quien esperaba", () => {
        const turno = paradas.nuevoTurno(G);
        turno.cortar = jest.fn();
        const resolve = jest.fn();
        cola.encolar(G, { sonido: { nombre: "Gong" }, resolve });

        expect(paradas.parar(G)).toBe(true);
        expect(turno.cortar).toHaveBeenCalled();
        expect(turno.parado).toBe(true);
        expect(resolve).toHaveBeenCalledWith({ ok: false, motivo: "Han parado los sonidos antes de que le tocara «Gong»." });
        expect(cola.longitud(G)).toBe(0);
        paradas.terminar(G);
    });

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
