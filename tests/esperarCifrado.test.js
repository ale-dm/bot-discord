// 🔇 No soltar audio hasta que el cifrado de voz esté listo.
const { esperarCifrado } = require("../src/core/conexionVoz");

const conDave = (session, protocolVersion = 1) => ({ state: { networking: { state: { dave: { protocolVersion, session } } } } });
const rapido = { maxMs: 200, pasoMs: 5, margenMs: 1 };

describe("esperar al cifrado de voz", () => {
    test("sin cifrado, o con él ya listo, no se espera", async () => {
        expect(await esperarCifrado({}, rapido)).toBe(0);
        expect(await esperarCifrado(conDave({ ready: true }), rapido)).toBe(0);
        expect(await esperarCifrado(conDave(undefined, 0), rapido)).toBe(0);
    });

    test("espera hasta que la sesión queda lista", async () => {
        const sesion = { ready: false };
        setTimeout(() => (sesion.ready = true), 40);
        const esperado = await esperarCifrado(conDave(sesion), rapido);
        expect(esperado).toBeGreaterThanOrEqual(30);
        expect(esperado).toBeLessThan(200);
    });

    test("si no llega a estar, sigue igualmente al pasar el tope", async () => {
        expect(await esperarCifrado(conDave({ ready: false }), { ...rapido, maxMs: 30 })).toBeGreaterThanOrEqual(30);
    });
});
