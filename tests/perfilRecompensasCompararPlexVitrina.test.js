// 🖼️ Imágenes de /perfil de #1077: escalera de rangos en 🎭 Recompensas, comparación de dos personas en ⚖️ Comparar,
// resumen de 🍿 Plex y vista previa de ⭐ Vitrina. BD en memoria, sin Discord ni red (los avatares se simulan).
const db = require("../src/core/db");
const { fmtNumero } = require("../src/core/formato");
const { madridDateStr } = require("../src/systems/xp/rachas");
const dinero = require("../src/systems/dinero");
const xp = require("../src/systems/xpSystem");
const achievements = require("../src/systems/achievementsSystem");
const plexLinks = require("../src/systems/plexLinks");
const plexTrofeos = require("../src/systems/plexTrofeos");
const vitrina = require("../src/systems/logros/vitrina");
const perfil = require("../src/paneles/perfil");
const comparar = require("../src/paneles/perfil/comparar");
const vitrinaPanel = require("../src/paneles/perfil/vitrina");
const perfilCmd = require("../src/commands/progresion/perfil");
const dibujo = require("../src/paneles/perfilDibujo");
const { prepararImagen, enviarConImagen } = require("../src/paneles/perfil/imagen");
const { metaDe, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { texto, ids, botones: botonesV2 } = require("./helpers/v2");
const ayudaPlex = require("./ayudaPlex");

const avatarPng = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
let n = 0;
const nuevoId = (prefijo) => `${prefijo}-${++n}`;
const mesActual = () => madridDateStr(new Date()).slice(0, 7);

const miembro = (id, nombre = id, { avatar = null, roles = [] } = {}) => ({
    id,
    displayName: nombre,
    user: { id, username: `user_${id}`, globalName: nombre, bot: false, displayAvatarURL: () => avatar },
    roles: { cache: new Map(roles.map((r) => [r.id, r])) },
});

function guildDe(id, miembros = []) {
    const cache = new Map(miembros.map((m) => [m.id, m]));
    return {
        id,
        name: "Bosque Encantado",
        memberCount: Math.max(miembros.length, 1),
        members: { cache, fetch: jest.fn(async (userId) => cache.get(userId) || null) },
        roles: { cache: new Map() },
        iconURL: () => null,
    };
}

function persona(g, userId, { nivel = 1, xpActual = 0, xpTotal = 0, voz = 0, racha = 0, xpMes = null, efectivo = 0, banco = 0 } = {}) {
    dinero.asegurarCuenta(userId);
    db.prepare("UPDATE banco SET enMano = ?, saldo = ? WHERE userId = ?").run(efectivo, banco, userId);
    const hoy = madridDateStr(new Date());
    db.prepare(
        `INSERT INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos, streak_dias, streak_max, streak_last_day)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(guildId, userId) DO UPDATE SET xp = excluded.xp, xp_total = excluded.xp_total, nivel = excluded.nivel,
           voz_segundos = excluded.voz_segundos, streak_dias = excluded.streak_dias, streak_max = excluded.streak_max,
           streak_last_day = excluded.streak_last_day`,
    ).run(g, userId, xpActual, xpTotal, nivel, voz, racha, racha, racha >= 2 ? hoy : null);
    if (xpMes !== null) {
        db.prepare("INSERT OR REPLACE INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, ?, ?, ?, 1)").run(
            g,
            userId,
            `${mesActual()}-10`,
            xpMes,
        );
    }
    xp.ensureGuildDefaults(g);
}

function completar(g, userId, idsLogros) {
    const ins = db.prepare(
        "INSERT OR REPLACE INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, ?, 1, ?)",
    );
    for (const id of idsLogros) ins.run(g, userId, id, Date.now());
}

function interaccion(extra = {}) {
    const id = nuevoId("resp");
    return {
        guildId: extra.guildId || "g",
        user: { id: "mira", username: "mira", tag: "mira" },
        member: { id: "mira", roles: { cache: new Map() } },
        message: { id: nuevoId("msg"), flags: FLAG_V2, interaction: { user: { id: "mira" } }, components: [], attachments: [] },
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => ({ id })),
        update: jest.fn(async () => {}),
        reply: jest.fn(async () => ({ id })),
        ...extra,
    };
}

const galeria = (payload) => (payload.components?.[0]?.toJSON?.().components || []).find((c) => c.type === 12);
const itemGaleria = (payload) => galeria(payload)?.items?.[0];
const sinEmojis = (valor) => !/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/u.test(String(valor));

function titulosPropios(g, filas) {
    db.prepare("DELETE FROM xp_level_titles WHERE guildId = ?").run(g);
    const ins = db.prepare("INSERT INTO xp_level_titles (guildId, nivel, title, emoji) VALUES (?, ?, ?, ?)");
    for (const [nivel, title, emoji = "💎"] of filas) ins.run(g, nivel, title, emoji);
}

beforeEach(() => {
    limpiarCachesImagen();
    jest.restoreAllMocks();
});

afterEach(() => {
    jest.restoreAllMocks();
    global.fetch = async () => {
        throw new Error("fetch no permitido en tests");
    };
});

describe("🎭 Recompensas: escalera de rangos dibujada", () => {
    test("usa los títulos del servidor, marca el rango actual y coincide con el texto", async () => {
        const g = nuevoId("g-rec");
        const u = nuevoId("u-rec");
        const guild = guildDe(g, [miembro(u, "Duende 🐉")]);
        persona(g, u, { nivel: 27 });
        titulosPropios(g, [
            [2, "BRONCE", "🥉"],
            [10, "PLATA", "🥈"],
            [20, "ORO", "🥇"],
            [27, "DIAMANTE", "💎"],
            [40, "MASTER", "🔷"],
        ]);
        const payload = perfil.buildRecompensas(guild, u, u);
        const meta = metaDe(payload);
        expect(meta.tipo).toBe("imagen");
        expect(meta.etiqueta).toBe("recompensas");
        expect(meta.datos).toMatchObject({ tipo: "recompensas", nombre: "Duende 🐉", nivel: 27, propio: true });
        expect(meta.datos.rangos.map((r) => r.titulo)).toEqual(["BRONCE", "PLATA", "ORO", "DIAMANTE", "MASTER"]);
        const t = texto(payload);
        expect(t).toContain("### 🔑 Roles y permisos");
        expect(t).toContain("Sin recompensas · No hay roles configurados aún.");
        expect(t).not.toContain("LVL 27 · DIAMANTE");
        expect(t).not.toContain("Tu rango actual");
        const respaldo = texto(await metaDe(payload).sinImagen());
        expect(respaldo).toContain("Tu rango actual: **DIAMANTE** (LVL 27)");
        expect(respaldo).toContain("LVL 27 · DIAMANTE · ← aquí");
        for (const titulo of ["BRONCE", "PLATA", "ORO", "MASTER"]) expect(respaldo).toContain(titulo);

        const ctx = interaccion({ guild, guildId: g, user: { id: u } });
        const prep = await prepararImagen(ctx, payload);
        expect(prep.conImagen).toBe(true);
        const item = itemGaleria(prep.payload);
        expect(item.media.url).toBe(`attachment://${prep.info.nombre}`);
        expect(item.description).toContain("Tu camino de rangos");
        expect(item.description).toContain("DIAMANTE");
        const svg = dibujo.dibujarRecompensas((await meta.preparar(ctx)).dibujo);
        expect(svg).toContain("TU CAMINO DE RANGOS");
        for (const titulo of ["BRONCE", "PLATA", "ORO", "DIAMANTE", "MASTER"]) expect(svg).toContain(titulo);
        expect(svg).not.toContain("💎");
        expect(svg).not.toContain("🥇");
        expect(sinEmojis(svg)).toBe(true);
    });

    test("mirar a otra persona dice SU y no comparte el adjunto con la propia", async () => {
        const g = nuevoId("g-rec-otro");
        const yo = nuevoId("u-yo");
        const otro = nuevoId("u-otro");
        const guild = guildDe(g, [miembro(yo, "Duende"), miembro(otro, "Gnomo")]);
        persona(g, yo, { nivel: 27 });
        persona(g, otro, { nivel: 12 });
        const propio = perfil.buildRecompensas(guild, yo, yo);
        const ajeno = perfil.buildRecompensas(guild, yo, otro);
        expect(metaDe(propio).datos.propio).toBe(true);
        expect(metaDe(ajeno).datos.propio).toBe(false);
        expect(texto(ajeno)).toContain("### 🔑 Roles y permisos");
        expect(texto(ajeno)).not.toContain("Su rango actual");
        expect(texto(await metaDe(ajeno).sinImagen())).toContain("Su rango actual: **PLATA** (LVL 12)");
        const ctx = interaccion({ guild, guildId: g, user: { id: yo } });
        const pPropia = await prepararImagen(ctx, propio);
        const pAjena = await prepararImagen(ctx, ajeno, {});
        expect(pPropia.info.nombre).not.toBe(pAjena.info.nombre);
        expect(dibujo.dibujarRecompensas((await metaDe(ajeno).preparar(ctx)).dibujo)).toContain("SU CAMINO DE RANGOS");
        expect(metaDe(ajeno).descripcion(metaDe(ajeno).datos)).toContain("Su camino de rangos");
    });

    test("con un rango, sin rangos, o con muchos rangos largos no se rompe", async () => {
        const g = nuevoId("g-rec-casos");
        const u = nuevoId("u-rec-casos");
        const guild = guildDe(g, [miembro(u, "Un nombre larguísimo 🐉✨ y 中文 ".repeat(2))]);
        persona(g, u, { nivel: 5 });
        titulosPropios(g, [[5, "ÚNICO RANGO"]]);
        const uno = perfil.buildRecompensas(guild, u, u);
        expect(metaDe(uno).datos.rangos).toHaveLength(1);
        const ctx = interaccion({ guild, guildId: g, user: { id: u } });
        const prep = await prepararImagen(ctx, uno);
        expect(prep.conImagen).toBe(true);
        expect(dibujo.dibujarRecompensas((await metaDe(uno).preparar(ctx)).dibujo)).toContain("ÚNICO RANGO");

        // La BD puede quedarse sin títulos después de haberlos sembrado: el texto y el dibujo lo dicen.
        db.prepare("DELETE FROM xp_level_titles WHERE guildId = ?").run(g);
        const ninguno = perfil.buildRecompensas(guild, u, u);
        expect(texto(await metaDe(ninguno).sinImagen())).toContain("Este servidor no tiene rangos configurados.");
        expect(texto(ninguno)).not.toContain("Este servidor no tiene rangos configurados");
        expect(texto(ninguno)).toContain("### 🔑 Roles y permisos");
        expect(metaDe(ninguno).datos.rangos).toEqual([]);
        expect(dibujo.dibujarRecompensas(metaDe(ninguno).datos)).toContain("Sin rangos configurados");

        // Muchos rangos: caben todos en la escalera y los nombres se leen (en dos filas si hace falta).
        const muchos = [
            [2, "BRONCE"],
            [5, "HIERRO"],
            [10, "PLATA"],
            [15, "ORO"],
            [20, "PLATINO"],
            [25, "DIAMANTE"],
            [30, "MASTER"],
            [40, "GRANDMASTER"],
            [50, "PERRO"],
            [60, "MAMUT"],
        ];
        const svg = dibujo.dibujarRecompensas({ nombre: "Duende", nivel: 27, rangos: muchos.map(([nivel, title]) => ({ nivel, title })) });
        for (const [, titulo] of muchos) expect(svg).toContain(titulo);
        expect(svg).toContain("GRANDMASTER");
        expect(svg).toContain('<svg xmlns="http://www.w3.org/2000/svg" width="700" height="424">');
    });

    test("el avatar se descarga y se dibuja; si falla no rompe y se reintenta en la siguiente", async () => {
        const g = nuevoId("g-rec-avatar");
        const u = nuevoId("u-rec-avatar");
        const guild = guildDe(g, [miembro(u, "Duende", { avatar: "https://cdn.example/rec.png" })]);
        persona(g, u, { nivel: 10 });
        const ctx = interaccion({ guild, guildId: g, user: { id: u } });
        let llamadas = 0;
        global.fetch = jest.fn(async () => {
            llamadas++;
            if (llamadas === 1) throw new Error("fallo puntual");
            return { ok: true, arrayBuffer: async () => avatarPng };
        });
        const meta = metaDe(perfil.buildRecompensas(guild, u, u));
        const primera = await meta.preparar(ctx);
        expect(primera.datos.avatar).toBe(false);
        expect(primera.cachear).toBe(false);
        const segunda = await meta.preparar(ctx);
        expect(segunda.datos.avatar).toBe(true);
        expect(segunda.cachear).toBe(true);
        expect(dibujo.dibujarRecompensas(segunda.dibujo)).toContain("<image");
    });

    test("si falla el dibujo o la subida sale el texto, y pulsar dos veces reutiliza el adjunto", async () => {
        const g = nuevoId("g-rec-fallo");
        const u = nuevoId("u-rec-fallo");
        const guild = guildDe(g, [miembro(u, "Duende")]);
        persona(g, u, { nivel: 5 });
        const contexto = (extra = {}) =>
            interaccion({
                customId: `perfil_recompensas_${u}_${u}`,
                guildId: g,
                guild,
                user: { id: u, username: "Duende" },
                message: { id: "m-rec", flags: FLAG_V2, interaction: { user: { id: u } }, ...extra },
                ...extra,
            });
        const espia = jest.spyOn(dibujo, "renderizarRecompensas").mockRejectedValueOnce(new Error("sin resvg"));
        const i1 = contexto();
        await perfilCmd.handleButton(null, i1);
        const respaldo = i1.editReply.mock.calls[0][0];
        expect(galeria(respaldo)).toBeUndefined();
        expect(respaldo.files).toBeUndefined();
        expect(texto(respaldo)).toContain("Recompensas de niveles");
        expect(texto(respaldo)).toContain("BRONCE");
        espia.mockRestore();

        const i2 = contexto();
        await perfilCmd.handleButton(null, i2);
        const primera = i2.editReply.mock.calls[0][0];
        const nombre = primera.files[0].name;
        expect(nombre).toMatch(/^perfil-recompensas-[0-9a-f]{12}\.png$/);
        expect(itemGaleria(primera).description).toBeTruthy();

        const i3 = contexto({ attachments: [{ id: "att-rec", name: nombre }] });
        await perfilCmd.handleButton(null, i3);
        const segunda = i3.editReply.mock.calls[0][0];
        expect(segunda.files).toBeUndefined();
        expect(segunda.attachments).toEqual([{ id: "att-rec", filename: nombre }]);
        expect(itemGaleria(segunda).media.url).toBe(`attachment://${nombre}`);

        const i4 = contexto();
        i4.editReply.mockRejectedValueOnce(new Error("subida fallida")).mockResolvedValueOnce({ id: "ok" });
        await perfilCmd.handleButton(null, i4);
        expect(i4.editReply).toHaveBeenCalledTimes(2);
        expect(galeria(i4.editReply.mock.calls[1][0])).toBeUndefined();
        expect(texto(i4.editReply.mock.calls[1][0])).toContain("Recompensas de niveles");
    });
});

describe("⚖️ Comparar: las dos personas dibujadas", () => {
    test("dibuja nombres y cifras iguales al texto, sin economía ni Plex", async () => {
        const g = nuevoId("g-comp");
        const ana = nuevoId("ana");
        const luis = nuevoId("luis");
        const guild = guildDe(g, [miembro(ana, "Ana 🧝", { avatar: "https://cdn.example/ana.png" }), miembro(luis, "Luis")]);
        persona(g, ana, { nivel: 27, xpActual: 450, xpTotal: 5000, voz: 7200 * 30, racha: 12, xpMes: 6870, efectivo: 99999, banco: 88888 });
        persona(g, luis, {
            nivel: 31,
            xpActual: 900,
            xpTotal: 9000,
            voz: 3600 * 20,
            racha: 4,
            xpMes: 12480,
            efectivo: 77777,
            banco: 66666,
        });
        db.prepare(
            "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, 'primer_mensaje', 1, ?), (?, ?, 'charlatan_100', 1, ?)",
        ).run(g, ana, Date.now(), g, ana, Date.now());
        db.prepare(
            "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, 'primer_mensaje', 1, ?)",
        ).run(g, luis, Date.now());

        const payload = await comparar.buildComparar(guild, "mira", ana, luis);
        const meta = metaDe(payload);
        expect(meta.tipo).toBe("imagen");
        expect(meta.etiqueta).toBe("comparación");
        expect(meta.datos.a).toMatchObject({ nombre: "Ana 🧝", nivel: 27, xpMes: 6870, racha: 12, voz: 7200 * 30 });
        expect(meta.datos.b).toMatchObject({ nombre: "Luis", nivel: 31, xpMes: 12480, racha: 4, voz: 3600 * 20 });
        const t = texto(payload);
        expect(t).toContain("PLATINO · #");
        expect(t).toContain("**5000 XP** · 450 / ");
        expect(t).toContain("**9000 XP** · 900 / ");
        expect(t).toContain("💰 Economía:");
        expect(t).toContain("🍿 Plex:");
        expect(t).not.toContain("XP del mes");
        expect(t).not.toContain("Nivel 27");
        expect(t).not.toContain("Racha");
        const respaldo = texto(await metaDe(payload).sinImagen());
        expect(respaldo).toContain(`📆 XP del mes: **${fmtNumero(6870)}**`);
        expect(respaldo).toContain(`📆 XP del mes: **${fmtNumero(12480)}**`);

        const ctx = interaccion({ guild, guildId: g, user: { id: "mira" } });
        const prep = await prepararImagen(ctx, payload);
        expect(prep.conImagen).toBe(true);
        const item = itemGaleria(prep.payload);
        expect(item.description).toContain("Comparación entre Ana");
        expect(item.description).not.toMatch(/Economía|Plex|99999|77777/i);
        const svg = dibujo.dibujarComparar((await meta.preparar(ctx)).dibujo);
        expect(svg).toContain("VS");
        for (const etiqueta of ["Nivel", "XP del mes", "Logros", "Racha", "Horas en voz"]) expect(svg).toContain(etiqueta);
        expect(svg).toContain("Ana");
        expect(svg).toContain("Luis");
        expect(svg).toContain(fmtNumero(6870));
        expect(svg).toContain(fmtNumero(12480));
        expect(svg).not.toMatch(/Economía|Plex/);
        expect(svg).not.toContain("🧝");
        expect(sinEmojis(svg)).toBe(true);
    });

    test("con economía o Plex ocultos no se dibuja ni se describe nada de lo oculto", async () => {
        const g = nuevoId("g-comp-oculto");
        const ana = nuevoId("ana-oc");
        const luis = nuevoId("luis-oc");
        const guild = guildDe(g, [miembro(ana, "Ana"), miembro(luis, "Luis")]);
        persona(g, ana, { nivel: 10, voz: 3600, racha: 2, xpMes: 100, efectivo: 123456, banco: 654321 });
        persona(g, luis, { nivel: 12, voz: 7200, racha: 3, xpMes: 200, efectivo: 111222, banco: 333444 });
        plexLinks.setLink(g, ana, "t-ana", "ana");
        plexLinks.setLink(g, luis, "t-luis", "luis");
        db.prepare(
            "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, 'primer_mensaje', 1, ?)",
        ).run(g, ana, Date.now());
        privacidadFijar(ana, true);
        plexTrofeos.setOculto(g, luis, true);
        const payload = await comparar.buildComparar(guild, "mira", ana, luis);
        const meta = metaDe(payload);
        expect(meta.tipo).toBe("imagen");
        const ctx = interaccion({ guild, guildId: g, user: { id: "mira" } });
        const descripcion = meta.descripcion(meta.datos);
        expect(descripcion).not.toMatch(/Economía|Plex|Oculto|123456|654321|111222|333444/i);
        const svg = dibujo.dibujarComparar((await meta.preparar(ctx)).dibujo);
        expect(svg).not.toMatch(/Economía|Plex|Oculto|123456|654321|111222|333444/);
        expect(texto(payload)).toContain("🙈 Oculto");
    });

    test("sin avatar, con nombres largos y con cifras a cero no se rompe; reutiliza y redibuja al cambiar", async () => {
        const g = nuevoId("g-comp-reuso");
        const ana = nuevoId("ana-r");
        const luis = nuevoId("luis-r");
        const guild = guildDe(g, [
            miembro(ana, "Un nombre larguísimo con emojis 🐉✨ y 中文 para comparar"),
            miembro(luis, "Otro nombre también bastante largo"),
        ]);
        persona(g, ana, { nivel: 5, voz: 0, racha: 0, xpMes: 0 });
        persona(g, luis, { nivel: 5, voz: 0, racha: 0, xpMes: 0 });
        const payload = await comparar.buildComparar(guild, "mira", ana, luis);
        const ctx = interaccion({ guild, guildId: g, user: { id: "mira" } });
        const svg = dibujo.dibujarComparar((await metaDe(payload).preparar(ctx)).dibujo);
        expect(svg).toContain("VS");
        expect(svg).not.toMatch(/🐉|中文|✨/);
        expect(sinEmojis(svg)).toBe(true);

        const msg = { id: "m-comp", flags: FLAG_V2, interaction: { user: { id: "mira" } } };
        const ctx1 = interaccion({ guild, guildId: g, user: { id: "mira" }, message: msg });
        const p1 = await prepararImagen(ctx1, await comparar.buildComparar(guild, "mira", ana, luis));
        const nombre = p1.info.nombre;
        const ctx2 = interaccion({
            guild,
            guildId: g,
            user: { id: "mira" },
            message: { ...msg, attachments: [{ id: "att-comp", name: nombre }] },
        });
        const espia = jest.spyOn(dibujo, "renderizarComparar");
        const p2 = await prepararImagen(ctx2, await comparar.buildComparar(guild, "mira", ana, luis));
        expect(posibleReuso(p2)).toBe(true);
        expect(espia).not.toHaveBeenCalled();
        expect(p2.info.reutilizada).toBe(true);
        const p3 = await prepararImagen(ctx1, await comparar.buildComparar(guild, "mira", ana, luis));
        expect(p3.info.nombre).toBe(nombre);

        db.prepare("INSERT OR REPLACE INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, ?, ?, 500, 1)").run(
            g,
            ana,
            `${mesActual()}-10`,
        );
        const p4 = await prepararImagen(
            interaccion({ guild, guildId: g, user: { id: "mira" } }),
            await comparar.buildComparar(guild, "mira", ana, luis),
        );
        expect(p4.info.nombre).not.toBe(nombre);
    });

    test("si falla el dibujo sale el texto completo sin imagen; los botones de comparar siguen igual", async () => {
        jest.spyOn(dibujo, "renderizarComparar").mockRejectedValueOnce(new Error("sin resvg"));
        const g = nuevoId("g-comp-fallo");
        const ana = nuevoId("ana-f");
        const luis = nuevoId("luis-f");
        const guild = guildDe(g, [miembro(ana, "Ana"), miembro(luis, "Luis")]);
        persona(g, ana, { nivel: 10, voz: 3600, racha: 2, xpMes: 40 });
        persona(g, luis, { nivel: 12, voz: 7200, racha: 3, xpMes: 80 });
        const payload = await comparar.buildComparar(guild, "mira", ana, luis);
        const fallo = await prepararImagen(interaccion({ guild, guildId: g }), payload);
        expect(fallo.conImagen).toBe(false);
        expect(fallo.fallback).toBeTruthy();
        const respaldo = await fallo.fallback();
        expect(galeria(respaldo)).toBeUndefined();
        expect(texto(respaldo)).toContain("Perfiles lado a lado");
        expect(texto(respaldo)).toContain("Ana");
        expect(texto(respaldo)).toContain("Luis");
        expect(ids(respaldo)).toEqual([`perfil_comparar_mira_${ana}`, `perfil_clogros_mira_${ana}_${luis}_a_0`]);
    });
});

function privacidadFijar(userId, oculta) {
    require("../src/systems/privacidadEconomia").fijar(userId, oculta);
}

function posibleReuso(prep) {
    return prep.payload && prep.payload.attachments && prep.payload.attachments.length > 0;
}

describe("🍿 Plex: resumen dibujado", () => {
    test("horas, películas, series e idiomas coinciden con el texto y usan el apodo", async () => {
        const g = ayudaPlex.nuevoGuild("g-plex-img");
        const u = "disc-1";
        ayudaPlex.vincular(g, 1);
        ayudaPlex.bibliotecaCompleta(g);
        ayudaPlex.peli(g, "p1", "Peli 1", 2000);
        ayudaPlex.peli(g, "p2", "Peli 2", 2001);
        ayudaPlex.serie(g, "dark", "Dark", { 1: [1, 2] });
        ayudaPlex.verPeli(g, 1, "p1", "Peli 1", 2000, { audio: "en", subs: "es" });
        ayudaPlex.verPeli(g, 1, "p2", "Peli 2", 2001, { audio: "es", subs: "no" });
        ayudaPlex.verEps(
            g,
            1,
            "dark",
            "Dark",
            [
                [1, 1],
                [1, 2],
            ],
            { audio: "en", subs: "es" },
        );
        const guild = guildDe(g, [miembro(u, "Duende 🐉")]);
        const payload = perfil.buildPlex(guild, u, u);
        const meta = metaDe(payload);
        expect(meta.tipo).toBe("imagen");
        expect(meta.etiqueta).toBe("plex");
        expect(meta.datos).toMatchObject({ tipo: "plex", nombre: "Duende 🐉", horas: 4, peliculas: 2, series: 1, propio: true });
        expect(meta.datos.idiomas).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ audio: "es", nombre: "Castellano", pct: 25 }),
                expect.objectContaining({ audio: "en", nombre: "Inglés", pct: 75 }),
            ]),
        );
        const t = texto(payload);
        expect(t).toContain("Series terminadas: **1**");
        expect(t).toContain("### 🔥 Récords");
        expect(t).toContain("### 🎯 Te falta poco");
        expect(t).toContain("4 h en un día");
        expect(t).toContain("Inglés: 📝 VOSE 75 %");
        expect(t).not.toContain("**4 h** · 2 películas");
        expect(t).not.toContain("Castellano **25 %**");
        expect(t).not.toContain("Inglés **75 %**");
        const respaldo = texto(await metaDe(payload).sinImagen());
        expect(respaldo).toContain("**4 h** · 2 películas");
        expect(respaldo).toContain("Castellano **25 %**");
        expect(respaldo).toContain("Inglés **75 %**");
        const ctx = interaccion({ guild, guildId: g, user: { id: u } });
        const prep = await prepararImagen(ctx, payload);
        expect(prep.conImagen).toBe(true);
        const item = itemGaleria(prep.payload);
        expect(item.description).toContain("Tu Plex");
        expect(item.description).not.toContain("🐉");
        const svg = dibujo.dibujarPlex((await meta.preparar(ctx)).dibujo);
        expect(svg).toContain("TU PLEX");
        expect(svg).toContain("Duende");
        expect(svg).toContain("Castellano 25%");
        expect(svg).toContain("Inglés 75%");
        expect(svg).toContain("películas");
        expect(svg).toContain("series");
        expect(svg).not.toContain("🐉");
        expect(sinEmojis(svg)).toBe(true);
    });

    test("el de otra persona dice SU PLEX y con Plex oculto o sin vincular no se dibuja", async () => {
        const g = ayudaPlex.nuevoGuild("g-plex-img-otro");
        ayudaPlex.vincular(g, 1, 2);
        ayudaPlex.bibliotecaCompleta(g);
        ayudaPlex.peli(g, "p1", "Peli 1", 2000);
        ayudaPlex.verPeli(g, 1, "p1", "Peli 1", 2000, { audio: "en", subs: "es" });
        ayudaPlex.verPeli(g, 2, "p1", "Peli 1", 2000, { audio: "es", subs: "no" });
        const guild = guildDe(g, [miembro("disc-1", "Ana"), miembro("disc-2", "Luis")]);
        const propio = perfil.buildPlex(guild, "disc-1", "disc-1");
        const ajeno = perfil.buildPlex(guild, "disc-1", "disc-2");
        expect(metaDe(propio).datos.propio).toBe(true);
        expect(metaDe(ajeno).datos.propio).toBe(false);
        expect(metaDe(ajeno).datos.nombre).toBe("Luis");
        const ctx = interaccion({ guild, guildId: g, user: { id: "disc-1" } });
        const p1 = await prepararImagen(ctx, propio);
        const p2 = await prepararImagen(ctx, ajeno);
        expect(p1.info.nombre).not.toBe(p2.info.nombre);
        expect(dibujo.dibujarPlex((await metaDe(ajeno).preparar(ctx)).dibujo)).toContain("SU PLEX");

        plexTrofeos.setOculto(g, "disc-2", true);
        const oculto = perfil.buildPlex(guild, "disc-1", "disc-2");
        expect(metaDe(oculto).tipo).toBe("cabecera");
        expect(texto(oculto)).toContain("ha ocultado sus logros de Plex");
        expect(JSON.stringify(oculto)).not.toContain("Peli 1");
        const propioOculto = perfil.buildPlex(guild, "disc-2", "disc-2");
        expect(metaDe(propioOculto).tipo).toBe("imagen");

        const g2 = ayudaPlex.nuevoGuild("g-plex-img-sin");
        const guild2 = guildDe(g2, [miembro("disc-9", "Sin Plex")]);
        const sinCuenta = perfil.buildPlex(guild2, "disc-9", "disc-9");
        expect(metaDe(sinCuenta).tipo).toBe("cabecera");
        expect(texto(sinCuenta)).toContain("No tienes la cuenta de Plex vinculada");
    });

    test("sin datos de idioma, con cinco idiomas, nombre largo o emojis no se rompe", () => {
        const vacio = dibujo.dibujarPlex({ nombre: "Ana", horas: 0, peliculas: 0, series: 0, idiomas: [], propio: true });
        expect(vacio).toContain("Sin datos de idioma");
        expect(vacio).toContain("TU PLEX");
        const muchos = dibujo.dibujarPlex({
            nombre: "Un nombre larguísimo 🐉✨ 中文",
            horas: 123456,
            peliculas: 9876,
            series: 543,
            idiomas: [
                { audio: "es", nombre: "Castellano", pct: 40 },
                { audio: "lat", nombre: "Latino", pct: 10 },
                { audio: "en", nombre: "Inglés", pct: 30 },
                { audio: "ja", nombre: "Japonés", pct: 15 },
                { audio: "otro", nombre: "Otros", pct: 5 },
            ],
            propio: false,
        });
        expect(muchos).toContain("SU PLEX");
        for (const nombre of ["Castellano 40%", "Latino 10%", "Inglés 30%", "Japonés 15%", "Otros 5%"]) expect(muchos).toContain(nombre);
        expect(sinEmojis(muchos)).toBe(true);
        expect(dibujo.altoPlex({ idiomas: new Array(5).fill({ nombre: "X", pct: 20 }) })).toBeGreaterThan(335);
    });

    test("reutiliza el adjunto, redibuja si cambia el apodo y si falla el dibujo sale el texto", async () => {
        const g = ayudaPlex.nuevoGuild("g-plex-img-reuso");
        const u = "disc-1";
        ayudaPlex.vincular(g, 1);
        ayudaPlex.bibliotecaCompleta(g);
        ayudaPlex.peli(g, "p1", "Peli 1", 2000);
        ayudaPlex.verPeli(g, 1, "p1", "Peli 1", 2000, { audio: "es", subs: "no" });
        const member = miembro(u, "Duende");
        const guild = guildDe(g, [member]);
        const msg = { id: "m-plex", flags: FLAG_V2, interaction: { user: { id: u } } };
        const ctx = interaccion({ guild, guildId: g, user: { id: u }, message: msg });
        const p1 = await prepararImagen(ctx, perfil.buildPlex(guild, u, u));
        const nombre = p1.info.nombre;
        expect(nombre).toMatch(/^perfil-plex-[0-9a-f]{12}\.png$/);
        const ctxReuso = interaccion({
            guild,
            guildId: g,
            user: { id: u },
            message: { ...msg, attachments: [{ id: "att-plex", name: nombre }] },
        });
        const espia = jest.spyOn(dibujo, "renderizarPlex");
        const p2 = await prepararImagen(ctxReuso, perfil.buildPlex(guild, u, u));
        expect(espia).not.toHaveBeenCalled();
        expect(p2.payload.attachments).toEqual([{ id: "att-plex", filename: nombre }]);
        member.displayName = "Apodo nuevo";
        const ctxNuevo = interaccion({ guild, guildId: g, user: { id: u } });
        const p3 = await prepararImagen(ctxNuevo, perfil.buildPlex(guild, u, u));
        expect(p3.info.nombre).not.toBe(nombre);

        limpiarCachesImagen();
        jest.spyOn(dibujo, "renderizarPlex").mockRejectedValueOnce(new Error("sin resvg"));
        const fallo = await prepararImagen(interaccion({ guild, guildId: g, user: { id: u } }), perfil.buildPlex(guild, u, u));
        expect(fallo.conImagen).toBe(false);
        const respaldo = await fallo.fallback();
        expect(galeria(respaldo)).toBeUndefined();
        expect(texto(respaldo)).toContain("Tu Plex");
        expect(texto(respaldo)).toContain("**1 h**");
    });
});

describe("⭐ Vitrina: vista previa dibujada", () => {
    const logros = ["primer_mensaje", "charlatan_100", "veterano_1000"];
    const nombreLogro = (id) => achievements.CATALOG.find((a) => a.id === id).name;

    test("dibuja avatar, color de nombre y los logros elegidos antes de confirmar", async () => {
        const g = nuevoId("g-vit");
        const u = nuevoId("u-vit");
        const rolRosa = { id: "rol-rosa", name: "🎨 Rosa" };
        const guild = guildDe(g, [miembro(u, "Duende 🧚", { roles: [rolRosa] })]);
        persona(g, u);
        completar(g, u, logros);
        vitrina.fijar(g, u, [logros[0], logros[1]]);
        const payload = vitrinaPanel.pantalla(g, u, u, { guild });
        const meta = metaDe(payload);
        expect(meta.tipo).toBe("imagen");
        expect(meta.etiqueta).toBe("vitrina");
        expect(meta.datos).toMatchObject({
            tipo: "vitrina",
            nombre: "Duende 🧚",
            colorNombre: "#ff6fb5",
            colorTexto: "Rosa",
            vitrina: [nombreLogro(logros[0]), nombreLogro(logros[1])],
        });
        const t = texto(payload);
        expect(t).toContain("Página 1/1 · 3 logros");
        expect(t).not.toContain(nombreLogro(logros[0]));
        expect(t).not.toContain(nombreLogro(logros[1]));
        const ctx = interaccion({ guild, guildId: g, user: { id: u } });
        const prep = await prepararImagen(ctx, payload);
        expect(prep.conImagen).toBe(true);
        const item = itemGaleria(prep.payload);
        expect(item.description).toContain("Vista previa de la tarjeta");
        expect(item.description).toContain("Rosa");
        const svg = dibujo.dibujarVitrina((await meta.preparar(ctx)).dibujo);
        expect(svg).toContain("VISTA PREVIA");
        expect(svg).toContain("Color de nombre: Rosa");
        expect(svg).toContain(`Vitrina: ${nombreLogro(logros[0])}`);
        expect(svg).toContain(`fill="#ff6fb5"`);
        expect(svg).not.toContain("🧚");
        expect(sinEmojis(svg)).toBe(true);
    });

    test("vitrina vacía, sin color, nombre largo y sin avatar no rompen; cambiar de logros redibuja", async () => {
        const g = nuevoId("g-vit-vacia");
        const u = nuevoId("u-vit-vacia");
        const guild = guildDe(g, [miembro(u, "Un nombre larguísimo con emojis 🐉✨ y 中文")]);
        persona(g, u);
        completar(g, u, logros);
        vitrina.fijar(g, u, []);
        const vacia = vitrinaPanel.pantalla(g, u, u, { guild });
        expect(metaDe(vacia).datos.vitrina).toEqual([]);
        expect(texto(vacia)).toContain("Página 1/1 · 3 logros");
        expect(texto(vacia)).not.toContain(nombreLogro(logros[0]));
        const ctx = interaccion({ guild, guildId: g, user: { id: u } });
        const svgVacia = dibujo.dibujarVitrina((await metaDe(vacia).preparar(ctx)).dibujo);
        expect(svgVacia).toContain("Vitrina: vacía");
        expect(svgVacia).toContain("Color de nombre: sin color");
        expect(svgVacia).not.toMatch(/🐉|中文|✨/);
        expect(sinEmojis(svgVacia)).toBe(true);

        const p1 = await prepararImagen(interaccion({ guild, guildId: g, user: { id: u } }), vacia);
        const update = jest.fn(async () => ({ id: "msg" }));
        const select = interaccion({
            guild,
            guildId: g,
            user: { id: u, username: "u" },
            customId: `perfil_vitrinasel_${u}_${u}_0`,
            values: [logros[0], logros[1], logros[2]],
            deferUpdate: jest.fn(async () => {}),
            editReply: update,
        });
        await perfilCmd.handleSelect(null, select);
        const previa = update.mock.calls[0][0];
        expect(vitrina.obtener(g, u)).toEqual([]);
        expect(texto(previa)).toContain("sin guardar");
        expect(texto(previa)).not.toContain(nombreLogro(logros[0]));
        expect(galeria(previa)).toBeDefined();
        expect(galeria(previa).items[0].media.url).not.toBe(`attachment://${p1.info.nombre}`);

        const guardar = botonesV2(previa).find((b) => b.label === "✅ Guardar");
        const updateGuardar = jest.fn(async () => ({ id: "msg" }));
        const botonGuardar = interaccion({
            guild,
            guildId: g,
            user: { id: u, username: "u" },
            customId: guardar.custom_id,
            deferUpdate: jest.fn(async () => {}),
            editReply: updateGuardar,
        });
        await perfilCmd.handleButton(null, botonGuardar);
        const guardada = updateGuardar.mock.calls[0][0];
        expect(vitrina.obtener(g, u)).toEqual([logros[0], logros[1], logros[2]]);
        expect(texto(guardada)).toContain("Vitrina guardada");
        expect(texto(guardada)).not.toContain(nombreLogro(logros[0]));
        expect(galeria(guardada)).toBeDefined();

        // Con la misma vitrina en el mismo mensaje se reutiliza el adjunto.
        const nombre = guardada.files[0].name;
        const espia = jest.spyOn(dibujo, "renderizarVitrina");
        const update2 = jest.fn(async () => ({ id: "msg" }));
        const segunda = interaccion({
            guild,
            guildId: g,
            user: { id: u, username: "u" },
            customId: `perfil_vitrinasel_${u}_${u}_0`,
            values: [logros[0], logros[1], logros[2]],
            message: {
                id: "msg",
                flags: FLAG_V2,
                interaction: { user: { id: u } },
                attachments: [{ id: "att-vit", name: nombre }],
            },
            deferUpdate: jest.fn(async () => {}),
            editReply: update2,
        });
        await perfilCmd.handleSelect(null, segunda);
        const payload2 = update2.mock.calls[0][0];
        expect(espia).not.toHaveBeenCalled();
        expect(payload2.attachments).toEqual([{ id: "att-vit", filename: nombre }]);
    });

    test("si falla el dibujo o la subida sale el texto de la vitrina sin imagen", async () => {
        const g = nuevoId("g-vit-fallo");
        const u = nuevoId("u-vit-fallo");
        const guild = guildDe(g, [miembro(u, "Duende")]);
        persona(g, u);
        completar(g, u, logros);
        vitrina.fijar(g, u, [logros[0]]);
        const payload = vitrinaPanel.pantalla(g, u, u, { guild });
        jest.spyOn(dibujo, "renderizarVitrina").mockRejectedValueOnce(new Error("sin resvg"));
        const fallo = await prepararImagen(interaccion({ guild, guildId: g, user: { id: u } }), payload);
        expect(fallo.conImagen).toBe(false);
        const respaldo = await fallo.fallback();
        expect(galeria(respaldo)).toBeUndefined();
        expect(texto(respaldo)).toContain("Vitrina de logros");
        expect(texto(respaldo)).toContain(nombreLogro(logros[0]));

        const editReply = jest
            .fn()
            .mockRejectedValueOnce(new Error("subida fallida"))
            .mockImplementationOnce(async () => ({ id: "ok" }));
        const ctxSubida = interaccion({ guild, guildId: g, user: { id: u }, editReply });
        await enviarConImagen(ctxSubida, "editReply", vitrinaPanel.pantalla(g, u, u, { guild }));
        expect(editReply).toHaveBeenCalledTimes(2);
        const segunda = editReply.mock.calls[1][0];
        expect(galeria(segunda)).toBeUndefined();
        expect(texto(segunda)).toContain("En tu vitrina");
    });
});
