// Menú contextual «Ver perfil» (#990): clic derecho (o mantener pulsado en el móvil) en una persona → Apps → Ver perfil
// abre su perfil en privado con las mismas pestañas que /perfil, respeta lo oculto y los permisos de /perfil.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const privacidad = require("../src/systems/privacidadEconomia");
const plexLinks = require("../src/systems/plexLinks");
const plexTrofeos = require("../src/systems/plexTrofeos");
const guildSettings = require("../src/systems/guildSettings");
const perfilPrivado = require("../src/systems/perfilPrivado");
const perfilCmd = require("../src/commands/progresion/perfil");
const perfilPanel = require("../src/paneles/perfil");
const { menusDe, atenderMenuContextual } = require("../src/discord/menusContextuales");
const { ids: idsV2, texto: textoV2 } = require("./helpers/v2");

let n = 0;
const nuevaId = (prefijo) => `${prefijo}-${++n}`;
const nuevoGuild = () => {
    const id = nuevaId("g-menu");
    return { id, name: "Servidor", members: { cache: new Map(), fetch: async () => null }, iconURL: () => null };
};

const cliente = { contextMenus: new Map([["Ver perfil", menusDe(perfilCmd)[0]]]) };
const esEfimero = (payload) => Boolean(payload?.flags & MessageFlags.Ephemeral);
const idsDe = (payload) => idsV2(payload);

const menuInteraccion = (guild, extra = {}) => {
    const id = nuevaId("msg-menu");
    return {
        commandName: "Ver perfil",
        guild,
        guildId: guild.id,
        channelId: "c-1",
        user: { id: "yo", username: "yo", tag: "yo" },
        member: { permissions: { has: () => false }, roles: { cache: new Map() } },
        memberPermissions: { has: () => false },
        targetUser: { id: "ana", username: "ana", tag: "ana", bot: false },
        targetId: "ana",
        client: { users: { fetch: async (userId) => ({ id: userId, username: userId }) } },
        reply: jest.fn(async () => ({ resource: { message: { id } } })),
        followUp: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        ...extra,
    };
};

afterEach(() => {
    jest.restoreAllMocks();
});

test("se registra como menú contextual de usuario y comparte el permiso de /perfil", () => {
    const menus = menusDe(perfilCmd);
    expect(menus).toHaveLength(1);
    expect(menus[0].data.toJSON()).toMatchObject({ name: "Ver perfil", type: 2 });
    expect(menus[0].command).toBe("perfil");
    expect(perfilCmd.data.name).toBe("perfil");
    // Un menú sin run no se registra.
    expect(menusDe({ contextMenus: [{ data: { name: "Otro" } }] })).toEqual([]);
});

test("desde el menú de otra persona se abre su perfil en privado con las pestañas de /perfil", async () => {
    const g = nuevoGuild();
    const targetId = nuevaId("ana");
    dinero.asegurarCuenta(targetId);
    db.prepare("UPDATE banco SET enMano = 321, saldo = 0 WHERE userId = ?").run(targetId);
    const i = menuInteraccion(g, { targetUser: { id: targetId, username: "ana", tag: "ana", bot: false }, targetId });
    await atenderMenuContextual(cliente, i);
    const payload = i.reply.mock.calls[0][0];
    expect(esEfimero(payload)).toBe(true);
    expect(textoV2(payload)).toContain("💵 321 en mano");
    expect(idsDe(payload)).toEqual(
        expect.arrayContaining([
            `perfil_ver_yo_${targetId}`,
            `perfil_eco_yo_${targetId}`,
            `perfil_juegos_yo_${targetId}`,
            `perfil_logros_yo_${targetId}_0_0_tab`,
            `perfil_rank_yo_${targetId}_nivel_0_tab`,
        ]),
    );
    const respuesta = await i.reply.mock.results[0].value;
    expect(perfilPrivado.esDePerfilPrivado(respuesta.resource.message.id)).toBe(true);
});

test("respeta la economía y los logros de Plex que la otra persona oculta", async () => {
    const g = nuevoGuild();
    const targetId = nuevaId("oculta");
    dinero.asegurarCuenta(targetId);
    privacidad.fijar(targetId, true);
    plexLinks.setLink(g.id, targetId, "t-oculta", "oculta");
    plexTrofeos.setOculto(g.id, targetId, true);
    db.prepare(
        "INSERT OR REPLACE INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, 'plex_pelis_1', 1, ?)",
    ).run(g.id, targetId, Date.now());
    const i = menuInteraccion(g, { targetUser: { id: targetId, username: "oculta", tag: "oculta", bot: false }, targetId });
    await atenderMenuContextual(cliente, i);
    const payload = i.reply.mock.calls[0][0];
    expect(textoV2(payload)).not.toContain("en mano");
    const sobreMi = await perfilPanel.buildPerfil(g, "yo", targetId, null, { tarjeta: true, seccion: "sobremi" });
    expect(idsDe(sobreMi).some((id) => id.startsWith(`perfil_plex_yo_${targetId}`))).toBe(false);

    const update = jest.fn(async () => {});
    await perfilCmd.handleButton(null, {
        customId: `perfil_logros_yo_${targetId}_0_0_tab`,
        user: { id: "yo", username: "yo" },
        guild: g,
        guildId: g.id,
        update,
        reply: jest.fn(),
    });
    expect(JSON.stringify(update.mock.calls[0][0])).not.toContain("Se apagan las luces");
});

test("sobre un bot avisa en privado de que los bots no tienen perfil", async () => {
    const g = nuevoGuild();
    const i = menuInteraccion(g, { targetUser: { id: "bot-1", username: "Duende", bot: true }, targetId: "bot-1" });
    await atenderMenuContextual(cliente, i);
    const payload = i.reply.mock.calls[0][0];
    expect(esEfimero(payload)).toBe(true);
    expect(payload.content).toMatch(/bots no tienen perfil/i);
    expect(payload.embeds).toBeUndefined();
});

test("sobre uno mismo abre tu propio perfil en privado con tus acciones", async () => {
    const g = nuevoGuild();
    const targetId = nuevaId("yo");
    const i = menuInteraccion(g, {
        user: { id: targetId, username: "yo", tag: "yo" },
        targetUser: { id: targetId, username: "yo", tag: "yo", bot: false },
        targetId,
    });
    await atenderMenuContextual(cliente, i);
    const payload = i.reply.mock.calls[0][0];
    expect(esEfimero(payload)).toBe(true);
    const ids = idsDe(payload);
    expect(ids).toContain(`perfil_psec_${targetId}_${targetId}_sobremi`);
    const sobreMi = await perfilPanel.buildPerfil(g, targetId, targetId, null, { tarjeta: true, seccion: "sobremi" });
    expect(idsDe(sobreMi)).toContain(`presentacion_editar_${targetId}_sec_sobremi`);
    expect(ids).toContain(`perfil_mas_${targetId}_${targetId}`);
    expect(ids.some((id) => id.startsWith(`perfil_domingo_${targetId}_${targetId}_`))).toBe(false);
    expect(ids.some((id) => id.startsWith(`perfil_anuncios_${targetId}_${targetId}_`))).toBe(false);
});

test("alguien que ya no está en el servidor abre su perfil aunque no tenga datos", async () => {
    const g = nuevoGuild();
    g.members.fetch = async () => {
        throw new Error("Unknown Member");
    };
    const targetId = nuevaId("ido");
    const i = menuInteraccion(g, {
        targetUser: { id: targetId, username: "ido", tag: "ido", bot: false },
        targetId,
        client: { users: { fetch: async () => null } },
    });
    await atenderMenuContextual(cliente, i);
    const payload = i.reply.mock.calls[0][0];
    expect(esEfimero(payload)).toBe(true);
    expect(textoV2(payload)).toContain("### 🗂️ Secciones");
    expect(textoV2(payload)).not.toContain("Sin recompensa siguiente");
    expect(JSON.stringify(payload)).toContain("attachment://perfil-tarjeta-animada-");
    expect(i.followUp).not.toHaveBeenCalled();
});

test("usarlo dos veces seguidas abre dos perfiles privados distintos", async () => {
    const g = nuevoGuild();
    const targetId = nuevaId("doble");
    const targetUser = { id: targetId, username: "doble", tag: "doble", bot: false };
    const uno = menuInteraccion(g, { targetUser, targetId });
    const dos = menuInteraccion(g, { targetUser, targetId });
    await atenderMenuContextual(cliente, uno);
    await atenderMenuContextual(cliente, dos);
    for (const i of [uno, dos]) {
        expect(esEfimero(i.reply.mock.calls[0][0])).toBe(true);
        const respuesta = await i.reply.mock.results[0].value;
        expect(perfilPrivado.esDePerfilPrivado(respuesta.resource.message.id)).toBe(true);
    }
    const id1 = (await uno.reply.mock.results[0].value).resource.message.id;
    const id2 = (await dos.reply.mock.results[0].value).resource.message.id;
    expect(id1).not.toBe(id2);
});

test("los permisos de /perfil limitan el menú: desactivado, canal, roles y mantenimiento", async () => {
    const desactivado = nuevoGuild();
    guildSettings.setCommandAcl(desactivado.id, "perfil", { enabled: false });
    const i1 = menuInteraccion(desactivado);
    await atenderMenuContextual(cliente, i1);
    expect(esEfimero(i1.reply.mock.calls[0][0])).toBe(true);
    expect(i1.reply.mock.calls[0][0].content).toMatch(/deshabilitado/);
    expect(i1.reply.mock.calls[0][0].embeds).toBeUndefined();

    const canal = nuevoGuild();
    guildSettings.setCommandAcl(canal.id, "perfil", { allowedChannels: ["otro-canal"] });
    const i2 = menuInteraccion(canal);
    await atenderMenuContextual(cliente, i2);
    expect(i2.reply.mock.calls[0][0].content).toMatch(/no está permitido en este canal/);

    const roles = nuevoGuild();
    guildSettings.setCommandAcl(roles.id, "perfil", { allowedRoles: ["rol-vip"] });
    const i3 = menuInteraccion(roles);
    await atenderMenuContextual(cliente, i3);
    expect(i3.reply.mock.calls[0][0].content).toMatch(/roles permitidos/);

    const mant = nuevoGuild();
    guildSettings.setSetting(mant.id, "mantenimiento.activo", true);
    const i4 = menuInteraccion(mant);
    await atenderMenuContextual(cliente, i4);
    expect(esEfimero(i4.reply.mock.calls[0][0])).toBe(true);
    expect(i4.reply.mock.calls[0][0].content).toMatch(/mantenimiento/i);
    expect(i4.reply.mock.calls[0][0].embeds).toBeUndefined();

    const admin = menuInteraccion(mant, {
        member: { permissions: { has: () => true }, roles: { cache: new Map() } },
        memberPermissions: { has: () => true },
    });
    await atenderMenuContextual(cliente, admin);
    expect(idsDe(admin.reply.mock.calls[0][0])).toContain("perfil_ver_yo_ana");
});
