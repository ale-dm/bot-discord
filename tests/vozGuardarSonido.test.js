// 💾 Guardar una lectura de /voz como sonido (#706): admin lo guarda, el resto lo propone con las reglas de #637,
// solo su dueño y tras leerla, con caducidad en memoria, topes de nombre y tamaño, y sin otra vía de guardado.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const { createComponentRouter } = require("../src/core/componentRouter");
const guildSettings = require("../src/systems/guildSettings");
const sonidos = require("../src/systems/sonidos");
const propuestas = require("../src/systems/sonidos/propuestas");
const vozSonido = require("../src/systems/vozSonido");
const vozPrueba = require("../src/systems/vozPrueba");
const tts = require("../src/systems/tts");
const vozCmd = require("../src/commands/voz/voz");
const formularios = require("../src/paneles/voz/formularios");
const probar = require("../src/paneles/voz/probar");
const guardarSonido = require("../src/paneles/voz/guardarSonido");
const { IDS } = require("../src/paneles/voz/constantes");

const G = "g-voz-sonido";
const EFIMERO = MessageFlags.Ephemeral;
const VOZ = { voz: "es-ES-ElviraNeural", velocidad: 10, tono: 0, volumen: 0 };
const AHORA = 1000;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "voz-sonido-"));
beforeAll(() => {
    process.env.SONIDOS_DIR = dir;
});
afterAll(() => {
    fs.rmSync(dir, { recursive: true, force: true });
    delete process.env.SONIDOS_DIR;
});

const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
function botones(payload) {
    const salida = [];
    const recorrer = (n) => {
        if (!n || typeof n !== "object") return;
        if (n.type === 2) salida.push(n);
        for (const c of Array.isArray(n.components) ? n.components : []) recorrer(c);
    };
    for (const c of json(payload).components ?? []) recorrer(c);
    return salida;
}
const usosVoz = () =>
    db
        .prepare(
            "SELECT COALESCE(SUM(veces), 0) AS veces, COALESCE(SUM(fallos), 0) AS fallos FROM comandos_uso WHERE guildId = ? AND comando = 'voz'",
        )
        .get(G);

function interaccion({ customId = "", userId = "u1", nombre = "Ana", admin = false, campos = {} } = {}) {
    const permisos = { has: (p) => Boolean(admin && p === "Administrator") };
    return {
        guildId: G,
        channelId: "c1",
        customId,
        user: { id: userId, username: nombre, globalName: nombre },
        member: { displayName: nombre, permissions: permisos, voice: { channel: null } },
        memberPermissions: permisos,
        fields: {
            getTextInputValue: jest.fn((id) => campos[id] ?? ""),
            getStringSelectValues: jest.fn(() => []),
        },
        reply: jest.fn(async () => ({})),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => ({})),
        update: jest.fn(async () => ({})),
        followUp: jest.fn(async () => ({})),
        showModal: jest.fn(async () => {}),
    };
}

const fakeTts = (resultado = { ok: true, id: 1, posicion: 1, arranca: true }) => ({
    MAX_TEXTO: 500,
    encolar: jest.fn(() => resultado),
});
const sembrar = (texto = "Hola a todos", voz = VOZ, userId = "u1", ahora = AHORA) => vozSonido.preparar(G, userId, { texto, voz }, ahora);

beforeEach(() => {
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM sonido_propuestas WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM comandos_uso WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM command_acl WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    guildSettings.invalidarAjustes(G);
    for (const nombre of fs.existsSync(dir) ? fs.readdirSync(dir) : []) fs.rmSync(path.join(dir, nombre), { recursive: true, force: true });
    vozSonido._reiniciar();
    vozPrueba._reiniciar();
    probar._reiniciar();
    tts._reiniciar();
});

afterEach(() => {
    vozSonido._reiniciar();
    vozPrueba._reiniciar();
    probar._reiniciar();
    tts._reiniciar();
    jest.restoreAllMocks();
});

describe("💾 Guardar como sonido desde una lectura (#706)", () => {
    test("solo su dueño puede abrir el formulario; caducada, tras reiniciar o con token manipulado avisa en privado", () => {
        const token = sembrar();
        const ajeno = interaccion({ userId: "u2", nombre: "Luis" });
        guardarSonido.abrirModal(ajeno, token, { ahora: AHORA });
        expect(ajeno.reply).toHaveBeenCalledWith({ content: guardarSonido.AVISO_CADUCADO, flags: EFIMERO });
        expect(ajeno.showModal).not.toHaveBeenCalled();

        const viejo = interaccion();
        guardarSonido.abrirModal(viejo, token, { ahora: AHORA + vozSonido.CADUCIDAD_MS });
        expect(viejo.reply).toHaveBeenCalledWith({ content: guardarSonido.AVISO_CADUCADO, flags: EFIMERO });

        const mio = interaccion();
        guardarSonido.abrirModal(mio, token, { ahora: AHORA });
        expect(mio.showModal).toHaveBeenCalledTimes(1);
        const modal = mio.showModal.mock.calls[0][0].toJSON();
        expect(modal.custom_id).toBe(`${IDS.modalSonido}${token}`);
        expect(modal.components[0].component).toMatchObject({ custom_id: "nombre", max_length: 32, required: true });

        const manip = interaccion();
        guardarSonido.abrirModal(manip, "inventado", { ahora: AHORA });
        expect(manip.reply).toHaveBeenCalledWith({ content: guardarSonido.AVISO_CADUCADO, flags: EFIMERO });

        vozSonido._reiniciar();
        const trasReinicio = interaccion();
        guardarSonido.abrirModal(trasReinicio, token, { ahora: AHORA });
        expect(trasReinicio.reply).toHaveBeenCalledWith({ content: guardarSonido.AVISO_CADUCADO, flags: EFIMERO });
    });

    test("un admin lo guarda directamente en /sonidos, con su audio y sin pasar por propuestas", async () => {
        const token = sembrar("Hola a todos");
        const sintetizar = jest.fn(async () => Buffer.from("RIFF-audio"));
        const i = interaccion({ admin: true, campos: { nombre: "Saludo" } });
        await guardarSonido.enviarModal(i, token, { sintetizar, ahora: AHORA });

        expect(i.deferReply).toHaveBeenCalledWith({ flags: EFIMERO });
        expect(sintetizar).toHaveBeenCalledWith("Hola a todos", {
            voice: VOZ.voz,
            velocidad: VOZ.velocidad,
            tono: VOZ.tono,
            volumen: VOZ.volumen,
        });
        expect(i.editReply).toHaveBeenCalledWith("✅ **Saludo** añadido a /sonidos.");
        expect(sonidos.listar(G)).toEqual([expect.objectContaining({ nombre: "Saludo", creado_por: "u1" })]);
        const sonido = sonidos.listar(G)[0];
        expect(fs.readFileSync(sonidos.rutaDe(sonido), "utf8")).toBe("RIFF-audio");
        expect(propuestas.listar(G)).toEqual([]);
        expect(vozSonido.obtener(token, { guildId: G, userId: "u1", ahora: AHORA })).toBeNull();

        const repetido = interaccion({ admin: true, campos: { nombre: "Saludo" } });
        await guardarSonido.enviarModal(repetido, token, { sintetizar, ahora: AHORA });
        expect(repetido.reply).toHaveBeenCalledWith({ content: guardarSonido.AVISO_CADUCADO, flags: EFIMERO });
        expect(sonidos.listar(G)).toHaveLength(1);
        expect(sintetizar).toHaveBeenCalledTimes(1);
    });

    test("el resto lo propone con las reglas de #637 y se aprueba como cualquier propuesta", async () => {
        const token = sembrar("Otra frase");
        const sintetizar = jest.fn(async () => Buffer.from("RIFF-propuesta"));
        const i = interaccion({ campos: { nombre: "Frase propuesta" } });
        await guardarSonido.enviarModal(i, token, { sintetizar, ahora: AHORA });

        expect(i.editReply).toHaveBeenCalledWith("📥 **Frase propuesta** enviado. Cuando un admin lo revise, te aviso por DM.");
        expect(sonidos.listar(G)).toEqual([]);
        const lista = propuestas.listar(G);
        expect(lista).toEqual([expect.objectContaining({ nombre: "Frase propuesta", userId: "u1" })]);
        expect(fs.readFileSync(propuestas.rutaDe(lista[0]), "utf8")).toBe("RIFF-propuesta");
        expect(vozSonido.obtener(token, { guildId: G, userId: "u1", ahora: AHORA })).toBeNull();

        const aprobada = propuestas.aprobar(G, lista[0].id);
        expect(aprobada.ok).toBe(true);
        expect(sonidos.listar(G)).toEqual([expect.objectContaining({ nombre: "Frase propuesta", creado_por: "u1" })]);
    });

    test("respeta el tope de nombre y de 1 MB de una subida", async () => {
        const largo = interaccion({ admin: true, campos: { nombre: "x".repeat(33) } });
        await guardarSonido.enviarModal(largo, sembrar(), { sintetizar: jest.fn(), ahora: AHORA });
        expect(largo.editReply).toHaveBeenCalledWith("❌ El nombre puede tener como mucho 32 caracteres.");

        const grande = interaccion({ admin: true, campos: { nombre: "Grande" } });
        await guardarSonido.enviarModal(grande, sembrar(), {
            sintetizar: jest.fn(async () => Buffer.alloc(1024 * 1024 + 1)),
            ahora: AHORA,
        });
        expect(grande.editReply).toHaveBeenCalledWith("❌ El archivo pasa de 1 MB.");
        expect(sonidos.listar(G)).toEqual([]);
        expect(propuestas.listar(G)).toEqual([]);
    });

    test("si falla la síntesis no guarda ni propone y deja reintentar con el mismo botón", async () => {
        const token = sembrar();
        const i = interaccion({ admin: true, campos: { nombre: "Reintento" } });
        await guardarSonido.enviarModal(i, token, {
            sintetizar: jest.fn(async () => Promise.reject(new Error("Edge caído"))),
            ahora: AHORA,
        });
        expect(i.editReply).toHaveBeenCalledWith(guardarSonido.MSG_FALLO_SINTESIS);
        expect(sonidos.listar(G)).toEqual([]);
        expect(vozSonido.obtener(token, { guildId: G, userId: "u1", ahora: AHORA })).not.toBeNull();

        const otro = interaccion({ admin: true, campos: { nombre: "Reintento" } });
        await guardarSonido.enviarModal(otro, token, { sintetizar: jest.fn(async () => Buffer.from("ok")), ahora: AHORA });
        expect(otro.editReply).toHaveBeenCalledWith("✅ **Reintento** añadido a /sonidos.");
        expect(sonidos.listar(G)).toHaveLength(1);
    });

    test("con el nombre repetido o las propuestas llenas avisa sin guardar ni consumir el botón", async () => {
        sonidos.insertar(G, { nombre: "Repetido", ext: ".wav", datos: Buffer.from("x"), userId: "admin" });
        const token = sembrar();
        const admin = interaccion({ admin: true, campos: { nombre: "repetido" } });
        await guardarSonido.enviarModal(admin, token, { sintetizar: jest.fn(async () => Buffer.from("x")), ahora: AHORA });
        expect(admin.editReply).toHaveBeenCalledWith("❌ Ya hay un sonido que se llama «repetido».");

        for (const n of ["a", "b", "c"]) propuestas.proponerDatos(G, { nombre: n, ext: ".wav", datos: Buffer.from("x"), userId: "u1" });
        const llena = interaccion({ campos: { nombre: "d" } });
        await guardarSonido.enviarModal(llena, token, { sintetizar: jest.fn(async () => Buffer.from("x")), ahora: AHORA });
        expect(llena.editReply).toHaveBeenCalledWith(expect.stringMatching(/3 propuestas pendientes/));
        expect(propuestas.listar(G).map((p) => p.nombre)).toEqual(["a", "b", "c"]);
        expect(vozSonido.obtener(token, { guildId: G, userId: "u1", ahora: AHORA })).not.toBeNull();
    });

    test("la confirmación de ✍️ Decir y la de 🎧 Probar traen el botón con tu propio texto y voz", async () => {
        const decir = interaccion();
        decir.fields.getTextInputValue = jest.fn((id) => (id === "texto" ? "Lo que leo" : ""));
        decir.reply.mockClear();
        await formularios.decir(decir, { tts: fakeTts(), ahora: AHORA });
        const respuesta = decir.reply.mock.calls[0][0];
        const boton = botones(respuesta)[0];
        expect(boton).toMatchObject({ label: "💾 Guardar como sonido" });
        const token = boton.custom_id.slice(IDS.sonidoGuardar.length);
        expect(vozSonido.obtener(token, { guildId: G, userId: "u1", ahora: AHORA })).toEqual({
            texto: "Lo que leo",
            voz: expect.objectContaining({ voz: "es-ES-AlvaroNeural" }),
        });

        const tokenPrueba = vozPrueba.preparar(G, "u1", { texto: "Frase de prueba", voz: VOZ }, AHORA);
        const confirmar = interaccion({ customId: `${IDS.probarSoltar}${tokenPrueba}` });
        await probar.confirmar(confirmar, tokenPrueba, { tts: fakeTts(), ahora: AHORA });
        const payload = confirmar.update.mock.calls[0][0];
        const botonPrueba = botones(payload).find((b) => b.custom_id.startsWith(IDS.sonidoGuardar));
        expect(botonPrueba).toMatchObject({ label: "💾 Guardar como sonido" });
        const tokenSonido = botonPrueba.custom_id.slice(IDS.sonidoGuardar.length);
        expect(vozSonido.obtener(tokenSonido, { guildId: G, userId: "u1", ahora: AHORA })).toEqual({
            texto: "Frase de prueba",
            voz: VOZ,
        });
        const ajeno = interaccion({ userId: "u2" });
        guardarSonido.abrirModal(ajeno, tokenSonido, { ahora: AHORA });
        expect(ajeno.reply).toHaveBeenCalledWith({ content: guardarSonido.AVISO_CADUCADO, flags: EFIMERO });
    });

    test("el botón y el formulario usan el permiso voz y suman en el uso del comando", async () => {
        const router = createComponentRouter();
        router.register(vozCmd, "voz.js");
        const fake = (tipo, customId) => ({
            customId,
            isButton: () => tipo === "button",
            isStringSelectMenu: () => false,
            isUserSelectMenu: () => false,
            isRoleSelectMenu: () => false,
            isChannelSelectMenu: () => false,
            isModalSubmit: () => tipo === "modal",
        });
        expect(router.match(fake("button", `${IDS.sonidoGuardar}tok`))).toMatchObject({ acl: "voz", method: "handleButton" });
        expect(router.match(fake("modal", `${IDS.modalSonido}tok`))).toMatchObject({ acl: "voz", method: "handleModal" });

        const token = sembrar("Hola", VOZ, "u1", Date.now());
        const i = interaccion({ customId: `${IDS.sonidoGuardar}${token}` });
        await vozCmd.handleButton({}, i);
        expect(i.showModal).toHaveBeenCalledTimes(1);
        expect(usosVoz()).toMatchObject({ veces: 1, fallos: 0 });
    });
});
