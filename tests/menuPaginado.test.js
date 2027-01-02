// #470: ningún menú de selección se corta a 25 en silencio. El helper de páginas, el panel de sonidos con 40 sonidos
// (el 40 se puede borrar, editar y probar) y una comprobación del código que falla si vuelve un `slice(0, 25)` suelto.
const fs = require("fs");
const path = require("path");
const db = require("../src/core/db");
const { paginaDeLista, paginaValida, filaPaginas, paginaDeId } = require("../src/paneles/menuPaginado");
const { handleSonidosButton } = require("../src/adminPanel/sonidos");

const G = "g-menu-paginado";

describe("paginaDeLista y filaPaginas", () => {
    const lista = Array.from({ length: 40 }, (_, i) => i + 1);

    test("reparte 40 en dos páginas de 25 y 15", () => {
        const p0 = paginaDeLista(lista, 0);
        const p1 = paginaDeLista(lista, 1);
        expect(p0.items).toHaveLength(25);
        expect(p1.items).toEqual(lista.slice(25));
        expect(p1).toMatchObject({ pagina: 1, paginas: 2, desde: 26, hasta: 40, total: 40 });
    });

    test("una página fuera de rango se ajusta a la última", () => {
        expect(paginaDeLista(lista, 9).pagina).toBe(1);
        expect(paginaDeLista(lista, -3).pagina).toBe(0);
    });

    test("sin fila de páginas si todo cabe; con contador si no", () => {
        expect(filaPaginas("x_", paginaDeLista(lista.slice(0, 25), 0))).toBeNull();
        const fila = filaPaginas("x_", paginaDeLista(lista, 0)).toJSON();
        expect(fila.components.map((b) => b.custom_id)).toEqual(["x_-1", "x_info", "x_1"]);
        expect(fila.components[1].label).toBe("Mostrando 1–25 de 40");
        expect(fila.components[0].disabled).toBe(true);
    });

    test("paginaDeId solo reconoce números de su prefijo", () => {
        expect(paginaDeId("x_", "x_3")).toBe(3);
        expect(paginaDeId("x_", "x_info")).toBeNull();
        expect(paginaDeId("x_", "y_3")).toBeNull();
    });

    test("admite otro tamaño de página y numeración desde 0 o desde 1", () => {
        const lista = [1, 2, 3, 4, 5, 6, 7];
        const p0 = paginaDeLista(lista, 1, { tamano: 3 });
        expect(p0).toMatchObject({ items: [4, 5, 6], pagina: 1, paginas: 3, total: 7 });
        const p1 = paginaDeLista(lista, 3, { tamano: 3, base: 1 });
        expect(p1).toMatchObject({ items: [7], pagina: 3, paginas: 3 });
        expect(paginaDeLista(lista, 0, { tamano: 3, base: 1 }).pagina).toBe(1);
        expect(paginaDeLista(lista, 99, { tamano: 3, base: 1 }).pagina).toBe(3);
    });

    test("lista vacía, un solo elemento y paginaValida en ambas bases", () => {
        expect(paginaDeLista([], 4, { tamano: 5 })).toMatchObject({ items: [], pagina: 0, paginas: 1 });
        expect(paginaDeLista([1], 2, { tamano: 5, base: 1 })).toMatchObject({ items: [1], pagina: 1, paginas: 1 });
        expect(paginaValida(-2, 3)).toBe(0);
        expect(paginaValida(9, 3)).toBe(2);
        expect(paginaValida(0, 3, 1)).toBe(1);
        expect(paginaValida(9, 3, 1)).toBe(3);
    });
});

describe("panel de sonidos con 40 sonidos", () => {
    const { texto, botones } = require("./helpers/v2");
    beforeAll(() => {
        db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
        for (let i = 1; i <= 40; i++)
            db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)").run(
                G,
                `S${i}`,
            );
    });
    afterAll(() => db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G));

    const pulsar = async (customId) => {
        let vista = null;
        const interaction = { customId, guildId: G, update: async (cta) => (vista = cta) };
        expect(await handleSonidosButton(interaction)).toBe(true);
        return vista;
    };

    test.each(["borrar", "probar", "editar"])("el sonido 40 se puede %s recorriendo las páginas por filas", async (modo) => {
        const primera = await pulsar(`paneladmin_sonidos_${modo}`);
        const filasPrimera = botones(primera).filter((b) => new RegExp(`^paneladmin_sonidos_${modo}_\\d+$`).test(b.custom_id));
        expect(filasPrimera.length).toBeLessThanOrEqual(6);
        expect(botones(primera).find((b) => b.custom_id === `paneladmin_sonidos_${modo}_p_1`)).toBeTruthy();

        const vistas = [texto(primera)];
        let siguiente = botones(primera).find((b) => b.label === "▶" && !b.disabled)?.custom_id;
        for (let p = 0; p < 20 && siguiente; p++) {
            const payload = await pulsar(siguiente);
            vistas.push(texto(payload));
            siguiente = botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;
        }
        expect(vistas.join("\n")).toContain("S40");
    });
});

describe("inicio de sonidos en /paneladmin con 200 sonidos (#658)", () => {
    const { texto, botones } = require("./helpers/v2");
    const { contarLimites } = require("./helpers/limitesV2");
    beforeAll(() => {
        db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
        for (let i = 1; i <= 200; i++)
            db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)").run(
                G,
                `Sonido con un nombre largo ${String(i).padStart(3, "0")}`,
            );
    });
    afterAll(() => db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G));

    test("la portada dice el total y los nombres salen por páginas sin pasar los límites", async () => {
        let vista = null;
        const home = { customId: "paneladmin_sonidos_home", guildId: G, update: async (v) => (vista = v) };
        expect(await handleSonidosButton(home)).toBe(true);
        expect(texto(vista)).toContain("**200**");
        expect(contarLimites(vista).componentes).toBeLessThanOrEqual(40);

        let p1 = null;
        await handleSonidosButton({ customId: "paneladmin_sonidos_editar_p_0", guildId: G, update: async (v) => (p1 = v) });
        expect(texto(p1)).toContain("nombre largo 001");
        let payload = p1;
        let siguiente = botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;
        for (let p = 0; p < 60 && siguiente; p++) {
            await handleSonidosButton({ customId: siguiente, guildId: G, update: async (v) => (payload = v) });
            siguiente = botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;
        }
        expect(texto(payload)).toContain("nombre largo 200");
        expect(contarLimites(payload).componentes).toBeLessThanOrEqual(40);
    });
});

describe("ningún menú nuevo se corta a 25 sin paginar", () => {
    const leer = (dir) =>
        fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
            const ruta = path.join(dir, e.name);
            if (e.isDirectory()) return leer(ruta);
            return e.name.endsWith(".js") ? [ruta] : [];
        });

    test("no hay `slice(0, 25)` en src/: se usa paneles/menuPaginado.js", () => {
        const culpables = leer(path.join(__dirname, "..", "src")).filter((f) => /\.slice\(0,\s*25\)/.test(fs.readFileSync(f, "utf8")));
        expect(culpables).toEqual([]);
    });
});

describe("cancelar apuestas en Mis jugadas con 30 apuestas", () => {
    const cancelar = require("../src/systems/apuestas/cancelar");
    const misJugadas = require("../src/paneles/misJugadas");
    const U = "u-paginas";
    const apuestas = Array.from({ length: 30 }, (_, i) => ({
        id: i + 1,
        home_team: `Local ${i + 1}`,
        away_team: "Visitante",
        cantidad: 10,
        devolucion: 9,
        cuota: 2,
        eleccion: "home",
        mercado: "h2h",
    }));
    afterEach(() => jest.restoreAllMocks());

    test("la apuesta 30 sale en la página 2, y la pantalla no pasa de 5 filas", async () => {
        const { filas, selects } = require("./helpers/v2");
        jest.spyOn(cancelar, "cancelables").mockReturnValue(apuestas);
        const primera = misJugadas.buildMisJugadas(U, "activas");
        expect(filas(primera).length).toBeLessThanOrEqual(5);
        const menu = selects(primera).find((c) => c.custom_id === `misapuestas_cancelarsel_${U}`);
        expect(menu.options).toHaveLength(25);

        let vista = null;
        await misJugadas.handleButton(null, {
            customId: `misapuestas_cancelpag_${U}_1`,
            user: { id: U },
            update: async (v) => (vista = v),
        });
        const opciones = selects(vista).find((c) => c.custom_id === `misapuestas_cancelarsel_${U}`).options;
        expect(opciones.map((o) => o.value)).toContain("30");
        expect(filas(vista).length).toBeLessThanOrEqual(5);
    });
});
