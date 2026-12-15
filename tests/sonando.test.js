// 🕘 Datos de lo que suena y lo último que sonó (#857), independientes de los paneles.
const sonando = require("../src/systems/sonidos/sonando");

const G = "g-sonando";
const OTRO = "g-sonando-otro";

beforeEach(() => {
    sonando._reiniciar();
    sonando.cambios.removeAllListeners("cambio");
});

describe("sonando (#857)", () => {
    test("anunciar devuelve el fin y emite cambio al empezar y al acabar", () => {
        const eventos = [];
        sonando.cambios.on("cambio", (guildId) => eventos.push(guildId));
        expect(sonando.ultimo(G)).toBeNull();
        expect(sonando.ahora(G)).toEqual([]);

        const fin = sonando.anunciar({ guildId: G, sonidoId: 1, nombre: "**Gong**", quien: "@Ana" });
        expect(eventos).toEqual([G]);
        expect(sonando.ahora(G)).toEqual([{ sonidoId: 1, nombre: "**Gong**", quien: "@Ana" }]);
        expect(sonando.ultimo(G)).toEqual({ sonidoId: 1, nombre: "**Gong**", quien: "@Ana" });
        expect([...sonando.marcados(G)]).toEqual([1]);

        fin();
        expect(eventos).toEqual([G, G]);
        expect(sonando.ahora(G)).toEqual([]);
        expect(sonando.ultimo(G)).toEqual({ sonidoId: 1, nombre: "**Gong**", quien: "@Ana" });
        expect([...sonando.marcados(G)]).toEqual([]);

        fin();
        expect(eventos).toEqual([G, G]);
    });

    test("varios a la vez se marcan todos y acabar uno no desmarca los demás", () => {
        const finUno = sonando.anunciar({ guildId: G, sonidoId: 1, nombre: "Uno", quien: "Ana" });
        sonando.anunciar({ guildId: G, sonidoId: 2, nombre: "Dos", quien: "Bea" });
        expect([...sonando.marcados(G)]).toEqual([1, 2]);
        expect(sonando.ahora(G).map((s) => s.nombre)).toEqual(["Uno", "Dos"]);
        expect(sonando.ultimo(G).nombre).toBe("Dos");

        finUno();
        expect([...sonando.marcados(G)]).toEqual([2]);
        expect(sonando.ahora(G).map((s) => s.nombre)).toEqual(["Dos"]);
        expect(sonando.ultimo(G).nombre).toBe("Dos");
    });

    test("reiniciar un sonido no lo desmarca cuando acaba la copia anterior", () => {
        const primero = sonando.anunciar({ guildId: G, sonidoId: 1, nombre: "Gong", quien: "Ana" });
        const segundo = sonando.anunciar({ guildId: G, sonidoId: 1, nombre: "Gong", quien: "Ana" });
        primero();
        expect([...sonando.marcados(G)]).toEqual([1]);
        expect(sonando.ahora(G)).toHaveLength(1);
        segundo();
        expect(sonando.ahora(G)).toEqual([]);
    });

    test("los ids de MyInstants también cuentan como marcados", () => {
        sonando.anunciar({ guildId: G, sonidoId: "mi:risa.mp3", nombre: "Risa", quien: "Ana" });
        expect(sonando.marcados(G).has("mi:risa.mp3")).toBe(true);
    });

    test("cada servidor tiene su propio estado", () => {
        sonando.anunciar({ guildId: G, sonidoId: 1, nombre: "Uno", quien: "Ana" });
        sonando.anunciar({ guildId: OTRO, sonidoId: 2, nombre: "Dos", quien: "Bea" });
        expect(sonando.ultimo(G).nombre).toBe("Uno");
        expect(sonando.ultimo(OTRO).nombre).toBe("Dos");
        expect([...sonando.marcados(G)]).toEqual([1]);
        expect([...sonando.marcados(OTRO)]).toEqual([2]);
    });

    test("un listener que lanza no rompe el anuncio ni el fin", () => {
        let avisos = 0;
        const bueno = () => avisos++;
        const malo = () => {
            throw new Error("listener roto");
        };
        sonando.cambios.on("cambio", bueno);
        sonando.cambios.on("cambio", malo);
        try {
            const fin = sonando.anunciar({ guildId: G, sonidoId: 7, nombre: "Gong", quien: "Ana" });
            expect(avisos).toBe(1);
            expect(sonando.ahora(G)).toHaveLength(1);
            expect(() => fin()).not.toThrow();
            expect(avisos).toBe(2);
            expect(sonando.ahora(G)).toEqual([]);
        } finally {
            sonando.cambios.off("cambio", bueno);
            sonando.cambios.off("cambio", malo);
        }
    });

    test("_reiniciar limpia el estado de todos los servidores", () => {
        sonando.anunciar({ guildId: G, sonidoId: 1, nombre: "Uno", quien: "Ana" });
        sonando._reiniciar();
        expect(sonando.ahora(G)).toEqual([]);
        expect(sonando.ultimo(G)).toBeNull();
        expect([...sonando.marcados(G)]).toEqual([]);
    });
});
