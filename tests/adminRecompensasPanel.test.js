// Panel admin → Niveles → Recompensas (#238, #1352): listado por filas en Components V2, formularios, búsqueda
// paginada por nombre y guardado de recompensas por selector, búsqueda o ID. Usa la base de datos en memoria real
// (xpSystem), no mocks de la lógica.
const { MessageFlags } = require("discord.js");
const xp = require("../src/systems/xpSystem");
const { boton, modal, selectRol, selectTexto } = require("../src/adminPanel/niveles/recompensas");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, selects, filas } = require("./helpers/v2");

const G = "g-admin-recompensas";
const ROL_A = "10000000000000001";
const ROL_B = "10000000000000002";

function roles(...lista) {
    return new Map(lista.map(([id, name, position]) => [id, { id, name, position }]));
}

function interaccion(extra = {}) {
    const cache = roles([ROL_A, "Moderador", 5], [ROL_B, "@everyone", 0]);
    return {
        customId: "",
        guildId: G,
        guild: { id: G, name: "Bosque Encantado", roles: { cache, fetch: jest.fn(async () => null) } },
        user: { id: "admin-1", username: "admin", tag: "admin#0001" },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        fields: { getTextInputValue: () => "" },
        values: [],
        ...extra,
    };
}

function campos(valores) {
    return {
        getTextInputValue: (id) => valores[id] ?? "",
        getSelectedRoles: (id) => (valores[id] ? new Map([[valores[id], {}]]) : null),
    };
}

const ultimo = (mock) => mock.mock.calls.at(-1)[0];
const idsDeModal = (m) => m.toJSON().components.map((fila) => (fila.component ?? fila.components[0]).custom_id);
const botonDe = (payload, id) => botones(payload).find((b) => b.custom_id === id);
const paginaSiguiente = (payload) => botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;

function comprobarV2(payload) {
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.content ?? null).toBeNull();
    expect(payload.embeds ?? []).toEqual([]);
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres + cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);
    const lista = ids(payload);
    expect(new Set(lista).size).toBe(lista.length);
    for (const id of lista) expect(id.length).toBeLessThanOrEqual(100);
    for (const fila of filas(payload)) expect(fila.components.length).toBeLessThanOrEqual(5);
    for (const sel of selects(payload)) expect(sel.options.length).toBeLessThanOrEqual(25);
}

beforeEach(() => {
    for (const r of xp.getRewards(G)) xp.removeReward(G, r.nivel);
});

describe("listado de recompensas", () => {
    test("sin recompensas lo dice y deja los botones de siempre en V2", async () => {
        const i = interaccion({ customId: "paneladmin_levels_rewards" });
        expect(await boton(i)).toBe(true);
        const payload = ultimo(i.update);
        comprobarV2(payload);
        expect(texto(payload)).toContain("No hay recompensas configuradas.");
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_levels_reward_add",
                "paneladmin_levels_reward_search",
                "paneladmin_levels_reward_add_manual",
                "paneladmin_levels_reward_remove",
                "paneladmin_levels_reward_desc",
                "paneladmin_levels_home",
                "paneladmin_home",
            ]),
        );
    });

    test("lista cada recompensa en su fila con nivel, rol, emoji y descripción, y su acción", async () => {
        xp.setReward(G, 5, ROL_A, "Moderador");
        xp.setRewardDescription(G, 5, ROL_A, "Mover usuarios", "🚶");
        xp.setReward(G, 30, ROL_B, "");
        const i = interaccion({ customId: "paneladmin_levels_rewards" });
        await boton(i);
        const payload = ultimo(i.update);
        comprobarV2(payload);
        const t = texto(payload);
        expect(t).toContain(`### 🎭 LVL 5 → <@&${ROL_A}>\n-# 🚶 Mover usuarios`);
        expect(t).toContain(`### 🎭 LVL 30 → <@&${ROL_B}>\n-# Sin descripción · se muestra como rango`);
        expect(botonDe(payload, `paneladmin_levels_reward_rowremove_5_${ROL_A}`).label).toBe("➖ Quitar");
        expect(botonDe(payload, `paneladmin_levels_reward_rowremove_30_${ROL_B}`).label).toBe("➖ Quitar");
    });

    test("un rol que ya no existe en el servidor se avisa en su fila", async () => {
        const borrado = "19999999999999999";
        xp.setReward(G, 8, borrado, "Antiguo");
        const i = interaccion({ customId: "paneladmin_levels_rewards" });
        await boton(i);
        const t = texto(ultimo(i.update));
        expect(t).toContain(`<@&${borrado}>`);
        expect(t).toContain("El rol ya no existe en el servidor");
    });

    test("80 recompensas con descripciones largas se paginan sin recortar y respetan 40/4000", async () => {
        for (let nivel = 1; nivel <= 80; nivel++) {
            const roleId = `100000000000${String(nivel).padStart(5, "0")}`;
            xp.setReward(G, nivel, roleId, `Rol con un nombre larguísimo ${"x".repeat(80)} ${nivel}`);
            xp.setRewardDescription(G, nivel, roleId, `Descripción larga ${nivel} ` + "d".repeat(180), "🚶");
        }
        const vistas = [];
        let id = "paneladmin_levels_rewards";
        for (let p = 0; p < 30 && id; p++) {
            const i = interaccion({ customId: id });
            await boton(i);
            const payload = ultimo(i.update);
            comprobarV2(payload);
            vistas.push(payload);
            id = paginaSiguiente(payload);
        }
        expect(vistas.length).toBe(16);
        const todo = vistas.map(texto).join("\n");
        for (let nivel = 1; nivel <= 80; nivel++) expect(todo).toContain(`LVL ${nivel} →`);
        expect(texto(vistas.at(-1))).toContain("LVL 80 →");
        expect(texto(vistas.at(-1))).toContain("Página 16/16");
        const fuera = interaccion({ customId: "paneladmin_levels_rewards_p_99" });
        await boton(fuera);
        expect(texto(ultimo(fuera.update))).toContain("Página 16/16");
    });
});

describe("quitar recompensas desde la fila", () => {
    test("quita la recompensa, audita y repinta; pulsar dos veces no rompe ni audita de más", async () => {
        const db = require("../src/core/db");
        xp.setReward(G, 20, ROL_A, "Moderador");
        xp.setReward(G, 20, ROL_B, "Otro");
        const antes = db.prepare("SELECT COALESCE(MAX(id), 0) AS id FROM admin_audit WHERE guildId = ?").get(G).id;
        const i = interaccion({ customId: `paneladmin_levels_reward_rowremove_20_${ROL_A}` });
        expect(await boton(i)).toBe(true);
        const payload = ultimo(i.update);
        comprobarV2(payload);
        expect(texto(payload)).toContain(`Recompensa <@&${ROL_A}> quitada en LVL 20.`);
        expect(texto(payload)).not.toContain(`LVL 20 → <@&${ROL_A}>`);
        expect(xp.getRewards(G).map((r) => r.roleId)).toEqual([ROL_B]);

        const segunda = interaccion({ customId: `paneladmin_levels_reward_rowremove_20_${ROL_A}` });
        await boton(segunda);
        expect(texto(ultimo(segunda.update))).toContain("Esa recompensa ya no estaba configurada.");
        const filasAudit = db.prepare("SELECT action, details FROM admin_audit WHERE guildId = ? AND id > ? ORDER BY id").all(G, antes);
        expect(filasAudit).toHaveLength(1);
        expect(filasAudit[0].action).toBe("xp.reward.remove");
        expect(JSON.parse(filasAudit[0].details)).toEqual({ nivel: 20, roleId: ROL_A });
    });

    test("quitar desde una página que no es la primera vuelve a esa página", async () => {
        for (let nivel = 1; nivel <= 16; nivel++) xp.setReward(G, nivel, `100000000000${String(nivel).padStart(5, "0")}`, `R${nivel}`);
        const i = interaccion({ customId: `paneladmin_levels_reward_rowremove_12_10000000000000012` });
        await boton(i);
        const t = texto(ultimo(i.update));
        expect(t).toContain("quitada en LVL 12");
        expect(t).toContain("LVL 16 →");
        expect(t).not.toContain("LVL 1 →");
    });
});

describe("formularios de recompensas", () => {
    test.each([
        ["paneladmin_levels_reward_add", "paneladmin_levels_reward_add_modal", ["nivel"]],
        ["paneladmin_levels_reward_search", "paneladmin_levels_reward_search_modal", ["nivel", "query"]],
        ["paneladmin_levels_reward_add_manual", "paneladmin_levels_reward_add_manual_modal", ["nivel", "role_id"]],
        ["paneladmin_levels_reward_remove", "paneladmin_levels_reward_remove_modal", ["nivel", "role_id"]],
        ["paneladmin_levels_reward_desc", "paneladmin_levels_reward_desc_modal", ["nivel", "role_id", "emoji", "descripcion"]],
    ])("%s abre el modal %s", async (boton_, modalId, campos_) => {
        const i = interaccion({ customId: boton_ });
        expect(await boton(i)).toBe(true);
        const m = ultimo(i.showModal);
        expect(m.data.custom_id).toBe(modalId);
        expect(idsDeModal(m)).toEqual(campos_);
    });

    test("un botón desconocido no lo gestiona este módulo", async () => {
        expect(await boton(interaccion({ customId: "paneladmin_otra_cosa" }))).toBe(false);
        expect(await modal(interaccion({ customId: "paneladmin_otra_cosa" }))).toBe(false);
    });

    test("si la recompensa no existe al poner descripción, lo dice sin tocar nada", async () => {
        const i = interaccion({
            customId: "paneladmin_levels_reward_desc_modal",
            fields: campos({ nivel: "77", role_id: ROL_B, emoji: "", descripcion: "Algo" }),
        });
        await modal(i);
        expect(ultimo(i.reply).content).toContain("No hay ninguna recompensa");
    });

    test("guarda emoji y descripción del rol elegido y vuelve a su fila con el aviso", async () => {
        xp.setReward(G, 9, ROL_A, "Moderador");
        const i = interaccion({
            customId: "paneladmin_levels_reward_desc_modal",
            fields: campos({ nivel: "9", role_id: ROL_A, emoji: "🎧", descripcion: "Acceso a la sala" }),
        });
        await modal(i);
        const fila = xp.getRewards(G).find((r) => r.nivel === 9);
        expect(fila.descripcion).toBe("Acceso a la sala");
        expect(fila.emoji).toBe("🎧");
        const payload = ultimo(i.reply);
        comprobarV2(payload);
        expect(texto(payload)).toContain("Acceso a la sala");
        expect(texto(payload)).toContain(`### 🎭 LVL 9 → <@&${ROL_A}>`);
    });

    test("una descripción vacía la quita y la recompensa pasa a mostrarse como rango", async () => {
        xp.setReward(G, 10, ROL_A, "Moderador");
        xp.setRewardDescription(G, 10, ROL_A, "Antes tenía texto", "🔓");
        const i = interaccion({
            customId: "paneladmin_levels_reward_desc_modal",
            fields: campos({ nivel: "10", role_id: ROL_A, emoji: "", descripcion: "   " }),
        });
        await modal(i);
        expect(xp.getRewards(G).find((r) => r.nivel === 10).descripcion).toBeNull();
        const payload = ultimo(i.reply);
        comprobarV2(payload);
        expect(texto(payload)).toContain("Descripción quitada");
        expect(texto(payload)).toContain("Sin descripción · se muestra como rango");
    });

    test("el formulario abierto desde la página 2 vuelve a esa página con su aviso", async () => {
        for (let nivel = 1; nivel <= 12; nivel++) {
            xp.setReward(G, nivel, `100000000000${String(nivel).padStart(5, "0")}`, `R${nivel}`);
        }
        const i = interaccion({
            customId: "paneladmin_levels_reward_desc_modal",
            fields: campos({ nivel: "11", role_id: "10000000000000011", emoji: "🎁", descripcion: "Nueva" }),
        });
        await modal(i);
        const payload = ultimo(i.reply);
        comprobarV2(payload);
        const t = texto(payload);
        expect(t).toContain("LVL 11");
        expect(t).toContain("🎁 Nueva");
        expect(t).toContain("Página 3/3");
        expect(t).not.toContain("LVL 1 →");
    });
});

describe("añadir recompensa con selector de rol", () => {
    test("un nivel inválido se rechaza", async () => {
        const i = interaccion({ customId: "paneladmin_levels_reward_add_modal", fields: campos({ nivel: "0" }) });
        await modal(i);
        expect(ultimo(i.reply).content).toBe("Nivel inválido.");
    });

    test("un nivel válido muestra el selector de rol para ese nivel", async () => {
        const i = interaccion({ customId: "paneladmin_levels_reward_add_modal", fields: campos({ nivel: "12" }) });
        await modal(i);
        expect(ids(ultimo(i.reply))).toEqual(expect.arrayContaining(["paneladmin_levels_reward_role_12", "paneladmin_levels_rewards"]));
    });

    test("elegir el rol en el selector lo guarda para el nivel", async () => {
        xp.removeReward(G, 12, ROL_A);
        const i = interaccion({ customId: "paneladmin_levels_reward_role_12", values: [ROL_A] });
        expect(await selectRol(i)).toBe(true);
        expect(xp.getRewards(G).some((r) => r.nivel === 12 && r.roleId === ROL_A && r.roleName === "Moderador")).toBe(true);
        expect(ultimo(i.reply).content).toContain("LVL 12");
    });

    test("selectRol ignora otros componentes", async () => {
        expect(await selectRol(interaccion({ customId: "otra_cosa", values: [ROL_A] }))).toBe(false);
    });
});

describe("quitar recompensas", () => {
    test("un nivel inválido se rechaza", async () => {
        const i = interaccion({ customId: "paneladmin_levels_reward_remove_modal", fields: campos({ nivel: "abc", role_id: "" }) });
        await modal(i);
        expect(ultimo(i.reply).content).toBe("Nivel inválido.");
    });

    test("un rol con formato inválido se rechaza", async () => {
        const i = interaccion({ customId: "paneladmin_levels_reward_remove_modal", fields: campos({ nivel: "4", role_id: "nope" }) });
        await modal(i);
        expect(ultimo(i.reply).content).toContain("Rol inválido");
    });

    test("con un rol concreto quita solo esa recompensa del nivel", async () => {
        xp.setReward(G, 20, ROL_A, "Moderador");
        xp.setReward(G, 20, ROL_B, "Otro");
        const i = interaccion({
            customId: "paneladmin_levels_reward_remove_modal",
            fields: campos({ nivel: "20", role_id: `<@&${ROL_A}>` }),
        });
        await modal(i);
        const quedan = xp
            .getRewards(G)
            .filter((r) => r.nivel === 20)
            .map((r) => r.roleId);
        expect(quedan).toEqual([ROL_B]);
        const payload = ultimo(i.reply);
        comprobarV2(payload);
        expect(texto(payload)).toContain("quitada");
        expect(texto(payload)).not.toContain(`LVL 20 → <@&${ROL_A}>`);
    });

    test("sin rol quita todas las recompensas del nivel y responde en V2 con vuelta", async () => {
        xp.setReward(G, 21, ROL_A, "Moderador");
        xp.setReward(G, 21, ROL_B, "Otro");
        const i = interaccion({ customId: "paneladmin_levels_reward_remove_modal", fields: campos({ nivel: "21", role_id: "" }) });
        await modal(i);
        expect(xp.getRewards(G).filter((r) => r.nivel === 21)).toHaveLength(0);
        const payload = ultimo(i.reply);
        comprobarV2(payload);
        expect(texto(payload)).toContain("Todas las recompensas de LVL 21");
        expect(texto(payload)).toContain("No hay recompensas configuradas.");
        expect(ids(payload)).toContain("paneladmin_levels_home");
    });

    test("quitar todas desde la página 2 vuelve a la última página disponible con el aviso", async () => {
        for (let nivel = 1; nivel <= 7; nivel++) {
            xp.setReward(G, nivel, `100000000000${String(nivel).padStart(5, "0")}`, `R${nivel}`);
        }
        const i = interaccion({
            customId: "paneladmin_levels_reward_remove_modal",
            fields: campos({ nivel: "7", role_id: "" }),
        });
        await modal(i);
        const t = texto(ultimo(i.reply));
        expect(t).toContain("Todas las recompensas de LVL 7 quitadas.");
        expect(t).toContain("LVL 6 →");
        expect(t).not.toContain("LVL 1 →");
    });
});

describe("añadir recompensa por ID", () => {
    test("un nivel inválido o un ID mal formado se rechazan", async () => {
        const a = interaccion({ customId: "paneladmin_levels_reward_add_manual_modal", fields: campos({ nivel: "-1", role_id: ROL_A }) });
        await modal(a);
        expect(ultimo(a.reply).content).toBe("Nivel inválido.");

        const b = interaccion({ customId: "paneladmin_levels_reward_add_manual_modal", fields: campos({ nivel: "3", role_id: "12" }) });
        await modal(b);
        expect(ultimo(b.reply).content).toContain("Rol inválido");
    });

    test("un rol que no existe en el servidor se avisa", async () => {
        const i = interaccion({
            customId: "paneladmin_levels_reward_add_manual_modal",
            fields: campos({ nivel: "3", role_id: "19999999999999999" }),
        });
        await modal(i);
        expect(i.guild.roles.fetch).toHaveBeenCalledWith("19999999999999999");
        expect(ultimo(i.reply).content).toContain("No encontré ese rol");
    });

    test("un rol que no está en caché pero sí en el servidor se guarda y vuelve a la pantalla con su fila", async () => {
        const id = "19999999999999998";
        const i = interaccion({
            customId: "paneladmin_levels_reward_add_manual_modal",
            fields: campos({ nivel: "3", role_id: `<@&${id}>` }),
        });
        i.guild.roles.fetch = jest.fn(async () => ({ id, name: "Rescatado" }));
        await modal(i);
        expect(xp.getRewards(G).some((r) => r.nivel === 3 && r.roleId === id)).toBe(true);
        const payload = ultimo(i.reply);
        comprobarV2(payload);
        expect(texto(payload)).toContain(`<@&${id}>`);
        expect(texto(payload)).toContain("Recompensa guardada: LVL 3");
    });
});

describe("auditoría de recompensas", () => {
    test("guardar desde el selector o la búsqueda apunta el nivel, el rol y el origen", async () => {
        const db = require("../src/core/db");
        const antes = db.prepare("SELECT COALESCE(MAX(id), 0) AS id FROM admin_audit WHERE guildId = ?").get(G).id;
        await selectRol(interaccion({ customId: "paneladmin_levels_reward_role_14", values: [ROL_A] }));
        await selectTexto(interaccion({ customId: "paneladmin_levels_reward_search_pick_16", values: [ROL_B] }));
        const filas = db.prepare("SELECT action, details FROM admin_audit WHERE guildId = ? AND id > ? ORDER BY id").all(G, antes);
        expect(filas.map((f) => [f.action, JSON.parse(f.details)])).toEqual([
            ["xp.reward.set", { nivel: 14, roleId: ROL_A }],
            ["xp.reward.set", { nivel: 16, roleId: ROL_B, via: "search" }],
        ]);
    });
});

describe("buscar rol por nombre", () => {
    test("un nivel inválido dice «Datos inválidos.» y no «Nivel inválido.»", async () => {
        const i = interaccion({ customId: "paneladmin_levels_reward_search_modal", fields: campos({ nivel: "abc", query: "moder" }) });
        await modal(i);
        expect(ultimo(i.reply).content).toBe("Datos inválidos.");
    });

    test("datos inválidos (sin texto o nivel) se rechazan", async () => {
        const i = interaccion({ customId: "paneladmin_levels_reward_search_modal", fields: campos({ nivel: "5", query: "  " }) });
        await modal(i);
        expect(ultimo(i.reply).content).toBe("Datos inválidos.");
    });

    test("encuentra roles por nombre, sin los que empiezan por @, en V2 con selector", async () => {
        const i = interaccion({
            customId: "paneladmin_levels_reward_search_modal",
            fields: campos({ nivel: "5", query: "MODER" }),
        });
        await modal(i);
        const payload = ultimo(i.reply);
        comprobarV2(payload);
        expect(texto(payload)).toContain('Resultados para "moder"');
        const select = selects(payload)[0];
        expect(select.custom_id).toBe("paneladmin_levels_reward_search_pick_5");
        expect(select.options.map((o) => o.value)).toEqual([ROL_A]);
        expect(ids(payload)).toContain("paneladmin_levels_rewards");
    });

    test("sin coincidencias dice que no encontró roles", async () => {
        const i = interaccion({
            customId: "paneladmin_levels_reward_search_modal",
            fields: campos({ nivel: "5", query: "inexistente" }),
        });
        await modal(i);
        const payload = ultimo(i.reply);
        comprobarV2(payload);
        expect(texto(payload)).toContain("No encontré roles");
    });

    test("con más de 25 resultados se pagina y los botones de página funcionan", async () => {
        const muchos = [];
        // Ids como texto: un número de 17 cifras pierde precisión en un Number.
        for (let k = 0; k < 30; k++) muchos.push([`3000000000000${String(k).padStart(4, "0")}`, `Equipo ${k}`, k]);
        const i = interaccion({
            customId: "paneladmin_levels_reward_search_modal",
            fields: campos({ nivel: "8", query: "equipo" }),
            guild: { id: G, roles: { cache: roles(...muchos), fetch: jest.fn(async () => null) } },
        });
        await modal(i);
        const primera = ultimo(i.reply);
        comprobarV2(primera);
        expect(selects(primera)[0].options).toHaveLength(25);
        expect(botonDe(primera, "paneladmin_levels_reward_search_page_8_1").disabled).toBe(false);

        const segunda = interaccion({
            customId: "paneladmin_levels_reward_search_page_8_1",
            guild: i.guild,
        });
        expect(await boton(segunda)).toBe(true);
        const payload = ultimo(segunda.update);
        comprobarV2(payload);
        expect(selects(payload)[0].options).toHaveLength(5);
        expect(selects(payload)[0].placeholder).toContain("(2/2)");
        expect(payload.flags & MessageFlags.Ephemeral).toBe(0);
    });

    test("pedir una página sin sesión de búsqueda avisa de que caducó", async () => {
        const i = interaccion({ customId: "paneladmin_levels_reward_search_page_99_0" });
        await boton(i);
        const payload = ultimo(i.update);
        comprobarV2(payload);
        expect(texto(payload)).toContain("Sesión caducada");
    });

    test("elegir un resultado del selector guarda la recompensa", async () => {
        const i = interaccion({ customId: "paneladmin_levels_reward_search_pick_15", values: [ROL_A] });
        expect(await selectTexto(i)).toBe(true);
        expect(xp.getRewards(G).some((r) => r.nivel === 15 && r.roleId === ROL_A)).toBe(true);
        expect(await selectTexto(interaccion({ customId: "otra_cosa", values: [ROL_A] }))).toBe(false);
    });
});
