// Ventana de conversación activa del Duende (#662): es por persona dentro de cada canal, caduca a los 3 minutos
// y las ventanas caducadas se borran para que la memoria no crezca sin límite. Cliente y azar simulados.
const guildSettings = require("../src/systems/guildSettings");
const xpSystem = require("../src/systems/xpSystem");
const duendeCommand = require("../src/commands/duende/duende");
const { registrarMensajes, tamanoVentanasActivas, DUENDE_ACTIVE_WINDOW_MS } = require("../src/core/mensajes");

jest.mock("../src/commands/duende/duende", () => ({ hablar: jest.fn(async () => {}) }));
jest.mock("../src/systems/duende/recuerdosAuto", () => ({ observar: jest.fn() }));

const G = "g-ventana-duende-por-persona";
let n = 0;
let ahora = 1_800_000_000_000;

function cliente() {
    let manejador = null;
    return {
        user: { id: "bot-id" },
        on: (evento, fn) => {
            if (evento === "messageCreate") manejador = fn;
        },
        emitir: (mensaje) => manejador(mensaje),
    };
}

function mensaje({ contenido = "hola", autor = "u1", canal = "c-1", mencion = false } = {}) {
    return {
        id: `msg-${++n}`,
        content: contenido,
        channelId: canal,
        guildId: G,
        guild: { id: G },
        member: { id: autor },
        author: { id: autor, bot: false, tag: `${autor}#1` },
        attachments: new Map(),
        mentions: { has: (x) => mencion && x === "bot-id" },
        channel: { id: canal, sendTyping: jest.fn(async () => {}), send: jest.fn(async () => {}) },
        react: jest.fn(async () => {}),
    };
}

let c;
beforeEach(() => {
    jest.clearAllMocks();
    ahora += 10 * DUENDE_ACTIVE_WINDOW_MS; // cada test avanza más que una ventana: limpia lo del anterior
    jest.spyOn(Date, "now").mockImplementation(() => ahora);
    jest.spyOn(Math, "random").mockReturnValue(0.2); // gana con la probabilidad activa (30 %), no con la normal (10 %)
    jest.spyOn(xpSystem, "handleMessageXp").mockResolvedValue();
    c = cliente();
    registrarMensajes(c);
    guildSettings.setSetting(G, "duende.allowed_channel_id", "");
});
afterEach(() => {
    jest.restoreAllMocks();
});

describe("ventana de conversación activa por persona (#662)", () => {
    test("quien acaba de recibir respuesta mantiene la ventana activa y otra persona del canal usa la normal", async () => {
        await c.emitir(mensaje({ contenido: "duende, hola", autor: "u1", canal: "c-1" }));
        await c.emitir(mensaje({ contenido: "qué buen día hace", autor: "u1", canal: "c-1" }));
        await c.emitir(mensaje({ contenido: "qué buen día hace", autor: "u2", canal: "c-1" }));

        expect(duendeCommand.hablar).toHaveBeenCalledTimes(2);
    });

    test("dos personas activas en el mismo canal caducan cada una en su momento", async () => {
        await c.emitir(mensaje({ contenido: "duende, hola", autor: "u1", canal: "c-2" }));
        ahora += DUENDE_ACTIVE_WINDOW_MS - 1000;
        await c.emitir(mensaje({ contenido: "duende, hola", autor: "u2", canal: "c-2" }));
        ahora += 1500; // u1 ya caducó; a u2 le quedan 1500 ms de ventana

        await c.emitir(mensaje({ contenido: "qué buen día hace", autor: "u1", canal: "c-2" }));
        expect(duendeCommand.hablar).toHaveBeenCalledTimes(2);
        await c.emitir(mensaje({ contenido: "qué buen día hace", autor: "u2", canal: "c-2" }));
        expect(duendeCommand.hablar).toHaveBeenCalledTimes(3);
    });

    test("la ventana caduca a los 3 minutos desde la última respuesta", async () => {
        await c.emitir(mensaje({ contenido: "duende, hola", autor: "u1", canal: "c-3" }));
        ahora += DUENDE_ACTIVE_WINDOW_MS - 1;
        await c.emitir(mensaje({ contenido: "qué buen día hace", autor: "u1", canal: "c-3" }));
        expect(duendeCommand.hablar).toHaveBeenCalledTimes(2);

        ahora += DUENDE_ACTIVE_WINDOW_MS; // justo el límite: ya caducó
        await c.emitir(mensaje({ contenido: "qué buen día hace", autor: "u1", canal: "c-3" }));
        expect(duendeCommand.hablar).toHaveBeenCalledTimes(2);
    });

    test("las ventanas caducadas se borran de la memoria", async () => {
        for (let i = 0; i < 50; i++) {
            await c.emitir(mensaje({ contenido: "duende, hola", autor: `u-${i}`, canal: `c-${i}` }));
        }
        expect(tamanoVentanasActivas()).toBe(50);

        ahora += DUENDE_ACTIVE_WINDOW_MS;
        await c.emitir(mensaje({ contenido: "qué buen día hace", autor: "u-nuevo", canal: "c-nuevo" }));

        expect(tamanoVentanasActivas()).toBe(0);
    });
});
