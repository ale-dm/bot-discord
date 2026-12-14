const ultimo = require("../src/paneles/sonidoUltimo");

const G = "guild-ultimo";
const PANEL = { title: "🔊 Sonidos", footer: { text: "Página 1 de 2" } };

const pulsacion = (quien, { embed = PANEL } = {}) => ({
    guildId: G,
    member: { displayName: quien },
    user: { username: quien },
    message: { id: "m1", embeds: [embed] },
    fetchReply: jest.fn(async () => ({ embeds: [embed] })),
    editReply: jest.fn(async () => {}),
});
const vaciar = () => jest.advanceTimersByTimeAsync(0);

describe("«Último» en el panel de sonidos (#644)", () => {
    beforeEach(() => {
        jest.useFakeTimers({ now: 1_000_000 });
        ultimo._reiniciar();
    });
    afterEach(() => jest.useRealTimers());

    test("edita el panel con el sonido y quién lo puso, sin tocar lo demás", async () => {
        const i = pulsacion("Ana");
        ultimo.anunciar(i, { nombre: "Labubu" });
        await vaciar();
        const [embed] = i.editReply.mock.calls[0][0].embeds;
        expect(embed.data.fields).toEqual([{ name: "Último", value: "**Labubu** · Ana" }]);
        expect(embed.data.footer.text).toBe("Página 1 de 2");
    });

    test("una ráfaga hace como mucho una edición por intervalo, con el último", async () => {
        const rafaga = ["Uno", "Dos", "Tres", "Cuatro"].map((quien) => pulsacion(quien));
        for (const i of rafaga) ultimo.anunciar(i, { nombre: "Gong" });
        await jest.advanceTimersByTimeAsync(ultimo.INTERVALO_MS);
        expect(rafaga.filter((i) => i.editReply.mock.calls.length)).toEqual([rafaga[0], rafaga[3]]);
        expect(rafaga[3].editReply.mock.calls[0][0].embeds[0].data.fields[0].value).toBe("**Gong** · Cuatro");
    });

    test("desde un mensaje que no es el panel se apunta, pero no se edita", async () => {
        const i = pulsacion("Ana", { embed: { title: "Otra cosa" } });
        ultimo.anunciar(i, { nombre: "Gong" });
        await vaciar();
        expect(i.editReply).not.toHaveBeenCalled();
        expect(ultimo.campo(G).value).toBe("**Gong** · Ana");
    });
});
