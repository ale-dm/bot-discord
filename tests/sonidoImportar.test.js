// 📺🔎 Traer sonidos de YouTube y MyInstants (#750, #752), sin red: la descarga y la búsqueda se sustituyen.
const fs = require("fs");
const path = require("path");
const os = require("os");

process.env.SONIDOS_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "importar-"));

const db = require("../src/core/db");
const youtube = require("../src/services/youtubeAudio");
const myinstants = require("../src/services/myinstants");
const importar = require("../src/systems/sonidos/importar");
const propuestas = require("../src/systems/sonidos/propuestas");
const sonidos = require("../src/systems/sonidos");
const ui = require("../src/paneles/sonidosImportar");

const G = "guild-importar";

beforeEach(() => {
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_propuestas WHERE guildId = ?").run(G);
});
afterAll(() => fs.rmSync(process.env.SONIDOS_DIR, { recursive: true, force: true }));

describe("enlace y tramo de YouTube (#750)", () => {
    test("solo se aceptan enlaces de YouTube por https", () => {
        expect(youtube.validarEnlace(" https://youtu.be/abc ")).toBe("https://youtu.be/abc");
        expect(youtube.validarEnlace("https://www.youtube.com/watch?v=abc")).toContain("v=abc");
        for (const malo of ["http://youtu.be/abc", "https://youtube.com.malo.es/x", "file:///etc/passwd", "--exec=rm", ""])
            expect(youtube.validarEnlace(malo)).toBeNull();
    });

    test("el tramo admite segundos o minutos, y como mucho 20 s", () => {
        expect(youtube.validarTramo("1:23", "1:30")).toEqual({ ok: true, inicio: 83, duracion: 7 });
        expect(youtube.validarTramo("", "")).toEqual({ ok: true, inicio: 0, duracion: youtube.MAX_SEGUNDOS });
        expect(youtube.validarTramo("10", "40").motivo).toMatch(/20 segundos/);
        expect(youtube.validarTramo("30", "10").ok).toBe(false);
        expect(youtube.validarTramo("abc", "").ok).toBe(false);
    });

    test("yt-dlp recibe solo ese tramo, con el enlace después de «--», y el resultado pasa por ffmpeg", async () => {
        const llamadas = [];
        const ejecutar = async (comando, args) => {
            llamadas.push(args);
            const salida = args[args.indexOf("-o") + 1];
            fs.writeFileSync(llamadas.length === 1 ? salida.replace("%(ext)s", "webm") : args.at(-1), "audio");
        };
        const r = await youtube.descargarTramo({ enlace: "https://youtu.be/abc", inicio: 5, duracion: 7 }, { ejecutar });
        expect(r.ok).toBe(true);
        expect(llamadas[0]).toContain("*5-12");
        expect(llamadas[0].slice(-2)).toEqual(["--", "https://youtu.be/abc"]);
        expect(llamadas[1]).toContain("-af");
    });

    test("un fallo de yt-dlp se explica en castellano", async () => {
        const ejecutar = async () => {
            throw Object.assign(new Error("x"), { stderr: "ERROR: Private video" });
        };
        const r = await youtube.descargarTramo({ enlace: "https://youtu.be/abc", inicio: 0, duracion: 5 }, { ejecutar });
        expect(r.motivo).toMatch(/privado/);
    });
});

describe("búsqueda en MyInstants (#752)", () => {
    const pagina = `<button onclick="play('/media/sounds/a.mp3', 'l1', 'a')"></button>
        <a href="/es/instant/a/" class="instant-link link-secondary">Uno &amp; dos</a>
        <button onclick="play('/media/sounds/b.mp3', 'l2', 'b')"></button><a class="instant-link link-secondary">Tres</a>`;

    test("saca el nombre y el archivo de cada resultado", () => {
        expect(myinstants.leerResultados(pagina)).toEqual([
            { nombre: "Uno & dos", url: "https://www.myinstants.com/media/sounds/a.mp3" },
            { nombre: "Tres", url: "https://www.myinstants.com/media/sounds/b.mp3" },
        ]);
    });

    test("un 404 es «sin resultados» y otro error se dice", async () => {
        expect(await myinstants.buscar("x", async () => ({ status: 404, ok: false }))).toEqual({ ok: true, resultados: [] });
        expect((await myinstants.buscar("x", async () => ({ status: 503, ok: false }))).motivo).toMatch(/503/);
    });
});

describe("confirmar lo traído", () => {
    const datos = Buffer.from("mp3");

    test("un admin lo guarda como sonido; cualquier otra persona lo deja propuesto", () => {
        const deAdmin = importar.preparar(G, "admin", { nombre: "Gong", datos });
        expect(importar.confirmar(deAdmin, "admin", { admin: true })).toEqual({ ok: true, propuesto: false, nombre: "Gong" });
        expect(sonidos.listar(G).map((s) => s.nombre)).toEqual(["Gong"]);

        const deOtro = importar.preparar(G, "ana", { nombre: "Risa", datos });
        expect(importar.confirmar(deOtro, "ana", { admin: false }).propuesto).toBe(true);
        expect(propuestas.listar(G).map((p) => p.nombre)).toEqual(["Risa"]);
    });

    test("solo lo confirma quien lo pidió, una vez y antes de que caduque", () => {
        const token = importar.preparar(G, "ana", { nombre: "Uno", datos });
        expect(importar.confirmar(token, "otro", { admin: true }).ok).toBe(false);
        expect(importar.obtener(token, "ana", Date.now() + importar.CADUCA_MS)).toBeNull();
        expect(importar.confirmar(token, "ana", { admin: true }).ok).toBe(true);
        expect(importar.confirmar(token, "ana", { admin: true }).motivo).toMatch(/caducado/);
    });
});

describe("desde el panel", () => {
    const interaccion = (customId, extra = {}) => ({
        customId,
        guildId: G,
        user: { id: "ana", username: "Ana" },
        member: { roles: { cache: new Set() }, permissions: { has: () => false } },
        memberPermissions: { has: () => false },
        reply: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    });
    const campos = (valores) => ({ fields: { getTextInputValue: (id) => valores[id] ?? "" } });

    test("los botones abren su formulario", () => {
        for (const [id, modal] of [
            ["sonido_imp_youtube", "sonido_modal_imp_youtube"],
            ["sonido_imp_mi", "sonido_modal_imp_mi"],
        ]) {
            const i = interaccion(id);
            ui.manejar(i);
            expect(i.showModal.mock.calls[0][0].toJSON().custom_id).toBe(modal);
        }
    });

    test("YouTube: vista previa privada con el audio, y «Proponer» para quien no es admin", async () => {
        const i = interaccion("sonido_modal_imp_youtube", campos({ enlace: "https://youtu.be/abc", nombre: "Grito" }));
        await ui.manejar(i, { descargarTramo: async () => ({ ok: true, datos: Buffer.from("mp3") }) });
        const vista = i.editReply.mock.calls[0][0];
        expect(vista.files).toHaveLength(1);
        const [ok] = vista.components[0].components;
        expect(ok.data.label).toBe("📥 Proponer");
        const confirma = interaccion(ok.data.custom_id);
        ui.manejar(confirma);
        expect(confirma.update.mock.calls[0][0].content).toMatch(/Grito\*\* enviado/);
    });

    test("un enlace de otra web no descarga nada", async () => {
        const descargarTramo = jest.fn();
        const i = interaccion("sonido_modal_imp_youtube", campos({ enlace: "https://otra.web/x", nombre: "x" }));
        await ui.manejar(i, { descargarTramo });
        expect(descargarTramo).not.toHaveBeenCalled();
        expect(i.editReply.mock.calls[0][0]).toMatch(/enlace de YouTube/);
    });

    test("MyInstants: buscar, elegir y oírlo antes de guardar", async () => {
        const busca = interaccion("sonido_modal_imp_mi", campos({ consulta: "bruh" }));
        const nombre = "Un nombre larguísimo que no cabe en un sonido del panel";
        await ui.manejar(busca, { buscar: async () => ({ ok: true, resultados: [{ nombre, url: "https://x/a.mp3" }] }) });
        expect(busca.editReply.mock.calls[0][0].components[0].components[0].options).toHaveLength(1);
        const elige = interaccion("sonido_imp_elegir", { values: ["0"] });
        await ui.manejar(elige, { descargar: async () => ({ ok: true, datos: Buffer.from("mp3") }) });
        expect(elige.editReply.mock.calls[0][0].content).toContain(importar.acortar(nombre));
    });
});
