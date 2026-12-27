// 🔊 Un sonido del panel justo antes de la frase en /voz (#711): nombre sin distinguir mayúsculas ni tildes, roles al
// pedirlo y al sonar, no cuenta como uso ni XP, no lleva el efecto de la lectura, suena seguido dentro de la mezcla,
// ⏭️ Saltar corta los dos, ⏹️ Parar de /sonidos no lo corta y si falla o se borra la frase se lee sola.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { EventEmitter } = require("events");
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const sonidos = require("../src/systems/sonidos");
const ajustes = require("../src/systems/sonidos/ajustes");
const usos = require("../src/systems/sonidos/usos");
const reproduccion = require("../src/systems/sonidos/reproduccion");
const tts = require("../src/systems/tts");
const vozUltima = require("../src/systems/vozUltima");
const vozPrueba = require("../src/systems/vozPrueba");
const vozSonido = require("../src/systems/vozSonido");
const formularios = require("../src/paneles/voz/formularios");
const probar = require("../src/paneles/voz/probar");
const { repetir } = require("../src/paneles/voz/repetir");
const { IDS } = require("../src/paneles/voz/constantes");
const { BYTES_TRAMA, TRAMAS_DE_CORTESIA } = require("../src/systems/sonidos/mezcla");

const G = "g-voz-sonido-delante";
const EFIMERO = MessageFlags.Ephemeral;
const VOZ = { voz: "es-ES-ElviraNeural", velocidad: 0, tono: 0, volumen: 0 };
const AHORA = Date.UTC(2026, 0, 15, 12, 0);

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "voz-sonido-delante-"));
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

async function hasta(condicion, vueltas = 100) {
    for (let i = 0; i < vueltas; i++) {
        if (condicion()) return;
        await new Promise((r) => setImmediate(r));
    }
    throw new Error("La condición no se cumplió a tiempo");
}

const miembro = (roles = []) => ({ roles: { cache: new Set(roles) } });

function fuente(tramas = 1, error = null) {
    let quedan = tramas;
    const trama = Buffer.alloc(BYTES_TRAMA);
    if (error) quedan = 0;
    return {
        iniciar: jest.fn(),
        leer: jest.fn(() => (quedan-- > 0 ? trama : null)),
        agotada: () => quedan <= 0,
        error: () => error,
        destruir: jest.fn(),
    };
}

const canalVoz = () => ({
    id: "v1",
    name: "Sala 1",
    guild: { id: G, voiceAdapterCreator: () => ({}), members: { me: { id: "bot" } } },
    permissionsFor: () => ({ has: () => true }),
});

function crearEntorno(opciones = {}) {
    const conexiones = [];
    const reproductores = [];
    const mezclas = [];
    const fuentes = [];
    const deps = {
        presencia: opciones.presencia !== undefined ? opciones.presencia : null,
        sintetizar: opciones.sintetizar || jest.fn(async () => Buffer.from("wav")),
        crearFuente: jest.fn((ruta, extra) => {
            const f = opciones.fuente ? opciones.fuente(fuentes.length, ruta, extra) : fuente(1);
            fuentes.push({ ruta, extra, f });
            return f;
        }),
        crearRecurso: jest.fn((mezcla) => {
            mezclas.push(mezcla);
            return { mezcla };
        }),
        crearReproductor: jest.fn(() => {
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
        ahora: AHORA,
        silencio: { apagado: false, desde: "", hasta: "" },
    };
    return { deps, conexiones, reproductores, mezclas, fuentes };
}

const datos = (canal, extra = {}) => ({
    texto: "Hola a todos",
    voz: VOZ,
    usuarioId: "u1",
    autor: "Ana",
    canal,
    origen: "tts",
    avisar: jest.fn(),
    ...extra,
});

const avanzar = (mezcla, veces = 1) => {
    for (let i = 0; i < veces; i++) mezcla.siguienteTrama();
};

function interaccion({ userId = "u1", texto = "Hola", efectos = [], campos = {}, member = miembro(), canal = null } = {}) {
    return {
        guildId: G,
        channelId: "c1",
        user: { id: userId, username: "ana", globalName: "Ana" },
        member: { ...member, displayName: "Ana", voice: { channel: canal } },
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

const fakeTts = (resultado = { ok: true, id: 7, posicion: 1, arranca: true }, lecturas = []) => ({
    MAX_TEXTO: 500,
    listar: jest.fn(() => lecturas),
    encolar: jest.fn(() => resultado),
});

const crearSonido = (nombre, extra = {}) => {
    const r = sonidos.insertar(G, { nombre, ext: ".mp3", datos: Buffer.from("mp3"), userId: "u1" });
    if (!r.ok) throw new Error(r.motivo);
    if (extra.roles) ajustes.fijarRoles(r.sonido.id, extra.roles);
    if (extra.volumen) ajustes.fijarVolumen(G, r.sonido.id, extra.volumen);
    return sonidos.obtener(G, r.sonido.id);
};

beforeEach(() => {
    db.prepare("DELETE FROM sonido_roles WHERE sonidoId IN (SELECT id FROM sonidos WHERE guildId = ?)").run(G);
    db.prepare("DELETE FROM sonido_usos WHERE sonidoId IN (SELECT id FROM sonidos WHERE guildId = ?)").run(G);
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM guild_settings WHERE guildId = ?").run(G);
    for (const nombre of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
        fs.rmSync(path.join(dir, nombre), { recursive: true, force: true });
    }
    tts._reiniciar();
    reproduccion._reiniciar();
    vozUltima._reiniciar();
    vozPrueba._reiniciar();
    vozSonido._reiniciar();
    probar._reiniciar();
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

describe("elegir el sonido en el formulario (#711)", () => {
    test("el formulario de Decir y Probar trae un quinto campo de sonido opcional", () => {
        const modal = formularios.modalDecir(G, "u1").toJSON();
        expect(modal.components).toHaveLength(5);
        const campo = modal.components.flatMap((c) => (c.component?.custom_id === "sonido" ? [c.component] : []))[0];
        expect(campo).toMatchObject({ custom_id: "sonido", required: false, max_length: sonidos.NOMBRE_MAX });
        const deProbar = formularios.modalProbar(G, "u1").toJSON();
        expect(deProbar.components.flatMap((c) => (c.component?.custom_id === "sonido" ? [c.component] : []))).toHaveLength(1);
    });

    test("el nombre se busca sin distinguir mayúsculas ni tildes y viaja en la lectura; vacío no añade sonido", async () => {
        const golpe = crearSonido("Canción Épica");
        const sistema = fakeTts();
        const i = interaccion({ campos: { sonido: "  cancion epica " } });
        await formularios.decir(i, { tts: sistema, ahora: AHORA });
        expect(sistema.encolar.mock.calls[0][1]).toMatchObject({
            sonido: { id: golpe.id, nombre: "Canción Épica" },
            miembro: i.member,
        });
        expect(i.reply.mock.calls[0][0].content).toContain("sonido **Canción Épica** delante");
        const token = botonesDe(i.reply.mock.calls[0][0]).find((b) => b.custom_id.startsWith(IDS.sonidoGuardar));
        const guardada = vozSonido.obtener(token.custom_id.slice(IDS.sonidoGuardar.length), {
            guildId: G,
            userId: "u1",
            ahora: AHORA,
        });
        expect(guardada).toMatchObject({ texto: "Hola" });
        expect(guardada).not.toHaveProperty("sonido");

        const sinSonido = interaccion({});
        await formularios.decir(sinSonido, { tts: sistema, ahora: AHORA });
        expect(sistema.encolar.mock.calls[1][1]).not.toHaveProperty("sonido");
        expect(sinSonido.reply.mock.calls[0][0].content).not.toContain("sonido **");
    });

    test("un nombre inexistente, ambiguo o sin rol avisa en privado y no lee nada", async () => {
        crearSonido("Cafe");
        crearSonido("Café");
        crearSonido("Privado", { roles: ["rol-1"] });
        const sistema = fakeTts();
        const casos = [
            { campos: { sonido: "No Existe" }, texto: /No hay ningún sonido que se llame «No Existe»/ },
            { campos: { sonido: "café" }, texto: /varios sonidos que se llaman «café»/ },
            { campos: { sonido: "PRIVADO" }, texto: /solo para <@&rol-1>/ },
        ];
        for (const { campos, texto } of casos) {
            const i = interaccion({ campos });
            await formularios.decir(i, { tts: sistema, ahora: AHORA });
            expect(i.reply).toHaveBeenCalledWith({ content: expect.stringMatching(texto), flags: EFIMERO });
        }
        expect(sistema.encolar).not.toHaveBeenCalled();

        const conRol = interaccion({ campos: { sonido: "privado" }, member: miembro(["rol-1"]) });
        await formularios.decir(conRol, { tts: sistema, ahora: AHORA });
        expect(sistema.encolar.mock.calls[0][1].sonido.nombre).toBe("Privado");
    });

    test("en 🎧 Probar el mismo error avisa sin generar audio ni gastar el enfriamiento", async () => {
        const sistema = fakeTts();
        const sintetizar = jest.fn(async () => Buffer.from("wav"));
        const malo = interaccion({ campos: { sonido: "Fantasma" } });
        await probar.enviarModal(malo, { tts: sistema, sintetizar, ahora: AHORA });
        expect(malo.editReply).toHaveBeenCalledWith(expect.stringMatching(/No hay ningún sonido/));
        expect(sintetizar).not.toHaveBeenCalled();
        expect(vozPrueba.obtener("cualquiera", { guildId: G, userId: "u1", ahora: AHORA })).toBeNull();

        const bueno = interaccion({});
        await probar.enviarModal(bueno, { tts: sistema, sintetizar, ahora: AHORA });
        expect(bueno.editReply.mock.calls[0][0].flags & EFIMERO).toBe(0);
    });
});

describe("sonido y frase seguidos en la mezcla (#711)", () => {
    test("suena el sonido antes que la frase, sin contar uso ni XP y con el efecto solo en la voz", async () => {
        const golpe = crearSonido("Golpe");
        const cv = canalVoz();
        const ent = crearEntorno();
        const contar = jest.spyOn(ajustes, "contar");
        const apuntar = jest.spyOn(usos, "apuntar");
        const r = tts.encolar(
            G,
            datos(cv, { texto: "Hola", sonido: { id: golpe.id, nombre: golpe.nombre }, miembro: miembro(), efecto: "robot" }),
            ent.deps,
        );
        expect(r).toMatchObject({ ok: true, arranca: true });
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        expect(ent.fuentes[0].ruta).toBe(sonidos.rutaDe(golpe));
        expect(ent.fuentes[0].extra.efecto).toBeNull();
        expect(ent.deps.sintetizar).toHaveBeenCalledTimes(1);
        expect(sonidos.parar(G)).toBe(false);
        expect(tts.listar(G)).toEqual([expect.objectContaining({ id: r.id, texto: "Hola", sonido: { id: golpe.id, nombre: "Golpe" } })]);
        expect(vozUltima.obtener(G)).toMatchObject({ texto: "Hola", sonido: { id: golpe.id, nombre: "Golpe" } });

        avanzar(ent.mezclas[0], 1);
        await hasta(() => ent.fuentes.length === 2);
        expect(ent.fuentes[1].ruta).not.toBe(sonidos.rutaDe(golpe));
        expect(ent.fuentes[1].extra.efecto).toBe("robot");
        expect(ent.mezclas[0].voces.size).toBe(1);
        expect(ent.conexiones).toHaveLength(1);
        expect(ent.reproductores).toHaveLength(1);

        avanzar(ent.mezclas[0], 1);
        await esperar();
        avanzar(ent.mezclas[0], TRAMAS_DE_CORTESIA + 1);
        await esperar();
        expect(tts.estaHablando(G)).toBe(false);
        expect(contar).not.toHaveBeenCalled();
        expect(apuntar).not.toHaveBeenCalled();
        expect(sonidos.obtener(G, golpe.id).reproducciones).toBe(0);
        expect(r.ok).toBe(true);
        expect(ent.conexiones[0].destroy).toHaveBeenCalledTimes(1);
    });

    test("⏭️ Saltar durante el sonido corta el sonido y no lee la frase", async () => {
        const golpe = crearSonido("Largo");
        const ent = crearEntorno({ fuente: (i) => fuente(i === 0 ? 50 : 1) });
        const alTerminar = jest.fn();
        const r = tts.encolar(
            G,
            datos(canalVoz(), { texto: "No se oye", sonido: { id: golpe.id, nombre: golpe.nombre }, miembro: miembro(), alTerminar }),
            ent.deps,
        );
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        expect(tts.pararLectura(G, r.id)).toBe(true);
        await esperar();
        expect(alTerminar).toHaveBeenCalledWith({ ok: true, parado: true });
        expect(ent.fuentes).toHaveLength(1);
        expect(ent.fuentes[0].f.destruir).toHaveBeenCalled();
        expect(tts.estaHablando(G)).toBe(false);
        expect(vozPrueba.obtener("x", { guildId: G, userId: "u1", ahora: AHORA })).toBeNull();
    });

    test("un fichero que falla al reproducir no impide que la frase suene", async () => {
        const roto = crearSonido("Roto");
        const ent = crearEntorno({ fuente: (i) => (i === 0 ? fuente(0, new Error("ffmpeg caído")) : fuente(1)) });
        const avisar = jest.fn();
        tts.encolar(
            G,
            datos(canalVoz(), { texto: "La frase sí", sonido: { id: roto.id, nombre: roto.nombre }, miembro: miembro(), avisar }),
            ent.deps,
        );
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        expect(ent.fuentes[0].ruta).toBe(sonidos.rutaDe(roto));
        avanzar(ent.mezclas[0], 1);
        await hasta(() => ent.fuentes.length === 2);
        expect(ent.fuentes[1].ruta).not.toBe(sonidos.rutaDe(roto));
        expect(ent.mezclas).toHaveLength(1);
        avanzar(ent.mezclas[0], 1);
        await esperar();
        avanzar(ent.mezclas[0], TRAMAS_DE_CORTESIA + 1);
        await esperar();
        expect(tts.estaHablando(G)).toBe(false);
        expect(avisar).not.toHaveBeenCalled();
    });

    test("si el sonido se borra o se quita el rol antes de sonar, la frase se lee sola", async () => {
        const borrado = crearSonido("Borrado");
        const conRol = crearSonido("Con rol", { roles: ["rol-1"] });
        const ent = crearEntorno({ fuente: () => fuente(1) });
        const cv = canalVoz();
        const suyo = miembro(["rol-1"]);
        tts.encolar(G, datos(cv, { texto: "uno" }), ent.deps);
        await hasta(() => ent.fuentes.length === 1 && ent.mezclas.length === 1);
        tts.encolar(
            G,
            datos(cv, { texto: "sin sonido", sonido: { id: borrado.id, nombre: borrado.nombre }, miembro: miembro() }),
            ent.deps,
        );
        tts.encolar(G, datos(cv, { texto: "sin rol", sonido: { id: conRol.id, nombre: conRol.nombre }, miembro: suyo }), ent.deps);
        sonidos.borrar(G, borrado.id);
        suyo.roles.cache.delete("rol-1");
        avanzar(ent.mezclas[0], 1);
        await hasta(() => ent.fuentes.length === 2 && tts.listar(G)[0]?.texto === "sin sonido");
        expect(ent.fuentes[1].ruta).not.toBe(sonidos.rutaDe(borrado));
        avanzar(ent.mezclas[0], 1);
        await hasta(() => ent.fuentes.length === 3 && tts.listar(G)[0]?.texto === "sin rol");
        expect(ent.fuentes.map((f) => f.ruta)).toEqual(expect.arrayContaining([expect.stringMatching(/duende-tts-.*\.wav$/)]));
        expect(ent.fuentes.some((f) => f.ruta === sonidos.rutaDe(borrado))).toBe(false);
        expect(ent.fuentes.some((f) => f.ruta === sonidos.rutaDe(conRol))).toBe(false);
        avanzar(ent.mezclas[0], 1);
        await esperar();
        avanzar(ent.mezclas[0], TRAMAS_DE_CORTESIA + 1);
        await esperar();
        expect(tts.estaHablando(G)).toBe(false);
    });

    test("dos lecturas seguidas con sonido suenan cada una con el suyo y sin pisarse", async () => {
        const uno = crearSonido("Uno");
        const dos = crearSonido("Dos");
        const cv = canalVoz();
        const ent = crearEntorno({ fuente: () => fuente(1) });
        const m = miembro();
        tts.encolar(G, datos(cv, { texto: "primera", sonido: { id: uno.id, nombre: uno.nombre }, miembro: m }), ent.deps);
        tts.encolar(G, datos(cv, { texto: "segunda", sonido: { id: dos.id, nombre: dos.nombre }, miembro: m }), ent.deps);
        await hasta(() => ent.fuentes.length === 1);
        expect(ent.fuentes[0].ruta).toBe(sonidos.rutaDe(uno));
        avanzar(ent.mezclas[0], 1);
        await hasta(() => ent.fuentes.length === 2);
        expect(ent.fuentes[1].ruta).toMatch(/duende-tts-.*\.wav$/);
        avanzar(ent.mezclas[0], 1);
        await hasta(() => ent.fuentes.length === 3 && tts.listar(G)[0]?.texto === "segunda");
        expect(ent.fuentes[2].ruta).toBe(sonidos.rutaDe(dos));
        expect(ent.conexiones).toHaveLength(1);
        expect(ent.mezclas).toHaveLength(1);
        avanzar(ent.mezclas[0], 1);
        await hasta(() => ent.fuentes.length === 4);
        expect(ent.fuentes[3].ruta).toMatch(/duende-tts-.*\.wav$/);
        avanzar(ent.mezclas[0], 1);
        await esperar();
        avanzar(ent.mezclas[0], TRAMAS_DE_CORTESIA + 1);
        await esperar();
        expect(tts.estaHablando(G)).toBe(false);
    });
});

describe("el sonido viaja con 🎧 Probar y 🔁 Repetir (#711)", () => {
    test("Probar anuncia el sonido, lo guarda en la prueba y lo suelta; 💾 Guardar guarda solo la voz", async () => {
        const golpe = crearSonido("Golpe");
        const sistema = fakeTts();
        const i = interaccion({ campos: { sonido: " golpe " } });
        await probar.enviarModal(i, { tts: sistema, sintetizar: async () => Buffer.from("wav"), ahora: AHORA });
        const payload = i.editReply.mock.calls[0][0];
        expect(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v))).toContain(
            "sonido **Golpe** delante",
        );
        const token = botonesDe(payload)
            .find((b) => b.custom_id.startsWith(IDS.probarSoltar))
            .custom_id.slice(IDS.probarSoltar.length);
        expect(vozPrueba.obtener(token, { guildId: G, userId: "u1", ahora: AHORA }).sonido).toEqual({
            id: golpe.id,
            nombre: "Golpe",
        });

        const conf = interaccion({ canal: canalVoz(), member: miembro() });
        await probar.confirmar(conf, token, { tts: sistema, ahora: AHORA });
        expect(sistema.encolar.mock.calls[0][1]).toMatchObject({
            texto: "Hola",
            sonido: { id: golpe.id, nombre: "Golpe" },
            miembro: conf.member,
        });
        const aviso = conf.update.mock.calls[0][0];
        expect(JSON.stringify(aviso, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v))).toContain(
            "sonido **Golpe** delante",
        );
        const tokenGuardar = botonesDe(aviso).find((b) => b.custom_id.startsWith(IDS.sonidoGuardar));
        const guardada = vozSonido.obtener(tokenGuardar.custom_id.slice(IDS.sonidoGuardar.length), {
            guildId: G,
            userId: "u1",
            ahora: AHORA,
        });
        expect(guardada).toMatchObject({ texto: "Hola" });
        expect(guardada).not.toHaveProperty("sonido");
    });

    test("🔁 Repetir vuelve a encolar con el sonido de la última lectura y no duplica si ya está en cola", async () => {
        const golpe = crearSonido("Golpe");
        vozUltima.guardar(G, { texto: "Hola", voz: VOZ, sonido: { id: golpe.id, nombre: golpe.nombre } });
        expect(vozUltima.obtener(G).sonido).toEqual({ id: golpe.id, nombre: "Golpe" });
        const sistema = fakeTts();
        const i = interaccion({ canal: canalVoz(), member: miembro() });
        await repetir(i, { tts: sistema, ahora: AHORA });
        expect(sistema.encolar.mock.calls[0][1]).toMatchObject({
            texto: "Hola",
            sonido: { id: golpe.id, nombre: "Golpe" },
            miembro: i.member,
        });

        const lecturas = [{ id: 3, texto: "Hola", voz: VOZ, efecto: null, sonido: { id: golpe.id, nombre: "Golpe" } }];
        const mismo = fakeTts({ ok: true, id: 8, posicion: 1, arranca: true }, lecturas);
        const otra = interaccion({ canal: canalVoz(), member: miembro() });
        await repetir(otra, { tts: mismo, ahora: AHORA });
        expect(mismo.encolar).not.toHaveBeenCalled();
        expect(otra.reply).toHaveBeenCalledWith({ content: "🔁 Esa lectura ya está sonando o en la cola.", flags: EFIMERO });
    });
});
