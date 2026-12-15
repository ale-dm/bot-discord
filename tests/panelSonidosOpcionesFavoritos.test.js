// ⭐ Favoritos en el panel nuevo (#861): lista paginada, añadir/quitar, pulsar servidor y MyInstants y llevar al panel.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { ComponentType, MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const sonidos = require("../src/systems/sonidos");
const favoritosSistema = require("../src/systems/sonidos/favoritos");
const directo = require("../src/systems/sonidos/directo");
const enrutador = require("../src/panelSonidos/enrutador");
const opcionesFavoritos = require("../src/panelSonidos/opciones/favoritos");
const myinstantsPanel = require("../src/panelSonidos/myinstants");
const { COLOR_AZUL, PANEL_ANTIGUO } = require("../src/panelSonidos/constantes");
const { FLAG_V2, SIN_MENCIONES } = require("../src/panelSonidos/v2");
const { contarLimites } = require("./helpers/limitesV2");

const G = "g-op-favoritos";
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

const nuevo = (nombre) =>
    db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)").run(G, nombre)
        .lastInsertRowid;
const deFuera = (userId, archivo, nombre) =>
    db.prepare("INSERT INTO sonido_favoritos_fuera VALUES (?, ?, ?, 0)").run(userId, archivo, nombre);

function esperarV2(payload, componentes) {
    expect(payload.flags).toBe(PRIVADO);
    expect(payload.allowedMentions).toEqual(SIN_MENCIONES);
    expect(payload).not.toHaveProperty("content");
    expect(payload).not.toHaveProperty("embeds");
    expect(json(payload).components[0]).toMatchObject({ type: ComponentType.Container, accent_color: COLOR_AZUL });
    const todos = ids(payload);
    expect(new Set(todos).size).toBe(todos.length);
    expect(todos.every((id) => id.length <= 100)).toBe(true);
    if (componentes !== undefined) expect(contarLimites(payload).componentes).toBe(componentes);
    expect(contarLimites(payload).componentes).toBeLessThanOrEqual(40);
    expect(contarLimites(payload).caracteres).toBeLessThanOrEqual(4000);
    expect(contarLimites(payload).caracteresEtiquetas).toBeLessThanOrEqual(4000);
}

let cacheDir;
beforeAll(() => {
    cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "fav-v2-cache-"));
});
beforeEach(() => {
    myinstantsPanel._reiniciar();
    directo._usarCache(cacheDir);
    fs.rmSync(cacheDir, { recursive: true, force: true });
    fs.mkdirSync(cacheDir, { recursive: true });
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_favoritos").run();
    db.prepare("DELETE FROM sonido_favoritos_fuera").run();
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

describe("vista de Favoritos en V2 (#861)", () => {
    test("sin favoritos es un V2 privado de 6 componentes con Añadir y Volver", () => {
        const p = opcionesFavoritos.pantallaFavoritos(G, "u1");
        esperarV2(p, 6);
        expect(textos(p)[0]).toContain("Todavía no tienes favoritos");
        expect(ids(p)).toEqual(["snd_op_fav_anadir", "snd_op_volver"]);
        expect(ids(p)).not.toContain("snd_op_fav_quitar");
        expect(ids(p)).not.toContain("snd_op_fav_llevar");
    });

    test("con 40 favoritos y uno de MyInstants pagina de 15 en 15 en 27 componentes y cumple límites", () => {
        const creados = Array.from({ length: 40 }, (_, i) => nuevo(`${String(i).padStart(2, "0")}-${"x".repeat(77)}`));
        favoritosSistema.anadir(G, "u1", creados);
        deFuera("u1", "a1.mp3", "Fuera");
        const p = opcionesFavoritos.pantallaFavoritos(G, "u1");
        esperarV2(p, 27);
        expect(botones(p).filter((b) => b.custom_id.startsWith("snd_op_fav_play_"))).toHaveLength(15);
        expect(ids(p)).toEqual(expect.arrayContaining(["snd_op_fav_anadir", "snd_op_fav_quitar", "snd_op_fav_llevar", "snd_op_fav_p_1"]));

        const p1 = opcionesFavoritos.pantallaFavoritos(G, "u1", { pagina: 1 });
        esperarV2(p1, 27);
        expect(ids(p1)).toContain("snd_op_fav_p_2");
        expect(botones(p1).filter((b) => b.custom_id.startsWith("snd_op_fav_play_"))).toHaveLength(15);
        const p2 = opcionesFavoritos.pantallaFavoritos(G, "u1", { pagina: 2 });
        esperarV2(p2, 23);
        expect(botones(p2).filter((b) => b.custom_id.startsWith("snd_op_fav_play_"))).toHaveLength(10);
        expect(ids(p2)).toContain("snd_op_fav_mi|a1.mp3");
        expect(ids(p2)).toContain("snd_op_fav_p_0");
    });

    test("los selectores paginan de 25 en 25, usan Volver a la lista y cumplen límites", async () => {
        const creados = Array.from({ length: 30 }, (_, i) => nuevo(`${String(i).padStart(2, "0")}-${"x".repeat(77)}`));
        const abrir = interaccion("snd_op_fav_anadir");
        await enrutador.manejar({}, abrir);
        const payload = abrir.update.mock.calls[0][0];
        esperarV2(payload, 10);
        expect(selects(payload)[0].custom_id).toBe("snd_op_fav_anadir_sel");
        expect(selects(payload)[0].options).toHaveLength(25);
        expect(selects(payload)[0].options.every((o) => o.label.length <= 100)).toBe(true);
        expect(ids(payload)).toEqual(
            expect.arrayContaining(["snd_op_fav_pa_-1", "snd_op_fav_pa_info", "snd_op_fav_pa_1", "snd_op_fav_p_0"]),
        );

        const pagina = interaccion("snd_op_fav_pa_1");
        await enrutador.manejar({}, pagina);
        const payload2 = pagina.update.mock.calls[0][0];
        esperarV2(payload2, 10);
        expect(selects(payload2)[0].options).toHaveLength(5);

        favoritosSistema.anadir(G, "u1", creados.slice(0, 40));
        deFuera("u1", "a1.mp3", "Fuera");
        const quitar = interaccion("snd_op_fav_quitar");
        await enrutador.manejar({}, quitar);
        const pq = quitar.update.mock.calls[0][0];
        esperarV2(pq, 10);
        expect(selects(pq)[0].custom_id).toBe("snd_op_fav_quitar_sel");
        expect(selects(pq)[0].options).toHaveLength(25);
        expect(ids(pq)).toEqual(expect.arrayContaining(["snd_op_fav_pq_-1", "snd_op_fav_pq_info", "snd_op_fav_pq_1", "snd_op_fav_p_0"]));

        const llevar = interaccion("snd_op_fav_llevar");
        await enrutador.manejar({}, llevar);
        const pl = llevar.update.mock.calls[0][0];
        esperarV2(pl, 6);
        expect(selects(pl)[0].custom_id).toBe("snd_op_fav_llevar_sel");
        expect(selects(pl)[0].options.map((o) => o.value)).toEqual(["a1.mp3"]);
        expect(selects(pl)[0].max_values).toBe(1);
    });

    test("Añadir respeta el tope de 40, Quitar borra solo lo de quien pulsa y las páginas cambian", async () => {
        const creados = Array.from({ length: 41 }, (_, i) => nuevo(`S${String(i).padStart(2, "0")}`));
        const anadir = interaccion("snd_op_fav_anadir_sel", { values: [String(creados[0]), String(creados[1])] });
        await enrutador.manejar({}, anadir);
        expect(favoritosSistema.listar(G, "u1").map((f) => f.id)).toEqual([creados[0], creados[1]]);
        const payload = anadir.update.mock.calls[0][0];
        esperarV2(payload);
        expect(textos(payload)[0]).toContain("➕ Añadidos: 2.");

        favoritosSistema.anadir(G, "u1", creados.slice(0, 40));
        favoritosSistema.anadir(G, "u2", [creados[0]]);
        const tope = interaccion("snd_op_fav_anadir_sel", { values: [String(creados[40])] });
        await enrutador.manejar({}, tope);
        expect(favoritosSistema.listar(G, "u1")).toHaveLength(40);
        expect(textos(tope.update.mock.calls[0][0])[0]).toContain("➕ Añadidos: 0.");

        // u1 quita un favorito de u2 por valor: no le toca nada a u2.
        const ajeno = interaccion("snd_op_fav_quitar_sel", { values: [`s:${creados[0]}`], userId: "u1" });
        await enrutador.manejar({}, ajeno);
        expect(favoritosSistema.listar(G, "u2").map((f) => f.id)).toEqual([creados[0]]);

        const pagina = interaccion("snd_op_fav_p_1");
        await enrutador.manejar({}, pagina);
        const p1 = pagina.update.mock.calls[0][0];
        esperarV2(p1);
        expect(botones(p1).filter((b) => b.custom_id.startsWith("snd_op_fav_play_"))).toHaveLength(15);
    });

    test("Volver desde un selector (snd_op_fav_p_0) regresa a la lista de favoritos", async () => {
        const id = nuevo("Uno");
        favoritosSistema.anadir(G, "u1", [id]);
        const volver = interaccion("snd_op_fav_p_0");
        await enrutador.manejar({}, volver);
        const payload = volver.update.mock.calls[0][0];
        esperarV2(payload);
        expect(textos(payload)[0]).toContain("Tus favoritos");
        expect(ids(payload)).toContain(`snd_op_fav_play_${id}`);
    });
});

describe("acciones de Favoritos en V2 (#861)", () => {
    test("pulsar un favorito del servidor aplica roles, anuncia y da XP; sin permiso avisa", async () => {
        const id = nuevo("Bocina");
        favoritosSistema.anadir(G, "u1", [id]);
        const fin = jest.fn();
        const anunciar = jest.fn(() => fin);
        const reproducir = jest.fn(async (guildId, canal, sonido, deps) => {
            deps.alEmpezar();
            return { ok: true };
        });
        const premiarSonido = jest.fn();
        const i = interaccion(`snd_op_fav_play_${id}`, { voz: "voz-1" });
        await enrutador.manejar({}, i, {
            sonidos: { obtener: sonidos.obtener, reproducir },
            sonando: { anunciar },
            premiarSonido,
        });
        expect(i.deferUpdate).toHaveBeenCalled();
        expect(reproducir).toHaveBeenCalledWith(
            G,
            { id: "voz-1" },
            expect.objectContaining({ id }),
            expect.objectContaining({ userId: "u1" }),
        );
        expect(anunciar).toHaveBeenCalledWith({ guildId: G, sonidoId: id, nombre: "Bocina", quien: "Ana" });
        expect(premiarSonido).toHaveBeenCalledWith(i, { autorId: "a" });
        expect(fin).toHaveBeenCalled();
        expect(i.reply).not.toHaveBeenCalled();

        require("../src/systems/sonidos/ajustes").fijarRoles(id, ["r1"]);
        const cerrado = interaccion(`snd_op_fav_play_${id}`);
        await enrutador.manejar({}, cerrado);
        expect(cerrado.reply.mock.calls[0][0]).toMatchObject({
            content: expect.stringMatching(/🔒 Ese sonido es solo para/),
            flags: EFIMERO,
        });
        expect(cerrado.deferUpdate).not.toHaveBeenCalled();
    });

    test("pulsar un favorito de MyInstants usa la caché, bloqueo y lógica del panel sin aviso de descarga", async () => {
        fs.writeFileSync(path.join(cacheDir, "a1.mp3.mp3"), Buffer.from("audio"));
        deFuera("u1", "a1.mp3", "A uno");
        const descargar = jest.fn(async () => ({ ok: false, motivo: "no se debe descargar" }));
        const fin = jest.fn();
        const anunciar = jest.fn(() => fin);
        const reproducirArchivo = jest.fn(async (guildId, canal, voz, deps) => {
            deps.alEmpezar();
            return { ok: true };
        });
        const premiarSonido = jest.fn();
        const i = interaccion("snd_op_fav_mi|a1.mp3", { voz: "voz-1", label: "🔊 A uno" });
        await enrutador.manejar({}, i, { descargar, reproducirArchivo, sonando: { anunciar }, premiarSonido });
        expect(descargar).not.toHaveBeenCalled();
        expect(i.deferUpdate).toHaveBeenCalled();
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.followUp).not.toHaveBeenCalled();
        expect(reproducirArchivo).toHaveBeenCalledWith(
            G,
            { id: "voz-1" },
            expect.objectContaining({ sonidoId: "mi:a1.mp3", ruta: path.join(cacheDir, "a1.mp3.mp3") }),
            expect.any(Object),
        );
        expect(anunciar).toHaveBeenCalledWith({ guildId: G, sonidoId: "mi:a1.mp3", nombre: "A uno", quien: "Ana" });
        expect(premiarSonido).toHaveBeenCalledWith(i);
        expect(fin).toHaveBeenCalled();
    });

    test("Llevar al panel hace deferReply efímero y editReply V2 sin Ephemeral con el adjunto referenciado", async () => {
        deFuera("u1", "mi1.mp3", "Un nombre de MyInstants bastante largo para acortar");
        const ruta = path.join(cacheDir, "mi1.mp3");
        fs.writeFileSync(ruta, Buffer.from("audio"));
        const dir = {
            favoritos: jest.fn(() => [{ archivo: "mi1.mp3", nombre: "Un nombre de MyInstants bastante largo para acortar" }]),
            preparar: jest.fn(async () => ({ ok: true, ruta })),
        };
        const i = interaccion("snd_op_fav_llevar_sel", { values: ["mi1.mp3"] });
        await enrutador.manejar({}, i, {
            directo: dir,
            importar: { preparar: jest.fn(() => "tok") },
            importarSistema: { acortar: (n) => n.slice(0, 32) },
            ventajas: { tiene: () => false },
        });
        expect(i.deferReply).toHaveBeenCalledWith({ flags: EFIMERO });
        expect(dir.preparar).toHaveBeenCalledWith("mi1.mp3", expect.any(Object));
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.flags).toBe(FLAG_V2);
        expect(payload.flags & EFIMERO).toBe(0);
        expect(payload.allowedMentions).toEqual(SIN_MENCIONES);
        expect(payload).not.toHaveProperty("content");
        expect(payload).not.toHaveProperty("embeds");
        expect(payload.files).toHaveLength(1);
        const nombreArchivo = payload.files[0].name;
        const componentes = json(payload).components[0].components;
        expect(componentes.find((c) => c.type === ComponentType.File)).toEqual({
            type: 13,
            file: { url: `attachment://${nombreArchivo}` },
        });
        expect(ids(payload)).toEqual(["snd_imp_play_tok", "snd_imp_ok_tok", "snd_imp_no_tok"]);
    });

    test("Llevar al panel con favorito caducado o preparación fallida no rompe", async () => {
        const caducado = interaccion("snd_op_fav_llevar_sel", { values: ["no-existe.mp3"] });
        await enrutador.manejar({}, caducado, { directo: { favoritos: () => [] } });
        expect(caducado.deferReply).not.toHaveBeenCalled();
        expect(caducado.update).toHaveBeenCalled();

        deFuera("u1", "mi1.mp3", "Mi uno");
        const fallo = interaccion("snd_op_fav_llevar_sel", { values: ["mi1.mp3"] });
        await enrutador.manejar({}, fallo, {
            directo: {
                favoritos: () => [{ archivo: "mi1.mp3", nombre: "Mi uno" }],
                preparar: async () => ({ ok: false, motivo: "No pude preparar ese sonido." }),
            },
        });
        expect(fallo.deferReply).toHaveBeenCalledWith({ flags: EFIMERO });
        expect(fallo.editReply).toHaveBeenCalledWith("❌ No pude preparar ese sonido.");
    });

    test("ids desconocidos de Favoritos responden panel antiguo", async () => {
        for (const id of ["snd_op_fav_inventado", "snd_op_fav_play_x", "snd_op_fav_p_info"]) {
            const i = interaccion(id);
            await enrutador.manejar({}, i);
            expect(i.reply.mock.calls[0][0]).toEqual({ content: PANEL_ANTIGUO, flags: EFIMERO });
        }
    });
});
