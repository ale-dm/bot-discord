// /perfil → 🏅 Logros: vista 🕒 Últimos conseguidos (#993), del más reciente al más antiguo, con fecha y páginas;
// respeta los logros de Plex ocultos y las categorías desactivadas por ajuste. BD en memoria, sin Discord ni red.
const db = require("../src/core/db");
const achievements = require("../src/systems/achievementsSystem");
const guildSettings = require("../src/systems/guildSettings");
const plexLinks = require("../src/systems/plexLinks");
const plexTrofeos = require("../src/systems/plexTrofeos");
const perfilPrivado = require("../src/systems/perfilPrivado");
const perfilPanel = require("../src/paneles/perfil");
const perfilCmd = require("../src/commands/progresion/perfil");
const { protegerPerfilPrivado } = require("../src/discord/respuestas");

let n = 0;
const nuevoGuild = () => `pr-recientes-${++n}`;
const guild = { name: "Servidor", members: { cache: new Map(), fetch: async () => null }, iconURL: () => null };
const nombre = (id) => achievements.CATALOG.find((a) => a.id === id).name;

/** Lo que se manda a Discord es válido: ids únicos, como mucho 5 filas de 5, 25 opciones y 100 caracteres. */
function valido(payload) {
    const ids = [];
    expect(payload.components.length).toBeLessThanOrEqual(5);
    for (const fila of payload.components) {
        const json = fila.toJSON();
        expect(json.components.length).toBeLessThanOrEqual(5);
        for (const c of json.components) {
            if (c.custom_id) ids.push(c.custom_id);
            expect((c.custom_id || "").length).toBeLessThanOrEqual(100);
            expect((c.options || []).length).toBeLessThanOrEqual(25);
        }
    }
    expect(new Set(ids).size).toBe(ids.length);
    return payload;
}

function completar(g, userId, filas) {
    const ins = db.prepare(
        "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt, importado) VALUES (?, ?, ?, 1, ?, ?)",
    );
    for (const [id, completedAt, importado = 0] of filas) ins.run(g, userId, id, completedAt, importado);
}

describe("🏅 Logros: 🕒 Últimos conseguidos (#993)", () => {
    test("sale en el menú y ordena del más reciente al más antiguo, con su fecha y páginas", async () => {
        const g = nuevoGuild();
        const ids = achievements.CATALOG.filter((a) => a.category !== "plex" && !a.hidden)
            .slice(0, 8)
            .map((a) => a.id);
        // 8 logros con fechas distintas (de diciembre de 2026), metidos en la BD desordenados.
        const fechas = ids.map((_, i) => Date.UTC(2026, 11, 20 - i, 12));
        completar(g, "u", ids.map((id, i) => [id, fechas[i]]).reverse());
        const menuFiltro = perfilPanel
            .buildLogros(g, "u", "u")
            .components.map((f) => f.toJSON().components[0])
            .find((c) => c.custom_id === "perfil_logrosfiltro_u_u_0");
        expect(menuFiltro.options.find((o) => o.value === "recientes")).toMatchObject({ label: "🕒 Últimos conseguidos" });

        const update = jest.fn(async () => {});
        await perfilCmd.handleSelect(null, {
            customId: "perfil_logrosfiltro_u_u_0",
            values: ["recientes"],
            user: { id: "u" },
            guild: { ...guild, id: g },
            guildId: g,
            update,
            reply: jest.fn(),
        });
        const primera = valido(update.mock.calls[0][0]);
        const data = primera.embeds[0].data;
        expect(data.title).toBe("🏅 Tus logros · 🕒 Últimos conseguidos");
        expect(data.fields.find((f) => f.name === "Página").value).toBe("1/2");
        // Los 6 más recientes, cada uno con su fecha (DD/MM/AAAA de Madrid).
        for (let i = 0; i < 6; i++) {
            expect(data.description).toContain(nombre(ids[i]));
            expect(data.description).toContain(`📅 ${20 - i}/12/2026`);
        }
        expect(data.description).not.toContain(nombre(ids[6]));
        const pos = ids.slice(0, 6).map((id) => data.description.indexOf(nombre(id)));
        expect([...pos].sort((a, b) => a - b)).toEqual(pos);
        // Los botones conservan el filtro para pasar a la página 2.
        const idsBotones = primera.components.flatMap((f) => f.toJSON().components.map((c) => c.custom_id));
        expect(idsBotones).toEqual(expect.arrayContaining(["perfil_logros_u_u_1_0_recientes", "perfil_logrospagina_u_u_0_recientes"]));

        const pagina2 = jest.fn(async () => {});
        await perfilCmd.handleButton(null, {
            customId: "perfil_logros_u_u_1_0_recientes",
            user: { id: "u" },
            guild: { ...guild, id: g },
            guildId: g,
            update: pagina2,
            reply: jest.fn(),
        });
        const segunda = valido(pagina2.mock.calls[0][0]);
        expect(segunda.embeds[0].data.fields.find((f) => f.name === "Página").value).toBe("2/2");
        expect(segunda.embeds[0].data.description).toContain(nombre(ids[6]));
        expect(segunda.embeds[0].data.description).toContain(nombre(ids[7]));
        expect(segunda.embeds[0].data.description).toContain("📅 14/12/2026");
        expect(segunda.embeds[0].data.description).toContain("📅 13/12/2026");
        expect(segunda.embeds[0].data.description).not.toContain(nombre(ids[0]));
    });

    test("un logro sin fecha válida no rompe la lista y queda al final", () => {
        const g = nuevoGuild();
        completar(g, "u", [
            ["primer_mensaje", Date.UTC(2026, 11, 10, 12)],
            ["charlatan_100", "no-es-una-fecha"],
        ]);
        const p = valido(perfilPanel.buildLogros(g, "u", "u", 0, false, "recientes"));
        const desc = p.embeds[0].data.description;
        expect(desc).toContain(nombre("primer_mensaje"));
        expect(desc).toContain("10/12/2026");
        expect(desc).toContain("sin fecha");
        expect(desc).not.toContain("Invalid Date");
        expect(desc.indexOf(nombre("primer_mensaje"))).toBeLessThan(desc.indexOf(nombre("charlatan_100")));
    });

    test("sin ningún logro conseguido lo dice sin romper nada", () => {
        const g = nuevoGuild();
        db.prepare(
            "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, 'u', 'charlatan_100', 5, NULL)",
        ).run(g);
        const p = valido(perfilPanel.buildLogros(g, "u", "u", 0, false, "recientes"));
        expect(p.embeds[0].data.description).toBe("No hay logros con este filtro.");
        expect(p.embeds[0].data.fields.find((f) => f.name === "Página").value).toBe("1/1");
    });

    test("en el perfil de otra persona no salen los logros de Plex que oculta", () => {
        const g = nuevoGuild();
        plexLinks.setLink(g, "u", "t-u", "u");
        plexTrofeos.setOculto(g, "u", true);
        completar(g, "u", [
            ["primer_mensaje", Date.UTC(2026, 11, 10, 12)],
            ["plex_pelis_1", Date.UTC(2026, 11, 11, 12)],
        ]);
        const propio = perfilPanel.buildLogros(g, "u", "u", 0, false, "recientes").embeds[0].data.description;
        expect(propio).toContain(nombre("plex_pelis_1"));
        const ajeno = perfilPanel.buildLogros(g, "otro", "u", 0, false, "recientes").embeds[0].data.description;
        expect(ajeno).toContain(nombre("primer_mensaje"));
        expect(ajeno).not.toContain(nombre("plex_pelis_1"));
        expect(ajeno).not.toMatch(/\(plex/);
    });

    test("incluye los trofeos de Plex creados y marca con 📼 los de la importación", () => {
        const g = nuevoGuild();
        plexLinks.setLink(g, "u", "t-u", "u");
        const r = plexTrofeos.crearAdmin(g, { nombre: "Nolanista", condicion: "director:Nolan", recompensa: "10" }, "admin");
        expect(r.ok).toBe(true);
        completar(g, "u", [
            [`plext:${r.trofeo.id}`, Date.UTC(2026, 11, 12, 12)],
            ["plex_pelis_1", Date.UTC(2026, 11, 10, 12), 1],
        ]);
        const p = perfilPanel.buildLogros(g, "u", "u", 0, false, "recientes").embeds[0].data.description;
        expect(p).toContain("Nolanista");
        expect(p).toContain("12/12/2026");
        expect(p).toContain(nombre("plex_pelis_1"));
        expect(p).toMatch(/\*\*Se apagan las luces\*\*[\s\S]*· 📼 de la importación \(50 %\)/);
    });

    test("las categorías desactivadas por ajuste no salen en la vista", () => {
        const g = nuevoGuild();
        guildSettings.setSetting(g, "logros.disabled_categories", "social");
        completar(g, "u", [
            ["primer_mensaje", Date.UTC(2026, 11, 12, 12)],
            ["xp_1000", Date.UTC(2026, 11, 10, 12)],
        ]);
        const conSocial = perfilPanel.buildLogros(g, "u", "u", 0, false, "recientes").embeds[0].data.description;
        expect(conSocial).toContain(nombre("xp_1000"));
        expect(conSocial).not.toContain(nombre("primer_mensaje"));
        guildSettings.setSetting(g, "logros.disabled_categories", "social,xp");
        expect(perfilPanel.buildLogros(g, "u", "u", 0, false, "recientes").embeds[0].data.description).toBe(
            "No hay logros con este filtro.",
        );
    });

    test("pulsar dos veces seguidas la opción deja la misma vista, y desde un perfil privado no responde en el canal", async () => {
        const g = nuevoGuild();
        completar(g, "u", [["primer_mensaje", Date.UTC(2026, 11, 10, 12)]]);
        const update = jest.fn(async () => {});
        const reply = jest.fn(async () => {});
        const mensajeId = `msg-recientes-${g}`;
        perfilPrivado.marcar(mensajeId);
        const interaccion = {
            customId: "perfil_logrosfiltro_u_u_0",
            values: ["recientes"],
            user: { id: "u" },
            guild: { ...guild, id: g },
            guildId: g,
            message: { id: mensajeId, flags: 64 },
            update,
            reply,
        };
        protegerPerfilPrivado(interaccion);
        await perfilCmd.handleSelect(null, interaccion);
        await perfilCmd.handleSelect(null, interaccion);
        expect(reply).not.toHaveBeenCalled();
        expect(update).toHaveBeenCalledTimes(2);
        for (const llamada of update.mock.calls) {
            const p = valido(llamada[0]);
            expect(p.embeds[0].data.title).toBe("🏅 Tus logros · 🕒 Últimos conseguidos");
            expect(p.embeds[0].data.description).toContain(nombre("primer_mensaje"));
        }
        expect(update.mock.calls[0][0].embeds[0].data.description).toBe(update.mock.calls[1][0].embeds[0].data.description);
    });
});
