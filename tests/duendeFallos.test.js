// 🧙 Fallos del chat (#659, #660): callarse si nadie le hablaba y no gastar cupo.
const generar = require("../src/services/duende/chat/generar");
const cuotas = require("../src/systems/duende/cuotas");

test("un texto de fallo se reconoce y devolver el cupo lo deja como estaba", () => {
    expect(generar.esFallo("Ahora mismo no puedo responder. Inténtalo de nuevo en unos segundos.")).toBe(true);
    expect(generar.esFallo("No estoy disponible.")).toBe(true);
    expect(generar.esFallo("Hola, ¿qué tal?")).toBe(false);
    const antes = cuotas.usadas("chat:fallos");
    generar.checkAndIncrementDailyLimit("fallos", 5);
    expect(cuotas.usadas("chat:fallos")).toBe(antes + 1);
    generar.devolverCupo("fallos");
    expect(cuotas.usadas("chat:fallos")).toBe(antes);
});
