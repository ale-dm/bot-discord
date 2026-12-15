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

test("dos personas pulsando el mismo resultado mientras se descarga: una sola descarga y la segunda se ignora en silencio", async () => {
    let terminaDescarga;
    const descargar = jest.fn(() => new Promise((resolve) => (terminaDescarga = () => resolve({ ok: true, datos: Buffer.from("x") }))));
    const reproducirArchivo = jest.fn(async (g, c, voz, deps) => (deps.alEmpezar(), { ok: true }));
    const deps = { descargar, nivelar: async (d) => d, reproducirArchivo };
    const panel = mensaje(
        ui.TITULO,
        ui.pantallaResultados("0||nombre", resultado, "Populares").components.map((c) => c.toJSON()),
    );
    const uno = interaccion("sonido_mi_p|bruh.mp3", { message: panel });
    const primera = ui.manejar(uno, deps);
    await esperar();
    const dos = interaccion("sonido_mi_p|bruh.mp3", { message: panel });
    await ui.manejar(dos, deps);
    expect(dos.deferUpdate).toHaveBeenCalledTimes(1);
    expect(dos.reply).not.toHaveBeenCalled();
    expect(dos.followUp).not.toHaveBeenCalled();
    expect(descargar).toHaveBeenCalledTimes(1);
    terminaDescarga();
    await primera;
    expect(reproducirArchivo).toHaveBeenCalledTimes(1);
    expect(uno.followUp).not.toHaveBeenCalled();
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

describe("pulsar un sonido de MyInstants: sin aviso y sin bloqueo mientras suena (#874)", () => {
    const panel = () =>
        mensaje(
            ui.TITULO,
            ui.pantallaResultados("0||nombre", resultado, "Populares").components.map((c) => c.toJSON()),
        );
    const bajada = { descargar: jest.fn(async () => ({ ok: true, datos: Buffer.from("x") })), nivelar: async (d) => d };
    const suena = () => jest.fn(async (g, c, voz, deps) => (deps.alEmpezar(), { ok: true }));

    test("con el audio en caché suena sin decir nada", async () => {
        const deps = { ...bajada, reproducirArchivo: suena() };
        await directo.preparar("bruh.mp3", deps);
        const i = interaccion("sonido_mi_p|bruh.mp3", { message: panel() });
        await ui.manejar(i, deps);
        expect(i.followUp).not.toHaveBeenCalled();
        expect(i.reply).not.toHaveBeenCalled();
        expect(deps.reproducirArchivo).toHaveBeenCalledTimes(1);
    });

    test("sin caché descarga y suena sin decir «Descargando…» ni nada", async () => {
        const descargar = jest.fn(async () => ({ ok: true, datos: Buffer.from("x") }));
        const deps = { descargar, nivelar: async (d) => d, reproducirArchivo: suena() };
        const i = interaccion("sonido_mi_p|bruh.mp3", { message: panel() });
        await ui.manejar(i, deps);
        expect(descargar).toHaveBeenCalledTimes(1);
        expect(deps.reproducirArchivo).toHaveBeenCalledTimes(1);
        expect(i.followUp).not.toHaveBeenCalled();
        expect(i.editReply).not.toHaveBeenCalled();
        expect(i.deleteReply).not.toHaveBeenCalled();
    });

    test("un fallo se dice en privado, con o sin el audio en caché", async () => {
        const deps = { ...bajada, reproducirArchivo: jest.fn(async () => ({ ok: false, motivo: "Entra en un canal de voz." })) };
        const sinCache = interaccion("sonido_mi_p|bruh.mp3", { message: panel() });
        await ui.manejar(sinCache, deps);
        await esperar();
        expect(sinCache.followUp).toHaveBeenCalledTimes(1);
        expect(sinCache.followUp.mock.calls[0][0].content).toBe("❌ Entra en un canal de voz.");
        expect(directo.enCache("bruh.mp3")).toBe(true);
        const conCache = interaccion("sonido_mi_p|bruh.mp3", { message: panel() });
        await ui.manejar(conCache, deps);
        await esperar();
        expect(conCache.followUp).toHaveBeenCalledTimes(1);
        expect(conCache.followUp.mock.calls[0][0].content).toBe("❌ Entra en un canal de voz.");
    });

    test("si el fallo no se puede decir (su followUp falla), no rompe", async () => {
        const deps = { ...bajada, reproducirArchivo: jest.fn(async () => ({ ok: false, motivo: "Silencio." })) };
        const i = interaccion("sonido_mi_p|bruh.mp3", { message: panel(), followUp: jest.fn().mockRejectedValue(new Error("sin red")) });
        await expect(ui.manejar(i, deps)).resolves.not.toThrow();
        await esperar();
        expect(i.followUp).toHaveBeenCalledTimes(1);
    });

    test("el bloqueo se suelta al empezar a sonar: pulsarlo mientras suena lo reinicia en vez de decir que descarga", async () => {
        const acaban = [];
        const reproducirArchivo = jest.fn(
            (g, c, voz, deps) =>
                new Promise((resolve) => {
                    deps.alEmpezar();
                    acaban.push(() => resolve({ ok: true }));
                }),
        );
        const deps = { ...bajada, reproducirArchivo };
        const uno = interaccion("sonido_mi_p|bruh.mp3", { message: panel() });
        const primera = ui.manejar(uno, deps);
        await esperar();
        const dos = interaccion("sonido_mi_p|bruh.mp3", { message: panel() });
        const segunda = ui.manejar(dos, deps);
        await esperar();
        expect(reproducirArchivo).toHaveBeenCalledTimes(2);
        expect(dos.reply).not.toHaveBeenCalled();
        expect(dos.followUp).not.toHaveBeenCalled();
        acaban.forEach((f) => f());
        await Promise.all([primera, segunda]);
    });

    test("el bloqueo se suelta al fallar: se puede reintentar enseguida", async () => {
        const reproducirArchivo = jest.fn().mockResolvedValueOnce({ ok: false, motivo: "Silencio." }).mockImplementation(suena());
        const deps = { ...bajada, reproducirArchivo };
        await ui.manejar(interaccion("sonido_mi_p|bruh.mp3", { message: panel() }), deps);
        const reintento = interaccion("sonido_mi_p|bruh.mp3", { message: panel() });
        await ui.manejar(reintento, deps);
        expect(reproducirArchivo).toHaveBeenCalledTimes(2);
        expect(reintento.followUp).not.toHaveBeenCalled();
    });

    test("al acabar el primer sonido no se suelta el bloqueo de otra pulsación que sigue descargando", async () => {
        let acaba;
        const reproducirArchivo = jest
            .fn()
            .mockImplementationOnce(
                (g, c, voz, deps) =>
                    new Promise((resolve) => {
                        deps.alEmpezar();
                        acaba = () => resolve({ ok: true });
                    }),
            )
            .mockImplementation(suena());
        const deps = { ...bajada, reproducirArchivo };
        const primera = ui.manejar(interaccion("sonido_mi_p|bruh.mp3", { message: panel() }), deps);
        await esperar();
        let terminaDescarga;
        const lenta = {
            descargar: () => new Promise((r) => (terminaDescarga = () => r({ ok: true, datos: Buffer.from("y") }))),
            nivelar: async (d) => d,
        };
        directo._limpiarCache();
        const segunda = ui.manejar(interaccion("sonido_mi_p|bruh.mp3", { message: panel() }), { ...lenta, reproducirArchivo });
        await esperar();
        acaba();
        await primera;
        const tercera = interaccion("sonido_mi_p|bruh.mp3", { message: panel() });
        await ui.manejar(tercera, deps);
        // La segunda sigue descargando y es suya: acabar la primera no le quita el bloqueo, así que la tercera se ignora.
        expect(tercera.deferUpdate).toHaveBeenCalledTimes(1);
        expect(tercera.reply).not.toHaveBeenCalled();
        expect(reproducirArchivo).toHaveBeenCalledTimes(1);
        terminaDescarga();
        await segunda;
        expect(reproducirArchivo).toHaveBeenCalledTimes(2);
    });
});
