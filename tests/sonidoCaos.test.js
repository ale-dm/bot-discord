// 🎲 Modo caos de /sonidos (#754): temporizador por servidor, presencia y gente, solo sonidos libres, silencio, ajuste
// del panel, reinicio y que no duplique ni deje temporizadores huérfanos. Sin Discord ni audio real.
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const sonidos = require("../src/systems/sonidos");
const ajustes = require("../src/systems/sonidos/ajustes");
const efectos = require("../src/systems/sonidos/efectos");
const reproduccion = require("../src/systems/sonidos/reproduccion");
const caos = require("../src/systems/sonidos/caos");
const admin = require("../src/adminPanel/sonidos");

const G = "g-sonido-caos";

function nuevo(nombre) {
    const id = db
        .prepare("INSERT INTO sonidos (guildId, nombre, archivo, creado_por, creado_en) VALUES (?, ?, ?, 'a', 0)")
        .run(G, nombre, `${nombre}.mp3`).lastInsertRowid;
    return sonidos.obtener(G, id);
}

function relojFalso(inicio = Date.UTC(2026, 0, 15, 12, 0)) {
    let ahora = inicio; // por defecto, mediodía de Madrid
    let seq = 0;
    const pendientes = new Map();
    const setTimeoutFalso = (fn, ms) => {
        const t = { id: ++seq, cuando: ahora + ms, fn };
        pendientes.set(t.id, t);
        return t;
    };
    const clearTimeoutFalso = (t) => {
        if (t) pendientes.delete(t.id);
    };
    async function avanzar(ms) {
        const objetivo = ahora + ms;
        for (;;) {
            const siguiente = [...pendientes.values()].filter((t) => t.cuando <= objetivo).sort((a, b) => a.cuando - b.cuando)[0];
            if (!siguiente) break;
            pendientes.delete(siguiente.id);
            ahora = siguiente.cuando;
            siguiente.fn();
            await new Promise((r) => setImmediate(r));
        }
        ahora = objetivo;
    }
    return {
        ahora: () => ahora,
        setTimeout: setTimeoutFalso,
        clearTimeout: clearTimeoutFalso,
        pendientes: () => pendientes.size,
        avanzar,
    };
}

function presenciaFalsa() {
    const actuales = new Map();
    const oyentes = new Set();
    const avisar = (id, cambio) => {
        for (const oyente of [...oyentes]) oyente(String(id), cambio);
    };
    return {
        actual: (id) => actuales.get(String(id)) || null,
        alCambiar(fn) {
            oyentes.add(fn);
            return () => oyentes.delete(fn);
        },
        conectar(id, p) {
            const habia = actuales.has(String(id));
            actuales.set(String(id), p);
            if (habia) avisar(id, "desconectado");
            avisar(id, "conectado");
        },
        renovar(id) {
            avisar(id, "renovado");
        },
        desconectar(id) {
            actuales.delete(String(id));
            avisar(id, "desconectado");
        },
    };
}

function canal(conGente = true, extra = {}) {
    const members = new Map();
    if (conGente) members.set("u1", { id: "u1", user: { id: "u1", bot: false } });
    members.set("bot", { id: "bot", user: { id: "bot", bot: true } });
    return { id: "c1", members, ...extra };
}

const presenciaDe = (canalVoz, extra = {}) => ({ canalId: canalVoz.id, canalVoz, ...extra });

function portSonidos(reproducirImpl) {
    return {
        listar: jest.fn((guildId) => sonidos.listar(guildId)),
        reproducir: jest.fn(reproducirImpl || (async () => ({ ok: true }))),
    };
}

function conectarCaos({ presencia, sonidosPort, azar = () => 0, reloj = relojFalso() } = {}) {
    const p = presencia || presenciaFalsa();
    const s = sonidosPort || portSonidos();
    caos.conectar({ sonidos: s, presencia: p, azar, ahora: reloj.ahora, setTimeout: reloj.setTimeout, clearTimeout: reloj.clearTimeout });
    return { p, s, reloj };
}

const activarCaos = (activado = true) => guildSettings.setSetting(G, "sonidos.caos", activado);

beforeEach(() => {
    caos._reiniciar();
    efectos._reiniciar();
    db.prepare("DELETE FROM sonido_roles WHERE sonidoId IN (SELECT id FROM sonidos WHERE guildId = ?)").run(G);
    db.prepare("DELETE FROM sonido_usos WHERE sonidoId IN (SELECT id FROM sonidos WHERE guildId = ?)").run(G);
    db.prepare("DELETE FROM sonidos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM admin_audit WHERE guildId = ?").run(G);
    guildSettings.invalidarAjustes(G);
    guildSettings.setManySettings(G, {
        "sonidos.caos": false,
        "sonidos.apagado": false,
        "sonidos.silencio_desde": "",
        "sonidos.silencio_hasta": "",
    });
});

afterEach(() => {
    caos._reiniciar();
    jest.restoreAllMocks();
});

test("apagado por defecto: no programa temporizador ni suena", async () => {
    nuevo("Risa");
    const { p, s, reloj } = conectarCaos({ azar: () => 0 });
    p.conectar(G, presenciaDe(canal()));
    expect(reloj.pendientes()).toBe(0);
    await reloj.avanzar(60 * 60 * 1000);
    expect(s.reproducir).not.toHaveBeenCalled();
    expect(reloj.pendientes()).toBe(0);
});

test("encendido, con presencia y gente, suena entre 5 y 15 minutos y respeta el azar", async () => {
    const sonido = nuevo("Risa");
    activarCaos();
    const conMinimo = conectarCaos({ azar: () => 0 });
    conMinimo.p.conectar(G, presenciaDe(canal(), { guardia: { porUserId: "ana" } }));
    expect(conMinimo.reloj.pendientes()).toBe(1);
    await conMinimo.reloj.avanzar(caos.MIN_MS - 1);
    expect(conMinimo.s.reproducir).not.toHaveBeenCalled();
    await conMinimo.reloj.avanzar(1);
    expect(conMinimo.s.reproducir).toHaveBeenCalledTimes(1);
    expect(conMinimo.s.reproducir).toHaveBeenCalledWith(
        G,
        null,
        expect.objectContaining({ id: sonido.id, nombre: "Risa" }),
        expect.objectContaining({ soloSiLibre: true, sinContar: true, sinEfecto: true }),
    );

    caos._reiniciar();
    const conMaximo = conectarCaos({ azar: () => 1 });
    conMaximo.p.conectar(G, presenciaDe(canal()));
    await conMaximo.reloj.avanzar(caos.MAX_MS - 1);
    expect(conMaximo.s.reproducir).not.toHaveBeenCalled();
    await conMaximo.reloj.avanzar(1);
    expect(conMaximo.s.reproducir).toHaveBeenCalledTimes(1);
});

test("solo elige sonidos sin roles restringidos; con todos restringidos no suena y queda uno solo", async () => {
    const restringidoA = nuevo("A restringido");
    const libre = nuevo("B libre");
    const restringidoC = nuevo("C restringido");
    ajustes.fijarRoles(restringidoA.id, ["r1"]);
    ajustes.fijarRoles(restringidoC.id, ["r1"]);
    activarCaos();
    const { p, s, reloj } = conectarCaos({ azar: () => 0 });
    p.conectar(G, presenciaDe(canal()));
    await reloj.avanzar(caos.MIN_MS);
    expect(s.reproducir).toHaveBeenCalledTimes(1);
    expect(s.reproducir.mock.calls[0][2].id).toBe(libre.id);

    caos._reiniciar();
    ajustes.fijarRoles(libre.id, ["r1"]);
    const todos = conectarCaos({ azar: () => 0 });
    todos.p.conectar(G, presenciaDe(canal()));
    await todos.reloj.avanzar(caos.MIN_MS);
    expect(todos.s.reproducir).not.toHaveBeenCalled();
    expect(todos.reloj.pendientes()).toBe(1);
    await todos.reloj.avanzar(caos.MIN_MS);
    expect(todos.s.reproducir).not.toHaveBeenCalled();
    expect(todos.reloj.pendientes()).toBe(1);
});

test("sin gente (o solo bots) no suena ni deja temporizador; al entrar alguien se arma y al salir se para", async () => {
    nuevo("Risa");
    activarCaos();
    const { p, s, reloj } = conectarCaos({ azar: () => 0 });
    const vacio = canal(false);
    p.conectar(G, presenciaDe(vacio));
    expect(reloj.pendientes()).toBe(0);
    await reloj.avanzar(60 * 60 * 1000);
    expect(s.reproducir).not.toHaveBeenCalled();

    vacio.members.set("u1", { id: "u1", user: { id: "u1", bot: false } });
    caos.alCambiarVoz({ guild: { id: G }, channelId: null }, { guild: { id: G }, channelId: "c1" });
    expect(reloj.pendientes()).toBe(1);
    await reloj.avanzar(caos.MIN_MS);
    expect(s.reproducir).toHaveBeenCalledTimes(1);

    vacio.members.delete("u1");
    caos.alCambiarVoz({ guild: { id: G }, channelId: "c1" }, { guild: { id: G }, channelId: null });
    expect(reloj.pendientes()).toBe(0);
    await reloj.avanzar(60 * 60 * 1000);
    expect(s.reproducir).toHaveBeenCalledTimes(1);
});

test("sin presencia no suena y al salir del canal se cancela el temporizador pendiente", async () => {
    nuevo("Risa");
    activarCaos();
    const { p, s, reloj } = conectarCaos({ azar: () => 0 });
    expect(caos.revisar(G)).toBe(false);
    expect(reloj.pendientes()).toBe(0);
    p.conectar(G, presenciaDe(canal()));
    expect(reloj.pendientes()).toBe(1);
    p.desconectar(G);
    expect(reloj.pendientes()).toBe(0);
    await reloj.avanzar(60 * 60 * 1000);
    expect(s.reproducir).not.toHaveBeenCalled();

    // Al volver la presencia con gente, vuelve a sonar sin tocar el ajuste.
    p.conectar(G, presenciaDe(canal()));
    expect(reloj.pendientes()).toBe(1);
    await reloj.avanzar(caos.MIN_MS);
    expect(s.reproducir).toHaveBeenCalledTimes(1);
});

test("apagar el ajuste con un temporizador pendiente lo cancela y volver a encenderlo lo rearma", async () => {
    nuevo("Risa");
    activarCaos();
    const { p, s, reloj } = conectarCaos({ azar: () => 0 });
    p.conectar(G, presenciaDe(canal()));
    expect(reloj.pendientes()).toBe(1);
    guildSettings.setSetting(G, "sonidos.caos", false);
    caos.revisar(G);
    expect(reloj.pendientes()).toBe(0);
    await reloj.avanzar(60 * 60 * 1000);
    expect(s.reproducir).not.toHaveBeenCalled();

    guildSettings.setSetting(G, "sonidos.caos", true);
    caos.revisar(G);
    expect(reloj.pendientes()).toBe(1);
    await reloj.avanzar(caos.MIN_MS);
    expect(s.reproducir).toHaveBeenCalledTimes(1);
});

test("renovar o mover la presencia no duplica temporizadores", async () => {
    nuevo("Risa");
    activarCaos();
    const { p, s, reloj } = conectarCaos({ azar: () => 0 });
    p.conectar(G, presenciaDe(canal()));
    expect(reloj.pendientes()).toBe(1);
    p.renovar(G);
    expect(reloj.pendientes()).toBe(1);
    const otro = canal(true);
    otro.id = "c2";
    p.conectar(G, presenciaDe(otro));
    expect(p.actual(G).canalId).toBe("c2");
    expect(reloj.pendientes()).toBe(1);
    await reloj.avanzar(caos.MIN_MS);
    expect(s.reproducir).toHaveBeenCalledTimes(1);
    expect(reloj.pendientes()).toBe(1);
});

test("tras un reinicio (caos nuevo y presencia de guardia recuperada) vuelve a sonar con el ajuste guardado", async () => {
    nuevo("Risa");
    activarCaos();
    const primero = conectarCaos({ azar: () => 0 });
    primero.p.conectar(G, presenciaDe(canal()));
    expect(primero.reloj.pendientes()).toBe(1);
    caos._reiniciar();
    expect(primero.reloj.pendientes()).toBe(0);

    const segundo = conectarCaos({ azar: () => 0 });
    segundo.p.conectar(G, presenciaDe(canal(), { guardia: { porUserId: "ana" } }));
    expect(segundo.reloj.pendientes()).toBe(1);
    await segundo.reloj.avanzar(caos.MIN_MS);
    expect(segundo.s.reproducir).toHaveBeenCalledTimes(1);
});

test("respeta el horario de silencio y el interruptor de sonidos apagados", async () => {
    const sonido = nuevo("Risa");
    activarCaos();
    guildSettings.setManySettings(G, { "sonidos.silencio_desde": "00:00", "sonidos.silencio_hasta": "08:00" });
    const sumar = jest.spyOn(reproduccion, "sumar").mockResolvedValue({ ok: true });
    // El reloj real está a las 13:00 en Madrid (fuera del silencio) y el del modo caos a la 01:00 (dentro).
    jest.spyOn(Date, "now").mockReturnValue(Date.UTC(2026, 0, 15, 12, 0));
    const resultados = [];
    const port = {
        listar: (g) => sonidos.listar(g),
        reproducir: async (g, c, s, deps) => {
            const r = await sonidos.reproducir(g, c, s, deps);
            resultados.push(r);
            return r;
        },
    };
    const callado = conectarCaos({ sonidosPort: port, azar: () => 0, reloj: relojFalso(Date.UTC(2026, 0, 15, 0, 0)) });
    callado.p.conectar(G, presenciaDe(canal()));
    await callado.reloj.avanzar(caos.MIN_MS);
    expect(sumar).not.toHaveBeenCalled();
    expect(resultados[0]).toEqual({ ok: false, motivo: "🌙 Los sonidos están en silencio hasta las 08:00." });
    expect(callado.reloj.pendientes()).toBe(1);

    caos._reiniciar();
    guildSettings.setSetting(G, "sonidos.apagado", true);
    const apagado = conectarCaos({ sonidosPort: port, azar: () => 0 });
    apagado.p.conectar(G, presenciaDe(canal()));
    await apagado.reloj.avanzar(caos.MIN_MS);
    expect(sumar).not.toHaveBeenCalled();
    expect(resultados.at(-1)).toEqual({ ok: false, motivo: "🌙 Los sonidos están apagados." });
    expect(sonidos.obtener(G, sonido.id).reproducciones).toBe(0);
    expect(apagado.reloj.pendientes()).toBe(1);
});

test("no cuenta como uso, no aplica ni gasta el efecto de nadie y pide soloSiLibre", async () => {
    const sonido = nuevo("Risa");
    activarCaos();
    efectos.elegir(G, "ana", "lento");
    const sumar = jest.spyOn(reproduccion, "sumar").mockResolvedValue({ ok: true });
    const { p, reloj } = conectarCaos({ sonidosPort: { listar: (g) => sonidos.listar(g), reproducir: sonidos.reproducir }, azar: () => 0 });
    p.conectar(G, presenciaDe(canal()));
    await reloj.avanzar(caos.MIN_MS);
    expect(sumar).toHaveBeenCalledTimes(1);
    expect(sumar).toHaveBeenCalledWith(
        G,
        expect.objectContaining({ sonidoId: sonido.id, efecto: null, usuarioEfecto: null }),
        expect.any(Object),
    );
    expect(sonidos.obtener(G, sonido.id).reproducciones).toBe(0);
    expect(db.prepare("SELECT COUNT(*) AS n FROM sonido_usos WHERE sonidoId = ?").get(sonido.id).n).toBe(0);
    expect(efectos.actual(G, "ana")).toBe("lento");
});

test("el panel admin enciende y apaga el modo caos (solo en 🔊 Sonidos) y lo audita", async () => {
    const ctx = (customId) => ({
        customId,
        guildId: G,
        user: { id: "admin", tag: "admin#1" },
        update: jest.fn(async () => {}),
        reply: jest.fn(async () => {}),
    });
    const home = admin.buildSonidosHome(G);
    const caosBoton = home.components[2].components.find((b) => b.data.custom_id === "paneladmin_sonidos_caos");
    expect(caosBoton.data.label).toBe("🎲 Caos: desactivado");
    expect(home.embeds[0].data.description).toMatch(/Modo caos desactivado/);

    const uno = ctx("paneladmin_sonidos_caos");
    expect(await admin.handleSonidosButton(uno)).toBe(true);
    expect(guildSettings.getSettings(G).sonidos.caos).toBe(true);
    expect(uno.update.mock.calls[0][0].content).toMatch(/Modo caos activado/);
    expect(admin.buildSonidosHome(G).components[2].components.find((b) => b.data.custom_id === "paneladmin_sonidos_caos").data.label).toBe(
        "🎲 Caos: activado",
    );

    const dos = ctx("paneladmin_sonidos_caos");
    await admin.handleSonidosButton(dos);
    expect(guildSettings.getSettings(G).sonidos.caos).toBe(false);
    expect(dos.update.mock.calls[0][0].content).toMatch(/Modo caos desactivado/);

    const filas = db.prepare("SELECT action, details FROM admin_audit WHERE guildId = ? ORDER BY id").all(G);
    expect(filas.map((f) => f.action)).toEqual(["sonidos.caos", "sonidos.caos"]);
    expect(filas.map((f) => JSON.parse(f.details).activado)).toEqual([true, false]);
});
