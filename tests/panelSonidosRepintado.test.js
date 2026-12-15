// 🔄 Repintado del panel nuevo (#858): debounce, modo MyInstants, olvidar mensajes borrados y publicado.
const { ButtonStyle } = require("discord.js");
const db = require("../src/core/db");
const { cambios, avisar } = require("../src/systems/sonidos/cambios");
const sonando = require("../src/systems/sonidos/sonando");
const registro = require("../src/panelSonidos/registro");
const repintado = require("../src/panelSonidos/repintado");
const myinstants = require("../src/panelSonidos/myinstants");
const servicio = require("../src/services/myinstants");
const { FLAG_V2 } = require("../src/panelSonidos/v2");

const G = "g-panel-repintado";
const resultados = (n) => Array.from({ length: n }, (_, i) => ({ nombre: `Sonido ${String(i).padStart(2, "0")}`, archivo: `s${i}.mp3` }));
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const hijos = (payload) => json(payload).components[0].components;
const textos = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 10)
        .map((c) => c.content);
const botones = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 1)
        .flatMap((f) => f.components.filter((b) => b.type === 2));

function cliente(canal) {
    return { channels: { fetch: jest.fn(async () => canal) } };
}

function interaccionMi({ customId = "", mensajeId = "m1", channelId = "c1", nombre = "Ana", consulta = "", editReply } = {}) {
    return {
        customId,
        guildId: G,
        channelId,
        user: { id: "u1", username: "ana", globalName: nombre },
        member: { displayName: nombre, voice: { channel: null }, roles: { cache: new Set(), permissions: { has: () => false } } },
        message: { id: mensajeId },
        component: { label: "🔊 Bruh" },
        fields: { getTextInputValue: () => consulta },
        deferUpdate: jest.fn(async () => {}),
        editReply: editReply ?? jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
        followUp: jest.fn(async () => ({ id: "aviso" })),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
    };
}

beforeEach(() => {
    jest.useFakeTimers();
    db.prepare("DELETE FROM panel_sonidos").run();
    db.prepare("DELETE FROM sonidos").run();
    cambios.removeAllListeners();
    sonando.cambios.removeAllListeners();
    repintado._reiniciar();
    myinstants._reiniciar();
    sonando._reiniciar();
});

afterEach(() => {
    repintado._reiniciar();
    myinstants._reiniciar();
    jest.useRealTimers();
    jest.restoreAllMocks();
});

describe("repintado del panel nuevo (#858, #873)", () => {
    test("el primer cambio pinta al instante y una ráfaga pinta como mucho una vez por ventana", async () => {
        registro.sustituir(G, "c1", "m1");
        const canal = { messages: { edit: jest.fn(async () => {}) } };
        const client = cliente(canal);
        repintado.conectar(client);
        avisar(G);
        await jest.advanceTimersByTimeAsync(0);
        expect(canal.messages.edit).toHaveBeenCalledTimes(1);
        const [mensajeId, payload] = canal.messages.edit.mock.calls[0];
        expect(mensajeId).toBe("m1");
        expect(payload.flags).toBe(FLAG_V2);
        expect(payload).not.toHaveProperty("content");
        expect(payload).not.toHaveProperty("embeds");

        avisar(G);
        avisar(G);
        await jest.advanceTimersByTimeAsync(999);
        expect(canal.messages.edit).toHaveBeenCalledTimes(1);
        await jest.advanceTimersByTimeAsync(1);
        expect(canal.messages.edit).toHaveBeenCalledTimes(2);
    });

    test("pasada la ventana, un cambio nuevo vuelve a pintar al instante", async () => {
        registro.sustituir(G, "c1", "m1");
        const canal = { messages: { edit: jest.fn(async () => {}) } };
        repintado.conectar(cliente(canal));
        avisar(G);
        await jest.advanceTimersByTimeAsync(0);
        expect(canal.messages.edit).toHaveBeenCalledTimes(1);
        await jest.advanceTimersByTimeAsync(1000);
        avisar(G);
        await jest.advanceTimersByTimeAsync(0);
        expect(canal.messages.edit).toHaveBeenCalledTimes(2);
    });

    test("cada servidor lleva su propia ventana de pintado", async () => {
        const OTRO = "g-panel-repintado-otro";
        registro.sustituir(G, "c1", "m1");
        registro.sustituir(OTRO, "c2", "m2");
        const editar = { c1: jest.fn(async () => {}), c2: jest.fn(async () => {}) };
        const client = {
            channels: { fetch: jest.fn(async (id) => ({ messages: { edit: editar[id] } })) },
        };
        repintado.conectar(client);
        avisar(G);
        await jest.advanceTimersByTimeAsync(0);
        expect(editar.c1).toHaveBeenCalledTimes(1);
        expect(editar.c2).not.toHaveBeenCalled();
        avisar(OTRO);
        await jest.advanceTimersByTimeAsync(0);
        expect(editar.c2).toHaveBeenCalledTimes(1);
        avisar(G);
        await jest.advanceTimersByTimeAsync(999);
        expect(editar.c1).toHaveBeenCalledTimes(1);
        await jest.advanceTimersByTimeAsync(1);
        expect(editar.c1).toHaveBeenCalledTimes(2);
    });

    test("también escucha lo que suena y marca el resultado de MyInstants al empezar y al acabar, sin llamar a la API", async () => {
        registro.sustituir(G, "c1", "m1");
        const canal = { messages: { edit: jest.fn(async () => {}) } };
        const client = cliente(canal);
        const populares = jest.fn(async () => ({ ok: true, resultados: resultados(20) }));
        const buscarServicio = jest.spyOn(servicio, "buscar");
        const popularesServicio = jest.spyOn(servicio, "populares");
        await myinstants.abrir(interaccionMi(), { populares, client });
        repintado.conectar(client);

        const parar = sonando.anunciar({ guildId: G, sonidoId: "mi:s3.mp3", nombre: "Sonido 03", quien: "Bea" });
        await jest.advanceTimersByTimeAsync(0);
        expect(canal.messages.edit).toHaveBeenCalledTimes(1);
        const [mensajeId, pintado] = canal.messages.edit.mock.calls[0];
        expect(mensajeId).toBe("m1");
        expect(pintado.flags).toBe(FLAG_V2);
        expect(textos(pintado)[0]).toContain("**Sonando ahora**\n**Sonido 03** · Bea");
        expect(botones(pintado).find((b) => b.custom_id === "snd_mi_p|s3.mp3").style).toBe(ButtonStyle.Primary);
        expect(botones(pintado).find((b) => b.custom_id === "snd_mi_p|s4.mp3").style).toBe(ButtonStyle.Secondary);

        await jest.advanceTimersByTimeAsync(1000);
        parar();
        await jest.advanceTimersByTimeAsync(0);
        expect(canal.messages.edit).toHaveBeenCalledTimes(2);
        const fin = canal.messages.edit.mock.calls[1][1];
        expect(textos(fin)[0]).not.toContain("Sonando ahora");
        expect(botones(fin).find((b) => b.custom_id === "snd_mi_p|s3.mp3").style).toBe(ButtonStyle.Secondary);
        expect(buscarServicio).not.toHaveBeenCalled();
        expect(popularesServicio).not.toHaveBeenCalled();
    });

    test("el repintado de MyInstants no renueva el plazo de vuelta a los 3 minutos", async () => {
        registro.sustituir(G, "c1", "m1");
        const canal = { messages: { edit: jest.fn(async () => {}) } };
        const client = cliente(canal);
        await myinstants.abrir(interaccionMi(), { populares: async () => ({ ok: true, resultados: resultados(5) }), client });
        const vence = registro.delCanal("c1").vuelve_en;
        repintado.conectar(client);
        await jest.advanceTimersByTimeAsync(5000);
        sonando.anunciar({ guildId: G, sonidoId: "mi:s01.mp3", nombre: "Sonido 01", quien: "Bea" });
        await jest.advanceTimersByTimeAsync(0);
        expect(canal.messages.edit).toHaveBeenCalledTimes(1);
        expect(registro.delCanal("c1").vuelve_en).toBe(vence);
    });

    test("se pide otra página mientras hay un repintado pendiente y el mensaje acaba con la página nueva", async () => {
        registro.sustituir(G, "c1", "m1");
        let resolverFetch;
        const canal = { messages: { edit: jest.fn(async () => {}) } };
        const fetch = jest.fn(
            () =>
                new Promise((resolve) => {
                    resolverFetch = () => resolve(canal);
                }),
        );
        const client = { channels: { fetch } };
        await myinstants.abrir(interaccionMi(), { populares: async () => ({ ok: true, resultados: resultados(50) }), client });
        repintado.conectar(client);

        sonando.anunciar({ guildId: G, sonidoId: "mi:s20.mp3", nombre: "Sonido 20", quien: "Bea" });
        await Promise.resolve();
        expect(fetch).toHaveBeenCalledTimes(1);

        let resolverEditReply;
        const esperaEditReply = new Promise((resolve) => {
            resolverEditReply = resolve;
        });
        const iPag = interaccionMi({ customId: "snd_mi_pag|1", editReply: jest.fn(() => esperaEditReply) });
        const p = myinstants.manejar(iPag, { populares: async () => ({ ok: true, resultados: resultados(50) }), client });
        await jest.advanceTimersByTimeAsync(0);
        expect(iPag.editReply).toHaveBeenCalledTimes(1);

        resolverFetch();
        await jest.advanceTimersByTimeAsync(0);
        expect(canal.messages.edit).toHaveBeenCalledTimes(1);
        const pintado = canal.messages.edit.mock.calls[0][1];
        const ids = botones(pintado).map((b) => b.custom_id);
        expect(ids).toContain("snd_mi_p|s19.mp3");
        expect(ids).not.toContain("snd_mi_p|s0.mp3");
        expect(botones(pintado).find((b) => b.custom_id === "snd_mi_p|s20.mp3").style).toBe(ButtonStyle.Primary);
        expect(textos(pintado)[0]).toContain("«populares» · busca Ana");

        resolverEditReply();
        await p;
    });

    test("si el mensaje de MyInstants ya no existe se olvida su vista guardada", async () => {
        registro.sustituir(G, "c1", "m1");
        await myinstants.abrir(interaccionMi(), {
            populares: async () => ({ ok: true, resultados: resultados(5) }),
            client: cliente({ messages: { edit: jest.fn(async () => {}) } }),
        });
        const error = jest.fn(async () => {
            throw Object.assign(new Error("borrado"), { code: 10008 });
        });
        await repintado.actualizar(cliente({ messages: { edit: error } }), G);
        expect(registro.delCanal("c1")).toBeNull();

        registro.sustituir(G, "c1", "m1");
        registro.guardarModo("c1", { modo: "myinstants", consulta: "x", quien: "y", venceEn: 1 });
        const editar = jest.fn(async () => {});
        await repintado.actualizar(cliente({ messages: { edit: editar } }), G);
        expect(editar).not.toHaveBeenCalled();
    });

    test("si el mensaje ya no existe se olvida el panel; otro error no lo borra", async () => {
        registro.sustituir(G, "c1", "m1");
        const error = (code) =>
            jest.fn(async () => {
                throw Object.assign(new Error("fallo"), { code });
            });
        const client = cliente({ messages: { edit: error(10008) } });
        await repintado.actualizar(client, G);
        expect(registro.delCanal("c1")).toBeNull();

        registro.sustituir(G, "c2", "m2");
        const otro = cliente({ messages: { edit: error(500) } });
        await repintado.actualizar(otro, G);
        expect(registro.delCanal("c2")).not.toBeNull();
    });

    test("actualizar repinta los paneles normales y los de MyInstants con su vista guardada", async () => {
        registro.sustituir(G, "c1", "m1");
        registro.sustituir(G, "c2", "m2");
        registro.guardarModo("c2", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: Date.now() + 10000 });
        const ediciones = [];
        const client = {
            channels: {
                fetch: async (canalId) => ({
                    messages: {
                        edit: async (mensajeId, payload) => {
                            ediciones.push({ canalId, mensajeId, payload });
                        },
                    },
                }),
            },
        };
        const i = interaccionMi({ customId: "snd_mi_pag|0", mensajeId: "m2", channelId: "c2" });
        await myinstants.manejar(i, { buscar: async () => ({ ok: true, resultados: resultados(5) }), client });
        await repintado.actualizar(client, G);
        expect(ediciones).toHaveLength(2);
        const normal = ediciones.find((e) => e.mensajeId === "m1");
        expect(normal.payload.flags).toBe(FLAG_V2);
        const mi = ediciones.find((e) => e.mensajeId === "m2");
        expect(mi.payload.flags).toBe(FLAG_V2);
        expect(textos(mi.payload)[0]).toContain("«risa» · busca Ana");
        expect(botones(mi.payload).map((b) => b.custom_id)).toContain("snd_mi_p|s0.mp3");
    });

    test("repintarCanal repinta un panel normal y devuelve false si falta o está en MyInstants", async () => {
        registro.sustituir(G, "c1", "m1");
        const canal = { messages: { edit: jest.fn(async () => {}) } };
        const client = cliente(canal);
        expect(await repintado.repintarCanal(client, G, "c1")).toBe(true);
        expect(canal.messages.edit).toHaveBeenCalledWith("m1", expect.objectContaining({ flags: FLAG_V2 }));
        expect(await repintado.repintarCanal(client, G, "no-existe")).toBe(false);
        registro.guardarModo("c1", { modo: "myinstants" });
        expect(await repintado.repintarCanal(client, G, "c1")).toBe(false);
    });

    test("publicado olvida la vista de MyInstants del panel anterior", async () => {
        registro.sustituir(G, "c1", "m1");
        await myinstants.abrir(interaccionMi(), {
            populares: async () => ({ ok: true, resultados: resultados(5) }),
            client: cliente({ messages: { edit: jest.fn(async () => {}) } }),
        });
        await repintado.publicado({
            guildId: G,
            fetchReply: jest.fn(async () => ({ id: "m2", channelId: "c1", flags: 0 })),
            channel: { messages: { delete: jest.fn(async () => {}) } },
        });
        registro.sustituir(G, "c1", "m1");
        registro.guardarModo("c1", { modo: "myinstants", consulta: "x", quien: "y", venceEn: 1 });
        const editar = jest.fn(async () => {});
        await repintado.actualizar(cliente({ messages: { edit: editar } }), G);
        expect(editar).not.toHaveBeenCalled();
    });

    test("publicado sustituye el panel anterior del canal nuevo y no toca el clásico", async () => {
        db.prepare("INSERT INTO sonido_paneles (canalId, guildId, mensajeId) VALUES ('c1', ?, 'clasico')").run(G);
        const borrar = jest.fn(async () => {});
        const publicacion = (id, flags) => ({
            guildId: G,
            fetchReply: jest.fn(async () => ({ id, channelId: "c1", flags })),
            channel: { messages: { delete: borrar } },
        });
        await repintado.publicado(publicacion("m1"));
        expect(borrar).not.toHaveBeenCalled();
        expect(registro.delCanal("c1").mensajeId).toBe("m1");
        await repintado.publicado(publicacion("m2"));
        expect(borrar).toHaveBeenCalledWith("m1");
        expect(registro.delCanal("c1").mensajeId).toBe("m2");
        expect(db.prepare("SELECT * FROM sonido_paneles").all()).toEqual([{ canalId: "c1", guildId: G, mensajeId: "clasico" }]);

        await repintado.publicado(publicacion("m3", { has: (flag) => flag === 64 }));
        expect(registro.delCanal("c1").mensajeId).toBe("m2");
    });
});
