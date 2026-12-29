// 🤝 Cobrar un logro o una recompensa del pase descuenta la deuda con el Duende sobre el neto tras impuestos (#1094).
// BD en memoria, sin Discord ni red.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const impuestos = require("../src/systems/impuestos");
const prestamos = require("../src/systems/prestamos");
const achievements = require("../src/systems/achievementsSystem");
const pase = require("../src/systems/pase/pase");

const AHORA = Date.UTC(2026, 11, 29, 12, 0);
let n = 0;
const nuevo = (p) => `${p}-${++n}`;
const efectivo = (u) => dinero.cuenta(u).efectivo;
const movimientos = (u) => db.prepare("SELECT tipo, cantidad, descripcion FROM historial WHERE userId = ? ORDER BY rowid").all(u);

function conLogroPendiente(g, u) {
    db.prepare(
        "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, 'primer_mensaje', 1, ?)",
    ).run(g, u, AHORA);
}

function conDeuda(u, g, total) {
    db.prepare(
        "INSERT INTO prestamos_duende (userId, guildId, cantidad, total, pagado, creado_en, vence_en, estado) VALUES (?, ?, ?, ?, 0, 0, 0, 'deuda')",
    ).run(u, g, total, total);
}

function conCuentaVacia(u) {
    db.prepare("INSERT INTO banco (userId, saldo, enMano) VALUES (?, 0, 0)").run(u);
}

describe("logros y pase descuentan la deuda con el Duende (#1094)", () => {
    test("con deuda mayor que el premio, cobrar el logro descuenta el neto tras impuestos y el resto sigue en deuda", () => {
        const [G, U] = [nuevo("g"), nuevo("u")];
        conCuentaVacia(U);
        conDeuda(U, G, 200);
        conLogroPendiente(G, U);

        const r = achievements.claimAchievement(G, U, "primer_mensaje");

        expect(r).toMatchObject({ ok: true, reward: 100 });
        expect(efectivo(U)).toBe(0);
        expect(impuestos.boteTotal(G)).toBe(5);
        expect(prestamos.abierto(U)).toMatchObject({ estado: "deuda", falta: 105 });
        expect(movimientos(U)).toEqual([
            { tipo: "logro", cantidad: 100, descripcion: "Recompensa logro: Hola Mundo" },
            { tipo: "impuesto", cantidad: -5, descripcion: "Impuesto sobre 🏅 Logros" },
            { tipo: "prestamo", cantidad: -95, descripcion: "Cobro de la deuda con el Duende" },
        ]);
    });

    test("con deuda menor que el premio, se salda y lo que sobra queda en el efectivo", () => {
        const [G, U] = [nuevo("g"), nuevo("u")];
        conCuentaVacia(U);
        conDeuda(U, G, 30);
        conLogroPendiente(G, U);

        expect(achievements.claimAchievement(G, U, "primer_mensaje")).toMatchObject({ ok: true, reward: 100 });

        expect(efectivo(U)).toBe(65);
        expect(impuestos.boteTotal(G)).toBe(5);
        expect(prestamos.abierto(U)).toBeNull();
        expect(movimientos(U)).toEqual([
            { tipo: "logro", cantidad: 100, descripcion: "Recompensa logro: Hola Mundo" },
            { tipo: "impuesto", cantidad: -5, descripcion: "Impuesto sobre 🏅 Logros" },
            { tipo: "prestamo", cantidad: -30, descripcion: "Cobro de la deuda con el Duende" },
        ]);
    });

    test("sin deuda, el logro paga el neto con su impuesto al bote y sin movimiento de préstamo", () => {
        const [G, U] = [nuevo("g"), nuevo("u")];
        conCuentaVacia(U);
        conLogroPendiente(G, U);

        expect(achievements.claimAchievement(G, U, "primer_mensaje")).toMatchObject({ ok: true, reward: 100 });

        expect(efectivo(U)).toBe(95);
        expect(impuestos.boteTotal(G)).toBe(5);
        expect(movimientos(U)).toEqual([
            { tipo: "logro", cantidad: 100, descripcion: "Recompensa logro: Hola Mundo" },
            { tipo: "impuesto", cantidad: -5, descripcion: "Impuesto sobre 🏅 Logros" },
        ]);
    });

    test("cobrar el logro dos veces seguidas no paga ni descuenta la deuda dos veces", () => {
        const [G, U] = [nuevo("g"), nuevo("u")];
        conCuentaVacia(U);
        conDeuda(U, G, 200);
        conLogroPendiente(G, U);

        expect(achievements.claimAchievement(G, U, "primer_mensaje").ok).toBe(true);
        expect(achievements.claimAchievement(G, U, "primer_mensaje")).toEqual({ ok: false, msg: "Ese logro ya fue reclamado." });

        expect(efectivo(U)).toBe(0);
        expect(impuestos.boteTotal(G)).toBe(5);
        expect(prestamos.abierto(U)).toMatchObject({ estado: "deuda", falta: 105 });
        expect(movimientos(U)).toHaveLength(3);
    });

    test("cobrar un nivel del pase también descuenta la deuda, sin impuesto y una sola vez", () => {
        const [G, U] = [nuevo("g"), nuevo("u")];
        conCuentaVacia(U);
        conDeuda(U, G, 200);
        const temporada = pase.temporadaDe(AHORA).numero;
        db.prepare("INSERT INTO pase_progreso (guildId, temporada, userId, xp) VALUES (?, ?, ?, 8)").run(G, temporada, U);

        expect(pase.reclamar(G, U, AHORA)).toMatchObject({ ok: true, monedas: 80, niveles: [1] });
        expect(pase.reclamar(G, U, AHORA)).toEqual({ ok: false, monedas: 0, niveles: [] });

        expect(efectivo(U)).toBe(0);
        expect(impuestos.boteTotal(G)).toBe(0);
        expect(prestamos.abierto(U)).toMatchObject({ estado: "deuda", falta: 120 });
        expect(movimientos(U)).toEqual([
            { tipo: "pase", cantidad: 80, descripcion: "Pase de batalla, niveles 1" },
            { tipo: "prestamo", cantidad: -80, descripcion: "Cobro de la deuda con el Duende" },
        ]);
    });
});
