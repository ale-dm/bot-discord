// 🎧 Probar una frase en privado en /voz (#702): mismo formulario que Decir, audio V2 privado, confirmar con reglas
// de Decir, solo su autor, caducidad en memoria, enfriamiento y sin contar como última lectura hasta soltarla.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const { createComponentRouter } = require("../src/core/componentRouter");
const guildSettings = require("../src/systems/guildSettings");
const vozFavorita = require("../src/systems/vozFavorita");
const vozUltima = require("../src/systems/vozUltima");
const vozPrueba = require("../src/systems/vozPrueba");
const ocupacion = require("../src/systems/ocupacion");
const tts = require("../src/systems/tts");
const vozCmd = require("../src/commands/voz/voz");
const acciones = require("../src/paneles/voz/acciones");
const probar = require("../src/paneles/voz/probar");
const { IDS, PANEL_ANTIGUO } = require("../src/paneles/voz/constantes");
const { FLAG_V2, SIN_MENCIONES } = require("../src/panelSonidos/v2");
const { contarLimites } = require("./helpers/limitesV2");

const G = "g-voz-probar";
const EFIMERO = MessageFlags.Ephemeral;
const PRIVADO = FLAG_V2 | EFIMERO;
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const hijos = (payload) => json(payload).components[0].components;
const textos = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 10)
        .map((c) => c.content);
const botones = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 1)
        .flatMap((f) => f.components.filter((c) => c.type === 2));
const VOZ = { voz: "es-ES-ElviraNeural", velocidad: 0, tono: 0, volumen: 0 };

const canalVoz = (id = "v1") => ({
    id,
    name: `Sala ${id}`,
    guild: { id: G, members: { me: { id: "bot" } } },
    permissionsFor: () => ({ has: (p) => p === "Connect" || p === "Speak" }),
});

function interaccion({
    customId = "",
    userId = "u1",
    nombre = "Ana",
    texto = "Hola a todos",
    voces = [],
    velocidades = [],
    canal = null,
    campos = {},
    ...extra
} = {}) {
    return {
        guildId: G,
        channelId: "c1",
        customId,
        user: { id: userId, username: nombre, globalName: nombre },
        member: { displayName: nombre, voice: { channel: canal } },
        fields: {
            getTextInputValue: jest.fn((id) => (id === "texto" ? texto : (campos[id] ?? ""))),
            getStringSelectValues: jest.fn((id) => (id === "velocidad" ? velocidades : voces)),
        },
        reply: jest.fn(async () => ({})),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => ({})),
        followUp: jest.fn(async () => ({})),
        update: jest.fn(async () => ({})),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
}

const fakeTts = (resultado = { ok: true, id: 7, posicion: 1, arranca: true }) => ({
    MAX_TEXTO: 500,
    encolar: jest.fn(() => resultado),
});

const usosVoz = () =>
    db
        .prepare(
            "SELECT COALESCE(SUM(veces), 0) AS veces, COALESCE(SUM(fallos), 0) AS fallos FROM comandos_uso WHERE guildId = ? AND comando = 'voz'",
        )
        .get(G);

const tokenDe = (payload) => botones(payload)[0].custom_id.slice(IDS.probarSoltar.length);
const sembrar = (texto = "Hola", userId = "u1", ahora = 1000) => vozPrueba.preparar(G, userId, { texto, voz: VOZ }, ahora);

beforeEach(() => {
    db.prepare("DELETE FROM comandos_uso WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM command_acl WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM voz_favorita WHERE guildId = ?").run(G);
    guildSettings.invalidarAjustes(G);
    guildSettings.setSetting(G, "duende.voz", "es-ES-ElviraNeural");
    guildSettings.invalidarAjustes(G);
    tts._reiniciar();
    vozPrueba._reiniciar();
    probar._reiniciar();
});

afterEach(() => {
    tts._reiniciar();
    vozPrueba._reiniciar();
    probar._reiniciar();
    jest.restoreAllMocks();
});

describe("🎧 Probar en el panel /voz (#702)", () => {
    test("el botón abre el mismo formulario que Decir, con la voz guardada marcada, y usa el permiso voz", async () => {
        vozFavorita.guardar(G, "u1", "es-MX-DaliaNeural");
        const i = interaccion({ customId: IDS.probar });
        await vozCmd.handleButton({}, i);
        expect(i.showModal).toHaveBeenCalledTimes(1);
        const modal = i.showModal.mock.calls[0][0].toJSON();
        expect(modal.custom_id).toBe(IDS.modalProbar);
        expect(modal.title).toBe("🎧 Probar en privado");
        const input = modal.components.flatMap((c) => (c.component?.custom_id === "texto" ? [c.component] : []))[0];
        expect(input).toMatchObject({ max_length: 500, required: true });
        const voz = modal.components.flatMap((c) => (c.component?.custom_id === "voz" ? [c.component] : []))[0];
        expect(voz.options.find((o) => o.default)).toMatchObject({
            value: "es-MX-DaliaNeural",
            label: "Dalia — México · mujer",
        });
        const velocidad = modal.components.flatMap((c) => (c.component?.custom_id === "velocidad" ? [c.component] : []))[0];
        expect(velocidad.options.find((o) => o.default)).toMatchObject({ value: "de-siempre", label: "La de siempre" });
        expect(usosVoz()).toMatchObject({ veces: 1, fallos: 0 });

        const router = createComponentRouter();
        router.register(vozCmd, "voz.js");
        const fake = (tipo, customId) => ({
            customId,
            isButton: () => tipo === "button",
            isStringSelectMenu: () => false,
            isUserSelectMenu: () => false,
            isRoleSelectMenu: () => false,
            isChannelSelectMenu: () => false,
            isModalSubmit: () => tipo === "modal",
        });
        expect(router.match(fake("button", IDS.probar))).toMatchObject({ acl: "voz", method: "handleButton" });
        expect(router.match(fake("modal", IDS.modalProbar))).toMatchObject({ acl: "voz", method: "handleModal" });
        expect(router.match(fake("button", `${IDS.probarSoltar}abc`))).toMatchObject({ acl: "voz", method: "handleButton" });
    });

    test("el modal y ▶ Soltar se atienden desde el comando y suman uso de voz", async () => {
        const enviar = jest.spyOn(acciones, "enviarProbar").mockResolvedValue();
        const m = interaccion({ customId: IDS.modalProbar });
        await vozCmd.handleModal({}, m);
        expect(enviar).toHaveBeenCalledWith(m);
        const confirmar = jest.spyOn(acciones, "confirmarPrueba").mockResolvedValue();
        const b = interaccion({ customId: `${IDS.probarSoltar}tok` });
        await vozCmd.handleButton({}, b);
        expect(confirmar).toHaveBeenCalledWith(b, "tok");
        expect(usosVoz()).toMatchObject({ veces: 2, fallos: 0 });
    });

    test("la vista privada es V2 con audio y un solo botón de confirmar, sin encolar ni contar como última lectura", async () => {
        const i = interaccion({ texto: "Hola <@123> a todos" });
        const sintetizar = jest.fn(async () => Buffer.from("wav"));
        const sistema = fakeTts();
        const guardar = jest.spyOn(vozUltima, "guardar");
        await probar.enviarModal(i, { tts: sistema, sintetizar, ahora: 1000 });

        expect(i.deferReply).toHaveBeenCalledWith({ flags: EFIMERO });
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.flags).toBe(FLAG_V2);
        expect(payload.flags & EFIMERO).toBe(0);
        expect(payload.allowedMentions).toEqual(SIN_MENCIONES);
        expect(payload).not.toHaveProperty("content");
        expect(payload).not.toHaveProperty("embeds");
        expect(payload.attachments).toEqual([]);
        expect(json(payload).components[0]).toMatchObject({ type: 17, accent_color: 0x3498db });
        expect(hijos(payload).map((c) => c.type)).toEqual([10, 13, 1]);
        expect(hijos(payload)[1]).toEqual({ type: 13, file: { url: `attachment://${probar.ARCHIVO}` } });
        expect(payload.files).toHaveLength(1);
        expect(payload.files[0].name).toBe(probar.ARCHIVO);
        expect(textos(payload)[0]).toContain("Prueba en privado");
        expect(textos(payload)[0]).toContain("Hola");
        expect(textos(payload)[0]).not.toContain("<@123>");
        expect(textos(payload)[0]).toContain("Elvira");
        expect(botones(payload)).toEqual([
            expect.objectContaining({ custom_id: expect.stringMatching(/^voz_probar_soltar_/), label: "▶ Soltar en el canal" }),
        ]);
        expect(contarLimites(payload).componentes).toBe(5);
        expect(sintetizar).toHaveBeenCalledWith("Hola <@123> a todos", expect.objectContaining({ voice: "es-ES-ElviraNeural" }));
        expect(sistema.encolar).not.toHaveBeenCalled();
        expect(guardar).not.toHaveBeenCalled();
        expect(vozUltima.obtener(G)).toBeNull();

        const token = tokenDe(payload);
        expect(vozPrueba.obtener(token, { guildId: G, userId: "u1", ahora: 1000 })).toEqual({
            texto: "Hola <@123> a todos",
            voz: expect.objectContaining({ voz: "es-ES-ElviraNeural", velocidad: 0 }),
        });
    });

    test("si falla la generación avisa en privado sin guardar la prueba y deja reintentar", async () => {
        const sistema = fakeTts();
        const i = interaccion();
        await probar.enviarModal(i, {
            tts: sistema,
            sintetizar: jest.fn(async () => Promise.reject(new Error("Edge caído"))),
            ahora: 1000,
        });
        expect(i.editReply).toHaveBeenCalledWith(probar.MSG_FALLO_SINTESIS);
        expect(sistema.encolar).not.toHaveBeenCalled();

        const reintento = interaccion({ texto: "Otra frase" });
        const sintetizar = jest.fn(async () => Buffer.from("wav"));
        await probar.enviarModal(reintento, { tts: sistema, sintetizar, ahora: 1000 });
        expect(reintento.editReply.mock.calls[0][0].flags).toBe(FLAG_V2);
    });

    test("no deja dos generaciones a la vez de la misma persona y limita el enfriamiento a 5 s", async () => {
        let resolver;
        const pendiente = new Promise((resolve) => {
            resolver = resolve;
        });
        const sistema = fakeTts();
        const primero = interaccion({ texto: "Uno" });
        const p1 = probar.enviarModal(primero, { tts: sistema, sintetizar: jest.fn(() => pendiente), ahora: 1000 });
        await Promise.resolve();
        const segundo = interaccion({ texto: "Dos" });
        await probar.enviarModal(segundo, { tts: sistema, sintetizar: jest.fn(), ahora: 1000 });
        expect(segundo.editReply).toHaveBeenCalledWith(probar.AVISO_EN_CURSO);
        resolver(Buffer.from("wav"));
        await p1;
        expect(primero.editReply.mock.calls[0][0].flags).toBe(FLAG_V2);

        const tercero = interaccion({ texto: "Tres" });
        await probar.enviarModal(tercero, { tts: sistema, sintetizar: jest.fn(async () => Buffer.from("wav")), ahora: 1000 });
        expect(tercero.editReply).toHaveBeenCalledWith("⏳ Espera **5s** antes de probar otra frase.");

        const otro = interaccion({ userId: "u2", texto: "Cuatro" });
        await probar.enviarModal(otro, { tts: sistema, sintetizar: jest.fn(async () => Buffer.from("wav")), ahora: 1000 });
        expect(otro.editReply.mock.calls[0][0].flags).toBe(FLAG_V2);

        const cuarto = interaccion({ texto: "Cinco" });
        await probar.enviarModal(cuarto, {
            tts: sistema,
            sintetizar: jest.fn(async () => Buffer.from("wav")),
            ahora: 1000 + vozPrueba.COOLDOWN_MS,
        });
        expect(cuarto.editReply.mock.calls[0][0].flags).toBe(FLAG_V2);
    });
});

describe("▶ Soltar la prueba en el canal (#702)", () => {
    test("solo su autor la suelta, queda consumida y confirmar dos veces no la lee dos veces", async () => {
        const token = sembrar("Hola a todos", "u1", 1000);
        const sistema = fakeTts();
        const cv = canalVoz("v1");
        const ajeno = interaccion({ customId: `${IDS.probarSoltar}${token}`, userId: "u2", nombre: "Luis", canal: cv });
        await probar.confirmar(ajeno, token, { tts: sistema, ahora: 1000 });
        expect(ajeno.reply).toHaveBeenCalledWith({ content: probar.AVISO_CADUCADA, flags: EFIMERO });
        expect(sistema.encolar).not.toHaveBeenCalled();
        expect(vozPrueba.obtener(token, { guildId: G, userId: "u1", ahora: 1000 })).not.toBeNull();

        const i = interaccion({ customId: `${IDS.probarSoltar}${token}`, nombre: "Ana", canal: cv });
        await probar.confirmar(i, token, { tts: sistema, ahora: 1000 });
        expect(sistema.encolar).toHaveBeenCalledWith(
            G,
            {
                texto: "Hola a todos",
                voz: expect.objectContaining({ voz: "es-ES-ElviraNeural", velocidad: 0 }),
                usuarioId: "u1",
                autor: "Ana",
                canal: cv,
                origen: "tts",
                avisar: expect.any(Function),
            },
            {},
        );
        expect(sistema.encolar.mock.calls[0][1].voz).not.toBe(VOZ);
        const payload = i.update.mock.calls[0][0];
        expect(payload.flags).toBe(PRIVADO);
        expect(payload.attachments).toEqual([]);
        expect(textos(payload)[0]).toBe("🔊 Soltada en el canal con voz **Elvira**.");
        expect(botones(payload)).toEqual([
            expect.objectContaining({ custom_id: expect.stringMatching(/^voz_guardar_sonido_/), label: "💾 Guardar como sonido" }),
        ]);
        expect(vozPrueba.obtener(token, { guildId: G, userId: "u1", ahora: 1000 })).toBeNull();

        const segunda = interaccion({ customId: `${IDS.probarSoltar}${token}`, canal: cv });
        await probar.confirmar(segunda, token, { tts: sistema, ahora: 1000 });
        expect(segunda.reply).toHaveBeenCalledWith({ content: probar.AVISO_CADUCADA, flags: EFIMERO });
        expect(sistema.encolar).toHaveBeenCalledTimes(1);
    });

    test("si cabe en cola dice la posición y la voz", async () => {
        const token = sembrar("En cola", "u1", 1000);
        const sistema = fakeTts({ ok: true, id: 8, posicion: 2, arranca: false });
        const i = interaccion({ customId: `${IDS.probarSoltar}${token}`, canal: canalVoz("v1") });
        await probar.confirmar(i, token, { tts: sistema, ahora: 1000 });
        expect(textos(i.update.mock.calls[0][0])[0]).toBe("🔁 Añadida a la cola (posición 2) — voz: **Elvira**");
    });

    test("caducada o tras reiniciar avisa en privado sin encolar", async () => {
        const sistema = fakeTts();
        const caducada = sembrar("Vieja", "u1", 1000);
        const i = interaccion({ customId: `${IDS.probarSoltar}${caducada}`, canal: canalVoz("v1") });
        await probar.confirmar(i, caducada, { tts: sistema, ahora: 1000 + vozPrueba.CADUCIDAD_MS });
        expect(i.reply).toHaveBeenCalledWith({ content: probar.AVISO_CADUCADA, flags: EFIMERO });
        expect(sistema.encolar).not.toHaveBeenCalled();

        vozPrueba._reiniciar();
        const trasReinicio = sembrar("Nueva", "u1", 2000);
        vozPrueba._reiniciar();
        const r = interaccion({ customId: `${IDS.probarSoltar}${trasReinicio}`, canal: canalVoz("v1") });
        await probar.confirmar(r, trasReinicio, { tts: sistema, ahora: 2000 });
        expect(r.reply).toHaveBeenCalledWith({ content: probar.AVISO_CADUCADA, flags: EFIMERO });
        expect(sistema.encolar).not.toHaveBeenCalled();
    });

    test("al confirmar aplica las reglas de Decir del momento y, si se rechaza, se puede reintentar", async () => {
        const reglas = { presencia: null, getConnection: () => null, sintetizar: async () => Promise.reject(new Error("sin audio")) };
        guildSettings.setSetting(G, "sonidos.apagado", true);
        guildSettings.invalidarAjustes(G);
        const silencio = sembrar("En silencio", "u1", 1000);
        const i1 = interaccion({ customId: `${IDS.probarSoltar}${silencio}`, canal: canalVoz("v1") });
        await probar.confirmar(i1, silencio, { tts, ttsDeps: reglas, ahora: 1000 });
        expect(i1.reply).toHaveBeenCalledWith({ content: "🌙 Los sonidos están apagados.", flags: EFIMERO });
        expect(vozPrueba.obtener(silencio, { guildId: G, userId: "u1", ahora: 1000 })).not.toBeNull();
        expect(tts.listar(G)).toEqual([]);

        const reintento = interaccion({ customId: `${IDS.probarSoltar}${silencio}`, canal: canalVoz("v1") });
        const sistema = fakeTts();
        await probar.confirmar(reintento, silencio, { tts: sistema, ahora: 1000 });
        expect(sistema.encolar).toHaveBeenCalledTimes(1);
        expect(reintento.update).toHaveBeenCalled();

        guildSettings.setSetting(G, "sonidos.apagado", false);
        guildSettings.invalidarAjustes(G);
        const quitar = ocupacion.registrar("conversacion", (g) => g === G, ocupacion.REINTENTO_LARGO_MS);
        try {
            const charla = sembrar("Con charla", "u1", 1000);
            const i2 = interaccion({ customId: `${IDS.probarSoltar}${charla}`, canal: canalVoz("v1") });
            await probar.confirmar(i2, charla, { tts, ttsDeps: reglas, ahora: 1000 });
            expect(i2.reply).toHaveBeenCalledWith({
                content: expect.stringMatching(/conversación de voz.*no la corto/),
                flags: EFIMERO,
            });
            expect(vozPrueba.obtener(charla, { guildId: G, userId: "u1", ahora: 1000 })).not.toBeNull();
        } finally {
            quitar();
        }

        const sinCanal = sembrar("Sin canal", "u1", 1000);
        const i3 = interaccion({ customId: `${IDS.probarSoltar}${sinCanal}` });
        await probar.confirmar(i3, sinCanal, { tts, ttsDeps: reglas, ahora: 1000 });
        expect(i3.reply).toHaveBeenCalledWith({ content: tts.MENSAJES.SIN_CANAL, flags: EFIMERO });

        const conGuardia = sembrar("Guardia", "u1", 1000);
        const i4 = interaccion({ customId: `${IDS.probarSoltar}${conGuardia}`, canal: canalVoz("v2") });
        await probar.confirmar(i4, conGuardia, {
            tts,
            ttsDeps: { ...reglas, presencia: { canalId: "v1", canalNombre: "Sala 1", guardia: { porUserId: "u1" } } },
            ahora: 1000,
        });
        expect(i4.reply).toHaveBeenCalledWith({ content: expect.stringMatching(/de guardia en \*\*Sala 1\*\*/), flags: EFIMERO });
    });

    test("soltarla sí la guarda como última lectura para 🔁 Repetir", async () => {
        const vista = interaccion({ texto: "Para repetir" });
        await probar.enviarModal(vista, { tts: fakeTts(), sintetizar: async () => Buffer.from("wav"), ahora: 1000 });
        expect(vozUltima.obtener(G)).toBeNull();
        const token = tokenDe(vista.editReply.mock.calls[0][0]);

        const conf = interaccion({ customId: `${IDS.probarSoltar}${token}`, canal: canalVoz("v1") });
        await probar.confirmar(conf, token, {
            tts,
            ahora: 1000,
            ttsDeps: {
                presencia: null,
                getConnection: () => null,
                conversacion: false,
                sintetizar: async () => Promise.reject(new Error("sin audio")),
            },
        });
        expect(conf.update).toHaveBeenCalled();
        expect(vozUltima.obtener(G)).toEqual({
            texto: "Para repetir",
            voz: expect.objectContaining({ voz: "es-ES-ElviraNeural", velocidad: 0 }),
        });
        await new Promise((resolve) => setImmediate(resolve));
    });

    test("sin servidor o con un botón antiguo avisa como panel antiguo", async () => {
        const sinGuild = interaccion({ customId: IDS.modalProbar, guildId: null });
        await probar.enviarModal(sinGuild);
        expect(sinGuild.reply).toHaveBeenCalledWith({ content: PANEL_ANTIGUO, flags: EFIMERO });
        const m = interaccion({ customId: "voz_otro" });
        await vozCmd.handleButton({}, m);
        expect(m.reply).toHaveBeenCalledWith({ content: PANEL_ANTIGUO, flags: EFIMERO });
    });
});
