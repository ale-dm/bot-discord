// #998: ⚙️ Mis ajustes dentro de /perfil (avisos por DM, no molestar, domingo, niveles, economía y logros de Plex,
// color con vista previa, privacidad de las reseñas de Plex y el desplegable Más solo en tu perfil).
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const avisoDomingo = require("../src/systems/clasificacion/avisoDomingo");
const privacidad = require("../src/systems/privacidadEconomia");
const plexTrofeos = require("../src/systems/plexTrofeos");
const plexLinks = require("../src/systems/plexLinks");
const xp = require("../src/systems/xpSystem");
const avisosDm = require("../src/systems/avisosDm");
const perfilPrivado = require("../src/systems/perfilPrivado");
const perfil = require("../src/paneles/perfil");
const economia = require("../src/paneles/economia");
const { buildAjustes } = require("../src/paneles/perfil/ajustes");
const perfilCmd = require("../src/commands/progresion/perfil");
const ajustes = require("../src/perfil/ajustes");
const avisosBotones = require("../src/perfil/avisos");
const dineroBotones = require("../src/perfil/dinero");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, filas, selects, botones } = require("./helpers/v2");

const G = "g-perfil-ajustes";
const U = "u";
let n = 0;
const nuevoId = (prefijo) => `${prefijo}-${++n}`;
const miembro = (id, nombre = id) => ({
    id,
    displayName: nombre,
    user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => "https://cdn.example/a.png" },
});
function guildDe(id, miembros = []) {
    const cache = new Map(miembros.map((m) => [m.id, m]));
    return {
        id,
        name: "Servidor de pruebas",
        memberCount: Math.max(miembros.length, 1),
        members: { cache, fetch: jest.fn(async (userId) => cache.get(userId) || null) },
        roles: { cache: new Map(), create: jest.fn(async () => ({ setPosition: jest.fn() })) },
        iconURL: () => "https://cdn.example/icono.png",
    };
}
const G_SERVER = guildDe(G, [miembro(U, "u"), miembro("otro", "otro")]);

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
    expect({ nombre, contenedor: payload.components[0].toJSON().type }).toEqual({ nombre, contenedor: 17 });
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
    return {
        customId,
        guild: G_SERVER,
        guildId: G,
        channelId: "canal-1",
        user: { id: U, username: "u", tag: "u" },
        member: { id: U, roles: { cache: new Map() }, permissions: { has: () => false } },
        client: { users: { fetch: jest.fn(async (id) => ({ id, username: id })) } },
        message: mensajePrivado(),
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: nuevoId("res") } })),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
}
const payloadEditado = (i, edicion = true) => comprobar(i.editReply.mock.calls.at(-1)[0], i.customId, { edicion });

beforeEach(() => {
    dinero.asegurarCuenta(U);
    avisosDm.fijarNoMolestar(U, false);
    avisoDomingo.fijar(G, U, false);
    xp.setAnunciosOff(G, U, false);
    privacidad.fijar(U, false);
    plexTrofeos.setOculto(G, U, false);
    guildSettings.setCommandAcl(G, "perfil", { enabled: true, allowedChannels: [], allowedRoles: [] });
    guildSettings.setCommandAcl(G, "avisos", { enabled: true, allowedChannels: [], allowedRoles: [] });
    guildSettings.setCommandAcl(G, "plex", { enabled: true, allowedChannels: [], allowedRoles: [] });
});

test("⚙️ Mis ajustes sale en V2 con dos secciones que se abren y los cuatro interruptores dentro", async () => {
    const p = comprobar(buildAjustes(G, U), "mis ajustes");
    expect(selects(p).some((s) => s.custom_id === `perfil_ajustesel_${U}_${U}`)).toBe(false);
    expect(texto(p)).toContain("🗂️ Secciones");
    expect(texto(p)).toContain("### 🔔 Avisos y privacidad");
    expect(texto(p)).toContain("### 🎨 Perfil y lo personal");
    const botonesLista = botones(p).map((b) => b.custom_id);
    expect(botonesLista).toEqual(expect.arrayContaining([`perfil_ajustes_sec_${U}_${U}_avisos`, `perfil_ajustes_sec_${U}_${U}_personal`]));

    const avisos = comprobar(buildAjustes(G, U, null, { seccion: "avisos" }), "ajustes avisos");
    const sel = selects(avisos).find((s) => s.custom_id === `perfil_ajustesel_${U}_${U}`);
    expect(sel.options.map((o) => o.value)).toEqual(["domingo", "niveles", "economia", "plex"]);
    expect(sel.options.map((o) => o.label)).toEqual([
        "🔔 Aviso del domingo: no",
        "📢 Anunciar mis niveles: sí",
        "🙈 Ocultar mi economía: no",
        "🍿 Ocultar mis logros de Plex: no",
    ]);
    expect(texto(avisos)).toContain("Avisos por DM");
    expect(texto(avisos)).not.toContain("🔔 **Aviso del domingo:**");
    const botonesAvisos = botones(avisos).map((b) => b.custom_id);
    expect(botonesAvisos).toEqual(
        expect.arrayContaining([`perfil_ajustes_avisos_${U}_${U}_sec_avisos`, `perfil_ajustes_resenas_${U}_${U}_sec_avisos`]),
    );

    const personal = comprobar(buildAjustes(G, U, null, { seccion: "personal" }), "ajustes personal");
    const botonesPersonal = botones(personal).map((b) => b.custom_id);
    expect(botonesPersonal).toEqual(
        expect.arrayContaining([
            `perfil_color_${U}_${U}`,
            `perfil_tarjeta_${U}_${U}_sec_personal`,
            `perfil_ajustes_presentacion_${U}_${U}_sec_personal`,
            `perfil_ajustes_cumple_${U}_${U}_sec_personal`,
            `perfil_ajustes_equipos_${U}_${U}_sec_personal`,
        ]),
    );

    const mas = selects(p).find((s) => s.custom_id === `perfil_mas_${U}_${U}`);
    expect(mas.options.map((o) => o.value)).toEqual(["pase", "pendiente", "ajustes"]);
    expect(mas.options.find((o) => o.value === "ajustes").default).toBe(true);
    expect(mas.options.find((o) => o.value === "pase").default).toBe(false);
    const pestanas = filas(p).find((f) => f.components.some((c) => c.custom_id === `perfil_ver_${U}_${U}`));
    expect(pestanas.components.map((b) => b.style)).toEqual([2, 2, 2, 2, 2]);
    // Los botones de domingo, niveles y color ya no salen en 👤 Perfil.
    const perfilPropio = comprobar(await perfil.buildPerfil(G_SERVER, U, U), "perfil propio");
    expect(ids(perfilPropio).some((id) => id.startsWith(`perfil_domingo_${U}_${U}_`))).toBe(false);
    expect(ids(perfilPropio).some((id) => id.startsWith(`perfil_anuncios_${U}_${U}_`))).toBe(false);
    expect(ids(perfilPropio)).not.toContain(`perfil_color_${U}_${U}`);
    expect(ids(perfilPropio)).toContain(`perfil_mas_${U}_${U}`);
    expect(ids(perfilPropio).some((id) => id.startsWith(`perfil_mas_${U}_`))).toBe(true);
    expect(ids(await perfil.buildPerfil(G_SERVER, U, "otro")).some((id) => id.startsWith(`perfil_mas_${U}_`))).toBe(false);
});

test("/perfil seccion:ajustes entra directo y siempre en privado", async () => {
    const id = nuevoId("resp");
    const i = {
        guild: G_SERVER,
        guildId: G,
        user: { id: U, username: "u", tag: "u" },
        client: { users: { fetch: jest.fn(async (uid) => ({ id: uid, username: uid })) } },
        options: { getUser: () => null, getString: (nombre) => (nombre === "seccion" ? "ajustes" : null), getBoolean: () => false },
        reply: jest.fn(async () => ({ resource: { message: { id } } })),
        update: jest.fn(async () => {}),
    };
    await perfilCmd.run(null, i);
    const payload = comprobar(i.reply.mock.calls[0][0], "perfil seccion ajustes");
    expect(payload.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(payload.withResponse).toBe(true);
    expect(perfilPrivado.esDePerfilPrivado(id)).toBe(true);
    expect(texto(payload)).toContain("Elige qué ajuste quieres cambiar");
});

test("con /perfil usuario:otro seccion:ajustes no se ven ni se cambian los ajustes ajenos", async () => {
    const i = interaccion("perfil", {
        options: { getUser: (n) => (n === "usuario" ? { id: "otro" } : null), getString: () => "ajustes", getBoolean: () => false },
    });
    await perfilCmd.run(null, i);
    const payload = i.reply.mock.calls[0][0];
    expect(payload.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(payload.content).toMatch(/Solo puedes ver y cambiar tus propios ajustes/);
    expect(payload.embeds).toBeUndefined();
    expect(i.update).not.toHaveBeenCalled();
});

test("el desplegable Más solo sale en tu perfil y abre Mis ajustes en un mensaje nuevo privado", async () => {
    const propio = comprobar(await perfil.buildRankings(G_SERVER, U, U, "nivel"), "ranking propio");
    expect(ids(propio)).toContain(`perfil_mas_${U}_${U}`);
    const ajeno = comprobar(await perfil.buildRankings(G_SERVER, U, "otro", "nivel"), "ranking ajeno");
    expect(ids(ajeno)).not.toContain(`perfil_mas_${U}_otro`);
    for (const [nombre, payload] of [
        ["logros propios", perfil.buildLogros(G, U, U)],
        ["logros ajenos", perfil.buildLogros(G, U, "otro")],
        ["economía propia", await economia.buildEconomia({ viewerId: U, nombre: "u", guildId: G })],
        ["economía ajena", await economia.buildEconomia({ viewerId: U, targetId: "otro", nombre: "otro", guildId: G })],
        ["plex propio", perfil.buildPlex(G_SERVER, U, U)],
        ["recompensas propias", perfil.buildRecompensas(G_SERVER, U, U)],
    ]) {
        const p = comprobar(payload, nombre);
        const esAjena = nombre.includes("ajena") || nombre.includes("ajenos");
        expect({ nombre, mas: ids(p).some((id) => id.startsWith(`perfil_mas_${U}_`)) }).toEqual({ nombre, mas: !esAjena });
    }
    const i = interaccion(`perfil_mas_${U}_${U}`, { values: ["ajustes"], message: mensajePublico() });
    await perfilCmd.handleSelect(null, i);
    expect(i.update).not.toHaveBeenCalled();
    expect(i.deferReply).toHaveBeenCalledWith({ flags: MessageFlags.Ephemeral, withResponse: true });
    const payload = payloadEditado(i, false);
    expect(payload.flags & MessageFlags.Ephemeral).toBe(0);
    expect(texto(payload)).toContain("Elige qué ajuste quieres cambiar");
    // Pulsarlo dos veces seguidas abre dos mensajes privados distintos y no toca el perfil público.
    const otra = interaccion(`perfil_mas_${U}_${U}`, { values: ["ajustes"], message: mensajePublico() });
    await perfilCmd.handleSelect(null, otra);
    expect(otra.deferReply).toHaveBeenCalledTimes(1);
    expect(otra.update).not.toHaveBeenCalled();
    // Otra persona no puede abrir tus ajustes desde tu desplegable.
    const ajena = interaccion(`perfil_mas_${U}_${U}`, { values: ["ajustes"], user: { id: "otro" }, member: { id: "otro" } });
    await perfilCmd.handleSelect(null, ajena);
    expect(ajena.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(ajena.update).not.toHaveBeenCalled();
    expect(ajena.deferReply).not.toHaveBeenCalled();
});

test("el desplegable cambia los cuatro interruptores y guarda la preferencia; otra persona no puede", async () => {
    const cambios = [
        ["domingo", () => avisoDomingo.activo(G, U), false, "🔔 Aviso del domingo: sí"],
        ["niveles", () => !xp.anunciosOff(G, U), true, "📢 Anunciar mis niveles: no"],
        ["economia", () => privacidad.oculta(U), false, "🙈 Ocultar mi economía: sí"],
        ["plex", () => plexTrofeos.oculto(G, U), false, "🍿 Ocultar mis logros de Plex: sí"],
    ];
    for (const [valor, leer, inicial, etiqueta] of cambios) {
        const i = interaccion(`perfil_ajustesel_${U}_${U}`, { values: [valor] });
        await ajustes.handleSelect(null, i);
        expect({ valor, estado: leer() }).toEqual({ valor, estado: !inicial });
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        const p = payloadEditado(i);
        const sel = selects(p).find((s) => s.custom_id === `perfil_ajustesel_${U}_${U}`);
        expect(sel.options.map((o) => o.label)).toContain(etiqueta);
        // Pulsarlo otra vez lo deja como estaba.
        const vuelta = interaccion(`perfil_ajustesel_${U}_${U}`, { values: [valor] });
        await ajustes.handleSelect(null, vuelta);
        expect({ valor, vuelta: leer() }).toEqual({ valor, vuelta: inicial });
    }
    const ajena = interaccion(`perfil_ajustesel_${U}_${U}`, {
        values: ["domingo"],
        user: { id: "otro", username: "otro", tag: "otro" },
        member: { id: "otro", roles: { cache: new Map() } },
    });
    await ajustes.handleSelect(null, ajena);
    expect(ajena.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(avisoDomingo.activo(G, U)).toBe(false);
    expect(ajena.update).not.toHaveBeenCalled();
    expect(ajena.deferUpdate).not.toHaveBeenCalled();
});

test("cambiar algo en Mis ajustes se refleja en la pantalla de origen y al revés", async () => {
    // 🙈 Economía: el botón de 💰 Economía y el interruptor comparten privacidad.
    const ocultar = interaccion(`perfil_ajustesel_${U}_${U}`, { values: ["economia"] });
    await ajustes.handleSelect(null, ocultar);
    expect(privacidad.oculta(U)).toBe(true);
    const eco = comprobar(await economia.buildEconomia({ viewerId: U, nombre: "u", guildId: G, seccion: "seguridad" }), "economía oculta");
    expect(eco.components[0].toJSON().components.some((c) => JSON.stringify(c).includes("👁️ Enseñar mi economía"))).toBe(true);
    const dineroI = interaccion("dinero_privada_0", {
        message: { id: nuevoId("eco"), flags: FLAG_V2 | MessageFlags.Ephemeral, interaction: { user: { id: U } } },
    });
    await dineroBotones.handleButton(null, dineroI);
    expect(privacidad.oculta(U)).toBe(false);
    const seccionAvisos = (userId = U) => buildAjustes(G, userId, null, { seccion: "avisos" });
    let selAjustes = selects(seccionAvisos()).find((s) => s.custom_id === `perfil_ajustesel_${U}_${U}`);
    expect(selAjustes.options.find((o) => o.value === "economia").label).toBe("🙈 Ocultar mi economía: no");

    // 🍿 Plex: el botón de 🏅 Logros y el interruptor comparten plexTrofeos.
    plexLinks.setLink(G, U, "tautulli-u", "u");
    const ocultarPlex = interaccion(`perfil_ajustesel_${U}_${U}`, { values: ["plex"] });
    await ajustes.handleSelect(null, ocultarPlex);
    expect(plexTrofeos.oculto(G, U)).toBe(true);
    const logros = comprobar(perfil.buildLogros(G, U, U), "logros");
    expect(ids(logros)).toContain(`perfil_plexoculto_${U}_${U}_0`);
    const plexI = interaccion(`perfil_plexoculto_${U}_${U}_0`);
    await perfilCmd.handleButton(null, plexI);
    expect(plexTrofeos.oculto(G, U)).toBe(false);
    selAjustes = selects(seccionAvisos()).find((s) => s.custom_id === `perfil_ajustesel_${U}_${U}`);
    expect(selAjustes.options.find((o) => o.value === "plex").label).toBe("🍿 Ocultar mis logros de Plex: no");

    // Botones ya publicados de domingo y niveles: siguen funcionando y se ven en Mis ajustes.
    const domingo = interaccion(`perfil_domingo_${U}_${U}_1`);
    await perfilCmd.handleButton(null, domingo);
    expect(avisoDomingo.activo(G, U)).toBe(true);
    let selDomingo = selects(seccionAvisos()).find((s) => s.custom_id === `perfil_ajustesel_${U}_${U}`);
    expect(selDomingo.options.find((o) => o.value === "domingo").label).toBe("🔔 Aviso del domingo: sí");
    const anuncios = interaccion(`perfil_anuncios_${U}_${U}_1`);
    await perfilCmd.handleButton(null, anuncios);
    expect(xp.anunciosOff(G, U)).toBe(true);
    selDomingo = selects(seccionAvisos()).find((s) => s.custom_id === `perfil_ajustesel_${U}_${U}`);
    expect(selDomingo.options.find((o) => o.value === "niveles").label).toBe("📢 Anunciar mis niveles: no");
});

test("los avisos por DM y el no molestar se abren desde Mis ajustes y vuelven a él", async () => {
    const i = interaccion(`perfil_ajustes_avisos_${U}_${U}`);
    await ajustes.handleButton(null, i);
    expect(i.deferUpdate).toHaveBeenCalledTimes(1);
    const panel = payloadEditado(i);
    expect(texto(panel)).toContain("de 31 encendidos");
    expect(ids(panel)).toContain(`perfil_ajustes_${U}_${U}`);
    const nm = interaccion("avisos_nm", { message: { id: "privado-avisos", flags: FLAG_V2 | MessageFlags.Ephemeral } });
    await avisosBotones.handleButton(null, nm);
    expect(avisosDm.noMolestar(U)).toBe(true);
    const volver = interaccion(`perfil_ajustes_${U}_${U}`, {
        message: { id: "privado-avisos", flags: FLAG_V2 | MessageFlags.Ephemeral, interaction: { user: { id: U } } },
    });
    await ajustes.handleButton(null, volver);
    expect(texto(payloadEditado(volver))).toContain("Elige qué ajuste quieres cambiar");
    expect(texto(buildAjustes(G, U, null, { seccion: "avisos" }))).toContain("no molestar activado");
});

test("los avisos conservan su clave ACL de canal y rol al abrirse desde Mis ajustes", async () => {
    guildSettings.setCommandAcl(G, "avisos", { enabled: false });
    const desactivado = interaccion(`perfil_ajustes_avisos_${U}_${U}`);
    await ajustes.handleButton(null, desactivado);
    expect(desactivado.deferUpdate).not.toHaveBeenCalled();
    const aviso = desactivado.reply.mock.calls[0][0];
    expect(aviso.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(aviso.content).toContain("El panel de avisos está deshabilitado");
    expect(aviso.content).not.toContain("/avisos");

    guildSettings.setCommandAcl(G, "avisos", { enabled: true, allowedChannels: ["otro-canal"] });
    const canal = interaccion(`perfil_ajustes_avisos_${U}_${U}`);
    await ajustes.handleButton(null, canal);
    expect(canal.reply.mock.calls[0][0].content).toContain("El panel de avisos no está permitido en este canal");

    guildSettings.setCommandAcl(G, "avisos", { enabled: true, allowedChannels: ["canal-1"] });
    const bien = interaccion(`perfil_ajustes_avisos_${U}_${U}`);
    await ajustes.handleButton(null, bien);
    expect(bien.deferUpdate).toHaveBeenCalledTimes(1);
    expect(texto(payloadEditado(bien))).toContain("de 31 encendidos");
});

test("el enlace a la privacidad de las reseñas de Plex abre la pantalla que ya existe, en privado", async () => {
    const i = interaccion(`perfil_ajustes_resenas_${U}_${U}`, {
        message: { id: nuevoId("priv"), flags: FLAG_V2 | MessageFlags.Ephemeral, interaction: { user: { id: U } } },
    });
    await ajustes.handleButton(null, i);
    expect(i.update).not.toHaveBeenCalled();
    const p = i.reply.mock.calls[0][0];
    expect(p.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(p.embeds[0].toJSON().title).toContain("Reseñas");
    expect(JSON.stringify(p.components)).toContain("plex_resenas_ocultar");
});

test("Mis ajustes siempre se abre en privado; otra persona no puede pulsar sus botones", async () => {
    // Desde un mensaje público (aunque sea un botón hacia tu ajuste), abre un mensaje nuevo privado.
    const publico = interaccion(`perfil_ajustes_${U}_${U}`, { message: mensajePublico() });
    await ajustes.handleButton(null, publico);
    expect(publico.update).not.toHaveBeenCalled();
    expect(publico.deferUpdate).not.toHaveBeenCalled();
    expect(publico.deferReply).toHaveBeenCalledWith({ flags: MessageFlags.Ephemeral, withResponse: true });
    comprobar(publico.editReply.mock.calls[0][0], "ajustes privado");
    // Desde uno privado, edita el mismo.
    const privado = interaccion(`perfil_ajustes_${U}_${U}`);
    await ajustes.handleButton(null, privado);
    expect(privado.update).not.toHaveBeenCalled();
    expect(privado.deferUpdate).toHaveBeenCalledTimes(1);
    comprobar(privado.editReply.mock.calls[0][0], "ajustes en el mismo", { edicion: true });
    // Otra persona no ve ni cambia los ajustes de U.
    for (const id of [`perfil_ajustes_${U}_${U}`, `perfil_ajustes_avisos_${U}_${U}`, `perfil_ajustes_resenas_${U}_${U}`]) {
        const ajena = interaccion(id, { user: { id: "otro", username: "otro" }, member: { id: "otro", roles: { cache: new Map() } } });
        await ajustes.handleButton(null, ajena);
        expect(ajena.reply.mock.calls[0][0].content).toMatch(/propios ajustes/);
        expect(ajena.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
        expect(ajena.update).not.toHaveBeenCalled();
        expect(ajena.deferUpdate).not.toHaveBeenCalled();
    }
});

test("el color de nombre se abre desde Mis ajustes y sigue exigiendo el nivel", async () => {
    db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, nivel) VALUES (?, ?, 49)").run(G, U);
    const sin = interaccion(`perfil_color_${U}_${U}`);
    await perfilCmd.handleButton(null, sin);
    expect(sin.deferReply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(sin.reply).not.toHaveBeenCalled();
    expect(texto(sin.editReply.mock.calls.at(-1)[0])).toContain("nivel 50");
    // El menú publicado (perfil_colorsel_*) sigue funcionando y exige el nivel.
    const menu = interaccion(`perfil_colorsel_${U}_${U}`, { values: ["Rojo"], deferUpdate: jest.fn(async () => {}) });
    await perfilCmd.handleSelect(null, menu);
    expect(menu.deferUpdate).not.toHaveBeenCalled();
    expect(menu.reply.mock.calls[0][0].content).toContain("nivel 50");
    expect(selects(buildAjustes(G, U)).length).toBeGreaterThan(0);
});
