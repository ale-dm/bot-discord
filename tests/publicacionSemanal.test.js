// Ayudas comunes de las publicaciones semanales: canal de texto, lunes desde una hora y no solaparse.
const { canalDeTexto, esLunesDesde, sinSolapar } = require("../src/systems/publicacionSemanal");

test("el canal de texto se busca en caché o se pide, y avisa con el texto de cada módulo si no vale", async () => {
    const cache = {
        isTextBased: () => true,
        send: async () => {},
    };
    const guild = { id: "g", name: "Servidor", channels: { cache: new Map([["ok", cache]]), fetch: jest.fn(async () => null) } };
    expect(await canalDeTexto(guild, "ok", { log: { warn: jest.fn() }, aviso: "No" })).toBe(cache);
    expect(guild.channels.fetch).not.toHaveBeenCalled();

    const warn = jest.fn();
    expect(await canalDeTexto(guild, "malo", { log: { warn }, aviso: "El canal" })).toBeNull();
    expect(guild.channels.fetch).toHaveBeenCalledWith("malo");
    expect(warn).toHaveBeenCalledWith("El canal malo no existe o no es de texto en Servidor");

    const pedido = { isTextBased: () => true };
    guild.channels.fetch.mockResolvedValueOnce(pedido);
    expect(await canalDeTexto(guild, "otro", { log: { warn }, aviso: "El canal" })).toBe(pedido);
});

test("la guardia del lunes usa la hora de Madrid y la hora mínima", () => {
    // Lunes 12 de octubre de 2026 a las 10:00 en Madrid: 08:00 UTC.
    expect(esLunesDesde(Date.UTC(2026, 9, 12, 7, 59), 10)).toBe(false);
    expect(esLunesDesde(Date.UTC(2026, 9, 12, 8), 10)).toBe(true);
    expect(esLunesDesde(Date.UTC(2026, 9, 13, 12), 10)).toBe(false);
});

test("sinSolapar devuelve la pasada en curso y deja empezar otra al terminar", async () => {
    let soltar;
    const tarea = jest.fn(() => new Promise((resolve) => (soltar = resolve)));
    const ejecutar = sinSolapar(tarea);
    const a = ejecutar({}, 100);
    const b = ejecutar({}, 200);
    expect(b).toBe(a);
    expect(tarea).toHaveBeenCalledTimes(1);
    expect(tarea).toHaveBeenCalledWith({}, 100);
    soltar(1);
    expect(await a).toBe(1);
    const c = ejecutar({}, 300);
    expect(tarea).toHaveBeenCalledTimes(2);
    soltar(2);
    expect(await c).toBe(2);
});
