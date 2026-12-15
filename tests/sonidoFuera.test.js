// ⚡ Sonidos de fuera sin guardarlos: panel de MyInstants, favoritos personales y el interruptor de administración.
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const directo = require("../src/systems/sonidos/directo");
const myinstants = require("../src/services/myinstants");
const ui = require("../src/paneles/sonidosMyinstants");

const G = "guild-fuera";
const descargar = async () => ({ ok: true, datos: Buffer.from("x") });
const nivelar = async (d) => d;
const sonar = () => jest.fn(async (g, c, voz, deps) => (deps.alEmpezar?.(), { ok: true }));
const miembro = (roles = []) => ({ roles: { cache: new Set(roles) }, permissions: { has: () => false } });

let cacheDir;
beforeAll(() => {
    cacheDir = require("fs").mkdtempSync(require("path").join(require("os").tmpdir(), "mi-cache-"));
    directo._usarCache(cacheDir);
});
afterAll(() => {
    directo._limpiarCache();
    directo._usarCache(null);
});

beforeEach(() => {
    directo._limpiarCache();
    db.prepare("DELETE FROM sonido_favoritos_fuera").run();
    guildSettings.setManySettings(G, { "sonidos.directo_apagado": false, "sonidos.directo_roles": "" });
});

describe("quién puede soltar sonidos de fuera", () => {
    test("por defecto cualquiera; apagado o con roles, solo quien toque, y los admins siempre", () => {
        expect(directo.motivoNoPuede(G, miembro())).toBeNull();
        guildSettings.setSetting(G, "sonidos.directo_roles", "r1,r2");
        expect(directo.motivoNoPuede(G, miembro())).toMatch(/<@&r1>/);
        expect(directo.motivoNoPuede(G, miembro(["r2"]))).toBeNull();
        guildSettings.setSetting(G, "sonidos.directo_apagado", true);
        expect(directo.motivoNoPuede(G, miembro(["r2"]))).toMatch(/desactivado/);
        expect(directo.motivoNoPuede(G, miembro(), { admin: true })).toBeNull();
    });

    test("solo se admite un nombre de archivo de MyInstants, nunca una ruta u otra web", () => {
        expect(myinstants.urlDe("bruh-1.mp3")).toBe("https://www.myinstants.com/media/sounds/bruh-1.mp3");
        for (const malo of ["../x.mp3", "a/b.mp3", "https://otra.web/x.mp3", "x.exe", ""]) expect(myinstants.urlDe(malo)).toBeNull();
    });
});

describe("soltar y guardar en favoritos", () => {
    const soltar = (archivo, userId = "ana", extra = {}) =>
        directo.soltar(G, { id: "c" }, { archivo, nombre: archivo, userId }, { descargar, nivelar, reproducirArchivo: sonar(), ...extra });

    test("suena sin guardarse en el panel, y la segunda vez no se vuelve a descargar", async () => {
        const bajar = jest.fn(descargar);
        const reproducirArchivo = sonar();
        await soltar("a1.mp3", "ana", { descargar: bajar, reproducirArchivo });
        await soltar("a1.mp3", "ana", { descargar: bajar, reproducirArchivo });
        expect(bajar).toHaveBeenCalledTimes(1);
        expect(reproducirArchivo.mock.calls[0][2].sonidoId).toBe("mi:a1.mp3");
        expect(db.prepare("SELECT COUNT(*) AS n FROM sonidos WHERE guildId = ?").get(G).n).toBe(0);
    });

    test("«Guardar último» apunta el de cada persona, sin repetir y con tope", async () => {
        expect(directo.guardarUltimo("nadie").ok).toBe(false);
        await soltar("b1.mp3");
        await soltar("b2.mp3", "bea");
        expect(directo.guardarUltimo("ana")).toEqual({ ok: true, nombre: "b1.mp3" });
        expect(directo.guardarUltimo("ana").motivo).toMatch(/ya está/);
        expect(directo.favoritos("ana").map((f) => f.archivo)).toEqual(["b1.mp3"]);
        expect(directo.favoritos("bea")).toEqual([]);
        for (let i = 0; i < directo.MAX_FAVORITOS; i++) {
            db.prepare("INSERT OR IGNORE INTO sonido_favoritos_fuera VALUES ('ana', ?, 'x', 0)").run(`r${i}.mp3`);
        }
        await soltar("b3.mp3");
        expect(directo.guardarUltimo("ana").motivo).toMatch(/quita alguno/);
    });
});

describe("el panel de MyInstants", () => {
    const resultados = [{ nombre: "Bruh", archivo: "bruh.mp3" }];
    const interaccion = (customId, extra = {}) => ({
        customId,
        guildId: G,
        user: { id: "ana", username: "Ana" },
        member: miembro(),
        memberPermissions: { has: () => false },
        message: { id: "m", embeds: [{ title: "🔎 MyInstants" }] },
        component: { label: "🔊 Bruh" },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        fetchReply: jest.fn(async () => ({ embeds: [{ title: "🔎 MyInstants" }], components: [] })),
        showModal: jest.fn(async () => {}),
        ...extra,
    });

    test("los resultados son botones y la fila de abajo tiene volver, buscar, populares, guardar y parar", () => {
        const p = ui.pantallaResultados("0||usados", resultados, "Populares");
        expect(p.components[0].components.map((b) => b.data.custom_id)).toEqual(["sonido_mi_p|bruh.mp3"]);
        expect(p.components.at(-1).components.map((b) => b.data.custom_id)).toEqual([
            "sonido_mi_volver|0||usados",
            "sonido_mi_buscar|0||usados",
            "sonido_mi_pop|0||usados",
            "sonido_mi_guardar",
            "sonido_parar",
        ]);
    });

    test("abrirlo enseña los populares en el mismo mensaje", async () => {
        const i = interaccion("sonido_mi_abrir|0||usados");
        await ui.manejar(i, { populares: async () => ({ ok: true, resultados }) });
        expect(i.deferUpdate).toHaveBeenCalled();
        expect(i.editReply.mock.calls[0][0].embeds[0].data.title).toBe("🔎 MyInstants · «populares» · busca Ana");
        expect(i.reply).not.toHaveBeenCalled();
    });

    test("pulsar uno suena sin mensaje; con los de fuera apagados, lo dice", async () => {
        const reproducirArchivo = sonar();
        const i = interaccion("sonido_mi_p|bruh.mp3");
        await ui.manejar(i, { descargar, nivelar, reproducirArchivo });
        expect(reproducirArchivo).toHaveBeenCalled();
        expect(i.reply).not.toHaveBeenCalled();
        guildSettings.setSetting(G, "sonidos.directo_apagado", true);
        const otro = interaccion("sonido_mi_p|bruh.mp3");
        await ui.manejar(otro, { descargar, nivelar, reproducirArchivo });
        expect(otro.reply.mock.calls[0][0].content).toMatch(/desactivado/);
    });

    const muchos = (n) => Array.from({ length: n }, (_, i) => ({ nombre: `S${i}`, archivo: `s${i}.mp3` }));
    const ids = (p) => p.components.flatMap((f) => f.components.map((b) => b.data.custom_id));

    test("hasta 20 salen todos; con más, el último hueco pasa de página y al final vuelve a la primera", () => {
        const pocos = ui.pantallaResultados("0||usados", muchos(20), "Populares");
        expect(ids(pocos)).toContain("sonido_mi_p|s19.mp3");
        expect(ids(pocos).some((id) => id.startsWith("sonido_mi_pag|"))).toBe(false);
        const primera = ui.pantallaResultados("0||usados", muchos(21), "Populares");
        expect(primera.components).toHaveLength(5);
        expect(ids(primera)).not.toContain("sonido_mi_p|s19.mp3");
        expect(primera.components[3].components.at(-1).data.custom_id).toBe("sonido_mi_pag|1|0||usados|");
        const segunda = ui.pantallaResultados("0||usados", muchos(21), "Populares", { pagina: 1 });
        expect(ids(segunda)).toContain("sonido_mi_p|s20.mp3");
        expect(ids(segunda)).toContain("sonido_mi_pag|0|0||usados|");
    });

    test("pasar de página conserva la búsqueda y la vista a la que volver", async () => {
        const buscar = jest.fn(async () => ({ ok: true, resultados: muchos(50) }));
        const i = interaccion("sonido_mi_pag|1|0||usados|a|b");
        await ui.manejar(i, { buscar });
        expect(buscar).toHaveBeenCalledWith("a|b", 39);
        const pintado = i.editReply.mock.calls[0][0];
        expect(ids(pintado)).toContain("sonido_mi_pag|2|0||usados|a|b");
        expect(ids(pintado)).toContain("sonido_mi_volver|0||usados");
    });

    test("junta las páginas de MyInstants que hagan falta y para en el 404", async () => {
        const html = (a) =>
            `onclick="play('/media/sounds/${a}.mp3', 'x')"></button><a href="#" class="instant-link link-secondary">${a}</a>`;
        const fetchFn = jest.fn(async (url) => {
            const n = Number(new URL(url).searchParams.get("page") || 1);
            return n > 2 ? { status: 404, ok: false } : { status: 200, ok: true, text: async () => html(`p${n}`) };
        });
        const r = await myinstants.buscar("x", 10, fetchFn);
        expect(r.resultados.map((s) => s.archivo)).toEqual(["p1.mp3", "p2.mp3"]);
        expect(fetchFn).toHaveBeenCalledTimes(3);
    });
});

describe("la caché de MyInstants (#864)", () => {
    const fs = require("fs");
    const path = require("path");
    const { DATA_DIR } = require("../src/core/paths");
    const dir = () => cacheDir;
    const dirDatos = () => path.join(DATA_DIR, "cache", "myinstants");
    const preparar = (archivo, extra = {}) => directo.preparar(archivo, { descargar, nivelar, ...extra });

    test("vive en la carpeta de datos, no deja ficheros temporales y enCache pasa a verdadero", async () => {
        directo._usarCache(null);
        directo._limpiarCache();
        try {
            expect(directo.enCache("c1.mp3")).toBe(false);
            const r = await preparar("c1.mp3");
            expect(r.ruta).toBe(path.join(dirDatos(), "c1.mp3.mp3"));
            expect(directo.enCache("c1.mp3")).toBe(true);
            expect(fs.readdirSync(dirDatos()).filter((f) => f.endsWith(".tmp"))).toEqual([]);
        } finally {
            directo._limpiarCache();
            directo._usarCache(cacheDir);
        }
    });

    test("un nombre que no es de MyInstants nunca está en caché", () => {
        for (const malo of ["../x.mp3", "a/b.mp3", "x.exe", ""]) expect(directo.enCache(malo)).toBe(false);
    });

    test("un fichero vacío no cuenta y se vuelve a descargar", async () => {
        await preparar("c2.mp3");
        fs.writeFileSync(path.join(dir(), "c2.mp3.mp3"), "");
        expect(directo.enCache("c2.mp3")).toBe(false);
        const bajar = jest.fn(descargar);
        await preparar("c2.mp3", { descargar: bajar });
        expect(bajar).toHaveBeenCalledTimes(1);
        expect(directo.enCache("c2.mp3")).toBe(true);
    });

    test("recortar la caché borra los .mp3.tmp viejos de una escritura cortada y respeta los recientes", async () => {
        await preparar("t0.mp3");
        const vieja = path.join(dir(), "corte.mp3.tmp");
        const reciente = path.join(dir(), "encurso.mp3.tmp");
        fs.writeFileSync(vieja, "a medias");
        fs.writeFileSync(reciente, "escribiéndose");
        const antes = new Date(Date.now() - 60 * 60 * 1000);
        fs.utimesSync(vieja, antes, antes);
        await preparar("t1.mp3");
        expect(fs.existsSync(vieja)).toBe(false);
        expect(fs.existsSync(reciente)).toBe(true);
        expect(directo.enCache("t0.mp3")).toBe(true);
        expect(directo.enCache("t1.mp3")).toBe(true);
    });

    test("la segunda vez no se descarga, y al pasar del tope se borran los más viejos", async () => {
        const bajar = jest.fn(descargar);
        for (let i = 0; i < directo.MAX_EN_CACHE; i++) await preparar(`v${i}.mp3`, { descargar: bajar });
        for (let i = 0; i < directo.MAX_EN_CACHE; i++) {
            const antiguo = new Date(Date.now() - (directo.MAX_EN_CACHE - i) * 60000);
            fs.utimesSync(path.join(dir(), `v${i}.mp3.mp3`), antiguo, antiguo);
        }
        await preparar("v0.mp3", { descargar: bajar });
        expect(bajar).toHaveBeenCalledTimes(directo.MAX_EN_CACHE);
        await preparar("nuevo.mp3", { descargar: bajar });
        expect(fs.readdirSync(dir()).filter((f) => f.endsWith(".mp3")).length).toBe(directo.MAX_EN_CACHE);
        expect(directo.enCache("nuevo.mp3")).toBe(true);
        expect(directo.enCache("v0.mp3")).toBe(false);
    });
});
