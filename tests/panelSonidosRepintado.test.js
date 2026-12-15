// 🔄 Repintado del panel nuevo (#858): debounce, modo MyInstants, olvidar mensajes borrados y publicado.
const db = require("../src/core/db");
const { cambios, avisar } = require("../src/systems/sonidos/cambios");
const sonando = require("../src/systems/sonidos/sonando");
const registro = require("../src/panelSonidos/registro");
const repintado = require("../src/panelSonidos/repintado");
const { FLAG_V2 } = require("../src/panelSonidos/v2");

const G = "g-panel-repintado";

function cliente(canal) {
    return { channels: { fetch: jest.fn(async () => canal) } };
}

beforeEach(() => {
    jest.useFakeTimers();
    db.prepare("DELETE FROM panel_sonidos").run();
    db.prepare("DELETE FROM sonidos").run();
    cambios.removeAllListeners();
    sonando.cambios.removeAllListeners();
    repintado._reiniciar();
    sonando._reiniciar();
});

afterEach(() => {
    repintado._reiniciar();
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

    test("también escucha los cambios de lo que suena y respeta el modo MyInstants", async () => {
        registro.sustituir(G, "c1", "m1");
        registro.guardarModo("c1", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: 1 });
        const canal = { messages: { edit: jest.fn(async () => {}) } };
        repintado.conectar(cliente(canal));
        sonando.anunciar({ guildId: G, sonidoId: 1, nombre: "Gong", quien: "Ana" })();
        await jest.advanceTimersByTimeAsync(1000);
        expect(canal.messages.edit).not.toHaveBeenCalled();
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

    test("actualizar solo repinta los paneles en modo normal y no toca los de MyInstants", async () => {
        registro.sustituir(G, "c1", "m1");
        registro.sustituir(G, "c2", "m2");
        registro.guardarModo("c2", { modo: "myinstants", consulta: "risa", quien: "Ana", venceEn: Date.now() + 1 });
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
        await repintado.actualizar(client, G);
        expect(ediciones).toHaveLength(1);
        expect(ediciones[0].mensajeId).toBe("m1");
        expect(ediciones[0].payload.flags).toBe(FLAG_V2);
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
