// 🕘 Historial en ⚙️ Opciones (#758): últimos 10 lanzados por personas, quién y cuándo, y relanzar en privado.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { ButtonStyle, ComponentType, MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const sonidos = require("../src/systems/sonidos");
const ajustes = require("../src/systems/sonidos/ajustes");
const directo = require("../src/systems/sonidos/directo");
const sonando = require("../src/systems/sonidos/sonando");
const enrutador = require("../src/panelSonidos/enrutador");
const historial = require("../src/panelSonidos/opciones/historial");
const myinstantsPanel = require("../src/panelSonidos/myinstants");
const { pantallaMenu } = require("../src/panelSonidos/opciones/menu");
const { COLOR_AZUL, PANEL_ANTIGUO } = require("../src/panelSonidos/constantes");
const { FLAG_V2, SIN_MENCIONES } = require("../src/panelSonidos/v2");
const { contarLimites } = require("./helpers/limitesV2");

const G = "g-op-historial";
const OTRO = "g-op-historial-otro";
const PRIVADO = FLAG_V2 | MessageFlags.Ephemeral;
const EFIMERO = MessageFlags.Ephemeral;
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const hijos = (payload) => json(payload).components[0].components;
const textos = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 10)
        .map((c) => c.content);
const botones = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 1)
        .flatMap((f) => f.components.filter((c) => c.type === 2));
const ids = (payload) => botones(payload).map((b) => b.custom_id);

function interaccion(customId = "", extra = {}) {
    const userId = extra.userId ?? "u1";
    const permisos = extra.permisos ?? { has: () => false };
    return {
        guildId: extra.guildId === undefined ? G : extra.guildId,
        channelId: "c1",
        customId,
        user: { id: userId, username: "ana", globalName: extra.nombre ?? "Ana" },
        member: {
            id: userId,
            displayName: extra.nombre ?? "Ana",
            voice: { channel: extra.voz ? { id: extra.voz } : null },
            roles: { cache: new Set(extra.roles ?? []), permissions: permisos },
        },
        memberPermissions: permisos,
        guild: { members: { me: { voice: { channelId: null } } } },
        message: { id: "m1" },
        values: extra.values ?? [],
        component: { label: extra.label ?? "🔊 A uno" },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
    };
}

function nuevo(guildId = G, nombre = "Bocina") {
    return db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)")
        .run(guildId, nombre).lastInsertRowid;
}

function esperarV2(payload) {
    expect(payload.flags).toBe(PRIVADO);
    expect(payload.allowedMentions).toEqual(SIN_MENCIONES);
    expect(payload).not.toHaveProperty("content");
    expect(payload).not.toHaveProperty("embeds");
    expect(json(payload).components[0]).toMatchObject({ type: ComponentType.Container, accent_color: COLOR_AZUL });
    const todos = ids(payload);
    expect(new Set(todos).size).toBe(todos.length);
    expect(todos.every((id) => id.length <= 100)).toBe(true);
    expect(contarLimites(payload).componentes).toBeLessThanOrEqual(40);
    expect(contarLimites(payload).caracteres).toBeLessThanOrEqual(4000);
    expect(contarLimites(payload).caracteresEtiquetas).toBeLessThanOrEqual(4000);
}

let cacheDir;
beforeAll(() => {
    cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "hist-v2-cache-"));
});
beforeEach(() => {
    sonando._reiniciar();
    myinstantsPanel._reiniciar();
    directo._usarCache(cacheDir);
    fs.rmSync(cacheDir, { recursive: true, force: true });
    fs.mkdirSync(cacheDir, { recursive: true });
    for (const guildId of [G, OTRO]) {
        db.prepare("DELETE FROM sonido_roles WHERE sonidoId IN (SELECT id FROM sonidos WHERE guildId = ?)").run(guildId);
        db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(guildId);
    }
    guildSettings.setManySettings(G, { "sonidos.directo_apagado": false, "sonidos.directo_roles": "" });
});
afterEach(() => {
    myinstantsPanel._reiniciar();
    jest.restoreAllMocks();
});
afterAll(() => {
    directo._usarCache(null);
    fs.rmSync(cacheDir, { recursive: true, force: true });
});

describe("historial de sonidos en memoria (#758)", () => {
    test("guarda los anuncios por servidor, del más reciente al más antiguo, con quién y cuándo, y como mucho 10", () => {
        jest.spyOn(Date, "now").mockReturnValueOnce(1000).mockReturnValueOnce(2000).mockReturnValue(3000);
        sonando.anunciar({ guildId: G, sonidoId: 1, nombre: "Uno", quien: "Ana" })();
        sonando.anunciar({ guildId: OTRO, sonidoId: 2, nombre: "Ajeno", quien: "Luis" })();
        sonando.anunciar({ guildId: G, sonidoId: "mi:x.mp3", nombre: "Dos", quien: "Bea" })();
        expect(sonando.historial(G)).toEqual([
            expect.objectContaining({ sonidoId: "mi:x.mp3", nombre: "Dos", quien: "Bea", cuando: 3000 }),
            expect.objectContaining({ sonidoId: 1, nombre: "Uno", quien: "Ana", cuando: 1000 }),
        ]);
        expect(sonando.historial(OTRO)).toEqual([expect.objectContaining({ nombre: "Ajeno", quien: "Luis" })]);
        expect(sonando.historial("g-desconocido")).toEqual([]);
        expect(sonando.ultimo(G).nombre).toBe("Dos");

        for (let i = 0; i < 15; i++) sonando.anunciar({ guildId: G, sonidoId: i, nombre: `S${i}`, quien: "Ana" })();
        const lista = sonando.historial(G);
        expect(lista).toHaveLength(sonando.HISTORIAL_MAX);
        expect(lista[0].nombre).toBe("S14");
        expect(lista.at(-1).nombre).toBe("S5");
        sonando._reiniciar();
        expect(sonando.historial(G)).toEqual([]);
    });
});

describe("pantalla de 🕘 Historial (#758)", () => {
    test("vacío dice que todavía no ha sonado nada y deja volver", () => {
        const p = historial.pantallaHistorial(G);
        esperarV2(p);
        expect(p.attachments).toEqual([]);
        expect(textos(p).join("\n")).toContain("Todavía no ha sonado ningún sonido");
        expect(ids(p)).toEqual(["snd_op_volver"]);
        expect(botones(p)[0].style).toBe(ButtonStyle.Primary);
        expect(botones(p)[0].label).toBe("↩️ Volver");
    });

    test("cada entrada enseña nombre, quién y cuándo; servidor y MyInstants llevan botón y Decir o YouTube no", () => {
        jest.spyOn(Date, "now").mockReturnValue(1_700_000_000_000);
        sonando.anunciar({ guildId: G, sonidoId: 12, nombre: "*Gong* <@123>", quien: "@everyone Ana" })();
        sonando.anunciar({ guildId: G, sonidoId: "mi:a1.mp3", nombre: "Bruh", quien: "Bea" })();
        sonando.anunciar({ guildId: G, sonidoId: null, nombre: "🗣️ «hola»", quien: "Luis" })();
        sonando.anunciar({ guildId: G, sonidoId: "suelto:u1", nombre: "De YouTube", quien: "Carla" })();
        const p = historial.pantallaHistorial(G);
        esperarV2(p);
        const cuerpo = textos(p)[1];
        expect(cuerpo).toContain("De YouTube");
        expect(cuerpo).toContain("Carla");
        expect(cuerpo).toContain("Bruh");
        expect(cuerpo).toContain("Bea");
        expect(cuerpo).toContain("🗣️ «hola»");
        expect(cuerpo).toContain(`<t:${1_700_000_000}:R>`);
        expect(cuerpo).not.toContain("<@123>");
        expect(cuerpo).not.toContain("@everyone");
        expect(cuerpo).toContain("\\*Gong\\*");

        const relanzables = sonando.historial(G).filter((e) => historial.tipoDe(e.sonidoId));
        expect(ids(p)).toEqual([`snd_op_hist_p_${relanzables[0].clave}`, `snd_op_hist_p_${relanzables[1].clave}`, "snd_op_volver"]);
        expect(botones(p).map((b) => b.label)).toEqual(["🔊 Bruh", "🔊 \\*Gong\\*", "↩️ Volver"]);
    });

    test("el peor caso con 10 lanzables y nombres largos cumple los límites V2", () => {
        for (let i = 0; i < 10; i++) {
            sonando.anunciar({
                guildId: G,
                sonidoId: `mi:s${i}.mp3`,
                nombre: `${i}-${"ñ".repeat(120)}`,
                quien: "Quien ".repeat(20),
            })();
        }
        const p = historial.pantallaHistorial(G);
        esperarV2(p);
        expect(botones(p).filter((b) => b.custom_id.startsWith("snd_op_hist_p_"))).toHaveLength(10);
        const filas = hijos(p).filter((c) => c.type === 1);
        expect(filas.every((f) => f.components.length <= 5)).toBe(true);
        expect(botones(p).every((b) => b.label.length <= 80)).toBe(true);
    });
});

describe("acciones de 🕘 Historial (#758)", () => {
    test("el menú tiene el botón Historial y abre la pantalla privada en V2", async () => {
        const menu = pantallaMenu(
            G,
            { vista: {} },
            { ajustes: { categorias: () => [] }, presencia: { actual: () => null }, sonidos: { volumenGeneral: () => 1 } },
        );
        expect(ids(menu)).toContain("snd_op_hist");
        expect(botones(menu).find((b) => b.custom_id === "snd_op_hist").label).toBe("🕘 Historial");

        sonando.anunciar({ guildId: G, sonidoId: 1, nombre: "Uno", quien: "Ana" })();
        const i = interaccion("snd_op_hist");
        await enrutador.manejar({}, i);
        const p = i.update.mock.calls[0][0];
        esperarV2(p);
        expect(textos(p)[0]).toContain("Historial");
        expect(ids(p)).toContain("snd_op_volver");
    });

    test("relanzar un sonido del servidor desde la pantalla privada suena con las reglas de pulsar", async () => {
        const id = nuevo();
        sonando.anunciar({ guildId: G, sonidoId: id, nombre: "Bocina", quien: "Ana" })();
        const clave = sonando.historial(G)[0].clave;
        const fin = jest.fn();
        const anunciar = jest.fn(() => fin);
        const reproducir = jest.fn(async (guildId, canal, sonido, deps) => {
            deps.alEmpezar();
            return { ok: true };
        });
        const i = interaccion(`snd_op_hist_p_${clave}`, { voz: "voz-1" });
        await enrutador.manejar({}, i, {
            sonidos: { obtener: sonidos.obtener, reproducir },
            sonando: { anunciar },
            premiarSonido: jest.fn(),
        });
        expect(i.deferUpdate).toHaveBeenCalled();
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.followUp).not.toHaveBeenCalled();
        expect(reproducir).toHaveBeenCalledWith(
            G,
            { id: "voz-1" },
            expect.objectContaining({ id, nombre: "Bocina" }),
            expect.objectContaining({ userId: "u1" }),
        );
        expect(anunciar).toHaveBeenCalledWith({ guildId: G, sonidoId: id, nombre: "Bocina", quien: "Ana" });
        expect(fin).toHaveBeenCalled();
    });

    test("relanzar respeta los roles y, si el sonido se borró, lo dice en privado", async () => {
        const id = nuevo();
        ajustes.fijarRoles(id, ["r1"]);
        sonando.anunciar({ guildId: G, sonidoId: id, nombre: "Bocina", quien: "Ana" })();
        const clave = sonando.historial(G)[0].clave;
        const cerrado = interaccion(`snd_op_hist_p_${clave}`);
        await enrutador.manejar({}, cerrado);
        expect(cerrado.reply.mock.calls[0][0]).toMatchObject({
            content: expect.stringMatching(/🔒 Ese sonido es solo para <@&r1>/),
            flags: EFIMERO,
        });
        expect(cerrado.deferUpdate).not.toHaveBeenCalled();

        sonidos.borrar(G, id);
        const borrado = interaccion(`snd_op_hist_p_${clave}`);
        await enrutador.manejar({}, borrado);
        expect(borrado.reply.mock.calls[0][0]).toMatchObject({ content: "Ese sonido ya no existe.", flags: EFIMERO });
        expect(borrado.deferUpdate).not.toHaveBeenCalled();
    });

    test("relanzar un sonido de MyInstants usa la caché, anuncia y respeta los roles de fuera", async () => {
        fs.writeFileSync(path.join(cacheDir, "a1.mp3.mp3"), Buffer.from("audio"));
        sonando.anunciar({ guildId: G, sonidoId: "mi:a1.mp3", nombre: "Bruh", quien: "Ana" })();
        const clave = sonando.historial(G)[0].clave;
        const descargar = jest.fn(async () => ({ ok: false, motivo: "no se debe descargar" }));
        const fin = jest.fn();
        const anunciar = jest.fn(() => fin);
        const reproducirArchivo = jest.fn(async (guildId, canal, voz, deps) => {
            deps.alEmpezar();
            return { ok: true };
        });
        const premiarSonido = jest.fn();
        const i = interaccion(`snd_op_hist_p_${clave}`, { voz: "voz-1" });
        await enrutador.manejar({}, i, { descargar, reproducirArchivo, sonando: { anunciar }, premiarSonido });
        expect(descargar).not.toHaveBeenCalled();
        expect(i.deferUpdate).toHaveBeenCalled();
        expect(reproducirArchivo).toHaveBeenCalledWith(
            G,
            { id: "voz-1" },
            expect.objectContaining({ sonidoId: "mi:a1.mp3", ruta: path.join(cacheDir, "a1.mp3.mp3") }),
            expect.any(Object),
        );
        expect(anunciar).toHaveBeenCalledWith({ guildId: G, sonidoId: "mi:a1.mp3", nombre: "Bruh", quien: "Ana" });
        expect(premiarSonido).toHaveBeenCalledWith(i);
        expect(fin).toHaveBeenCalled();

        guildSettings.setManySettings(G, { "sonidos.directo_roles": "r1" });
        const sinRol = interaccion(`snd_op_hist_p_${clave}`);
        await enrutador.manejar({}, sinRol);
        expect(sinRol.reply.mock.calls[0][0]).toMatchObject({
            content: expect.stringMatching(/🔒 Los sonidos de fuera son solo para <@&r1>/),
            flags: EFIMERO,
        });
        expect(sinRol.deferUpdate).not.toHaveBeenCalled();
    });

    test("un botón de una entrada que ya salió del historial avisa en privado y no suena", async () => {
        const pedir = jest.fn();
        const i = interaccion("snd_op_hist_p_9999");
        await enrutador.manejar({}, i, { pedirSonido: pedir });
        expect(i.reply.mock.calls[0][0]).toMatchObject({
            content: "Ese sonido ya no está en el historial: vuelve a abrir 🕘 Historial.",
            flags: EFIMERO,
        });
        expect(pedir).not.toHaveBeenCalled();
    });

    test("sin servidor o con un id desconocido del historial responde panel antiguo", async () => {
        const sinGuild = interaccion("snd_op_hist", { guildId: null });
        await enrutador.manejar({}, sinGuild);
        expect(sinGuild.reply.mock.calls[0][0]).toMatchObject({ content: PANEL_ANTIGUO, flags: EFIMERO });

        const raro = interaccion("snd_op_hist_raro");
        await enrutador.manejar({}, raro);
        expect(raro.reply.mock.calls[0][0]).toMatchObject({ content: PANEL_ANTIGUO, flags: EFIMERO });
    });
});
