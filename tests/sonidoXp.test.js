// ✨ XP por usar sonidos.
const xp = require("../src/systems/sonidos/xp");
const xpSystem = require("../src/systems/xpSystem");
const pase = require("../src/systems/pase/pase");
const guildSettings = require("../src/systems/guildSettings");

const G = "guild-xp-sonidos";
const persona = (id, bot = false) => ({ id, user: { bot } });
function escena({ gente = ["ana", "bea"], canalBot = "c1", canal = "c1" } = {}) {
    const miembros = new Map([...gente.map((id) => [id, persona(id)]), ["bot", persona("bot", true)]]);
    miembros.filter = (f) => new Map([...miembros].filter(([, m]) => f(m)));
    const guild = {
        id: G,
        members: { me: { voice: { channelId: canalBot } }, fetch: jest.fn(async (id) => persona(id)) },
    };
    const member = { id: "ana", user: { bot: false }, voice: { channel: { id: canal, members: miembros } }, roles: { cache: new Map() } };
    return { guild, member };
}

let addXp;
let registrar;
beforeEach(() => {
    xp._reiniciar();
    addXp = jest.spyOn(xpSystem, "addXp").mockResolvedValue({ gain: 1 });
    registrar = jest.spyOn(pase, "registrarSeguro").mockImplementation(() => {});
    guildSettings.setManySettings(G, { "sonidos.xp": 15, "sonidos.xp_espera_seg": 5, "sonidos.xp_autor": 5 });
});
afterEach(() => jest.restoreAllMocks());

test("con alguien escuchando da XP a quien lo lanza y a quien lo subió, y cuenta en el pase", async () => {
    const { guild, member } = escena();
    const premios = await xp.premiar(guild, member, { autorId: "carlos" });
    expect(premios.map((p) => p.member.id)).toEqual(["ana", "carlos"]);
    expect(addXp.mock.calls.map((c) => c[2])).toEqual([15, 5]);
    expect(registrar).toHaveBeenCalledWith(G, "ana", "sonido");
});

test("a solas, en otro canal que el bot o fuera de voz no hay XP", async () => {
    for (const opciones of [{ gente: ["ana"] }, { canalBot: "otro" }]) {
        const { guild, member } = escena(opciones);
        expect(await xp.premiar(guild, member)).toEqual([]);
    }
    const { guild, member } = escena();
    expect(await xp.premiar(guild, { ...member, voice: {} })).toEqual([]);
    expect(addXp).not.toHaveBeenCalled();
});

test("como mucho uno cada 5 segundos, y con el propio sonido no hay XP de autor", async () => {
    const { guild, member } = escena();
    await xp.premiar(guild, member, { autorId: "ana" }, { ahora: 1000 });
    await xp.premiar(guild, member, {}, { ahora: 4000 });
    await xp.premiar(guild, member, {}, { ahora: 6000 });
    expect(addXp).toHaveBeenCalledTimes(2);
});
