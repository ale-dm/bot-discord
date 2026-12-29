// 🎚️ Efecto del siguiente sonido en ⚙️ Opciones (#761, #656): botón en «Sonido», selector, estado activo y límites.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { ButtonStyle, ComponentType, MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const sonidos = require("../src/systems/sonidos");
const efectos = require("../src/systems/sonidos/efectos");
const registro = require("../src/panelSonidos/registro");
const menu = require("../src/panelSonidos/opciones/menu");
const efecto = require("../src/panelSonidos/opciones/efecto");
const escuchar = require("../src/panelSonidos/opciones/escuchar");
const enrutador = require("../src/panelSonidos/enrutador");
const { FLAG_V2, SIN_MENCIONES } = require("../src/panelSonidos/v2");
const { contarLimites } = require("./helpers/limitesV2");

const G = "g-op-efecto";
const PRIVADO = FLAG_V2 | MessageFlags.Ephemeral;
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
const botones = (payload) => controles(payload).filter((c) => c.type === 2);
const selectores = (payload) => controles(payload).filter((c) => c.type === 3);

function interaccion(customId = "", extra = {}) {
    const permisos = extra.permisos ?? { has: () => false };
    return {
        guildId: extra.guildId ?? G,
        channelId: "c1",
        customId,
        user: { id: extra.userId ?? "u1", username: "ana", globalName: extra.nombre ?? "Ana" },
        member: {
            id: extra.userId ?? "u1",
            displayName: extra.nombre ?? "Ana",
            voice: { channel: null },
            roles: { cache: new Set(), permissions: permisos },
        },
        guild: { members: { me: { voice: { channelId: null } } } },
        message: { id: "m1" },
        values: extra.values ?? [],
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
    };
}

const depsBase = (extra = {}) => ({
    presencia: { actual: () => ({ canalNombre: "Voz general" }) },
    ajustes: { categorias: () => [] },
    repintado: { repintarCanal: jest.fn(async () => true) },
    sonidos: { volumenGeneral: () => 1, PASO_VOLUMEN: 0.1 },
    ...extra,
});

let dir;
let anteriorDir;
beforeEach(() => {
    efectos._reiniciar();
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_roles WHERE sonidoId IN (SELECT id FROM sonidos WHERE guildId = ?)").run(G);
    registro.sustituir(G, "c1", "m1");
    anteriorDir = process.env.SONIDOS_DIR;
    dir = fs.mkdtempSync(path.join(os.tmpdir(), "efecto-panel-"));
    process.env.SONIDOS_DIR = dir;
});

afterEach(() => {
    if (anteriorDir === undefined) delete process.env.SONIDOS_DIR;
    else process.env.SONIDOS_DIR = anteriorDir;
    fs.rmSync(dir, { recursive: true, force: true });
    jest.restoreAllMocks();
});

describe("botón 🎚️ Efecto en ⚙️ Opciones (#761, #656)", () => {
    test("aparece en la sección Sonido y enseña el efecto activo en su etiqueta", () => {
        const normal = menu.pantallaMenu(G, { vista: {}, userId: "u1" }, depsBase());
        const boton = botones(normal).find((b) => b.custom_id === "snd_op_efecto");
        expect(boton).toMatchObject({ label: "🎚️ Efecto", style: ButtonStyle.Secondary });
        expect(contarLimites(normal).componentes).toBe(31);

        efectos.elegir(G, "u1", "reves");
        const activo = menu.pantallaMenu(G, { vista: {}, userId: "u1" }, depsBase());
        expect(botones(activo).find((b) => b.custom_id === "snd_op_efecto").label).toBe("🎚️ Efecto: al revés");

        efectos.elegir(G, "u1", "agudo");
        const ajeno = menu.pantallaMenu(G, { vista: {}, userId: "u2" }, depsBase());
        expect(botones(ajeno).find((b) => b.custom_id === "snd_op_efecto").label).toBe("🎚️ Efecto");
    });

    test("caduca el efecto y el botón vuelve a «🎚️ Efecto»", () => {
        efectos.elegir(G, "u1", "grave", Date.now() - efectos.DURACION_MS - 1);
        const p = menu.pantallaMenu(G, { vista: {}, userId: "u1" }, depsBase());
        expect(botones(p).find((b) => b.custom_id === "snd_op_efecto").label).toBe("🎚️ Efecto");
    });

    test("pantalla de efecto: V2 privada, 5 opciones, la activa marcada y Volver", () => {
        const p = efecto.pantallaEfecto(G, "u1", depsBase());
        expect(p.flags).toBe(PRIVADO);
        expect(p.allowedMentions).toEqual(SIN_MENCIONES);
        expect(p).not.toHaveProperty("content");
        expect(p).not.toHaveProperty("embeds");
        expect(json(p).components[0]).toMatchObject({ type: ComponentType.Container });
        expect(textos(p)[0]).toContain("10 minutos");
        expect(textos(p)[0]).toContain("Ahora: **sin efecto**");
        const selector = selectores(p)[0];
        expect(selector.custom_id).toBe("snd_op_efecto_sel");
        expect(selector.options.map((o) => o.label)).toEqual([
            "🚫 Sin efecto",
            "↩️ Al revés",
            "🐌 Cámara lenta",
            "🐿️ Voz aguda",
            "🐻 Voz grave",
        ]);
        expect(selector.options.map((o) => o.value)).toEqual(["ninguno", "reves", "lento", "agudo", "grave"]);
        expect(selector.options.filter((o) => o.default).map((o) => o.value)).toEqual(["ninguno"]);
        expect(ids(p)).toEqual(["snd_op_efecto_sel", "snd_op_volver"]);
        expect(new Set(ids(p)).size).toBe(ids(p).length);
        expect(botones(p)[0]).toMatchObject({ label: "↩️ Volver", style: ButtonStyle.Primary });
        const cuenta = contarLimites(p);
        expect(cuenta.componentes).toBe(6);
        expect(cuenta.componentes).toBeLessThanOrEqual(40);
        expect(cuenta.caracteres).toBeLessThanOrEqual(4000);

        efectos.elegir(G, "u1", "lento");
        const conActivo = efecto.pantallaEfecto(G, "u1", depsBase());
        expect(textos(conActivo)[0]).toContain("Ahora: **cámara lenta**");
        expect(
            selectores(conActivo)[0]
                .options.filter((o) => o.default)
                .map((o) => o.value),
        ).toEqual(["lento"]);
    });

    test("elegir y quitar el efecto guarda el estado y el menú lo refleja al volver", async () => {
        const deps = depsBase();
        const abrir = interaccion("snd_op_efecto");
        await menu.manejar({}, abrir, deps);
        expect(abrir.update.mock.calls[0][0].flags).toBe(PRIVADO);

        const elegir = interaccion("snd_op_efecto_sel", { values: ["lento"] });
        await menu.manejar({}, elegir, deps);
        expect(efectos.actual(G, "u1")).toBe("lento");
        expect(
            selectores(elegir.update.mock.calls[0][0])[0]
                .options.filter((o) => o.default)
                .map((o) => o.value),
        ).toEqual(["lento"]);

        const volver = interaccion("snd_op_volver");
        await menu.manejar({}, volver, deps);
        const payload = volver.update.mock.calls[0][0];
        expect(payload.flags).toBe(PRIVADO);
        expect(botones(payload).find((b) => b.custom_id === "snd_op_efecto").label).toBe("🎚️ Efecto: cámara lenta");
        expect(payload.attachments).toEqual([]);

        const quitar = interaccion("snd_op_efecto_sel", { values: ["ninguno"] });
        await menu.manejar({}, quitar, deps);
        expect(efectos.actual(G, "u1")).toBeNull();
        const otraVez = interaccion("snd_op_volver");
        await menu.manejar({}, otraVez, deps);
        expect(botones(otraVez.update.mock.calls[0][0]).find((b) => b.custom_id === "snd_op_efecto").label).toBe("🎚️ Efecto");
    });

    test("un valor de efecto desconocido no cambia el activo ni avisa con error", async () => {
        efectos.elegir(G, "u1", "agudo");
        const i = interaccion("snd_op_efecto_sel", { values: ["nope"] });
        const deps = depsBase();
        await menu.manejar({}, i, deps);
        expect(efectos.actual(G, "u1")).toBe("agudo");
        expect(i.update).toHaveBeenCalledTimes(1);
        const payload = i.update.mock.calls[0][0];
        expect(payload.content).toBeUndefined();
        expect(textos(payload)[0]).toContain("Ahora: **voz aguda**");
        expect(json(payload)).toEqual(json(efecto.pantallaEfecto(G, "u1", deps)));
        expect(i.reply).not.toHaveBeenCalled();
    });

    test("el enrutador reconoce snd_op_efecto y su selector como privados", async () => {
        const abrir = interaccion("snd_op_efecto");
        await enrutador.manejar({}, abrir, depsBase());
        expect(abrir.update.mock.calls[0][0].flags).toBe(PRIVADO);

        const elegir = interaccion("snd_op_efecto_sel", { values: ["reves"] });
        await enrutador.manejar({}, elegir, depsBase());
        expect(efectos.actual(G, "u1")).toBe("reves");
    });

    test("«Escuchar» en privado no gasta el efecto", async () => {
        const id = db
            .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, 'Campana', '1.mp3', 'a', 0)")
            .run(G).lastInsertRowid;
        const ruta = sonidos.rutaDe(sonidos.obtener(G, id));
        fs.mkdirSync(path.dirname(ruta), { recursive: true });
        fs.writeFileSync(ruta, Buffer.from("audio"));
        efectos.elegir(G, "u1", "lento");
        const i = interaccion("snd_op_oir_select", { values: [String(id)] });
        await escuchar.manejar(i);
        expect(i.update).toHaveBeenCalled();
        expect(efectos.actual(G, "u1")).toBe("lento");
    });
});
