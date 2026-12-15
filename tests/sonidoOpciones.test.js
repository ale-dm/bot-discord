// ⚙️ Opciones de /sonidos (#829): el menú privado definitivo, sus pantallas y el repintado del panel del canal.
const fs = require("fs");
const os = require("os");
const path = require("path");
const db = require("../src/core/db");
const sonidos = require("../src/systems/sonidos");
const ajustes = require("../src/systems/sonidos/ajustes");
const entrada = require("../src/systems/sonidos/entrada");
const favoritos = require("../src/systems/sonidos/favoritos");
const sonidoPaneles = require("../src/paneles/sonidoPaneles");
const opciones = require("../src/paneles/sonidosOpciones");
const sonidosCmd = require("../src/commands/voz/sonidos");

const G = "g-opciones";
const CANAL = "c1";
const nuevo = (nombre, categoria) => {
    const id = db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, ?, 'a', 0)")
        .run(G, nombre, `${nombre}.mp3`).lastInsertRowid;
    if (categoria) ajustes.fijarCategoria(G, id, categoria);
    return id;
};
const botones = (payload) => payload.components.flatMap((f) => f.components.map((b) => b.data));
const ids = (payload) => botones(payload).map((b) => b.custom_id);
const interaccion = (customId, extra = {}) => ({
    customId,
    guildId: G,
    channelId: CANAL,
    user: { id: "ana", username: "Ana" },
    member: { id: "ana", roles: { cache: new Set() } },
    values: [],
    reply: jest.fn(async () => {}),
    update: jest.fn(async () => {}),
    showModal: jest.fn(async () => {}),
    ...extra,
});
const menú = (payload) => payload.update.mock.calls[0][0];

beforeEach(() => {
    db.prepare("DELETE FROM sonido_favoritos WHERE userId = 'ana'").run();
    db.prepare("DELETE FROM sonido_favoritos_fuera WHERE userId = 'ana'").run();
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_paneles WHERE guildId = ?").run(G);
    entrada._reiniciar();
    const volumen = sonidos.volumenGeneral(G);
    if (volumen !== 1) sonidos.cambiarVolumenGeneral(G, 1 - volumen);
});

afterEach(() => jest.restoreAllMocks());

describe("el menú privado de Opciones", () => {
    test("tiene los tres bloques, cinco filas como mucho y ids únicos", () => {
        const p = opciones.pantallaOpciones(G);
        expect(p.components.length).toBeLessThanOrEqual(5);
        expect(p.components.every((f) => f.components.length <= 5)).toBe(true);
        expect(new Set(ids(p)).size).toBe(ids(p).length);
        expect(p.content).toMatch(/Opciones de sonidos/);
        expect(p.content).toMatch(/Volumen: \*\*100 %\*\*/);
        expect(botones(p).map((b) => b.label)).toEqual([
            "🚪 Mi entrada",
            "⭐ Mis favoritos",
            "👂 Escuchar en privado",
            "🏆 Más usados",
            "🔉 -10 %",
            "🔊 +10 %",
            "🔥 Por uso",
            "🗣️ Decir",
            "📺 YouTube",
            "📁 Proponer archivo",
        ]);
    });

    test("el botón de orden dice el siguiente: nombre → uso → fecha", () => {
        const etiqueta = (orden) => botones(opciones.pantallaOpciones(G, { orden })).find((b) => b.custom_id === "sonido_menu_orden").label;
        expect(etiqueta("nombre")).toBe("🔥 Por uso");
        expect(etiqueta("usados")).toBe("📅 Por fecha");
        expect(etiqueta("fecha")).toBe("🔤 Por nombre");
    });

    test("la categoría solo sale si el servidor tiene alguna, y marca la actual", () => {
        expect(ids(opciones.pantallaOpciones(G))).not.toContain("sonido_menu_categoria");
        nuevo("Meme", "memes");
        const select = opciones
            .pantallaOpciones(G, { categoria: "memes" })
            .components.flatMap((f) => f.components)
            .find((c) => c.data.custom_id === "sonido_menu_categoria");
        expect(select.options.map((o) => o.data.label)).toEqual(["Todas", "memes", "Sin categoría"]);
        expect(select.options.find((o) => o.data.default).data.value).toBe("memes");
    });

    test("se abre en privado desde el panel público y no repinta el panel", async () => {
        const i = interaccion("sonido_menu|1|memes|nombre");
        await sonidosCmd.handleButton({}, i);
        expect(i.update).not.toHaveBeenCalled();
        expect(i.reply.mock.calls[0][0].flags).toBe(64);
        expect(i.reply.mock.calls[0][0].content).toMatch(/Categoría: \*\*memes\*\*/);
    });

    test("un id desconocido del menú avisa en privado de que ha caducado", async () => {
        const i = interaccion("sonido_menu_inventado");
        await sonidosCmd.handleButton({}, i);
        expect(i.reply.mock.calls[0][0]).toMatchObject({
            content: "Este menú ha caducado, ábrelo de nuevo desde ⚙️ Opciones",
            flags: 64,
        });
        expect(i.update).not.toHaveBeenCalled();
    });
});

describe("orden, categoría y volumen", () => {
    test("el orden repinta el panel del canal, vuelve a la primera página y actualiza el menú", async () => {
        const client = {};
        jest.spyOn(sonidoPaneles, "vistaDe").mockResolvedValue({ pagina: 1, categoria: "memes", orden: "nombre" });
        const repintar = jest.spyOn(sonidoPaneles, "repintar").mockResolvedValue(true);
        const i = interaccion("sonido_menu_orden");
        await opciones.manejar(client, i);
        expect(repintar).toHaveBeenCalledWith(client, G, CANAL, { pagina: 0, categoria: "memes", orden: "usados" });
        expect(menú(i).content).toMatch(/más usados primero/);
        expect(ids(menú(i))).toContain("sonido_menu_orden");
    });

    test("la categoría repinta el panel conservando el orden y vuelve a la primera página", async () => {
        const client = {};
        jest.spyOn(sonidoPaneles, "vistaDe").mockResolvedValue({ pagina: 2, categoria: "", orden: "fecha" });
        const repintar = jest.spyOn(sonidoPaneles, "repintar").mockResolvedValue(true);
        const i = interaccion("sonido_menu_categoria", { values: ["memes"] });
        await opciones.manejar(client, i);
        expect(repintar).toHaveBeenCalledWith(client, G, CANAL, { pagina: 0, categoria: "memes", orden: "fecha" });
        expect(menú(i).content).toMatch(/Categoría: \*\*memes\*\*/);
    });

    test("si el panel ya no está, el menú lo dice y no crea otro mensaje", async () => {
        const client = {};
        jest.spyOn(sonidoPaneles, "vistaDe").mockResolvedValue(null);
        const repintar = jest.spyOn(sonidoPaneles, "repintar");
        const i = interaccion("sonido_menu_orden");
        await opciones.manejar(client, i);
        expect(repintar).not.toHaveBeenCalled();
        expect(menú(i).content).toMatch(/ya no está/);
        expect(i.reply).not.toHaveBeenCalled();
    });

    test.each([
        ["sonido_menu_orden", {}],
        ["sonido_menu_categoria", { values: ["memes"] }],
    ])("%s no pisa el panel si está en MyInstants y avisa", async (id, extra) => {
        const client = {};
        jest.spyOn(sonidoPaneles, "vistaDe").mockResolvedValue({ pagina: 0, categoria: "", orden: "nombre" });
        jest.spyOn(sonidoPaneles, "repintar").mockResolvedValue(false);
        jest.spyOn(sonidoPaneles, "esPanelMyInstants").mockResolvedValue(true);
        const i = interaccion(id, extra);
        await opciones.manejar(client, i);
        expect(menú(i).content).toMatch(/Alguien está buscando en MyInstants; prueba en un momento\./);
        expect(i.reply).not.toHaveBeenCalled();
    });

    test("el volumen se redibuja dentro del menú", async () => {
        jest.spyOn(sonidoPaneles, "vistaDe").mockResolvedValue({ pagina: 0, categoria: "", orden: "nombre" });
        const admin = { has: (p) => p === "Administrator" };
        const subir = interaccion("sonido_menu_vol_subir", { memberPermissions: admin });
        await opciones.manejar({}, subir);
        expect(sonidos.volumenGeneral(G)).toBeCloseTo(1.1);
        expect(menú(subir).content).toMatch(/Volumen: \*\*110 %\*\*/);
        expect(subir.reply).not.toHaveBeenCalled();
        const bajar = interaccion("sonido_menu_vol_bajar", { memberPermissions: admin });
        await opciones.manejar({}, bajar);
        expect(menú(bajar).content).toMatch(/Volumen: \*\*100 %\*\*/);
    });
});

describe("las pantallas del menú", () => {
    test("Más usados va en el embed del mensaje privado y vuelve con ↩️", async () => {
        const id = nuevo("Famoso");
        ajustes.contar(id);
        jest.spyOn(sonidoPaneles, "vistaDe").mockResolvedValue({ pagina: 0, categoria: "", orden: "nombre" });
        const i = interaccion("sonido_menu_ranking");
        await opciones.manejar({}, i);
        const payload = menú(i);
        expect(payload.content).toBe("");
        expect(payload.embeds[0].data.title).toBe("🏆 Más usados");
        expect(payload.embeds[0].data.description).toMatch(/Famoso — 1 vez/);
        expect(ids(payload)).toEqual(["sonido_menu_volver"]);
        expect(i.reply).not.toHaveBeenCalled();
    });

    test("Mi entrada se abre, elige un sonido y vuelve al menú en el mismo mensaje", async () => {
        const id = nuevo("Hola");
        const abrir = interaccion("sonido_menu_entrada");
        await opciones.manejar({}, abrir);
        const screen = menú(abrir);
        expect(screen.content).toMatch(/Tu sonido de entrada/);
        expect(ids(screen)).toEqual(expect.arrayContaining(["sonido_menu_entrada_select", "sonido_menu_volver"]));
        const elegir = interaccion("sonido_menu_entrada_select", { values: [String(id)] });
        await opciones.manejar({}, elegir);
        expect(entrada.actual(G, "ana").id).toBe(id);
        expect(elegir.reply).not.toHaveBeenCalled();
        jest.spyOn(sonidoPaneles, "vistaDe").mockResolvedValue({ pagina: 0, categoria: "", orden: "nombre" });
        const volver = interaccion("sonido_menu_volver");
        await opciones.manejar({}, volver);
        expect(menú(volver).content).toMatch(/Opciones de sonidos/);
    });

    test("Escuchar en privado adjunta el audio y mantiene la vuelta", async () => {
        const id = nuevo("Audio");
        const previo = process.env.SONIDOS_DIR;
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), "opciones-"));
        process.env.SONIDOS_DIR = dir;
        try {
            const ruta = sonidos.rutaDe(sonidos.obtener(G, id));
            fs.mkdirSync(path.dirname(ruta), { recursive: true });
            fs.writeFileSync(ruta, Buffer.from("mp3"));
            const abrir = interaccion("sonido_menu_oir");
            await opciones.manejar({}, abrir);
            expect(ids(menú(abrir))).toContain("sonido_menu_oir_select");
            const elegir = interaccion("sonido_menu_oir_select", { values: [String(id)] });
            await opciones.manejar({}, elegir);
            expect(menú(elegir).files).toHaveLength(1);
            expect(ids(menú(elegir))).toEqual(["sonido_menu_volver"]);
            expect(elegir.reply).not.toHaveBeenCalled();
        } finally {
            if (previo === undefined) delete process.env.SONIDOS_DIR;
            else process.env.SONIDOS_DIR = previo;
            fs.rmSync(dir, { recursive: true, force: true });
        }
    });

    test("Favoritos se abre en el mismo mensaje, con una sola página que rota y vuelta", async () => {
        const idsFavoritos = Array.from({ length: 16 }, (_, i) => nuevo(`Fav ${String(i).padStart(2, "0")}`));
        favoritos.anadir(G, "ana", idsFavoritos);
        const abrir = interaccion("sonido_menu_fav");
        await opciones.manejar({}, abrir);
        const screen = menú(abrir);
        expect(screen.content).toMatch(/Tus favoritos/);
        expect(ids(screen)).toContain("sonido_menu_fav_p_1");
        expect(ids(screen)).toContain("sonido_menu_volver");
        expect(abrir.reply).not.toHaveBeenCalled();
        const pagina = interaccion("sonido_menu_fav_p_1");
        await opciones.manejar({}, pagina);
        expect(ids(menú(pagina))).toContain("sonido_menu_fav_p_0");
        expect(ids(menú(pagina)).filter((id) => id.startsWith("sonido_play_"))).toHaveLength(1);
    });
});

describe("los ids antiguos de los paneles publicados", () => {
    test("siguen respondiendo con un mensaje nuevo, no con update", async () => {
        for (const id of ["sonido_entrada", "sonido_oir", "sonido_fav_abrir", "sonido_vol_subir"]) {
            const i = interaccion(id);
            await sonidosCmd.handleButton({}, i);
            expect(i.reply).toHaveBeenCalled();
            expect(i.update).not.toHaveBeenCalled();
        }
    });
});
