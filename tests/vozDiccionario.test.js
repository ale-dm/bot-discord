// 🗣️ Diccionario de pronunciación por servidor (#708): sustitución por palabra entera, topes, duplicados, aplicación
// en /voz, 🗣️ Decir, 🎧 Probar y 💾 Guardar como sonido, panel admin auditado y sin permisos de admin.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { EventEmitter } = require("events");
const { MessageFlags } = require("discord.js");
const dirSonidos = fs.mkdtempSync(path.join(os.tmpdir(), "voz-diccionario-"));
process.env.SONIDOS_DIR = dirSonidos;

const db = require("../src/core/db");
const vozDiccionario = require("../src/systems/vozDiccionario");
const tts = require("../src/systems/tts");
const reproduccion = require("../src/systems/sonidos/reproduccion");
const sonidos = require("../src/systems/sonidos");
const guildSettings = require("../src/systems/guildSettings");
const vozPrueba = require("../src/systems/vozPrueba");
const vozSonido = require("../src/systems/vozSonido");
const { handleSettingsButton } = require("../src/adminPanel/settings/botones");
const { handleSettingsModal } = require("../src/adminPanel/settings/modales");
const { handleSettingsStringSelect } = require("../src/adminPanel/settings");
const duendeDiccionario = require("../src/adminPanel/settings/duendeDiccionario");
const probar = require("../src/paneles/voz/probar");
const guardarSonido = require("../src/paneles/voz/guardarSonido");
const { IDS } = require("../src/paneles/voz/constantes");
const paneladmin = require("../src/commands/admin/paneladmin");
const { texto, ids: idsDe, botones: botonesDe } = require("./helpers/v2");

const G = "g-voz-diccionario";
const G2 = "g-voz-diccionario-2";
const VOZ = { voz: "es-ES-ElviraNeural", velocidad: 0, tono: 0, volumen: 0 };
const EFIMERO = MessageFlags.Ephemeral;

const limpiar = (g = G) => {
    db.prepare("DELETE FROM voz_diccionario WHERE guildId = ?").run(g);
    db.prepare("DELETE FROM admin_audit WHERE guildId = ?").run(g);
    db.prepare("DELETE FROM voz_frases WHERE guildId = ?").run(g);
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(g);
    db.prepare("DELETE FROM sonido_propuestas WHERE guildId = ?").run(g);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(g);
    db.prepare("DELETE FROM voz_favorita WHERE guildId = ?").run(g);
    guildSettings.invalidarAjustes(g);
};

beforeEach(() => {
    limpiar(G);
    limpiar(G2);
    tts._reiniciar();
    vozPrueba._reiniciar();
    probar._reiniciar();
    vozSonido._reiniciar();
});

afterEach(async () => {
    tts._reiniciar();
    reproduccion._reiniciar();
    vozPrueba._reiniciar();
    probar._reiniciar();
    vozSonido._reiniciar();
    for (const nombre of fs.existsSync(dirSonidos) ? fs.readdirSync(dirSonidos) : []) {
        fs.rmSync(path.join(dirSonidos, nombre), { recursive: true, force: true });
    }
    await new Promise((r) => setImmediate(r));
    jest.restoreAllMocks();
});

afterAll(() => {
    fs.rmSync(dirSonidos, { recursive: true, force: true });
    delete process.env.SONIDOS_DIR;
});

const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const buscarComponentes = (nodo, tipo, salida = []) => {
    if (!nodo || typeof nodo !== "object") return salida;
    if (nodo.type === tipo) salida.push(nodo);
    for (const c of Array.isArray(nodo.components) ? nodo.components : []) buscarComponentes(c, tipo, salida);
    return salida;
};

describe("diccionario: sistema y migración", () => {
    test("la migración 118 crea la tabla y sus índices", () => {
        const tabla = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'voz_diccionario'").get();
        expect(tabla).toBeTruthy();
        const columnas = db
            .prepare("PRAGMA table_info(voz_diccionario)")
            .all()
            .map((c) => c.name);
        expect(columnas).toEqual(["id", "guildId", "escrito", "pronunciado", "creado_en"]);
    });

    test("sin entradas, el texto que se oye es idéntico al de siempre", () => {
        const texto = "Hola Ana, mira <@123> y C++ con razón.";
        expect(vozDiccionario.aplicar(G, texto)).toBe(texto);
        expect(vozDiccionario.aplicar(G, "")).toBe("");
        expect(vozDiccionario.aplicar(null, texto)).toBe(texto);
    });

    test("sustituye por palabra entera, sin distinguir mayúsculas, y no dentro de otra palabra", () => {
        vozDiccionario.guardar(G, { escrito: "Ana", pronunciado: "Ana María" });
        expect(vozDiccionario.aplicar(G, "ANA y ana; bananana.")).toBe("Ana María y Ana María; bananana.");
        expect(vozDiccionario.aplicar(G, "Ana2 y Ana_bot")).toBe("Ana2 y Ana_bot");
    });

    test("acepta tildes y caracteres especiales sin interpretarlos como expresión regular", () => {
        vozDiccionario.guardar(G, { escrito: "José", pronunciado: "Jose" });
        vozDiccionario.guardar(G, { escrito: "a.b", pronunciado: "punto" });
        vozDiccionario.guardar(G, { escrito: "C++", pronunciado: "ce más más" });
        expect(vozDiccionario.aplicar(G, "JOSÉ y josé; a.b axb; C++ y C++11")).toBe("Jose y Jose; punto axb; ce más más y C++11");
    });

    test("no encadena reemplazos: lo sustituido no se vuelve a sustituir", () => {
        vozDiccionario.guardar(G, { escrito: "Ana", pronunciado: "Pepe" });
        vozDiccionario.guardar(G, { escrito: "Pepe", pronunciado: "Luis" });
        expect(vozDiccionario.aplicar(G, "Ana y Pepe")).toBe("Pepe y Luis");
    });

    test("no toca menciones ni otros tokens de Discord, aunque una entrada coincida con sus números", () => {
        vozDiccionario.guardar(G, { escrito: "123", pronunciado: "equis" });
        expect(vozDiccionario.aplicar(G, "Hola <@123> y <@!123>, y 123")).toBe("Hola <@123> y <@!123>, y equis");
    });

    test("el resultado no supera el máximo de caracteres aunque una entrada sea muy larga", () => {
        vozDiccionario.guardar(G, { escrito: "x", pronunciado: "y".repeat(100) });
        const salida = vozDiccionario.aplicar(G, "x ".repeat(100), 120);
        expect(salida.length).toBeLessThanOrEqual(120);
        expect(salida).not.toContain("x");
    });

    test("rechaza entradas vacías, largas, duplicadas (también con mayúsculas o espacios) y pasa del tope", () => {
        expect(vozDiccionario.guardar(G, { escrito: "  ", pronunciado: "algo" })).toMatchObject({ ok: false });
        expect(vozDiccionario.guardar(G, { escrito: "Ana", pronunciado: "" })).toMatchObject({ ok: false });
        expect(vozDiccionario.guardar(G, { escrito: "x".repeat(vozDiccionario.MAX_ESCRITO + 1), pronunciado: "y" })).toMatchObject({
            ok: false,
        });
        expect(vozDiccionario.guardar(G, { escrito: "Ana", pronunciado: "y".repeat(vozDiccionario.MAX_PRONUNCIADO + 1) })).toMatchObject({
            ok: false,
        });
        expect(vozDiccionario.guardar(G, { escrito: "Ana", pronunciado: "Anita" })).toMatchObject({ ok: true });
        const dup = vozDiccionario.guardar(G, { escrito: "  ana  ", pronunciado: "Otra" });
        expect(dup).toMatchObject({ ok: false, motivo: expect.stringMatching(/Ya hay una entrada/) });
        expect(vozDiccionario.listar(G)).toHaveLength(1);

        for (let i = 1; i < vozDiccionario.MAX_ENTRADAS; i++) {
            expect(vozDiccionario.guardar(G, { escrito: `mote${i}`, pronunciado: `pron${i}` }).ok).toBe(true);
        }
        expect(vozDiccionario.guardar(G, { escrito: "sobra", pronunciado: "no cabe" })).toMatchObject({
            ok: false,
            motivo: expect.stringMatching(/admite como mucho/),
        });
    });

    test("cambiar y quitar una entrada; no deja cambiar a un duplicado", () => {
        const a = vozDiccionario.guardar(G, { escrito: "Ana", pronunciado: "Anita" }).entrada;
        const b = vozDiccionario.guardar(G, { escrito: "Luis", pronunciado: "Luisito" }).entrada;
        expect(vozDiccionario.cambiar(G, a.id, { escrito: "Luis", pronunciado: "X" })).toMatchObject({ ok: false });
        const r = vozDiccionario.cambiar(G, a.id, { escrito: "Ana", pronunciado: "Ana María" });
        expect(r).toMatchObject({ ok: true, anterior: expect.objectContaining({ pronunciado: "Anita" }) });
        expect(vozDiccionario.obtener(G, a.id).pronunciado).toBe("Ana María");
        expect(vozDiccionario.cambiar(G, 9999, { escrito: "Nadie", pronunciado: "Nadie" })).toMatchObject({ ok: false });
        expect(vozDiccionario.borrar(G, b.id)).toBe(true);
        expect(vozDiccionario.borrar(G, b.id)).toBe(false);
        expect(vozDiccionario.obtener(G, b.id)).toBeNull();
    });
});

function fuente(tramas = 1) {
    let quedan = tramas;
    const trama = Buffer.alloc(3840);
    return {
        iniciar: jest.fn(),
        leer: jest.fn(() => (quedan-- > 0 ? trama : null)),
        agotada: () => quedan <= 0,
        error: () => null,
        destruir: jest.fn(),
    };
}

const canalVoz = (guildId) => ({
    id: "v1",
    name: "Sala",
    guild: { id: guildId, voiceAdapterCreator: () => ({}), members: { me: { id: "bot" } } },
    permissionsFor: () => ({ has: () => true }),
});

function crearEntorno(guildId) {
    return {
        presencia: null,
        sintetizar: jest.fn(async () => Buffer.from("wav")),
        crearFuente: jest.fn(() => fuente(1)),
        crearRecurso: jest.fn((mezcla) => ({ mezcla })),
        crearReproductor: jest.fn(() => {
            const r = new EventEmitter();
            r.play = jest.fn();
            r.stop = jest.fn();
            return r;
        }),
        unirse: jest.fn(() => ({ subscribe: jest.fn(() => ({ unsubscribe: jest.fn() })), destroy: jest.fn() })),
        esperarListo: jest.fn(async () => {}),
        getConnection: () => undefined,
        ahora: Date.UTC(2026, 0, 15, 12, 0),
        silencio: { apagado: false, desde: "", hasta: "" },
    };
}

async function hasta(condicion, vueltas = 80) {
    for (let i = 0; i < vueltas; i++) {
        if (condicion()) return;
        await new Promise((r) => setImmediate(r));
    }
    throw new Error("La condición no se cumplió a tiempo");
}

describe("el diccionario se aplica en las formas de hablar", () => {
    test.each(["tts", "decir"])("en la cola de /voz y 🗣️ Decir suena sustituido y se ve el texto original (origen %s)", async (origen) => {
        vozDiccionario.guardar(G, { escrito: "Ana", pronunciado: "Mariana" });
        const ent = crearEntorno(G);
        const r = tts.encolar(
            G,
            {
                texto: "Hola Ana",
                voz: { voz: "es-ES-AlvaroNeural", velocidad: 0, tono: 0, volumen: 0 },
                usuarioId: "u1",
                autor: "Ana",
                canal: canalVoz(G),
                origen,
                avisar: jest.fn(),
            },
            ent,
        );
        expect(r).toMatchObject({ ok: true });
        await hasta(() => ent.sintetizar.mock.calls.length === 1);
        expect(ent.sintetizar).toHaveBeenCalledWith("Hola Mariana", expect.objectContaining({ voice: "es-ES-AlvaroNeural" }));
        expect(tts.listar(G)[0].texto).toBe("Hola Ana");
    });

    test("🎧 Probar sintetiza con el diccionario pero enseña y guarda la frase original", async () => {
        vozDiccionario.guardar(G, { escrito: "Ana", pronunciado: "Mariana" });
        const i = {
            guildId: G,
            user: { id: "u1", username: "ana", globalName: "Ana" },
            member: { displayName: "Ana", voice: { channel: null } },
            fields: {
                getTextInputValue: (id) => (id === "texto" ? "Hola Ana" : ""),
                getStringSelectValues: () => [],
            },
            reply: jest.fn(async () => ({})),
            deferReply: jest.fn(async () => {}),
            editReply: jest.fn(async () => ({})),
        };
        const sintetizar = jest.fn(async () => Buffer.from("wav"));
        await probar.enviarModal(i, { sintetizar, ahora: 1000 });
        expect(sintetizar).toHaveBeenCalledWith("Hola Mariana", expect.objectContaining({ voice: expect.any(String) }));
        const payload = i.editReply.mock.calls[0][0];
        const data = json(payload);
        expect(data.components[0].components[0].content).toContain("«Hola Ana»");
        const boton = buscarComponentes(data, 2)[0];
        const token = boton.custom_id.slice(IDS.probarSoltar.length);
        expect(vozPrueba.obtener(token, { guildId: G, userId: "u1", ahora: 1000 })).toEqual({
            texto: "Hola Ana",
            voz: expect.objectContaining({ voz: "es-ES-AlvaroNeural" }),
        });
    });

    test("💾 Guardar como sonido sintetiza con el diccionario sin cambiar el texto guardado en la lectura", async () => {
        vozDiccionario.guardar(G, { escrito: "Ana", pronunciado: "Mariana" });
        const token = vozSonido.preparar(G, "u1", { texto: "Hola Ana", voz: VOZ }, 1000);
        const permisos = { has: (p) => p === "Administrator" };
        const i = {
            guildId: G,
            user: { id: "u1" },
            member: { permissions: permisos },
            memberPermissions: permisos,
            fields: { getTextInputValue: (id) => (id === "nombre" ? "Saludo" : "") },
            reply: jest.fn(async () => ({})),
            deferReply: jest.fn(async () => {}),
            editReply: jest.fn(async () => ({})),
        };
        const sintetizar = jest.fn(async () => Buffer.from("wav"));
        await guardarSonido.enviarModal(i, token, { sintetizar, ahora: 1000 });
        expect(sintetizar).toHaveBeenCalledWith("Hola Mariana", {
            voice: VOZ.voz,
            velocidad: VOZ.velocidad,
            tono: VOZ.tono,
            volumen: VOZ.volumen,
        });
        expect(sonidos.listar(G)).toEqual([expect.objectContaining({ nombre: "Saludo" })]);
        expect(i.editReply).toHaveBeenCalledWith("✅ **Saludo** añadido a /sonidos.");
    });
});

function interaccionAdmin({ customId, admin = true, values = [], campos = {}, fromMessage = false } = {}) {
    const permisos = { has: (p) => Boolean(admin && p === "Administrator") };
    return {
        customId,
        guildId: G,
        guild: { id: G },
        user: { id: "admin", tag: "admin#1" },
        member: { permissions: permisos },
        memberPermissions: permisos,
        values,
        isFromMessage: () => fromMessage,
        fields: { getTextInputValue: (id) => campos[id] ?? "" },
        reply: jest.fn(async () => ({})),
        update: jest.fn(async () => ({})),
        showModal: jest.fn(async () => ({})),
    };
}

const auditFila = (action) => {
    const fila = db.prepare("SELECT action, details FROM admin_audit WHERE guildId = ? AND action = ?").get(G, action);
    return fila ? { action: fila.action, details: JSON.parse(fila.details) } : null;
};

describe("panel admin → Config Global → Duende → Pronunciación (#708)", () => {
    test("la pantalla lista las entradas en filas con su acción, con tope y sin permitir menciones", () => {
        vozDiccionario.guardar(G, { escrito: "@everyone", pronunciado: "<@123>" });
        const p = duendeDiccionario.buildDiccionarioPanel(G);
        expect(p.allowedMentions).toEqual({ parse: [] });
        const t = texto(p);
        expect(t).toContain("Pronunciación");
        expect(t).toContain("@everyone → <@123>");
        expect(idsDe(p)).toEqual(
            expect.arrayContaining([
                "paneladmin_cfg_duende_dicc_add",
                "paneladmin_cfg_duende_dicc_edit",
                "paneladmin_cfg_duende_dicc_remove",
            ]),
        );
        expect(idsDe(p).some((id) => id.startsWith("paneladmin_cfg_duende_dicc_editrow_"))).toBe(true);
        expect(botonesDe(p).find((b) => b.custom_id === "paneladmin_cfg_duende_dicc_add").disabled).toBe(false);
    });

    test("añadir: abre formulario, guarda con auditoría y rechaza la entrada duplicada", async () => {
        const abre = interaccionAdmin({ customId: "paneladmin_cfg_duende_dicc_add" });
        await handleSettingsButton(abre);
        const modal = abre.showModal.mock.calls[0][0].toJSON();
        expect(modal.custom_id).toBe("paneladmin_cfg_duende_dicc_add_modal");
        expect(modal.components.flatMap((f) => f.components).map((c) => c.custom_id)).toEqual(["escrito", "pronunciado"]);

        const guarda = interaccionAdmin({
            customId: "paneladmin_cfg_duende_dicc_add_modal",
            campos: { escrito: "Ana", pronunciado: "Mariana" },
            fromMessage: true,
        });
        await handleSettingsModal(guarda);
        expect(vozDiccionario.listar(G)).toEqual([expect.objectContaining({ escrito: "Ana", pronunciado: "Mariana" })]);
        expect(texto(guarda.update.mock.calls[0][0])).toContain("Añadida **Ana** → «Mariana»");
        expect(auditFila("duende.diccionario.add")).toMatchObject({
            details: expect.objectContaining({ escrito: "Ana", pronunciado: "Mariana" }),
        });

        const dup = interaccionAdmin({
            customId: "paneladmin_cfg_duende_dicc_add_modal",
            campos: { escrito: "  ana  ", pronunciado: "Otra" },
        });
        await handleSettingsModal(dup);
        expect(dup.reply.mock.calls[0][0].content).toMatch(/^❌ Ya hay una entrada/);
        expect(vozDiccionario.listar(G)).toHaveLength(1);
    });

    test("cambiar: eliges la entrada, el formulario trae sus valores, guarda y audita", async () => {
        const e = vozDiccionario.guardar(G, { escrito: "Ana", pronunciado: "Anita" }).entrada;
        const boton = interaccionAdmin({ customId: "paneladmin_cfg_duende_dicc_edit" });
        await handleSettingsButton(boton);
        const payload = json(boton.update.mock.calls[0][0]);
        const select = buscarComponentes(payload, 3)[0];
        expect(select.custom_id).toBe("paneladmin_cfg_duende_dicc_edit_sel");

        const elige = interaccionAdmin({ customId: "paneladmin_cfg_duende_dicc_edit_sel", values: [String(e.id)] });
        await handleSettingsStringSelect(elige);
        const modal = elige.showModal.mock.calls[0][0].toJSON();
        expect(modal.custom_id).toBe(`paneladmin_cfg_duende_dicc_edit_modal_${e.id}`);
        const valores = modal.components.flatMap((f) => f.components).map((c) => c.value);
        expect(valores).toEqual(["Ana", "Anita"]);

        const guarda = interaccionAdmin({
            customId: `paneladmin_cfg_duende_dicc_edit_modal_${e.id}`,
            campos: { escrito: "Ana", pronunciado: "Ana María" },
            fromMessage: true,
        });
        await handleSettingsModal(guarda);
        expect(vozDiccionario.obtener(G, e.id).pronunciado).toBe("Ana María");
        expect(auditFila("duende.diccionario.edit")).toMatchObject({
            details: expect.objectContaining({
                antes: expect.objectContaining({ pronunciado: "Anita" }),
                despues: expect.objectContaining({ pronunciado: "Ana María" }),
            }),
        });
    });

    test("quitar: eliges la entrada, pide confirmación y al confirmar la borra con auditoría", async () => {
        const e = vozDiccionario.guardar(G, { escrito: "Luis", pronunciado: "Luisito" }).entrada;
        const boton = interaccionAdmin({ customId: "paneladmin_cfg_duende_dicc_remove" });
        await handleSettingsButton(boton);
        const select = buscarComponentes(json(boton.update.mock.calls[0][0]), 3)[0];
        expect(select.custom_id).toBe("paneladmin_cfg_duende_dicc_remove_sel");

        const elige = interaccionAdmin({ customId: "paneladmin_cfg_duende_dicc_remove_sel", values: [String(e.id)] });
        await handleSettingsStringSelect(elige);
        const peticion = elige.update.mock.calls[0][0];
        expect(vozDiccionario.obtener(G, e.id)).not.toBeNull();
        expect(texto(peticion)).toContain("¿Quitar **Luis**");
        expect(texto(peticion)).toContain("«Luisito»");
        const confirmarId = idsDe(peticion).find((id) => id.startsWith("paneladmin_cfg_duende_dicc_removeok_"));

        const conf = interaccionAdmin({ customId: confirmarId });
        await handleSettingsButton(conf);
        expect(vozDiccionario.obtener(G, e.id)).toBeNull();
        expect(texto(conf.update.mock.calls[0][0])).toContain("Quitada **Luis**");
        expect(auditFila("duende.diccionario.remove")).toMatchObject({
            details: expect.objectContaining({ escrito: "Luis", pronunciado: "Luisito" }),
        });
    });

    test("sin entradas, cambiar y quitar avisan y están deshabilitados", async () => {
        const p = duendeDiccionario.buildDiccionarioPanel(G);
        const bots = botonesDe(p);
        expect(bots.find((b) => b.custom_id === "paneladmin_cfg_duende_dicc_add").disabled).toBe(false);
        expect(bots.find((b) => b.custom_id === "paneladmin_cfg_duende_dicc_edit").disabled).toBe(true);
        expect(bots.find((b) => b.custom_id === "paneladmin_cfg_duende_dicc_remove").disabled).toBe(true);
        const i = interaccionAdmin({ customId: "paneladmin_cfg_duende_dicc_edit" });
        await handleSettingsButton(i);
        expect(i.reply.mock.calls[0][0].content).toBe("No hay entradas en el diccionario.");
    });

    test("sin admin, pulsar botón, abrir modal o quitar por menú no hace nada", async () => {
        const e = vozDiccionario.guardar(G, { escrito: "Ana", pronunciado: "Anita" }).entrada;
        const client = { slashCommands: new Map(), guilds: { cache: new Map() } };
        const b = interaccionAdmin({ customId: "paneladmin_cfg_duende_dicc_add", admin: false });
        await paneladmin.handleButton(client, b);
        expect(b.reply.mock.calls[0][0]).toMatchObject({ content: "No tienes permisos.", flags: EFIMERO });
        expect(b.showModal).not.toHaveBeenCalled();

        const m = interaccionAdmin({
            customId: "paneladmin_cfg_duende_dicc_add_modal",
            admin: false,
            campos: { escrito: "Hack", pronunciado: "Hack" },
        });
        await paneladmin.handleModal(client, m);
        expect(m.reply.mock.calls[0][0]).toMatchObject({ content: "No tienes permisos.", flags: EFIMERO });
        expect(vozDiccionario.listar(G)).toHaveLength(1);

        const s = interaccionAdmin({
            customId: "paneladmin_cfg_duende_dicc_remove_sel",
            admin: false,
            values: [String(e.id)],
        });
        await paneladmin.handleStringSelect(client, s);
        expect(s.reply.mock.calls[0][0]).toMatchObject({ content: "No tienes permisos.", flags: EFIMERO });
        expect(vozDiccionario.obtener(G, e.id)).not.toBeNull();
    });
});
