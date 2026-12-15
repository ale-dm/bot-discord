// 👂 Escuchar en privado en el panel nuevo (#861): selector paginado, audio adjunto V2, sin sonar ni contar y limpieza.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const sonidos = require("../src/systems/sonidos");
const ajustes = require("../src/systems/sonidos/ajustes");
const enrutador = require("../src/panelSonidos/enrutador");
const opcionesEscuchar = require("../src/panelSonidos/opciones/escuchar");
const { COLOR_AZUL, PANEL_ANTIGUO } = require("../src/panelSonidos/constantes");
const { FLAG_V2, SIN_MENCIONES } = require("../src/panelSonidos/v2");
const { contarLimites } = require("./helpers/limitesV2");

const G = "g-op-escuchar";
const OTRO = "g-op-escuchar-otro";
const PRIVADO = FLAG_V2 | MessageFlags.Ephemeral;
const EFIMERO = MessageFlags.Ephemeral;
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const hijos = (payload) => json(payload).components[0].components;
const textos = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 10)
        .map((c) => c.content);
const controles = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 1)
        .flatMap((f) => f.components.filter((c) => c.type === 2 || c.type === 3));
const ids = (payload) => controles(payload).map((c) => c.custom_id);
const botones = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 1)
        .flatMap((f) => f.components.filter((c) => c.type === 2));
const selects = (payload) => controles(payload).filter((c) => c.type === 3);

function interaccion(customId = "", extra = {}) {
    const userId = extra.userId ?? "u1";
    return {
        guildId: extra.guildId === undefined ? G : extra.guildId,
        channelId: "c1",
        customId,
        user: { id: userId, username: "ana", globalName: extra.nombre ?? "Ana" },
        member: {
            id: userId,
            displayName: extra.nombre ?? "Ana",
            roles: { cache: new Set(extra.roles ?? []) },
        },
        values: extra.values ?? [],
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
    };
}

const nuevo = (nombre, archivo = "x.mp3", guildId = G) =>
    db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, ?, 'a', 0)")
        .run(guildId, nombre, archivo).lastInsertRowid;

function escribirAudio(sonidoId) {
    const sonido = sonidos.obtener(G, sonidoId);
    const ruta = sonidos.rutaDe(sonido);
    fs.mkdirSync(path.dirname(ruta), { recursive: true });
    fs.writeFileSync(ruta, Buffer.from("audio"));
    return ruta;
}

function esperarV2(payload) {
    expect(payload.flags).toBe(PRIVADO);
    expect(payload.allowedMentions).toEqual(SIN_MENCIONES);
    expect(payload).not.toHaveProperty("content");
    expect(payload).not.toHaveProperty("embeds");
    expect(json(payload).components[0]).toMatchObject({ type: 17, accent_color: COLOR_AZUL });
    const todos = ids(payload);
    expect(new Set(todos).size).toBe(todos.length);
    expect(todos.every((id) => id.length <= 100)).toBe(true);
}

let anteriorDir;
let dir;
beforeEach(() => {
    anteriorDir = process.env.SONIDOS_DIR;
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "escuchar-v2-"));
    process.env.SONIDOS_DIR = dir;
    for (const guildId of [G, OTRO]) {
        db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(guildId);
        db.prepare("DELETE FROM sonido_roles WHERE sonidoId IN (SELECT id FROM sonidos WHERE guildId = ?)").run(guildId);
    }
});
afterEach(() => {
    if (anteriorDir === undefined) delete process.env.SONIDOS_DIR;
    else process.env.SONIDOS_DIR = anteriorDir;
    fs.rmSync(dir, { recursive: true, force: true });
    jest.restoreAllMocks();
});

describe("vista de Escuchar en privado en V2 (#861)", () => {
    test("sin sonidos usables es un V2 privado de 4 componentes con el texto vacío y Volver", () => {
        const p = opcionesEscuchar.pantallaSelector(G, { id: "u1", roles: { cache: new Set() } });
        esperarV2(p);
        expect(contarLimites(p).componentes).toBe(4);
        expect(p.attachments).toEqual([]);
        expect(textos(p)[0]).toContain("👂 **Escuchar en privado**");
        expect(textos(p)[0]).toContain("Todavía no hay sonidos para escuchar.");
        expect(ids(p)).toEqual(["snd_op_volver"]);
    });

    test("el selector pagina de 25 en 25, cumple límites con nombres de 80 y tiene ids únicos", async () => {
        for (let i = 0; i < 30; i++) nuevo(`${String(i).padStart(2, "0")}-${"x".repeat(77)}`);
        const abrir = interaccion("snd_op_oir");
        await enrutador.manejar({}, abrir);
        const payload = abrir.update.mock.calls[0][0];
        esperarV2(payload);
        expect(payload.attachments).toEqual([]);
        expect(contarLimites(payload).componentes).toBe(10);
        expect(contarLimites(payload).caracteres).toBeLessThanOrEqual(4000);
        expect(contarLimites(payload).caracteresEtiquetas).toBeLessThanOrEqual(4000);
        const selector = selects(payload)[0];
        expect(selector.custom_id).toBe("snd_op_oir_select");
        expect(selector.options).toHaveLength(25);
        expect(selector.options.every((o) => o.label.length <= 100)).toBe(true);
        expect(ids(payload)).toEqual(expect.arrayContaining(["snd_op_oir_p_-1", "snd_op_oir_p_info", "snd_op_oir_p_1"]));

        const pagina = interaccion("snd_op_oir_p_1");
        await enrutador.manejar({}, pagina);
        const payload2 = pagina.update.mock.calls[0][0];
        esperarV2(payload2);
        expect(payload2.attachments).toEqual([]);
        expect(selects(payload2)[0].options).toHaveLength(5);
    });
});

describe("audio de Escuchar en privado en V2 (#861)", () => {
    test("elegir adjunta el audio con FileBuilder, lo sanea y no suena ni cuenta como uso", async () => {
        const id = nuevo("Audio prueba", "x.mp3");
        escribirAudio(id);
        const reproducir = jest.spyOn(sonidos, "reproducir");
        const i = interaccion("snd_op_oir_select", { values: [String(id)] });
        await enrutador.manejar({}, i);
        const payload = i.update.mock.calls[0][0];
        esperarV2(payload);
        expect(textos(payload)[0]).toBe("👂 **Audio prueba**");
        expect(payload.files).toHaveLength(1);
        expect(payload.files[0].name).toBe("Audio-prueba.mp3");
        expect(payload.attachments).toEqual([]);
        const componentes = hijos(payload);
        expect(componentes.find((c) => c.type === 13)).toEqual({
            type: 13,
            file: { url: "attachment://Audio-prueba.mp3" },
        });
        expect(componentes.map((c) => c.type)).toEqual([10, 13, 1, 1]);
        expect(contarLimites(payload).componentes).toBe(7);
        expect(selects(payload)[0].options.find((o) => o.value === String(id)).default).toBe(true);
        expect(reproducir).not.toHaveBeenCalled();
        expect(sonidos.obtener(G, id).reproducciones).toBe(0);
        expect(db.prepare("SELECT COUNT(*) AS n FROM sonido_usos WHERE sonidoId = ?").get(id).n).toBe(0);

        const salir = interaccion("snd_op_volver");
        await enrutador.manejar({}, salir);
        const menu = salir.update.mock.calls[0][0];
        expect(menu.flags).toBe(PRIVADO);
        expect(menu.attachments).toEqual([]);
        expect(menu.files).toBeUndefined();
    });

    test("quita acentos del nombre del adjunto y mantiene el texto que ve la persona", async () => {
        for (const [nombre, archivoEsperado] of [
            ["Bebé", "Bebe.mp3"],
            ["Diciembre (Árabe)", "Diciembre-Arabe.mp3"],
        ]) {
            const id = nuevo(nombre, "x.mp3");
            escribirAudio(id);
            const i = interaccion("snd_op_oir_select", { values: [String(id)] });
            await enrutador.manejar({}, i);
            const payload = i.update.mock.calls[0][0];
            esperarV2(payload);
            expect(payload.files[0].name).toBe(archivoEsperado);
            const componenteFile = hijos(payload).find((c) => c.type === 13);
            expect(componenteFile).toEqual({
                type: 13,
                file: { url: `attachment://${archivoEsperado}` },
            });
            expect(componenteFile.file.url).toBe(`attachment://${payload.files[0].name}`);
            expect(textos(payload)[0]).toBe(`👂 **${nombre}**`);
        }
    });

    test("cambiar de sonido sustituye el adjunto y el selector conserva la página del elegido", async () => {
        const idsCreados = [];
        for (let i = 0; i < 27; i++) {
            const nombre = `Sonido ${String(i).padStart(2, "0")}-${"x".repeat(70)}`;
            idsCreados.push(nuevo(nombre, i === 26 ? "y.ogg" : "x.mp3"));
        }
        escribirAudio(idsCreados[0]);
        escribirAudio(idsCreados[26]);
        const primero = interaccion("snd_op_oir_select", { userId: "u1", values: [String(idsCreados[0])] });
        await enrutador.manejar({}, primero);
        const p1 = primero.update.mock.calls[0][0];
        esperarV2(p1);
        expect(p1.files[0].name.endsWith(".mp3")).toBe(true);
        expect(contarLimites(p1).componentes).toBe(11);
        expect(contarLimites(p1).caracteres).toBeLessThanOrEqual(4000);
        expect(contarLimites(p1).caracteresEtiquetas).toBeLessThanOrEqual(4000);

        // Simula la mutación que hace discord.js sobre attachments al haber files: la siguiente persona no se contamina.
        p1.attachments.push({ id: "0", filename: "Audio-prueba.mp3" });
        const segundo = interaccion("snd_op_oir_select", { userId: "u2", values: [String(idsCreados[26])] });
        await enrutador.manejar({}, segundo);
        const p2 = segundo.update.mock.calls[0][0];
        esperarV2(p2);
        expect(p2.files[0].name.endsWith(".ogg")).toBe(true);
        expect(p2.attachments).toEqual([]);
        expect(p2.attachments).not.toBe(p1.attachments);
        expect(selects(p2)[0].options).toHaveLength(2);

        p2.attachments.push({ id: "0", filename: p2.files[0].name });
        const tercero = interaccion("snd_op_oir_select", { userId: "u3", values: [String(idsCreados[26])] });
        await enrutador.manejar({}, tercero);
        const p3 = tercero.update.mock.calls[0][0];
        expect(p3.attachments).toEqual([]);
        expect(p3.attachments).not.toBe(p1.attachments);
        expect(p3.attachments).not.toBe(p2.attachments);
    });

    test("paginar limpia el adjunto y un sonido sin permiso o inexistente avisa con Volver", async () => {
        const idsCreados = Array.from({ length: 27 }, (_, i) => nuevo(`Sonido ${i}`, "x.mp3"));
        escribirAudio(idsCreados[0]);
        const elegido = interaccion("snd_op_oir_select", { values: [String(idsCreados[0])] });
        await enrutador.manejar({}, elegido);
        expect(elegido.update.mock.calls[0][0].files).toHaveLength(1);
        const pagina = interaccion("snd_op_oir_p_1");
        await enrutador.manejar({}, pagina);
        const payload = pagina.update.mock.calls[0][0];
        esperarV2(payload);
        expect(payload.attachments).toEqual([]);
        expect(payload.files).toBeUndefined();

        const privado = nuevo("Privado");
        escribirAudio(privado);
        ajustes.fijarRoles(privado, ["r1"]);
        const ajeno = nuevo("Ajeno", "x.mp3", OTRO);
        for (const value of [String(privado), String(ajeno), "999999"]) {
            const i = interaccion("snd_op_oir_select", { values: [value] });
            await enrutador.manejar({}, i);
            const p = i.update.mock.calls[0][0];
            esperarV2(p);
            expect(p.attachments).toEqual([]);
            expect(p.files).toBeUndefined();
            expect(contarLimites(p).componentes).toBe(4);
            expect(textos(p)[0]).toContain("🔒 Ese sonido ya no existe o no lo puedes usar.");
            expect(botones(p)[0].custom_id).toBe("snd_op_volver");
        }
    });

    test("si el fichero no se puede leer avisa sin adjuntar; ids desconocidos van a panel antiguo", async () => {
        const roto = nuevo("Roto");
        const i = interaccion("snd_op_oir_select", { values: [String(roto)] });
        await enrutador.manejar({}, i);
        const payload = i.update.mock.calls[0][0];
        esperarV2(payload);
        expect(payload.attachments).toEqual([]);
        expect(payload.files).toBeUndefined();
        expect(textos(payload)[0]).toBe("❌ No pude adjuntar ese sonido.");

        for (const [customId, extra] of [
            ["snd_op_oir_inventado", {}],
            ["snd_op_oir", { guildId: null }],
        ]) {
            const x = interaccion(customId, extra);
            await enrutador.manejar({}, x);
            expect(x.reply.mock.calls[0][0]).toEqual({ content: PANEL_ANTIGUO, flags: EFIMERO });
        }
    });
});
