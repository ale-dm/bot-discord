// Ayudas V2 compartidas (#1213): flags, componentes en JSON y contadores de etiquetas y nodos.
const { ComponentType } = require("discord.js");
const { numeroFlags, tieneFlag, datoDe, contarEtiquetas, contarNodos } = require("../src/paneles/v2Comun");

describe("flags de Components V2", () => {
    test("numeroFlags acepta número, bigint y BitField con bitfield", () => {
        expect(numeroFlags(64)).toBe(64);
        expect(numeroFlags(64n)).toBe(64);
        expect(numeroFlags({ bitfield: 64 })).toBe(64);
        expect(numeroFlags(null)).toBe(0);
    });

    test("tieneFlag reconoce has, número y bitfield sin cambiar la semántica de efímero", () => {
        expect(tieneFlag({ has: (f) => f === 64 }, 64)).toBe(true);
        expect(tieneFlag({ has: () => false }, 64)).toBe(false);
        expect(tieneFlag(64, 64)).toBe(true);
        expect(tieneFlag(0, 64)).toBe(false);
        expect(tieneFlag({ bitfield: 64 }, 64)).toBe(true);
        expect(tieneFlag(undefined, 64)).toBe(false);
    });
});

describe("contadores de componentes", () => {
    const dato = { toJSON: () => ({ type: ComponentType.Button, label: "Hola" }) };

    test("datoDe convierte componentes con toJSON y deja los llanos tal cual", () => {
        expect(datoDe(dato)).toEqual({ type: ComponentType.Button, label: "Hola" });
        expect(datoDe({ type: ComponentType.Button })).toEqual({ type: ComponentType.Button });
        expect(datoDe(null)).toBeNull();
    });

    test("contarEtiquetas suma botones, opciones y accesorios anidados", () => {
        const filas = [
            {
                type: ComponentType.ActionRow,
                components: [{ type: ComponentType.Button, label: "abc" }],
            },
            {
                type: ComponentType.Section,
                components: [{ type: ComponentType.TextDisplay, content: "no cuenta" }],
                accessory: {
                    type: ComponentType.Button,
                    label: "de",
                },
            },
            {
                type: ComponentType.ActionRow,
                components: [
                    {
                        type: ComponentType.StringSelect,
                        options: [{ label: "uno" }, { label: "dos" }],
                    },
                ],
            },
        ];
        expect(contarEtiquetas(filas)).toBe(3 + 2 + 3 + 3);
    });

    test("contarNodos cuenta nodos anidados y accesorios, venga uno o una lista", () => {
        const caja = {
            type: ComponentType.Container,
            components: [
                { type: ComponentType.TextDisplay },
                { type: ComponentType.ActionRow, components: [{ type: ComponentType.Button }] },
            ],
            accessory: { type: ComponentType.Thumbnail },
        };
        expect(contarNodos([caja])).toBe(5);
        expect(contarNodos(caja)).toBe(5);
    });
});
