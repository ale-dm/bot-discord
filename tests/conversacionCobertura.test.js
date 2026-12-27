// 💬 Conversación del panel /voz (#971, #713): un solo botón 💬 Conversación / 📞 Colgar que usa el modo gratis por
// turnos (con DUENDE_LIVE_MODEL=desactivado) o el directo con Gemini Live (si está activado); opciones del directo,
// formulario gratis con persona opcional, avisos y botones de paneles antiguos. Sin Discord ni voz reales.
const liveVoz = require("../src/services/duende/liveVoz");
const conversacion = require("../src/paneles/voz/conversacion");
const conversacionVoz = require("../src/systems/conversacionVoz");
const escucharVoz = require("../src/systems/escucharVoz");
const voz = require("../src/commands/voz/voz");

const EFIMERO = 64;

let envModelo;
let hayActiva;
let parar;
let empezar;
let iniciarGratis;
let detenerGratis;
let estaGratis;

beforeEach(() => {
    envModelo = process.env.DUENDE_LIVE_MODEL;
    delete process.env.DUENDE_LIVE_MODEL;
    conversacionVoz._reiniciar();
    hayActiva = jest.spyOn(liveVoz, "hayConversacionActiva").mockReturnValue(false);
    parar = jest.spyOn(liveVoz, "pararConversacion").mockReturnValue(true);
    empezar = jest.spyOn(liveVoz, "empezarConversacion").mockResolvedValue({ ok: true, voiceChannel: { name: "General" } });
    iniciarGratis = jest.spyOn(escucharVoz, "iniciarConversacion").mockResolvedValue({
        ok: true,
        usuario: { username: "ana" },
    });
    detenerGratis = jest.spyOn(escucharVoz, "detener").mockReturnValue(true);
    estaGratis = jest.spyOn(escucharVoz, "estaEscuchando").mockReturnValue(false);
});

afterEach(() => {
    conversacionVoz._reiniciar();
    jest.restoreAllMocks();
    if (envModelo === undefined) delete process.env.DUENDE_LIVE_MODEL;
    else process.env.DUENDE_LIVE_MODEL = envModelo;
});

function interaccion({
    guildId = "g-conv",
    modo = null,
    con = null,
    tertulia = null,
    usuario = null,
    canal = { id: "t1", send: jest.fn(async () => {}) },
    customId = "",
    userId = "ana",
    admin = false,
} = {}) {
    const permisos = { has: (p) => admin && p === "Administrator" };
    return {
        client: { channels: { fetch: jest.fn(async () => null) } },
        guildId,
        channelId: canal?.id ?? "t1",
        channel: canal,
        customId,
        user: { id: userId, username: userId, tag: `${userId}#0001` },
        member: { displayName: userId, permissions: permisos, roles: { cache: new Map() } },
        memberPermissions: permisos,
        fields: {
            getStringSelectValues: jest.fn((campo) => {
                if (campo === "modo") return [modo ?? "mencion"];
                if (campo === "tertulia") return [tertulia ?? "no"];
                return [];
            }),
            getSelectedUsers: jest.fn((campo) => {
                const elegido = campo === "con" ? con : campo === "usuario" ? usuario : null;
                return elegido ? new Map([[elegido.id, elegido]]) : new Map();
            }),
        },
        reply: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
    };
}

describe("formulario", () => {
    test("el comando /conversación ya no existe y el formulario en directo tiene modo, «solo con» y tertulia", () => {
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

    test("el formulario gratis deja elegir a quién escucha, opcional (vacío = a quien pulsa)", () => {
        const modal = conversacion.modalConversacionGratis().toJSON();
        expect(modal.custom_id).toBe("voz_modal_conversacion");
        expect(modal.title).toBe("💬 Conversación por turnos");
        const selector = modal.components[0].component;
        expect(selector).toMatchObject({ custom_id: "usuario", type: 5, min_values: 0, max_values: 1, required: false });
    });
});

describe("abrir y colgar", () => {
    test("sin conversación activa abre el formulario en directo si Live está activado", async () => {
        process.env.DUENDE_LIVE_MODEL = "gemini-3.8-live";
        const i = interaccion();
        await conversacion.abrir(i);
        expect(i.showModal).toHaveBeenCalledTimes(1);
        expect(i.showModal.mock.calls[0][0].toJSON().title).toBe("💬 Conversación en directo");
        expect(i.reply).not.toHaveBeenCalled();
        expect(empezar).not.toHaveBeenCalled();
        expect(iniciarGratis).not.toHaveBeenCalled();
    });

    test("con Live desactivado abre el formulario gratis por turnos y no llama a Gemini Live", async () => {
        process.env.DUENDE_LIVE_MODEL = "desactivado";
        const i = interaccion();
        await conversacion.abrir(i);
        expect(i.showModal).toHaveBeenCalledTimes(1);
        expect(i.showModal.mock.calls[0][0].toJSON().title).toBe("💬 Conversación por turnos");
        expect(i.reply).not.toHaveBeenCalled();
        expect(empezar).not.toHaveBeenCalled();
        expect(iniciarGratis).not.toHaveBeenCalled();
    });

    test("fuera de un servidor no se puede y lo dice en privado", async () => {
        const i = interaccion({ guildId: null });
        await conversacion.abrir(i);
        expect(i.reply).toHaveBeenCalledWith({ content: conversacion.NO_SERVIDOR, flags: EFIMERO });
        expect(i.showModal).not.toHaveBeenCalled();
    });

    test("si hay una conversación en directo, el botón la cuelga y lo confirma en privado", async () => {
        hayActiva.mockReturnValue(true);
        conversacionVoz.registrar("g-activa", { modo: "directo", abiertaPor: "ana" });
        const i = interaccion({ guildId: "g-activa" });
        await conversacion.abrir(i);
        expect(parar).toHaveBeenCalledWith("g-activa", "pedido desde /voz");
        expect(empezar).not.toHaveBeenCalled();
        expect(i.reply).toHaveBeenCalledWith({ content: "🔴 Conversación terminada.", flags: EFIMERO });
        expect(i.showModal).not.toHaveBeenCalled();
    });

    test("si hay una conversación gratis, el botón la cuelga con el sistema de turnos", async () => {
        detenerGratis.mockImplementation((guildId) => {
            conversacionVoz.cerrar(guildId);
            return true;
        });
        conversacionVoz.registrar("g-gratis", { modo: "gratis", abiertaPor: "ana" });
        const i = interaccion({ guildId: "g-gratis" });
        await conversacion.abrir(i);
        expect(detenerGratis).toHaveBeenCalledWith("g-gratis", "pedido desde /voz");
        expect(parar).not.toHaveBeenCalled();
        expect(conversacionVoz.obtener("g-gratis")).toBeNull();
        expect(i.reply).toHaveBeenCalledWith({ content: "🔴 Conversación terminada.", flags: EFIMERO });
        expect(i.showModal).not.toHaveBeenCalled();
    });

    test("también cuelga la gratis si el estado solo lo sabe el sistema de turnos (como admin)", async () => {
        estaGratis.mockReturnValue(true);
        const i = interaccion({ admin: true });
        await conversacion.abrir(i);
        expect(detenerGratis).toHaveBeenCalledWith("g-conv", "pedido desde /voz");
        expect(i.reply).toHaveBeenCalledWith({ content: "🔴 Conversación terminada.", flags: EFIMERO });
    });
});

describe("quién puede colgar la conversación (#715)", () => {
    test("otra persona sin admin pulsa 📞 Colgar: aviso privado y la conversación sigue", async () => {
        conversacionVoz.registrar("g-otra", { modo: "gratis", abiertaPor: "ana", escuchaA: "ana" });
        const i = interaccion({ guildId: "g-otra", userId: "luis" });
        await conversacion.abrir(i);
        expect(i.reply).toHaveBeenCalledWith({ content: conversacion.AVISO_SOLO_OPENER, flags: EFIMERO });
        expect(detenerGratis).not.toHaveBeenCalled();
        expect(parar).not.toHaveBeenCalled();
        expect(conversacionVoz.obtener("g-otra")).not.toBeNull();
        expect(i.showModal).not.toHaveBeenCalled();
    });

    test("un admin puede colgar la conversación que abrió otra persona", async () => {
        detenerGratis.mockImplementation((guildId) => {
            conversacionVoz.cerrar(guildId);
            return true;
        });
        conversacionVoz.registrar("g-admin", { modo: "gratis", abiertaPor: "ana" });
        const i = interaccion({ guildId: "g-admin", userId: "luis", admin: true });
        await conversacion.abrir(i);
        expect(detenerGratis).toHaveBeenCalledWith("g-admin", "pedido desde /voz");
        expect(i.reply).toHaveBeenCalledWith({ content: conversacion.COLGADA, flags: EFIMERO });
        expect(conversacionVoz.obtener("g-admin")).toBeNull();
    });

    test("quien abrió puede pulsar 📞 Colgar dos veces: la primera cuelga y la segunda abre el formulario sin error", async () => {
        detenerGratis.mockImplementation((guildId) => {
            conversacionVoz.cerrar(guildId);
            return true;
        });
        conversacionVoz.registrar("g-doble", { modo: "gratis", abiertaPor: "ana" });
        const primera = interaccion({ guildId: "g-doble" });
        await conversacion.abrir(primera);
        expect(primera.reply).toHaveBeenCalledWith({ content: conversacion.COLGADA, flags: EFIMERO });
        expect(detenerGratis).toHaveBeenCalledTimes(1);

        const segunda = interaccion({ guildId: "g-doble" });
        await conversacion.abrir(segunda);
        expect(detenerGratis).toHaveBeenCalledTimes(1);
        expect(segunda.reply).not.toHaveBeenCalled();
        expect(segunda.showModal).toHaveBeenCalledTimes(1);
    });

    test("una conversación sin abiertaPor no la puede colgar un miembro normal, pero sí un admin", async () => {
        conversacionVoz.registrar("g-sin", { modo: "gratis" });
        const normal = interaccion({ guildId: "g-sin", userId: "luis" });
        await conversacion.abrir(normal);
        expect(normal.reply).toHaveBeenCalledWith({ content: conversacion.AVISO_SOLO_OPENER, flags: EFIMERO });
        expect(detenerGratis).not.toHaveBeenCalled();

        const admin = interaccion({ guildId: "g-sin", userId: "luis", admin: true });
        await conversacion.abrir(admin);
        expect(detenerGratis).toHaveBeenCalledWith("g-sin", "pedido desde /voz");
    });

    test("elegir a quién escucha no da derecho a colgar si no coincide con quien la abrió", async () => {
        conversacionVoz.registrar("g-escucha", { modo: "gratis", abiertaPor: "ana", escuchaA: "bea" });
        const bea = interaccion({ guildId: "g-escucha", userId: "bea" });
        await conversacion.abrir(bea);
        expect(bea.reply).toHaveBeenCalledWith({ content: conversacion.AVISO_SOLO_OPENER, flags: EFIMERO });
        expect(detenerGratis).not.toHaveBeenCalled();
    });
});

describe("empezar la conversación gratis desde el formulario", () => {
    test("con Live desactivado empieza la gratis por turnos escuchando a quien pulsa, sin llamar a Live", async () => {
        process.env.DUENDE_LIVE_MODEL = "desactivado";
        const i = interaccion();
        await conversacion.enviarModal(i);
        expect(i.deferReply).not.toHaveBeenCalled();
        expect(empezar).not.toHaveBeenCalled();
        expect(iniciarGratis).toHaveBeenCalledWith(
            i,
            { usuario: null, personalidadId: null, onTerminada: expect.any(Function) },
            expect.any(Object),
        );
        expect(i.reply.mock.calls[0][0]).toEqual({
            content:
                "💬 Conversación por turnos empezada: escucho a **ana** en su próxima intervención de voz. Púlsame 📞 Colgar en /voz para terminarla (corta tras 5 min sin hablar y a los 30 min como máximo).",
            flags: EFIMERO,
        });
    });

    test("con una persona elegida en el formulario se le pasa al sistema de turnos", async () => {
        process.env.DUENDE_LIVE_MODEL = "0";
        iniciarGratis.mockResolvedValue({ ok: true, usuario: { username: "Bea" } });
        const bea = { id: "u-2", username: "Bea" };
        const i = interaccion({ usuario: bea });
        await conversacion.enviarModal(i);
        expect(iniciarGratis.mock.calls[0][1].usuario).toBe(bea);
        expect(i.reply.mock.calls[0][0].content).toContain("escucho a **Bea**");
    });

    test("si no se puede empezar, muestra el motivo en privado sin tocar Live", async () => {
        process.env.DUENDE_LIVE_MODEL = "desactivado";
        iniciarGratis.mockResolvedValue({ ok: false, aviso: "¡Debes estar en un canal de voz!" });
        const i = interaccion();
        await conversacion.enviarModal(i);
        expect(i.reply).toHaveBeenCalledWith({ content: "¡Debes estar en un canal de voz!", flags: EFIMERO });
        expect(empezar).not.toHaveBeenCalled();
    });

    test("un botón o un modal de un panel viejo siguen funcionando: con Live apagado usan la conversación gratis", async () => {
        process.env.DUENDE_LIVE_MODEL = "desactivado";
        const abre = interaccion({ customId: "voz_conversacion" });
        await voz.handleButton({}, abre);
        expect(abre.showModal.mock.calls[0][0].toJSON().title).toBe("💬 Conversación por turnos");

        const envia = interaccion({ customId: "voz_modal_conversacion" });
        await voz.handleModal({}, envia);
        expect(iniciarGratis).toHaveBeenCalledTimes(1);
        expect(empezar).not.toHaveBeenCalled();
        expect(envia.reply.mock.calls[0][0].content).toContain("💬 Conversación por turnos empezada");
    });
});

describe("empezar desde el formulario en directo", () => {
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
        expect(iniciarGratis).not.toHaveBeenCalled();
        expect(i.channel.send).toHaveBeenCalledWith({
            content:
                "🟢 Conversación en directo empezada en **General**. Solo te contestará si dices «Duende» al hablar. Dile que cuelgue o púlsame 📞 Colgar en /voz para terminarla.",
            allowedMentions: { parse: [] },
        });
    });

    test("enviar el formulario dos veces seguidas en directo solo avisa una vez del inicio", async () => {
        const G2 = "g-directo-doble-inicio";
        empezar.mockImplementationOnce(async () => {
            conversacionVoz.registrar(G2, { modo: "directo", abiertaPor: "ana" });
            return { ok: true, voiceChannel: { name: "General" } };
        });
        const i = interaccion({ guildId: G2 });
        await conversacion.enviarModal(i);
        await conversacion.enviarModal(i);
        expect(empezar).toHaveBeenCalledTimes(1);
        expect(i.channel.send).toHaveBeenCalledTimes(1);
        expect(i.reply).toHaveBeenCalledWith({ content: conversacion.YA_ACTIVA, flags: EFIMERO });
    });

    test("si el canal no deja escribir el aviso de inicio, la conversación en directo sigue", async () => {
        const i = interaccion();
        i.channel.send.mockRejectedValue(new Error("Missing Permissions"));
        await conversacion.enviarModal(i);
        expect(i.editReply.mock.calls[0][0]).toContain("🟢 Conversación en directo empezada");
        await new Promise((r) => setImmediate(r));
        expect(empezar).toHaveBeenCalledTimes(1);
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

    test("si no se puede empezar, se muestra el motivo tal cual y no avisa al canal", async () => {
        empezar.mockResolvedValue({ ok: false, error: "¡Debes estar en un canal de voz!" });
        const i = interaccion();
        await conversacion.enviarModal(i);
        expect(i.editReply).toHaveBeenCalledWith("¡Debes estar en un canal de voz!");
        expect(i.channel.send).not.toHaveBeenCalled();
    });

    test("al terminar avisa en el canal de texto desde el que se pidió, con el motivo si lo hay", async () => {
        const i = interaccion();
        await conversacion.enviarModal(i);
        const onTerminada = empezar.mock.calls[0][1].onTerminada;
        i.channel.send.mockClear();
        onTerminada("pedido por voz");
        expect(i.channel.send).toHaveBeenCalledWith({
            content: "🔴 Conversación en directo terminada (pedido por voz).",
            allowedMentions: { parse: [] },
        });
    });

    test("al terminar sin motivo, el aviso no lleva paréntesis", async () => {
        const i = interaccion();
        await conversacion.enviarModal(i);
        i.channel.send.mockClear();
        empezar.mock.calls[0][1].onTerminada(undefined);
        expect(i.channel.send).toHaveBeenCalledWith({
            content: "🔴 Conversación en directo terminada.",
            allowedMentions: { parse: [] },
        });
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
        i.channel.send.mockClear();
        expect(() => empezar.mock.calls[0][1].onTerminada("x")).not.toThrow();
        await new Promise((r) => setImmediate(r));
        expect(i.channel.send).toHaveBeenCalledTimes(1);
        expect(i.channel.send).toHaveBeenCalledWith(expect.objectContaining({ content: "🔴 Conversación en directo terminada (x)." }));
    });

    test("pulsar 📞 Colgar dos veces en directo solo avisa una vez del fin en el canal", async () => {
        const G2 = "g-directo-doble-colgar";
        empezar.mockImplementationOnce(async () => {
            conversacionVoz.registrar(G2, { modo: "directo", abiertaPor: "ana" });
            return { ok: true, voiceChannel: { name: "General" } };
        });
        const i = interaccion({ guildId: G2 });
        await conversacion.enviarModal(i);
        const onTerminada = empezar.mock.calls[0][1].onTerminada;
        parar.mockImplementation((guildId, motivo) => {
            if (!conversacionVoz.obtener(guildId)) return false;
            conversacionVoz.cerrar(guildId);
            onTerminada(motivo);
            return true;
        });
        i.channel.send.mockClear();
        i.reply.mockClear();
        await conversacion.abrir(i);
        await conversacion.abrir(i);
        expect(parar).toHaveBeenCalledTimes(1);
        expect(i.channel.send).toHaveBeenCalledTimes(1);
        expect(i.channel.send).toHaveBeenCalledWith({
            content: "🔴 Conversación en directo terminada (pedido desde /voz).",
            allowedMentions: { parse: [] },
        });
    });
});

describe("rutas del panel /voz", () => {
    test("voz_conversacion abre el formulario en directo o cuelga, y el envío empieza con sus opciones", async () => {
        const abre = interaccion({ customId: "voz_conversacion" });
        await voz.handleButton({}, abre);
        expect(abre.showModal).toHaveBeenCalledTimes(1);

        const envia = interaccion({ customId: "voz_modal_conversacion", modo: "siempre", tertulia: "si" });
        await voz.handleModal({}, envia);
        expect(empezar).toHaveBeenCalledWith(envia, expect.objectContaining({ soloSiLeLlaman: false, soloEscuchaA: null, tertulia: true }));
        expect(envia.editReply.mock.calls[0][0]).toContain("🟢 Conversación en directo empezada en **General**.");
    });
});

describe("permisos del panel", () => {
    test("otra persona sin el permiso voz no abre el formulario ni cuelga la conversación activa", async () => {
        const guildSettings = require("../src/systems/guildSettings");
        const db = require("../src/core/db");
        const G = "g-conv";
        db.prepare("DELETE FROM command_acl WHERE guildId = ?").run(G);
        db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
        guildSettings.invalidarAjustes(G);
        guildSettings.setCommandAcl(G, "voz", { enabled: false });
        try {
            conversacionVoz.registrar(G, { modo: "gratis", abiertaPor: "ana" });
            const i = interaccion({ customId: "voz_conversacion" });
            await voz.handleButton({}, i);
            expect(i.reply.mock.calls[0][0]).toMatchObject({
                flags: EFIMERO,
                content: expect.stringMatching(/\/voz está deshabilitado/),
            });
            expect(detenerGratis).not.toHaveBeenCalled();
            expect(conversacionVoz.obtener(G)).not.toBeNull();
            expect(i.showModal).not.toHaveBeenCalled();
        } finally {
            db.prepare("DELETE FROM command_acl WHERE guildId = ?").run(G);
            db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
            guildSettings.invalidarAjustes(G);
        }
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
