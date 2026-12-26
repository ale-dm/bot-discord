// 🔌 Los botones conectar_* de mensajes antiguos y del aviso de salida (#643, #652, #969).
const presencia = require("../src/systems/presencia");
const voz = require("../src/commands/voz/voz");
const sonidosCmd = require("../src/commands/voz/sonidos");
const registro = require("../src/panelSonidos/registro");
const { FLAG_V2 } = require("../src/panelSonidos/v2");

const boton = (customId) => ({ customId, guildId: "g", reply: jest.fn(async () => {}), update: jest.fn(async () => {}) });
const ids = (payload) => payload.components[0].components.map((b) => b.data.custom_id);
const pulsar = async (id) => {
    const i = boton(id);
    await voz.handleConectar({}, i);
    return i;
};

afterEach(() => jest.restoreAllMocks());

test("+30 min se suma a lo que quedaba", async () => {
    jest.spyOn(presencia, "actual").mockReturnValue({ expira: Date.now() + 10 * 60_000 });
    const renovar = jest.spyOn(presencia, "renovar").mockReturnValue({ ok: true, expira: Date.now() + 40 * 60_000 });
    const i = await pulsar("conectar_mas_30");
    expect(renovar).toHaveBeenCalledWith("g", 40);
    expect(ids(i.update.mock.calls[0][0])).toContain("conectar_salir");
});

test("Salir saca al bot y deja solo el panel; si ya no estaba, lo dice", async () => {
    const actual = jest.spyOn(presencia, "actual").mockReturnValue({ expira: Date.now() });
    const desconectar = jest.spyOn(presencia, "desconectar").mockReturnValue(true);
    const i = await pulsar("conectar_salir");
    expect(desconectar).toHaveBeenCalledWith("g");
    expect(ids(i.update.mock.calls[0][0])).toEqual(["sonido_publicar"]);
    actual.mockReturnValue(null);
    expect((await pulsar("conectar_mas_30")).update.mock.calls[0][0].content).toMatch(/Ya no estoy/);
});

test("una guardia no se toca", async () => {
    jest.spyOn(presencia, "actual").mockReturnValue({ guardia: { porUserId: "x", desde: 0 } });
    const renovar = jest.spyOn(presencia, "renovar");
    const desconectar = jest.spyOn(presencia, "desconectar");
    expect((await pulsar("conectar_salir")).reply).toHaveBeenCalled();
    await pulsar("conectar_mas_120");
    expect(renovar).not.toHaveBeenCalled();
    expect(desconectar).not.toHaveBeenCalled();
});

test("«🔊 Sonidos» publica el panel nuevo en el canal y lo registra", async () => {
    const i = {
        customId: "sonido_publicar",
        guildId: "g",
        reply: jest.fn(async () => {}),
        fetchReply: jest.fn(async () => ({ id: "m", channelId: "c", flags: { has: () => false } })),
        channel: { messages: { delete: jest.fn(async () => {}) } },
    };
    await sonidosCmd.handleAntiguo({}, i);
    const payload = i.reply.mock.calls[0][0];
    expect(payload.flags).toBe(FLAG_V2);
    expect(payload).not.toHaveProperty("content");
    expect(payload).not.toHaveProperty("embeds");
    expect(registro.delCanal("c")).toMatchObject({ guildId: "g", mensajeId: "m" });
});
