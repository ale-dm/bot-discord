// 🎙️ /voz (#965): reparto de botones y formularios, permisos por ACL de `voz`, uso de comandos, saltar y Decir.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const { createComponentRouter } = require("../src/core/componentRouter");
const guildSettings = require("../src/systems/guildSettings");
const tts = require("../src/systems/tts");
const vozCmd = require("../src/commands/voz/voz");
const acciones = require("../src/paneles/voz/acciones");
const registro = require("../src/systems/vozPanel");
const { AVISO_SIN_LECTURA, AVISO_PROHIBIDO } = require("../src/paneles/voz/cola");
const { AVISO_INVALIDA } = require("../src/paneles/voz/miVoz");
const { PANEL_ANTIGUO } = require("../src/paneles/voz/constantes");
const { VOCES_EDGE } = require("../src/services/edgeTts");
const { FLAG_V2 } = require("../src/panelSonidos/v2");

const G = "g-voz-comando";
const EFIMERO = MessageFlags.Ephemeral;
const PRIVADO = FLAG_V2 | EFIMERO;
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const textos = (payload) =>
    json(payload)
        .components[0].components.filter((c) => c.type === 10)
        .map((c) => c.content);
const botones = (payload) =>
    json(payload)
        .components[0].components.filter((c) => c.type === 1)
        .flatMap((f) => f.components.filter((c) => c.type === 2));

function interaccion({
    customId = "",
    admin = false,
    userId = "u1",
    texto = "Hola a todos",
    voces = [],
    velocidades = [],
    canalVoz = null,
} = {}) {
    const permisos = { has: (p) => Boolean(admin && p === "Administrator") };
    return {
        guildId: G,
        channelId: "c1",
        customId,
        user: { id: userId, username: "ana", globalName: "Ana" },
        member: { displayName: "Ana", permissions: permisos, voice: { channel: canalVoz } },
        memberPermissions: permisos,
        channel: { messages: { delete: jest.fn(async () => {}) } },
        fields: {
            getTextInputValue: jest.fn((id) => (id === "texto" ? texto : "")),
            getStringSelectValues: jest.fn((id) => (id === "velocidad" ? velocidades : voces)),
        },
        reply: jest.fn(async () => ({})),
        followUp: jest.fn(async () => ({})),
        update: jest.fn(async () => ({})),
        showModal: jest.fn(async () => ({})),
        fetchReply: jest.fn(async () => ({ id: `m-${Math.random()}`, channelId: "c1", flags: { has: () => false } })),
    };
}

const usosVoz = () =>
    db
        .prepare(
            "SELECT COALESCE(SUM(veces), 0) AS veces, COALESCE(SUM(fallos), 0) AS fallos FROM comandos_uso WHERE guildId = ? AND comando = 'voz'",
        )
        .get(G);

beforeEach(() => {
    db.prepare("DELETE FROM panel_voz").run();
    db.prepare("DELETE FROM panel_sonidos").run();
    db.prepare("DELETE FROM voz_favorita").run();
    db.prepare("DELETE FROM comandos_uso WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM command_acl WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    tts._reiniciar();
});

afterEach(() => {
    tts._reiniciar();
    jest.restoreAllMocks();
});

describe("comando /voz (#965)", () => {
    test("se llama voz, es público y tiene rutas propias con acl voz para botones y modales", () => {
        const data = vozCmd.data.toJSON();
        expect(data.name).toBe("voz");
        expect(data.description.length).toBeLessThanOrEqual(100);
        expect(data.default_member_permissions).toBeUndefined();
        expect(vozCmd.componentHandlers).toEqual([
            expect.objectContaining({ types: ["button", "stringSelect"], prefixes: ["voz_"], method: "handleButton", acl: "voz" }),
            expect.objectContaining({ types: ["modal"], prefixes: ["voz_modal_"], method: "handleModal", acl: "voz" }),
            expect.objectContaining({ types: ["button"], prefixes: ["conectar_"], method: "handleConectar", acl: "voz" }),
        ]);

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
        const boton = router.match(fake("button", "voz_cola"));
        expect({ mod: boton.mod, method: boton.method, acl: boton.acl }).toEqual({ mod: vozCmd, method: "handleButton", acl: "voz" });
        const modal = router.match(fake("modal", "voz_modal_decir"));
        expect({ mod: modal.mod, method: modal.method, acl: modal.acl }).toEqual({ mod: vozCmd, method: "handleModal", acl: "voz" });
        const antigua = router.match(fake("button", "conectar_mas_120"));
        expect({ mod: antigua.mod, method: antigua.method, acl: antigua.acl }).toEqual({
            mod: vozCmd,
            method: "handleConectar",
            acl: "voz",
        });
    });

    test("run publica el panel público y lo registra, y cada acción apunta un uso de voz", async () => {
        const i = interaccion();
        await vozCmd.run({}, i);
        expect(i.reply.mock.calls[0][0].flags).toBe(FLAG_V2);
        expect(registro.delCanal("c1").guildId).toBe(G);

        const b = interaccion({ customId: "voz_cola" });
        await vozCmd.handleButton({}, b);
        expect(b.reply.mock.calls[0][0].flags).toBe(PRIVADO);
        expect(usosVoz()).toMatchObject({ veces: 1, fallos: 0 });
    });

    test("tras reiniciar los módulos el panel sigue respondiendo", async () => {
        await vozCmd.run({}, interaccion());
        for (const key of Object.keys(require.cache)) {
            if (key.includes("/src/paneles/voz/") || key.endsWith("/src/commands/voz/voz.js")) delete require.cache[key];
        }
        const recargado = require("../src/commands/voz/voz");
        const b = interaccion({ customId: "voz_cola" });
        await recargado.handleButton({}, b);
        expect(b.reply.mock.calls[0][0].flags).toBe(PRIVADO);
        expect(textos(b.reply.mock.calls[0][0])).toContain("No hay lecturas en cola.");
    });

    test("un botón o modal antiguo avisa en privado", async () => {
        const b = interaccion({ customId: "voz_otro" });
        await vozCmd.handleButton({}, b);
        expect(b.reply).toHaveBeenCalledWith({ content: PANEL_ANTIGUO, flags: EFIMERO });
        const m = interaccion({ customId: "voz_modal_otro" });
        await vozCmd.handleModal({}, m);
        expect(m.reply).toHaveBeenCalledWith({ content: PANEL_ANTIGUO, flags: EFIMERO });
    });

    test("si la acción lanza un error, se apunta como fallo y se propaga", async () => {
        jest.spyOn(acciones, "abrirCola").mockRejectedValueOnce(new Error("boom"));
        await expect(vozCmd.handleButton({}, interaccion({ customId: "voz_cola" }))).rejects.toThrow("boom");
        expect(usosVoz()).toMatchObject({ veces: 1, fallos: 1 });
    });

    test("🎵 Sonidos publica el panel de /sonidos y no el de voz", async () => {
        const i = interaccion({ customId: "voz_sonidos" });
        await vozCmd.handleButton({}, i);
        const payload = i.reply.mock.calls[0][0];
        expect(payload.flags).toBe(FLAG_V2);
        expect(botones(payload).map((b) => b.custom_id)).toContain("snd_parar");
        expect(botones(payload).map((b) => b.custom_id)).not.toContain("voz_decir");
        expect(db.prepare("SELECT COUNT(*) AS n FROM panel_sonidos WHERE canalId = 'c1'").get().n).toBe(1);
    });

    test("🎵 Sonidos no publica si /sonidos está deshabilitado y avisa en privado", async () => {
        guildSettings.setCommandAcl(G, "sonidos", { enabled: false });
        const i = interaccion({ customId: "voz_sonidos" });
        await vozCmd.handleButton({}, i);
        expect(i.reply).toHaveBeenCalledWith({
            content: "⛔ El comando /sonidos está deshabilitado en este servidor.",
            flags: EFIMERO,
        });
        expect(i.fetchReply).not.toHaveBeenCalled();
        expect(db.prepare("SELECT COUNT(*) AS n FROM panel_sonidos WHERE canalId = 'c1'").get().n).toBe(0);
    });

    test("🎵 Sonidos no publica si /sonidos está limitado a otro canal o rol y avisa en privado", async () => {
        guildSettings.setCommandAcl(G, "sonidos", { allowedChannels: ["c-otro"] });
        const porCanal = interaccion({ customId: "voz_sonidos" });
        await vozCmd.handleButton({}, porCanal);
        expect(porCanal.reply).toHaveBeenCalledWith({
            content: "⛔ /sonidos no está permitido en este canal.",
            flags: EFIMERO,
        });
        expect(porCanal.fetchReply).not.toHaveBeenCalled();
        expect(db.prepare("SELECT COUNT(*) AS n FROM panel_sonidos WHERE canalId = 'c1'").get().n).toBe(0);

        guildSettings.setCommandAcl(G, "sonidos", { allowedChannels: [], allowedRoles: ["r1"] });
        const porRol = interaccion({ customId: "voz_sonidos" });
        await vozCmd.handleButton({}, porRol);
        expect(porRol.reply).toHaveBeenCalledWith({
            content: "⛔ /sonidos requiere uno de los roles permitidos.",
            flags: EFIMERO,
        });
        expect(porRol.fetchReply).not.toHaveBeenCalled();
        expect(db.prepare("SELECT COUNT(*) AS n FROM panel_sonidos WHERE canalId = 'c1'").get().n).toBe(0);
    });
});

describe("✍️ Decir en /voz (#965)", () => {
    test("el modal tiene texto hasta 500 y «La de siempre» marcada si no hay voz guardada", async () => {
        guildSettings.setSetting(G, "duende.voz", "es-MX-DaliaNeural");
        const i = interaccion({ customId: "voz_decir" });
        await vozCmd.handleButton({}, i);
        expect(i.showModal).toHaveBeenCalledTimes(1);
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.deferReply).toBeUndefined();
        const modal = i.showModal.mock.calls[0][0].toJSON();
        expect(modal.custom_id).toBe("voz_modal_decir");
        expect(modal.title).toBe("✍️ Decir en voz alta");
        const input = modal.components.flatMap((c) => (c.component?.custom_id === "texto" ? [c.component] : []))[0];
        expect(input).toMatchObject({ max_length: 500, required: true, style: 1 });
        const select = modal.components.flatMap((c) => (c.component?.custom_id === "voz" ? [c.component] : []))[0];
        expect(select.options.map((o) => o.value)).toEqual(["de-siempre", ...VOCES_EDGE.map((v) => v.id)]);
        const porDefecto = select.options.find((o) => o.default);
        expect(porDefecto).toMatchObject({ value: "de-siempre", label: "La de siempre", description: "La del servidor: Dalia" });
        const velocidad = modal.components.flatMap((c) => (c.component?.custom_id === "velocidad" ? [c.component] : []))[0];
        expect(velocidad.required).toBe(false);
        expect(velocidad.options.find((o) => o.default)).toMatchObject({ value: "de-siempre", label: "La de siempre" });
        expect(velocidad.options.filter((o) => !o.default).map((o) => Number(o.value))).toEqual([-30, -10, 0, 10, 30, 50]);
        expect(usosVoz()).toMatchObject({ veces: 1, fallos: 0 });
    });

    test("con velocidad elegida viaja en esa lectura y no cambia la global del servidor", async () => {
        guildSettings.setManySettings(G, {
            "duende.voz": "es-MX-DaliaNeural",
            "duende.voz_velocidad": 20,
        });
        const encolar = jest.spyOn(tts, "encolar").mockReturnValue({ ok: true, id: 1, posicion: 1, arranca: true });
        const i = interaccion({ customId: "voz_modal_decir", texto: "Rápido", velocidades: ["30"], canalVoz: { id: "v-1" } });
        await vozCmd.handleModal({}, i);
        expect(encolar.mock.calls[0][1].voz).toEqual({
            voz: "es-MX-DaliaNeural",
            velocidad: 30,
            tono: 0,
            volumen: 0,
        });
        expect(guildSettings.getSettings(G).duende.voz_velocidad).toBe(20);
        expect(i.reply).toHaveBeenCalledWith(
            expect.objectContaining({
                content: "🔊 Reproduciendo con voz **Dalia · velocidad +30%**...",
                flags: EFIMERO,
                components: expect.any(Array),
            }),
        );
    });

    test("la velocidad normal (0 %) elegida se respeta frente a la global", async () => {
        guildSettings.setSetting(G, "duende.voz_velocidad", 20);
        const encolar = jest.spyOn(tts, "encolar").mockReturnValue({ ok: true, id: 1, posicion: 1, arranca: true });
        const i = interaccion({ customId: "voz_modal_decir", texto: "Normal", velocidades: ["0"], canalVoz: { id: "v-1" } });
        await vozCmd.handleModal({}, i);
        expect(encolar.mock.calls[0][1].voz).toMatchObject({ velocidad: 0 });
        expect(i.reply).toHaveBeenCalledWith(
            expect.objectContaining({
                content: "🔊 Reproduciendo con voz **Álvaro**...",
                flags: EFIMERO,
                components: expect.any(Array),
            }),
        );
    });

    test("una velocidad manipulada fuera de las del formulario usa la de siempre", async () => {
        guildSettings.setManySettings(G, {
            "duende.voz": "es-MX-DaliaNeural",
            "duende.voz_velocidad": 20,
        });
        const encolar = jest.spyOn(tts, "encolar").mockReturnValue({ ok: true, id: 1, posicion: 1, arranca: true });
        const i = interaccion({ customId: "voz_modal_decir", texto: "Manipulada", velocidades: ["500"], canalVoz: { id: "v-1" } });
        await vozCmd.handleModal({}, i);
        expect(encolar.mock.calls[0][1].voz).toEqual({
            voz: "es-MX-DaliaNeural",
            velocidad: 20,
            tono: 0,
            volumen: 0,
        });
        expect(i.reply).toHaveBeenCalledWith(
            expect.objectContaining({
                content: "🔊 Reproduciendo con voz **Dalia · velocidad +20%**...",
                flags: EFIMERO,
                components: expect.any(Array),
            }),
        );
    });

    test("sin elegir voz usa la global del servidor y encola con origen tts", async () => {
        guildSettings.setManySettings(G, {
            "duende.voz": "es-MX-DaliaNeural",
            "duende.voz_velocidad": 20,
            "duende.voz_tono": -5,
        });
        const encolar = jest.spyOn(tts, "encolar").mockReturnValue({ ok: true, id: 1, posicion: 1, arranca: true });
        const i = interaccion({ customId: "voz_modal_decir", texto: "Hola desde /voz", voces: [], canalVoz: { id: "v-1" } });
        await vozCmd.handleModal({}, i);
        expect(encolar).toHaveBeenCalledWith(
            G,
            expect.objectContaining({
                texto: "Hola desde /voz",
                voz: { voz: "es-MX-DaliaNeural", velocidad: 20, tono: -5, volumen: 0 },
                usuarioId: "u1",
                autor: "Ana",
                canal: { id: "v-1" },
                origen: "tts",
                avisar: expect.any(Function),
            }),
            {},
        );
        expect(i.reply).toHaveBeenCalledWith(
            expect.objectContaining({
                content: "🔊 Reproduciendo con voz **Dalia · velocidad +20% · tono -5%**...",
                flags: EFIMERO,
                components: expect.any(Array),
            }),
        );
        expect(usosVoz()).toMatchObject({ veces: 1, fallos: 0 });
    });

    test("con voz elegida la usa y dice la posición cuando queda en cola", async () => {
        guildSettings.setSetting(G, "duende.voz", "es-MX-DaliaNeural");
        const encolar = jest.spyOn(tts, "encolar").mockReturnValue({ ok: true, id: 2, posicion: 2, arranca: false });
        const i = interaccion({
            customId: "voz_modal_decir",
            texto: "Otra",
            voces: ["es-ES-ElviraNeural"],
            canalVoz: { id: "v-1" },
        });
        await vozCmd.handleModal({}, i);
        expect(encolar.mock.calls[0][1].voz).toMatchObject({ voz: "es-ES-ElviraNeural" });
        expect(i.reply).toHaveBeenCalledWith(
            expect.objectContaining({
                content: "🔁 Añadido a la cola (posición 2) — voz: **Elvira**",
                flags: EFIMERO,
                components: expect.any(Array),
            }),
        );
    });

    test("sin estar en un canal de voz avisa en privado y no encola", async () => {
        const i = interaccion({ customId: "voz_modal_decir", texto: "Hola", voces: [], canalVoz: null });
        await vozCmd.handleModal({}, i);
        expect(tts.estaHablando(G)).toBe(false);
        expect(i.reply).toHaveBeenCalledWith({
            content: "❌ Debes estar en un canal de voz para usar /voz.",
            flags: EFIMERO,
        });
    });

    test("si falla la voz, avisa en privado con followUp y un fallo del aviso no rompe nada", async () => {
        jest.spyOn(tts, "encolar").mockReturnValue({ ok: true, id: 1, posicion: 1, arranca: true });
        const i = interaccion({ customId: "voz_modal_decir", texto: "Hola", voces: [], canalVoz: { id: "v-1" } });
        await vozCmd.handleModal({}, i);
        const avisar = tts.encolar.mock.calls[0][1].avisar;
        await avisar("❌ No he podido generar el audio ahora mismo. Prueba otra vez en un rato.");
        expect(i.followUp).toHaveBeenCalledWith({
            content: "❌ No he podido generar el audio ahora mismo. Prueba otra vez en un rato.",
            flags: EFIMERO,
        });
        i.followUp.mockRejectedValueOnce(new Error("interacción caducada"));
        await expect(avisar("❌ fallo")).resolves.toBeUndefined();
    });
});

describe("⚙️ Mi voz y voz favorita (#698)", () => {
    const vozGuardada = (userId = "u1") =>
        db.prepare("SELECT voz FROM voz_favorita WHERE guildId = ? AND userId = ?").get(G, userId)?.voz ?? null;
    const guardarComo = async (userId, voz) => {
        const i = interaccion({ customId: "voz_modal_mi_voz", userId, voces: [voz] });
        await vozCmd.handleModal({}, i);
        return i;
    };
    const opcionVozDe = (modal) => modal.components.flatMap((c) => (c.component?.custom_id === "voz" ? [c.component] : []))[0];

    test("⚙️ Mi voz abre un formulario privado con la del servidor marcada si no hay guardada", async () => {
        guildSettings.setSetting(G, "duende.voz", "es-MX-DaliaNeural");
        const i = interaccion({ customId: "voz_mi_voz" });
        await vozCmd.handleButton({}, i);
        expect(i.showModal).toHaveBeenCalledTimes(1);
        expect(i.reply).not.toHaveBeenCalled();
        const modal = i.showModal.mock.calls[0][0].toJSON();
        expect(modal.custom_id).toBe("voz_modal_mi_voz");
        expect(modal.title).toBe("⚙️ Mi voz");
        const select = opcionVozDe(modal);
        expect(select.options.map((o) => o.value)).toEqual(["sin-voz", ...VOCES_EDGE.map((v) => v.id)]);
        expect(select.options.find((o) => o.default)).toMatchObject({ value: "sin-voz", description: "Ahora: Dalia" });
        expect(usosVoz()).toMatchObject({ veces: 1, fallos: 0 });
    });

    test("guardar una voz y guardar otra encima deja una sola fila y manda la última", async () => {
        const primera = await guardarComo("u1", "es-ES-ElviraNeural");
        expect(primera.reply).toHaveBeenCalledWith({ content: expect.stringContaining("Elvira"), flags: EFIMERO });
        const segunda = await guardarComo("u1", "es-MX-JorgeNeural");
        expect(segunda.reply).toHaveBeenCalledWith({ content: expect.stringContaining("Jorge"), flags: EFIMERO });
        expect(db.prepare("SELECT COUNT(*) AS n FROM voz_favorita WHERE guildId = ? AND userId = 'u1'").get(G).n).toBe(1);
        expect(vozGuardada()).toBe("es-MX-JorgeNeural");
        expect(usosVoz()).toMatchObject({ veces: 2, fallos: 0 });
    });

    test("quitar la voz guardada y quitar sin tener ninguna avisan en privado", async () => {
        guildSettings.setSetting(G, "duende.voz", "es-MX-DaliaNeural");
        await guardarComo("u1", "es-ES-ElviraNeural");
        const quitar = interaccion({ customId: "voz_modal_mi_voz", voces: ["sin-voz"] });
        await vozCmd.handleModal({}, quitar);
        expect(quitar.reply).toHaveBeenCalledWith({
            content: expect.stringMatching(/He quitado tu voz guardada.*Dalia/),
            flags: EFIMERO,
        });
        expect(vozGuardada()).toBeNull();
        const otra = interaccion({ customId: "voz_modal_mi_voz", voces: ["sin-voz"] });
        await vozCmd.handleModal({}, otra);
        expect(otra.reply).toHaveBeenCalledWith({
            content: expect.stringMatching(/No tenías voz guardada.*Dalia/),
            flags: EFIMERO,
        });
        expect(vozGuardada()).toBeNull();
    });

    test("otra persona no ve ni cambia la voz guardada de la primera", async () => {
        await guardarComo("u1", "es-ES-ElviraNeural");
        const abrir = interaccion({ customId: "voz_mi_voz", userId: "u2" });
        await vozCmd.handleButton({}, abrir);
        const select = opcionVozDe(abrir.showModal.mock.calls[0][0].toJSON());
        expect(select.options.find((o) => o.default).value).toBe("sin-voz");
        await guardarComo("u2", "es-MX-JorgeNeural");
        expect(vozGuardada("u1")).toBe("es-ES-ElviraNeural");
        expect(vozGuardada("u2")).toBe("es-MX-JorgeNeural");
        const quitar = interaccion({ customId: "voz_modal_mi_voz", userId: "u2", voces: ["sin-voz"] });
        await vozCmd.handleModal({}, quitar);
        expect(vozGuardada("u1")).toBe("es-ES-ElviraNeural");
        expect(vozGuardada("u2")).toBeNull();
    });

    test("un valor manipulado no guarda ni cambia la voz que había", async () => {
        await guardarComo("u1", "es-ES-ElviraNeural");
        for (const voces of [["inventada"], []]) {
            const i = interaccion({ customId: "voz_modal_mi_voz", voces });
            await vozCmd.handleModal({}, i);
            expect(i.reply).toHaveBeenCalledWith({ content: AVISO_INVALIDA, flags: EFIMERO });
        }
        expect(vozGuardada()).toBe("es-ES-ElviraNeural");
    });

    test("✍️ Decir usa la guardada si no se elige otra y la elegida manda sobre ella", async () => {
        guildSettings.setSetting(G, "duende.voz", "es-MX-DaliaNeural");
        await guardarComo("u1", "es-ES-ElviraNeural");
        const abrir = interaccion({ customId: "voz_decir" });
        await vozCmd.handleButton({}, abrir);
        const select = opcionVozDe(abrir.showModal.mock.calls[0][0].toJSON());
        expect(select.options.find((o) => o.default).value).toBe("es-ES-ElviraNeural");
        expect(select.options.find((o) => o.value === "de-siempre").description).toBe("Tu voz guardada: Elvira");

        const encolar = jest.spyOn(tts, "encolar").mockReturnValue({ ok: true, id: 1, posicion: 1, arranca: true });
        const deSiempre = interaccion({ customId: "voz_modal_decir", texto: "Guardada", voces: ["de-siempre"], canalVoz: { id: "v-1" } });
        await vozCmd.handleModal({}, deSiempre);
        expect(encolar.mock.calls[0][1].voz).toMatchObject({ voz: "es-ES-ElviraNeural" });

        const elegida = interaccion({
            customId: "voz_modal_decir",
            texto: "Elegida",
            voces: ["es-MX-JorgeNeural"],
            canalVoz: { id: "v-1" },
        });
        await vozCmd.handleModal({}, elegida);
        expect(encolar.mock.calls[1][1].voz).toMatchObject({ voz: "es-MX-JorgeNeural" });

        const manipulada = interaccion({ customId: "voz_modal_decir", texto: "Otra", voces: ["inventada"], canalVoz: { id: "v-1" } });
        await vozCmd.handleModal({}, manipulada);
        expect(encolar.mock.calls[2][1].voz).toMatchObject({ voz: "es-ES-ElviraNeural" });
    });

    test("una voz guardada que ya no existe en el catálogo cae a la del servidor", async () => {
        db.prepare("INSERT INTO voz_favorita (guildId, userId, voz, actualizado) VALUES (?, 'u1', 'voz-que-no-existe', ?)").run(
            G,
            Date.now(),
        );
        guildSettings.setSetting(G, "duende.voz", "es-MX-DaliaNeural");
        const abrir = interaccion({ customId: "voz_decir" });
        await vozCmd.handleButton({}, abrir);
        const select = opcionVozDe(abrir.showModal.mock.calls[0][0].toJSON());
        expect(select.options.find((o) => o.default)).toMatchObject({ value: "de-siempre", description: "La del servidor: Dalia" });
        const encolar = jest.spyOn(tts, "encolar").mockReturnValue({ ok: true, id: 1, posicion: 1, arranca: true });
        const i = interaccion({ customId: "voz_modal_decir", texto: "Hola", voces: [], canalVoz: { id: "v-1" } });
        await vozCmd.handleModal({}, i);
        expect(encolar.mock.calls[0][1].voz).toMatchObject({ voz: "es-MX-DaliaNeural" });
    });
});

describe("⏭️ Saltar en 📋 Cola (#965)", () => {
    const lectura = (id, usuarioId) => ({ id, usuarioId, autor: "Autor", texto: `Lectura ${id}`, estado: "pendiente" });

    test("quien la pidió puede saltarla y se repinta la cola privada", async () => {
        const lista = [lectura(1, "u1"), lectura(2, "u2")];
        jest.spyOn(tts, "listar").mockImplementation(() => [...lista]);
        const parar = jest.spyOn(tts, "pararLectura").mockImplementation((g, id) => {
            const i = lista.findIndex((l) => l.id === id);
            if (i === -1) return false;
            lista.splice(i, 1);
            return true;
        });
        const i = interaccion({ customId: "voz_saltar_1", userId: "u1" });
        await vozCmd.handleButton({}, i);
        expect(parar).toHaveBeenCalledWith(G, 1);
        expect(i.reply).not.toHaveBeenCalled();
        const payload = i.update.mock.calls[0][0];
        expect(payload.flags).toBe(PRIVADO);
        expect(textos(payload).join("\n")).toContain("Lectura 2");
        expect(textos(payload).join("\n")).not.toContain("Lectura 1");
        expect(usosVoz()).toMatchObject({ veces: 1, fallos: 0 });
    });

    test("sin ser admin no se puede saltar la lectura de otra persona", async () => {
        jest.spyOn(tts, "listar").mockReturnValue([lectura(5, "u2")]);
        const parar = jest.spyOn(tts, "pararLectura");
        const i = interaccion({ customId: "voz_saltar_5", userId: "u1", admin: false });
        await vozCmd.handleButton({}, i);
        expect(parar).not.toHaveBeenCalled();
        expect(i.update).not.toHaveBeenCalled();
        expect(i.reply).toHaveBeenCalledWith({ content: AVISO_PROHIBIDO, flags: EFIMERO });
    });

    test("un admin sí puede saltar la lectura de otra persona", async () => {
        const lista = [lectura(5, "u2")];
        jest.spyOn(tts, "listar").mockImplementation(() => [...lista]);
        const parar = jest.spyOn(tts, "pararLectura").mockImplementation(() => {
            lista.length = 0;
            return true;
        });
        const i = interaccion({ customId: "voz_saltar_5", userId: "admin", admin: true });
        await vozCmd.handleButton({}, i);
        expect(parar).toHaveBeenCalledWith(G, 5);
        expect(i.update).toHaveBeenCalled();
        expect(i.reply).not.toHaveBeenCalled();
    });

    test("pulsar Saltar dos veces seguidas no salta dos lecturas", async () => {
        const lista = [lectura(10, "u1"), lectura(11, "u1")];
        jest.spyOn(tts, "listar").mockImplementation(() => [...lista]);
        const parar = jest.spyOn(tts, "pararLectura").mockImplementation((g, id) => {
            const i = lista.findIndex((l) => l.id === id);
            if (i === -1) return false;
            lista.splice(i, 1);
            return true;
        });
        const primera = interaccion({ customId: "voz_saltar_10", userId: "u1" });
        await vozCmd.handleButton({}, primera);
        expect(primera.update).toHaveBeenCalledTimes(1);

        const segunda = interaccion({ customId: "voz_saltar_10", userId: "u1" });
        await vozCmd.handleButton({}, segunda);
        expect(segunda.reply).toHaveBeenCalledWith({ content: AVISO_SIN_LECTURA, flags: EFIMERO });
        expect(parar).toHaveBeenCalledTimes(1);
        expect(lista.map((l) => l.id)).toEqual([11]);
        expect(usosVoz()).toMatchObject({ veces: 2, fallos: 0 });
    });

    test("si la lectura ya no existe lo dice en privado sin tocar la siguiente", async () => {
        jest.spyOn(tts, "listar").mockReturnValue([lectura(12, "u1")]);
        const parar = jest.spyOn(tts, "pararLectura");
        const i = interaccion({ customId: "voz_saltar_99", userId: "u1" });
        await vozCmd.handleButton({}, i);
        expect(parar).not.toHaveBeenCalled();
        expect(i.reply).toHaveBeenCalledWith({ content: AVISO_SIN_LECTURA, flags: EFIMERO });
    });
});
