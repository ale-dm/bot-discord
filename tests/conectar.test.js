// 🔌 Conectar desde el panel /voz (#969): estado, 🔌 Entrar, 📍 Elegir, +30/+2 h, Salir, reglas de /conectar, guardia,
// aviso de salida y botones conectar_* antiguos. Discord y la voz se simulan con jest.mock de @discordjs/voice.
process.env.DATA_DIR = require("fs").mkdtempSync(require("path").join(require("os").tmpdir(), "el-duende-conectar-"));
process.env.GOOGLE_API_KEY = "clave-de-prueba";

const conexiones = [];
jest.mock("@discordjs/voice", () => ({
    ...jest.requireActual("@discordjs/voice"),
    getVoiceConnection: jest.fn(() => null),
    joinVoiceChannel: jest.fn(() => {
        const c = new (require("events").EventEmitter)();
        c.subscribe = jest.fn();
        c.destroy = jest.fn(() => c.emit("destroyed"));
        conexiones.push(c);
        return c;
    }),
    entersState: jest.fn(async () => {}),
}));

const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const presencia = require("../src/systems/presencia");
const ocupacion = require("../src/systems/ocupacion");
const conectarVoz = require("../src/systems/conectarVoz");
const guildSettings = require("../src/systems/guildSettings");
const sonidos = require("../src/systems/sonidos");
const voz = require("../src/commands/voz/voz");
const { AVISO_CANAL, AVISO_DURACION } = require("../src/paneles/voz/conexion");
const { avisoSalida } = require("../src/paneles/conectar");

const G = "g-conectar-panel";
const EFIMERO = MessageFlags.Ephemeral;
const CONNECTION = () => conexiones.at(-1);

function canalVoz(id = "v1", { permisos = true, lleno = false } = {}) {
    const canal = {
        id,
        name: `Voz ${id}`,
        isVoiceBased: () => true,
        guild: { id: G, voiceAdapterCreator: () => {}, members: { me: { id: "bot" } } },
        members: new Map([["u1", { id: "u1", user: { id: "u1", bot: false } }]]),
        permissionsFor: () => (permisos ? { has: (perm) => ["Connect", "Speak"].includes(perm) } : null),
    };
    if (lleno) {
        canal.userLimit = 2;
        canal.members.set("u2", { id: "u2", user: { id: "u2", bot: false } });
    }
    return canal;
}

function interaccion({
    customId = "",
    user = "u1",
    canal = canalVoz("v1"),
    channel = { send: jest.fn(async () => {}) },
    canales = {},
    extra = {},
} = {}) {
    const permisos = { has: (p) => Boolean(extra.admin && p === "Administrator") };
    return {
        guildId: G,
        channelId: "texto-1",
        customId,
        user: { id: user, username: user, globalName: user },
        member: {
            id: user,
            displayName: user,
            voice: { channel: canal },
            roles: { cache: new Set() },
            permissions: permisos,
        },
        memberPermissions: permisos,
        channel,
        guild: {
            id: G,
            voiceAdapterCreator: () => {},
            members: { me: { voice: { channelId: null } } },
            channels: { fetch: jest.fn(async (id) => canales[id] ?? null) },
        },
        reply: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
}

const conNivel = (userId, nivel) =>
    db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, nivel) VALUES (?, ?, ?)").run(G, userId, nivel);
const usosVoz = () =>
    db
        .prepare(
            "SELECT COALESCE(SUM(veces), 0) AS veces, COALESCE(SUM(fallos), 0) AS fallos FROM comandos_uso WHERE guildId = ? AND comando = 'voz'",
        )
        .get(G);

beforeEach(() => {
    presencia.desconectar(G);
    conexiones.length = 0;
    db.prepare("DELETE FROM panel_voz").run();
    db.prepare("DELETE FROM comandos_uso WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM command_acl WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM xp_users WHERE guildId = ?").run(G);
    guildSettings.invalidarAjustes(G);
});
afterEach(() => {
    presencia.desconectar(G);
    jest.useRealTimers();
    jest.restoreAllMocks();
});

describe("🔌 Entrar en el panel /voz", () => {
    test("una pulsación conecta al canal de quien pulsa 30 minutos, en privado y sin sonido de entrada", async () => {
        const reproducir = jest.spyOn(sonidos, "reproducir");
        const i = interaccion({ customId: "voz_entrar" });
        await voz.handleButton({}, i);
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EFIMERO });
        expect(i.editReply.mock.calls[0][0].content).toMatch(/Conectado a \*\*Voz v1\*\*.*\(30 minutos\)/);
        expect(i.editReply.mock.calls[0][0].content).toMatch(/<t:\d+:t>/);
        expect(presencia.actual(G)).toMatchObject({ canalId: "v1", canalNombre: "Voz v1" });
        expect(presencia.actual(G).expira - Date.now()).toBeGreaterThan(29 * 60 * 1000);
        expect(reproducir).not.toHaveBeenCalled();
        expect(usosVoz()).toMatchObject({ veces: 1, fallos: 0 });
    });

    test("pulsar Entrar dos veces seguidas no da error", async () => {
        const primera = interaccion({ customId: "voz_entrar" });
        await voz.handleButton({}, primera);
        expect(presencia.actual(G).canalId).toBe("v1");
        const segunda = interaccion({ customId: "voz_entrar" });
        await expect(voz.handleButton({}, segunda)).resolves.toBeUndefined();
        expect(segunda.reply.mock.calls[0][0].content).toMatch(/Ya estoy en \*\*Voz v1\*\*/);
        expect(presencia.actual(G).canalId).toBe("v1");
        expect(usosVoz()).toMatchObject({ veces: 2, fallos: 0 });
    });

    test("otra persona pulsa Entrar en el mismo panel público y el bot va a su canal", async () => {
        const ch1 = canalVoz("v1");
        const ch2 = canalVoz("v2");
        await voz.handleButton({}, interaccion({ customId: "voz_entrar", canal: ch1 }));
        const primera = CONNECTION();
        const deBea = interaccion({ customId: "voz_entrar", user: "bea", canal: ch2 });
        await voz.handleButton({}, deBea);
        expect(deBea.editReply.mock.calls[0][0].content).toMatch(/Conectado a \*\*Voz v2\*\*/);
        expect(presencia.actual(G).canalId).toBe("v2");
        expect(primera.destroy).toHaveBeenCalled();
    });

    test("sin estar en un canal de voz avisa en privado y no conecta", async () => {
        const i = interaccion({ customId: "voz_entrar", canal: null });
        await voz.handleButton({}, i);
        expect(i.reply.mock.calls[0][0]).toMatchObject({ flags: EFIMERO, content: expect.stringMatching(/Entra a un canal de voz/) });
        expect(i.deferReply).not.toHaveBeenCalled();
        expect(presencia.actual(G)).toBeNull();
    });

    test("con el canal lleno o sin permisos avisa en privado y no deja conexión", async () => {
        const lleno = interaccion({ customId: "voz_entrar", canal: canalVoz("v1", { lleno: true }) });
        await voz.handleButton({}, lleno);
        expect(lleno.editReply.mock.calls[0][0].content).toMatch(/❌ .*lleno/);
        expect(presencia.actual(G)).toBeNull();

        const sinPermisos = interaccion({ customId: "voz_entrar", canal: canalVoz("v1", { permisos: false }) });
        await voz.handleButton({}, sinPermisos);
        expect(sinPermisos.editReply.mock.calls[0][0].content).toMatch(/❌ .*permisos/);
        expect(presencia.actual(G)).toBeNull();
    });
});

describe("📍 Elegir canal y duración", () => {
    test("el formulario trae canal de voz y las duraciones de presencia con la ventaja por nivel", async () => {
        conNivel("baja", 11);
        const i = interaccion({ customId: "voz_elegir", user: "baja" });
        await voz.handleButton({}, i);
        expect(i.showModal).toHaveBeenCalledTimes(1);
        const modal = i.showModal.mock.calls[0][0].toJSON();
        expect(modal.custom_id).toBe("voz_modal_elegir");
        const selectorCanal = modal.components.find((c) => c.component?.custom_id === "canal").component;
        expect(selectorCanal).toMatchObject({ type: 8, channel_types: [2], min_values: 1, max_values: 1 });
        const selectorDuracion = modal.components.find((c) => c.component?.custom_id === "duracion").component;
        expect(selectorDuracion.options.map((o) => o.value)).toEqual(["15", "30", "60", "120", "240"]);
        expect(selectorDuracion.options.find((o) => o.value === "30").default).toBe(true);
        expect(selectorDuracion.options.find((o) => o.value === "240").label).toMatch(/🔒 nivel 12/);
        expect(usosVoz()).toMatchObject({ veces: 1, fallos: 0 });
    });

    test("el envío conecta al canal y la duración elegidos, en privado", async () => {
        const elegido = canalVoz("v9");
        const i = interaccion({
            customId: "voz_modal_elegir",
            canales: { v9: elegido },
            extra: {
                fields: {
                    getSelectedChannels: () => new Map([["v9", {}]]),
                    getStringSelectValues: () => ["60"],
                },
            },
        });
        await voz.handleModal({}, i);
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EFIMERO });
        expect(i.editReply.mock.calls[0][0].content).toMatch(/Conectado a \*\*Voz v9\*\*.*\(1 hora\)/);
        expect(presencia.actual(G).canalId).toBe("v9");
        expect(presencia.actual(G).expira - Date.now()).toBeGreaterThan(59 * 60 * 1000);
    });

    test("4 horas se rechaza sin el nivel 12 y se permite con él", async () => {
        conNivel("baja", 11);
        const armar = (user) => {
            const elegido = canalVoz("v9");
            return interaccion({
                customId: "voz_modal_elegir",
                user,
                canales: { v9: elegido },
                extra: {
                    fields: {
                        getSelectedChannels: () => new Map([["v9", {}]]),
                        getStringSelectValues: () => ["240"],
                    },
                },
            });
        };
        const baja = armar("baja");
        await voz.handleModal({}, baja);
        expect(baja.reply.mock.calls[0][0].content).toMatch(/nivel 12/);
        expect(baja.deferReply).not.toHaveBeenCalled();
        expect(presencia.actual(G)).toBeNull();

        conNivel("alta", 12);
        const alta = armar("alta");
        await voz.handleModal({}, alta);
        expect(alta.editReply.mock.calls[0][0].content).toMatch(/\(4 horas\)/);
        expect(presencia.actual(G).expira - Date.now()).toBeGreaterThan(239 * 60 * 1000);
    });

    test("sin canal elegido o con una duración inválida avisa en privado", async () => {
        const sinCanal = interaccion({
            customId: "voz_modal_elegir",
            extra: {
                fields: {
                    getSelectedChannels: () => new Map(),
                    getStringSelectValues: () => ["30"],
                },
            },
        });
        await voz.handleModal({}, sinCanal);
        expect(sinCanal.reply.mock.calls[0][0]).toMatchObject({ flags: EFIMERO, content: AVISO_CANAL });

        const malDuracion = interaccion({
            customId: "voz_modal_elegir",
            canales: { v1: canalVoz("v1") },
            extra: {
                fields: {
                    getSelectedChannels: () => new Map([["v1", {}]]),
                    getStringSelectValues: () => ["999"],
                },
            },
        });
        await voz.handleModal({}, malDuracion);
        expect(malDuracion.reply.mock.calls[0][0]).toMatchObject({ flags: EFIMERO, content: AVISO_DURACION });
        expect(presencia.actual(G)).toBeNull();
    });
});

describe("+30 min, +2 h y Salir", () => {
    test("+30 min y +2 h se suman a lo que queda", async () => {
        await voz.handleButton({}, interaccion({ customId: "voz_entrar" }));
        const antes = presencia.actual(G).expira;
        const i30 = interaccion({ customId: "voz_mas_30" });
        await voz.handleButton({}, i30);
        expect(i30.reply.mock.calls[0][0].content).toMatch(/Me quedo hasta/);
        expect(presencia.actual(G).expira - antes).toBeGreaterThan(29 * 60 * 1000);
        const despues30 = presencia.actual(G).expira;
        const i120 = interaccion({ customId: "voz_mas_120" });
        await voz.handleButton({}, i120);
        expect(presencia.actual(G).expira - despues30).toBeGreaterThan(119 * 60 * 1000);
    });

    test("+30 min y +2 h sin estar conectado avisan en privado sin error", async () => {
        for (const id of ["voz_mas_30", "voz_mas_120"]) {
            const i = interaccion({ customId: id });
            await expect(voz.handleButton({}, i)).resolves.toBeUndefined();
            expect(i.reply.mock.calls[0][0]).toMatchObject({ flags: EFIMERO, content: expect.stringMatching(/Ya no estoy/) });
        }
    });

    test("Salir dos veces seguidas no da error", async () => {
        await voz.handleButton({}, interaccion({ customId: "voz_entrar" }));
        const conexion = CONNECTION();
        const primera = interaccion({ customId: "voz_salir" });
        await voz.handleButton({}, primera);
        expect(primera.reply.mock.calls[0][0].content).toMatch(/Me he salido/);
        expect(presencia.actual(G)).toBeNull();
        expect(conexion.destroy).toHaveBeenCalled();
        const segunda = interaccion({ customId: "voz_salir" });
        await expect(voz.handleButton({}, segunda)).resolves.toBeUndefined();
        expect(segunda.reply.mock.calls[0][0].content).toMatch(/Ya no estoy/);
        expect(usosVoz()).toMatchObject({ veces: 3, fallos: 0 });
    });

    test("durante una lectura, un sonido o una conversación ni Salir ni cambiar de canal los corta", async () => {
        for (const activo of ["tts", "sonidos", "conversacion"]) {
            presencia.desconectar(G);
            const ch1 = canalVoz("v1");
            await voz.handleButton({}, interaccion({ customId: "voz_entrar", canal: ch1 }));
            const conexion = CONNECTION();
            const spy = jest.spyOn(ocupacion, "ocupado").mockImplementation((g, nombre) => nombre === activo);

            const salir = interaccion({ customId: "voz_salir" });
            await voz.handleButton({}, salir);
            expect(salir.reply.mock.calls[0][0].content).not.toMatch(/Me he salido/);
            expect(presencia.actual(G).canalId).toBe("v1");
            expect(conexion.destroy).not.toHaveBeenCalled();

            const mover = interaccion({ customId: "voz_entrar", canal: canalVoz("v2") });
            await voz.handleButton({}, mover);
            expect(mover.editReply.mock.calls[0][0].content).toMatch(/^❌/);
            expect(presencia.actual(G).canalId).toBe("v1");
            expect(conexion.destroy).not.toHaveBeenCalled();
            spy.mockRestore();
        }
    });
});

describe("aviso de salida y botones antiguos", () => {
    test("5 minutos antes avisa en el canal donde se pidió, con el botón +2 h que alarga la estancia", async () => {
        jest.useFakeTimers();
        const canalTexto = { send: jest.fn(async () => {}) };
        await voz.handleButton({}, interaccion({ customId: "voz_entrar", channel: canalTexto }));
        const antes = presencia.actual(G).expira;
        await jest.advanceTimersByTimeAsync((presencia.MINUTOS - presencia.AVISO_MINUTOS) * 60 * 1000);
        expect(canalTexto.send).toHaveBeenCalledTimes(1);
        const payload = canalTexto.send.mock.calls[0][0];
        expect(payload.content).toMatch(/5 minutos.*Voz v1/);
        expect(payload.components[0].components[0].data).toMatchObject({ custom_id: "conectar_mas_120", label: "+2 h" });

        const boton = interaccion({ customId: "conectar_mas_120" });
        await voz.handleConectar({}, boton);
        expect(boton.update.mock.calls[0][0].content).toMatch(/Me quedo hasta/);
        expect(presencia.actual(G).expira).toBeGreaterThan(antes + 119 * 60 * 1000);
    });

    test("el aviso de salida solo trae el botón +2 h", () => {
        const payload = avisoSalida({ canalNombre: "Voz v1", minutos: 5 });
        expect(payload.components).toHaveLength(1);
        expect(payload.components[0].components.map((b) => b.data.custom_id)).toEqual(["conectar_mas_120"]);
        expect(payload.allowedMentions).toEqual({ parse: [] });
    });

    test("el permiso de bloqueo y los botones conectar_* usan el ACL de voz, no el antiguo de conectar", () => {
        const ctx = { guildId: G, channelId: "texto-1", member: { roles: { cache: new Set() }, permissions: { has: () => false } } };
        guildSettings.setCommandAcl(G, "conectar", { enabled: false });
        expect(conectarVoz.bloqueo(ctx)).toBeNull();
        guildSettings.setCommandAcl(G, "voz", { enabled: false });
        expect(conectarVoz.bloqueo(ctx)).toMatch(/\/voz está deshabilitado/);
    });
});
