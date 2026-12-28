// #1071: todas las pantallas de /perfil en Components V2 (sin embeds ni content), con los límites de Discord
// (40 componentes y 4.000 caracteres), allowedMentions vacío, botones antiguos compatibles y defer antes del trabajo lento.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const xp = require("../src/systems/xpSystem");
const achievements = require("../src/systems/achievementsSystem");
const plexLinks = require("../src/systems/plexLinks");
const guildSettings = require("../src/systems/guildSettings");
const vitrina = require("../src/systems/logros/vitrina");
const presentaciones = require("../src/systems/presentaciones");
const perfil = require("../src/paneles/perfil");
const perfilCmd = require("../src/commands/progresion/perfil");
const economia = require("../src/paneles/economia");
const compararPanel = require("../src/paneles/perfil/comparar");
const compararLogrosPanel = require("../src/paneles/perfil/compararLogros");
const vitrinaPanel = require("../src/paneles/perfil/vitrina");
const encargosPanel = require("../src/paneles/encargos");
const limitePanel = require("../src/paneles/limitePerdidas");
const negociosPanel = require("../src/paneles/negocios");
const seguroPanel = require("../src/paneles/seguroAntirrobo");
const depositoPanel = require("../src/paneles/deposito");
const rankings = require("../src/paneles/perfil/rankings");
const perfilDinero = require("../src/perfil/dinero");
const privacidad = require("../src/systems/privacidadEconomia");
const encargosBotones = require("../src/perfil/encargos");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, filas, selects, botones } = require("./helpers/v2");

let n = 0;
const nuevo = (prefijo) => `${prefijo}-${++n}`;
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
        iconURL: () => "https://cdn.example/icono.png",
    };
}
const G = "g-perfil-v2";

function comprobar(payload, nombre, { edicion = false } = {}) {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
    if (edicion) {
        expect({ nombre, content: payload.content }).toEqual({ nombre, content: null });
        expect({ nombre, embeds: payload.embeds }).toEqual({ nombre, embeds: [] });
        expect({ nombre, attachments: payload.attachments }).toEqual({ nombre, attachments: [] });
    } else {
        expect({ nombre, embeds: "embeds" in payload }).toEqual({ nombre, embeds: false });
        expect({ nombre, content: "content" in payload }).toEqual({ nombre, content: false });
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

function persona(id) {
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = 2500, saldo = 4000, negro = 100 WHERE userId = ?").run(id);
    db.prepare(
        `INSERT INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos, streak_dias, streak_max)
         VALUES (?, ?, 250, 5000, 10, 7200, 4, 9)
         ON CONFLICT(guildId, userId) DO UPDATE SET xp = excluded.xp, xp_total = excluded.xp_total, nivel = excluded.nivel,
           voz_segundos = excluded.voz_segundos, streak_dias = excluded.streak_dias, streak_max = excluded.streak_max`,
    ).run(G, id);
    return id;
}

beforeEach(() => {
    guildSettings.setSetting(G, "logros.enabled", true);
});

test("todas las pantallas de /perfil salen en V2, sin embeds ni content y con allowedMentions vacío", async () => {
    persona("u");
    persona("otro");
    const g = guildDe(G, [miembro("u"), miembro("otro")]);
    db.prepare(
        "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, 'u', 'primer_mensaje', 1, ?)",
    ).run(G, Date.now());
    vitrina.fijar(G, "u", ["primer_mensaje"]);

    const pantallas = [
        ["perfil propio", await perfil.buildPerfil(g, "u", "u")],
        ["perfil ajeno", await perfil.buildPerfil(g, "u", "otro")],
        ["economía", await economia.buildEconomia({ viewerId: "u", nombre: "u", guildId: G })],
        ["economía ajena", await economia.buildEconomia({ viewerId: "u", targetId: "otro", nombre: "otro", guildId: G })],
        ["movimientos", economia.buildMovimientos("u", "u")],
        ["transferir", economia.buildElegirDestinatario("u")],
        ["logros", perfil.buildLogros(G, "u", "u")],
        ["vitrina", vitrinaPanel.pantalla(G, "u", "u")],
        ["comparar", await compararPanel.buildComparar(g, "u", "u", "otro")],
        ["elegir comparación", compararPanel.pantallaElegir("u", "u")],
        ["comparar logros", await compararLogrosPanel.buildCompararLogros(g, "u", "u", "otro", "a", 0)],
        ["plex", perfil.buildPlex(g, "u", "u")],
        ["recompensas", perfil.buildRecompensas(g, "u", "u")],
        ["encargos", encargosPanel.pantallaEncargos(G, "u")],
        ["límite", limitePanel.buildLimite("u")],
        ["negocios", negociosPanel.buildNegocios("u")],
        ["seguro", seguroPanel.buildSeguro("u", G)],
        ["depósito", depositoPanel.buildDeposito("u", G)],
        ["confirmar depósito", depositoPanel.buildConfirmar("u", G)],
    ];
    for (const tipo of Object.keys(rankings.RANKINGS)) pantallas.push([`ranking ${tipo}`, await rankings.buildRankings(g, "u", "u", tipo)]);
    for (const [nombre, payload] of pantallas) comprobar(payload, nombre);
});

test("el caso más largo (logros, movimientos, perfil y comparación) cabe en 40 componentes y 4.000 caracteres", async () => {
    const id = persona("lleno");
    const otro = persona("lleno2");
    const largos = [miembro(id, "UnNombreDeUsuarioLarguísimoDePrueba"), miembro(otro, "OtroNombreDeUsuarioLarguísimo")];
    const g = guildDe(G, largos);
    presentaciones.guardar(id, "Vengo por el casino y me quedo por los sonidos. ".repeat(4).slice(0, 150));
    guildSettings.setSetting(G, "plex.importacion_pct", 50);
    plexLinks.setLink(G, id, "tautulli-lleno", "lleno");
    const insertarLogro = db.prepare(
        "INSERT OR REPLACE INTO achievements_progress (guildId, userId, achievementId, progress, completedAt, importado) VALUES (?, ?, ?, 10, ?, 1)",
    );
    for (const a of achievements.CATALOG) insertarLogro.run(G, id, a.id, Date.now());
    vitrina.fijar(G, id, ["primer_mensaje", "charlatan_100", "veterano_1000"]);
    const dia = db.prepare("INSERT OR REPLACE INTO xp_diaria (guildId, userId, dia, xp, mensajes) VALUES (?, ?, ?, ?, 5)");
    for (let i = 0; i < 30; i++) {
        const fecha = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
        dia.run(G, id, fecha, 100 + i * 17);
    }
    const hist = db.prepare("INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, ?, ?, 'otro')");
    for (let i = 0; i < 15; i++) hist.run(id, new Date().toISOString(), `Movimiento larguísimo de prueba ${i} ${"x".repeat(220)}`, 123 + i);
    for (let i = 0; i < 4; i++) {
        db.prepare("INSERT INTO xp_level_history (guildId, userId, nivel, createdAt) VALUES (?, ?, ?, ?)").run(
            G,
            id,
            10 - i,
            Date.now() - i * 86400000,
        );
    }
    db.prepare(
        "INSERT INTO cripto_carteras (userId, cripto, cantidad) VALUES (?, 'TTCL', 12.5) ON CONFLICT(userId, cripto) DO UPDATE SET cantidad = 12.5",
    ).run(id);
    const usuario = await xp.getProfile(G, id);
    expect(usuario).toBeTruthy();

    const pantallas = [
        ["perfil lleno", await perfil.buildPerfil(g, id, id)],
        ["perfil lleno ajeno", await perfil.buildPerfil(g, otro, id)],
        ["logros llenos", perfil.buildLogros(G, id, id, 0, true)],
        ["logros secretos", perfil.buildLogros(G, id, id, 1, true)],
        ["logros plex", perfil.buildLogros(G, id, id, 0, true, "cat-plex")],
        ["vitrina llena", vitrinaPanel.pantalla(G, id, id)],
        ["movimientos llenos", economia.buildMovimientos(id, id)],
        ["economía llena", await economia.buildEconomia({ viewerId: id, nombre: "UnNombreDeUsuarioLarguísimoDePrueba", guildId: G })],
        ["comparar lleno", await compararPanel.buildComparar(g, id, id, otro)],
    ];
    for (const [nombre, payload] of pantallas) comprobar(payload, nombre);
});

test("los botones y menús de mensajes antiguos en embed siguen funcionando y se convierten en V2", async () => {
    persona("u");
    const interaccion = (extra) => ({
        guild: guildDe(G, [miembro("u")]),
        guildId: G,
        user: { id: "u", username: "u", tag: "u" },
        message: { id: nuevo("viejo"), embeds: [{ data: { title: "Viejo" } }], interaction: { user: { id: "u" } } },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    });
    for (const [customId, titulo] of [
        [`perfil_eco_u_u`, "Patrimonio neto"],
        [`perfil_logros_u_u_0_0`, "Completados"],
        [`nivel_profile_u_u`, "Racha"],
        [`nivel_eco_u_u`, "Patrimonio neto"],
        [`perfil_top_u_0`, "Página 1"],
    ]) {
        const i = interaccion({ customId });
        await perfilCmd.handleButton(null, i);
        expect(i.update).toHaveBeenCalledTimes(1);
        const payload = comprobar(i.update.mock.calls[0][0], customId, { edicion: true });
        expect(texto(payload)).toContain(titulo);
    }
    for (const customId of ["perfil_reclamar_u_u", "logros_reclamar"]) {
        const i = interaccion({ customId, values: ["primer_mensaje"] });
        await perfilCmd.handleSelect(null, i);
        const payload = comprobar(i.update.mock.calls[0][0], customId, { edicion: true });
        expect(texto(payload)).toContain("Los premios de los logros ya se cobran solos");
    }
});

test("◀ Economía de encargos y límite funciona desde sus pantallas V2 y desde un mensaje antiguo", async () => {
    persona("u");
    const g = guildDe(G, [miembro("u")]);
    const encargos = comprobar(encargosPanel.pantallaEncargos(G, "u"), "encargos");
    const limite = comprobar(limitePanel.buildLimite("u"), "límite");
    for (const payload of [encargos, limite]) {
        const i = {
            customId: "perfil_eco_u_u",
            guild: g,
            guildId: G,
            user: { id: "u", username: "u", tag: "u" },
            message: { id: nuevo("msg"), flags: FLAG_V2, interaction: { user: { id: "u" } }, components: payload.components },
            reply: jest.fn(async () => {}),
            deferUpdate: jest.fn(async () => {}),
            editReply: jest.fn(async () => {}),
        };
        await perfilCmd.handleButton(null, i);
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        const salida = comprobar(i.editReply.mock.calls[0][0], "volver a Economía", { edicion: true });
        expect(texto(salida)).toContain("Patrimonio neto");
    }
    const viejo = {
        customId: "perfil_eco_u_u",
        guild: g,
        guildId: G,
        user: { id: "u", username: "u", tag: "u" },
        message: { id: nuevo("viejo"), embeds: [{}], interaction: { user: { id: "u" } } },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
    };
    await perfilCmd.handleButton(null, viejo);
    comprobar(viejo.update.mock.calls[0][0], "economía desde embed", { edicion: true });
});

test("quien no abrió el panel no puede pulsar botones, menús, modales ni los de dinero", async () => {
    persona("u");
    const aviso = (reply) => {
        const p = reply.mock.calls[0][0];
        expect(p.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
        expect(p.content).toMatch(/⛔|no es tuyo/);
        expect(p.allowedMentions).toEqual({ parse: [] });
    };
    const g = guildDe(G, [miembro("u"), miembro("otro")]);
    const base = (extra) => ({
        guild: g,
        guildId: G,
        user: { id: "otro", username: "otro", tag: "otro" },
        client: { users: { fetch: async (id) => ({ id, username: id }) } },
        message: { id: nuevo("msg"), flags: FLAG_V2, interaction: { user: { id: "u" } } },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    });
    const boton = base({ customId: "perfil_eco_u_u" });
    await perfilCmd.handleButton(null, boton);
    aviso(boton.reply);
    expect(boton.update).not.toHaveBeenCalled();

    const menu = base({ customId: "perfil_ranksel_u_u", values: ["nivel"] });
    await perfilCmd.handleSelect(null, menu);
    aviso(menu.reply);
    expect(menu.update).not.toHaveBeenCalled();

    const modal = base({ customId: "perfil_modalpagina_u_u_0", fields: { getTextInputValue: () => "1" } });
    await perfilCmd.handleModal(null, modal);
    aviso(modal.reply);

    const dineroBtn = base({ customId: "dinero_ingresar" });
    await perfilDinero.handleButton(null, dineroBtn);
    aviso(dineroBtn.reply);
    expect(dineroBtn.showModal).not.toHaveBeenCalled();

    const dineroSel = base({ customId: "dinero_filtro_u", values: ["casino"] });
    await perfilDinero.handleSelect(null, dineroSel);
    aviso(dineroSel.reply);
    expect(dineroSel.update).not.toHaveBeenCalled();

    const encargo = base({ customId: "encargos_ver" });
    await encargosBotones.handleButton(null, encargo);
    aviso(encargo.reply);
    expect(encargo.update).not.toHaveBeenCalled();
});

test("se difiere la respuesta antes del trabajo lento (perfil, navegación y transferencia)", async () => {
    persona("u");
    persona("otro");
    let diferido = false;
    const g = guildDe(G, []);
    g.members.fetch = jest.fn(async (userId) => {
        expect(diferido).toBe(true);
        return g.members.cache.get(userId) || null;
    });
    const idResp = nuevo("resp");
    const i = {
        guild: g,
        guildId: G,
        user: { id: "u", username: "u", tag: "u" },
        options: { getUser: () => null, getString: () => "perfil", getBoolean: () => false },
        deferReply: jest.fn(async () => {
            diferido = true;
            return { interaction: { responseMessageId: idResp } };
        }),
        editReply: jest.fn(async () => ({ id: idResp })),
        reply: jest.fn(async () => {}),
    };
    await perfilCmd.run(null, i);
    expect(i.deferReply).toHaveBeenCalledTimes(1);
    expect(i.reply).not.toHaveBeenCalled();
    const perfilPayload = comprobar(i.editReply.mock.calls[0][0], "perfil diferido");

    let diferidoEdicion = false;
    let fetchTrasDeferir = false;
    g.members.fetch = jest.fn(async (userId) => {
        fetchTrasDeferir = diferidoEdicion;
        return g.members.cache.get(userId) || null;
    });
    const edicion = {
        customId: "perfil_eco_u_otro",
        guild: g,
        guildId: G,
        user: { id: "u", username: "u", tag: "u" },
        message: { id: nuevo("msg"), flags: FLAG_V2, interaction: { user: { id: "u" } } },
        reply: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {
            diferidoEdicion = true;
        }),
        editReply: jest.fn(async () => {}),
    };
    await perfilCmd.handleButton(null, edicion);
    expect(edicion.deferUpdate).toHaveBeenCalledTimes(1);
    expect(fetchTrasDeferir).toBe(true);
    expect(edicion.reply).not.toHaveBeenCalled();
    comprobar(edicion.editReply.mock.calls[0][0], "economía ajena diferida", { edicion: true });
    expect(perfilPayload.flags & MessageFlags.Ephemeral).toBe(0);

    let transferDiferido = false;
    const destino = persona("destino-transfer");
    const cliente = {
        users: {
            fetch: jest.fn(async (id) => {
                expect(transferDiferido).toBe(true);
                return { id, username: id };
            }),
        },
    };
    const modal = {
        customId: `dinero_modal_transferir_${destino}`,
        guildId: G,
        user: { id: "u", username: "u", tag: "u" },
        client: cliente,
        message: { id: nuevo("msg"), flags: FLAG_V2, interaction: { user: { id: "u" } } },
        isFromMessage: () => true,
        fields: { getStringSelectValues: () => null, getTextInputValue: () => "100" },
        reply: jest.fn(async () => {}),
        followUp: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {
            transferDiferido = true;
        }),
        editReply: jest.fn(async () => {}),
    };
    await perfilDinero.handleModal(null, modal);
    expect(modal.deferUpdate).toHaveBeenCalledTimes(1);
    expect(modal.editReply).toHaveBeenCalledTimes(1);
    comprobar(modal.editReply.mock.calls[0][0], "economía tras transferir", { edicion: true });
    expect(dinero.efectivo(destino)).toBe(2600);
});

test("datos a medias: un perfil sin datos, sin Plex vinculado y con la economía oculta no rompe ninguna pantalla", async () => {
    const g = guildDe(G, []);
    const sinDatos = "reescribe-sin-datos";
    const pantallas = [
        await perfil.buildPerfil(g, sinDatos, sinDatos),
        await economia.buildEconomia({ viewerId: sinDatos, nombre: sinDatos, guildId: G }),
        perfil.buildLogros(G, sinDatos, sinDatos),
        perfil.buildPlex(g, sinDatos, sinDatos),
        perfil.buildRecompensas(g, sinDatos, sinDatos),
        await perfil.buildRankings(g, sinDatos, sinDatos, "nivel"),
        await perfil.buildRankings(g, sinDatos, sinDatos, "plex"),
        encargosPanel.pantallaEncargos(G, sinDatos),
        limitePanel.buildLimite(sinDatos),
        negociosPanel.buildNegocios(sinDatos),
        seguroPanel.buildSeguro(sinDatos, G),
        depositoPanel.buildDeposito(sinDatos, G),
    ];
    for (const [i, payload] of pantallas.entries()) comprobar(payload, `sin datos ${i}`);
});

test("las pantallas privadas de Color y Comparar y la economía oculta también salen en V2", async () => {
    persona("u");
    db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, nivel) VALUES (?, 'u', 50)").run(G);
    const g = guildDe(G, [miembro("u")]);
    const color = {
        customId: "perfil_color_u_u",
        guild: g,
        guildId: G,
        user: { id: "u", username: "u", tag: "u" },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
    };
    await perfilCmd.handleButton(null, color);
    expect(color.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    const pantallaColor = comprobar(color.reply.mock.calls[0][0], "color");
    expect(selects(pantallaColor)[0].options.length).toBeGreaterThan(1);

    const comparar = {
        customId: "perfil_comparar_u_u",
        guild: g,
        guildId: G,
        user: { id: "u", username: "u", tag: "u" },
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
    };
    await perfilCmd.handleButton(null, comparar);
    expect(comparar.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    const pantallaComparar = comprobar(comparar.reply.mock.calls[0][0], "elegir con quién comparar");
    expect(selects(pantallaComparar)[0].custom_id).toBe("perfil_compararsel_u_u");

    privacidad.fijar("oculto", true);
    const oculta = comprobar(
        await economia.buildEconomia({ viewerId: "u", targetId: "oculto", nombre: "oculto", guildId: G }),
        "economía oculta",
    );
    expect(texto(oculta)).toMatch(/ha ocultado su economía/);
    expect(botones(oculta).some((b) => b.custom_id.startsWith("dinero_"))).toBe(false);
});
