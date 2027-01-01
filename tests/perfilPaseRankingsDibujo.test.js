// 🖼️ Imágenes de /perfil (#1074): podio en los rankings de una sola lista (con la economía oculta #997 y el top del
// pase) y camino del pase con niveles cobrados, alcanzados y por alcanzar. GIF sin bucle con respaldo fijo, apodo del
// servidor sin emojis, reutilización del adjunto y respaldo sin imagen. BD en memoria, sin Discord ni red.
const { GifReader } = require("omggif");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const xp = require("../src/systems/xpSystem");
const pase = require("../src/systems/pase/pase");
const privacidad = require("../src/systems/privacidadEconomia");
const rankings = require("../src/paneles/perfil/rankings");
const { pantallaPase } = require("../src/paneles/pase");
const perfilDibujo = require("../src/paneles/perfilDibujo");
const { prepararImagen, enviarConImagen } = require("../src/paneles/perfil/imagen");
const { metaDe, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");

const G = "g-perfil-imagenes-1074";
const ORIGEN = Date.UTC(2026, 9, 1);
const HOY = ORIGEN + 3600 * 1000;
// Reloj fijado al 29/12/2026 para que los tests no dependan del día en que se ejecutan; los timers siguen siendo reales.
const RELOJ = Date.UTC(2026, 11, 29, 10, 0);
const TIMERS_REALES = [
    "hrtime",
    "nextTick",
    "performance",
    "queueMicrotask",
    "requestAnimationFrame",
    "cancelAnimationFrame",
    "requestIdleCallback",
    "cancelIdleCallback",
    "setImmediate",
    "clearImmediate",
    "setInterval",
    "clearInterval",
    "setTimeout",
    "clearTimeout",
];
const fijarReloj = () => jest.useFakeTimers({ now: RELOJ, doNotFake: TIMERS_REALES });
let n = 0;
const nuevoId = (prefijo) => `${prefijo}-${++n}`;

const miembro = (id, nombre = id, extra = {}) => ({
    id,
    displayName: nombre,
    user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => null },
    roles: { cache: new Map() },
    ...extra,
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

function persona(g, id, { xpTotal = 1000, nivel = 10, voz = 3600, racha = 5 } = {}) {
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ?, saldo = 0 WHERE userId = ?").run(xpTotal, id);
    db.prepare(
        `INSERT INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos, streak_max, streak_dias)
         VALUES (?, ?, 0, ?, ?, ?, ?, ?)
         ON CONFLICT(guildId, userId) DO UPDATE SET xp_total = excluded.xp_total, nivel = excluded.nivel,
           voz_segundos = excluded.voz_segundos, streak_max = excluded.streak_max, streak_dias = excluded.streak_dias`,
    ).run(g, id, xpTotal, nivel, voz, racha, racha);
    xp.ensureGuildDefaults(g);
}

function interaccion(extra = {}) {
    const id = nuevoId("resp");
    return {
        guildId: G,
        user: { id: "mira", username: "mira" },
        member: { id: "mira", roles: { cache: new Map() } },
        message: { id: nuevoId("msg"), flags: FLAG_V2, interaction: { user: { id: "mira" } }, components: [], attachments: [] },
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => ({ id })),
        update: jest.fn(async () => {}),
        reply: jest.fn(async () => ({ id })),
        ...extra,
    };
}

beforeEach(() => {
    fijarReloj();
    limpiarCachesImagen();
    db.prepare("DELETE FROM pase_progreso WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM pase_recompensas WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM cripto_carteras WHERE cripto = 'TTCL'").run();
    privacidad.fijar("oculta", false);
});

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
    global.fetch = async () => {
        throw new Error("fetch no permitido en tests");
    };
});

function imágenesEnPayload(payload) {
    const hijos = payload.components?.[0]?.toJSON?.().components || [];
    return { hijos, galeria: hijos.find((c) => c.type === 12) };
}

test("los rankings de una sola lista llevan podio con los tres primeros y el texto empieza en el cuarto", async () => {
    const g = nuevoId("lista");
    const miembros = [1, 2, 3, 4, 5].map((i) => miembro(`p${i}`, `Jugador ${i}`));
    const guild = guildDe(g, miembros);
    miembros.forEach((m, i) => persona(g, m.id, { xpTotal: 5000 - i * 500, nivel: 10 - i, voz: 1000 - i * 100, racha: 9 - i }));
    const payload = await rankings.buildRankings(guild, "p1", "p1", "nivel");
    const meta = metaDe(payload);
    expect(meta.tipo).toBe("imagen");
    expect(meta.etiqueta).toBe("podio");
    expect(meta.usuarioId).toBeUndefined();
    expect(meta.podio[0].filas.map((f) => f.userId)).toEqual(["p1", "p2", "p3"]);
    const texto = JSON.stringify(payload);
    expect(texto).toContain("4. **Jugador 4**");
    expect(texto).not.toContain("🥇");
    // En los de varias listas o sin podio se queda la cabecera pequeña.
    for (const tipo of ["plex", "valoraciones", "semanas"]) {
        const p = await rankings.buildRankings(guild, "p1", "p1", tipo);
        expect({ tipo, meta: metaDe(p).tipo }).toEqual({ tipo, meta: "cabecera" });
    }
    // Voz: dos podios, uno por bloque, con los mismos datos que sus listas.
    db.prepare(
        "INSERT INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, 'p1', '2026-12-05', 7200), (?, 'p2', '2026-12-05', 3600), (?, 'p3', '2026-12-05', 1800)",
    ).run(g, g, g);
    const voz = await rankings.buildRankings(guild, "p1", "p1", "voz");
    expect(metaDe(voz).podio.map((b) => b.titulo)).toEqual(["VOZ · ESTE MES (DESDE EL 05/12)", "VOZ · DE SIEMPRE"]);
    expect(metaDe(voz).podio[0].filas.map((f) => f.userId)).toEqual(["p1", "p2", "p3"]);
});

test("el podio respeta la economía oculta (#997) y la lista sin ocultar coincide con el texto", async () => {
    const g = nuevoId("oculta");
    const miembros = ["r1", "r2", "r3", "r4", "r5", "oculta"].map((id) => miembro(id, `Nombre ${id}`));
    const guild = guildDe(g, miembros);
    miembros.forEach((m, i) => {
        dinero.asegurarCuenta(m.id);
        db.prepare("UPDATE banco SET enMano = ?, saldo = 0 WHERE userId = ?").run(1000 - i * 10, m.id);
    });
    // oculta es la más rica pero no debe salir ni en el podio ni en el texto.
    db.prepare("UPDATE banco SET enMano = 5000 WHERE userId = 'oculta'").run();
    privacidad.fijar("oculta", true);
    const payload = await rankings.buildRankings(guild, "r5", "r5", "riqueza");
    const meta = metaDe(payload);
    expect(meta.podio[0].filas.map((f) => f.userId)).toEqual(["r1", "r2", "r3"]);
    const texto = JSON.stringify(payload);
    expect(texto).not.toContain("<@oculta>");
    expect(texto).toContain("4. <@r4>");
    expect(texto).toContain("5. <@r5>");
    // El respaldo sin imagen trae la lista completa con las mismas personas visibles.
    const respaldo = JSON.stringify(await meta.sinImagen());
    expect(respaldo).toContain("5. <@r5>");
    expect(respaldo).not.toContain("<@oculta>");
    expect(meta.datos.bloques[0].filas.map((f) => f.userId)).toEqual(["r1", "r2", "r3"]);
});

test("con menos de tres personas, sin datos y con nombres largos o emojis el podio y el pase se ven bien", async () => {
    const g = nuevoId("limites");
    const guild = guildDe(g, [miembro("solo", "🐉 Un apodo larguísimo con emojis ✨ 中文 que no cabe")]);
    persona(g, "solo", { xpTotal: 1000 });
    const uno = await rankings.buildRankings(guild, "solo", "solo", "riqueza");
    expect(metaDe(uno).podio[0].filas).toHaveLength(1);
    const prep = await metaDe(uno).preparar(interaccion({ guild }));
    const svg = perfilDibujo.dibujarPodio(prep.dibujo);
    expect(svg).toContain("Un apodo");
    expect(svg).toContain("…");
    expect(svg).not.toMatch(/[\u{1F000}-\u{1FAFF}]|中文|✨/u);
    expect(svg).not.toContain("0 XP");
    expect(svg).not.toContain("—");

    privacidad.fijar("solo", true);
    const vacio = await rankings.buildRankings(guild, "nadie", "nadie", "riqueza");
    expect(metaDe(vacio).tipo).toBe("cabecera");
    expect(JSON.stringify(vacio)).toContain("Nadie muestra su economía todavía.");

    // Pase sin XP: nivel 1 actual, nivel 1 alcanzado y el resto por alcanzar.
    const paseVacio = pantallaPase(g, "solo", "resumen", { ahora: HOY, guild });
    const metaPase = metaDe(paseVacio);
    expect(metaPase.tipo).toBe("imagen");
    expect(metaPase.pase.actual).toBe(1);
    expect(metaPase.pase.niveles).toHaveLength(10);
    expect(metaPase.pase.niveles[0].estado).toBe("alcanzado");
    expect(metaPase.pase.niveles[1].estado).toBe("por_alcanzar");
    const svgPase = perfilDibujo.dibujarCaminoPase(metaPase.pase);
    expect(svgPase).not.toMatch(/[\u{1F000}-\u{1FAFF}]/u);
    // Sin datos en el top del pase no hay podio ni imagen: texto y cabecera.
    const vacioTop = pantallaPase(g, "solo", "top", { ahora: HOY, guild });
    expect(metaDe(vacioTop).tipo).toBe("cabecera");
    expect(JSON.stringify(vacioTop)).toContain("Todavía nadie tiene XP de pase.");
});

test("el camino del pase enseña los niveles cobrados, alcanzados y por alcanzar y anima al entrar", async () => {
    const g = nuevoId("pase");
    const guild = guildDe(g, [miembro("u", "Duende")]);
    const { numero } = pase.temporadaDe(HOY);
    const xpNivel14 = pase.xpParaNivel(14);
    db.prepare("INSERT INTO pase_progreso (guildId, temporada, userId, xp) VALUES (?, ?, 'u', ?)").run(g, numero, xpNivel14);
    for (let nivel = 1; nivel <= 13; nivel++)
        db.prepare("INSERT INTO pase_recompensas (guildId, temporada, userId, nivel, cobrado_en) VALUES (?, ?, 'u', ?, ?)").run(
            g,
            numero,
            nivel,
            HOY,
        );
    const payload = pantallaPase(g, "u", "resumen", { ahora: HOY, guild });
    const meta = metaDe(payload);
    expect(meta.tipo).toBe("imagen");
    expect(meta.etiqueta).toBe("camino del pase");
    expect(meta.pase).toMatchObject({ titulo: `TEMPORADA ${numero + 1}`, inicio: 11, actual: 14 });
    expect(meta.pase.niveles.map((x) => x.estado)).toEqual([
        "cobrado",
        "cobrado",
        "cobrado",
        "alcanzado",
        "por_alcanzar",
        "por_alcanzar",
        "por_alcanzar",
        "por_alcanzar",
        "por_alcanzar",
        "por_alcanzar",
    ]);
    expect(meta.pase.niveles[0].etiqueta).toContain("700");
    const ctx = interaccion({ guild });
    const animada = await prepararImagen(ctx, payload, { animada: true });
    expect(animada.conImagen).toBe(true);
    const nom = animada.payload.files[0].name;
    expect(nom).toMatch(/^perfil-pase-animada-[0-9a-f]{12}\.gif$/);
    expect(animada.payload.files[0].attachment.includes(Buffer.from("NETSCAPE2.0"))).toBe(false);
    expect(new GifReader(animada.payload.files[0].attachment).loopCount()).toBeNull();
    const { galeria } = imágenesEnPayload(animada.payload);
    expect(galeria.items[0].media.url).toBe(`attachment://${nom}`);

    // El último fotograma es igual que la imagen fija.
    const plan = perfilDibujo.planDe("pase");
    expect(perfilDibujo.dibujarCaminoPase(meta.pase, { tiempoMs: plan.at(-1).t })).toBe(perfilDibujo.dibujarCaminoPase(meta.pase));
    const fija = await prepararImagen(interaccion({ guild }), payload, { animada: false });
    expect(fija.payload.files[0].name).toMatch(/^perfil-pase-[0-9a-f]{12}\.png$/);
});

test("el podio sube al elegir ranking, se ve una vez y cae a la imagen fija si falla la animación", async () => {
    const g = nuevoId("podio");
    const guild = guildDe(
        g,
        [1, 2, 3, 4].map((i) => miembro(`u${i}`, `Duende ${i}`)),
    );
    for (let i = 1; i <= 4; i++) persona(g, `u${i}`, { xpTotal: 1000 - i * 10 });
    const payload = await rankings.buildRankings(guild, "u1", "u1", "nivel");
    const meta = metaDe(payload);
    const ctx = interaccion({ guild });
    const prep = await meta.preparar(ctx);
    const plan = perfilDibujo.planDe("podio");
    expect(perfilDibujo.dibujarPodio(prep.dibujo, { tiempoMs: plan.at(-1).t })).toBe(perfilDibujo.dibujarPodio(prep.dibujo));
    const animada = await prepararImagen(ctx, payload, { animada: true });
    const gif = animada.payload.files[0].attachment;
    expect(animada.payload.files[0].name).toMatch(/^perfil-podio-animada-[0-9a-f]{12}\.gif$/);
    expect(gif.includes(Buffer.from("NETSCAPE2.0"))).toBe(false);
    expect(new GifReader(gif).loopCount()).toBeNull();

    jest.spyOn(perfilDibujo, "generarGifPodio").mockRejectedValue(new Error("gif roto"));
    limpiarCachesImagen();
    const fija = await prepararImagen(interaccion({ guild }), payload, { animada: true });
    expect(fija.conImagen).toBe(true);
    expect(fija.payload.files[0].name).toMatch(/^perfil-podio-[0-9a-f]{12}\.png$/);
});

test("si la animación del podio tarda más de 2 s sale la imagen fija; si falla el dibujo, la pantalla sin imagen", async () => {
    const g = nuevoId("tarde");
    const guild = guildDe(
        g,
        [1, 2, 3, 4].map((i) => miembro(`u${i}`, `Duende ${i}`)),
    );
    for (let i = 1; i <= 4; i++) persona(g, `u${i}`, { xpTotal: 1000 - i * 10 });
    const payload = await rankings.buildRankings(guild, "u1", "u1", "nivel");
    jest.useFakeTimers({ now: RELOJ });
    jest.spyOn(perfilDibujo, "generarGifPodio").mockImplementation(() => new Promise(() => {}));
    jest.spyOn(perfilDibujo, "renderizarPodio").mockResolvedValue(Buffer.from("png-falso"));
    const promesa = prepararImagen(interaccion({ guild }), payload, { animada: true });
    await jest.advanceTimersByTimeAsync(2100);
    const lenta = await promesa;
    expect(lenta.conImagen).toBe(true);
    expect(lenta.payload.files[0].name).toMatch(/^perfil-podio-[0-9a-f]{12}\.png$/);
    fijarReloj();

    limpiarCachesImagen();
    jest.spyOn(perfilDibujo, "renderizarPodio").mockRejectedValue(new Error("resvg caído"));
    const rota = await prepararImagen(interaccion({ guild }), payload, { animada: false });
    expect(rota.conImagen).toBe(false);
    const respaldo = await rota.fallback();
    expect(JSON.stringify(respaldo)).toContain("1. **Duende 1**");
    expect(metaDe(respaldo).tipo).toBe("cabecera");
});

test("si el podio no cambia se reutiliza el adjunto y el apodo del servidor se usa y redibuja al cambiar", async () => {
    const g = nuevoId("apodo");
    const m = miembro("u1", "Apodo 🐉 del bosque");
    m.user.username = "usuario_real";
    const guild = guildDe(g, [m, miembro("u2", "Otro")]);
    persona(g, "u1", { xpTotal: 900 });
    persona(g, "u2", { xpTotal: 800 });
    const payload = await rankings.buildRankings(guild, "u1", "u1", "nivel");
    const meta = metaDe(payload);
    expect(meta.datos.bloques[0].filas[0].nombre).toBe("Apodo 🐉 del bosque");
    const ctx = interaccion({ guild });
    const prep = await meta.preparar(ctx);
    expect(prep.dibujo.bloques[0].filas[0].nombre).toBe("Apodo 🐉 del bosque");
    const svg = perfilDibujo.dibujarPodio(prep.dibujo);
    expect(svg).toContain("Apodo");
    expect(svg).not.toMatch(/[\u{1F000}-\u{1FAFF}]/u);
    expect(svg).not.toContain("usuario_real");

    const primera = await prepararImagen(ctx, payload, { animada: false });
    const nombre = primera.payload.files[0].name;
    expect(nombre).toMatch(/^perfil-podio-[0-9a-f]{12}\.png$/);
    const message = { ...interaccion({ guild }).message, attachments: [{ id: "att-1", name: nombre }] };
    const espia = jest.spyOn(perfilDibujo, "renderizarPodio");
    const reuso = await prepararImagen(interaccion({ guild, message }), payload, { animada: false });
    expect(reuso.info.reutilizada).toBe(true);
    expect(espia).not.toHaveBeenCalled();
    expect(reuso.payload.attachments).toEqual([{ id: "att-1", filename: nombre }]);

    m.displayName = "Apodo Nuevo";
    const otra = await rankings.buildRankings(guild, "u1", "u1", "nivel");
    expect(metaDe(otra).datos.bloques[0].filas[0].nombre).toBe("Apodo Nuevo");
    const segunda = await prepararImagen(interaccion({ guild }), otra, { animada: false });
    expect(segunda.payload.files[0].name).not.toBe(nombre);
});

test("si falla la subida de la imagen sale la pantalla de respaldo con la lista completa y la cabecera", async () => {
    const g = nuevoId("subida");
    const guild = guildDe(
        g,
        [1, 2, 3, 4].map((i) => miembro(`u${i}`, `Duende ${i}`)),
    );
    for (let i = 1; i <= 4; i++) persona(g, `u${i}`, { xpTotal: 1000 - i * 10 });
    const payload = await rankings.buildRankings(guild, "u1", "u1", "nivel");
    const editReply = jest
        .fn()
        .mockRejectedValueOnce(new Error("400 UNFURLED_MEDIA_ITEM_REFERENCED_ATTACHMENT_NOT_FOUND"))
        .mockImplementationOnce(async () => ({ id: "ok" }));
    const ctx = interaccion({ guild, editReply });
    await enviarConImagen(ctx, "editReply", payload, { animada: false });
    expect(editReply).toHaveBeenCalledTimes(2);
    const respaldo = editReply.mock.calls[1][0];
    expect(respaldo.files).toBeUndefined();
    expect(imágenesEnPayload(respaldo).galeria).toBeUndefined();
    const texto = JSON.stringify(respaldo);
    expect(texto).toContain("Clasificación");
    expect(texto).toContain("1. **Duende 1**");
    expect(texto).toContain("Duende 1");
    expect(metaDe(respaldo).tipo).toBe("cabecera");
});

test("el top del pase comparte el podio de los rankings y sale de la misma lista", async () => {
    const g = nuevoId("top-pase");
    const guild = guildDe(
        g,
        [1, 2, 3, 4, 5].map((i) => miembro(`t${i}`, `Pase ${i}`)),
    );
    const { numero } = pase.temporadaDe(HOY);
    for (let i = 1; i <= 5; i++)
        db.prepare("INSERT INTO pase_progreso (guildId, temporada, userId, xp) VALUES (?, ?, ?, ?)").run(g, numero, `t${i}`, 1000 - i * 50);
    const top = pase.top(g, 10, HOY);
    const payload = pantallaPase(g, "t5", "top", { ahora: HOY, guild });
    const meta = metaDe(payload);
    expect(meta.tipo).toBe("imagen");
    expect(meta.etiqueta).toBe("podio");
    expect(meta.podio[0].filas).toEqual(top.slice(0, 3).map((t) => ({ userId: t.userId, valor: `nivel ${t.nivel}` })));
    const texto = JSON.stringify(payload);
    expect(texto).toContain("4. <@t4>");
    expect(texto).not.toContain("1. <@t1>");
    expect(texto).not.toContain("🥇");
});
