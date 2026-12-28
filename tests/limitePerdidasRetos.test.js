// #1058: lo perdido en retos entre jugadores cuenta para el límite de pérdidas del periodo, y lo devuelto o ganado compensa.
// Con el límite alcanzado no se crea ni se acepta otro reto; lo que ya está en juego se puede terminar y cobrar.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const limite = require("../src/systems/limitePerdidas");
const retos = require("../src/systems/retos");

let n = 0;
const usuario = () => `lpr-${++n}`;
const efectivo = (id) => dinero.efectivo(id);

/** Un duelo de PPT de 100 en el que `a` pierde contra `b`. */
function duelosPerdidos(a, b, cantidad = 100) {
    const reto = retos.crearDuelo({ creador: a, rival: b, juego: "ppt", cantidad }).reto;
    expect(retos.aceptar(reto.id, b).ok).toBe(true);
    retos.jugarPpt(reto.id, a, "tijera");
    const fin = retos.jugarPpt(reto.id, b, "piedra");
    expect(fin.reto.estado).toBe("resuelto");
    return fin.reto;
}

describe("límite de pérdidas y retos (#1058)", () => {
    test("lo perdido en un reto cuenta: con el límite alcanzado no se crea ni se acepta otro", () => {
        const a = usuario();
        const b = usuario();
        const c = usuario();
        limite.fijar(a, 100, "dia");
        limite.fijar(b, 100, "dia");
        duelosPerdidos(a, b, 100);

        expect(limite.perdidasDelPeriodo(a, "dia")).toBe(100);
        expect(limite.motivoDeBloqueo(a, 10)).toMatch(/límite de pérdidas/);
        const crea = retos.crearDuelo({ creador: a, rival: c, juego: "ppt", cantidad: 100 });
        expect(crea.ok).toBe(false);
        expect(crea.mensaje).toMatch(/límite de pérdidas/);
        expect(efectivo(a)).toBe(900);

        const deC = retos.crearDuelo({ creador: c, rival: a, juego: "ppt", cantidad: 100 }).reto;
        const acepta = retos.aceptar(deC.id, a);
        expect(acepta.ok).toBe(false);
        expect(acepta.mensaje).toMatch(/límite de pérdidas/);
        expect(efectivo(a)).toBe(900);
        expect(retos.obtener(deC.id).estado).toBe("pendiente");
    });

    test("movimientos antiguos de retos ya apuntados cuentan igual, y los de antes del periodo no", () => {
        const u = usuario();
        const ahora = Date.UTC(2026, 9, 14, 10);
        const apunta = (tipo, cantidad, fecha) =>
            db
                .prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'x', ?, ?)")
                .run(u, new Date(fecha).toISOString(), cantidad, tipo);
        apunta("retos", -100, ahora); // reto perdido hoy
        apunta("retos", 40, ahora); // devolución de hoy: compensa
        apunta("retos", -70, ahora - 24 * 3600 * 1000); // ayer
        apunta("otro", -999, ahora); // lo que no es juego no cuenta
        expect(limite.perdidasDelPeriodo(u, "dia", ahora)).toBe(60);
        expect(limite.perdidasDelPeriodo(u, "semana", ahora)).toBe(130);

        // Una devolución de un reto de ayer no deja pérdidas negativas ni resta las de hoy.
        const v = usuario();
        db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'x', -100, 'retos')").run(
            v,
            new Date(ahora - 24 * 3600 * 1000).toISOString(),
        );
        db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'x', 100, 'retos')").run(
            v,
            new Date(ahora).toISOString(),
        );
        expect(limite.perdidasDelPeriodo(v, "dia", ahora)).toBe(0);
    });

    test("lo devuelto al ganar compensa y una ganancia deja el límite libre", () => {
        const a = usuario();
        const b = usuario();
        limite.fijar(a, 100, "dia");
        limite.fijar(b, 100, "dia");
        duelosPerdidos(a, b, 100);
        expect(limite.perdidasDelPeriodo(b, "dia")).toBe(0);
        expect(limite.motivoDeBloqueo(b, 100)).toBeNull();
        const otro = retos.crearDuelo({ creador: b, rival: usuario(), juego: "ppt", cantidad: 100 });
        expect(otro.ok).toBe(true);
        expect(efectivo(b)).toBe(1000 - 100 + 200 - 100);
    });

    test("subir una contraoferta dentro del límite no se bloquea aunque la original ya esté retenida", () => {
        const a = usuario();
        const b = usuario();
        limite.fijar(a, 200, "dia");
        const reto = retos.crearDuelo({ creador: a, rival: b, juego: "ppt", cantidad: 100 }).reto;
        expect(limite.perdidasDelPeriodo(a, "dia")).toBe(100);
        expect(retos.contraofertar(reto.id, b, 150).ok).toBe(true);
        const r = retos.aceptarContraoferta(reto.id, a);
        expect(r.ok).toBe(true);
        expect(r.reto).toMatchObject({ estado: "en_juego", cantidad: 150 });
        expect(efectivo(a)).toBe(850);
        expect(limite.perdidasDelPeriodo(a, "dia")).toBe(150);
    });

    test("subir una contraoferta que se pasa del límite se bloquea y no cobra nada", () => {
        const a = usuario();
        const b = usuario();
        limite.fijar(a, 150, "dia");
        const reto = retos.crearDuelo({ creador: a, rival: b, juego: "ppt", cantidad: 100 }).reto;
        expect(retos.contraofertar(reto.id, b, 200).ok).toBe(true);
        const r = retos.aceptarContraoferta(reto.id, a);
        expect(r.ok).toBe(false);
        expect(r.mensaje).toMatch(/límite de pérdidas/);
        expect(efectivo(a)).toBe(900);
        expect(retos.obtener(reto.id)).toMatchObject({ estado: "pendiente", cantidad: 100, contraoferta: 200 });
        expect(limite.perdidasDelPeriodo(a, "dia")).toBe(100);
    });

    test("aceptar una contraoferta dos veces seguidas no cobra ni cuenta dos veces", () => {
        const a = usuario();
        const b = usuario();
        limite.fijar(a, 500, "dia");
        const reto = retos.crearDuelo({ creador: a, rival: b, juego: "ppt", cantidad: 100 }).reto;
        retos.contraofertar(reto.id, b, 150);
        expect(retos.aceptarContraoferta(reto.id, a).ok).toBe(true);
        expect(retos.aceptarContraoferta(reto.id, a).ok).toBe(false);
        expect(efectivo(a)).toBe(850);
        expect(limite.perdidasDelPeriodo(a, "dia")).toBe(150);
    });

    test("aceptar dos veces seguidas no cobra ni cuenta dos veces", () => {
        const a = usuario();
        const b = usuario();
        limite.fijar(b, 100, "dia");
        const reto = retos.crearDuelo({ creador: a, rival: b, juego: "ppt", cantidad: 100 }).reto;
        expect(retos.aceptar(reto.id, b).ok).toBe(true);
        expect(retos.aceptar(reto.id, b).ok).toBe(false);
        expect(efectivo(b)).toBe(900);
        expect(limite.perdidasDelPeriodo(b, "dia")).toBe(100);
    });

    test("lo que ya está en juego se puede terminar y cobrar con el límite alcanzado", () => {
        const a = usuario();
        const b = usuario();
        limite.fijar(a, 100, "dia");
        limite.fijar(b, 100, "dia");
        const reto = retos.crearDuelo({ creador: a, rival: b, juego: "ppt", cantidad: 100 }).reto;
        expect(retos.aceptar(reto.id, b).ok).toBe(true);
        expect(limite.motivoDeBloqueo(a, 10)).toMatch(/límite de pérdidas/);
        expect(limite.motivoDeBloqueo(b, 10)).toMatch(/límite de pérdidas/);
        retos.jugarPpt(reto.id, a, "piedra");
        const fin = retos.jugarPpt(reto.id, b, "tijera");
        expect(fin.reto.estado).toBe("resuelto");
        expect(efectivo(a)).toBe(1100);
        expect(limite.perdidasDelPeriodo(a, "dia")).toBe(0);
        expect(limite.perdidasDelPeriodo(b, "dia")).toBe(100);
    });

    test("un reto cancelado, rechazado o caducado devuelve lo retenido y libera el límite", () => {
        const a = usuario();
        const b = usuario();
        limite.fijar(a, 100, "dia");

        const uno = retos.crearDuelo({ creador: a, rival: b, juego: "ppt", cantidad: 100 }).reto;
        expect(limite.perdidasDelPeriodo(a, "dia")).toBe(100);
        expect(retos.cancelar(uno.id, a).ok).toBe(true);
        expect(limite.perdidasDelPeriodo(a, "dia")).toBe(0);
        expect(limite.motivoDeBloqueo(a, 100)).toBeNull();

        const dos = retos.crearDuelo({ creador: a, rival: b, juego: "ppt", cantidad: 100 }).reto;
        expect(retos.rechazar(dos.id, b).ok).toBe(true);
        expect(limite.perdidasDelPeriodo(a, "dia")).toBe(0);

        const tres = retos.crearDuelo({ creador: a, rival: b, juego: "ppt", cantidad: 100 }).reto;
        expect(limite.perdidasDelPeriodo(a, "dia")).toBe(100);
        const revisado = retos.revisar(Date.now() + 25 * 3600 * 1000);
        expect(revisado.cerrados.some((r) => r.id === tres.id)).toBe(true);
        expect(retos.obtener(tres.id).estado).toBe("devuelto");
        expect(limite.perdidasDelPeriodo(a, "dia")).toBe(0);
        expect(limite.motivoDeBloqueo(a, 100)).toBeNull();
        expect(efectivo(a)).toBe(1000);
    });
});
