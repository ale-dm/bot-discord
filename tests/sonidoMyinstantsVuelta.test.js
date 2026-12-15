// 🔎 MyInstants en el panel público (#830): título con búsqueda y persona, vuelta a los 3 minutos, descarga única y
// restauración de los paneles que se quedaron en ese modo al reiniciar.
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const registro = require("../src/systems/sonidos/panelesVivos");
const directo = require("../src/systems/sonidos/directo");
const sonidoPaneles = require("../src/paneles/sonidoPaneles");
const ui = require("../src/paneles/sonidosMyinstants");
const cmd = require("../src/commands/voz/sonidos");
const { pantallaSonidos } = require("../src/paneles/sonidos");

const G = "g-myinstants-vuelta";
const CANAL = "c1";
const resultado = [{ nombre: "Bruh", archivo: "bruh.mp3" }];
const nuevo = (nombre) =>
    db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)").run(G, nombre)
        .lastInsertRowid;
const publico = (pagina = 0, orden = "nombre") => pantallaSonidos(G, pagina, { orden }).components.map((c) => c.toJSON());
const mensaje = (titulo = "🔊 Sonidos", componentes = publico(), id = "m1") => ({
    id,
    embeds: [{ title: titulo }],
    components: componentes,
    edit: jest.fn(async () => {}),
});
const interaccion = (customId, { message, ...extra } = {}) => ({
    customId,
    guildId: G,
    channelId: CANAL,
    user: { id: "ana", username: "Ana" },
    member: { id: "ana", displayName: "Ale", roles: { cache: new Set() } },
    message,
    component: { label: "🔊 Bruh" },
    reply: jest.fn(async () => {}),
    update: jest.fn(async () => {}),
    deferUpdate: jest.fn(async () => {}),
    editReply: jest.fn(async () => {}),
    deleteReply: jest.fn(async () => {}),
    followUp: jest.fn(async () => ({ delete: jest.fn(async () => {}), edit: jest.fn(async () => {}) })),
    fetchReply: jest.fn(async () => message),
    showModal: jest.fn(async () => {}),
    ...extra,
});
const esperar = async () => {
    for (let i = 0; i < 10; i++) await Promise.resolve();
};

beforeAll(() => directo._usarCache(require("fs").mkdtempSync(require("path").join(require("os").tmpdir(), "mi-cache-"))));
afterAll(() => {
    directo._limpiarCache();
    directo._usarCache(null);
});

beforeEach(() => {
    jest.useFakeTimers();
    ui._reiniciar();
    directo._limpiarCache();
    db.prepare("DELETE FROM sonido_paneles WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    guildSettings.setManySettings(G, { "sonidos.directo_apagado": false, "sonidos.directo_roles": "" });
});
afterEach(() => {
    ui._reiniciar();
    jest.useRealTimers();
    jest.restoreAllMocks();
});

test("el título lleva búsqueda y persona, escapeMarkdown y recorte de 256", () => {
    expect(ui.pantallaResultados("0||nombre", resultado, "x", { consulta: "risa", quien: "Ale" }).embeds[0].data.title).toBe(
        "🔎 MyInstants · «risa» · busca Ale",
    );
    const largo = ui.pantallaResultados("0||nombre", [], "x", {
        consulta: `@everyone ${"a".repeat(300)}`,
        quien: `@user ${"b".repeat(300)}`,
    }).embeds[0].data.title;
    expect(largo.length).toBeLessThanOrEqual(256);
    expect(largo).not.toContain("@everyone");
});

test("vuelve solo a los 3 minutos con la página y el orden de antes", async () => {
    for (let i = 0; i < 25; i++) nuevo(`Sonido ${String(i).padStart(2, "0")}`);
    const panel = mensaje("🔊 Sonidos", publico(1, "fecha"));
    registro.sustituir(G, CANAL, panel.id);
    const client = { channels: { fetch: async () => ({ messages: { fetch: async () => panel } }) } };
    const i = interaccion("sonido_mi_abrir|1||fecha", { message: panel });
    await cmd.handleButton(client, i);
    panel.embeds[0].title = "🔎 MyInstants · «populares» · busca Ale";
    await jest.advanceTimersByTimeAsync(ui.VUELTA_MS);
    expect(panel.edit).toHaveBeenCalledTimes(1);
    expect(panel.edit.mock.calls[0][0].embeds[0].data.footer.text).toMatch(/Página 2 de 2 .* más nuevos primero$/);
});

test("cada pulsación reinicia el temporizador y ↩️ Volver lo cancela", async () => {
    for (let i = 0; i < 5; i++) nuevo(`Sonido ${i}`);
    const panel = mensaje("🔊 Sonidos", publico());
    registro.sustituir(G, CANAL, panel.id);
    const client = { channels: { fetch: async () => ({ messages: { fetch: async () => panel } }) } };
    const abrir = interaccion("sonido_mi_abrir|0||nombre", { message: panel });
    await cmd.handleButton(client, abrir);
    panel.embeds[0].title = "🔎 MyInstants · «populares» · busca Ale";
    const pop = interaccion("sonido_mi_pop|0||nombre", { message: panel });
    await jest.advanceTimersByTimeAsync(2 * 60 * 1000);
    await cmd.handleButton(client, pop);
    await jest.advanceTimersByTimeAsync(2 * 60 * 1000);
    expect(panel.edit).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(60 * 1000);
    expect(panel.edit).toHaveBeenCalledTimes(1);

    const volver = interaccion("sonido_mi_volver|0||nombre", { message: panel });
    await cmd.handleButton(client, volver);
    panel.edit.mockClear();
    await jest.advanceTimersByTimeAsync(ui.VUELTA_MS);
    expect(panel.edit).not.toHaveBeenCalled();
});

test("si el panel ya no está en MyInstants, el temporizador no lo pisa", async () => {
    nuevo("Uno");
    const panel = mensaje("🔊 Sonidos", publico());
    registro.sustituir(G, CANAL, panel.id);
    const client = { channels: { fetch: async () => ({ messages: { fetch: async () => panel } }) } };
    await cmd.handleButton(client, interaccion("sonido_mi_abrir|0||nombre", { message: panel }));
    panel.embeds[0].title = "🔊 Sonidos";
    await jest.advanceTimersByTimeAsync(ui.VUELTA_MS);
    expect(panel.edit).not.toHaveBeenCalled();
});

test("si el panel desaparece o lo sustituyen, el temporizador no rompe", async () => {
    nuevo("Uno");
    const panel = mensaje("🔊 Sonidos", publico());
    registro.sustituir(G, CANAL, panel.id);
    const client = { channels: { fetch: async () => ({ messages: { fetch: async () => panel } }) } };
    await cmd.handleButton(client, interaccion("sonido_mi_abrir|0||nombre", { message: panel }));
    registro.sustituir(G, CANAL, "otro");
    await jest.advanceTimersByTimeAsync(ui.VUELTA_MS);
    expect(panel.edit).not.toHaveBeenCalled();

    const roto = {
        channels: {
            fetch: async () => ({
                messages: {
                    fetch: async () => {
                        throw Object.assign(new Error("Unknown Message"), { code: 10008 });
                    },
                },
            }),
        },
    };
    registro.sustituir(G, CANAL, panel.id);
    const otroPanel = mensaje("🔊 Sonidos", publico());
    await cmd.handleButton(roto, interaccion("sonido_mi_abrir|0||nombre", { message: otroPanel }));
    await jest.advanceTimersByTimeAsync(ui.VUELTA_MS);
    expect(registro.delCanal(CANAL)).toBeNull();
});

test("el Volver antiguo de un panel ya en MyInstants sigue funcionando", async () => {
    nuevo("Uno");
    const panel = mensaje("🔎 MyInstants", publico());
    const i = interaccion("sonido_fila|normal|0||fecha", { message: panel });
    await cmd.handleButton({}, i);
    expect(i.reply).not.toHaveBeenCalled();
    expect(i.update).toHaveBeenCalled();
    expect(i.update.mock.calls[0][0].embeds[0].data.footer.text).toMatch(/más nuevos primero$/);
});

test("al arrancar se restauran los paneles que quedaron en MyInstants", async () => {
    for (let i = 0; i < 25; i++) nuevo(`Sonido ${String(i).padStart(2, "0")}`);
    const panel = mensaje(
        "🔎 MyInstants · «populares» · busca Ale",
        ui.pantallaResultados("1||fecha", resultado, "Populares").components.map((c) => c.toJSON()),
    );
    registro.sustituir(G, CANAL, panel.id);
    const client = { channels: { fetch: async () => ({ messages: { fetch: async () => panel } }) } };
    await sonidoPaneles.restaurarMyInstants(client);
    expect(panel.edit).toHaveBeenCalledTimes(1);
    expect(panel.edit.mock.calls[0][0].embeds[0].data.footer.text).toMatch(/Página 2 de 2 .* más nuevos primero$/);
});

test("dos personas pulsando el mismo resultado descargan una sola vez y el aviso se borra al sonar", async () => {
    const aviso = { delete: jest.fn(async () => {}), edit: jest.fn(async () => {}) };
    let empezar;
    const reproducirArchivo = jest.fn(
        (g, c, voz, deps) =>
            new Promise((resolve) => {
                empezar = () => {
                    deps.alEmpezar();
                    resolve({ ok: true });
                };
            }),
    );
    const panel = mensaje(
        ui.TITULO,
        ui.pantallaResultados("0||nombre", resultado, "Populares").components.map((c) => c.toJSON()),
    );
    const uno = interaccion("sonido_mi_p|bruh.mp3", { message: panel, followUp: jest.fn(async () => aviso) });
    const primera = ui.manejar(uno, {
        descargar: async () => ({ ok: true, datos: Buffer.from("x") }),
        nivelar: async (d) => d,
        reproducirArchivo,
    });
    await esperar();
    const dos = interaccion("sonido_mi_p|bruh.mp3", { message: panel });
    await ui.manejar(dos, { descargar: async () => ({ ok: true, datos: Buffer.from("x") }), nivelar: async (d) => d, reproducirArchivo });
    expect(reproducirArchivo).toHaveBeenCalledTimes(1);
    expect(dos.reply.mock.calls[0][0].content).toBe("⏳ Ya se está descargando");
    expect(uno.followUp.mock.calls[0][0].content).toBe("⏳ Descargando…");
    expect(typeof empezar).toBe("function");
    expect(() => empezar()).not.toThrow();
    await primera;
    expect(uno.deleteReply).toHaveBeenCalledWith(aviso);
});

test("si deferUpdate falla, la clave de descarga se libera y se puede reintentar", async () => {
    const panel = mensaje(
        ui.TITULO,
        ui.pantallaResultados("0||nombre", resultado, "Populares").components.map((c) => c.toJSON()),
    );
    const reproducirArchivo = jest.fn(async () => ({ ok: true }));
    const falla = interaccion("sonido_mi_p|bruh.mp3", {
        message: panel,
        deferUpdate: jest.fn(async () => {
            throw new Error("interacción caducada");
        }),
    });
    await ui.manejar(falla, {
        descargar: async () => ({ ok: true, datos: Buffer.from("x") }),
        nivelar: async (d) => d,
        reproducirArchivo,
    });
    expect(reproducirArchivo).not.toHaveBeenCalled();
    const reintento = interaccion("sonido_mi_p|bruh.mp3", { message: panel });
    await ui.manejar(reintento, {
        descargar: async () => ({ ok: true, datos: Buffer.from("x") }),
        nivelar: async (d) => d,
        reproducirArchivo,
    });
    expect(reintento.reply).not.toHaveBeenCalled();
    expect(reproducirArchivo).toHaveBeenCalledTimes(1);
});

describe("pulsar un sonido de MyInstants: caché y aviso (#864)", () => {
    const panel = () =>
        mensaje(
            ui.TITULO,
            ui.pantallaResultados("0||nombre", resultado, "Populares").components.map((c) => c.toJSON()),
        );
    const bajada = { descargar: jest.fn(async () => ({ ok: true, datos: Buffer.from("x") })), nivelar: async (d) => d };
    const suena = () => jest.fn(async (g, c, voz, deps) => (deps.alEmpezar(), { ok: true }));

    test("con el audio en caché suena sin avisar: ni followUp ni borrar nada", async () => {
        const deps = { ...bajada, reproducirArchivo: suena() };
        await directo.preparar("bruh.mp3", deps);
        expect(directo.enCache("bruh.mp3")).toBe(true);
        const i = interaccion("sonido_mi_p|bruh.mp3", { message: panel() });
        await ui.manejar(i, deps);
        expect(i.followUp).not.toHaveBeenCalled();
        expect(i.deleteReply).not.toHaveBeenCalled();
        expect(deps.reproducirArchivo).toHaveBeenCalledTimes(1);
    });

    test("sin caché, la descarga empieza aunque el aviso no llegue nunca", async () => {
        const descargar = jest.fn(async () => ({ ok: true, datos: Buffer.from("x") }));
        const deps = { descargar, nivelar: async (d) => d, reproducirArchivo: suena() };
        const i = interaccion("sonido_mi_p|bruh.mp3", { message: panel(), followUp: jest.fn(() => new Promise(() => {})) });
        await ui.manejar(i, deps);
        expect(i.followUp.mock.calls[0][0].content).toBe("⏳ Descargando…");
        expect(descargar).toHaveBeenCalledTimes(1);
        expect(deps.reproducirArchivo).toHaveBeenCalledTimes(1);
    });

    test("el aviso que llega tarde, cuando el sonido ya suena, se borra igualmente", async () => {
        const aviso = { id: "a1" };
        let llega;
        const i = interaccion("sonido_mi_p|bruh.mp3", {
            message: panel(),
            followUp: jest.fn(() => new Promise((resolve) => (llega = () => resolve(aviso)))),
        });
        await ui.manejar(i, { ...bajada, reproducirArchivo: suena() });
        expect(i.deleteReply).not.toHaveBeenCalled();
        llega();
        await esperar();
        expect(i.deleteReply).toHaveBeenCalledWith(aviso);
    });

    test("un fallo con el audio en caché se dice en privado aunque no hubiera aviso", async () => {
        const deps = { ...bajada, reproducirArchivo: jest.fn(async () => ({ ok: false, motivo: "Entra en un canal de voz." })) };
        await directo.preparar("bruh.mp3", deps);
        const i = interaccion("sonido_mi_p|bruh.mp3", { message: panel() });
        await ui.manejar(i, deps);
        expect(i.followUp).toHaveBeenCalledTimes(1);
        expect(i.followUp.mock.calls[0][0].content).toBe("❌ Entra en un canal de voz.");
    });

    test("si el aviso no llegó (su followUp falló), el fallo se dice con un followUp nuevo", async () => {
        const deps = { ...bajada, reproducirArchivo: jest.fn(async () => ({ ok: false, motivo: "Silencio." })) };
        const followUp = jest.fn().mockRejectedValueOnce(new Error("sin red")).mockResolvedValue({});
        const i = interaccion("sonido_mi_p|bruh.mp3", { message: panel(), followUp });
        await ui.manejar(i, deps);
        await esperar();
        expect(followUp).toHaveBeenCalledTimes(2);
        expect(followUp.mock.calls[0][0].content).toBe("⏳ Descargando…");
        expect(followUp.mock.calls[1][0].content).toBe("❌ Silencio.");
        expect(i.editReply).not.toHaveBeenCalled();
    });

    test("si el aviso no llegó y todo va bien, no se manda nada más ni se borra nada", async () => {
        const deps = { ...bajada, reproducirArchivo: suena() };
        const followUp = jest.fn().mockRejectedValueOnce(new Error("sin red"));
        const i = interaccion("sonido_mi_p|bruh.mp3", { message: panel(), followUp });
        await ui.manejar(i, deps);
        await esperar();
        expect(followUp).toHaveBeenCalledTimes(1);
        expect(i.deleteReply).not.toHaveBeenCalled();
    });

    test("un fallo sin caché edita el aviso en vez de abrir otro mensaje", async () => {
        const aviso = { id: "a1" };
        const deps = { ...bajada, reproducirArchivo: jest.fn(async () => ({ ok: false, motivo: "Silencio." })) };
        const i = interaccion("sonido_mi_p|bruh.mp3", { message: panel(), followUp: jest.fn(async () => aviso) });
        await ui.manejar(i, deps);
        await esperar();
        expect(i.followUp).toHaveBeenCalledTimes(1);
        expect(i.editReply).toHaveBeenCalledWith({ content: "❌ Silencio.", message: aviso });
    });
});
