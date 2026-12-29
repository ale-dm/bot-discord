// 👤 Perfil con la tarjeta dibujada (#684): animación de una sola vez al abrir, fija al repintar, reutilizar el
// adjunto, respaldo sin imagen cuando falla el dibujo o la subida, y privacidad/ vitrina en los datos de la tarjeta.
// BD en memoria, sin Discord ni red (los avatares fallan rápido y se dibuja la inicial).
const { GifReader } = require("omggif");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const xp = require("../src/systems/xpSystem");
const achievements = require("../src/systems/achievementsSystem");
const plexLinks = require("../src/systems/plexLinks");
const plexTrofeos = require("../src/systems/plexTrofeos");
const privacidad = require("../src/systems/privacidadEconomia");
const vitrina = require("../src/systems/logros/vitrina");
const presentaciones = require("../src/systems/presentaciones");
const guildSettings = require("../src/systems/guildSettings");
const perfilCmd = require("../src/commands/progresion/perfil");
const perfil = require("../src/paneles/perfil");
const perfilDibujo = require("../src/paneles/perfilDibujo");
const { prepararImagen } = require("../src/paneles/perfil/imagen");
const { metaDe, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { texto, ids, botones } = require("./helpers/v2");

const G = "g-perfil-tarjeta";
let n = 0;
const nuevoId = (prefijo) => `${prefijo}-${++n}`;

const miembro = (id, nombre = id, avatar = "https://cdn.example/avatar.png") => ({
    id,
    displayName: nombre,
    user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => avatar },
});

function guildDe(id, miembros = []) {
    const cache = new Map(miembros.map((m) => [m.id, m]));
    return {
        id,
        name: "Servidor de pruebas",
        memberCount: Math.max(miembros.length, 1),
        members: { cache, fetch: jest.fn(async (userId) => cache.get(userId) || null) },
        roles: { cache: new Map() },
        iconURL: () => "https://cdn.example/icono.png",
    };
}

function persona(g, userId, { nivel = 27, xpActual = 340, xpTotal = 12500, voz = 86400, streak = 12 } = {}) {
    dinero.asegurarCuenta(userId);
    db.prepare("UPDATE banco SET enMano = 2500, saldo = 4000 WHERE userId = ?").run(userId);
    db.prepare(
        `INSERT INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos, streak_dias, streak_max)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(guildId, userId) DO UPDATE SET xp = excluded.xp, xp_total = excluded.xp_total, nivel = excluded.nivel,
           voz_segundos = excluded.voz_segundos, streak_dias = excluded.streak_dias, streak_max = excluded.streak_max`,
    ).run(g, userId, xpActual, xpTotal, nivel, voz, streak, streak);
    xp.ensureGuildDefaults(g);
}

const avatarPng = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");
const children = (payload) => payload.components[0].toJSON().components || [];
const galeria = (payload) => children(payload).find((c) => c.type === 12);
const galeriaUrl = (payload) => galeria(payload)?.items?.[0]?.media?.url;
const sinGaleria = (payload) => !children(payload).some((c) => c.type === 12);

function interaccion(extra = {}) {
    const idResp = extra.idResp || nuevoId("resp");
    return {
        guildId: G,
        user: { id: "u", username: "u", tag: "u" },
        member: { id: "u", roles: { cache: new Map() } },
        options: { getUser: () => null, getString: () => null, getBoolean: () => false },
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: idResp } })),
        editReply: jest.fn(async () => ({ id: idResp })),
        reply: jest.fn(async () => ({ resource: { message: { id: idResp } } })),
        deferUpdate: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
}

beforeEach(() => {
    limpiarCachesImagen();
    guildSettings.setSetting(G, "logros.enabled", true);
});

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
});

describe("👤 Perfil: tarjeta dibujada y sus respaldos (#684)", () => {
    test("al abrir /perfil sale la tarjeta animada una sola vez y debajo racha, voz, dinero, recompensa y presentación", async () => {
        const u = nuevoId("abre");
        db.prepare("INSERT INTO xp_diaria (guildId, userId, dia, xp) VALUES (?, ?, '2026-12-27', 120)").run(G, u);
        persona(G, u);
        presentaciones.guardar(u, "Vengo por el casino");
        const g = guildDe(G, [miembro(u, "DuendeDePrueba")]);
        let diferido = false;
        const i = interaccion({
            guild: g,
            user: { id: u, username: "DuendeDePrueba", tag: "DuendeDePrueba" },
            deferReply: jest.fn(async () => {
                diferido = true;
                return { interaction: { responseMessageId: nuevoId("resp") } };
            }),
            editReply: jest.fn(async () => ({ id: nuevoId("msg") })),
        });
        const espia = jest.spyOn(perfilDibujo, "generarGifTarjeta").mockImplementation(async () => {
            expect(diferido).toBe(true);
            return perfilDibujo.generarGifDe(
                "tarjeta",
                {
                    nombre: "DuendeDePrueba",
                    rango: "PLATINO",
                    nivel: 27,
                    xp: 340,
                    xpNecesidad: 2000,
                    puesto: 1,
                    vitrina: [],
                    xpDias: [],
                    media: 0,
                },
                { bucle: false, ancho: 700 },
            );
        });
        await perfilCmd.run(null, i);
        expect(espia).toHaveBeenCalledTimes(1);
        expect(i.deferReply).toHaveBeenCalledTimes(1);
        expect(i.editReply).toHaveBeenCalledTimes(1);
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        const nombre = payload.files[0].name;
        expect(nombre).toMatch(/^perfil-tarjeta-animada-[0-9a-f]{12}\.gif$/);
        expect(galeriaUrl(payload)).toBe(`attachment://${nombre}`);
        expect(payload.attachments).toEqual([]);
        const gif = payload.files[0].attachment;
        expect(gif.slice(0, 6).toString()).toBe("GIF89a");
        expect(gif.includes(Buffer.from("NETSCAPE2.0"))).toBe(false);
        const lector = new GifReader(gif);
        expect(lector.loopCount()).toBe(null);
        expect(lector.width).toBe(700);
        const t = texto(payload);
        expect(t).toContain("### 🗂️ Secciones");
        expect(t).toContain("### 📈 Progreso");
        expect(t).toContain("### 🙋 Sobre mí");
        expect(t).toContain("🎙️ 24,0 h en voz");
        expect(t).toContain("💵 2500 en mano · 🏦 4000 en el banco");
        expect(t).toContain("Vengo por el casino");
        expect(t).not.toMatch(/^## /m);
    });

    test("al volver a la pestaña la tarjeta sale fija; repetir sin cambios reutiliza el adjunto ya subido", async () => {
        const u = nuevoId("fija");
        persona(G, u);
        const g = guildDe(G, [miembro(u, "DuendeFijo", null)]);
        const msg = { id: "m1", flags: FLAG_V2, interaction: { user: { id: u } }, components: [] };
        const i1 = interaccion({
            customId: `perfil_ver_${u}_${u}`,
            guild: g,
            user: { id: u, username: "DuendeFijo" },
            message: msg,
            deferUpdate: jest.fn(async () => {}),
            editReply: jest.fn(async () => ({ id: "m1" })),
        });
        await perfilCmd.handleButton(null, i1);
        const fija = i1.editReply.mock.calls[0][0];
        const nombreFijo = fija.files[0].name;
        expect(nombreFijo).toMatch(/^perfil-tarjeta-[0-9a-f]{12}\.png$/);
        expect(fija.attachments).toEqual([]);
        expect(galeriaUrl(fija)).toBe(`attachment://${nombreFijo}`);

        const espia = jest.spyOn(perfilDibujo, "renderizarTarjeta");
        const msgConAdjunto = { ...msg, attachments: [{ id: "att-fija", name: nombreFijo }] };
        const i2 = interaccion({
            customId: `perfil_ver_${u}_${u}`,
            guild: g,
            user: { id: u, username: "DuendeFijo" },
            message: msgConAdjunto,
            deferUpdate: jest.fn(async () => {}),
            editReply: jest.fn(async () => ({ id: "m1" })),
        });
        await perfilCmd.handleButton(null, i2);
        const reutilizada = i2.editReply.mock.calls[0][0];
        expect(espia).not.toHaveBeenCalled();
        expect(reutilizada.files).toBeUndefined();
        expect(reutilizada.attachments).toEqual([{ id: "att-fija", filename: nombreFijo }]);
        expect(galeriaUrl(reutilizada)).toBe(`attachment://${nombreFijo}`);
        expect(reutilizada.content).toBeNull();
        expect(reutilizada.embeds).toEqual([]);
    });

    test("al cambiar de pestaña se sustituye la imagen y no queda el adjunto viejo", async () => {
        const u = nuevoId("tab");
        persona(G, u);
        const g = guildDe(G, [miembro(u, "DuendeTab")]);
        const i = interaccion({
            customId: `perfil_plex_${u}_${u}`,
            guild: g,
            user: { id: u, username: "DuendeTab" },
            message: {
                id: "m-tab",
                flags: FLAG_V2,
                interaction: { user: { id: u } },
                attachments: [{ id: "att-viejo", name: "perfil-tarjeta-000000000000.png" }],
            },
            deferUpdate: jest.fn(async () => {}),
            editReply: jest.fn(async () => ({ id: "m-tab" })),
        });
        await perfilCmd.handleButton(null, i);
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.files).toHaveLength(1);
        expect(payload.files[0].name).toMatch(/^perfil-cabecera-[0-9a-f]{12}\.png$/);
        expect(payload.attachments).toEqual([]);
        expect(galeriaUrl(payload)).toBe(`attachment://${payload.files[0].name}`);
        expect(payload.files[0].name).not.toContain("000000000000");
    });

    test("si falla el dibujo de la tarjeta sale la pantalla sin imagen con todos los datos en texto", async () => {
        const u = nuevoId("fallo");
        const GF = `${G}-fallo`;
        persona(GF, u, { nivel: 27, xpActual: 340, xpTotal: 12500 });
        db.prepare(
            "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, 'primer_mensaje', 1, ?)",
        ).run(GF, u, Date.now());
        vitrina.fijar(GF, u, ["primer_mensaje"]);
        const nombreLogro = achievements.CATALOG.find((a) => a.id === "primer_mensaje").name;
        presentaciones.guardar(u, "Prueba de respaldo");
        const g = guildDe(GF, [miembro(u, "DuendeRespaldo")]);
        jest.spyOn(perfilDibujo, "generarGifTarjeta").mockRejectedValue(new Error("resvg caído"));
        jest.spyOn(perfilDibujo, "renderizarTarjeta").mockRejectedValue(new Error("resvg caído"));
        const i = interaccion({
            guild: g,
            guildId: GF,
            user: { id: u, username: "DuendeRespaldo", tag: "DuendeRespaldo" },
            editReply: jest.fn(async () => ({ id: nuevoId("msg") })),
        });
        await perfilCmd.run(null, i);
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.files).toBeUndefined();
        expect(payload.attachments || []).toEqual([]);
        expect(sinGaleria(payload)).toBe(true);
        const t = texto(payload);
        expect(t).toContain("DuendeRespaldo");
        expect(t).toContain("PLATINO");
        expect(t).toContain("Nivel 27");
        expect(t).toContain("12500");
        expect(t).toContain("📈 XP · últimos 30 días");
        expect(t).toContain("Todavía sin historial de XP diaria.");
        expect(t).toContain(nombreLogro);
        expect(t).toContain("Prueba de respaldo");
        expect(botones(payload).map((b) => b.label)).toEqual(expect.arrayContaining(["Abrir ▸", "👤 Perfil", "💰 Economía"]));
        expect(ids(payload)).toContain(`perfil_psec_${u}_${u}_progreso`);
        expect(ids(payload)).toContain(`perfil_psec_${u}_${u}_sobremi`);
    });

    test("si falla la subida de la imagen se repite la pantalla sin imagen", async () => {
        const u = nuevoId("subida");
        persona(G, u);
        const g = guildDe(G, [miembro(u, "DuendeSubida")]);
        const editReply = jest
            .fn()
            .mockRejectedValueOnce(new Error("400 UNFURLED_MEDIA_ITEM_REFERENCED_ATTACHMENT_NOT_FOUND"))
            .mockImplementationOnce(async () => ({ id: "m-ok" }));
        const i = interaccion({
            guild: g,
            user: { id: u, username: "DuendeSubida", tag: "DuendeSubida" },
            editReply,
        });
        await perfilCmd.run(null, i);
        expect(editReply).toHaveBeenCalledTimes(2);
        const fallback = editReply.mock.calls[1][0];
        expect(fallback.files).toBeUndefined();
        expect(fallback.attachments || []).toEqual([]);
        expect(sinGaleria(fallback)).toBe(true);
        expect(texto(fallback)).toContain("DuendeSubida");
        expect(texto(fallback)).toContain("Nivel");
        expect(texto(fallback)).toContain("🏆 Ranking");
        expect(texto(fallback)).toContain("🎙️ Voz");
    });

    test("si la animación falla sale la imagen fija", async () => {
        const u = nuevoId("animfalla");
        persona(G, u);
        const g = guildDe(G, [miembro(u, "DuendeFijo")]);
        jest.spyOn(perfilDibujo, "generarGifTarjeta").mockRejectedValue(new Error("gif roto"));
        const i = interaccion({
            guild: g,
            user: { id: u, username: "DuendeFijo" },
            editReply: jest.fn(async () => ({ id: nuevoId("msg") })),
        });
        await perfilCmd.run(null, i);
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.files[0].name).toMatch(/^perfil-tarjeta-[0-9a-f]{12}\.png$/);
        expect(galeriaUrl(payload)).toBe(`attachment://${payload.files[0].name}`);
    });

    test("si la animación tarda más de 2 s, la tarjeta sale fija en PNG", async () => {
        const u = nuevoId("animlenta");
        persona(G, u);
        const g = guildDe(G, [miembro(u, "DuendeLento", null)]);
        jest.useFakeTimers();
        const generar = jest
            .spyOn(perfilDibujo, "generarGifTarjeta")
            .mockImplementation(() => new Promise((resolve) => setTimeout(() => resolve(Buffer.from("GIF89a")), 3000)));
        const i = interaccion({
            guild: g,
            user: { id: u, username: "DuendeLento" },
            editReply: jest.fn(async () => ({ id: nuevoId("msg") })),
        });
        const corriendo = perfilCmd.run(null, i);
        for (let k = 0; k < 20 && !generar.mock.calls.length; k++) await Promise.resolve();
        expect(generar).toHaveBeenCalledTimes(1);
        await jest.advanceTimersByTimeAsync(5000);
        await corriendo;
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.files[0].name).toMatch(/^perfil-tarjeta-[0-9a-f]{12}\.png$/);
        expect(galeriaUrl(payload)).toBe(`attachment://${payload.files[0].name}`);
    });

    test("un perfil vacío, sin avatar y con nombre largo y emojis no rompe la tarjeta", async () => {
        const u = nuevoId("vacio");
        const GV = `${G}-vacio`;
        dinero.asegurarCuenta(u);
        const nombreLargo = "UnNombreLarguísimo🐉✨中文QueNoCabeEnLaTarjeta";
        const miembroRaro = {
            id: u,
            displayName: "Un nombre larguísimo 🐉 con emojis ✨ y 中文",
            user: { id: u, username: nombreLargo, globalName: nombreLargo, bot: false, displayAvatarURL: () => null },
            roles: { cache: new Map() },
        };
        const g = guildDe(GV, [miembroRaro]);
        const i = interaccion({
            guild: g,
            guildId: GV,
            user: { id: u, username: nombreLargo, tag: nombreLargo },
            editReply: jest.fn(async () => ({ id: nuevoId("msg") })),
        });
        await perfilCmd.run(null, i);
        const payload = i.editReply.mock.calls[0][0];
        expect(payload.files[0].name).toMatch(/^perfil-tarjeta-animada-[0-9a-f]{12}\.gif$/);
        expect(galeriaUrl(payload)).toBe(`attachment://${payload.files[0].name}`);
        const t = texto(payload);
        expect(t).toContain("### 📈 Progreso");
        expect(t).not.toContain("Sin racha activa");
        expect(t).not.toContain("Sin recompensa siguiente");
    });

    test("la tarjeta no lleva dinero ni vitrina de Plex oculta para otros, y el rango va sin emoji", async () => {
        const u = nuevoId("privacidad");
        persona(G, u);
        privacidad.fijar(u, true);
        plexLinks.setLink(G, u, "tautulli-secreto", "secreto");
        plexTrofeos.setOculto(G, u, true);
        db.prepare(
            "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, 'primer_mensaje', 1, ?), (?, ?, 'plex_horas_10', 10, ?)",
        ).run(G, u, Date.now(), G, u, Date.now());
        vitrina.fijar(G, u, ["primer_mensaje", "plex_horas_10"]);
        const g = guildDe(G, [miembro(u, "DuendeSecreto")]);
        const otra = nuevoId("otra");
        const propio = await perfil.buildPerfil(g, u, u, null, { tarjeta: true });
        const ajeno = await perfil.buildPerfil(g, otra, u, null, { tarjeta: true });
        const metaPropia = metaDe(propio);
        const metaAjena = metaDe(ajeno);
        expect(metaPropia.tipo).toBe("tarjeta");
        expect(metaPropia.dibujo.rango).toMatch(/^[A-Z ]+$/);
        const nombrePrimero = achievements.CATALOG.find((a) => a.id === "primer_mensaje").name;
        expect(metaPropia.dibujo.vitrina).toContain(nombrePrimero);
        expect(metaPropia.dibujo.vitrina).toContain(achievements.CATALOG.find((a) => a.id === "plex_horas_10").name);
        expect(metaAjena.dibujo.vitrina).toContain(nombrePrimero);
        expect(metaAjena.dibujo.vitrina).not.toContain(achievements.CATALOG.find((a) => a.id === "plex_horas_10").name);
        expect(JSON.stringify(metaAjena.dibujo)).not.toMatch(/efectivo|banco|dinero/i);
        const fallbackAjeno = await metaAjena.sinImagen();
        expect(texto(fallbackAjeno)).not.toContain("💰 Dinero");
        expect(ids(fallbackAjeno)).toContain(`perfil_psec_${otra}_${u}_progreso`);
        expect(ids(fallbackAjeno)).toContain(`perfil_psec_${otra}_${u}_sobremi`);
    });
    test("si el avatar de la tarjeta falla una vez, la siguiente pulsación la dibuja con avatar y con otro nombre", async () => {
        const u = nuevoId("avatar-tarjeta");
        persona(G, u);
        const g = guildDe(G, [miembro(u, "DuendeAvatar")]);
        let llamadas = 0;
        global.fetch = jest.fn(async () => {
            llamadas++;
            if (llamadas === 1) throw new Error("fallo puntual");
            return { ok: true, arrayBuffer: async () => avatarPng };
        });
        try {
            const espia = jest.spyOn(perfilDibujo, "renderizarTarjeta");
            const msg = { id: "m-avt", flags: FLAG_V2, interaction: { user: { id: u } }, components: [] };
            const i1 = interaccion({
                customId: `perfil_ver_${u}_${u}`,
                guild: g,
                user: { id: u, username: "DuendeAvatar" },
                message: msg,
                deferUpdate: jest.fn(async () => {}),
                editReply: jest.fn(async () => ({ id: "m-avt" })),
            });
            await perfilCmd.handleButton(null, i1);
            const primera = i1.editReply.mock.calls[0][0];
            expect(espia.mock.calls[0][0].avatar).toBeNull();
            const nombreMalo = primera.files[0].name;
            const i2 = interaccion({
                customId: `perfil_ver_${u}_${u}`,
                guild: g,
                user: { id: u, username: "DuendeAvatar" },
                message: { ...msg, attachments: [{ id: "att-mala", name: nombreMalo }] },
                deferUpdate: jest.fn(async () => {}),
                editReply: jest.fn(async () => ({ id: "m-avt" })),
            });
            await perfilCmd.handleButton(null, i2);
            const segunda = i2.editReply.mock.calls[0][0];
            expect(espia.mock.calls.at(-1)[0].avatar).toEqual(avatarPng);
            expect(segunda.files[0].name).not.toBe(nombreMalo);
            expect(galeriaUrl(segunda)).toBe(`attachment://${segunda.files[0].name}`);
        } finally {
            global.fetch = async () => {
                throw new Error("fetch no permitido en tests");
            };
        }
    });
    test("la tarjeta, el respaldo y la cabecera usan el apodo del servidor, y si cambia la imagen se redibuja", async () => {
        const u = nuevoId("apodo");
        persona(G, u);
        const m = miembro(u, "Apodo");
        m.user.username = "usuario_real";
        const g = guildDe(G, [m]);
        const ctx = { guild: g, user: { id: u }, member: m, message: null };
        const p1 = await perfil.buildPerfil(g, u, u, null, { tarjeta: true });
        const meta1 = metaDe(p1);
        expect(meta1.dibujo.nombre).toBe("Apodo");
        const respaldo = await meta1.sinImagen();
        expect(texto(respaldo)).toContain("**Apodo**");
        expect(texto(respaldo)).not.toContain("usuario_real");
        const prep1 = await prepararImagen(ctx, p1);
        const espia = jest.spyOn(perfilDibujo, "renderizarCabecera");
        await prepararImagen(ctx, perfil.buildPlex(g, u, u));
        expect(espia.mock.calls.at(-1)[0].nombre).toBe("Apodo");
        m.displayName = "ApodoNuevo";
        const p2 = await perfil.buildPerfil(g, u, u, null, { tarjeta: true });
        expect(metaDe(p2).dibujo.nombre).toBe("ApodoNuevo");
        const prep2 = await prepararImagen(ctx, p2);
        expect(prep1.conImagen).toBe(true);
        expect(prep2.conImagen).toBe(true);
        expect(prep2.info.nombre).not.toBe(prep1.info.nombre);
    });
});
