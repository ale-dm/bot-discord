// 📅 Resumen mensual de actividad por DM (#697): datos del mes anterior (mensajes, XP, voz y logros), envío privado
// el día 1 desde las 10:00 de Madrid, una sola vez por persona y mes, y apagable en /avisos. BD en memoria, sin Discord.
const db = require("../src/core/db");
const avisosDm = require("../src/systems/avisosDm");
const resumenMensual = require("../src/systems/resumenMensual");
const envios = require("../src/discord/envios/resumenMensual");
const { handleMessageXp } = require("../src/systems/xp/actividad");

let n = 0;
const nuevoGuild = () => `g-resumen-mensual-${++n}`;
const msg = (g, userId) => ({
    content: "hola",
    channelId: "canal",
    author: { id: userId, bot: false },
    member: { id: userId },
    guild: { id: g, members: { fetch: async () => null } },
});

beforeEach(() => db.prepare("DELETE FROM preferencias_dm").run());

test("el mes anterior y cuándo toca enviar, en hora de Madrid", () => {
    expect(resumenMensual.mesAnterior(Date.parse("2026-12-01T09:00:00Z"))).toEqual({
        mes: "2026-11",
        inicio: "2026-11-01",
        fin: "2026-11-30",
        etiqueta: "noviembre de 2026",
    });
    expect(resumenMensual.mesAnterior(Date.parse("2027-01-01T09:00:00Z")).mes).toBe("2026-12");
    const diciembre = Date.parse("2026-12-01T09:00:00Z"); // 10:00 en Madrid
    expect(resumenMensual.mesSiToca(diciembre).mes).toBe("2026-11");
    expect(resumenMensual.mesSiToca(Date.parse("2026-12-01T08:59:00Z"))).toBeNull();
    expect(resumenMensual.mesSiToca(Date.parse("2026-12-02T10:00:00Z"))).toBeNull();
});

test("el resumen de una persona solo cuenta su mes y sus datos", () => {
    const g = nuevoGuild();
    const mes = resumenMensual.mesAnterior(Date.parse("2026-12-01T09:00:00Z"));
    const dia = db.prepare("INSERT INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, ?, ?, ?, ?)");
    dia.run(g, "u", "2026-11-05", 100, 3);
    dia.run(g, "u", "2026-11-20", 50, 2);
    dia.run(g, "u", "2026-12-01", 999, 99);
    dia.run(g, "otro", "2026-11-05", 500, 50);
    const voz = db.prepare("INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, ?, ?, ?)");
    voz.run(g, "u", "2026-11-10", 3600);
    voz.run(g, "u", "2026-12-10", 7200);
    const logro = db.prepare(
        "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, ?, 1, ?)",
    );
    logro.run(g, "u", "primer_mensaje", Date.parse("2026-11-15T12:00:00Z"));
    logro.run(g, "u", "charlatan_100", Date.parse("2026-11-16T12:00:00Z"));
    logro.run(g, "u", "veterano_1000", Date.parse("2026-12-02T12:00:00Z"));

    const r = resumenMensual.resumen(g, "u", mes);
    expect(r).toMatchObject({ mes: "2026-11", etiqueta: "noviembre de 2026", mensajes: 5, xp: 150, vozSegundos: 3600, logros: 2 });
    expect(resumenMensual.candidatos(g, mes).sort()).toEqual(["otro", "u"]);
    expect(resumenMensual.candidatos(g, { ...mes, mes: "2026-10", inicio: "2026-10-01", fin: "2026-10-31" })).toEqual([]);
    const texto = resumenMensual.mensaje(r);
    expect(texto).toContain("noviembre de 2026");
    expect(texto).toContain("Mensajes: **5**");
    expect(texto).toContain("XP ganada: **150**");
    expect(texto).toContain("Voz: **1,0 h**");
    expect(texto).toContain("Logros conseguidos: **2**");
    expect(texto).toContain("Mensajes y voz se cuentan desde el 05/11");
    expect(texto).toContain("/perfil");
    expect(texto).toContain("Mis ajustes");
});

test("el aviso ignora días con solo XP y usa el primer día de mensajes y voz", () => {
    const g = nuevoGuild();
    const mes = resumenMensual.mesAnterior(Date.parse("2027-01-01T09:00:00Z"));
    const dia = db.prepare("INSERT INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, 'u', ?, ?, ?)");
    dia.run(g, "2026-12-02", 100, 0); // solo XP: no fija el inicio del aviso
    dia.run(g, "2026-12-16", 50, 2);
    db.prepare("INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, 'u', '2026-12-16', 3600)").run(g);

    const r = resumenMensual.resumen(g, "u", mes);
    expect(r.desde).toBe("2026-12-16");
    const texto = resumenMensual.mensaje(r);
    expect(texto).toContain("Mensajes y voz se cuentan desde el 16/12.");
    expect(texto).not.toContain("02/12");
});

test("un mes posterior que empieza sin actividad no muestra el aviso si el inicio fue en otro mes", () => {
    const g = nuevoGuild();
    const dia = db.prepare("INSERT INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, 'u', ?, ?, ?)");
    dia.run(g, "2026-12-16", 50, 2);
    db.prepare("INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, 'u', '2026-12-16', 3600)").run(g);
    dia.run(g, "2027-01-05", 70, 4); // enero empieza sin actividad el día 1, pero el inicio global fue en diciembre

    const r = resumenMensual.resumen(g, "u", resumenMensual.mesAnterior(Date.parse("2027-02-01T09:00:00Z")));
    expect(r.desde).toBe("2026-12-16");
    const texto = resumenMensual.mensaje(r);
    expect(texto).toContain("Mensajes: **4**");
    expect(texto).not.toContain("Mensajes y voz se cuentan desde");
});

test("si los datos del mes empiezan el día 1 no dice «desde el»", () => {
    const g = nuevoGuild();
    const mes = resumenMensual.mesAnterior(Date.parse("2026-12-01T09:00:00Z"));
    db.prepare("INSERT INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, 'u', '2026-11-01', 50, 1)").run(g);
    const texto = resumenMensual.mensaje(resumenMensual.resumen(g, "u", mes));
    expect(texto).toContain("Mensajes: **1**");
    expect(texto).not.toContain("desde el");
});

test("envía un DM privado una sola vez el día 1, respeta /avisos y no manda a quien no tuvo actividad", async () => {
    const g = nuevoGuild();
    const g2 = nuevoGuild();
    const dia = db.prepare("INSERT INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, ?, ?, ?, ?)");
    dia.run(g, "activo", "2026-11-05", 10, 2);
    dia.run(g, "apagado", "2026-11-05", 10, 2);
    dia.run(g, "diciembre", "2026-12-01", 10, 2);
    dia.run(g2, "otro", "2026-11-05", 5, 1);
    avisosDm.fijar("apagado", "resumen_mensual", false);

    const enviados = new Map();
    const client = {
        guilds: {
            cache: new Map([
                [g, { id: g }],
                [g2, { id: g2 }],
            ]),
        },
        users: {
            fetch: async (id) => ({
                send: async (payload) => enviados.set(id, [...(enviados.get(id) || []), payload]),
            }),
        },
    };
    const ahora = Date.parse("2026-12-01T09:00:00Z");
    expect(await envios.enviarSiToca(client, ahora)).toBe(2);
    expect(enviados.get("activo")[0].content).toContain("Mensajes: **2**");
    expect(enviados.get("activo")[0].allowedMentions).toEqual({ parse: [] });
    expect(enviados.has("apagado")).toBe(false);
    expect(enviados.has("diciembre")).toBe(false);
    expect(enviados.has("otro")).toBe(true);
    expect(resumenMensual.yaEnviado(g, "activo", resumenMensual.mesAnterior(ahora))).toBe(true);

    expect(await envios.enviarSiToca(client, ahora)).toBe(0);
    expect(enviados.get("activo")).toHaveLength(1);
    expect(await envios.enviarSiToca(client, Date.parse("2026-12-01T08:00:00Z"))).toBe(0);
});

test("cuenta todos los mensajes de personas en canales no ignorados, aunque estén en cooldown, sin cambiar la XP", async () => {
    const g = nuevoGuild();
    const config = require("../src/systems/xp/config");
    const fila = () => db.prepare("SELECT xp, mensajes FROM xp_diaria WHERE guildId = ? AND userId = 'u'").get(g);
    const total = () => db.prepare("SELECT xp_total FROM xp_users WHERE guildId = ? AND userId = 'u'").get(g).xp_total;

    await handleMessageXp(msg(g, "u"));
    const primera = fila();
    expect(primera.mensajes).toBe(1);
    expect(primera.xp).toBeGreaterThan(0);
    const xpTotal = total();

    // En cooldown no da XP, pero el mensaje cuenta igualmente.
    await handleMessageXp(msg(g, "u"));
    expect(fila().mensajes).toBe(2);
    expect(fila().xp).toBe(primera.xp);
    expect(total()).toBe(xpTotal);

    // Canal ignorado, bot y otra persona sin contar el primero.
    config.addIgnoredChannel(g, "ignorado", "");
    await handleMessageXp({ ...msg(g, "u"), channelId: "ignorado" });
    await handleMessageXp({ ...msg(g, "u"), author: { id: "bot", bot: true } });
    expect(fila().mensajes).toBe(2);
    expect(db.prepare("SELECT COUNT(*) AS n FROM xp_diaria WHERE guildId = ? AND userId = 'bot'").get(g).n).toBe(0);
});
