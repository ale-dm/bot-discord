// Lo que se programa al arrancar (#240): cuántas tareas hay, con qué horario y zona, qué intervalos y cuáles se lanzan
// ya al arrancar. Los trabajos de cada tarea son módulos simulados (cualquier función responde en vacío): no hay
// red, ni Discord, ni base de datos de trabajo, pero sí se ejecuta el código que los llama.
const cron = require("node-cron");

jest.mock("node-cron", () => ({ schedule: jest.fn() }));
jest.mock("../src/core/interactionLog", () => ({ ...jest.requireActual("../src/core/interactionLog"), runJob: jest.fn() }));
// Cualquier función de estos módulos existe y responde en vacío.
const simulado = () => new Proxy({}, { get: (t, p) => (p === "then" ? undefined : (t[p] ??= jest.fn(async () => {}))) });
for (const ruta of [
    "../src/systems/alertas",
    "../src/systems/xpSystem",
    "../src/services/tautulliClient",
    "../src/systems/apuestas/liquidacion",
    "../src/juegos/casino/blackjack.js",
    "../src/juegos/casino/adivinar.js",
    "../src/systems/pedidosSeerr",
    "../src/systems/plexHistorial",
    "../src/systems/plexRankingSemanal",
    "../src/systems/clasificacionSemanal",
    "../src/systems/rankingFotos",
    "../src/systems/apuestas/resumenSemanal",
    "../src/systems/pase/historial",
    "../src/systems/pase/avisos",
    "../src/services/oddsApi",
    "../src/systems/plexWrapped",
    "../src/systems/cine",
    "../src/systems/apuestas/liga",
    "../src/systems/resumenAdmin",
    "../src/systems/duende/espontaneo",
    "../src/systems/apuestas/destacado",
    "../src/systems/apuestas/recordatorios",
    "../src/juegos/retos/retos",
    "../src/juegos/retos/duende",
    "../src/systems/negocios",
    "../src/systems/cripto/ordenes",
    "../src/systems/duende/recuerdosAuto",
    "../src/systems/recordarPersonal",
    "../src/systems/patrimonioDiario",
    "../src/systems/clasificacion/avisoDomingo",
    "../src/systems/mercado",
    "../src/systems/sueldos",
    "../src/systems/impuestos/meta",
    "../src/systems/cripto/eventos",
    "../src/systems/patrimonio",
    "../src/systems/backups",
    "../src/systems/mensajesProgramados",
    "../src/commands/general/encuesta",
    "../src/systems/avisosCooldown",
    "../src/systems/cumpleanos",
    "../src/discord/envios/alertas",
    "../src/discord/envios/apuestas",
    "../src/discord/envios/logros",
    "../src/discord/envios/plexWrapped",
    "../src/discord/envios/resumenMensual",
    "../src/discord/envios/recuerdos",
    "../src/discord/envios/resumenAdmin",
    "../src/discord/envios/destacado",
    "../src/discord/envios/xp",
    "../src/discord/envios/rachas",
]) {
    jest.doMock(ruta, simulado);
}

const { runJob } = require("../src/core/interactionLog");
const { programarTareas } = require("../src/app/tareas");

beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(global, "setInterval").mockImplementation(() => 0);
    programarTareas({ user: { setPresence: jest.fn() }, guilds: { cache: new Map() } });
});
afterEach(() => {
    jest.restoreAllMocks();
});

test("al ejecutarse, cada tarea hace su trabajo sin errores", async () => {
    for (const [, fn] of cron.schedule.mock.calls) {
        const antes = runJob.mock.calls.length;
        await fn();
        expect(runJob.mock.calls.length).toBeGreaterThan(antes); // cada tarea de cron lanza al menos un trabajo
    }
    for (const [, fn] of runJob.mock.calls) await fn();
    const nombres = runJob.mock.calls.map(([nombre]) => nombre);
    expect(nombres).toEqual(
        expect.arrayContaining([
            "Aviso de rachas",
            "Aviso de racha perdida",
            "Recordatorio de logros sin reclamar",
            "Novedades de Plex",
            "Avisos de pedidos de Seerr",
            "Avisos de pedidos rechazados de Seerr",
            "Avisos de series seguidas",
            "Avisos de quiero ver",
            "Historial y logros de Plex",
            "Reseñas de Plex",
            "Ranking semanal de Plex",
            "Clasificación semanal",
            "Resumen semanal de apuestas",
            "Foto semanal de rankings",
            "Pase de batalla",
            "Cuotas en directo",
            "Recordatorios de cine",
            "Liga de pronósticos",
            "Resumen semanal para admins",
            "Mensajes espontáneos del Duende",
            "Partido destacado del día",
            "Recordatorio de partidos",
            "Órdenes de TTCL",
            "Retos caducados",
            "Préstamos del Duende",
            "Negocios y blanqueo",
            "Evento de TTCL",
            "Mantenimiento de la tienda",
            "Sueldos y meta del bote",
            "Patrimonio diario",
            "Aviso del domingo de la clasificación",
            "Patrimonio",
            "Recordatorios personales",
            "Encuestas vencidas",
            "Avisos de cooldown",
            "Felicitaciones de cumpleaños",
            "Liquidación de apuestas",
            "Backup de la BD",
            "Mensajes programados",
            "Sorteos",
            "Depósitos a plazo",
            "Roles temporales",
            "Elecciones",
            "Castigos del presidente",
            "Lotería",
            "Subastas",
            "Préstamos entre jugadores",
            "Torneos de casino",
            "Carreras",
            "Bingo",
            "Invitaciones",
            "Póker",
            "Recuerdos del Duende caducados",
            "Plex Wrapped",
            "Resumen mensual de actividad",
        ]),
    );
    expect(runJob.mock.calls.length).toBeGreaterThan(20);
});

const horarios = () => cron.schedule.mock.calls.map(([expr, , opts]) => ({ expr, timezone: opts?.timezone }));

test("se programan 49 tareas de cron, una por cada trabajo del bot", () => {
    expect(cron.schedule).toHaveBeenCalledTimes(49);
});

test("las tareas que dependen de la hora de Madrid llevan esa zona", () => {
    const h = horarios();
    for (const expr of ["0 17 * * *", "0 * * * 1", "0 * * * *", "0 11-23 * * *", "0 10-20 * * *", "15 * * * *", "30 4 * * *"]) {
        const tarea = h.find((x) => x.expr === expr);
        expect(tarea).toBeDefined();
        expect(tarea.timezone).toBe("Europe/Madrid");
    }
});

test("los horarios de cada trabajo están (una muestra de cada área)", () => {
    const exprs = horarios().map((x) => x.expr);
    expect(exprs).toEqual(
        expect.arrayContaining(["*/30 * * * *", "*/10 * * * *", "*/5 * * * *", "0 17 * * *", "15 * * * *", "30 4 * * *"]),
    );
});

test("hay dos intervalos fijos: la actividad cada 90 min y la XP de voz cada minuto", () => {
    const intervalos = global.setInterval.mock.calls.map(([, ms]) => ms);
    expect(intervalos).toEqual(expect.arrayContaining([5400000, 60000]));
});

test("las tareas que se lanzan al arrancar están, con su nombre", () => {
    const nombres = runJob.mock.calls.map(([nombre]) => nombre);
    for (const nombre of [
        "Alertas pendientes del arranque",
        "Ranking semanal de Plex (arranque)",
        "Clasificación semanal (arranque)",
        "Foto semanal de rankings (arranque)",
        "Plex Wrapped (arranque)",
        "Liga de pronósticos (arranque)",
        "Resumen semanal para admins (arranque)",
        "Partido destacado del día (arranque)",
        "Avisos de cooldown (arranque)",
        "Felicitaciones de cumpleaños (arranque)",
        "Backup de la BD (arranque)",
        "Mensajes programados (arranque)",
        "Roles temporales (arranque)",
        "Elecciones (arranque)",
        "Castigos del presidente (arranque)",
        "Lotería (arranque)",
        "Subastas (arranque)",
        "Préstamos entre jugadores (arranque)",
        "Torneos de casino (arranque)",
        "Carreras (arranque)",
        "Bingo (arranque)",
        "Póker (arranque)",
    ]) {
        expect(nombres).toContain(nombre);
    }
});
