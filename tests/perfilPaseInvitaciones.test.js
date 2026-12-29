// #1073: 🛡️ Pase en el desplegable Más de /perfil (solo en tu perfil y en privado, oculto con el pase desactivado,
// `seccion:pase` directo) e 📨 Invitaciones como botón de tu 💰 Economía, en privado. Conserva botones publicados
// (`pase_*`), privacidad, claves ACL `pase` e `invitaciones` y no cobra dos veces al pulsar reclamar dos veces.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const acl = require("../src/systems/guildSettings/acl");
const privacidad = require("../src/systems/privacidadEconomia");
const perfilPrivado = require("../src/systems/perfilPrivado");
const pase = require("../src/systems/pase/pase");
const invitaciones = require("../src/systems/invitaciones");
const perfil = require("../src/paneles/perfil");
const economia = require("../src/paneles/economia");
const { buildAjustes } = require("../src/paneles/perfil/ajustes");
const { pantallaInvitaciones } = require("../src/paneles/invitaciones");
const { pantallaPase } = require("../src/paneles/pase");
const perfilCmd = require("../src/commands/progresion/perfil");
const paseBotones = require("../src/perfil/pase");
const invitacionesBotones = require("../src/perfil/invitaciones");
const { createComponentRouter } = require("../src/core/componentRouter");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, titulo, ids, filas, selects } = require("./helpers/v2");

const G = "g-perfil-pase-inv";
const U = "u";
const OTRO = "otro";
const DIA = 86400 * 1000;
let n = 0;
const nuevoId = (prefijo) => `${prefijo}-${++n}`;

const miembro = (id, nombre = id) => ({
    id,
    displayName: nombre,
    user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => "https://cdn.example/a.png" },
});
const cache = new Map([miembro(U, "u"), miembro(OTRO, "otro")].map((m) => [m.id, m]));
const guild = {
    id: G,
    name: "Servidor de pruebas",
    memberCount: 2,
    members: { cache, fetch: jest.fn(async (id) => cache.get(id) || null) },
    roles: { cache: new Map() },
    iconURL: () => "https://cdn.example/icono.png",
};

function comprobar(payload, nombre, { edicion = false } = {}) {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    if (edicion) {
        expect({ nombre, content: payload.content }).toEqual({ nombre, content: null });
        expect({ nombre, embeds: payload.embeds }).toEqual({ nombre, embeds: [] });
        expect({ nombre, attachments: payload.attachments }).toEqual({ nombre, attachments: [] });
    } else {
        expect({ nombre, content: "content" in payload }).toEqual({ nombre, content: false });
        expect({ nombre, embeds: "embeds" in payload }).toEqual({ nombre, embeds: false });
    }
    expect({ nombre, allowedMentions: payload.allowedMentions }).toEqual({ nombre, allowedMentions: { parse: [] } });
    const cuenta = contarLimites(payload);
    expect({ nombre, componentes: cuenta.componentes <= 40 }).toEqual({ nombre, componentes: true });
    expect({ nombre, caracteres: cuenta.caracteres <= 4000 }).toEqual({ nombre, caracteres: true });
    expect({ nombre, etiquetas: cuenta.caracteresEtiquetas <= 4000 }).toEqual({ nombre, etiquetas: true });
    const lista = ids(payload);
    expect({ nombre, idsUnicos: new Set(lista).size === lista.length }).toEqual({ nombre, idsUnicos: true });
    for (const id of lista) expect({ nombre, largo: id.length <= 100 }).toEqual({ nombre, largo: true });
    for (const fila of filas(payload)) expect({ nombre, botones: fila.components.length <= 5 }).toEqual({ nombre, botones: true });
    for (const sel of selects(payload)) expect({ nombre, opciones: (sel.options || []).length <= 25 }).toEqual({ nombre, opciones: true });
    return payload;
}

const mensajePrivado = (userId = U) => ({
    id: nuevoId("privado"),
    flags: FLAG_V2 | MessageFlags.Ephemeral,
    interaction: { user: { id: userId } },
    components: [],
});
const mensajePublico = (userId = U) => ({
    id: nuevoId("publico"),
    flags: FLAG_V2,
    interaction: { user: { id: userId } },
    components: [],
});

function interaccion(customId, extra = {}) {
    const respuesta = nuevoId("resp");
    return {
        customId,
        guild,
        guildId: G,
        channelId: "canal-1",
        user: { id: U, username: "u", tag: "u" },
        member: { id: U, roles: { cache: new Map() }, permissions: { has: () => false } },
        client: { users: { fetch: jest.fn(async (id) => ({ id, username: id })) } },
        message: mensajePrivado(),
        fields: { getTextInputValue: () => "" },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => ({ id: respuesta })),
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: respuesta } })),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
}
const payloadEditado = (i, nombre = i.customId, edicion = true) => comprobar(i.editReply.mock.calls.at(-1)[0], nombre, { edicion });

function idsRouter(customId, tipo) {
    const es = (x) => () => x === tipo;
    return {
        customId,
        isButton: es("button"),
        isStringSelectMenu: es("stringSelect"),
        isUserSelectMenu: es("userSelect"),
        isRoleSelectMenu: es("roleSelect"),
        isChannelSelectMenu: es("channelSelect"),
        isModalSubmit: es("modal"),
    };
}

function persona(id) {
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = 1200, saldo = 3000 WHERE userId = ?").run(id);
    db.prepare(
        `INSERT INTO xp_users (guildId, userId, xp, xp_total, nivel)
         VALUES (?, ?, 120, 5000, 10)
         ON CONFLICT(guildId, userId) DO UPDATE SET xp = excluded.xp, xp_total = excluded.xp_total, nivel = excluded.nivel`,
    ).run(G, id);
    return id;
}

function opcionesMas(payload, ownerId = U) {
    const sel = selects(payload).find((s) => s.custom_id === `perfil_mas_${ownerId}_${ownerId}`);
    return sel ? sel.options.map((o) => o.value) : null;
}

beforeEach(() => {
    db.prepare("DELETE FROM pase_progreso WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM pase_caps WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM pase_misiones WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM pase_recompensas WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM pase_temporadas WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM invitaciones WHERE guildId = ?").run(G);
    guildSettings.setSetting(G, "pase.activo", true);
    for (const clave of ["perfil", "pase", "invitaciones"])
        guildSettings.setCommandAcl(G, clave, { enabled: true, allowedChannels: [], allowedRoles: [] });
    privacidad.fijar(U, false);
});

test("el desplegable Más trae 🛡️ Pase solo en tu perfil y desaparece con el pase desactivado en todas sus pantallas", async () => {
    persona(U);
    persona(OTRO);
    const propias = [
        ["perfil", await perfil.buildPerfil(guild, U, U)],
        ["economía", await economia.buildEconomia({ viewerId: U, targetId: U, nombre: "u", guildId: G })],
        ["logros", perfil.buildLogros(G, U, U)],
        ["rankings", await perfil.buildRankings(guild, U, U, "nivel")],
        ["plex", perfil.buildPlex(guild, U, U)],
        ["recompensas", perfil.buildRecompensas(guild, U, U)],
        ["ajustes", buildAjustes(G, U)],
    ];
    for (const [nombre, payload] of propias) {
        comprobar(payload, nombre);
        expect({ nombre, opciones: opcionesMas(payload) }).toEqual({ nombre, opciones: ["pase", "pendiente", "ajustes"] });
        expect(filas(payload).length).toBeLessThanOrEqual(5);
    }
    for (const [nombre, payload] of [
        ["perfil ajeno", await perfil.buildPerfil(guild, U, OTRO)],
        ["economía ajena", await economia.buildEconomia({ viewerId: U, targetId: OTRO, nombre: "otro", guildId: G })],
        ["logros ajenos", perfil.buildLogros(G, U, OTRO)],
        ["rankings ajenos", await perfil.buildRankings(guild, U, OTRO, "nivel")],
    ]) {
        comprobar(payload, nombre);
        expect({ nombre, mas: ids(payload).some((id) => id.startsWith("perfil_mas_")) }).toEqual({ nombre, mas: false });
    }

    guildSettings.setSetting(G, "pase.activo", false);
    for (const [nombre, payload] of [
        ["perfil", await perfil.buildPerfil(guild, U, U)],
        ["economía", await economia.buildEconomia({ viewerId: U, targetId: U, nombre: "u", guildId: G })],
        ["logros", perfil.buildLogros(G, U, U)],
        ["rankings", await perfil.buildRankings(guild, U, U, "nivel")],
        ["plex", perfil.buildPlex(guild, U, U)],
        ["recompensas", perfil.buildRecompensas(guild, U, U)],
        ["ajustes", buildAjustes(G, U)],
    ]) {
        comprobar(payload, `${nombre} sin pase`);
        expect({ nombre, opciones: opcionesMas(payload) }).toEqual({ nombre, opciones: ["pendiente", "ajustes"] });
    }
});

test("/perfil seccion:pase entra directo y en privado; con usuario:otro no; desactivado y ACL aplican", async () => {
    persona(U);
    const { numero } = pase.temporadaDe();
    db.prepare("INSERT INTO pase_progreso (guildId, temporada, userId, xp) VALUES (?, ?, ?, 300)").run(G, numero, U);

    const correr = async (extra = {}) => {
        const id = nuevoId("resp");
        const i = interaccion("perfil", {
            message: undefined,
            options: {
                getUser: (n) => (n === "usuario" && extra.usuario ? { id: extra.usuario } : null),
                getString: (n) => (n === "seccion" ? extra.seccion || "pase" : null),
                getBoolean: () => false,
            },
            channelId: extra.channelId || "canal-1",
            member: extra.member || { id: U, roles: { cache: new Map() }, permissions: { has: () => false } },
            reply: jest.fn(async () => ({ resource: { message: { id } } })),
            ...extra.over,
        });
        delete i.deferReply;
        delete i.editReply;
        delete i.update;
        delete i.deferUpdate;
        await perfilCmd.run(null, i);
        return { i, id };
    };

    const { i, id } = await correr();
    const payload = comprobar(i.reply.mock.calls[0][0], "seccion pase");
    expect(payload.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(payload.withResponse).toBe(true);
    expect(perfilPrivado.esDePerfilPrivado(id)).toBe(true);
    expect(texto(payload)).toContain("### 🎁 Cobrado\n-# Nada todavía.");
    expect(payload.files?.[0]?.name).toMatch(/^perfil-pase-animada-[0-9a-f]{12}\.gif$/);
    expect(ids(payload)).toContain(`perfil_mas_${U}_${U}`);

    const ajena = await correr({ usuario: OTRO });
    expect(ajena.i.reply.mock.calls[0][0].content).toMatch(/Solo puedes ver tu propio pase/);
    expect(ajena.i.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(ajena.i.reply.mock.calls[0][0].embeds).toBeUndefined();

    guildSettings.setSetting(G, "pase.activo", false);
    const apagado = await correr();
    const sinPase = comprobar(apagado.i.reply.mock.calls[0][0], "seccion pase desactivado");
    expect(sinPase.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(texto(sinPase)).toMatch(/El pase de batalla está desactivado/);
    expect(texto(sinPase)).not.toContain("Nivel");
    guildSettings.setSetting(G, "pase.activo", true);

    guildSettings.setCommandAcl(G, "pase", { enabled: false });
    const off = await correr();
    expect(off.i.reply.mock.calls[0][0].content).toBe("⛔ El pase de batalla está deshabilitado en este servidor.");
    expect(off.i.reply.mock.calls[0][0].content).not.toContain("/pase");
    guildSettings.setCommandAcl(G, "pase", { enabled: true, allowedChannels: ["otro-canal"] });
    const canal = await correr();
    expect(canal.i.reply.mock.calls[0][0].content).toBe("⛔ El pase de batalla no está permitido en este canal.");
    guildSettings.setCommandAcl(G, "pase", { enabled: true, allowedChannels: [], allowedRoles: ["rol-ok"] });
    const rol = await correr();
    expect(rol.i.reply.mock.calls[0][0].content).toBe("⛔ El pase de batalla requiere uno de los roles permitidos.");
    const conRol = await correr({
        member: { id: U, roles: { cache: new Map([["rol-ok", { id: "rol-ok" }]]) }, permissions: { has: () => false } },
    });
    comprobar(conRol.i.reply.mock.calls[0][0], "seccion pase con rol permitido");
});

test("el desplegable Más abre 🛡️ Pase en un mensaje nuevo privado, dos veces seguidas, y otra persona no puede", async () => {
    persona(U);
    const publico = interaccion(`perfil_mas_${U}_${U}`, { values: ["pase"], message: mensajePublico() });
    await perfilCmd.handleSelect(null, publico);
    expect(publico.reply).not.toHaveBeenCalled();
    expect(publico.update).not.toHaveBeenCalled();
    expect(publico.deferReply).toHaveBeenCalledWith({ flags: MessageFlags.Ephemeral, withResponse: true });
    const payload = comprobar(publico.editReply.mock.calls.at(-1)[0], "pase privado");
    expect(texto(payload)).toContain("### 🎁 Cobrado");
    expect(payload.files?.[0]?.name).toMatch(/^perfil-pase-animada-[0-9a-f]{12}\.gif$/);
    const idEdit = await publico.editReply.mock.results[0].value;
    expect(perfilPrivado.esDePerfilPrivado(idEdit.id)).toBe(true);

    const otra = interaccion(`perfil_mas_${U}_${U}`, { values: ["pase"], message: mensajePublico() });
    await perfilCmd.handleSelect(null, otra);
    expect(otra.deferReply).toHaveBeenCalledTimes(1);
    expect(otra.update).not.toHaveBeenCalled();
    expect(comprobar(otra.editReply.mock.calls.at(-1)[0], "pase privado dos veces")).toBeDefined();

    const ajena = interaccion(`perfil_mas_${U}_${U}`, { values: ["pase"], user: { id: OTRO, username: "otro" } });
    await perfilCmd.handleSelect(null, ajena);
    expect(ajena.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió el panel/);
    expect(ajena.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(ajena.deferReply).not.toHaveBeenCalled();

    const ajeno = interaccion(`perfil_mas_${U}_${OTRO}`, { values: ["pase"] });
    await perfilCmd.handleSelect(null, ajeno);
    expect(ajeno.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(ajeno.deferReply).not.toHaveBeenCalled();

    guildSettings.setSetting(G, "pase.activo", false);
    const apagado = interaccion(`perfil_mas_${U}_${U}`, { values: ["pase"], message: mensajePublico() });
    await perfilCmd.handleSelect(null, apagado);
    expect(texto(comprobar(apagado.editReply.mock.calls.at(-1)[0], "pase desactivado"))).toMatch(/El pase de batalla está desactivado/);
    // Forjado cuando el ACL de pase lo bloquea: aviso sin abrir.
    guildSettings.setSetting(G, "pase.activo", true);
    guildSettings.setCommandAcl(G, "pase", { enabled: false });
    const bloqueado = interaccion(`perfil_mas_${U}_${U}`, { values: ["pase"], message: mensajePublico() });
    await perfilCmd.handleSelect(null, bloqueado);
    expect(bloqueado.reply.mock.calls[0][0].content).toContain("El pase de batalla está deshabilitado");
    expect(bloqueado.deferReply).not.toHaveBeenCalled();
    guildSettings.setSetting(G, "pase.activo", true);
    guildSettings.setCommandAcl(G, "pase", { enabled: true, allowedChannels: [], allowedRoles: [] });
});

test("las seis vistas del pase y el historial salen en V2, con sus botones y el desplegable Más", () => {
    persona(U);
    const { numero } = pase.temporadaDe();
    db.prepare("INSERT INTO pase_progreso (guildId, temporada, userId, xp) VALUES (?, ?, ?, 300)").run(G, numero, U);
    db.prepare(
        "INSERT INTO pase_temporadas (guildId, temporada, cerrada_en, participantes, xp_total, nivel_max, reclamados, monedas, top) VALUES (?, ?, ?, 2, 2300, 5, 2, 200, ?)",
    ).run(
        G,
        numero - 1,
        Date.now(),
        JSON.stringify([
            { userId: U, xp: 2000, nivel: 5 },
            { userId: OTRO, xp: 300, nivel: 2 },
        ]),
    );
    for (const vista of ["resumen", "niveles", "misiones", "top", "topes", "historial"]) {
        const payload = comprobar(pantallaPase(G, U, vista), `vista ${vista}`);
        expect(texto(payload)).not.toContain("Lo que ves solo lo ves tú");
        expect(ids(payload)).toContain(`pase_info_${vista}`);
        expect(ids(payload)).toContain(`perfil_mas_${U}_${U}`);
        expect(filas(payload).length).toBeLessThanOrEqual(5);
        for (const boton of ["resumen", "niveles", "misiones", "top", "topes", "historial"]) {
            expect(ids(payload)).toContain(`pase_vista_${boton}`);
        }
    }
    const historial = pantallaPase(G, U, "historial");
    expect(titulo(historial)).toBe("🕰️ Historial de temporadas");
    expect(texto(historial)).toContain(`### 📜 Temporada ${numero}`);
    expect(selects(historial).some((s) => s.custom_id === "pase_historial_sel")).toBe(true);
});

test("botones pase_* ya publicados (mensajes en embed), reclamar dos veces no cobra y con el pase desactivado avisan", async () => {
    persona(U);
    persona(OTRO);
    const { numero } = pase.temporadaDe();
    db.prepare("INSERT INTO pase_progreso (guildId, temporada, userId, xp) VALUES (?, ?, ?, 1000)").run(G, numero, U);
    const antes = dinero.efectivo(U);

    const viejo = interaccion("pase_vista_niveles", {
        message: { id: nuevoId("viejo-embed"), interaction: { user: { id: U } }, embeds: [{ data: { title: "Viejo" } }] },
    });
    delete viejo.deferUpdate;
    delete viejo.editReply;
    await paseBotones.handleButton(null, viejo);
    const convertido = comprobar(viejo.update.mock.calls[0][0], "pase antiguo a V2", { edicion: true });
    expect(texto(convertido)).toContain("Niveles");

    for (let vez = 0; vez < 2; vez++) {
        const reclamar = interaccion("pase_reclamar");
        delete reclamar.deferUpdate;
        delete reclamar.editReply;
        await paseBotones.handleButton(null, reclamar);
        const p = comprobar(reclamar.update.mock.calls[0][0], `reclamar ${vez}`, { edicion: true });
        expect(texto(p)).toContain("se cobran solas");
        expect(texto(p)).toContain("Cobrado");
    }
    expect(dinero.efectivo(U)).toBe(antes);
    expect(db.prepare("SELECT COUNT(*) AS n FROM pase_recompensas WHERE userId = ?").get(U).n).toBe(0);

    // Otra persona que pulsase un botón antiguo ve lo suyo, no el pase de U.
    const ajena = interaccion("pase_vista_resumen", { user: { id: OTRO, username: "otro" } });
    delete ajena.deferUpdate;
    delete ajena.editReply;
    await paseBotones.handleButton(null, ajena);
    expect(texto(ajena.update.mock.calls[0][0])).not.toContain("Nivel 4");

    const historial = interaccion("pase_historial_sel", { values: ["0"] });
    delete historial.deferUpdate;
    delete historial.editReply;
    await paseBotones.handleButton(null, historial);
    comprobar(historial.update.mock.calls[0][0], "historial antiguo", { edicion: true });

    guildSettings.setSetting(G, "pase.activo", false);
    const apagado = interaccion("pase_vista_resumen");
    delete apagado.deferUpdate;
    delete apagado.editReply;
    await paseBotones.handleButton(null, apagado);
    const sinPase = comprobar(apagado.update.mock.calls[0][0], "botón pase desactivado", { edicion: true });
    expect(texto(sinPase)).toMatch(/El pase de batalla está desactivado/);
    expect(texto(sinPase)).not.toContain("Nivel");

    const router = createComponentRouter();
    router.register(paseBotones, "perfil");
    expect(router.match(idsRouter("pase_vista_resumen", "button"))).toMatchObject({ acl: "pase" });
    expect(router.match(idsRouter("pase_historial_sel", "stringSelect"))).toMatchObject({ acl: "pase" });
});

test("💰 Economía con 📨 Invitaciones: solo en la tuya, se abre en privado, con economía oculta y respeta ACL", async () => {
    persona(U);
    persona(OTRO);
    invitaciones.registrar(
        { guildId: G, invitadoId: "inv-luis", invitadorId: U, codigo: "c", cuentaCreada: Date.now() - 400 * DIA },
        Date.now(),
    );
    const propia = comprobar(
        await economia.buildEconomia({ viewerId: U, targetId: U, nombre: "u", guildId: G, seccion: "retos" }),
        "economía con invitaciones",
    );
    expect(ids(propia)).toContain(`perfil_eco_invitaciones_${U}_${U}`);
    expect(filas(propia).length).toBeLessThanOrEqual(5);
    const ajena = comprobar(
        await economia.buildEconomia({ viewerId: U, targetId: OTRO, nombre: "otro", guildId: G }),
        "economía ajena sin invitaciones",
    );
    expect(ids(ajena)).not.toContain(`perfil_eco_invitaciones_${OTRO}_${OTRO}`);

    privacidad.fijar(U, true);
    const oculta = comprobar(await economia.buildEconomia({ viewerId: OTRO, targetId: U, nombre: "u", guildId: G }), "economía oculta");
    expect(texto(oculta)).toMatch(/ha ocultado su economía/);
    expect(ids(oculta).some((id) => id.startsWith("perfil_eco_invitaciones_"))).toBe(false);
    const propiaOculta = comprobar(
        await economia.buildEconomia({ viewerId: U, targetId: U, nombre: "u", guildId: G, seccion: "retos" }),
        "economía propia oculta a los demás",
    );
    expect(ids(propiaOculta)).toContain(`perfil_eco_invitaciones_${U}_${U}`);

    // Desde un mensaje público se abre en un mensaje nuevo privado.
    const publica = interaccion(`perfil_eco_invitaciones_${U}_${U}`, {
        message: mensajePublico(),
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: nuevoId("inv-priv") } })),
        editReply: jest.fn(async () => ({ id: nuevoId("inv-edit") })),
    });
    await invitacionesBotones.handleButton(null, publica);
    expect(publica.reply).not.toHaveBeenCalled();
    expect(publica.update).not.toHaveBeenCalled();
    expect(publica.deferReply).toHaveBeenCalledWith({ flags: MessageFlags.Ephemeral, withResponse: true });
    const abierta = comprobar(publica.editReply.mock.calls[0][0], "invitaciones privadas");
    expect(texto(abierta)).toContain("Invita con un enlace");
    expect(texto(abierta)).toContain("⏳ 1 pendientes");
    expect(texto(abierta)).toContain("inv-luis");
    expect(ids(abierta)).toContain(`perfil_ecosec_${U}_${U}_retos`);

    // En un mensaje privado del perfil navega en el mismo mensaje.
    const privada = interaccion(`perfil_eco_invitaciones_${U}_${U}`, { message: mensajePrivado() });
    await invitacionesBotones.handleButton(null, privada);
    expect(privada.deferReply).not.toHaveBeenCalled();
    expect(privada.deferUpdate).toHaveBeenCalledTimes(1);
    expect(texto(payloadEditado(privada, "invitaciones en el mismo mensaje"))).toContain("Invita con un enlace");

    // Otra persona no puede pulsar el botón de tus invitaciones ni ver las tuyas.
    const intrusa = interaccion(`perfil_eco_invitaciones_${U}_${U}`, { user: { id: OTRO, username: "otro" } });
    await invitacionesBotones.handleButton(null, intrusa);
    expect(intrusa.reply.mock.calls[0][0].content).toMatch(/Solo puedes ver tus propias invitaciones/);
    expect(intrusa.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(intrusa.deferReply).not.toHaveBeenCalled();
    expect(intrusa.update).not.toHaveBeenCalled();

    // La pantalla y el botón conservan la clave ACL `invitaciones`, sin nombrar el comando quitado.
    const router = createComponentRouter();
    router.register(invitacionesBotones, "perfil");
    expect(router.match(idsRouter(`perfil_eco_invitaciones_${U}_${U}`, "button"))).toMatchObject({ acl: "invitaciones" });
    guildSettings.setCommandAcl(G, "invitaciones", { enabled: false });
    const off = acl.isCommandAllowed(interaccion("x"), "invitaciones");
    expect(off).toMatchObject({ ok: false });
    expect(off.message).toBe("⛔ Las invitaciones están deshabilitadas en este servidor.");
    guildSettings.setCommandAcl(G, "invitaciones", { enabled: true, allowedChannels: ["otro"] });
    expect(acl.isCommandAllowed(interaccion("x"), "invitaciones").message).toBe("⛔ Las invitaciones no están permitidas en este canal.");
    guildSettings.setCommandAcl(G, "invitaciones", { enabled: true, allowedChannels: [], allowedRoles: ["rol-ok"] });
    expect(acl.isCommandAllowed(interaccion("x"), "invitaciones").message).toBe(
        "⛔ Las invitaciones requieren uno de los roles permitidos.",
    );

    const directa = comprobar(pantallaInvitaciones(G, U), "pantalla invitaciones directa");
    expect(texto(directa)).toContain("Tus invitaciones");
});
