// ⭐ Vitrina de logros en /perfil (#690): hasta 3 logros conseguidos, se cambia y se puede vaciar; los de Plex
// ocultos no se enseñan a otras personas. BD en memoria, sin Discord ni red.
const db = require("../src/core/db");
const achievements = require("../src/systems/achievementsSystem");
const plexLinks = require("../src/systems/plexLinks");
const plexTrofeos = require("../src/systems/plexTrofeos");
const vitrina = require("../src/systems/logros/vitrina");
const perfilPanel = require("../src/paneles/perfil");
const vitrinaPanel = require("../src/paneles/perfil/vitrina");
const perfilCmd = require("../src/commands/progresion/perfil");

let n = 0;
const nuevoGuild = () => `pr-vitrina-${++n}`;
const guild = (id) => ({ id, name: "Servidor", members: { cache: new Map(), fetch: async () => null }, iconURL: () => null });
const nombre = (id) => achievements.CATALOG.find((a) => a.id === id).name;
const ids = (payload) => payload.components.flatMap((f) => f.toJSON().components.map((c) => c.custom_id));

function completar(g, userId, idsCompletados) {
    const ins = db.prepare(
        "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, ?, 1, ?) ON CONFLICT(guildId, userId, achievementId) DO UPDATE SET completedAt = excluded.completedAt",
    );
    for (const id of idsCompletados) ins.run(g, userId, id, Date.now());
}

beforeAll(() => {
    delete process.env.GOOGLE_API_KEY;
});

test("solo acepta logros conseguidos, hasta 3, y permite cambiarla o dejarla vacía", () => {
    const g = nuevoGuild();
    const extra = achievements.CATALOG.find(
        (a) => !a.hidden && !["primer_mensaje", "charlatan_100", "veterano_1000", "xp_1000"].includes(a.id),
    ).id;
    completar(g, "u", ["primer_mensaje", "charlatan_100", "veterano_1000", extra]);
    db.prepare(
        "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, 'u', 'xp_1000', 5, NULL)",
    ).run(g);

    expect(vitrina.fijar(g, "u", ["xp_1000"])).toMatchObject({ ok: false });
    expect(vitrina.obtener(g, "u")).toEqual([]);
    expect(vitrina.fijar(g, "u", ["primer_mensaje", "charlatan_100", "veterano_1000", extra])).toMatchObject({ ok: false });
    expect(vitrina.fijar(g, "u", ["primer_mensaje", "primer_mensaje"])).toEqual({ ok: true, ids: ["primer_mensaje"] });
    expect(vitrina.fijar(g, "u", ["veterano_1000", "primer_mensaje"])).toEqual({ ok: true, ids: ["veterano_1000", "primer_mensaje"] });
    expect(vitrina.obtener(g, "u")).toEqual(["veterano_1000", "primer_mensaje"]);
    expect(vitrina.fijar(g, "u", ["charlatan_100"])).toEqual({ ok: true, ids: ["charlatan_100"] });
    expect(vitrina.obtener(g, "u")).toEqual(["charlatan_100"]);
    expect(vitrina.fijar(g, "u", [])).toEqual({ ok: true, ids: [] });
    expect(vitrina.obtener(g, "u")).toEqual([]);
});

test("la vitrina sale en el perfil propio y ajeno, sin enseñar los logros de Plex ocultos a los demás", async () => {
    const g = nuevoGuild();
    plexLinks.setLink(g, "u", "t-u", "u");
    completar(g, "u", ["primer_mensaje", "charlatan_100", "plex_horas_10"]);
    vitrina.fijar(g, "u", ["primer_mensaje", "charlatan_100", "plex_horas_10"]);
    plexTrofeos.setOculto(g, "u", true);

    const campo = async (viewer, target) =>
        (await perfilPanel.buildPerfil(guild(g), viewer, target)).embeds[0].data.fields.find((f) => f.name === "⭐ Vitrina");
    const propia = await campo("u", "u");
    expect(propia.value).toContain(nombre("primer_mensaje"));
    expect(propia.value).toContain(nombre("charlatan_100"));
    expect(propia.value).toContain(nombre("plex_horas_10"));

    const ajena = await campo("otro", "u");
    expect(ajena.value).toContain(nombre("primer_mensaje"));
    expect(ajena.value).toContain(nombre("charlatan_100"));
    expect(ajena.value).not.toContain(nombre("plex_horas_10"));

    // Si solo enseñaba el de Plex oculto, a otra persona no le queda vitrina (ni pista de que existe).
    vitrina.fijar(g, "u", ["plex_horas_10"]);
    expect(await campo("otro", "u")).toBeUndefined();
    expect((await campo("u", "u")).value).toContain(nombre("plex_horas_10"));
});

test("en 🏅 Logros propios aparece ⭐ Mi vitrina y el menú solo ofrece logros conseguidos", async () => {
    const g = nuevoGuild();
    completar(g, "u", ["primer_mensaje", "charlatan_100", "veterano_1000"]);
    db.prepare(
        "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, 'u', 'xp_1000', 5, NULL)",
    ).run(g);
    const opciones = (payload) =>
        payload.components.map((f) => f.toJSON().components[0]).find((c) => c.custom_id === "perfil_logrosfiltro_u_u_0").options;
    expect(opciones(perfilPanel.buildLogros(g, "u", "u")).map((o) => o.value)).toContain("vitrina");
    const ajenas = perfilPanel
        .buildLogros(g, "otro", "u")
        .components.map((f) => f.toJSON().components[0])
        .find((c) => c.custom_id === "perfil_logrosfiltro_otro_u_0");
    expect(ajenas.options.map((o) => o.value)).not.toContain("vitrina");

    const reply = jest.fn(async () => {});
    await perfilCmd.handleSelect(null, {
        customId: "perfil_logrosfiltro_u_u_0",
        values: ["vitrina"],
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        reply,
        update: jest.fn(),
    });
    const payload = reply.mock.calls[0][0];
    const menu = payload.components[0].toJSON().components[0];
    expect(menu.custom_id).toBe("perfil_vitrinasel_u_u_0");
    expect(menu.min_values).toBe(0);
    expect(menu.max_values).toBe(3);
    const valores = menu.options.map((o) => o.value);
    expect(valores).toEqual(expect.arrayContaining(["primer_mensaje", "charlatan_100", "veterano_1000"]));
    expect(valores).not.toContain("xp_1000");
    expect(payload.components.length).toBeLessThanOrEqual(5);
    expect(new Set(ids(payload)).size).toBe(ids(payload).length);
});

test("seleccionar guarda y se cambia; intentar pasar de 3 no toca la vitrina; vaciar la deja vacía", async () => {
    const g = nuevoGuild();
    const extra = achievements.CATALOG.find((a) => !a.hidden && !["primer_mensaje", "charlatan_100", "veterano_1000"].includes(a.id)).id;
    completar(g, "u", ["primer_mensaje", "charlatan_100", "veterano_1000", extra]);
    const update = jest.fn(async () => {});
    await perfilCmd.handleSelect(null, {
        customId: "perfil_vitrinasel_u_u_0",
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        values: ["primer_mensaje", "charlatan_100"],
        update,
        reply: jest.fn(),
    });
    expect(vitrina.obtener(g, "u")).toEqual(["primer_mensaje", "charlatan_100"]);
    expect(update.mock.calls[0][0].embeds[0].data.description).toContain("Vitrina guardada");
    expect(update.mock.calls[0][0].embeds[0].data.description).toContain(nombre("primer_mensaje"));

    // Cambiar por otro.
    const update2 = jest.fn(async () => {});
    await perfilCmd.handleSelect(null, {
        customId: "perfil_vitrinasel_u_u_0",
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        values: ["veterano_1000"],
        update: update2,
        reply: jest.fn(),
    });
    expect(vitrina.obtener(g, "u")).toEqual(["veterano_1000"]);

    // Cuatro valores (o uno de más): rechaza sin cambiar lo guardado.
    const reply = jest.fn(async () => {});
    await perfilCmd.handleSelect(null, {
        customId: "perfil_vitrinasel_u_u_0",
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        values: ["primer_mensaje", "charlatan_100", "veterano_1000", extra],
        update: jest.fn(),
        reply,
    });
    expect(vitrina.obtener(g, "u")).toEqual(["veterano_1000"]);

    const updateVaciar = jest.fn(async () => {});
    await perfilCmd.handleButton(null, {
        customId: "perfil_vitrinavaciar_u_u",
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        reply: jest.fn(),
        update: updateVaciar,
    });
    expect(vitrina.obtener(g, "u")).toEqual([]);
    expect(updateVaciar.mock.calls[0][0].embeds[0].data.description).toContain("Vitrina vacía");
    expect((await perfilPanel.buildPerfil(guild(g), "u", "u")).embeds[0].data.fields.some((f) => f.name === "⭐ Vitrina")).toBe(false);
});

test("la búsqueda de la vitrina filtra por nombre sin tildes y se puede volver a la lista", async () => {
    const g = nuevoGuild();
    completar(g, "u", ["primer_mensaje", "charlatan_100", "veterano_1000"]);
    const showModal = jest.fn(async () => {});
    await perfilCmd.handleButton(null, {
        customId: "perfil_vitrinabuscar_u_u",
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        reply: jest.fn(),
        update: jest.fn(),
        showModal,
    });
    expect(showModal.mock.calls[0][0].toJSON().custom_id).toBe("perfil_vitrinamodal_u_u");

    const update = jest.fn(async () => {});
    await perfilCmd.handleModal(null, {
        customId: "perfil_vitrinamodal_u_u",
        user: { id: "u" },
        guildId: g,
        fields: { getTextInputValue: () => "CHARLATAN" },
        update,
        reply: jest.fn(),
    });
    const menu = update.mock.calls[0][0].components[0].toJSON().components[0];
    expect(menu.options.map((o) => o.value)).toEqual(["charlatan_100"]);
    expect(menu.custom_id).toContain("_q-charlatan");

    const update2 = jest.fn(async () => {});
    await perfilCmd.handleButton(null, {
        customId: "perfil_vitrinapag_u_u_0_q-charlatan",
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        reply: jest.fn(),
        update: update2,
    });
    expect(update2.mock.calls[0][0].components[0].toJSON().components[0].options.map((o) => o.value)).toEqual(["charlatan_100"]);

    const replyVacio = jest.fn(async () => {});
    await perfilCmd.handleModal(null, {
        customId: "perfil_vitrinamodal_u_u",
        user: { id: "u" },
        guildId: g,
        fields: { getTextInputValue: () => "   " },
        update: jest.fn(),
        reply: replyVacio,
    });
    expect(replyVacio.mock.calls[0][0].content).toMatch(/^❌/);
});

test("el desplegable de la vitrina no deja marcar más opciones de las que enseña la página", () => {
    const g = nuevoGuild();
    completar(g, "u", ["primer_mensaje"]);
    expect(vitrinaPanel.pantalla(g, "u", "u").components[0].toJSON().components[0].max_values).toBe(1);

    completar(g, "u", ["charlatan_100"]);
    expect(vitrinaPanel.pantalla(g, "u", "u").components[0].toJSON().components[0].max_values).toBe(2);

    completar(g, "u", ["veterano_1000"]);
    expect(vitrinaPanel.pantalla(g, "u", "u").components[0].toJSON().components[0].max_values).toBe(3);

    const busqueda = vitrinaPanel.pantalla(g, "u", "u", { busqueda: "hola" }).components[0].toJSON().components[0];
    expect(busqueda.options.map((o) => o.value)).toEqual(["primer_mensaje"]);
    expect(busqueda.max_values).toBe(1);
});

test("⭐ Mi vitrina se puede abrir dos veces seguidas desde Logros, también tras cerrar la pantalla privada", async () => {
    const g = nuevoGuild();
    completar(g, "u", ["primer_mensaje"]);
    const filtro = perfilPanel
        .buildLogros(g, "u", "u")
        .components.map((f) => f.toJSON().components[0])
        .find((c) => c.custom_id === "perfil_logrosfiltro_u_u_0");
    expect(filtro.options.find((o) => o.value === "vitrina").default).toBeFalsy();

    for (let intento = 0; intento < 2; intento++) {
        // Cerrar la pantalla privada no envía interacción al bot; el menú de Logros sigue igual.
        const reply = jest.fn(async () => {});
        await perfilCmd.handleSelect(null, {
            customId: "perfil_logrosfiltro_u_u_0",
            values: ["vitrina"],
            user: { id: "u" },
            guild: guild(g),
            guildId: g,
            reply,
            update: jest.fn(),
            showModal: jest.fn(),
        });
        expect(reply).toHaveBeenCalledTimes(1);
        const payload = reply.mock.calls[0][0];
        expect(payload.flags).toBe(64);
        const menu = payload.components[0].toJSON().components[0];
        expect(menu.custom_id).toBe("perfil_vitrinasel_u_u_0");
        expect(menu.max_values).toBe(1);
    }
});

test("la lista se pagina si hay más de 25 logros conseguidos y solo quien abre el panel la usa", async () => {
    const g = nuevoGuild();
    completar(
        g,
        "u",
        achievements.CATALOG.slice(0, 30).map((a) => a.id),
    );
    const p1 = vitrinaPanel.pantalla(g, "u", "u");
    expect(vitrinaPanel.filtrar(g, "u", "").length).toBeGreaterThanOrEqual(30);
    expect(p1.components[0].toJSON().components[0].options).toHaveLength(25);
    expect(ids(p1)).toContain("perfil_vitrinapag_u_u_1");
    const p2 = vitrinaPanel.pantalla(g, "u", "u", { page: 1 });
    expect(p2.components[0].toJSON().components[0].options.length).toBeGreaterThanOrEqual(5);

    const reply = jest.fn(async () => {});
    await perfilCmd.handleButton(null, {
        customId: "perfil_vitrina_u_u_0",
        user: { id: "otro" },
        guild: guild(g),
        guildId: g,
        reply,
        update: jest.fn(),
    });
    expect(reply.mock.calls[0][0].content).toMatch(/^⛔/);

    // Aunque alguien abra el panel de otra persona, no puede tocar la vitrina ajena desde su propio id.
    vitrina.fijar(g, "u", ["primer_mensaje"]);
    const replyForjado = jest.fn(async () => {});
    await perfilCmd.handleSelect(null, {
        customId: "perfil_logrosfiltro_u_ajeno_0",
        values: ["vitrina"],
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        reply: replyForjado,
        update: jest.fn(),
    });
    expect(replyForjado.mock.calls[0][0].content).toMatch(/propia vitrina/);
    const replySelect = jest.fn(async () => {});
    await perfilCmd.handleSelect(null, {
        customId: "perfil_vitrinasel_u_ajeno_0",
        values: ["charlatan_100"],
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        update: jest.fn(),
        reply: replySelect,
    });
    expect(vitrina.obtener(g, "u")).toEqual(["primer_mensaje"]);
    expect(replySelect.mock.calls[0][0].content).toMatch(/propia vitrina/);
});
