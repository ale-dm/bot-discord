// #1258: 🏅 Logros, Logros de Plex, ⭐ Vitrina y ⚖️ Comparar logros por bloques y sin repetir lo que pinta la imagen.
// BD en memoria, sin Discord ni red; incluye el peor caso de componentes, caracteres y customId.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const xp = require("../src/systems/xpSystem");
const achievements = require("../src/systems/achievementsSystem");
const guildSettings = require("../src/systems/guildSettings");
const plexLinks = require("../src/systems/plexLinks");
const plexTrofeos = require("../src/systems/plexTrofeos");
const vitrina = require("../src/systems/logros/vitrina");
const perfil = require("../src/paneles/perfil");
const vitrinaPanel = require("../src/paneles/perfil/vitrina");
const compararLogros = require("../src/paneles/perfil/compararLogros");
const compararPanel = require("../src/paneles/perfil/comparar");
const perfilDibujo = require("../src/paneles/perfilDibujo");
const perfilCmd = require("../src/commands/progresion/perfil");
const { prepararImagen } = require("../src/paneles/perfil/imagen");
const { metaDe, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas } = require("./helpers/v2");

const G = "g-1258";
let n = 0;
const nuevo = (prefijo) => `${prefijo}-${++n}`;

const miembro = (id, nombre = id) => ({
    id,
    displayName: nombre,
    user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => null },
    roles: { cache: new Map() },
});
function guildDe(id = G, miembros = []) {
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
function interaccion(customId, extra = {}) {
    const respuesta = nuevo("resp");
    const userId = extra.user?.id || "u";
    return {
        customId,
        guild: guildDe(G),
        guildId: G,
        channelId: "canal",
        user: { id: userId, username: userId, tag: userId },
        member: { id: userId, roles: { cache: new Map() } },
        message: {
            id: nuevo("msg"),
            flags: FLAG_V2,
            interaction: { user: { id: userId } },
            components: [],
            attachments: [],
        },
        isFromMessage: () => true,
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: respuesta } })),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => ({ id: respuesta })),
        update: jest.fn(async () => {}),
        reply: jest.fn(async () => ({ id: respuesta })),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
}

function completar(g, userId, id, { progress = 1, completedAt = Date.now(), importado = 0 } = {}) {
    db.prepare(
        `INSERT OR REPLACE INTO achievements_progress (guildId, userId, achievementId, progress, completedAt, importado)
         VALUES (?, ?, ?, ?, ?, ?)`,
    ).run(g, userId, id, progress, completedAt, importado);
}

function persona(g, userId) {
    dinero.asegurarCuenta(userId);
    db.prepare(`INSERT OR REPLACE INTO xp_users (guildId, userId, xp, xp_total, nivel) VALUES (?, ?, 0, 100, 1)`).run(g, userId);
    xp.ensureGuildDefaults(g);
}

function comprobar(payload, nombre) {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    expect({ nombre, mentions: payload.allowedMentions }).toEqual({ nombre, mentions: { parse: [] } });
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
    const lista = ids(payload);
    expect({ nombre, idsUnicos: new Set(lista).size === lista.length }).toEqual({ nombre, idsUnicos: true });
    for (const id of lista) expect({ nombre, id, largo: id.length <= 100 }).toEqual({ nombre, id, largo: true });
    for (const fila of filas(payload)) expect({ nombre, botones: fila.components.length <= 5 }).toEqual({ nombre, botones: true });
    for (const sel of selects(payload)) {
        expect({ nombre, opciones: (sel.options || []).length <= 25 }).toEqual({ nombre, opciones: true });
    }
    return payload;
}

async function conImagen(payload, extra = {}) {
    const guild = extra.guild || guildDe(G, [miembro(extra.userId || "u")]);
    const prep = await prepararImagen(
        interaccion("perfil_logros", { guild, guildId: guild.id, user: { id: extra.userId || "u" }, ...extra }),
        payload,
    );
    return prep;
}

beforeEach(() => {
    limpiarCachesImagen();
    guildSettings.setSetting(G, "logros.enabled", true);
});

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
});

function crearTrofeosMax(g, nTrofes, desde = 0) {
    const creados = [];
    for (let i = 0; i < nTrofes; i++) {
        const nombre = `${"A".repeat(59)}${String.fromCharCode(66 + ((i + desde) % 20))}`.slice(0, 60);
        const descripcion = `${String(i + desde).padStart(3, "0")}${"D".repeat(197)}`.slice(0, 200);
        const r = plexTrofeos.crearAdmin(
            g,
            { nombre, descripcion, condicion: `peliculas ${1 + ((i + desde) % 50)}`, recompensa: "0", dificultad: "normal" },
            "admin-1258",
        );
        expect(r.ok).toBe(true);
        creados.push({ nombre, descripcion, id: `plext:${r.trofeo.id}` });
    }
    return creados;
}

describe("🏅 Logros y Logros de Plex (#1258)", () => {
    test("imagen arriba, resumen sin Completados y filas con nombre, descripción, categoría, rareza e importación", async () => {
        const g = nuevo("g-logros");
        const u = nuevo("u");
        plexLinks.setLink(g, u, "t-u", "u");
        guildSettings.setSetting(g, "plex.importacion_pct", 50);
        const secreto = achievements.CATALOG.find((a) => a.hidden && a.category !== "plex");
        completar(g, u, "primer_mensaje", { importado: 1 });
        completar(g, u, "charlatan_100", { progress: 40, completedAt: null });
        completar(g, u, secreto.id, { progress: 1, completedAt: null });
        const guild = guildDe(g, [miembro(u, "Duende")]);
        const payload = comprobar(perfil.buildLogros(g, u, u), "logros");
        expect(metaDe(payload).tipo).toBe("imagen");
        expect(metaDe(payload).datos.items.some((i) => i.secreto)).toBe(false);
        const prep = await conImagen(payload, { guild, userId: u });
        expect(prep.conImagen).toBe(true);
        comprobar(prep.payload, "logros con imagen");
        expect(prep.payload.components[0].toJSON().components[0].type).toBe(12);
        const t = texto(prep.payload);
        expect(t).not.toContain("## 🏅 Tus logros");
        expect(t).not.toContain("Completados");
        expect(t).not.toContain("█");
        expect(t).not.toContain("░");
        expect(t).toMatch(/^-# Cobrados \*\*0\*\* · Página 1\/\d+$/m);
        expect(t).toContain("-# **Hola Mundo** · Envía tu primer mensaje válido · social · ");
        expect(t).toContain("📼 importación 50 %");
        expect(t).toContain("-# **Primera Apuesta** · Realiza tu primera apuesta · casino · ");
        expect(t).toMatch(/solo el \d+ %|nadie lo tiene todavía/);
        // El secreto no se revela ni en texto, ni en la imagen, ni en los menús.
        expect(t).not.toContain(secreto.name);
        expect(t).not.toContain(secreto.desc);
        expect(JSON.stringify(metaDe(payload).datos)).not.toContain(secreto.name);
        expect(perfilDibujo.dibujarLogros(metaDe(payload).datos)).not.toContain(secreto.name);
        for (const sel of selects(payload)) for (const o of sel.options) expect(o.label).not.toContain(secreto.name);
        expect(JSON.stringify(payload)).not.toContain(secreto.id);
        // Botones, desplegables y pestañas.
        expect(ids(prep.payload)).toEqual(
            expect.arrayContaining([
                `perfil_logrosfiltro_${u}_${u}_0`,
                `perfil_logros_${u}_${u}_-1_0`,
                `perfil_logros_${u}_${u}_1_0`,
                `perfil_logros_${u}_${u}_0_1`,
                `perfil_logrospagina_${u}_${u}_0`,
                `perfil_plexoculto_${u}_${u}_1`,
                `perfil_logrosinfo_${u}_${u}`,
                `perfil_ver_${u}_${u}`,
                `perfil_mas_${u}_${u}`,
            ]),
        );
        expect(botones(prep.payload).map((b) => b.label)).toEqual(
            expect.arrayContaining(["◀", "▶", "👁️ Ver secretos", "🔢 Ir a página", "🍿 Ocultar mis logros de Plex", "ℹ️"]),
        );
        const pagina = filas(prep.payload).find((f) => f.components.some((c) => c.custom_id === `perfil_logros_${u}_${u}_0_1`));
        expect(pagina.components.find((c) => c.custom_id === `perfil_logros_${u}_${u}_-1_0`).disabled).toBe(true);
    });

    test("sin imagen sale Completados, el estado y el progreso, y la cabecera sigue", async () => {
        const g = nuevo("g-logros-sin");
        const u = nuevo("u");
        completar(g, u, "primer_mensaje");
        completar(g, u, "charlatan_100", { progress: 40, completedAt: null });
        const respaldo = comprobar(perfil.buildLogros(g, u, u, 0, false, "todos", null, { sinDibujo: true }), "logros sin dibujo");
        expect(metaDe(respaldo).tipo).toBe("cabecera");
        const t = texto(respaldo);
        expect(t).toContain("## 🏅 Tus logros");
        expect(t).toContain("Completados** 1/");
        expect(t).toContain("✅ **Hola Mundo**");
        expect(t).toContain("⏳ **Primera Apuesta**");
        expect(t).not.toContain("█");
        const cerca = texto(perfil.buildLogros(g, u, u, 0, false, "cerca", null, { sinDibujo: true }));
        expect(cerca).toContain("⏳ **Charlatán**");
        expect(cerca).toContain("40 %");
    });

    test("Logros de Plex: bloque de dificultad, segundo desplegable y filas con su dificultad", async () => {
        const g = nuevo("g-plex");
        const u = nuevo("u");
        plexLinks.setLink(g, u, "t-u", "u");
        completar(g, u, "plex_pelis_1");
        const payload = comprobar(perfil.buildLogros(g, u, u, 0, false, "cat-plex"), "plex");
        const prep = await conImagen(payload, { guild: guildDe(g, [miembro(u, "Duende")]), userId: u });
        const t = texto(prep.payload);
        const hay = (d) => achievements.CATALOG.filter((a) => a.category === "plex" && a.dificultad === d && !a.hidden).length;
        expect(t).toContain("### 🍿 Plex por dificultad");
        expect(t).toContain(`-# Fácil: **1**/${hay("facil")} · Normal: **0**/${hay("normal")} · Gordo del Plex: **0**/${hay("gordo")}`);
        expect(t).toContain("**Se apagan las luces** · Ve tu primera película entera · plex · Fácil · ");
        expect(ids(prep.payload)).toEqual(
            expect.arrayContaining([`perfil_logrosfiltro_${u}_${u}_0`, `perfil_logrosfiltro_${u}_${u}_0_plex`]),
        );
        expect(selects(prep.payload).map((s) => s.placeholder)).toEqual(
            expect.arrayContaining(["Qué logros ver", "Qué logros de Plex ver"]),
        );

        // Al mirar el perfil de otra persona con sus logros de Plex ocultos no sale nada de Plex.
        plexTrofeos.setOculto(g, u, true);
        const ajena = comprobar(perfil.buildLogros(g, "otro", u, 0, false, "cat-plex"), "plex ajena");
        const ta = texto(ajena);
        expect(ta).not.toContain("Se apagan las luces");
        expect(ta).not.toContain(" · plex · ");
        expect(ta).not.toContain("### 🍿 Plex por dificultad");
        expect(ids(ajena)).not.toContain(`perfil_logros_otro_${u}_0_0_cat-plex`);
        expect(selects(ajena).every((s) => (s.options || []).every((o) => !o.label.includes("Se apagan")))).toBe(true);
        expect(botones(ajena).some((b) => b.custom_id.startsWith("perfil_plexoculto_"))).toBe(false);
        // En la propia sí se ve y el botón ofrece volver a enseñarlos.
        const propia = perfil.buildLogros(g, u, u, 0, false, "cat-plex");
        expect(texto(propia)).toContain("Se apagan las luces");
        expect(botones(propia).find((b) => b.custom_id.startsWith("perfil_plexoculto_")).label).toBe("🍿 Enseñar mis logros de Plex");
        const conSecretos = perfil.buildLogros(g, u, u, 0, true, "todos");
        expect(botones(conSecretos).find((b) => b.label.includes("secretos")).label).toBe("🙈 Ocultar secretos");
    });

    test("ℹ️ de Logros responde en privado, se puede pulsar dos veces y otra persona no puede", async () => {
        const g = nuevo("g-info");
        const u = nuevo("u");
        const otro = nuevo("otro");
        completar(g, u, "primer_mensaje");
        for (let intento = 0; intento < 2; intento++) {
            const i = interaccion(`perfil_logrosinfo_${u}_${u}`, { guild: guildDe(g), guildId: g, user: { id: u } });
            await perfilCmd.handleButton(null, i);
            expect(i.reply).toHaveBeenCalledTimes(1);
            const p = i.reply.mock.calls[0][0];
            expect(p.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
            expect(p.content).toContain("Los premios de los logros se cobran solos");
            expect(p.allowedMentions).toEqual({ parse: [] });
        }
        const ajena = interaccion(`perfil_logrosinfo_${u}_${u}`, { guild: guildDe(g), guildId: g, user: { id: otro } });
        await perfilCmd.handleButton(null, ajena);
        expect(ajena.reply.mock.calls[0][0].content).toMatch(/^⛔/);
    });
});

describe("⭐ Vitrina y ⚖️ Comparar logros (#1258)", () => {
    test("Vitrina: vista previa sin repetir nombres, desplegable, botones y cambios sin guardar", async () => {
        const g = nuevo("g-vitrina");
        const u = nuevo("u");
        const guild = guildDe(g, [miembro(u, "Duende")]);
        completar(g, u, "primer_mensaje");
        completar(g, u, "charlatan_100");
        completar(g, u, "veterano_1000");
        vitrina.fijar(g, u, ["primer_mensaje"]);
        const payload = comprobar(vitrinaPanel.pantalla(g, u, u, { guild }), "vitrina");
        const prep = await conImagen(payload, { guild, userId: u });
        expect(prep.conImagen).toBe(true);
        const t = texto(prep.payload);
        expect(t).toContain("-# Página 1/1 · 3 logros");
        expect(t).not.toContain("Marca hasta 3");
        expect(t).not.toContain("En tu vitrina");
        expect(t).not.toContain("Hola Mundo");
        expect(selects(prep.payload)[0].placeholder).toBe("Elige hasta 3 logros (1/3)");
        expect(ids(prep.payload)).toEqual(
            expect.arrayContaining([
                `perfil_vitrinasel_${u}_${u}_0`,
                `perfil_vitrinapag_${u}_${u}_-1`,
                `perfil_vitrinapag_${u}_${u}_1`,
                `perfil_vitrinabuscar_${u}_${u}`,
                `perfil_vitrinavaciar_${u}_${u}`,
                `perfil_ver_${u}_${u}`,
                `perfil_vitrinainfo_${u}_${u}`,
            ]),
        );
        expect(botones(prep.payload).map((b) => b.label)).toEqual(
            expect.arrayContaining(["◀", "▶", "🔎 Buscar", "🧹 Vaciar", "👤 Perfil", "ℹ️"]),
        );
        expect(botones(prep.payload).some((b) => b.label === "✅ Guardar")).toBe(false);

        const pendiente = vitrinaPanel.pantalla(g, u, u, { guild, pendiente: ["primer_mensaje", "charlatan_100"] });
        const prepPend = await conImagen(pendiente, { guild, userId: u });
        const tp = texto(prepPend.payload);
        expect(tp).toContain("Cambios sin guardar");
        expect(tp).not.toContain("En tu vitrina");
        expect(tp).not.toContain("Charlatán");
        expect(botones(prepPend.payload).map((b) => b.label)).toEqual(
            expect.arrayContaining(["✅ Guardar", "Cancelar", "◀", "▶", "🔎 Buscar", "🧹 Vaciar"]),
        );
        const vaciar = botones(prepPend.payload).find((b) => b.label === "🧹 Vaciar");
        expect(vaciar.disabled).toBe(false);

        // Vacía con logros: sigue estando todo y Vaciar deshabilitado.
        vitrina.fijar(g, u, []);
        const vacia = comprobar(vitrinaPanel.pantalla(g, u, u, { guild }), "vitrina vacía");
        expect(texto(vacia)).not.toContain("Hola Mundo");
        expect(selects(vacia)[0].placeholder).toBe("Elige hasta 3 logros (0/3)");
        expect(botones(vacia).find((b) => b.label === "🧹 Vaciar").disabled).toBe(true);
        // Última página fuera de rango.
        expect(texto(vitrinaPanel.pantalla(g, u, u, { page: 99, guild }))).toContain("Página 1/1");

        // Sin imagen, la información de la vista previa sale en texto.
        const sinDibujo = comprobar(vitrinaPanel.pantalla(g, u, u, { guild, sinDibujo: true }), "vitrina sin dibujo");
        expect(metaDe(sinDibujo).tipo).toBe("cabecera");
        expect(texto(sinDibujo)).toContain("Tu vitrina está vacía.");

        // Sin logros conseguidos, sigue explicándolo y no pierde botones.
        const sinLogros = comprobar(vitrinaPanel.pantalla(g, "sin-logros", "sin-logros", { guild }), "sin logros");
        expect(texto(sinLogros)).toContain("Aún no has conseguido logros");
        expect(ids(sinLogros)).toEqual(
            expect.arrayContaining([`perfil_ver_sin-logros_sin-logros`, `perfil_vitrinainfo_sin-logros_sin-logros`]),
        );
    });

    test("ℹ️ de Vitrina explica en privado; otra persona no puede usarla ni abrir la vitrina", async () => {
        const g = nuevo("g-vitrina-info");
        const u = nuevo("u");
        const otro = nuevo("otro");
        completar(g, u, "primer_mensaje");
        const i = interaccion(`perfil_vitrinainfo_${u}_${u}`, { guild: guildDe(g), guildId: g, user: { id: u } });
        await perfilCmd.handleButton(null, i);
        const p = i.reply.mock.calls[0][0];
        expect(p.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
        expect(p.content).toContain("Marca hasta **3 logros conseguidos**");
        const ajena = interaccion(`perfil_vitrinainfo_${u}_${u}`, { guild: guildDe(g), guildId: g, user: { id: otro } });
        await perfilCmd.handleButton(null, ajena);
        expect(ajena.reply.mock.calls[0][0].content).toMatch(/^⛔/);
    });

    test("Comparar logros: título, página, filas con progreso, respeta lo oculto, botones y sin diferencias", async () => {
        const g = nuevo("g-comparar");
        const guild = guildDe(g, [miembro("ana", "Ana"), miembro("luis", "Luis")]);
        completar(g, "luis", "primer_mensaje");
        completar(g, "luis", "veterano_1000");
        completar(g, "ana", "primer_mensaje");
        completar(g, "ana", "veterano_1000", { progress: 400, completedAt: null });
        const payload = comprobar(await compararLogros.buildCompararLogros(guild, "ana", "ana", "luis", "b", 0), "comparar");
        expect(metaDe(payload)).toMatchObject({ tipo: "cabecera", usuarioId: "ana" });
        const prep = await conImagen(payload, { guild, userId: "ana" });
        expect(prep.conImagen).toBe(true);
        const t = texto(prep.payload);
        expect(t).not.toContain("## 🏅 Logros que no comparten");
        expect(t).toContain("### Solo tiene Luis (1)");
        expect(t).toContain("-# Página 1/1");
        expect(t).toContain("### Veterano · social");
        expect(t).toContain("-# Envía 1000 mensajes válidos");
        expect(t).toContain("-# ⏳ **Tu progreso:** 40 %");
        expect(t).toContain("-# Respeta lo que cada persona haya ocultado.");
        expect(botones(prep.payload).map((b) => b.label)).toEqual(
            expect.arrayContaining(["Solo tiene Ana", "Solo tiene Luis", "◀", "▶", "⚖️ Volver a la comparación"]),
        );
        const otraLista = await compararLogros.buildCompararLogros(guild, "ana", "ana", "luis", "a", 0);
        expect(texto(otraLista)).toContain("### Solo tiene Ana (0)\n-# Página 1/1");
        expect(texto(otraLista)).toContain("No hay logros que solo tenga Ana.");

        const iguales = comprobar(await compararLogros.buildCompararLogros(guild, "ana", "ana", "ana", "a", 0), "sin diferencias");
        expect(texto(iguales)).toContain("✅ No hay diferencias: no hay logros que uno tenga y el otro no.");
        expect(texto(iguales)).toContain("-# Respeta lo que cada persona haya ocultado.");
        expect(ids(iguales)).toEqual(["perfil_compararver_ana_ana_ana"]);

        // Quien no es ninguna de las dos personas ve las listas sin su progreso.
        const mirando = texto(await compararLogros.buildCompararLogros(guild, "mirando", "ana", "luis", "b", 0));
        expect(mirando).toContain("No eres ninguna de las dos personas: no se muestra tu progreso.");
        expect(mirando).not.toContain("Tu progreso");
    });

    test("Comparar logros conserva el origen _sec_progreso y su vuelta a la sección", async () => {
        const g = nuevo("g-origen");
        const guild = guildDe(g, [miembro("ana", "Ana"), miembro("luis", "Luis")]);
        persona(g, "ana");
        persona(g, "luis");
        completar(g, "ana", "primer_mensaje");
        completar(g, "luis", "veterano_1000");
        const comparacion = await compararPanel.buildComparar(guild, "ana", "ana", "luis", { origen: "progreso" });
        expect(ids(comparacion)).toContain("perfil_clogros_ana_ana_luis_a_0_sec_progreso");
        expect(ids(comparacion)).toContain("perfil_psec_ana_ana_progreso");

        const i = interaccion("perfil_clogros_ana_ana_luis_a_0_sec_progreso", {
            guild,
            guildId: g,
            user: { id: "ana", username: "ana", tag: "ana" },
            member: { id: "ana", roles: { cache: new Map() } },
        });
        await perfilCmd.handleButton(null, i);
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        const payload = comprobar(i.editReply.mock.calls[0][0], "comparar desde progreso");
        const idsPayload = ids(payload);
        expect(idsPayload).toEqual(
            expect.arrayContaining([
                "perfil_clogros_ana_ana_luis_a_0_tab_sec_progreso",
                "perfil_clogros_ana_ana_luis_a_1_sec_progreso",
                "perfil_compararver_ana_ana_luis_sec_progreso",
            ]),
        );
        for (const id of idsPayload.filter((x) => x.startsWith("perfil_clogros_"))) expect(id).toMatch(/_sec_progreso$/);

        const volver = interaccion("perfil_compararver_ana_ana_luis_sec_progreso", {
            guild,
            guildId: g,
            user: { id: "ana", username: "ana", tag: "ana" },
            member: { id: "ana", roles: { cache: new Map() } },
        });
        await perfilCmd.handleButton(null, volver);
        const vuelta = comprobar(volver.editReply.mock.calls[0][0], "volver a comparación con origen");
        expect(ids(vuelta)).toEqual(
            expect.arrayContaining(["perfil_psec_ana_ana_progreso", "perfil_clogros_ana_ana_luis_a_0_sec_progreso"]),
        );

        // Otra persona no puede pulsarlo.
        const ajena = interaccion("perfil_clogros_ana_ana_luis_a_0_sec_progreso", {
            guild,
            guildId: g,
            user: { id: "luis" },
        });
        await perfilCmd.handleButton(null, ajena);
        expect(ajena.reply.mock.calls[0][0].content).toMatch(/^⛔/);
    });
});

describe("peor caso de Discord (#1258)", () => {
    test("Logros con los nombres y descripciones más largos del catálogo, incluidos los de Plex, caben sin recortarse", async () => {
        const g = nuevo("g-max");
        const u = nuevo("u");
        plexLinks.setLink(g, u, "t-max", "u");
        const trofeos = crearTrofeosMax(g, 6);
        for (const t of trofeos) completar(g, u, t.id);
        const guild = guildDe(g, [miembro(u, "Duende")]);
        const payload = perfil.buildLogros(g, u, u, 0, true, "cat-plex");
        const prep = await conImagen(payload, { guild, userId: u });
        expect(prep.conImagen).toBe(true);
        comprobar(prep.payload, "logros peor caso");
        const t = texto(prep.payload);
        for (const trofeo of trofeos) {
            expect(trofeo.nombre).toHaveLength(60);
            expect(trofeo.descripcion).toHaveLength(200);
            expect(t).toContain(trofeo.nombre);
            expect(t).toContain(trofeo.descripcion);
        }
        expect(t).toContain("### 🍿 Plex por dificultad");
        const cuenta = contarLimites(prep.payload);
        expect(cuenta.componentes).toBeLessThanOrEqual(40);
        expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
        expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    });

    test("Vitrina y Comparar logros con ids largos, nombres largos y origen no pasan de los límites", async () => {
        const g = nuevo("g-max2");
        const u = "1234567890123456789";
        const v = "9876543210987654321";
        plexLinks.setLink(g, u, "t-max-u", "u");
        const trofeos = crearTrofeosMax(g, 28);
        for (const t of trofeos) completar(g, u, t.id);
        const guild = guildDe(g, [miembro(u, "UnNombreDePersonaMuyLargoParaLaCabecera"), miembro(v, "Otra Persona Larga")]);
        const pendiente = trofeos.slice(0, 3).map((t) => t.id);
        const vitrinaPayload = vitrinaPanel.pantalla(g, u, u, { guild, pendiente });
        const vitrinaPrep = await conImagen(vitrinaPayload, { guild, userId: u });
        expect(vitrinaPrep.conImagen).toBe(true);
        comprobar(vitrinaPrep.payload, "vitrina peor caso");

        const compararPayload = await compararLogros.buildCompararLogros(guild, u, u, v, "a", 0, { origen: "progreso" });
        const compararPrep = await conImagen(compararPayload, { guild, userId: u });
        expect(compararPrep.conImagen).toBe(true);
        comprobar(compararPrep.payload, "comparar peor caso");
        const t = texto(compararPrep.payload);
        expect(t).toContain(trofeos[0].nombre);
        expect(t).toContain(trofeos[0].descripcion);
        expect(ids(compararPrep.payload)).toContain(`perfil_clogros_${u}_${u}_${v}_a_0_tab_sec_progreso`);
    });
});
