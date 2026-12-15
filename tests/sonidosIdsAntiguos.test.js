// 🧓 Compatibilidad de /sonidos (#832): los botones de paneles ya publicados siguen respondiendo, los ids desconocidos
// avisan en privado y ningún id actual cae en ese aviso.
const db = require("../src/core/db");
const sonidos = require("../src/systems/sonidos");
const ajustes = require("../src/systems/sonidos/ajustes");
const favoritos = require("../src/systems/sonidos/favoritos");
const directo = require("../src/systems/sonidos/directo");
const importarSistema = require("../src/systems/sonidos/importar");
const myinstants = require("../src/services/myinstants");
const frases = require("../src/systems/sonidos/decir");
const sonidosCmd = require("../src/commands/voz/sonidos");
const { PANEL_ANTIGUO, pantallaSonidos } = require("../src/paneles/sonidos");
const opciones = require("../src/paneles/sonidosOpciones");
const fuera = require("../src/paneles/sonidosMyinstants");
const favoritosUi = require("../src/paneles/sonidosFavoritos");
const extras = require("../src/paneles/sonidosExtras");
const importarUi = require("../src/paneles/sonidosImportar");

const G = "g-ids-antiguos";
const CANAL = "c-antiguo";
let contador = 0;
let sonidoId;

const nuevo = (nombre, categoria) => {
    const id = db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, ?, 'a', 0)")
        .run(G, nombre, `${nombre}.mp3`).lastInsertRowid;
    if (categoria) ajustes.fijarCategoria(G, id, categoria);
    return id;
};

const interaccion = (customId, extra = {}) => {
    const permisos = { has: () => true };
    return {
        customId,
        guildId: G,
        channelId: CANAL,
        user: { id: "ana", username: "Ana" },
        member: { id: "ana", displayName: "Ana", roles: { cache: new Set() }, permissions: permisos, voice: { channel: null } },
        memberPermissions: permisos,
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
        showModal: jest.fn(async () => {}),
        ...extra,
    };
};

const haRespondido = (i) =>
    [i.reply, i.update, i.deferUpdate, i.deferReply, i.editReply, i.followUp, i.showModal].some((fn) => fn.mock.calls.length > 0);

const esAvisoAntiguo = (i) =>
    [i.reply, i.update, i.followUp].some((fn) =>
        fn.mock.calls.some(([arg]) => (typeof arg === "string" ? arg : arg?.content) === PANEL_ANTIGUO),
    );

const idsDe = (payload) => {
    const ids = [];
    for (const fila of payload.components ?? []) {
        for (const c of fila.components ?? []) {
            const data = c.data ?? c.toJSON?.() ?? c;
            const id = data.custom_id ?? data.customId;
            if (id && !data.disabled) ids.push(id);
        }
    }
    return ids;
};

beforeAll(() => directo._usarCache(require("fs").mkdtempSync(require("path").join(require("os").tmpdir(), "mi-cache-"))));
afterAll(() => {
    directo._limpiarCache();
    directo._usarCache(null);
});

beforeEach(() => {
    db.prepare("DELETE FROM sonido_roles WHERE sonidoId IN (SELECT id FROM sonidos WHERE guildId = ?)").run(G);
    db.prepare("DELETE FROM sonidos_eventos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_favoritos WHERE userId = 'ana'").run();
    db.prepare("DELETE FROM sonido_favoritos_fuera WHERE userId = 'ana'").run();
    db.prepare("DELETE FROM sonido_entrada WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_paneles WHERE guildId = ?").run(G);
    fuera._reiniciar();
    sonidoId = nuevo("Prueba", "memes");
    ajustes.contar(sonidoId);
    jest.spyOn(myinstants, "populares").mockResolvedValue({ ok: true, resultados: [] });
    jest.spyOn(myinstants, "buscar").mockResolvedValue({ ok: true, resultados: [] });
    jest.spyOn(directo, "motivoNoPuede").mockReturnValue("sin permiso");
    jest.spyOn(sonidos, "reproducir").mockResolvedValue({ ok: true });
    jest.spyOn(importarSistema, "confirmar").mockReturnValue({ ok: true, propuesto: false, nombre: "Prueba" });
    jest.spyOn(frases, "decir").mockResolvedValue({ ok: true });
});

afterEach(() => {
    fuera._reiniciar();
    jest.restoreAllMocks();
});

describe("los paneles ya publicados siguen funcionando (#832)", () => {
    const casos = [
        ["sonido_fila|normal|0||nombre", "update"],
        ["sonido_fila|opciones|0||nombre", "reply"],
        ["sonido_fila|otros|0||nombre", "reply"],
        ["sonido_orden|usados|memes", "update"],
        ["sonido_ranking", "reply"],
        ["sonido_ranking|0||usados", "reply"],
        ["sonido_opciones", "reply"],
        ["sonido_top", "reply"],
        ["sonido_buscar|memes", "update"],
        ["sonido_limpiar|memes", "update"],
        ["sonido_categoria", "update"],
        ["sonido_categoria|usados", "update"],
        ["sonido_pagina_0", "update"],
        ["sonido_pagina_1|memes|usados", "update"],
        ["sonido_entrada", "reply"],
        ["sonido_entrada_p_0", "update"],
        ["sonido_entrada_select", "update"],
        ["sonido_entrada_quitar", "update"],
        ["sonido_oir", "reply"],
        ["sonido_oir_p_0", "update"],
        ["sonido_oir_select", "reply"],
        ["sonido_fav_abrir", "reply"],
        ["sonido_fav_p_0", "update"],
        ["sonido_fav_anadir", "update"],
        ["sonido_fav_quitar", "update"],
        ["sonido_fav_llevar", "update"],
        ["sonido_fav_pa_0", "update"],
        ["sonido_fav_pq_0", "update"],
        ["sonido_fav_pl_0", "update"],
        ["sonido_vol_subir", "reply"],
        ["sonido_vol_bajar", "reply"],
        ["sonido_decir", "showModal"],
        ["sonido_decir|0||usados", "showModal"],
        ["sonido_imp_youtube", "showModal"],
        ["sonido_proponer", "showModal"],
        ["sonido_publicar", "reply"],
        ["sonido_mi_volver|0||nombre", "update"],
        ["sonido_mi_abrir|0||nombre", "deferUpdate"],
        ["sonido_mi_pop|0||nombre", "deferUpdate"],
        ["sonido_mi_buscar|0||nombre", "showModal"],
        ["sonido_mi_guardar", "reply"],
        ["sonido_mi_p|a.mp3", "reply"],
        ["sonido_mi_f|a.mp3", "reply"],
        ["sonido_mi_pag|0|0||nombre|x", "deferUpdate"],
        ["sonido_mi_favs", "reply"],
        ["sonido_mi_volverfavs", "update"],
        ["sonido_mi_menu|quitar", "reply"],
        ["sonido_mi_elegir|quitar", "reply"],
        ["sonido_imp_mi", "reply"],
        ["sonido_imp_elegir", "reply"],
    ];

    test.each(casos)("%s responde (%s) y no lanza", async (id, metodo) => {
        const i = interaccion(id, { values: id.startsWith("sonido_categoria") ? ["memes"] : [String(sonidoId)] });
        await sonidosCmd.handleButton({}, i);
        expect(haRespondido(i)).toBe(true);
        expect(i[metodo]).toHaveBeenCalled();
    });

    test("sonido_fila|normal repinta con la página, categoría y orden que llevaba", async () => {
        for (let n = 1; n <= 20; n++) nuevo(`Meme ${String(n).padStart(2, "0")}`, "memes");
        const i = interaccion("sonido_fila|normal|1|memes|usados");
        await sonidosCmd.handleButton({}, i);
        expect(i.update.mock.calls[0][0].embeds[0].data.footer.text).toBe(
            "Página 2 de 2 · 21 sonidos · categoría «memes» · más usados primero",
        );
    });

    test("sonido_ranking con y sin vista enseña el ranking en privado", async () => {
        for (const id of ["sonido_ranking", "sonido_ranking|0||usados"]) {
            const i = interaccion(id);
            await sonidosCmd.handleButton({}, i);
            expect(i.reply.mock.calls[0][0]).toMatchObject({
                content: expect.stringMatching(/\*\*1\.\*\* Prueba — 1 vez/),
                flags: 64,
            });
        }
    });

    test("sonido_fila|opciones y |otros abren ⚙️ Opciones en privado", async () => {
        for (const id of ["sonido_fila|opciones|0|memes|usados", "sonido_fila|otros|0|memes|usados"]) {
            const i = interaccion(id);
            await sonidosCmd.handleButton({}, i);
            expect(i.reply.mock.calls[0][0].flags).toBe(64);
            expect(i.reply.mock.calls[0][0].content).toMatch(/Opciones de sonidos/);
        }
    });

    test("un id desconocido o caducado avisa en privado de que el panel es antiguo", async () => {
        const ids = [
            "sonido_inventado",
            "sonido_fila_inventada",
            "sonido_imp_inventado",
            "sonido_fav_inventado",
            "sonido_mi_inventado",
            "sonido_menu_inventado",
            "sonido_vol_inventado",
            "sonido_entrada_inventada",
            "sonido_oir_inventada",
        ];
        for (const id of ids) {
            const i = interaccion(id);
            await sonidosCmd.handleButton({}, i);
            expect(i.reply.mock.calls[0][0]).toMatchObject({ content: PANEL_ANTIGUO, flags: 64 });
        }
    });

    test("un modal antiguo o desconocido avisa en privado", async () => {
        for (const id of ["sonido_modal_buscar|memes", "sonido_modal_imp_mi", "sonido_modal_inventado"]) {
            const i = interaccion(id);
            await sonidosCmd.handleModal({}, i);
            expect(i.reply.mock.calls[0][0]).toMatchObject({ content: PANEL_ANTIGUO, flags: 64 });
        }
    });
});

describe("ningún id actual cae en el aviso de panel antiguo (#832)", () => {
    test("todos los customId actuales de paneles, pantallas y botones responden", async () => {
        for (let n = 1; n <= 20; n++) nuevo(`Meme ${String(n).padStart(2, "0")}`, "memes");
        favoritos.anadir(G, "ana", [sonidoId]);
        db.prepare("INSERT INTO sonido_favoritos_fuera (userId, archivo, nombre, creado_en) VALUES ('ana', 'a.mp3', 'Fuera', 0)").run();
        const miembro = { id: "ana", displayName: "Ana", roles: { cache: new Set() } };
        const resultados = Array.from({ length: 21 }, (_, n) => ({ nombre: `Mi ${n}`, archivo: `m${n}.mp3` }));
        const payloads = [
            pantallaSonidos(G, 0, { categoria: "memes", orden: "usados" }),
            opciones.pantallaOpciones(G, { pagina: 1, categoria: "memes", orden: "fecha" }),
            opciones.pantallaRanking(G, "ana"),
            extras.pantallaEntrada(G, miembro, 0, { prefijo: "sonido_menu_entrada", volver: true }),
            extras.pantallaEscuchar(G, miembro, 0, { prefijo: "sonido_menu_oir", volver: true }),
            favoritosUi.pantallaFavoritos(G, "ana", { prefijo: "sonido_menu_fav", volver: true }),
            extras.pantallaEntrada(G, miembro),
            extras.pantallaEscuchar(G, miembro),
            favoritosUi.pantallaFavoritos(G, "ana"),
            fuera.pantallaResultados("0||nombre", resultados, "Populares"),
            importarUi.vistaPrevia(interaccion("vista"), "Prueba", Buffer.from("mp3")),
        ];
        const ids = new Set(payloads.flatMap(idsDe));
        for (const prefijo of ["sonido_fav", "sonido_menu_fav"]) {
            for (const cual of ["anadir", "quitar", "llevar"]) {
                const j = interaccion(`${prefijo}_${cual}`);
                await favoritosUi.manejarCon(j, { prefijo, volver: prefijo === "sonido_menu_fav" });
                for (const id of idsDe(j.update.mock.calls[0]?.[0] ?? {})) ids.add(id);
            }
        }
        ids.add("sonido_publicar");

        for (const id of ids) {
            const select = id.endsWith("_select") || id === "sonido_menu_categoria" || id === "sonido_categoria";
            const valor = id === "sonido_menu_categoria" ? "memes" : String(sonidoId);
            const i = interaccion(id, { values: select ? [valor] : [] });
            await sonidosCmd.handleButton({}, i);
            expect({ id, respondido: haRespondido(i), fallback: esAvisoAntiguo(i) }).toEqual({
                id,
                respondido: true,
                fallback: false,
            });
        }

        const modales = [
            extras.modalDecir("alvaro", ""),
            extras.modalDecir("alvaro", "|0||usados"),
            extras.modalProponer(),
            importarUi.modalYoutube(),
            { toJSON: () => ({ custom_id: "sonido_modal_mi|0||nombre" }) },
        ].map((m) => m.toJSON().custom_id);
        for (const id of modales) {
            const i = interaccion(id, {
                fields: {
                    getTextInputValue: () => "prueba",
                    getStringSelectValues: () => ["voz"],
                    getUploadedFiles: () => ({ first: () => null }),
                },
            });
            await sonidosCmd.handleModal({}, i);
            expect({ id, respondido: haRespondido(i), fallback: esAvisoAntiguo(i) }).toEqual({
                id,
                respondido: true,
                fallback: false,
            });
        }
    });
});
