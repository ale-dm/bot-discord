// Escapado CSV y protección de fórmulas compartidos por los CSV de movimientos y de apuestas.
const { protegerFormula, celdaCsv } = require("../src/core/csv");

test("la protección de fórmulas usa los prefijos comunes y permite la lista propia de cada CSV", () => {
    expect(protegerFormula("=SUMA(A1)")).toBe("'=SUMA(A1)");
    expect(protegerFormula("+1")).toBe("'+1");
    expect(protegerFormula("-1")).toBe("'-1");
    expect(protegerFormula("@x")).toBe("'@x");
    expect(protegerFormula("\t=1")).toBe("'\t=1");
    expect(protegerFormula("\r=1")).toBe("'\r=1");
    expect(protegerFormula("\r=1", /^[=+\-@\t]/)).toBe("\r=1");
    expect(protegerFormula("Real Madrid")).toBe("Real Madrid");
});

test("las celdas se entrecomillan solo si llevan el separador, comillas o saltos de línea", () => {
    expect(celdaCsv("simple")).toBe("simple");
    expect(celdaCsv('a,"b"')).toBe('"a,""b"""');
    expect(celdaCsv("a;b", ";")).toBe('"a;b"');
    expect(celdaCsv("a,b")).toBe('"a,b"');
    expect(celdaCsv("a\nb")).toBe('"a\nb"');
    expect(celdaCsv("a\rb")).toBe('"a\rb"');
    expect(celdaCsv("a\rb", ";", false)).toBe("a\rb");
});
