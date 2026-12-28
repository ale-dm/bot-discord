// #1043: devolver un reto devuelve el importe entero (sin impuesto de ingreso ni bote), los premios ganados siguen pagando
// el impuesto como antes y cancelar dos veces no devuelve dos veces.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const impuestos = require("../src/systems/impuestos");
const prestamos = require("../src/systems/prestamos");
const retos = require("../src/systems/retos");
const { devolver } = require("../src/systems/retos/cobros");

let n = 0;
const guild = () => {
    const g = `g-retos-dev-${++n}`;
    guildSettings.setSetting(g, "pase.activo", false);
    return g;
};
const usuario = () => `rdev-${++n}`;
const efectivo = (id) => dinero.efectivo(id);
const movimientos = (id) => db.prepare("SELECT tipo, cantidad, descripcion FROM historial WHERE userId = ? ORDER BY id").all(id);
const crearDuelo = (guildId, creador, rival) => retos.crearDuelo({ creador, rival, juego: "ppt", cantidad: 100, guildId }).reto;

describe("devoluciones de retos (#1043)", () => {
    test("devolver un reto con impuesto de ingreso activo devuelve los 100 enteros, sin impuesto ni bote", () => {
        const G = guild();
        impuestos.asegurarReglaPorDefecto(G); // 5 % por defecto
        const a = usuario();
        const b = usuario();
        const reto = crearDuelo(G, a, b);
        expect(efectivo(a)).toBe(900);

        expect(retos.cancelar(reto.id, a).ok).toBe(true);

        expect(efectivo(a)).toBe(1000);
        expect(impuestos.boteTotal(G)).toBe(0);
        expect(movimientos(a).filter((m) => m.tipo === "impuesto")).toEqual([]);
        expect(movimientos(a)).toEqual([
            { tipo: "retos", cantidad: -100, descripcion: expect.stringMatching(/^Reto: /) },
            { tipo: "retos", cantidad: 100, descripcion: expect.stringMatching(/^Reto devuelto: /) },
        ]);
    });

    test("cancelar dos veces no devuelve dos veces", () => {
        const G = guild();
        const a = usuario();
        const b = usuario();
        const reto = crearDuelo(G, a, b);
        expect(retos.cancelar(reto.id, a).ok).toBe(true);
        expect(retos.cancelar(reto.id, a).ok).toBe(false);
        expect(efectivo(a)).toBe(1000);
        expect(movimientos(a).filter((m) => m.cantidad > 0)).toHaveLength(1);

        const otro = crearDuelo(G, a, b);
        expect(devolver(otro.id, "doble")).not.toBeNull();
        expect(devolver(otro.id, "doble")).toBeNull();
        expect(efectivo(a)).toBe(1000);
    });

    test("los premios ganados siguen pagando el impuesto de ingreso como antes", () => {
        const G = guild();
        impuestos.asegurarReglaPorDefecto(G); // 5 % por defecto
        const a = usuario();
        const b = usuario();
        const reto = crearDuelo(G, a, b);
        retos.aceptar(reto.id, b);
        retos.jugarPpt(reto.id, a, "piedra");
        const fin = retos.jugarPpt(reto.id, b, "tijera");
        expect(fin.reto.estado).toBe("resuelto");

        // 200 de premio menos el 5 % (10) van al ganador; el perdedor pierde su entrada.
        expect(efectivo(a)).toBe(1000 - 100 + 200 - 10);
        expect(efectivo(b)).toBe(900);
        expect(impuestos.boteTotal(G)).toBe(10);
    });

    test("una devolución no paga la deuda con el Duende ni devuelve nada al dinero negro", () => {
        const G = guild();
        const a = usuario();
        const b = usuario();
        db.prepare(
            "INSERT INTO prestamos_duende (userId, guildId, cantidad, total, pagado, creado_en, vence_en, estado) VALUES (?, ?, 500, 550, 0, 0, 0, 'deuda')",
        ).run(a, G);
        dinero.asegurarCuenta(a);
        db.prepare("UPDATE banco SET negro = 40 WHERE userId = ?").run(a);
        const reto = crearDuelo(G, a, b);

        expect(retos.cancelar(reto.id, a).ok).toBe(true);

        expect(dinero.cuenta(a)).toMatchObject({ efectivo: 1000, negro: 40 });
        expect(prestamos.abierto(a).falta).toBe(550);
    });
});
