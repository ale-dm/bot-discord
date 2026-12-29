// #1262: las subpantallas de 👤 Perfil (Más detalles, Récords, Recompensas, Plex y Comparar) en secciones y
// bloques, sin repetir lo que pinta la imagen, con ℹ️ privado y el origen `_sec_<sección>` conservado.
// BD en memoria y sin Discord ni servicios reales (los dibujos se sustituyen por un PNG mínimo).
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const xp = require("../src/systems/xpSystem");
const guildSettings = require("../src/systems/guildSettings");
const privacidad = require("../src/systems/privacidadEconomia");
const plexLinks = require("../src/systems/plexLinks");
const plexTrofeos = require("../src/systems/plexTrofeos");
const achievements = require("../src/systems/achievementsSystem");
const perfil = require("../src/paneles/perfil");
const comparar = require("../src/paneles/perfil/comparar");
const perfilCmd = require("../src/commands/progresion/perfil");
const perfilDibujo = require("../src/paneles/perfilDibujo");
const { metaDe, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, filas, selects, botones } = require("./helpers/v2");
const ayudaPlex = require("./ayudaPlex");

let n = 0;
const nuevo = (prefijo) => `${prefijo}-${++n}`;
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
        name: "Bosque Encantado",
        memberCount: Math.max(miembros.length, 1),
        members: { cache, fetch: jest.fn(async (userId) => cache.get(userId) || null) },
        roles: { cache: new Map() },
        iconURL: () => "https://cdn.example/icono.png",
    };
}

function persona(g, userId, { nivel = 27, xpActual = 340, xpTotal = 12500, voz = 86400, racha = 12, efectivo = 8294, banco = 48196 } = {}) {
    dinero.asegurarCuenta(userId);
    db.prepare("UPDATE banco SET enMano = ?, saldo = ? WHERE userId = ?").run(efectivo, banco, userId);
    const hoy = require("../src/systems/xp/rachas").madridDateStr(new Date());
    db.prepare(
        `INSERT INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos, streak_dias, streak_max, streak_last_day)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(guildId, userId) DO UPDATE SET xp = excluded.xp, xp_total = excluded.xp_total, nivel = excluded.nivel,
           voz_segundos = excluded.voz_segundos, streak_dias = excluded.streak_dias, streak_max = excluded.streak_max,
           streak_last_day = excluded.streak_last_day`,
    ).run(g, userId, xpActual, xpTotal, nivel, voz, racha, racha, racha >= 2 ? hoy : null);
    xp.ensureGuildDefaults(g);
}

function comprobar(payload, nombre, { imagenMas = false } = {}) {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    expect({ nombre, allowedMentions: payload.allowedMentions }).toEqual({ nombre, allowedMentions: { parse: [] } });
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    if (imagenMas) expect({ nombre, conGaleria: cuenta.componentes + 1 <= 40 }).toEqual({ nombre, conGaleria: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
    const lista = ids(payload);
    expect({ nombre, idsUnicos: new Set(lista).size === lista.length }).toEqual({ nombre, idsUnicos: true });
    for (const id of lista) expect({ nombre, id, largo: id.length <= 100 }).toEqual({ nombre, id, largo: true });
    for (const fila of filas(payload)) expect({ nombre, botones: fila.components.length <= 5 }).toEqual({ nombre, botones: true });
    for (const sel of selects(payload)) expect({ nombre, opciones: (sel.options || []).length <= 25 }).toEqual({ nombre, opciones: true });
    return payload;
}

function interaccion(customId, extra = {}) {
    const usuario = extra.user || { id: "u", username: "u", tag: "u" };
    return {
        customId,
        guild: extra.guild,
        guildId: extra.guildId,
        channelId: "canal-1",
        user: usuario,
        member: { id: usuario.id, roles: { cache: new Map() }, permissions: { has: () => false } },
        client: { users: { fetch: jest.fn(async (id) => ({ id, username: id })) } },
        message: extra.message || {
            id: nuevo("msg"),
            flags: FLAG_V2,
            interaction: { user: { id: usuario.id } },
            components: [],
            attachments: [],
        },
        fields: { getTextInputValue: () => "" },
        reply: jest.fn(async () => ({ resource: { message: { id: nuevo("res") } } })),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => ({ id: nuevo("res") })),
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: nuevo("res") } })),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
}

beforeEach(() => {
    limpiarCachesImagen();
    jest.restoreAllMocks();
    for (const nombre of ["renderizarCabecera", "renderizarRecords", "renderizarRecompensas", "renderizarPlex", "renderizarComparar"]) {
        jest.spyOn(perfilDibujo, nombre).mockResolvedValue(Buffer.from("png"));
    }
});

afterEach(() => {
    jest.restoreAllMocks();
});

function datosPropios(g, u) {
    guildSettings.setSetting(g, "logros.enabled", true);
    persona(g, u);
    db.prepare(
        "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, 'primer_mensaje', 1, ?)",
    ).run(g, u, Date.now());
    db.prepare("INSERT INTO xp_level_history (guildId, userId, nivel, createdAt) VALUES (?, ?, 26, ?)").run(g, u, Date.now() - 86400000);
    db.prepare(
        "INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'Clasificación semanal: El más rico', 500, 'premio')",
    ).run(u, new Date().toISOString());
    const hoy = new Date();
    const dia = db.prepare("INSERT OR REPLACE INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, ?, ?, ?, 5)");
    for (let i = 0; i < 10; i++) {
        dia.run(g, u, new Date(hoy.getTime() - i * 86400000).toISOString().slice(0, 10), 100 + i * 17);
    }
}

test("Más detalles: portada con tres secciones que se abren y vuelven, con todos los datos y el origen conservado", async () => {
    const g = nuevo("g-det");
    const u = nuevo("u");
    const otro = nuevo("otro");
    guildSettings.setSetting(g, "logros.enabled", true);
    datosPropios(g, u);
    persona(g, otro);
    const guild = guildDe(g, [miembro(u, "Duende"), miembro(otro, "Otra")]);
    const hora = require("../src/core/zonaMadrid").momentoMadrid(Date.now()).hora;
    guildSettings.setManySettings(g, {
        "eventos.xp_activo": 1,
        "eventos.xp_mult": 2,
        "eventos.xp_desde": hora,
        "eventos.xp_hasta": (hora + 1) % 24,
    });

    const portada = comprobar(await perfil.buildDetalles(guild, u, u), "detalles portada");
    expect(texto(portada)).toContain("### 🗂️ Secciones\n-# Elige qué parte quieres ver.");
    for (const titulo of ["📈 Progreso", "🎁 Ventajas", "🕒 Hitos y ritmo"]) expect(texto(portada)).toContain(`### ${titulo}`);
    expect(botones(portada).filter((b) => b.label === "Abrir ▸")).toHaveLength(3);
    expect(ids(portada)).toEqual(
        expect.arrayContaining([
            `perfil_detsec_${u}_${u}_progreso`,
            `perfil_detsec_${u}_${u}_ventajas`,
            `perfil_detsec_${u}_${u}_hitos`,
            `perfil_ver_${u}_${u}`,
            `perfil_mas_${u}_${u}`,
        ]),
    );
    expect(metaDe(portada).tipo).toBe("cabecera");

    const conOrigen = comprobar(await perfil.buildDetalles(guild, u, u, { origen: "progreso" }), "detalles con origen");
    expect(ids(conOrigen)).toEqual(
        expect.arrayContaining([`perfil_detsec_${u}_${u}_progreso_sec_progreso`, `perfil_psec_${u}_${u}_progreso`]),
    );

    const progreso = comprobar(await perfil.buildDetalles(guild, u, u, { seccion: "progreso" }), "detalles progreso");
    const tProg = texto(progreso);
    expect(tProg).toContain("### 📈 Progreso\n-# Sección abierta");
    expect(tProg).toContain("### ✨ XP total");
    expect(tProg).toContain("12500");
    expect(tProg).toContain("### 🏅 Logros");
    expect(tProg).toContain("### 🏆 Premios semanales");
    expect(tProg).toContain("### 📈 XP · últimos 30 días");
    expect(tProg).toContain("Total **");
    expect(ids(progreso)).toContain(`perfil_masdetalles_${u}_${u}`);

    const ventajas = comprobar(await perfil.buildDetalles(guild, u, u, { seccion: "ventajas" }), "detalles ventajas");
    expect(texto(ventajas)).toContain("### 🎁 Ventajas en el bot");
    expect(texto(ventajas)).toContain("### ✨ En el nivel 30");

    const hitos = comprobar(await perfil.buildDetalles(guild, u, u, { seccion: "hitos" }), "detalles hitos");
    expect(texto(hitos)).toContain("### 🕒 Últimos hitos\n-# LVL 26");
    expect(texto(hitos)).toContain("### ⏳ A tu ritmo");
    expect(texto(hitos)).toContain("### ✨ Evento de XP");
    expect(texto(hitos)).toContain("⚡ **Happy hour**");

    // Perfil ajeno: sin «a tu ritmo» y sin premios si oculta la economía.
    privacidad.fijar(otro, true);
    db.prepare(
        "INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'Clasificación semanal: El más rico', 500, 'premio')",
    ).run(otro, new Date().toISOString());
    const ajenoProgreso = comprobar(await perfil.buildDetalles(guild, u, otro, { seccion: "progreso" }), "detalles progreso ajeno");
    expect(texto(ajenoProgreso)).not.toContain("Premios semanales");
    const ajenoHitos = texto(await perfil.buildDetalles(guild, u, otro, { seccion: "hitos" }));
    expect(ajenoHitos).not.toContain("A tu ritmo");
    expect(ids(await perfil.buildDetalles(guild, u, otro)).some((id) => id.startsWith("perfil_mas_"))).toBe(false);
    // Una sección inventada vuelve a la portada.
    expect(texto(await perfil.buildDetalles(guild, u, u, { seccion: "inventada" }))).toContain("🗂️ Secciones");
});

test("Más detalles por el comando: abrir, pulsar dos veces, conservar origen y rechazar a otra persona", async () => {
    const g = nuevo("g-det-cmd");
    const u = nuevo("u");
    datosPropios(g, u);
    const guild = guildDe(g, [miembro(u, "Duende"), miembro("otro", "Otra")]);
    const abrir = async (customId, user = u) => {
        const i = interaccion(customId, { guild, guildId: g, user: { id: user, username: user, tag: user } });
        await perfilCmd.handleButton(null, i);
        return i;
    };
    const i1 = await abrir(`perfil_detsec_${u}_${u}_progreso`);
    const i2 = await abrir(`perfil_detsec_${u}_${u}_progreso`);
    expect(i1.editReply).toHaveBeenCalledTimes(1);
    const p1 = comprobar(i1.editReply.mock.calls[0][0], "detalles cmd 1");
    const p2 = comprobar(i2.editReply.mock.calls[0][0], "detalles cmd 2");
    expect(texto(p1)).toBe(texto(p2));
    expect(texto(p1)).toContain("✨ XP total");

    const conOrigen = await abrir(`perfil_detsec_${u}_${u}_hitos_sec_progreso`);
    const pOrigen = comprobar(conOrigen.editReply.mock.calls[0][0], "detalles cmd origen");
    expect(ids(pOrigen)).toEqual(expect.arrayContaining([`perfil_masdetalles_${u}_${u}_sec_progreso`, `perfil_psec_${u}_${u}_progreso`]));
    const volver = await abrir(`perfil_detsec_${u}_${u}_progreso_sec_progreso`);
    expect(texto(volver.editReply.mock.calls[0][0])).toContain("✨ XP total");

    const ajena = await abrir(`perfil_detsec_${u}_${u}_ventajas`, "otro");
    expect(ajena.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió el panel/);
    expect(ajena.editReply).not.toHaveBeenCalled();

    // Botón antiguo: sigue abriendo la portada.
    const vieja = await abrir(`perfil_masdetalles_${u}_${u}`);
    expect(texto(vieja.editReply.mock.calls[0][0])).toContain("🗂️ Secciones");
});

test("Récords: imagen, ℹ️ privado, sin cifras en texto y con la vuelta a su sección", async () => {
    const g = nuevo("g-rec");
    const u = nuevo("u");
    const otro = nuevo("otro");
    datosPropios(g, u);
    const guild = guildDe(g, [miembro(u, "Duende"), miembro(otro, "Otra")]);
    const ins = db.prepare("INSERT OR REPLACE INTO perfil_records (guildId, userId, tipo, valor, dia, desde) VALUES (?, ?, ?, ?, ?, ?)");
    ins.run(g, u, "xp", 1240, "2026-12-03", null);
    ins.run(g, u, "voz", 34200, "2026-10-18", null);
    ins.run(g, u, "racha", 34, null, null);

    const propio = comprobar(await perfil.buildRecords(guild, u, u, { origen: "progreso" }), "records propio", {
        imagenMas: true,
    });
    expect(metaDe(propio).etiqueta).toBe("récords");
    expect(texto(propio)).not.toContain("1.240 XP");
    expect(texto(propio)).not.toContain("34 días");
    expect(ids(propio)).toEqual(
        expect.arrayContaining([
            `perfil_recordsinfo_${u}_${u}`,
            `perfil_psec_${u}_${u}_progreso`,
            `perfil_ver_${u}_${u}`,
            `perfil_mas_${u}_${u}`,
        ]),
    );
    expect(botones(propio).find((b) => b.custom_id === `perfil_recordsinfo_${u}_${u}`).label).toBe("ℹ️");

    const respaldo = await metaDe(propio).sinImagen();
    comprobar(respaldo, "records respaldo");
    expect(texto(respaldo)).toContain("1.240 XP · 3 dic");
    expect(texto(respaldo)).toContain("9,5 horas · 18 oct");
    expect(texto(respaldo)).toContain("**🔥 Mejor racha**\n34 días");

    // Datos parciales: el aviso va en la imagen; sin imagen, en texto.
    ins.run(g, u, "xp", 900, "2026-12-03", "2026-10-28");
    ins.run(g, u, "voz", 7200, "2026-12-01", "2026-11-05");
    const parcial = await perfil.buildRecords(guild, u, u);
    expect(texto(parcial)).not.toContain("⚠️ Tus récords");
    expect(texto(await metaDe(parcial).sinImagen())).toContain("⚠️ Tus récords: XP desde el 28 oct · voz desde el 5 nov.");

    // Sin datos: el mensaje de vacío sí sale aunque haya imagen.
    const vacia = await perfil.buildRecords(guild, u, otro);
    expect(texto(vacia)).toContain("Todavía no hay récords en este perfil.");
    expect(texto(await perfil.buildRecords(guild, u, otro, { sinDibujo: true }))).toContain("Todavía no hay récords en este perfil.");

    // ℹ️ privado, dos veces y solo para quien abrió el panel.
    const info = interaccion(`perfil_recordsinfo_${u}_${u}`, { guild, guildId: g, user: { id: u, username: u, tag: u } });
    await perfilCmd.handleButton(null, info);
    await perfilCmd.handleButton(null, info);
    expect(info.reply).toHaveBeenCalledTimes(2);
    expect(info.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(info.reply.mock.calls[0][0].content).toContain("Los récords se apuntan solos");
    expect(info.update).not.toHaveBeenCalled();
    const infoAjena = interaccion(`perfil_recordsinfo_${u}_${u}`, {
        guild,
        guildId: g,
        user: { id: otro, username: otro, tag: otro },
    });
    await perfilCmd.handleButton(null, infoAjena);
    expect(infoAjena.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió el panel/);
    expect(infoAjena.reply.mock.calls[0][0].content).not.toContain("Los récords se apuntan solos");

    // Botón y pulsación repetida: edita el mismo mensaje sin romper.
    const correr = async () => {
        const i = interaccion(`perfil_records_${u}_${u}`, { guild, guildId: g, user: { id: u, username: u, tag: u } });
        await perfilCmd.handleButton(null, i);
        return i;
    };
    const a = await correr();
    const b = await correr();
    expect(a.editReply).toHaveBeenCalledTimes(1);
    const pCmd = comprobar(a.editReply.mock.calls[0][0], "records cmd 1");
    expect(ids(pCmd)).toContain(`perfil_recordsinfo_${u}_${u}`);
    expect(texto(b.editReply.mock.calls[0][0])).toBe(texto(pCmd));
});

test("Recompensas: imagen de la escalera y ### 🔑 Roles y permisos, sin repetir la escalera en texto", async () => {
    const g = nuevo("g-rew");
    const u = nuevo("u");
    const otro = nuevo("otro");
    datosPropios(g, u);
    persona(g, otro, { nivel: 12 });
    db.prepare("DELETE FROM xp_level_titles WHERE guildId = ?").run(g);
    const titulos = db.prepare("INSERT INTO xp_level_titles (guildId, nivel, title, emoji) VALUES (?, ?, ?, ?)");
    titulos.run(g, 2, "BRONCE", "🥉");
    titulos.run(g, 10, "PLATA", "🥈");
    titulos.run(g, 27, "DIAMANTE", "💎");
    xp.setReward(g, 30, "rol-30", "Rango");
    xp.setRewardDescription(g, 30, "rol-30", "Desbloquea la vitrina de logros");
    xp.setReward(g, 40, "rol-40", "Rango final");
    const guild = guildDe(g, [miembro(u, "Duende"), miembro(otro, "Otra")]);

    const propio = comprobar(perfil.buildRecompensas(guild, u, u, { origen: "progreso" }), "recompensas propio", {
        imagenMas: true,
    });
    const t = texto(propio);
    expect(metaDe(propio).etiqueta).toBe("recompensas");
    expect(t).toContain("Al alcanzar cada nivel el bot te otorga los roles automáticamente.");
    expect(t).toContain("### 🔑 Roles y permisos");
    expect(t).toContain("<@&rol-40>");
    expect(t).toContain("Desbloquea la vitrina de logros");
    expect(t).not.toContain("Tu rango actual");
    expect(t).not.toContain("LVL 27 · DIAMANTE");
    expect(ids(propio)).toEqual(expect.arrayContaining([`perfil_psec_${u}_${u}_progreso`, `perfil_ver_${u}_${u}`, `perfil_mas_${u}_${u}`]));

    const respaldo = await metaDe(propio).sinImagen();
    comprobar(respaldo, "recompensas respaldo");
    expect(texto(respaldo)).toContain("Tu rango actual: **DIAMANTE** (LVL 27)");
    expect(texto(respaldo)).toContain("LVL 27 · DIAMANTE · ← aquí");
    expect(texto(respaldo)).toContain("BRONCE");

    const ajena = comprobar(perfil.buildRecompensas(guild, u, otro), "recompensas ajena");
    expect(texto(ajena)).not.toContain("Su rango actual");
    expect(texto(await metaDe(ajena).sinImagen())).toContain("Su rango actual: **PLATA** (LVL 12)");

    // Sin roles configurados ni rangos: una sola línea de roles y permisos.
    const gVacio = nuevo("g-rew-vacio");
    persona(gVacio, "solo", { nivel: 1 });
    const vacia = comprobar(perfil.buildRecompensas(guildDe(gVacio, [miembro("solo", "Solo")]), "solo", "solo"), "recompensas sin roles");
    expect(texto(vacia)).toContain("### 🔑 Roles y permisos\n-# Sin recompensas · No hay roles configurados aún.");

    // Dos pulsaciones seguidas del botón antiguo.
    const correr = async () => {
        const i = interaccion(`perfil_recompensas_${u}_${u}`, { guild, guildId: g, user: { id: u, username: u, tag: u } });
        await perfilCmd.handleButton(null, i);
        return i;
    };
    const a = await correr();
    const b = await correr();
    expect(texto(comprobar(a.editReply.mock.calls[0][0], "recompensas cmd 1")).length).toBeGreaterThan(0);
    expect(texto(b.editReply.mock.calls[0][0])).toBe(texto(a.editReply.mock.calls[0][0]));
});

describe("🍿 Plex", () => {
    function plexBase(g) {
        guildSettings.setSetting(g, "plex.importacion_pct", 100);
        ayudaPlex.vincular(g, 1, 2);
        ayudaPlex.bibliotecaCompleta(g);
        ayudaPlex.peli(g, "p1", "Peli 1", 2000);
        ayudaPlex.peli(g, "p2", "Peli 2", 2001);
        ayudaPlex.serie(g, "dark", "Dark", { 1: [1, 2, 3, 4, 5] });
        ayudaPlex.verPeli(g, 1, "p1", "Peli 1", 2000, { audio: "en", subs: "es" });
        ayudaPlex.verPeli(g, 1, "p2", "Peli 2", 2001, { audio: "es", subs: "no" });
        ayudaPlex.verEps(g, 1, "dark", "Dark", [[1, 1]], { audio: "en", subs: "es" });
    }

    test("con imagen separa Series y logros, Récords y Te falta poco, sin repetir lo visto ni porcentajes; detalle aparte", async () => {
        const g = ayudaPlex.nuevoGuild("g-plex-1262");
        plexBase(g);
        const guild = guildDe(g, [miembro("disc-1", "Ana"), miembro("disc-2", "Luis")]);
        const visible = comprobar(perfil.buildPlex(guild, "disc-1", "disc-1", { origen: "sobremi" }), "plex propio", {
            imagenMas: true,
        });
        const t = texto(visible);
        expect(metaDe(visible).etiqueta).toBe("plex");
        expect(t).toContain("<@disc-1> · cuenta de Plex **u1**");
        expect(t).toContain("### 📺 Series y logros");
        expect(t).toContain("Series terminadas:");
        expect(t).toContain("### 🔥 Récords");
        expect(t).toContain("### 🎯 Te falta poco");
        expect(t).toContain("4 episodios para terminar *Dark*");
        expect(t).toContain("-# 🇬🇧 Inglés: 📝 VOSE");
        expect(t).not.toContain("⏱️ Visto");
        expect(t).not.toMatch(/Castellano \*\*\d+ %\*\*/);
        expect(t).not.toMatch(/Inglés \*\*\d+ %\*\*/);
        expect(ids(visible)).toEqual(
            expect.arrayContaining([
                `perfil_logros_disc-1_disc-1_0_0_cat-plex_sec_sobremi`,
                `perfil_psec_disc-1_disc-1_sobremi`,
                `perfil_ver_disc-1_disc-1`,
                `perfil_mas_disc-1_disc-1`,
            ]),
        );

        const respaldo = await metaDe(visible).sinImagen();
        comprobar(respaldo, "plex respaldo");
        expect(texto(respaldo)).toContain("⏱️ Visto");
        expect(texto(respaldo)).toContain("🗣️ Idiomas");
        expect(texto(respaldo)).toMatch(/Castellano \*\*\d+ %\*\*/);
        expect(texto(respaldo)).toMatch(/Inglés \*\*\d+ %\*\*/);

        // Pulsar dos veces el botón no rompe y deja la misma pantalla.
        const correr = async () => {
            const i = interaccion("perfil_plex_disc-1_disc-1", { guild, guildId: g, user: { id: "disc-1", username: "ana", tag: "ana" } });
            await perfilCmd.handleButton(null, i);
            return i;
        };
        const a = await correr();
        const b = await correr();
        expect(texto(comprobar(a.editReply.mock.calls[0][0], "plex cmd 1")).length).toBeGreaterThan(0);
        expect(texto(b.editReply.mock.calls[0][0])).toBe(texto(a.editReply.mock.calls[0][0]));
    });

    test("oculto y sin vínculo, una línea; el propio dueño sí ve lo suyo aunque lo tenga oculto", async () => {
        const g = ayudaPlex.nuevoGuild("g-plex-1262-oculto");
        plexBase(g);
        const guild = guildDe(g, [miembro("disc-1", "Ana"), miembro("disc-2", "Luis"), miembro("disc-9", "Sin")]);
        plexTrofeos.setOculto(g, "disc-2", true);
        const oculto = comprobar(perfil.buildPlex(guild, "disc-1", "disc-2"), "plex oculto");
        expect(metaDe(oculto).tipo).toBe("cabecera");
        expect(texto(oculto)).toContain("<@disc-2> ha ocultado sus logros de Plex. 🙈");
        expect(JSON.stringify(oculto)).not.toContain("Peli 1");
        expect(JSON.stringify(oculto)).not.toContain("Series terminadas");
        expect(texto(comprobar(perfil.buildPlex(guild, "disc-2", "disc-2"), "plex propio oculto"))).toContain("Series terminadas");

        const sinCuenta = comprobar(perfil.buildPlex(guild, "disc-9", "disc-9"), "plex sin vínculo");
        expect(metaDe(sinCuenta).tipo).toBe("cabecera");
        expect(texto(sinCuenta)).toMatch(/No tienes la cuenta de Plex vinculada/);
        const sinCuentaAjena = comprobar(perfil.buildPlex(guild, "disc-1", "disc-9"), "plex sin vínculo ajeno");
        expect(texto(sinCuentaAjena)).toMatch(/no tiene la cuenta de Plex vinculada/);
        expect(JSON.stringify(sinCuentaAjena)).not.toContain("Peli");
    });
});

test("Comparar: con imagen, un bloque por persona con solo lo que la imagen no pinta; datos ocultos iguales", async () => {
    const g = nuevo("g-comp");
    const ana = nuevo("ana");
    const luis = nuevo("luis");
    guildSettings.setSetting(g, "logros.enabled", true);
    datosPropios(g, ana);
    persona(g, luis, { nivel: 12, xpActual: 100, xpTotal: 8000, voz: 3600, racha: 0, efectivo: 10, banco: 20 });
    const guild = guildDe(g, [miembro(ana, "Ana"), miembro(luis, "Luis")]);
    db.prepare("INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, ?, ?, 7200)").run(
        g,
        ana,
        `${require("../src/systems/xp/rachas").madridDateStr(new Date()).slice(0, 7)}-02`,
    );
    plexLinks.setLink(g, ana, "t-ana", "ana");
    plexLinks.setLink(g, luis, "t-luis", "luis");
    plexTrofeos.setOculto(g, ana, true);
    privacidad.fijar(luis, true);

    const pen = comprobar(await comparar.buildComparar(guild, "mira", ana, luis, { origen: "progreso" }), "comparar", {
        imagenMas: true,
    });
    const t = texto(pen);
    expect(metaDe(pen).etiqueta).toBe("comparación");
    expect(t).toMatch(/### 👤 Ana\n-# .* · #\d/);
    expect(t).toContain("**12.500 XP** · 340 / ");
    expect(t).toContain("h este mes");
    expect(t).toContain("💰 Economía: 💵 8294 · 🏦 48.196");
    expect(t).not.toContain("### 👤 Ana\n-# **Nivel");
    expect(t).not.toContain("XP del mes");
    expect(t).not.toContain("logros (");
    expect(t).not.toContain("Racha:");
    expect(t).not.toContain("en voz ·");
    expect(t).toContain("💰 Economía: 🙈 Oculto");
    expect(t).toContain("🍿 Plex: 🙈 Oculto");
    expect(t).toContain("Cada columna respeta lo que esa persona haya ocultado.");
    expect(ids(pen)).toEqual(
        expect.arrayContaining([
            `perfil_comparar_mira_${ana}_sec_progreso`,
            `perfil_clogros_mira_${ana}_${luis}_a_0_sec_progreso`,
            `perfil_psec_mira_${ana}_progreso`,
        ]),
    );

    const respaldo = comprobar(await metaDe(pen).sinImagen(), "comparar respaldo");
    const tr = texto(respaldo);
    expect(tr).toContain("**Nivel 27**");
    expect(tr).toContain("XP del mes");
    expect(tr).toContain("logros (");
    expect(tr).toContain("Racha:");
    expect(tr).toContain("en voz ·");
    expect(tr).toContain("💰 Economía: 🙈 Oculto");
    expect(tr).toContain("🍿 Plex: 🙈 Oculto");
    // Sin cuenta vinculada.
    const g2 = nuevo("g-comp-sin");
    datosPropios(g2, "a");
    persona(g2, "b");
    const sinPlex = texto(await comparar.buildComparar(guildDe(g2, [miembro("a"), miembro("b")]), "mira", "a", "b"));
    expect(sinPlex).toContain("🍿 Plex: Sin cuenta vinculada");
});

test("peor caso: nombres e ids largos, muchas ventajas, hitos, roles, logros y Plex caben sin repetir ids", async () => {
    const g = nuevo("g-1262-max");
    const u = "1234567890123456789";
    const v = "9876543210987654321";
    const nombreLargo = "Un nombre larguísimo 🐉✨ y 中文 para la muestra repetido ".repeat(3).slice(0, 180);
    guildSettings.setSetting(g, "logros.enabled", true);
    guildSettings.setSetting(g, "plex.importacion_pct", 100);
    guildSettings.setManySettings(g, { "eventos.xp_activo": 1, "eventos.xp_mult": 2, "eventos.xp_desde": 0, "eventos.xp_hasta": 23 });
    persona(g, u, { nivel: 50, xpActual: 999999, xpTotal: 123456789, voz: 99999999, racha: 999, efectivo: 999999, banco: 999999 });
    persona(g, v, { nivel: 49, xpTotal: 98765432, voz: 88888888, efectivo: 888888, banco: 888888 });
    const guild = guildDe(g, [miembro(u, nombreLargo), miembro(v, nombreLargo)]);
    const hoy = new Date();
    const dia = db.prepare("INSERT OR REPLACE INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, ?, ?, ?, 5)");
    for (let i = 0; i < 30; i++) dia.run(g, u, new Date(hoy.getTime() - i * 86400000).toISOString().slice(0, 10), 999999);
    for (let i = 0; i < 4; i++) {
        db.prepare("INSERT INTO xp_level_history (guildId, userId, nivel, createdAt) VALUES (?, ?, ?, ?)").run(
            g,
            u,
            50 - i,
            Date.now() - i * 86400000,
        );
    }
    db.prepare(
        "INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'Clasificación semanal: El más rico', 500, 'premio')",
    ).run(u, new Date().toISOString());
    for (const a of achievements.CATALOG) {
        db.prepare(
            "INSERT OR REPLACE INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, ?, 1, ?)",
        ).run(g, u, a.id, Date.now());
    }
    // Muchos roles y permisos con textos largos.
    const insRol = db.prepare(
        "INSERT OR REPLACE INTO xp_role_rewards (guildId, nivel, roleId, roleName, descripcion, emoji) VALUES (?, ?, ?, ?, ?, ?)",
    );
    for (let i = 0; i < 60; i++) {
        insRol.run(
            g,
            i + 1,
            `rol-${String(i).padStart(19, "9")}`,
            `Rol ${i}`,
            i % 2 ? `Permiso de prueba ${i}: ${"descripción larguísima ".repeat(4)}` : null,
            "🔓",
        );
    }
    db.prepare("DELETE FROM xp_level_titles WHERE guildId = ?").run(g);
    const insTitulo = db.prepare("INSERT INTO xp_level_titles (guildId, nivel, title, emoji) VALUES (?, ?, ?, ?)");
    for (let i = 0; i < 30; i++) insTitulo.run(g, i + 1, `RANGO ${i} ${"LARGO ".repeat(5)}`, "💎");
    // Plex con muchas series a medias, fechas y varios idiomas.
    plexLinks.setLink(g, u, "1", "u1");
    ayudaPlex.bibliotecaCompleta(g);
    for (let i = 0; i < 25; i++) {
        ayudaPlex.serie(g, `s${i}`, `Serie larguísima de prueba número ${i} ${"x".repeat(80)}`, { 1: [1, 2, 3, 4, 5] });
        ayudaPlex.verEps(g, 1, `s${i}`, `Serie larguísima de prueba número ${i}`, [[1, 1]], { audio: "en", subs: "es" });
    }
    for (let i = 0; i < 12; i++) {
        ayudaPlex.peli(g, `p${i}`, `Peli ${i}`, 2000 + i);
        ayudaPlex.verPeli(g, 1, `p${i}`, `Peli ${i}`, 2000 + i, {
            audio: i % 3 === 0 ? "en" : i % 3 === 1 ? "ja" : "es",
            subs: i % 3 === 0 ? "es" : i % 3 === 1 ? "no" : "no",
        });
    }

    const pantallas = [
        ["detalles portada", await perfil.buildDetalles(guild, u, u)],
        ["detalles progreso", await perfil.buildDetalles(guild, u, u, { seccion: "progreso" })],
        ["detalles ventajas", await perfil.buildDetalles(guild, u, u, { seccion: "ventajas" })],
        ["detalles hitos", await perfil.buildDetalles(guild, u, u, { seccion: "hitos" })],
        ["records", await perfil.buildRecords(guild, u, u)],
        ["records sin imagen", await perfil.buildRecords(guild, u, u, { sinDibujo: true })],
        ["recompensas", perfil.buildRecompensas(guild, u, u)],
        ["recompensas sin imagen", perfil.buildRecompensas(guild, u, u, { sinDibujo: true })],
        ["plex", perfil.buildPlex(guild, u, u)],
        ["plex sin imagen", perfil.buildPlex(guild, u, u, { sinDibujo: true })],
        ["comparar", await comparar.buildComparar(guild, "mira", u, v)],
        ["comparar sin imagen", await metaDe(await comparar.buildComparar(guild, "mira", u, v)).sinImagen()],
    ];
    const cuentas = {};
    for (const [nombre, payload] of pantallas) {
        const meta = metaDe(payload);
        const imagenMas = Boolean(meta && !nombre.includes("sin imagen"));
        const p = comprobar(payload, nombre, { imagenMas });
        cuentas[nombre] = contarLimites(p).componentes;
        if (meta?.sinImagen && !nombre.includes("sin imagen")) {
            comprobar(await meta.sinImagen(), `${nombre} respaldo`);
        }
    }
    expect(Math.max(...Object.values(cuentas))).toBeLessThanOrEqual(40);
    // El peor caso no pierde los bloques ni las líneas principales.
    expect(texto(pantallas[2][1])).toContain("### 🎁 Ventajas en el bot");
    expect(texto(pantallas[6][1])).toContain("### 🔑 Roles y permisos");
    expect(texto(pantallas[8][1])).toContain("### 🎯 Te falta poco");
    expect(texto(pantallas[8][1])).toContain("Inglés: 📝 VOSE");
    expect(texto(pantallas[10][1])).toContain(nombreLargo.slice(0, 80));
});
