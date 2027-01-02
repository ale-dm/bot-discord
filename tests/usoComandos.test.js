// ⌨️ Uso de comandos: se cuenta por servidor, día de Madrid y comando (con los fallos aparte), sale como métrica en
// 📊 Estadísticas con el top y los comandos sin usar, y lo que queda en los logs se importa una sola vez. BD en memoria.
const fs = require("fs");
const os = require("os");
const path = require("path");
const db = require("../src/core/db");
const uso = require("../src/systems/usoComandos");
const estadisticas = require("../src/systems/estadisticas");
const { textoResumen } = require("../src/paneles/estadisticas");
const panel = require("../src/adminPanel/estadisticas");
const paneladmin = require("../src/commands/admin/paneladmin");
const { texto } = require("./helpers/v2");

const G = "g-uso";
// Sábado 24/10/2026 a las 12:00 en Madrid.
const AHORA = Date.parse("2026-10-24T10:00:00.000Z");
const DIA = 24 * 60 * 60 * 1000;

beforeEach(() => {
    db.prepare("DELETE FROM comandos_uso").run();
    db.prepare("DELETE FROM config WHERE clave = 'comandos_uso_importado'").run();
    panel._vaciarCache();
});

afterAll(() => {
    panel.opciones.render = null;
    panel.opciones.ahora = () => Date.now();
});

test("cuenta por servidor, día de Madrid y comando, con los fallos aparte", () => {
    uso.registrar(G, "tts", true, AHORA);
    uso.registrar(G, "tts", false, AHORA);
    // 23:30 del viernes en UTC ya es sábado en Madrid.
    uso.registrar(G, "tts", true, Date.parse("2026-10-23T22:30:00.000Z"));
    uso.registrar(G, "voz", true, AHORA - DIA);
    uso.registrar("otro", "tts", true, AHORA);
    uso.registrar(null, "ayuda", true, AHORA);

    expect(uso.ranking(G, "2026-10-24", "2026-10-24")).toEqual([{ comando: "tts", veces: 3, fallos: 1 }]);
    expect(uso.ranking("", "2026-10-24", "2026-10-24")).toEqual([{ comando: "ayuda", veces: 1, fallos: 0 }]);
    const serie = estadisticas.serie(G, "comandos", 7, { ahora: AHORA });
    expect(serie.slice(-2).map((d) => d.valor)).toEqual([1, 3]);
});

test("contar no rompe el comando si falla la BD", () => {
    jest.spyOn(db, "prepare").mockImplementationOnce(() => {
        throw new Error("bd caída");
    });
    expect(() => uso.registrar(G, "tts")).not.toThrow();
    jest.restoreAllMocks();
});

test("el resumen de comandos trae el top y los que nadie usó en el periodo", () => {
    uso.registrar(G, "tts", true, AHORA);
    uso.registrar(G, "tts", false, AHORA);
    uso.registrar(G, "voz", true, AHORA);
    uso.registrar(G, "robar", true, AHORA - 30 * DIA);
    const p = estadisticas.periodo(G, "comandos", 7, AHORA);
    expect(p.ranking.map((c) => c.comando)).toEqual(["tts", "voz"]);
    expect(p.resumen.total).toBe(3);
    const texto = textoResumen(p, ["tts", "voz", "robar", "banco"]);
    expect(texto).toContain("1. `/tts` · 2 (1 con error)");
    expect(texto).toContain("2. `/voz` · 1");
    expect(texto).toContain("**Sin usar (2):** `/banco` `/robar`");
    // Las demás métricas no llevan ranking.
    expect(textoResumen(estadisticas.periodo(G, "mensajes", 7, AHORA))).not.toContain("Más usados");
});

test("en el panel se elige ⌨️ Comandos y usa los comandos registrados del bot", async () => {
    panel.opciones.render = jest.fn(() => Buffer.from("png-falso"));
    panel.opciones.ahora = () => AHORA;
    uso.registrar(G, "tts", true, AHORA);
    const i = {
        customId: "paneladmin_stats_metrica_7",
        values: ["comandos"],
        guildId: G,
        user: { id: "admin", tag: "admin" },
        client: {
            slashCommands: new Map([
                ["tts", {}],
                ["plex", {}],
            ]),
        },
        memberPermissions: { has: () => true },
        member: { permissions: { has: () => true } },
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
    };
    await paneladmin.handleStringSelect(i.client, i);
    const vista = texto(i.editReply.mock.calls[0][0]);
    expect(vista).toContain("## 📊 ⌨️ Comandos · 7 días");
    expect(vista).toContain("1. `/tts` · 1");
    expect(vista).toContain("### 👻 Sin usar (1)");
    expect(vista).toContain("`/plex`");
    expect(vista).not.toContain("**Más usados:**");
});

describe("importar de los logs", () => {
    const ARRANQUE = Date.parse("2026-10-24T12:00:00.000Z");
    const lineas = [
        "2026-10-20T10:00:00.000Z INFO  [Comando] /tts texto=hola · ale (1) en #general @ La Inquisición Española · 300 ms",
        "2026-10-20T11:00:00.000Z INFO  [Comando] /tts · ale (1) en #general @ La Inquisición Española · 280 ms",
        "2026-10-20T23:30:00.000Z INFO  [Comando] /paneladmin · ale (1) en #admin @ La Inquisición Española · 409 ms",
        "2026-10-21T10:00:00.000Z INFO  [Comando] /ayuda · ale (1) en sin canal (DM) · 12 ms",
        "2026-10-21T10:00:00.000Z INFO  [Comando] /tts · ale (1) en #x @ Servidor que ya no está · 12 ms",
        "2026-10-21T10:00:00.000Z INFO  [Comando] /robar · ale (1) en #x @ La Inquisición Española · denegado por ACL de /robar · ",
        "2026-10-21T10:00:00.000Z INFO  [Componente] botón x · ale (1) en #x @ La Inquisición Española · 5 ms",
        // De después del arranque: ya contado en directo.
        "2026-10-24T12:00:01.000Z INFO  [Comando] /tts · ale (1) en #general @ La Inquisición Española · 300 ms",
    ];
    const client = { guilds: { cache: new Map([[G, { id: G, name: "La Inquisición Española" }]]) } };

    test("cuenta las líneas de comandos por servidor, día de Madrid y comando", () => {
        const ids = new Map([["La Inquisición Española", G]]);
        const { cuenta, descartadas } = uso.contarLineas(lineas, ids, ARRANQUE);
        expect(Object.fromEntries(cuenta)).toEqual({
            [`${G}|2026-10-20|tts`]: 2,
            [`${G}|2026-10-21|paneladmin`]: 1,
            "|2026-10-21|ayuda": 1,
        });
        expect(descartadas).toBe(1);
    });

    test("se importa una sola vez y suma a lo que ya hubiera", () => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), "el-duende-uso-"));
        fs.writeFileSync(path.join(dir, "app-log.txt"), lineas.join("\n") + "\n");
        uso.registrar(G, "tts", true, Date.parse("2026-10-20T15:00:00.000Z"));
        try {
            expect(uso.importarDeLogs(client, { dir, arranque: ARRANQUE })).toBe(4);
            expect(uso.importarDeLogs(client, { dir, arranque: ARRANQUE })).toBeNull();
        } finally {
            fs.rmSync(dir, { recursive: true, force: true });
        }
        expect(uso.ranking(G, "2026-10-20", "2026-10-20")).toEqual([{ comando: "tts", veces: 3, fallos: 0 }]);
    });
});
