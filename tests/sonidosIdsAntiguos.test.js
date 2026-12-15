// 🧓 Compatibilidad de /sonidos (#891): ids clásicos de #832 responden el aviso en privado; sonido_play_<id> suena
// y sonido_publicar publica el panel nuevo.
const db = require("../src/core/db");
const sonidos = require("../src/systems/sonidos");
const ajustes = require("../src/systems/sonidos/ajustes");
const sonidosCmd = require("../src/commands/voz/sonidos");
const antiguos = require("../src/panelSonidos/antiguos");
const acciones = require("../src/panelSonidos/acciones");
const registro = require("../src/panelSonidos/registro");
const { PANEL_ANTIGUO } = require("../src/panelSonidos/constantes");
const { FLAG_V2 } = require("../src/panelSonidos/v2");

const G = "g-ids-antiguos";
const CANAL = "c-antiguo";
const EFIMERO = 64;
let contador = 0;
let sonidoId;

const nuevo = (nombre, categoria) => {
    const id = db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, ?, 'a', 0)")
        .run(G, nombre, `${nombre}.mp3`).lastInsertRowid;
    if (categoria) ajustes.fijarCategoria(G, id, categoria);
    return id;
};

const interaccion = (customId, extra = {}) => ({
    customId,
    guildId: G,
    channelId: CANAL,
    user: { id: "ana", username: "Ana" },
    member: { id: "ana", displayName: "Ana", roles: { cache: new Set() }, permissions: { has: () => true }, voice: { channel: null } },
    memberPermissions: { has: () => true },
    guild: { members: { me: { voice: { channelId: null } } } },
    values: [],
    component: { label: "🔊 Prueba" },
    message: { id: `m-${++contador}`, embeds: [{ title: "🔊 Sonidos" }], components: [], edit: jest.fn(async () => {}) },
    fields: {
        getTextInputValue: () => "prueba",
        getStringSelectValues: () => ["voz"],
        getUploadedFiles: () => ({ first: () => null }),
    },
    reply: jest.fn(async () => {}),
    update: jest.fn(async () => {}),
    deferUpdate: jest.fn(async () => {}),
    deferReply: jest.fn(async () => {}),
    editReply: jest.fn(async () => {}),
    deleteReply: jest.fn(async () => {}),
    followUp: jest.fn(async () => ({ delete: jest.fn(async () => {}), edit: jest.fn(async () => {}) })),
    fetchReply: jest.fn(async () => ({ id: `m-${++contador}`, channelId: CANAL, flags: { has: () => false } })),
    channel: { messages: { delete: jest.fn(async () => {}) } },
    showModal: jest.fn(async () => {}),
    ...extra,
});

const haRespondido = (i) =>
    [i.reply, i.update, i.deferUpdate, i.deferReply, i.editReply, i.followUp, i.showModal].some((fn) => fn.mock.calls.length > 0);

const esAvisoAntiguo = (i) =>
    i.reply.mock.calls.some(([arg]) => (typeof arg === "string" ? arg : arg?.content) === PANEL_ANTIGUO && arg.flags === EFIMERO);

beforeEach(() => {
    db.prepare("DELETE FROM sonido_roles WHERE sonidoId IN (SELECT id FROM sonidos WHERE guildId = ?)").run(G);
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM panel_sonidos").run();
    sonidoId = nuevo("Prueba", "memes");
    ajustes.contar(sonidoId);
    jest.spyOn(sonidos, "reproducir").mockResolvedValue({ ok: true });
});

afterEach(() => jest.restoreAllMocks());

describe("catálogo de ids clásicos de #832 (#891)", () => {
    const catalogos = [
        "sonido_fila|normal|0||nombre",
        "sonido_fila|opciones|0||nombre",
        "sonido_fila|otros|0||nombre",
        "sonido_orden|usados|memes",
        "sonido_ranking",
        "sonido_ranking|0||usados",
        "sonido_opciones",
        "sonido_top",
        "sonido_buscar|memes",
        "sonido_limpiar|memes",
        "sonido_categoria",
        "sonido_categoria|usados",
        "sonido_pagina_0",
        "sonido_pagina_1|memes|usados",
        "sonido_entrada",
        "sonido_entrada_p_0",
        "sonido_entrada_select",
        "sonido_entrada_quitar",
        "sonido_oir",
        "sonido_oir_p_0",
        "sonido_oir_select",
        "sonido_fav_abrir",
        "sonido_fav_p_0",
        "sonido_fav_anadir",
        "sonido_fav_quitar",
        "sonido_fav_llevar",
        "sonido_fav_pa_0",
        "sonido_fav_pq_0",
        "sonido_fav_pl_0",
        "sonido_vol_subir",
        "sonido_vol_bajar",
        "sonido_decir",
        "sonido_decir|0||usados",
        "sonido_imp_youtube",
        "sonido_proponer",
        "sonido_mi_volver|0||nombre",
        "sonido_mi_abrir|0||nombre",
        "sonido_mi_pop|0||nombre",
        "sonido_mi_buscar|0||nombre",
        "sonido_mi_guardar",
        "sonido_mi_p|a.mp3",
        "sonido_mi_f|a.mp3",
        "sonido_mi_pag|0|0||nombre|x",
        "sonido_mi_favs",
        "sonido_mi_volverfavs",
        "sonido_mi_menu|quitar",
        "sonido_mi_elegir|quitar",
        "sonido_imp_mi",
        "sonido_imp_elegir",
        "sonido_menu",
        "sonido_menu|0||nombre",
        "sonido_menu_decir",
        "sonido_menu_youtube",
        "sonido_menu_proponer",
        "sonido_menu_categoria",
        "sonido_menu_vol_subir",
        "sonido_azar",
        "sonido_parar",
        "sonido_inventado",
        "sonido_imp_inventado",
        "sonido_fav_inventado",
        "sonido_mi_inventado",
        "sonido_menu_inventado",
        "sonido_vol_inventado",
        "sonido_entrada_inventada",
        "sonido_oir_inventada",
    ];
    const modales = [
        "sonido_modal_buscar|memes",
        "sonido_modal_imp_mi",
        "sonido_modal_inventado",
        "sonido_modal_decir",
        "sonido_modal_decir|0||usados",
        "sonido_modal_proponer",
        "sonido_modal_yt",
        "sonido_modal_mi|0||nombre",
    ];

    test.each(catalogos)("%s responde el aviso en privado sin lanzar", async (id) => {
        const i = interaccion(id, { values: ["memes"] });
        await sonidosCmd.handleAntiguo({}, i);
        expect(haRespondido(i)).toBe(true);
        expect(esAvisoAntiguo(i)).toBe(true);
        expect(i.update).not.toHaveBeenCalled();
        expect(i.deferUpdate).not.toHaveBeenCalled();
        expect(i.showModal).not.toHaveBeenCalled();
    });

    test.each(modales)("%s (modal) responde el aviso en privado sin lanzar", async (id) => {
        const i = interaccion(id);
        await sonidosCmd.handleAntiguo({}, i);
        expect(haRespondido(i)).toBe(true);
        expect(esAvisoAntiguo(i)).toBe(true);
        expect(i.update).not.toHaveBeenCalled();
        expect(i.showModal).not.toHaveBeenCalled();
    });
});

describe("sonido_play_<id> en paneles clásicos (#891)", () => {
    test("un sonido que ya no existe avisa en privado", async () => {
        const i = interaccion("sonido_play_999");
        await sonidosCmd.handleAntiguo({}, i);
        expect(i.reply).toHaveBeenCalledWith({ content: "Ese sonido ya no existe.", flags: EFIMERO });
        expect(i.deferUpdate).not.toHaveBeenCalled();
    });

    test("pide el sonido con la lógica del panel nuevo y suma XP al sonar", async () => {
        ajustes.fijarRoles(sonidoId, ["rol-1"]);
        const denegado = interaccion(`sonido_play_${sonidoId}`, {
            member: { id: "ana", displayName: "Ana", roles: { cache: new Set() }, voice: { channel: null } },
        });
        await sonidosCmd.handleAntiguo({}, denegado);
        expect(denegado.reply.mock.calls[0][0]).toMatchObject({
            content: expect.stringContaining("Ese sonido es solo para <@&rol-1>."),
            flags: EFIMERO,
        });
        expect(sonidos.reproducir).not.toHaveBeenCalled();

        const permitido = interaccion(`sonido_play_${sonidoId}`, {
            member: {
                id: "ana",
                displayName: "Ana",
                roles: { cache: new Map([["rol-1", { id: "rol-1" }]]) },
                voice: { channel: { id: "v1" } },
            },
        });
        await sonidosCmd.handleAntiguo({}, permitido);
        expect(permitido.deferUpdate).toHaveBeenCalled();
        expect(sonidos.reproducir).toHaveBeenCalledWith(G, { id: "v1" }, expect.objectContaining({ id: sonidoId }), expect.any(Object));
    });

    test("sonido_play respeta el horario de silencio y avisa del motivo", async () => {
        ajustes.fijarRoles(sonidoId, []);
        jest.spyOn(sonidos, "reproducir").mockResolvedValue({ ok: false, motivo: "Los sonidos están apagados." });
        const i = interaccion(`sonido_play_${sonidoId}`);
        await sonidosCmd.handleAntiguo({}, i);
        expect(i.followUp).toHaveBeenCalledWith({ content: "❌ Los sonidos están apagados.", flags: EFIMERO });
    });
});

describe("sonido_publicar en /conectar y paneles clásicos (#891)", () => {
    test("publica el panel nuevo en el canal y lo registra", async () => {
        const i = interaccion("sonido_publicar");
        await sonidosCmd.handleAntiguo({}, i);
        const payload = i.reply.mock.calls[0][0];
        expect(payload.flags).toBe(FLAG_V2);
        expect(payload).not.toHaveProperty("content");
        expect(payload).not.toHaveProperty("embeds");
        expect(registro.delCanal(CANAL)).toMatchObject({ guildId: G, pagina: 0, categoria: "", orden: "nombre" });
    });

    test("delega en acciones.pedirSonido para sonido_play y no para el resto", async () => {
        const espia = jest.spyOn(acciones, "pedirSonido").mockResolvedValue(undefined);
        const play = interaccion(`sonido_play_${sonidoId}`);
        await antiguos.manejar(play);
        expect(espia).toHaveBeenCalledWith(play, expect.objectContaining({ id: sonidoId }));
        const viejo = interaccion("sonido_menu");
        await antiguos.manejar(viejo);
        expect(espia).toHaveBeenCalledTimes(1);
    });
});
