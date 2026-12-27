// 🗣️ Cola de /tts, mezclada con los sonidos (#963): una conexión y un reproductor por servidor, lecturas de una en una,
// mezcla con sonidos, retención entre frases, fallos que no borran la cola de los demás, silencio, conversación y ⏹️ Parar.
// Sin Discord, ffmpeg ni red: fuentes y conexiones falsas; la mezcla se avanza a mano.
const { EventEmitter } = require("events");
const tts = require("../src/systems/tts");
const reproduccion = require("../src/systems/sonidos/reproduccion");
const sonidos = require("../src/systems/sonidos");
const ocupacion = require("../src/systems/ocupacion");
const conectarVoz = require("../src/systems/conectarVoz");
const guildSettings = require("../src/systems/guildSettings");
const vozUltima = require("../src/systems/vozUltima");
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

function fuente(tramas = 1, error = null) {
    let quedan = tramas;
    const trama = Buffer.alloc(BYTES_TRAMA);
    return {
        iniciar: jest.fn(),
        leer: jest.fn(() => {
            if (quedan <= 0) return null;
            quedan--;
            return trama;
        }),
        agotada: () => quedan <= 0,
        error: () => error,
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
        presencia: opciones.presencia !== undefined ? opciones.presencia : null,
        sintetizar: opciones.sintetizar || jest.fn(async () => Buffer.from("wav")),
        crearFuente: jest.fn((ruta, extra) => {
            const f = opciones.fuente ? opciones.fuente(fuentes.length, ruta, extra) : fuente(1);
            fuentes.push(f);
            return f;
        }),
        crearRecurso: jest.fn((mezcla) => {
            mezclas.push(mezcla);
            return { mezcla };
        }),
        crearReproductor: jest.fn(() => {
            const r = new EventEmitter();
            r.play = jest.fn();
            r.stop = jest.fn();
            reproductores.push(r);
            return r;
        }),
        unirse:
            opciones.unirse ||
            jest.fn(() => {
                const c = { subscribe: jest.fn(() => ({ unsubscribe: jest.fn() })), destroy: jest.fn() };
                conexiones.push(c);
                return c;
            }),
        esperarListo: opciones.esperarListo || jest.fn(async () => {}),
        getConnection: () => undefined,
        ahora: opciones.ahora ?? Date.UTC(2026, 0, 15, 12, 0),
    };
    if (opciones.silencio !== undefined) deps.silencio = opciones.silencio;
    else if (!opciones.usarAjustesSilencio) deps.silencio = { apagado: false, desde: "", hasta: "" };
    if (opciones.conversacion !== undefined) deps.conversacion = opciones.conversacion;
    return { deps, conexiones, reproductores, mezclas, fuentes };
}

function datos(canal, extra = {}) {
    return {
        texto: "Hola a todos",
        voz: { voz: "es-ES-AlvaroNeural", velocidad: 0, tono: 0, volumen: 0 },
        usuarioId: "u1",
        autor: "Ana",
        canal,
        origen: "tts",
        avisar: jest.fn(),
        ...extra,
    };
}

const avanzar = (mezcla, veces = 1) => {
    for (let i = 0; i < veces; i++) mezcla.siguienteTrama();
};

let n = 0;
const nuevoG = () => `g-tts-cola-${++n}`;

afterEach(async () => {
    tts._reiniciar();
    reproduccion._reiniciar();
    await esperar();
    jest.restoreAllMocks();
});

describe("por la mezcla de sonidos", () => {
    test("una lectura suena con la conexión y el reproductor de la mezcla, y la conexión se cierra al acabar", async () => {
        const G = nuevoG();
        const ent = crearEntorno(G);
        const r = tts.encolar(G, datos(canalVoz(G)), ent.deps);
        expect(r).toMatchObject({ ok: true, arranca: true, posicion: 1 });
        await hasta(() => ent.mezclas.length === 1 && ent.fuentes.length === 1);
        expect(ent.conexiones).toHaveLength(1);
        expect(ent.reproductores).toHaveLength(1);
        expect(tts.listar(G)[0]).toMatchObject({
            id: r.id,
            autor: "Ana",
            usuarioId: "u1",
            texto: "Hola a todos",
            origen: "tts",
            estado: "hablando",
        });
        avanzar(ent.mezclas[0], 1);
        await esperar();
        avanzar(ent.mezclas[0], TRAMAS_DE_CORTESIA + 1);
        await esperar();
        expect(ent.conexiones[0].destroy).toHaveBeenCalledTimes(1);
        expect(tts.estaHablando(G)).toBe(false);
    });

    test("un sonido y una lectura suenan a la vez aunque el sonido se pida antes", async () => {
        const G = nuevoG();
        const cv = canalVoz(G);
        const ent = crearEntorno(G, { fuente: (i) => fuente(i === 0 ? 500 : 1) });
        reproduccion.sumar(G, { canal: cv, presente: null, sonidoId: 1, ruta: "s.wav", volumen: 1 }, ent.deps);
        tts.encolar(G, datos(cv, { texto: "Hola" }), ent.deps);
        await hasta(() => ent.fuentes.length === 2 && ent.mezclas.length === 1);
        expect(ent.mezclas[0].voces.size).toBe(2);
        expect(ent.conexiones).toHaveLength(1);
        expect(ent.reproductores).toHaveLength(1);
        avanzar(ent.mezclas[0], 1);
        await esperar();
        // La lectura ha terminado y el sonido sigue sonando en la misma sesión.
        expect(ent.mezclas[0].voces.size).toBe(1);
        expect(ent.conexiones[0].destroy).not.toHaveBeenCalled();
    });

    test("un sonido que llega con una lectura sonando se suma a la misma mezcla", async () => {
        const G = nuevoG();
        const cv = canalVoz(G);
        const ent = crearEntorno(G, { fuente: () => fuente(500) });
        tts.encolar(G, datos(cv), ent.deps);
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        reproduccion.sumar(G, { canal: cv, presente: null, sonidoId: 2, ruta: "s.wav", volumen: 1 }, ent.deps);
        await hasta(() => ent.fuentes.length === 2);
        expect(ent.mezclas[0].voces.size).toBe(2);
        expect(ent.conexiones).toHaveLength(1);
        expect(ent.reproductores).toHaveLength(1);
    });

    test("más de 5 sonidos a la vez no expulsan la lectura", async () => {
        const G = nuevoG();
        const cv = canalVoz(G);
        const ent = crearEntorno(G, { fuente: () => fuente(100) });
        const r = tts.encolar(G, datos(cv, { texto: "larga" }), ent.deps);
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        for (let i = 0; i < 6; i++) {
            reproduccion.sumar(G, { canal: cv, presente: null, sonidoId: 100 + i, ruta: `s${i}.wav`, volumen: 1 }, ent.deps);
        }
        await esperar();
        expect(ent.fuentes[0].destruir).not.toHaveBeenCalled();
        expect(tts.listar(G)).toEqual([expect.objectContaining({ id: r.id, estado: "hablando" })]);
        expect(ent.mezclas[0].voces.size).toBe(6); // la lectura + 5 sonidos (el sexto quita el sonido más antiguo)
        expect(reproduccion.quitar(G, `tts:${r.id}`)).toBe(true);
        await esperar();
        expect(ent.mezclas[0].voces.size).toBe(5);
    });
});

describe("cola de lecturas", () => {
    test("dos /tts casi a la vez comparten una sola conexión y una lectura va detrás de otra sin salir entre frases", async () => {
        const G = nuevoG();
        const cv = canalVoz(G);
        let resolverSegunda;
        const segunda = new Promise((r) => (resolverSegunda = r));
        const sintetizar = jest
            .fn()
            .mockResolvedValueOnce(Buffer.from("uno"))
            .mockImplementationOnce(() => segunda);
        const ent = crearEntorno(G, { sintetizar, fuente: () => fuente(1) });
        const a = tts.encolar(G, datos(cv, { texto: "uno" }), ent.deps);
        const b = tts.encolar(G, datos(cv, { texto: "dos", avisar: jest.fn() }), ent.deps);
        expect(a).toMatchObject({ ok: true, arranca: true, posicion: 1 });
        expect(b).toMatchObject({ ok: true, arranca: false, posicion: 1 });
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        expect(tts.listar(G).map((l) => [l.texto, l.estado])).toEqual([
            ["uno", "hablando"],
            ["dos", "pendiente"],
        ]);
        expect(ocupacion.ocupado(G, "tts")).toBe(true);
        expect(ocupacion.esperaPendiente(G)).toBe(ocupacion.REINTENTO_CORTO_MS);

        avanzar(ent.mezclas[0], 1);
        await esperar();
        // Entre frase y frase, con la siguiente aún generándose, la sesión y la ocupación siguen vivas.
        avanzar(ent.mezclas[0], TRAMAS_DE_CORTESIA + 5);
        await esperar();
        expect(ent.conexiones[0].destroy).not.toHaveBeenCalled();
        expect(ent.reproductores).toHaveLength(1);
        expect(tts.estaHablando(G)).toBe(true);
        const salir = conectarVoz.salir(G, { presencia: { actual: () => null }, getConnection: () => null });
        expect(salir.ok).toBe(false);
        expect(salir.aviso).toMatch(/\/voz/);

        resolverSegunda(Buffer.from("dos"));
        await hasta(() => ent.fuentes.length === 2 && tts.listar(G)[0]?.texto === "dos");
        expect(ent.conexiones).toHaveLength(1);
        expect(ent.mezclas).toHaveLength(1);
        expect(ent.reproductores).toHaveLength(1);
        expect(ent.deps.sintetizar).toHaveBeenNthCalledWith(2, "dos", {
            voice: "es-ES-AlvaroNeural",
            velocidad: 0,
            tono: 0,
            volumen: 0,
        });

        avanzar(ent.mezclas[0], 1);
        await esperar();
        avanzar(ent.mezclas[0], TRAMAS_DE_CORTESIA + 1);
        await esperar();
        expect(ent.conexiones[0].destroy).toHaveBeenCalledTimes(1);
        expect(tts.estaHablando(G)).toBe(false);
        expect(ocupacion.ocupado(G, "tts")).toBe(false);
        expect(ocupacion.esperaPendiente(G)).toBe(0);
    });

    test("una lectura nueva justo al acabar la cola no se corta y reutiliza la sesión abierta", async () => {
        const G = nuevoG();
        const cv = canalVoz(G);
        const ent = crearEntorno(G, { fuente: () => fuente(1) });
        tts.encolar(G, datos(cv, { texto: "uno" }), ent.deps);
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        avanzar(ent.mezclas[0], 1);
        await esperar();
        expect(tts.estaHablando(G)).toBe(false);
        // La mezcla aún no ha cumplido los 500 ms de cortesía: entra la nueva lectura.
        const r = tts.encolar(G, datos(cv, { texto: "dos" }), ent.deps);
        expect(r.ok).toBe(true);
        await hasta(() => ent.fuentes.length === 2);
        expect(ent.conexiones).toHaveLength(1);
        expect(ent.mezclas).toHaveLength(1);
        expect(ent.reproductores).toHaveLength(1);
        expect(tts.listar(G)[0]).toMatchObject({ texto: "dos", estado: "hablando" });
        avanzar(ent.mezclas[0], 1);
        await esperar();
        expect(ent.fuentes[1].leer).toHaveBeenCalled();
        avanzar(ent.mezclas[0], TRAMAS_DE_CORTESIA + 1);
        await esperar();
        expect(ent.conexiones[0].destroy).toHaveBeenCalledTimes(1);
    });

    test("máximo 500 caracteres por lectura, con la voz y sus ajustes al sintetizar", async () => {
        const G = nuevoG();
        const ent = crearEntorno(G);
        const voz = { voz: "es-ES-ElviraNeural", velocidad: 20, tono: -5, volumen: 10 };
        const r = tts.encolar(G, datos(canalVoz(G), { texto: `  ${"x".repeat(600)}  `, voz }), ent.deps);
        expect(r.ok).toBe(true);
        await hasta(() => ent.fuentes.length === 1);
        expect(tts.listar(G)[0].texto).toHaveLength(500);
        expect(ent.deps.sintetizar).toHaveBeenCalledWith("x".repeat(500), {
            voice: "es-ES-ElviraNeural",
            velocidad: 20,
            tono: -5,
            volumen: 10,
        });
    });

    test("dos lecturas seguidas con velocidades distintas aplican la de cada una sin cambiar la de la otra", async () => {
        const G = nuevoG();
        const cv = canalVoz(G);
        const ent = crearEntorno(G, { fuente: () => fuente(1) });
        const lenta = { voz: "es-ES-AlvaroNeural", velocidad: -10, tono: 0, volumen: 0 };
        const rapida = { voz: "es-ES-ElviraNeural", velocidad: 30, tono: 0, volumen: 0 };
        tts.encolar(G, datos(cv, { texto: "lenta", voz: lenta }), ent.deps);
        tts.encolar(G, datos(cv, { texto: "rapida", voz: rapida }), ent.deps);
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        expect(tts.listar(G).map((l) => l.voz)).toEqual([lenta, rapida]);
        expect(ent.deps.sintetizar).toHaveBeenNthCalledWith(1, "lenta", {
            voice: "es-ES-AlvaroNeural",
            velocidad: -10,
            tono: 0,
            volumen: 0,
        });

        avanzar(ent.mezclas[0], 1);
        await esperar();
        avanzar(ent.mezclas[0], TRAMAS_DE_CORTESIA + 1);
        await esperar();
        await hasta(() => ent.fuentes.length === 2);
        expect(ent.deps.sintetizar).toHaveBeenNthCalledWith(2, "rapida", {
            voice: "es-ES-ElviraNeural",
            velocidad: 30,
            tono: 0,
            volumen: 0,
        });
    });

    test("sin texto no se encola nada", async () => {
        const G = nuevoG();
        const ent = crearEntorno(G);
        const r = tts.encolar(G, datos(canalVoz(G), { texto: "   " }), ent.deps);
        expect(r).toMatchObject({ ok: false });
        expect(ent.deps.sintetizar).not.toHaveBeenCalled();
        expect(ent.deps.unirse).not.toHaveBeenCalled();
    });

    test("la última lectura de /voz se guarda para repetir y la de 🗣️ Decir no la sustituye", async () => {
        const G = nuevoG();
        const ent = crearEntorno(G);
        const cv = canalVoz(G);
        const voz = { voz: "es-ES-ElviraNeural", velocidad: 30, tono: -5, volumen: 10 };
        expect(vozUltima.obtener(G)).toBeNull();
        tts.encolar(G, datos(cv, { texto: "Desde sonidos", voz, origen: "decir" }), ent.deps);
        expect(vozUltima.obtener(G)).toBeNull();
        tts.encolar(G, datos(cv, { texto: "Hola /voz", voz, origen: "tts" }), ent.deps);
        expect(vozUltima.obtener(G)).toEqual({ texto: "Hola /voz", voz });
        tts.encolar(G, datos(cv, { texto: "Otra de sonidos", voz: { ...voz, voz: "es-MX-JorgeNeural" }, origen: "decir" }), ent.deps);
        expect(vozUltima.obtener(G)).toEqual({ texto: "Hola /voz", voz });
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
    });
});

describe("fallos que no borran la cola de los demás", () => {
    test("si la síntesis de una lectura falla, se avisa a quien la pidió y la siguiente suena", async () => {
        const G = nuevoG();
        const cv = canalVoz(G);
        const sintetizar = jest.fn().mockRejectedValueOnce(new Error("sin red")).mockResolvedValueOnce(Buffer.from("dos"));
        const ent = crearEntorno(G, { sintetizar });
        const avisarA = jest.fn(() => {
            throw new Error("interacción caducada");
        });
        const avisarB = jest.fn();
        tts.encolar(G, datos(cv, { texto: "malo", avisar: avisarA }), ent.deps);
        tts.encolar(G, datos(cv, { texto: "bueno", avisar: avisarB }), ent.deps);
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        expect(avisarA).toHaveBeenCalledWith("❌ No he podido generar el audio ahora mismo. Prueba otra vez en un rato.");
        expect(avisarB).not.toHaveBeenCalled();
        expect(tts.listar(G)[0]).toMatchObject({ texto: "bueno", estado: "hablando" });
    });

    test("si falla la conexión de una lectura, se avisa y el siguiente intento vuelve a conectar", async () => {
        const G = nuevoG();
        const cv = canalVoz(G);
        const esperarListo = jest.fn().mockRejectedValueOnce(new Error("timeout")).mockResolvedValueOnce();
        const ent = crearEntorno(G, { esperarListo });
        const avisarA = jest.fn();
        const avisarB = jest.fn();
        tts.encolar(G, datos(cv, { texto: "uno", avisar: avisarA }), ent.deps);
        tts.encolar(G, datos(cv, { texto: "dos", avisar: avisarB }), ent.deps);
        await hasta(() => ent.fuentes.length === 2 && ent.mezclas.length === 1);
        expect(ent.conexiones).toHaveLength(2);
        expect(ent.conexiones[0].destroy).toHaveBeenCalledTimes(1);
        expect(avisarA).toHaveBeenCalledWith("❌ No pude conectarme al canal de voz.");
        expect(avisarB).not.toHaveBeenCalled();
        expect(tts.listar(G)[0]).toMatchObject({ texto: "dos", estado: "hablando" });
        avanzar(ent.mezclas[0], 1);
        await esperar();
        avanzar(ent.mezclas[0], TRAMAS_DE_CORTESIA + 1);
        await esperar();
        expect(ent.conexiones[1].destroy).toHaveBeenCalledTimes(1);
    });

    test("un canal donde no se oiría al que pide se rechaza sin tocar la cola ni los demás", async () => {
        const G = nuevoG();
        const ent = crearEntorno(G, { fuente: () => fuente(50) });
        const r1 = tts.encolar(G, datos(canalVoz(G, "voz-A"), { texto: "uno" }), ent.deps);
        await hasta(() => ent.mezclas.length === 1);
        const rB = tts.encolar(G, datos(canalVoz(G, "voz-B"), { texto: "otro" }), ent.deps);
        expect(rB).toMatchObject({ ok: false, motivo: "❌ Estoy tocando sonidos en otro canal de voz." });
        expect(tts.listar(G)).toEqual([expect.objectContaining({ id: r1.id, texto: "uno" })]);
        expect(ent.deps.sintetizar).toHaveBeenCalledTimes(1);
        expect(ent.conexiones).toHaveLength(1);
    });

    test("con /voz en otro canal lo dice y no toca la cola; en su canal usa su conexión sin entrar de nuevo", async () => {
        const G = nuevoG();
        const conexion = { subscribe: jest.fn(() => ({ unsubscribe: jest.fn() })), destroy: jest.fn() };
        const presencia = { canalId: "voz-A", canalNombre: "Sala A", conexion };
        const ent = crearEntorno(G, { presencia });
        const otro = tts.encolar(G, datos(canalVoz(G, "voz-B"), { texto: "otro" }), ent.deps);
        expect(otro).toMatchObject({ ok: false, motivo: expect.stringMatching(/estoy en \*\*Sala A\*\* por \/voz/) });
        expect(ent.deps.sintetizar).not.toHaveBeenCalled();
        tts.encolar(G, datos(canalVoz(G, "voz-A"), { texto: "aquí" }), ent.deps);
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        expect(ent.deps.unirse).not.toHaveBeenCalled();
        expect(conexion.subscribe).toHaveBeenCalled();
        expect(conexion.destroy).not.toHaveBeenCalled();
    });
});

describe("reglas de silencio, conversación y paradas", () => {
    test("respeta el horario de silencio y los sonidos apagados de los ajustes", async () => {
        const G = nuevoG();
        const ent = crearEntorno(G, {
            silencio: { apagado: false, desde: "22:00", hasta: "08:00" },
            ahora: Date.UTC(2026, 0, 15, 22, 30),
        });
        expect(tts.encolar(G, datos(canalVoz(G)), ent.deps)).toEqual({
            ok: false,
            motivo: "🌙 Los sonidos están en silencio hasta las 08:00.",
        });
        expect(ent.deps.sintetizar).not.toHaveBeenCalled();

        const G2 = nuevoG();
        guildSettings.setSetting(G2, "sonidos.apagado", true);
        const ent2 = crearEntorno(G2, { usarAjustesSilencio: true });
        expect(tts.encolar(G2, datos(canalVoz(G2)), ent2.deps)).toEqual({
            ok: false,
            motivo: "🌙 Los sonidos están apagados.",
        });
        expect(ent2.deps.sintetizar).not.toHaveBeenCalled();
        guildSettings.setSetting(G2, "sonidos.apagado", false);
    });

    test("durante una /conversación avisa y no la corta", async () => {
        const G = nuevoG();
        const quitar = ocupacion.registrar("conversacion", (g) => g === G, ocupacion.REINTENTO_LARGO_MS);
        try {
            const ent = crearEntorno(G);
            const r = tts.encolar(G, datos(canalVoz(G)), ent.deps);
            expect(r).toMatchObject({ ok: false, motivo: expect.stringMatching(/conversación de voz.*no la corto.*\/voz o Decir/) });
            expect(ent.deps.sintetizar).not.toHaveBeenCalled();
            expect(ent.deps.unirse).not.toHaveBeenCalled();
        } finally {
            quitar();
        }
    });

    test("cada lectura guarda su origen y se para sola sin cortar los sonidos ni las demás", async () => {
        const G = nuevoG();
        const cv = canalVoz(G);
        const ent = crearEntorno(G, { fuente: () => fuente(100) });
        const r1 = tts.encolar(G, datos(cv, { texto: "uno" }), ent.deps);
        const r2 = tts.encolar(G, datos(cv, { texto: "dos", origen: "decir", autor: "Luis" }), ent.deps);
        const r3 = tts.encolar(G, datos(cv, { texto: "tres" }), ent.deps);
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        let sonidoAcabado = false;
        reproduccion
            .sumar(G, { canal: cv, presente: null, sonidoId: 7, ruta: "s.wav", volumen: 1 }, ent.deps)
            .then(() => (sonidoAcabado = true));
        await hasta(() => ent.fuentes.length === 2);
        expect(tts.listar(G).map((l) => l.texto)).toEqual(["uno", "dos", "tres"]);
        expect(tts.listar(G)[1]).toMatchObject({ origen: "decir", autor: "Luis", estado: "pendiente" });

        expect(tts.pararLectura(G, r2.id)).toBe(true);
        expect(tts.listar(G).map((l) => l.texto)).toEqual(["uno", "tres"]);
        expect(tts.pararLectura(G, r1.id)).toBe(true);
        await hasta(() => ent.fuentes.length === 3 && tts.listar(G)[0]?.texto === "tres");
        expect(sonidoAcabado).toBe(false);
        expect(ent.fuentes[0].destruir).toHaveBeenCalled();
        expect(ent.fuentes[1].destruir).not.toHaveBeenCalled();
        expect(ent.mezclas[0].voces.size).toBe(2); // sonido + lectura tres
        expect(ent.conexiones).toHaveLength(1);
        expect(ent.mezclas).toHaveLength(1);
        expect(reproduccion.quitar(G, `tts:${r3.id}`)).toBe(true);
        await esperar();
        expect(sonidoAcabado).toBe(false);
    });

    test("parar una lectura mientras se está generando no rompe la cola y sigue la siguiente", async () => {
        const G = nuevoG();
        let resolverPrimera;
        const primera = new Promise((r) => (resolverPrimera = r));
        const sintetizar = jest
            .fn()
            .mockImplementationOnce(() => primera)
            .mockResolvedValueOnce(Buffer.from("dos"));
        const ent = crearEntorno(G, { sintetizar });
        const r1 = tts.encolar(G, datos(canalVoz(G), { texto: "uno" }), ent.deps);
        tts.encolar(G, datos(canalVoz(G), { texto: "dos" }), ent.deps);
        await hasta(() => sintetizar.mock.calls.length === 1);
        expect(tts.pararLectura(G, r1.id)).toBe(true);
        resolverPrimera(Buffer.from("uno"));
        await hasta(() => ent.fuentes.length === 1 && tts.listar(G)[0]?.texto === "dos");
        expect(ent.deps.sintetizar).toHaveBeenLastCalledWith("dos", expect.any(Object));
    });

    test("⏹️ Parar de /sonidos quita los sonidos sin cortar las lecturas y la cola sigue", async () => {
        const G = nuevoG();
        const cv = canalVoz(G);
        const ent = crearEntorno(G, { fuente: (i) => fuente(i === 1 ? 50 : 1) });
        tts.encolar(G, datos(cv, { texto: "uno" }), ent.deps);
        tts.encolar(G, datos(cv, { texto: "dos" }), ent.deps);
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        let sonidoAcabado = false;
        reproduccion
            .sumar(G, { canal: cv, presente: null, sonidoId: 3, ruta: "s.wav", volumen: 1 }, ent.deps)
            .then(() => (sonidoAcabado = true));
        await hasta(() => ent.fuentes.length === 2);
        expect(ent.mezclas[0].voces.size).toBe(2);
        expect(sonidos.parar(G)).toBe(true);
        await esperar();
        expect(sonidoAcabado).toBe(true);
        expect(ent.mezclas[0].voces.size).toBe(1);
        expect(tts.listar(G)[0]).toMatchObject({ texto: "uno", estado: "hablando" });

        avanzar(ent.mezclas[0], 1);
        await hasta(() => ent.fuentes.length === 3 && tts.listar(G)[0]?.texto === "dos");
        expect(ent.conexiones).toHaveLength(1);
        expect(ent.reproductores).toHaveLength(1);
        expect(sonidos.parar(G)).toBe(false); // solo queda una lectura, que no se toca
        expect(tts.listar(G)[0]).toMatchObject({ texto: "dos", estado: "hablando" });
    });

    test("⏹️ Parar cancela la lectura de Decir que se genera y las pendientes, y la de /tts de detrás suena", async () => {
        const G = nuevoG();
        const cv = canalVoz(G);
        let resolverPrimera;
        const primera = new Promise((r) => (resolverPrimera = r));
        const sintetizar = jest
            .fn()
            .mockImplementationOnce(() => primera)
            .mockResolvedValueOnce(Buffer.from("tts"));
        const ent = crearEntorno(G, { sintetizar });
        const avisarDecir = jest.fn();
        tts.encolar(G, datos(cv, { texto: "decir uno", origen: "decir", autor: "Luis", avisar: avisarDecir }), ent.deps);
        tts.encolar(G, datos(cv, { texto: "decir dos", origen: "decir", avisar: avisarDecir }), ent.deps);
        tts.encolar(G, datos(cv, { texto: "tts" }), ent.deps);
        await hasta(() => sintetizar.mock.calls.length === 1);
        expect(tts.listar(G).map((l) => [l.texto, l.origen, l.estado])).toEqual([
            ["decir uno", "decir", "hablando"],
            ["decir dos", "decir", "pendiente"],
            ["tts", "tts", "pendiente"],
        ]);
        expect(sonidos.parar(G)).toBe(true);
        expect(sonidos.parar(G)).toBe(false);
        expect(tts.listar(G).map((l) => l.texto)).toEqual(["decir uno", "tts"]);

        resolverPrimera(Buffer.from("decir uno"));
        await hasta(() => ent.fuentes.length === 1 && tts.listar(G)[0]?.texto === "tts");
        expect(ent.deps.sintetizar).toHaveBeenNthCalledWith(2, "tts", expect.any(Object));
        expect(avisarDecir).not.toHaveBeenCalled();
        avanzar(ent.mezclas[0], 1);
        await esperar();
        avanzar(ent.mezclas[0], TRAMAS_DE_CORTESIA + 1);
        await esperar();
        expect(ent.conexiones[0].destroy).toHaveBeenCalledTimes(1);
        expect(tts.estaHablando(G)).toBe(false);
    });

    test("⏹️ Parar quita una lectura de Decir pendiente y deja seguir la de /tts que suena", async () => {
        const G = nuevoG();
        const cv = canalVoz(G);
        const ent = crearEntorno(G, { fuente: () => fuente(50) });
        tts.encolar(G, datos(cv, { texto: "tts" }), ent.deps);
        tts.encolar(G, datos(cv, { texto: "decir pendiente", origen: "decir" }), ent.deps);
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        expect(sonidos.parar(G)).toBe(true);
        expect(tts.listar(G).map((l) => [l.texto, l.estado])).toEqual([["tts", "hablando"]]);
        expect(ent.fuentes).toHaveLength(1);
        expect(ent.conexiones[0].destroy).not.toHaveBeenCalled();
        avanzar(ent.mezclas[0], 50 + TRAMAS_DE_CORTESIA + 1);
        await esperar();
        expect(ent.conexiones[0].destroy).toHaveBeenCalledTimes(1);
    });

    test("saltar una lectura pendiente por id no corta una conversación ni la que está sonando", async () => {
        const G = nuevoG();
        const cv = canalVoz(G);
        const ent = crearEntorno(G, { fuente: () => fuente(100) });
        tts.encolar(G, datos(cv, { texto: "uno" }), ent.deps);
        const r2 = tts.encolar(G, datos(cv, { texto: "dos" }), ent.deps);
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        const quitarConversacion = ocupacion.registrar("conversacion", (g) => g === G, ocupacion.REINTENTO_LARGO_MS);
        try {
            expect(tts.pararLectura(G, r2.id)).toBe(true);
            expect(ocupacion.ocupado(G, "conversacion")).toBe(true);
            expect(tts.listar(G).map((l) => l.texto)).toEqual(["uno"]);
            expect(ent.fuentes[0].destruir).not.toHaveBeenCalled();
            expect(ent.mezclas[0].voces.size).toBe(1);
            expect(ent.conexiones[0].destroy).not.toHaveBeenCalled();
        } finally {
            quitarConversacion();
        }
    });
});
