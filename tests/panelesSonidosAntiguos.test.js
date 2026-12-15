// 🧹 Arranque (#891): retira los paneles clásicos registrados en sonido_paneles sin publicar nada nuevo.
const db = require("../src/core/db");
const { retirar } = require("../src/app/panelesSonidosAntiguos");

const G = "g-paneles-antiguos";

const fila = (canalId, mensajeId = `m-${canalId}`) =>
    db.prepare("INSERT INTO sonido_paneles (canalId, guildId, mensajeId) VALUES (?, ?, ?)").run(canalId, G, mensajeId);

const filas = () => db.prepare("SELECT canalId, guildId, mensajeId FROM sonido_paneles ORDER BY canalId").all();

const errorCon = (code, message = "fallo") => Object.assign(new Error(message), { code });

beforeEach(() => {
    db.prepare("DELETE FROM sonido_paneles").run();
});

afterEach(() => jest.restoreAllMocks());

describe("retirar los paneles clásicos al arrancar (#891)", () => {
    test("borra cada mensaje registrado y olvida todas las filas, sin publicar nada", async () => {
        fila("c1", "m1");
        fila("c2", "m2");
        const borrar = jest.fn(async () => {});
        const client = {
            channels: { fetch: jest.fn(async (id) => ({ messages: { delete: (mid) => borrar(id, mid) } })) },
        };
        expect(await retirar(client)).toBe(2);
        expect(borrar.mock.calls).toEqual([
            ["c1", "m1"],
            ["c2", "m2"],
        ]);
        expect(filas()).toEqual([]);
        expect(client.channels.fetch).toHaveBeenCalledTimes(2);
    });

    test.each([10003, 10008, 50001, 50013])("un error permanente %i olvida la fila", async (code) => {
        fila("c1", "m1");
        const client = {
            channels: {
                fetch: jest.fn(async () => ({
                    messages: {
                        delete: jest.fn(async () => {
                            throw errorCon(code);
                        }),
                    },
                })),
            },
        };
        await expect(retirar(client)).resolves.toBe(0);
        expect(filas()).toEqual([]);
    });

    test("un canal que ya no existe (10003 en fetch) también olvida la fila", async () => {
        fila("c1", "m1");
        const client = {
            channels: {
                fetch: jest.fn(async () => {
                    throw errorCon(10003);
                }),
            },
        };
        await expect(retirar(client)).resolves.toBe(0);
        expect(filas()).toEqual([]);
    });

    test.each([
        ["red caída sin código", new Error("ECONNRESET")],
        ["error 5xx", errorCon(503)],
        ["límite de peticiones", errorCon(429)],
    ])("un fallo pasajero (%s) conserva la fila para el siguiente arranque", async (_nombre, error) => {
        fila("c1", "m1");
        const client = {
            channels: {
                fetch: jest.fn(async () => {
                    throw error;
                }),
            },
        };
        await expect(retirar(client)).resolves.toBe(0);
        expect(filas()).toEqual([{ canalId: "c1", guildId: G, mensajeId: "m1" }]);

        const borrar = jest.fn(async () => {});
        const reintento = { channels: { fetch: jest.fn(async () => ({ messages: { delete: borrar } })) } };
        expect(await retirar(reintento)).toBe(1);
        expect(borrar).toHaveBeenCalledWith("m1");
        expect(filas()).toEqual([]);
    });

    test("repetido no hace nada ni falla", async () => {
        fila("c1", "m1");
        const borrar = jest.fn(async () => {});
        const client = { channels: { fetch: jest.fn(async () => ({ messages: { delete: borrar } })) } };
        expect(await retirar(client)).toBe(1);
        expect(await retirar(client)).toBe(0);
        expect(borrar).toHaveBeenCalledTimes(1);
        expect(client.channels.fetch).toHaveBeenCalledTimes(1);
        expect(filas()).toEqual([]);
    });
});
