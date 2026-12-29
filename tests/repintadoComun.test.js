// Debounce común de los paneles que se repintan (#1211): cada panel lleva su propio estado por servidor.
const { crearRepintado } = require("../src/paneles/repintadoComun");

function panel(extra = {}) {
    const llamadas = [];
    const log = { warn: jest.fn() };
    const repintado = crearRepintado({
        actualizar: jest.fn(async (client, id) => {
            llamadas.push({ client, id });
        }),
        log,
        textoError: (id, e) => `No pude repintar ${id}: ${e.message}`,
        ...extra,
    });
    return { repintado, llamadas, log };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
});

describe("crearRepintado", () => {
    test("el primer cambio pinta ya y las ráfagas dentro del segundo se agrupan en uno", async () => {
        const { repintado, llamadas } = panel();
        const client = { id: "cliente" };
        repintado.fijarCliente(client);

        repintado.programar("g1");
        await jest.advanceTimersByTimeAsync(0);
        expect(llamadas).toEqual([{ client, id: "g1" }]);

        repintado.programar("g1");
        repintado.programar("g1");
        await jest.advanceTimersByTimeAsync(999);
        expect(llamadas).toHaveLength(1);
        await jest.advanceTimersByTimeAsync(1);
        expect(llamadas).toEqual([
            { client, id: "g1" },
            { client, id: "g1" },
        ]);
    });

    test("dos paneles no comparten estado ni ventanas de repintado", async () => {
        const a = panel();
        const b = panel();
        a.repintado.fijarCliente({ id: "a" });
        b.repintado.fijarCliente({ id: "b" });

        a.repintado.programar("g1");
        b.repintado.programar("g1");
        await jest.advanceTimersByTimeAsync(0);
        expect(a.llamadas).toHaveLength(1);
        expect(b.llamadas).toHaveLength(1);
    });

    test("si falla el repintado registra el aviso propio de cada panel", async () => {
        const { repintado, log } = panel({
            actualizar: jest.fn(async () => {
                throw new Error("sin permisos");
            }),
        });
        repintado.fijarCliente({});
        repintado.programar("g1");
        await jest.advanceTimersByTimeAsync(0);
        expect(log.warn).toHaveBeenCalledWith("No pude repintar g1: sin permisos");
    });

    test("sin cliente no programa ni pinta, y reiniciar cancela lo pendiente", async () => {
        const { repintado, llamadas } = panel();
        repintado.programar("g1");
        await jest.advanceTimersByTimeAsync(0);
        expect(llamadas).toHaveLength(0);

        repintado.fijarCliente({});
        repintado.programar("g1");
        await jest.advanceTimersByTimeAsync(0);
        repintado.programar("g1");
        repintado.reiniciar();
        await jest.advanceTimersByTimeAsync(2000);
        expect(llamadas).toHaveLength(1);
    });
});
