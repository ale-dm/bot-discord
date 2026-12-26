// 🗣️ /tts (comando): solo valida lo que le da Discord y reparte a systems/tts.js. La cola, la mezcla y la conexión se
// prueban en tests/ttsCola.test.js.
jest.mock("../src/systems/tts", () => ({
    MAX_TEXTO: 500,
    estaHablando: jest.fn(),
    encolar: jest.fn(),
}));

const { VOCES_EDGE } = require("../src/services/edgeTts");
const guildSettings = require("../src/systems/guildSettings");
const ttsSistema = require("../src/systems/tts");
const tts = require("../src/commands/voz/tts");

const EFIMERO = 64;
const G = "g-tts-comando";

function interaccion({ guildId = G, texto = "Hola a todos", voz = null, canalVoz = { id: "voz-1" } } = {}) {
    return {
        guildId,
        guild: { id: guildId, members: { me: { id: "bot" } } },
        member: { voice: { channel: canalVoz } },
        user: { id: "ana", username: "ana" },
        options: {
            getString: jest.fn((nombre) => (nombre === "texto" ? texto : nombre === "voz" ? voz : null)),
        },
        reply: jest.fn(async () => {}),
        followUp: jest.fn(async () => ({})),
    };
}

beforeEach(() => {
    guildSettings.setSetting(G, "duende.voz", "");
    guildSettings.setSetting(G, "duende.voz_velocidad", 0);
    guildSettings.setSetting(G, "duende.voz_tono", 0);
    guildSettings.setSetting(G, "duende.voz_volumen", 0);
    ttsSistema.encolar.mockReset();
});
afterEach(() => jest.clearAllMocks());

describe("definición del comando", () => {
    test("se llama tts, el texto es obligatorio con máximo 500 y la voz es una de las de Edge", () => {
        expect(tts.data.name).toBe("tts");
        const json = tts.data.toJSON();
        const texto = json.options.find((o) => o.name === "texto");
        expect(texto.required).toBe(true);
        expect(texto.max_length).toBe(500);
        const voz = json.options.find((o) => o.name === "voz");
        expect(voz.required).toBeFalsy();
        expect(voz.choices.map((c) => c.value)).toEqual(VOCES_EDGE.map((v) => v.id));
    });

    test("expone si hay lecturas hablando desde el sistema", () => {
        expect(tts.estaHablando).toBe(ttsSistema.estaHablando);
    });
});

describe("reparto al sistema", () => {
    test("sin canal de voz el sistema lo dice y se responde en privado", async () => {
        ttsSistema.encolar.mockReturnValue({ ok: false, motivo: "❌ Debes estar en un canal de voz para usar TTS." });
        const i = interaccion({ canalVoz: null });
        await tts.run({}, i);
        expect(ttsSistema.encolar).toHaveBeenCalledWith(
            G,
            expect.objectContaining({ texto: "Hola a todos", canal: null, usuarioId: "ana", autor: "ana", origen: "tts" }),
        );
        expect(i.reply).toHaveBeenCalledWith({
            content: "❌ Debes estar en un canal de voz para usar TTS.",
            flags: EFIMERO,
        });
    });

    test("al encolar con la cola libre responde que está reproduciendo con la voz por defecto", async () => {
        ttsSistema.encolar.mockReturnValue({ ok: true, id: 1, posicion: 1, arranca: true });
        const i = interaccion();
        await tts.run({}, i);
        expect(i.reply).toHaveBeenCalledWith({ content: "🔊 Reproduciendo con voz **Álvaro**...", flags: EFIMERO });
    });

    test("la voz elegida sale en el mensaje y en lo que se encola; la global trae velocidad, tono y volumen", async () => {
        guildSettings.setManySettings(G, { "duende.voz": "es-MX-DaliaNeural", "duende.voz_velocidad": 20, "duende.voz_tono": -5 });
        ttsSistema.encolar.mockReturnValue({ ok: true, id: 1, posicion: 1, arranca: false });
        const i = interaccion({ voz: "es-ES-ElviraNeural" });
        await tts.run({}, i);
        expect(i.reply.mock.calls[0][0].content).toBe("🔁 Añadido a la cola (posición 1) — voz: **Elvira · velocidad +20% · tono -5%**");
        expect(ttsSistema.encolar.mock.calls[0][1].voz).toEqual({
            voz: "es-ES-ElviraNeural",
            velocidad: 20,
            tono: -5,
            volumen: 0,
        });
    });

    test("el aviso privado de fallo usa followUp en privado y un rechazo no rompe nada", async () => {
        ttsSistema.encolar.mockReturnValue({ ok: true, id: 1, posicion: 1, arranca: true });
        const i = interaccion();
        await tts.run({}, i);
        const avisar = ttsSistema.encolar.mock.calls[0][1].avisar;
        await avisar("❌ No he podido generar el audio ahora mismo. Prueba otra vez en un rato.");
        expect(i.followUp).toHaveBeenCalledWith({
            content: "❌ No he podido generar el audio ahora mismo. Prueba otra vez en un rato.",
            flags: EFIMERO,
        });
        i.followUp.mockRejectedValueOnce(new Error("interacción caducada"));
        await expect(avisar("❌ fallo")).resolves.toBeUndefined();
    });
});
