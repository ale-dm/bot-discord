// ⏱️ Espera de un sonido pulsado (#881): milisegundos desde que se creó la interacción hasta que empieza a oírse,
// si hubo que entrar al canal y sin nombres de personas.
const mockInfo = jest.fn();
jest.mock("../src/core/logger", () => {
    const logger = { debug: jest.fn(), info: mockInfo, warn: jest.fn(), error: jest.fn() };
    logger.child = () => logger;
    return { createLogger: () => logger };
});

const { registrarEspera } = require("../src/systems/sonidos/latencia");
const acciones = require("../src/panelSonidos/acciones");

function interaccion(extra = {}) {
    return {
        guildId: "g-latencia",
        createdTimestamp: 5000,
        user: { id: "u1", username: "ana", globalName: "Ana" },
        member: { displayName: "Ana", voice: { channel: { id: "v1" } }, roles: { cache: new Set() } },
        reply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        ...extra,
    };
}

beforeEach(() => mockInfo.mockClear());
afterEach(() => jest.restoreAllMocks());

describe("latencia de un sonido pulsado (#881)", () => {
    test("registra los ms desde la creación de la interacción y si entró al canal", () => {
        jest.spyOn(Date, "now").mockReturnValue(5350);
        registrarEspera({ createdTimestamp: 5000 }, { entroAlCanal: true });
        expect(mockInfo).toHaveBeenCalledTimes(1);
        expect(mockInfo.mock.calls[0][0]).toMatch(/350 ms hasta el primer audio \(entró al canal\)/);
    });

    test("si ya estaba conectado lo dice y no incluye nombres de personas", () => {
        jest.spyOn(Date, "now").mockReturnValue(5200);
        registrarEspera({ createdTimestamp: 5000, user: { username: "ana" } }, { entroAlCanal: false });
        const linea = mockInfo.mock.calls[0][0];
        expect(linea).toMatch(/200 ms hasta el primer audio \(ya estaba conectado\)/);
        expect(linea).not.toMatch(/ana/i);
    });

    test("un botón del panel deja la línea con el tiempo hasta el primer audio", async () => {
        jest.spyOn(Date, "now").mockReturnValue(5500);
        let depsUsadas;
        const reproducir = jest.fn(async (guildId, canal, sonido, deps) => {
            depsUsadas = deps;
            deps.alEmpezar({ entroAlCanal: true });
            return { ok: true };
        });
        const i = interaccion();
        await acciones.pedirSonido(
            i,
            { id: 1, nombre: "Bocina", creado_por: "a" },
            {
                sonidos: { reproducir },
                ajustes: { puedeUsar: () => ({ ok: true }) },
                sonando: { anunciar: () => jest.fn() },
                premiarSonido: jest.fn(),
            },
        );
        expect(depsUsadas.alEmpezar).toEqual(expect.any(Function));
        expect(mockInfo).toHaveBeenCalledWith(expect.stringMatching(/500 ms hasta el primer audio \(entró al canal\)/));
        expect(mockInfo.mock.calls[0][0]).not.toMatch(/Ana/);
    });
});
