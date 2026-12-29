// #1148: 👤 Perfil por secciones que se abren (Portada · 📈 Progreso · 🙋 Sobre mí), con la tarjeta animada por
// barrido de luz una sola vez. BD en memoria, sin Discord ni red.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const xp = require("../src/systems/xpSystem");
const guildSettings = require("../src/systems/guildSettings");
const privacidad = require("../src/systems/privacidadEconomia");
const plexLinks = require("../src/systems/plexLinks");
const plexTrofeos = require("../src/systems/plexTrofeos");
const presentaciones = require("../src/systems/presentaciones");
const presentacion = require("../src/perfil/presentacion");
const perfil = require("../src/paneles/perfil");
const perfilCmd = require("../src/commands/progresion/perfil");
const perfilDibujo = require("../src/paneles/perfilDibujo");
const { nombreTarjeta, prepararTarjeta } = require("../src/paneles/perfil/imagenTarjeta");
const { nombreDeImagen, metaDe, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { madridDateStr } = require("../src/systems/xp/rachas");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, filas, selects } = require("./helpers/v2");

let n = 0;
const nuevo = (prefijo) => `${prefijo}-${++n}`;

const miembro = (id, nombre = id, avatar = null) => ({
    id,
    displayName: nombre,
    user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => avatar },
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

function persona(g, userId, { nivel = 27, xpActual = 340, voz = 86400, racha = 12, efectivo = 8294, banco = 48196 } = {}) {
    dinero.asegurarCuenta(userId);
    db.prepare("UPDATE banco SET enMano = ?, saldo = ? WHERE userId = ?").run(efectivo, banco, userId);
    const hoy = madridDateStr(new Date());
    db.prepare(
        `INSERT INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos, streak_dias, streak_max, streak_last_day)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(guildId, userId) DO UPDATE SET xp = excluded.xp, xp_total = excluded.xp_total, nivel = excluded.nivel,
           voz_segundos = excluded.voz_segundos, streak_dias = excluded.streak_dias, streak_max = excluded.streak_max,
           streak_last_day = excluded.streak_last_day`,
    ).run(g, userId, xpActual, 12500, nivel, voz, racha, racha, racha >= 2 ? hoy : null);
    if (voz > 0) {
        const dia = `${madridDateStr(new Date()).slice(0, 7)}-02`;
        db.prepare("INSERT OR REPLACE INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, ?, ?, ?)").run(g, userId, dia, 7200);
    }
    xp.ensureGuildDefaults(g);
}

function premio(userId, fecha = new Date().toISOString()) {
    db.prepare(
        "INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'Clasificación semanal: El más rico', 500, 'premio')",
    ).run(userId, fecha);
}

function comprobar(payload, nombre, { edicion = false, adjuntos = [] } = {}) {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    if (edicion) {
        expect({ nombre, content: payload.content }).toEqual({ nombre, content: null });
        expect({ nombre, embeds: payload.embeds }).toEqual({ nombre, embeds: [] });
        expect({ nombre, attachments: payload.attachments }).toEqual({ nombre, attachments: adjuntos });
    } else {
        expect({ nombre, content: "content" in payload }).toEqual({ nombre, content: false });
        expect({ nombre, embeds: "embeds" in payload }).toEqual({ nombre, embeds: false });
    }
    expect({ nombre, menciones: payload.allowedMentions }).toEqual({ nombre, menciones: { parse: [] } });
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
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
    const respuesta = nuevo("resp");
    const userId = extra.user?.id || "u";
    return {
        customId,
        guild: guildDe("g-interaccion"),
        guildId: "g-interaccion",
        channelId: "canal",
        user: { id: userId, username: userId, tag: userId },
        member: { id: userId, roles: { cache: new Map() } },
        client: { users: { fetch: jest.fn(async (id) => ({ id, username: id })) } },
        message: {
            id: nuevo("msg"),
            flags: FLAG_V2,
            interaction: { user: { id: userId } },
            components: [],
            attachments: [],
        },
        fields: { getTextInputValue: () => "" },
        isFromMessage: () => true,
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: respuesta } })),
        editReply: jest.fn(async () => ({ id: respuesta })),
        reply: jest.fn(async () => ({ id: respuesta, resource: { message: { id: respuesta } } })),
        update: jest.fn(async () => ({ id: respuesta })),
        deferUpdate: jest.fn(async () => {}),
        followUp: jest.fn(async () => ({ id: respuesta })),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
}

beforeEach(() => {
    limpiarCachesImagen();
    guildSettings.setSetting("g-fijo", "logros.enabled", true);
});

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
});

function datosCompletos(g, u, nombre = "DuendeDePrueba") {
    persona(g, u);
    presentaciones.guardar(u, "Siempre en voz a partir de las 22:00. Si no respondo, estoy viendo algo.");
    premio(u);
    xp.setReward(g, 30, "rol-30", "Rol");
    xp.setRewardDescription(g, 30, "rol-30", "Desbloquea la vitrina de logros");
    plexLinks.setLink(g, u, "tautulli-u", "duende-plex");
    return guildDe(g, [miembro(u, nombre)]);
}

test("portada y secciones propias como la muestra, con todos los datos y sin repetir lo que pinta la tarjeta", async () => {
    const g = nuevo("g-1148");
    const u = nuevo("u");
    const guild = datosCompletos(g, u);
    const portada = comprobar(await perfil.buildPerfil(guild, u, u, null, { tarjeta: true }), "portada");
    const tp = texto(portada);
    expect(tp).toContain("### 🗂️ Secciones\n-# Elige qué parte de tu perfil quieres ver.");
    expect(tp).toContain("### 📈 Progreso");
    expect(tp).toContain("-# 🎯 Próxima recompensa: LVL 30 · <@&rol-30> · faltan **3** niveles");
    expect(tp).toContain("-# 🎙️ 24,0 h en voz · 🔥 12 días de racha");
    expect(tp).toContain("### 🙋 Sobre mí");
    expect(tp).toContain("💬 «Siempre en voz a partir de las 22:00. Si no respondo, estoy viendo algo.»");
    expect(tp).toContain("💵 8294 en mano · 🏦 48.196 en el banco");
    expect(tp).not.toContain("DuendeDePrueba");
    expect(tp).not.toContain("Nivel 27");
    expect(tp).not.toContain("Sin recompensa");
    expect(tp).not.toContain("Sin racha");
    expect(ids(portada)).toEqual(
        expect.arrayContaining([
            `perfil_psec_${u}_${u}_progreso`,
            `perfil_psec_${u}_${u}_sobremi`,
            `perfil_ver_${u}_${u}`,
            `perfil_eco_${u}_${u}`,
            `perfil_mas_${u}_${u}`,
        ]),
    );
    expect(botones(portada).filter((b) => b.label === "Abrir ▸")).toHaveLength(2);

    const progreso = comprobar(await perfil.buildPerfil(guild, u, u, "✅ Aviso.", { tarjeta: true, seccion: "progreso" }), "progreso");
    const tProg = texto(progreso);
    expect(tProg).toContain("✅ Aviso.");
    expect(tProg).toContain("### 📈 Progreso\n-# Sección abierta");
    expect(tProg).toContain("### 🎯 Próxima recompensa\n-# LVL 30 · <@&rol-30> · faltan **3** niveles");
    expect(tProg).toContain("Desbloquea la vitrina de logros");
    expect(tProg).toContain("### 🎙️ Voz\n-# **24,0 h** en total · **2,0 h** este mes (desde el");
    expect(tProg).toMatch(/🔥 \*\*12 días\*\* de racha \(\+\d+ % XP\)/);
    expect(tProg).toContain("### 📊 Más detalles\n-# Nivel, XP, logros y estadísticas completas.");
    expect(tProg).toContain("### ⚖️ Comparar\n-# Compara tu perfil con otra persona.");
    expect(ids(progreso)).toEqual(
        expect.arrayContaining([
            `perfil_psec_${u}_${u}`,
            `perfil_recompensas_${u}_${u}_sec_progreso`,
            `perfil_records_${u}_${u}_sec_progreso`,
            `perfil_masdetalles_${u}_${u}_sec_progreso`,
            `perfil_comparar_${u}_${u}_sec_progreso`,
        ]),
    );
    expect(botones(progreso).map((b) => b.label)).toEqual(
        expect.arrayContaining(["◀ Secciones", "🎭 Rangos", "📊 Récords", "📊 Más detalles", "⚖️ Comparar"]),
    );

    const sobremi = comprobar(await perfil.buildPerfil(guild, u, u, null, { tarjeta: true, seccion: "sobremi" }), "sobremí");
    const tMi = texto(sobremi);
    expect(tMi).toContain("### 🙋 Sobre mí\n-# Sección abierta");
    expect(tMi).toContain("Siempre en voz a partir de las 22:00. Si no respondo, estoy viendo algo.");
    expect(tMi).toContain("### 💵 Efectivo\n-# **8294** 🪙 en mano");
    expect(tMi).toContain("### 🏦 Banco\n-# **48.196** 🪙 en el banco");
    expect(tMi).toContain("### 🏆 Premios semanales\n-# **1** en total");
    expect(tMi).toContain("### 💰 Economía\n-# Movimientos, patrimonio y tu cartera.");
    expect(tMi).toContain("### 🍿 Plex\n-# Tu historial de películas y series, logros y trofeos.");
    expect(ids(sobremi)).toEqual(
        expect.arrayContaining([
            `perfil_psec_${u}_${u}`,
            `presentacion_editar_${u}_sec_sobremi`,
            `perfil_eco_${u}_${u}_ver`,
            `perfil_plex_${u}_${u}_sec_sobremi`,
        ]),
    );
    expect(ids(sobremi)).not.toContain(`perfil_eco_${u}_${u}_ver_dup`);
});

test("perfil ajeno: sin ✏️ ni Más, sin economía ni premios si oculta, Plex solo vinculado y no oculto, y nada vacío", async () => {
    const g = nuevo("g-1148-ajeno");
    const duena = nuevo("duena");
    const mira = nuevo("mira");
    const guild = guildDe(g, [miembro(duena, "Gnom"), miembro(mira, "Mira")]);
    persona(g, duena, { racha: 0, voz: 172800 });
    privacidad.fijar(duena, true);
    const portada = comprobar(await perfil.buildPerfil(guild, mira, duena, null, { tarjeta: true }), "portada ajena");
    const tp = texto(portada);
    expect(tp).toContain("Elige qué parte de su perfil quieres ver.");
    expect(tp).toContain("🎙️ 48,0 h en voz");
    expect(tp).not.toContain("racha");
    expect(tp).not.toContain("Sin recompensa");
    expect(tp).not.toContain("en mano");
    expect(tp).not.toContain("en el banco");
    expect(ids(portada).some((id) => id.startsWith(`perfil_mas_`))).toBe(false);

    const progreso = comprobar(
        await perfil.buildPerfil(guild, mira, duena, null, { tarjeta: true, seccion: "progreso" }),
        "progreso ajeno",
    );
    const tProg = texto(progreso);
    expect(tProg).not.toContain("Sin recompensa");
    expect(tProg).not.toContain("Sin racha");
    expect(tProg).not.toContain("🎯 Próxima recompensa");
    expect(tProg).toContain("### 🎭 Rangos\n-# Mira tu rango actual y los siguientes.");
    expect(ids(progreso)).toContain(`perfil_recompensas_${mira}_${duena}_sec_progreso`);
    expect(tProg).toContain("### 🎙️ Voz\n-# **48,0 h** en total");
    expect(tProg).not.toContain("de racha");
    expect(ids(progreso)).toEqual(
        expect.arrayContaining([
            `perfil_records_${mira}_${duena}_sec_progreso`,
            `perfil_masdetalles_${mira}_${duena}_sec_progreso`,
            `perfil_comparar_${mira}_${duena}_sec_progreso`,
        ]),
    );

    const mi = comprobar(await perfil.buildPerfil(guild, mira, duena, null, { tarjeta: true, seccion: "sobremi" }), "sobre mí ajena");
    const tMi = texto(mi);
    expect(tMi).not.toContain("Efectivo");
    expect(tMi).not.toContain("Banco");
    expect(tMi).not.toContain("Premios semanales");
    expect(tMi).not.toContain("Economía");
    expect(tMi).not.toContain("💰 Ver");
    expect(tMi).not.toContain("Presentación");
    expect(tMi).not.toContain("Plex");
    expect(ids(mi).some((id) => id.startsWith("presentacion_editar_"))).toBe(false);
    expect(ids(mi)).not.toContain(`perfil_eco_${mira}_${duena}_ver`);
    expect(ids(mi).some((id) => id.startsWith("perfil_plex_"))).toBe(false);

    // Con la economía visible y Plex vinculado: sin ✏️ ni Más, pero sí dinero, premios y Plex.
    privacidad.fijar(duena, false);
    premio(duena);
    plexLinks.setLink(g, duena, "tautulli-d", "gnom");
    const visible = await perfil.buildPerfil(guild, mira, duena, null, { tarjeta: true, seccion: "sobremi" });
    const tv = texto(visible);
    expect(tv).toContain("**8294** 🪙 en mano");
    expect(tv).toContain("Premios semanales");
    expect(ids(visible)).toContain(`perfil_eco_${mira}_${duena}_ver`);
    expect(ids(visible)).toContain(`perfil_plex_${mira}_${duena}_sec_sobremi`);
    expect(ids(visible).some((id) => id.startsWith(`perfil_mas_`))).toBe(false);
    expect(ids(visible).some((id) => id.startsWith("presentacion_editar_"))).toBe(false);

    // Plex oculto para los demás: la fila desaparece; para la propia dueña sigue.
    plexTrofeos.setOculto(g, duena, true);
    const oculto = await perfil.buildPerfil(guild, mira, duena, null, { tarjeta: true, seccion: "sobremi" });
    expect(texto(oculto)).not.toContain("Plex");
    expect(ids(oculto).some((id) => id.startsWith("perfil_plex_"))).toBe(false);
    const propia = await perfil.buildPerfil(guild, duena, duena, null, { tarjeta: true, seccion: "sobremi" });
    expect(ids(propia)).toContain(`perfil_plex_${duena}_${duena}_sec_sobremi`);

    // Sin presentación en la propia: queda «Sin presentación» con ✏️ Editar.
    const sinPresentacion = await perfil.buildPerfil(guild, mira, mira, null, { tarjeta: true, seccion: "sobremi" });
    expect(texto(sinPresentacion)).toContain("Sin presentación");
    expect(ids(sinPresentacion)).toContain(`presentacion_editar_${mira}_sec_sobremi`);
});

test("el peor caso cabe en 40 componentes y no repite customId en portada ni en cada sección", async () => {
    const g = nuevo("g-1148-limites");
    const u = nuevo("u");
    const mira = nuevo("mira");
    const guild = datosCompletos(g, u);
    presentaciones.guardar(u, "x".repeat(150));
    premio(u, new Date(Date.now() - 86400000).toISOString());
    const cuentas = {};
    for (const seccion of [null, "progreso", "sobremi"]) {
        for (const [nombre, viewer, target, aviso] of [
            ["propia", u, u, "✅ Presentación guardada: «" + "x".repeat(150) + "»"],
            ["ajena", mira, u, "✅ Aviso de la última acción."],
        ]) {
            const payload = comprobar(
                await perfil.buildPerfil(guild, viewer, target, aviso, { tarjeta: true, seccion }),
                `${nombre} ${seccion || "portada"}`,
            );
            const cuenta = contarLimites(payload);
            cuentas[`${nombre}-${seccion || "portada"}`] = cuenta.componentes;
            const lista = ids(payload);
            expect(new Set(lista).size).toBe(lista.length);
            if (seccion === "sobremi" || seccion === null) {
                expect(lista).toContain(`perfil_eco_${viewer}_${target}`);
            }
        }
    }
    expect(Math.max(...Object.values(cuentas))).toBeLessThanOrEqual(40);
    expect(cuentas["propia-sobremi"]).toBeGreaterThan(25);
    expect(cuentas["ajena-sobremi"]).toBeGreaterThan(25);
});

test("una presentación larga, con saltos, markdown y menciones se recorta a una línea y se escapa", async () => {
    const g = nuevo("g-1148-pres");
    const u = nuevo("u");
    const guild = guildDe(g, [miembro(u, "Duende")]);
    persona(g, u);
    presentaciones.guardar(u, `Linea1\nLinea2 @everyone **muy** _largo_ <@123> ${"y".repeat(100)}`);
    const portada = comprobar(await perfil.buildPerfil(guild, u, u, null, { tarjeta: true }), "portada presentación");
    const tp = texto(portada);
    const lineaPresentacion = tp.split("\n").find((l) => l.includes("💬 «"));
    expect(lineaPresentacion).toBeDefined();
    expect(lineaPresentacion).toContain("…");
    expect(lineaPresentacion.length).toBeLessThanOrEqual(130);
    expect(lineaPresentacion).not.toContain("\n");
    expect(lineaPresentacion).not.toContain("@everyone");
    expect(lineaPresentacion).toContain("\\*\\*muy\\*\\*");
    const sobremi = comprobar(await perfil.buildPerfil(guild, u, u, null, { tarjeta: true, seccion: "sobremi" }), "sobre mí presentación");
    const ts = texto(sobremi);
    expect(ts).not.toContain("@everyone");
    expect(ts).not.toContain("<@123>");
    expect(ts).toContain("\\*\\*muy\\*\\*");
    expect(ts).toContain(`y`.repeat(100));
    expect(portada.allowedMentions).toEqual({ parse: [] });
});

test("la tarjeta barre la luz una vez, cambia de color por rango y el último fotograma es la tarjeta fija", async () => {
    const plan = perfilDibujo.planDe("tarjeta");
    expect(plan[0]).toEqual({ t: 0, delay: 60 });
    expect(plan.at(-1)).toEqual({ t: 1500, delay: 1300 });
    expect(plan.reduce((s, f) => s + f.delay, 0)).toBe(2800);
    const base = {
        nombre: "DuendeDePrueba",
        rango: "PLATINO",
        estilo: "platino",
        nivel: 27,
        xp: 340,
        xpNecesidad: 2000,
        puesto: 1,
        vitrina: [],
        xpDias: [],
        media: 0,
    };
    const inicio = perfilDibujo.dibujarTarjeta(base, { tiempoMs: 0 });
    const medio = perfilDibujo.dibujarTarjeta(base, { tiempoMs: 750 });
    const final = perfilDibujo.dibujarTarjeta(base, { tiempoMs: 1500 });
    const fija = perfilDibujo.dibujarTarjeta(base);
    expect(final).toBe(fija);
    expect(inicio).not.toBe(fija);
    expect(medio).not.toBe(fija);
    expect(medio).toContain("brilloBarrido");
    expect(medio).toContain("#aef5ee");
    expect(final).not.toContain("brilloBarrido");
    const oro = { ...base, rango: "ORO", estilo: "oro" };
    expect(perfilDibujo.dibujarTarjeta(oro, { tiempoMs: 750 })).toContain("#ffe28a");
    expect(perfilDibujo.dibujarTarjeta(oro, { tiempoMs: 750 })).not.toContain("#aef5ee");

    const gif = await perfilDibujo.generarGifTarjeta(base, { bucle: false, ancho: 220 });
    expect(gif.slice(0, 6).toString()).toBe("GIF89a");
    expect(gif.includes(Buffer.from("NETSCAPE2.0"))).toBe(false);
    const { GifReader } = require("omggif");
    const lector = new GifReader(gif);
    expect(lector.loopCount()).toBeNull();
    expect(lector.width).toBe(220);
    expect(lector.numFrames()).toBeGreaterThan(2);
});

test("no se reutiliza el GIF o adjunto de la animación antigua y si la animación falla o tarda sale la fija", async () => {
    const g = nuevo("g-1148-anim");
    const u = nuevo("u");
    const guild = datosCompletos(g, u);
    const payload = await perfil.buildPerfil(guild, u, u, null, { tarjeta: true });
    const meta = metaDe(payload);
    const dibujoDatos = meta.dibujo;
    const viejo = nombreDeImagen("perfil-tarjeta-animada", { tipo: "tarjeta", ...dibujoDatos, avatar: false }, "gif");
    expect(nombreTarjeta(dibujoDatos, { animada: true })).not.toBe(viejo);
    const msg = {
        id: "m-anim",
        flags: FLAG_V2,
        interaction: { user: { id: u } },
        components: [],
        attachments: [{ id: "att-viejo", name: viejo }],
    };
    const i = interaccion("perfil_ver", { guild, guildId: g, user: { id: u }, message: msg });
    const espia = jest.spyOn(perfilDibujo, "generarGifTarjeta").mockResolvedValue(Buffer.from("GIF89a-nuevo"));
    const prep = await prepararTarjeta(i, payload, meta, { animada: true });
    expect(espia).toHaveBeenCalledTimes(1);
    expect(prep.nombre).not.toBe(viejo);
    expect(prep.payload.files[0].name).toBe(prep.nombre);
    expect(prep.payload.attachments).toEqual([]);
    expect(prep.payload.files[0].attachment.toString()).toBe("GIF89a-nuevo");

    limpiarCachesImagen();
    espia.mockRejectedValue(new Error("gif roto"));
    const iFalla = interaccion("perfil_ver", { guild, guildId: g, user: { id: u } });
    const rota = await prepararTarjeta(iFalla, payload, meta, { animada: true });
    expect(rota.animada).toBe(false);
    expect(rota.nombre).toMatch(/^perfil-tarjeta-[0-9a-f]{12}\.png$/);

    limpiarCachesImagen();
    espia.mockImplementation(() => new Promise(() => {}));
    jest.spyOn(perfilDibujo, "renderizarTarjeta").mockResolvedValue(Buffer.from("png-fijo"));
    jest.useFakeTimers();
    const promesa = prepararTarjeta(interaccion("perfil_ver", { guild, guildId: g, user: { id: u } }), payload, meta, {
        animada: true,
    });
    await jest.advanceTimersByTimeAsync(2100);
    const lenta = await promesa;
    expect(lenta.animada).toBe(false);
    expect(lenta.payload.files[0].name).toMatch(/^perfil-tarjeta-[0-9a-f]{12}\.png$/);
});

test("abrir y cerrar secciones edita el mismo mensaje; dos clics seguidos no duplican adjuntos", async () => {
    const g = nuevo("g-1148-nav");
    const u = nuevo("u");
    const guild = datosCompletos(g, u);
    jest.spyOn(perfilDibujo, "renderizarTarjeta").mockResolvedValue(Buffer.from("png-fijo"));
    jest.spyOn(perfilDibujo, "generarGifTarjeta").mockResolvedValue(Buffer.from("GIF89a"));
    const msg = { id: "m-nav", flags: FLAG_V2, interaction: { user: { id: u } }, attachments: [], components: [] };
    const abrir = async (customId) => {
        const i = interaccion(customId, { guild, guildId: g, user: { id: u }, message: msg });
        await perfilCmd.handleButton(null, i);
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        return i;
    };
    const i1 = await abrir(`perfil_psec_${u}_${u}_sobremi`);
    const primera = comprobar(i1.editReply.mock.calls[0][0], "abrir sobre mí", { edicion: true });
    expect(texto(primera)).toContain("### 🙋 Sobre mí\n-# Sección abierta");
    expect(texto(primera)).not.toContain("### 🗂️ Secciones");
    expect(primera.files[0].name).toMatch(/^perfil-tarjeta-[0-9a-f]{12}\.png$/);
    const nombre = primera.files[0].name;
    msg.attachments = [{ id: "att-fija", name: nombre }];
    const i2 = await abrir(`perfil_psec_${u}_${u}_sobremi`);
    const segunda = comprobar(i2.editReply.mock.calls[0][0], "abrir sobre mí dos veces", {
        edicion: true,
        adjuntos: [{ id: "att-fija", filename: nombre }],
    });
    expect(segunda.files).toBeUndefined();
    expect(texto(segunda)).toBe(texto(primera));

    const cerrar = await abrir(`perfil_psec_${u}_${u}`);
    const portada = comprobar(cerrar.editReply.mock.calls[0][0], "cerrar sección", {
        edicion: true,
        adjuntos: [{ id: "att-fija", filename: nombre }],
    });
    expect(texto(portada)).toContain("### 🗂️ Secciones");
    expect(texto(portada)).not.toContain("Sección abierta");
    expect(portada.files).toBeUndefined();

    const desconocida = await abrir(`perfil_psec_${u}_${u}_inexistente`);
    expect(texto(desconocida.editReply.mock.calls[0][0])).toContain("### 🗂️ Secciones");
});

test("tras ✏️ Editar se vuelve a Sobre mí con la presentación guardada; los modales antiguos siguen igual", async () => {
    const g = nuevo("g-1148-editar");
    const u = nuevo("u");
    const guild = datosCompletos(g, u);
    jest.spyOn(perfilDibujo, "renderizarTarjeta").mockResolvedValue(Buffer.from("png-fijo"));
    const boton = interaccion(`presentacion_editar_${u}_sec_sobremi`, { guild, guildId: g, user: { id: u } });
    await presentacion.handleButton(null, boton);
    expect(boton.showModal).toHaveBeenCalledTimes(1);
    expect(boton.showModal.mock.calls[0][0].toJSON().custom_id).toBe("presentacion_modal_sec_sobremi");

    const modal = interaccion("presentacion_modal_sec_sobremi", {
        guild,
        guildId: g,
        user: { id: u },
        fields: { getTextInputValue: () => "Nueva frase" },
        message: { id: "m-pres", flags: FLAG_V2, interaction: { user: { id: u } }, attachments: [], components: [] },
    });
    await presentacion.handleModal(null, modal);
    expect(modal.reply).not.toHaveBeenCalled();
    expect(modal.deferUpdate).toHaveBeenCalledTimes(1);
    const editado = comprobar(modal.editReply.mock.calls[0][0], "sobre mí tras editar", { edicion: true });
    expect(texto(editado)).toContain("### 🙋 Sobre mí\n-# Sección abierta");
    expect(texto(editado)).toContain("Nueva frase");
    expect(texto(editado)).toContain("Presentación guardada");
    expect(texto(editado)).not.toContain("### 🗂️ Secciones");
    expect(presentaciones.obtener(u)).toBe("Nueva frase");

    // El botón y el modal ya publicados siguen abriendo el formulario antiguo sin tocar el mensaje.
    const antiguo = interaccion(`presentacion_editar_${u}`, { guild, guildId: g, user: { id: u } });
    await presentacion.handleButton(null, antiguo);
    expect(antiguo.showModal.mock.calls[0][0].toJSON().custom_id).toBe("presentacion_modal");
    const modalViejo = interaccion("presentacion_modal", {
        guild,
        guildId: g,
        user: { id: u },
        fields: { getTextInputValue: () => "Otra frase" },
    });
    await presentacion.handleModal(null, modalViejo);
    expect(modalViejo.reply.mock.calls[0][0].content).toContain("guardada");
    expect(modalViejo.editReply).not.toHaveBeenCalled();
    expect(presentaciones.obtener(u)).toBe("Otra frase");

    // Otra persona no puede abrir ni enviar el modal de la sección.
    const ajena = interaccion(`presentacion_editar_${u}_sec_sobremi`, { guild, guildId: g, user: { id: "otra" } });
    await presentacion.handleButton(null, ajena);
    expect(ajena.showModal).not.toHaveBeenCalled();
    expect(ajena.reply.mock.calls[0][0].content).toMatch(/Solo puedes editar tu propia/);
});

test("las subpantallas vuelven a su sección y los botones de mensajes antiguos siguen funcionando", async () => {
    const g = nuevo("g-1148-vuelven");
    const u = nuevo("u");
    const otro = nuevo("otro");
    const guild = datosCompletos(g, u);
    guild.members.cache.set(otro, miembro(otro, "Otro"));
    jest.spyOn(perfilDibujo, "renderizarTarjeta").mockResolvedValue(Buffer.from("png-fijo"));
    jest.spyOn(perfilDibujo, "generarGifTarjeta").mockResolvedValue(Buffer.from("GIF89a"));
    const msg = { id: "m-vuelven", flags: FLAG_V2, interaction: { user: { id: u } }, attachments: [], components: [] };
    const correr = async (customId, extra = {}) => {
        const i = interaccion(customId, { guild, guildId: g, user: { id: u }, message: msg, ...extra });
        await perfilCmd.handleButton(null, i);
        return i;
    };
    const vuelta = async (customIdAda, seccion) => {
        const i = await correr(customIdAda);
        const payload = comprobar(i.editReply.mock.calls[0][0], `vuelta ${seccion}`, { edicion: true });
        const back = seccion === "progreso" ? "Progreso" : "Sobre mí";
        expect(ids(payload)).toContain(`perfil_psec_${u}_${u}_${seccion}`);
        expect(botones(payload).map((b) => b.label)).toContain(`◀ ${back}`);
        const iVuelta = await correr(`perfil_psec_${u}_${u}_${seccion}`);
        const vuelto = comprobar(iVuelta.editReply.mock.calls[0][0], `volver a ${seccion}`, { edicion: true });
        expect(texto(vuelto)).toContain(`### ${seccion === "progreso" ? "📈 Progreso" : "🙋 Sobre mí"}\n-# Sección abierta`);
        return payload;
    };
    await vuelta(`perfil_recompensas_${u}_${u}_sec_progreso`, "progreso");
    await vuelta(`perfil_records_${u}_${u}_sec_progreso`, "progreso");
    await vuelta(`perfil_masdetalles_${u}_${u}_sec_progreso`, "progreso");
    await vuelta(`perfil_plex_${u}_${u}_sec_sobremi`, "sobremi");

    // Comparar: elegir y comparación vuelven a Progreso.
    const elegir = await correr(`perfil_comparar_${u}_${u}_sec_progreso`);
    const pantallaElegir = comprobar(elegir.editReply.mock.calls[0][0], "elegir comparación");
    expect(ids(pantallaElegir)).toContain(`perfil_compararsel_${u}_${u}_sec_progreso`);
    expect(ids(pantallaElegir)).toContain(`perfil_psec_${u}_${u}_progreso`);
    const sel = interaccion(`perfil_compararsel_${u}_${u}_sec_progreso`, {
        guild,
        guildId: g,
        user: { id: u },
        message: msg,
        values: [otro],
    });
    await perfilCmd.handleUserSelect(null, sel);
    const comparacion = comprobar(sel.editReply.mock.calls[0][0], "comparación", { edicion: true });
    expect(ids(comparacion)).toContain(`perfil_psec_${u}_${u}_progreso`);

    // Ver economía abre la portada de Economía con su propio id; el botón 💰 Ver no repite el de la pestaña.
    const ver = await correr(`perfil_eco_${u}_${u}_ver`);
    const econom = comprobar(ver.editReply.mock.calls[0][0], "ver economía", { edicion: true });
    expect(texto(econom)).toContain("### 🗂️ Secciones");
    expect(ids(econom)).toContain(`perfil_eco_${u}_${u}`);

    // Botones antiguos (sin sufijo de origen): siguen abriendo su pantalla.
    for (const [id, esperado] of [
        [`perfil_recompensas_${u}_${u}`, "Roles y permisos"],
        [`perfil_records_${u}_${u}`, "récords"],
        [`perfil_masdetalles_${u}_${u}`, "🗂️ Secciones"],
        [`perfil_plex_${u}_${u}`, "cuenta de Plex"],
    ]) {
        const i = await correr(id);
        const payload = comprobar(i.editReply.mock.calls[0][0], `antiguo ${id}`, { edicion: true });
        expect(texto(payload)).toContain(esperado);
        expect(ids(payload).some((x) => x.startsWith("perfil_psec_") && x.endsWith(`_${u}`))).toBe(false);
    }
    const viejoComparar = await correr(`perfil_comparar_${u}_${u}`);
    expect(texto(viejoComparar.editReply.mock.calls[0][0])).toContain("¿Con quién quieres comparar");
});

test("un id manipulado no da datos ni acciones que no puede ver y otra persona no usa los botones ajenos", async () => {
    const g = nuevo("g-1148-priv");
    const duena = nuevo("duena");
    const mira = nuevo("mira");
    const guild = guildDe(g, [miembro(duena, "Gnom"), miembro(mira, "Mira")]);
    persona(g, duena, { efectivo: 98765, banco: 43210, voz: 0, racha: 0 });
    premio(duena);
    privacidad.fijar(duena, true);
    plexLinks.setLink(g, duena, "t-secreta", "secreto");
    plexTrofeos.setOculto(g, duena, true);
    const msg = { id: "m-priv", flags: FLAG_V2, interaction: { user: { id: mira } }, attachments: [], components: [] };
    const correr = async (customId, user = mira) => {
        const i = interaccion(customId, { guild, guildId: g, user: { id: user }, message: msg });
        await perfilCmd.handleButton(null, i);
        return i;
    };
    const mi = await correr(`perfil_psec_${mira}_${duena}_sobremi`);
    const tm = JSON.stringify(comprobar(mi.editReply.mock.calls[0][0], "sobre mí manipulado", { edicion: true }));
    expect(tm).not.toContain("98765");
    expect(tm).not.toContain("43210");
    expect(tm).not.toContain("Premios semanales");
    expect(tm).not.toContain("💰 Ver");
    const eco = await correr(`perfil_eco_${mira}_${duena}_ver`);
    const te = JSON.stringify(comprobar(eco.editReply.mock.calls[0][0], "economía oculta manipulada", { edicion: true }));
    expect(te).toContain("ha ocultado su economía");
    expect(te).not.toContain("98765");
    const plex = await correr(`perfil_plex_${mira}_${duena}_sec_sobremi`);
    expect(texto(comprobar(plex.editReply.mock.calls[0][0], "plex oculto manipulado", { edicion: true }))).toContain(
        "ha ocultado sus logros de Plex",
    );
    const det = await correr(`perfil_masdetalles_${mira}_${duena}_sec_progreso`);
    const tdet = JSON.stringify(comprobar(det.editReply.mock.calls[0][0], "detalles con economía oculta", { edicion: true }));
    expect(tdet).not.toContain("98765");
    expect(tdet).not.toContain("43210");
    expect(tdet).not.toContain("Premios semanales");

    const ajeno = await correr(`perfil_psec_${mira}_${duena}_sobremi`, duena);
    expect(ajeno.editReply).not.toHaveBeenCalled();
    expect(ajeno.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió el panel/);

    // Sin permiso de editar la presentación de otra persona.
    const edicion = interaccion(`presentacion_editar_${duena}_sec_sobremi`, { guild, guildId: g, user: { id: mira } });
    await presentacion.handleButton(null, edicion);
    expect(edicion.showModal).not.toHaveBeenCalled();
    expect(edicion.reply.mock.calls[0][0].content).toMatch(/Solo puedes editar tu propia/);
});
