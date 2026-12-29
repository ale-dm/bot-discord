// Speech-to-Text (#239): grabar la intervención de una persona, transcribirla con el servidor Vosk y entregar el
// texto al callback. Sin red ni voz de verdad: la conexión de Discord es un EventEmitter, el decodificador de Opus
// es un paso directo y el servidor Vosk responde con axios.post simulado. Los ficheros temporales van a una carpeta
// propia del test (os.tmpdir y LOG_DIR), no a la del proyecto.
const mockLog = { debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn() };
mockLog.child = () => mockLog;
jest.mock("../src/core/logger", () => ({ createLogger: () => mockLog }));

const fs = require("fs");
const os = require("os");
const path = require("path");
const { EventEmitter } = require("events");
const { PassThrough } = require("stream");
const axios = require("axios");

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "stt-test-"));
process.env.LOG_DIR = path.join(TMP, "logs");

const mockVoice = {
    joinVoiceChannel: jest.fn(),
    getVoiceConnection: jest.fn(() => undefined),
    EndBehaviorType: { AfterSilence: "AfterSilence", Manual: "Manual" },
};
jest.mock("@discordjs/voice", () => mockVoice);
jest.mock("prism-media", () => ({ opus: { Decoder: jest.fn(() => new (require("stream").PassThrough)()) } }));

const { listenAndTranscribe } = require("../src/services/stt");
const presencia = require("../src/systems/presencia");

const CANAL = "canal-voz";
const GUILD = "g-stt";

// Conexión de voz falsa: el receptor emite «start» cuando alguien empieza a hablar.
function conexion() {
    const speaking = new EventEmitter();
    const conn = {
        receiver: {
            speaking,
            _recordingUsers: undefined,
            subscribe: jest.fn(() => new PassThrough()),
        },
    };
    return conn;
}

function clienteCon(miembros = {}) {
    const cache = new Map(Object.entries(miembros));
    const guild = {
        id: GUILD,
        name: "Servidor de prueba",
        voiceAdapterCreator: () => ({}),
        channels: { fetch: jest.fn(async () => ({ id: CANAL, name: "General" })) },
        members: {
            cache,
            fetch: jest.fn(async (id) => {
                if (miembros[id]) return miembros[id];
                throw new Error("Unknown Member");
            }),
        },
    };
    return { guilds: { fetch: jest.fn(async () => guild) }, guild };
}

// Espera a que el callback reciba algo (o a que pase el plazo), y devuelve sus llamadas. Conserva lo que hiciera el
// callback (p. ej. lanzar un error) para que el test siga probando ese caso.
function esperarCallback(callback, plazo = 2000) {
    return new Promise((resolve, reject) => {
        const original = callback.getMockImplementation();
        const t = setTimeout(() => reject(new Error("el callback no llegó")), plazo);
        callback.mockImplementation((...args) => {
            clearTimeout(t);
            setTimeout(() => resolve(args), 10);
            return original ? original(...args) : undefined;
        });
    });
}

// Simula que una persona habla: el stream de Opus se llena con un poco de audio y se cierra.
function hablar(conn, userId) {
    conn.receiver.speaking.emit("start", userId);
    const stream = conn.receiver.subscribe.mock.results.at(-1)?.value;
    if (stream) {
        stream.write(Buffer.alloc(640));
        stream.end();
    }
    return stream;
}

let postSpy;
let conn;

beforeEach(() => {
    jest.spyOn(os, "tmpdir").mockReturnValue(TMP);
    conn = conexion();
    mockVoice.joinVoiceChannel.mockReset().mockReturnValue(conn);
    mockVoice.getVoiceConnection.mockReset().mockReturnValue(undefined);
    postSpy = jest.spyOn(axios, "post").mockResolvedValue({ status: 200, data: { text: "hola duende" } });
    delete process.env.STT_ONLY_USER_ID;
    // Un plazo corto: si nadie habla, el temporizador de escucha no debe mantener vivo a Jest cinco minutos.
    process.env.STT_LISTEN_TIMEOUT_MS = "1000";
});

afterEach(() => {
    delete process.env.STT_LISTEN_TIMEOUT_MS;
    jest.restoreAllMocks();
});

afterAll(() => {
    fs.rmSync(TMP, { recursive: true, force: true });
});

describe("transcripción de una intervención", () => {
    test("une al bot al canal, graba a quien habla y entrega el texto con su perfil", async () => {
        const { guilds } = clienteCon({ u1: { user: { id: "u1", tag: "Ana#1" }, displayName: "Ana" } });
        const cb = jest.fn();
        const alAbandonar = jest.fn();
        const espera = esperarCallback(cb);
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "u1", cb, { alAbandonar });
        hablar(conn, "u1");
        const args = await espera;
        expect(mockVoice.joinVoiceChannel).toHaveBeenCalledWith(expect.objectContaining({ channelId: CANAL, guildId: GUILD }));
        expect(args[0]).toBe("hola duende");
        expect(args[1].user.tag).toBe("Ana#1");
        expect(args[1].member.displayName).toBe("Ana");
        expect(postSpy).toHaveBeenCalledWith(
            expect.stringContaining("/transcribe"),
            expect.anything(),
            expect.objectContaining({ timeout: 30000 }),
        );
        expect(alAbandonar).not.toHaveBeenCalled();
    });

    test("si ya hay conexión de voz en el servidor la reutiliza sin unirse de nuevo", async () => {
        mockVoice.getVoiceConnection.mockReturnValue(conn);
        const { guilds } = clienteCon({ u1: { user: { id: "u1" } } });
        const cb = jest.fn();
        const espera = esperarCallback(cb);
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "u1", cb);
        hablar(conn, "u1");
        await espera;
        expect(mockVoice.joinVoiceChannel).not.toHaveBeenCalled();
    });

    test("un fallo del servidor Vosk entrega null y guarda el audio para revisarlo", async () => {
        postSpy.mockResolvedValue({ status: 500, data: { error: "modelo no cargado" } });
        const { guilds } = clienteCon({ u1: { user: { id: "u1" } } });
        const cb = jest.fn();
        const espera = esperarCallback(cb);
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "u1", cb);
        hablar(conn, "u1");
        const args = await espera;
        expect(args[0]).toBeNull();
        const fallidos = path.join(TMP, "logs", "stt_failed_wavs");
        const wav = fs.readdirSync(fallidos).find((f) => f.endsWith(".wav"));
        expect(wav).toBeTruthy();
        const bytes = fs.readFileSync(path.join(fallidos, wav));
        expect(bytes.toString("ascii", 0, 4)).toBe("RIFF");
        expect(bytes.readUInt32LE(24)).toBe(16000);
        expect(bytes.readUInt32LE(40)).toBe(bytes.length - 44);
    });

    test("si el servidor Vosk no está disponible, la transcripción es null sin lanzar", async () => {
        postSpy.mockRejectedValue(Object.assign(new Error("connect ECONNREFUSED"), { code: "ECONNREFUSED" }));
        const { guilds } = clienteCon({ u1: { user: { id: "u1" } } });
        const cb = jest.fn();
        const espera = esperarCallback(cb);
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "u1", cb);
        hablar(conn, "u1");
        const args = await espera;
        expect(args[0]).toBeNull();
    });

    test("una respuesta sin texto cuenta como fallo", async () => {
        postSpy.mockResolvedValue({ status: 200, data: {} });
        const { guilds } = clienteCon({ u1: { user: { id: "u1" } } });
        const cb = jest.fn();
        const espera = esperarCallback(cb);
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "u1", cb);
        hablar(conn, "u1");
        const args = await espera;
        expect(args[0]).toBeNull();
    });

    test("si no se puede obtener el miembro, el callback recibe solo el id", async () => {
        const { guilds } = clienteCon({});
        const cb = jest.fn();
        const espera = esperarCallback(cb);
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "fantasma", cb);
        hablar(conn, "fantasma");
        const args = await espera;
        expect(args[0]).toBe("hola duende");
        expect(args[1]).toMatchObject({ user: { id: "fantasma" }, member: null });
    });

    test("un error dentro del callback se registra y no rompe el proceso", async () => {
        mockLog.error.mockClear();
        const { guilds } = clienteCon({ u1: { user: { id: "u1" } } });
        const cb = jest.fn(() => {
            throw new Error("fallo del callback");
        });
        const espera = esperarCallback(cb);
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "u1", cb);
        hablar(conn, "u1");
        await espera;
        expect(cb).toHaveBeenCalledTimes(1);
        expect(mockLog.error).toHaveBeenCalledWith("Error procesando la transcripción:", expect.any(Error));
        expect(mockLog.error.mock.calls[0][1].message).toBe("fallo del callback");
    });

    test("al terminar no quedan temporales en la carpeta", async () => {
        const { guilds } = clienteCon({ u1: { user: { id: "u1" } } });
        const cb = jest.fn();
        const espera = esperarCallback(cb);
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "u1", cb);
        hablar(conn, "u1");
        await espera;
        expect(fs.readdirSync(TMP).filter((f) => f.startsWith("duende_audio_"))).toEqual([]);
    });
});

describe("a quién se escucha", () => {
    test("con STT_ONLY_USER_ID se ignora a cualquier otra persona", async () => {
        process.env.STT_ONLY_USER_ID = "elegido";
        const { guilds } = clienteCon({});
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "otro", jest.fn());
        conn.receiver.speaking.emit("start", "otro");
        expect(conn.receiver.subscribe).not.toHaveBeenCalled();
    });

    test("sin filtro, se ignora a los bots", async () => {
        const { guilds } = clienteCon({ bot1: { user: { id: "bot1", bot: true } } });
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "", jest.fn());
        conn.receiver.speaking.emit("start", "bot1");
        expect(conn.receiver.subscribe).not.toHaveBeenCalled();
    });

    test("una segunda grabación de la misma persona mientras la primera sigue abierta no se duplica y avisa del abandono", async () => {
        const { guilds } = clienteCon({ u1: { user: { id: "u1" } } });
        const alAbandonar = jest.fn();
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "u1", jest.fn(), { alAbandonar });
        conn.receiver._recordingUsers = { u1: true };
        conn.receiver.speaking.emit("start", "u1");
        expect(conn.receiver.subscribe).not.toHaveBeenCalled();
        expect(alAbandonar).toHaveBeenCalledWith("duplicada");
        expect(conn.receiver.speaking.listenerCount("start")).toBe(0);
    });

    test("pasado el plazo sin que hable nadie, deja de escuchar y avisa del abandono", async () => {
        const { guilds } = clienteCon({ u1: { user: { id: "u1" } } });
        const alAbandonar = jest.fn();
        const quitoEscucha = new Promise((resolve) =>
            conn.receiver.speaking.once("removeListener", (evento) => {
                if (evento === "start") resolve();
            }),
        );
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "u1", jest.fn(), { timeoutMs: 20, alAbandonar });
        await quitoEscucha;
        expect(alAbandonar).toHaveBeenCalledWith("tiempo");
        conn.receiver.speaking.emit("start", "u1");
        expect(conn.receiver.subscribe).not.toHaveBeenCalled();
    });

    test("si se destruye la conexión de voz, deja de escuchar sin esperar al plazo y avisa del abandono", async () => {
        const eventos = new EventEmitter();
        conn.once = eventos.once.bind(eventos);
        conn.removeListener = eventos.removeListener.bind(eventos);
        conn.emit = eventos.emit.bind(eventos);
        const { guilds } = clienteCon({ u1: { user: { id: "u1" } } });
        const alAbandonar = jest.fn();
        const quitoEscucha = new Promise((resolve) =>
            conn.receiver.speaking.once("removeListener", (evento) => {
                if (evento === "start") resolve();
            }),
        );
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "u1", jest.fn(), { timeoutMs: 60000, alAbandonar });
        conn.emit("destroyed");
        await quitoEscucha;
        expect(alAbandonar).toHaveBeenCalledWith("conexion");
        expect(conn.receiver.speaking.listenerCount("start")).toBe(0);
        conn.receiver.speaking.emit("start", "u1");
        expect(conn.receiver.subscribe).not.toHaveBeenCalled();
    });

    test("es de un solo uso: tras la primera intervención no vuelve a grabar", async () => {
        const { guilds } = clienteCon({ u1: { user: { id: "u1" } } });
        const cb = jest.fn();
        const espera = esperarCallback(cb);
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "u1", cb);
        hablar(conn, "u1");
        await espera;
        conn.receiver.speaking.emit("start", "u1");
        expect(conn.receiver.subscribe).toHaveBeenCalledTimes(1);
    });

    test("si la presencia está en otro canal, avisa del abandono y no deja ninguna escucha", async () => {
        jest.spyOn(presencia, "actual").mockReturnValue({ canalId: "otro-canal", canalNombre: "Otro" });
        const { guilds } = clienteCon({ u1: { user: { id: "u1" } } });
        const cb = jest.fn();
        const alAbandonar = jest.fn();
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "u1", cb, { alAbandonar });
        expect(alAbandonar).toHaveBeenCalledWith("otro-canal");
        expect(cb).not.toHaveBeenCalled();
        expect(mockVoice.joinVoiceChannel).not.toHaveBeenCalled();
        expect(conn.receiver.speaking.listenerCount("start")).toBe(0);
    });

    test("si la grabación falla antes del callback, avisa del abandono y no deja la escucha colgada", async () => {
        const { guilds } = clienteCon({ u1: { user: { id: "u1" } } });
        const cb = jest.fn();
        const alAbandonar = jest.fn();
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "u1", cb, { alAbandonar });
        const statReal = fs.statSync;
        jest.spyOn(fs, "statSync").mockImplementation((file, ...args) => {
            if (String(file).endsWith(".pcm")) throw new Error("sin espacio");
            return statReal.call(fs, file, ...args);
        });
        hablar(conn, "u1");
        await new Promise((resolve) => setTimeout(resolve, 100));
        expect(cb).not.toHaveBeenCalled();
        expect(alAbandonar).toHaveBeenCalledWith("error");
    });

    test("una escucha anterior abandonada no deja listeners duplicados al volver a escuchar", async () => {
        const { guilds } = clienteCon({ u1: { user: { id: "u1" } } });
        const alAbandonar = jest.fn();
        const quitoEscucha = new Promise((resolve) =>
            conn.receiver.speaking.once("removeListener", (evento) => {
                if (evento === "start") resolve();
            }),
        );
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "u1", jest.fn(), { timeoutMs: 20, alAbandonar });
        await quitoEscucha;
        expect(alAbandonar).toHaveBeenCalledTimes(1);
        expect(conn.receiver.speaking.listenerCount("start")).toBe(0);

        const cb = jest.fn();
        const espera = esperarCallback(cb);
        await listenAndTranscribe({ guilds }, GUILD, CANAL, "u1", cb, { timeoutMs: 1000 });
        expect(conn.receiver.speaking.listenerCount("start")).toBe(1);
        hablar(conn, "u1");
        await espera;
        expect(conn.receiver.subscribe).toHaveBeenCalledTimes(1);
    });
});
