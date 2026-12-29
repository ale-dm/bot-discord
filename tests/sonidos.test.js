// 🔊 Panel de sonidos (/sonidos): validar y guardar un sonido (formato, tamaño, nombre único, tope), la página del panel,
// y reproducir (un solo sonido a la vez, sin tocar una conversación de voz, con los permisos del canal). Sin Discord ni audio real.
const fs = require("fs");
const os = require("os");
const path = require("path");
const db = require("../src/core/db");
const sonidos = require("../src/systems/sonidos");
const conversacionVoz = require("../src/systems/conversacionVoz");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sonidos-"));
process.env.SONIDOS_DIR = dir;
const G = "g-sonidos";

beforeEach(() => {
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
});
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

const descarga =
    (bytes = 1000, ok = true) =>
    async () => ({
        ok,
        status: ok ? 200 : 404,
        arrayBuffer: async () => Buffer.alloc(bytes, 1).buffer,
    });
const subir = (nombre, nombreArchivo = "risa.mp3", bytes = 1000, ok = true) =>
    sonidos.guardar(G, {
        nombre,
        archivo: { nombreArchivo, url: "https://cdn.test/x", tamano: bytes, fetchFn: descarga(bytes, ok) },
        userId: "admin",
    });

describe("el nombre", () => {
    test("se limpia y no puede estar vacío ni pasarse de 32", () => {
        expect(sonidos.validarNombre("  Risa   fuerte ")).toEqual({ ok: true, nombre: "Risa fuerte" });
        expect(sonidos.validarNombre("   ").ok).toBe(false);
        expect(sonidos.validarNombre("x".repeat(33)).ok).toBe(false);
    });
});

describe("guardar", () => {
    test("un mp3 se guarda con su fichero y aparece en el panel", async () => {
        const r = await subir("Risa");
        expect(r.ok).toBe(true);
        expect(fs.existsSync(sonidos.rutaDe(r.sonido))).toBe(true);
        expect(sonidos.listar(G).map((s) => s.nombre)).toEqual(["Risa"]);
    });

    test("solo mp3, ogg o wav; y no más de 1 MB", async () => {
        expect((await subir("Texto", "notas.txt")).ok).toBe(false);
        expect((await subir("Grande", "gordo.mp3", 2 * 1024 * 1024)).motivo).toMatch(/1 MB/);
    });

    test("el nombre es único en el servidor, sin distinguir mayúsculas", async () => {
        expect((await subir("Aplauso")).ok).toBe(true);
        const r = await subir("APLAUSO");
        expect(r.ok).toBe(false);
        expect(r.motivo).toMatch(/Ya hay un sonido/);
    });

    test("si la descarga falla, no queda nada guardado", async () => {
        const r = await subir("Roto", "roto.mp3", 100, false);
        expect(r.ok).toBe(false);
        expect(sonidos.listar(G)).toEqual([]);
    });

    test("no hay tope de sonidos por servidor: entra el 41 (#658)", async () => {
        for (let i = 0; i < 40; i++)
            db.prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, 'x.mp3', 'a', 0)").run(
                G,
                `s${i}`,
            );
        expect((await subir("Uno más")).ok).toBe(true);
    });
});

test("borrar quita la fila y el fichero", async () => {
    const r = await subir("Borrame");
    const ruta = sonidos.rutaDe(r.sonido);
    expect(sonidos.borrarPorNombre(G, "borrame")).toBe(true);
    expect(fs.existsSync(ruta)).toBe(false);
    expect(sonidos.listar(G)).toEqual([]);
});

describe("reproducir", () => {
    const canal = (permisos = true) => ({
        id: "c1",
        name: "General",
        guild: { id: G, voiceAdapterCreator: () => {}, members: { me: {} } },
        permissionsFor: () => (permisos ? { has: () => true } : null),
    });
    const sonido = { id: 1, guildId: G, nombre: "Risa", archivo: "1.mp3" };
    function deps() {
        const conexion = { subscribe: jest.fn(), destroy: jest.fn() };
        return {
            conexion,
            unirse: jest.fn(() => conexion),
            esperarListo: async () => {},
            crearReproductor: () => new sonidos.ReproductorFalso(),
            crearRecurso: (ruta) => ({ ruta }),
            getConnection: () => undefined,
        };
    }

    test("con /voz ya dentro, suena en ese canal sin entrar ni salir", async () => {
        const d = deps();
        const conexion = { subscribe: jest.fn(), destroy: jest.fn() };
        const r = await sonidos.reproducir(G, null, sonido, { ...d, presencia: { conexion } });
        expect(r).toEqual({ ok: true });
        expect(conexion.subscribe).toHaveBeenCalled();
        expect(conexion.destroy).not.toHaveBeenCalled();
        expect(d.unirse).not.toHaveBeenCalled();
    });

    test("sin estar en voz ni con /voz, pide entrar a un canal", async () => {
        const r = await sonidos.reproducir(G, null, sonido, { ...deps(), presencia: null });
        expect(r.ok).toBe(false);
        expect(r.motivo).toMatch(/\/voz/);
    });

    test("entra, toca y se sale", async () => {
        const d = deps();
        expect(await sonidos.reproducir(G, canal(), sonido, d)).toEqual({ ok: true });
        expect(d.unirse).toHaveBeenCalledWith(expect.objectContaining({ channelId: "c1", guildId: G, selfDeaf: true }));
        expect(d.conexion.subscribe).toHaveBeenCalled();
        expect(d.conexion.destroy).toHaveBeenCalled();
    });

    test("sin permisos en el canal, no entra", async () => {
        const d = deps();
        const r = await sonidos.reproducir(G, canal(false), sonido, d);
        expect(r.ok).toBe(false);
        expect(d.unirse).not.toHaveBeenCalled();
    });

    test("si ya hay una conversación de voz, no la toca", async () => {
        const d = deps();
        d.getConnection = () => ({});
        expect((await sonidos.reproducir(G, canal(), sonido, d)).motivo).toMatch(/otra conversación/);
        expect(d.unirse).not.toHaveBeenCalled();
    });

    test("la conversación gratis por turnos propia pone el sonido en su conexión sin destruirla", async () => {
        conversacionVoz.registrar(G, { modo: "gratis", canalId: "c1" });
        const d = deps();
        const conexion = { subscribe: jest.fn(), destroy: jest.fn() };
        try {
            const r = await sonidos.reproducir(G, canal(), sonido, {
                ...d,
                presencia: null,
                getConnection: () => conexion,
                conversacionPropia: true,
            });
            expect(r).toEqual({ ok: true });
            expect(conexion.subscribe).toHaveBeenCalled();
            expect(conexion.destroy).not.toHaveBeenCalled();
            expect(d.unirse).not.toHaveBeenCalled();
        } finally {
            conversacionVoz._reiniciar();
        }
    });

    test("otra conversación (o la directa) sigue sin dejar sonar en su conexión", async () => {
        conversacionVoz.registrar(G, { modo: "directo", canalId: "c1" });
        const d = deps();
        const conexion = { subscribe: jest.fn(), destroy: jest.fn() };
        try {
            d.getConnection = () => conexion;
            const r = await sonidos.reproducir(G, canal(), sonido, { ...d, presencia: null, conversacionPropia: true });
            expect(r.motivo).toMatch(/otra conversación/);
            expect(d.unirse).not.toHaveBeenCalled();
        } finally {
            conversacionVoz._reiniciar();
        }
    });

    test("dos a la vez comparten la conexión y el bot sale al acabar (#743)", async () => {
        let reproductor;
        const d = deps();
        d.crearReproductor = jest.fn(() => {
            reproductor = new sonidos.ReproductorFalso();
            reproductor.play = () => {};
            return reproductor;
        });
        const primero = sonidos.reproducir(G, canal(), sonido, d);
        const segundo = sonidos.reproducir(G, canal(), { ...sonido, id: 2 }, d);
        await new Promise((r) => setImmediate(r));
        expect(d.unirse).toHaveBeenCalledTimes(1);
        expect(d.crearReproductor).toHaveBeenCalledTimes(1);
        expect((await sonidos.reproducir(G, canal(), sonido, { ...deps(), soloSiLibre: true })).motivo).toMatch(/Ya está sonando/);
        expect((await sonidos.reproducir(G, { ...canal(), id: "c2" }, sonido, d)).motivo).toMatch(/otro canal/);
        reproductor.emit("idle");
        expect(await primero).toEqual({ ok: true });
        expect(await segundo).toEqual({ ok: true });
        expect(d.conexion.destroy).toHaveBeenCalledTimes(1);
    });

    test("si falla al tocar, se sale igual y se libera el servidor", async () => {
        const d = deps();
        d.crearReproductor = () => {
            const r = new sonidos.ReproductorFalso();
            r.play = () => setImmediate(() => r.emit("error", new Error("roto")));
            return r;
        };
        const r = await sonidos.reproducir(G, canal(), sonido, d);
        expect(r.ok).toBe(false);
        expect(d.conexion.destroy).toHaveBeenCalled();
        expect((await sonidos.reproducir(G, canal(), sonido, deps())).ok).toBe(true);
    });
});

describe("reproducir bien: el sonido entero, sin dejar nada colgado", () => {
    const { EventEmitter } = require("events");
    const { AudioPlayerStatus } = require("@discordjs/voice");
    const sonido = { id: 1, guildId: G, nombre: "Risa", archivo: "1.mp3" };
    /** Un reproductor que se controla desde el test: Playing, Idle y error a mano. */
    function reproductorManual() {
        const r = new EventEmitter();
        r.play = jest.fn();
        r.stop = jest.fn();
        return r;
    }

    afterEach(() => jest.useRealTimers());

    test("un sonido largo no se corta a los 30 segundos: acaba cuando acaba", async () => {
        jest.useFakeTimers();
        const reproductor = reproductorManual();
        const conexion = { subscribe: jest.fn(), destroy: jest.fn() };
        const pendiente = sonidos.reproducir(G, null, sonido, {
            presencia: { conexion },
            crearReproductor: () => reproductor,
            crearRecurso: (ruta) => ({ ruta }),
        });
        jest.advanceTimersByTime(90 * 1000);
        expect(reproductor.stop).not.toHaveBeenCalled();
        expect(sonidos.sonando(G)).toBe(true);
        reproductor.emit(AudioPlayerStatus.Idle);
        expect(await pendiente).toEqual({ ok: true });
        expect(sonidos.sonando(G)).toBe(false);
    });

    test("al acabar quita la suscripción y para el reproductor", async () => {
        const reproductor = reproductorManual();
        const suscripcion = { unsubscribe: jest.fn() };
        const conexion = { subscribe: jest.fn(() => suscripcion), destroy: jest.fn() };
        const pendiente = sonidos.reproducir(G, null, sonido, {
            presencia: { conexion },
            crearReproductor: () => reproductor,
            crearRecurso: (ruta) => ({ ruta }),
        });
        reproductor.emit(AudioPlayerStatus.Idle);
        await pendiente;
        expect(suscripcion.unsubscribe).toHaveBeenCalled();
        expect(reproductor.stop).toHaveBeenCalledWith(true);
    });

    test("si el reproductor se atasca, el tope lo para (4 minutos) y el servidor queda libre", async () => {
        jest.useFakeTimers();
        const reproductor = reproductorManual();
        const conexion = { subscribe: jest.fn(), destroy: jest.fn() };
        const pendiente = sonidos.reproducir(G, null, sonido, {
            presencia: { conexion },
            crearReproductor: () => reproductor,
            crearRecurso: (ruta) => ({ ruta }),
        });
        jest.advanceTimersByTime(4 * 60 * 1000);
        expect(await pendiente).toEqual({ ok: true });
        expect(reproductor.stop).toHaveBeenCalledWith(true);
        expect(sonidos.sonando(G)).toBe(false);
    });

    test("avisa cuando el sonido empieza a sonar (no cuando acaba)", async () => {
        const reproductor = reproductorManual();
        const conexion = { subscribe: jest.fn(), destroy: jest.fn() };
        const alEmpezar = jest.fn();
        const pendiente = sonidos.reproducir(G, null, sonido, {
            presencia: { conexion },
            crearReproductor: () => reproductor,
            crearRecurso: (ruta) => ({ ruta }),
            alEmpezar,
        });
        expect(alEmpezar).not.toHaveBeenCalled();
        reproductor.emit(AudioPlayerStatus.Playing);
        expect(alEmpezar).toHaveBeenCalledTimes(1);
        expect(alEmpezar).toHaveBeenCalledWith({ entroAlCanal: false });
        reproductor.emit(AudioPlayerStatus.Idle);
        await pendiente;
    });

    test("avisa si hubo que entrar al canal cuando no estaba conectado (#881)", async () => {
        const reproductor = reproductorManual();
        const conexion = { subscribe: jest.fn(), destroy: jest.fn() };
        const alEmpezar = jest.fn();
        const d = {
            unirse: jest.fn(() => conexion),
            esperarListo: async () => {},
            crearReproductor: () => reproductor,
            crearRecurso: (ruta) => ({ ruta }),
            getConnection: () => undefined,
            alEmpezar,
        };
        const canal = {
            id: "c1",
            guild: { id: G, voiceAdapterCreator: () => {}, members: { me: {} } },
            permissionsFor: () => ({ has: () => true }),
        };
        const pendiente = sonidos.reproducir(G, canal, sonido, { ...d, presencia: null });
        await new Promise((r) => setImmediate(r));
        reproductor.emit(AudioPlayerStatus.Playing);
        expect(alEmpezar).toHaveBeenCalledWith({ entroAlCanal: true });
        reproductor.emit(AudioPlayerStatus.Idle);
        await pendiente;
    });

    test("si Discord cierra la conexión a mitad, no se espera al tope", async () => {
        const reproductor = reproductorManual();
        const conexion = Object.assign(new EventEmitter(), { subscribe: jest.fn(), destroy: jest.fn() });
        const pendiente = sonidos.reproducir(G, null, sonido, {
            presencia: { conexion },
            crearReproductor: () => reproductor,
            crearRecurso: (ruta) => ({ ruta }),
        });
        conexion.emit("destroyed");
        expect(await pendiente).toEqual({ ok: true });
        expect(sonidos.sonando(G)).toBe(false);
    });

    test("parar mientras entra destruye su conexión al momento y no se lleva la de una sesión posterior", async () => {
        const c1 = { subscribe: jest.fn(), destroy: jest.fn() };
        const c2 = { subscribe: jest.fn(), destroy: jest.fn() };
        let resolverEspera;
        const espera = new Promise((resolve) => {
            resolverEspera = resolve;
        });
        let llamadas = 0;
        const reproductor = reproductorManual();
        const canal = {
            id: "c1",
            guild: { id: G, voiceAdapterCreator: () => {}, members: { me: {} } },
            permissionsFor: () => ({ has: () => true }),
        };
        const d = {
            unirse: jest.fn(() => (++llamadas === 1 ? c1 : c2)),
            esperarListo: () => espera,
            crearReproductor: () => reproductor,
            crearRecurso: (ruta) => ({ ruta }),
            getConnection: () => undefined,
            presencia: null,
        };

        const primera = sonidos.reproducir(G, canal, sonido, d);
        expect(llamadas).toBe(1);
        expect(c1.destroy).not.toHaveBeenCalled();
        sonidos.parar(G);
        expect(c1.destroy).toHaveBeenCalledTimes(1);
        expect(await primera).toMatchObject({ ok: true, parado: true });

        const segunda = sonidos.reproducir(G, canal, { ...sonido, id: 2 }, d);
        expect(llamadas).toBe(2);
        resolverEspera();
        await new Promise((resolve) => setImmediate(resolve));
        expect(c2.destroy).not.toHaveBeenCalled();
        expect(reproductor.play).toHaveBeenCalled();
        expect(sonidos.sonando(G)).toBe(true);

        sonidos.parar(G);
        expect(await segunda).toMatchObject({ ok: true, parado: true });
    });

    test("si falla la espera a Ready se destruye una sola vez y no se corta la conexión que ha tomado /voz", async () => {
        const presencia = require("../src/systems/presencia");
        const crear = () => ({ subscribe: jest.fn(), destroy: jest.fn() });
        const reproductor = reproductorManual();
        const canal = {
            id: "c1",
            guild: { id: G, voiceAdapterCreator: () => {}, members: { me: {} } },
            permissionsFor: () => ({ has: () => true }),
        };
        const base = {
            esperarListo: async () => {
                throw new Error("sin Ready");
            },
            crearReproductor: () => reproductor,
            crearRecurso: (ruta) => ({ ruta }),
            getConnection: () => undefined,
            presencia: null,
        };

        const sola = crear();
        const r = await sonidos.reproducir(G, canal, sonido, { ...base, unirse: () => sola });
        expect(r.ok).toBe(false);
        expect(sola.destroy).toHaveBeenCalledTimes(1);

        const tomada = crear();
        const spy = jest.spyOn(presencia, "actual").mockReturnValue({ conexion: tomada });
        try {
            const r2 = await sonidos.reproducir(G, canal, sonido, { ...base, unirse: () => tomada });
            expect(r2.ok).toBe(false);
            expect(tomada.destroy).not.toHaveBeenCalled();
        } finally {
            spy.mockRestore();
        }
    });
});

describe("renombrar y cambiar el archivo (#321)", () => {
    const enDisco = (archivo) => fs.readFileSync(path.join(dir, G, archivo));
    const bajada = (bytes, relleno) => async () => ({
        ok: true,
        status: 200,
        arrayBuffer: async () => Buffer.alloc(bytes, relleno).buffer,
    });

    test("renombrar cambia el nombre y conserva el id", async () => {
        const s = (await subir("Risa vieja")).sonido;
        expect(sonidos.renombrar(G, s.id, "  Risa   de Ana ")).toMatchObject({ ok: true, sonido: { id: s.id, nombre: "Risa de Ana" } });
    });

    test("no admite el nombre de otro sonido del servidor, y sí el suyo en otras mayúsculas", async () => {
        const gol = (await subir("Gol")).sonido;
        await subir("Pitido");
        expect(sonidos.renombrar(G, gol.id, "pitido").motivo).toMatch(/Ya hay un sonido/);
        expect(sonidos.renombrar(G, gol.id, "GOL").ok).toBe(true);
    });

    test("renombrar un sonido que no existe, o a un nombre vacío, lo dice", async () => {
        const tos = (await subir("Tos")).sonido;
        expect(sonidos.renombrar(G, 999999, "Otro").motivo).toMatch(/ya no existe/);
        expect(sonidos.renombrar(G, tos.id, "   ").motivo).toMatch(/vacío/);
    });

    test("cambiar el archivo mantiene id y nombre, y el fichero nuevo sustituye al anterior", async () => {
        const campana = (await subir("Campana", "campana.mp3", 100)).sonido;
        const r = await sonidos.reemplazarArchivo(G, campana.id, {
            nombreArchivo: "campana2.mp3",
            url: "u",
            tamano: 50,
            fetchFn: bajada(50, 7),
        });
        expect(r).toMatchObject({ ok: true, sonido: { id: campana.id, nombre: "Campana", archivo: `${campana.id}.mp3` } });
        expect(enDisco(`${campana.id}.mp3`).equals(Buffer.alloc(50, 7))).toBe(true);
    });

    test("si la extensión cambia, el fichero anterior se borra", async () => {
        const bocina = (await subir("Bocina", "bocina.mp3")).sonido;
        const antes = path.join(dir, G, bocina.archivo);
        expect(fs.existsSync(antes)).toBe(true);
        const r = await sonidos.reemplazarArchivo(G, bocina.id, {
            nombreArchivo: "bocina.ogg",
            url: "u",
            tamano: 10,
            fetchFn: bajada(10, 3),
        });
        expect(r.sonido.archivo).toBe(`${bocina.id}.ogg`);
        expect(fs.existsSync(antes)).toBe(false);
        expect(fs.existsSync(path.join(dir, G, `${bocina.id}.ogg`))).toBe(true);
    });

    test("un archivo que no vale, o una descarga que falla, no toca el sonido", async () => {
        const silbato = (await subir("Silbato", "silbato.mp3", 100)).sonido;
        expect(
            (await sonidos.reemplazarArchivo(G, silbato.id, { nombreArchivo: "x.exe", url: "u", tamano: 1, fetchFn: bajada(1, 1) })).motivo,
        ).toMatch(/Formato/);
        expect(
            (await sonidos.reemplazarArchivo(G, silbato.id, { nombreArchivo: "x.mp3", url: "u", tamano: 2 * 1024 * 1024 })).motivo,
        ).toMatch(/1 MB/);
        expect(
            (await sonidos.reemplazarArchivo(G, silbato.id, { nombreArchivo: "x.mp3", url: "u", tamano: 1, fetchFn: descarga(1, false) }))
                .motivo,
        ).toMatch(/descargar/);
        expect(sonidos.obtener(G, silbato.id).archivo).toBe(silbato.archivo);
        expect(fs.existsSync(path.join(dir, G, silbato.archivo))).toBe(true);
    });
});

describe("correcciones de #468 y #469: cambio de archivo y tiempo de descarga", () => {
    const { EventEmitter } = require("events");
    const enDisco = (archivo) => fs.readFileSync(path.join(dir, G, archivo));
    const bajada = (bytes, relleno) => async () => ({
        ok: true,
        status: 200,
        arrayBuffer: async () => Buffer.alloc(bytes, relleno).buffer,
    });
    // Un reproductor que no termina hasta que se le pida (un sonido que está sonando).
    const sonando = (s) => {
        const reproductor = new EventEmitter();
        reproductor.play = () => {};
        reproductor.stop = () => {};
        const conexion = { subscribe: () => ({ unsubscribe() {} }), once() {}, off() {} };
        const pendiente = sonidos.reproducir(G, null, s, {
            presencia: { conexion },
            crearReproductor: () => reproductor,
            crearRecurso: () => ({}),
        });
        return { reproductor, pendiente };
    };

    test("mientras se descarga el cambio, ese sonido queda reservado y no puede empezar", async () => {
        const original = (await subir("Reservado", "r.mp3", 100)).sonido;
        let liberar;
        const retraso = new Promise((r) => (liberar = r));
        const cambio = sonidos.reemplazarArchivo(G, original.id, {
            nombreArchivo: "r2.mp3",
            url: "u",
            tamano: 10,
            fetchFn: async () => {
                await retraso;
                return { ok: true, status: 200, arrayBuffer: async () => Buffer.alloc(10, 9).buffer };
            },
        });
        await new Promise((r) => setImmediate(r));
        expect((await sonidos.reproducir(G, null, original)).motivo).toMatch(/cambiando ese sonido/);
        liberar();
        expect((await cambio).ok).toBe(true);
        expect(sonidos.sonando(G)).toBe(false);
    });

    test("si está sonando no se cambia, y el fichero no se toca", async () => {
        const original = (await subir("Fijo", "f.mp3", 100)).sonido;
        const { reproductor, pendiente } = sonando(original);
        await new Promise((r) => setImmediate(r));
        const r = await sonidos.reemplazarArchivo(G, original.id, {
            nombreArchivo: "f2.mp3",
            url: "u",
            tamano: 10,
            fetchFn: bajada(10, 5),
        });
        expect(r.ok).toBe(false);
        expect(r.motivo).toMatch(/está sonando/);
        expect(enDisco(original.archivo).equals(Buffer.alloc(100, 1))).toBe(true);
        reproductor.emit("idle");
        await pendiente;
    });

    test("una descarga que tarda más del tiempo límite avisa, no cambia nada y libera el servidor", async () => {
        const original = (await subir("Lenta", "l.mp3", 100)).sonido;
        const r = await sonidos.reemplazarArchivo(G, original.id, {
            nombreArchivo: "l2.mp3",
            url: "u",
            tamano: 10,
            tiempoMs: 30,
            fetchFn: (url, { signal }) => new Promise((_, rechazar) => signal.addEventListener("abort", () => rechazar(signal.reason))),
        });
        expect(r.motivo).toMatch(/tiempo agotado/);
        expect(enDisco(original.archivo).equals(Buffer.alloc(100, 1))).toBe(true);
        expect(sonidos.sonando(G)).toBe(false);
    });

    test("un adjunto que anuncia más de 1 MB se rechaza sin leer el cuerpo", async () => {
        const original = (await subir("Grande", "g.mp3", 100)).sonido;
        const arrayBuffer = jest.fn(async () => Buffer.alloc(10, 1).buffer);
        const r = await sonidos.reemplazarArchivo(G, original.id, {
            nombreArchivo: "g2.mp3",
            url: "u",
            tamano: 10,
            fetchFn: async () => ({ ok: true, status: 200, headers: new Map([["content-length", String(2 * 1024 * 1024)]]), arrayBuffer }),
        });
        expect(r.motivo).toMatch(/1 MB/);
        expect(arrayBuffer).not.toHaveBeenCalled();
        expect(sonidos.sonando(G)).toBe(false);
    });
});
