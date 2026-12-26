// 🔄 Repintado del panel /voz (#969): estado al arrancar, cambios de presencia, ráfagas y paneles borrados.
const { EventEmitter } = require("events");
const db = require("../src/core/db");
const presencia = require("../src/systems/presencia");
const registro = require("../src/systems/vozPanel");
const repintado = require("../src/paneles/voz/repintado");
const { FLAG_V2 } = require("../src/panelSonidos/v2");

const G = "g-voz-repintado";
const G2 = "g-voz-repintado-otro";

function canalVoz(id = "v1") {
    return {
        id,
        name: `Sala ${id}`,
        guild: { id: G, voiceAdapterCreator: () => {}, members: { me: { id: "bot" } } },
        members: new Map(),
        permissionsFor: () => ({ has: () => true }),
    };
}
const deps = () => {
    const c = new EventEmitter();
    c.subscribe = jest.fn();
    c.destroy = jest.fn(() => c.emit("destroyed"));
    return { unirse: jest.fn(() => c), esperarListo: async () => {} };
};
const textos = (payload) =>
    JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)))
        .components[0].components.filter((c) => c.type === 10)
        .map((c) => c.content);

function cliente() {
    const ediciones = [];
    const fetch = jest.fn(async (canalId) => ({
        messages: {
            edit: jest.fn(async (mensajeId, payload) => {
                ediciones.push({ canalId, mensajeId, payload });
            }),
        },
    }));
    return { client: { channels: { fetch } }, ediciones, fetch };
}

beforeEach(() => {
    jest.useFakeTimers();
    presencia.desconectar(G);
    presencia.desconectar(G2);
    db.prepare("DELETE FROM panel_voz").run();
    repintado._reiniciar();
});
afterEach(() => {
    presencia.desconectar(G);
    presencia.desconectar(G2);
    repintado._reiniciar();
    jest.useRealTimers();
    jest.restoreAllMocks();
});

test("al arrancar repinta todos los paneles guardados con el estado actual", async () => {
    registro.sustituir(G, "c1", "m1");
    registro.sustituir(G2, "c2", "m2");
    const { client, ediciones } = cliente();
    repintado.conectar(client);
    await jest.advanceTimersByTimeAsync(0);
    expect(ediciones.map((e) => e.mensajeId).sort()).toEqual(["m1", "m2"]);
    expect(ediciones.every((e) => e.payload.flags === FLAG_V2)).toBe(true);
    expect(textos(ediciones[0].payload).join("\n")).toContain("no estoy en ningún canal");

    await presencia.conectar(canalVoz("v1"), { deps: deps() });
    await jest.advanceTimersByTimeAsync(1000);
    const trasArranque = ediciones.at(-1);
    expect(textos(trasArranque.payload).join("\n")).toContain("Estoy en **Sala v1**");
});

test("cambiar la presencia repinta todos los paneles del servidor y solo los suyos", async () => {
    registro.sustituir(G, "c1", "m1");
    registro.sustituir(G, "c2", "m2");
    registro.sustituir(G2, "c3", "m3");
    const { client, ediciones } = cliente();
    repintado.conectar(client);
    await jest.advanceTimersByTimeAsync(0);
    ediciones.length = 0;

    await presencia.conectar(canalVoz("v1"), { deps: deps() });
    await jest.advanceTimersByTimeAsync(0);
    expect(ediciones.map((e) => e.mensajeId).sort()).toEqual(["m1", "m2"]);
    expect(ediciones.every((e) => textos(e.payload).join("\n").includes("**Sala v1**"))).toBe(true);

    ediciones.length = 0;
    presencia.renovar(G, 60);
    await jest.advanceTimersByTimeAsync(1000);
    expect(ediciones.map((e) => e.mensajeId).sort()).toEqual(["m1", "m2"]);
    expect(ediciones.every((e) => textos(e.payload).join("\n").includes("hasta"))).toBe(true);

    ediciones.length = 0;
    presencia.desconectar(G);
    await jest.advanceTimersByTimeAsync(1000);
    expect(ediciones.map((e) => e.mensajeId).sort()).toEqual(["m1", "m2"]);
    expect(ediciones.every((e) => textos(e.payload).join("\n").includes("no estoy en ningún canal"))).toBe(true);
});

test("las ráfagas de cambios se agrupan como en el panel de sonidos", async () => {
    registro.sustituir(G, "c1", "m1");
    const { client, ediciones } = cliente();
    repintado.conectar(client);
    await jest.advanceTimersByTimeAsync(0);
    ediciones.length = 0;

    await presencia.conectar(canalVoz("v1"), { deps: deps() });
    await jest.advanceTimersByTimeAsync(0);
    expect(ediciones).toHaveLength(1); // el primer cambio pinta al instante
    presencia.renovar(G, 60);
    presencia.renovar(G, 60);
    presencia.desconectar(G);
    await jest.advanceTimersByTimeAsync(999);
    expect(ediciones).toHaveLength(1);
    await jest.advanceTimersByTimeAsync(1);
    expect(ediciones).toHaveLength(2);
    expect(textos(ediciones[1].payload).join("\n")).toContain("no estoy en ningún canal");
});

test("olvida el panel cuyo mensaje o canal ya no existe, y no pierde los demás", async () => {
    registro.sustituir(G, "c1", "m1");
    registro.sustituir(G, "c2", "m2");
    registro.sustituir(G, "c3", "m3");
    const client = {
        channels: {
            fetch: jest.fn(async (canalId) => {
                if (canalId === "c1") throw Object.assign(new Error("sin canal"), { code: 10003 });
                return {
                    messages: {
                        edit: jest.fn(async () => {
                            if (canalId === "c2") throw Object.assign(new Error("sin mensaje"), { code: 10008 });
                        }),
                    },
                };
            }),
        },
    };
    await repintado.actualizar(client, G);
    expect(registro.delCanal("c1")).toBeNull();
    expect(registro.delCanal("c2")).toBeNull();
    expect(registro.delCanal("c3")).not.toBeNull();
});

test("otro error al repintar no borra el registro ni rompe los demás", async () => {
    registro.sustituir(G, "c1", "m1");
    const client = {
        channels: {
            fetch: jest.fn(async () => ({
                messages: {
                    edit: jest.fn(async () => {
                        throw Object.assign(new Error("fallo temporal"), { code: 500 });
                    }),
                },
            })),
        },
    };
    await expect(repintado.actualizar(client, G)).resolves.toBeUndefined();
    expect(registro.delCanal("c1")).not.toBeNull();
});
