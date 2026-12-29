// 🖼️ Imágenes de /perfil de #1075: gráfico del patrimonio en 💰 Economía, medallas en 🏅 Logros y línea del dinero
// en 📜 Movimientos. Cifras iguales que el texto, economía oculta sin dinero ajeno, logros secretos o de Plex
// ocultos sin revelar, pocos días con «desde el DD/MM», patrimonio 0 o negativo sin romper, reutilización del
// adjunto, doble pulsación y respaldo en texto si falla el dibujo o la subida. BD en memoria, sin Discord ni red.
const db = require("../src/core/db");
const { fmtNumero } = require("../src/core/formato");
const { madridDateStr } = require("../src/systems/xp/rachas");
const { sumarDias } = require("../src/core/zonaMadrid");
const dinero = require("../src/systems/dinero");
const achievements = require("../src/systems/achievementsSystem");
const plexLinks = require("../src/systems/plexLinks");
const plexTrofeos = require("../src/systems/plexTrofeos");
const privacidad = require("../src/systems/privacidadEconomia");
const perfil = require("../src/paneles/perfil");
const economia = require("../src/paneles/economia");
const perfilCmd = require("../src/commands/progresion/perfil");
const perfilDinero = require("../src/perfil/dinero");
const perfilDibujo = require("../src/paneles/perfilDibujo");
const { prepararImagen, enviarConImagen } = require("../src/paneles/perfil/imagen");
const { metaDe, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { texto, campo, ids } = require("./helpers/v2");

let n = 0;
const nuevoId = (prefijo) => `${prefijo}-${++n}`;
const miembro = (id, nombre = id) => ({
    id,
    displayName: nombre,
    user: { id, username: "usuario_real", globalName: "usuario_real", bot: false, displayAvatarURL: () => null },
    roles: { cache: new Map() },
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
function interaccion(extra = {}) {
    const id = nuevoId("resp");
    return {
        guildId: "g",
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
const galeriaUrl = (payload) => galeria(payload)?.items?.[0]?.media?.url;
const sinEmojis = (valor) => !/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/u.test(String(valor));
const diaCorto = (dia) => `${Number(dia.slice(8, 10))}/${Number(dia.slice(5, 7))}`;

function cuenta(g, id, { efectivo = 0, banco = 0, negocios = 0, ttcl = 0 } = {}) {
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ?, saldo = ?, negro = 0 WHERE userId = ?").run(efectivo, banco, id);
    if (negocios > 0) {
        db.prepare(
            "INSERT OR REPLACE INTO negocios_usuario (userId, tipo, guildId, pagado, comprado_en, ultimo_ingreso_dia) VALUES (?, 'lavanderia', ?, ?, ?, '2026-01-01')",
        ).run(id, g, negocios, Date.now());
    }
    if (ttcl > 0) {
        db.prepare("INSERT OR REPLACE INTO cripto_carteras (userId, cripto, cantidad) VALUES (?, 'TTCL', ?)").run(id, ttcl);
    }
}
const filaDiaria = db.prepare("INSERT OR REPLACE INTO patrimonio_diario (userId, dia, total) VALUES (?, ?, ?)");
const logro = db.prepare(
    "INSERT OR REPLACE INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, ?, ?, ?)",
);

beforeEach(() => {
    limpiarCachesImagen();
});

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
});

describe("💰 Economía: donut del patrimonio (#1075)", () => {
    test("el gráfico lleva las mismas cifras que el texto y el apodo del servidor, y se reutiliza si no cambia", async () => {
        const g = nuevoId("g-eco");
        const u = nuevoId("u-eco");
        const guild = guildDe(g, [miembro(u, "Apodo 🐉 del bosque")]);
        cuenta(g, u, { efectivo: 12300, banco: 48200, negocios: 25000, ttcl: 95 });
        const payload = await economia.buildEconomia({ viewerId: u, nombre: "usuario_real", guildId: g, guild });
        const meta = metaDe(payload);
        expect(meta.tipo).toBe("imagen");
        expect(meta.etiqueta).toBe("patrimonio");
        expect(meta.datos).toMatchObject({
            nombre: "Apodo 🐉 del bosque",
            efectivo: 12300,
            banco: 48200,
            negocios: 25000,
            cripto: 9500,
            total: 95000,
        });
        const t = texto(payload);
        expect(t).toContain("### 🗂️ Secciones");
        // Con imagen no se repiten las cifras que pinta el donut; sin imagen salen en el texto.
        const respaldo = await economia.buildEconomia({ viewerId: u, nombre: "usuario_real", guildId: g, guild, sinDibujo: true });
        expect(campo(respaldo, "💵 Efectivo")).toContain(fmtNumero(12300));
        expect(campo(respaldo, "🏦 Banco")).toContain(fmtNumero(48200));
        expect(campo(respaldo, "💰 Total")).toContain(fmtNumero(60500));
        const neto = campo(respaldo, "🏦 Patrimonio neto");
        for (const cifra of [95000, 48200, 12300, 25000, 9500]) expect(neto).toContain(fmtNumero(cifra));
        const fuera = await economia.buildEconomia({
            viewerId: u,
            nombre: "usuario_real",
            guildId: g,
            guild,
            sinDibujo: true,
            seccion: "fuera",
        });
        expect(texto(fuera)).toContain("Cartera cripto");

        const ctx = interaccion({ guild });
        const prep = await meta.preparar(ctx);
        const svg = perfilDibujo.dibujarEconomia(prep.dibujo);
        expect(svg).toContain("TU PATRIMONIO");
        expect(svg).toContain("Apodo");
        expect(svg).not.toContain("usuario_real");
        expect(svg).not.toContain("🐉");
        expect(sinEmojis(svg)).toBe(true);
        for (const cifra of [95000, 48200, 12300, 25000, 9500]) expect(svg).toContain(fmtNumero(cifra));
        expect(svg).toContain("Banco");
        expect(svg).toContain("Efectivo");
        expect(svg).toContain("Negocios");
        expect(svg).toContain("Cripto");

        const primera = await prepararImagen(ctx, payload);
        expect(primera.conImagen).toBe(true);
        expect(primera.payload.files[0].name).toMatch(/^perfil-economia-[0-9a-f]{12}\.png$/);
        expect(primera.payload.files[0].attachment.slice(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
        expect(galeriaUrl(primera.payload)).toBe(`attachment://${primera.payload.files[0].name}`);
        expect(primera.payload.attachments).toEqual([]);
        expect(texto(primera.payload)).not.toContain("## 💰 Economía");

        const nombre = primera.payload.files[0].name;
        const espia = jest.spyOn(perfilDibujo, "renderizarEconomia");
        const reuso = await prepararImagen(
            interaccion({ guild, message: { ...ctx.message, attachments: [{ id: "att-eco", name: nombre }] } }),
            payload,
        );
        expect(reuso.conImagen).toBe(true);
        expect(reuso.info.reutilizada).toBe(true);
        expect(espia).not.toHaveBeenCalled();
        expect(reuso.payload.attachments).toEqual([{ id: "att-eco", filename: nombre }]);

        // Si cambia el apodo del servidor se redibuja con el nuevo.
        guild.members.cache.get(u).displayName = "Apodo Nuevo";
        const nueva = await economia.buildEconomia({ viewerId: u, nombre: "usuario_real", guildId: g, guild });
        expect(metaDe(nueva).datos.nombre).toBe("Apodo Nuevo");
        const segunda = await prepararImagen(interaccion({ guild }), nueva);
        expect(segunda.payload.files[0].name).not.toBe(nombre);
        expect(perfilDibujo.dibujarEconomia((await metaDe(nueva).preparar(interaccion({ guild }))).dibujo)).toContain("Apodo Nuevo");
    });

    test("patrimonio a cero o negativo no rompe el gráfico y con la economía oculta no se dibuja nada ajeno", async () => {
        const g = nuevoId("g-eco-lim");
        const u = nuevoId("u-cero");
        dinero.asegurarCuenta(u);
        db.prepare("UPDATE banco SET enMano = 0, saldo = 0, negro = 0 WHERE userId = ?").run(u);
        const svgCero = perfilDibujo.dibujarEconomia({ nombre: "Cero", efectivo: 0, banco: 0, negocios: 0, cripto: 0 });
        expect(svgCero).toContain("TU PATRIMONIO");
        expect(svgCero).toContain("Cero");
        expect(svgCero).toContain(">0<");
        expect(svgCero).not.toMatch(/NaN|Infinity|undefined/);
        const svgNeg = perfilDibujo.dibujarEconomia({ nombre: "Negativo", efectivo: -500, banco: -100, negocios: -20, cripto: -30 });
        expect(svgNeg).not.toMatch(/NaN|Infinity|undefined/);
        expect(svgNeg).toContain("-650");
        expect(svgNeg).toContain("-500");
        expect(svgNeg).toContain("-100");

        const ceros = await economia.buildEconomia({ viewerId: u, nombre: "Cero", guildId: g });
        expect(metaDe(ceros).datos.total).toBe(0);
        const prepCero = await metaDe(ceros).preparar(interaccion({ guild: guildDe(g, [miembro(u, "Cero")]) }));
        expect(() => perfilDibujo.dibujarEconomia(prepCero.dibujo)).not.toThrow();

        const duena = nuevoId("u-oculta");
        cuenta(g, duena, { efectivo: 7777, banco: 8888 });
        privacidad.fijar(duena, true);
        const ajena = await economia.buildEconomia({ viewerId: "mira", targetId: duena, nombre: "Oculta", guildId: g });
        expect(metaDe(ajena)).toBeNull();
        expect(texto(ajena)).toMatch(/ha ocultado su economía/);
        expect(texto(ajena)).not.toContain(fmtNumero(7777));
        expect(JSON.stringify(ajena)).not.toContain("perfil-economia");
        const propia = await economia.buildEconomia({ viewerId: duena, nombre: "Oculta", guildId: g });
        expect(metaDe(propia).tipo).toBe("imagen");
        expect(metaDe(propia).datos.efectivo).toBe(7777);
        const propiaTexto = await economia.buildEconomia({ viewerId: duena, nombre: "Oculta", guildId: g, sinDibujo: true });
        expect(texto(propiaTexto)).toContain(fmtNumero(7777));
    });

    test("si falla el dibujo o la subida sale la Economía completa en texto y sin imagen", async () => {
        const g = nuevoId("g-eco-fallo");
        const u = nuevoId("u-fallo");
        const guild = guildDe(g, [miembro(u, "Duende")]);
        cuenta(g, u, { efectivo: 1200, banco: 3400 });
        const payload = await economia.buildEconomia({ viewerId: u, nombre: "Duende", guildId: g, guild });
        jest.spyOn(perfilDibujo, "renderizarEconomia").mockRejectedValue(new Error("resvg caído"));
        const rota = await prepararImagen(interaccion({ guild }), payload);
        expect(rota.conImagen).toBe(false);
        expect(rota.fallback).toEqual(expect.any(Function));
        const respaldo = await rota.fallback();
        expect(metaDe(respaldo)).toBeNull();
        const t = texto(respaldo);
        expect(t).toContain("## 💰 Economía");
        expect(t).toContain(fmtNumero(1200));
        expect(t).toContain(fmtNumero(3400));
        expect(JSON.stringify(respaldo)).not.toContain("perfil-economia");

        jest.restoreAllMocks();
        limpiarCachesImagen();
        const editReply = jest
            .fn()
            .mockRejectedValueOnce(new Error("400 UNFURLED_MEDIA_ITEM_REFERENCED_ATTACHMENT_NOT_FOUND"))
            .mockImplementationOnce(async () => ({ id: "ok" }));
        await enviarConImagen(interaccion({ guild, editReply }), "editReply", payload);
        expect(editReply).toHaveBeenCalledTimes(2);
        const subido = editReply.mock.calls[1][0];
        expect(subido.files).toBeUndefined();
        expect(galeria(subido)).toBeUndefined();
        expect(texto(subido)).toContain("## 💰 Economía");
        expect(texto(subido)).toContain(fmtNumero(3400));
    });

    test("pulsar dos veces seguidas Economía no duplica adjuntos y la segunda vez reutiliza el primero", async () => {
        const g = nuevoId("g-eco-doble");
        const u = nuevoId("u-doble");
        const guild = guildDe(g, [miembro(u, "Doble")]);
        cuenta(g, u, { efectivo: 5000, banco: 1000 });
        const msg = { id: nuevoId("msg"), flags: FLAG_V2, interaction: { user: { id: u } }, components: [], attachments: [] };
        const base = () => ({
            guild,
            guildId: g,
            user: { id: u, username: "Doble", tag: "Doble" },
            member: { id: u, roles: { cache: new Map() } },
            customId: `perfil_eco_${u}_${u}`,
            message: msg,
            deferUpdate: jest.fn(async () => {}),
            editReply: jest.fn(async () => ({ id: "m" })),
            reply: jest.fn(async () => {}),
        });
        const i1 = base();
        await perfilCmd.handleButton(null, i1);
        const p1 = i1.editReply.mock.calls[0][0];
        const nombre = p1.files[0].name;
        const espia = jest.spyOn(perfilDibujo, "renderizarEconomia");
        msg.attachments = [{ id: "att-eco-doble", name: nombre }];
        const i2 = base();
        await perfilCmd.handleButton(null, i2);
        const p2 = i2.editReply.mock.calls[0][0];
        expect(espia).not.toHaveBeenCalled();
        expect(p2.files).toBeUndefined();
        expect(p2.attachments).toEqual([{ id: "att-eco-doble", filename: nombre }]);
        expect(galeriaUrl(p2)).toBe(`attachment://${nombre}`);
        expect(texto(p2)).not.toContain("## 💰 Economía");
    });
});

describe("🏅 Logros: medallas de la página (#1075)", () => {
    function prepararLogros(g, u, { plex = false } = {}) {
        logro.run(g, u, "primer_mensaje", 1, Date.now());
        logro.run(g, u, "charlatan_100", 100, Date.now());
        logro.run(g, u, "veterano_1000", 700, null);
        logro.run(g, u, "cronista_2500", 100, null);
        const secreto = achievements.CATALOG.find((a) => a.hidden && a.category !== "plex");
        if (secreto) logro.run(g, u, secreto.id, 10, null);
        if (plex) {
            plexLinks.setLink(g, u, "tautulli-u", "usuario-plex");
            logro.run(g, u, "plex_pelis_1", 1, Date.now());
        }
        return secreto;
    }

    test("las medallas y el texto salen de la misma página, con progreso y sin revelar secretos", async () => {
        const g = nuevoId("g-logros");
        const u = nuevoId("u-logros");
        const guild = guildDe(g, [miembro(u, "Duende")]);
        const secreto = prepararLogros(g, u);
        const payload = perfil.buildLogros(g, u, u);
        const meta = metaDe(payload);
        expect(meta.tipo).toBe("imagen");
        expect(meta.etiqueta).toBe("logros");
        expect(meta.datos.completados).toBe(2);
        expect(meta.datos.total).toBeGreaterThan(2);
        const respaldo = perfil.buildLogros(g, u, u, 0, false, "todos", null, { sinDibujo: true });
        expect(texto(respaldo)).toContain(
            `Completados** ${meta.datos.completados}/${meta.datos.total} (${Math.round((2 / meta.datos.total) * 100)}%)`,
        );
        const t = texto(payload);
        for (const item of meta.datos.items) {
            if (!item.secreto) expect(t).toContain(item.nombre);
            if (item.secreto) expect(t).not.toContain("???");
        }
        if (secreto) {
            expect(t).not.toContain(secreto.name);
            expect(JSON.stringify(meta.datos)).not.toContain(secreto.name);
        }
        const svg = perfilDibujo.dibujarLogros(meta.datos);
        expect(svg).toContain("LOGROS");
        expect(svg).toContain(`${meta.datos.completados} de ${meta.datos.total}`);
        expect(sinEmojis(svg)).toBe(true);
        const cerca = perfil.buildLogros(g, u, u, 0, false, "cerca");
        const svgCerca = perfilDibujo.dibujarLogros(metaDe(cerca).datos);
        expect(svgCerca).toContain("Veterano");
        expect(svgCerca).toContain("Cronista");
        expect(svgCerca).toContain("70%");

        const ctx = interaccion({ guild });
        const primera = await prepararImagen(ctx, payload);
        expect(primera.conImagen).toBe(true);
        expect(primera.payload.files[0].name).toMatch(/^perfil-logros-[0-9a-f]{12}\.png$/);
        expect(galeriaUrl(primera.payload)).toBe(`attachment://${primera.payload.files[0].name}`);
        expect(primera.payload.attachments).toEqual([]);
        expect(texto(primera.payload)).not.toContain("## 🏅 Tus logros");

        const nombre = primera.payload.files[0].name;
        const espia = jest.spyOn(perfilDibujo, "renderizarLogros");
        const reuso = await prepararImagen(
            interaccion({ guild, message: { ...ctx.message, attachments: [{ id: "att-log", name: nombre }] } }),
            payload,
        );
        expect(reuso.info.reutilizada).toBe(true);
        expect(espia).not.toHaveBeenCalled();

        // Cambiar de página o de filtro cambia los datos y redibuja.
        const otraPagina = perfil.buildLogros(g, u, u, 1);
        const segunda = await prepararImagen(interaccion({ guild }), otraPagina);
        expect(segunda.payload.files[0].name).not.toBe(nombre);
    });

    test("los logros de Plex ocultos no salen en la imagen ni en el texto si miras el perfil de otra persona", () => {
        const g = nuevoId("g-plex-oculto");
        const u = nuevoId("u-plex");
        prepararLogros(g, u, { plex: true });
        plexTrofeos.setOculto(g, u, true);
        const ajena = perfil.buildLogros(g, "mira", u);
        const meta = metaDe(ajena);
        expect(meta.tipo).toBe("imagen");
        expect(JSON.stringify(meta.datos)).not.toContain("Se apagan las luces");
        expect(JSON.stringify(ajena)).not.toContain("Se apagan las luces");
        expect(texto(ajena)).not.toContain("plex");
        expect(perfilDibujo.dibujarLogros(meta.datos)).not.toContain("Se apagan las luces");
        const propia = perfil.buildLogros(g, u, u);
        expect(JSON.stringify(propia)).toContain("Se apagan las luces");
    });

    test("sin resultados no se dibuja imagen y con nombres largos o emojis las medallas no se rompen", () => {
        const g = nuevoId("g-logros-lim");
        const u = nuevoId("u-logros-lim");
        prepararLogros(g, u);
        const vacia = perfil.buildLogros(g, u, u, 0, false, "q-zzzz");
        expect(metaDe(vacia).tipo).toBe("cabecera");
        expect(texto(vacia)).toContain("No hay logros que coincidan con la búsqueda.");

        const svg = perfilDibujo.dibujarLogros({
            completados: 41,
            total: 96,
            items: [
                { nombre: "🐉 Un logro con un nombre larguísimo que no cabe ni de lejos ✨ 中文", completado: true },
                { nombre: "🎯 Otro nombre muy largo para la medalla pendiente", progreso: 70, objetivo: 100 },
                { nombre: "???", secreto: true },
                { nombre: "Exceso", progreso: 500, objetivo: 100 },
                { nombre: "Sin objetivo", progreso: 10, objetivo: 0 },
            ],
        });
        expect(svg).not.toMatch(/NaN|Infinity|undefined/);
        expect(sinEmojis(svg)).toBe(true);
        expect(svg).toContain("…");
        expect(svg).toContain("100%");
        expect(svg).toContain("0%");
        expect(svg).toContain("?");
        expect(svg).not.toContain("🐉");
        expect(svg).toContain("41 de 96");
    });

    test("si falla el dibujo o la subida de Logros sale la pantalla completa en texto con su cabecera", async () => {
        const g = nuevoId("g-logros-fallo");
        const u = nuevoId("u-logros-fallo");
        const guild = guildDe(g, [miembro(u, "Duende")]);
        prepararLogros(g, u);
        const payload = perfil.buildLogros(g, u, u);
        jest.spyOn(perfilDibujo, "renderizarLogros").mockRejectedValue(new Error("resvg caído"));
        const rota = await prepararImagen(interaccion({ guild }), payload);
        expect(rota.conImagen).toBe(false);
        const respaldo = await rota.fallback();
        expect(metaDe(respaldo).tipo).toBe("cabecera");
        expect(texto(respaldo)).toContain("## 🏅 Tus logros");
        expect(texto(respaldo)).toContain("Completados** ");
        expect(JSON.stringify(respaldo)).not.toContain("perfil-logros");

        jest.restoreAllMocks();
        limpiarCachesImagen();
        const editReply = jest
            .fn()
            .mockRejectedValueOnce(new Error("400 Attachment not found"))
            .mockImplementationOnce(async () => ({ id: "ok" }));
        await enviarConImagen(interaccion({ guild, editReply }), "editReply", payload);
        expect(editReply).toHaveBeenCalledTimes(2);
        const subido = editReply.mock.calls[1][0];
        expect(subido.files).toBeUndefined();
        expect(metaDe(subido).tipo).toBe("cabecera");
        expect(texto(subido)).toContain("Completados");
    });

    test("pulsar dos veces seguidas Logros reutiliza el adjunto y un filtro conserva su título en el extra", async () => {
        const g = nuevoId("g-logros-doble");
        const u = nuevoId("u-logros-doble");
        const guild = guildDe(g, [miembro(u, "Doble")]);
        prepararLogros(g, u);
        const msg = { id: nuevoId("msg"), flags: FLAG_V2, interaction: { user: { id: u } }, components: [], attachments: [] };
        const base = (extra = {}) => ({
            guild,
            guildId: g,
            user: { id: u, username: "Doble", tag: "Doble" },
            member: { id: u, roles: { cache: new Map() } },
            customId: `perfil_logros_${u}_${u}_0_0_tab`,
            message: msg,
            deferUpdate: jest.fn(async () => {}),
            editReply: jest.fn(async () => ({ id: "m" })),
            reply: jest.fn(async () => {}),
            ...extra,
        });
        const i1 = base();
        await perfilCmd.handleButton(null, i1);
        const p1 = i1.editReply.mock.calls[0][0];
        const nombre = p1.files[0].name;
        const espia = jest.spyOn(perfilDibujo, "renderizarLogros");
        msg.attachments = [{ id: "att-log-doble", name: nombre }];
        const i2 = base();
        await perfilCmd.handleButton(null, i2);
        const p2 = i2.editReply.mock.calls[0][0];
        expect(espia).not.toHaveBeenCalled();
        expect(p2.files).toBeUndefined();
        expect(p2.attachments).toEqual([{ id: "att-log-doble", filename: nombre }]);

        const filtrado = perfil.buildLogros(g, u, u, 0, false, "recientes");
        const metaFiltro = metaDe(filtrado);
        expect(metaFiltro.extraTitulo).toContain("Últimos conseguidos");
        const conImagen = await prepararImagen(interaccion({ guild }), filtrado);
        expect(texto(conImagen.payload)).toContain("Últimos conseguidos");
    });
});

describe("📜 Movimientos: línea del dinero en 30 días (#1075)", () => {
    test("dibuja la línea con el neto y las fechas iguales que el texto y reutiliza el adjunto", async () => {
        const g = nuevoId("g-mov");
        const u = nuevoId("u-mov");
        const guild = guildDe(g, [miembro(u, "Duende")]);
        dinero.asegurarCuenta(u);
        const hoy = madridDateStr(new Date());
        for (let i = 29; i >= 0; i--) filaDiaria.run(u, sumarDias(hoy, -i), 100 + (29 - i) * 10);
        db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'Ruleta', 50, 'casino')").run(
            u,
            new Date().toISOString(),
        );
        const payload = economia.buildMovimientos(u, u);
        const meta = metaDe(payload);
        expect(meta.tipo).toBe("imagen");
        expect(meta.etiqueta).toBe("movimientos");
        expect(meta.datos.puntos).toHaveLength(30);
        expect(meta.datos.neto).toBe(290);
        const t = texto(payload);
        expect(t).not.toContain("Tu dinero · últimos 30 días");
        expect(t).not.toContain("Cambio neto (30 días)");
        expect(t).toContain("Página 1 de 1 · 1 movimientos");
        expect(t).toContain("Ruleta · **+50**");
        const respaldo = texto(economia.buildMovimientos(u, u, "todo", 0, { sinDibujo: true }));
        expect(respaldo).toContain("Tu dinero · últimos 30 días");
        expect(respaldo).toContain("Cambio neto (30 días): **+290** 🪙");
        expect(respaldo).not.toContain("Pocos días de datos");
        const svg = perfilDibujo.dibujarMovimientos(meta.datos);
        expect(svg).toContain("TU DINERO · 30 DÍAS");
        expect(svg).toContain("+290");
        expect(svg).toContain(perfilDibujo.etiquetaDia(meta.datos.puntos[0].dia));
        expect(svg).toContain(perfilDibujo.etiquetaDia(meta.datos.puntos.at(-1).dia));
        expect(svg).not.toMatch(/NaN|Infinity|undefined/);
        expect(sinEmojis(svg)).toBe(true);

        const ctx = interaccion({ guild });
        const primera = await prepararImagen(ctx, payload);
        expect(primera.conImagen).toBe(true);
        expect(primera.payload.files[0].name).toMatch(/^perfil-movimientos-[0-9a-f]{12}\.png$/);
        expect(galeriaUrl(primera.payload)).toBe(`attachment://${primera.payload.files[0].name}`);
        expect(primera.payload.attachments).toEqual([]);
        expect(texto(primera.payload)).toContain("📜 Movimientos");

        const nombre = primera.payload.files[0].name;
        const espia = jest.spyOn(perfilDibujo, "renderizarMovimientos");
        const reuso = await prepararImagen(
            interaccion({ guild, message: { ...ctx.message, attachment: undefined, attachments: [{ id: "att-mov", name: nombre }] } }),
            payload,
        );
        expect(reuso.info.reutilizada).toBe(true);
        expect(espia).not.toHaveBeenCalled();
        expect(reuso.payload.attachments).toEqual([{ id: "att-mov", filename: nombre }]);

        // Un filtro conserva su título en el extra y un cambio en los días redibuja.
        const filtrado = economia.buildMovimientos(u, u, "casino");
        const conFiltro = await prepararImagen(interaccion({ guild }), filtrado);
        expect(texto(conFiltro.payload)).toContain("Casino");
        expect(texto(conFiltro.payload)).toContain("Ruleta");
        filaDiaria.run(u, sumarDias(hoy, -30), 50);
        const otra = economia.buildMovimientos(u, u);
        expect(metaDe(otra).datos.puntos).toHaveLength(30);
    });

    test("con pocos días dice desde cuándo, y con cero o negativo el gráfico no se rompe", () => {
        const u = nuevoId("u-pocos");
        const v = nuevoId("u-cero-neg");
        dinero.asegurarCuenta(u);
        dinero.asegurarCuenta(v);
        const hoy = madridDateStr(new Date());
        const desde = sumarDias(hoy, -2);
        for (let i = 0; i < 3; i++) filaDiaria.run(u, sumarDias(desde, i), 100 + i * 10);
        const pocos = economia.buildMovimientos(u, u);
        const metaPocos = metaDe(pocos);
        expect(metaPocos.tipo).toBe("imagen");
        const tPocos = texto(pocos);
        expect(tPocos).not.toContain("Pocos días de datos");
        const respaldoPocos = texto(economia.buildMovimientos(u, u, "todo", 0, { sinDibujo: true }));
        expect(respaldoPocos).toContain(`Pocos días de datos: desde el ${diaCorto(desde)} (3 de 30 días).`);
        expect(respaldoPocos).toContain("Cambio neto (3 días): **+20** 🪙");
        const svgPocos = perfilDibujo.dibujarMovimientos(metaPocos.datos);
        expect(svgPocos).toContain(`desde el ${perfilDibujo.etiquetaDia(desde)} (3 de 30 días)`);
        expect(svgPocos).toContain("+20");
        expect(svgPocos).not.toMatch(/NaN|Infinity|undefined/);

        filaDiaria.run(v, sumarDias(hoy, -1), 0);
        filaDiaria.run(v, hoy, 0);
        const cero = economia.buildMovimientos(v, v);
        expect(metaDe(cero).tipo).toBe("imagen");
        expect(texto(cero)).not.toContain("Cambio neto");
        expect(texto(economia.buildMovimientos(v, v, "todo", 0, { sinDibujo: true }))).toContain("Cambio neto (2 días): **0** 🪙");
        const svgCero = perfilDibujo.dibujarMovimientos(metaDe(cero).datos);
        expect(svgCero).not.toMatch(/NaN|Infinity|undefined/);
        expect(svgCero).toContain(">0<");

        const neg = nuevoId("u-neg");
        dinero.asegurarCuenta(neg);
        filaDiaria.run(neg, sumarDias(hoy, -2), 100);
        filaDiaria.run(neg, sumarDias(hoy, -1), -50);
        filaDiaria.run(neg, hoy, -200);
        const negativo = economia.buildMovimientos(neg, neg);
        expect(metaDe(negativo).tipo).toBe("imagen");
        expect(texto(negativo)).not.toContain("Cambio neto");
        expect(texto(economia.buildMovimientos(neg, neg, "todo", 0, { sinDibujo: true }))).toContain("Cambio neto (3 días): **-300** 🪙");
        const svgNeg = perfilDibujo.dibujarMovimientos(metaDe(negativo).datos);
        expect(svgNeg).not.toMatch(/NaN|Infinity|undefined/);
        expect(svgNeg).toContain("-300");
        expect(svgNeg).toContain("#ff8a8a");
        // Una sola fila (un día) dibuja un punto y dice desde cuándo.
        const svgUno = perfilDibujo.dibujarMovimientos({
            puntos: [{ dia: hoy, total: 500 }],
            neto: 0,
        });
        expect(svgUno).toContain("desde el");
        expect(svgUno).not.toMatch(/NaN|Infinity|undefined/);
    });

    test("sin historial queda la cabecera y con la economía oculta no se dibuja la línea de otra persona", () => {
        const u = nuevoId("u-sin-hist");
        const oculta = nuevoId("u-oculta-mov");
        dinero.asegurarCuenta(u);
        dinero.asegurarCuenta(oculta);
        const hoy = madridDateStr(new Date());
        filaDiaria.run(u, hoy, 1234);
        filaDiaria.run(oculta, sumarDias(hoy, -1), 100);
        filaDiaria.run(oculta, hoy, 999);
        const sinHist = economia.buildMovimientos(nuevoId("vacio"), nuevoId("vacio"));
        expect(metaDe(sinHist).tipo).toBe("cabecera");
        expect(texto(sinHist)).not.toContain("Cambio neto");

        privacidad.fijar(oculta, true);
        const ajena = economia.buildMovimientos("mira", oculta);
        expect(metaDe(ajena)).toBeNull();
        expect(galeria(ajena)).toBeUndefined();
        expect(texto(ajena)).toMatch(/ha ocultado su economía/);
        expect(JSON.stringify(ajena)).not.toContain("perfil-movimientos");
        expect(texto(ajena)).not.toContain(fmtNumero(999));
        const propia = economia.buildMovimientos(oculta, oculta);
        expect(metaDe(propia).tipo).toBe("imagen");
        expect(metaDe(propia).datos.neto).toBe(899);
    });

    test("si falla la subida de Movimientos sale la pantalla en texto con su cabecera", async () => {
        const g = "g-mov-fallo";
        const u = nuevoId("u-mov-fallo");
        const guild = guildDe(g, [miembro(u, "Duende")]);
        dinero.asegurarCuenta(u);
        const hoy = madridDateStr(new Date());
        filaDiaria.run(u, sumarDias(hoy, -1), 100);
        filaDiaria.run(u, hoy, 300);
        const payload = economia.buildMovimientos(u, u);
        const editReply = jest
            .fn()
            .mockRejectedValueOnce(new Error("400 Attachment not found"))
            .mockImplementationOnce(async () => ({ id: "ok" }));
        await enviarConImagen(interaccion({ guild, editReply }), "editReply", payload);
        expect(editReply).toHaveBeenCalledTimes(2);
        const subido = editReply.mock.calls[1][0];
        expect(subido.files).toBeUndefined();
        expect(metaDe(subido).tipo).toBe("cabecera");
        expect(texto(subido)).toContain("Cambio neto (2 días): **+200** 🪙");
        expect(ids(subido)).toContain(`perfil_ecosec_${u}_${u}_evolucion`);
    });

    test("pulsar dos veces seguidas Movimientos reutiliza el adjunto ya subido", async () => {
        const g = nuevoId("g-mov-doble");
        const u = nuevoId("u-mov-doble");
        const guild = guildDe(g, [miembro(u, "Doble")]);
        dinero.asegurarCuenta(u);
        const hoy = madridDateStr(new Date());
        filaDiaria.run(u, sumarDias(hoy, -1), 100);
        filaDiaria.run(u, hoy, 150);
        db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'Tienda', -10, 'tienda')").run(
            u,
            new Date().toISOString(),
        );
        const msg = { id: nuevoId("msg"), flags: FLAG_V2, interaction: { user: { id: u } }, components: [], attachments: [] };
        const base = () => ({
            guild,
            guildId: g,
            user: { id: u, username: "Doble", tag: "Doble" },
            member: { id: u, roles: { cache: new Map() } },
            customId: `dinero_mov_todo_0_${u}`,
            message: msg,
            deferUpdate: jest.fn(async () => {}),
            editReply: jest.fn(async () => ({ id: "m" })),
            reply: jest.fn(async () => {}),
        });
        const i1 = base();
        await perfilDinero.handleButton(null, i1);
        const p1 = i1.editReply.mock.calls[0][0];
        const nombre = p1.files[0].name;
        const espia = jest.spyOn(perfilDibujo, "renderizarMovimientos");
        msg.attachments = [{ id: "att-mov-doble", name: nombre }];
        const i2 = base();
        await perfilDinero.handleButton(null, i2);
        const p2 = i2.editReply.mock.calls[0][0];
        expect(espia).not.toHaveBeenCalled();
        expect(p2.files).toBeUndefined();
        expect(p2.attachments).toEqual([{ id: "att-mov-doble", filename: nombre }]);
        expect(galeriaUrl(p2)).toBe(`attachment://${nombre}`);
    });
});

test("al mirar a otra persona las imágenes dicen SU y no comparten el adjunto con las propias", async () => {
    const g = nuevoId("g-ajeno");
    const u = nuevoId("u-ajeno");
    const guild = guildDe(g, [miembro(u, "Duende Ajeno")]);
    cuenta(g, u, { efectivo: 1200, banco: 3400 });
    dinero.asegurarCuenta(u);
    const hoy = madridDateStr(new Date());
    filaDiaria.run(u, sumarDias(hoy, -1), 100);
    filaDiaria.run(u, hoy, 300);

    const propia = await economia.buildEconomia({ viewerId: u, nombre: "usuario_real", guildId: g, guild });
    const ajena = await economia.buildEconomia({ viewerId: "mira", targetId: u, nombre: "usuario_real", guildId: g, guild });
    expect(metaDe(propia).datos.propio).toBe(true);
    expect(metaDe(ajena).datos.propio).toBe(false);
    const svgPropia = perfilDibujo.dibujarEconomia((await metaDe(propia).preparar(interaccion({ guild }))).dibujo);
    const svgAjena = perfilDibujo.dibujarEconomia((await metaDe(ajena).preparar(interaccion({ guild }))).dibujo);
    expect(svgPropia).toContain("TU PATRIMONIO");
    expect(svgPropia).not.toContain("SU PATRIMONIO");
    expect(svgAjena).toContain("SU PATRIMONIO");
    expect(svgAjena).not.toContain("TU PATRIMONIO");
    const prepPropia = await prepararImagen(interaccion({ guild }), propia);
    const prepAjena = await prepararImagen(interaccion({ guild }), ajena);
    expect(prepPropia.payload.files[0].name).toMatch(/^perfil-economia-/);
    expect(prepAjena.payload.files[0].name).toMatch(/^perfil-economia-/);
    expect(prepAjena.payload.files[0].name).not.toBe(prepPropia.payload.files[0].name);

    const movPropia = economia.buildMovimientos(u, u);
    const movAjena = economia.buildMovimientos("mira", u);
    expect(metaDe(movPropia).datos.propio).toBe(true);
    expect(metaDe(movAjena).datos.propio).toBe(false);
    expect(texto(economia.buildMovimientos(u, u, "todo", 0, { sinDibujo: true }))).toContain("Tu dinero");
    expect(texto(economia.buildMovimientos("mira", u, "todo", 0, { sinDibujo: true }))).toContain("Su dinero");
    const movSvgPropia = perfilDibujo.dibujarMovimientos(metaDe(movPropia).datos);
    const movSvgAjena = perfilDibujo.dibujarMovimientos(metaDe(movAjena).datos);
    expect(movSvgPropia).toContain("TU DINERO · 30 DÍAS");
    expect(movSvgPropia).not.toContain("SU DINERO · 30 DÍAS");
    expect(movSvgAjena).toContain("SU DINERO · 30 DÍAS");
    expect(movSvgAjena).not.toContain("TU DINERO · 30 DÍAS");
    const movPrepPropia = await prepararImagen(interaccion({ guild }), movPropia);
    const movPrepAjena = await prepararImagen(interaccion({ guild }), movAjena);
    expect(movPrepPropia.payload.files[0].name).toMatch(/^perfil-movimientos-/);
    expect(movPrepAjena.payload.files[0].name).toMatch(/^perfil-movimientos-/);
    expect(movPrepAjena.payload.files[0].name).not.toBe(movPrepPropia.payload.files[0].name);

    expect(perfilDibujo.dibujarMovimientos({ puntos: [], propio: true })).toContain("TU DINERO · 30 DÍAS");
    expect(perfilDibujo.dibujarMovimientos({ puntos: [], propio: false })).toContain("SU DINERO · 30 DÍAS");
});
