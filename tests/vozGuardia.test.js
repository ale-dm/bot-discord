// 🛡️ Guardia desde el panel /voz (#970): ponerla en tu canal o en uno elegido, moverla y dejarla en privado, con las
// reglas de siempre (nivel 20 y admins), permiso `voz`, uso de comandos, sin tocar lecturas ni conversación, y que la
// guardia anterior se vea en el panel y siga tras reiniciar. BD en memoria; @discordjs/voice simulado.
process.env.DATA_DIR = require("fs").mkdtempSync(require("path").join(require("os").tmpdir(), "el-duende-voz-guardia-"));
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

const voice = require("@discordjs/voice");
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const presencia = require("../src/systems/presencia");
const ocupacion = require("../src/systems/ocupacion");
const guardia = require("../src/systems/guardia");
const guildSettings = require("../src/systems/guildSettings");
const voz = require("../src/commands/voz/voz");
const { pantallaPanel, textoEstado } = require("../src/paneles/voz/panel");
const { NO_CANAL, CANAL_INVALIDO, SIN_GUARDIA, DEJADA } = require("../src/paneles/voz/guardia");
const { IDS } = require("../src/paneles/voz/constantes");

const G = "g-voz-guardia";
const EFIMERO = MessageFlags.Ephemeral;

const guild = {
    id: G,
    voiceAdapterCreator: () => {},
    members: { me: { id: "bot" } },
    channels: { cache: new Map(), fetch: jest.fn(async (id) => canales.get(id) ?? null) },
};
const canalVoz = (id, permisos = true) => ({
    id,
    name: `Voz ${id}`,
    guild,
    isVoiceBased: () => true,
    permissionsFor: () => (permisos ? { has: () => true } : null),
});
const canales = new Map([
    ["v1", canalVoz("v1")],
    ["v2", canalVoz("v2")],
    ["v-cerrado", canalVoz("v-cerrado", false)],
]);
guild.channels.cache = new Map(canales);

function interaccion({ customId = "", userId = "ana", admin = false, enCanal = null, elegido = null, sinCanal = false } = {}) {
    const permisos = { has: (p) => Boolean(admin && p === "Administrator") };
    return {
        guildId: G,
        guild,
        channelId: "texto-1",
        channel: { messages: { delete: jest.fn(async () => {}) }, send: jest.fn(async () => {}) },
        customId,
        user: { id: userId, username: userId, globalName: userId, tag: userId },
        member: { id: userId, displayName: userId, permissions: permisos, voice: { channel: enCanal ? canales.get(enCanal) : null } },
        memberPermissions: permisos,
        fields: {
            getSelectedChannels: () => (sinCanal ? new Map() : new Map([[elegido ?? "v1", { id: elegido ?? "v1" }]])),
        },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
    };
}

const fila = () => db.prepare("SELECT * FROM guardia_voz WHERE guildId = ?").get(G);
const conNivel = (userId, nivel) =>
    db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, nivel) VALUES (?, ?, ?)").run(G, userId, nivel);
const usosVoz = () =>
    db
        .prepare(
            "SELECT COALESCE(SUM(veces), 0) AS veces, COALESCE(SUM(fallos), 0) AS fallos FROM comandos_uso WHERE guildId = ? AND comando = 'voz'",
        )
        .get(G);
const sembrarGuardia = (canalId = "v1", porUserId = "ana", creada = 1_700_000_000_000) =>
    db.prepare("INSERT INTO guardia_voz (guildId, canalId, porUserId, creada_en) VALUES (?, ?, ?, ?)").run(G, canalId, porUserId, creada);
const pulsar = (opciones) => {
    const i = interaccion(opciones);
    return voz.handleButton({}, i).then(() => i);
};
const enviarModal = (opciones) => {
    const i = interaccion({ customId: IDS.modalGuardia, ...opciones });
    return voz.handleModal({}, i).then(() => i);
};
const ponerComo = async (userId = "ana", canalId = "v1") => {
    const i = interaccion({ customId: IDS.guardia, userId, enCanal: canalId });
    await voz.handleButton({}, i);
};

beforeEach(() => {
    presencia.desconectar(G);
    guardia.apagando(false);
    conexiones.length = 0;
    voice.entersState.mockImplementation(async () => {});
    db.prepare("DELETE FROM guardia_voz").run();
    db.prepare("DELETE FROM xp_users WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM comandos_uso WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM command_acl WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    guildSettings.invalidarAjustes(G);
    conNivel("ana", 20);
    conNivel("luis", 20);
});

afterEach(() => {
    presencia.desconectar(G);
    guardia.apagando(false);
    jest.clearAllMocks();
    jest.restoreAllMocks();
});

describe("🛡️ El botón Guardia del panel /voz", () => {
    test("el panel público lo trae y deja sitio a las demás acciones", () => {
        const p = JSON.parse(JSON.stringify(pantallaPanel(G, { liveDesactivado: () => false, hayConversacionActiva: () => false })));
        const filas = p.components[0].components.filter((c) => c.type === 1);
        expect(filas).toHaveLength(4);
        expect(filas[1].components).toHaveLength(5);
        expect(filas[2].components.map((b) => b.custom_id)).toEqual(["voz_escuchar", "voz_escuchar_otro", "voz_conversacion"]);
        expect(filas[3].components.map((b) => b.custom_id)).toEqual(["voz_frases", "voz_guardia", "voz_mi_voz"]);
        expect(filas.every((f) => f.components.length <= 5)).toBe(true);
    });

    test("en tu canal la pone de una pulsación, en privado, y apunta el uso", async () => {
        const i = await pulsar({ customId: IDS.guardia, enCanal: "v1" });
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EFIMERO });
        expect(i.editReply.mock.calls[0][0]).toMatch(/De guardia en \*\*Voz v1\*\*/);
        expect(guardia.actual(G)).toMatchObject({ canalId: "v1", porUserId: "ana" });
        expect(fila()).toMatchObject({ canalId: "v1", porUserId: "ana" });
        expect(usosVoz()).toMatchObject({ veces: 1, fallos: 0 });
    });

    test("sin estar en un canal de voz abre el formulario de solo canales de voz y no conecta", async () => {
        const i = await pulsar({ customId: IDS.guardia });
        expect(i.showModal).toHaveBeenCalledTimes(1);
        const modal = i.showModal.mock.calls[0][0].toJSON();
        expect(modal.custom_id).toBe(IDS.modalGuardia);
        expect(modal.components[0].label.length).toBeLessThanOrEqual(45);
        expect(modal.components[0].component).toMatchObject({ custom_id: "canal", channel_types: [2], min_values: 1, max_values: 1 });
        expect(conexiones).toHaveLength(0);
        expect(fila()).toBeUndefined();
        expect(usosVoz()).toMatchObject({ veces: 1, fallos: 0 });
    });

    test("el formulario pone la guardia en el canal elegido y la respuesta es privada", async () => {
        const i = await enviarModal({ elegido: "v2" });
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EFIMERO });
        expect(i.editReply.mock.calls[0][0]).toMatch(/De guardia en \*\*Voz v2\*\*/);
        expect(fila()).toMatchObject({ canalId: "v2" });
        expect(usosVoz()).toMatchObject({ veces: 1, fallos: 0 });
    });

    test("el formulario sin canal válido avisa en privado y no conecta", async () => {
        const sinCanal = await enviarModal({ sinCanal: true });
        expect(sinCanal.editReply.mock.calls[0][0]).toBe(CANAL_INVALIDO);
        expect(conexiones).toHaveLength(0);
        expect(fila()).toBeUndefined();

        const inexistente = await enviarModal({ elegido: "no-existe" });
        expect(inexistente.editReply.mock.calls[0][0]).toBe(CANAL_INVALIDO);
        expect(conexiones).toHaveLength(0);
    });

    test("pulsarlo dos veces seguidas no reconecta: la segunda vez enseña la guardia activa", async () => {
        await pulsar({ customId: IDS.guardia, enCanal: "v1" });
        const segunda = await pulsar({ customId: IDS.guardia, enCanal: "v1" });
        expect(segunda.reply.mock.calls[0][0]).toMatchObject({ flags: EFIMERO });
        expect(segunda.reply.mock.calls[0][0].content).toMatch(/Estoy de guardia en \*\*Voz v1\*\*/);
        const ids = segunda.reply.mock.calls[0][0].components[0].components.map((b) => b.data.custom_id);
        expect(ids).toEqual([IDS.guardiaElegir, IDS.guardiaDejar]);
        expect(conexiones).toHaveLength(1);
        expect(conexiones[0].destroy).not.toHaveBeenCalled();
        expect(fila()).toMatchObject({ canalId: "v1" });
        expect(usosVoz()).toMatchObject({ veces: 2, fallos: 0 });
    });

    test("sin el nivel 20 no se pone ni abre el formulario y lo dice en privado", async () => {
        conNivel("luis", 19);
        const enVoz = await pulsar({ customId: IDS.guardia, userId: "luis", enCanal: "v1" });
        expect(enVoz.reply.mock.calls[0][0]).toMatchObject({
            flags: EFIMERO,
            content: expect.stringMatching(/nivel 20/),
        });
        const sinVoz = await pulsar({ customId: IDS.guardia, userId: "luis" });
        expect(sinVoz.showModal).not.toHaveBeenCalled();
        expect(conexiones).toHaveLength(0);
        expect(fila()).toBeUndefined();
    });

    test("sin permisos de Conectar o Hablar avisa del motivo y no guarda nada", async () => {
        const i = await pulsar({ customId: IDS.guardia, enCanal: "v-cerrado" });
        expect(i.editReply.mock.calls[0][0]).toMatch(/Me faltan permisos/);
        expect(conexiones).toHaveLength(0);
        expect(fila()).toBeUndefined();
    });

    test("si Discord no responde al entrar, avisa en privado, cierra la conexión y no guarda la guardia", async () => {
        voice.entersState.mockRejectedValueOnce(new Error("no responde"));
        const i = await pulsar({ customId: IDS.guardia, enCanal: "v1" });
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EFIMERO });
        expect(i.editReply.mock.calls[0][0]).toMatch(/❌ No pude entrar al canal/);
        expect(conexiones).toHaveLength(1);
        expect(conexiones[0].destroy).toHaveBeenCalled();
        expect(guardia.actual(G)).toBeNull();
        expect(fila()).toBeUndefined();
        expect(usosVoz()).toMatchObject({ veces: 1, fallos: 0 });
    });

    test("con una lectura o una conversación en marcha no la pone y explica el motivo", async () => {
        for (const [ocupante, motivo] of [
            ["tts", /hablando por \/voz/],
            ["conversacion", /conversación de voz/],
        ]) {
            const espia = jest.spyOn(ocupacion, "ocupado").mockImplementation((g, nombre) => nombre === ocupante);
            const i = await pulsar({ customId: IDS.guardia, enCanal: "v1" });
            expect(i.editReply.mock.calls[0][0]).toMatch(motivo);
            expect(fila()).toBeUndefined();
            expect(conexiones).toHaveLength(0);
            espia.mockRestore();
        }
    });

    test("respeta el permiso `voz` del servidor en botones y formularios", async () => {
        guildSettings.setCommandAcl(G, "voz", { enabled: false });
        const boton = await pulsar({ customId: IDS.guardia, enCanal: "v1" });
        expect(boton.reply.mock.calls[0][0]).toMatchObject({
            flags: EFIMERO,
            content: expect.stringMatching(/\/voz está deshabilitado/),
        });
        const modal = await enviarModal({ elegido: "v1" });
        expect(modal.reply.mock.calls[0][0]).toMatchObject({
            flags: EFIMERO,
            content: expect.stringMatching(/\/voz está deshabilitado/),
        });
        expect(conexiones).toHaveLength(0);
    });
});

describe("🛡️ Con la guardia ya puesta: moverla o dejarla", () => {
    test("otra persona sin admin ni ser quien la puso ve el aviso y la guardia sigue", async () => {
        await ponerComo("ana", "v1");
        const luis = await pulsar({ customId: IDS.guardia, userId: "luis", enCanal: "v2" });
        expect(luis.reply.mock.calls[0][0]).toMatchObject({
            flags: EFIMERO,
            content: expect.stringMatching(/Solo quien puso la guardia/),
        });
        expect(guardia.actual(G)).toMatchObject({ canalId: "v1", porUserId: "ana" });
        expect(conexiones).toHaveLength(1);

        const elegir = await pulsar({ customId: IDS.guardiaElegir, userId: "luis" });
        expect(elegir.reply.mock.calls[0][0].content).toMatch(/Solo quien puso la guardia/);
        expect(elegir.showModal).not.toHaveBeenCalled();
    });

    test("la persona que la puso ve Mover a mi canal si está en otro, y lo mueve sin dejar botones viejos", async () => {
        await ponerComo("ana", "v1");
        const menu = await pulsar({ customId: IDS.guardia, enCanal: "v2" });
        const ids = menu.reply.mock.calls[0][0].components[0].components.map((b) => b.data.custom_id);
        expect(ids).toEqual([IDS.guardiaMover, IDS.guardiaElegir, IDS.guardiaDejar]);

        const mover = await pulsar({ customId: IDS.guardiaMover, enCanal: "v2" });
        expect(mover.deferUpdate).toHaveBeenCalled();
        expect(mover.editReply.mock.calls[0][0]).toMatchObject({
            content: expect.stringMatching(/De guardia en \*\*Voz v2\*\*/),
            components: [],
        });
        expect(guardia.actual(G)).toMatchObject({ canalId: "v2", porUserId: "ana" });
        expect(conexiones[0].destroy).toHaveBeenCalled();
        expect(fila()).toMatchObject({ canalId: "v2" });
    });

    test("moverla dos veces seguidas al mismo canal no reconecta", async () => {
        await ponerComo("ana", "v1");
        await pulsar({ customId: IDS.guardiaMover, enCanal: "v2" });
        const otra = await pulsar({ customId: IDS.guardiaMover, enCanal: "v2" });
        expect(otra.editReply.mock.calls[0][0].content).toMatch(/Ya estoy de guardia en \*\*Voz v2\*\*/);
        expect(conexiones).toHaveLength(2);
        expect(fila()).toMatchObject({ canalId: "v2" });
    });

    test("mover a mi canal sin estar en un canal de voz lo dice en privado y no toca la guardia", async () => {
        await ponerComo("ana", "v1");
        const i = await pulsar({ customId: IDS.guardiaMover });
        expect(i.reply.mock.calls[0][0]).toMatchObject({ flags: EFIMERO, content: NO_CANAL });
        expect(guardia.actual(G).canalId).toBe("v1");
    });

    test("elegir otro canal abre el formulario y mueve la guardia al elegido; un admin también puede", async () => {
        await ponerComo("ana", "v1");
        const elegir = await pulsar({ customId: IDS.guardiaElegir, userId: "jefa", admin: true });
        expect(elegir.showModal.mock.calls[0][0].toJSON().custom_id).toBe(IDS.modalGuardia);
        const enviar = await enviarModal({ userId: "jefa", admin: true, elegido: "v2" });
        expect(enviar.editReply.mock.calls[0][0]).toMatch(/De guardia en \*\*Voz v2\*\*/);
        expect(guardia.actual(G)).toMatchObject({ canalId: "v2", porUserId: "jefa" });
        expect(fila()).toMatchObject({ canalId: "v2", porUserId: "jefa" });
    });

    test("la persona que la puso la deja aunque ya no tenga el nivel 20: se sale y borra el registro", async () => {
        await ponerComo("ana", "v1");
        conNivel("ana", 1);
        const i = await pulsar({ customId: IDS.guardiaDejar });
        expect(i.update.mock.calls[0][0]).toMatchObject({ content: DEJADA, components: [] });
        expect(conexiones[0].destroy).toHaveBeenCalled();
        expect(guardia.actual(G)).toBeNull();
        expect(fila()).toBeUndefined();

        const segunda = await pulsar({ customId: IDS.guardiaDejar });
        expect(segunda.update.mock.calls[0][0]).toMatchObject({ content: SIN_GUARDIA, components: [] });
        expect(fila()).toBeUndefined();
    });

    test("un admin la puede dejar y otra persona no", async () => {
        await ponerComo("ana", "v1");
        const luis = await pulsar({ customId: IDS.guardiaDejar, userId: "luis" });
        expect(luis.reply.mock.calls[0][0]).toMatchObject({
            flags: EFIMERO,
            content: expect.stringMatching(/Solo quien puso la guardia/),
        });
        expect(guardia.actual(G)).not.toBeNull();

        const jefa = await pulsar({ customId: IDS.guardiaDejar, userId: "jefa", admin: true });
        expect(jefa.update.mock.calls[0][0].content).toBe(DEJADA);
        expect(guardia.actual(G)).toBeNull();
        expect(fila()).toBeUndefined();
    });
});

describe("🛡️ Guardia anterior y reinicio", () => {
    test("la guardia guardada antes del cambio se recupera al arrancar, se ve en el panel y sigue en la BD", async () => {
        sembrarGuardia("v1", "ana", 1_700_000_000_000);
        const cliente = { guilds: { cache: new Map([[G, guild]]) } };
        const r = await guardia.recuperarAlArrancar(cliente);
        expect(r).toEqual({ recuperadas: 1, descartadas: 0 });
        expect(guardia.actual(G)).toMatchObject({ canalId: "v1", porUserId: "ana" });
        expect(textoEstado(G)).toBe("🛡️ Estoy de guardia en **Voz v1**.");
        expect(fila()).toMatchObject({ canalId: "v1", porUserId: "ana", creada_en: 1_700_000_000_000 });

        const menu = await pulsar({ customId: IDS.guardia, enCanal: "v1" });
        expect(menu.reply.mock.calls[0][0].content).toMatch(/Estoy de guardia en \*\*Voz v1\*\*/);
    });

    test("tras reiniciar (recarga de módulos) el panel y los botones siguen respondiendo con la guardia puesta", async () => {
        await ponerComo("ana", "v1");
        for (const key of Object.keys(require.cache)) {
            if (key.includes("/src/paneles/voz/") || key.endsWith("/src/commands/voz/voz.js")) delete require.cache[key];
        }
        const recargado = require("../src/commands/voz/voz");
        const i = interaccion({ customId: IDS.guardiaDejar });
        await recargado.handleButton({}, i);
        expect(i.update.mock.calls[0][0].content).toBe(DEJADA);
        expect(guardia.actual(G)).toBeNull();
    });
});

describe("📚 Textos del bot", () => {
    test("los comandos /guardia, /escuchar y /conversación ya no existen y /ayuda no manda a ellos", () => {
        expect(() => require("../src/commands/voz/guardia")).toThrow();
        expect(() => require("../src/commands/voz/escuchar")).toThrow();
        expect(() => require("../src/commands/voz/conversacion")).toThrow();
        const { SECCIONES } = require("../src/commands/general/ayuda").__test;
        const guia = JSON.stringify(SECCIONES);
        expect(guia).not.toContain("/guardia");
        expect(guia).not.toContain("/escuchar");
        expect(guia).not.toContain("/conversación");
        expect(guia).toContain("🛡️ Guardia");
        expect(guia).toContain("👂 Escuchar");
        expect(guia).toContain("💬 Conversación");
    });

    test("la sección Voz de /ayuda no tiene la línea vieja de /voz [canal] y es coherente", () => {
        const { SECCIONES } = require("../src/commands/general/ayuda").__test;
        const vozAyuda = SECCIONES.voz.texto;
        expect(vozAyuda.join("\n")).not.toContain("/voz [canal]");
        expect(vozAyuda.join("\n")).not.toContain("Con `sonido` toca uno al entrar");
        expect(vozAyuda.some((l) => l.includes("`/voz`") && l.includes("👂 Escuchar") && l.includes("💬 Conversación"))).toBe(true);
        expect(vozAyuda.some((l) => l.includes("`/sonidos`"))).toBe(true);
        expect(vozAyuda).toHaveLength(2);
    });

    test("los avisos de la voz no mandan a /escuchar ni a /conversación", () => {
        const conectarVoz = require("../src/systems/conectarVoz");
        const ocupacion = require("../src/systems/ocupacion");
        const espia = jest.spyOn(ocupacion, "ocupado").mockImplementation((g, nombre) => nombre === "conversacion");
        try {
            const r = conectarVoz.salir(G, { getConnection: () => null });
            expect(r.ok).toBe(false);
            expect(r.aviso).toMatch(/📞 Colgar en \/voz/);
            expect(r.aviso).not.toMatch(/\/conversación/);
        } finally {
            espia.mockRestore();
        }
        const { sesiones, comprobarInicio } = require("../src/services/duende/liveVoz/sesion");
        sesiones.set(G, {});
        try {
            const r = comprobarInicio({ guildId: G }, { tertulia: false, soloEscuchaA: null });
            expect(r.error).toMatch(/📞 Colgar en \/voz/);
            expect(r.error).not.toMatch(/\/conversación/);
        } finally {
            sesiones.delete(G);
        }
    });
});
