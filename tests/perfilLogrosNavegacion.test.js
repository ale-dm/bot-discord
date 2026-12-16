// /perfil → 🏅 Logros: filtro «A punto de conseguir» de todas las categorías y salto directo a una página (#665).
// BD en memoria, sin Discord ni red.
const db = require("../src/core/db");
const perfilPanel = require("../src/paneles/perfil");
const logrosPanel = require("../src/paneles/perfil/logros");
const perfilCmd = require("../src/commands/progresion/perfil");

let n = 0;
const nuevoGuild = () => `pr-logros-${++n}`;
const guild = (id) => ({ id, name: "Servidor", members: { cache: new Map(), fetch: async () => null }, iconURL: () => null });

function prepapar(g) {
    const insertar = db.prepare(
        "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, 'u', ?, ?, ?)",
    );
    insertar.run(g, "primer_mensaje", 1, Date.now()); // completado: no sale en «cerca»
    insertar.run(g, "charlatan_100", 95, null); // social, 95/100
    insertar.run(g, "veterano_1000", 100, null); // social, 100/1000
    insertar.run(g, "xp_1000", 999, null); // xp, 999/1000
    insertar.run(g, "casino_wins_25", 24, null); // casino, 24/25
}

describe("🏅 Logros: a punto de conseguir y saltar de página (#665)", () => {
    test("el filtro 🎯 A punto de conseguir sale en el menú y ordena por cercanía de todas las categorías", async () => {
        const g = nuevoGuild();
        prepapar(g);
        const menu = perfilPanel
            .buildLogros(g, "u", "u")
            .components.map((f) => f.toJSON().components[0])
            .find((c) => c.custom_id === `perfil_logrosfiltro_u_u_0`);
        expect(menu.options.map((o) => o.value)).toContain("cerca");
        expect(menu.options.find((o) => o.value === "cerca").label).toBe("🎯 A punto de conseguir");

        const update = jest.fn(async () => {});
        await perfilCmd.handleSelect(null, {
            customId: "perfil_logrosfiltro_u_u_0",
            values: ["cerca"],
            user: { id: "u" },
            guild: guild(g),
            guildId: g,
            update,
            reply: jest.fn(),
        });
        const data = update.mock.calls[0][0].embeds[0].data;
        expect(data.title).toBe("🏅 Tus logros · 🎯 A punto de conseguir");
        const desc = data.description;
        for (const nombre of ["Aprendiz", "Charlatán", "Veterano"]) expect(desc).toContain(nombre);
        expect(desc).not.toContain("Hola Mundo");
        expect(desc.indexOf("Aprendiz")).toBeLessThan(desc.indexOf("Golpe de Suerte"));
        expect(desc.indexOf("Golpe de Suerte")).toBeLessThan(desc.indexOf("Charlatán"));
        expect(desc.indexOf("Charlatán")).toBeLessThan(desc.indexOf("Veterano"));
    });

    test("el botón 🔢 Ir a página abre un modal y el envío lleva a la página pedida", async () => {
        const g = nuevoGuild();
        prepapar(g);
        const inicial = perfilPanel.buildLogros(g, "u", "u");
        const ids = inicial.components.flatMap((f) => f.toJSON().components.map((c) => c.custom_id));
        expect(new Set(ids).size).toBe(ids.length);
        expect(ids).toContain("perfil_logrospagina_u_u_0");
        expect(inicial.components[0].toJSON().components.length).toBeLessThanOrEqual(5);

        const showModal = jest.fn(async () => {});
        await perfilCmd.handleButton(null, {
            customId: "perfil_logrospagina_u_u_0",
            user: { id: "u" },
            guild: guild(g),
            guildId: g,
            showModal,
            reply: jest.fn(),
            update: jest.fn(),
        });
        const modal = showModal.mock.calls[0][0].toJSON();
        expect(modal.custom_id).toBe("perfil_modalpagina_u_u_0");
        expect(modal.components[0].components[0].custom_id).toBe("pagina");

        const update = jest.fn(async () => {});
        await perfilCmd.handleModal(null, {
            customId: "perfil_modalpagina_u_u_0",
            user: { id: "u" },
            guildId: g,
            fields: { getTextInputValue: () => " 2 " },
            update,
            reply: jest.fn(),
        });
        const pagina = update.mock.calls[0][0].embeds[0].data.fields.find((f) => f.name === "Página").value;
        expect(pagina).toMatch(/^2\//);
    });

    test("🎁 Reclamar todo está en el menú de reclamar y cobra todos los pendientes", async () => {
        const g = nuevoGuild();
        prepapar(g);
        const menu = perfilPanel
            .buildLogros(g, "u", "u")
            .components.map((f) => f.toJSON().components[0])
            .find((c) => c.custom_id === "perfil_reclamar_u_u");
        expect(menu.options[0]).toMatchObject({ label: "🎁 Reclamar todo", value: "__todos__" });
        const update = jest.fn(async () => {});
        await perfilCmd.handleSelect(null, {
            customId: "perfil_reclamar_u_u",
            values: ["__todos__"],
            user: { id: "u" },
            guild: guild(g),
            guildId: g,
            update,
            reply: jest.fn(),
        });
        expect(update.mock.calls[0][0].content).toMatch(/^✅ Reclamaste 1 logro/);
        const fila = db
            .prepare("SELECT claimedAt FROM achievements_progress WHERE guildId = ? AND userId = 'u' AND achievementId = 'primer_mensaje'")
            .get(g);
        expect(fila.claimedAt).not.toBeNull();
    });

    test("página inválida o de otra persona no cambia el panel", async () => {
        const g = nuevoGuild();
        prepapar(g);
        const reply = jest.fn(async () => {});
        const update = jest.fn(async () => {});
        await perfilCmd.handleModal(null, {
            customId: "perfil_modalpagina_u_u_0",
            user: { id: "u" },
            guildId: g,
            fields: { getTextInputValue: () => "0" },
            update,
            reply,
        });
        expect(update).not.toHaveBeenCalled();
        expect(reply.mock.calls[0][0].content).toMatch(/número de página/);

        const replyAjeno = jest.fn(async () => {});
        await perfilCmd.handleModal(null, {
            customId: "perfil_modalpagina_u_u_0",
            user: { id: "otra" },
            guildId: g,
            fields: { getTextInputValue: () => "2" },
            update,
            reply: replyAjeno,
        });
        expect(update).not.toHaveBeenCalled();
        expect(replyAjeno.mock.calls[0][0].content).toMatch(/^⛔/);
        expect(logrosPanel.modalPaginaLogros("u", "u", false, "cerca").toJSON().custom_id).toBe("perfil_modalpagina_u_u_0_cerca");
    });
});
