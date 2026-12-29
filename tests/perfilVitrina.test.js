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
const { FLAG_V2 } = require("../src/paneles/v2");
const { codificarPendiente } = require("../src/paneles/perfil/vitrinaCodigo");
const { texto: textoV2, campo: campoV2, ids: idsV2, selects: selectsV2, filas: filasV2, botones: botonesV2 } = require("./helpers/v2");

let n = 0;
const nuevoGuild = () => `pr-vitrina-${++n}`;
const guild = (id) => ({ id, name: "Servidor", members: { cache: new Map(), fetch: async () => null }, iconURL: () => null });
const nombre = (id) => achievements.CATALOG.find((a) => a.id === id).name;
const ids = (payload) => idsV2(payload);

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

    const campo = async (viewer, target) => campoV2(await perfilPanel.buildPerfil(guild(g), viewer, target), "⭐ Vitrina");
    const propia = await campo("u", "u");
    expect(propia).toContain(nombre("primer_mensaje"));
    expect(propia).toContain(nombre("charlatan_100"));
    expect(propia).toContain(nombre("plex_horas_10"));

    const ajena = await campo("otro", "u");
    expect(ajena).toContain(nombre("primer_mensaje"));
    expect(ajena).toContain(nombre("charlatan_100"));
    expect(ajena).not.toContain(nombre("plex_horas_10"));

    // Si solo enseñaba el de Plex oculto, a otra persona no le queda vitrina (ni pista de que existe).
    vitrina.fijar(g, "u", ["plex_horas_10"]);
    expect(await campo("otro", "u")).toBeUndefined();
    expect(await campo("u", "u")).toContain(nombre("plex_horas_10"));
});

test("en 🏅 Logros propios aparece ⭐ Mi vitrina y el menú solo ofrece logros conseguidos", async () => {
    const g = nuevoGuild();
    completar(g, "u", ["primer_mensaje", "charlatan_100", "veterano_1000"]);
    db.prepare(
        "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, 'u', 'xp_1000', 5, NULL)",
    ).run(g);
    const opciones = (payload) => selectsV2(payload).find((c) => c.custom_id === "perfil_logrosfiltro_u_u_0").options;
    expect(opciones(perfilPanel.buildLogros(g, "u", "u")).map((o) => o.value)).toContain("vitrina");
    const ajenas = selectsV2(perfilPanel.buildLogros(g, "otro", "u")).find((c) => c.custom_id === "perfil_logrosfiltro_otro_u_0");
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
    const menu = selectsV2(payload)[0];
    expect(menu.custom_id).toBe("perfil_vitrinasel_u_u_0");
    expect(menu.min_values).toBe(0);
    expect(menu.max_values).toBe(3);
    const valores = menu.options.map((o) => o.value);
    expect(valores).toEqual(expect.arrayContaining(["primer_mensaje", "charlatan_100", "veterano_1000"]));
    expect(valores).not.toContain("xp_1000");
    expect(filasV2(payload).length).toBeLessThanOrEqual(5);
    expect(new Set(ids(payload)).size).toBe(ids(payload).length);
});

test("elegir en el menú no guarda: enseña la vista previa; Guardar guarda y Cancelar descarta", async () => {
    const g = nuevoGuild();
    const extra = achievements.CATALOG.find((a) => !a.hidden && !["primer_mensaje", "charlatan_100", "veterano_1000"].includes(a.id)).id;
    completar(g, "u", ["primer_mensaje", "charlatan_100", "veterano_1000", extra]);
    const update = jest.fn(async () => ({}));
    await perfilCmd.handleSelect(null, {
        customId: "perfil_vitrinasel_u_u_0",
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        values: ["primer_mensaje", "charlatan_100"],
        update,
        reply: jest.fn(),
    });
    expect(vitrina.obtener(g, "u")).toEqual([]);
    const previa = update.mock.calls[0][0];
    expect(textoV2(previa)).toContain("sin guardar");
    expect(textoV2(previa)).toContain("✅ Guardar");
    expect(textoV2(previa)).not.toContain(nombre("primer_mensaje"));
    expect(
        selectsV2(previa)[0]
            .options.filter((o) => o.default)
            .map((o) => o.value),
    ).toEqual(["primer_mensaje", "charlatan_100"]);
    expect(textoV2(previa)).not.toContain("Vitrina guardada");
    expect(botonesV2(previa).map((b) => b.label)).toEqual(expect.arrayContaining(["✅ Guardar", "Cancelar"]));

    const guardar = botonesV2(previa).find((b) => b.label === "✅ Guardar");
    const editReply = jest.fn(async () => ({}));
    await perfilCmd.handleButton(null, {
        customId: guardar.custom_id,
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        deferUpdate: jest.fn(async () => {}),
        editReply,
        reply: jest.fn(),
        update: jest.fn(),
    });
    expect(vitrina.obtener(g, "u")).toEqual(["primer_mensaje", "charlatan_100"]);
    const guardada = editReply.mock.calls[0][0];
    expect(textoV2(guardada)).toContain("Vitrina guardada");
    expect(textoV2(guardada)).not.toContain(nombre("primer_mensaje"));
    expect(botonesV2(guardada).some((b) => b.label === "✅ Guardar")).toBe(false);

    // Cambiar por otro deja otra previa sin tocar lo guardado; Cancelar vuelve a lo guardado.
    const update2 = jest.fn(async () => ({}));
    await perfilCmd.handleSelect(null, {
        customId: "perfil_vitrinasel_u_u_0",
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        values: ["veterano_1000"],
        update: update2,
        reply: jest.fn(),
    });
    expect(vitrina.obtener(g, "u")).toEqual(["primer_mensaje", "charlatan_100"]);
    const previa2 = update2.mock.calls[0][0];
    expect(textoV2(previa2)).not.toContain(nombre("veterano_1000"));
    expect(
        selectsV2(previa2)[0]
            .options.filter((o) => o.default)
            .map((o) => o.value),
    ).toEqual(["veterano_1000"]);
    const cancelar = botonesV2(previa2).find((b) => b.label === "Cancelar");
    const editCancelar = jest.fn(async () => ({}));
    await perfilCmd.handleButton(null, {
        customId: cancelar.custom_id,
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        deferUpdate: jest.fn(async () => {}),
        editReply: editCancelar,
        reply: jest.fn(),
        update: jest.fn(),
    });
    expect(vitrina.obtener(g, "u")).toEqual(["primer_mensaje", "charlatan_100"]);
    expect(textoV2(editCancelar.mock.calls[0][0])).not.toContain("sin guardar");
    expect(
        selectsV2(editCancelar.mock.calls[0][0])[0]
            .options.filter((o) => o.default)
            .map((o) => o.value),
    ).toEqual(["primer_mensaje", "charlatan_100"]);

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
    expect(vitrina.obtener(g, "u")).toEqual(["primer_mensaje", "charlatan_100"]);

    const updateVaciar = jest.fn(async () => ({}));
    await perfilCmd.handleButton(null, {
        customId: "perfil_vitrinavaciar_u_u",
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        reply: jest.fn(),
        update: updateVaciar,
    });
    expect(vitrina.obtener(g, "u")).toEqual([]);
    expect(textoV2(updateVaciar.mock.calls[0][0])).toContain("Vitrina vacía");
    expect(campoV2(await perfilPanel.buildPerfil(guild(g), "u", "u"), "⭐ Vitrina")).toBeUndefined();
});

test("sin cambios pendientes no salen los botones Guardar ni Cancelar", async () => {
    const g = nuevoGuild();
    completar(g, "u", ["primer_mensaje", "charlatan_100"]);
    vitrina.fijar(g, "u", ["primer_mensaje"]);
    const update = jest.fn(async () => ({}));
    await perfilCmd.handleSelect(null, {
        customId: "perfil_vitrinasel_u_u_0",
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        values: ["primer_mensaje"],
        update,
        reply: jest.fn(),
    });
    const payload = update.mock.calls[0][0];
    expect(textoV2(payload)).not.toContain("sin guardar");
    expect(
        selectsV2(payload)[0]
            .options.filter((o) => o.default)
            .map((o) => o.value),
    ).toEqual(["primer_mensaje"]);
    expect(botonesV2(payload).some((b) => b.label === "✅ Guardar" || b.label === "Cancelar")).toBe(false);
    expect(vitrina.obtener(g, "u")).toEqual(["primer_mensaje"]);
});

test("la selección pendiente viaja en el customId (cabe en 100), se guarda al pulsar Guardar y no se rompe al pulsar dos veces", async () => {
    const g = nuevoGuild();
    const u = "1234567890123456789";
    const otro = "9876543210987654321";
    completar(g, u, ["primer_mensaje", "charlatan_100", "veterano_1000"]);
    const update = jest.fn(async () => ({}));
    await perfilCmd.handleSelect(null, {
        customId: `perfil_vitrinasel_${u}_${u}_0_q-charlatan`,
        user: { id: u },
        guild: guild(g),
        guildId: g,
        values: ["charlatan_100"],
        update,
        reply: jest.fn(),
    });
    const previa = update.mock.calls[0][0];
    expect(textoV2(previa)).toContain("Buscando: «charlatan»");
    expect(textoV2(previa)).toContain("sin guardar");
    for (const id of idsV2(previa)) expect(id.length).toBeLessThanOrEqual(100);
    const guardar = botonesV2(previa).find((b) => b.label === "✅ Guardar");
    const cancelar = botonesV2(previa).find((b) => b.label === "Cancelar");
    expect(guardar.custom_id.length).toBeLessThanOrEqual(100);
    expect(cancelar.custom_id).toContain("_q-charlatan");

    const editCancelar = jest.fn(async () => ({}));
    await perfilCmd.handleButton(null, {
        customId: cancelar.custom_id,
        user: { id: u },
        guild: guild(g),
        guildId: g,
        deferUpdate: jest.fn(async () => {}),
        editReply: editCancelar,
        reply: jest.fn(),
        update: jest.fn(),
    });
    expect(vitrina.obtener(g, u)).toEqual([]);
    expect(textoV2(editCancelar.mock.calls[0][0])).toContain("Buscando: «charlatan»");
    expect(textoV2(editCancelar.mock.calls[0][0])).not.toContain("sin guardar");

    const pulsar = async () => {
        const editReply = jest.fn(async () => ({}));
        await perfilCmd.handleButton(null, {
            customId: guardar.custom_id,
            user: { id: u },
            guild: guild(g),
            guildId: g,
            deferUpdate: jest.fn(async () => {}),
            editReply,
            reply: jest.fn(),
            update: jest.fn(),
        });
        return editReply.mock.calls[0][0];
    };
    const p1 = await pulsar();
    const p2 = await pulsar();
    expect(vitrina.obtener(g, u)).toEqual(["charlatan_100"]);
    expect(textoV2(p1)).toContain("Vitrina guardada");
    expect(textoV2(p1)).toContain("Buscando: «charlatan»");
    expect(textoV2(p2)).toContain("Vitrina guardada");

    // Otra persona no puede usar Guardar ni Cancelar ni el menú pendiente.
    for (const customId of [guardar.custom_id, cancelar.custom_id, `perfil_vtr_${u}_s_0_${codificarPendiente(["primer_mensaje"])}`]) {
        const reply = jest.fn(async () => ({}));
        const i = {
            customId,
            user: { id: otro },
            guild: guild(g),
            guildId: g,
            values: ["primer_mensaje"],
            reply,
            deferUpdate: jest.fn(),
            editReply: jest.fn(),
            update: jest.fn(),
        };
        if (customId.startsWith("perfil_vtr_") && customId.split("_")[3] === "s") await perfilCmd.handleSelect(null, i);
        else await perfilCmd.handleButton(null, i);
        expect(reply.mock.calls[0][0].content).toMatch(/^⛔/);
    }
    expect(vitrina.obtener(g, u)).toEqual(["charlatan_100"]);
});

test("los customId de la vitrina pendiente caben con tres logros y una búsqueda de 30 caracteres", async () => {
    const g = nuevoGuild();
    const u = "1234567890123456789";
    completar(g, u, ["primer_mensaje", "charlatan_100", "veterano_1000"]);
    const token = "a".repeat(30);
    const update = jest.fn(async () => ({}));
    await perfilCmd.handleSelect(null, {
        customId: `perfil_vitrinasel_${u}_${u}_0_q-${token}`,
        user: { id: u },
        guild: guild(g),
        guildId: g,
        values: ["primer_mensaje", "charlatan_100", "veterano_1000"],
        update,
        reply: jest.fn(),
    });
    const previa = update.mock.calls[0][0];
    for (const id of idsV2(previa)) expect(id.length).toBeLessThanOrEqual(100);
    const guardar = botonesV2(previa).find((b) => b.label === "✅ Guardar");
    const editReply = jest.fn(async () => ({}));
    await perfilCmd.handleButton(null, {
        customId: guardar.custom_id,
        user: { id: u },
        guild: guild(g),
        guildId: g,
        deferUpdate: jest.fn(async () => {}),
        editReply,
        reply: jest.fn(),
        update: jest.fn(),
    });
    expect(vitrina.obtener(g, u)).toEqual(["primer_mensaje", "charlatan_100", "veterano_1000"]);
    expect(textoV2(editReply.mock.calls[0][0])).toContain("Vitrina guardada");
});

test("Guardar vuelve a validar que los logros son suyos y visibles", async () => {
    const g = nuevoGuild();
    completar(g, "u", ["primer_mensaje"]);
    completar(g, "otro", ["charlatan_100"]);
    const reply = jest.fn(async () => ({}));
    await perfilCmd.handleButton(null, {
        customId: `perfil_vtr_u_g_0_${codificarPendiente(["charlatan_100"])}`,
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        deferUpdate: jest.fn(),
        editReply: jest.fn(),
        reply,
        update: jest.fn(),
    });
    expect(reply.mock.calls[0][0].content).toMatch(/^❌/);
    expect(vitrina.obtener(g, "u")).toEqual([]);

    await perfilCmd.handleButton(null, {
        customId: `perfil_vtr_u_g_0_${codificarPendiente(["no_existe"])}`,
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        deferUpdate: jest.fn(),
        editReply: jest.fn(),
        reply: jest.fn(),
        update: jest.fn(),
    });
    expect(vitrina.obtener(g, "u")).toEqual([]);
});

test("la página y la búsqueda se respetan al navegar, guardar y cancelar una selección pendiente", async () => {
    const g = nuevoGuild();
    const muchos = achievements.CATALOG.slice(0, 30).map((a) => a.id);
    completar(g, "u", muchos);
    const update = jest.fn(async () => ({}));
    await perfilCmd.handleSelect(null, {
        customId: "perfil_vitrinasel_u_u_1",
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        values: [muchos[27]],
        update,
        reply: jest.fn(),
    });
    const pagina1 = update.mock.calls[0][0];
    expect(textoV2(pagina1)).toContain("Página 2/2");
    expect(textoV2(pagina1)).toContain("sin guardar");
    expect(idsV2(pagina1).some((id) => id.startsWith("perfil_vtr_u_s_1_"))).toBe(true);
    const irPagina0 = botonesV2(pagina1).find((b) => b.custom_id.startsWith("perfil_vtr_u_p_0_"));
    const editPagina = jest.fn(async () => ({}));
    await perfilCmd.handleButton(null, {
        customId: irPagina0.custom_id,
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        deferUpdate: jest.fn(async () => {}),
        editReply: editPagina,
        reply: jest.fn(),
        update: jest.fn(),
    });
    const pagina0 = editPagina.mock.calls[0][0];
    expect(vitrina.obtener(g, "u")).toEqual([]);
    expect(textoV2(pagina0)).toContain("Página 1/2");
    expect(textoV2(pagina0)).toContain("sin guardar");
    const guardar = botonesV2(pagina0).find((b) => b.label === "✅ Guardar");
    expect(guardar.custom_id).toContain("_g_0_");
    const editReply = jest.fn(async () => ({}));
    await perfilCmd.handleButton(null, {
        customId: guardar.custom_id,
        user: { id: "u" },
        guild: guild(g),
        guildId: g,
        deferUpdate: jest.fn(async () => {}),
        editReply,
        reply: jest.fn(),
        update: jest.fn(),
    });
    expect(vitrina.obtener(g, "u")).toEqual([muchos[27]]);
    expect(textoV2(editReply.mock.calls[0][0])).toContain("Página 1/2");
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
    const menu = selectsV2(update.mock.calls[0][0])[0];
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
    expect(selectsV2(update2.mock.calls[0][0])[0].options.map((o) => o.value)).toEqual(["charlatan_100"]);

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
    expect(selectsV2(vitrinaPanel.pantalla(g, "u", "u"))[0].max_values).toBe(1);

    completar(g, "u", ["charlatan_100"]);
    expect(selectsV2(vitrinaPanel.pantalla(g, "u", "u"))[0].max_values).toBe(2);

    completar(g, "u", ["veterano_1000"]);
    expect(selectsV2(vitrinaPanel.pantalla(g, "u", "u"))[0].max_values).toBe(3);

    const busqueda = selectsV2(vitrinaPanel.pantalla(g, "u", "u", { busqueda: "hola" }))[0];
    expect(busqueda.options.map((o) => o.value)).toEqual(["primer_mensaje"]);
    expect(busqueda.max_values).toBe(1);
});

test("⭐ Mi vitrina se puede abrir dos veces seguidas desde Logros, también tras cerrar la pantalla privada", async () => {
    const g = nuevoGuild();
    completar(g, "u", ["primer_mensaje"]);
    const filtro = selectsV2(perfilPanel.buildLogros(g, "u", "u")).find((c) => c.custom_id === "perfil_logrosfiltro_u_u_0");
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
        expect(payload.flags & 64).toBe(64);
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        const menu = selectsV2(payload)[0];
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
    expect(selectsV2(p1)[0].options).toHaveLength(25);
    expect(ids(p1)).toContain("perfil_vitrinapag_u_u_1");
    const p2 = vitrinaPanel.pantalla(g, "u", "u", { page: 1 });
    expect(selectsV2(p2)[0].options.length).toBeGreaterThanOrEqual(5);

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
