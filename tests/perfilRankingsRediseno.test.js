// #1259: 🏆 Rankings por bloques: podio con filas del 4.º al 10.º y su detalle, Plex y Valoraciones con títulos
// `###`, Esta semana en filas con su aviso, Semanas en bloques y las reglas del pie tras ℹ️ (privado).
// BD en memoria, sin Discord ni red; incluye el peor caso de componentes, caracteres y customId.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const xp = require("../src/systems/xpSystem");
const achievements = require("../src/systems/achievementsSystem");
const guildSettings = require("../src/systems/guildSettings");
const privacidad = require("../src/systems/privacidadEconomia");
const plexLinks = require("../src/systems/plexLinks");
const plexRankings = require("../src/systems/plexRankings");
const plexTrofeos = require("../src/systems/plexTrofeos");
const patrimonioNeto = require("../src/systems/patrimonioNeto");
const rankingFotos = require("../src/systems/rankingFotos");
const rankings = require("../src/paneles/perfil/rankings");
const perfilDibujo = require("../src/paneles/perfilDibujo");
const perfilCmd = require("../src/commands/progresion/perfil");
const { prepararImagen } = require("../src/paneles/perfil/imagen");
const { metaDe, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { fmtNumero } = require("../src/core/formato");
const { texto: textoV2, ids, botones, filas, selects } = require("./helpers/v2");
const ayudaPlex = require("./ayudaPlex");

const G = "g-1259-rankings";
let n = 0;
const nuevo = (prefijo) => `${prefijo}-${++n}`;
const LARGO = "Nombre Larguísimo de Prueba 1234".padEnd(32, "x").slice(0, 32);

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
        iconURL: () => null,
    };
}

function interaccion(customId, extra = {}) {
    const respuesta = nuevo("resp");
    const userId = extra.user?.id || "u";
    return {
        customId,
        guild: guildDe(extra.guildId || G),
        guildId: extra.guildId || G,
        channelId: "canal",
        user: { id: userId, username: userId, tag: userId },
        member: { id: userId, roles: { cache: new Map() } },
        message: extra.message || {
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
        update: jest.fn(async () => ({ id: respuesta })),
        reply: jest.fn(async () => ({ id: respuesta })),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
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
    for (const sel of selects(payload)) expect({ nombre, opciones: (sel.options || []).length <= 25 }).toEqual({ nombre, opciones: true });
    return payload;
}

const bloques = (payload) =>
    Object.fromEntries(
        textoV2(payload)
            .split(/^### /m)
            .slice(1)
            .map((parte) => {
                const [titulo, ...resto] = parte.split("\n");
                return [titulo, resto.join("\n")];
            }),
    );

function persona(g, userId, { xpTotal = 1000, nivel = 20, voz = 3600, racha = 4 } = {}) {
    dinero.asegurarCuenta(userId);
    db.prepare("UPDATE banco SET enMano = 100, saldo = 900 WHERE userId = ?").run(userId);
    db.prepare(
        `INSERT OR REPLACE INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos, streak_dias, streak_max)
         VALUES (?, ?, 0, ?, ?, ?, ?, ?)`,
    ).run(g, userId, xpTotal, nivel, voz, racha, racha);
    xp.ensureGuildDefaults(g);
}

beforeEach(() => {
    limpiarCachesImagen();
    patrimonioNeto.olvidar();
    guildSettings.setSetting(G, "logros.enabled", true);
});

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
});

describe("🏆 Rankings por bloques (#1259)", () => {
    test("con podio: imagen, filas del 4.º al 10.º con su detalle y flecha, página, menú y ⏮️ ⏭️ ℹ️", async () => {
        const g = nuevo("g-podio");
        const idsUsuarios = Array.from({ length: 10 }, (_, i) => `p${String(i + 1).padStart(2, "0")}`);
        const guild = guildDe(
            g,
            idsUsuarios.map((id) => miembro(id)),
        );
        idsUsuarios.forEach((id, i) => persona(g, id, { xpTotal: 5000 - i * 100, nivel: 20 - i }));
        jest.useFakeTimers({ now: new Date("2026-12-16T12:00:00Z"), doNotFake: ["setImmediate"] });
        db.prepare("UPDATE banco SET enMano = 4000 - 100 WHERE userId = ?").run(idsUsuarios[0]);
        const foto = db.prepare("INSERT OR REPLACE INTO ranking_fotos (guildId, semana, ranking, orden, creada) VALUES (?, ?, ?, ?, ?)");
        const ordenViejo = [...idsUsuarios];
        [ordenViejo[3], ordenViejo[4]] = [ordenViejo[4], ordenViejo[3]];
        for (const clave of rankingFotos.CLAVES) foto.run(g, "2026-12-07", clave, JSON.stringify(ordenViejo), Date.now());

        const nivel = comprobar(await rankings.buildRankings(guild, idsUsuarios[9], idsUsuarios[9], "nivel"), "nivel");
        expect(metaDe(nivel).tipo).toBe("imagen");
        expect(metaDe(nivel).etiqueta).toBe("podio");
        expect(metaDe(nivel).podio[0].filas.map((f) => f.userId)).toEqual(idsUsuarios.slice(0, 3));
        const t = textoV2(nivel);
        expect(t).toContain("4. **p04** — **4700 XP**");
        expect(t).toMatch(/4\. \*\*p04\*\* — \*\*4700 XP\*\* ▲1\n-# LVL \d+/);
        expect(t).toContain("10. **p10** — **4100 XP**");
        expect(t).toMatch(/\n-# LVL \d+/);
        expect(t).not.toMatch(/^1\. /m);
        expect(t).not.toContain("p01");
        expect(t).toContain("Página 1");
        expect(ids(nivel)).toEqual(
            expect.arrayContaining([
                `perfil_ranksel_${idsUsuarios[9]}_${idsUsuarios[9]}`,
                `perfil_rank_${idsUsuarios[9]}_${idsUsuarios[9]}_nivel_1`,
                `perfil_rankinfo_${idsUsuarios[9]}_${idsUsuarios[9]}_nivel`,
                `perfil_ver_${idsUsuarios[9]}_${idsUsuarios[9]}`,
                `perfil_mas_${idsUsuarios[9]}_${idsUsuarios[9]}`,
            ]),
        );
        expect(botones(nivel).map((b) => b.label)).toEqual(expect.arrayContaining(["⏮️", "⏭️", "ℹ️", "🏆 Rankings"]));
        expect(botones(nivel).find((b) => b.label === "⏮️").disabled).toBe(true);

        const riqueza = comprobar(await rankings.buildRankings(guild, "mira", "mira", "riqueza"), "riqueza");
        const tr = textoV2(riqueza);
        expect(metaDe(riqueza).podio[0].filas.map((f) => f.userId)).toEqual(idsUsuarios.slice(0, 3));
        expect(tr).toContain(`4. <@${idsUsuarios[3]}> — **${fmtNumero(1000)}** 🪙`);
        expect(tr).toContain("-# 💵 100 · 🏦 900");
        expect(tr).not.toContain(`<@${idsUsuarios[0]}>`);
    });

    test("Plex y Valoraciones: un título ### por ranking, separados, y «Nadie todavía.» sin perder el título", async () => {
        jest.useFakeTimers({ now: new Date("2026-12-16T12:00:00Z"), doNotFake: ["setImmediate"] });
        const g = nuevo("g-plex-bloques");
        plexLinks.setLink(g, "disc-bloques", "t-b", "b");
        const guild = guildDe(g, [miembro("disc-bloques", "Bloques")]);
        persona(g, "disc-bloques", { xpTotal: 100, nivel: 3 });
        guildSettings.setSetting(g, "plex.resenas_min_votos", 1);

        const plexVacio = comprobar(await rankings.buildRankings(guild, "disc-bloques", "disc-bloques", "plex"), "plex vacío");
        const bp = bloques(plexVacio);
        expect(Object.keys(bp)).toEqual([
            "🏆 Más logros de Plex",
            "🎰 Más Gordos del Plex",
            "🗣️ Más políglota",
            "⏱️ Más horas en diciembre",
            "⏱️ Más horas de siempre",
        ]);
        expect(Object.values(bp).every((v) => v.trim() === "-# Nadie todavía.")).toBe(true);
        expect(textoV2(plexVacio)).not.toContain("Quien oculta sus logros de Plex no sale en los de logros.");

        const valVacio = comprobar(
            await rankings.buildRankings(guild, "disc-bloques", "disc-bloques", "valoraciones"),
            "valoraciones vacías",
        );
        const bv = bloques(valVacio);
        expect(Object.keys(bv)).toEqual(["🏆 Mejor valoradas", "✍️ Quién más valora", "😇 Más generoso", "😈 Más crítico"]);
        expect(Object.values(bv).every((v) => v.trim() === "-# Nadie todavía.")).toBe(true);
        expect(textoV2(valVacio)).not.toContain("Solo reseñas públicas");

        // Con datos, las filas van numeradas dentro de su bloque.
        ayudaPlex.ver(g, "t-b", { rating_key: "p1", titulo: "Peli", anio: 2024, segundos: 7200 });
        db.prepare(
            `INSERT INTO plex_resenas (guildId, userId, clave, tipo, titulo, nota, texto, spoilers, me_gusta, oculto, creado_en, actualizado_en)
             VALUES (?, 'disc-bloques', 'peli:peli|2024', 'movie', 'Peli', 8, 'Buena', 0, 0, 0, 1, 1)`,
        ).run(g);
        const plex = comprobar(await rankings.buildRankings(guild, "disc-bloques", "disc-bloques", "plex"), "plex lleno");
        expect(bloques(plex)["⏱️ Más horas de siempre"]).toBe("-# 1. <@disc-bloques> — **2 h**");
        const val = comprobar(await rankings.buildRankings(guild, "disc-bloques", "disc-bloques", "valoraciones"), "valoraciones llenas");
        expect(bloques(val)["🏆 Mejor valoradas"]).toContain("-# 1. **Peli** — 4,0 · 1 votos");
        expect(bloques(val)["✍️ Quién más valora"]).toContain("-# 1. <@disc-bloques> — 1 reseñas");
    });

    test("Esta semana: top 10 en filas y el aviso ⚠️ de canal sin configurar a la vista; Semanas: un bloque por semana", async () => {
        const g = nuevo("g-semana");
        const guild = guildDe(g, [miembro("ana"), miembro("luis")]);
        persona(g, "ana", { xpTotal: 1200 });
        persona(g, "luis", { xpTotal: 800 });
        const semana = comprobar(await rankings.buildRankings(guild, "ana", "ana", "semana"), "semana sin canal");
        expect(metaDe(semana).tipo).toBe("cabecera");
        const ts = textoV2(semana);
        expect(ts).toContain("## 📅 Esta semana");
        expect(ts).not.toContain("### 📅 Esta semana");
        expect(ts).toContain("-# 1. <@ana> — **+1200** XP");
        expect(ts).toContain("-# 2. <@luis> — **+800** XP");
        expect(ts).toContain(
            "⚠️ **Sin canal de clasificación configurado** no hay cortes: esta lista cuenta la XP desde que se instaló el bot, y no se publica nada.",
        );
        expect(ts).not.toContain("<t:");

        guildSettings.setSetting(g, "clasificacion.canal", "canal-clasificacion");
        const conCanal = comprobar(await rankings.buildRankings(guild, "ana", "ana", "semana"), "semana con canal");
        expect(textoV2(conCanal)).toContain("⏳ Próxima clasificación");
        expect(textoV2(conCanal)).toMatch(/<t:\d+:F>/);
        expect(textoV2(conCanal)).not.toContain("Sin canal de clasificación configurado");
        expect(metaDe(conCanal).tipo).toBe("cabecera");

        const vacia = textoV2(await rankings.buildRankings(guildDe(nuevo("vacia"), []), "nadie", "nadie", "semanas"));
        expect(vacia).toContain("Todavía no hay semanas guardadas");
        const ins = db.prepare("INSERT INTO clasificacion_historial (guildId, semana, categoria, userId, valor) VALUES (?, ?, ?, ?, 1)");
        for (let i = 0; i < 8; i++) ins.run(g, `2026-${String(i + 1).padStart(2, "0")}-05`, "rico", `u${i}`);
        const semanas = comprobar(await rankings.buildRankings(guild, "ana", "ana", "semanas"), "semanas");
        expect(Object.keys(bloques(semanas))).toHaveLength(8);
        expect(textoV2(semanas)).toContain("### Semana del");
    });

    test("ℹ️ de Rankings abre las reglas en privado, se puede pulsar dos veces y otra persona no puede", async () => {
        const g = nuevo("g-info");
        const guild = guildDe(g, [miembro("u"), miembro("otro")]);
        const u = "u";
        const tipos = Object.keys(rankings.RANKINGS);
        for (const tipo of tipos) {
            const esperado = rankings.explicacionRanking(tipo, g);
            expect(esperado.length).toBeGreaterThan(10);
            const publico = textoV2(await rankings.buildRankings(guild, u, u, tipo));
            expect(publico).not.toContain(esperado);
            for (let vez = 0; vez < 2; vez++) {
                const i = interaccion(`perfil_rankinfo_${u}_${u}_${tipo}`, { guild, guildId: g, user: { id: u } });
                await perfilCmd.handleButton(null, i);
                expect(i.reply).toHaveBeenCalledTimes(1);
                const p = i.reply.mock.calls[0][0];
                expect(p.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
                expect(p.content).toBe(esperado);
                expect(p.allowedMentions).toEqual({ parse: [] });
                expect(i.update).not.toHaveBeenCalled();
            }
            const ajena = interaccion(`perfil_rankinfo_${u}_${u}_${tipo}`, { guild, guildId: g, user: { id: "otro" } });
            await perfilCmd.handleButton(null, ajena);
            expect(ajena.reply.mock.calls[0][0].content).toMatch(/^⛔/);
        }
        expect(rankings.explicacionRanking("no-existe", g)).toContain("Elige un ranking");
    });

    test("quien oculta su economía no sale ni enseña cifras en texto ni en la imagen; en privado ve las suyas", async () => {
        const g = nuevo("g-oculta");
        const idsUsuarios = Array.from({ length: 6 }, (_, i) => `o${i + 1}`);
        const guild = guildDe(
            g,
            idsUsuarios.map((id) => miembro(id)),
        );
        idsUsuarios.forEach((id, i) => {
            persona(g, id, { xpTotal: 1000 - i });
            db.prepare("UPDATE banco SET enMano = ?, saldo = ? WHERE userId = ?").run(5000 - i * 100, 100, id);
            db.prepare("INSERT OR REPLACE INTO cripto_carteras (userId, cripto, cantidad) VALUES (?, 'TTCL', ?)").run(id, 100 - i);
        });
        db.prepare("UPDATE banco SET enMano = 98765, saldo = 43210 WHERE userId = 'o1'").run();
        db.prepare("INSERT OR REPLACE INTO cripto_carteras (userId, cripto, cantidad) VALUES ('o1', 'TTCL', 98765.43)").run();
        privacidad.fijar("o1", true);

        for (const tipo of ["riqueza", "ttcl", "patrimonio"]) {
            const publico = await rankings.buildRankings(guild, "o6", "o6", tipo);
            const tp = textoV2(publico);
            expect(JSON.stringify(publico)).not.toContain("<@o1>");
            expect(tp).not.toContain("o1");
            expect(metaDe(publico).podio[0].filas.map((f) => f.userId)).not.toContain("o1");
            expect(metaDe(publico).datos.bloques[0].filas.map((f) => f.userId)).not.toContain("o1");

            const propia = await rankings.buildRankings(guild, "o1", "o1", tipo);
            const tPropia = textoV2(propia);
            expect(tPropia).toContain("🙈 oculto para los demás");
            expect(JSON.stringify(propia)).not.toMatch(/98765|98\.765|43210|43\.210|141975|141\.975/);
            const privada = await rankings.buildRankings(guild, "o1", "o1", tipo, 0, true);
            expect(textoV2(privada)).toContain("🙈 oculto para los demás");
            expect(JSON.stringify(privada)).toMatch(/98765|98\.765|43210|43\.210|141975|141\.975/);
        }
    });

    test("sin imagen, el podio sale en texto con los diez puestos y los botones siguen", async () => {
        const g = nuevo("g-sin-imagen");
        const idsUsuarios = Array.from({ length: 12 }, (_, i) => `s${String(i + 1).padStart(2, "0")}`);
        const guild = guildDe(
            g,
            idsUsuarios.map((id) => miembro(id)),
        );
        idsUsuarios.forEach((id, i) => persona(g, id, { xpTotal: 3000 - i * 100 }));
        const payload = await rankings.buildRankings(guild, idsUsuarios[11], idsUsuarios[11], "nivel");
        const respaldo = await metaDe(payload).sinImagen();
        comprobar(respaldo, "respaldo nivel");
        expect(metaDe(respaldo).tipo).toBe("cabecera");
        const t = textoV2(respaldo);
        expect(t).toContain("1. **s01** — **3000 XP**");
        expect(t).toContain("3. **s03** — **2800 XP**");
        expect(t).toContain("4. **s04** — **2700 XP**");
        expect(t).toContain("10. **s10** — **2100 XP**");
        expect(t).toMatch(/\n-# LVL \d+/);
        expect(ids(respaldo)).toEqual(expect.arrayContaining([`perfil_rank_${idsUsuarios[11]}_${idsUsuarios[11]}_nivel_0_tab`]));
        expect(metaDe(payload).podio).toBeTruthy();
    });

    test("vacío, con una o dos personas, sin foto anterior, canal sin configurar y Plex sin datos o caído no rompen", async () => {
        // Vacío y con una o dos personas.
        for (const [cantidad, esperado] of [
            [0, "Aún no hay datos de nivel."],
            [1, null],
            [2, null],
        ]) {
            const g = nuevo("g-cantidad");
            const idsUsuarios = Array.from({ length: cantidad }, (_, i) => `c${i + 1}`);
            const guild = guildDe(
                g,
                idsUsuarios.map((id) => miembro(id)),
            );
            idsUsuarios.forEach((id, i) => persona(g, id, { xpTotal: 1000 - i }));
            const payload = comprobar(
                await rankings.buildRankings(guild, idsUsuarios[0] || "nadie", idsUsuarios[0] || "nadie", "nivel"),
                `nivel ${cantidad}`,
            );
            if (cantidad === 0) {
                expect(metaDe(payload).tipo).toBe("cabecera");
                expect(textoV2(payload)).toContain(esperado);
            } else {
                expect(metaDe(payload).podio[0].filas).toHaveLength(cantidad);
                expect(textoV2(payload)).not.toMatch(/▲|▼|🆕/);
            }
        }

        // Sin foto anterior no hay flechas; pulsar dos veces da lo mismo.
        const g = nuevo("g-sin-foto");
        const guild = guildDe(g, [miembro("a"), miembro("b")]);
        persona(g, "a", { xpTotal: 2000 });
        persona(g, "b", { xpTotal: 1000 });
        const una = textoV2(await rankings.buildRankings(guild, "a", "a", "nivel"));
        const otra = textoV2(await rankings.buildRankings(guild, "a", "a", "nivel"));
        expect(una).toBe(otra);
        expect(una).not.toMatch(/▲|▼|🆕/);

        // Plex sin vínculo, con vínculo sin datos y con el sistema caído.
        const sinPlex = textoV2(await rankings.buildRankings(guild, "a", "a", "plex"));
        expect(sinPlex).toContain("Nadie tiene la cuenta de Plex vinculada todavía.");
        plexLinks.setLink(g, "a", "ta", "a");
        const plexSinDatos = textoV2(await rankings.buildRankings(guild, "a", "a", "plex"));
        expect(plexSinDatos).toContain("Nadie todavía.");
        jest.spyOn(plexRankings, "rankings").mockImplementation(() => {
            throw new Error("Plex caído");
        });
        const plexCaido = comprobar(await rankings.buildRankings(guild, "a", "a", "plex"), "plex caído");
        expect(textoV2(plexCaido)).toContain("No se pudieron cargar los rankings de Plex ahora mismo.");
        jest.restoreAllMocks();

        // Semana sin canal configurado ya sale con su aviso; Plex oculto no rompe.
        const semana = textoV2(await rankings.buildRankings(guild, "a", "a", "semana"));
        expect(semana).toContain("Sin canal de clasificación configurado");
        plexTrofeos.setOculto(g, "a", true);
        const plexOculto = textoV2(await rankings.buildRankings(guild, "b", "a", "plex"));
        expect(plexOculto).toContain("Nadie todavía.");
    });
});

describe("peor caso de Discord (#1259)", () => {
    test("todos los rankings llenos, con nombres y títulos largos y muchas semanas, caben en 40 componentes y 4.000 caracteres", async () => {
        jest.useFakeTimers({ now: new Date("2026-12-16T12:00:00Z"), doNotFake: ["setImmediate"] });
        const g = nuevo("g-max");
        const idsUsuarios = Array.from({ length: 12 }, (_, i) => `12345678901234567${String(i).padStart(2, "0")}`);
        const miembros = idsUsuarios.map((id) => miembro(id, LARGO));
        const guild = guildDe(g, miembros);
        xp.ensureGuildDefaults(g);
        guildSettings.setSetting(g, "plex.resenas_min_votos", 1);
        const insUsuario = db.prepare("INSERT OR REPLACE INTO usuarios (id, nombre) VALUES (?, ?)");
        const insLogro = db.prepare(
            "INSERT OR REPLACE INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, ?, 1, ?)",
        );
        const insCasino = db.prepare(
            "INSERT INTO casino (userId, juego, fecha, apuesta, resultado, detalle) VALUES (?, 'ruleta', ?, 100, ?, '{}')",
        );
        const insVoz = db.prepare("INSERT OR REPLACE INTO xp_voz_diaria (guildId, userId, dia, segundos) VALUES (?, ?, '2026-12-05', ?)");
        const insXpDia = db.prepare(
            "INSERT OR REPLACE INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, ?, '2026-12-05', ?, 1)",
        );
        const insApuesta = db.prepare(
            "INSERT OR REPLACE INTO apuestas_resumen (user_id, beneficio, resueltas, ganadas, perdidas) VALUES (?, ?, 5, 4, 1)",
        );
        const catalogo = achievements.CATALOG;
        const logroPlex = catalogo.find((a) => a.category === "plex");
        const gordo = catalogo.find((a) => a.dificultad === "gordo");
        const idioma = catalogo.find((a) => String(a.event || "").startsWith("plex_idioma_"));
        idsUsuarios.forEach((id, i) => {
            persona(g, id, { xpTotal: 12000 - i * 100, nivel: 50, voz: 20000 - i * 100, racha: 20 - i });
            db.prepare("UPDATE banco SET enMano = ?, saldo = ? WHERE userId = ?").run(5000 - i * 10, 9000 - i * 10, id);
            insUsuario.run(id, LARGO);
            insLogro.run(g, id, catalogo[0].id, Date.now());
            for (const a of [logroPlex, gordo, idioma].filter(Boolean)) insLogro.run(g, id, a.id, Date.now());
            for (let j = 0; j < 5; j++) insCasino.run(id, new Date(Date.now() - j * 3600000).toISOString(), 100 + i);
            insVoz.run(g, id, 3600 + i * 100);
            insXpDia.run(g, id, 300 + i * 10);
            insApuesta.run(id, 1000 - i * 10);
            db.prepare("INSERT OR REPLACE INTO cripto_carteras (userId, cripto, cantidad) VALUES (?, 'TTCL', ?)").run(id, 100 - i);
            plexLinks.setLink(g, id, String(i + 1), `u${i}`);
            ayudaPlex.ver(g, String(i + 1), {
                segundos: 3600 + i * 60,
                inicio: Math.floor(Date.parse("2026-12-05T20:00:00Z") / 1000),
            });
        });
        const tituloLargo = `Título de reseña larguísimo ${"T".repeat(170)}`.slice(0, 200);
        const insResena = db.prepare(
            `INSERT INTO plex_resenas (guildId, userId, clave, tipo, titulo, nota, texto, spoilers, me_gusta, oculto, creado_en, actualizado_en)
             VALUES (?, ?, ?, 'movie', ?, ?, 'Texto', 0, 0, 0, 1, 1)`,
        );
        idsUsuarios.slice(0, 5).forEach((id, i) => insResena.run(g, id, `peli:t${i}|2024`, tituloLargo, 10 - i));
        const insHistorial = db.prepare(
            "INSERT INTO clasificacion_historial (guildId, semana, categoria, userId, valor) VALUES (?, ?, ?, ?, 1)",
        );
        for (let s = 0; s < 8; s++) {
            const semana = `2026-${String(s + 1).padStart(2, "0")}-05`;
            ["rico", "activo", "apostador", "constante"].forEach((categoria, i) =>
                insHistorial.run(g, semana, categoria, idsUsuarios[(s + i) % idsUsuarios.length]),
            );
        }

        jest.spyOn(perfilDibujo, "renderizarPodio").mockResolvedValue(Buffer.from("png"));
        jest.spyOn(perfilDibujo, "renderizarCabecera").mockResolvedValue(Buffer.from("png"));
        const ctx = { guild, guildId: g, user: { id: idsUsuarios[0] }, member: miembros[0], message: null };
        let maximo = 0;
        let maxCaracteres = 0;
        for (const tipo of Object.keys(rankings.RANKINGS)) {
            const payload = comprobar(await rankings.buildRankings(guild, idsUsuarios[11], idsUsuarios[11], tipo), `${tipo} peor caso`);
            const preparado = await prepararImagen(ctx, payload, { animada: false });
            comprobar(preparado.conImagen ? preparado.payload : payload, `${tipo} preparado`);
            const cuenta = contarLimites(preparado.conImagen ? preparado.payload : payload);
            maximo = Math.max(maximo, cuenta.componentes);
            maxCaracteres = Math.max(maxCaracteres, cuenta.caracteres);
        }
        expect(maximo).toBeLessThanOrEqual(40);
        expect(maxCaracteres).toBeLessThanOrEqual(4000);
        expect(maximo).toBeGreaterThan(10);
        expect(maxCaracteres).toBeGreaterThan(1000);
    });
});
