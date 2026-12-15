const { ButtonStyle } = require("discord.js");
const ultimo = require("../src/paneles/sonidoUltimo");
const sonando = require("../src/systems/sonidos/sonando");

const G = "guild-ultimo";
const PANEL = { title: "🔊 Sonidos", footer: { text: "Página 1 de 2" } };
const boton = (id) => ({ type: 2, custom_id: id, label: id, style: ButtonStyle.Secondary });
const FILAS = [{ type: 1, components: [boton("sonido_play_1"), boton("sonido_play_2"), boton("sonido_parar")] }];

const pulsacion = (quien, { embed = PANEL, mensaje = "m1" } = {}) => ({
    guildId: G,
    member: { displayName: quien },
    user: { username: quien },
    message: { id: mensaje, embeds: [embed] },
    fetchReply: jest.fn(async () => ({ embeds: [embed], components: FILAS })),
    editReply: jest.fn(async () => {}),
});
const vaciar = () => jest.advanceTimersByTimeAsync(0);
const turno = () => jest.advanceTimersByTimeAsync(ultimo.INTERVALO_MS);
const pintado = (i) => i.editReply.mock.calls.at(-1)[0];
const estilos = (i) => pintado(i).components[0].components.map((b) => b.style);
const campos = (i) => pintado(i).embeds[0].data.fields;
const { Primary, Secondary } = ButtonStyle;

describe("lo que suena, a la vista en el panel (#644, #749, #760)", () => {
    beforeEach(() => {
        jest.useFakeTimers({ now: 1_000_000 });
        ultimo._reiniciar();
    });
    afterEach(() => jest.useRealTimers());

    test("mientras suena, su botón va en azul y sale en «Sonando ahora»; al acabar, gris y «Último»", async () => {
        const i = pulsacion("Ana");
        const fin = ultimo.anunciar(i, { id: 1, nombre: "Labubu" });
        await vaciar();
        expect(estilos(i)).toEqual([Primary, Secondary, Secondary]);
        expect(campos(i)).toEqual([{ name: "Sonando ahora", value: "**Labubu** · Ana" }]);
        expect(pintado(i).embeds[0].data.footer.text).toBe("Página 1 de 2");

        fin();
        await turno();
        expect(estilos(i)).toEqual([Secondary, Secondary, Secondary]);
        expect(campos(i)).toEqual([{ name: "Último", value: "**Labubu** · Ana" }]);
    });

    test("varios a la vez se marcan todos, y acabar uno no desmarca los demás", async () => {
        const fin = ultimo.anunciar(pulsacion("Ana"), { id: 1, nombre: "Uno" });
        const i = pulsacion("Bea");
        ultimo.anunciar(i, { id: 2, nombre: "Dos" });
        await turno();
        expect(estilos(i)).toEqual([Primary, Primary, Secondary]);
        expect([...ultimo.marcados(G)]).toEqual([1, 2]);
        fin();
        await turno();
        expect(estilos(i)).toEqual([Secondary, Primary, Secondary]);
    });

    test("reiniciar un sonido no lo desmarca cuando acaba la copia anterior", () => {
        const primero = ultimo.anunciar(pulsacion("Ana"), { id: 1, nombre: "Gong" });
        ultimo.anunciar(pulsacion("Ana"), { id: 1, nombre: "Gong" });
        primero();
        expect([...ultimo.marcados(G)]).toEqual([1]);
    });

    test("otro panel que se quedó con la marca también se limpia", async () => {
        const fin = ultimo.anunciar(pulsacion("Ana", { mensaje: "m1" }), { id: 1, nombre: "Uno" });
        const otro = pulsacion("Bea", { mensaje: "m2" });
        ultimo.anunciar(otro, { id: 2, nombre: "Dos" })();
        await turno();
        expect(estilos(otro)).toEqual([Primary, Secondary, Secondary]);
        fin();
        await turno();
        expect(estilos(otro)).toEqual([Secondary, Secondary, Secondary]);
    });

    test("una ráfaga hace como mucho una edición por intervalo, con el estado más reciente", async () => {
        const rafaga = ["Uno", "Dos", "Tres", "Cuatro"].map((quien) => pulsacion(quien));
        for (const i of rafaga) ultimo.anunciar(i, { id: 1, nombre: "Gong" })();
        await turno();
        const ediciones = rafaga.reduce((n, i) => n + i.editReply.mock.calls.length, 0);
        expect(ediciones).toBe(2);
        expect(campos(rafaga[3])[0]).toEqual({ name: "Último", value: "**Gong** · Cuatro" });
    });

    test("desde un mensaje que no es el panel se apunta, pero no se edita", async () => {
        const i = pulsacion("Ana", { embed: { title: "Otra cosa" } });
        ultimo.anunciar(i, { id: 1, nombre: "Gong" })();
        await turno();
        expect(i.editReply).not.toHaveBeenCalled();
        expect(ultimo.campo(G).value).toBe("**Gong** · Ana");
    });

    test("anunciar desde el clásico emite cambio en sonando", () => {
        const eventos = [];
        const listener = (guildId) => eventos.push(guildId);
        sonando.cambios.on("cambio", listener);
        try {
            const fin = ultimo.anunciar(pulsacion("Ana"), { id: 1, nombre: "Labubu" });
            expect(eventos).toEqual([G]);
            fin();
            expect(eventos).toEqual([G, G]);
        } finally {
            sonando.cambios.off("cambio", listener);
        }
    });
});
