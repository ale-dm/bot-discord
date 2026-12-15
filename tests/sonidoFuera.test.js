// ⚡ Sonidos de fuera sin guardarlos: panel de MyInstants, favoritos personales y el interruptor de administración.
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const directo = require("../src/systems/sonidos/directo");
const myinstants = require("../src/services/myinstants");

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

describe("búsqueda en MyInstants", () => {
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
