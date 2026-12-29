// Lectura de payloads V2: los ayudantes directos solo miran los hijos del contenedor y las filas de primer nivel.
const { children, textosDirectos, filas, controles, botonesDirectos, botones, selects, idsDirectos, ids, texto } = require("./helpers/v2");

const payload = {
    components: [
        {
            type: 17,
            components: [
                { type: 10, content: "Directo" },
                {
                    type: 9,
                    components: [{ type: 10, content: "Dentro de la sección" }],
                    accessory: { type: 2, custom_id: "accesorio", label: "Accesorio" },
                },
                {
                    type: 1,
                    components: [
                        { type: 2, custom_id: "boton_uno" },
                        { type: 3, custom_id: "selector_uno" },
                        { type: 2, custom_id: "boton_dos" },
                    ],
                },
            ],
        },
    ],
};

describe("ayudantes V2 directos", () => {
    test("children devuelve solo los hijos directos del contenedor", () => {
        expect(children(payload).map((c) => c.type)).toEqual([10, 9, 1]);
        expect(filas(payload)).toHaveLength(1);
    });

    test("textosDirectos no lee los textos anidados en una sección", () => {
        expect(textosDirectos(payload)).toEqual(["Directo"]);
        expect(texto(payload)).toContain("Dentro de la sección");
    });

    test("botonesDirectos y controles leen solo las filas de primer nivel", () => {
        expect(botonesDirectos(payload).map((b) => b.custom_id)).toEqual(["boton_uno", "boton_dos"]);
        expect(controles(payload).map((c) => c.custom_id)).toEqual(["boton_uno", "selector_uno", "boton_dos"]);
        expect(selects(payload).map((s) => s.custom_id)).toEqual(["selector_uno"]);
        expect(botones(payload).map((b) => b.custom_id)).toContain("accesorio");
    });

    test("idsDirectos ignora los botones anidados y de accesorio, e ids los incluye", () => {
        expect(idsDirectos(payload)).toEqual(["boton_uno", "selector_uno", "boton_dos"]);
        expect(ids(payload)).toContain("accesorio");
        expect(ids(payload)).not.toContain("Dentro de la sección");
    });
});
