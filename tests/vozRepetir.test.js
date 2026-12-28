// 🔁 Repetir la última lectura de /voz (#663): misma frase, voz y velocidad, como lectura de quien pulsa, sin
// duplicarla si ya está en cola o sonando; en privado, con permiso `voz` y respetando las reglas de una lectura nueva.
// BD en memoria, sin Discord ni voz reales: TTS simulado y reglas reales de tts.js.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const { createComponentRouter } = require("../src/core/componentRouter");
const vozCmd = require("../src/commands/voz/voz");
const { repetir, AVISO_SIN_LECTURA, AVISO_YA_EN_COLA, AVISO_REPITIENDO } = require("../src/paneles/voz/repetir");
const { IDS } = require("../src/paneles/voz/constantes");
const tts = require("../src/systems/tts");
const vozUltima = require("../src/systems/vozUltima");
const ocupacion = require("../src/systems/ocupacion");
const presencia = require("../src/systems/presencia");
const guildSettings = require("../src/systems/guildSettings");

const G = "g-voz-repetir";
const EFIMERO = MessageFlags.Ephemeral;
const VOZ = { voz: "es-ES-ElviraNeural", velocidad: 30, tono: -5, volumen: 10 };

const canalVoz = (id = "v1") => ({
    id,
    name: `Sala ${id}`,
    guild: { id: G, members: { me: { id: "bot" } } },
    permissionsFor: () => ({ has: (p) => p === "Connect" || p === "Speak" }),
});

function interaccion({ customId = "", userId = "u2", nombre = "Luis", canal = null, ...extra } = {}) {
    return {
        guildId: G,
        customId,
        user: { id: userId, username: nombre, globalName: nombre },
        member: { displayName: nombre, voice: { channel: canal } },
        reply: jest.fn(async () => ({})),
        followUp: jest.fn(async () => ({})),
        ...extra,
    };
}

const fakeTts = (resultado = { ok: true, id: 7, posicion: 1, arranca: true }, lecturas = []) => ({
    listar: jest.fn(() => lecturas),
    encolar: jest.fn(() => resultado),
});

const usosVoz = () =>
    db
        .prepare(
            "SELECT COALESCE(SUM(veces), 0) AS veces, COALESCE(SUM(fallos), 0) AS fallos FROM comandos_uso WHERE guildId = ? AND comando = 'voz'",
        )
        .get(G);

beforeEach(() => {
    db.prepare("DELETE FROM comandos_uso WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM command_acl WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    guildSettings.invalidarAjustes(G);
    tts._reiniciar();
});

afterEach(() => {
    tts._reiniciar();
    jest.restoreAllMocks();
});

describe("🔁 Repetir la última lectura de /voz (#663)", () => {
    test("el botón usa el permiso voz del comando y deja sitio en la fila", () => {
        const router = createComponentRouter();
        router.register(vozCmd, "voz.js");
        const boton = router.match({
            customId: IDS.repetir,
            isButton: () => true,
            isStringSelectMenu: () => false,
            isUserSelectMenu: () => false,
            isRoleSelectMenu: () => false,
            isChannelSelectMenu: () => false,
            isModalSubmit: () => false,
        });
        expect({ mod: boton.mod, method: boton.method, acl: boton.acl }).toEqual({
            mod: vozCmd,
            method: "handleButton",
            acl: "voz",
        });
        const filas = JSON.parse(
            JSON.stringify(
                require("../src/paneles/voz/panel").pantallaPanel(G, {
                    liveDesactivado: () => false,
                    hayConversacionActiva: () => false,
                }),
            ),
        ).components[0].components.filter((c) => c.type === 1);
        expect(filas[1].components.map((b) => b.custom_id)).toEqual(["voz_decir", "voz_probar", "voz_repetir", "voz_cola", "voz_sonidos"]);
        expect(filas.every((f) => f.components.length <= 5)).toBe(true);
    });

    test("repite la misma frase con la misma voz y velocidad, como lectura de quien pulsa", async () => {
        vozUltima.guardar(G, { texto: "Hola a todos", voz: VOZ });
        const cv = canalVoz("v1");
        const sistema = fakeTts();
        const i = interaccion({ userId: "u2", nombre: "Luis", canal: cv });
        await repetir(i, { tts: sistema });
        expect(sistema.encolar).toHaveBeenCalledWith(
            G,
            {
                texto: "Hola a todos",
                voz: VOZ,
                usuarioId: "u2",
                autor: "Luis",
                canal: cv,
                origen: "tts",
                avisar: expect.any(Function),
            },
            {},
        );
        expect(sistema.encolar.mock.calls[0][1].voz).not.toBe(VOZ);
        expect(i.reply).toHaveBeenCalledWith({ content: AVISO_REPITIENDO, flags: EFIMERO });
        const avisar = sistema.encolar.mock.calls[0][1].avisar;
        await avisar("❌ No he podido generar el audio ahora mismo. Prueba otra vez en un rato.");
        expect(i.followUp).toHaveBeenCalledWith({
            content: "❌ No he podido generar el audio ahora mismo. Prueba otra vez en un rato.",
            flags: EFIMERO,
        });
    });

    test("si queda en cola dice la posición en privado", async () => {
        vozUltima.guardar(G, { texto: "Hola a todos", voz: VOZ });
        const sistema = fakeTts({ ok: true, id: 8, posicion: 2, arranca: false });
        const i = interaccion({ canal: canalVoz("v1") });
        await repetir(i, { tts: sistema });
        expect(i.reply).toHaveBeenCalledWith({ content: "🔁 Añadido a la cola (posición 2)", flags: EFIMERO });
    });

    test("el botón del comando apunta un uso de voz y responde en privado", async () => {
        vozUltima.guardar(G, { texto: "Hola", voz: VOZ });
        jest.spyOn(tts, "listar").mockReturnValue([]);
        const encolar = jest.spyOn(tts, "encolar").mockReturnValue({ ok: true, id: 9, posicion: 1, arranca: true });
        const i = interaccion({ customId: IDS.repetir, canal: canalVoz("v1") });
        await vozCmd.handleButton({}, i);
        expect(encolar).toHaveBeenCalledWith(
            G,
            expect.objectContaining({ texto: "Hola", voz: VOZ, usuarioId: "u2", autor: "Luis", origen: "tts" }),
            {},
        );
        expect(i.reply).toHaveBeenCalledWith({ content: AVISO_REPITIENDO, flags: EFIMERO });
        expect(usosVoz()).toMatchObject({ veces: 1, fallos: 0 });
    });

    test("sin nada que repetir o con la última caducada avisa en privado sin encolar", async () => {
        const sistema = fakeTts();
        const sinNada = interaccion({ canal: canalVoz("v1") });
        await repetir(sinNada, { tts: sistema, ahora: 5000 });
        expect(sinNada.reply).toHaveBeenCalledWith({ content: AVISO_SIN_LECTURA, flags: EFIMERO });

        vozUltima.guardar(G, { texto: "Hola", voz: VOZ }, 1000);
        const caducada = interaccion({ canal: canalVoz("v1") });
        await repetir(caducada, { tts: sistema, ahora: 1000 + vozUltima.CADUCIDAD_MS });
        expect(caducada.reply).toHaveBeenCalledWith({ content: AVISO_SIN_LECTURA, flags: EFIMERO });
        expect(sistema.encolar).not.toHaveBeenCalled();
    });

    test("pulsar dos veces seguidas no encola dos veces la misma lectura", async () => {
        vozUltima.guardar(G, { texto: "Hola a todos", voz: VOZ });
        const lecturas = [];
        const sistema = {
            listar: jest.fn(() => lecturas),
            encolar: jest.fn((guildId, datos) => {
                lecturas.push({ id: 7, texto: datos.texto, voz: datos.voz, estado: "pendiente" });
                return { ok: true, id: 7, posicion: 1, arranca: lecturas.length === 1 };
            }),
        };
        const primera = interaccion({ canal: canalVoz("v1") });
        const segunda = interaccion({ canal: canalVoz("v1") });
        await repetir(primera, { tts: sistema });
        await repetir(segunda, { tts: sistema });
        expect(sistema.encolar).toHaveBeenCalledTimes(1);
        expect(primera.reply.mock.calls[0][0].content).toBe(AVISO_REPITIENDO);
        expect(segunda.reply).toHaveBeenCalledWith({ content: AVISO_YA_EN_COLA, flags: EFIMERO });
    });

    test("la misma frase con otra voz sí se puede encolar", async () => {
        vozUltima.guardar(G, { texto: "Hola a todos", voz: VOZ });
        const sistema = fakeTts(undefined, [{ id: 3, texto: "Hola a todos", voz: { ...VOZ, velocidad: 0 } }]);
        const i = interaccion({ canal: canalVoz("v1") });
        await repetir(i, { tts: sistema });
        expect(sistema.encolar).toHaveBeenCalledTimes(1);
        expect(i.reply).toHaveBeenCalledWith({ content: AVISO_REPITIENDO, flags: EFIMERO });
    });

    test("sin estar en ningún canal o fuera del canal del bot avisa en privado sin encolar", async () => {
        vozUltima.guardar(G, { texto: "Hola", voz: VOZ });
        const sinCanal = interaccion({ canal: null });
        await repetir(sinCanal, {});
        expect(sinCanal.reply).toHaveBeenCalledWith({
            content: "❌ Debes estar en un canal de voz para usar /voz.",
            flags: EFIMERO,
        });

        jest.spyOn(presencia, "actual").mockReturnValue({ canalId: "v1", canalNombre: "Sala 1", guardia: null });
        const fuera = interaccion({ canal: canalVoz("v2") });
        await repetir(fuera, {});
        expect(fuera.reply).toHaveBeenCalledWith({
            content: expect.stringMatching(/Ahora mismo estoy en \*\*Sala 1\*\* por \/voz/),
            flags: EFIMERO,
        });
        expect(tts.listar(G)).toEqual([]);
    });

    test("con guardia en otro canal, en silencio o con una conversación en marcha avisa en privado", async () => {
        vozUltima.guardar(G, { texto: "Hola", voz: VOZ });
        jest.spyOn(presencia, "actual").mockReturnValue({
            canalId: "v1",
            canalNombre: "Sala 1",
            guardia: { porUserId: "u1" },
        });
        const guardia = interaccion({ canal: canalVoz("v2") });
        await repetir(guardia, {});
        expect(guardia.reply).toHaveBeenCalledWith({
            content: expect.stringMatching(/de guardia en \*\*Sala 1\*\*/),
            flags: EFIMERO,
        });
        jest.restoreAllMocks();

        guildSettings.setSetting(G, "sonidos.apagado", true);
        const silencio = interaccion({ canal: canalVoz("v1") });
        await repetir(silencio, {});
        expect(silencio.reply).toHaveBeenCalledWith({ content: "🌙 Los sonidos están apagados.", flags: EFIMERO });

        const quitar = ocupacion.registrar("conversacion", (g) => g === G, ocupacion.REINTENTO_LARGO_MS);
        try {
            guildSettings.setSetting(G, "sonidos.apagado", false);
            const conversacion = interaccion({ canal: canalVoz("v1") });
            await repetir(conversacion, {});
            expect(conversacion.reply).toHaveBeenCalledWith({
                content: expect.stringMatching(/conversación de voz.*no la corto/),
                flags: EFIMERO,
            });
        } finally {
            quitar();
        }
        expect(tts.listar(G)).toEqual([]);
    });

    test("al reiniciar el bot se olvida la última lectura", async () => {
        vozUltima.guardar(G, { texto: "Hola", voz: VOZ });
        jest.isolateModules(() => {
            const trasReinicio = require("../src/systems/vozUltima");
            expect(trasReinicio.obtener(G)).toBeNull();
        });
        tts._reiniciar();
        const sistema = fakeTts();
        const i = interaccion({ canal: canalVoz("v1") });
        await repetir(i, { tts: sistema });
        expect(i.reply).toHaveBeenCalledWith({ content: AVISO_SIN_LECTURA, flags: EFIMERO });
        expect(sistema.encolar).not.toHaveBeenCalled();
    });
});
