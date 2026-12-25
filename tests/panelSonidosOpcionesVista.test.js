// ⚙️ Vista de Opciones en V2 (#860): menú, separadores, estado, orden/categoría, volumen y ranking.
const { ButtonStyle, ComponentType, MessageFlags } = require("discord.js");
const { COLOR_AZUL, ORDENES, TODAS } = require("../src/panelSonidos/constantes");
const { SIN_MENCIONES, FLAG_V2 } = require("../src/panelSonidos/v2");
const { barraVolumen, pantallaMenu } = require("../src/panelSonidos/opciones/menu");
const { pantallaRanking, MAX_RANKING } = require("../src/panelSonidos/opciones/ranking");
const { contarLimites } = require("./helpers/limitesV2");

const G = "g-opciones-vista";
const PRIVADO = FLAG_V2 | MessageFlags.Ephemeral;
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const hijos = (payload) => json(payload).components[0].components;
const textos = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 10)
        .map((c) => c.content);
const filas = (payload) => hijos(payload).filter((c) => c.type === 1);
const controles = (payload) => filas(payload).flatMap((f) => f.components.filter((c) => c.type === 2 || c.type === 3));
const botones = (payload) => controles(payload).filter((c) => c.type === 2);
const selects = (payload) => controles(payload).filter((c) => c.type === 3);
const ids = (payload) => controles(payload).map((c) => c.custom_id);

const base = (extra = {}) => ({
    presencia: { actual: () => ({ canalNombre: "Voz general" }) },
    sonidos: { volumenGeneral: () => 1 },
    ...extra,
});

describe("vista de ⚙️ Opciones en V2 (#860)", () => {
    test("el menú con categorías es V2 privado, azul, con 5 textos, 4 separadores y 33 componentes", () => {
        const cats = Array.from({ length: 5 }, (_, i) => `Cat ${i}`);
        const p = pantallaMenu(
            G,
            { vista: { pagina: 0, categoria: "Cat 1", orden: "nombre" } },
            base({ ajustes: { categorias: () => cats }, lista: { normalizarVista: (g, v) => v } }),
        );
        expect(p.flags).toBe(PRIVADO);
        expect(p.flags).toBe(32832);
        expect(p.allowedMentions).toEqual(SIN_MENCIONES);
        expect(p).not.toHaveProperty("content");
        expect(p).not.toHaveProperty("embeds");
        expect(json(p).components[0]).toMatchObject({ type: ComponentType.Container, accent_color: COLOR_AZUL });
        expect(hijos(p).filter((c) => c.type === 14)).toHaveLength(4);
        expect(textos(p)).toHaveLength(5);
        expect(textos(p)[0]).toContain("📊 **Estado**");
        expect(textos(p)[0]).toContain("Canal: **Voz general**");
        expect(textos(p)[0]).toContain("Volumen: 🔊 ▓▓▓▓▓░░░░░ 100 %");
        expect(textos(p)[0]).toContain("Orden: **por nombre** · Categoría: **Cat 1**");
        expect(textos(p)[0]).toContain("El volumen lo oye todo el servidor.");
        expect(textos(p)[1]).toBe("🔊 **Sonido**");
        expect(textos(p)[2]).toContain("📋 **Panel** (lo ven todos)");
        expect(textos(p)[3]).toBe("👤 **Tuyo**");
        expect(textos(p)[4]).toBe("➕ **Añadir**");
        expect(ids(p)).toEqual([
            "snd_op_vol_bajar",
            "snd_op_vol_subir",
            "snd_op_efecto",
            "snd_op_vol_sel",
            "snd_op_orden",
            "snd_op_cat",
            "snd_op_entrada",
            "snd_op_salida",
            "snd_op_fav",
            "snd_op_buscar",
            "snd_op_hist",
            "snd_op_oir",
            "snd_op_top",
            "snd_op_decir",
            "snd_op_youtube",
            "snd_op_proponer",
        ]);
        expect(new Set(ids(p)).size).toBe(ids(p).length);
        expect(ids(p).every((id) => id.length <= 100)).toBe(true);
        expect(contarLimites(p).componentes).toBe(33);
        const selector = selects(p).find((s) => s.custom_id === "snd_op_cat");
        expect(selector.options.map((o) => o.label)).toEqual(["Todas", "Cat 0", "Cat 1", "Cat 2", "Cat 3", "Cat 4", "Sin categoría"]);
        expect(selector.options.find((o) => o.value === "Cat 1").default).toBe(true);
    });

    test("sin categorías no hay selector de categoría y el menú baja a 31 componentes", () => {
        const p = pantallaMenu(G, { vista: { orden: "usados" } }, base({ ajustes: { categorias: () => [] } }));
        expect(ids(p)).not.toContain("snd_op_cat");
        expect(selects(p).map((s) => s.custom_id)).toEqual(["snd_op_vol_sel"]);
        expect(contarLimites(p).componentes).toBe(31);
        expect(textos(p)[0]).toContain("Categoría: **Todas**");
    });

    test("Tuyo ocupa dos filas con etiquetas cortas y los siete botones en orden", () => {
        const p = pantallaMenu(G, { vista: {} }, base({ ajustes: { categorias: () => [] } }));
        const losSiete = [
            "🚪 Mi entrada",
            "🚪 Mi salida",
            "⭐ Favoritos",
            "🔍 Buscar sonido",
            "🕘 Historial",
            "👂 Escuchar",
            "🏆 Más usados",
        ];
        const filasTuyo = filas(p)
            .map((f) => f.components.filter((c) => c.type === 2).map((c) => c.label))
            .filter((etiquetas) => etiquetas.some((e) => losSiete.includes(e)));
        expect(filasTuyo).toHaveLength(2);
        expect(filasTuyo.flat()).toEqual(losSiete);
        const etiquetas = botones(p).map((b) => b.label);
        expect(etiquetas.every((e) => [...e].length <= 20)).toBe(true);
    });

    test("el texto del orden y el botón no se contradicen en todo el ciclo", () => {
        for (const orden of ["nombre", "usados", "fecha"]) {
            const p = pantallaMenu(G, { vista: { orden } }, base({ ajustes: { categorias: () => [] } }));
            expect(textos(p)[0]).toContain(`Orden: **${ORDENES[orden].texto}**`);
            const boton = botones(p).find((b) => b.custom_id === "snd_op_orden");
            expect(boton.label).toBe(ORDENES[orden].boton);
        }
        expect(ORDENES.nombre.boton).toBe("Pasar a por uso");
        expect(ORDENES.usados.boton).toBe("Pasar a por fecha");
        expect(ORDENES.fecha.boton).toBe("Pasar a por nombre");
    });

    test("la barra de volumen sigue la escala 0-200 % en 10 bloques", () => {
        expect(barraVolumen(25)).toBe("▓░░░░░░░░░");
        expect(barraVolumen(100)).toBe("▓▓▓▓▓░░░░░");
        expect(barraVolumen(200)).toBe("▓▓▓▓▓▓▓▓▓▓");
        const p = pantallaMenu(G, { vista: {} }, base({ sonidos: { volumenGeneral: () => 2 }, ajustes: { categorias: () => [] } }));
        expect(textos(p)[0]).toContain("Volumen: 🔊 ▓▓▓▓▓▓▓▓▓▓ 200 %");
    });

    test("el menú dice si el bot no está conectado y muestra el aviso recibido", () => {
        const p = pantallaMenu(
            G,
            { vista: {}, aviso: "Alguien está buscando en MyInstants; prueba en un momento." },
            base({ presencia: { actual: () => null }, ajustes: { categorias: () => [] } }),
        );
        expect(textos(p)[0]).toContain("Canal: **no está conectado**");
        expect(textos(p)[0]).toContain("Alguien está buscando en MyInstants; prueba en un momento.");
    });

    test("con 25 categorías y textos largos cumple los límites de V2", () => {
        const cats = Array.from({ length: 25 }, (_, i) => `Categoría bastante larga ${String(i).padStart(2, "0")}`);
        const deps = base({
            ajustes: { categorias: () => cats },
            presencia: { actual: () => ({ canalNombre: `Canal ${"c".repeat(120)}` }) },
            sonidos: { volumenGeneral: () => 2 },
        });
        const p = pantallaMenu(
            "g".repeat(80),
            { vista: { pagina: 0, categoria: cats[0], orden: "fecha" }, aviso: `Aviso ${"a".repeat(200)}` },
            deps,
        );
        const selector = selects(p).find((s) => s.custom_id === "snd_op_cat");
        expect(selector.options).toHaveLength(25);
        expect(selector.options[0].value).toBe(TODAS);
        expect(selector.options[24].label).toBe("Sin categoría");
        const cuenta = contarLimites(p);
        expect(cuenta.componentes).toBe(33);
        expect(cuenta.componentes).toBeLessThanOrEqual(40);
        expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
        expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    });

    test("Más usados es un V2 privado de 5 componentes con el ranking recortado y volver", () => {
        const p = pantallaRanking(G, "u1", { ajustes: { textoRankingCompleto: () => "x".repeat(5000) } });
        expect(p.flags).toBe(PRIVADO);
        expect(p).not.toHaveProperty("content");
        expect(p).not.toHaveProperty("embeds");
        expect(json(p).components[0]).toMatchObject({ accent_color: COLOR_AZUL });
        expect(contarLimites(p).componentes).toBe(5);
        expect(textos(p)[0]).toBe("🏆 **Más usados**");
        expect(textos(p)[1]).toHaveLength(MAX_RANKING);
        expect(textos(p)[1].endsWith("…")).toBe(true);
        expect(botones(p)).toEqual([
            expect.objectContaining({ custom_id: "snd_op_volver", label: "↩️ Volver", style: ButtonStyle.Primary }),
        ]);
        expect(contarLimites(p).caracteres).toBeLessThanOrEqual(4000);
    });

    test("los botones y el selector del menú generan ids únicos y reconocibles", () => {
        const p = pantallaMenu(G, { vista: {} }, base({ ajustes: { categorias: () => ["uno"] } }));
        const todos = ids(p);
        expect(todos).toEqual(
            expect.arrayContaining([
                "snd_op_orden",
                "snd_op_cat",
                "snd_op_entrada",
                "snd_op_salida",
                "snd_op_fav",
                "snd_op_buscar",
                "snd_op_hist",
                "snd_op_oir",
                "snd_op_top",
            ]),
        );
        expect(new Set(todos).size).toBe(todos.length);
        expect(todos.every((id) => id.startsWith("snd_op_"))).toBe(true);
    });
});
