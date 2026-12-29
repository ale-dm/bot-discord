// Formato común de mensajes (src/core/formato.js): números con separador de miles, marcas de tiempo de Discord y recorte
// de textos con «…» cuando no caben.
const { fmtNumero, ts, recortar, parsearNumero } = require("../src/core/formato");

describe("ts: marcas de tiempo de Discord", () => {
    test("por defecto salen en relativo y aceptan otro estilo", () => {
        expect(ts(1_700_000_000_000)).toBe("<t:1700000000:R>");
        expect(ts(1_700_000_000_000, "f")).toBe("<t:1700000000:f>");
    });

    test("redondea hacia abajo los milisegundos", () => {
        expect(ts(1999, "d")).toBe("<t:1:d>");
    });
});

describe("recortar: recorte con «…»", () => {
    test("un texto que cabe sale igual, con o sin el límite justo", () => {
        expect(recortar("hola", 10)).toBe("hola");
        expect(recortar("hola", 4)).toBe("hola");
    });

    test("lo que no cabe pierde el último hueco para el «…»", () => {
        expect(recortar("hola mundo", 6)).toBe("hola …");
        expect(recortar("x".repeat(101))).toHaveLength(100);
        expect(recortar("x".repeat(101)).endsWith("…")).toBe(true);
    });

    test("límites raros: máximo 1, máximo 0 o negativo y vacío o nulo", () => {
        expect(recortar("hola", 1)).toBe("…");
        expect(recortar("hola", 0)).toBe("");
        expect(recortar("hola", -5)).toBe("");
        expect(recortar(null, 10)).toBe("");
        expect(recortar(undefined, 10)).toBe("");
    });

    test("convierte números a texto y usa 100 por defecto", () => {
        expect(recortar(12345, 3)).toBe("12…");
        expect(recortar("a".repeat(150))).toHaveLength(100);
    });
});

test("fmtNumero sigue formateando en español", () => {
    expect(fmtNumero(12345)).toBe("12.345");
    expect(fmtNumero(null)).toBe("0");
});

describe("parsearNumero: números escritos a mano", () => {
    test("quita puntos y espacios de miles y acepta texto normal o nulo", () => {
        expect(parsearNumero("1.234")).toBe(1234);
        expect(parsearNumero(" 12 345 ")).toBe(12345);
        expect(parsearNumero("0")).toBe(0);
        expect(parsearNumero(null)).toBe(0);
        expect(parsearNumero(undefined)).toBe(0);
    });

    test("no admite coma decimal y deja NaN si no es un número", () => {
        expect(parsearNumero("12,5")).toBeNaN();
        expect(parsearNumero("hola")).toBeNaN();
    });
});
