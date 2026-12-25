// 🔇 Callar al Duende en un canal (#668): por texto (sin IA) y por /duende, con plazo en memoria, vuelve solo o se
// levanta antes, no contesta ni reacciona mientras dura, y los falsos positivos no lo silencian. Discord simulado.
const guildSettings = require("../src/systems/guildSettings");
const xpSystem = require("../src/systems/xpSystem");
const duende = require("../src/commands/duende/duende");
const silencio = require("../src/systems/duende/silencio");
const { registrarMensajes } = require("../src/core/mensajes");

jest.mock("../src/systems/duende/recuerdosAuto", () => ({ observar: jest.fn() }));

const G = "g-silencio-duende";
let n = 0;
let ahora = 1_800_000_000_000;
let c;

function cliente() {
    return {
        user: { id: "bot-id" },
        on: (evento, fn) => {
            if (evento === "messageCreate") c.emitir = fn;
        },
    };
}

function mensaje({ contenido = "duende, hola", autor = "u1", canal = "c-silencio", mencion = false } = {}) {
    return {
        id: `msg-silencio-${++n}`,
        content: contenido,
        channelId: canal,
        guildId: G,
        guild: { id: G },
        member: { id: autor },
        author: { id: autor, bot: false, tag: `${autor}#1` },
        attachments: new Map(),
        mentions: { has: (x) => mencion && x === "bot-id" },
        channel: { id: canal, sendTyping: jest.fn(async () => {}), send: jest.fn(async () => ({})) },
        react: jest.fn(async () => {}),
    };
}

beforeEach(() => {
    jest.clearAllMocks();
    ahora += 61 * 60 * 1000;
    silencio.limpiar(ahora);
    jest.spyOn(Date, "now").mockImplementation(() => ahora);
    jest.spyOn(xpSystem, "handleMessageXp").mockResolvedValue();
    jest.spyOn(duende, "hablar").mockImplementation(async (_client, interaction) => {
        await interaction.editReply({ content: "Respuesta del Duende" });
    });
    jest.spyOn(Math, "random").mockReturnValue(0);
    guildSettings.setSetting(G, "duende.allowed_channel_id", "");
    c = cliente();
    registrarMensajes(c);
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe("silencio por texto", () => {
    test("«duende, cállate» confirma con hasta cuándo y deja de contestar, reaccionar y escribir en ese canal", async () => {
        const orden = mensaje({ contenido: "duende, cállate", canal: "c-texto-1" });
        await c.emitir(orden);

        expect(duende.hablar).not.toHaveBeenCalled();
        expect(orden.channel.send).toHaveBeenCalledTimes(1);
        const confirmacion = orden.channel.send.mock.calls[0][0];
        expect(confirmacion.content).toContain(`<t:${Math.floor((ahora + 10 * 60 * 1000) / 1000)}:R>`);
        expect(silencio.estaSilenciado("c-texto-1")).toBe(true);

        const mencion = mensaje({ contenido: "hola", mencion: true, canal: "c-texto-1" });
        await c.emitir(mencion);
        const nombre = mensaje({ contenido: "duende, ¿qué tal?", canal: "c-texto-1" });
        await c.emitir(nombre);
        const risa = mensaje({ contenido: "jajaja", canal: "c-texto-1" });
        await c.emitir(risa);

        expect(duende.hablar).not.toHaveBeenCalled();
        expect(mencion.channel.send).not.toHaveBeenCalled();
        expect(nombre.channel.send).not.toHaveBeenCalled();
        expect(risa.react).not.toHaveBeenCalled();
        expect(risa.channel.send).not.toHaveBeenCalled();
    });

    test("otros canales siguen respondiendo mientras dura el silencio", async () => {
        await c.emitir(mensaje({ contenido: "duende, cállate", canal: "c-texto-2" }));
        const otro = mensaje({ contenido: "duende, hola", canal: "c-otro-2" });
        await c.emitir(otro);

        expect(duende.hablar).toHaveBeenCalledTimes(1);
        expect(otro.channel.send.mock.calls[0][0].content).toBe("Respuesta del Duende");
    });

    test("vuelve solo al acabar el plazo, sin anunciarlo", async () => {
        await c.emitir(mensaje({ contenido: "duende, cállate 5 minutos", canal: "c-expira-1" }));
        expect(silencio.estaSilenciado("c-expira-1")).toBe(true);

        ahora += 5 * 60 * 1000 + 1;
        const despues = mensaje({ contenido: "duende, hola", canal: "c-expira-1" });
        await c.emitir(despues);

        expect(duende.hablar).toHaveBeenCalledTimes(1);
        expect(despues.channel.send).toHaveBeenCalledTimes(1);
        expect(silencio.estaSilenciado("c-expira-1")).toBe(false);
    });

    test("volver a mandarle callar sustituye el plazo y el mínimo/máximo se respetan", async () => {
        const primero = mensaje({ contenido: "duende, cállate 20 minutos", canal: "c-plazo-1" });
        await c.emitir(primero);
        expect(primero.channel.send.mock.calls[0][0].content).toContain(`<t:${Math.floor((ahora + 20 * 60 * 1000) / 1000)}:R>`);

        ahora += 10 * 60 * 1000;
        const segundo = mensaje({ contenido: "duende, cállate 999 minutos", canal: "c-plazo-1" });
        await c.emitir(segundo);
        expect(segundo.channel.send.mock.calls[0][0].content).toContain(`<t:${Math.floor((ahora + 60 * 60 * 1000) / 1000)}:R>`);

        ahora += 60 * 60 * 1000;
        expect(silencio.estaSilenciado("c-plazo-1")).toBe(false);
    });

    test("con mención también calla y levanta; «ya puedes hablar» levanta antes de tiempo", async () => {
        const callar = mensaje({ contenido: "cállate 5 minutos", mencion: true, canal: "c-mencion-1" });
        await c.emitir(callar);
        expect(silencio.estaSilenciado("c-mencion-1")).toBe(true);

        const levantar = mensaje({ contenido: "ya puedes hablar", mencion: true, canal: "c-mencion-1" });
        await c.emitir(levantar);
        expect(levantar.channel.send).toHaveBeenCalledTimes(1);
        expect(levantar.channel.send.mock.calls[0][0].content).toBe(silencio.TEXTO_HABLAR);
        expect(silencio.estaSilenciado("c-mencion-1")).toBe(false);

        const despues = mensaje({ contenido: "duende, hola", canal: "c-mencion-1" });
        await c.emitir(despues);
        expect(duende.hablar).toHaveBeenCalledTimes(1);
    });

    test("«ya puedes hablar» sin estar callado sigue siendo una charla normal", async () => {
        const m = mensaje({ contenido: "duende, ya puedes hablar", canal: "c-normal-1" });
        await c.emitir(m);
        expect(duende.hablar).toHaveBeenCalledTimes(1);
        expect(m.channel.send.mock.calls[0][0].content).toBe("Respuesta del Duende");
    });

    test.each(["duende, ¿por qué no te callas nunca?", "duende, me dijeron cállate", "duende, cállate es una palabra", "cállate"])(
        "no lo silencia ni intercepta: %s",
        async (texto) => {
            const m = mensaje({ contenido: texto, canal: "c-falso-1" });
            await c.emitir(m);
            expect(silencio.estaSilenciado("c-falso-1")).toBe(false);
            expect(duende.hablar).toHaveBeenCalledTimes(1);
        },
    );
});

describe("silencio por /duende", () => {
    function slash({ accion = null, minutos = null } = {}) {
        return {
            channelId: "c-slash-1",
            guildId: G,
            user: { id: "u1", username: "u1" },
            member: { id: "u1" },
            memberPermissions: { has: () => false },
            options: {
                getString: (nombre) => (nombre === "silencio" ? accion : null),
                getInteger: (nombre) => (nombre === "minutos" ? minutos : null),
            },
            reply: jest.fn(async () => {}),
        };
    }

    test("la definición añade las opciones opcionales silencio (callar/levantar) y minutos", () => {
        const opciones = duende.data.toJSON().options;
        expect(opciones.map((o) => o.name)).toEqual(["silencio", "minutos"]);
        expect(opciones[0].choices.map((o) => o.value)).toEqual(["callar", "levantar"]);
        expect(opciones.every((o) => !o.required)).toBe(true);
    });

    test("callar sin minutos usa 10 por defecto y confirma con hasta cuándo", async () => {
        const i = slash({ accion: "callar" });
        await duende.run({}, i);

        expect(silencio.estaSilenciado("c-slash-1")).toBe(true);
        expect(i.reply.mock.calls[0][0].content).toContain(`<t:${Math.floor((ahora + 10 * 60 * 1000) / 1000)}:R>`);
        expect(i.reply.mock.calls[0][0].flags).toBeUndefined();
    });

    test("callar con minutos respeta el plazo", async () => {
        const i = slash({ accion: "callar", minutos: 25 });
        await duende.run({}, i);
        expect(i.reply.mock.calls[0][0].content).toContain(`<t:${Math.floor((ahora + 25 * 60 * 1000) / 1000)}:R>`);
    });

    test("levantar vuelve a hablar y, si no estaba callado, lo avisa en privado", async () => {
        await duende.run({}, slash({ accion: "callar", minutos: 10 }));
        const levantar = slash({ accion: "levantar" });
        await duende.run({}, levantar);
        expect(levantar.reply.mock.calls[0][0].content).toBe(silencio.TEXTO_HABLAR);
        expect(silencio.estaSilenciado("c-slash-1")).toBe(false);

        const otraVez = slash({ accion: "levantar" });
        await duende.run({}, otraVez);
        expect(otraVez.reply.mock.calls[0][0].content).toMatch(/No estaba callado/);
        expect(otraVez.reply.mock.calls[0][0].flags).toBe(64);
    });

    test("sin la opción silencio sigue abriendo el panel en privado", async () => {
        const i = slash();
        await duende.run({}, i);
        expect(i.reply.mock.calls[0][0].flags).toBe(64);
        expect(i.reply.mock.calls[0][0].embeds[0].data.title).toBe("🤖 El Duende");
    });
});

describe("duración y memoria acotada", () => {
    test("duración por defecto 10 min, mínimo 1 y máximo 60", () => {
        expect(silencio.silenciar("c-dur-1", null, ahora).hasta).toBe(ahora + 10 * 60 * 1000);
        expect(silencio.silenciar("c-dur-1", 0, ahora).hasta).toBe(ahora + 60 * 1000);
        expect(silencio.silenciar("c-dur-1", 999, ahora).hasta).toBe(ahora + 60 * 60 * 1000);
        expect(silencio.tamanoSilenciados()).toBeGreaterThanOrEqual(1);
    });

    test("repetir el silencio en el mismo canal no crea entradas", () => {
        silencio.silenciar("c-mem-repetido", 5, ahora);
        silencio.silenciar("c-mem-repetido", 20, ahora);
        expect(silencio.tamanoSilenciados()).toBe(1);
    });

    test("los silencios caducados se borran y la memoria no crece sin límite", () => {
        for (let i = 0; i < 100; i++) silencio.silenciar(`c-mem-${i}`, 1, ahora);
        expect(silencio.tamanoSilenciados()).toBe(100);

        const luego = ahora + 2 * 60 * 1000;
        expect(silencio.estaSilenciado("c-mem-otro", luego)).toBe(false);
        expect(silencio.tamanoSilenciados()).toBe(0);
    });
});
