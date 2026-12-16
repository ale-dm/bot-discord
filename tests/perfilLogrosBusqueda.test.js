// /perfil → 🏅 Logros: búsqueda por nombre sin pasar páginas, ignorando tildes y mayúsculas y sin enseñar
// secretos sin conseguir (#688). BD en memoria, sin Discord ni red.
const db = require("../src/core/db");
const achievements = require("../src/systems/achievementsSystem");
const perfilPanel = require("../src/paneles/perfil");
const logrosPanel = require("../src/paneles/perfil/logros");
const perfilCmd = require("../src/commands/progresion/perfil");

let n = 0;
const nuevoGuild = () => `pr-busca-${++n}`;
const guild = (id) => ({ id, name: "Servidor", members: { cache: new Map(), fetch: async () => null }, iconURL: () => null });

function preparar(g) {
    const insertar = db.prepare(
        "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, 'u', ?, ?, ?)",
    );
    insertar.run(g, "primer_mensaje", 1, Date.now());
    insertar.run(g, "charlatan_100", 100, null);
    insertar.run(g, "xp_1000", 999, null);
}

const buscar = async (g, texto, secretos = false) => {
    const update = jest.fn(async () => {});
    await perfilCmd.handleModal(null, {
        customId: `perfil_modalbuscarlogros_u_u_${secretos ? 1 : 0}`,
        user: { id: "u" },
        guildId: g,
        fields: { getTextInputValue: () => texto },
        update,
        reply: jest.fn(),
    });
    return update.mock.calls[0]?.[0];
};

describe("🏅 Logros: buscar por nombre (#688)", () => {
    test("el menú de filtro ofrece Buscar por nombre y abre el formulario", async () => {
        const g = nuevoGuild();
        preparar(g);
        const menu = perfilPanel
            .buildLogros(g, "u", "u")
            .components.map((f) => f.toJSON().components[0])
            .find((c) => c.custom_id === "perfil_logrosfiltro_u_u_0");
        expect(menu.options.at(-1)).toMatchObject({ label: "🔎 Buscar por nombre…", value: "buscar" });

        const showModal = jest.fn(async () => {});
        await perfilCmd.handleSelect(null, {
            customId: "perfil_logrosfiltro_u_u_0",
            values: ["buscar"],
            user: { id: "u" },
            guild: guild(g),
            guildId: g,
            showModal,
            reply: jest.fn(),
            update: jest.fn(),
        });
        const modal = showModal.mock.calls[0][0].toJSON();
        expect(modal.custom_id).toBe("perfil_modalbuscarlogros_u_u_0");
        const input = modal.components[0].components[0];
        expect(input.custom_id).toBe("texto");
        expect(input.label.length).toBeLessThanOrEqual(45);
        expect(logrosPanel.modalBuscarLogros("u", "u", true).toJSON().custom_id).toBe("perfil_modalbuscarlogros_u_u_1");
    });

    test("encuentra ignorando tildes y mayúsculas, y conserva la búsqueda en los botones", async () => {
        const g = nuevoGuild();
        preparar(g);
        const payload = await buscar(g, " CHARLATÁN ");
        const data = payload.embeds[0].data;
        expect(data.title).toBe("🏅 Tus logros · 🔎 «charlatan»");
        expect(data.description).toContain("Charlatán");
        expect(data.description).not.toContain("Aprendiz");
        expect(data.description).not.toContain("Hola Mundo");
        const ids = payload.components.flatMap((f) => f.toJSON().components.map((c) => c.custom_id));
        expect(ids).toContain("perfil_logros_u_u_1_0_q-charlatan");
        expect(ids).toContain("perfil_logrospagina_u_u_0_q-charlatan");

        const frase = await buscar(g, "GOLPE   de suerte");
        expect(frase.embeds[0].data.title).toBe("🏅 Tus logros · 🔎 «golpe de suerte»");
        expect(frase.embeds[0].data.description).toContain("Golpe de Suerte");
    });

    test("los secretos sin conseguir no aparecen, ni siquiera con los secretos a la vista", async () => {
        const g = nuevoGuild();
        preparar(g);
        const secreto = achievements.CATALOG.find((a) => a.hidden);
        const texto = secreto.name.split(/\s+/)[0];
        const data = (await buscar(g, texto, true)).embeds[0].data;
        expect(data.description).toBe("No hay logros que coincidan con la búsqueda.");
        expect(data.description).not.toContain(secreto.name);
    });

    test("se puede buscar dos veces seguidas y la opción no queda marcada por defecto", async () => {
        const g = nuevoGuild();
        preparar(g);
        const primera = await buscar(g, "charlatan");
        const menu = primera.components.map((f) => f.toJSON().components[0]).find((c) => c.custom_id === "perfil_logrosfiltro_u_u_0");
        const opcion = menu.options.find((o) => o.value === "buscar");
        expect(opcion.default).toBeFalsy();

        const showModal = jest.fn(async () => {});
        await perfilCmd.handleSelect(null, {
            customId: "perfil_logrosfiltro_u_u_0",
            values: ["buscar"],
            user: { id: "u" },
            guild: guild(g),
            guildId: g,
            showModal,
            reply: jest.fn(),
            update: jest.fn(),
        });
        expect(showModal).toHaveBeenCalledTimes(1);
        const segunda = await buscar(g, "aprendiz");
        expect(segunda.embeds[0].data.description).toContain("Aprendiz");
        expect(segunda.embeds[0].data.description).not.toContain("Charlatán");
    });

    test("si se cancela el formulario de búsqueda se puede volver a abrir desde el menú", async () => {
        const g = nuevoGuild();
        preparar(g);
        const menu = perfilPanel
            .buildLogros(g, "u", "u")
            .components.map((f) => f.toJSON().components[0])
            .find((c) => c.custom_id === "perfil_logrosfiltro_u_u_0");
        expect(menu.options.find((o) => o.value === "buscar").default).toBeFalsy();

        for (let intento = 0; intento < 2; intento++) {
            // Cancelar el formulario no envía interacción; el menú de Logros sigue igual.
            const showModal = jest.fn(async () => {});
            await perfilCmd.handleSelect(null, {
                customId: "perfil_logrosfiltro_u_u_0",
                values: ["buscar"],
                user: { id: "u" },
                guild: guild(g),
                guildId: g,
                showModal,
                reply: jest.fn(),
                update: jest.fn(),
            });
            expect(showModal).toHaveBeenCalledTimes(1);
            expect(showModal.mock.calls[0][0].toJSON().custom_id).toBe("perfil_modalbuscarlogros_u_u_0");
        }
    });

    test("una búsqueda vacía avisa sin cambiar la pantalla", async () => {
        const g = nuevoGuild();
        const reply = jest.fn(async () => {});
        const update = jest.fn(async () => {});
        await perfilCmd.handleModal(null, {
            customId: "perfil_modalbuscarlogros_u_u_0",
            user: { id: "u" },
            guildId: g,
            fields: { getTextInputValue: () => "   ---   " },
            update,
            reply,
        });
        expect(update).not.toHaveBeenCalled();
        expect(reply.mock.calls[0][0].content).toMatch(/Escribe un nombre/);
        expect(logrosPanel.tokenBusqueda("  ¿Dónde está?  ")).toBe("donde+esta");
    });
});
