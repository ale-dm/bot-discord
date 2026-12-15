// 🔊 Panel público nuevo en Components V2 (#858): estructura, colores, selector, páginas y límites.
const db = require("../src/core/db");
const ajustes = require("../src/systems/sonidos/ajustes");
const sonando = require("../src/systems/sonidos/sonando");
const presencia = require("../src/systems/presencia");
const { pantallaPanel } = require("../src/panelSonidos/panel");
const { COLOR_AZUL, COLOR_VERDE, PANEL_ANTIGUO } = require("../src/panelSonidos/constantes");
const { FLAG_V2, SIN_MENCIONES } = require("../src/panelSonidos/v2");
const { contarLimites } = require("./helpers/limitesV2");

const G = "g-panel-v2";

function nuevo(nombre, { categoria = null, creadoEn = 0 } = {}) {
    const id = db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', ?)")
        .run(G, nombre, creadoEn).lastInsertRowid;
    if (categoria) ajustes.fijarCategoria(G, id, categoria);
    return id;
}

const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const hijos = (payload) => json(payload).components[0].components;
const textos = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 10)
        .map((c) => c.content);
const botones = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 1)
        .flatMap((fila) => fila.components.filter((c) => c.type === 2));
const select = (payload) => hijos(payload).find((c) => c.type === 1 && c.components[0]?.type === 3);

beforeEach(() => {
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_orden WHERE guildId = ?").run(G);
    sonando._reiniciar();
    jest.restoreAllMocks();
});

describe("pantallaPanel (#858)", () => {
    test("es un payload V2 sin content ni embeds, con el acento azul por defecto", () => {
        const p = pantallaPanel(G, {});
        expect(p.flags).toBe(FLAG_V2);
        expect(p.allowedMentions).toEqual(SIN_MENCIONES);
        expect(p).not.toHaveProperty("content");
        expect(p).not.toHaveProperty("embeds");
        expect(json(p).components[0]).toMatchObject({ type: 17, accent_color: COLOR_AZUL });
        expect(PANEL_ANTIGUO).toContain("/sonidos2");
    });

    test("cabecera con canal y volumen, pie y fila fija; sin sonidos lo dice y no hay página", () => {
        jest.spyOn(presencia, "actual").mockReturnValue({ canalNombre: "Sala *General*" });
        const p = pantallaPanel(G, {});
        const t = textos(p);
        expect(t[0]).toContain("🔊 Sonidos");
        expect(t[0]).toContain("Sala \\*General\\*");
        expect(t[0]).toContain("Volumen");
        expect(t.some((x) => x.includes("Todavía no hay sonidos"))).toBe(true);
        expect(t.at(-1)).toBe("Página 1/1 · 0 sonidos · por nombre");
        expect(botones(p).map((b) => b.custom_id)).toEqual(["snd_azar", "snd_parar", "snd_mi_abrir", "snd_op"]);
        expect(select(p)).toBeUndefined();
    });

    test("20 sonidos por página en 4 filas de 5, 🆕/🔒/🔊 y el que suena en azul", () => {
        jest.spyOn(Date, "now").mockReturnValue(100 * 60 * 60 * 1000);
        for (let i = 0; i < 21; i++) nuevo(`Sonido ${String(i).padStart(2, "0")}`, { creadoEn: 0 });
        const nuevoId = nuevo("Nuevo", { creadoEn: 99 * 60 * 60 * 1000 });
        const restringido = nuevo("Privado", { creadoEn: 0 });
        ajustes.fijarRoles(restringido, ["r1"]);
        const p = pantallaPanel(G, { pagina: 0 });
        const b = botones(p).filter((x) => x.custom_id.startsWith("snd_play_"));
        expect(b).toHaveLength(20);
        expect(hijos(p).filter((c) => c.type === 1)).toHaveLength(5);
        expect(b.find((x) => x.custom_id === `snd_play_${nuevoId}`).label).toMatch(/^🆕 Nuevo$/);
        expect(b.find((x) => x.custom_id === `snd_play_${restringido}`).label).toMatch(/^🔒 Privado$/);
        expect(b.some((x) => x.label.startsWith("🔊 Sonido"))).toBe(true);

        sonando.anunciar({ guildId: G, sonidoId: Number(b[0].custom_id.split("_").pop()), nombre: "Uno", quien: "Ana" });
        const conSonido = pantallaPanel(G, { pagina: 0 });
        expect(json(conSonido).components[0].accent_color).toBe(COLOR_VERDE);
        expect(textos(conSonido)[1]).toBe("**Sonando ahora**\n**Uno** · Ana");
        expect(botones(conSonido).find((x) => x.custom_id === b[0].custom_id).style).toBe(1);
        expect(botones(conSonido).filter((x) => x.custom_id.startsWith("snd_play_") && x.custom_id !== b[0].custom_id)[0].style).toBe(2);
    });

    test("selector de categoría solo con categorías, máximo 25 opciones y la actual marcada", () => {
        for (let i = 0; i < 25; i++) nuevo(`S${i}`, { categoria: i < 24 ? `Categoría ${String(i).padStart(2, "0")}` : "extra" });
        const p = pantallaPanel(G, { categoria: "Categoría 04" });
        const s = select(p);
        expect(s.components[0].custom_id).toBe("snd_cat");
        expect(s.components[0].options).toHaveLength(25);
        expect(s.components[0].options[0]).toEqual({ label: "Todas", value: "*", default: false });
        expect(s.components[0].options.find((o) => o.value === "Categoría 04").default).toBe(true);
        expect(s.components[0].options.at(-1)).toMatchObject({ label: "Sin categoría", default: false });
    });

    test("página, pie, categoría y botón de página a la página destino", () => {
        for (let i = 0; i < 25; i++) nuevo(`Sonido ${String(i).padStart(2, "0")}`, { categoria: i < 21 ? "memes" : null });
        const p = pantallaPanel(G, { pagina: 1, categoria: "memes" });
        expect(textos(p).at(-1)).toBe("Página 2/2 · 21 sonidos · por nombre · categoría «memes»");
        const b = botones(p);
        expect(b.find((x) => x.custom_id.startsWith("snd_pag_"))).toMatchObject({ custom_id: "snd_pag_0", label: "2/2 ▸" });
    });

    test("«y N más» muestra 3 sonidos y una cuarta línea; con 3 o menos, todos", () => {
        for (const nombre of ["Uno", "Dos", "Tres", "Cuatro", "Cinco"]) {
            sonando.anunciar({ guildId: G, sonidoId: nombre, nombre, quien: "Ana" });
        }
        const t = textos(pantallaPanel(G, {})).find((x) => x.startsWith("**Sonando ahora**"));
        expect(t.split("\n")).toEqual(["**Sonando ahora**", "**Uno** · Ana", "**Dos** · Ana", "**Tres** · Ana", "y 2 más"]);
        sonando._reiniciar();
        for (const nombre of ["Uno", "Dos", "Tres"]) sonando.anunciar({ guildId: G, sonidoId: nombre, nombre, quien: "Ana" });
        const conTres = textos(pantallaPanel(G, {})).find((x) => x.startsWith("**Sonando ahora**"));
        expect(conTres.split("\n")).toHaveLength(4);
        expect(conTres).not.toContain("y ");
    });

    test("al acabar vuelve el último y el acento azul; escapa markdown y menciones", () => {
        const fin = sonando.anunciar({ guildId: G, sonidoId: 1, nombre: "*Gong* <@123>", quien: "@everyone Ana" });
        fin();
        const p = pantallaPanel(G, {});
        expect(json(p).components[0].accent_color).toBe(COLOR_AZUL);
        const t = textos(p).find((x) => x.startsWith("**Último**"));
        expect(t).toContain("\\*Gong\\*");
        expect(t).not.toContain("<@123>");
        expect(t).not.toContain("@everyone");
    });

    test("los ids son únicos y de 100 caracteres o menos", () => {
        for (let i = 0; i < 25; i++) nuevo(`Sonido ${String(i).padStart(2, "0")}`, { categoria: i < 10 ? "memes" : null });
        const j = json(pantallaPanel(G, { pagina: 0 }));
        const ids = [];
        const recorrer = (c) => {
            if (c.custom_id) ids.push(c.custom_id);
            for (const h of c.components ?? []) recorrer(h);
        };
        recorrer(j.components[0]);
        expect(ids).toHaveLength(26);
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids.every((id) => id.length <= 100)).toBe(true);
    });

    test("peor caso: no pasa de 40 componentes ni de 4.000 caracteres", () => {
        const largo = "NombreMuyLargo ".repeat(5).slice(0, 80);
        for (let i = 0; i < 25; i++) {
            const categoria = i < 23 ? `Cat ${String(i).padStart(2, "0")} ${"x".repeat(15)}`.slice(0, 24) : null;
            nuevo(`${i} ${largo}`.slice(0, 80), { categoria });
        }
        for (let i = 0; i < 5; i++) {
            sonando.anunciar({ guildId: G, sonidoId: 1000 + i, nombre: `**${largo}**`, quien: "Quien ".repeat(10).slice(0, 80) });
        }
        const payload = pantallaPanel(G, { pagina: 0 });
        const cuenta = contarLimites(payload);
        expect(cuenta.componentes).toBe(38);
        expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
        expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    });
});
