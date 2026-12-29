// 🏅 /perfil → ⚖️ Comparar → logros que no comparten (#994): listas «solo tiene A» y «solo tiene B», progreso de
// quien mira, privacidad de secretos y Plex ocultos, páginas, botones y límites de V2. BD en memoria.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const xp = require("../src/systems/xpSystem");
const achievements = require("../src/systems/achievementsSystem");
const guildSettings = require("../src/systems/guildSettings");
const plexLinks = require("../src/systems/plexLinks");
const plexTrofeos = require("../src/systems/plexTrofeos");
const comparar = require("../src/paneles/perfil/comparar");
const compararLogros = require("../src/paneles/perfil/compararLogros");
const perfilCmd = require("../src/commands/progresion/perfil");
const { FLAG_V2 } = require("../src/paneles/v2");
const { metaDe } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto: textoV2, ids: idsV2, filas: filasV2, botones: botonesV2 } = require("./helpers/v2");

const AHORA = Date.UTC(2026, 11, 1);
let n = 0;
const nuevoGuild = () => `pr-clogros-${++n}`;
const miembro = (id, nombre = id) => ({
    id,
    displayName: nombre,
    user: { id, username: `${id}_user`, globalName: nombre, bot: false, displayAvatarURL: () => null },
    roles: { cache: new Map() },
});
const guild = (id, miembros = []) => {
    const cache = new Map(miembros.map((m) => [m.id, m]));
    return { id, name: "Servidor", members: { cache, fetch: async (userId) => cache.get(userId) || null }, iconURL: () => null };
};

function logro(g, userId, id, { progress = 1, completedAt = AHORA } = {}) {
    db.prepare(
        `INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(guildId, userId, achievementId) DO UPDATE SET progress = excluded.progress, completedAt = excluded.completedAt`,
    ).run(g, userId, id, progress, completedAt);
}

function valido(payload) {
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload).not.toHaveProperty("content");
    expect(payload).not.toHaveProperty("embeds");
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
    expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    const ids = idsV2(payload);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id.length).toBeLessThanOrEqual(100);
    for (const fila of filasV2(payload)) expect(fila.components.length).toBeLessThanOrEqual(5);
    return payload;
}

function persona(g, userId) {
    dinero.asegurarCuenta(userId);
    db.prepare(
        `INSERT INTO xp_users (guildId, userId, xp, xp_total, nivel) VALUES (?, ?, 0, 100, 1)
         ON CONFLICT(guildId, userId) DO UPDATE SET xp_total = excluded.xp_total, nivel = excluded.nivel`,
    ).run(g, userId);
    xp.ensureGuildDefaults(g);
}

const boton = (payload, prefijo) => botonesV2(payload).find((b) => b.custom_id.startsWith(prefijo));

describe("🏅 Comparar logros: qué tiene uno y el otro no (#994)", () => {
    test("las listas coinciden con los logros conseguidos de cada persona y solo salen los que faltan al otro", async () => {
        const g = nuevoGuild();
        logro(g, "ana", "primer_mensaje");
        logro(g, "ana", "charlatan_100");
        logro(g, "luis", "primer_mensaje");
        logro(g, "luis", "veterano_1000");
        // Progreso sin conseguir no cuenta como conseguido.
        logro(g, "ana", "veterano_1000", { progress: 700, completedAt: null });

        const soloA = valido(await compararLogros.buildCompararLogros(guild(g), "mirando", "ana", "luis", "a", 0));
        expect(textoV2(soloA)).toContain("Solo tiene ana");
        expect(textoV2(soloA)).toContain("Charlatán");
        expect(textoV2(soloA)).not.toContain("Veterano");
        expect(textoV2(soloA)).not.toContain("Hola Mundo");
        expect(textoV2(soloA)).not.toContain("Tu progreso");

        const soloB = valido(await compararLogros.buildCompararLogros(guild(g), "mirando", "ana", "luis", "b", 0));
        expect(textoV2(soloB)).toContain("Solo tiene luis");
        expect(textoV2(soloB)).toContain("Veterano");
        expect(textoV2(soloB)).not.toContain("Charlatán");
        expect(textoV2(soloB)).not.toContain("Tu progreso");
    });

    test("el progreso de quien mira sale en los que le faltan, también si mira el perfil de otra persona", async () => {
        const g = nuevoGuild();
        logro(g, "ana", "primer_mensaje");
        logro(g, "ana", "charlatan_100");
        logro(g, "luis", "primer_mensaje");
        logro(g, "luis", "veterano_1000");
        logro(g, "luis", "charlatan_100", { progress: 40, completedAt: null });
        logro(g, "ana", "veterano_1000", { progress: 250, completedAt: null });

        // Ana mira la lista de lo que solo tiene Luis: le falta y ve su 25 %.
        const desdeAna = textoV2(await compararLogros.buildCompararLogros(guild(g), "ana", "ana", "luis", "b", 0));
        expect(desdeAna).toContain("Veterano");
        expect(desdeAna).toContain("⏳ **Tu progreso:**");
        expect(desdeAna).toMatch(/25 %/);
        // La lista de lo que solo tiene Ana no lleva progreso: ya los tiene.
        const suya = textoV2(await compararLogros.buildCompararLogros(guild(g), "ana", "ana", "luis", "a", 0));
        expect(suya).not.toContain("Tu progreso");

        // Luis mira la lista de lo que solo tiene Ana: le falta Charlatán y ve su 40 %.
        const desdeLuis = textoV2(await compararLogros.buildCompararLogros(guild(g), "luis", "ana", "luis", "a", 0));
        expect(desdeLuis).toContain("Charlatán");
        expect(desdeLuis).toContain("⏳ **Tu progreso:**");
        expect(desdeLuis).toMatch(/40 %/);
    });

    test("quien mira no es ninguna de las dos personas: ve las listas sin su progreso y lo dice", async () => {
        const g = nuevoGuild();
        logro(g, "ana", "charlatan_100");
        logro(g, "mirando", "charlatan_100", { progress: 50, completedAt: null });
        const payload = valido(await compararLogros.buildCompararLogros(guild(g), "mirando", "ana", "luis", "a", 0));
        const t = textoV2(payload);
        expect(t).toContain("Charlatán");
        expect(t).not.toContain("Tu progreso");
        expect(t).toContain("No eres ninguna de las dos personas");
    });

    test("sin diferencias lo dice, también comparando a alguien consigo mismo o sin datos", async () => {
        const g = nuevoGuild();
        const sinDatos = valido(await compararLogros.buildCompararLogros(guild(g), "ana", "ana", "luis"));
        expect(textoV2(sinDatos)).toContain("No hay diferencias");
        logro(g, "ana", "primer_mensaje");
        const consigo = valido(await compararLogros.buildCompararLogros(guild(g), "ana", "ana", "ana"));
        expect(textoV2(consigo)).toContain("No hay diferencias");

        logro(g, "luis", "primer_mensaje");
        const iguales = valido(await compararLogros.buildCompararLogros(guild(g), "ana", "ana", "luis"));
        expect(textoV2(iguales)).toContain("No hay diferencias");
        expect(idsV2(iguales)).toEqual(["perfil_compararver_ana_ana_luis"]);

        // Una lista vacía con la otra con algo: lo explica sin decir que no haya diferencias.
        logro(g, "luis", "charlatan_100");
        const vacia = textoV2(await compararLogros.buildCompararLogros(guild(g), "ana", "ana", "luis", "a", 0));
        expect(vacia).toContain("No hay logros que solo tenga ana");
        expect(vacia).not.toContain("No hay diferencias");
    });

    test("no revela logros de Plex ocultos, secretos que quien mira no tiene ni categorías desactivadas", async () => {
        const g = nuevoGuild();
        const secretoA = achievements.CATALOG.find((a) => a.hidden && a.category !== "plex").id;
        const secretoB = achievements.CATALOG.filter((a) => a.hidden && a.category !== "plex").find((a) => a.id !== secretoA).id;
        const plex = "plex_horas_10";
        logro(g, "ana", "charlatan_100");
        logro(g, "ana", secretoA);
        logro(g, "ana", "tienda_primera");
        logro(g, "luis", "veterano_1000");
        logro(g, "luis", secretoB);
        logro(g, "luis", plex);
        plexLinks.setLink(g, "luis", "t-luis", "luis");
        plexTrofeos.setOculto(g, "luis", true);
        guildSettings.setSetting(g, "logros.disabled_categories", "tienda");

        // Luis mira la lista de Ana: el secreto que no tiene no sale ni cuenta.
        const listaAna = valido(await compararLogros.buildCompararLogros(guild(g), "luis", "ana", "luis", "a", 0));
        const tAna = textoV2(listaAna);
        expect(tAna).toContain("Charlatán");
        expect(tAna).toContain("Solo tiene ana (1)");
        expect(tAna).not.toContain(achievements.CATALOG.find((a) => a.id === secretoA).name);
        expect(tAna).not.toContain("Cliente");

        // Ana mira la lista de Luis: el secreto de Luis que no tiene y su Plex oculto no salen ni cuentan.
        const listaLuis = valido(await compararLogros.buildCompararLogros(guild(g), "ana", "ana", "luis", "b", 0));
        const tLuis = textoV2(listaLuis);
        expect(tLuis).toContain("Veterano");
        expect(tLuis).toContain("Solo tiene luis (1)");
        expect(tLuis).not.toContain(achievements.CATALOG.find((a) => a.id === secretoB).name);
        expect(tLuis).not.toContain("Palomitas en mano");
        // Lo que enseña 🏅 Logros de Luis a Ana tampoco trae su Plex.
        expect(textoV2(require("../src/paneles/perfil").buildLogros(g, "ana", "luis", 0, false, "cat-plex"))).not.toContain(
            "Palomitas en mano",
        );

        // Quien sí tiene el secreto lo ve: Ana mirando su propia lista.
        const propia = textoV2(await compararLogros.buildCompararLogros(guild(g), "ana", "ana", "luis", "a", 0));
        expect(propia).toContain(achievements.CATALOG.find((a) => a.id === secretoA).name);
    });

    test("usa el apodo del servidor y la cabecera pequeña de la persona del perfil", async () => {
        const g = nuevoGuild();
        logro(g, "ana", "charlatan_100");
        const servidor = guild(g, [miembro("ana", "Ana del Bosque")]);
        const payload = valido(await compararLogros.buildCompararLogros(servidor, "mirando", "ana", "luis"));
        expect(textoV2(payload)).toContain("Ana del Bosque");
        expect(textoV2(payload)).not.toContain("ana_user");
        expect(metaDe(payload)).toMatchObject({ tipo: "cabecera", usuarioId: "ana" });
        expect(textoV2(payload)).toContain("Logros que no comparten");
    });

    test("paginación, página fuera de rango y lista inválida; listas largas dentro de los límites de V2", async () => {
        const g = nuevoGuild();
        const ids = achievements.CATALOG.filter((a) => a.category !== "plex" && !a.hidden)
            .slice(0, 12)
            .map((a) => a.id);
        for (const id of ids) logro(g, "ana", id);
        const servidor = guild(g, [miembro("ana", "Un nombre larguísimo de persona ".repeat(8)), miembro("luis", "Luis")]);

        const p0 = valido(await compararLogros.buildCompararLogros(servidor, "ana", "ana", "luis", "a", 0));
        const p1 = valido(await compararLogros.buildCompararLogros(servidor, "ana", "ana", "luis", "a", 1));
        const p2 = valido(await compararLogros.buildCompararLogros(servidor, "ana", "ana", "luis", "a", 2));
        const t0 = textoV2(p0);
        const t1 = textoV2(p1);
        // Nombres del catálogo: 12 repartidos en 3 páginas de 5, 5 y 2.
        expect(t0).toContain("Página 1/3");
        expect(t1).toContain("Página 2/3");
        expect(textoV2(p2)).toContain("Página 3/3");
        const orden = achievements
            .listUserAchievements(g, "ana", {})
            .filter((a) => a.completed)
            .map((a) => a.name);
        expect(orden.length).toBe(12);
        for (const nombre of orden.slice(0, 5)) expect(t0).toContain(nombre);
        expect(t0).not.toContain(orden[5]);
        expect(t1).toContain(orden[5]);
        expect(t1).not.toContain(orden[0]);
        expect(textoV2(p2)).toContain(orden[11]);
        expect(ids.length).toBe(12);
        expect(boton(p0, `perfil_clogros_ana_ana_luis_a_-1`).disabled).toBe(true);
        expect(boton(p0, `perfil_clogros_ana_ana_luis_a_1`).disabled).toBe(false);
        expect(boton(p2, `perfil_clogros_ana_ana_luis_a_3`).disabled).toBe(true);

        // Página por encima del final y negativa caen en una válida; una lista rara muestra la primera.
        expect(textoV2(await compararLogros.buildCompararLogros(servidor, "ana", "ana", "luis", "a", 99))).toBe(textoV2(p2));
        expect(textoV2(await compararLogros.buildCompararLogros(servidor, "ana", "ana", "luis", "a", -5))).toBe(t0);
        expect(textoV2(await compararLogros.buildCompararLogros(servidor, "ana", "ana", "luis", "rara", 0))).toBe(t0);
    });

    test("el botón de la comparación abre las listas y el de volver vuelve; solo lo usa quien abrió el panel", async () => {
        const g = nuevoGuild();
        persona(g, "ana");
        persona(g, "luis");
        logro(g, "ana", "charlatan_100");
        logro(g, "luis", "veterano_1000");
        const servidor = guild(g, [miembro("ana"), miembro("luis")]);
        const comparacion = await comparar.buildComparar(servidor, "ana", "ana", "luis");
        expect(idsV2(comparacion)).toContain("perfil_clogros_ana_ana_luis_a_0");
        expect(boton(comparacion, "perfil_clogros_").label).toBe("🏅 Logros que no comparten");

        const update = jest.fn(async () => {});
        const interaccion = (customId, userId = "ana") => ({
            customId,
            user: { id: userId },
            guild: servidor,
            guildId: g,
            update,
            reply: jest.fn(async () => {}),
        });
        await perfilCmd.handleButton(null, interaccion("perfil_clogros_ana_ana_luis_a_0"));
        const primera = update.mock.calls.at(-1)[0];
        expect(textoV2(primera)).toContain("Solo tiene ana");
        expect(textoV2(primera)).toContain("Charlatán");
        // Pulsar dos veces seguidas da la misma pantalla, sin ids repetidos.
        await perfilCmd.handleButton(null, interaccion("perfil_clogros_ana_ana_luis_a_0"));
        const segunda = update.mock.calls.at(-1)[0];
        expect(idsV2(segunda)).toEqual(idsV2(primera));
        expect(textoV2(segunda)).toBe(textoV2(primera));

        // Cambiar de lista (el sufijo "_tab" se ignora) y una página vieja fuera de rango.
        await perfilCmd.handleButton(null, interaccion("perfil_clogros_ana_ana_luis_b_0_tab"));
        expect(textoV2(update.mock.calls.at(-1)[0])).toContain("Solo tiene luis");
        await perfilCmd.handleButton(null, interaccion("perfil_clogros_ana_ana_luis_b_99"));
        expect(textoV2(update.mock.calls.at(-1)[0])).toContain("Solo tiene luis");

        // Volver a la comparación.
        await perfilCmd.handleButton(null, interaccion("perfil_compararver_ana_ana_luis"));
        const vuelta = update.mock.calls.at(-1)[0];
        expect(textoV2(vuelta)).toContain("### 👤 ana");
        expect(textoV2(vuelta)).toContain("### 👤 luis");
        expect(idsV2(vuelta)).toContain("perfil_clogros_ana_ana_luis_a_0");

        // Otra persona no puede usar los botones.
        const reply = jest.fn(async () => {});
        await perfilCmd.handleButton(null, {
            customId: "perfil_clogros_ana_ana_luis_a_0",
            user: { id: "luis" },
            guild: servidor,
            guildId: g,
            update: jest.fn(),
            reply,
        });
        expect(reply.mock.calls[0][0].content).toMatch(/^⛔/);
    });
});
