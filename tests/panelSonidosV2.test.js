// 🧩 Ayudantes de Components V2 para el panel nuevo de sonidos (#857).
const { ButtonStyle, ComponentType, MessageFlags, SeparatorSpacingSize, SectionBuilder } = require("discord.js");
const v2 = require("../src/panelSonidos/v2");

describe("ayudantes V2 (#857)", () => {
    test("el flag V2 y las menciones por defecto son los esperados", () => {
        expect(v2.FLAG_V2).toBe(MessageFlags.IsComponentsV2);
        expect(v2.SIN_MENCIONES).toEqual({ parse: [] });
    });

    test("contenedor pone el color de acento y añade los hijos en orden", () => {
        const seccion = new SectionBuilder().addTextDisplayComponents(v2.texto("sección")).setButtonAccessory(v2.boton("b", "Ir"));
        const payload = v2
            .contenedor(0x3498db, v2.texto("hola"), v2.separador(), v2.fila(v2.boton("a", "Pulsa", ButtonStyle.Primary)), seccion)
            .toJSON();
        expect(payload).toMatchObject({ type: ComponentType.Container, accent_color: 0x3498db });
        expect(payload.components.map((c) => c.type)).toEqual([
            ComponentType.TextDisplay,
            ComponentType.Separator,
            ComponentType.ActionRow,
            ComponentType.Section,
        ]);
        expect(payload.components[1]).toMatchObject({ divider: true, spacing: SeparatorSpacingSize.Small });
        expect(payload.components[2].components[0]).toMatchObject({
            custom_id: "a",
            label: "Pulsa",
            style: ButtonStyle.Primary,
        });
    });

    test("boton recorta la etiqueta a 80 caracteres con «…»", () => {
        const largo = "x".repeat(100);
        const boton = v2.boton("id", largo).toJSON();
        expect(boton.custom_id).toBe("id");
        expect(boton.label).toHaveLength(80);
        expect(boton.label.endsWith("…")).toBe(true);
        expect(boton.style).toBe(ButtonStyle.Secondary);
    });

    test("recortar respeta los textos que caben y añade «…» a los que no", () => {
        expect(v2.recortar("hola", 4)).toBe("hola");
        expect(v2.recortar("hola mundo", 6)).toBe("hola …");
        expect(v2.recortar("hola", 1)).toBe("…");
        expect(v2.recortar("hola", 0)).toBe("");
    });

    test("escapeMarkdown y quitarMenciones limpian los textos del usuario", () => {
        expect(v2.escapeMarkdown("*hola*")).toBe("\\*hola\\*");
        expect(v2.quitarMenciones("<@123> <@&456> <#789> @everyone @here hola")).toBe("     hola");
        expect(v2.quitarMenciones("correo@here.com")).toBe("correo@here.com");
    });

    test("contenedor rechaza componentes de tipo desconocido", () => {
        expect(() => v2.contenedor(1, { type: 999 })).toThrow(TypeError);
    });
});
