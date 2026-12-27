// 🎚️ Efectos en las lecturas de /voz (#710): sin efecto por defecto, filtros compartidos de ffmpeg, valor manipulado,
// dos lecturas con efectos distintos, fallos de ffmpeg, efecto que alarga el audio y que viaja a Probar, Repetir y Guardar.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const tts = require("../src/systems/tts");
const reproduccion = require("../src/systems/sonidos/reproduccion");
const sonidos = require("../src/systems/sonidos");
const propuestas = require("../src/systems/sonidos/propuestas");
const vozUltima = require("../src/systems/vozUltima");
const vozPrueba = require("../src/systems/vozPrueba");
const vozSonido = require("../src/systems/vozSonido");
const vozEfectos = require("../src/systems/vozEfectos");
const { argumentos, filtroDe, factorDuracion, aplicarEfecto } = require("../src/systems/sonidos/fuente");
const formularios = require("../src/paneles/voz/formularios");
const probar = require("../src/paneles/voz/probar");
const guardarSonido = require("../src/paneles/voz/guardarSonido");
const { repetir } = require("../src/paneles/voz/repetir");
const { IDS } = require("../src/paneles/voz/constantes");
const { FLAG_V2 } = require("../src/panelSonidos/v2");
const { BYTES_TRAMA } = require("../src/systems/sonidos/mezcla");

const G = "g-voz-efectos";
const EFIMERO = MessageFlags.Ephemeral;
const VOZ = { voz: "es-ES-ElviraNeural", velocidad: 0, tono: 0, volumen: 0 };
const AHORA = 1000;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "voz-efectos-"));
beforeAll(() => {
    process.env.SONIDOS_DIR = dir;
});
afterAll(() => {
    fs.rmSync(dir, { recursive: true, force: true });
    delete process.env.SONIDOS_DIR;
});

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

function interaccion({ customId = "", userId = "u1", texto = "Hola", efectos = [], campos = {}, canal = null } = {}) {
    return {
        guildId: G,
        channelId: "c1",
        customId,
        user: { id: userId, username: "ana", globalName: "Ana" },
        member: { displayName: "Ana", voice: { channel: canal } },
        fields: {
            getTextInputValue: jest.fn((id) => campos[id] ?? (id === "texto" ? texto : "")),
            getStringSelectValues: jest.fn((id) => (id === "efecto" ? efectos : [])),
        },
        reply: jest.fn(async () => ({})),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => ({})),
        update: jest.fn(async () => ({})),
        followUp: jest.fn(async () => ({})),
        showModal: jest.fn(async () => {}),
    };
}

const botonesDe = (payload) => {
    const salida = [];
    const recorrer = (n) => {
        if (!n || typeof n !== "object") return;
        if (n.type === 2) salida.push(n);
        for (const c of Array.isArray(n.components) ? n.components : []) recorrer(c);
    };
    const json = JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
    for (const c of json.components ?? []) recorrer(c);
    return salida;
};

const fakeTts = (resultado = { ok: true, id: 1, posicion: 1, arranca: true }, lecturas = []) => ({
    MAX_TEXTO: 500,
    listar: jest.fn(() => lecturas),
    encolar: jest.fn(() => resultado),
});

function fuente(tramas = 1, error = null) {
    let quedan = tramas;
    const trama = Buffer.alloc(BYTES_TRAMA);
    return {
        iniciar: jest.fn(),
        leer: jest.fn(() => (quedan-- > 0 ? trama : null)),
        agotada: () => quedan <= 0,
        error: () => error,
        destruir: jest.fn(),
    };
}

function crearEntorno(opciones = {}) {
    const conexiones = [];
    const reproductores = [];
    const mezclas = [];
    const fuentes = [];
    const deps = {
        presencia: opciones.presencia !== undefined ? opciones.presencia : null,
        sintetizar: opciones.sintetizar || jest.fn(async () => Buffer.from("wav")),
        crearFuente: jest.fn((ruta, extra) => {
            const f = opciones.fuente ? opciones.fuente(fuentes.length, ruta, extra) : fuente(1, opciones.errorFuente || null);
            fuentes.push({ ruta, extra, f });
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
        ahora: Date.UTC(2026, 0, 15, 12, 0),
        silencio: { apagado: false, desde: "", hasta: "" },
    };
    return { deps, conexiones, reproductores, mezclas, fuentes };
}

const canalVoz = () => ({
    id: "v-1",
    name: "Sala 1",
    guild: { id: G, voiceAdapterCreator: () => ({}), members: { me: { id: "bot" } } },
    permissionsFor: () => ({ has: () => true }),
});

beforeEach(() => {
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_propuestas WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    guildSettings.invalidarAjustes(G);
    for (const nombre of fs.existsSync(dir) ? fs.readdirSync(dir) : []) fs.rmSync(path.join(dir, nombre), { recursive: true, force: true });
    vozUltima._reiniciar();
    vozPrueba._reiniciar();
    vozSonido._reiniciar();
    probar._reiniciar();
    tts._reiniciar();
    reproduccion._reiniciar();
});

afterEach(async () => {
    tts._reiniciar();
    reproduccion._reiniciar();
    vozUltima._reiniciar();
    vozPrueba._reiniciar();
    vozSonido._reiniciar();
    probar._reiniciar();
    await esperar();
    jest.restoreAllMocks();
});

describe("efectos y filtros compartidos (#710)", () => {
    test("sin efecto por defecto, cuatro efectos válidos y un valor manipulado no elige efecto", () => {
        expect(vozEfectos.SIN_EFECTO).toBe("sin-efecto");
        expect(vozEfectos.opciones().map((o) => o.value)).toEqual(["sin-efecto", "robot", "eco", "ardilla", "grave"]);
        expect(vozEfectos.opciones().find((o) => o.default)).toMatchObject({ value: "sin-efecto", label: "Sin efecto" });
        expect(["robot", "eco", "ardilla", "grave"].map((e) => vozEfectos.normalizar(e))).toEqual(["robot", "eco", "ardilla", "grave"]);
        expect(vozEfectos.normalizar("sin-efecto")).toBeNull();
        expect(vozEfectos.normalizar("inventado")).toBeNull();
        expect(vozEfectos.normalizar(null)).toBeNull();
        expect(vozEfectos.etiqueta("grave")).toBe("voz grave");
        expect(vozEfectos.etiqueta("inventado")).toBe("");
    });

    test("los filtros se comparten con sonidos y el eco alarga el audio", () => {
        for (const efecto of ["robot", "eco", "ardilla", "grave"]) {
            expect(filtroDe(efecto)).toBeTruthy();
            expect(argumentos("x.wav", { efecto })).toContain("-af");
        }
        expect(argumentos("x.wav")).not.toContain("-af");
        expect(filtroDe("ardilla")).toBe(filtroDe("agudo"));
        expect(factorDuracion("eco")).toBeGreaterThan(1);
        expect([factorDuracion("robot"), factorDuracion("ardilla"), factorDuracion("grave")]).toEqual([1, 1, 1]);
    });

    test("aplicar en memoria no toca el audio sin efecto y con ffmpeg cada efecto cambia el sonido", async () => {
        const base = wavDosTonos();
        const original = Buffer.from(base);
        expect(await vozEfectos.aplicar(base, null)).toBe(base);
        expect(await vozEfectos.aplicar(base, "inventado")).toBe(base);
        const [robot, eco, ardilla, grave] = await Promise.all(
            ["robot", "eco", "ardilla", "grave"].map((e) => vozEfectos.aplicar(base, e)),
        );
        expect(robot.equals(base)).toBe(false);
        expect(eco.length).toBeGreaterThan(base.length);
        expect(ardilla.equals(base)).toBe(false);
        expect(grave.equals(base)).toBe(false);
        expect(base.equals(original)).toBe(true);
    });

    test("si ffmpeg falla al aplicar el efecto se rechaza sin romper nada", async () => {
        await expect(aplicarEfecto(Buffer.from("no es audio"), "robot")).rejects.toThrow();
    });
});

describe("✍️ Decir y 🎧 Probar con efecto (#710)", () => {
    test("el formulario de Decir y Probar trae un solo campo de efecto con «Sin efecto» marcado", () => {
        const modal = formularios.modalDecir(G, "u1").toJSON();
        expect(modal.components).toHaveLength(4);
        const efecto = modal.components.flatMap((c) => (c.component?.custom_id === "efecto" ? [c.component] : []))[0];
        expect(efecto).toMatchObject({ required: false });
        expect(efecto.options.map((o) => o.value)).toEqual(["sin-efecto", "robot", "eco", "ardilla", "grave"]);
        expect(efecto.options.find((o) => o.default).value).toBe("sin-efecto");
        const probarModal = formularios.modalProbar(G, "u1").toJSON();
        expect(probarModal.components.flatMap((c) => (c.component?.custom_id === "efecto" ? [c.component] : []))).toHaveLength(1);
    });

    test("Decir encola el efecto elegido y lo conserva para 💾 Guardar; sin efecto o manipulado no añade efecto", async () => {
        const sistema = fakeTts();
        const i = interaccion({ efectos: ["robot"] });
        await formularios.decir(i, { tts: sistema, ahora: AHORA });
        expect(sistema.encolar.mock.calls[0][1]).toMatchObject({ texto: "Hola", efecto: "robot" });
        expect(i.reply.mock.calls[0][0].content).toContain("robot");
        const token = botonesDe(i.reply.mock.calls[0][0]).find((b) => b.custom_id.startsWith(IDS.sonidoGuardar));
        expect(
            vozSonido.obtener(token.custom_id.slice(IDS.sonidoGuardar.length), { guildId: G, userId: "u1", ahora: AHORA }),
        ).toMatchObject({
            texto: "Hola",
            efecto: "robot",
        });

        const sin = interaccion({});
        await formularios.decir(sin, { tts: sistema, ahora: AHORA });
        expect(sistema.encolar.mock.calls[1][1]).not.toHaveProperty("efecto");

        const manip = interaccion({ efectos: ["inventado"] });
        await formularios.decir(manip, { tts: sistema, ahora: AHORA });
        expect(sistema.encolar.mock.calls[2][1]).not.toHaveProperty("efecto");
    });

    test("Probar suena con el efecto, guarda el efecto en la prueba y lo suelta igual", async () => {
        const sistema = fakeTts();
        const aplicarEfectoFalso = jest.fn(async () => Buffer.from("filtrado"));
        const i = interaccion({ texto: "Hola", efectos: ["eco"] });
        await probar.enviarModal(i, {
            tts: sistema,
            sintetizar: jest.fn(async () => Buffer.from("base")),
            aplicarEfecto: aplicarEfectoFalso,
            ahora: AHORA,
        });
        expect(aplicarEfectoFalso).toHaveBeenCalledWith(Buffer.from("base"), "eco");
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.files[0].attachment.toString()).toBe("filtrado");
        expect(payload.flags & EFIMERO).toBe(0);
        expect(payload.flags).toBe(FLAG_V2);
        const texto = JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v));
        expect(texto).toContain("eco");
        const token = botonesDe(payload)
            .find((b) => b.custom_id.startsWith(IDS.probarSoltar))
            .custom_id.slice(IDS.probarSoltar.length);
        expect(vozPrueba.obtener(token, { guildId: G, userId: "u1", ahora: AHORA })).toMatchObject({
            texto: "Hola",
            efecto: "eco",
        });

        const confirmar = interaccion({ customId: `${IDS.probarSoltar}${token}`, canal: canalVoz() });
        await probar.confirmar(confirmar, token, { tts: sistema, ahora: AHORA });
        expect(sistema.encolar.mock.calls[0][1]).toMatchObject({ texto: "Hola", efecto: "eco" });
        const tokenGuardar = botonesDe(confirmar.update.mock.calls[0][0]).find((b) => b.custom_id.startsWith(IDS.sonidoGuardar));
        expect(
            vozSonido.obtener(tokenGuardar.custom_id.slice(IDS.sonidoGuardar.length), { guildId: G, userId: "u1", ahora: AHORA }),
        ).toMatchObject({ texto: "Hola", efecto: "eco" });

        const sinEfecto = interaccion({ userId: "u2", texto: "Normal", efectos: [] });
        const aplicarNo = jest.fn();
        await probar.enviarModal(sinEfecto, {
            tts: sistema,
            sintetizar: jest.fn(async () => Buffer.from("base")),
            aplicarEfecto: aplicarNo,
            ahora: AHORA,
        });
        expect(aplicarNo).not.toHaveBeenCalled();
        expect(sinEfecto.editReply.mock.calls[0][0].files[0].attachment.toString()).toBe("base");
    });

    test("si falla el efecto en Probar avisa en privado, libera el enfriamiento y deja reintentar", async () => {
        const sistema = fakeTts();
        const i = interaccion({ texto: "Hola", efectos: ["robot"] });
        await probar.enviarModal(i, {
            tts: sistema,
            sintetizar: jest.fn(async () => Buffer.from("base")),
            aplicarEfecto: jest.fn(async () => Promise.reject(new Error("ffmpeg caído"))),
            ahora: AHORA,
        });
        expect(i.editReply).toHaveBeenCalledWith(probar.MSG_FALLO_SINTESIS);
        expect(vozPrueba.obtener("cualquiera", { guildId: G, userId: "u1", ahora: AHORA })).toBeNull();
        const reintento = interaccion({ texto: "Hola", efectos: ["robot"] });
        await probar.enviarModal(reintento, {
            tts: sistema,
            sintetizar: jest.fn(async () => Buffer.from("base")),
            aplicarEfecto: jest.fn(async () => Buffer.from("filtrado")),
            ahora: AHORA,
        });
        expect(reintento.editReply.mock.calls[0][0].flags).toBe(FLAG_V2);
    });
});

describe("la cola y Repetir conservan el efecto (#710)", () => {
    const datos = (canal, extra = {}) => ({
        texto: "Hola",
        voz: VOZ,
        usuarioId: "u1",
        autor: "Ana",
        canal,
        origen: "tts",
        avisar: jest.fn(),
        ...extra,
    });

    test("dos lecturas seguidas con efectos distintos suenan cada una con el suyo", async () => {
        const cv = canalVoz();
        const ent = crearEntorno();
        const primera = tts.encolar(G, datos(cv, { texto: "uno", efecto: "robot" }), ent.deps);
        const segunda = tts.encolar(G, datos(cv, { texto: "eco", efecto: "eco" }), ent.deps);
        expect(primera.ok).toBe(true);
        expect(segunda.ok).toBe(true);
        await hasta(() => ent.fuentes.length === 1);
        expect(ent.fuentes[0].extra).toEqual({ efecto: "robot" });
        expect(tts.listar(G).map((l) => l.efecto)).toEqual(["robot", "eco"]);
        ent.mezclas[0].siguienteTrama();
        await esperar();
        ent.mezclas[0].siguienteTrama();
        await hasta(() => ent.fuentes.length === 2 && tts.listar(G)[0]?.texto === "eco");
        expect(ent.fuentes[0].extra).toEqual({ efecto: "robot" });
        expect(ent.fuentes[1].extra).toEqual({ efecto: "eco" });
        ent.mezclas[0].siguienteTrama();
        await esperar();
        ent.mezclas[0].siguienteTrama();
        await esperar();
        ent.mezclas[0].siguienteTrama();
        await esperar();
        expect(vozUltima.obtener(G)).toMatchObject({ texto: "eco", efecto: "eco" });
    });

    test("un efecto manipulado en la cola se ignora y suena sin efecto", async () => {
        const cv = canalVoz();
        const ent = crearEntorno();
        tts.encolar(G, datos(cv, { texto: "raro", efecto: "inventado" }), ent.deps);
        await hasta(() => ent.fuentes.length === 1);
        expect(ent.fuentes[0].extra).toEqual({ efecto: null });
        expect(tts.listar(G)[0]).not.toHaveProperty("efecto");
        tts._reiniciar();
    });

    test("si ffmpeg falla al reproducir una lectura con efecto avisa a quien la pidió y la cola sigue", async () => {
        const cv = canalVoz();
        const avisar = jest.fn();
        const ent = crearEntorno({ errorFuente: new Error("ffmpeg caído") });
        tts.encolar(G, datos(cv, { texto: "malo", efecto: "robot", avisar }), ent.deps);
        await hasta(() => ent.fuentes.length === 1);
        ent.mezclas[0].siguienteTrama();
        await hasta(() => avisar.mock.calls.length > 0);
        expect(avisar).toHaveBeenCalledWith("❌ No pude reproducirlo. Vuelve a intentarlo.");
    });

    test("Repetir vuelve a encolar con el mismo efecto y no duplica una lectura con otro efecto", async () => {
        vozUltima.guardar(G, { texto: "Hola", voz: VOZ, efecto: "ardilla" });
        const sistema = fakeTts();
        const i = interaccion({ canal: canalVoz() });
        await repetir(i, { tts: sistema, ahora: AHORA });
        expect(sistema.encolar.mock.calls[0][1]).toMatchObject({ texto: "Hola", voz: VOZ, efecto: "ardilla" });

        vozUltima.guardar(G, { texto: "Hola", voz: VOZ, efecto: "robot" });
        const conOtro = fakeTts(undefined, [{ id: 3, texto: "Hola", voz: VOZ, efecto: "eco", estado: "hablando" }]);
        const otra = interaccion({ canal: canalVoz() });
        await repetir(otra, { tts: conOtro, ahora: AHORA });
        expect(conOtro.encolar).toHaveBeenCalledTimes(1);

        const mismo = fakeTts(undefined, [{ id: 4, texto: "Hola", voz: VOZ, efecto: "robot", estado: "hablando" }]);
        const repetida = interaccion({ canal: canalVoz() });
        await repetir(repetida, { tts: mismo, ahora: AHORA });
        expect(mismo.encolar).not.toHaveBeenCalled();
        expect(repetida.reply).toHaveBeenCalledWith({ content: "🔁 Esa lectura ya está sonando o en la cola.", flags: EFIMERO });
    });

    test("el efecto que alarga mucho el audio amplía el tope de reproducción", async () => {
        jest.useFakeTimers();
        try {
            const { EventEmitter } = require("events");
            const { AudioPlayerStatus } = require("@discordjs/voice");
            const reproductor = new EventEmitter();
            reproductor.play = jest.fn();
            reproductor.stop = jest.fn();
            const conexion = { subscribe: jest.fn(() => ({ unsubscribe: jest.fn() })), destroy: jest.fn() };
            const deps = {
                presencia: { conexion },
                crearReproductor: () => reproductor,
                crearRecurso: () => ({}),
                crearFuente: () => ({
                    iniciar: jest.fn(),
                    leer: () => Buffer.alloc(BYTES_TRAMA),
                    agotada: () => false,
                    error: () => null,
                    destruir: jest.fn(),
                }),
                getConnection: () => undefined,
            };
            const pendiente = reproduccion.sumar(
                G,
                { canal: null, presente: { conexion }, sonidoId: "tts:1", ruta: "x.wav", volumen: 1, efecto: "eco", tipo: "lectura" },
                deps,
            );
            jest.advanceTimersByTime(4 * 60 * 1000);
            expect(reproductor.stop).not.toHaveBeenCalled();
            jest.advanceTimersByTime(Math.ceil(4 * 60 * 1000 * (factorDuracion("eco") - 1)) + 1000);
            expect(await pendiente).toEqual({ ok: true });
            expect(reproductor.stop).toHaveBeenCalledWith(true);
            reproductor.emit(AudioPlayerStatus.Idle);
        } finally {
            jest.useRealTimers();
        }
    });
});

describe("💾 Guardar como sonido conserva el efecto (#710)", () => {
    test("un admin guarda el audio con el efecto aplicado y sin efecto guarda el audio de siempre", async () => {
        const token = vozSonido.preparar(G, "u1", { texto: "Hola", voz: VOZ, efecto: "robot" }, AHORA);
        const aplicar = jest.fn(async () => Buffer.from("RIFF-con-efecto"));
        const i = interaccion({ campos: { nombre: "Robot" } });
        i.memberPermissions = { has: (p) => p === "Administrator" };
        await guardarSonido.enviarModal(i, token, {
            sintetizar: jest.fn(async () => Buffer.from("RIFF-base")),
            aplicarEfecto: aplicar,
            ahora: AHORA,
        });
        expect(aplicar).toHaveBeenCalledWith(Buffer.from("RIFF-base"), "robot");
        expect(i.editReply).toHaveBeenCalledWith("✅ **Robot** añadido a /sonidos.");
        const sonido = sonidos.listar(G)[0];
        expect(fs.readFileSync(sonidos.rutaDe(sonido), "utf8")).toBe("RIFF-con-efecto");

        const sin = vozSonido.preparar(G, "u1", { texto: "Normal", voz: VOZ }, AHORA);
        const aplicarNo = jest.fn();
        const normal = interaccion({ campos: { nombre: "Normal" } });
        normal.memberPermissions = { has: (p) => p === "Administrator" };
        await guardarSonido.enviarModal(normal, sin, {
            sintetizar: jest.fn(async () => Buffer.from("RIFF-limpio")),
            aplicarEfecto: aplicarNo,
            ahora: AHORA,
        });
        expect(aplicarNo).not.toHaveBeenCalled();
        const guardado = sonidos.listar(G).find((s) => s.nombre === "Normal");
        expect(fs.readFileSync(sonidos.rutaDe(guardado), "utf8")).toBe("RIFF-limpio");
    });

    test("si falla el efecto al guardar avisa, no guarda ni propone y deja reintentar", async () => {
        const token = vozSonido.preparar(G, "u1", { texto: "Hola", voz: VOZ, efecto: "eco" }, AHORA);
        const i = interaccion({ campos: { nombre: "Eco" } });
        i.memberPermissions = { has: (p) => p === "Administrator" };
        await guardarSonido.enviarModal(i, token, {
            sintetizar: jest.fn(async () => Buffer.from("RIFF-base")),
            aplicarEfecto: jest.fn(async () => Promise.reject(new Error("ffmpeg caído"))),
            ahora: AHORA,
        });
        expect(i.editReply).toHaveBeenCalledWith(guardarSonido.MSG_FALLO_SINTESIS);
        expect(sonidos.listar(G)).toEqual([]);
        expect(propuestas.listar(G)).toEqual([]);
        expect(vozSonido.obtener(token, { guildId: G, userId: "u1", ahora: AHORA })).not.toBeNull();

        const reintento = interaccion({ campos: { nombre: "Eco" } });
        reintento.memberPermissions = { has: (p) => p === "Administrator" };
        await guardarSonido.enviarModal(reintento, token, {
            sintetizar: jest.fn(async () => Buffer.from("RIFF-base")),
            aplicarEfecto: jest.fn(async () => Buffer.from("RIFF-con-eco")),
            ahora: AHORA,
        });
        expect(reintento.editReply).toHaveBeenCalledWith("✅ **Eco** añadido a /sonidos.");
        expect(sonidos.listar(G)).toHaveLength(1);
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
