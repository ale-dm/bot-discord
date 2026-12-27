// 🔌 /voz (presencia del bot en un canal de voz, 30 minutos): entra y se queda, se sale sola al caducar, sustituye a la
// anterior, no se corta una conversación con el Duende, un sonido ni un /tts en marcha, y pide permisos. Discord y la voz no
// se llaman.
const { EventEmitter } = require("events");
const presencia = require("../src/systems/presencia");
const ocupacion = require("../src/systems/ocupacion");
const conversacionVoz = require("../src/systems/conversacionVoz");

const G = "g-presencia";
// Lo que dirían los consumidores de audio: se pone a `true` para simular que están ocupados (#499).
const ocupado = {};
ocupacion.registrar("conversacion", () => !!ocupado.conversacion, ocupacion.REINTENTO_LARGO_MS);
ocupacion.registrar("sonidos", () => !!ocupado.sonidos, ocupacion.REINTENTO_CORTO_MS);
ocupacion.registrar("tts", () => !!ocupado.tts, ocupacion.REINTENTO_CORTO_MS);

const canal = (id = "c1", permisos = ["Connect", "Speak"]) => ({
    id,
    name: `Canal ${id}`,
    guild: { id: G, voiceAdapterCreator: () => {}, members: { me: {} } },
    permissionsFor: () => (permisos ? { has: (p) => permisos.includes(p) } : null),
    members: new Map(),
});
const persona = (id, bot = false) => [id, { id, user: { id, bot } }];
function conexion() {
    const c = new EventEmitter();
    c.subscribe = jest.fn();
    c.destroy = jest.fn(() => c.emit("destroyed"));
    return c;
}
const deps = (c = conexion()) => ({ unirse: jest.fn(() => c), esperarListo: async () => {} });

beforeEach(() => {
    presencia.desconectar(G);
    conversacionVoz._reiniciar();
    for (const nombre of Object.keys(ocupado)) delete ocupado[nombre];
});
afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
});

test("entra al canal y queda activa 30 minutos", async () => {
    jest.useFakeTimers();
    const c = conexion();
    const d = deps(c);
    const r = await presencia.conectar(canal("c1"), { deps: d });
    expect(r).toMatchObject({ ok: true, canal: "Canal c1" });
    expect(d.unirse).toHaveBeenCalledWith(expect.objectContaining({ channelId: "c1", guildId: G, selfDeaf: true }));
    expect(presencia.actual(G)).not.toBeNull();
    expect(r.expira - Date.now()).toBeGreaterThan(29 * 60 * 1000);
});

test("pasados los 30 minutos se sale sola", async () => {
    jest.useFakeTimers();
    const c = conexion();
    await presencia.conectar(canal("c1"), { deps: deps(c) });
    jest.advanceTimersByTime(29 * 60 * 1000);
    expect(c.destroy).not.toHaveBeenCalled();
    jest.advanceTimersByTime(60 * 1000);
    expect(c.destroy).toHaveBeenCalled();
    expect(presencia.actual(G)).toBeNull();
});

test("si ya está en otro canal, lo cambia (sale del anterior)", async () => {
    const primera = conexion();
    const segunda = conexion();
    await presencia.conectar(canal("c1"), { deps: deps(primera) });
    await presencia.conectar(canal("c2"), { deps: deps(segunda) });
    expect(primera.destroy).toHaveBeenCalled();
    expect(presencia.actual(G).canalId).toBe("c2");
});

test("si Discord me echa, la presencia se olvida", async () => {
    const c = conexion();
    await presencia.conectar(canal("c1"), { deps: deps(c) });
    c.emit("destroyed");
    expect(presencia.actual(G)).toBeNull();
});

test("con una conversación con el Duende en marcha, no entra", async () => {
    ocupado.conversacion = true;
    const d = deps();
    const r = await presencia.conectar(canal("c1"), { deps: d });
    expect(r.ok).toBe(false);
    expect(r.motivo).toMatch(/conversación de voz/);
    expect(d.unirse).not.toHaveBeenCalled();
});

test("la conversación gratis por turnos propia sí puede crear la presencia; una directa no", async () => {
    ocupado.conversacion = true;
    conversacionVoz.registrar(G, { modo: "gratis", canalId: "c1" });
    const propia = await presencia.conectar(canal("c1"), { deps: deps(), permitirConversacionPropia: true });
    expect(propia).toMatchObject({ ok: true, canal: "Canal c1" });
    presencia.desconectar(G);

    conversacionVoz.registrar(G, { modo: "directo", canalId: "c1" });
    const d = deps();
    const directa = await presencia.conectar(canal("c1"), { deps: d, permitirConversacionPropia: true });
    expect(directa.ok).toBe(false);
    expect(directa.motivo).toMatch(/conversación de voz/);
    expect(d.unirse).not.toHaveBeenCalled();
});

test("sin permisos en el canal, no entra", async () => {
    const d = deps();
    const r = await presencia.conectar(canal("c1", false), { deps: d });
    expect(r.ok).toBe(false);
    expect(d.unirse).not.toHaveBeenCalled();
});

test("con el canal lleno no entra y no pierde la presencia anterior", async () => {
    const primera = conexion();
    await presencia.conectar(canal("c1"), { deps: deps(primera) });
    const lleno = canal("c2");
    lleno.userLimit = 2;
    lleno.members.set(...persona("u1"));
    lleno.members.set(...persona("u2"));
    const d = deps();
    const r = await presencia.conectar(lleno, { deps: d });
    expect(r).toMatchObject({ ok: false, motivo: expect.stringMatching(/lleno/) });
    expect(d.unirse).not.toHaveBeenCalled();
    expect(primera.destroy).not.toHaveBeenCalled();
    expect(presencia.actual(G).canalId).toBe("c1");
});

test("con el canal lleno y permiso MoveMembers, entra igualmente", async () => {
    const d = deps();
    const lleno = canal("c2", ["Connect", "Speak", "MoveMembers"]);
    lleno.userLimit = 2;
    lleno.members.set(...persona("u1"));
    lleno.members.set(...persona("u2"));
    const r = await presencia.conectar(lleno, { deps: d });
    expect(r).toMatchObject({ ok: true, canal: "Canal c2" });
    expect(d.unirse).toHaveBeenCalledWith(expect.objectContaining({ channelId: "c2" }));
});

test("con el canal lleno y permiso Administrator, entra igualmente", async () => {
    const d = deps();
    const lleno = canal("c2", ["Connect", "Speak", "Administrator"]);
    lleno.userLimit = 2;
    lleno.members.set(...persona("u1"));
    lleno.members.set(...persona("u2"));
    const r = await presencia.conectar(lleno, { deps: d });
    expect(r).toMatchObject({ ok: true, canal: "Canal c2" });
    expect(d.unirse).toHaveBeenCalledWith(expect.objectContaining({ channelId: "c2" }));
});

test("al caducar, si hay una conversación con el Duende, no se corta: se mira más tarde", async () => {
    jest.useFakeTimers();
    const c = conexion();
    await presencia.conectar(canal("c1"), { deps: deps(c) });
    ocupado.conversacion = true;
    jest.advanceTimersByTime(30 * 60 * 1000);
    expect(c.destroy).not.toHaveBeenCalled();
    ocupado.conversacion = false;
    jest.advanceTimersByTime(5 * 60 * 1000);
    expect(c.destroy).toHaveBeenCalled();
});

describe("no se corta un sonido a mitad", () => {
    test("al caducar, si suena un sonido, se espera a que acabe", async () => {
        jest.useFakeTimers();
        const c = conexion();
        await presencia.conectar(canal("c1"), { deps: deps(c) });
        ocupado.sonidos = true;
        jest.advanceTimersByTime(30 * 60 * 1000);
        expect(c.destroy).not.toHaveBeenCalled();
        ocupado.sonidos = false;
        jest.advanceTimersByTime(10 * 1000);
        expect(c.destroy).toHaveBeenCalled();
    });

    test("/voz no sustituye la presencia mientras suena un sonido", async () => {
        const c = conexion();
        ocupado.sonidos = true;
        const r = await presencia.conectar(canal("c2"), { deps: deps(c) });
        expect(r.ok).toBe(false);
        expect(r.motivo).toMatch(/suena un sonido/);
        expect(presencia.actual(G)).toBeNull();
    });
});

test("las duraciones que se pueden elegir son 15, 30, 60, 120 y 240 minutos", () => {
    expect(presencia.DURACIONES).toEqual([15, 30, 60, 120, 240]);
});

test("con minutos: 120 se queda dos horas", async () => {
    jest.useFakeTimers();
    const c = conexion();
    const r = await presencia.conectar(canal("c1"), { minutos: 120, deps: deps(c) });
    expect(r.expira - Date.now()).toBeGreaterThan(119 * 60 * 1000);
    jest.advanceTimersByTime(119 * 60 * 1000);
    expect(c.destroy).not.toHaveBeenCalled();
    jest.advanceTimersByTime(2 * 60 * 1000);
    expect(c.destroy).toHaveBeenCalled();
});

test("renovar cuenta el tiempo desde ahora, sin sumar al que quedaba", async () => {
    jest.useFakeTimers();
    const c = conexion();
    await presencia.conectar(canal("c1"), { minutos: 15, deps: deps(c) });
    jest.advanceTimersByTime(10 * 60 * 1000);
    const r = presencia.renovar(G, 60);
    expect(r.ok).toBe(true);
    expect(r.expira - Date.now()).toBeGreaterThan(59 * 60 * 1000);
    expect(r.expira - Date.now()).toBeLessThanOrEqual(60 * 60 * 1000);
    jest.advanceTimersByTime(20 * 60 * 1000); // ya han pasado los 15 minutos originales
    expect(c.destroy).not.toHaveBeenCalled();
});

test("renovar sin presencia lo dice", () => {
    expect(presencia.renovar(G, 60).ok).toBe(false);
});

test("esDePresencia solo reconoce la conexión que puso /voz", async () => {
    const c = conexion();
    await presencia.conectar(canal("c1"), { deps: deps(c) });
    expect(presencia.esDePresencia(G, c)).toBe(true);
    expect(presencia.esDePresencia(G, conexion())).toBe(false);
    expect(presencia.esDePresencia(G, null)).toBe(false);
});

test("al caducar espera mientras un /tts está hablando", async () => {
    jest.useFakeTimers();
    const c = conexion();
    await presencia.conectar(canal("c1"), { minutos: 15, deps: deps(c) });
    ocupado.tts = true;
    jest.advanceTimersByTime(15 * 60 * 1000);
    expect(c.destroy).not.toHaveBeenCalled();
    ocupado.tts = false;
    jest.advanceTimersByTime(10 * 1000 + 1);
    expect(c.destroy).toHaveBeenCalled();
});

describe("#651: no salir mientras quede gente en el canal", () => {
    test("al caducar con una persona dentro se queda y sale cuando el canal se vacía", async () => {
        jest.useFakeTimers();
        const c = conexion();
        const ch = canal("c1");
        ch.members.set(...persona("u1"));
        await presencia.conectar(ch, { deps: deps(c) });
        jest.advanceTimersByTime(30 * 60 * 1000);
        expect(c.destroy).not.toHaveBeenCalled();
        jest.advanceTimersByTime(presencia.REVISION_CON_GENTE_MS);
        expect(c.destroy).not.toHaveBeenCalled();
        ch.members.clear();
        jest.advanceTimersByTime(presencia.REVISION_CON_GENTE_MS);
        expect(c.destroy).toHaveBeenCalled();
        expect(presencia.actual(G)).toBeNull();
    });

    test("los bots no cuentan como gente", async () => {
        jest.useFakeTimers();
        const c = conexion();
        const ch = canal("c1");
        ch.members.set(...persona("bot1", true));
        await presencia.conectar(ch, { deps: deps(c) });
        jest.advanceTimersByTime(30 * 60 * 1000);
        expect(c.destroy).toHaveBeenCalled();
    });

    test("un canal borrado no rompe la salida: se sale y se limpia la presencia", async () => {
        jest.useFakeTimers();
        const c = conexion();
        const ch = canal("c1");
        ch.members.set(...persona("u1"));
        await presencia.conectar(ch, { deps: deps(c) });
        ch.deleted = true;
        jest.advanceTimersByTime(30 * 60 * 1000);
        expect(c.destroy).toHaveBeenCalled();
        expect(presencia.actual(G)).toBeNull();
    });

    test("si me expulsan del canal, la presencia se limpia y no queda ningún temporizador suelto", async () => {
        jest.useFakeTimers();
        const c = conexion();
        const ch = canal("c1");
        ch.members.set(...persona("u1"));
        const avisar = jest.fn();
        await presencia.conectar(ch, { deps: deps(c), alAvisar: avisar });
        c.emit("destroyed");
        expect(presencia.actual(G)).toBeNull();
        expect(() => jest.advanceTimersByTime(40 * 60 * 1000)).not.toThrow();
        expect(avisar).not.toHaveBeenCalled();
    });
});

describe("#650: aviso antes de salir con botón +2 h", () => {
    test("avisa una sola vez 5 minutos antes si hay gente en el canal", async () => {
        jest.useFakeTimers();
        const c = conexion();
        const ch = canal("c1");
        ch.members.set(...persona("u1"));
        const avisar = jest.fn();
        await presencia.conectar(ch, { deps: deps(c), alAvisar: avisar });
        jest.advanceTimersByTime((30 - presencia.AVISO_MINUTOS) * 60 * 1000 - 1);
        expect(avisar).not.toHaveBeenCalled();
        jest.advanceTimersByTime(1);
        expect(avisar).toHaveBeenCalledTimes(1);
        expect(avisar.mock.calls[0][0]).toMatchObject({ canalNombre: "Canal c1", minutos: presencia.AVISO_MINUTOS });
        // Aunque siga la gente y se revise varias veces, no repite el aviso.
        jest.advanceTimersByTime(10 * 60 * 1000);
        expect(avisar).toHaveBeenCalledTimes(1);
        expect(c.destroy).not.toHaveBeenCalled();
    });

    test("con el canal vacío no avisa; sale al caducar", async () => {
        jest.useFakeTimers();
        const c = conexion();
        const avisar = jest.fn();
        await presencia.conectar(canal("c1"), { deps: deps(c), alAvisar: avisar });
        jest.advanceTimersByTime(30 * 60 * 1000);
        expect(avisar).not.toHaveBeenCalled();
        expect(c.destroy).toHaveBeenCalled();
    });

    test("en modo guardia nunca avisa", async () => {
        jest.useFakeTimers();
        const c = conexion();
        const ch = canal("c1");
        ch.members.set(...persona("u1"));
        const avisar = jest.fn();
        await presencia.conectar(ch, { guardia: { porUserId: "ana" }, deps: deps(c), alAvisar: avisar });
        jest.advanceTimersByTime(10 * 60 * 60 * 1000);
        expect(avisar).not.toHaveBeenCalled();
        expect(c.destroy).not.toHaveBeenCalled();
    });

    test("al renovar se vuelve a programar un aviso para la nueva caducidad", async () => {
        jest.useFakeTimers();
        const c = conexion();
        const ch = canal("c1");
        ch.members.set(...persona("u1"));
        const avisar = jest.fn();
        await presencia.conectar(ch, { minutos: 15, deps: deps(c), alAvisar: avisar });
        jest.advanceTimersByTime(10 * 60 * 1000);
        expect(avisar).toHaveBeenCalledTimes(1);
        presencia.renovar(G, 60);
        jest.advanceTimersByTime((60 - presencia.AVISO_MINUTOS) * 60 * 1000);
        expect(avisar).toHaveBeenCalledTimes(2);
    });
});

describe("avisar a quien sigue la presencia (#754)", () => {
    test("alCambiar avisa de conectar, renovar y desconectar, y deja de avisar al desuscribirse", async () => {
        jest.useFakeTimers();
        const cambios = [];
        const dejar = presencia.alCambiar((guildId, cambio) => cambios.push(`${guildId}:${cambio}`));
        const c = conexion();
        await presencia.conectar(canal("c1"), { deps: deps(c) });
        presencia.renovar(G, 30);
        presencia.desconectar(G);
        dejar();
        await presencia.conectar(canal("c1"), { deps: deps(conexion()) });
        presencia.desconectar(G);
        expect(cambios).toEqual([`${G}:conectado`, `${G}:renovado`, `${G}:desconectado`]);
    });
});
