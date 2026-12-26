// 🗣️ Decir desde /sonidos (#753, #964): entra en la misma cola que /tts, respeta el máximo por nivel y el silencio,
// no da XP ni cuenta como uso y avisa de los fallos.
const { decir, MAX_FRASE } = require("../src/systems/sonidos/decir");
const tts = require("../src/systems/tts");
const reproduccion = require("../src/systems/sonidos/reproduccion");
const ajustes = require("../src/systems/sonidos/ajustes");
const usos = require("../src/systems/sonidos/usos");
const { BYTES_TRAMA, TRAMAS_DE_CORTESIA } = require("../src/systems/sonidos/mezcla");

const esperar = async (veces = 4) => {
    for (let i = 0; i < veces; i++) await new Promise((r) => setImmediate(r));
};

async function hasta(condicion, vueltas = 80) {
    for (let i = 0; i < vueltas; i++) {
        if (condicion()) return;
        await new Promise((r) => setImmediate(r));
    }
    throw new Error("La condición no se cumplió a tiempo");
}

function fuente(tramas = 1) {
    let quedan = tramas;
    const trama = Buffer.alloc(BYTES_TRAMA);
    return {
        iniciar: jest.fn(),
        leer: jest.fn(() => (quedan-- > 0 ? trama : null)),
        agotada: () => quedan <= 0,
        error: () => null,
        destruir: jest.fn(),
    };
}

function canalVoz(guildId, id = "voz-1") {
    return {
        id,
        name: `Sala ${id}`,
        guild: { id: guildId, voiceAdapterCreator: () => ({}), members: { me: { id: "bot" } } },
        permissionsFor: () => ({ has: () => true }),
    };
}

function crearEntorno(guildId, opciones = {}) {
    const conexiones = [];
    const reproductores = [];
    const mezclas = [];
    const fuentes = [];
    const deps = {
        presencia: null,
        sintetizar: opciones.sintetizar || jest.fn(async () => Buffer.from("wav")),
        crearFuente: jest.fn((ruta) => {
            const f = opciones.fuente ? opciones.fuente(fuentes.length, ruta) : fuente(1);
            fuentes.push(f);
            return f;
        }),
        crearRecurso: jest.fn((mezcla) => {
            mezclas.push(mezcla);
            return { mezcla };
        }),
        crearReproductor: jest.fn(() => {
            const { EventEmitter } = require("events");
            const r = new EventEmitter();
            r.play = jest.fn();
            r.stop = jest.fn();
            reproductores.push(r);
            return r;
        }),
        unirse: jest.fn(() => {
            const c = { subscribe: jest.fn(() => ({ unsubscribe: jest.fn() })), destroy: jest.fn() };
            conexiones.push(c);
            return c;
        }),
        esperarListo: jest.fn(async () => {}),
        getConnection: () => undefined,
        ahora: opciones.ahora ?? Date.UTC(2026, 0, 15, 12, 0),
        silencio: opciones.silencio ?? { apagado: false, desde: "", hasta: "" },
    };
    return { deps, conexiones, reproductores, mezclas, fuentes };
}

const avanzar = (mezcla, veces = 1) => {
    for (let i = 0; i < veces; i++) mezcla.siguienteTrama();
};

let n = 0;
const nuevoG = () => `g-decir-${++n}`;

afterEach(async () => {
    tts._reiniciar();
    reproduccion._reiniciar();
    await esperar();
    jest.restoreAllMocks();
});

describe("Decir en la cola de lecturas (#964)", () => {
    test("dos frases seguidas de la misma persona se encolan sin sustituirse, respetan el máximo y suenan en orden", async () => {
        const G = nuevoG();
        const cv = canalVoz(G);
        const ent = crearEntorno(G);
        const contar = jest.spyOn(ajustes, "contar");
        const apuntar = jest.spyOn(usos, "apuntar");
        const largo = "a".repeat(MAX_FRASE + 50);
        const primera = decir(G, cv, { texto: largo, voz: "es-ES-ElviraNeural", userId: "u1", autor: "Ana" }, ent.deps);
        const segunda = decir(G, cv, { texto: "otra frase", userId: "u1", autor: "Ana" }, ent.deps);
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        expect(tts.listar(G).map((l) => [l.texto, l.estado, l.origen, l.autor])).toEqual([
            ["a".repeat(MAX_FRASE), "hablando", "decir", "Ana"],
            ["otra frase", "pendiente", "decir", "Ana"],
        ]);
        expect(ent.deps.sintetizar.mock.calls[0][0]).toHaveLength(MAX_FRASE);
        expect(ent.deps.sintetizar.mock.calls[0][1].voice).toBe("es-ES-ElviraNeural");

        avanzar(ent.mezclas[0], 1);
        await hasta(() => ent.fuentes.length === 2 && tts.listar(G)[0]?.texto === "otra frase");
        await expect(primera).resolves.toEqual({ ok: true });
        expect(ent.deps.sintetizar).toHaveBeenNthCalledWith(2, "otra frase", expect.any(Object));

        avanzar(ent.mezclas[0], 1);
        await esperar();
        avanzar(ent.mezclas[0], TRAMAS_DE_CORTESIA + 1);
        await esperar();
        await expect(segunda).resolves.toEqual({ ok: true });
        expect(ent.conexiones[0].destroy).toHaveBeenCalledTimes(1);
        expect(tts.estaHablando(G)).toBe(false);
        expect(contar).not.toHaveBeenCalled();
        expect(apuntar).not.toHaveBeenCalled();
    });

    test("sin texto no encola ni sintetiza", async () => {
        const G = nuevoG();
        const ent = crearEntorno(G);
        const r = await decir(G, null, { texto: "   ", userId: "u1" }, ent.deps);
        expect(r.ok).toBe(false);
        expect(ent.deps.sintetizar).not.toHaveBeenCalled();
        expect(ent.deps.unirse).not.toHaveBeenCalled();
    });

    test("en horario de silencio no se sintetiza ni suena y lo dice", async () => {
        const G = nuevoG();
        const ent = crearEntorno(G, {
            silencio: { apagado: false, desde: "22:00", hasta: "08:00" },
            ahora: Date.UTC(2026, 0, 15, 22, 30),
        });
        const r = await decir(G, canalVoz(G), { texto: "hola", userId: "u1" }, ent.deps);
        expect(r).toEqual({ ok: false, motivo: expect.stringMatching(/silencio hasta las 08:00/) });
        expect(ent.deps.sintetizar).not.toHaveBeenCalled();
        expect(ent.deps.unirse).not.toHaveBeenCalled();
    });

    test("si falla la voz lo dice y la cola sigue con la siguiente frase", async () => {
        const G = nuevoG();
        const sintetizar = jest.fn().mockRejectedValueOnce(new Error("sin red")).mockResolvedValueOnce(Buffer.from("dos"));
        const ent = crearEntorno(G, { sintetizar });
        const fallo = decir(G, canalVoz(G), { texto: "uno", userId: "u1" }, ent.deps);
        const bien = decir(G, canalVoz(G), { texto: "dos", userId: "u1" }, ent.deps);
        await hasta(() => ent.fuentes.length === 1 && tts.listar(G)[0]?.texto === "dos");
        await expect(fallo).resolves.toMatchObject({ ok: false, motivo: /No pude generar la voz/ });
        expect(tts.listar(G)).toEqual([expect.objectContaining({ texto: "dos", origen: "decir" })]);
        avanzar(ent.mezclas[0], 1);
        await esperar();
        avanzar(ent.mezclas[0], TRAMAS_DE_CORTESIA + 1);
        await esperar();
        await expect(bien).resolves.toEqual({ ok: true });
    });
});
