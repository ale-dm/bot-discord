// 💬 Conversación gratis por turnos del panel /voz (#713): un solo botón 💬 Conversación / 📞 Colgar, Vosk local
// (simulado), chat del Duende (simulado) y voz (simulada), cortes de 5 min sin hablar y 30 min como máximo,
// elegir a otra persona, colgar a mitad de una respuesta y casos de fallo/ocupado. Sin Discord ni APIs reales.
process.env.DUENDE_LIVE_MODEL = "desactivado";

jest.mock("@discordjs/voice", () => ({
    ...jest.requireActual("@discordjs/voice"),
    getVoiceConnection: jest.fn(() => null),
}));
jest.mock("../src/services/stt", () => ({ listenAndTranscribe: jest.fn() }));
jest.mock("../src/services/duende/chat/hablar", () => ({ hablar: jest.fn() }));
jest.mock("../src/services/duende/voz", () => ({ detenerVoz: jest.fn() }));
jest.mock("../src/services/duende/liveVoz", () => ({
    ...jest.requireActual("../src/services/duende/liveVoz"),
    empezarConversacion: jest.fn().mockResolvedValue({ ok: true, voiceChannel: { name: "Sala" } }),
}));

const voice = require("@discordjs/voice");
const db = require("../src/core/db");
const stt = require("../src/services/stt");
const { hablar } = require("../src/services/duende/chat/hablar");
const { detenerVoz } = require("../src/services/duende/voz");
const liveVoz = require("../src/services/duende/liveVoz");
const presencia = require("../src/systems/presencia");
const ocupacion = require("../src/systems/ocupacion");
const conectarVoz = require("../src/systems/conectarVoz");
const ttsRevision = require("../src/systems/ttsRevision");
const guildSettings = require("../src/systems/guildSettings");
const conversacionVoz = require("../src/systems/conversacionVoz");
const escucharVoz = require("../src/systems/escucharVoz");
const perfiles = require("../src/systems/duende/perfiles");
const { pantallaPanel } = require("../src/paneles/voz/panel");
const voz = require("../src/commands/voz/voz");

const G = "g-conversacion-gratis";
const EFIMERO = 64;
const CLIENTE = { id: "bot" };
const CANAL_VOZ = { id: "voz-1", name: "Sala" };

function miembro(id, canalId = CANAL_VOZ.id, nombre = id) {
    return { id, displayName: nombre, voice: canalId === "sin-voz" ? undefined : { channelId: canalId } };
}

function interaccion({
    userId = "ana",
    username = userId,
    enCanal = true,
    usuarioElegido = null,
    personalidad = null,
    miembros = {},
    textoCanal = null,
    customId = "",
    sinPermisos = false,
} = {}) {
    const yo = { id: userId, username, tag: `${username}#0001` };
    const tuMiembro = miembro(userId, enCanal ? CANAL_VOZ.id : null);
    const canal = textoCanal ?? { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
    const canalVoz = sinPermisos
        ? { ...CANAL_VOZ, permissionsFor: () => ({ has: (p) => p === "Connect" }) }
        : { ...CANAL_VOZ, permissionsFor: () => ({ has: () => true }) };
    return {
        client: CLIENTE,
        guildId: G,
        guild: {
            id: G,
            members: {
                me: { id: "bot" },
                fetch: jest.fn(async (id) => {
                    if (id === userId) return tuMiembro;
                    if (miembros[id] !== undefined) {
                        if (miembros[id] instanceof Error) throw miembros[id];
                        return miembros[id];
                    }
                    throw new Error("Unknown Member");
                }),
            },
        },
        channelId: canal.id ?? "texto-1",
        channel: canal,
        customId,
        member: {
            id: userId,
            displayName: username,
            voice: { channel: enCanal ? canalVoz : null },
            permissions: { has: () => false },
            roles: { cache: new Map() },
        },
        memberPermissions: { has: () => false },
        user: yo,
        fields: {
            getStringSelectValues: jest.fn((campo) => (campo === "personalidad" && personalidad ? [personalidad] : [])),
            getSelectedUsers: jest.fn(() => (usuarioElegido ? new Map([[usuarioElegido.id, usuarioElegido]]) : new Map())),
        },
        reply: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
    };
}

const turnos = () => stt.listenAndTranscribe.mock.calls;
const ultimoCallback = () => turnos().at(-1)[4];
const asentar = async () => {
    await Promise.resolve();
    await new Promise((resolve) => setImmediate(resolve));
};
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const boton = (guildId = G) =>
    json(pantallaPanel(guildId, { liveDesactivado: () => true }))
        .components[0].components.filter((c) => c.type === 1)
        .flatMap((f) => f.components)
        .find((b) => b.custom_id === "voz_conversacion");

beforeEach(() => {
    voice.getVoiceConnection.mockReset().mockReturnValue(null);
    stt.listenAndTranscribe.mockReset().mockResolvedValue(undefined);
    hablar.mockReset().mockResolvedValue(undefined);
    detenerVoz.mockReset();
    liveVoz.empezarConversacion.mockClear();
    escucharVoz._reiniciar();
    conversacionVoz._reiniciar();
    presencia.desconectar(G);
    db.prepare("DELETE FROM comandos_uso WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM command_acl WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM duende_canales WHERE channel_id LIKE 'texto-716%'").run();
    db.prepare("DELETE FROM duende_personalidades WHERE id LIKE '716-%'").run();
    guildSettings.invalidarAjustes(G);
});

afterEach(() => {
    escucharVoz._reiniciar();
    conversacionVoz._reiniciar();
    presencia.desconectar(G);
    jest.useRealTimers();
    jest.restoreAllMocks();
});

async function empezar(i = interaccion()) {
    await voz.handleModal({}, { ...i, customId: "voz_modal_conversacion" });
    return i;
}

describe("botón único 💬 Conversación en modo gratis", () => {
    test("abre el formulario por turnos, no llama a Gemini Live y guarda quién la abrió", async () => {
        const botonPanel = boton();
        expect(botonPanel.label).toBe("💬 Conversación");
        expect(botonPanel.style).toBe(1);

        const i = interaccion({ customId: "voz_conversacion" });
        await voz.handleButton({}, i);
        expect(i.showModal).toHaveBeenCalledTimes(1);
        const modal = i.showModal.mock.calls[0][0].toJSON();
        expect(modal.title).toBe("💬 Conversación por turnos");
        expect(modal.components[0].component).toMatchObject({ custom_id: "usuario", min_values: 0, max_values: 1 });

        const envio = await empezar();
        expect(envio.reply.mock.calls[0][0]).toMatchObject({
            flags: EFIMERO,
            content: expect.stringContaining("💬 Conversación por turnos empezada: escucho a **ana**"),
        });
        expect(liveVoz.empezarConversacion).not.toHaveBeenCalled();
        expect(turnos()).toHaveLength(1);
        const [, guildId, canalId, userId, , opciones] = turnos()[0];
        expect([guildId, canalId, userId]).toEqual([G, CANAL_VOZ.id, "ana"]);
        expect(opciones.signal).toBeInstanceOf(AbortSignal);
        expect(opciones.timeoutMs).toBeGreaterThan(290000);
        expect(opciones.timeoutMs).toBeLessThanOrEqual(300000);
        expect(conversacionVoz.obtener(G)).toMatchObject({
            modo: "gratis",
            abiertaPor: "ana",
            abiertaPorNombre: "ana",
            canalId: CANAL_VOZ.id,
            canalTextoId: "texto-1",
            escuchaA: "ana",
        });
        expect(ocupacion.ocupado(G, "conversacion")).toBe(true);
        expect(escucharVoz.estaEscuchando(G)).toBe(true);
        expect(boton().label).toBe("📞 Colgar");
    });

    test("se puede elegir a otra persona de tu canal, como hacía 👂 Escuchar a…, y se guarda a quién escucha", async () => {
        const bea = { id: "bea", username: "bea", tag: "bea#0002" };
        const i = interaccion({ usuarioElegido: bea, miembros: { bea: miembro("bea") } });
        await empezar(i);
        expect(turnos()[0][3]).toBe("bea");
        expect(conversacionVoz.obtener(G)).toMatchObject({ abiertaPor: "ana", escuchaA: "bea" });
    });

    test("con una personalidad elegida la usa en el chat y en el aviso, sin cambiar la del canal (#716)", async () => {
        perfiles.guardarPersonalidad({ id: "716-pirata", title: "Pirata", systemInstructions: "Habla como pirata." });
        perfiles.guardarPersonalidad({ id: "716-canal", title: "Del canal", systemInstructions: "Eres del canal." });
        perfiles.asignarPersonalidadCanal("texto-716", "716-canal");
        const canal = { id: "texto-716", isTextBased: () => true, send: jest.fn(async () => {}) };
        const i = interaccion({ personalidad: "716-pirata", textoCanal: canal });
        await empezar(i);
        expect(i.reply.mock.calls[0][0].content).toContain("🎭 Personalidad: **Pirata**.");
        expect(canal.send).toHaveBeenCalledWith({
            content: expect.stringContaining("🎭 Personalidad: **Pirata**."),
            allowedMentions: { parse: [] },
        });
        await ultimoCallback()("hola", { guild: { id: G }, user: { id: "ana" }, member: miembro("ana") });
        const interaccionVoz = hablar.mock.calls[0][1];
        expect(interaccionVoz.options.getString("personality")).toBe("716-pirata");
        expect(interaccionVoz.personalidadId).toBe("716-pirata");
        expect(interaccionVoz.channelId).toBe("texto-716");
        expect(perfiles.personalidadDeCanal("texto-716")).toBe("716-canal");
    });

    test("sin personalidad elegida la conversación gratis sigue con la del canal y no la nombra (#716)", async () => {
        perfiles.guardarPersonalidad({ id: "716-canal", title: "Del canal", systemInstructions: "Eres del canal." });
        perfiles.asignarPersonalidadCanal("texto-716", "716-canal");
        const canal = { id: "texto-716", isTextBased: () => true, send: jest.fn(async () => {}) };
        const i = interaccion({ textoCanal: canal });
        await empezar(i);
        expect(i.reply.mock.calls[0][0].content).not.toMatch(/Personalidad:/);
        expect(canal.send).toHaveBeenCalledWith({
            content: expect.not.stringMatching(/Personalidad:/),
            allowedMentions: { parse: [] },
        });
        await ultimoCallback()("hola", { guild: { id: G }, user: { id: "ana" }, member: miembro("ana") });
        expect(hablar.mock.calls[0][1].options.getString("personality")).toBeNull();
    });

    test("si la persona elegida está en otro canal, avisa y no escucha", async () => {
        const dan = { id: "dan", username: "dan", tag: "dan#0004" };
        const i = interaccion({ usuarioElegido: dan, miembros: { dan: miembro("dan", "otro-canal") } });
        await empezar(i);
        expect(i.reply.mock.calls[0][0].content).toMatch(/mismo canal de voz/);
        expect(turnos()).toHaveLength(0);
        expect(conversacionVoz.obtener(G)).toBeNull();
    });
});

describe("pulsar dos veces y otra persona", () => {
    test("enviar el formulario dos veces seguidas no deja dos conversaciones", async () => {
        await empezar();
        const segunda = await empezar();
        expect(segunda.reply.mock.calls[0][0]).toMatchObject({
            flags: EFIMERO,
            content: expect.stringMatching(/Ya hay una conversación por turnos con \*\*ana\*\*/),
        });
        expect(turnos()).toHaveLength(1);
        expect(conversacionVoz.obtener(G).abiertaPor).toBe("ana");
    });

    test("otra persona con permiso no sustituye la conversación en marcha ni cambia quién la abrió", async () => {
        await empezar();
        const luis = interaccion({ userId: "luis", miembros: { luis: miembro("luis") } });
        await empezar(luis);
        expect(luis.reply.mock.calls[0][0].content).toMatch(/Ya hay una conversación por turnos con \*\*ana\*\*/);
        expect(turnos()).toHaveLength(1);
        expect(conversacionVoz.obtener(G)).toMatchObject({ abiertaPor: "ana", escuchaA: "ana" });
    });

    test("sin el permiso voz no abre el formulario ni colgar", async () => {
        guildSettings.setCommandAcl(G, "voz", { enabled: false });
        const i = interaccion({ customId: "voz_conversacion" });
        await voz.handleButton({}, i);
        expect(i.reply.mock.calls[0][0].content).toMatch(/\/voz está deshabilitado/);
        expect(i.showModal).not.toHaveBeenCalled();
        expect(turnos()).toHaveLength(0);
    });
});

describe("colgar y cortes de tiempo", () => {
    test("📞 Colgar corta la escucha, libera la sala y el panel vuelve a 💬 Conversación", async () => {
        await empezar();
        const opciones = turnos()[0][5];
        const colgar = interaccion({ customId: "voz_conversacion" });
        await voz.handleButton({}, colgar);
        expect(colgar.reply).toHaveBeenCalledWith({ content: "🔴 Conversación terminada.", flags: EFIMERO });
        expect(opciones.signal.aborted).toBe(true);
        expect(detenerVoz).toHaveBeenCalledWith(G);
        expect(escucharVoz.estaEscuchando(G)).toBe(false);
        expect(conversacionVoz.obtener(G)).toBeNull();
        expect(ocupacion.ocupado(G, "conversacion")).toBe(false);
        expect(boton().label).toBe("💬 Conversación");
        expect(turnos()).toHaveLength(1);
    });

    test("colgar a mitad de una respuesta cancela la interacción y no vuelve a escuchar", async () => {
        let resolver;
        hablar.mockReturnValue(
            new Promise((resolve) => {
                resolver = resolve;
            }),
        );
        await empezar();
        const respuesta = ultimoCallback()("hola duende", { guild: { id: G }, user: { id: "ana" }, member: { id: "ana" } });
        await asentar();
        expect(hablar).toHaveBeenCalledTimes(1);
        const interaccionVoz = hablar.mock.calls[0][1];
        expect(interaccionVoz.cancelado()).toBe(false);

        const colgar = interaccion({ customId: "voz_conversacion" });
        await voz.handleButton({}, colgar);
        expect(colgar.reply.mock.calls[0][0].content).toBe("🔴 Conversación terminada.");
        expect(interaccionVoz.cancelado()).toBe(true);
        expect(detenerVoz).toHaveBeenCalledWith(G);
        expect(conversacionVoz.obtener(G)).toBeNull();

        resolver();
        await respuesta;
        expect(turnos()).toHaveLength(1);
        expect(conversacionVoz.obtener(G)).toBeNull();
    });

    test("corta tras 5 minutos sin hablar, no a los 60 s", async () => {
        jest.useFakeTimers();
        stt.listenAndTranscribe.mockImplementation((...args) => {
            const opciones = args[5];
            setTimeout(() => opciones.alAbandonar?.("tiempo"), opciones.timeoutMs);
            return Promise.resolve();
        });
        const onTerminada = jest.fn();
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        const r = await escucharVoz.iniciarConversacion(interaccion({ textoCanal: canal }), { onTerminada });
        expect(r.ok).toBe(true);
        expect(escucharVoz.estaEscuchando(G)).toBe(true);

        jest.advanceTimersByTime(60 * 1000);
        expect(escucharVoz.estaEscuchando(G)).toBe(true);

        jest.advanceTimersByTime(4 * 60 * 1000);
        expect(escucharVoz.estaEscuchando(G)).toBe(false);
        expect(conversacionVoz.obtener(G)).toBeNull();
        expect(onTerminada).toHaveBeenCalledWith("5 min sin hablar");
        expect(canal.send).toHaveBeenLastCalledWith({
            content: "🔴 Conversación por turnos terminada (5 min sin hablar).",
            allowedMentions: { parse: [] },
        });
    });

    test("corta a los 30 minutos como máximo aunque nadie deje de hablar", async () => {
        jest.useFakeTimers();
        const onTerminada = jest.fn();
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        const i = interaccion({ textoCanal: canal });
        const r = await escucharVoz.iniciarConversacion(i, { onTerminada });
        expect(r.ok).toBe(true);
        const opciones = turnos()[0][5];

        jest.advanceTimersByTime(30 * 60 * 1000);
        expect(escucharVoz.estaEscuchando(G)).toBe(false);
        expect(conversacionVoz.obtener(G)).toBeNull();
        expect(opciones.signal.aborted).toBe(true);
        expect(onTerminada).toHaveBeenCalledWith("tope de 30 min de duración");
        expect(canal.send).toHaveBeenLastCalledWith({
            content: "🔴 Conversación por turnos terminada (tope de 30 min de duración).",
            allowedMentions: { parse: [] },
        });
    });

    test("colgar dos veces solo avisa una vez del fin de la conversación", async () => {
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        await empezar(interaccion({ textoCanal: canal }));
        canal.send.mockClear();
        expect(escucharVoz.detener(G)).toBe(true);
        expect(escucharVoz.detener(G)).toBe(false);
        await asentar();
        expect(canal.send).toHaveBeenCalledTimes(1);
        expect(canal.send).toHaveBeenCalledWith({
            content: "🔴 Conversación por turnos terminada (pedido desde /voz).",
            allowedMentions: { parse: [] },
        });
    });

    test("el aviso de inicio dice a quién escucha, sanea el nombre y no menciona a nadie", async () => {
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        const raro = { id: "raro", username: "**ana** <@123> @everyone", tag: "raro#0001" };
        await empezar(interaccion({ textoCanal: canal, usuarioElegido: raro, miembros: { raro: miembro("raro", CANAL_VOZ.id, "raro") } }));
        expect(canal.send).toHaveBeenCalledTimes(1);
        const aviso = canal.send.mock.calls[0][0];
        expect(aviso.allowedMentions).toEqual({ parse: [] });
        expect(aviso.content).toBe(
            "💬 Conversación por turnos empezada: escucho a **ana** en su próxima intervención de voz. Púlsame 📞 Colgar en /voz para terminarla (corta tras 5 min sin hablar y a los 30 min como máximo).",
        );
        expect(aviso.content).not.toContain("<@123>");
        expect(aviso.content).not.toContain("@everyone");
    });

    test("enviar el formulario dos veces seguidas solo avisa una vez del inicio", async () => {
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        await empezar(interaccion({ textoCanal: canal }));
        await empezar(interaccion({ textoCanal: canal }));
        expect(canal.send).toHaveBeenCalledTimes(1);
        expect(turnos()).toHaveLength(1);
    });

    test("si no se puede avisar del inicio o del fin en el canal, la conversación sigue funcionando", async () => {
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn().mockRejectedValue(new Error("Missing Access")) };
        const i = interaccion({ textoCanal: canal });
        const r = await escucharVoz.iniciarConversacion(i);
        expect(r.ok).toBe(true);
        await asentar();
        expect(escucharVoz.estaEscuchando(G)).toBe(true);
        expect(escucharVoz.detener(G)).toBe(true);
        await asentar();
        expect(escucharVoz.estaEscuchando(G)).toBe(false);
        expect(conversacionVoz.obtener(G)).toBeNull();
        expect(canal.send).toHaveBeenCalledTimes(2);
    });

    test("si no se puede empezar, no se avisa en el canal", async () => {
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        const i = interaccion({ enCanal: false, textoCanal: canal });
        await empezar(i);
        expect(i.reply.mock.calls[0][0].content).toBe("¡Debes estar en un canal de voz!");
        expect(canal.send).not.toHaveBeenCalled();
    });
});

describe("fallos del reconocimiento, del chat y de la voz", () => {
    test("una transcripción vacía (sin modelo de Vosk, tos o ruido) avisa la primera vez y vuelve a escuchar sin renovar los 5 min", async () => {
        jest.useFakeTimers();
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        await empezar(interaccion({ textoCanal: canal }));
        expect(turnos()).toHaveLength(1);
        const primero = turnos()[0][5].timeoutMs;
        expect(primero).toBeGreaterThan(290000);
        expect(escucharVoz.estaEscuchando(G)).toBe(true);

        jest.advanceTimersByTime(60 * 1000);
        await ultimoCallback()(null, { guild: { id: G }, user: { id: "ana" } });
        expect(canal.send).toHaveBeenCalledTimes(2); // aviso de inicio + no entendido
        expect(canal.send).toHaveBeenCalledWith({
            content: expect.stringContaining("💬 Conversación por turnos empezada: escucho a **ana**"),
            allowedMentions: { parse: [] },
        });
        expect(canal.send).toHaveBeenCalledWith(
            "No pude entender el audio. Habla 2-4s más cerca del micro y deja 1-2s de silencio al final.",
        );
        expect(hablar).not.toHaveBeenCalled();
        expect(turnos()).toHaveLength(2);
        expect(escucharVoz.estaEscuchando(G)).toBe(true);
        expect(conversacionVoz.obtener(G)).not.toBeNull();
        const segundo = turnos()[1][5].timeoutMs;
        expect(segundo).toBeLessThan(primero);
        expect(segundo).toBeGreaterThan(230000);
        expect(segundo).toBeLessThanOrEqual(240000);

        await ultimoCallback()("   ", { guild: { id: G }, user: { id: "ana" } });
        expect(turnos()).toHaveLength(3);
        expect(canal.send).toHaveBeenCalledTimes(2); // no repite el aviso de no entendido
        expect(escucharVoz.estaEscuchando(G)).toBe(true);
    });

    test("un fallo de escucha no corta como «5 min sin hablar»: re-arma si la conexión sigue viva y se rinde tras varios fallos seguidos", async () => {
        const conexion = { state: { status: "ready" }, destroy: jest.fn() };
        voice.getVoiceConnection.mockReturnValue(conexion);
        const onTerminada = jest.fn();
        await escucharVoz.iniciarConversacion(interaccion(), { onTerminada });
        expect(turnos()).toHaveLength(1);

        turnos()[0][5].alAbandonar("error");
        expect(turnos()).toHaveLength(2);
        expect(escucharVoz.estaEscuchando(G)).toBe(true);
        expect(onTerminada).not.toHaveBeenCalled();

        turnos()[1][5].alAbandonar("duplicada");
        expect(turnos()).toHaveLength(3);
        expect(escucharVoz.estaEscuchando(G)).toBe(true);
        expect(onTerminada).not.toHaveBeenCalled();

        turnos()[2][5].alAbandonar("error");
        expect(escucharVoz.estaEscuchando(G)).toBe(false);
        expect(conversacionVoz.obtener(G)).toBeNull();
        expect(onTerminada).toHaveBeenCalledWith(escucharVoz.MOTIVO_FALLOS);
        expect(onTerminada.mock.calls[0][0]).not.toMatch(/5 min/);
    });

    test("un fallo de escucha con la conexión ya cerrada termina sin anunciar «5 min sin hablar» y avisa del fin", async () => {
        const onTerminada = jest.fn();
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        await escucharVoz.iniciarConversacion(interaccion({ textoCanal: canal }), { onTerminada });
        canal.send.mockClear();
        turnos()[0][5].alAbandonar("error");
        expect(escucharVoz.estaEscuchando(G)).toBe(false);
        expect(conversacionVoz.obtener(G)).toBeNull();
        expect(onTerminada).toHaveBeenCalledWith(escucharVoz.MOTIVO_SIN_CONEXION);
        expect(onTerminada.mock.calls[0][0]).not.toMatch(/5 min/);
        expect(canal.send).toHaveBeenCalledWith({
            content: `🔴 Conversación por turnos terminada (${escucharVoz.MOTIVO_SIN_CONEXION}).`,
            allowedMentions: { parse: [] },
        });
    });

    test("si el chat falla, la conversación se termina, libera la sala y avisa del fin", async () => {
        hablar.mockRejectedValueOnce(new Error("chat caído"));
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        await empezar(interaccion({ textoCanal: canal }));
        canal.send.mockClear();
        await ultimoCallback()("hola", { guild: { id: G }, user: { id: "ana" } });
        expect(turnos()).toHaveLength(1);
        expect(escucharVoz.estaEscuchando(G)).toBe(false);
        expect(conversacionVoz.obtener(G)).toBeNull();
        expect(ocupacion.ocupado(G, "conversacion")).toBe(false);
        expect(canal.send).toHaveBeenCalledWith({
            content: "🔴 Conversación por turnos terminada (error al responder).",
            allowedMentions: { parse: [] },
        });
    });

    test("si el chat no responde nunca, el tope de 30 minutos corta igual y no se re-arma después", async () => {
        jest.useFakeTimers();
        let resolver;
        hablar.mockReturnValue(
            new Promise((resolve) => {
                resolver = resolve;
            }),
        );
        const onTerminada = jest.fn();
        const i = interaccion();
        await escucharVoz.iniciarConversacion(i, { onTerminada });
        const pendiente = ultimoCallback()("hola", { guild: { id: G }, user: { id: "ana" } });
        expect(hablar).toHaveBeenCalledTimes(1);

        jest.advanceTimersByTime(30 * 60 * 1000);
        expect(escucharVoz.estaEscuchando(G)).toBe(false);
        expect(onTerminada).toHaveBeenCalledWith("tope de 30 min de duración");
        resolver();
        await pendiente;
        expect(turnos()).toHaveLength(1);
    });

    test("si Edge TTS falla y la respuesta sale por texto, la conversación sigue y se re-arma", async () => {
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        hablar.mockImplementation(async (cliente, interaccionVoz) => {
            await interaccionVoz.channel.send({ content: "🗣️ respuesta" });
        });
        await empezar(interaccion({ textoCanal: canal }));
        await ultimoCallback()("hola", { guild: { id: G }, user: { id: "ana" } });
        expect(canal.send).toHaveBeenCalledWith({ content: "🗣️ respuesta" });
        expect(turnos()).toHaveLength(2);
        expect(escucharVoz.estaEscuchando(G)).toBe(true);
        expect(conversacionVoz.obtener(G)).not.toBeNull();
    });

    test("si no hay modelo de Vosk y el STT falla al empezar, se registra y se libera la conversación", async () => {
        stt.listenAndTranscribe.mockRejectedValueOnce(new Error("sin conexión de voz"));
        const i = await empezar();
        await asentar();
        expect(i.reply).toHaveBeenCalledTimes(1);
        expect(escucharVoz.estaEscuchando(G)).toBe(false);
        expect(conversacionVoz.obtener(G)).toBeNull();
    });
});

describe("bot ocupado, sin canal o sin permisos", () => {
    test("con el bot de guardia, leyendo, con un sonido, en otra conversación o en otro canal avisa sin escuchar", async () => {
        const casos = [
            [{ spy: "guardia", valor: { guardia: { porUserId: "ana" }, canalNombre: "Sala" } }, /de guardia/],
            [{ ocupado: "tts" }, /leyendo por \/voz/],
            [{ ocupado: "sonidos" }, /suena un sonido/],
            [{ estado: "directo" }, /conversación de voz en marcha/],
            [{ presencia: { canalId: "otro", canalNombre: "Otra" } }, /estoy en \*\*Otra\*\* por \/voz/],
        ];
        for (const [estado, esperado] of casos) {
            const espiaPresencia = jest.spyOn(presencia, "actual");
            const espiaOcupacion = jest.spyOn(ocupacion, "ocupado").mockImplementation((g, nombre) => nombre === estado.ocupado);
            if (estado.spy === "guardia") {
                espiaPresencia.mockReturnValue(estado.valor);
                jest.spyOn(presencia, "avisoGuardia").mockReturnValue("🛡️ Estoy de guardia en **Sala**.");
            } else if (estado.presencia) {
                espiaPresencia.mockReturnValue(estado.presencia);
            } else if (estado.estado) {
                conversacionVoz.registrar(G, { modo: estado.estado, abiertaPor: "otra" });
                espiaOcupacion.mockRestore();
            } else {
                espiaPresencia.mockReturnValue(null);
            }
            const i = interaccion();
            await empezar(i);
            expect(i.reply.mock.calls[0][0].flags).toBe(EFIMERO);
            expect(i.reply.mock.calls[0][0].content).toMatch(esperado);
            expect(turnos()).toHaveLength(0);
            conversacionVoz._reiniciar();
            espiaPresencia.mockRestore();
            espiaOcupacion.mockRestore();
            jest.restoreAllMocks();
            escucharVoz._reiniciar();
        }
    });

    test("sin estar en un canal de voz no se empieza", async () => {
        const i = interaccion({ enCanal: false });
        await empezar(i);
        expect(i.reply.mock.calls[0][0]).toEqual({ content: "¡Debes estar en un canal de voz!", flags: EFIMERO });
        expect(turnos()).toHaveLength(0);
    });

    test("si al bot le falta Speak en el canal no se empieza", async () => {
        const i = interaccion({ sinPermisos: true });
        await empezar(i);
        expect(i.reply.mock.calls[0][0]).toEqual({
            content: "Me faltan permisos para conectar o hablar en ese canal.",
            flags: EFIMERO,
        });
        expect(turnos()).toHaveLength(0);
    });

    test("mientras dura, /voz Salir y las lecturas externas siguen bloqueados", async () => {
        await empezar();
        const salir = conectarVoz.salir(G, {
            presencia: { actual: () => null, esDePresencia: () => false },
            ocupacion,
            getConnection: () => ({ destroy: jest.fn() }),
        });
        expect(salir.ok).toBe(false);
        expect(salir.aviso).toMatch(/conversación de voz en marcha/);
        const revision = ttsRevision.revisar(G, { texto: "hola", canal: { id: CANAL_VOZ.id } });
        expect(revision).toEqual({ ok: false, motivo: ttsRevision.MENSAJES.CONVERSACION });
    });
});

describe("aviso antes del tope de duración (#717)", () => {
    const AVISO = {
        content: "⏳ A la conversación por turnos le quedan 2 minutos antes de cortarse por el tope de duración.",
        allowedMentions: { parse: [] },
    };

    test("avisa en el canal cuando quedan 2 minutos para el tope, una sola vez", async () => {
        jest.useFakeTimers();
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        const r = await escucharVoz.iniciarConversacion(interaccion({ textoCanal: canal }));
        expect(r.ok).toBe(true);
        expect(canal.send).toHaveBeenCalledTimes(1);

        jest.advanceTimersByTime(escucharVoz.MAX_DURACION_MS - conversacionVoz.AVISO_TOPE_MS - 1);
        expect(canal.send).toHaveBeenCalledTimes(1);

        jest.advanceTimersByTime(1);
        expect(canal.send).toHaveBeenCalledTimes(2);
        expect(canal.send).toHaveBeenLastCalledWith(AVISO);

        jest.advanceTimersByTime(conversacionVoz.AVISO_TOPE_MS);
        expect(escucharVoz.estaEscuchando(G)).toBe(false);
        // Inicio, aviso y fin: el aviso no se repite.
        expect(canal.send).toHaveBeenCalledTimes(3);
        expect(canal.send).toHaveBeenLastCalledWith({
            content: "🔴 Conversación por turnos terminada (tope de 30 min de duración).",
            allowedMentions: { parse: [] },
        });
    });

    test("si se cuelga antes de que queden 2 minutos, no sale el aviso", async () => {
        jest.useFakeTimers();
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        await escucharVoz.iniciarConversacion(interaccion({ textoCanal: canal }));
        jest.advanceTimersByTime(10 * 60 * 1000);
        expect(escucharVoz.detener(G)).toBe(true);
        canal.send.mockClear();

        jest.advanceTimersByTime(25 * 60 * 1000);
        expect(canal.send).not.toHaveBeenCalled();
    });

    test("colgar y abrir otra no deja el aviso fantasma de la anterior", async () => {
        jest.useFakeTimers();
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        await escucharVoz.iniciarConversacion(interaccion({ textoCanal: canal }));
        jest.advanceTimersByTime(20 * 60 * 1000);
        expect(escucharVoz.detener(G)).toBe(true);
        await escucharVoz.iniciarConversacion(interaccion({ textoCanal: canal }));
        canal.send.mockClear();

        jest.advanceTimersByTime(8 * 60 * 1000);
        expect(canal.send).not.toHaveBeenCalled();

        jest.advanceTimersByTime(20 * 60 * 1000);
        expect(canal.send).toHaveBeenCalledTimes(1);
        expect(canal.send).toHaveBeenCalledWith(AVISO);
    });
});
