// #669: reaccionar con 👎 a una respuesta de chat del Duende la borra (quien la provocó o un admin/mod con Gestionar
// mensajes), incluidos todos sus mensajes (trozos, GIF, imágenes, respaldo), y la quita del historial. Los
// espontáneos solo los borra un admin. Discord, Gemini, Giphy, voz y LLM de fondo simulados.
const fs = require("fs");
const os = require("os");
const path = require("path");

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "el-duende-borrar-respuesta-"));
process.env.GOOGLE_API_KEY = "clave-de-prueba";
process.env.DUENDE_GIF_PROB = "0";
process.env.DUENDE_DAILY_LIMIT = "100";
process.env.DUENDE_DAILY_LIMIT_USER = "100";

const mockRespuestas = [];
const mockPeticiones = [];
jest.mock("../src/services/geminiClient", () => ({
    generateContentWithTimeout: jest.fn(async (params) => {
        mockPeticiones.push(JSON.parse(JSON.stringify(params)));
        return (
            mockRespuestas.shift() || {
                text: "Respuesta del Duende",
                functionCalls: undefined,
                candidates: [{ finishReason: "STOP", content: { role: "model", parts: [{ text: "Respuesta del Duende" }] } }],
            }
        );
    }),
}));
jest.mock("../src/systems/duende/recuerdosAuto", () => ({ observar: jest.fn() }));
jest.mock("../src/services/duende/voz", () => ({ tryVoiceReply: jest.fn(async () => false) }));
jest.mock("../src/services/giphy", () => ({ getGifForText: jest.fn(async () => null) }));
jest.mock("../src/services/llm/fondoTexto", () => ({ generarTextoFondo: jest.fn(async () => "¡Eh, tú! ¿Dónde te has metido?") }));
jest.mock("../src/paneles/duendeEconomia", () => ({
    mensajePropuesta: jest.fn(() => ({ content: "propuesta", components: [] })),
}));

const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const xpSystem = require("../src/systems/xpSystem");
const { registrarMensajes } = require("../src/core/mensajes");
const { conversationHistory } = require("../src/systems/duende/memoria");
const respuestas = require("../src/systems/duende/respuestas");
const espontaneo = require("../src/systems/duende/espontaneo");
const enviar = require("../src/services/duende/chat/enviar");
const { getGifForText } = require("../src/services/giphy");

const G = "g-borrar-respuesta";
const BOT_ID = "bot-id";
let n = 0;
let client;

function mensajeBot(id, canal, extra = {}) {
    return {
        id,
        channelId: canal?.id,
        channel: canal,
        author: { id: BOT_ID, bot: true },
        delete: jest.fn(async () => {}),
        ...extra,
    };
}

function crearCanal(id = `canal-${++n}`) {
    const guardados = new Map();
    const canal = {
        id,
        guardados,
        sendTyping: jest.fn(async () => {}),
        send: jest.fn(async () => {
            const mensaje = mensajeBot(`resp-${++n}`, canal);
            guardados.set(mensaje.id, mensaje);
            return mensaje;
        }),
        messages: { fetch: jest.fn(async (id) => guardados.get(id) || null) },
    };
    return canal;
}

function reaccion(mensaje, emoji = "👎") {
    return { emoji: { name: emoji }, message: mensaje };
}

const usuario = (id, bot = false) => ({ id, bot });

function miembro(...permisos) {
    return { permissions: { has: (p) => permisos.includes(p) } };
}

function guildCon(miembros = {}) {
    const cache = new Map(Object.entries(miembros));
    return {
        id: G,
        members: { cache, fetch: jest.fn(async (id) => cache.get(id) || null) },
    };
}

function cliente() {
    const handlers = {};
    return {
        user: { id: BOT_ID },
        guilds: { cache: new Map() },
        handlers,
        on: jest.fn((evento, fn) => {
            handlers[evento] = fn;
        }),
    };
}

function historialCon(canalId, extra = []) {
    const entrada = { role: "duende", name: "Duende", text: "respuesta", timestamp: Date.now() };
    conversationHistory[canalId] = [{ role: "user", name: "u1", text: "pregunta", timestamp: Date.now() }, entrada, ...extra];
    return entrada;
}

beforeEach(() => {
    jest.clearAllMocks();
    mockRespuestas.length = 0;
    mockPeticiones.length = 0;
    respuestas.limpiar(Date.now() + respuestas.CADUCIDAD_MS + 1);
    delete conversationHistory[`canal-${n}`];
    db.prepare("DELETE FROM duende_perfiles").run();
    db.prepare("DELETE FROM duende_espontaneo_dirigidos").run();
    guildSettings.setSetting(G, "duende.allowed_channel_id", "");
    guildSettings.setSetting(G, "duende.espontaneo_enabled", 0);
    guildSettings.setSetting(G, "duende.espontaneo_channel_id", "");
    guildSettings.setSetting(G, "duende.canales_probabilidad", "");
    jest.spyOn(xpSystem, "handleMessageXp").mockResolvedValue();
    jest.spyOn(Math, "random").mockReturnValue(0);
    client = cliente();
});

afterEach(() => {
    jest.restoreAllMocks();
    process.env.DUENDE_GIF_PROB = "0";
});

describe("👎 borrar una respuesta del Duende (#669)", () => {
    test("quien provocó la respuesta borra todos los mensajes del grupo y la quita del historial", async () => {
        const canal = crearCanal("c-grupo");
        const m1 = mensajeBot("m-1", canal);
        const m2 = mensajeBot("m-2", canal);
        const m3 = mensajeBot("m-3", canal);
        const otro = mensajeBot("m-otro", canal);
        for (const m of [m1, m2, m3]) canal.guardados.set(m.id, m);
        const entrada = historialCon("c-grupo");
        respuestas.registrarRespuesta({
            mensajes: [m1, m2, m3],
            canalId: canal.id,
            guildId: G,
            duenoId: "u1",
            historial: { channelId: "c-grupo", entrada },
        });

        expect(await respuestas.atenderReaccion(reaccion(m1), usuario("u1"), client)).toBe(true);
        expect(m1.delete).toHaveBeenCalledTimes(1);
        expect(m2.delete).toHaveBeenCalledTimes(1);
        expect(m3.delete).toHaveBeenCalledTimes(1);
        expect(otro.delete).not.toHaveBeenCalled();
        expect(conversationHistory["c-grupo"].map((e) => e.role)).toEqual(["user"]);

        // Reaccionar otra vez ya no borra ni hace nada.
        expect(await respuestas.atenderReaccion(reaccion(m1), usuario("u1"), client)).toBe(false);
        expect(m1.delete).toHaveBeenCalledTimes(1);
    });

    test("dos personas autorizadas a la vez solo borran una vez", async () => {
        const canal = crearCanal("c-dos");
        const m1 = mensajeBot("m-dos-1", canal, { guild: guildCon({ a: miembro("Administrator"), b: miembro("Administrator") }) });
        canal.guardados.set(m1.id, m1);
        respuestas.registrarRespuesta({ mensajes: [m1], canalId: canal.id, guildId: G, duenoId: "u1" });

        const resultados = await Promise.all([
            respuestas.atenderReaccion(reaccion(m1), usuario("a"), client),
            respuestas.atenderReaccion(reaccion(m1), usuario("b"), client),
        ]);
        expect(resultados.filter(Boolean)).toHaveLength(1);
        expect(m1.delete).toHaveBeenCalledTimes(1);
    });

    test("otra persona sin permiso no borra ni contesta, y el admin o moderador sí puede", async () => {
        const canal = crearCanal("c-permisos");
        const guild = guildCon({
            normal: miembro(),
            admin: miembro("Administrator"),
            mod: miembro("ManageMessages"),
        });
        const m1 = mensajeBot("m-perm-1", canal, { guild });
        const m2 = mensajeBot("m-perm-2", canal, { guild });
        const m3 = mensajeBot("m-perm-3", canal, { guild });
        canal.guardados.set(m1.id, m1);
        canal.guardados.set(m2.id, m2);
        canal.guardados.set(m3.id, m3);
        const entrada = historialCon("c-permisos");
        respuestas.registrarRespuesta({
            mensajes: [m1],
            canalId: canal.id,
            guildId: G,
            duenoId: "u1",
            historial: { channelId: "c-permisos", entrada },
        });
        respuestas.registrarRespuesta({ mensajes: [m2], canalId: canal.id, guildId: G, duenoId: "u1" });
        respuestas.registrarRespuesta({ mensajes: [m3], canalId: canal.id, guildId: G, duenoId: "u1" });

        expect(await respuestas.atenderReaccion(reaccion(m1), usuario("normal"), client)).toBe(false);
        expect(m1.delete).not.toHaveBeenCalled();
        expect(conversationHistory["c-permisos"]).toHaveLength(2);

        expect(await respuestas.atenderReaccion(reaccion(m1), usuario("normal"), client)).toBe(false);
        expect(await respuestas.atenderReaccion(reaccion(m1), usuario("admin"), client)).toBe(true);
        expect(m1.delete).toHaveBeenCalledTimes(1);
        expect(await respuestas.atenderReaccion(reaccion(m2), usuario("mod"), client)).toBe(true);
        expect(m2.delete).toHaveBeenCalledTimes(1);
        expect(m3.delete).not.toHaveBeenCalled();
    });

    test("un mensaje espontáneo (sin dueño) solo lo borra un admin", async () => {
        const canal = crearCanal("c-esp");
        const guild = guildCon({ normal: miembro(), admin: miembro("Administrator") });
        const m = mensajeBot("m-esp", canal, { guild });
        canal.guardados.set(m.id, m);
        respuestas.registrarRespuesta({ mensajes: [m], canalId: canal.id, guildId: G, duenoId: null });

        expect(await respuestas.atenderReaccion(reaccion(m), usuario("normal"), client)).toBe(false);
        expect(await respuestas.atenderReaccion(reaccion(m), usuario("u1"), client)).toBe(false);
        expect(m.delete).not.toHaveBeenCalled();
        expect(await respuestas.atenderReaccion(reaccion(m), usuario("admin"), client)).toBe(true);
        expect(m.delete).toHaveBeenCalledTimes(1);
    });

    test("otras reacciones y quitar la reacción no borran nada", async () => {
        const canal = crearCanal("c-otras");
        const m = mensajeBot("m-otras", canal);
        canal.guardados.set(m.id, m);
        respuestas.registrarRespuesta({ mensajes: [m], canalId: canal.id, guildId: G, duenoId: "u1" });

        expect(await respuestas.atenderReaccion(reaccion(m, "❤️"), usuario("u1"), client)).toBe(false);
        expect(await respuestas.atenderReaccion(reaccion(m, "👍"), usuario("u1"), client)).toBe(false);
        expect(m.delete).not.toHaveBeenCalled();

        respuestas.registrarReacciones(client);
        expect(client.on).toHaveBeenCalledWith("messageReactionAdd", expect.any(Function));
        expect(client.on).not.toHaveBeenCalledWith("messageReactionRemove", expect.any(Function));
    });

    test("funciona con un mensaje no cacheado (partial) y lo pide antes de borrarlo", async () => {
        const canal = crearCanal("c-partial");
        const mensajeCompleto = mensajeBot("m-partial", canal);
        canal.guardados.set(mensajeCompleto.id, mensajeCompleto);
        const parcial = {
            id: "m-partial",
            partial: true,
            channelId: canal.id,
            channel: canal,
            fetch: jest.fn(async () => mensajeCompleto),
        };
        respuestas.registrarRespuesta({ mensajes: [mensajeCompleto], canalId: canal.id, guildId: G, duenoId: "u1" });

        expect(await respuestas.atenderReaccion(reaccion(parcial), usuario("u1"), client)).toBe(true);
        expect(parcial.fetch).toHaveBeenCalledTimes(1);
        expect(mensajeCompleto.delete).toHaveBeenCalledTimes(1);
    });

    test("un mensaje ya borrado no lanza y limpia el registro y el historial", async () => {
        const canal = crearCanal("c-ya");
        const m = mensajeBot("m-ya", canal, {
            delete: jest.fn(async () => Promise.reject(Object.assign(new Error("Unknown Message"), { code: 10008 }))),
        });
        canal.guardados.set(m.id, m);
        const entrada = historialCon("c-ya");
        respuestas.registrarRespuesta({
            mensajes: [m],
            canalId: canal.id,
            guildId: G,
            duenoId: "u1",
            historial: { channelId: "c-ya", entrada },
        });

        await expect(respuestas.atenderReaccion(reaccion(m), usuario("u1"), client)).resolves.toBe(true);
        expect(conversationHistory["c-ya"].map((e) => e.role)).toEqual(["user"]);
        expect(await respuestas.atenderReaccion(reaccion(m), usuario("u1"), client)).toBe(false);
    });

    test("si Discord no deja borrar o no responde no lanza, no contesta y conserva el historial", async () => {
        const canal = crearCanal("c-fallo");
        const m = mensajeBot("m-fallo", canal, {
            delete: jest.fn(async () => Promise.reject(new Error("Missing Permissions"))),
        });
        canal.guardados.set(m.id, m);
        const entrada = historialCon("c-fallo");
        respuestas.registrarRespuesta({
            mensajes: [m],
            canalId: canal.id,
            guildId: G,
            duenoId: "u1",
            historial: { channelId: "c-fallo", entrada },
        });

        await expect(respuestas.atenderReaccion(reaccion(m), usuario("u1"), client)).resolves.toBe(true);
        expect(m.delete).toHaveBeenCalledTimes(1);
        expect(canal.send).not.toHaveBeenCalled();
        expect(conversationHistory["c-fallo"]).toHaveLength(2);
    });

    test("caducidad y tope de memoria: lo viejo o lo que sobra no se borra", async () => {
        const canal = crearCanal("c-memoria");
        const viejo = mensajeBot("m-viejo", canal);
        respuestas.registrarRespuesta({ mensajes: [viejo], canalId: canal.id, guildId: G, duenoId: "u1" }, 1000);
        expect(respuestas.tamano()).toBe(1);
        expect(await respuestas.atenderReaccion(reaccion(viejo), usuario("u1"), client, 1000 + respuestas.CADUCIDAD_MS)).toBe(false);
        expect(viejo.delete).not.toHaveBeenCalled();
        expect(respuestas.tamano()).toBe(0);

        for (let i = 0; i <= respuestas.MAX_GRUPOS; i++) {
            respuestas.registrarRespuesta({ mensajes: [`tope-${i}`], canalId: canal.id, guildId: G, duenoId: "u1" }, 5000);
        }
        expect(respuestas.tamano()).toBe(respuestas.MAX_GRUPOS);
        const primero = mensajeBot("tope-0", canal);
        expect(await respuestas.atenderReaccion(reaccion(primero), usuario("u1"), client, 5000)).toBe(false);
        expect(primero.delete).not.toHaveBeenCalled();
    });

    test("las propuestas del panel no se apuntan para borrar; el texto sí", async () => {
        const i = {
            editReply: jest.fn(async () => ({ id: "resp-texto" })),
            followUp: jest.fn(async () => ({ id: "resp-propuesta" })),
            channel: { id: "c-panel", send: jest.fn(async () => ({ id: "resp-canal" })) },
        };
        const recolector = [];
        await enviar.enviarRespuestaTexto(i, {
            sendText: "hola",
            gifUrl: null,
            propuestas: [{ tipo: "ppt" }],
            recolector,
        });
        expect(recolector).toEqual(["resp-texto"]);
    });

    test("los trozos y las imágenes de una respuesta también se apuntan en el mismo grupo", async () => {
        const i = {
            editReply: jest.fn(async () => ({ id: "r-edit" })),
            followUp: jest.fn(async () => ({ id: "r-follow" })),
            channel: { id: "c-trozos", send: jest.fn(async () => ({ id: "r-canal" })) },
        };
        const recolector = [];
        await enviar.enviarRespuestaTexto(i, {
            sendText: "x".repeat(4500),
            gifUrl: null,
            imagenes: [{ buffer: Buffer.from("img"), mimeType: "image/png" }],
            recolector,
        });
        expect(recolector).toContain("r-edit");
        expect(recolector.filter((id) => id === "r-follow").length).toBeGreaterThanOrEqual(2);
    });
});

describe("👎 integración con el chat y los espontáneos (#669)", () => {
    function mensajeEntrante(canal, { contenido = "duende, hola", mencion = true, autor = "u1" } = {}) {
        return {
            id: `msg-entrante-${++n}`,
            content: contenido,
            channelId: canal.id,
            guildId: G,
            guild: { id: G },
            member: { id: autor, displayName: "Usuario" },
            author: { id: autor, bot: false, tag: `${autor}#1`, username: autor },
            attachments: new Map(),
            mentions: { has: (x) => mencion && x === BOT_ID },
            channel: canal,
            react: jest.fn(async () => {}),
        };
    }

    test("una respuesta de chat se registra con su autor y el 👎 la borra junto con su GIF", async () => {
        process.env.DUENDE_GIF_PROB = "1";
        getGifForText.mockResolvedValueOnce("https://gif/x.gif");
        mockRespuestas.push({
            text: "Hola.",
            functionCalls: undefined,
            candidates: [{ finishReason: "STOP", content: { role: "model", parts: [{ text: "Hola." }] } }],
        });
        const canal = crearCanal("c-integracion");
        registrarMensajes(client);
        await client.handlers.messageCreate(mensajeEntrante(canal));

        const enviados = [...canal.guardados.values()];
        expect(enviados).toHaveLength(2);
        expect(conversationHistory["c-integracion"].map((e) => e.role)).toEqual(["user", "duende"]);

        expect(await respuestas.atenderReaccion(reaccion(enviados[0]), usuario("u1"), client)).toBe(true);
        expect(enviados[0].delete).toHaveBeenCalledTimes(1);
        expect(enviados[1].delete).toHaveBeenCalledTimes(1);
        expect(conversationHistory["c-integracion"].map((e) => e.role)).toEqual(["user"]);
    });

    test("una respuesta no pedida también la puede borrar su autor, no otra persona sin permiso", async () => {
        jest.spyOn(Math, "random").mockReturnValue(0);
        const canal = crearCanal("c-no-pedida");
        registrarMensajes(client);
        await client.handlers.messageCreate(mensajeEntrante(canal, { contenido: "qué buen día hace", mencion: false }));

        const enviado = [...canal.guardados.values()][0];
        expect(await respuestas.atenderReaccion(reaccion(enviado), usuario("otro"), client)).toBe(false);
        expect(enviado.delete).not.toHaveBeenCalled();
        expect(await respuestas.atenderReaccion(reaccion(enviado), usuario("u1"), client)).toBe(true);
        expect(enviado.delete).toHaveBeenCalledTimes(1);
    });

    test("un mensaje espontáneo del Duende solo lo borra un admin", async () => {
        guildSettings.setManySettings(G, {
            "duende.espontaneo_enabled": 1,
            "duende.espontaneo_channel_id": "canal-esp",
        });
        db.prepare(
            "INSERT INTO duende_perfiles (discord_id, nombre, descripcion, notas) VALUES ('u1', 'Fulano', 'Es muy del Barça', '[]')",
        ).run();
        const guild = guildCon({ normal: miembro(), admin: miembro("Administrator") });
        const enviado = mensajeBot("esp-1", null, { guild });
        const canal = {
            id: "canal-esp",
            isTextBased: () => true,
            send: jest.fn(async () => enviado),
            messages: { fetch: jest.fn(async () => ({ first: () => undefined })) },
        };
        enviado.channel = canal;
        enviado.channelId = canal.id;
        const servidor = {
            id: G,
            name: "Server",
            channels: { fetch: jest.fn(async () => canal) },
            members: guild.members,
        };
        await espontaneo.revisarGuild(client, servidor);

        expect(await respuestas.atenderReaccion(reaccion(enviado), usuario("normal"), client)).toBe(false);
        expect(await respuestas.atenderReaccion(reaccion(enviado), usuario("u1"), client)).toBe(false);
        expect(enviado.delete).not.toHaveBeenCalled();
        expect(await respuestas.atenderReaccion(reaccion(enviado), usuario("admin"), client)).toBe(true);
        expect(enviado.delete).toHaveBeenCalledTimes(1);
    });
});
