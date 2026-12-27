// ⭐ Frases guardadas de /voz (#705): tope de 10, nombre único, solo su dueño las ve, lanza y borra, y lanzar aplica
// las reglas de ✍️ Decir con la voz guardada o la del servidor. Sin Discord real.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const { createComponentRouter } = require("../src/core/componentRouter");
const guildSettings = require("../src/systems/guildSettings");
const vozFavorita = require("../src/systems/vozFavorita");
const vozFrases = require("../src/systems/vozFrases");
const vozSonido = require("../src/systems/vozSonido");
const tts = require("../src/systems/tts");
const vozCmd = require("../src/commands/voz/voz");
const acciones = require("../src/paneles/voz/acciones");
const frases = require("../src/paneles/voz/frases");
const { IDS } = require("../src/paneles/voz/constantes");
const { FLAG_V2, SIN_MENCIONES } = require("../src/panelSonidos/v2");

const G = "g-voz-frases";
const EFIMERO = MessageFlags.Ephemeral;
const PRIVADO = FLAG_V2 | EFIMERO;
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const hijos = (payload) => json(payload).components[0].components;
const textos = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 10)
        .map((c) => c.content);
const botones = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 1)
        .flatMap((f) => f.components.filter((c) => c.type === 2));
const menus = (payload) =>
    hijos(payload)
        .filter((c) => c.type === 1)
        .flatMap((f) => f.components.filter((c) => c.type === 3));
const canalVoz = (id = "v1") => ({
    id,
    name: `Sala ${id}`,
    guild: { id: G, members: { me: { id: "bot" } } },
    permissionsFor: () => ({ has: (p) => p === "Connect" || p === "Speak" }),
});

function interaccion({ customId = "", userId = "u1", nombre = "Ana", campos = {}, values = [], canal = null, admin = false } = {}) {
    const permisos = { has: (p) => Boolean(admin && p === "Administrator") };
    return {
        guildId: G,
        channelId: "c1",
        customId,
        values,
        user: { id: userId, username: nombre, globalName: nombre },
        member: { displayName: nombre, permissions: permisos, voice: { channel: canal } },
        memberPermissions: permisos,
        fields: {
            getTextInputValue: jest.fn((id) => campos[id] ?? ""),
            getStringSelectValues: jest.fn(() => []),
        },
        reply: jest.fn(async () => ({})),
        deferReply: jest.fn(async () => {}),
        editReply: jest.fn(async () => ({})),
        followUp: jest.fn(async () => ({})),
        update: jest.fn(async () => ({})),
        showModal: jest.fn(async () => {}),
    };
}

const fakeTts = (resultado = { ok: true, id: 7, posicion: 1, arranca: true }) => ({
    MAX_TEXTO: 500,
    encolar: jest.fn(() => resultado),
});

const usosVoz = () =>
    db
        .prepare(
            "SELECT COALESCE(SUM(veces), 0) AS veces, COALESCE(SUM(fallos), 0) AS fallos FROM comandos_uso WHERE guildId = ? AND comando = 'voz'",
        )
        .get(G);

beforeEach(() => {
    db.prepare("DELETE FROM voz_frases WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM voz_favorita WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM comandos_uso WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM command_acl WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    guildSettings.invalidarAjustes(G);
    tts._reiniciar();
    vozSonido._reiniciar();
});

afterEach(() => {
    tts._reiniciar();
    vozSonido._reiniciar();
    jest.restoreAllMocks();
});

describe("⭐ Frases guardadas en la base de datos (#705)", () => {
    test("guarda, lista y borra tus frases; otra persona y otro servidor no las ven", () => {
        const r = vozFrases.guardar(G, "u1", { nombre: "Saludo", texto: "Hola a todos" });
        expect(r.ok).toBe(true);
        expect(vozFrases.listar(G, "u1")).toEqual([expect.objectContaining({ nombre: "Saludo", texto: "Hola a todos" })]);
        expect(vozFrases.listar(G, "u2")).toEqual([]);
        expect(vozFrases.listar("g-otro", "u1")).toEqual([]);
        expect(vozFrases.obtener(G, "u2", r.frase.id)).toBeNull();
        expect(vozFrases.borrar(G, "u2", r.frase.id)).toBe(false);
        expect(vozFrases.borrar(G, "u1", r.frase.id)).toBe(true);
        expect(vozFrases.listar(G, "u1")).toEqual([]);
    });

    test("no admite dos con el mismo nombre sin distinguir mayúsculas ni pasar de 10", () => {
        expect(vozFrases.guardar(G, "u1", { nombre: "Hola", texto: "Uno" }).ok).toBe(true);
        const repetida = vozFrases.guardar(G, "u1", { nombre: "  hola  ", texto: "Dos" });
        expect(repetida.ok).toBe(false);
        expect(repetida.motivo).toMatch(/Ya tienes una frase/);
        for (let i = 2; i <= 10; i++) expect(vozFrases.guardar(G, "u1", { nombre: `F${i}`, texto: `Texto ${i}` }).ok).toBe(true);
        const once = vozFrases.guardar(G, "u1", { nombre: "F11", texto: "No cabe" });
        expect(once.ok).toBe(false);
        expect(once.motivo).toMatch(/10 frases guardadas/);
        expect(vozFrases.listar(G, "u1")).toHaveLength(10);
    });

    test("valida nombre y texto, también si llegan manipulados", () => {
        expect(vozFrases.guardar(G, "u1", { nombre: "   ", texto: "Hola" }).ok).toBe(false);
        expect(vozFrases.guardar(G, "u1", { nombre: "x".repeat(33), texto: "Hola" }).ok).toBe(false);
        expect(vozFrases.guardar(G, "u1", { nombre: "Vacía", texto: "   " }).ok).toBe(false);
        expect(vozFrases.guardar(G, "u1", { nombre: "Larga", texto: "x".repeat(501) }).ok).toBe(false);
        expect(vozFrases.listar(G, "u1")).toEqual([]);
    });
});

describe("⭐ Frases en el panel privado de /voz (#705)", () => {
    test("el botón ⭐ Frases abre una pantalla privada V2 solo con lo tuyo y el formulario guarda", async () => {
        vozFrases.guardar(G, "u1", { nombre: "Mía", texto: "Texto mío" });
        vozFrases.guardar(G, "u2", { nombre: "Ajena", texto: "Texto ajeno" });
        const i = interaccion({ customId: IDS.frases });
        await vozCmd.handleButton({}, i);
        const payload = i.reply.mock.calls[0][0];
        expect(payload.flags).toBe(PRIVADO);
        expect(payload.allowedMentions).toEqual(SIN_MENCIONES);
        expect(textos(payload).join("\n")).toContain("Mía");
        expect(textos(payload).join("\n")).not.toContain("Ajena");
        expect(menus(payload)[0].options.map((o) => o.label)).toEqual(["Mía"]);
        expect(botones(payload).map((b) => b.custom_id)).toEqual([IDS.frasesGuardar]);

        const abrir = interaccion({ customId: IDS.frasesGuardar });
        await vozCmd.handleButton({}, abrir);
        expect(abrir.showModal).toHaveBeenCalledTimes(1);
        const modal = abrir.showModal.mock.calls[0][0].toJSON();
        expect(modal.custom_id).toBe(IDS.modalFrases);
        const campos = modal.components.map((c) => c.component);
        expect(campos.find((c) => c.custom_id === "nombre")).toMatchObject({ max_length: 32, required: true });
        expect(campos.find((c) => c.custom_id === "texto")).toMatchObject({ max_length: 500, required: true });

        const envio = interaccion({
            customId: IDS.modalFrases,
            campos: { nombre: "Buenos días", texto: "Buenos días a todos" },
        });
        await vozCmd.handleModal({}, envio);
        expect(vozFrases.listar(G, "u1").map((f) => f.nombre)).toEqual(["Mía", "Buenos días"]);
        const actualizada = envio.reply.mock.calls[0][0];
        expect(actualizada.flags).toBe(PRIVADO);
        expect(textos(actualizada).join("\n")).toContain("Buenos días");
        expect(usosVoz()).toMatchObject({ veces: 3, fallos: 0 });
    });

    test("guardar dos veces seguidas el mismo nombre rechaza la segunda sin duplicar", () => {
        const primero = interaccion({ customId: IDS.modalFrases, campos: { nombre: "Risa", texto: "Jajaja" } });
        const segundo = interaccion({ customId: IDS.modalFrases, campos: { nombre: "Risa", texto: "Otra vez" } });
        frases.enviarModal(primero, {});
        frases.enviarModal(segundo, {});
        expect(vozFrases.listar(G, "u1")).toHaveLength(1);
        expect(segundo.reply).toHaveBeenCalledWith({ content: expect.stringMatching(/Ya tienes una frase/), flags: EFIMERO });
    });

    test("elegir en el menú muestra lanzar y borrar, y un valor manipulado no enseña frases ajenas", () => {
        const mia = vozFrases.guardar(G, "u1", { nombre: "Mía", texto: "Hola" }).frase;
        const ajena = vozFrases.guardar(G, "u2", { nombre: "Ajena", texto: "Secreta" }).frase;
        const select = interaccion({ customId: IDS.frasesMenu, values: [String(mia.id)] });
        frases.elegir(select, {});
        const payload = select.update.mock.calls[0][0];
        expect(botones(payload).map((b) => b.custom_id)).toEqual(
            expect.arrayContaining([`${IDS.frasesLanzar}${mia.id}`, `${IDS.frasesBorrar}${mia.id}`]),
        );
        expect(textos(payload).join("\n")).toContain("Hola");

        const manipulado = interaccion({ customId: IDS.frasesMenu, values: [String(ajena.id)] });
        frases.elegir(manipulado, {});
        const aviso = manipulado.update.mock.calls[0][0];
        expect(textos(aviso).join("\n")).not.toContain("Secreta");
        expect(textos(aviso).join("\n")).toContain("ya no existe");
    });

    test("borrar solo quita la tuya; con el id de otra persona no borra nada", () => {
        const mia = vozFrases.guardar(G, "u1", { nombre: "Mía", texto: "Hola" }).frase;
        const ajena = vozFrases.guardar(G, "u2", { nombre: "Ajena", texto: "Secreta" }).frase;
        const otra = interaccion({ customId: `${IDS.frasesBorrar}${ajena.id}` });
        frases.borrar(otra, String(ajena.id));
        expect(vozFrases.obtener(G, "u2", ajena.id)).not.toBeNull();
        expect(textos(otra.update.mock.calls[0][0]).join("\n")).toContain("ya no existe");

        const propia = interaccion({ customId: `${IDS.frasesBorrar}${mia.id}` });
        frases.borrar(propia, String(mia.id));
        expect(vozFrases.obtener(G, "u1", mia.id)).toBeNull();
        expect(textos(propia.update.mock.calls[0][0]).join("\n")).toContain("Frase borrada");
    });

    test("lanzar encola con la voz guardada o la del servidor, como ✍️ Decir, y añade 💾 Guardar como sonido", async () => {
        const frase = vozFrases.guardar(G, "u1", { nombre: "Saludo", texto: "Hola a todos" }).frase;
        guildSettings.setSetting(G, "duende.voz", "es-MX-DaliaNeural");
        guildSettings.invalidarAjustes(G);
        vozFavorita.guardar(G, "u1", "es-ES-ElviraNeural");
        const sistema = fakeTts();
        const canal = canalVoz("v1");
        const i = interaccion({ customId: `${IDS.frasesLanzar}${frase.id}`, canal });
        await frases.lanzar(i, String(frase.id), { tts: sistema });
        expect(sistema.encolar).toHaveBeenCalledWith(
            G,
            {
                texto: "Hola a todos",
                voz: { voz: "es-ES-ElviraNeural", velocidad: 0, tono: 0, volumen: 0 },
                usuarioId: "u1",
                autor: "Ana",
                canal,
                origen: "tts",
                avisar: expect.any(Function),
            },
            {},
        );
        const respuesta = i.reply.mock.calls[0][0];
        expect(respuesta.content).toMatch(/Reproduciendo con voz \*\*Elvira\*\*/);
        expect(respuesta.components[0].components[0].toJSON()).toMatchObject({
            custom_id: expect.stringMatching(/^voz_guardar_sonido_/),
            label: "💾 Guardar como sonido",
        });

        vozFavorita.quitar(G, "u1");
        const sinGuardada = interaccion({ userId: "u2", nombre: "Luis", canal: canalVoz("v1") });
        const propiaU2 = vozFrases.guardar(G, "u2", { nombre: "Otra", texto: "Qué tal" }).frase;
        const sistema2 = fakeTts({ ok: true, id: 9, posicion: 2, arranca: false });
        await frases.lanzar(sinGuardada, String(propiaU2.id), { tts: sistema2 });
        expect(sistema2.encolar.mock.calls[0][1].voz).toEqual({ voz: "es-MX-DaliaNeural", velocidad: 0, tono: 0, volumen: 0 });
        expect(sinGuardada.reply.mock.calls[0][0].content).toMatch(/Añadido a la cola \(posición 2\).*Dalia/);
    });

    test("otra persona o un id manipulado no lanza la frase ajena", async () => {
        const ajena = vozFrases.guardar(G, "u2", { nombre: "Ajena", texto: "Secreta" }).frase;
        const sistema = fakeTts();
        const i = interaccion({ userId: "u1", canal: canalVoz("v1") });
        await frases.lanzar(i, String(ajena.id), { tts: sistema });
        expect(sistema.encolar).not.toHaveBeenCalled();
        expect(i.reply).toHaveBeenCalledWith({ content: expect.stringMatching(/ya no existe/), flags: EFIMERO });
        const manip = interaccion({ userId: "u1", canal: canalVoz("v1") });
        await frases.lanzar(manip, "no-es-un-id", { tts: sistema });
        expect(sistema.encolar).not.toHaveBeenCalled();
    });

    test("lanzar aplica las reglas de Decir: en silencio avisa en privado sin encolar", async () => {
        const frase = vozFrases.guardar(G, "u1", { nombre: "Saludo", texto: "Hola" }).frase;
        guildSettings.setSetting(G, "sonidos.apagado", true);
        guildSettings.invalidarAjustes(G);
        const i = interaccion({ canal: canalVoz("v1") });
        await frases.lanzar(i, String(frase.id), { ttsDeps: { presencia: null, getConnection: () => null } });
        expect(i.reply).toHaveBeenCalledWith({ content: "🌙 Los sonidos están apagados.", flags: EFIMERO });
        expect(tts.listar(G)).toEqual([]);
    });

    test("los ids nuevos usan el permiso voz y suman en el uso del comando", async () => {
        const router = createComponentRouter();
        router.register(vozCmd, "voz.js");
        const select = {
            customId: IDS.frasesMenu,
            isButton: () => false,
            isStringSelectMenu: () => true,
            isUserSelectMenu: () => false,
            isRoleSelectMenu: () => false,
            isChannelSelectMenu: () => false,
            isModalSubmit: () => false,
        };
        expect(router.match(select)).toMatchObject({ acl: "voz", method: "handleButton" });
        const modal = {
            customId: IDS.modalFrases,
            isButton: () => false,
            isStringSelectMenu: () => false,
            isUserSelectMenu: () => false,
            isRoleSelectMenu: () => false,
            isChannelSelectMenu: () => false,
            isModalSubmit: () => true,
        };
        expect(router.match(modal)).toMatchObject({ acl: "voz", method: "handleModal" });

        const lista = interaccion({ customId: IDS.frases });
        await vozCmd.handleButton({}, lista);
        expect(lista.reply.mock.calls[0][0].flags).toBe(PRIVADO);
        const guardar = interaccion({ customId: IDS.frasesGuardar });
        await vozCmd.handleButton({}, guardar);
        expect(guardar.showModal).toHaveBeenCalledTimes(1);
        expect(usosVoz()).toMatchObject({ veces: 2, fallos: 0 });
        expect(jest.isMockFunction(acciones.abrirFrases)).toBe(false);
    });
});
