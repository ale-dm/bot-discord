// 🏆 Flechas de subida y bajada en los rankings de /perfil (#694): foto semanal de todos los puestos (migración 122),
// una sola foto por semana aunque haya reinicios, sin foto no se inventan cambios, privacidad de la economía oculta,
// rankings del mes sin flechas la primera semana, empates estables, paginación y el podio con su cambio en caché y
// animación. BD en memoria, sin Discord ni red.
const Database = require("better-sqlite3");
const db = require("../src/core/db");
const { runMigrations } = require("../src/core/migrations");
const dinero = require("../src/systems/dinero");
const xp = require("../src/systems/xpSystem");
const achievements = require("../src/systems/achievementsSystem");
const patrimonioNeto = require("../src/systems/patrimonioNeto");
const privacidad = require("../src/systems/privacidadEconomia");
const rankingFotos = require("../src/systems/rankingFotos");
const rankings = require("../src/paneles/perfil/rankings");
const perfilDibujo = require("../src/paneles/perfilDibujo");
const { metaDe, nombreDeImagen } = require("../src/paneles/perfil/imagenBase");
const { texto: textoV2 } = require("./helpers/v2");

const bloques = (payload) =>
    Object.fromEntries(
        textoV2(payload)
            .split(/^### /m)
            .slice(1)
            .map((parte) => {
                const [titulo, ...resto] = parte.split("\n");
                return [titulo, resto.join("\n")];
            }),
    );

const AHORA = new Date("2026-12-16T12:00:00Z"); // miércoles 16 de diciembre, 13:00 en Madrid
const SEMANA = "2026-12-07"; // lunes de la semana anterior
let n = 0;
const nuevoId = (prefijo) => `${prefijo}-${++n}`;

const miembro = (id, nombre = id) => ({
    id,
    displayName: nombre,
    user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => null },
    roles: { cache: new Map() },
});

function guildDe(id, ids = []) {
    const cache = new Map(ids.map((u) => [u, miembro(u)]));
    return {
        id,
        name: "Bosque Encantado",
        memberCount: ids.length,
        members: { cache, fetch: jest.fn(async () => cache) },
        roles: { cache: new Map() },
        iconURL: () => null,
    };
}

const foto = (g, semana, clave, orden) =>
    db
        .prepare("INSERT OR REPLACE INTO ranking_fotos (guildId, semana, ranking, orden, creada) VALUES (?, ?, ?, ?, ?)")
        .run(g, semana, clave, JSON.stringify(orden), Date.now());

const ponerBanco = (userId, total) => {
    dinero.asegurarCuenta(userId);
    db.prepare("UPDATE banco SET enMano = ?, saldo = 0 WHERE userId = ?").run(total, userId);
};

/** Siembra datos para que los seis usuarios salgan en todos los rankings en el orden a > b > c > d > e > f. */
function sembrarTodos(g, ids) {
    const valores = [600, 500, 400, 300, 200, 100];
    xp.ensureGuildDefaults(g);
    ids.forEach((id, i) => {
        const valor = valores[i];
        ponerBanco(id, valor);
        db.prepare("INSERT OR REPLACE INTO usuarios (id, nombre) VALUES (?, ?)").run(id, id);
        db.prepare(
            `INSERT OR REPLACE INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos, streak_dias, streak_max)
             VALUES (?, ?, 0, ?, 10, ?, 1, ?)`,
        ).run(g, id, valor, valor, valor);
        db.prepare("INSERT OR REPLACE INTO cripto_carteras (userId, cripto, cantidad) VALUES (?, 'TTCL', ?)").run(id, valor);
        for (let j = 0; j < 5; j++)
            db.prepare("INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', ?, 100, ?, '{}')").run(
                id,
                new Date(AHORA.getTime() - j * 3600 * 1000).toISOString(),
                valor / 5,
            );
        const logro = achievements.CATALOG[0];
        db.prepare(
            "INSERT OR REPLACE INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, ?, 1, ?)",
        ).run(g, id, logro.id, AHORA.getTime() - 100000);
        db.prepare("INSERT OR REPLACE INTO apuestas_resumen (user_id, beneficio, resueltas, ganadas, perdidas) VALUES (?, ?, 5, 4, 1)").run(
            id,
            valor,
        );
        db.prepare("INSERT OR REPLACE INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, ?, '2026-12-05', ?, 1)").run(
            g,
            id,
            valor,
        );
        db.prepare("INSERT OR REPLACE INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, ?, '2026-12-05', ?)").run(
            g,
            id,
            valor,
        );
    });
    patrimonioNeto.olvidar();
}

const ORDEN_VIEJO = ["c", "b", "a", "e", "d"]; // a ▲2, b =, c ▼2, d ▲1, e ▼1, f 🆕

function insertarFotoDeTodos(g, orden, sufijo = "") {
    const ids = orden.map((x) => `${g}-${x}${sufijo}`);
    for (const clave of rankingFotos.CLAVES) foto(g, SEMANA, clave, ids);
}

const vista = async (guild, viewer, tipo, page = 0) => rankings.buildRankings(guild, viewer, viewer, tipo, page);

beforeEach(() => {
    jest.useFakeTimers({ now: AHORA, doNotFake: ["setImmediate"] });
    db.prepare("DELETE FROM ranking_fotos").run();
    privacidad.fijar("oculta", false);
    patrimonioNeto.olvidar();
});

afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    global.fetch = async () => {
        throw new Error("fetch no permitido en tests");
    };
});

test("migración 122 crea la tabla de fotos semanales", () => {
    const bd = new Database(":memory:");
    expect(runMigrations(bd)).toBeGreaterThan(0);
    expect(bd.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'ranking_fotos'").get()).toBeTruthy();
    bd.prepare("INSERT INTO ranking_fotos (guildId, semana, ranking, orden, creada) VALUES ('g', '2026-12-07', 'nivel', '[]', 1)").run();
    expect(bd.prepare("SELECT orden FROM ranking_fotos").get().orden).toBe("[]");
    bd.close();
});

describe("foto semanal de rankings", () => {
    test("se guarda una sola vez por semana aunque se reinicie, no antes de las 10:00 del lunes y recupera la semana si el bot estaba apagado", async () => {
        const g = nuevoId("foto-once");
        const [a, b] = [`${g}-a`, `${g}-b`];
        sembrarTodos(g, [a, b]);
        const guild = guildDe(g, [a, b]);
        const client = { guilds: { cache: new Map([[g, guild]]) } };

        // Lunes antes de las 10:00 de Madrid: todavía no toca.
        expect(await rankingFotos.guardarSiToca(client, Date.parse("2026-12-21T08:59:00Z"))).toBe(0);
        expect(db.prepare("SELECT COUNT(*) AS n FROM ranking_fotos WHERE guildId = ?").get(g).n).toBe(0);

        // Lunes a las 10:00: una fila por ranking, también las vacías.
        const aLas10 = Date.parse("2026-12-21T09:00:00Z");
        expect(await rankingFotos.guardarSiToca(client, aLas10)).toBe(1);
        const filas = db.prepare("SELECT ranking, orden, creada FROM ranking_fotos WHERE guildId = ? ORDER BY ranking").all(g);
        expect(filas.map((f) => f.ranking)).toEqual([...rankingFotos.CLAVES].sort());
        expect(JSON.parse(filas.find((f) => f.ranking === "nivel").orden)).toEqual([a, b]);
        expect(JSON.parse(filas.find((f) => f.ranking === "riqueza").orden)).toEqual([a, b]);

        // Cambia la XP y se reinicia el bot: la foto de esa semana no se reemplaza.
        db.prepare("UPDATE xp_users SET xp_total = 9999 WHERE guildId = ? AND userId = ?").run(g, b);
        const clientReinicio = { guilds: { cache: new Map([[g, guildDe(g, [a, b])]]) } };
        expect(await rankingFotos.guardarSiToca(clientReinicio, aLas10 + 3600 * 1000)).toBe(0);
        expect(
            JSON.parse(
                db.prepare("SELECT orden FROM ranking_fotos WHERE guildId = ? AND semana = ? AND ranking = 'nivel'").get(g, "2026-12-21")
                    .orden,
            ),
        ).toEqual([a, b]);
        expect(db.prepare("SELECT COUNT(*) AS n FROM ranking_fotos WHERE guildId = ?").get(g).n).toBe(rankingFotos.CLAVES.length);

        // Si el bot estaba apagado el lunes, la toma al arrancar esa misma semana (clave del lunes).
        const g2 = nuevoId("foto-tarde");
        const guild2 = guildDe(g2, []);
        const client2 = { guilds: { cache: new Map([[g2, guild2]]) } };
        expect(await rankingFotos.guardarSiToca(client2, Date.parse("2026-12-23T12:00:00Z"))).toBe(1);
        expect(db.prepare("SELECT COUNT(*) AS n FROM ranking_fotos WHERE guildId = ? AND semana = '2026-12-21'").get(g2).n).toBe(
            rankingFotos.CLAVES.length,
        );
    });

    test("calcula sin pedir Discord por persona y guarda los rankings de dinero sin quien oculta su economía", async () => {
        const g = nuevoId("foto-priv");
        const [a, b, h] = [`${g}-a`, `${g}-b`, `${g}-h`];
        sembrarTodos(g, [a, b, h]);
        db.prepare("UPDATE banco SET enMano = 99999 WHERE userId = ?").run(h);
        privacidad.fijar(h, true);
        patrimonioNeto.olvidar();
        // Caché incompleto: una sola llamada en bloque, nunca una por persona.
        const cache = new Map();
        const guild = {
            id: g,
            name: "Servidor",
            memberCount: 3,
            members: {
                cache,
                fetch: jest.fn(async () => {
                    for (const id of [a, b, h]) cache.set(id, miembro(id));
                    return cache;
                }),
            },
            iconURL: () => null,
        };
        const client = { guilds: { cache: new Map([[g, guild]]) } };
        expect(await rankingFotos.guardarSiToca(client, Date.parse("2026-12-21T09:00:00Z"))).toBe(1);
        expect(guild.members.fetch).toHaveBeenCalledTimes(1);
        const orden = (clave) =>
            JSON.parse(
                db.prepare("SELECT orden FROM ranking_fotos WHERE guildId = ? AND semana = '2026-12-21' AND ranking = ?").get(g, clave)
                    .orden,
            );
        expect(orden("nivel")).toEqual([a, b, h]);
        for (const clave of ["riqueza", "patrimonio", "ttcl"]) expect(orden(clave)).toEqual([a, b]);
        expect(orden("casino")).toEqual([a, b, h]);
    });
});

describe("flechas en las pantallas de /perfil → 🏆 Rankings", () => {
    test("cada puesto visible lleva ▲ ▼ = o 🆕 en los rankings con una sola lista y en los dos bloques de Voz", async () => {
        const g = nuevoId("flechas");
        const ids = ["a", "b", "c", "d", "e", "f"].map((x) => `${g}-${x}`);
        sembrarTodos(g, ids);
        insertarFotoDeTodos(g, ORDEN_VIEJO);
        const guild = guildDe(g, ids);
        const [a, , , d, e, f] = ids;

        for (const tipo of ["nivel", "voz", "riqueza", "casino", "logros", "ttcl", "apuestas", "rachas", "mes", "patrimonio"]) {
            const payload = await vista(guild, a, tipo);
            const texto = textoV2(payload);
            const podio = metaDe(payload).podio;
            const esperado = [
                { userId: a, cambio: { tipo: "sube", n: 2 } },
                { userId: ids[1], cambio: { tipo: "igual" } },
                { userId: ids[2], cambio: { tipo: "baja", n: 2 } },
            ];
            const numeroBloques = tipo === "voz" ? podio.length : 1;
            expect({ tipo, bloques: numeroBloques }).toEqual({ tipo, bloques: tipo === "voz" ? 2 : 1 });
            for (const bloque of podio) expect(bloque.filas.map((f) => ({ userId: f.userId, cambio: f.cambio }))).toEqual(esperado);
            // En la lista (4.º en adelante): d sube 1, e baja 1 y f entra nuevo.
            if (tipo === "voz") {
                for (const valor of Object.values(bloques(payload)).filter((v) => v.includes(`${d}`))) {
                    expect(valor).toMatch(new RegExp(`${d}[^\\n]*▲1`));
                    expect(valor).toMatch(new RegExp(`${e}[^\\n]*▼1`));
                    expect(valor).toMatch(new RegExp(`${f}[^\\n]*🆕`));
                }
            } else {
                expect(texto).toMatch(new RegExp(`${d}[^\\n]*▲1`));
                expect(texto).toMatch(new RegExp(`${e}[^\\n]*▼1`));
                expect(texto).toMatch(new RegExp(`${f}[^\\n]*🆕`));
            }
            // Pulsar dos veces seguidas da lo mismo.
            expect(textoV2(await vista(guild, a, tipo))).toBe(texto);
        }
    });

    test("los dos bloques de Voz llevan sus flechas por separado y el respaldo sin imagen también", async () => {
        const g = nuevoId("voz");
        const ids = ["a", "b", "c", "d", "e", "f"].map((x) => `${g}-${x}`);
        sembrarTodos(g, ids);
        insertarFotoDeTodos(g, ORDEN_VIEJO);
        const guild = guildDe(g, ids);

        const payload = await vista(guild, ids[0], "voz");
        const b = bloques(payload);
        const mes = Object.entries(b).find(([k]) => k.startsWith("📅 Este mes"));
        expect(mes).toBeTruthy();
        expect(mes[1]).toContain("▲1");
        expect(mes[1]).toContain("▼1");
        expect(mes[1]).toContain("🆕");
        expect(b["⏱️ De siempre"]).toContain("▲1");
        expect(b["⏱️ De siempre"]).toContain("▼1");
        expect(b["⏱️ De siempre"]).toContain("🆕");
        expect(metaDe(payload).podio).toHaveLength(2);
        expect(metaDe(payload).podio[0].filas[0].cambio).toEqual({ tipo: "sube", n: 2 });
        expect(metaDe(payload).podio[1].filas[2].cambio).toEqual({ tipo: "baja", n: 2 });

        // Respaldo sin imagen: la misma lista completa con sus cambios.
        const respaldo = await metaDe(payload).sinImagen();
        const respaldoTexto = textoV2(respaldo);
        expect(respaldoTexto).toMatch(new RegExp(`${ids[0]}[^\\n]*▲2`));
        expect(respaldoTexto).toMatch(new RegExp(`${ids[3]}[^\\n]*▲1`));
        expect(respaldoTexto).toMatch(new RegExp(`${ids[5]}[^\\n]*🆕`));
    });

    test("sin foto anterior no se inventan cambios, y los rankings sin flechas no las enseñan ni con foto", async () => {
        const g = nuevoId("sin-foto");
        const ids = ["a", "b", "c", "d"].map((x) => `${g}-${x}`);
        sembrarTodos(g, ids);
        const guild = guildDe(g, ids);
        for (const tipo of ["nivel", "voz", "riqueza", "casino", "logros", "ttcl", "apuestas", "rachas", "mes", "patrimonio"]) {
            const payload = await vista(guild, ids[0], tipo);
            expect(textoV2(payload)).not.toMatch(/▲|▼|🆕/);
            for (const bloque of metaDe(payload)?.podio || []) {
                for (const fila of bloque.filas) expect(fila.cambio).toBeUndefined();
            }
        }
        // Con foto, Plex, Valoraciones, Esta semana y Semanas siguen sin flechas.
        insertarFotoDeTodos(g, ORDEN_VIEJO);
        for (const tipo of ["plex", "valoraciones", "semana", "semanas"]) {
            const payload = await vista(guild, ids[0], tipo);
            expect(textoV2(payload)).not.toMatch(/▲|▼|🆕/);
            expect(textoV2(payload)).not.toMatch(/ =/);
        }
        // Con una foto un mes anterior a la semana del ranking del mes, no pone flechas.
        jest.setSystemTime(new Date("2026-12-02T12:00:00Z"));
        db.prepare("DELETE FROM ranking_fotos").run();
        insertarFotoDeTodos(g, ORDEN_VIEJO); // la foto se guardó con la semana del 7, no la anterior
        const viejos = ["c", "b", "a", "e", "d"].map((x) => `${g}-${x}`);
        for (const clave of ["mes", "vozMes", "vozTotal", "nivel"]) foto(g, "2026-11-23", clave, viejos);
        const mes = await vista(guild, ids[0], "mes");
        expect(textoV2(mes)).not.toMatch(/▲|▼|🆕| =/);
        const voz = await vista(guild, ids[0], "voz");
        const bVoz = bloques(voz);
        const mesVoz = Object.entries(bVoz).find(([k]) => k.startsWith("📅 Este mes"));
        expect(mesVoz[1]).not.toMatch(/▲|▼|🆕| =/);
        expect(bVoz["⏱️ De siempre"]).toMatch(/▲|▼|🆕/);
        expect(metaDe(voz).podio[0].filas.every((f) => !f.cambio)).toBe(true);
        expect(metaDe(voz).podio[1].filas[0].cambio).toEqual({ tipo: "sube", n: 2 });
    });

    test("semana sin foto (hueco) no pone flechas aunque haya una foto más antigua", async () => {
        const g = nuevoId("hueco");
        const ids = ["a", "b", "c"].map((x) => `${g}-${x}`);
        sembrarTodos(g, ids);
        insertarFotoDeTodos(g, ORDEN_VIEJO);
        // Borra la foto de la semana inmediatamente anterior y deja solo una de hace dos semanas.
        db.prepare("DELETE FROM ranking_fotos WHERE semana = ?").run(SEMANA);
        for (const clave of rankingFotos.CLAVES) foto(g, "2026-11-30", clave, ids);
        const payload = await vista(guildDe(g, ids), ids[0], "nivel");
        expect(textoV2(payload)).not.toMatch(/▲|▼|🆕| =/);
        expect(metaDe(payload).podio[0].filas.every((f) => !f.cambio)).toBe(true);
    });

    test("empates: el orden de la foto y de la pantalla es estable", async () => {
        const g = nuevoId("empate");
        const [ta, tb] = [`${g}-ta`, `${g}-tb`];
        xp.ensureGuildDefaults(g);
        const guild = guildDe(g, [ta, tb]);
        // Se meten en orden inverso: el desempate por userId tiene que ser el mismo en la foto y en la pantalla.
        db.prepare("INSERT INTO xp_users (guildId, userId, xp_total, nivel) VALUES (?, ?, 500, 10)").run(g, tb);
        db.prepare("INSERT INTO xp_users (guildId, userId, xp_total, nivel) VALUES (?, ?, 500, 10)").run(g, ta);
        expect(xp.getTop(g, 10).map((r) => r.userId)).toEqual([ta, tb]);
        expect(await rankingFotos.guardarFoto(guild, { ahora: AHORA.getTime(), semana: SEMANA, presentes: new Set([ta, tb]) })).toBe(true);
        const payload = await vista(guild, ta, "nivel");
        const filas = metaDe(payload).podio[0].filas;
        expect(filas.map((f) => f.userId)).toEqual([ta, tb]);
        expect(filas.map((f) => f.cambio)).toEqual([{ tipo: "igual" }, { tipo: "igual" }]);
    });

    test("ranking vacío, con una o dos personas, y alguien que se va o se oculta después de la foto", async () => {
        // Vacío: no rompe y sin flechas.
        const gVacio = nuevoId("vacio");
        const guildVacio = guildDe(gVacio, []);
        insertarFotoDeTodos(gVacio, ORDEN_VIEJO);
        const vacio = await vista(guildVacio, "nadie", "nivel");
        expect(metaDe(vacio).tipo).toBe("cabecera");
        expect(textoV2(vacio)).not.toMatch(/▲|▼|🆕| =/);

        // Una persona nueva tras una foto vacía: 🆕 en su podio.
        const gUno = nuevoId("uno");
        const uno = `${gUno}-a`;
        sembrarTodos(gUno, [uno]);
        for (const clave of rankingFotos.CLAVES) foto(gUno, SEMANA, clave, []);
        const payloadUno = await vista(guildDe(gUno, [uno]), uno, "nivel");
        expect(metaDe(payloadUno).podio[0].filas).toEqual([{ userId: uno, valor: expect.any(String), cambio: { tipo: "nuevo" } }]);

        // Alguien que se va y alguien que se oculta después de la foto: los demás siguen con sus flechas y no hay huecos.
        const g = nuevoId("sale");
        const [a, b, c] = [`${g}-a`, `${g}-b`, `${g}-c`];
        sembrarTodos(g, [a, b, c]);
        db.prepare("UPDATE banco SET enMano = 900, saldo = 0 WHERE userId = ?").run(c);
        patrimonioNeto.olvidar();
        const guildTodos = guildDe(g, [a, b, c]);
        expect(await rankingFotos.guardarFoto(guildTodos, { ahora: AHORA.getTime(), semana: SEMANA, presentes: new Set([a, b, c]) })).toBe(
            true,
        );
        // b se va del servidor; c oculta su economía.
        privacidad.fijar(c, true);
        const guildSinB = guildDe(g, [a, c]);
        const riqueza = await vista(guildSinB, a, "riqueza");
        const texto = textoV2(riqueza);
        expect(texto).not.toContain(`<@${b}>`);
        expect(texto).not.toContain(`<@${c}>`);
        expect(metaDe(riqueza).podio[0].filas.map((f) => f.userId)).toEqual([a]);
        expect(metaDe(riqueza).podio[0].filas[0].cambio).toEqual({ tipo: "sube", n: 1 });
        // La propia persona oculta ve su puesto marcado como oculto, sin flechas inventadas.
        const propia = await vista(guildSinB, c, "riqueza");
        expect(textoV2(propia)).toContain("🙈 oculto para los demás");
        expect(textoV2(propia)).not.toMatch(/▲|▼|🆕/);
    });

    test("las flechas de la economía oculta no delatan a nadie oculto en la foto anterior", async () => {
        const g = nuevoId("no-delata");
        const [a, b, c, h] = [`${g}-a`, `${g}-b`, `${g}-c`, `${g}-h`];
        sembrarTodos(g, [a, b, c, h]);
        ponerBanco(h, 99999);
        privacidad.fijar(h, true);
        patrimonioNeto.olvidar();
        const guild = guildDe(g, [a, b, c, h]);
        // La foto real excluye a h; a, b y c quedan en ese orden.
        expect(await rankingFotos.guardarFoto(guild, { ahora: AHORA.getTime(), semana: SEMANA, presentes: new Set([a, b, c, h]) })).toBe(
            true,
        );
        const riqueza = await vista(guild, a, "riqueza");
        expect(textoV2(riqueza)).not.toContain(`<@${h}>`);
        expect(metaDe(riqueza).podio[0].filas.map((f) => [f.userId, f.cambio])).toEqual([
            [a, { tipo: "igual" }],
            [b, { tipo: "igual" }],
            [c, { tipo: "igual" }],
        ]);
        // Si h deja de ocultar, entra como nuevo sin destapar que estuvo oculto antes.
        privacidad.fijar(h, false);
        patrimonioNeto.olvidar();
        const tras = await vista(guild, a, "riqueza");
        const filas = metaDe(tras).podio[0].filas;
        expect(filas.map((f) => f.userId)).toEqual([h, a, b]);
        expect(filas[0].cambio).toEqual({ tipo: "nuevo" });
        expect(filas[1].cambio).toEqual({ tipo: "baja", n: 1 });
    });

    test("con empates y sin cambiar datos, la lista y «Tu puesto» de cada ranking salen con «=»", async () => {
        const g = nuevoId("empate-todos");
        const ids = Array.from({ length: 12 }, (_, i) => `${g}-${String(i).padStart(2, "0")}`);
        const guild = guildDe(g, ids);
        const presentes = new Set(ids);
        const ahora = AHORA.getTime();
        xp.ensureGuildDefaults(g);
        const logro = achievements.CATALOG[0].id;
        for (const id of ids) {
            ponerBanco(id, 1000);
            db.prepare("INSERT OR REPLACE INTO usuarios (id, nombre) VALUES (?, ?)").run(id, id);
            db.prepare(
                `INSERT OR REPLACE INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos, streak_dias, streak_max)
                 VALUES (?, ?, 0, 500, 10, 3600, 1, 10)`,
            ).run(g, id);
            db.prepare("INSERT OR REPLACE INTO cripto_carteras (userId, cripto, cantidad) VALUES (?, 'TTCL', 10)").run(id);
            for (let j = 0; j < 5; j++)
                db.prepare(
                    "INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', ?, 10, 10, '{}')",
                ).run(id, new Date(ahora - j * 3600 * 1000).toISOString());
            db.prepare(
                "INSERT OR REPLACE INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, ?, 1, ?)",
            ).run(g, id, logro, ahora - 100000);
            db.prepare(
                "INSERT OR REPLACE INTO apuestas_resumen (user_id, beneficio, resueltas, ganadas, perdidas) VALUES (?, 100, 5, 4, 1)",
            ).run(id);
            db.prepare("INSERT OR REPLACE INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, ?, '2026-12-05', 100, 1)").run(
                g,
                id,
            );
            db.prepare("INSERT OR REPLACE INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, ?, '2026-12-05', 3600)").run(
                g,
                id,
            );
        }
        patrimonioNeto.olvidar();
        expect(await rankingFotos.guardarFoto(guild, { ahora, semana: SEMANA })).toBe(true);
        for (const clave of rankingFotos.CLAVES) {
            expect({ clave, orden: rankingFotos.listaDe(g, clave, ahora, presentes) }).toEqual({ clave, orden: ids });
        }

        const viewer = ids[11];
        for (const tipo of ["nivel", "voz", "riqueza", "casino", "logros", "ttcl", "apuestas", "rachas", "mes", "patrimonio"]) {
            const payload = await vista(guild, viewer, tipo);
            const texto = textoV2(payload);
            expect({ tipo, flechas: texto.match(/▲|▼|🆕/g) || [] }).toEqual({ tipo, flechas: [] });
            const podio = metaDe(payload).podio;
            expect(podio).toHaveLength(tipo === "voz" ? 2 : 1);
            for (const bloque of podio) {
                expect(bloque.filas.map((f) => f.userId)).toEqual(ids.slice(0, 3));
                expect(bloque.filas.map((f) => f.cambio)).toEqual(bloque.filas.map(() => ({ tipo: "igual" })));
            }
            if (tipo === "voz") {
                const valores = Object.values(bloques(payload));
                expect(valores).toHaveLength(2);
                for (const valor of valores) {
                    expect(valor).toMatch(/4\.[^\n]* =/);
                    expect(valor).toMatch(/Tu puesto:[^\n]* =/);
                }
            } else {
                expect(texto).toMatch(/4\.[^\n]* =/);
                expect(texto).toMatch(/Tu puesto:[^\n]* =/);
            }
        }
    });

    test("páginas del ranking de nivel: cada página lleva la flecha de su puesto real y «Tu puesto» la suya", async () => {
        const g = nuevoId("paginas");
        const ids = Array.from({ length: 12 }, (_, i) => `${g}-${String(i + 1).padStart(2, "0")}`);
        xp.ensureGuildDefaults(g);
        const guild = guildDe(g, ids);
        ids.forEach((id, i) =>
            db.prepare("INSERT INTO xp_users (guildId, userId, xp_total, nivel) VALUES (?, ?, ?, 10)").run(g, id, 1200 - i * 10),
        );
        // Foto de ayer con el orden inverso: los doce suben o bajan.
        const inverso = [...ids].reverse();
        for (const clave of rankingFotos.CLAVES) foto(g, SEMANA, clave, inverso);
        const p0 = await vista(guild, ids[11], "nivel", 0);
        // 12.º ahora era 1.º en la foto: baja 11; la página 1 lleva las posiciones 11 y 12.
        const p1 = await vista(guild, ids[11], "nivel", 1);
        const texto1 = textoV2(p1);
        expect(texto1).toMatch(new RegExp(`${ids[10]}[^\\n]*▼9`));
        expect(texto1).toMatch(new RegExp(`${ids[11]}[^\\n]*▼11`));
        expect(texto1).not.toContain("Tu puesto");
        // Un 13.º que no está en la foto y no sale en la página 0: su «Tu puesto» sale nuevo; en la página 1 sale como 13.º.
        const fuera = `${g}-13`;
        db.prepare("INSERT INTO xp_users (guildId, userId, xp_total, nivel) VALUES (?, ?, 100, 1)").run(g, fuera);
        const guildFuera = guildDe(g, [...ids, fuera]);
        const p0Fuera = await vista(guildFuera, fuera, "nivel", 0);
        expect(textoV2(p0Fuera)).toContain("👤 Tu puesto: **#13**");
        expect(textoV2(p0Fuera)).toMatch(/👤 Tu puesto:[^\n]*🆕/);
        const p1Fuera = await vista(guildFuera, fuera, "nivel", 1);
        expect(textoV2(p1Fuera)).toMatch(new RegExp(`${fuera}[^\\n]*🆕`));
        // La página 1 no lleva podio; la 0 sí.
        expect(metaDe(p0).podio).toBeTruthy();
        expect(metaDe(p1).tipo).toBe("cabecera");
    });
});

describe("podio dibujado con cambios", () => {
    test("el cambio entra en la caché y en la animación; el último fotograma es igual a la imagen fija", async () => {
        const g = nuevoId("podio-cambios");
        const ids = ["a", "b", "c", "d"].map((x) => `${g}-${x}`);
        sembrarTodos(g, ids);
        insertarFotoDeTodos(g, ORDEN_VIEJO);
        const guild = guildDe(g, ids);
        const payload = await vista(guild, ids[0], "nivel");
        const meta = metaDe(payload);
        expect(meta.datos.bloques[0].filas[0].cambio).toEqual({ tipo: "sube", n: 2 });
        const ctx = { guild, user: { id: ids[0] }, message: null };
        const prep = await meta.preparar(ctx);
        expect(prep.datos.bloques[0].filas.map((f) => f.cambio)).toEqual([
            { tipo: "sube", n: 2 },
            { tipo: "igual" },
            { tipo: "baja", n: 2 },
        ]);
        expect(prep.dibujo.bloques[0].filas[0].cambio).toEqual({ tipo: "sube", n: 2 });

        // El SVG pinta formas y texto propios (no emojis) y la animación los deja para el final, cuando ya ha subido la barra.
        const fija = perfilDibujo.dibujarPodio(prep.dibujo);
        expect(fija).toContain("<polygon");
        expect(fija).toContain(">2</text>");
        expect(fija).toContain('fill="#2ecc71"');
        expect(fija).toContain('fill="#e74c3c"');
        expect(fija).toContain(">2</text>");
        expect(fija).not.toMatch(/[\u{1F000}-\u{1FAFF}▲▼]/u);
        const plan = perfilDibujo.planDe("podio");
        expect(perfilDibujo.dibujarPodio(prep.dibujo, { tiempoMs: plan.at(-1).t })).toBe(fija);
        const inicio = perfilDibujo.dibujarPodio(prep.dibujo, { tiempoMs: 0 });
        expect(inicio).not.toContain('fill="#2ecc71"');
        expect(inicio).not.toContain('fill="#e74c3c"');

        // Un cambio distinto cambia la clave de caché (y el dibujo).
        const otroDatos = JSON.parse(JSON.stringify(meta.datos));
        otroDatos.bloques[0].filas[0].cambio = { tipo: "igual" };
        expect(nombreDeImagen("perfil-podio", meta.datos)).not.toBe(nombreDeImagen("perfil-podio", otroDatos));
        expect(
            perfilDibujo.dibujarPodio({ bloques: [{ filas: [{ nombre: "Nuevo", valor: "1 XP", cambio: { tipo: "nuevo" } }] }] }),
        ).toContain("NUEVO");
    });
});
