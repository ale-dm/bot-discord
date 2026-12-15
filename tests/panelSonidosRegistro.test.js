// 🗂️ Registro propio del panel nuevo de sonidos (#857), con BD en memoria.
const db = require("../src/core/db");
const registro = require("../src/panelSonidos/registro");

const G = "g-registro";
const OTRO = "g-registro-otro";

beforeEach(() => {
    db.prepare("DELETE FROM panel_sonidos").run();
    db.prepare("DELETE FROM sonido_paneles").run();
});

describe("registro del panel nuevo (#857)", () => {
    test("sustituir apunta el panel y devuelve el mensaje previo", () => {
        expect(registro.sustituir(G, "c1", "m1")).toBeUndefined();
        const fila = registro.delCanal("c1");
        expect(fila).toMatchObject({
            canalId: "c1",
            guildId: G,
            mensajeId: "m1",
            pagina: 0,
            categoria: "",
            orden: "nombre",
            modo: "normal",
            mi_consulta: "",
            mi_quien: "",
            vuelve_en: 0,
        });
        expect(registro.sustituir(G, "c1", "m2")).toBe("m1");
        expect(registro.porMensaje("m2").canalId).toBe("c1");
    });

    test("al sustituir el panel de un canal la vista y el modo vuelven a los de por defecto", () => {
        registro.sustituir(G, "c1", "m1");
        registro.guardarVista("c1", { pagina: 2, categoria: "memes", orden: "uso" });
        registro.guardarModo("c1", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: 12345 });
        expect(registro.sustituir(G, "c1", "m2")).toBe("m1");
        expect(registro.delCanal("c1")).toMatchObject({
            mensajeId: "m2",
            pagina: 0,
            categoria: "",
            orden: "nombre",
            modo: "normal",
            mi_consulta: "",
            mi_quien: "",
            vuelve_en: 0,
        });
    });

    test("guardar vista y modo conserva lo demás", () => {
        registro.sustituir(G, "c1", "m1");
        expect(registro.guardarVista("c1", { pagina: -3, categoria: "ambiente", orden: "fecha" })).toBe(true);
        expect(registro.guardarVista("c-no-existe", { pagina: 1 })).toBe(false);
        expect(registro.guardarModo("c1", { modo: "raro", consulta: "x", quien: "Bea", venceEn: 99 })).toBe(true);
        expect(registro.guardarModo("c-no-existe", { modo: "normal" })).toBe(false);
        expect(registro.delCanal("c1")).toMatchObject({
            pagina: 0,
            categoria: "ambiente",
            orden: "fecha",
            modo: "normal",
            mi_consulta: "x",
            mi_quien: "Bea",
            vuelve_en: 99,
        });
    });

    test("delCanal, porMensaje, delServidor, todos y olvidar", () => {
        registro.sustituir(G, "c1", "m1");
        registro.sustituir(G, "c2", "m2");
        registro.sustituir(OTRO, "c3", "m3");
        expect(registro.delCanal("c1").mensajeId).toBe("m1");
        expect(registro.delCanal("c-no-existe")).toBeNull();
        expect(registro.porMensaje("m2").canalId).toBe("c2");
        expect(registro.porMensaje("m-no-existe")).toBeNull();
        expect(
            registro
                .delServidor(G)
                .map((f) => f.canalId)
                .sort(),
        ).toEqual(["c1", "c2"]);
        expect(registro.todos()).toHaveLength(3);
        registro.olvidar("c2");
        expect(registro.delCanal("c2")).toBeNull();
        expect(registro.todos()).toHaveLength(2);
    });

    test("no toca sonido_paneles", () => {
        db.prepare("INSERT INTO sonido_paneles (canalId, guildId, mensajeId) VALUES ('c1', ?, 'clasico')").run(G);
        registro.sustituir(G, "c1", "nuevo");
        registro.guardarVista("c1", { pagina: 1, categoria: "x", orden: "uso" });
        registro.guardarModo("c1", { modo: "myinstants", consulta: "y", quien: "Ana", venceEn: 10 });
        registro.olvidar("c1");
        expect(db.prepare("SELECT * FROM sonido_paneles").all()).toEqual([{ canalId: "c1", guildId: G, mensajeId: "clasico" }]);
    });
});
