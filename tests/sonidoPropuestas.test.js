const fs = require("fs");
const os = require("os");
const path = require("path");
const db = require("../src/core/db");
const sonidos = require("../src/systems/sonidos");
const propuestas = require("../src/systems/sonidos/propuestas");
const { handlePropuestasButton } = require("../src/adminPanel/sonidosPropuestas");

const G = "guild-propuestas";
const archivo = (extra = {}) => ({
    nombreArchivo: "risa.mp3",
    url: "https://x",
    tamano: 10,
    fetchFn: async () => ({ ok: true, headers: { get: () => null }, arrayBuffer: async () => Buffer.from("audio") }),
    ...extra,
});
const proponer = (nombre, userId = "u1", extra) => propuestas.proponer(G, { nombre, userId, archivo: archivo(extra) });

beforeAll(() => {
    process.env.SONIDOS_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "propuestas-"));
});
afterAll(() => {
    fs.rmSync(process.env.SONIDOS_DIR, { recursive: true, force: true });
    delete process.env.SONIDOS_DIR;
});
beforeEach(() => {
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_propuestas WHERE guildId = ?").run(G);
});

test("una propuesta no es un sonido hasta que se aprueba, y entonces queda a nombre de quien la propuso", async () => {
    const { propuesta } = await proponer("Risa");
    expect(sonidos.listar(G)).toEqual([]);
    const r = propuestas.aprobar(G, propuesta.id);
    expect(r.ok).toBe(true);
    expect(sonidos.listar(G)).toEqual([expect.objectContaining({ nombre: "Risa", creado_por: "u1" })]);
    expect(fs.readFileSync(sonidos.rutaDe(r.sonido), "utf8")).toBe("audio");
    expect(fs.existsSync(propuestas.rutaDe(propuesta))).toBe(false);
    expect(propuestas.listar(G)).toEqual([]);
});

test("rechazarla borra la fila y el fichero", async () => {
    const { propuesta } = await proponer("Risa");
    expect(propuestas.rechazar(G, propuesta.id).ok).toBe(true);
    expect(fs.existsSync(propuestas.rutaDe(propuesta))).toBe(false);
    expect(propuestas.aprobar(G, propuesta.id).ok).toBe(false);
});

test("tope por persona, nombres repetidos y formato", async () => {
    for (const n of ["a", "b", "c"]) expect((await proponer(n)).ok).toBe(true);
    expect((await proponer("d")).motivo).toMatch(/3 propuestas pendientes/);
    expect((await proponer("A", "u2")).motivo).toMatch(/Ya hay/);
    expect((await proponer("e", "u2", { nombreArchivo: "x.exe" })).motivo).toMatch(/Formato/);
});

test("aprobar desde el panel repinta y avisa por DM a quien lo propuso", async () => {
    const { propuesta } = await proponer("Risa");
    const enviado = jest.fn(async () => {});
    const interaction = {
        customId: `paneladmin_sonidos_prop_ok_${propuesta.id}`,
        guildId: G,
        guild: { name: "Servidor" },
        user: { tag: "admin" },
        client: { users: { fetch: async () => ({ send: enviado }) } },
        update: jest.fn(async () => {}),
    };
    expect(await handlePropuestasButton(interaction)).toBe(true);
    const { texto } = require("./helpers/v2");
    expect(texto(interaction.update.mock.calls[0][0])).toMatch(/Risa.*ya sale/);
    expect(enviado.mock.calls[0][0].content).toMatch(/aprobado tu sonido \*\*Risa\*\*/);
});
