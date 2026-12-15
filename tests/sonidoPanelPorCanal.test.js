// 🔊 Un panel por canal, que se repinta solo (#766, #648).
const db = require("../src/core/db");
const sonidoPaneles = require("../src/paneles/sonidoPaneles");
const registro = require("../src/systems/sonidos/panelesVivos");
const sonidos = require("../src/systems/sonidos");
const ajustes = require("../src/systems/sonidos/ajustes");
const { cambios } = require("../src/systems/sonidos/cambios");
const { pantallaSonidos } = require("../src/paneles/sonidos");

const G = "guild-paneles";

const publicacion = (mensajeId, borrar = jest.fn(async () => {}), flags) => ({
    guildId: G,
    fetchReply: jest.fn(async () => ({ id: mensajeId, channelId: "c1", flags })),
    channel: { messages: { delete: borrar } },
});
const nuevo = (nombre) =>
    db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)").run(G, nombre)
        .lastInsertRowid;

describe("un panel de sonidos por canal (#766)", () => {
    beforeEach(() => {
        db.prepare("DELETE FROM sonido_paneles").run();
        db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
        cambios.removeAllListeners();
    });
    afterEach(() => jest.useRealTimers());

    test("al publicar uno se borra el anterior de ese canal", async () => {
        const borrar = jest.fn(async () => {});
        await sonidoPaneles.publicado(publicacion("m1", borrar));
        expect(borrar).not.toHaveBeenCalled();
        await sonidoPaneles.publicado(publicacion("m2", borrar));
        expect(borrar).toHaveBeenCalledWith("m1");
        expect(registro.delServidor(G)).toEqual([{ canalId: "c1", mensajeId: "m2" }]);
    });

    test("una respuesta privada no cuenta como panel del canal", async () => {
        await sonidoPaneles.publicado(publicacion("m1", undefined, { has: () => true }));
        expect(registro.delServidor(G)).toEqual([]);
    });

    test("al repintar aparece el sonido nuevo y se conserva la vista del panel", async () => {
        for (let i = 0; i < 25; i++) nuevo(`Sonido ${String(i).padStart(2, "0")}`);
        const viejo = pantallaSonidos(G, 1, { orden: "nombre" });
        const mensaje = { components: viejo.components.map((c) => c.toJSON()), edit: jest.fn(async () => {}) };
        registro.sustituir(G, "c1", "m1");
        nuevo("Zumbido recién subido");
        const client = { channels: { fetch: async () => ({ messages: { fetch: async () => mensaje } }) } };
        await sonidoPaneles.actualizar(client, G);
        const pintado = mensaje.edit.mock.calls[0][0];
        const etiquetas = pintado.components.flatMap((f) => f.components.map((b) => b.data.label));
        expect(etiquetas).toContain("🔊 Zumbido recién subido");
        expect(etiquetas).toContain("⚙️ Opciones");
        expect(pintado.embeds[0].data.footer.text).toMatch(/Página 2 de 2 .* por nombre$/);
    });

    test("la vista del canal se lee y se repinta con la que pida el menú privado (#829)", async () => {
        for (let i = 0; i < 25; i++) nuevo(`Sonido ${String(i).padStart(2, "0")}`);
        const viejo = pantallaSonidos(G, 0, { orden: "nombre" });
        const mensaje = { components: viejo.components.map((c) => c.toJSON()), edit: jest.fn(async () => {}) };
        const client = { channels: { fetch: async () => ({ messages: { fetch: async () => mensaje } }) } };
        registro.sustituir(G, "c1", "m1");
        expect(await sonidoPaneles.vistaDe(client, "c1")).toEqual({ pagina: 0, categoria: "", orden: "nombre" });
        expect(await sonidoPaneles.repintar(client, G, "c1", { pagina: 1, orden: "fecha" })).toBe(true);
        expect(mensaje.edit.mock.calls[0][0].embeds[0].data.footer.text).toMatch(/Página 2 de 2 .* más nuevos primero$/);
    });

    test("repintar no toca el panel si está enseñando MyInstants (#829)", async () => {
        const mensaje = { embeds: [{ title: "🔎 MyInstants" }], components: [], edit: jest.fn(async () => {}) };
        const client = { channels: { fetch: async () => ({ messages: { fetch: async () => mensaje } }) } };
        registro.sustituir(G, "c1", "m1");
        expect(await sonidoPaneles.repintar(client, G, "c1", { pagina: 1, orden: "fecha" })).toBe(false);
        expect(await sonidoPaneles.esPanelMyInstants(client, "c1")).toBe(true);
        expect(mensaje.edit).not.toHaveBeenCalled();
    });

    test("un panel borrado se olvida sin error", async () => {
        registro.sustituir(G, "c1", "m1");
        const sinMensaje = async () => {
            throw Object.assign(new Error("Unknown Message"), { code: 10008 });
        };
        await sonidoPaneles.actualizar({ channels: { fetch: async () => ({ messages: { fetch: sinMensaje } }) } }, G);
        expect(registro.delServidor(G)).toEqual([]);
    });

    test("subir, renombrar, cambiar categoría o roles y borrar avisan de que hay que repintar", () => {
        const oido = jest.fn();
        cambios.on("cambio", oido);
        const id = nuevo("Uno");
        sonidos.renombrar(G, id, "Dos");
        ajustes.fijarCategoria(G, id, "memes");
        ajustes.fijarRoles(id, ["r1"]);
        sonidos.borrar(G, id);
        expect(oido.mock.calls).toEqual([[G], [G], [G], [G]]);
    });

    test("varios cambios seguidos se pintan una vez", async () => {
        jest.useFakeTimers();
        registro.sustituir(G, "c1", "m1");
        const fetch = jest.fn(async () => ({ messages: { fetch: async () => ({ components: [], edit: async () => {} }) } }));
        sonidoPaneles.conectar({ channels: { fetch } });
        for (let i = 0; i < 3; i++) cambios.emit("cambio", G);
        await jest.advanceTimersByTimeAsync(1000);
        // Una lectura al arrancar para restaurar y otra al vencer el agrupado de cambios.
        expect(fetch).toHaveBeenCalledTimes(2);
    });
});
