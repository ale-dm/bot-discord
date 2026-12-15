// 🔎 Acciones de MyInstants en el panel nuevo (#859): permisos, descarga única, avisos, XP y guardar último.
const fs = require("fs");
const os = require("os");
const path = require("path");
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const directo = require("../src/systems/sonidos/directo");
const registro = require("../src/panelSonidos/registro");
const myinstants = require("../src/panelSonidos/myinstants");
const { VUELTA_MS } = require("../src/panelSonidos/myinstants");
const { FLAG_V2 } = require("../src/panelSonidos/v2");

const G = "g-mi-acciones";
const EFIMERO = 64;
const esperar = async () => {
    for (let i = 0; i < 10; i++) await Promise.resolve();
};

function interaccion(customId = "snd_mi_p|bruh.mp3", extra = {}) {
    const permisos = extra.permisos ?? { has: (p) => Boolean(extra.admin && p === "Administrator") };
    const aviso = extra.aviso ?? { id: "aviso-1" };
    return {
        customId,
        guildId: G,
        channelId: "c1",
        user: { id: extra.userId ?? "u1", username: "ana", globalName: extra.nombre ?? "Ana" },
        member: {
            displayName: extra.nombre ?? "Ana",
            voice: { channel: extra.voz ? { id: extra.voz } : null },
            roles: { cache: new Set(extra.roles ?? []), permissions: permisos },
        },
        memberPermissions: permisos,
        guild: { members: { me: { voice: { channelId: extra.canalBot ?? null } } } },
        message: { id: "m1" },
        component: { label: extra.label ?? "🔊 Bruh" },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        deleteReply: jest.fn(async () => {}),
        followUp: extra.followUp ?? jest.fn(async () => aviso),
        showModal: jest.fn(async () => {}),
        fields: { getTextInputValue: () => extra.consulta ?? "" },
    };
}

const client = { channels: { fetch: jest.fn(async () => ({ messages: { edit: jest.fn(async () => {}) } })) } };
const descarga = async () => ({ ok: true, datos: Buffer.from("x") });
const nivelar = async (datos) => datos;
const suena = () =>
    jest.fn(async (g, c, voz, deps) => {
        deps.alEmpezar();
        return { ok: true };
    });
let cacheDir;

beforeAll(() => {
    cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "mi-v2-cache-"));
});
beforeEach(() => {
    myinstants._reiniciar();
    directo._usarCache(cacheDir);
    fs.rmSync(cacheDir, { recursive: true, force: true });
    fs.mkdirSync(cacheDir, { recursive: true });
    db.prepare("DELETE FROM panel_sonidos").run();
    db.prepare("DELETE FROM sonido_favoritos_fuera").run();
    registro.sustituir(G, "c1", "m1");
    registro.guardarModo("c1", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: Date.now() + VUELTA_MS });
    guildSettings.setManySettings(G, { "sonidos.directo_apagado": false, "sonidos.directo_roles": "" });
});

afterEach(() => {
    myinstants._reiniciar();
    jest.restoreAllMocks();
});

afterAll(() => {
    directo._usarCache(null);
    fs.rmSync(cacheDir, { recursive: true, force: true });
});

describe("acciones de MyInstants (#859)", () => {
    test("con los sonidos de fuera apagados o con roles avisa en privado sin descargar", async () => {
        guildSettings.setSetting(G, "sonidos.directo_apagado", true);
        const i = interaccion();
        await myinstants.manejar(i, { client });
        expect(i.reply.mock.calls[0][0]).toMatchObject({
            content: expect.stringMatching(/^🔒 Un admin ha desactivado/),
            flags: EFIMERO,
        });
        expect(i.deferUpdate).not.toHaveBeenCalled();

        guildSettings.setSetting(G, "sonidos.directo_apagado", false);
        guildSettings.setSetting(G, "sonidos.directo_roles", "r1");
        const sinRol = interaccion();
        await myinstants.manejar(sinRol, { client });
        expect(sinRol.reply.mock.calls[0][0].content).toBe("🔒 Los sonidos de fuera son solo para <@&r1>.");
        const admin = interaccion("snd_mi_p|bruh.mp3", { admin: true });
        const soltar = jest.spyOn(directo, "soltar").mockResolvedValue({ ok: true });
        await myinstants.manejar(admin, { client, sonando: { anunciar: jest.fn(() => jest.fn()) }, premiarSonido: jest.fn() });
        expect(soltar).toHaveBeenCalled();
    });

    test("pulsar dos veces el mismo resultado descarga una sola vez y cierra el aviso al sonar", async () => {
        let resolver;
        const pendiente = new Promise((resolve) => {
            resolver = resolve;
        });
        const fin = jest.fn();
        const anunciar = jest.fn(() => fin);
        const premiar = jest.fn();
        const soltar = jest.spyOn(directo, "soltar").mockImplementation((g, c, datos, deps) => {
            deps.alEmpezar();
            return pendiente;
        });
        const aviso = { id: "aviso-ok" };
        const primero = interaccion("snd_mi_p|bruh.mp3", { aviso });
        const segunda = interaccion("snd_mi_p|bruh.mp3");
        const p1 = myinstants.manejar(primero, { client, sonando: { anunciar }, premiarSonido: premiar });
        await esperar();
        await myinstants.manejar(segunda, { client, sonando: { anunciar }, premiarSonido: premiar });
        expect(segunda.reply.mock.calls[0][0]).toMatchObject({ content: "⏳ Ya se está descargando", flags: EFIMERO });
        expect(soltar).toHaveBeenCalledTimes(1);
        expect(primero.followUp.mock.calls[0][0]).toEqual({ content: "⏳ Descargando…", flags: EFIMERO });
        expect(primero.followUp.mock.calls[0][0]).not.toHaveProperty("fetchReply");
        resolver({ ok: true });
        await p1;
        expect(primero.deleteReply).toHaveBeenCalledWith(aviso);
        expect(primero.editReply).not.toHaveBeenCalled();
        expect(anunciar).toHaveBeenCalledWith({ guildId: G, sonidoId: "mi:bruh.mp3", nombre: "Bruh", quien: "Ana" });
        expect(premiar).toHaveBeenCalledWith(primero);
        expect(fin).toHaveBeenCalled();
        expect(registro.delCanal("c1")).toMatchObject({ modo: "myinstants", mi_quien: "Ana", mi_consulta: "risa" });
    });

    test("si la descarga falla cambia el aviso privado por el error", async () => {
        const aviso = { id: "aviso-error" };
        jest.spyOn(directo, "soltar").mockResolvedValue({ ok: false, motivo: "No pude preparar ese sonido." });
        const i = interaccion("snd_mi_p|bruh.mp3", { aviso });
        await myinstants.manejar(i, { client, sonando: { anunciar: jest.fn() }, premiarSonido: jest.fn() });
        expect(i.editReply).toHaveBeenCalledWith({ content: "❌ No pude preparar ese sonido.", message: aviso });
        expect(i.deleteReply).not.toHaveBeenCalled();
    });

    test("si directo.soltar lanza una excepción también cierra el aviso con error", async () => {
        const aviso = { id: "aviso-ex" };
        jest.spyOn(directo, "soltar").mockRejectedValue(new Error("roto"));
        const i = interaccion("snd_mi_p|bruh.mp3", { aviso });
        await myinstants.manejar(i, { client });
        expect(i.editReply).toHaveBeenCalledWith({ content: "❌ No pude descargar ese sonido.", message: aviso });
    });

    test("con el audio en caché suena sin aviso ni viaje extra a Discord", async () => {
        const descargar = jest.fn(descarga);
        await directo.preparar("cacheado.mp3", { descargar, nivelar });
        expect(directo.enCache("cacheado.mp3")).toBe(true);
        const reproducirArchivo = suena();
        const i = interaccion("snd_mi_p|cacheado.mp3", { label: "🔊 Cacheado" });
        await myinstants.manejar(i, {
            descargar,
            nivelar,
            reproducirArchivo,
            client,
            sonando: { anunciar: jest.fn(() => jest.fn()) },
            premiarSonido: jest.fn(),
        });
        expect(i.followUp).not.toHaveBeenCalled();
        expect(i.deleteReply).not.toHaveBeenCalled();
        expect(descargar).toHaveBeenCalledTimes(1);
        expect(reproducirArchivo).toHaveBeenCalledTimes(1);
    });

    test("sin caché la descarga empieza aunque el aviso no llegue nunca", async () => {
        const descargar = jest.fn(descarga);
        const reproducirArchivo = suena();
        const followUp = jest.fn(() => new Promise(() => {}));
        const i = interaccion("snd_mi_p|sin-cache.mp3", { followUp });
        await myinstants.manejar(i, {
            descargar,
            nivelar,
            reproducirArchivo,
            client,
            sonando: { anunciar: jest.fn(() => jest.fn()) },
            premiarSonido: jest.fn(),
        });
        expect(followUp.mock.calls[0][0]).toEqual({ content: "⏳ Descargando…", flags: EFIMERO });
        expect(followUp.mock.calls[0][0]).not.toHaveProperty("fetchReply");
        expect(descargar).toHaveBeenCalledTimes(1);
        expect(reproducirArchivo).toHaveBeenCalledTimes(1);
        expect(i.deleteReply).not.toHaveBeenCalled();
    });

    test("el aviso que llega tarde, cuando el sonido ya suena, se borra igualmente", async () => {
        let llega;
        const aviso = { id: "aviso-tarde" };
        const followUp = jest.fn(
            () =>
                new Promise((resolve) => {
                    llega = () => resolve(aviso);
                }),
        );
        const i = interaccion("snd_mi_p|tarde.mp3", { followUp });
        await myinstants.manejar(i, {
            descargar: descarga,
            nivelar,
            reproducirArchivo: suena(),
            client,
            sonando: { anunciar: jest.fn(() => jest.fn()) },
            premiarSonido: jest.fn(),
        });
        expect(i.deleteReply).not.toHaveBeenCalled();
        llega();
        await esperar();
        expect(i.deleteReply).toHaveBeenCalledWith(aviso);
    });

    test("un fallo con el audio en caché se dice en privado aunque no hubiera aviso", async () => {
        await directo.preparar("fallo-cache.mp3", { descargar: descarga, nivelar });
        const i = interaccion("snd_mi_p|fallo-cache.mp3");
        await myinstants.manejar(i, {
            descargar: descarga,
            nivelar,
            reproducirArchivo: jest.fn(async () => ({ ok: false, motivo: "Entra en un canal de voz." })),
            client,
            sonando: { anunciar: jest.fn() },
            premiarSonido: jest.fn(),
        });
        expect(i.followUp).toHaveBeenCalledTimes(1);
        expect(i.followUp.mock.calls[0][0]).toMatchObject({ content: "❌ Entra en un canal de voz.", flags: EFIMERO });
    });

    test("si el aviso falló, el fallo se dice con un followUp nuevo", async () => {
        const followUp = jest.fn().mockRejectedValueOnce(new Error("sin red")).mockResolvedValue({});
        const i = interaccion("snd_mi_p|aviso-roto.mp3", { followUp });
        await myinstants.manejar(i, {
            descargar: descarga,
            nivelar,
            reproducirArchivo: jest.fn(async () => ({ ok: false, motivo: "Silencio." })),
            client,
            sonando: { anunciar: jest.fn() },
            premiarSonido: jest.fn(),
        });
        await esperar();
        expect(followUp).toHaveBeenCalledTimes(2);
        expect(followUp.mock.calls[0][0]).toEqual({ content: "⏳ Descargando…", flags: EFIMERO });
        expect(followUp.mock.calls[1][0]).toMatchObject({ content: "❌ Silencio.", flags: EFIMERO });
        expect(i.editReply).not.toHaveBeenCalled();
    });

    test("si el aviso nunca llegó, el fallo se dice en privado igualmente", async () => {
        const followUp = jest.fn(() => new Promise(() => {}));
        const i = interaccion("snd_mi_p|aviso-pendiente.mp3", { followUp });
        await myinstants.manejar(i, {
            descargar: descarga,
            nivelar,
            reproducirArchivo: jest.fn(async () => ({ ok: false, motivo: "Silencio." })),
            client,
            sonando: { anunciar: jest.fn() },
            premiarSonido: jest.fn(),
        });
        expect(followUp).toHaveBeenCalledTimes(2);
        expect(followUp.mock.calls[1][0]).toMatchObject({ content: "❌ Silencio.", flags: EFIMERO });
    });

    test("buscar abre el modal snd_modal_mi y renovar conserva el plazo", async () => {
        const antes = Date.now();
        const i = interaccion("snd_mi_buscar");
        await myinstants.manejar(i, { client });
        const despues = Date.now();
        expect(i.showModal).toHaveBeenCalledTimes(1);
        const modal = i.showModal.mock.calls[0][0].toJSON();
        expect(modal.custom_id).toBe("snd_modal_mi");
        const vence = registro.delCanal("c1").vuelve_en;
        expect(vence).toBeGreaterThanOrEqual(antes + VUELTA_MS);
        expect(vence).toBeLessThanOrEqual(despues + VUELTA_MS);
    });

    test("⭐ Guardar último usa directo.guardarUltimo y responde con su resultado", async () => {
        jest.spyOn(directo, "guardarUltimo").mockReturnValue({ ok: true, nombre: "Bruh" });
        const i = interaccion("snd_mi_guardar");
        await myinstants.manejar(i, { client });
        expect(i.reply.mock.calls[0][0]).toMatchObject({
            content: "⭐ **Bruh** guardado en tus favoritos (⚙️ Opciones → ⭐ Mis favoritos).",
            flags: EFIMERO,
        });
        directo.guardarUltimo.mockReturnValue({ ok: false, motivo: "Primero pulsa un sonido de MyInstants." });
        const vacio = interaccion("snd_mi_guardar");
        await myinstants.manejar(vacio, { client });
        expect(vacio.reply.mock.calls[0][0].content).toBe("Primero pulsa un sonido de MyInstants.");
    });

    test("snd_parar en modo MyInstants renueva el plazo y para los sonidos", async () => {
        const i = interaccion("snd_parar", { admin: true });
        const parar = jest.fn(() => true);
        await require("../src/panelSonidos/enrutador").manejar(client, i, { sonidos: { parar } });
        expect(parar).toHaveBeenCalledWith(G);
        expect(i.deferUpdate).toHaveBeenCalled();
        expect(registro.delCanal("c1").vuelve_en).toBeGreaterThanOrEqual(Date.now() + VUELTA_MS - 1000);
    });

    test("el modal de búsqueda actualiza la vista y devuelve V2", async () => {
        const i = interaccion("snd_modal_mi", { consulta: "gol" });
        const buscar = jest.fn(async () => ({ ok: true, resultados: [{ nombre: "Gol", archivo: "gol.mp3" }] }));
        await myinstants.manejar(i, { client, buscar });
        expect(buscar).toHaveBeenCalledWith("gol", 21);
        expect(registro.delCanal("c1")).toMatchObject({ modo: "myinstants", mi_consulta: "gol", mi_quien: "Ana" });
        expect(i.editReply.mock.calls[0][0].flags).toBe(FLAG_V2);
        expect(i.editReply.mock.calls[0][0].components[0].toJSON().components[0].content).toContain("«gol» · busca Ana");
    });
});
