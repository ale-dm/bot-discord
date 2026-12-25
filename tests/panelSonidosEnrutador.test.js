// 🧭 Enrutado del panel nuevo (#858, #891): prefijos sin solapes, todos los ids del panel y categoría caducada.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const { createComponentRouter } = require("../src/core/componentRouter");
const sonidosCmd = require("../src/commands/voz/sonidos");
const registro = require("../src/panelSonidos/registro");
const enrutador = require("../src/panelSonidos/enrutador");
const acciones = require("../src/panelSonidos/acciones");
const myinstants = require("../src/panelSonidos/myinstants");
const { pantallaPanel } = require("../src/panelSonidos/panel");
const { pantallaMenu } = require("../src/panelSonidos/opciones/menu");
const entrada = require("../src/panelSonidos/opciones/entrada");
const favoritos = require("../src/panelSonidos/opciones/favoritos");
const escuchar = require("../src/panelSonidos/opciones/escuchar");
const { pantallaRanking } = require("../src/panelSonidos/opciones/ranking");
const formularios = require("../src/panelSonidos/opciones/formularios");
const importar = require("../src/panelSonidos/opciones/importar");
const buscar = require("../src/panelSonidos/opciones/buscar");
const favoritosSistema = require("../src/systems/sonidos/favoritos");
const sonidos = require("../src/systems/sonidos");
const { PANEL_ANTIGUO } = require("../src/panelSonidos/constantes");
const { FLAG_V2 } = require("../src/panelSonidos/v2");

const G = "g-panel-enrutador";
const EFIMERO = 64;

function interaccion(customId, extra = {}) {
    return {
        guildId: G,
        channelId: "c1",
        customId,
        message: { id: "m1" },
        user: { id: "u1", username: "ana" },
        member: { displayName: "Ana", voice: { channel: null }, roles: { cache: new Set() } },
        guild: { members: { me: { voice: { channelId: null } } } },
        values: [],
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        isButton: () => !extra.select,
        isStringSelectMenu: () => Boolean(extra.select),
        isUserSelectMenu: () => false,
        isRoleSelectMenu: () => false,
        isChannelSelectMenu: () => false,
        isModalSubmit: () => false,
        ...extra.overrides,
    };
}

function idsDelPanel(payload) {
    const j = payload.components[0].toJSON();
    const ids = [];
    const recorrer = (c) => {
        if (c.custom_id) ids.push(c.custom_id);
        for (const h of c.components ?? []) recorrer(h);
    };
    recorrer(j);
    return ids;
}

beforeEach(() => {
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM panel_sonidos").run();
    registro.sustituir(G, "c1", "m1");
});

afterEach(() => jest.restoreAllMocks());

describe("enrutado del panel nuevo (#858, #891)", () => {
    test("con el router real, snd_ y snd_modal_ van al panel nuevo y sonido_ y sonido_modal_ a los antiguos", () => {
        const router = createComponentRouter();
        router.register(sonidosCmd, "sonidos.js");
        const boton = (id) => router.match(interaccion(id));
        for (const id of [
            "snd_play_1",
            "snd_op",
            "snd_op_orden",
            "snd_op_vol_subir",
            "snd_op_entrada",
            "snd_op_salida",
            "snd_op_fav",
            "snd_op_oir",
            "snd_op_buscar",
            "snd_op_hist",
            "snd_op_entrada_select",
            "snd_op_salida_select",
            "snd_op_fav_play_1",
            "snd_op_oir_select",
            "snd_imp_play_tok",
        ]) {
            expect({ id, mod: boton(id).mod, method: boton(id).method, acl: boton(id).acl }).toEqual({
                id,
                mod: sonidosCmd,
                method: "handleComponent",
                acl: "sonidos",
            });
        }
        for (const id of ["sonido_play_1", "sonido_menu|0||nombre", "sonido_fila|normal|0||nombre", "sonido_publicar"]) {
            expect({ id, mod: boton(id).mod, method: boton(id).method, acl: boton(id).acl }).toEqual({
                id,
                mod: sonidosCmd,
                method: "handleAntiguo",
                acl: "sonidos",
            });
        }
        const select = router.match(interaccion("snd_cat", { select: true }));
        expect(select.mod).toBe(sonidosCmd);
        expect(select.method).toBe("handleComponent");
        expect(select.acl).toBe("sonidos");
        const selectAntiguo = router.match(interaccion("sonido_categoria", { select: true }));
        expect(selectAntiguo.method).toBe("handleAntiguo");
        expect(selectAntiguo.acl).toBe("sonidos");
        const selectOpciones = router.match(interaccion("snd_op_cat", { select: true }));
        expect(selectOpciones.mod).toBe(sonidosCmd);
        expect(selectOpciones.method).toBe("handleComponent");
        for (const id of ["snd_modal_mi", "snd_modal_vol", "snd_modal_decir", "snd_modal_proponer", "snd_modal_yt"]) {
            const modal = router.match(interaccion(id, { overrides: { isModalSubmit: () => true } }));
            expect(modal.mod).toBe(sonidosCmd);
            expect(modal.method).toBe("handleComponent");
            expect(modal.acl).toBe("sonidos");
        }
        const modalClasico = router.match(interaccion("sonido_modal_mi|0||nombre", { overrides: { isModalSubmit: () => true } }));
        expect(modalClasico.mod).toBe(sonidosCmd);
        expect(modalClasico.method).toBe("handleAntiguo");
        expect(modalClasico.acl).toBe("sonidos");
    });

    test("todos los ids que genera pantallaPanel los reconoce el enrutador", async () => {
        for (let i = 0; i < 25; i++) {
            const categoria = i < 10 ? "memes" : null;
            const id = db
                .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)")
                .run(G, `Sonido ${String(i).padStart(2, "0")}`).lastInsertRowid;
            if (categoria) require("../src/systems/sonidos/ajustes").fijarCategoria(G, id, categoria);
        }
        const ids = idsDelPanel(pantallaPanel(G, { pagina: 0 }));
        expect(ids).toContain("snd_cat");
        expect(ids.filter((id) => id.startsWith("snd_play_"))).toHaveLength(20);
        expect(ids.some((id) => id.startsWith("snd_pag_"))).toBe(true);

        const llamadas = {
            pedirSonido: jest.spyOn(acciones, "pedirSonido").mockResolvedValue(undefined),
            cambiarPagina: jest.spyOn(acciones, "cambiarPagina").mockResolvedValue(undefined),
            elegirCategoria: jest.spyOn(acciones, "elegirCategoria").mockResolvedValue(undefined),
            sonidoAlAzar: jest.spyOn(acciones, "sonidoAlAzar").mockReturnValue(undefined),
            pararSonidos: jest.spyOn(acciones, "pararSonidos").mockReturnValue(undefined),
            abrirMyInstants: jest.spyOn(acciones, "abrirMyInstants").mockReturnValue(undefined),
            abrirOpciones: jest.spyOn(acciones, "abrirOpciones").mockReturnValue(undefined),
        };
        for (const id of ids) {
            const i = interaccion(id, id === "snd_cat" ? { select: true, values: ["memes"] } : {});
            await enrutador.manejar({}, i);
            expect(i.reply.mock.calls.some((c) => c[0]?.content === PANEL_ANTIGUO)).toBe(false);
        }
        expect(llamadas.pedirSonido).toHaveBeenCalledTimes(20);
        expect(llamadas.cambiarPagina).toHaveBeenCalledTimes(1);
        expect(llamadas.elegirCategoria).toHaveBeenCalledTimes(1);
        expect(llamadas.sonidoAlAzar).toHaveBeenCalledTimes(1);
        expect(llamadas.pararSonidos).toHaveBeenCalledTimes(1);
        expect(llamadas.abrirMyInstants).toHaveBeenCalledTimes(1);
        expect(llamadas.abrirOpciones).toHaveBeenCalledTimes(1);
    });

    test("todos los ids que generan las pantallas de Opciones los reconoce el enrutador", () => {
        const router = createComponentRouter();
        router.register(sonidosCmd, "sonidos.js");
        const idsDe = (payload) => {
            const todos = [];
            const recorrer = (c) => {
                if (c.custom_id) todos.push(c.custom_id);
                for (const h of c.components ?? []) recorrer(h);
            };
            recorrer(jsonDe(payload));
            return todos;
        };
        const jsonDe = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
        const menu = pantallaMenu(
            G,
            { vista: {} },
            {
                ajustes: { categorias: () => ["memes"] },
                presencia: { actual: () => null },
                sonidos: { volumenGeneral: () => 1 },
            },
        );
        const ranking = pantallaRanking(G, "u1", { ajustes: { textoRankingCompleto: () => "uno" } });
        const preview = importar.vistaPrevia(interaccion("x"), "Clip", Buffer.from("x"), {
            importar: { preparar: () => "tok" },
            ventajas: { tiene: () => false },
        });
        const modales = [
            formularios
                .modalDecir(G, "u1", {
                    vozAjustes: { vozGlobal: () => ({ voz: "es-ES-AlvaroNeural" }) },
                    frases: { maximoDe: () => 200 },
                })
                .toJSON().custom_id,
            formularios.modalProponer().toJSON().custom_id,
            importar.modalYoutube().toJSON().custom_id,
            require("../src/panelSonidos/opciones/menu").modalVolumen().toJSON().custom_id,
            buscar.modalBuscar().toJSON().custom_id,
        ];
        const todos = [...idsDe(menu), ...idsDe(ranking), ...idsDe(preview), ...modales];
        expect(new Set(todos).size).toBe(todos.length);
        for (const id of todos) {
            const extra = id === "snd_op_cat" || id === "snd_op_vol_sel" ? { select: true } : {};
            if (id.startsWith("snd_modal_")) extra.overrides = { isModalSubmit: () => true };
            expect(router.match(interaccion(id, extra)).mod).toBe(sonidosCmd);
            expect(router.match(interaccion(id, extra)).method).toBe("handleComponent");
        }
    });

    test("todos los ids que generan las pantallas nuevas de #861 los reconoce el enrutador", () => {
        db.prepare("DELETE FROM sonido_favoritos").run();
        db.prepare("DELETE FROM sonido_favoritos_fuera").run();
        const router = createComponentRouter();
        router.register(sonidosCmd, "sonidos.js");
        const miembro = { id: "u1", displayName: "Ana", roles: { cache: new Set() } };
        const creados = Array.from({ length: 26 }, (_, i) => {
            const id = db
                .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)")
                .run(G, `S${String(i).padStart(2, "0")}`).lastInsertRowid;
            return id;
        });
        favoritosSistema.anadir(G, "u1", [creados[0]]);
        db.prepare("INSERT INTO sonido_favoritos_fuera VALUES (?, 'a1.mp3', 'Fuera', 0)").run("u1");
        const idsDe = (payload) => {
            const todos = [];
            const recorrer = (c) => {
                if (c.custom_id) todos.push(c.custom_id);
                for (const h of c.components ?? []) recorrer(h);
            };
            recorrer(jsonDe(payload));
            return todos;
        };
        const jsonDe = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
        const sonido = sonidos.obtener(G, creados[0]);
        const pantallas = [
            entrada.pantallaEntrada(G, miembro, 0, { sistema: { actual: () => ({ id: creados[0], nombre: "S00" }) } }),
            favoritos.pantallaFavoritos(G, "u1"),
            favoritos.pantallaSelector(interaccion("x"), "anadir", 0, {}),
            favoritos.pantallaSelector(interaccion("x"), "quitar", 0, {}),
            favoritos.pantallaSelector(interaccion("x"), "llevar", 0, {}),
            escuchar.pantallaSelector(G, miembro, 0),
            escuchar.pantallaAudio(G, miembro, sonido, Buffer.from("x"), 0),
        ];
        const todos = [...new Set(pantallas.flatMap(idsDe))];
        expect(todos.length).toBeGreaterThan(10);
        expect(todos.every((id) => id.length <= 100)).toBe(true);
        for (const id of todos) {
            const select = /(_select|_sel)$/.test(id);
            expect(router.match(interaccion(id, select ? { select: true } : {})).mod).toBe(sonidosCmd);
            expect(router.match(interaccion(id, select ? { select: true } : {})).method).toBe("handleComponent");
        }
        const antiguo = router.match(interaccion("sonido_play_1"));
        expect(antiguo.mod).toBe(sonidosCmd);
        expect(antiguo.method).toBe("handleAntiguo");
    });

    test("un botón de un mensaje que no es el panel responde panel antiguo", async () => {
        db.prepare("DELETE FROM panel_sonidos").run();
        const i = interaccion("snd_play_1");
        await enrutador.manejar({}, i);
        expect(i.reply.mock.calls[0][0]).toMatchObject({ content: PANEL_ANTIGUO, flags: EFIMERO });
        expect(i.update).not.toHaveBeenCalled();
    });

    test("snd_op abre el menú privado V2 de Opciones", async () => {
        const i = interaccion("snd_op");
        await enrutador.manejar({}, i);
        const payload = i.reply.mock.calls[0][0];
        expect(payload.flags).toBe(FLAG_V2 | MessageFlags.Ephemeral);
        expect(payload).not.toHaveProperty("content");
        expect(payload).not.toHaveProperty("embeds");
    });

    test("el modal solo usa el respaldo por canal si la fila es myinstants y del mismo servidor", async () => {
        const modal = (extra = {}) => ({
            guildId: extra.guildId ?? G,
            channelId: "c1",
            customId: "snd_modal_mi",
            message: undefined,
            fields: { getTextInputValue: () => "risa" },
            reply: jest.fn(async () => {}),
            deferUpdate: jest.fn(async () => {}),
            followUp: jest.fn(async () => {}),
            editReply: jest.fn(async () => {}),
        });
        const espia = jest.spyOn(myinstants, "manejar").mockResolvedValue(undefined);
        registro.guardarModo("c1", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: Date.now() + 60000 });
        const bueno = modal();
        await enrutador.manejar({}, bueno);
        expect(espia).toHaveBeenCalledWith(bueno, expect.any(Object));

        registro.guardarModo("c1", { modo: "normal" });
        const normal = modal();
        await enrutador.manejar({}, normal);
        expect(normal.reply.mock.calls[0][0]).toMatchObject({ content: PANEL_ANTIGUO, flags: EFIMERO });

        registro.guardarModo("c1", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: Date.now() + 60000 });
        const otroServidor = modal({ guildId: "otro-guild" });
        await enrutador.manejar({}, otroServidor);
        expect(otroServidor.reply.mock.calls[0][0]).toMatchObject({ content: PANEL_ANTIGUO, flags: EFIMERO });
    });

    test("snd_cat con una categoría que ya no existe se trata como Todas y no rompe el panel", async () => {
        const id = db
            .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)")
            .run(G, "Uno").lastInsertRowid;
        require("../src/systems/sonidos/ajustes").fijarCategoria(G, id, "memes");
        const i = interaccion("snd_cat", { select: true, values: ["ya-no-existe"] });
        await enrutador.manejar({}, i);
        expect(registro.delCanal("c1")).toMatchObject({ pagina: 0, categoria: "" });
        const payload = i.update.mock.calls[0][0];
        expect(payload.flags).toBe(FLAG_V2);
        const selector = payload.components[0].toJSON().components.find((c) => c.components?.[0]?.custom_id === "snd_cat");
        expect(selector.components[0].options.find((o) => o.value === "*").default).toBe(true);
    });
});
