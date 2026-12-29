// 🧰 Piezas comunes de sonidos y voz (#1273): alta con vuelta atrás, mapas temporales, ids de voz, cabecera WAV,
// encolado de lecturas, selector de canal y texto de «Sonando ahora». BD en memoria, sin Discord ni audio real.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { MessageFlags } = require("discord.js");

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sonidos-voz-comunes-"));
process.env.SONIDOS_DIR = dir;

const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const sonidos = require("../src/systems/sonidos");
const propuestas = require("../src/systems/sonidos/propuestas");
const entrada = require("../src/systems/sonidos/entrada");
const salida = require("../src/systems/sonidos/salida");
const { silencioDe } = require("../src/systems/sonidos/silencio");
const { entrarAlCanal } = require("../src/systems/entrarVoz");
const vozPrueba = require("../src/systems/vozPrueba");
const vozSonido = require("../src/systems/vozSonido");
const vozUltima = require("../src/systems/vozUltima");
const vozFavorita = require("../src/systems/vozFavorita");
const vozDiccionario = require("../src/systems/vozDiccionario");
const vozFrases = require("../src/systems/vozFrases");
const geminiTts = require("../src/services/geminiTts");
const { cabeceraWav } = require("../src/services/wav");
const { encolarLectura, avisoPosterior } = require("../src/paneles/voz/encolar");
const { selectorCanalVoz, CAMPO_CANAL } = require("../src/paneles/selectorCanalVoz");
const { quienDe } = require("../src/panelSonidos/v2");
const { textoEstado } = require("../src/panelSonidos/estado");

const G = "g-comunes-1273";

beforeEach(() => {
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_propuestas WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_entrada WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_salida WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM voz_favorita WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM voz_diccionario WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM voz_frases WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    guildSettings.invalidarAjustes(G);
    entrada._reiniciar();
    salida._reiniciar();
    vozPrueba._reiniciar();
    vozSonido._reiniciar();
    vozUltima._reiniciar();
});

afterEach(() => jest.restoreAllMocks());

afterAll(() => {
    fs.rmSync(dir, { recursive: true, force: true });
    delete process.env.SONIDOS_DIR;
});

describe("sonidos por persona de entrada y salida", () => {
    test("entrada y salida guardan en su tabla y su enfriamiento no se mezcla", async () => {
        const id = db
            .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, 'Hola', '1.mp3', 'a', 0)")
            .run(G).lastInsertRowid;
        entrada.elegir(G, "u1", id);
        salida.elegir(G, "u1", id);
        expect(entrada.actual(G, "u1").id).toBe(id);
        expect(salida.actual(G, "u1").id).toBe(id);
        entrada.quitar(G, "u1");
        expect(entrada.actual(G, "u1")).toBeNull();
        expect(salida.actual(G, "u1").id).toBe(id);
    });
});

describe("alta con vuelta atrás (#1179)", () => {
    test("si falla el disco, el sonido y la propuesta borran su fila y avisan del motivo", () => {
        jest.spyOn(fs, "writeFileSync").mockImplementation(() => {
            throw new Error("disco lleno");
        });
        const s = sonidos.insertar(G, { nombre: "Roto", ext: ".mp3", datos: Buffer.from("x"), userId: "a" });
        expect(s).toEqual({ ok: false, motivo: "No pude guardar el archivo." });
        expect(db.prepare("SELECT COUNT(*) AS n FROM sonidos WHERE guildId = ?").get(G).n).toBe(0);

        const p = propuestas.proponerDatos(G, { nombre: "Roto", ext: ".mp3", datos: Buffer.from("x"), userId: "a" });
        expect(p).toEqual({ ok: false, motivo: "No pude guardar el archivo." });
        expect(db.prepare("SELECT COUNT(*) AS n FROM sonido_propuestas WHERE guildId = ?").get(G).n).toBe(0);
    });
});

describe("silencioDe compartido (#1182)", () => {
    test("usa deps.silencio si viene y, si no, los ajustes de silencio del servidor", () => {
        expect(silencioDe(G, { silencio: { apagado: true } })).toEqual({ apagado: true });
        guildSettings.setSetting(G, "sonidos.apagado", true);
        expect(silencioDe(G, {})).toMatchObject({ apagado: true });
    });
});

describe("entrar al canal de voz (#1194)", () => {
    const canal = { id: "c1", guild: { voiceAdapterCreator: () => {} } };

    test("usa deps.unirse y deps.esperarListo en orden y devuelve la conexión", async () => {
        const conexion = {};
        const unirse = jest.fn(() => conexion);
        const esperarListo = jest.fn(async () => {});
        await expect(entrarAlCanal(canal, G, { unirse, esperarListo })).resolves.toBe(conexion);
        expect(unirse).toHaveBeenCalledWith({ channelId: "c1", guildId: G, adapterCreator: expect.any(Function), selfDeaf: true });
        expect(esperarListo).toHaveBeenCalledWith(conexion);
    });

    test("si esperarListo falla, destruye la conexión y relanza el error", async () => {
        const conexion = { destroy: jest.fn() };
        const esperarListo = jest.fn(async () => {
            throw new Error("sin respuesta");
        });
        await expect(entrarAlCanal(canal, G, { unirse: () => conexion, esperarListo })).rejects.toThrow("sin respuesta");
        expect(conexion.destroy).toHaveBeenCalledTimes(1);
    });
});

describe("mapas temporales de /voz (#1178)", () => {
    test("vozPrueba y vozSonido conservan sus topes 30 y 50 y sus tokens no se mezclan", () => {
        expect(vozPrueba.MAX_PENDIENTES).toBe(30);
        expect(vozSonido.MAX_PENDIENTES).toBe(50);
        const tokenPrueba = vozPrueba.preparar(G, "u1", { texto: "Prueba" }, 1000);
        const tokenSonido = vozSonido.preparar(G, "u1", { texto: "Sonido" }, 2000);
        expect(vozPrueba.obtener(tokenSonido, { guildId: G, userId: "u1", ahora: 2000 })).toBeNull();
        expect(vozSonido.obtener(tokenPrueba, { guildId: G, userId: "u1", ahora: 2000 })).toBeNull();
        expect(vozPrueba.obtener(tokenPrueba, { guildId: G, userId: "u1", ahora: 1000 }).texto).toBe("Prueba");
        expect(vozSonido.obtener(tokenSonido, { guildId: G, userId: "u1", ahora: 2000 }).texto).toBe("Sonido");
    });

    test("al pasar de 30 pruebas se va la más antigua y las caducadas no se devuelven", () => {
        const primero = vozPrueba.preparar(G, "u1", { texto: "Primera" }, 1000);
        for (let i = 0; i < vozPrueba.MAX_PENDIENTES; i++) vozPrueba.preparar(G, "u1", { texto: `Otra ${i}` }, 1000);
        expect(vozPrueba.obtener(primero, { guildId: G, userId: "u1", ahora: 1000 })).toBeNull();
        const token = vozPrueba.preparar(G, "u1", { texto: "Caduca" }, 1000);
        expect(vozPrueba.obtener(token, { guildId: G, userId: "u1", ahora: 1000 + vozPrueba.CADUCIDAD_MS })).toBeNull();
    });

    test("vozUltima guarda por servidor y caduca a los diez minutos", () => {
        vozUltima.guardar(G, { texto: "Hola", voz: { voz: "es-ES-ElviraNeural" } }, 1000);
        vozUltima.guardar("g-otro", { texto: "Otra" }, 1000);
        expect(vozUltima.obtener(G, 2000).texto).toBe("Hola");
        expect(vozUltima.obtener("g-otro", 2000).texto).toBe("Otra");
        expect(vozUltima.obtener(G, 1000 + vozUltima.CADUCIDAD_MS)).toBeNull();
    });
});

describe("vozValida y tablas de voz (#1193, #1180)", () => {
    test("vozFavorita rechaza una voz que no está en el catálogo de Edge", () => {
        expect(vozFavorita.guardar(G, "u1", "no-existe")).toBeNull();
        expect(vozFavorita.guardar(G, "u1", "es-ES-ElviraNeural")).toBe("es-ES-ElviraNeural");
    });

    test("diccionario y frases tratan los ids inválidos igual, sin tocar la base", () => {
        expect(vozDiccionario.obtener(G, "1.5")).toBeNull();
        expect(vozDiccionario.borrar(G, 0)).toBe(false);
        expect(vozDiccionario.borrar(G, "-3")).toBe(false);
        expect(vozFrases.obtener(G, "u1", "abc")).toBeNull();
        expect(vozFrases.borrar(G, "u1", 0)).toBe(false);
    });
});

describe("cabecera WAV compartida (#1248)", () => {
    test("escribe RIFF, fmt y data en 44 bytes con los tamaños y la frecuencia", () => {
        const header = cabeceraWav(8, { sampleRate: 16000, channels: 1, bitDepth: 16 });
        expect(header).toHaveLength(44);
        expect(header.toString("ascii", 0, 4)).toBe("RIFF");
        expect(header.readUInt32LE(4)).toBe(44);
        expect(header.toString("ascii", 8, 12)).toBe("WAVE");
        expect(header.toString("ascii", 12, 16)).toBe("fmt ");
        expect(header.readUInt32LE(16)).toBe(16);
        expect(header.readUInt16LE(20)).toBe(1);
        expect(header.readUInt16LE(22)).toBe(1);
        expect(header.readUInt32LE(24)).toBe(16000);
        expect(header.readUInt32LE(28)).toBe(32000);
        expect(header.readUInt16LE(32)).toBe(2);
        expect(header.readUInt16LE(34)).toBe(16);
        expect(header.toString("ascii", 36, 40)).toBe("data");
        expect(header.readUInt32LE(40)).toBe(8);
    });

    test("Gemini TTS sigue devolviendo la misma cabecera delante del PCM", () => {
        const pcm = Buffer.alloc(16, 3);
        const wav = geminiTts.pcmToWav(pcm, 24000, 2, 16);
        expect(wav.length).toBe(44 + pcm.length);
        expect(wav.subarray(0, 44)).toEqual(cabeceraWav(pcm.length, { sampleRate: 24000, channels: 2, bitDepth: 16 }));
        expect(wav.subarray(44).equals(pcm)).toBe(true);
    });
});

describe("encolar lecturas de /voz (#1212)", () => {
    const interaction = {
        guildId: G,
        user: { id: "u1" },
        member: { displayName: "Ana", voice: { channel: { id: "v1" } } },
    };

    test("añade efecto y sonido con su miembro solo cuando los hay", () => {
        const sistema = { encolar: jest.fn(() => ({ ok: true })) };
        encolarLectura(
            interaction,
            sistema,
            {},
            {
                texto: "Hola",
                voz: { voz: "es-ES-ElviraNeural" },
                efecto: "robot",
                sonido: { id: 1, nombre: "Risa" },
                avisar: null,
            },
        );
        expect(sistema.encolar).toHaveBeenCalledWith(
            G,
            {
                texto: "Hola",
                voz: { voz: "es-ES-ElviraNeural" },
                efecto: "robot",
                sonido: { id: 1, nombre: "Risa" },
                miembro: interaction.member,
                usuarioId: "u1",
                autor: "Ana",
                canal: interaction.member.voice.channel,
                origen: "tts",
                avisar: null,
            },
            {},
        );

        sistema.encolar.mockClear();
        encolarLectura(interaction, sistema, { ttsDeps: { presencia: null } }, { texto: "Hola", voz: null, avisar: null });
        expect(sistema.encolar.mock.calls[0][1]).toEqual({
            texto: "Hola",
            voz: null,
            usuarioId: "u1",
            autor: "Ana",
            canal: interaction.member.voice.channel,
            origen: "tts",
            avisar: null,
        });
        expect(sistema.encolar.mock.calls[0][2]).toEqual({ presencia: null });
    });

    test("el aviso posterior sigue en privado y un followUp caducado no rompe", async () => {
        const i = { guildId: G, followUp: jest.fn(() => Promise.reject(new Error("caducada"))) };
        const avisar = avisoPosterior(i, () => Promise.resolve(), "una prueba de /voz");
        await expect(avisar("❌ Falló")).resolves.toBeUndefined();
        expect(i.followUp).toHaveBeenCalledWith({ content: "❌ Falló", flags: MessageFlags.Ephemeral });
    });
});

describe("selector de canal y textos comunes (#1219, #1218, #1216)", () => {
    test("el selector de canal de voz tiene el campo canal, solo voz, uno obligatorio y el texto de siempre", () => {
        expect(CAMPO_CANAL).toBe("canal");
        expect(selectorCanalVoz().toJSON()).toMatchObject({
            custom_id: "canal",
            channel_types: [2],
            min_values: 1,
            max_values: 1,
            required: true,
            placeholder: "Elige un canal de voz",
        });
    });

    test("quienDe usa el respaldo indicado cuando no hay nombre visible", () => {
        expect(quienDe({}, "")).toBe("");
        expect(quienDe({}, "alguien")).toBe("alguien");
        expect(quienDe({ member: { displayName: "Ana" } }, "")).toBe("Ana");
    });

    test("textoEstado devuelve null sin activos, corta a 3 y escapa menciones y markdown", () => {
        expect(textoEstado([])).toBeNull();
        const texto = textoEstado([
            { nombre: "*Uno*", quien: "@everyone Ana" },
            { nombre: "Dos", quien: "Bea" },
            { nombre: "Tres", quien: "Caro" },
            { nombre: "Cuatro", quien: "Dani" },
        ]);
        expect(texto.split("\n")).toEqual(["**Sonando ahora**", "**\\*Uno\\*** ·  Ana", "**Dos** · Bea", "**Tres** · Caro", "y 1 más"]);
    });
});
