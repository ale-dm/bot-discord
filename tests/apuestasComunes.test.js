// Lógica común de apuestas (#1272): el partido abierto y sin empezar cierra siempre al empezar (aunque ODDS_DIRECTO=1),
// la cuota de 1X2, mercado y marcador exacto sale igual desde cada módulo, el ranking desempata por acierto sin redondear
// y la quiniela devuelta conserva su semántica.
const db = require("../src/core/db");
const apostar = require("../src/systems/apuestas/apostar");
const alertasCuota = require("../src/systems/apuestas/alertasCuota");
const cancelarCombinada = require("../src/systems/apuestas/cancelarCombinada");
const cashout = require("../src/systems/apuestas/cashout");
const combinadas = require("../src/systems/apuestas/combinadas");
const directo = require("../src/systems/apuestas/directo");
const exchange = require("../src/systems/apuestas/exchange");
const favoritos = require("../src/systems/apuestas/favoritos");
const mercados = require("../src/systems/apuestas/mercados");
const misJugadas = require("../src/systems/apuestas/misJugadas");
const ranking = require("../src/systems/apuestas/ranking");
const { vistaLibro } = require("../src/paneles/exchange");
const { texto } = require("./helpers/v2");

const AHORA = Date.now();
let n = 0;

function partido({ start = new Date(AHORA + 3600e3).toISOString(), estado = "abierto", ...cuotas } = {}) {
    const id = `ac-${++n}`;
    db.prepare(
        `INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte,
            cuota_home, cuota_draw, cuota_away, cuota_mas, cuota_menos, total_linea, cuota_casa, cuota_fuera, hcap_linea)
         VALUES (?, ?, ?, ?, ?, 'laliga', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
        id,
        `Local ${id}`,
        `Visitante ${id}`,
        start,
        estado,
        cuotas.cuota_home ?? 2,
        cuotas.cuota_draw ?? 3,
        cuotas.cuota_away ?? 4,
        cuotas.cuota_mas ?? 1.9,
        cuotas.cuota_menos ?? 1.95,
        cuotas.total_linea ?? 2.5,
        cuotas.cuota_casa ?? 2.2,
        cuotas.cuota_fuera ?? 1.7,
        cuotas.hcap_linea ?? -1.5,
    );
    return db.prepare("SELECT * FROM apuestas_partidos WHERE match_id = ?").get(id);
}

beforeEach(() => {
    for (const tabla of [
        "alertas_cuota",
        "combinada_patas",
        "combinadas",
        "apuestas_usuario",
        "apuestas_partidos",
        "quiniela_apuestas",
        "quinielas",
        "apuestas_resumen",
    ]) {
        db.prepare(`DELETE FROM ${tabla}`).run();
    }
    delete process.env.ODDS_DIRECTO;
});

afterEach(() => {
    delete process.env.ODDS_DIRECTO;
});

test("un partido empezado sigue cerrado aunque ODDS_DIRECTO=1; cashout solo comprueba el estado", () => {
    process.env.ODDS_DIRECTO = "1";
    const futuro = partido();
    const empezado = partido({ start: new Date(AHORA - 30 * 60e3).toISOString() });
    const finalizado = partido({ estado: "finalizado" });

    expect(directo.sinEmpezar(futuro, AHORA)).toBe(true);
    expect(directo.sinEmpezar(empezado, AHORA)).toBe(false);
    expect(directo.sinEmpezar(finalizado, AHORA)).toBe(false);
    expect(exchange.partidoAbierto(futuro.match_id, AHORA)).toMatchObject({ match_id: futuro.match_id });
    expect(exchange.partidoAbierto(empezado.match_id, AHORA)).toBeNull();

    expect(favoritos.equiposDisponibles({ ahora: AHORA })).toContain(`Local ${futuro.match_id}`);
    expect(favoritos.equiposDisponibles({ ahora: AHORA })).not.toContain(`Local ${empezado.match_id}`);

    const alerta = { userId: "ac-alerta", eleccion: "home", objetivo: "2,5", direccion: "arriba" };
    expect(alertasCuota.crear({ ...alerta, matchId: empezado.match_id }, AHORA)).toMatchObject({ ok: false });
    expect(alertasCuota.crear({ ...alerta, matchId: futuro.match_id }, AHORA)).toMatchObject({ ok: true });

    const { lastInsertRowid } = db
        .prepare("INSERT INTO combinadas (user_id, cantidad, cuota, estado, creada_en) VALUES ('ac-comb', 100, 2, 'abierta', ?)")
        .run(new Date(AHORA).toISOString());
    db.prepare(
        "INSERT INTO combinada_patas (combinada_id, match_id, eleccion, cuota, resultado) VALUES (?, ?, 'home', 2, 'pendiente')",
    ).run(lastInsertRowid, empezado.match_id);
    expect(cancelarCombinada.cancelables("ac-comb", AHORA)).toEqual([]);

    db.prepare("UPDATE apuestas_partidos SET cuotas_ts = ? WHERE match_id = ?").run(AHORA, empezado.match_id);
    const empezadoConCuotas = db.prepare("SELECT * FROM apuestas_partidos WHERE match_id = ?").get(empezado.match_id);
    expect(cashout.cuotaActual(empezadoConCuotas, "home", AHORA)).toBe(2);
});

test("la cuota de 1X2, mercado y marcador exacto sale igual desde cada módulo", () => {
    const p = partido();
    expect(mercados.cuotas1X2(p)).toEqual({ home: 2, draw: 3, away: 4 });
    expect(apostar.cuotaDeEleccion("home", p)).toBe(2);
    expect(apostar.cuotaDeEleccion("draw", p)).toBe(3);
    expect(apostar.cuotaDeEleccion("away", p)).toBe(4);
    expect(apostar.cuotaDeEleccion("mas", p)).toBe(1.9);
    expect(apostar.cuotaDeEleccion("exacto_2-1", p)).toBe(8);
    expect(combinadas.cuotaDeEleccion(p, "home")).toBe(2);
    expect(combinadas.cuotaDeEleccion(p, "mas")).toBe(1.9);
    expect(combinadas.cuotaDeEleccion(p, "exacto_2-1")).toBeNull();
    expect(misJugadas.cuotaActual({ ...p, eleccion: "home" })).toBe(2);
    expect(misJugadas.cuotaActual({ ...p, eleccion: "mas" })).toBe(1.9);
    expect(misJugadas.cuotaActual({ ...p, eleccion: "exacto_2-1" })).toBeNull();
    const conTs = { ...p, cuotas_ts: AHORA };
    expect(cashout.cuotaActual(conTs, "home", AHORA)).toBe(2);
    expect(cashout.cuotaActual(conTs, "exacto_2-1", AHORA)).toBeNull();
    expect(texto(vistaLibro(p))).toContain("casa 2");
});

test("el ranking desempata por acierto sin redondear y deja detrás a quien no tiene partidos resueltos", () => {
    const addApuesta = (userId, premio, horas) => {
        const p = partido({ start: new Date(AHORA - horas * 3600e3).toISOString(), estado: "finalizado" });
        db.prepare(
            "INSERT INTO apuestas_usuario (user_id, match_id, eleccion, cantidad, cuota, pagado, premio) VALUES (?, ?, 'home', 100, 2, 1, ?)",
        ).run(userId, p.match_id, premio);
    };
    for (let i = 0; i < 3; i++) addApuesta("rk-mucho", 200, 30 + i);
    addApuesta("rk-mucho", 0, 40);
    for (let i = 0; i < 2; i++) addApuesta("rk-poco", 300, 30 + i);
    for (let i = 0; i < 2; i++) addApuesta("rk-poco", 0, 40 + i);

    const fecha = new Date(AHORA).toISOString();
    const qid = db
        .prepare("INSERT INTO quinielas (deporte, jornada, estado, creada_en, cerrada_en) VALUES ('laliga', 'J', 'cerrada', ?, ?)")
        .run(fecha, fecha).lastInsertRowid;
    db.prepare(
        "INSERT INTO quiniela_apuestas (quiniela_id, user_id, predicciones, cantidad, premio, pagado, creada_en) VALUES (?, 'rk-soloq', '1', 100, 300, 1, ?)",
    ).run(qid, fecha);

    ranking.reconstruirResumen();
    const lista = ranking.ranking({ minimo: 1, limite: 10 });
    const orden = lista.map((f) => f.userId);
    expect(orden.indexOf("rk-mucho")).toBeLessThan(orden.indexOf("rk-poco"));
    expect(orden.indexOf("rk-poco")).toBeLessThan(orden.indexOf("rk-soloq"));
    expect(lista.find((f) => f.userId === "rk-mucho")).toMatchObject({ ganadas: 3, perdidas: 1, acierto: 75 });
    expect(ranking.cifras("rk-mucho").acierto).toBe(75);
    expect(ranking.posicion("rk-mucho", { minimo: 1 })).toMatchObject({ puesto: 1, acierto: 75 });
    expect(ranking.posicion("rk-poco", { minimo: 1 })).toMatchObject({ puesto: 2, acierto: 50 });
    expect(ranking.posicion("rk-soloq", { minimo: 1 })).toMatchObject({ puesto: 3, acierto: null });
    expect(ranking.posicion("rk-poco", { minimo: 1, presentes: new Set(["rk-mucho", "rk-poco", "rk-soloq"]) })).toMatchObject({
        puesto: 2,
    });
});

test("el ranking cuenta como devuelta la quiniela caducada y la cerrada sin ganador, y no la cerrada con ganador", () => {
    const fecha = new Date("2026-11-15T12:00:00.000Z").toISOString();
    const crear = (estado, jugadas) => {
        const q = db
            .prepare("INSERT INTO quinielas (deporte, jornada, estado, creada_en, cerrada_en) VALUES ('laliga', 'J', ?, ?, ?)")
            .run(estado, fecha, fecha).lastInsertRowid;
        for (const [userId, cantidad, premio] of jugadas) {
            db.prepare(
                "INSERT INTO quiniela_apuestas (quiniela_id, user_id, predicciones, cantidad, premio, pagado, creada_en) VALUES (?, ?, '1', ?, ?, 1, ?)",
            ).run(q, userId, cantidad, premio, fecha);
        }
    };
    crear("caducada", [["qd-caducada", 50, 0]]);
    crear("cerrada", [["qd-sin-premio", 70, 0]]);
    crear("cerrada", [
        ["qd-gana", 100, 150],
        ["qd-pierde", 100, 0],
    ]);

    const porUsuario = Object.fromEntries(ranking.beneficioEntre("2026-11-15", "2026-11-15").map((fila) => [fila.userId, fila]));
    expect(porUsuario["qd-caducada"]).toEqual({
        userId: "qd-caducada",
        beneficio: 0,
        resueltas: 1,
        apostado: 50,
        cobrado: 50,
    });
    expect(porUsuario["qd-sin-premio"]).toEqual({
        userId: "qd-sin-premio",
        beneficio: 0,
        resueltas: 1,
        apostado: 70,
        cobrado: 70,
    });
    expect(porUsuario["qd-gana"]).toEqual({
        userId: "qd-gana",
        beneficio: 50,
        resueltas: 1,
        apostado: 100,
        cobrado: 150,
    });
    expect(porUsuario["qd-pierde"]).toEqual({
        userId: "qd-pierde",
        beneficio: -100,
        resueltas: 1,
        apostado: 100,
        cobrado: 0,
    });
});
