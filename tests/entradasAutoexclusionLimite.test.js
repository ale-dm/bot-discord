// #1047: con autoexclusión o sobre el límite de pérdidas no se puede entrar ni pagar en torneos, bingo, póker, apuestas
// extra del casino ni retos. Lo que ya estaba en juego se puede terminar y cobrar.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const impuestos = require("../src/systems/impuestos");
const autoexclusion = require("../src/systems/casinoAutoexclusion");
const limitePerdidas = require("../src/systems/limitePerdidas");
const guildSettings = require("../src/systems/guildSettings");
const torneos = require("../src/systems/torneos");
const bingo = require("../src/systems/bingo");
const mesas = require("../src/systems/poker/mesas");
const tx = require("../src/systems/casinoTransactions");
const retos = require("../src/systems/retos");

const AHORA = Date.UTC(2027, 0, 15, 12, 0, 0);
let n = 0;
const G = () => {
    const g = `g-entradas-${++n}`;
    guildSettings.setSetting(g, "pase.activo", false);
    return g;
};
const usuario = () => `ent-${++n}`;
const gasto = (userId, cantidad, ms) =>
    db
        .prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'prueba', ?, 'casino')")
        .run(userId, new Date(ms).toISOString(), -cantidad);
const excedido = (userId, limite = 100, ms = AHORA) => {
    limitePerdidas.fijar(userId, limite, "dia", ms);
    gasto(userId, limite, ms);
};

describe("torneos (#1047)", () => {
    test("autoexcluido no se puede inscribir ni pagar", () => {
        const g = G();
        const t = torneos.crear(
            { guildId: g, porId: "admin", juego: "tragaperras", inscripcion: 100, empiezaEnMin: 10, horas: 1 },
            AHORA,
        ).torneo;
        const u = usuario();
        autoexclusion.activar(u, "dia", AHORA);
        const r = torneos.inscribir(t.id, u, AHORA);
        expect(r.ok).toBe(false);
        expect(r.motivo).toMatch(/autoexcluido/);
        expect(dinero.efectivo(u)).toBe(1000);
        expect(torneos.inscritos(t.id)).toHaveLength(0);
        expect(torneos.obtener(t.id).bote).toBe(0);
    });

    test("sobre el límite de pérdidas no se puede inscribir ni pagar", () => {
        const g = G();
        const t = torneos.crear(
            { guildId: g, porId: "admin", juego: "tragaperras", inscripcion: 100, empiezaEnMin: 10, horas: 1 },
            AHORA,
        ).torneo;
        const u = usuario();
        excedido(u);
        const r = torneos.inscribir(t.id, u, AHORA);
        expect(r.ok).toBe(false);
        expect(r.motivo).toMatch(/límite de pérdidas/);
        expect(dinero.efectivo(u)).toBe(1000);
        expect(torneos.inscritos(t.id)).toHaveLength(0);
    });

    test("quien ya estaba inscrito puede terminar y cobrar aunque se autoexcluya después", () => {
        const g = G();
        guildSettings.setSetting(g, "pase.activo", false);
        const t = torneos.crear(
            { guildId: g, porId: "admin", juego: "tragaperras", inscripcion: 100, empiezaEnMin: 10, horas: 1 },
            AHORA,
        ).torneo;
        const a = usuario();
        const b = usuario();
        expect(torneos.inscribir(t.id, a, AHORA).ok).toBe(true);
        expect(torneos.inscribir(t.id, b, AHORA).ok).toBe(true);
        autoexclusion.activar(a, "dia", AHORA);
        autoexclusion.activar(b, "dia", AHORA);
        expect(torneos.avanzar(t.id, t.empieza).paso).toBe("empieza");
        db.prepare(
            "INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'tragaperras', ?, 10, 300, '{}')",
        ).run(b, new Date(t.empieza + 60 * 1000).toISOString());
        const fin = torneos.avanzar(t.id, t.termina);
        expect(fin.paso).toBe("terminado");
        const { impuesto } = impuestos.calcularImpuesto(g, "premio", 125);
        expect(dinero.efectivo(b)).toBe(1000 - 100 + 125 - impuesto);
    });
});

describe("bingo, póker, descontarExtra y retos (#1047)", () => {
    test("bingo: sobre el límite de pérdidas no se entra ni se paga", () => {
        const g = G();
        const u = usuario();
        const partida = bingo.abrir({ guildId: g, channelId: "c", userId: usuario() }, { ahora: AHORA, azar: () => 0.5 }).partida;
        excedido(u);
        const r = bingo.entrar(partida.id, u, { ahora: AHORA, azar: () => 0.5 });
        expect(r.ok).toBe(false);
        expect(r.motivo).toMatch(/límite de pérdidas/);
        expect(dinero.efectivo(u)).toBe(1000);
        expect(bingo.jugadores(partida.id).some((j) => j.userId === u)).toBe(false);
    });

    test("póker: sobre el límite de pérdidas no se sienta ni paga fichas", () => {
        const g = G();
        const u = usuario();
        const mesa = mesas.abrir({ guildId: g, channelId: "c", userId: usuario(), compra: 1000 }, AHORA).mesa;
        excedido(u, 1000);
        const r = mesas.sentarse(mesa.id, u, 1000, AHORA);
        expect(r.ok).toBe(false);
        expect(r.motivo).toMatch(/límite de pérdidas/);
        expect(dinero.efectivo(u)).toBe(1000);
        expect(mesas.asiento(mesa.id, u)).toBeNull();
    });

    test("descontarExtra (doblar, separar o doble o nada) no cobra sobre el límite de pérdidas", () => {
        const u = usuario();
        excedido(u, 100, Date.now());
        const r = tx.descontarExtra(u, 50, "g-casino");
        expect(r.exito).toBe(false);
        expect(r.mensaje).toMatch(/límite de pérdidas/);
        expect(dinero.efectivo(u)).toBe(1000);
    });

    test("retos: autoexcluido no puede crear ni aceptar un reto, y lo que ya juega lo termina y cobra", () => {
        const g = G();
        const a = usuario();
        const b = usuario();
        const c = usuario();
        autoexclusion.activar(a, "dia");
        const creado = retos.crearDuelo({ creador: a, rival: b, juego: "ppt", cantidad: 100, guildId: g });
        expect(creado.ok).toBe(false);
        expect(creado.mensaje).toMatch(/autoexcluido/);
        expect(dinero.efectivo(a)).toBe(1000);

        const pendiente = retos.crearDuelo({ creador: c, rival: b, juego: "ppt", cantidad: 100, guildId: g }).reto;
        autoexclusion.activar(b, "dia");
        const aceptado = retos.aceptar(pendiente.id, b);
        expect(aceptado.ok).toBe(false);
        expect(aceptado.mensaje).toMatch(/autoexcluido/);
        expect(dinero.efectivo(b)).toBe(1000);
        expect(retos.obtener(pendiente.id).estado).toBe("pendiente");

        const enJuego = retos.crearDuelo({ creador: usuario(), rival: usuario(), juego: "ppt", cantidad: 100, guildId: g }).reto;
        const retador = enJuego.creador;
        const rival = enJuego.rival;
        retos.aceptar(enJuego.id, rival);
        autoexclusion.activar(retador, "dia");
        retos.jugarPpt(enJuego.id, retador, "piedra");
        const fin = retos.jugarPpt(enJuego.id, rival, "tijera");
        expect(fin.reto.estado).toBe("resuelto");
        expect(dinero.efectivo(retador)).toBe(1000 - 100 + 200 - impuestos.calcularImpuesto(g, "retos", 200).impuesto);
    });

    test("retos: sobre el límite de pérdidas no se entra ni se paga", () => {
        const g = G();
        const a = usuario();
        const b = usuario();
        excedido(a, 100, Date.now());
        const r = retos.crearDuelo({ creador: a, rival: b, juego: "ppt", cantidad: 100, guildId: g });
        expect(r.ok).toBe(false);
        expect(r.mensaje).toMatch(/límite de pérdidas/);
        expect(dinero.efectivo(a)).toBe(1000);
    });
});
