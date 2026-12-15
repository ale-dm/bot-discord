// 🔊 Volumen general de /sonidos (#831): solo lo cambian los admins o quien esté en el canal de voz del bot, como ⏹️ Parar.
const sonidos = require("../src/systems/sonidos");
const { AVISO_VOLUMEN } = require("../src/systems/sonidos/control");
const sonidosCmd = require("../src/commands/voz/sonidos");

const G = "g-volumen-canal";
const EFIMERO = 64;
const MENU = ["sonido_menu_vol_subir", "sonido_menu_vol_bajar"];
const ANTIGUOS = ["sonido_vol_subir", "sonido_vol_bajar"];

function interaccion(customId, { admin = false, canalMiembro = null, canalBot = null } = {}) {
    const permisos = { has: (p) => admin && p === "Administrator" };
    return {
        customId,
        guildId: G,
        user: { id: "u1", username: "ana" },
        member: { voice: { channel: canalMiembro ? { id: canalMiembro } : null }, permissions: permisos, roles: { cache: new Set() } },
        memberPermissions: permisos,
        guild: { members: { me: { voice: { channelId: canalBot } } } },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
    };
}

const volumen = () => sonidos.volumenGeneral(G);
const contenido = (i) => i.update.mock.calls[0]?.[0]?.content ?? i.reply.mock.calls[0]?.[0]?.content ?? "";

beforeEach(() => {
    const v = volumen();
    if (v !== 1) sonidos.cambiarVolumenGeneral(G, 1 - v);
});

describe("cambiar el volumen general (#831)", () => {
    test("un admin fuera del canal puede cambiarlo en el panel antiguo", async () => {
        const i = interaccion("sonido_vol_subir", { admin: true, canalBot: "voz" });
        await sonidosCmd.handleButton({}, i);
        expect(volumen()).toBeCloseTo(1.1);
        expect(i.reply.mock.calls[0][0]).toMatchObject({ content: expect.stringMatching(/110 %/), flags: EFIMERO });
    });

    test("un admin fuera del canal puede cambiarlo en el menú nuevo", async () => {
        const i = interaccion("sonido_menu_vol_bajar", { admin: true, canalBot: "voz" });
        await sonidosCmd.handleButton({}, i);
        expect(volumen()).toBeCloseTo(0.9);
        expect(i.update).toHaveBeenCalled();
        expect(contenido(i)).toMatch(/Volumen: \*\*90 %\*\*/);
        expect(i.reply).not.toHaveBeenCalled();
    });

    test.each(ANTIGUOS)("%s: quien está en el canal del bot puede cambiarlo", async (id) => {
        const i = interaccion(id, { canalMiembro: "voz", canalBot: "voz" });
        await sonidosCmd.handleButton({}, i);
        expect(volumen()).toBeCloseTo(id.endsWith("subir") ? 1.1 : 0.9);
        expect(i.reply.mock.calls[0][0].flags).toBe(EFIMERO);
        expect(contenido(i)).toMatch(/Volumen general: \*\*(110|90) %\*\*/);
    });

    test.each(MENU)("%s: quien está en el canal del bot puede cambiarlo y el menú se redibuja", async (id) => {
        const i = interaccion(id, { canalMiembro: "voz", canalBot: "voz" });
        await sonidosCmd.handleButton({}, i);
        expect(volumen()).toBeCloseTo(id.endsWith("subir") ? 1.1 : 0.9);
        expect(i.update).toHaveBeenCalled();
        expect(contenido(i)).toMatch(id.endsWith("subir") ? /Volumen: \*\*110 %\*\*/ : /Volumen: \*\*90 %\*\*/);
        expect(i.reply).not.toHaveBeenCalled();
    });

    test.each(ANTIGUOS)("%s: fuera del canal del bot no cambia y avisa en privado", async (id) => {
        const i = interaccion(id, { canalMiembro: "otro", canalBot: "voz" });
        await sonidosCmd.handleButton({}, i);
        expect(volumen()).toBe(1);
        expect(i.reply.mock.calls[0][0]).toMatchObject({ content: AVISO_VOLUMEN, flags: EFIMERO });
        expect(i.update).not.toHaveBeenCalled();
    });

    test.each(MENU)("%s: fuera del canal del bot no cambia y redibuja el menú con el aviso", async (id) => {
        const i = interaccion(id, { canalMiembro: "otro", canalBot: "voz" });
        await sonidosCmd.handleButton({}, i);
        expect(volumen()).toBe(1);
        expect(i.update).toHaveBeenCalled();
        expect(contenido(i)).toContain(AVISO_VOLUMEN);
        expect(contenido(i)).toMatch(/Volumen: \*\*100 %\*\*/);
        expect(i.reply).not.toHaveBeenCalled();
    });
});
