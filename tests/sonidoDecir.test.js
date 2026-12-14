const fs = require("fs");
const { decir, MAX_FRASE } = require("../src/systems/sonidos/decir");
const sonidos = require("../src/systems/sonidos");
const sonidosCmd = require("../src/commands/voz/sonidos");
const { modalDecir } = require("../src/paneles/sonidosExtras");
const { pantallaSonidos } = require("../src/paneles/sonidos");

const G = "guild-decir";

describe("decir una frase desde el panel (#753)", () => {
    afterEach(() => jest.restoreAllMocks());

    test("genera la voz, la suma como un sonido de esa persona y borra el fichero", async () => {
        const sintetizar = jest.fn(async () => Buffer.from("wav"));
        let ruta;
        const reproducirArchivo = jest.fn(async (g, c, archivo) => {
            ruta = archivo.ruta;
            expect(fs.readFileSync(ruta, "utf8")).toBe("wav");
            return { ok: true };
        });
        const largo = "a".repeat(MAX_FRASE + 50);
        const r = await decir(G, { id: "c" }, { texto: largo, voz: "es-ES-ElviraNeural", userId: "u1" }, { sintetizar, reproducirArchivo });
        expect(r).toEqual({ ok: true });
        expect(sintetizar.mock.calls[0][0]).toHaveLength(MAX_FRASE);
        expect(sintetizar.mock.calls[0][1].voice).toBe("es-ES-ElviraNeural");
        expect(reproducirArchivo.mock.calls[0][2].sonidoId).toBe("frase:u1");
        expect(fs.existsSync(ruta)).toBe(false);
    });

    test("sin texto, o si la voz falla, no suena nada y lo dice", async () => {
        const reproducirArchivo = jest.fn();
        expect((await decir(G, null, { texto: "  ", userId: "u1" }, { reproducirArchivo })).ok).toBe(false);
        const sintetizar = async () => {
            throw new Error("sin red");
        };
        expect((await decir(G, null, { texto: "hola", userId: "u1" }, { sintetizar, reproducirArchivo })).motivo).toMatch(/generar la voz/);
        expect(reproducirArchivo).not.toHaveBeenCalled();
    });

    test("en horario de silencio no suena", async () => {
        const r = await sonidos.reproducirArchivo(G, { id: "c" }, { sonidoId: "frase:u1", ruta: "x.wav" }, { silencio: { apagado: true } });
        expect(r.motivo).toMatch(/apagados/);
    });

    test("➕ Otros sonidos ofrece decir una frase, y el formulario trae la voz del servidor marcada", () => {
        const botones = pantallaSonidos(G, 0, { fila: "otros" })
            .components.at(-1)
            .components.map((b) => b.data.custom_id);
        expect(botones).toContain("sonido_decir|0||usados");
        const [texto, voz] = modalDecir("es-MX-JorgeNeural").toJSON().components;
        expect(texto.component.max_length).toBe(MAX_FRASE);
        expect(voz.component.options.find((o) => o.default).value).toBe("es-MX-JorgeNeural");
    });

    test("el formulario no deja mensaje si todo va bien, y avisa en privado si no", async () => {
        const interaccion = () => ({
            customId: "sonido_modal_decir",
            guildId: G,
            user: { id: "u1", username: "Ana" },
            member: { voice: { channel: null } },
            fields: { getTextInputValue: () => "hola", getStringSelectValues: () => ["es-ES-ElviraNeural"] },
            deferUpdate: jest.fn(async () => {}),
            followUp: jest.fn(async () => {}),
        });
        const modulo = require("../src/systems/sonidos/decir");
        const espia = jest.spyOn(modulo, "decir").mockResolvedValueOnce({ ok: true });
        const bien = interaccion();
        await sonidosCmd.handleModal({}, bien);
        expect(bien.followUp).not.toHaveBeenCalled();
        espia.mockResolvedValueOnce({ ok: false, motivo: "Entra en un canal de voz." });
        const mal = interaccion();
        await sonidosCmd.handleModal({}, mal);
        expect(mal.followUp).toHaveBeenCalledWith(expect.objectContaining({ content: "❌ Entra en un canal de voz." }));
    });
});
