// 🔊 Volumen general guardado en la BD del servidor (#857): se conserva tras reiniciar.
const { EventEmitter } = require("events");
const { AudioPlayerStatus } = require("@discordjs/voice");
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const sonidos = require("../src/systems/sonidos");
const reproduccion = require("../src/systems/sonidos/reproduccion");
const { Mezcla } = require("../src/systems/sonidos/mezcla");

const G = "g-volumen-guardado";
const OTRO = "g-volumen-guardado-otro";

const esperar = () => new Promise((r) => setImmediate(r));
const reproductorManual = () => {
    const r = new EventEmitter();
    r.play = jest.fn();
    r.stop = jest.fn();
    return r;
};
const conexion = () => ({ subscribe: jest.fn(), destroy: jest.fn() });

function nuevoSonido(nombre) {
    const id = db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, ?, 'a', 0)")
        .run(G, nombre, `${nombre}.mp3`).lastInsertRowid;
    return sonidos.obtener(G, id);
}

beforeEach(() => {
    db.prepare("DELETE FROM guild_settings WHERE guildId IN (?, ?)").run(G, OTRO);
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    guildSettings.invalidarAjustes(G);
    guildSettings.invalidarAjustes(OTRO);
});

describe("volumen general guardado (#857)", () => {
    test("se guarda por servidor y se conserva tras limpiar el estado en memoria", () => {
        expect(sonidos.volumenGeneral(G)).toBe(1);
        expect(sonidos.cambiarVolumenGeneral(G, 0.2)).toBe(1.2);
        expect(db.prepare("SELECT value FROM guild_settings WHERE guildId = ? AND key = 'sonidos.volumen_general'").get(G).value).toBe(
            "120",
        );

        guildSettings.invalidarAjustes(G);
        guildSettings.invalidarAjustes(OTRO);
        expect(sonidos.volumenGeneral(G)).toBe(1.2);
        expect(sonidos.volumenGeneral(OTRO)).toBe(1);
        expect(guildSettings.getSettings(G).sonidos.volumen_general).toBe(120);
    });

    test("respeta los topes de 25 a 200 y los guarda como enteros", () => {
        expect(sonidos.cambiarVolumenGeneral(G, -5)).toBe(0.25);
        expect(sonidos.cambiarVolumenGeneral(G, -1)).toBe(0.25);
        expect(sonidos.cambiarVolumenGeneral(G, 5)).toBe(2);
        expect(sonidos.cambiarVolumenGeneral(G, 1)).toBe(2);
        expect(db.prepare("SELECT value FROM guild_settings WHERE guildId = ? AND key = 'sonidos.volumen_general'").get(G).value).toBe(
            "200",
        );
    });

    test("limita al leer un valor guardado fuera de rango o no numérico", () => {
        guildSettings.setSetting(G, "sonidos.volumen_general", 500);
        expect(sonidos.volumenGeneral(G)).toBe(2);
        guildSettings.setSetting(G, "sonidos.volumen_general", 10);
        expect(sonidos.volumenGeneral(G)).toBe(0.25);
        const espia = jest.spyOn(guildSettings, "getSettings").mockReturnValue({ sonidos: { volumen_general: NaN } });
        try {
            expect(reproduccion.volumenGeneral(G)).toBe(1);
        } finally {
            espia.mockRestore();
        }
    });

    test("se aplica al momento a la mezcla abierta", async () => {
        const espia = jest.spyOn(Mezcla.prototype, "fijarVolumenGeneral");
        const reproductor = reproductorManual();
        const deps = { presencia: { conexion: conexion() }, crearReproductor: () => reproductor, crearRecurso: () => ({}) };
        try {
            const pendiente = sonidos.reproducir(G, null, nuevoSonido("General"), deps);
            await esperar();
            expect(espia).toHaveBeenCalledWith(1);
            expect(sonidos.cambiarVolumenGeneral(G, sonidos.PASO_VOLUMEN)).toBe(1.1);
            expect(espia).toHaveBeenCalledWith(1.1);
            expect(sonidos.volumenGeneral(G)).toBe(1.1);
            reproductor.emit(AudioPlayerStatus.Idle);
            await pendiente;
        } finally {
            espia.mockRestore();
        }
    });
});
