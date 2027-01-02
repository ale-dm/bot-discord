// 🔊 Sonidos en /paneladmin (subir con formulario y archivo, borrar con un menú) y /voz (el canal que se elige, o el
// tuyo, y si ya está conectado se sale), en V2 por filas (#1367). Los formularios y los menús se simulan: no hay Discord.
const fs = require("fs");
const os = require("os");
const path = require("path");
const db = require("../src/core/db");
const sonidos = require("../src/systems/sonidos");
const presencia = require("../src/systems/presencia");
const admin = require("../src/adminPanel/sonidos");
const sonidosCmd = require("../src/commands/voz/sonidos");
const { texto, botones, titulo } = require("./helpers/v2");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "admin-sonidos-"));
process.env.SONIDOS_DIR = dir;
const G = "g-admin-sonidos";

beforeEach(() => {
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    global.fetch = jest.fn(async () => ({ ok: true, status: 200, arrayBuffer: async () => Buffer.alloc(500, 1).buffer }));
});
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

const boton = (payload, id) => botones(payload).find((b) => b.custom_id === id);

describe("el panel de admin", () => {
    test("sin sonidos: se puede subir, no se puede borrar", () => {
        const p = admin.buildSonidosHome(G);
        expect(boton(p, "paneladmin_sonidos_subir").disabled).toBeFalsy();
        expect(boton(p, "paneladmin_sonidos_borrar").disabled).toBe(true);
        expect(boton(p, "paneladmin_sonidos_probar").disabled).toBe(true);
        expect(boton(p, "paneladmin_sonidos_editar").disabled).toBe(true);
    });

    test("con sonidos, los lista al elegir y deja borrar", async () => {
        db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, 'Risa', 'x.mp3', 'a', 0)").run(G);
        const p = admin.buildSonidosHome(G);
        expect(boton(p, "paneladmin_sonidos_borrar").disabled).toBeFalsy();
        const i = { customId: "paneladmin_sonidos_borrar", guildId: G, update: jest.fn(async () => {}) };
        await admin.handleSonidosButton(i);
        const payload = i.update.mock.calls[0][0];
        expect(texto(payload)).toMatch(/🔊 Risa/);
        expect(boton(payload, `paneladmin_sonidos_borrar_${sonidos.listar(G)[0].id}`)).toBeTruthy();
    });

    test("el formulario de subir pide un nombre y un archivo", () => {
        const modal = admin.modalSubir().toJSON();
        const tipos = modal.components.map((l) => l.component.type);
        expect(tipos).toEqual([4, 19]); // texto y subida de archivo
    });

    test("subir desde el formulario guarda el sonido y lo confirma en privado", async () => {
        const reply = jest.fn(async () => {});
        const interaction = {
            customId: "paneladmin_sonidos_modal_subir",
            guildId: G,
            user: { id: "admin", tag: "admin" },
            fields: {
                getTextInputValue: () => "Aplauso",
                getUploadedFiles: () => ({ first: () => ({ name: "aplauso.mp3", url: "https://cdn/x", size: 500 }) }),
            },
            reply,
        };
        expect(await admin.handleSonidosModal(interaction)).toBe(true);
        expect(texto(reply.mock.calls[0][0])).toContain("✅ Sonido añadido");
        expect(texto(reply.mock.calls[0][0])).toMatch(/\*\*Aplauso\*\* ya sale en \/sonidos/);
        expect(sonidos.listar(G).map((s) => s.nombre)).toEqual(["Aplauso"]);
    });

    test("un formulario sin archivo, o con un formato malo, no guarda nada", async () => {
        const reply = jest.fn(async () => {});
        await admin.handleSonidosModal({
            customId: "paneladmin_sonidos_modal_subir",
            guildId: G,
            user: { id: "admin" },
            fields: { getTextInputValue: () => "Nada", getUploadedFiles: () => null },
            reply,
        });
        expect(texto(reply.mock.calls[0][0])).toContain("❌ No llegó ningún archivo");
        await admin.handleSonidosModal({
            customId: "paneladmin_sonidos_modal_subir",
            guildId: G,
            user: { id: "admin" },
            fields: { getTextInputValue: () => "Texto", getUploadedFiles: () => ({ first: () => ({ name: "t.txt", url: "u", size: 5 }) }) },
            reply,
        });
        expect(titulo(reply.mock.calls[1][0])).toBe("❌ No se pudo subir el sonido");
        expect(texto(reply.mock.calls[1][0])).toContain("Formato no válido");
        expect(sonidos.listar(G)).toEqual([]);
    });

    test("borrar desde el menú quita el sonido", async () => {
        const r = await sonidos.guardar(G, {
            nombre: "Borrame",
            archivo: { nombreArchivo: "b.mp3", url: "u", tamano: 10 },
            userId: "admin",
        });
        const update = jest.fn(async () => {});
        await admin.handleSonidosStringSelect({
            customId: "paneladmin_sonidos_borrar_select",
            guildId: G,
            user: { id: "admin", tag: "admin" },
            values: [String(r.sonido.id)],
            update,
        });
        expect(texto(update.mock.calls[0][0])).toContain("🗑️ Borrado **Borrame**");
        expect(sonidos.listar(G)).toEqual([]);
    });
});

describe("los comandos", () => {
    test("/sonidos ya no tiene opciones de admin: solo abre el panel", () => {
        expect(sonidosCmd.data.options).toHaveLength(0);
    });
});

describe("probar, renombrar y cambiar el archivo desde el panel (#321, #322)", () => {
    const interaccion = (customId, extra = {}) => ({
        customId,
        guildId: G,
        user: { id: "admin", tag: "admin#0001" },
        member: { voice: { channel: null } },
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        ...extra,
    });

    test("▶ Probar aparece con sonidos y lleva a una pantalla con una fila por sonido", async () => {
        const s = (
            await sonidos.guardar(G, {
                nombre: "Trompeta",
                archivo: { nombreArchivo: "t.mp3", url: "u", tamano: 10, fetchFn: global.fetch },
                userId: "admin",
            })
        ).sonido;
        const home = admin.buildSonidosHome(G);
        expect(boton(home, "paneladmin_sonidos_probar").disabled).toBeFalsy();
        const i = interaccion("paneladmin_sonidos_probar");
        expect(await admin.handleSonidosButton(i)).toBe(true);
        const payload = i.update.mock.calls[0][0];
        expect(texto(payload)).toContain("Trompeta");
        expect(boton(payload, `paneladmin_sonidos_probar_${s.id}`).label).toBe("▶ Probar");
    });

    test("probar sin estar en voz avisa en privado y no edita el mensaje ni suena nada", async () => {
        const s = (
            await sonidos.guardar(G, {
                nombre: "Bocina",
                archivo: { nombreArchivo: "b.mp3", url: "u", tamano: 10, fetchFn: global.fetch },
                userId: "admin",
            })
        ).sonido;
        const i = interaccion(`paneladmin_sonidos_probar_${s.id}`);
        const des = jest.spyOn(presencia, "actual").mockReturnValue(null);
        expect(await admin.handleSonidosButton(i)).toBe(true);
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i.update).not.toHaveBeenCalled();
        await new Promise((r) => setImmediate(r));
        expect(titulo(i.followUp.mock.calls[0][0])).toBe("❌ No se pudo probar");
        expect(texto(i.followUp.mock.calls[0][0])).toMatch(/Entra en un canal de voz/);
        expect(i.followUp.mock.calls[0][0].flags & 32768).toBe(32768);
        expect(i.followUp.mock.calls[0][0].allowedMentions).toEqual({ parse: [] });
        des.mockRestore();
    });

    test("renombrar: el botón abre un formulario con el nombre actual y guardar lo cambia", async () => {
        const s = (
            await sonidos.guardar(G, {
                nombre: "Viejo",
                archivo: { nombreArchivo: "v.mp3", url: "u", tamano: 10, fetchFn: global.fetch },
                userId: "admin",
            })
        ).sonido;
        const abrir = interaccion(`paneladmin_sonidos_renombrar_${s.id}`);
        await admin.handleSonidosButton(abrir);
        const json = abrir.showModal.mock.calls[0][0].toJSON();
        expect(json.custom_id).toBe(`paneladmin_sonidos_modal_renombrar_${s.id}`);
        expect(json.components[0].component.value).toBe("Viejo");

        const guardar = interaccion(`paneladmin_sonidos_modal_renombrar_${s.id}`, {
            fields: { getTextInputValue: () => "Nuevo" },
        });
        expect(await admin.handleSonidosModal(guardar)).toBe(true);
        expect(texto(guardar.reply.mock.calls[0][0])).toContain("**Nuevo**");
        expect(sonidos.obtener(G, s.id).nombre).toBe("Nuevo");
    });

    test("editar: el menú lleva a las opciones por filas de cambio", async () => {
        const s = (
            await sonidos.guardar(G, {
                nombre: "Caja",
                archivo: { nombreArchivo: "c.mp3", url: "u", tamano: 10, fetchFn: global.fetch },
                userId: "admin",
            })
        ).sonido;
        const i = interaccion("paneladmin_sonidos_editar_select", { values: [String(s.id)] });
        await admin.handleSonidosStringSelect(i);
        const payload = i.update.mock.calls[0][0];
        const ids = botones(payload).map((b) => b.custom_id);
        expect(ids).toEqual(
            expect.arrayContaining([
                `paneladmin_sonidos_renombrar_${s.id}`,
                `paneladmin_sonidos_archivo_${s.id}`,
                `paneladmin_sonidos_volumen_${s.id}`,
                `paneladmin_sonidos_categoria_${s.id}`,
                `paneladmin_sonidos_roles_${s.id}`,
                "paneladmin_sonidos_editar",
                "paneladmin_sonidos_home",
            ]),
        );
        expect(texto(payload)).toContain("Volumen: **");
        expect(texto(payload)).toContain("Categoría: **");
    });
});
