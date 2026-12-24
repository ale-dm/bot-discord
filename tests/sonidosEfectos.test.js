// 🎚️ Efectos del siguiente sonido (#761, #656): estado, filtros reales de ffmpeg, consumo al empezar a sonar,
// aislamiento entre personas y «Sonando ahora». Sin Discord ni audio real salvo ffmpeg local en la prueba de filtros.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { EventEmitter } = require("events");
const { AudioPlayerStatus } = require("@discordjs/voice");
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const sonidos = require("../src/systems/sonidos");
const efectos = require("../src/systems/sonidos/efectos");
const sonando = require("../src/systems/sonidos/sonando");
const { crearFuente, argumentos, factorDuracion } = require("../src/systems/sonidos/fuente");
const { pantallaPanel } = require("../src/panelSonidos/panel");
const myinstants = require("../src/panelSonidos/myinstants");
const acciones = require("../src/panelSonidos/acciones");

const G = "g-efectos-sonidos";

function fuenteFalsa() {
    return { iniciar: jest.fn(), leer: () => null, agotada: () => false, error: () => null, destruir: jest.fn() };
}

function reproduccionFalsa() {
    const reproductor = new EventEmitter();
    reproductor.play = jest.fn();
    reproductor.stop = jest.fn();
    const conexion = { subscribe: jest.fn(() => ({ unsubscribe: jest.fn() })), destroy: jest.fn() };
    const crearFuenteFalso = jest.fn(() => fuenteFalsa());
    const deps = {
        presencia: { conexion },
        crearReproductor: () => reproductor,
        crearRecurso: () => ({}),
        crearFuente: crearFuenteFalso,
        getConnection: () => undefined,
    };
    return { reproductor, conexion, crearFuenteFalso, deps };
}

beforeEach(() => {
    efectos._reiniciar();
    sonando._reiniciar();
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_roles WHERE sonidoId IN (SELECT id FROM sonidos WHERE guildId = ?)").run(G);
    guildSettings.invalidarAjustes(G);
    guildSettings.setManySettings(G, {
        "sonidos.apagado": false,
        "sonidos.silencio_desde": "",
        "sonidos.silencio_hasta": "",
        "sonidos.volumen_general": 100,
    });
});

afterEach(() => jest.restoreAllMocks());

describe("estado de los efectos en memoria", () => {
    test("vale por persona y servidor, caduca a los 10 minutos y se puede quitar o cambiar", () => {
        expect(efectos.DURACION_MS).toBe(10 * 60 * 1000);
        expect(efectos.elegir(G, "ana", "lento", 1000)).toBe("lento");
        expect(efectos.actual(G, "ana", 2000)).toBe("lento");
        expect(efectos.actual(G, "bea", 2000)).toBeNull();
        expect(efectos.actual("otro", "ana", 2000)).toBeNull();
        expect(efectos.actual(G, "ana", 1000 + efectos.DURACION_MS - 1)).toBe("lento");
        expect(efectos.actual(G, "ana", 1000 + efectos.DURACION_MS)).toBeNull();

        efectos.elegir(G, "ana", "agudo", 3000);
        expect(efectos.actual(G, "ana", 3000)).toBe("agudo");
        efectos.elegir(G, "ana", null, 3000);
        expect(efectos.actual(G, "ana", 3000)).toBeNull();
        expect(efectos.elegir(G, "ana", "inventado", 3000)).toBeNull();
        expect(efectos.actual(G, "ana", 3000)).toBeNull();
    });

    test("consumir solo borra si es el esperado y devuelve el aplicado", () => {
        efectos.elegir(G, "ana", "grave", 1000);
        expect(efectos.consumir(G, "ana", "reves", 1000)).toBeNull();
        expect(efectos.actual(G, "ana", 1000)).toBe("grave");
        expect(efectos.consumir(G, "ana", "grave", 1000)).toBe("grave");
        expect(efectos.actual(G, "ana", 1000)).toBeNull();
    });

    test("etiquetas y opciones de los cuatro efectos", () => {
        expect(Object.keys(efectos.EFECTOS)).toEqual(["reves", "lento", "agudo", "grave"]);
        expect(["reves", "lento", "agudo", "grave"].map((e) => efectos.etiqueta(e))).toEqual([
            "al revés",
            "cámara lenta",
            "voz aguda",
            "voz grave",
        ]);
    });
});

describe("el efecto se aplica al siguiente sonido propio y se consume al empezar", () => {
    test("crea la fuente con el filtro, no lo consume si aún no suena y después el siguiente va normal", async () => {
        efectos.elegir(G, "ana", "lento");
        const r = reproduccionFalsa();
        const alEmpezar = jest.fn();
        const deps = { ...r.deps, userId: "ana", alEmpezar };
        const primera = sonidos.reproducirArchivo(G, null, { sonidoId: 1, ruta: "x.mp3", volumen: 1 }, deps);
        expect(r.crearFuenteFalso).toHaveBeenCalledWith("x.mp3", { efecto: "lento" });
        expect(efectos.actual(G, "ana")).toBe("lento");

        r.reproductor.emit(AudioPlayerStatus.Playing);
        expect(alEmpezar).toHaveBeenCalledWith({ entroAlCanal: false, efecto: "lento" });
        expect(efectos.actual(G, "ana")).toBeNull();
        r.reproductor.emit(AudioPlayerStatus.Idle);
        expect(await primera).toEqual({ ok: true });

        alEmpezar.mockClear();
        const siguiente = reproduccionFalsa();
        const segunda = sonidos.reproducirArchivo(
            G,
            null,
            { sonidoId: 2, ruta: "y.mp3", volumen: 1 },
            { ...siguiente.deps, userId: "ana", alEmpezar },
        );
        expect(siguiente.crearFuenteFalso).toHaveBeenCalledWith("y.mp3", { efecto: null });
        siguiente.reproductor.emit(AudioPlayerStatus.Playing);
        expect(alEmpezar).toHaveBeenCalledWith({ entroAlCanal: false });
        siguiente.reproductor.emit(AudioPlayerStatus.Idle);
        expect(await segunda).toEqual({ ok: true });
    });

    test("el efecto de una persona no afecta a la de otra ni a los sonidos automáticos", async () => {
        efectos.elegir(G, "ana", "agudo");
        const r = reproduccionFalsa();
        const pendientes = [];
        const lanzar = (userId, extra = {}) => {
            const p = sonidos.reproducirArchivo(
                G,
                null,
                { sonidoId: userId || "auto", ruta: "x.mp3" },
                { ...r.deps, ...(userId && { userId }), ...extra },
            );
            pendientes.push(p);
            return p;
        };
        lanzar("bea");
        lanzar(null);
        lanzar("ana", { sinEfecto: true });
        expect(r.crearFuenteFalso.mock.calls.every(([, op]) => op.efecto === null)).toBe(true);
        expect(efectos.actual(G, "ana")).toBe("agudo");
        r.reproductor.emit(AudioPlayerStatus.Idle);
        await Promise.all(pendientes);
    });

    test("si falla antes de sonar (silencio, sin canal u ocupado), el efecto se conserva", async () => {
        efectos.elegir(G, "ana", "grave");
        const r = reproduccionFalsa();
        const deps = { ...r.deps, userId: "ana" };
        const callado = await sonidos.reproducirArchivo(G, null, { sonidoId: 1, ruta: "x.mp3" }, { ...deps, silencio: { apagado: true } });
        expect(callado.ok).toBe(false);
        expect(efectos.actual(G, "ana")).toBe("grave");

        const sinCanal = await sonidos.reproducirArchivo(G, null, { sonidoId: 1, ruta: "x.mp3" }, { ...deps, presencia: null });
        expect(sinCanal.ok).toBe(false);
        expect(efectos.actual(G, "ana")).toBe("grave");

        // Otra persona suena primero: con soloSiLibre, la de ana no llega a sonar.
        const primero = sonidos.reproducirArchivo(G, null, { sonidoId: 2, ruta: "z.mp3" }, { ...r.deps, userId: "bea" });
        const ocupado = await sonidos.reproducirArchivo(G, null, { sonidoId: 1, ruta: "x.mp3" }, { ...deps, soloSiLibre: true });
        expect(ocupado.motivo).toMatch(/Ya está sonando/);
        expect(efectos.actual(G, "ana")).toBe("grave");
        r.reproductor.emit(AudioPlayerStatus.Idle);
        await primero;
    });

    test("la cámara lenta alarga el tope de duración para no cortar el sonido", async () => {
        jest.useFakeTimers();
        try {
            efectos.elegir(G, "ana", "lento");
            const r = reproduccionFalsa();
            const pendiente = sonidos.reproducirArchivo(G, null, { sonidoId: 1, ruta: "x.mp3" }, { ...r.deps, userId: "ana" });
            jest.advanceTimersByTime(4 * 60 * 1000);
            expect(r.reproductor.stop).not.toHaveBeenCalled();
            jest.advanceTimersByTime(Math.ceil(4 * 60 * 1000 * (factorDuracion("lento") - 1)) + 1000);
            expect(await pendiente).toEqual({ ok: true });
            expect(r.reproductor.stop).toHaveBeenCalledWith(true);
        } finally {
            jest.useRealTimers();
        }
    });
});

describe("el efecto se indica en «Sonando ahora»", () => {
    test("el panel público y MyInstants muestran el efecto activo en la línea", () => {
        sonando.anunciar({ guildId: G, sonidoId: 1, nombre: "Gato", quien: "Ana", efecto: "reves" });
        const panel = JSON.stringify(pantallaPanel(G, {}).components);
        expect(panel).toContain("**Sonando ahora**\\n**Gato** · Ana · 🎚️ al revés");

        const p = myinstants.pantallaResultados([], { activos: [{ nombre: "Bruh", quien: "Bea", efecto: "agudo" }] });
        const cabecera = JSON.stringify(p.components[0]);
        expect(cabecera).toContain("**Sonando ahora**\\n**Bruh** · Bea · 🎚️ voz aguda");
    });

    test("pedirSonido pasa el efecto aplicado al anuncio", async () => {
        const anunciar = jest.fn(() => jest.fn());
        const reproducir = jest.fn(async (guildId, canal, sonido, deps) => {
            deps.alEmpezar({ entroAlCanal: false, efecto: "lento" });
            return { ok: true };
        });
        const sonido = { id: 1, guildId: G, nombre: "Bocina", creado_por: "a" };
        const i = {
            guildId: G,
            user: { id: "u1" },
            member: { displayName: "Ana", voice: { channel: null } },
            deferUpdate: jest.fn(async () => {}),
            followUp: jest.fn(async () => {}),
        };
        await acciones.pedirSonido(i, sonido, { sonidos: { reproducir }, sonando: { anunciar }, premiarSonido: jest.fn() });
        expect(anunciar).toHaveBeenCalledWith({
            guildId: G,
            sonidoId: 1,
            nombre: "Bocina",
            quien: "Ana",
            efecto: "lento",
        });
    });
});

describe("filtros de ffmpeg de verdad", () => {
    let dir;
    let ruta;

    beforeAll(() => {
        dir = fs.mkdtempSync(path.join(os.tmpdir(), "efectos-ffmpeg-"));
        ruta = path.join(dir, "dos-tonos.wav");
        fs.writeFileSync(ruta, wavDosTonos());
    });
    afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

    async function decodificar(efecto) {
        const fuente = crearFuente(ruta, { efecto });
        fuente.iniciar();
        const partes = [];
        for (;;) {
            const trozo = fuente.leer(3840);
            if (trozo?.length) {
                partes.push(trozo);
                continue;
            }
            if (fuente.agotada()) break;
            await new Promise((r) => setTimeout(r, 10));
        }
        const error = fuente.error();
        if (error) throw error;
        return Buffer.concat(partes);
    }

    const frecuencia = (buf, desde, hasta) => {
        const duracion = buf.length / (48000 * 2 * 2);
        const a = Math.floor(desde * duracion * 48000);
        const b = Math.floor(hasta * duracion * 48000);
        let cruces = 0;
        let anterior = 0;
        for (let i = a; i < b; i++) {
            const v = buf.readInt16LE(i * 4);
            if (anterior <= 0 && v > 0) cruces++;
            anterior = v;
        }
        return cruces / ((b - a) / 48000 || 1);
    };

    test("cada efecto suena distinto, la cámara lenta dura 4/3 y el archivo no cambia", async () => {
        const original = fs.readFileSync(ruta);
        const [normal, reves, lento, agudo, grave] = await Promise.all(
            [null, "reves", "lento", "agudo", "grave"].map((e) => decodificar(e)),
        );
        expect(argumentos(ruta, { efecto: "lento" })).toEqual(expect.arrayContaining(["-af", "atempo=0.75"]));
        expect(argumentos(ruta)).not.toContain("-af");

        expect(Math.abs(lento.length / normal.length - 4 / 3)).toBeLessThan(0.03);
        expect(Math.abs(agudo.length / normal.length - 1)).toBeLessThan(0.03);
        expect(Math.abs(grave.length / normal.length - 1)).toBeLessThan(0.03);
        expect(Math.abs(frecuencia(normal, 0.1, 0.3) - 440)).toBeLessThan(15);
        expect(Math.abs(frecuencia(normal, 0.7, 0.9) - 880)).toBeLessThan(15);

        expect(Math.abs(frecuencia(reves, 0.1, 0.3) - 880)).toBeLessThan(15);
        expect(Math.abs(frecuencia(reves, 0.7, 0.9) - 440)).toBeLessThan(15);
        expect(Math.abs(frecuencia(lento, 0.1, 0.3) - 440)).toBeLessThan(15);
        expect(Math.abs(frecuencia(lento, 0.7, 0.9) - 880)).toBeLessThan(15);
        expect(Math.abs(frecuencia(agudo, 0.1, 0.3) - 550)).toBeLessThan(15);
        expect(Math.abs(frecuencia(agudo, 0.7, 0.9) - 1100)).toBeLessThan(20);
        expect(Math.abs(frecuencia(grave, 0.1, 0.3) - 352)).toBeLessThan(15);
        expect(Math.abs(frecuencia(grave, 0.7, 0.9) - 704)).toBeLessThan(20);
        expect(fs.readFileSync(ruta).equals(original)).toBe(true);
    });

    test("dos fuentes del mismo archivo con efectos distintos no se contaminan", async () => {
        const [normal, lento] = await Promise.all([decodificar(null), decodificar("lento")]);
        expect(normal.length).toBeLessThan(lento.length);
        expect(Math.abs(normal.length / (48000 * 2 * 2) - 1)).toBeLessThan(0.02);
    });
});

/** Un WAV de 1 s, estéreo a 48 kHz: medio segundo a 440 Hz y otro medio a 880 Hz. */
function wavDosTonos() {
    const sr = 48000;
    const n = sr;
    const buf = Buffer.alloc(44 + n * 4);
    buf.write("RIFF", 0);
    buf.writeUInt32LE(36 + n * 4, 4);
    buf.write("WAVEfmt ", 8);
    buf.writeUInt32LE(16, 16);
    buf.writeUInt16LE(1, 20);
    buf.writeUInt16LE(2, 22);
    buf.writeUInt32LE(sr, 24);
    buf.writeUInt32LE(sr * 4, 28);
    buf.writeUInt16LE(4, 32);
    buf.writeUInt16LE(16, 34);
    buf.write("data", 36);
    buf.writeUInt32LE(n * 4, 40);
    for (let i = 0; i < n; i++) {
        const f = i < n / 2 ? 440 : 880;
        const muestra = Math.round(Math.sin((2 * Math.PI * f * i) / sr) * 12000);
        buf.writeInt16LE(muestra, 44 + i * 4);
        buf.writeInt16LE(muestra, 46 + i * 4);
    }
    return buf;
}
