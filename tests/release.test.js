// 🏷️ Versiones y releases (#835): la versión que toca según los commits, las notas y lo que se le exige a un PR a main.
const {
    migracionDestructiva,
    leerVersion,
    comparar,
    ultimoTag,
    tipoDe,
    nivelDe,
    subir,
    siguienteVersion,
    notas,
    tituloDeMerge,
    verificarVersion,
} = require("../scripts/release");

describe("versiones", () => {
    test("lee con o sin v y rechaza lo que no es MAJOR.MINOR.PATCH", () => {
        expect(leerVersion("v1.10.2")).toEqual([1, 10, 2]);
        expect(leerVersion("1.0.0")).toEqual([1, 0, 0]);
        expect(leerVersion("1.0")).toBeNull();
        expect(leerVersion("v1.0.0-beta")).toBeNull();
    });

    test("compara por número y no por texto: 1.10.0 va después de 1.9.0", () => {
        expect(comparar("v1.10.0", "v1.9.0")).toBeGreaterThan(0);
        expect(comparar("1.0.1", "1.0.0")).toBeGreaterThan(0);
        expect(comparar("2.0.0", "1.99.99")).toBeGreaterThan(0);
        expect(comparar("1.2.3", "v1.2.3")).toBe(0);
    });

    test("el último tag es el mayor, ignorando lo que no es versión", () => {
        expect(ultimoTag(["v1.9.0", "v1.10.0", "v1.2.0", "nada", "v2"])).toBe("v1.10.0");
        expect(ultimoTag([])).toBeNull();
    });
});

describe("qué versión toca", () => {
    test("reconoce el tipo y los cambios que rompen cosas", () => {
        expect(tipoDe("feat(sonidos): panel de 4 filas (#828)")).toEqual({ tipo: "feat", rompe: false });
        expect(tipoDe("fix: arregla el aviso")).toEqual({ tipo: "fix", rompe: false });
        expect(tipoDe("feat(db)!: borra la tabla vieja").rompe).toBe(true);
        expect(tipoDe("refactor: x\n\nBREAKING CHANGE: variable nueva").rompe).toBe(true);
        expect(tipoDe("Pasa a main: cosas")).toEqual({ tipo: "otro", rompe: false });
    });

    test("MAJOR si algo rompe, MINOR si hay feat, PATCH si no, y nada sin commits", () => {
        expect(nivelDe(["fix: a", "feat!: b", "feat: c"])).toBe("major");
        expect(nivelDe(["fix: a", "feat: b", "docs: c"])).toBe("minor");
        expect(nivelDe(["fix: a", "docs: b", "chore: c", "test: d", "Pasa a main"])).toBe("patch");
        expect(nivelDe([])).toBeNull();
    });

    test("una migración destructiva sube MAJOR aunque los commits sean un fix, y sin commits tampoco se queda en nada", () => {
        expect(nivelDe(["fix: a"], [{ archivo: "070_x.js", motivo: "RENAME" }])).toBe("major");
        expect(nivelDe([], [{ archivo: "070_x.js", motivo: "RENAME" }])).toBe("major");
        expect(nivelDe(["feat: x"], [])).toBe("minor");
        expect(siguienteVersion("v1.10.0", ["fix: a"], [{ archivo: "070_x.js", motivo: "RENAME" }])).toEqual({
            nivel: "major",
            version: "2.0.0",
        });
    });

    test("sube desde el último tag y reinicia lo de la derecha", () => {
        expect(subir("1.10.3", "major")).toBe("2.0.0");
        expect(subir("1.10.3", "minor")).toBe("1.11.0");
        expect(subir("1.10.3", "patch")).toBe("1.10.4");
        expect(siguienteVersion("v1.10.0", ["feat: x"])).toEqual({ nivel: "minor", version: "1.11.0" });
        expect(siguienteVersion(null, ["fix: x"])).toEqual({ nivel: "patch", version: "0.0.1" });
        expect(siguienteVersion("v1.0.0", [])).toBeNull();
    });
});

describe("migraciones destructivas", () => {
    test("detecta borrar tablas o columnas, renombrar y vaciar una tabla", () => {
        expect(migracionDestructiva("DROP TABLE viejo;")).toMatch(/DROP/);
        expect(migracionDestructiva("ALTER TABLE a DROP COLUMN b")).toMatch(/DROP/);
        expect(migracionDestructiva("ALTER TABLE a RENAME TO b")).toBe("RENAME");
        expect(migracionDestructiva("db.exec(`DELETE FROM logros`)")).toMatch(/DELETE/);
        expect(migracionDestructiva("DELETE FROM logros;")).toMatch(/DELETE/);
    });

    test("no cuenta lo que añade o limpia con WHERE, ni lo marcado como compatible", () => {
        expect(migracionDestructiva("CREATE TABLE a (id INTEGER)")).toBeNull();
        expect(migracionDestructiva("ALTER TABLE a ADD COLUMN b TEXT")).toBeNull();
        expect(migracionDestructiva("DELETE FROM logros WHERE dia < 1")).toBeNull();
        expect(migracionDestructiva("// release: compatible\nDROP TABLE tmp; ALTER TABLE n RENAME TO a;")).toBeNull();
    });
});

describe("notas y título", () => {
    test("agrupa por tipo, deja fuera los grupos vacíos y enlaza la comparación", () => {
        const texto = notas({
            titulos: ["feat(sonidos): panel (#828)", "fix(voz): corta el eco (#830)", "docs: guía", "Pasa a main: algo"],
            version: "1.11.0",
            anterior: "v1.10.0",
        });
        expect(texto).toContain("## ✨ Novedades\n- feat(sonidos): panel (#828)");
        expect(texto).toContain("## 🐛 Arreglos\n- fix(voz): corta el eco (#830)");
        expect(texto).toContain("## 🧹 Mantenimiento\n- docs: guía\n- Pasa a main: algo");
        expect(texto).toContain("compare/v1.10.0...v1.11.0");
        expect(notas({ titulos: ["fix: a"], version: "1.0.1", anterior: null })).not.toContain("Novedades");
        expect(notas({ titulos: ["fix: a"], version: "1.0.1", anterior: null })).not.toContain("compare");
    });

    test("el título sale del PR que se mergea, no de «Merge pull request»", () => {
        expect(tituloDeMerge("Merge pull request #826 from ale-dm/developer\n\nrelease: conectar y ventajas (#825)")).toBe(
            "release: conectar y ventajas (#825)",
        );
        expect(tituloDeMerge("feat(x): algo (#1)")).toBe("feat(x): algo (#1)");
        expect(tituloDeMerge("")).toBe("");
        expect(tituloDeMerge(undefined)).toBe("");
    });
});

describe("lo que se le exige a un PR a main", () => {
    test("pasa si la versión supera al último tag", () => {
        expect(verificarVersion("1.11.0", ["v1.10.0", "v1.9.0"])).toEqual({ ok: true, ultimo: "v1.10.0" });
        expect(verificarVersion("1.0.1", [])).toEqual({ ok: true, ultimo: null });
    });

    test("falla si es igual, menor o no es una versión, y dice cómo arreglarlo", () => {
        const igual = verificarVersion("1.10.0", ["v1.10.0"]);
        expect(igual.ok).toBe(false);
        expect(igual.motivo).toMatch(/release:aplicar/);
        expect(verificarVersion("1.9.0", ["v1.10.0"]).ok).toBe(false);
        expect(verificarVersion("uno", ["v1.0.0"]).ok).toBe(false);
    });
});
