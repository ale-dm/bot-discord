// 🧮 Contador de componentes y caracteres de Components V2 (#857).
const { SectionBuilder, StringSelectMenuBuilder } = require("discord.js");
const v2 = require("../src/panelSonidos/v2");
const { contarLimites } = require("./helpers/limitesV2");

function ejemplo() {
    const seccion = new SectionBuilder().addTextDisplayComponents(v2.texto("abc")).setButtonAccessory(v2.boton("acc", "Aceptar"));
    return {
        components: [
            v2.contenedor(
                0x3498db,
                v2.texto("hola"),
                v2.separador(),
                v2.fila(v2.boton("a", "Uno"), new StringSelectMenuBuilder().setCustomId("sel").addOptions({ label: "Opción", value: "1" })),
                seccion,
            ),
        ],
    };
}

describe("contador de límites V2 (#857)", () => {
    test("cuenta componentes, textos y etiquetas de un payload con builders", () => {
        expect(contarLimites(ejemplo())).toEqual({
            componentes: 9,
            caracteres: 7,
            caracteresEtiquetas: 16,
        });
    });

    test("da el mismo resultado con el JSON ya convertido", () => {
        const payload = ejemplo();
        const json = JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
        expect(contarLimites(json)).toEqual(contarLimites(payload));
    });

    test("recorre Section con sus hijos y su accesorio, y cualquier nodo con type numérico", () => {
        const payload = {
            type: 17,
            components: [
                {
                    type: 9,
                    components: [{ type: 10, content: "cuatro" }],
                    accessory: { type: 11, media: { url: "https://ejemplo/x.png" } },
                },
                { type: 13, components: [{ type: 12, media: { url: "https://ejemplo/y.png" } }] },
            ],
        };
        expect(contarLimites(payload)).toEqual({ componentes: 6, caracteres: 6, caracteresEtiquetas: 0 });
    });

    test("suma las opciones de todos los selects y las etiquetas de los botones por separado", () => {
        const payload = {
            components: [
                {
                    type: 1,
                    components: [
                        { type: 2, label: "Botón" },
                        { type: 3, options: [{ label: "A" }, { label: "BB" }] },
                    ],
                },
            ],
        };
        expect(contarLimites(payload)).toEqual({ componentes: 3, caracteres: 0, caracteresEtiquetas: 8 });
    });
});
