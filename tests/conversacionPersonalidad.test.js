// 🎭 Personalidad al empezar la conversación de /voz (#716): el formulario deja elegir una personalidad existente
// (como mucho 25, límite de Discord) para esa conversación; vacío o borrada entre abrir y enviar = la del canal.
// Sin Discord, Gemini ni voz reales.
const db = require("../src/core/db");
const liveVoz = require("../src/services/duende/liveVoz");
const conversacion = require("../src/paneles/voz/conversacion");
const conversacionVoz = require("../src/systems/conversacionVoz");
const escucharVoz = require("../src/systems/escucharVoz");
const perfiles = require("../src/systems/duende/perfiles");

const EFIMERO = 64;

let envModelo;
let empezar;
let iniciarGratis;

beforeEach(() => {
    envModelo = process.env.DUENDE_LIVE_MODEL;
    delete process.env.DUENDE_LIVE_MODEL;
    conversacionVoz._reiniciar();
    db.exec("DELETE FROM duende_personalidades; DELETE FROM duende_canales;");
    jest.spyOn(liveVoz, "hayConversacionActiva").mockReturnValue(false);
    empezar = jest.spyOn(liveVoz, "empezarConversacion").mockResolvedValue({ ok: true, voiceChannel: { name: "General" } });
    iniciarGratis = jest.spyOn(escucharVoz, "iniciarConversacion").mockImplementation(async (i, opciones) => ({
        ok: true,
        usuario: { username: "ana" },
        personalidad: opciones.personalidadId ? perfiles.obtenerPersonalidad(opciones.personalidadId) : null,
    }));
    jest.spyOn(escucharVoz, "detener").mockReturnValue(true);
    jest.spyOn(escucharVoz, "estaEscuchando").mockReturnValue(false);
});

afterEach(() => {
    conversacionVoz._reiniciar();
    db.exec("DELETE FROM duende_personalidades; DELETE FROM duende_canales;");
    jest.restoreAllMocks();
    if (envModelo === undefined) delete process.env.DUENDE_LIVE_MODEL;
    else process.env.DUENDE_LIVE_MODEL = envModelo;
});

function interaccion({ guildId = "g-conv", channelId = "texto-1", personalidad = null } = {}) {
    const canal = { id: channelId, isTextBased: () => true, send: jest.fn(async () => {}) };
    return {
        client: { channels: { fetch: jest.fn(async () => null) } },
        guildId,
        channelId,
        channel: canal,
        customId: "",
        user: { id: "ana", username: "ana", tag: "ana#0001" },
        member: {
            displayName: "ana",
            permissions: { has: () => false },
            voice: { channel: { id: "voz-1", name: "Sala", permissionsFor: () => ({ has: () => true }) } },
            roles: { cache: new Map() },
        },
        memberPermissions: { has: () => false },
        fields: {
            getStringSelectValues: jest.fn((campo) => {
                if (campo === "personalidad") return personalidad ? [personalidad] : [];
                if (campo === "modo") return ["mencion"];
                if (campo === "tertulia") return ["no"];
                return [];
            }),
            getSelectedUsers: jest.fn(() => new Map()),
        },
        reply: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
    };
}

const campos = (modal) => modal.toJSON().components.map((c) => c.component);

describe("formulario de personalidad (#716)", () => {
    test("gratis y directo ofrecen las personalidades existentes, opcionales (vacío = la del canal)", () => {
        perfiles.guardarPersonalidad({ id: "pirata", title: "Pirata", systemInstructions: "Habla como pirata." });
        perfiles.guardarPersonalidad({ id: "seria", title: "Seria", systemInstructions: "Formal." });
        for (const modal of [conversacion.modalConversacionGratis(), conversacion.modalConversacion()]) {
            const etiquetas = modal.toJSON().components;
            expect(etiquetas.length).toBeLessThanOrEqual(5);
            const selector = campos(modal).find((c) => c.custom_id === conversacion.CAMPO_PERSONALIDAD);
            expect(selector).toMatchObject({ type: 3, required: false });
            expect(selector.placeholder).toMatch(/La del canal/);
            expect(selector.options.map((o) => o.value)).toEqual(["pirata", "seria"]);
            expect(selector.options.map((o) => o.label)).toEqual(["Pirata", "Seria"]);
            expect(new Set(campos(modal).map((c) => c.custom_id)).size).toBe(campos(modal).length);
        }
        expect(conversacion.modalConversacionGratis().toJSON().components).toHaveLength(2);
        expect(conversacion.modalConversacion().toJSON().components).toHaveLength(4);
    });

    test("con más de 25 personalidades ofrece solo 25 y el modal sigue dentro de los límites", () => {
        for (let i = 0; i < 30; i++) {
            perfiles.guardarPersonalidad({ id: `p-${i}`, title: `Personalidad ${i}`, systemInstructions: "x" });
        }
        for (const modal of [conversacion.modalConversacionGratis(), conversacion.modalConversacion()]) {
            const selector = campos(modal).find((c) => c.custom_id === conversacion.CAMPO_PERSONALIDAD);
            expect(selector.options).toHaveLength(25);
            expect(selector.options.map((o) => o.value)).toEqual(Array.from({ length: 25 }, (_, i) => `p-${i}`));
            expect(selector.options.some((o) => o.value === "p-25")).toBe(false);
            expect(selector.options.every((o) => o.label.length <= 100 && o.value.length <= 100)).toBe(true);
            expect(modal.toJSON().components.length).toBeLessThanOrEqual(5);
        }
    });
});

describe("empezar conversación con personalidad (#716)", () => {
    test("en directo pasa la personalidad elegida y la dice en el aviso público y privado", async () => {
        process.env.DUENDE_LIVE_MODEL = "gemini-3.8-live";
        perfiles.guardarPersonalidad({ id: "pirata", title: "Pirata", systemInstructions: "Habla como pirata." });
        perfiles.guardarPersonalidad({ id: "canal", title: "Canal", systemInstructions: "Eres del canal." });
        perfiles.asignarPersonalidadCanal("texto-1", "canal");
        const i = interaccion({ personalidad: "pirata" });
        await conversacion.enviarModal(i);
        expect(empezar).toHaveBeenCalledWith(i, expect.objectContaining({ personalidadId: "pirata" }));
        const aviso = i.editReply.mock.calls[0][0];
        expect(aviso).toContain("🎭 Personalidad: **Pirata**.");
        expect(i.channel.send).toHaveBeenCalledWith({
            content: expect.stringContaining("🎭 Personalidad: **Pirata**."),
            allowedMentions: { parse: [] },
        });
        expect(perfiles.personalidadDeCanal("texto-1")).toBe("canal");
    });

    test("en directo sin elegir usa la del canal y no la nombra", async () => {
        process.env.DUENDE_LIVE_MODEL = "gemini-3.8-live";
        perfiles.guardarPersonalidad({ id: "pirata", title: "Pirata", systemInstructions: "Habla como pirata." });
        perfiles.asignarPersonalidadCanal("texto-1", "pirata");
        const i = interaccion();
        await conversacion.enviarModal(i);
        expect(empezar).toHaveBeenCalledWith(i, expect.objectContaining({ personalidadId: null }));
        expect(i.editReply.mock.calls[0][0]).not.toMatch(/Personalidad:/);
        expect(perfiles.personalidadDeCanal("texto-1")).toBe("pirata");
    });

    test("en gratis pasa la personalidad elegida sin cambiar la del canal y la dice en la respuesta inicial", async () => {
        process.env.DUENDE_LIVE_MODEL = "desactivado";
        perfiles.guardarPersonalidad({ id: "pirata", title: "Pirata", systemInstructions: "Habla como pirata." });
        perfiles.guardarPersonalidad({ id: "canal", title: "Canal", systemInstructions: "Eres del canal." });
        perfiles.asignarPersonalidadCanal("texto-1", "canal");
        const i = interaccion({ personalidad: "pirata" });
        await conversacion.enviarModal(i);
        expect(iniciarGratis.mock.calls[0][1]).toMatchObject({ personalidadId: "pirata" });
        expect(i.reply.mock.calls[0][0]).toEqual({
            content: expect.stringContaining("🎭 Personalidad: **Pirata**."),
            flags: EFIMERO,
        });
        expect(perfiles.personalidadDeCanal("texto-1")).toBe("canal");
    });

    test("personalidad borrada entre abrir y enviar: cae a la del canal en ambos modos y no la nombra", async () => {
        perfiles.guardarPersonalidad({ id: "borrada", title: "Borrada", systemInstructions: "x" });
        expect(
            campos(conversacion.modalConversacionGratis())
                .find((c) => c.custom_id === conversacion.CAMPO_PERSONALIDAD)
                .options.map((o) => o.value),
        ).toEqual(["borrada"]);
        perfiles.borrarPersonalidad("borrada");

        process.env.DUENDE_LIVE_MODEL = "desactivado";
        const gratis = interaccion({ personalidad: "borrada" });
        await conversacion.enviarModal(gratis);
        expect(iniciarGratis.mock.calls[0][1].personalidadId).toBeNull();
        expect(gratis.reply.mock.calls[0][0].content).not.toMatch(/Personalidad:/);

        process.env.DUENDE_LIVE_MODEL = "gemini-3.8-live";
        const directo = interaccion({ personalidad: "borrada" });
        await conversacion.enviarModal(directo);
        expect(empezar.mock.calls[0][1].personalidadId).toBeNull();
        expect(directo.editReply.mock.calls[0][0]).not.toMatch(/Personalidad:/);
    });

    test("la elección solo vale para esa conversación: el chat escrito sigue con la personalidad del canal", () => {
        const { construirInstrucciones } = require("../src/services/duende/chat/contexto");
        perfiles.guardarPersonalidad({ id: "pirata", title: "Pirata", systemInstructions: "Eres pirata." });
        perfiles.guardarPersonalidad({ id: "canal", title: "Canal", systemInstructions: "Eres del canal." });
        perfiles.asignarPersonalidadCanal("texto-1", "canal");
        const i = (pedida) => ({
            guildId: "g-conv",
            options: { getString: (nombre) => (nombre === "personality" ? pedida : null) },
        });
        expect(construirInstrucciones(i(null), "texto-1", "ana").instrucciones).toContain("Eres del canal.");
        expect(construirInstrucciones(i("pirata"), "texto-1", "ana").instrucciones).toContain("Eres pirata.");
        expect(construirInstrucciones(i("borrada"), "texto-1", "ana").instrucciones).toContain("Eres del canal.");
        expect(perfiles.personalidadDeCanal("texto-1")).toBe("canal");
    });
});
