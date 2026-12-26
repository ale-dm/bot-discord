// 💬 Conversación en directo desde el panel /voz (#971): empezar o colgar, las opciones que tenía el comando
// (modo, «solo con» y tertulia), el aviso de fin y que con DUENDE_LIVE_MODEL=desactivado no sale del panel.
// Se espían hayConversacionActiva/pararConversacion/empezarConversacion, así que aquí no se conecta nada.
const liveVoz = require("../src/services/duende/liveVoz");
const conversacion = require("../src/paneles/voz/conversacion");
const voz = require("../src/commands/voz/voz");

const EFIMERO = 64;

let hayActiva;
let parar;
let empezar;

beforeEach(() => {
    hayActiva = jest.spyOn(liveVoz, "hayConversacionActiva").mockReturnValue(false);
    parar = jest.spyOn(liveVoz, "pararConversacion").mockReturnValue(true);
    empezar = jest.spyOn(liveVoz, "empezarConversacion").mockResolvedValue({ ok: true, voiceChannel: { name: "General" } });
});

afterEach(() => {
    jest.restoreAllMocks();
});

function interaccion({
    guildId = "g-conv",
    modo = null,
    con = null,
    tertulia = null,
    canal = { id: "t1", send: jest.fn(async () => {}) },
    customId = "",
} = {}) {
    return {
        client: { channels: { fetch: jest.fn(async () => null) } },
        guildId,
        channelId: canal?.id ?? "t1",
        channel: canal,
        customId,
        user: { id: "ana", username: "ana", tag: "ana#0001" },
        member: { displayName: "ana", permissions: { has: () => false }, roles: { cache: new Map() } },
        memberPermissions: { has: () => false },
        fields: {
            getStringSelectValues: jest.fn((campo) => {
                if (campo === "modo") return [modo ?? "mencion"];
                if (campo === "tertulia") return [tertulia ?? "no"];
                return [];
            }),
            getSelectedUsers: jest.fn(() => (con ? new Map([[con.id, con]]) : new Map())),
        },
        reply: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
    };
}

describe("formulario", () => {
    test("el comando /conversación ya no existe y el formulario tiene modo, «solo con» y tertulia", () => {
        expect(() => require("../src/commands/voz/conversacion")).toThrow();
        const modal = conversacion.modalConversacion().toJSON();
        expect(modal.custom_id).toBe("voz_modal_conversacion");
        expect(modal.title).toBe("💬 Conversación en directo");
        const campos = modal.components.map((c) => c.component);
        expect(campos.find((c) => c.custom_id === "modo").options.map((o) => o.value)).toEqual(["mencion", "siempre"]);
        expect(campos.find((c) => c.custom_id === "con")).toMatchObject({
            type: 5,
            min_values: 0,
            max_values: 1,
            required: false,
        });
        expect(campos.find((c) => c.custom_id === "tertulia").options.map((o) => o.value)).toEqual(["no", "si"]);
    });
});

describe("abrir y colgar", () => {
    test("sin conversación activa abre el formulario", async () => {
        const i = interaccion();
        await conversacion.abrir(i);
        expect(i.showModal).toHaveBeenCalledTimes(1);
        expect(i.showModal.mock.calls[0][0].toJSON().custom_id).toBe("voz_modal_conversacion");
        expect(i.reply).not.toHaveBeenCalled();
        expect(empezar).not.toHaveBeenCalled();
    });

    test("fuera de un servidor no se puede y lo dice en privado", async () => {
        const i = interaccion({ guildId: null });
        await conversacion.abrir(i);
        expect(i.reply).toHaveBeenCalledWith({ content: conversacion.NO_SERVIDOR, flags: EFIMERO });
        expect(i.showModal).not.toHaveBeenCalled();
    });

    test("con la conversación desactivada no abre el formulario ni gasta saldo", async () => {
        const antes = process.env.DUENDE_LIVE_MODEL;
        process.env.DUENDE_LIVE_MODEL = "desactivado";
        try {
            const i = interaccion();
            await conversacion.abrir(i);
            expect(i.reply).toHaveBeenCalledWith(
                expect.objectContaining({ content: expect.stringMatching(/desactivada/), flags: EFIMERO }),
            );
            expect(i.showModal).not.toHaveBeenCalled();
            expect(empezar).not.toHaveBeenCalled();

            const envio = interaccion();
            await conversacion.enviarModal(envio);
            expect(envio.reply).toHaveBeenCalledWith(
                expect.objectContaining({ content: expect.stringMatching(/desactivada/), flags: EFIMERO }),
            );
            expect(envio.deferReply).not.toHaveBeenCalled();
            expect(empezar).not.toHaveBeenCalled();
        } finally {
            if (antes === undefined) delete process.env.DUENDE_LIVE_MODEL;
            else process.env.DUENDE_LIVE_MODEL = antes;
        }
    });

    test("un botón de conversación de un panel viejo tampoco la arranca con Live desactivado", async () => {
        const antes = process.env.DUENDE_LIVE_MODEL;
        process.env.DUENDE_LIVE_MODEL = "desactivado";
        try {
            const i = interaccion({ customId: "voz_conversacion" });
            await voz.handleButton({}, i);
            expect(i.reply.mock.calls[0][0]).toMatchObject({
                flags: EFIMERO,
                content: expect.stringMatching(/desactivada/),
            });
            expect(i.showModal).not.toHaveBeenCalled();
            expect(empezar).not.toHaveBeenCalled();
        } finally {
            if (antes === undefined) delete process.env.DUENDE_LIVE_MODEL;
            else process.env.DUENDE_LIVE_MODEL = antes;
        }
    });

    test("si ya hay una conversación delante, el botón la cuelga y lo confirma en privado", async () => {
        hayActiva.mockReturnValue(true);
        const i = interaccion({ guildId: "g-activa" });
        await conversacion.abrir(i);
        expect(parar).toHaveBeenCalledWith("g-activa", "pedido desde /voz");
        expect(empezar).not.toHaveBeenCalled();
        expect(i.reply).toHaveBeenCalledWith({ content: "🔴 Conversación en directo terminada.", flags: EFIMERO });
        expect(i.showModal).not.toHaveBeenCalled();
    });
});

describe("empezar desde el formulario", () => {
    test("por defecto solo contesta si le llaman por su nombre, en privado y sin mandar al antiguo comando", async () => {
        const i = interaccion();
        await conversacion.enviarModal(i);
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EFIMERO });
        const opciones = empezar.mock.calls[0][1];
        expect(opciones).toMatchObject({ soloSiLeLlaman: true, soloEscuchaA: null, tertulia: false });
        expect(i.editReply.mock.calls[0][0]).toBe(
            "🟢 Conversación en directo empezada en **General**. Solo te contestará si dices «Duende» al hablar. Dile que cuelgue o púlsame 📞 Colgar en /voz para terminarla.",
        );
        expect(i.editReply.mock.calls[0][0]).not.toMatch(/\/conversación/);
    });

    test("con modo «siempre» contesta a todo", async () => {
        const i = interaccion({ modo: "siempre" });
        await conversacion.enviarModal(i);
        expect(empezar.mock.calls[0][1].soloSiLeLlaman).toBe(false);
        expect(i.editReply.mock.calls[0][0]).toContain("Te contestará a todo lo que digas.");
        expect(i.editReply.mock.calls[0][0]).not.toContain("«Duende»");
    });

    test("con «con» solo escucha a esa persona, y se nombra en el mensaje", async () => {
        const i = interaccion({ con: { id: "u-2", username: "Bea" } });
        await conversacion.enviarModal(i);
        expect(empezar.mock.calls[0][1].soloEscuchaA).toBe("u-2");
        expect(i.editReply.mock.calls[0][0]).toContain(" Solo escuchará a **Bea**.");
        expect(i.editReply.mock.calls[0][0]).not.toContain("(tertulia)");
    });

    test("con tertulia escucha a todo el canal a la vez, y se dice", async () => {
        const i = interaccion({ tertulia: "si" });
        await conversacion.enviarModal(i);
        expect(empezar.mock.calls[0][1].tertulia).toBe(true);
        expect(i.editReply.mock.calls[0][0]).toContain(" Escucho a todo el canal a la vez (tertulia).");
    });

    test("tertulia con «con» se rechaza antes de conectar nada", async () => {
        const i = interaccion({ tertulia: "si", con: { id: "u-2", username: "Bea" } });
        await conversacion.enviarModal(i);
        expect(i.reply).toHaveBeenCalledWith({ content: conversacion.TERTULIA_CON, flags: EFIMERO });
        expect(i.deferReply).not.toHaveBeenCalled();
        expect(empezar).not.toHaveBeenCalled();
    });

    test("si otra persona abrió una conversación mientras tanto, no se empieza otra", async () => {
        hayActiva.mockReturnValue(true);
        const i = interaccion();
        await conversacion.enviarModal(i);
        expect(i.reply).toHaveBeenCalledWith({ content: conversacion.YA_ACTIVA, flags: EFIMERO });
        expect(i.deferReply).not.toHaveBeenCalled();
        expect(empezar).not.toHaveBeenCalled();
    });

    test("si no se puede empezar, se muestra el motivo tal cual", async () => {
        empezar.mockResolvedValue({ ok: false, error: "¡Debes estar en un canal de voz!" });
        const i = interaccion();
        await conversacion.enviarModal(i);
        expect(i.editReply).toHaveBeenCalledWith("¡Debes estar en un canal de voz!");
    });

    test("al terminar avisa en el canal de texto desde el que se pidió, con el motivo si lo hay", async () => {
        const i = interaccion();
        await conversacion.enviarModal(i);
        const onTerminada = empezar.mock.calls[0][1].onTerminada;
        onTerminada("pedido por voz");
        expect(i.channel.send).toHaveBeenCalledWith("🔴 Conversación en directo terminada (pedido por voz).");
    });

    test("al terminar sin motivo, el aviso no lleva paréntesis", async () => {
        const i = interaccion();
        await conversacion.enviarModal(i);
        empezar.mock.calls[0][1].onTerminada(undefined);
        expect(i.channel.send).toHaveBeenCalledWith("🔴 Conversación en directo terminada.");
    });

    test("si el canal de texto no se puede usar al terminar, no se rompe nada", async () => {
        const i = interaccion({ canal: null });
        await conversacion.enviarModal(i);
        expect(() => empezar.mock.calls[0][1].onTerminada("x")).not.toThrow();
    });

    test("si el aviso de fin no se puede enviar, se registra y no sale a ningún lado", async () => {
        const i = interaccion();
        i.channel.send.mockRejectedValue(new Error("Missing Access"));
        await conversacion.enviarModal(i);
        expect(() => empezar.mock.calls[0][1].onTerminada("x")).not.toThrow();
        await new Promise((r) => setImmediate(r));
        expect(i.channel.send).toHaveBeenCalledTimes(1);
    });
});

describe("rutas del panel /voz", () => {
    test("voz_conversacion abre el formulario o cuelga, y el envío del modal empieza con sus opciones", async () => {
        const abre = interaccion({ customId: "voz_conversacion" });
        await voz.handleButton({}, abre);
        expect(abre.showModal).toHaveBeenCalledTimes(1);

        const envia = interaccion({ customId: "voz_modal_conversacion", modo: "siempre", tertulia: "si" });
        await voz.handleModal({}, envia);
        expect(empezar).toHaveBeenCalledWith(envia, expect.objectContaining({ soloSiLeLlaman: false, soloEscuchaA: null, tertulia: true }));
        expect(envia.editReply.mock.calls[0][0]).toContain("🟢 Conversación en directo empezada en **General**.");
    });
});

describe("comprobarInicio con el audio ocupado", () => {
    const { comprobarInicio } = require("../src/services/duende/liveVoz/sesion");
    const ocupacion = require("../src/systems/ocupacion");

    test("con una lectura o un sonido en marcha no empieza y lo dice sin mandar al antiguo comando", () => {
        for (const [ocupante, esperado] of [
            ["tts", /leyendo por \/voz/],
            ["sonidos", /suena un sonido/],
        ]) {
            const espia = jest.spyOn(ocupacion, "ocupado").mockImplementation((g, nombre) => nombre === ocupante);
            const r = comprobarInicio({ guildId: "g-ocupado" }, { tertulia: false, soloEscuchaA: null });
            expect(r.error).toMatch(esperado);
            expect(r.error).not.toMatch(/\/conversación/);
            espia.mockRestore();
        }
    });
});
