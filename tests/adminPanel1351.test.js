// 📈 Panel admin (#1351): Niveles y XP por secciones y filas en Components V2 (portada, configuración, usuarios e
// ignorados), con cabecera dibujada, botón por fila, listas paginadas sin recortes y formularios que vuelven a la
// página de origen. Mismos ids, validaciones, permisos y auditoría.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const paneladmin = require("../src/commands/admin/paneladmin");
const dibujoAdmin = require("../src/adminPanel/dibujo");
const xp = require("../src/systems/xpSystem");
const { FLAG_V2 } = require("../src/paneles/v2Comun");
const { limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, botones, filas } = require("./helpers/v2");

let n = 0;
const nuevoServidor = () => `g-admin-1351-${++n}`;
const ADMIN = "123456789012345678";
const PERMISOS = { has: (p) => p === "Administrator" };
const EPHEMERAL = MessageFlags.Ephemeral;

function servidor(guildId, { canales = [], roles = [] } = {}) {
    return {
        id: guildId,
        name: "Bosque Encantado",
        members: { cache: new Map(), fetch: async () => null },
        roles: { cache: new Map(roles.map((r) => [r.id, r])), fetch: async () => null },
        channels: { cache: new Map(canales.map((c) => [c.id, c])), fetch: async () => null },
    };
}

function interaccion({ guildId = nuevoServidor(), admin = true, guild, ...extra } = {}) {
    return {
        customId: "",
        guildId,
        guild: guild || servidor(guildId),
        user: { id: ADMIN, username: "admin", tag: "admin#0001" },
        memberPermissions: admin ? PERMISOS : { has: () => false },
        member: { permissions: admin ? PERMISOS : { has: () => false } },
        client: {
            user: { displayAvatarURL: () => null },
            slashCommands: new Map(),
            guilds: { cache: new Map() },
        },
        message: { id: "msg-1351", flags: FLAG_V2, attachments: [], components: [] },
        isFromMessage: () => true,
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferReply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        fields: campos({}),
        values: [],
        ...extra,
    };
}

function campos(valores = {}) {
    return {
        getTextInputValue: (id) => valores[id] ?? "",
        getRadioGroup: (id) => valores[id] ?? "",
        getSelectedChannels: () => (valores.channel_id ? new Map([[valores.channel_id, {}]]) : null),
        getSelectedRoles: () => (valores.role_id ? new Map([[valores.role_id, {}]]) : null),
        getSelectedUsers: () => (valores.user_id ? new Map([[valores.user_id, {}]]) : null),
    };
}

const ultimo = (mock) => mock?.mock?.calls?.at(-1)?.[0];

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
}

async function pulsar(customId, extra = {}) {
    const i = interaccion({ customId, ...extra });
    await paneladmin.handleButton(i.client, i);
    const payload = ultimo(i.editReply) || ultimo(i.update) || ultimo(i.reply) || ultimo(i.followUp);
    expect(payload).toBeDefined();
    comprobarV2(payload);
    return payload;
}

async function formulario(customId, valores = {}, extra = {}) {
    const i = interaccion({ customId, fields: campos(valores), ...extra });
    await paneladmin.handleModal(i.client, i);
    const payload = ultimo(i.editReply) || ultimo(i.update) || ultimo(i.reply) || ultimo(i.followUp);
    expect(payload).toBeDefined();
    if (payload.flags & FLAG_V2) comprobarV2(payload);
    else expect(typeof payload.content).toBe("string");
    return payload;
}

const valoresDeModal = (m) =>
    Object.fromEntries(
        m
            .toJSON()
            .components.map((fila) =>
                fila.component
                    ? [fila.component.custom_id, fila.component.options.find((o) => o.default)?.value]
                    : [fila.components[0].custom_id, fila.components[0].value],
            ),
    );

const boton = (payload, id) => botones(payload).find((b) => b.custom_id === id);
const auditoria = (guildId, action) =>
    db.prepare("SELECT COUNT(*) AS n FROM admin_audit WHERE guildId = ? AND action = ?").get(guildId, action).n;
const paginaSiguiente = (payload) => botones(payload).find((b) => b.label === "▶" && !b.disabled)?.custom_id;

beforeEach(() => {
    limpiarCachesImagen();
    jest.spyOn(dibujoAdmin, "renderizarCabecera").mockResolvedValue(Buffer.from("png-falso"));
});

afterEach(() => jest.restoreAllMocks());

describe("portada de Niveles y XP por secciones", () => {
    test("sale en V2 con cabecera, sección abierta, una fila por apartado con Abrir ▸ y vuelta al panel", async () => {
        const g = nuevoServidor();
        xp.setConfig(g, "xp_multiplier", 1.5);
        xp.setReward(g, 5, "100000000000000001", "Aprendiz");
        xp.setRewardDescription(g, 5, "100000000000000001", "Un rol de bronce");
        xp.addIgnoredChannel(g, "200000000000000001", "general");
        xp.addIgnoredRole(g, "300000000000000001", "Mudos");
        xp.setMultiplicadorCanal(g, "200000000000000002", 2);
        const payload = await pulsar("paneladmin_levels_home", { guildId: g });
        expect(payload.flags & EPHEMERAL).toBe(0);
        expect(payload.files).toHaveLength(1);
        expect(payload.files[0].name).toMatch(/^paneladmin-niveles-[0-9a-f]+\.png$/);
        const t = texto(payload);
        expect(t).toContain("Sección abierta");
        expect(t).toContain("XP mensaje 15 (+máx 10)");
        expect(t).toContain("multiplicador ×1.5");
        expect(t).toContain("1 rol por nivel · 1 con descripción");
        expect(t).toContain("1 canal · 1 rol sin XP · 1 multiplicador");
        expect(t).toContain("Ventajas por nivel");
        expect(ids(payload)).toEqual([
            "paneladmin_niveles_pase_home",
            "paneladmin_levels_config",
            "paneladmin_levels_rewards",
            "paneladmin_levels_users",
            "paneladmin_levels_ignored",
            "paneladmin_levels_ventajas",
            "paneladmin_home",
        ]);
        for (const id of [
            "paneladmin_levels_config",
            "paneladmin_levels_rewards",
            "paneladmin_levels_users",
            "paneladmin_levels_ignored",
            "paneladmin_levels_ventajas",
        ]) {
            expect(boton(payload, id).label).toBe("Abrir ▸");
        }
        expect(boton(payload, "paneladmin_niveles_pase_home").label).toBe("◀ Secciones");
        expect(boton(payload, "paneladmin_home").label).toBe("◀ Panel principal");
    });

    test("sin datos se lee bien: racha desactivada y sin ignorados", async () => {
        const g = nuevoServidor();
        xp.setConfig(g, "streak_enabled", "0");
        const payload = await pulsar("paneladmin_levels_home", { guildId: g });
        const t = texto(payload);
        expect(t).toContain("racha desactivada");
        expect(t).toContain("0 roles por nivel · 0 con descripción");
        expect(t).toContain("Sin canales ni roles ignorados ni multiplicadores");
    });

    test("si falla el dibujo sale sin imagen con las filas y sus botones", async () => {
        dibujoAdmin.renderizarCabecera.mockRejectedValue(new Error("resvg roto"));
        const payload = await pulsar("paneladmin_levels_home");
        expect(payload.files).toBeUndefined();
        expect(texto(payload)).toContain("## 📈 Niveles / XP");
        expect(ids(payload)).toContain("paneladmin_levels_config");
    });
});

describe("configuración por filas", () => {
    test("muestra cada ajuste en su fila con su botón y conserva los ids", async () => {
        const g = nuevoServidor();
        xp.setConfig(g, "xp_multiplier", 2.5);
        xp.setConfig(g, "streak_enabled", "0");
        xp.setConfig(g, "xp_daily_cap", 500);
        const payload = await pulsar("paneladmin_levels_config", { guildId: g });
        const t = texto(payload);
        expect(t).toContain("Base: **15**");
        expect(t).toContain("### 🔥 Racha diaria\n-# Desactivada");
        expect(t).toContain("### 🧢 Tope diario\n-# 500 XP al día");
        expect(t).toContain("### 📢 Canal de anuncios\n-# No configurado");
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_levels_cfg_msg",
                "paneladmin_levels_cfg_voice",
                "paneladmin_levels_cfg_mult",
                "paneladmin_levels_cfg_formula",
                "paneladmin_levels_cfg_channel",
                "paneladmin_levels_cfg_streak",
                "paneladmin_levels_cfg_cap",
                "paneladmin_levels_formula_preview",
                "paneladmin_levels_home",
                "paneladmin_home",
            ]),
        );
        expect(ids(payload).filter((id) => id.startsWith("paneladmin_levels_cfg_"))).toHaveLength(7);
    });

    test("canal de anuncios: configurado, borrado (ya no existe) y sin configurar", async () => {
        const g = nuevoServidor();
        xp.setConfig(g, "xp_announce_channel_id", "555");
        const borrado = await pulsar("paneladmin_levels_config", { guildId: g });
        expect(texto(borrado)).toContain("### 📢 Canal de anuncios\n-# <#555> · el canal ya no existe");

        const guild = servidor(g, { canales: [{ id: "555", name: "anuncios" }] });
        const existe = await pulsar("paneladmin_levels_config", { guildId: g, guild });
        expect(texto(existe)).toContain("### 📢 Canal de anuncios\n-# <#555>");
        expect(texto(existe)).not.toContain("ya no existe");

        xp.setConfig(g, "xp_announce_channel_id", "");
        const vacio = await pulsar("paneladmin_levels_config", { guildId: g });
        expect(texto(vacio)).toContain("### 📢 Canal de anuncios\n-# No configurado");
    });

    test("la vista previa de la curva sale en V2 privada, paginada y con vuelta", async () => {
        const g = nuevoServidor();
        xp.ensureGuildDefaults(g);
        const primera = await pulsar("paneladmin_levels_formula_preview", { guildId: g });
        const t = texto(primera);
        expect(t).toContain("Fórmula actual");
        expect(t).toContain("LVL 5");
        expect(ids(primera)).toEqual(
            expect.arrayContaining(["paneladmin_levels_config", "paneladmin_levels_home", "paneladmin_levels_formula_preview_p_1"]),
        );
        expect(texto(primera)).not.toContain("LVL 70");

        const segunda = await pulsar(paginaSiguiente(primera), { guildId: g });
        expect(texto(segunda)).toContain("LVL 70 · MAMUT");
        expect(texto(segunda)).toContain("Página 2/2");

        const fuera = await pulsar("paneladmin_levels_formula_preview_p_99", { guildId: g });
        expect(texto(fuera)).toContain("Página 2/2");
        expect(texto(fuera)).toContain("LVL 70 · MAMUT");
    });

    test("los formularios de configuración conservan ids, validaciones y auditoría", async () => {
        const g = nuevoServidor();
        const i = interaccion({ customId: "paneladmin_levels_cfg_msg", guildId: g });
        await paneladmin.handleButton(i.client, i);
        expect(ultimo(i.showModal).data.custom_id).toBe("paneladmin_levels_cfg_msg_modal");

        const ok = await formulario(
            "paneladmin_levels_cfg_msg_modal",
            { xp_base: "30", xp_bonus: "10", xp_cd: "15", xp_reaccion: "2", xp_reaccion_cd: "30" },
            { guildId: g },
        );
        expect(ok.content).toContain("Config mensajes actualizada");
        expect(Number(xp.getAllConfig(g).xp_message_base)).toBe(30);
        expect(auditoria(g, "xp.config.messages")).toBe(1);

        const mal = await formulario(
            "paneladmin_levels_cfg_streak_modal",
            { enabled: "si", pct_per_day: "mucho", cap_pct: "10", gracia: "0" },
            { guildId: g },
        );
        expect(mal.content).toBe("Valores inválidos.");
        expect(Number(xp.getAllConfig(g).streak_bonus_pct_per_day)).toBe(2);
    });
});

describe("usuarios por filas", () => {
    test("cada acción en su fila con su botón y vuelta a Niveles y al panel", async () => {
        const payload = await pulsar("paneladmin_levels_users");
        expect(ids(payload)).toEqual([
            "paneladmin_levels_user_adjust",
            "paneladmin_levels_user_reset",
            "paneladmin_levels_user_view",
            "paneladmin_levels_user_mult",
            "paneladmin_levels_home",
            "paneladmin_home",
        ]);
        expect(boton(payload, "paneladmin_levels_user_reset").label).toBe("🔄 Resetear");
        expect(boton(payload, "paneladmin_levels_user_view").label).toBe("👤 Ver");
    });

    test("ver perfil abre una pantalla V2 privada con vuelta a Usuarios y los mismos datos", async () => {
        const g = nuevoServidor();
        xp.setConfig(g, "streak_enabled", "0");
        const u = "130000000000000099";
        await xp.adjustUserXp(servidor(g), u, 150);
        const payload = await formulario("paneladmin_levels_user_view_modal", { user_id: u }, { guildId: g });
        const t = texto(payload);
        expect(t).toContain(`<@${u}>`);
        expect(t).toContain("**LVL 0**");
        expect(t).toContain("XP total: **150**");
        expect(ids(payload)).toEqual(["paneladmin_levels_users"]);
    });
});

describe("ignorados por filas y paginados", () => {
    const canal = (i) => `6000000000000000${String(i).padStart(2, "0")}`;

    test("sin ignorados avisa y deja los botones de siempre", async () => {
        const g = nuevoServidor();
        const payload = await pulsar("paneladmin_levels_ignored", { guildId: g });
        expect(texto(payload)).toContain("No hay canales ni roles ignorados ni multiplicadores.");
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                "paneladmin_levels_ignored_add",
                "paneladmin_levels_ignored_remove",
                "paneladmin_levels_ignored_clear",
                "paneladmin_levels_ignored_role_add",
                "paneladmin_levels_ignored_role_remove",
                "paneladmin_levels_ignored_mult",
                "paneladmin_levels_home",
                "paneladmin_home",
            ]),
        );
    });

    test("canales, roles y multiplicadores salen en filas con su acción", async () => {
        const g = nuevoServidor();
        xp.addIgnoredChannel(g, canal(1), "general");
        xp.addIgnoredRole(g, "700000000000000001", "Mudos");
        xp.setMultiplicadorCanal(g, canal(2), 2);
        const payload = await pulsar("paneladmin_levels_ignored", { guildId: g });
        const t = texto(payload);
        expect(t).toContain(`🚫 <#${canal(1)}>`);
        expect(t).toContain("1 canal · 1 rol sin XP · 1 multiplicador");
        expect(t).toContain(`✖️ <#${canal(2)}> · ×2`);
        expect(ids(payload)).toEqual(
            expect.arrayContaining([
                `paneladmin_levels_ignored_chrm_${canal(1)}`,
                "paneladmin_levels_ignored_rolerm_700000000000000001",
                `paneladmin_levels_mult_edit_${canal(2)}`,
            ]),
        );
        expect(boton(payload, `paneladmin_levels_ignored_chrm_${canal(1)}`).label).toBe("➖ Quitar");
        expect(boton(payload, `paneladmin_levels_mult_edit_${canal(2)}`).label).toBe("✏️ Editar");
    });

    test("con muchos ignorados se pagina de 5 en 5 sin recortar y una página fuera de rango se ajusta", async () => {
        const g = nuevoServidor();
        for (let i = 1; i <= 12; i++) xp.addIgnoredChannel(g, canal(i), `Canal ${String(i).padStart(2, "0")}`);
        const vistas = [];
        let id = "paneladmin_levels_ignored";
        for (let pagina = 0; pagina < 10 && id; pagina++) {
            const payload = await pulsar(id, { guildId: g });
            vistas.push(payload);
            id = paginaSiguiente(payload);
        }
        expect(vistas).toHaveLength(3);
        const todo = vistas.map(texto).join("\n");
        for (let i = 1; i <= 12; i++) expect(todo).toContain(`<#${canal(i)}>`);
        expect(texto(vistas[2])).toContain(`<#${canal(12)}>`);
        const fuera = await pulsar("paneladmin_levels_ignored_p_99", { guildId: g });
        expect(texto(fuera)).toContain(`<#${canal(12)}>`);
        expect(texto(fuera)).toContain("Página 3/3");
    });

    test("quitar un canal desde su fila audita y repinta; pulsar otra vez no rompe", async () => {
        const g = nuevoServidor();
        xp.addIgnoredChannel(g, canal(1), "general");
        const primera = await pulsar(`paneladmin_levels_ignored_chrm_${canal(1)}`, { guildId: g });
        expect(xp.getIgnoredChannels(g)).toEqual([]);
        expect(texto(primera)).toContain("Canal quitado de ignorados.");
        expect(auditoria(g, "xp.ignored.remove")).toBe(1);

        const segunda = await pulsar(`paneladmin_levels_ignored_chrm_${canal(1)}`, { guildId: g });
        expect(texto(segunda)).toContain("Ese canal ya no estaba en ignorados.");
        expect(xp.getIgnoredChannels(g)).toEqual([]);
    });

    test("quitar un rol desde su fila audita solo si estaba y no rompe al repetir", async () => {
        const g = nuevoServidor();
        const rol = "700000000000000001";
        xp.addIgnoredRole(g, rol, "Mudos");
        const primera = await pulsar(`paneladmin_levels_ignored_rolerm_${rol}`, { guildId: g });
        expect(texto(primera)).toContain("Rol quitado: vuelve a ganar XP.");
        expect(auditoria(g, "xp.ignored_role.remove")).toBe(1);
        const segunda = await pulsar(`paneladmin_levels_ignored_rolerm_${rol}`, { guildId: g });
        expect(texto(segunda)).toContain("Ese rol no estaba en la lista.");
        expect(auditoria(g, "xp.ignored_role.remove")).toBe(1);
    });

    test("el modal de multiplicador desde la página 2 abre con el valor actual y vuelve a su página", async () => {
        const g = nuevoServidor();
        for (let i = 1; i <= 10; i++) xp.setMultiplicadorCanal(g, canal(i), 2);
        const pagina2 = await pulsar("paneladmin_levels_ignored_p_1", { guildId: g });
        expect(texto(pagina2)).toContain(`✖️ <#${canal(6)}> · ×2`);

        const i = interaccion({ customId: `paneladmin_levels_mult_edit_${canal(6)}`, guildId: g });
        await paneladmin.handleButton(i.client, i);
        const modal = ultimo(i.showModal);
        expect(modal.data.custom_id).toBe(`paneladmin_levels_mult_modal_${canal(6)}`);
        expect(valoresDeModal(modal).multiplicador).toBe("2");

        const guardado = await formulario(`paneladmin_levels_mult_modal_${canal(6)}`, { multiplicador: "3" }, { guildId: g });
        const t = texto(guardado);
        expect(t).toContain(`<#${canal(6)}> da ×3 de XP.`);
        expect(t).toContain(`✖️ <#${canal(6)}> · ×3`);
        expect(t).toContain(`<#${canal(10)}>`);
        expect(t).not.toContain(`<#${canal(1)}>`);
        expect(xp.getMultiplicadoresCanal(g).find((m) => m.channelId === canal(6)).multiplicador).toBe(3);
        expect(auditoria(g, "xp.channel_multiplier")).toBe(1);
    });

    test("poner multiplicador 1 desde la página 2 quita la fila y mantiene la página", async () => {
        const g = nuevoServidor();
        for (let i = 1; i <= 10; i++) xp.setMultiplicadorCanal(g, canal(i), 2);
        const guardado = await formulario(`paneladmin_levels_mult_modal_${canal(6)}`, { multiplicador: "1" }, { guildId: g });
        const t = texto(guardado);
        expect(t).toContain(`<#${canal(6)}> vuelve a ×1.`);
        expect(t).not.toContain(`✖️ <#${canal(6)}>`);
        expect(t).toContain(`✖️ <#${canal(7)}>`);
        expect(t).not.toContain(`<#${canal(1)}>`);
    });

    test("el modal de quitar canal desde la página 2 vuelve a su página y conserva la validación", async () => {
        const g = nuevoServidor();
        for (let i = 1; i <= 12; i++) xp.addIgnoredChannel(g, canal(i), `Canal ${String(i).padStart(2, "0")}`);
        const vacio = await formulario("paneladmin_levels_ignored_remove_modal", {}, { guildId: g });
        expect(vacio.content).toBe("Elige un canal.");

        const quitado = await formulario("paneladmin_levels_ignored_remove_modal", { channel_id: canal(7) }, { guildId: g });
        const t = texto(quitado);
        expect(t).toContain("Canal quitado de ignorados.");
        expect(t).not.toContain(`<#${canal(7)}>`);
        expect(t).toContain(`<#${canal(11)}>`);
        expect(t).not.toContain(`<#${canal(1)}>`);
        expect(auditoria(g, "xp.ignored.remove")).toBe(1);
    });

    test("el modal de quitar rol desde la página 2 vuelve a su página", async () => {
        const g = nuevoServidor();
        const roles = [];
        for (let i = 1; i <= 10; i++) {
            const rol = `7000000000000000${String(i).padStart(2, "0")}`;
            roles.push(rol);
            xp.addIgnoredRole(g, rol, `Rol ${String(i).padStart(2, "0")}`);
        }
        const quitado = await formulario("paneladmin_levels_ignored_role_remove_modal", { role_id: roles[6] }, { guildId: g });
        const t = texto(quitado);
        expect(t).toContain("Rol quitado: vuelve a ganar XP.");
        expect(t).not.toContain(`<@&${roles[6]}>`);
        expect(t).toContain(`<@&${roles[9]}>`);
        expect(auditoria(g, "xp.ignored_role.remove")).toBe(1);
    });

    test("el multiplicador con valor inválido avisa sin guardar ni auditar", async () => {
        const g = nuevoServidor();
        xp.setMultiplicadorCanal(g, canal(1), 2);
        const payload = await formulario(`paneladmin_levels_mult_modal_${canal(1)}`, { multiplicador: "99" }, { guildId: g });
        expect(payload.content).toContain("Valor inválido");
        expect(xp.getMultiplicadoresCanal(g)[0].multiplicador).toBe(2);
        expect(auditoria(g, "xp.channel_multiplier")).toBe(0);
    });

    test("limpiar canales ignorados deja la pantalla vacía con su aviso y audita", async () => {
        const g = nuevoServidor();
        xp.addIgnoredChannel(g, canal(1), "general");
        const payload = await pulsar("paneladmin_levels_ignored_clear", { guildId: g });
        expect(texto(payload)).toContain("Canales ignorados limpiados.");
        expect(texto(payload)).toContain("No hay canales ni roles ignorados ni multiplicadores.");
        expect(auditoria(g, "xp.ignored.clear")).toBe(1);
    });
});

describe("permisos de admin", () => {
    test("sin admin no se abren las pantallas ni se ejecutan las acciones de fila", async () => {
        const g = nuevoServidor();
        xp.addIgnoredChannel(g, "600000000000000001", "general");
        for (const id of [
            "paneladmin_levels_home",
            "paneladmin_levels_config",
            "paneladmin_levels_users",
            "paneladmin_levels_ignored",
            "paneladmin_levels_ignored_chrm_600000000000000001",
            "paneladmin_levels_formula_preview",
        ]) {
            const i = interaccion({ customId: id, guildId: g, admin: false });
            await paneladmin.handleButton(i.client, i);
            expect(ultimo(i.reply).content).toBe("No tienes permisos.");
        }
        expect(xp.getIgnoredChannels(g)).toHaveLength(1);
    });
});
