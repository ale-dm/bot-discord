// 🔎 Estado, temporizador y restauración de MyInstants en el panel nuevo (#859).
const db = require("../src/core/db");
const directo = require("../src/systems/sonidos/directo");
const registro = require("../src/panelSonidos/registro");
const myinstants = require("../src/panelSonidos/myinstants");
const repintado = require("../src/panelSonidos/repintado");
const { VUELTA_MS } = require("../src/panelSonidos/myinstants");
const { FLAG_V2 } = require("../src/panelSonidos/v2");

const G = "g-mi-estado";
const OTRO = "g-mi-estado-otro";
const AHORA = 1_000_000;
const resultados = (n) => Array.from({ length: n }, (_, i) => ({ nombre: `Sonido ${i}`, archivo: `s${i}.mp3` }));
const textoDe = (payload) => payload.components[0].toJSON().components.find((c) => c.type === 10).content;

function interaccion(customId = "", extra = {}) {
    const permisos = extra.permisos ?? { has: () => false };
    return {
        customId,
        guildId: extra.guildId ?? G,
        channelId: "c1",
        user: { id: extra.userId ?? "u1", username: "ana", globalName: extra.nombre ?? "Ana" },
        member: {
            displayName: extra.nombre ?? "Ana",
            voice: { channel: extra.voz ? { id: extra.voz } : null },
            roles: { cache: new Set(extra.roles ?? []), permissions: permisos },
        },
        memberPermissions: permisos,
        message: extra.sinMensaje ? undefined : { id: extra.mensajeId ?? "m1" },
        component: { label: "🔊 Bruh" },
        fields: { getTextInputValue: () => extra.consulta ?? "" },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        deleteReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => ({ id: "aviso" })),
        showModal: jest.fn(async () => {}),
        ...extra.overrides,
    };
}

function cliente(edit = jest.fn(async () => {})) {
    const canal = { messages: { edit, fetch: jest.fn(async () => ({ id: "m1", edit })) } };
    return { channels: { fetch: jest.fn(async () => canal) }, edit, canal };
}

beforeEach(() => {
    jest.useFakeTimers({ now: AHORA });
    myinstants._reiniciar();
    db.prepare("DELETE FROM panel_sonidos").run();
    db.prepare("DELETE FROM sonidos").run();
    registro.sustituir(G, "c1", "m1");
});

afterEach(() => {
    myinstants._reiniciar();
    jest.useRealTimers();
    jest.restoreAllMocks();
});

describe("estado y temporizador de MyInstants (#859)", () => {
    test("abrir populares guarda modo, consulta, quien y plazo, y pinta V2", async () => {
        const populares = jest.fn(async () => ({ ok: true, resultados: resultados(25) }));
        const i = interaccion();
        const client = cliente();
        await myinstants.abrir(i, { populares, client });
        expect(populares).toHaveBeenCalledWith(21);
        expect(i.deferUpdate).toHaveBeenCalled();
        expect(i.editReply.mock.calls[0][0].flags).toBe(FLAG_V2);
        expect(i.editReply.mock.calls[0][0]).not.toHaveProperty("content");
        expect(i.editReply.mock.calls[0][0]).not.toHaveProperty("embeds");
        expect(registro.delCanal("c1")).toMatchObject({
            modo: "myinstants",
            mi_consulta: "",
            mi_quien: "Ana",
            vuelve_en: AHORA + VUELTA_MS,
        });
        expect(textoDe(i.editReply.mock.calls[0][0])).toContain("«populares» · busca Ana");
    });

    test("dos búsquedas seguidas se sustituyen y manda la última", async () => {
        const buscar = jest.fn(async () => ({ ok: true, resultados: resultados(25) }));
        const client = cliente();
        await myinstants.abrir(interaccion(), { populares: async () => ({ ok: true, resultados: [] }), client });
        const busca = async (consulta, nombre) => {
            const i = interaccion("snd_modal_mi", { consulta, nombre });
            await myinstants.manejar(i, { buscar, client });
            return i;
        };
        await busca("risa", "Bea");
        expect(registro.delCanal("c1")).toMatchObject({ modo: "myinstants", mi_consulta: "risa", mi_quien: "Bea" });
        const ultimo = await busca("gol", "Caro");
        expect(registro.delCanal("c1")).toMatchObject({ modo: "myinstants", mi_consulta: "gol", mi_quien: "Caro" });
        expect(textoDe(ultimo.editReply.mock.calls[0][0])).toContain("«gol» · busca Caro");
        expect(buscar.mock.calls).toEqual([
            ["risa", 21],
            ["gol", 21],
        ]);
    });

    test("paginar conserva consulta y quien y renueva el plazo", async () => {
        registro.guardarModo("c1", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: AHORA + 1000 });
        const buscar = jest.fn(async () => ({ ok: true, resultados: resultados(50) }));
        const client = cliente();
        const i = interaccion("snd_mi_pag|1", { nombre: "Bea" });
        await myinstants.manejar(i, { buscar, client });
        expect(buscar).toHaveBeenCalledWith("risa", 39);
        expect(registro.delCanal("c1")).toMatchObject({
            modo: "myinstants",
            mi_consulta: "risa",
            mi_quien: "Ana",
            vuelve_en: AHORA + VUELTA_MS,
        });
        expect(textoDe(i.editReply.mock.calls[0][0])).toContain("«risa» · busca Ana");
    });

    test("si B pulsa un resultado, mi_quien sigue siendo A y se conserva la consulta", async () => {
        registro.guardarModo("c1", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: AHORA + 1000 });
        const fin = jest.fn();
        const anunciar = jest.fn(() => fin);
        jest.spyOn(directo, "soltar").mockImplementation(async (g, c, d, opts) => {
            opts.alEmpezar();
            return { ok: true };
        });
        const client = cliente();
        const i = interaccion("snd_mi_p|bruh.mp3", { nombre: "Bea" });
        await myinstants.manejar(i, { client, sonando: { anunciar }, premiarSonido: jest.fn() });
        expect(registro.delCanal("c1")).toMatchObject({
            modo: "myinstants",
            mi_consulta: "risa",
            mi_quien: "Ana",
            vuelve_en: AHORA + VUELTA_MS,
        });
        expect(anunciar).toHaveBeenCalledWith({ guildId: G, sonidoId: "mi:bruh.mp3", nombre: "Bruh", quien: "Bea" });
        expect(fin).toHaveBeenCalled();
    });

    test("↩️ Volver cancela el temporizador, pasa a normal y conserva la vista guardada", async () => {
        registro.guardarVista("c1", { pagina: 1, categoria: "memes", orden: "fecha" });
        registro.guardarModo("c1", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: AHORA + 1000 });
        const client = cliente();
        const i = interaccion("snd_mi_volver");
        await myinstants.manejar(i, { client });
        expect(registro.delCanal("c1")).toMatchObject({
            modo: "normal",
            mi_consulta: "",
            mi_quien: "",
            vuelve_en: 0,
            pagina: 1,
            categoria: "memes",
            orden: "fecha",
        });
        expect(i.update.mock.calls[0][0].flags).toBe(FLAG_V2);
        await jest.advanceTimersByTimeAsync(VUELTA_MS);
        expect(client.channels.fetch).not.toHaveBeenCalled();
    });

    test("al vencer el temporizador pasa a normal y repinta el panel", async () => {
        const client = cliente();
        const i = interaccion();
        await myinstants.abrir(i, { populares: async () => ({ ok: true, resultados: resultados(25) }), client });
        client.edit.mockClear();
        await jest.advanceTimersByTimeAsync(VUELTA_MS);
        expect(registro.delCanal("c1").modo).toBe("normal");
        expect(client.edit).toHaveBeenCalledTimes(1);
        expect(client.edit.mock.calls[0][1].flags).toBe(FLAG_V2);
    });

    test("un temporizador que salta antes de tiempo se reprograma y el panel vuelve igualmente", async () => {
        const client = cliente();
        const i = interaccion();
        await myinstants.abrir(i, { populares: async () => ({ ok: true, resultados: resultados(25) }), client });
        await jest.advanceTimersByTimeAsync(2 * 60 * 1000);
        registro.guardarModo("c1", { modo: "myinstants", consulta: "", quien: "Ana", venceEn: Date.now() + VUELTA_MS });
        await jest.advanceTimersByTimeAsync(60 * 1000);
        expect(registro.delCanal("c1").modo).toBe("myinstants");
        expect(client.edit).not.toHaveBeenCalled();
        await jest.advanceTimersByTimeAsync(2 * 60 * 1000);
        expect(registro.delCanal("c1").modo).toBe("normal");
        expect(client.edit).toHaveBeenCalled();
    });

    test("renovar conserva consulta y quien y solo actualiza vuelve_en", () => {
        registro.guardarModo("c1", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: AHORA });
        const i = interaccion("snd_mi_guardar", { nombre: "Bea" });
        const nueva = myinstants.renovar(i, cliente());
        expect(nueva).toMatchObject({ mi_consulta: "risa", mi_quien: "Ana" });
        expect(registro.delCanal("c1")).toMatchObject({
            modo: "myinstants",
            mi_consulta: "risa",
            mi_quien: "Ana",
            vuelve_en: AHORA + VUELTA_MS,
        });
    });

    test("al arrancar, restaurar pasa los paneles en MyInstants a normal y los repinta", async () => {
        registro.sustituir(G, "c2", "m2");
        registro.guardarVista("c2", { pagina: 1, categoria: "memes", orden: "fecha" });
        registro.guardarModo("c2", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: AHORA + 1 });
        registro.sustituir(OTRO, "c9", "m9");
        const edit = jest.fn(async () => {});
        const client = {
            channels: {
                fetch: jest.fn(async (canalId) => {
                    if (canalId === "c9") throw Object.assign(new Error("no"), { code: 10008 });
                    return { messages: { edit } };
                }),
            },
        };
        expect(await myinstants.restaurar(client)).toBe(1);
        expect(registro.delCanal("c2")).toMatchObject({
            modo: "normal",
            mi_consulta: "",
            mi_quien: "",
            vuelve_en: 0,
            pagina: 1,
            categoria: "memes",
            orden: "fecha",
        });
        expect(edit).toHaveBeenCalledWith("m2", expect.objectContaining({ flags: FLAG_V2 }));
        expect(registro.delCanal("c9").modo).toBe("normal");
    });

    test("restaurar olvida un panel si su canal o mensaje ya no existen", async () => {
        registro.guardarModo("c1", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: AHORA + 1 });
        const client = {
            channels: {
                fetch: async () => ({
                    messages: {
                        edit: async () => {
                            throw Object.assign(new Error("borrado"), { code: 10008 });
                        },
                    },
                }),
            },
        };
        await myinstants.restaurar(client);
        expect(registro.delCanal("c1")).toBeNull();
    });

    test("volver borra la vista guardada de MyInstants", async () => {
        const client = cliente();
        await myinstants.abrir(interaccion(), { populares: async () => ({ ok: true, resultados: resultados(5) }), client });
        await myinstants.manejar(interaccion("snd_mi_volver"), { client });
        registro.guardarModo("c1", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: Date.now() + VUELTA_MS });
        const editar = jest.fn(async () => {});
        await repintado.actualizar(cliente(editar), G);
        expect(editar).not.toHaveBeenCalled();
    });

    test("al vencer el temporizador se borra la vista guardada de MyInstants", async () => {
        const client = cliente();
        await myinstants.abrir(interaccion(), { populares: async () => ({ ok: true, resultados: resultados(5) }), client });
        await jest.advanceTimersByTimeAsync(VUELTA_MS);
        registro.guardarModo("c1", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: Date.now() + VUELTA_MS });
        const editar = jest.fn(async () => {});
        await repintado.actualizar(cliente(editar), G);
        expect(editar).not.toHaveBeenCalled();
    });

    test("restaurar borra la vista guardada de MyInstants", async () => {
        const client = cliente();
        await myinstants.abrir(interaccion(), { populares: async () => ({ ok: true, resultados: resultados(5) }), client });
        await myinstants.restaurar(client);
        registro.guardarModo("c1", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: Date.now() + VUELTA_MS });
        const editar = jest.fn(async () => {});
        await repintado.actualizar(cliente(editar), G);
        expect(editar).not.toHaveBeenCalled();
    });
});
