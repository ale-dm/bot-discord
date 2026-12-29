// 📊 Récords personales de /perfil (#995): tabla propia con migración 121, relleno con el historial que queda
// (xp_diaria de 62 días, xp_voz_diaria y streak_max sin fecha), actualización al batir una marca, aviso de
// historial parcial, pantalla con botón en 👤 Perfil (propia y ajena), dibujo y respaldo en texto. BD en memoria.
const Database = require("better-sqlite3");
const db = require("../src/core/db");
const { runMigrations } = require("../src/core/migrations");
const { up: migracion121 } = require("../src/core/migrations/121_perfil_records");
const diaria = require("../src/systems/xp/diaria");
const vozDiaria = require("../src/systems/xp/vozDiaria");
const rachas = require("../src/systems/xp/rachas");
const records = require("../src/systems/xp/records");
const xp = require("../src/systems/xpSystem");
const { handleVoiceStateUpdate } = require("../src/systems/xp/actividad");
const perfil = require("../src/paneles/perfil");
const perfilCmd = require("../src/commands/progresion/perfil");
const dibujo = require("../src/paneles/perfilDibujo");
const { prepararImagen } = require("../src/paneles/perfil/imagen");
const { metaDe, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { texto, ids, campo } = require("./helpers/v2");

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
let n = 0;
const nuevoId = (prefijo) => `${prefijo}-${++n}`;
const sinEmojis = (valor) => !/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/u.test(String(valor));

const miembro = (id, nombre = id) => ({
    id,
    displayName: nombre,
    user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => null },
    roles: { cache: new Map() },
});

function guildDe(id, miembros = []) {
    const cache = new Map(miembros.map((m) => [m.id, m]));
    return {
        id,
        name: "Servidor de pruebas",
        memberCount: Math.max(miembros.length, 1),
        members: { cache, fetch: jest.fn(async (userId) => cache.get(userId) || null) },
        roles: { cache: new Map() },
        iconURL: () => null,
    };
}

function ponerRecord(g, u, tipo, valor, dia = null, desde = null) {
    db.prepare("INSERT OR REPLACE INTO perfil_records (guildId, userId, tipo, valor, dia, desde) VALUES (?, ?, ?, ?, ?, ?)").run(
        g,
        u,
        tipo,
        valor,
        dia,
        desde,
    );
}

function estadoVoz({ channelId = "voz-1", selfMute = false } = {}) {
    const humanos = [{ user: { bot: false } }, { user: { bot: false } }];
    return {
        channelId,
        channel: { members: { filter: (fn) => ({ size: humanos.filter(fn).length }) } },
        selfMute,
        selfDeaf: false,
        serverMute: false,
        serverDeaf: false,
    };
}

beforeEach(() => {
    limpiarCachesImagen();
    jest.restoreAllMocks();
    jest.useRealTimers();
});

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
});

describe("migración 121: relleno con lo que hay", () => {
    test("guarda el mejor día de XP, el de voz y la mejor racha; avisa desde cuándo si faltaba historial", () => {
        const bd = new Database(":memory:");
        runMigrations(bd);
        bd.prepare("DELETE FROM schema_migrations WHERE version = 121").run();
        bd.prepare(
            `INSERT INTO xp_users (guildId, userId, xp_total, voz_segundos, streak_max) VALUES
             ('g', 'a', 5000, 100000, 34), ('g', 'b', 400, 3600, 0), ('g', 'c', 700, 0, 12)`,
        ).run();
        const diaXp = bd.prepare("INSERT INTO xp_diaria (guildId, userId, dia, xp) VALUES (?, ?, ?, ?)");
        diaXp.run("g", "a", "2026-10-28", 300);
        diaXp.run("g", "a", "2026-11-15", 900);
        diaXp.run("g", "a", "2026-12-03", 200);
        diaXp.run("g", "b", "2026-12-01", 100);
        diaXp.run("g", "b", "2026-12-02", 300);
        const diaVoz = bd.prepare("INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, ?, ?, ?)");
        diaVoz.run("g", "a", "2026-10-18", 34200);
        diaVoz.run("g", "a", "2026-12-01", 7200);
        diaVoz.run("g", "b", "2026-12-01", 3600);

        expect(runMigrations(bd)).toBe(1);
        const fila = (userId, tipo) =>
            bd.prepare("SELECT valor, dia, desde FROM perfil_records WHERE guildId = 'g' AND userId = ? AND tipo = ?").get(userId, tipo);

        expect(fila("a", "xp")).toEqual({ valor: 900, dia: "2026-11-15", desde: "2026-10-28" });
        expect(fila("b", "xp")).toEqual({ valor: 300, dia: "2026-12-02", desde: null });
        expect(fila("a", "voz")).toEqual({ valor: 34200, dia: "2026-10-18", desde: "2026-10-18" });
        expect(fila("b", "voz")).toEqual({ valor: 3600, dia: "2026-12-01", desde: null });
        expect(fila("a", "racha")).toEqual({ valor: 34, dia: null, desde: null });
        expect(fila("c", "racha")).toEqual({ valor: 12, dia: null, desde: null });
        expect(fila("c", "xp")).toBeUndefined();

        const antes = bd.prepare("SELECT tipo, valor, dia, desde FROM perfil_records ORDER BY userId, tipo").all();
        migracion121(bd);
        expect(bd.prepare("SELECT tipo, valor, dia, desde FROM perfil_records ORDER BY userId, tipo").all()).toEqual(antes);
        bd.close();
    });
});

describe("actualización de los récords", () => {
    test("un día mejor sustituye el récord y limpiar los días antiguos no lo pierde", () => {
        const g = nuevoId("g-rec-xp");
        const u = "u";
        expect(records.resumen(g, u).xp).toEqual({ valor: 0, dia: null, desde: null });

        diaria.sumar(g, u, "2026-12-01", 120);
        diaria.sumar(g, u, "2026-12-02", 600);
        expect(records.resumen(g, u).xp).toEqual({ valor: 600, dia: "2026-12-02", desde: null });

        diaria.sumar(g, u, "2026-12-03", 100);
        expect(records.resumen(g, u).xp).toMatchObject({ valor: 600, dia: "2026-12-02" });

        diaria.sumar(g, u, "2026-12-04", 800);
        expect(records.resumen(g, u).xp).toMatchObject({ valor: 800, dia: "2026-12-04" });

        diaria.limpiar("2027-06-01");
        expect(db.prepare("SELECT COUNT(*) AS n FROM xp_diaria WHERE guildId = ? AND userId = ?").get(g, u).n).toBe(0);
        expect(records.resumen(g, u).xp).toMatchObject({ valor: 800, dia: "2026-12-04" });
    });

    test("un día mejor de voz lo sustituye, y un tramo guardado tras reiniciar también cuenta", () => {
        const g = nuevoId("g-rec-voz");
        const u = "u";
        vozDiaria.sumarHoy(g, u, 3600, Date.parse("2026-12-01T12:00:00Z"));
        expect(records.resumen(g, u).voz).toEqual({ valor: 3600, dia: "2026-12-01", desde: null });
        vozDiaria.sumarHoy(g, u, 600, Date.parse("2026-12-01T18:00:00Z"));
        expect(records.resumen(g, u).voz).toMatchObject({ valor: 4200, dia: "2026-12-01" });
        vozDiaria.sumarHoy(g, u, 1800, Date.parse("2026-12-02T12:00:00Z"));
        expect(records.resumen(g, u).voz).toMatchObject({ valor: 4200, dia: "2026-12-01" });

        jest.useFakeTimers({ now: new Date("2026-12-16T12:00:00Z") });
        db.prepare("INSERT OR IGNORE INTO xp_users (guildId, userId) VALUES (?, ?)").run(g, u);
        db.prepare("UPDATE xp_users SET voz_inicio = ? WHERE guildId = ? AND userId = ?").run(Date.now() - 2 * 3600 * 1000, g, u);
        handleVoiceStateUpdate({ id: u, guild: { id: g }, ...estadoVoz() }, { id: u, guild: { id: g }, ...estadoVoz({ selfMute: true }) });
        const voz = records.resumen(g, u).voz;
        expect(voz.valor).toBe(2 * 3600);
        expect(voz.dia).toBe("2026-12-16");
    });

    test("la mejor racha antigua sin fecha se queda sin fecha y una racha mayor la sustituye con su día", () => {
        const g = nuevoId("g-rec-racha");
        const u = "u";
        const ahora = new Date("2026-12-16T12:00:00Z");
        jest.useFakeTimers({ now: ahora });
        xp.ensureGuildDefaults(g);
        const ayer = rachas.madridDateStr(new Date(ahora.getTime() - 86400000));
        const hoy = rachas.madridDateStr(ahora);
        db.prepare(`INSERT INTO xp_users (guildId, userId, streak_dias, streak_last_day, streak_max) VALUES (?, ?, 5, ?, 5)`).run(
            g,
            u,
            ayer,
        );
        ponerRecord(g, u, "racha", 5, null, null);

        rachas.updateStreak(g, u);
        expect(records.resumen(g, u).racha).toEqual({ valor: 6, dia: hoy, desde: null });
        expect(db.prepare("SELECT streak_max FROM xp_users WHERE guildId = ? AND userId = ?").get(g, u).streak_max).toBe(6);
    });

    test("una marca sin fecha se queda sin fecha al mostrarla", async () => {
        const g = nuevoId("g-rec-sinfecha");
        const u = "u";
        ponerRecord(g, u, "racha", 34, null, null);
        const guild = guildDe(g, [miembro(u, "Duende")]);
        const payload = await perfil.buildRecords(guild, u, u);
        const conTexto = await perfil.buildRecords(guild, u, u, { sinDibujo: true });
        expect(campo(conTexto, "🔥 Mejor racha")).toBe("34 días");
        expect(texto(conTexto)).not.toMatch(/34 días ·/);
        expect(texto(payload)).not.toContain("34 días");
        const svg = dibujo.dibujarRecords(metaDe(payload).datos);
        expect(svg).toContain("34");
        expect(svg).toContain("días");
        for (const mes of MESES) expect(svg).not.toMatch(new RegExp(`\\b${mes}\\b`));
        const png = await dibujo.renderizarRecords(metaDe(payload).datos);
        expect(png.slice(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    });
});

describe("pantalla y dibujo de 📊 Récords", () => {
    test("valores, fechas, apodo del servidor y botón en 👤 Perfil; la imagen no comparte adjunto con la ajena", async () => {
        const g = nuevoId("g-rec-panel");
        const yo = "yo";
        const otro = "otro";
        const guild = guildDe(g, [miembro(yo, "DuendeDePrueba"), miembro(otro, "Gnomo 🐉 del Bosque")]);
        ponerRecord(g, yo, "xp", 1240, "2026-12-03");
        ponerRecord(g, yo, "voz", 34200, "2026-10-18");
        ponerRecord(g, yo, "racha", 34, null);
        ponerRecord(g, otro, "xp", 50, "2026-12-01");
        ponerRecord(g, otro, "voz", 1800, "2026-12-02");

        const propio = await perfil.buildRecords(guild, yo, yo);
        const meta = metaDe(propio);
        expect(meta.tipo).toBe("imagen");
        expect(meta.etiqueta).toBe("récords");
        expect(meta.datos).toMatchObject({
            tipo: "records",
            nombre: "DuendeDePrueba",
            propio: true,
            xp: { valor: 1240, dia: "2026-12-03" },
            voz: { segundos: 34200, dia: "2026-10-18" },
            racha: { dias: 34, dia: null },
        });
        const t = texto(propio);
        expect(t).not.toContain("1.240 XP");
        expect(t).not.toContain("34 días");
        const conTexto = await perfil.buildRecords(guild, yo, yo, { sinDibujo: true });
        const tt = texto(conTexto);
        expect(tt).toContain("1.240 XP · 3 dic");
        expect(tt).toContain("9,5 horas · 18 oct");
        expect(tt).toContain("**🔥 Mejor racha**\n34 días");
        expect(ids(propio)).toContain(`perfil_recordsinfo_${yo}_${yo}`);

        const ctx = { guild, guildId: g, user: { id: yo }, member: guild.members.cache.get(yo), message: null };
        const prep = await prepararImagen(ctx, propio);
        expect(prep.conImagen).toBe(true);
        const item = prep.payload.components[0].toJSON().components.find((c) => c.type === 12).items[0];
        expect(item.description).toContain("Tus récords");
        expect(item.description).toContain("1.240 XP · 3 dic");
        const svg = dibujo.dibujarRecords((await meta.preparar(ctx)).dibujo);
        expect(svg).toContain("RÉCORDS");
        for (const etiqueta of ["MEJOR DÍA", "MÁS VOZ", "MEJOR RACHA"]) expect(svg).toContain(etiqueta);
        expect(svg).toContain("1.240");
        expect(svg).toContain("3 dic");
        expect(svg).toContain("9,5");
        expect(svg).toContain("18 oct");
        expect(svg).toContain("34");
        expect(svg).toContain("días");
        expect(svg).toContain("DuendeDePrueba");
        expect(svg).toContain('height="320"');
        expect(svg).not.toContain("🐉");

        const ajena = await perfil.buildRecords(guild, yo, otro);
        expect(metaDe(ajena).datos.propio).toBe(false);
        expect(metaDe(ajena).datos.nombre).toBe("Gnomo 🐉 del Bosque");
        expect(texto(ajena)).toContain("Récords de Gnomo 🐉 del Bosque");
        const prepAjena = await prepararImagen({ ...ctx, user: { id: yo } }, ajena);
        expect(prep.info.nombre).not.toBe(prepAjena.info.nombre);
        const descAjena = dibujo.dibujarRecords((await metaDe(ajena).preparar(ctx)).dibujo);
        expect(descAjena).toContain("Gnomo");
        expect(sinEmojis(descAjena)).toBe(true);
        expect(prepAjena.payload.components[0].toJSON().components.find((c) => c.type === 12).items[0].description).toContain(
            "Sus récords",
        );

        const fichaPropia = await perfil.buildPerfil(guild, yo, yo, null, { tarjeta: true, seccion: "progreso" });
        const fichaAjena = await perfil.buildPerfil(guild, yo, otro, null, { tarjeta: true, seccion: "progreso" });
        expect(ids(fichaPropia)).toContain(`perfil_records_${yo}_${yo}_sec_progreso`);
        expect(ids(fichaAjena)).toContain(`perfil_records_${yo}_${otro}_sec_progreso`);
        expect(JSON.stringify(fichaPropia)).toContain("📊 Récords");
    });

    test("con datos parciales dice desde cuándo cuentan, en propio y en ajeno", async () => {
        const g = nuevoId("g-rec-parcial");
        const yo = "yo";
        const otro = "otro";
        const guild = guildDe(g, [miembro(yo, "Duende"), miembro(otro, "Gnomo")]);
        ponerRecord(g, yo, "xp", 500, "2026-12-03", "2026-10-28");
        ponerRecord(g, yo, "voz", 7200, "2026-12-01", "2026-11-05");
        ponerRecord(g, otro, "xp", 900, "2026-12-03", "2026-10-28");
        ponerRecord(g, otro, "voz", 3600, "2026-12-01", "2026-10-28");

        const propio = await perfil.buildRecords(guild, yo, yo);
        const conTexto = await perfil.buildRecords(guild, yo, yo, { sinDibujo: true });
        expect(texto(conTexto)).toContain("⚠️ Tus récords: XP desde el 28 oct · voz desde el 5 nov.");
        expect(texto(propio)).not.toContain("⚠️ Tus récords");
        const ctx = { guild, guildId: g, user: { id: yo }, member: guild.members.cache.get(yo), message: null };
        const meta = metaDe(propio);
        expect(meta.descripcion(meta.datos)).toContain("Tus récords: XP desde el 28 oct · voz desde el 5 nov");
        const svg = dibujo.dibujarRecords((await meta.preparar(ctx)).dibujo);
        expect(svg).toContain('height="356"');
        expect(svg).toContain("Tus récords: XP desde el 28 oct");
        expect(svg).toContain("voz desde el 5 nov");

        const ajena = await perfil.buildRecords(guild, yo, otro);
        expect(texto(await perfil.buildRecords(guild, yo, otro, { sinDibujo: true }))).toContain("⚠️ Sus récords cuentan desde el 28 oct.");
        expect(texto(ajena)).not.toContain("⚠️ Sus récords");
        const svgAjena = dibujo.dibujarRecords((await metaDe(ajena).preparar(ctx)).dibujo);
        expect(svgAjena).toContain("Sus récords cuentan desde el 28 oct");
        expect(svgAjena).not.toContain("Tus récords");
    });

    test("sin ningún dato lo dice sin romperse", async () => {
        const g = nuevoId("g-rec-vacio");
        const yo = "yo";
        const otro = "otro";
        const guild = guildDe(g, [miembro(yo, "Duende"), miembro(otro, "Gnomo")]);
        const propio = await perfil.buildRecords(guild, yo, yo);
        expect(texto(propio)).toContain("Todavía no tienes récords");
        const conTexto = await perfil.buildRecords(guild, yo, yo, { sinDibujo: true });
        for (const nombre of ["📈 Mejor día de XP", "🎙️ Mejor día en voz", "🔥 Mejor racha"]) {
            expect(campo(conTexto, nombre)).toBe("Sin datos todavía");
        }
        const ajena = await perfil.buildRecords(guild, yo, otro);
        expect(texto(ajena)).toContain("Todavía no hay récords en este perfil.");
        const ctx = { guild, guildId: g, user: { id: yo }, member: guild.members.cache.get(yo), message: null };
        const prep = await prepararImagen(ctx, propio);
        expect(prep.conImagen).toBe(true);
        const svg = dibujo.dibujarRecords(metaDe(propio).datos);
        expect(svg.match(/Sin datos/g)).toHaveLength(3);
        expect(svg).toContain("—");
    });

    test("si falla el dibujo sale el texto; si falla la subida también; dos pulsaciones reutilizan el adjunto", async () => {
        const g = nuevoId("g-rec-fallo");
        const u = "u";
        const guild = guildDe(g, [miembro(u, "Duende")]);
        ponerRecord(g, u, "xp", 1240, "2026-12-03");
        ponerRecord(g, u, "racha", 34, null);
        const msg = { id: "m-rec", flags: FLAG_V2, interaction: { user: { id: u } }, components: [] };
        const contexto = (extra = {}) => ({
            customId: `perfil_records_${u}_${u}`,
            guild,
            guildId: g,
            user: { id: u, username: "Duende" },
            member: guild.members.cache.get(u),
            message: { ...msg, ...extra },
            deferUpdate: jest.fn(async () => {}),
            editReply: jest.fn(async () => ({ id: "m-rec" })),
            reply: jest.fn(async () => ({ id: "m-rec" })),
            ...extra,
        });
        const galeria = (payload) => payload.components?.[0]?.toJSON?.().components || [];

        const espia = jest.spyOn(dibujo, "renderizarRecords").mockRejectedValueOnce(new Error("sin resvg"));
        const i1 = contexto();
        await perfilCmd.handleButton(null, i1);
        const respaldo = i1.editReply.mock.calls[0][0];
        expect(galeria(respaldo).find((c) => c.type === 12)).toBeUndefined();
        expect(respaldo.files).toBeUndefined();
        expect(texto(respaldo)).toContain("1.240 XP · 3 dic");
        expect(texto(respaldo)).toContain("34 días");
        espia.mockRestore();

        const i2 = contexto();
        await perfilCmd.handleButton(null, i2);
        const primera = i2.editReply.mock.calls[0][0];
        const nombre = primera.files[0].name;
        expect(nombre).toMatch(/^perfil-records-[0-9a-f]{12}\.png$/);
        expect(galeria(primera).find((c) => c.type === 12).items[0].media.url).toBe(`attachment://${nombre}`);

        const i3 = contexto({ attachments: [{ id: "att-rec", name: nombre }] });
        await perfilCmd.handleButton(null, i3);
        const segunda = i3.editReply.mock.calls[0][0];
        expect(segunda.files).toBeUndefined();
        expect(segunda.attachments).toEqual([{ id: "att-rec", filename: nombre }]);

        const i4 = contexto();
        i4.editReply.mockRejectedValueOnce(new Error("subida fallida")).mockResolvedValueOnce({ id: "ok" });
        await perfilCmd.handleButton(null, i4);
        expect(i4.editReply).toHaveBeenCalledTimes(2);
        expect(galeria(i4.editReply.mock.calls[1][0]).find((c) => c.type === 12)).toBeUndefined();
        expect(texto(i4.editReply.mock.calls[1][0])).toContain("1.240 XP · 3 dic");
    });

    test("el botón de otra persona no lo puede usar quien no abrió el panel", async () => {
        const g = nuevoId("g-rec-ajeno-boton");
        const yo = "yo";
        const otro = "otro";
        const guild = guildDe(g, [miembro(yo, "Duende"), miembro(otro, "Gnomo")]);
        ponerRecord(g, otro, "xp", 200, "2026-12-01");
        const i = {
            customId: `perfil_records_${yo}_${otro}`,
            guild,
            guildId: g,
            user: { id: "intruso" },
            message: { flags: FLAG_V2, interaction: { user: { id: yo } } },
            deferUpdate: jest.fn(async () => {}),
            reply: jest.fn(async () => {}),
            editReply: jest.fn(async () => {}),
        };
        await perfilCmd.handleButton(null, i);
        expect(i.reply).toHaveBeenCalledTimes(1);
        expect(i.editReply).not.toHaveBeenCalled();
    });
});
