// 💰 Premios automáticos (#961): logros, encargos y niveles del pase se cobran solos al conseguirlos; ningún pago se
// repite; si el pago falla no queda marcado; y el pago atrasado coincide con el simulacro de solo lectura.
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { execFileSync } = require("child_process");
const Database = require("better-sqlite3");
const { runMigrations } = require("../src/core/migrations");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const impuestos = require("../src/systems/impuestos");
const tramos = require("../src/systems/impuestos/tramos");
const guildSettings = require("../src/systems/guildSettings");
const achievements = require("../src/systems/achievementsSystem");
const encargos = require("../src/systems/encargos");
const pase = require("../src/systems/pase/pase");
const calculo = require("../src/systems/premios/calculo");
const cobros = require("../src/systems/premios/cobros");

const AHORA = Date.UTC(2026, 10, 4, 12, 0); // miércoles 4 de noviembre de 2026, temporada 2 del pase
let n = 0;
const nuevo = (p) => `${p}-${++n}`;
const logroDe = (guildId, id) => achievements.getById(id, guildId);
const plan = (ahora = AHORA) => calculo.planificar(db, { ahora, logroDe });
const efectivo = (u) => dinero.cuenta(u).efectivo;
const movimiento = (u, filtro) =>
    db.prepare(`SELECT cantidad FROM historial WHERE userId = ? AND descripcion LIKE ? ORDER BY rowid DESC`).all(u, `%${filtro}%`);

describe("cobro automático al conseguir el premio", () => {
    afterEach(() => jest.restoreAllMocks());

    test("un logro recién completado se cobra solo, una vez, con su impuesto y sin disparar otros logros", async () => {
        const [G, U] = [nuevo("g"), nuevo("u")];
        guildSettings.setSetting(G, "pase.activo", false); // sin el nivel 1 del pase de regalo por la XP del logro
        const antes = efectivo(U);
        await achievements.applyEvent(G, U, "casino_bet", 50);
        const logro = achievements.listUserAchievements(G, U).find((a) => a.id === "casino_primera");
        expect(logro).toMatchObject({ completed: true, claimable: false });
        const impuesto = Math.floor(150 * 0.05);
        expect(efectivo(U)).toBe(antes + 150 - impuesto);
        expect(movimiento(U, "Primera Apuesta")[0].cantidad).toBe(150);
        expect(movimiento(U, "Impuesto sobre 🏅 Logros")[0].cantidad).toBe(-impuesto);
        expect(
            db
                .prepare("SELECT COUNT(*) AS n FROM achievements_progress WHERE guildId = ? AND userId = ? AND completedAt IS NOT NULL")
                .get(G, U).n,
        ).toBe(1);
        await achievements.applyEvent(G, U, "casino_bet", 1);
        expect(efectivo(U)).toBe(antes + 150 - impuesto);
        expect(achievements.claimAchievement(G, U, "casino_primera")).toMatchObject({ ok: false, msg: "Ese logro ya fue reclamado." });
        expect(movimiento(U, "Primera Apuesta")).toHaveLength(1);
    });

    test("si falla el pago de un logro, queda completado y sin cobrar", async () => {
        const [G, U] = [nuevo("g"), nuevo("u")];
        guildSettings.setSetting(G, "pase.activo", false);
        const antes = efectivo(U);
        const fallo = jest.spyOn(dinero, "pagarConImpuesto").mockImplementationOnce(() => {
            throw new Error("sin efectivo");
        });
        const desbloqueados = await achievements.applyEvent(G, U, "message_count", 1);
        expect(desbloqueados.map((a) => a.id)).toContain("primer_mensaje");
        const fila = db
            .prepare(
                "SELECT completedAt, claimedAt FROM achievements_progress WHERE guildId = ? AND userId = ? AND achievementId = 'primer_mensaje'",
            )
            .get(G, U);
        expect(fila.completedAt).toEqual(expect.any(Number));
        expect(fila.claimedAt).toBeNull();
        expect(efectivo(U)).toBe(antes);
        fallo.mockRestore();
        expect(achievements.claimAchievement(G, U, "primer_mensaje")).toMatchObject({ ok: true, reward: 100 });
        expect(efectivo(U)).toBe(antes + 100 - Math.floor(100 * 0.05));
    });

    test("un encargo completado se cobra solo, una vez, y si falla queda sin marcar", () => {
        const [G, U] = [nuevo("g"), nuevo("u")];
        const e = encargos.deLaSemana(G, U, AHORA).encargos[0];
        const antes = efectivo(U);
        encargos.registrar(G, U, e.categoria, e.meta, AHORA);
        const impuesto = Math.floor(e.recompensa * 0.05);
        expect(efectivo(U)).toBe(antes + e.recompensa - impuesto);
        expect(
            db
                .prepare("SELECT reclamado_en FROM encargos WHERE guildId = ? AND userId = ? AND semana = ? AND slot = ?")
                .get(G, U, e.semana || calculo.semanaDe(AHORA), e.slot).reclamado_en,
        ).toBe(AHORA);
        encargos.registrar(G, U, e.categoria, 10, AHORA);
        expect(efectivo(U)).toBe(antes + e.recompensa - impuesto);

        const [G2, U2] = [nuevo("g"), nuevo("u")];
        const e2 = encargos.deLaSemana(G2, U2, AHORA).encargos[0];
        const antes2 = efectivo(U2);
        const fallo = jest.spyOn(dinero, "pagarConImpuesto").mockImplementationOnce(() => {
            throw new Error("fallo");
        });
        expect(encargos.registrar(G2, U2, e2.categoria, e2.meta, AHORA)).toBe(1);
        const fila = db
            .prepare("SELECT completado_en, reclamado_en FROM encargos WHERE guildId = ? AND userId = ? AND semana = ? AND slot = ?")
            .get(G2, U2, calculo.semanaDe(AHORA), e2.slot);
        expect(fila.completado_en).toBe(AHORA);
        expect(fila.reclamado_en).toBeNull();
        expect(efectivo(U2)).toBe(antes2);
        fallo.mockRestore();
        expect(encargos.reclamar(G2, U2, e2.slot, AHORA).ok).toBe(true);
        expect(efectivo(U2)).toBeGreaterThan(antes2);
    });

    test("un nivel del pase se cobra al subir, entrega su objeto y si falla queda sin marcar", () => {
        const [G, U] = [nuevo("g"), nuevo("u")];
        const objeto = Number(
            db.prepare("INSERT INTO objeto (nombre, descripcion, tipo) VALUES (?, 'x', 'coleccionable')").run(`Objeto ${U}`)
                .lastInsertRowid,
        );
        guildSettings.setSetting(G, "pase.objetos", JSON.stringify({ 1: objeto }));
        const antes = efectivo(U);
        pase.registrar(G, U, "tienda", 1, AHORA);
        expect(efectivo(U)).toBe(antes + 80);
        expect(pase.estado(G, U, AHORA).pendientes).toEqual([]);
        expect(db.prepare("SELECT COUNT(*) AS n FROM inventario WHERE userId = ? AND itemId = ?").get(U, objeto).n).toBe(1);
        expect(movimiento(U, "Pase de batalla")[0].cantidad).toBe(80);
        pase.registrar(G, U, "tienda", 1, AHORA);
        expect(movimiento(U, "Pase de batalla")).toHaveLength(1);

        const [G2, U2] = [nuevo("g"), nuevo("u")];
        const antes2 = efectivo(U2);
        const fallo = jest.spyOn(dinero, "pagarSinImpuesto").mockImplementationOnce(() => {
            throw new Error("fallo");
        });
        pase.registrar(G2, U2, "tienda", 1, AHORA);
        expect(efectivo(U2)).toBe(antes2);
        expect(db.prepare("SELECT COUNT(*) AS n FROM pase_recompensas WHERE guildId = ? AND userId = ?").get(G2, U2).n).toBe(0);
        expect(db.prepare("SELECT xp FROM pase_progreso WHERE guildId = ? AND userId = ?").get(G2, U2).xp).toBeGreaterThan(0);
        fallo.mockRestore();
        expect(pase.reclamar(G2, U2, AHORA)).toMatchObject({ ok: true, monedas: 80, niveles: [1] });
    });
});

/** Crea datos "de antes del cambio": logros completados sin cobrar, un encargo de esta semana y otro de la pasada, y niveles del pase. */
function crearAtrasados(ahora) {
    const G = nuevo("g-atr");
    const U = nuevo("u-atr");
    const [U2, U3, U4] = [nuevo("u-atr"), nuevo("u-atr"), nuevo("u-atr")];
    impuestos.anadirRegla(G, { base: "ingreso", tipoMovimiento: null, porcentaje: 5, destino: "bote" });
    impuestos.anadirRegla(G, { base: "ingreso", tipoMovimiento: "logro", porcentaje: 10, destino: "bote" });
    const insertarLogro = db.prepare(
        "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt, claimedAt, importado) VALUES (?, ?, ?, 1, 1, ?, ?)",
    );
    insertarLogro.run(G, U, "primer_mensaje", null, 0);
    insertarLogro.run(G, U, "charlatan_100", 2, 0); // ya cobrado antes
    insertarLogro.run(G, U, "plex_pelis_1", null, 1); // importado: 100 × 50 %
    const semana = calculo.semanaDe(ahora);
    const e = encargos.deLaSemana(G, U, ahora).encargos[0];
    db.prepare("UPDATE encargos SET progreso = meta, completado_en = 1 WHERE guildId = ? AND userId = ? AND semana = ? AND slot = ?").run(
        G,
        U,
        semana,
        e.slot,
    );
    db.prepare(
        `INSERT INTO encargos (guildId, userId, semana, slot, encargo, categoria, dificultad, meta, recompensa, progreso, completado_en, reclamado_en)
         VALUES (?, ?, '2026-10-26', 0, 'casino_gana', 'casino_gana', 'facil', 300, 100, 300, 1, NULL)`,
    ).run(G, U);
    const temporada = calculo.temporadaDe(ahora);
    const insertarXp = db.prepare("INSERT INTO pase_progreso (guildId, temporada, userId, xp) VALUES (?, ?, ?, ?)");
    insertarXp.run(G, temporada, U2, 300); // nivel 2: niveles 1 y 2
    insertarXp.run(G, temporada, U3, 300); // nivel 2, con el 1 ya cobrado
    db.prepare("INSERT INTO pase_recompensas (guildId, temporada, userId, nivel, cobrado_en) VALUES (?, ?, ?, 1, 2)").run(G, temporada, U3);
    insertarXp.run(G, temporada - 1, U4, 1000); // temporada cerrada: no se paga
    const objeto = Number(
        db.prepare("INSERT INTO objeto (nombre, descripcion, tipo) VALUES (?, 'x', 'coleccionable')").run(`Reliquia ${G}`).lastInsertRowid,
    );
    guildSettings.setSetting(G, "pase.objetos", JSON.stringify({ 1: objeto }));
    const GInactivo = nuevo("g-atr-off");
    guildSettings.setSetting(GInactivo, "pase.activo", false);
    insertarXp.run(GInactivo, temporada, nuevo("u-atr"), 1000);
    return { G, U, U2, U3, U4, GInactivo, semana, temporada, objeto, encargo: e };
}

describe("pago atrasado y simulacro", () => {
    afterEach(() => jest.restoreAllMocks());

    test("el plan de premios reparte los tramos igual que impuestos", () => {
        const G = nuevo("g-tramos");
        const regla = impuestos.anadirRegla(G, { base: "ingreso", tipoMovimiento: "logro", porcentaje: 10, destino: "bote" });
        tramos.ponerTramo(G, regla.id, 1000, 50);
        expect(impuestos.calcularImpuesto(G, "logro", 2000).impuesto).toBe(600);
        const ctx = calculo.crearContexto(db, AHORA);
        expect(calculo.impuestoDe(ctx, G, "logro", 2000)).toEqual({ impuesto: 600, destino: "bote" });
    });

    test("el simulacro no escribe y el pago real da el mismo total, una sola vez e idempotente", () => {
        const d = crearAtrasados(AHORA);
        const usuarios = [d.U, d.U2, d.U3, d.U4];
        const antes = Object.fromEntries(usuarios.map((u) => [u, efectivo(u)]));
        const resumen = calculo.resumenPlan(plan());
        expect(resumen.desglose.logros).toMatchObject({ pagos: 2, bruto: 150, impuestos: 15, neto: 135 });
        expect(resumen.desglose.encargos).toMatchObject({ pagos: 1, bruto: d.encargo.recompensa });
        // Del pase: U2 cobra niveles 1 y 2 (200) y U3 solo el 2 (120); la temporada cerrada y el pase inactivo no.
        expect(resumen.desglose.pase).toMatchObject({ pagos: 2, niveles: 3, bruto: 320, impuestos: 0, neto: 320 });
        expect(resumen.objetos).toEqual([{ id: d.objeto, nombre: expect.stringContaining("Reliquia"), cantidad: 1 }]);
        // Nada se ha tocado aún.
        expect(
            db.prepare("SELECT claimedAt FROM achievements_progress WHERE guildId = ? AND achievementId = 'primer_mensaje'").get(d.G)
                .claimedAt,
        ).toBeNull();
        expect(efectivo(d.U)).toBe(antes[d.U]);

        const r = cobros.pagarPendientes(AHORA);
        expect(r.pagados).toBe(5);
        expect(r.resumen).toEqual(resumen);
        const despues = usuarios.reduce((s, u) => s + efectivo(u), 0);
        const antesTotal = usuarios.reduce((s, u) => s + antes[u], 0);
        expect(despues - antesTotal).toBe(resumen.neto);
        // Marcas: logros cobrados, encargo de esta semana cobrado y el de la semana pasada no; temporada cerrada sin tocar.
        expect(
            db.prepare("SELECT claimedAt FROM achievements_progress WHERE guildId = ? AND achievementId = 'primer_mensaje'").get(d.G)
                .claimedAt,
        ).not.toBeNull();
        expect(
            db.prepare("SELECT claimedAt FROM achievements_progress WHERE guildId = ? AND achievementId = 'plex_pelis_1'").get(d.G)
                .claimedAt,
        ).not.toBeNull();
        expect(
            db.prepare("SELECT reclamado_en FROM encargos WHERE guildId = ? AND userId = ? AND semana = '2026-10-26'").get(d.G, d.U)
                .reclamado_en,
        ).toBeNull();
        expect(
            db
                .prepare("SELECT reclamado_en FROM encargos WHERE guildId = ? AND userId = ? AND semana = ? AND slot = ?")
                .get(d.G, d.U, d.semana, d.encargo.slot).reclamado_en,
        ).not.toBeNull();
        expect(
            db
                .prepare("SELECT COUNT(*) AS n FROM pase_recompensas WHERE guildId = ? AND userId = ? AND temporada = ?")
                .get(d.G, d.U4, d.temporada - 1).n,
        ).toBe(0);
        expect(db.prepare("SELECT COUNT(*) AS n FROM pase_recompensas WHERE guildId = ?").get(d.GInactivo).n).toBe(0);
        expect(db.prepare("SELECT COUNT(*) AS n FROM inventario WHERE userId = ? AND itemId = ?").get(d.U2, d.objeto).n).toBe(1);

        // Segundo arranque: ya no queda nada y no se paga dos veces.
        expect(calculo.resumenPlan(plan()).pagos).toBe(0);
        const otraVez = cobros.pagarPendientes(AHORA);
        expect(otraVez.pagados).toBe(0);
        expect(usuarios.reduce((s, u) => s + efectivo(u), 0) - antesTotal).toBe(resumen.neto);
    });

    test("si el bot se reinicia a medias del pago atrasado, lo cobrado no se repite", () => {
        const d = crearAtrasados(AHORA);
        const usuarios = [d.U, d.U2, d.U3, d.U4];
        const antesTotal = usuarios.reduce((s, u) => s + efectivo(u), 0);
        const total = calculo.resumenPlan(plan()).neto;
        // Se paga a mano un logro antes de que el arranque termine (simula el reinicio).
        expect(achievements.claimAchievement(d.G, d.U, "primer_mensaje").ok).toBe(true);
        cobros.pagarPendientes(AHORA);
        expect(usuarios.reduce((s, u) => s + efectivo(u), 0) - antesTotal).toBe(total);
        cobros.pagarPendientes(AHORA);
        expect(usuarios.reduce((s, u) => s + efectivo(u), 0) - antesTotal).toBe(total);
    });

    test("no paga logros de categorías desactivadas (hoy no salían para reclamar)", () => {
        const G = nuevo("g-atr-off-cat");
        const U = nuevo("u-atr-off-cat");
        guildSettings.setSetting(G, "logros.disabled_categories", "social");
        db.prepare(
            "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, 'primer_mensaje', 1, 1), (?, ?, 'casino_primera', 1, 1)",
        ).run(G, U, G, U);
        const r = calculo.resumenPlan(plan());
        expect(r.desglose.logros).toMatchObject({ pagos: 1, bruto: 150 });
        cobros.pagarPendientes(AHORA);
        expect(
            db
                .prepare(
                    "SELECT claimedAt FROM achievements_progress WHERE guildId = ? AND userId = ? AND achievementId = 'primer_mensaje'",
                )
                .get(G, U).claimedAt,
        ).toBeNull();
        expect(
            db
                .prepare(
                    "SELECT claimedAt FROM achievements_progress WHERE guildId = ? AND userId = ? AND achievementId = 'casino_primera'",
                )
                .get(G, U).claimedAt,
        ).not.toBeNull();
    });

    test("el script de simulacro abre la BD en solo lectura, no la cambia y da el mismo resumen", () => {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), "duende-premios-test-"));
        const ruta = path.join(dir, "banco.db");
        const bd = new Database(ruta);
        runMigrations(bd);
        const U = "u-script";
        bd.prepare(
            "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES ('g-script', ?, 'primer_mensaje', 1, 1)",
        ).run(U);
        const semana = calculo.semanaDe(AHORA);
        bd.prepare(
            `INSERT INTO encargos (guildId, userId, semana, slot, encargo, categoria, dificultad, meta, recompensa, progreso, completado_en)
             VALUES ('g-script', ?, ?, 0, 'robo', 'robo', 'facil', 1, 100, 1, 1)`,
        ).run(U, semana);
        const temporada = calculo.temporadaDe(AHORA);
        bd.prepare("INSERT INTO pase_progreso (guildId, temporada, userId, xp) VALUES ('g-script', ?, ?, 300)").run(temporada, U);
        bd.close();
        const hash = () => crypto.createHash("sha256").update(fs.readFileSync(ruta)).digest("hex");
        const antesHash = hash();
        const salida = execFileSync(
            process.execPath,
            [path.join(__dirname, "..", "scripts", "premios-pendientes.js"), "--bd", ruta, "--json", "--ahora", String(AHORA)],
            { encoding: "utf8" },
        );
        const r = JSON.parse(salida);
        expect(hash()).toBe(antesHash);
        expect(r).toMatchObject({ personas: 1, pagos: 3, bruto: 100 + 100 + 200, impuestos: 5 + 5 + 0, neto: 190 + 200 });
        const comprobar = new Database(ruta, { readonly: true });
        expect(comprobar.prepare("SELECT claimedAt FROM achievements_progress").get().claimedAt).toBeNull();
        expect(comprobar.prepare("SELECT reclamado_en FROM encargos").get().reclamado_en).toBeNull();
        expect(comprobar.prepare("SELECT COUNT(*) AS n FROM pase_recompensas").get().n).toBe(0);
        comprobar.close();
    });
});
