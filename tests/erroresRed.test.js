const { EventEmitter } = require("events");
const { esHandshakeAbandonado } = require("../src/core/erroresRed");
const { conErrorVigilado } = require("../src/core/conexionVoz");

const conStack = (mensaje, fichero) => Object.assign(new Error(mensaje), { stack: `Error: ${mensaje}\n    at ${fichero}:890:7` });

describe("esHandshakeAbandonado (#633)", () => {
    test("reconoce el handshake vencido de ws", () => {
        const err = conStack("Opening handshake has timed out", "/app/node_modules/ws/lib/websocket.js");
        expect(esHandshakeAbandonado(err)).toBe(true);
    });

    test("cualquier otro error sigue reiniciando", () => {
        expect(esHandshakeAbandonado(conStack("Opening handshake has timed out", "/app/src/index.js"))).toBe(false);
        expect(esHandshakeAbandonado(conStack("socket hang up", "/app/node_modules/ws/lib/websocket.js"))).toBe(false);
        expect(esHandshakeAbandonado(undefined)).toBe(false);
    });
});

describe("conErrorVigilado (#633)", () => {
    test("un error de la conexión no se convierte en excepción y no se duplica el escuchador", () => {
        const conexion = new EventEmitter();
        expect(conErrorVigilado(conErrorVigilado(conexion))).toBe(conexion);
        expect(conexion.listenerCount("error")).toBe(1);
        expect(() => conexion.emit("error", new Error("red"))).not.toThrow();
    });

    test("admite conexiones sin eventos", () => {
        const falsa = {};
        expect(conErrorVigilado(falsa)).toBe(falsa);
    });
});
