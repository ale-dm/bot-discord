// 👂 Escuchar del panel /voz (#971): a ti o a otra persona de tu mismo canal de voz, con el permiso `voz`; y el bucle
// de turnos: cada frase reconocida va al Duende por voz y se vuelve a escuchar en una ventana corta; un silencio en el
// primer turno avisa en el canal de texto. No hay micro ni Vosk: el STT se sustituye por un callback que se dispara a mano.
jest.mock("../src/services/stt", () => ({ listenAndTranscribe: jest.fn() }));
jest.mock("../src/services/duende/chat/hablar", () => ({ hablar: jest.fn() }));

const db = require("../src/core/db");
const stt = require("../src/services/stt");
const { hablar } = require("../src/services/duende/chat/hablar");
const guildSettings = require("../src/systems/guildSettings");
const presencia = require("../src/systems/presencia");
const ocupacion = require("../src/systems/ocupacion");
const escucharVoz = require("../src/systems/escucharVoz");
const panelEscuchar = require("../src/paneles/voz/escuchar");
const voz = require("../src/commands/voz/voz");

const G = "g-escuchar";
const EFIMERO = 64;
const CLIENTE = { id: "bot" };
const CANAL_VOZ = { id: "voz-1", name: "Sala" };

function miembro(id, canalId = CANAL_VOZ.id, nombre = id) {
    // "sin-voz": el miembro no tiene estado de voz en absoluto (no está conectado ni en un canal).
    return { id, displayName: nombre, voice: canalId === "sin-voz" ? undefined : { channelId: canalId } };
}

function interaccion({ enCanal = true, usuarioElegido = null, miembros = {}, textoCanal = null, customId = "" } = {}) {
    const yo = { id: "ana", username: "ana", tag: "ana#0001" };
    const tuMiembro = miembro("ana", enCanal ? CANAL_VOZ.id : null);
    const canal = textoCanal ?? { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
    return {
        client: CLIENTE,
        guildId: G,
        channelId: canal.id ?? "texto-1",
        customId,
        member: {
            displayName: "ana",
            voice: { channel: enCanal ? CANAL_VOZ : null },
            permissions: { has: () => false },
            roles: { cache: new Map() },
        },
        memberPermissions: { has: () => false },
        guild: {
            id: G,
            members: {
                fetch: jest.fn(async (id) => {
                    if (id === "ana") return tuMiembro;
                    if (miembros[id] !== undefined) {
                        if (miembros[id] instanceof Error) throw miembros[id];
                        return miembros[id];
                    }
                    throw new Error("Unknown Member");
                }),
            },
        },
        user: yo,
        channel: canal,
        fields: {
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
const usosVoz = () =>
    db
        .prepare(
            "SELECT COALESCE(SUM(veces), 0) AS veces, COALESCE(SUM(fallos), 0) AS fallos FROM comandos_uso WHERE guildId = ? AND comando = 'voz'",
        )
        .get(G);

beforeEach(() => {
    stt.listenAndTranscribe.mockReset().mockResolvedValue(undefined);
    hablar.mockReset().mockResolvedValue(undefined);
    escucharVoz._reiniciar();
    presencia.desconectar(G);
    db.prepare("DELETE FROM comandos_uso WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM command_acl WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    guildSettings.invalidarAjustes(G);
});

afterEach(() => {
    escucharVoz._reiniciar();
    jest.restoreAllMocks();
});

describe("a quién se escucha", () => {
    test("el comando /escuchar ya no existe y el formulario es para elegir a otra persona", () => {
        expect(() => require("../src/commands/voz/escuchar")).toThrow();
        const modal = panelEscuchar.modalEscuchar().toJSON();
        expect(modal.custom_id).toBe("voz_modal_escuchar");
        const selector = modal.components[0].component;
        expect(selector).toMatchObject({ custom_id: "usuario", type: 5, min_values: 1, max_values: 1, required: true });
    });

    test("si no estás en un canal de voz, no se escucha a nadie y se avisa en privado", async () => {
        const i = interaccion({ enCanal: false });
        await panelEscuchar.aMi(i);
        expect(i.reply).toHaveBeenCalledWith(expect.objectContaining({ content: "¡Debes estar en un canal de voz!", flags: EFIMERO }));
        expect(stt.listenAndTranscribe).not.toHaveBeenCalled();
    });

    test("por defecto se escucha a quien lo pide, en su canal, y se confirma en privado que es por turnos", async () => {
        const i = interaccion();
        await panelEscuchar.aMi(i);
        expect(i.reply).toHaveBeenCalledWith(
            expect.objectContaining({
                content: expect.stringMatching(/💬 Conversación por turnos empezada: escucho a \*\*ana\*\*/),
                flags: EFIMERO,
            }),
        );
        const [cliente, guildId, canalId, userId, , opciones] = turnos()[0];
        expect(cliente).toBe(CLIENTE);
        expect([guildId, canalId, userId]).toEqual([G, CANAL_VOZ.id, "ana"]);
        expect(opciones.alAbandonar).toEqual(expect.any(Function));
        expect(opciones.signal).toBeInstanceOf(AbortSignal);
        expect(opciones.timeoutMs).toBeGreaterThan(290000);
        expect(opciones.timeoutMs).toBeLessThanOrEqual(300000);
    });

    test("con el formulario se escucha a la persona elegida, si está en el mismo canal", async () => {
        const bea = { id: "bea", username: "bea", tag: "bea#0002" };
        const i = interaccion({ usuarioElegido: bea, miembros: { bea: miembro("bea") } });
        await panelEscuchar.enviarModal(i);
        expect(turnos()[0][3]).toBe("bea");
        expect(i.reply.mock.calls[0][0].content).toBe(
            "💬 Conversación por turnos empezada: escucho a **bea** en su próxima intervención de voz. Púlsame 📞 Colgar en /voz para terminarla (corta tras 5 min sin hablar y a los 30 min como máximo).",
        );
    });

    test("sin elegir persona en el formulario, avisa y no escucha", async () => {
        const i = interaccion();
        await panelEscuchar.enviarModal(i);
        expect(i.reply).toHaveBeenCalledWith({ content: panelEscuchar.SIN_USUARIO, flags: EFIMERO });
        expect(stt.listenAndTranscribe).not.toHaveBeenCalled();
    });

    test("si la persona elegida no se puede consultar, se dice que debe estar en tu canal", async () => {
        const cai = { id: "cai", username: "cai", tag: "cai#0003" };
        const i = interaccion({ usuarioElegido: cai, miembros: { cai: new Error("Unknown Member") } });
        await panelEscuchar.enviarModal(i);
        expect(i.reply.mock.calls[0][0].content).toBe("Ese usuario debe estar en tu mismo canal de voz para poder escucharlo.");
        expect(stt.listenAndTranscribe).not.toHaveBeenCalled();
    });

    test("si la persona elegida está en otro canal, no se escucha", async () => {
        const dan = { id: "dan", username: "dan", tag: "dan#0004" };
        const i = interaccion({ usuarioElegido: dan, miembros: { dan: miembro("dan", "otro-canal") } });
        await panelEscuchar.enviarModal(i);
        expect(i.reply.mock.calls[0][0].content).toMatch(/mismo canal de voz/);
        expect(stt.listenAndTranscribe).not.toHaveBeenCalled();
    });

    test("si la persona elegida no tiene estado de voz, no se escucha", async () => {
        const eli = { id: "eli", username: "eli", tag: "eli#0005" };
        const i = interaccion({ usuarioElegido: eli, miembros: { eli: miembro("eli", "sin-voz") } });
        await panelEscuchar.enviarModal(i);
        expect(i.reply.mock.calls[0][0].content).toMatch(/mismo canal de voz/);
        expect(stt.listenAndTranscribe).not.toHaveBeenCalled();
    });
});

describe("el botón Escuchar del panel /voz", () => {
    test("voz_escuchar inicia la escucha, apunta uso y pulsarlo dos veces seguidas no deja dos escuchas", async () => {
        const primera = interaccion({ customId: "voz_escuchar" });
        await voz.handleButton({}, primera);
        expect(primera.reply.mock.calls[0][0]).toEqual({
            content: expect.stringMatching(/💬 Conversación por turnos empezada: escucho a \*\*ana\*\*/),
            flags: EFIMERO,
        });
        expect(turnos()).toHaveLength(1);

        const segunda = interaccion({ customId: "voz_escuchar" });
        await voz.handleButton({}, segunda);
        expect(segunda.reply.mock.calls[0][0].flags).toBe(EFIMERO);
        expect(segunda.reply.mock.calls[0][0].content).toMatch(/Ya hay una conversación por turnos con \*\*ana\*\*/);
        expect(turnos()).toHaveLength(1);
        expect(usosVoz()).toMatchObject({ veces: 2, fallos: 0 });
    });

    test("voz_escuchar_otro abre el formulario y el envío escucha a la persona elegida", async () => {
        const abre = interaccion({ customId: "voz_escuchar_otro" });
        await voz.handleButton({}, abre);
        expect(abre.showModal).toHaveBeenCalledTimes(1);
        expect(abre.showModal.mock.calls[0][0].toJSON().custom_id).toBe("voz_modal_escuchar");
        expect(turnos()).toHaveLength(0);

        const bea = { id: "bea", username: "bea" };
        const envia = interaccion({ customId: "voz_modal_escuchar", usuarioElegido: bea, miembros: { bea: miembro("bea") } });
        await voz.handleModal({}, envia);
        expect(turnos()[0][3]).toBe("bea");
        expect(envia.reply.mock.calls[0][0].content).toContain("💬 Conversación por turnos empezada: escucho a **bea**");
        expect(usosVoz()).toMatchObject({ veces: 2, fallos: 0 });
    });

    test("respeta el permiso de comando voz en el botón y en el formulario", async () => {
        guildSettings.setCommandAcl(G, "voz", { enabled: false });
        const boton = interaccion({ customId: "voz_escuchar" });
        await voz.handleButton({}, boton);
        expect(boton.reply.mock.calls[0][0]).toMatchObject({
            flags: EFIMERO,
            content: expect.stringMatching(/\/voz está deshabilitado/),
        });
        expect(turnos()).toHaveLength(0);

        const modal = interaccion({
            customId: "voz_modal_escuchar",
            usuarioElegido: { id: "bea", username: "bea" },
            miembros: { bea: miembro("bea") },
        });
        await voz.handleModal({}, modal);
        expect(modal.reply.mock.calls[0][0]).toMatchObject({
            flags: EFIMERO,
            content: expect.stringMatching(/\/voz está deshabilitado/),
        });
        expect(turnos()).toHaveLength(0);
    });

    test("con el bot de guardia, leyendo o en conversación no escucha y lo explica en privado", async () => {
        const casos = [
            [{ spy: "guardia", valor: { guardia: { porUserId: "ana" }, canalNombre: "Sala" } }, /de guardia/],
            [{ ocupado: "tts" }, /leyendo por \/voz/],
            [{ ocupado: "sonidos" }, /suena un sonido/],
            [{ ocupado: "conversacion" }, /conversación de voz en marcha/],
            [{ presencia: { canalId: "otro", canalNombre: "Otra" } }, /estoy en \*\*Otra\*\* por \/voz/],
        ];
        for (const [estado, esperado] of casos) {
            const espiaPresencia = jest.spyOn(presencia, "actual");
            if (estado.spy === "guardia") {
                espiaPresencia.mockReturnValue(estado.valor);
                jest.spyOn(presencia, "avisoGuardia").mockReturnValue("🛡️ Estoy de guardia en **Sala**.");
            } else if (estado.presencia) {
                espiaPresencia.mockReturnValue(estado.presencia);
            } else {
                espiaPresencia.mockReturnValue(null);
            }
            const espiaOcupacion = jest.spyOn(ocupacion, "ocupado").mockImplementation((g, nombre) => nombre === estado.ocupado);
            const i = interaccion();
            await panelEscuchar.aMi(i);
            expect(i.reply.mock.calls[0][0].flags).toBe(EFIMERO);
            expect(i.reply.mock.calls[0][0].content).toMatch(esperado);
            expect(stt.listenAndTranscribe).not.toHaveBeenCalled();
            espiaPresencia.mockRestore();
            espiaOcupacion.mockRestore();
        }
    });
});

describe("turnos de conversación", () => {
    test("cada frase reconocida se responde por voz y el Duende vuelve a escuchar en la ventana corta", async () => {
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn() };
        await panelEscuchar.aMi(interaccion({ textoCanal: canal }));

        await ultimoCallback()("¿qué hora es?", { guild: { id: "g" }, user: { id: "ana" } });

        expect(hablar).toHaveBeenCalledTimes(1);
        const [cliente, opciones] = hablar.mock.calls[0];
        expect(cliente).toBe(CLIENTE);
        expect(opciones).toMatchObject({
            guild: { id: "g" },
            channel: canal,
            user: { id: "ana" },
            forceVoiceReply: true,
            silentTextReply: true,
        });
        expect(opciones.options.getSubcommand()).toBe("talk");
        expect(opciones.options.getString("texto")).toBe("¿qué hora es?");
        expect(opciones.options.getString("otra")).toBeNull();
        await expect(opciones.deferReply()).resolves.toBeUndefined();
        await expect(opciones.editReply()).resolves.toBeUndefined();
        await expect(opciones.followUp()).resolves.toBeUndefined();

        expect(turnos()).toHaveLength(2);
        expect(turnos()[1][5].alAbandonar).toEqual(expect.any(Function));
        expect(turnos()[1][5].timeoutMs).toBeGreaterThan(290000); // 5 min sin hablar, no 60 s
        expect(turnos()[1][5].timeoutMs).toBeLessThanOrEqual(300000);
        expect(turnos()[1][3]).toBe("ana");
    });

    test("una frase vacía en el primer turno avisa en el canal de texto de que no se ha entendido y vuelve a escuchar", async () => {
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        await panelEscuchar.aMi(interaccion({ textoCanal: canal }));
        await ultimoCallback()("   ", {});
        expect(canal.send).toHaveBeenCalledWith(
            "No pude entender el audio. Habla 2-4s más cerca del micro y deja 1-2s de silencio al final.",
        );
        expect(hablar).not.toHaveBeenCalled();
        expect(turnos()).toHaveLength(2);
        expect(escucharVoz.estaEscuchando(G)).toBe(true);
    });

    test("si el canal no es de texto, el aviso de no entender no se intenta", async () => {
        const canal = { id: "voz-texto", isTextBased: () => false, send: jest.fn() };
        await panelEscuchar.aMi(interaccion({ textoCanal: canal }));
        await expect(ultimoCallback()(null, {})).resolves.toBeUndefined();
        expect(canal.send).not.toHaveBeenCalled();
    });

    test("si el aviso no se puede enviar, se sigue sin romper", async () => {
        const canal = {
            id: "texto-1",
            isTextBased: () => true,
            send: jest.fn(async () => Promise.reject(new Error("Missing Permissions"))),
        };
        await panelEscuchar.aMi(interaccion({ textoCanal: canal }));
        await expect(ultimoCallback()(undefined, {})).resolves.toBeUndefined();
        await new Promise((r) => setImmediate(r));
        expect(canal.send).toHaveBeenCalledTimes(2); // aviso de inicio + no entendido
    });

    test("si se pide «vete» y el Duende sale de voz, la escucha termina limpia y avisa del fin", async () => {
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        hablar.mockImplementation(async (cliente, interaccion) => {
            interaccion.vozDesconectada = true;
        });
        await panelEscuchar.aMi(interaccion({ textoCanal: canal }));
        canal.send.mockClear();
        await ultimoCallback()("duende, vete", { guild: {}, user: {} });
        expect(hablar).toHaveBeenCalledTimes(1);
        expect(turnos()).toHaveLength(1);
        expect(canal.send).toHaveBeenCalledTimes(1);
        expect(canal.send).toHaveBeenCalledWith({
            content: "🔴 Conversación por turnos terminada (pedido por voz).",
            allowedMentions: { parse: [] },
        });
        expect(escucharVoz.estaEscuchando(G)).toBe(false);
    });

    test("en un turno de re-armado, una transcripción vacía vuelve a escuchar sin aviso", async () => {
        const canal = { id: "texto-1", isTextBased: () => true, send: jest.fn(async () => {}) };
        await panelEscuchar.aMi(interaccion({ textoCanal: canal }));
        canal.send.mockClear();
        await ultimoCallback()("hola", { guild: {}, user: {} }); // abre el re-armado
        expect(turnos()).toHaveLength(2);

        await ultimoCallback()("", {});
        expect(turnos()).toHaveLength(3);
        expect(canal.send).not.toHaveBeenCalled();
        expect(escucharVoz.estaEscuchando(G)).toBe(true);
    });
});

describe("abandono de la escucha", () => {
    test("stt avisa del abandono y libera la sesión; un aviso viejo no libera una sesión más nueva", async () => {
        await panelEscuchar.aMi(interaccion());
        const avisoViejo = turnos()[0][5].alAbandonar;
        expect(avisoViejo).toEqual(expect.any(Function));
        avisoViejo("conexion");
        expect(escucharVoz.estaEscuchando(G)).toBe(false);

        const bea = { id: "bea", username: "bea" };
        const segunda = interaccion({ usuarioElegido: bea, miembros: { bea: miembro("bea") } });
        await panelEscuchar.enviarModal(segunda);
        expect(segunda.reply.mock.calls[0][0].content).toContain("💬 Conversación por turnos empezada: escucho a **bea**");
        expect(escucharVoz.estaEscuchando(G)).toBe(true);

        avisoViejo("conexion"); // llega tarde: no debe liberar la escucha nueva
        expect(escucharVoz.estaEscuchando(G)).toBe(true);

        const tercera = interaccion();
        await panelEscuchar.aMi(tercera);
        expect(tercera.reply.mock.calls[0][0].content).toMatch(/Ya hay una conversación por turnos con \*\*bea\*\*/);
        expect(turnos()).toHaveLength(2);
    });
});

describe("errores", () => {
    test("si no se puede empezar a escuchar, se registra, libera la escucha y no falla", async () => {
        stt.listenAndTranscribe.mockRejectedValueOnce(new Error("sin conexión de voz"));
        const i = interaccion();
        await expect(panelEscuchar.aMi(i)).resolves.toBeUndefined();
        await new Promise((r) => setImmediate(r));
        expect(i.reply).toHaveBeenCalledTimes(1);
        expect(escucharVoz.estaEscuchando(G)).toBe(false);
    });

    test("si la IA lanza al responder, la escucha termina y no se re-arma", async () => {
        hablar.mockRejectedValueOnce(new Error("Gemini caído"));
        await panelEscuchar.aMi(interaccion());
        await expect(ultimoCallback()("hola", { guild: {}, user: {} })).resolves.toBeUndefined();
        expect(turnos()).toHaveLength(1);
        expect(escucharVoz.estaEscuchando(G)).toBe(false);
    });
});
