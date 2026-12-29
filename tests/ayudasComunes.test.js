// Ayudas comunes de texto, fechas de Madrid, enteros en rango y barajado (#1270): casos límite y mismos resultados
// que antes del refactor.
const { normalizarTexto, limpiarTexto, limpiarParrafos, validarTexto } = require("../src/core/texto");
const { MESES, fechaCorta, rangoSemana, fechaConAnio, diaValido, mesAnterior } = require("../src/core/fechas");
const { momentoMadrid, inicioDiaMadrid } = require("../src/core/zonaMadrid");
const { enteroEnRango, enteroEnRangoODefecto } = require("../src/core/numeros");
const { barajar } = require("../src/core/azar");
const carreras = require("../src/systems/carreras");
const bingo = require("../src/systems/bingo");
const rasca = require("../src/systems/casino/rasca");
const sorteos = require("../src/systems/sorteos");
const adivinar = require("../src/systems/casino/adivinar");

function rngFijo(semilla = 12345) {
    let s = semilla;
    return () => {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

describe("texto: normalizar, limpiar y validar", () => {
    test("normalizar deja minúsculas y sin tildes, conservando espacios si no se pide otra cosa", () => {
        expect(normalizarTexto("  Raúl  Pérez-Sánchez  ")).toBe("  raul  perez-sanchez  ");
        expect(normalizarTexto("ESCÁYOLA")).toBe("escayola");
    });

    test("con signos deja solo letras, números y espacios simples", () => {
        expect(normalizarTexto("  Real  Madrid — C.F.!! ", { signos: true })).toBe("real madrid c f");
        expect(normalizarTexto("Alavés/Sevilla", { signos: true })).toBe("alaves sevilla");
    });

    test("con espacios junta los repetidos y con locale usa las minúsculas en español", () => {
        expect(normalizarTexto("  Raúl   Pérez  ", { espacios: true })).toBe("raul perez");
        expect(normalizarTexto("ESCÁYOLA  ", { espacios: true, locale: true })).toBe("escayola");
    });

    test("vacío, nulo o indefinido quedan en cadena vacía", () => {
        expect(normalizarTexto(null)).toBe("");
        expect(normalizarTexto(undefined)).toBe("");
        expect(normalizarTexto("")).toBe("");
    });

    test("limpiarTexto y limpiarParrafos: vacíos y espacios repetidos", () => {
        expect(limpiarTexto(null)).toBe("");
        expect(limpiarTexto(undefined)).toBe("");
        expect(limpiarTexto("  a\t\tb\n\nc  ")).toBe("a b c");
        expect(limpiarParrafos("  Más   sonidos\n\n\n\nde Plex  ")).toBe("Más sonidos\n\nde Plex");
        expect(limpiarParrafos(null)).toBe("");
    });

    test("validarTexto respeta los bordes de min y max, y limpia antes de medir", () => {
        expect(validarTexto("  hola  ", { min: 4, max: 4 })).toEqual({ ok: true, texto: "hola" });
        expect(validarTexto("hola", { min: 5 }).ok).toBe(false);
        expect(validarTexto("hola!", { max: 4 }).ok).toBe(false);
        expect(validarTexto("  a\n\n\n\nb  ", { min: 4, max: 4, parrafos: true })).toEqual({ ok: true, texto: "a\n\nb" });
        expect(validarTexto(null, { min: 1 }).ok).toBe(false);
        expect(validarTexto(null)).toEqual({ ok: true, texto: "" });
    });
});

describe("fechas y horas de Madrid", () => {
    test("los meses y las fechas cortas, incluidas enero y los bisiestos", () => {
        expect(MESES).toHaveLength(12);
        expect(MESES[0]).toBe("enero");
        expect(MESES[11]).toBe("diciembre");
        expect(fechaCorta("2026-10-01")).toBe("1 de octubre");
        expect(fechaCorta("2027-01-03")).toBe("3 de enero");
        expect(fechaCorta("2024-02-29")).toBe("29 de febrero");
        expect(fechaConAnio("2026-12-31")).toBe("31 de diciembre de 2026");
        expect(fechaConAnio("2024-02-29")).toBe("29 de febrero de 2024");
        expect(rangoSemana({ lunes: "2026-12-28", domingo: "2027-01-03" })).toBe("del 28 de diciembre al 3 de enero");
    });

    test("día válido: acepta el 29 de febrero bisiesto y rechaza fechas que no existen", () => {
        expect(diaValido("2024-02-29")).toBe(true);
        expect(diaValido("2025-02-29")).toBe(false);
        expect(diaValido("2026-02-30")).toBe(false);
        expect(diaValido("2026-13-01")).toBe(false);
        expect(diaValido("2026-10-1")).toBe(false);
        expect(diaValido("mañana")).toBe(false);
    });

    test("inicioDiaMadrid: medianoche de Madrid con cambio de hora, enero y bisiesto", () => {
        // 29 de marzo de 2026: a las 2 pasan a ser las 3 (UTC+1 → UTC+2). 25 de octubre: al revés.
        expect(inicioDiaMadrid("2026-03-29")).toBe(Date.UTC(2026, 2, 28, 23));
        expect(inicioDiaMadrid("2026-10-25")).toBe(Date.UTC(2026, 9, 24, 22));
        expect(inicioDiaMadrid("2027-01-01")).toBe(Date.UTC(2026, 11, 31, 23));
        expect(inicioDiaMadrid("2024-02-29")).toBe(Date.UTC(2024, 1, 28, 23));
        expect(inicioDiaMadrid("2026-02-30")).toBeNull();
        expect(inicioDiaMadrid("no es una fecha")).toBeNull();
    });

    test("momentoMadrid en los cambios de hora", () => {
        expect(momentoMadrid(Date.UTC(2026, 2, 29, 0, 59))).toMatchObject({ dia: "2026-03-29", hora: 1, minuto: 59 });
        expect(momentoMadrid(Date.UTC(2026, 2, 29, 1, 0))).toMatchObject({ dia: "2026-03-29", hora: 3, minuto: 0 });
        expect(momentoMadrid(Date.UTC(2026, 9, 25, 0, 59))).toMatchObject({ dia: "2026-10-25", hora: 2, minuto: 59 });
        expect(momentoMadrid(Date.UTC(2026, 9, 25, 1, 0))).toMatchObject({ dia: "2026-10-25", hora: 2, minuto: 0 });
    });

    test("mesAnterior: diciembre/enero, fin de mes y febrero bisiesto, en hora de Madrid", () => {
        expect(mesAnterior(Date.parse("2026-12-15T12:00:00Z"))).toEqual({
            mes: "2026-11",
            inicio: "2026-11-01",
            fin: "2026-11-30",
            etiqueta: "noviembre de 2026",
        });
        expect(mesAnterior(Date.parse("2027-01-01T09:00:00Z"))).toEqual({
            mes: "2026-12",
            inicio: "2026-12-01",
            fin: "2026-12-31",
            etiqueta: "diciembre de 2026",
        });
        // 31/12/2026 a las 23:30 UTC ya es 1 de enero de 2027 en Madrid.
        expect(mesAnterior(Date.UTC(2026, 11, 31, 23, 30)).mes).toBe("2026-12");
        expect(mesAnterior(Date.parse("2024-03-01T09:00:00Z")).fin).toBe("2024-02-29");
        expect(mesAnterior(Date.parse("2025-03-01T09:00:00Z")).fin).toBe("2025-02-28");
    });
});

describe("enteros en rango", () => {
    test("el predicado incluye los extremos y exige un número entero", () => {
        expect(enteroEnRango(1, 1, 10)).toBe(true);
        expect(enteroEnRango(10, 1, 10)).toBe(true);
        expect(enteroEnRango(0, 1, 10)).toBe(false);
        expect(enteroEnRango(11, 1, 10)).toBe(false);
        expect(enteroEnRango(1.5, 1, 10)).toBe(false);
        expect(enteroEnRango("5", 1, 10)).toBe(false);
        expect(enteroEnRango(NaN, 1, 10)).toBe(false);
    });

    test("con valor por defecto convierte a número y conserva la semántica de siempre", () => {
        expect(enteroEnRangoODefecto("10", 7, 1, 100)).toBe(10);
        expect(enteroEnRangoODefecto("abc", 7, 1, 100)).toBe(7);
        expect(enteroEnRangoODefecto(1.5, 7, 1, 100)).toBe(7);
        expect(enteroEnRangoODefecto(101, 7, 1, 100)).toBe(7);
        expect(enteroEnRangoODefecto(undefined, 7, 1, 100)).toBe(7);
        expect(enteroEnRangoODefecto(null, 7, 1, 100)).toBe(7);
        // Number(null) es 0: dentro del rango vale 0, como hacían depósitos y seguro.
        expect(enteroEnRangoODefecto(null, 7, 0, 100)).toBe(0);
    });
});

describe("barajar: Fisher-Yates con rng inyectable", () => {
    /** El algoritmo que había copiado en los módulos antes del refactor. */
    function antes(lista, rng) {
        const x = [...lista];
        for (let i = x.length - 1; i > 0; i--) {
            const j = Math.floor(rng() * (i + 1));
            [x[i], x[j]] = [x[j], x[i]];
        }
        return x;
    }

    test("mismo resultado que el algoritmo de antes con la misma secuencia, sin tocar la lista", () => {
        const lista = ["a", "b", "c", "d", "e", "f"];
        const copia = [...lista];
        const resultado = barajar(lista, rngFijo());
        expect(resultado).toEqual(antes(lista, rngFijo()));
        expect(lista).toEqual(copia);
        expect(barajar([], rngFijo())).toEqual([]);
        expect(barajar(["solo"], rngFijo())).toEqual(["solo"]);
    });

    test("carreras, bingo, rasca, sorteos y adivinar conservan su secuencia fija", () => {
        expect(carreras.corredores(rngFijo()).map((c) => c.peso)).toEqual([30, 14, 16, 10, 22, 8]);
        expect(bingo.carton(rngFijo())).toEqual([
            [9, 2, 11, 12, 3],
            [17, 20, 23, 16, 18],
            [39, 33, 0, 41, 36],
            [58, 55, 59, 57, 51],
            [70, 65, 71, 75, 74],
        ]);
        expect(rasca.generarCarton(rasca.PREMIOS[0], rngFijo())).toEqual(["🍒", "🍋", "🔔", "🔔", "🍋", "🍒", "🍒", "🍇", "🍇"]);
        expect(rasca.generarCarton(null, rngFijo())).toEqual(["🍋", "💎", "🍋", "🍒", "🍊", "🍒", "🍇", "🍇", "💎"]);
        expect(sorteos.elegirGanadores(["a", "b", "c", "d", "e"], 3, rngFijo())).toEqual(["a", "c", "d"]);
        expect(sorteos.elegirGanadores(["a", "b", "c", "d", "e"], 3, rngFijo(), (id) => ({ a: 5, b: 2, c: 3, d: 1, e: 4 })[id])).toEqual([
            "e",
            "a",
            "c",
        ]);

        const palos = ["♠", "♣", "♥", "♦"];
        const valores = [2, 3, 4, 5, 6, 7, 8, 9, 10, "J", "Q", "K", "A"];
        const baraja = palos.flatMap((palo) => valores.map((valor) => ({ palo, valor })));
        expect(adivinar.crearBaraja(rngFijo())).toEqual(antes(baraja, rngFijo()));
    });
});
