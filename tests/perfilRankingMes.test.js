// /perfil → 🏆 Rankings → 📆 XP del mes (#996): suma `xp_diaria` del mes natural en hora de Madrid, sin las filas
// que solo tienen mensajes y sin quien ya no está en el servidor. BD en memoria, sin Discord ni red.
const db = require("../src/core/db");
const rankings = require("../src/paneles/perfil/rankings");
const xp = require("../src/systems/xpSystem");
const perfilCmd = require("../src/commands/progresion/perfil");
const { FLAG_V2 } = require("../src/paneles/v2");
const { metaDe } = require("../src/paneles/perfil/imagenBase");
const { texto: textoV2, titulo: tituloV2, selects: selectsV2 } = require("./helpers/v2");

let n = 0;
const nuevoGuild = () => `pr-mes-${++n}`;
const sinFiltro = (id) => ({
    id,
    name: "Servidor",
    members: { cache: new Map(), fetch: async () => null },
    iconURL: () => null,
});
const miembro = (id) => ({ id, user: { id, username: id, globalName: id, bot: false, displayAvatarURL: () => null } });
function guildCon(id, ids) {
    const cache = new Map(ids.map((u) => [u, miembro(u)]));
    return {
        id,
        name: "Servidor",
        memberCount: ids.length,
        members: { cache, fetch: jest.fn(async () => cache) },
        iconURL: () => null,
    };
}
const insertar = (g, userId, dia, xpDia, mensajes = 0) =>
    db.prepare("INSERT INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, ?, ?, ?, ?)").run(g, userId, dia, xpDia, mensajes);
const vista = (guild, viewer, target = viewer) => rankings.buildRankings(guild, viewer, target, "mes");

function interaccionMenu(customId, userId, guild, values) {
    return {
        customId,
        guild,
        guildId: guild.id,
        values,
        user: { id: userId, username: userId, tag: userId },
        client: { users: { fetch: async (id) => ({ id, username: id }) } },
        message: { id: `msg-mes-${++n}`, flags: FLAG_V2, interaction: { user: { id: userId } } },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
    };
}

beforeEach(() => {
    jest.useFakeTimers({ now: new Date("2026-12-16T12:00:00Z"), doNotFake: ["setImmediate"] });
});
afterEach(() => {
    jest.useRealTimers();
});

test("📆 XP del mes está en el menú junto a 📅 Esta semana y suma la XP de cada día del mes", async () => {
    const g = nuevoGuild();
    insertar(g, "u1", "2026-12-01", 100);
    insertar(g, "u1", "2026-12-05", 50);
    insertar(g, "u1", "2026-11-30", 999);
    insertar(g, "u2", "2026-12-02", 200);
    insertar(g, "u2", "2026-12-16", 0, 5);
    insertar(g, "u3", "2026-12-03", 0, 10);
    insertar(g, "u3", "2026-11-15", 500);

    expect(xp.getTopXpMes(g, 10, Date.now())).toEqual([
        { userId: "u2", xp: 200 },
        { userId: "u1", xp: 150 },
    ]);
    expect(xp.puestoXpMes(g, "u1", Date.now())).toEqual({ puesto: 2, xp: 150 });

    const payload = await vista(sinFiltro(g), "u1");
    expect(tituloV2(payload)).toBe("📆 XP del mes");
    const texto = textoV2(payload);
    expect(metaDe(payload).podio[0].filas).toEqual([
        { userId: "u2", valor: "+200 XP" },
        { userId: "u1", valor: "+150 XP" },
    ]);
    expect(texto).not.toContain("<@u3>");
    expect(texto).not.toContain("999");
    expect(texto).not.toContain("500");
    expect(texto).not.toContain("Tu puesto");

    const menu = selectsV2(payload).find((s) => s.custom_id.startsWith("perfil_ranksel_"));
    const valores = menu.options.map((o) => o.value);
    expect(Object.keys(rankings.RANKINGS)).toContain("mes");
    expect(menu.options.find((o) => o.value === "mes")).toMatchObject({ label: "📆 XP del mes", default: true });
    expect(valores.indexOf("mes")).toBe(valores.indexOf("semana") + 1);
});

test("el día 1 (hora de Madrid) empieza de cero y no arrastra la XP del mes anterior", async () => {
    jest.setSystemTime(new Date("2026-11-30T23:30:00Z")); // 00:30 del 1 de diciembre en Madrid
    const g = nuevoGuild();
    insertar(g, "u", "2026-11-30", 999);
    insertar(g, "u", "2026-12-01", 10);
    insertar(g, "otro", "2026-11-29", 50);

    expect(xp.getTopXpMes(g, 10, Date.now())).toEqual([{ userId: "u", xp: 10 }]);
    const payload = await vista(sinFiltro(g), "u");
    expect(tituloV2(payload)).toBe("📆 XP del mes");
    expect(metaDe(payload).podio[0].filas).toEqual([{ userId: "u", valor: "+10 XP" }]);
    expect(textoV2(payload)).not.toContain("999");
    expect(textoV2(payload)).not.toContain("otro");
});

test("si el historial de XP empezó a mitad de este mes, el título dice desde cuándo; si empezó el día 1, no", async () => {
    const gParcial = nuevoGuild();
    insertar(gParcial, "u", "2026-12-05", 30);
    insertar(gParcial, "u", "2026-12-10", 30);
    expect(tituloV2(await vista(sinFiltro(gParcial), "u"))).toBe("📆 XP del mes (desde el 05/12)");

    const gCompleto = nuevoGuild();
    insertar(gCompleto, "u", "2026-12-01", 30);
    expect(tituloV2(await vista(sinFiltro(gCompleto), "u"))).toBe("📆 XP del mes");
});

test("sin nadie con XP en el mes se ve un texto claro y las filas de solo mensajes no cuentan", async () => {
    const g = nuevoGuild();
    insertar(g, "u", "2026-12-05", 0, 8);
    insertar(g, "u", "2026-11-20", 50);

    expect(xp.getTopXpMes(g, 10, Date.now())).toEqual([]);
    expect(xp.puestoXpMes(g, "u", Date.now())).toBeNull();
    const payload = await vista(sinFiltro(g), "u");
    expect(tituloV2(payload)).toBe("📆 XP del mes");
    expect(textoV2(payload)).toContain("Nadie ha ganado XP todavía este mes.");
    expect(textoV2(payload)).not.toContain("Tu puesto");

    const vacio = await vista(sinFiltro(nuevoGuild()), "u");
    expect(textoV2(vacio)).toContain("Nadie ha ganado XP todavía este mes.");
    expect(tituloV2(vacio)).toBe("📆 XP del mes");
    expect(tituloV2(vacio)).not.toContain("desde el");
});

test("oculta a quien ya no está, rellena el top sin huecos y enseña tu puesto", async () => {
    const g = nuevoGuild();
    const ids = Array.from({ length: 12 }, (_, i) => `u${String(i + 1).padStart(2, "0")}`);
    insertar(g, "ido", "2026-12-05", 99999);
    ids.forEach((id, i) => insertar(g, id, "2026-12-05", 1200 - i * 100));
    const guild = guildCon(g, ids);
    const presentes = new Set(ids);

    expect(xp.getTopXpMes(g, 10, Date.now())).toHaveLength(10);
    expect(xp.getTopXpMes(g, 10, Date.now())[0].userId).toBe("ido");
    const top = xp.getTopXpMes(g, 10, Date.now(), presentes);
    expect(top).toHaveLength(10);
    expect(top.map((r) => r.userId)).toEqual(ids.slice(0, 10));
    expect(xp.puestoXpMes(g, "ido", Date.now(), presentes)).toBeNull();
    expect(xp.puestoXpMes(g, "u12", Date.now(), presentes)).toEqual({ puesto: 12, xp: 100 });

    const payload = await vista(guild, "u12");
    const texto = textoV2(payload);
    expect(texto).not.toContain("<@ido>");
    expect(metaDe(payload).podio[0].filas).toEqual([
        { userId: "u01", valor: "+1200 XP" },
        { userId: "u02", valor: "+1100 XP" },
        { userId: "u03", valor: "+1000 XP" },
    ]);
    expect(texto).toContain("10. <@u10> — **+300** XP");
    expect(texto).not.toContain("<@u11>");
    expect(texto).toContain("👤 Tu puesto: **#12** <@u12> — **+100** XP");
});

test("«Tu puesto» mirando el perfil de otra persona es el de quien mira", async () => {
    const g = nuevoGuild();
    const ids = Array.from({ length: 12 }, (_, i) => `u${String(i + 1).padStart(2, "0")}`);
    ids.forEach((id, i) => insertar(g, id, "2026-12-05", 1200 - i * 100));
    const guild = guildCon(g, ids);

    const mirandoOtro = textoV2(await vista(guild, "u12", "u01"));
    expect(mirandoOtro).toContain("👤 Tu puesto: **#12** <@u12> — **+100** XP");
    expect(mirandoOtro).not.toContain("**#1**");

    const otroPayload = await vista(guild, "u01", "u12");
    expect(metaDe(otroPayload).podio[0].filas[0]).toEqual({ userId: "u01", valor: "+1200 XP" });
    expect(textoV2(otroPayload)).not.toContain("Tu puesto");
});

test("empates en XP y voz del mes se ordenan por userId, el puesto solo cuenta a los de más y HAVING quita lo vacío", () => {
    const g = nuevoGuild();
    insertar(g, "b", "2026-12-05", 100);
    insertar(g, "a", "2026-12-05", 100);
    insertar(g, "c", "2026-12-05", 0, 7);
    const voz = db.prepare("INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, ?, '2026-12-05', ?)");
    voz.run(g, "b", 3600);
    voz.run(g, "a", 3600);
    voz.run(g, "c", 0);

    expect(xp.getTopXpMes(g, 10, Date.now())).toEqual([
        { userId: "a", xp: 100 },
        { userId: "b", xp: 100 },
    ]);
    expect(xp.puestoXpMes(g, "b", Date.now())).toEqual({ puesto: 1, xp: 100 });
    expect(xp.getTopVozMes(g, 10, Date.now())).toEqual([
        { userId: "a", voz_segundos: 3600 },
        { userId: "b", voz_segundos: 3600 },
    ]);
    expect(xp.puestoVozMes(g, "b", Date.now())).toEqual({ puesto: 1, voz_segundos: 3600 });
});

test("elegir 📆 XP del mes dos veces seguidas edita la misma vista sin romper", async () => {
    const g = nuevoGuild();
    insertar(g, "u", "2026-12-01", 40);
    const guild = sinFiltro(g);
    for (let vez = 0; vez < 2; vez++) {
        const i = interaccionMenu(`perfil_ranksel_${"u"}_${"u"}`, "u", guild, ["mes"]);
        await perfilCmd.handleSelect(null, i);
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(i.editReply).toHaveBeenCalledTimes(1);
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.files[0].name).toMatch(/^perfil-podio-animada-[0-9a-f]{12}\.gif$/);
    }
});
