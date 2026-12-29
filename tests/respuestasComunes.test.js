// Respuestas comunes (src/discord/respuestas.js): el aviso rápido efímero sin menciones y la respuesta que edita el
// mensaje del panel si la interacción viene de uno, o contesta en privado.
const { MessageFlags } = require("discord.js");
const { avisoRapido, responderAlOrigen } = require("../src/discord/respuestas");

describe("avisoRapido", () => {
    test("es efímero y sin menciones, con el texto como contenido", () => {
        expect(avisoRapido("❌ No")).toEqual({
            content: "❌ No",
            flags: MessageFlags.Ephemeral,
            allowedMentions: { parse: [] },
        });
    });
});

describe("responderAlOrigen", () => {
    const interaction = (viene) => ({
        isFromMessage: typeof viene === "function" ? viene : () => viene,
        update: jest.fn(async () => "update"),
        reply: jest.fn(async () => "reply"),
    });

    test("viniendo de un mensaje edita con el payload", async () => {
        const i = interaction(true);
        const payload = { content: "hola" };
        expect(await responderAlOrigen(i, payload)).toBe("update");
        expect(i.update).toHaveBeenCalledWith(payload);
        expect(i.reply).not.toHaveBeenCalled();
    });

    test("sin venir de un mensaje contesta en privado con el mismo payload o uno propio", async () => {
        const i = interaction(false);
        await responderAlOrigen(i, { content: "panel" });
        expect(i.reply).toHaveBeenCalledWith({ content: "panel", flags: MessageFlags.Ephemeral });

        const j = interaction(false);
        await responderAlOrigen(j, () => ({ content: "panel" }), { privado: "✅ Hecho" });
        expect(j.update).not.toHaveBeenCalled();
        expect(j.reply).toHaveBeenCalledWith({ content: "✅ Hecho", flags: MessageFlags.Ephemeral });
    });

    test("solo construye el payload que se va a usar", async () => {
        const update = jest.fn(() => ({ content: "edita" }));
        const privado = jest.fn(() => "avisa");
        const i = interaction(true);
        await responderAlOrigen(i, update, { privado });
        expect(update).toHaveBeenCalled();
        expect(privado).not.toHaveBeenCalled();

        const j = interaction(false);
        await responderAlOrigen(j, update, { privado });
        expect(privado).toHaveBeenCalled();
        expect(j.reply).toHaveBeenCalledWith({ content: "avisa", flags: MessageFlags.Ephemeral });
    });

    test("si la interacción no tiene isFromMessage, sin estricto contesta en privado", async () => {
        const i = { update: jest.fn(), reply: jest.fn(async () => {}) };
        await responderAlOrigen(i, "hola");
        expect(i.update).not.toHaveBeenCalled();
        expect(i.reply).toHaveBeenCalledWith({ content: "hola", flags: MessageFlags.Ephemeral });
    });

    test("en modo estricto, solo contesta en privado si devuelve false; sin la función edita", async () => {
        const falso = interaction(false);
        await responderAlOrigen(falso, { content: "panel" }, { estricto: true });
        expect(falso.reply).toHaveBeenCalledWith({ content: "panel", flags: MessageFlags.Ephemeral });

        const sinFuncion = { update: jest.fn(async () => {}), reply: jest.fn() };
        await responderAlOrigen(sinFuncion, { content: "panel" }, { estricto: true });
        expect(sinFuncion.update).toHaveBeenCalledWith({ content: "panel" });
        expect(sinFuncion.reply).not.toHaveBeenCalled();
    });
});
