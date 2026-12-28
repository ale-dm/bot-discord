// #1039: una fila antigua de `casino` con `detalle` que no es JSON no debe romper la ruleta ni la tragaperras, y un
// fallo al leer los últimos números no puede dejar una tirada cobrada sin pagar.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const ruletaSys = require("../src/systems/casino/ruleta");
const tragaperras = require("../src/systems/casino/tragaperras");
const casino = require("../src/paneles/casino");
// El espía va antes de cargar la ruleta de juegos: el módulo desestructura la función al cargarse.
const ultimosReal = ruletaSys.ultimosNumeros;
jest.spyOn(ruletaSys, "ultimosNumeros");
const ruletaJuego = require("../src/juegos/casino/ruleta");
const ruletaImagen = require("../src/juegos/casino/ruletaImagen");
const { texto: textoV2 } = require("./helpers/v2");

let n = 0;
function jugador(efectivo = 100000) {
    const id = `detalle-json-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
}

function filaConDetalle(juego, detalle, userId, resultado = 0, apuesta = 10) {
    db.prepare("INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, ?, ?, ?, ?, ?)").run(
        userId,
        juego,
        new Date().toISOString(),
        apuesta,
        resultado,
        detalle,
    );
}

beforeEach(() => {
    ruletaSys.ultimosNumeros.mockImplementation(ultimosReal);
});
afterEach(() => {
    ruletaSys.ultimosNumeros.mockImplementation(ultimosReal);
});

describe("#1039 detalle que no es JSON en casino", () => {
    test("ultimosNumeros devuelve los números de las filas válidas aunque haya filas con detalle no JSON", () => {
        db.prepare("DELETE FROM casino WHERE juego = 'ruleta'").run();
        const a = jugador(100000);
        ruletaSys.liquidarTirada(a, "g", { apuesta: 10, tipo: "color", valor: "rojo", numero: 1 });
        filaConDetalle("ruleta", "texto suelto", a);
        filaConDetalle("ruleta", "{roto", a);
        ruletaSys.liquidarTirada(a, "g", { apuesta: 10, tipo: "color", valor: "rojo", numero: 2 });

        const ultimos = ruletaSys.ultimosNumeros(6);
        expect(ultimos.map((x) => x.n)).toEqual([2, 1]);
    });

    test("ultimosJackpots devuelve los jackpots válidos aunque haya filas con detalle no JSON", () => {
        db.prepare("DELETE FROM casino WHERE juego IN ('tragaperras', 'slots')").run();
        const a = jugador(100000);
        filaConDetalle("tragaperras", "no es json", a);
        filaConDetalle("slots", "{roto", a);
        filaConDetalle("tragaperras", JSON.stringify({ tipo: "JACKPOT", jackpot: 12345 }), a, 12345);
        filaConDetalle("tragaperras", JSON.stringify({ tipo: "doble" }), a, 20);

        const lista = tragaperras.ultimosJackpots();
        expect(lista).toHaveLength(1);
        expect(lista[0]).toMatchObject({ userId: a, cantidad: 12345 });
    });

    test("abrir la ruleta dos veces seguidas funciona con una fila antigua de detalle no JSON", () => {
        const a = jugador();
        filaConDetalle("ruleta", "texto", a);
        const primera = textoV2(casino.buildPickRuleta(a));
        const segunda = textoV2(casino.buildPickRuleta(a));
        expect(primera).toContain("Ruleta");
        expect(segunda).toContain("Ruleta");
    });
});

describe("#1039 un fallo al leer los últimos números no impide pagar", () => {
    beforeEach(() => {
        jest.useFakeTimers();
    });
    afterEach(() => {
        jest.useRealTimers();
    });

    async function tirarNumero17(u) {
        const i = {
            user: { id: u, username: u, tag: `${u}#0` },
            guildId: "g-detalle",
            options: {
                getInteger: (nombre) => (nombre === "apuesta" ? 100 : nombre === "numero" ? 17 : null),
                getString: () => null,
            },
            reply: jest.fn(async () => {}),
            deferReply: jest.fn(async () => {}),
            editReply: jest.fn(async () => {}),
        };
        const partida = ruletaJuego.run(null, i);
        await jest.runAllTimersAsync();
        await partida;
        const fila = db.prepare("SELECT resultado FROM casino WHERE userId = ? AND juego = 'ruleta' ORDER BY rowid DESC LIMIT 1").get(u);
        return { i, fila, saldo: dinero.efectivo(u) };
    }

    test("si ultimosNumeros falla, la tirada se liquida y se paga igual", async () => {
        ruletaSys.ultimosNumeros.mockClear();
        const random = jest.spyOn(Math, "random").mockReturnValue((17 + 0.5) / 37); // sale el 17
        // Sin el fallo, como referencia.
        const normal = await tirarNumero17(jugador(1000));

        ruletaSys.ultimosNumeros.mockImplementation(() => {
            throw new Error("malformed JSON");
        });
        const conFallo = await tirarNumero17(jugador(1000));
        random.mockRestore();

        expect(normal.fila.resultado).toBe(3500);
        expect(conFallo.fila.resultado).toBe(3500);
        expect(conFallo.saldo).toBe(normal.saldo);
        expect(conFallo.saldo).toBeGreaterThan(1000);
        expect(conFallo.i.editReply).toHaveBeenCalled();
        expect(ruletaSys.ultimosNumeros).toHaveBeenCalledTimes(2);
    });

    test("la imagen del resultado pinta las tiradas anteriores y no el número que acaba de salir", async () => {
        const dibujar = jest.spyOn(ruletaImagen, "dibujarResultado").mockResolvedValue(null);
        const random = jest.spyOn(Math, "random").mockReturnValue((36 + 0.5) / 37); // sale el 36
        const u = jugador(1000);
        filaConDetalle("ruleta", JSON.stringify({ n: 4, tipo: "numero", valor: "4" }), u);
        const i = {
            user: { id: u, username: u, tag: `${u}#0` },
            guildId: "g-detalle",
            options: {
                getInteger: (nombre) => (nombre === "apuesta" ? 100 : nombre === "numero" ? 36 : null),
                getString: () => null,
            },
            reply: jest.fn(async () => {}),
            deferReply: jest.fn(async () => {}),
            editReply: jest.fn(async () => {}),
        };
        const partida = ruletaJuego.run(null, i);
        await jest.runAllTimersAsync();
        await partida;
        random.mockRestore();

        const vista = dibujar.mock.calls[0][0];
        dibujar.mockRestore();
        expect(vista.numero).toBe(36);
        expect(vista.ultimos).toContainEqual({ n: 4, color: ruletaSys.infoNum(4).colorNombre });
        expect(vista.ultimos.some((x) => x.n === 36)).toBe(false);
    });
});
