// 🔌 /conectar: ventaja de 4 horas desde el nivel 12 (#797), aviso antes de salir con botón +2 h (#650) y paso del
// canal de aviso al sistema. La voz se simula con jest.mock de @discordjs/voice.
process.env.DATA_DIR = require("fs").mkdtempSync(require("path").join(require("os").tmpdir(), "el-duende-conectar-"));
process.env.GOOGLE_API_KEY = "clave-de-prueba";

const conexiones = [];
jest.mock("@discordjs/voice", () => ({
    ...jest.requireActual("@discordjs/voice"),
    joinVoiceChannel: jest.fn(() => {
        const c = new (require("events").EventEmitter)();
        c.subscribe = jest.fn();
        c.destroy = jest.fn(() => c.emit("destroyed"));
        conexiones.push(c);
        return c;
    }),
    entersState: jest.fn(async () => {}),
}));

const db = require("../src/core/db");
const presencia = require("../src/systems/presencia");
const conectar = require("../src/commands/voz/conectar");
const { avisoSalida } = require("../src/paneles/conectar");

const G = "g-conectar-nivel";
const guild = { id: G, voiceAdapterCreator: () => {}, members: { me: {} } };
const canalVoz = (id = "v1") => ({
    id,
    name: `Voz ${id}`,
    guild,
    members: new Map([["u1", { id: "u1", user: { id: "u1", bot: false } }]]),
    permissionsFor: () => ({ has: () => true }),
});
const conNivel = (userId, nivel) =>
    db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, nivel) VALUES (?, ?, ?)").run(G, userId, nivel);

function interaccion({ minutos = null, user = "ana", canal = canalVoz(), channel = { send: jest.fn(async () => {}) } } = {}) {
    return {
        guildId: G,
        user: { id: user },
        member: { voice: { channel: canal } },
        channel,
        options: { getChannel: () => null, getInteger: () => minutos, getString: () => null },
        reply: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
    };
}

beforeEach(() => {
    presencia.desconectar(G);
    conexiones.length = 0;
});
afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
});

test("sin el nivel 12, 4 horas se rechaza y no se conecta", async () => {
    conNivel("baja", 11);
    const i = interaccion({ minutos: 240, user: "baja" });
    await conectar.run(null, i);
    expect(i.deferReply).not.toHaveBeenCalled();
    expect(i.reply.mock.calls[0][0].content).toMatch(/nivel 12/);
    expect(presencia.actual(G)).toBeNull();
});

test("desde el nivel 12, /conectar permite 4 horas", async () => {
    conNivel("alta", 12);
    const i = interaccion({ minutos: 240, user: "alta" });
    await conectar.run(null, i);
    expect(i.deferReply).toHaveBeenCalled();
    expect(i.editReply.mock.calls[0][0].content).toMatch(/\(4 horas\)/);
    expect(presencia.actual(G).expira - Date.now()).toBeGreaterThan(239 * 60 * 1000);
});

test("renovar a 4 horas sin nivel 12 tampoco se permite", async () => {
    conNivel("baja", 11);
    await presencia.conectar(canalVoz());
    const antes = presencia.actual(G).expira;
    const i = interaccion({ minutos: 240, user: "baja" });
    await conectar.run(null, i);
    expect(i.reply.mock.calls[0][0].content).toMatch(/nivel 12/);
    expect(presencia.actual(G).expira).toBe(antes);
});

test("5 minutos antes avisa en el canal donde se pidió, con el botón +2 h", async () => {
    jest.useFakeTimers();
    conNivel("alta", 12);
    const channel = { send: jest.fn(async () => {}) };
    await conectar.run(null, interaccion({ user: "alta", channel }));
    jest.advanceTimersByTime((presencia.MINUTOS - presencia.AVISO_MINUTOS) * 60 * 1000);
    await Promise.resolve();
    expect(channel.send).toHaveBeenCalledTimes(1);
    const payload = channel.send.mock.calls[0][0];
    expect(payload.content).toMatch(/5 minutos.*Voz v1/);
    const boton = payload.components[0].components[0].data;
    expect(boton).toMatchObject({ custom_id: "conectar_mas_120", label: "+2 h" });
});

test("el aviso de salida solo trae el botón +2 h", () => {
    const payload = avisoSalida({ canalNombre: "Voz v1", minutos: 5 });
    expect(payload.components).toHaveLength(1);
    expect(payload.components[0].components.map((b) => b.data.custom_id)).toEqual(["conectar_mas_120"]);
    expect(payload.allowedMentions).toEqual({ parse: [] });
});
