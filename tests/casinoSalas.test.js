// 🃏 Salas de /casino (#1016): pestaña Salas en V2, apertura de bingo/póker/carreras/torneo, mensajes públicos
// de bingo y póker también desde un panel privado, permisos por sala y apertura, fallos de Discord y que
// las partidas y botones anteriores sigan funcionando. Lo mío con las estadísticas de póker.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const bingo = require("../src/systems/bingo");
const mesas = require("../src/systems/poker/mesas");
const carreras = require("../src/systems/carreras");
const torneos = require("../src/systems/torneos");
const perfilPrivado = require("../src/systems/perfilPrivado");
const { protegerPerfilPrivado } = require("../src/discord/respuestas");
const { buildSalas } = require("../src/paneles/casinoSalas");
const { buildStatsJuegos } = require("../src/paneles/juegos");
const { buildMisJugadas } = require("../src/paneles/misJugadas");
const bingoCmd = require("../src/commands/juegos/bingo");
const pokerCmd = require("../src/commands/juegos/poker");
const juegos = require("../src/commands/juegos/juegos");
const { handleSettingsModal } = require("../src/adminPanel/settings/modales");
const { createComponentRouter } = require("../src/core/componentRouter");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, titulo, ids, botones } = require("./helpers/v2");

let n = 0;
const nuevoGuild = () => `g-salas-${++n}`;
const nuevoUsuario = (prefijo, efectivo = 1000) => {
    const id = `${prefijo}-${++n}`;
    dinero.asegurarCuenta(id);
    db.prepare("UPDATE banco SET enMano = ? WHERE userId = ?").run(efectivo, id);
    return id;
};
const json = (payload) => JSON.parse(JSON.stringify(payload, (k, v) => (v && typeof v.toJSON === "function" ? v.toJSON() : v)));
const secciones = (payload) =>
    json(payload)
        .components[0].components.filter((c) => c.type === 9)
        .map((s) => ({ texto: s.components[0].content, boton: s.accessory }));

function interaccion(extra = {}) {
    const id = extra.userId || "u-salas";
    return {
        guildId: extra.guildId,
        channelId: "c-1",
        user: { id, username: id, tag: id },
        message: { id: "panel-1", interaction: { user: { id } } },
        memberPermissions: { has: () => false },
        options: { getString: () => null },
        reply: jest.fn(async () => ({ resource: { message: { id: `msg-${++n}` } } })),
        fetchReply: jest.fn(async () => ({ id: `reply-${++n}` })),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        followUp: jest.fn(async () => ({ id: `follow-${++n}` })),
        showModal: jest.fn(async () => {}),
        isFromMessage: () => true,
        ...extra,
    };
}

test("🃏 Salas sale en V2 con las cuatro salas vacías, sus botones a la derecha, separadores y las pestañas debajo", () => {
    const payload = buildSalas(nuevoGuild());
    expect(payload.flags).toBe(FLAG_V2);
    expect(payload).not.toHaveProperty("content");
    expect(payload).not.toHaveProperty("embeds");
    const cuenta = contarLimites(payload);
    expect(cuenta.componentes).toBeLessThanOrEqual(40);
    expect(cuenta.caracteres).toBeLessThanOrEqual(4000);
    expect(cuenta.caracteresEtiquetas).toBeLessThanOrEqual(4000);

    const datos = json(payload);
    const cont = datos.components[0];
    expect(cont.type).toBe(17);
    expect(cont.components[0]).toMatchObject({ type: 10, content: "## 🃏 Salas" });
    expect(cont.components.filter((c) => c.type === 14).length).toBe(5);
    expect(secciones(payload).map((s) => s.texto)).toEqual([
        "**🎱 Bingo**\nNinguna sala abierta",
        "**🃏 Póker**\nNinguna mesa abierta",
        "**🏇 Carreras**\nNo hay carreras abiertas",
        "**🏆 Torneo**\nNingún torneo en marcha",
    ]);
    expect(secciones(payload).map((s) => [s.boton.custom_id, s.boton.label])).toEqual([
        ["juegos_sala_bingo", "Abrir sala"],
        ["juegos_sala_poker", "Abrir mesa"],
        ["juegos_sala_carreras", "Apostar"],
        ["juegos_sala_torneo", "Ver"],
    ]);
    const pestanas = cont.components.at(-1).components;
    expect(pestanas.map((b) => [b.custom_id, b.label, b.style])).toEqual([
        ["juegos_casino", "🎰 Juegos", 2],
        ["juegos_salas", "🃏 Salas", 1],
        ["juegos_apuestas_laliga", "⚽ Apuestas", 2],
        ["juegos_retos", "⚔️ Retos", 2],
        ["juegos_jugadas", "📋 Lo mío", 2],
    ]);
});

test("🃏 Salas enseña el estado real de cada sala abierta", () => {
    const g = nuevoGuild();
    guildSettings.setSetting(g, "bingo.entrada", 200);
    const [b1, b2, b3] = ["b1", "b2", "b3"].map((p) => nuevoUsuario(p));
    const partida = bingo.abrir({ guildId: g, channelId: "c-b", userId: b1 }).partida;
    bingo.entrar(partida.id, b2);
    bingo.entrar(partida.id, b3);

    const [p1, p2] = ["p1", "p2"].map((p) => nuevoUsuario(p, 5000));
    const mesa = mesas.abrir({ guildId: g, channelId: "c-p", userId: p1, compra: 2000 }).mesa;
    mesas.sentarse(mesa.id, p2, 2000);

    const salida = Math.floor(Date.now() / 900000) * 900000 + 900000;
    carreras.asegurarAbierta(g, "c-car", { ahora: salida - 6 * 60000, azar: () => 0.5 });

    const [t1, t2] = ["t1", "t2"].map((p) => nuevoUsuario(p));
    const torneo = torneos.crear({ guildId: g, porId: "admin", juego: "ruleta", inscripcion: 100, empiezaEnMin: 10, horas: 1 }).torneo;
    torneos.inscribir(torneo.id, t1);
    torneos.inscribir(torneo.id, t2);
    torneos.avanzar(torneo.id, torneo.empieza);

    const datos = secciones(buildSalas(g));
    const textos = datos.map((s) => s.texto);
    expect(textos[0]).toBe("**🎱 Bingo**\nSala abierta · 3/6 · bote 600");
    expect(textos[1]).toBe("**🃏 Póker**\nMesa abierta · 2/6");
    expect(textos[2]).toMatch(/^\*\*🏇 Carreras\*\*\nLa próxima sale en \d+ min$/);
    expect(textos[3]).toBe("**🏆 Torneo**\nRuleta · en curso");
    expect(datos.map((s) => s.boton.label)).toEqual(["Entrar", "Ver mesa", "Apostar", "Ver"]);
});

test("la pestaña 🃏 Salas edita un mensaje antiguo en V2", async () => {
    const i = interaccion({ customId: "juegos_salas", guildId: nuevoGuild(), message: { embeds: [{ data: { title: "Panel viejo" } }] } });
    await juegos.handleButton(null, i);
    const payload = i.update.mock.calls[0][0];
    expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
    expect(payload.content).toBeNull();
    expect(payload.embeds).toEqual([]);
    expect(titulo(payload)).toBe("🃏 Salas");
});

test("Bingo desde Salas abre la sala en el canal, la cobra una vez y pulsar dos veces no abre otra", async () => {
    const g = nuevoGuild();
    const u = nuevoUsuario("bin-sala", 1000);
    const primero = interaccion({ customId: "juegos_sala_bingo", guildId: g, channelId: "c-bin", userId: u });
    primero.fetchReply.mockResolvedValueOnce({ id: "msg-sala-1" });
    await juegos.handleButton(null, primero);
    const enviado = primero.reply.mock.calls[0][0];
    expect(enviado.flags & FLAG_V2).toBe(FLAG_V2);
    expect(titulo(enviado)).toMatch(/^🎱 Bingo #/);
    expect(enviado.files).toHaveLength(1);
    const abierta = bingo.activa(g);
    expect(abierta).toMatchObject({ channelId: "c-bin", messageId: "msg-sala-1" });
    expect(dinero.efectivo(u)).toBe(900);

    const segundo = interaccion({ customId: "juegos_sala_bingo", guildId: g, channelId: "c-otro", userId: u });
    await juegos.handleButton(null, segundo);
    const repetida = segundo.reply.mock.calls[0][0];
    expect(repetida.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(texto(repetida)).toMatch(/Ya hay una sala abierta/);
    expect(bingo.activa(g).id).toBe(abierta.id);
    expect(dinero.efectivo(u)).toBe(900);

    // Los botones del mensaje público (sala abierta antes o ahora) siguen entrando.
    const otro = nuevoUsuario("bin-otro", 1000);
    const entrar = interaccion({ customId: `bingo_entrar_${abierta.id}`, guildId: g, channelId: "c-bin", userId: otro });
    await bingoCmd.handleButton({ channels: { fetch: jest.fn() } }, entrar);
    expect(entrar.reply.mock.calls[0][0].content).toMatch(/Dentro/);
    expect(bingo.jugadores(abierta.id)).toHaveLength(2);
    expect(dinero.efectivo(otro)).toBe(900);
});

test("Póker desde Salas pide las fichas (2.000 por defecto) y publica la mesa en el canal, también con 3.000", async () => {
    const g = nuevoGuild();
    const u = nuevoUsuario("pk-sala", 5000);
    const clic = interaccion({ customId: "juegos_sala_poker", guildId: g, channelId: "c-pk", userId: u });
    await juegos.handleButton(null, clic);
    expect(clic.showModal).toHaveBeenCalledTimes(1);
    const modal = clic.showModal.mock.calls[0][0].toJSON();
    expect(modal.custom_id).toBe("poker_modal_abrir");
    expect(modal.components[0].components[0]).toMatchObject({ custom_id: "compra", value: "2000" });

    const enviar = (compra, reply) =>
        interaccion({
            customId: "poker_modal_abrir",
            guildId: g,
            channelId: "c-pk",
            userId: u,
            fields: { getTextInputValue: () => compra },
            fetchReply: jest.fn(async () => ({ id: `msg-mesa-${++n}` })),
            ...(reply ? { reply } : {}),
        });
    const primera = enviar("3.000");
    await pokerCmd.handleModal(null, primera);
    const mensaje = primera.reply.mock.calls[0][0];
    expect(mensaje.flags & FLAG_V2).toBe(FLAG_V2);
    expect(mensaje.embeds).toBeUndefined();
    expect(titulo(mensaje)).toMatch(/^🃏 Mesa de póker #/);
    expect(mensaje.files[0].name).toBe("poker.png");
    const abierta = mesas.activa(g);
    expect(abierta).toMatchObject({ channelId: "c-pk" });
    expect(dinero.efectivo(u)).toBe(2000);

    // Enviar dos veces no abre otra mesa ni cobra dos veces.
    const repetida = enviar("3.000");
    await pokerCmd.handleModal(null, repetida);
    expect(repetida.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(repetida.reply.mock.calls[0][0].content).toMatch(/Ya hay una mesa/);
    expect(mesas.activa(g).id).toBe(abierta.id);
    expect(dinero.efectivo(u)).toBe(2000);
    expect(mesas.asientos(abierta.id)).toHaveLength(1);
});

test("con una mesa de póker abierta, Ver mesa responde en privado con el enlace sin abrir el formulario", async () => {
    const g = nuevoGuild();
    const u = nuevoUsuario("pk-ver", 5000);
    const mesa = mesas.abrir({ guildId: g, channelId: "c-mesa", userId: u, compra: 2000 }).mesa;
    mesas.guardarMensaje(mesa.id, "msg-mesa-ver");
    expect(secciones(buildSalas(g))[1].boton.label).toBe("Ver mesa");

    const i = interaccion({ customId: "juegos_sala_poker", guildId: g, channelId: "c-otro", userId: u });
    await juegos.handleButton(null, i);
    expect(i.showModal).not.toHaveBeenCalled();
    const aviso = i.reply.mock.calls[0][0];
    expect(aviso.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(aviso.content).toContain("<#c-mesa>");
    expect(aviso.content).toContain(`https://discord.com/channels/${g}/c-mesa/msg-mesa-ver`);
    expect(dinero.efectivo(u)).toBe(3000);
});

test("Póker desde Salas usa 2.000 si el campo de fichas llega vacío", async () => {
    const g = nuevoGuild();
    const u = nuevoUsuario("pk-def", 5000);
    const i = interaccion({
        customId: "poker_modal_abrir",
        guildId: g,
        channelId: "c-pk",
        userId: u,
        fields: { getTextInputValue: () => "" },
    });
    await pokerCmd.handleModal(null, i);
    expect(mesas.activa(g)).not.toBeNull();
    expect(dinero.efectivo(u)).toBe(3000);
});

test("Carreras y Torneo responden en privado en V2 con su escena", async () => {
    const g = nuevoGuild();
    const u = nuevoUsuario("salas-ct");
    const salida = Math.floor(Date.now() / 900000) * 900000 + 900000;
    const carrera = carreras.asegurarAbierta(g, "c-car", { ahora: salida - 6 * 60000, azar: () => 0.5 }).carrera;
    const verCarrera = interaccion({ customId: "juegos_sala_carreras", guildId: g, channelId: "c-1", userId: u });
    await juegos.handleButton(null, verCarrera);
    const msgCarrera = verCarrera.reply.mock.calls[0][0];
    expect(msgCarrera.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(msgCarrera.flags & FLAG_V2).toBe(FLAG_V2);
    expect(titulo(msgCarrera)).toBe(`🏇 Carrera #${carrera.id}`);
    expect(msgCarrera.files).toHaveLength(1);

    const t = torneos.crear({ guildId: g, porId: "admin", juego: "tragaperras", inscripcion: 100, empiezaEnMin: 10, horas: 1 });
    expect(t.ok).toBe(true);
    const verTorneo = interaccion({ customId: "juegos_sala_torneo", guildId: g, channelId: "c-1", userId: u });
    await juegos.handleButton(null, verTorneo);
    const msgTorneo = verTorneo.reply.mock.calls[0][0];
    expect(msgTorneo.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(msgTorneo.flags & FLAG_V2).toBe(FLAG_V2);
    expect(titulo(msgTorneo)).toMatch(/^🏆 Torneo de casino #/);
    expect(msgTorneo.files[0].name).toBe("torneo.png");
    expect(botones(msgTorneo)[0].custom_id).toBe(`torneo_inscribir_${t.torneo.id}`);
});

test("desde una sala sin dinero no se abre ni se cobra, y otra persona no puede usar el panel", async () => {
    const g = nuevoGuild();
    const sinDinero = nuevoUsuario("sin-dinero", 0);
    const bingoI = interaccion({ customId: "juegos_sala_bingo", guildId: g, channelId: "c-bin", userId: sinDinero });
    await juegos.handleButton(null, bingoI);
    expect(bingoI.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(bingoI.reply.mock.calls[0][0].content).toMatch(/Te hacen falta/);
    expect(bingo.activa(g)).toBeNull();
    expect(dinero.efectivo(sinDinero)).toBe(0);

    const pokerI = interaccion({
        customId: "poker_modal_abrir",
        guildId: g,
        channelId: "c-pk",
        userId: sinDinero,
        fields: { getTextInputValue: () => "2000" },
    });
    await pokerCmd.handleModal(null, pokerI);
    expect(pokerI.reply.mock.calls[0][0].content).toMatch(/No te llega/);
    expect(mesas.activa(g)).toBeNull();
    expect(dinero.efectivo(sinDinero)).toBe(0);

    const g2 = nuevoGuild();
    const duena = nuevoUsuario("duena", 1000);
    const intruso = nuevoUsuario("intruso", 1000);
    const ajena = interaccion({
        customId: "juegos_sala_bingo",
        guildId: g2,
        channelId: "c-bin",
        userId: intruso,
        message: { interaction: { user: { id: duena } } },
    });
    await juegos.handleButton(null, ajena);
    expect(ajena.reply.mock.calls[0][0].content).toMatch(/Solo quien usó el comando/);
    expect(bingo.activa(g2)).toBeNull();
    expect(dinero.efectivo(duena)).toBe(1000);
});

test("si Discord falla al publicar la sala de bingo o la mesa de póker, se devuelve el dinero", async () => {
    const g = nuevoGuild();
    const u = nuevoUsuario("fallo-bin", 1000);
    const bingoI = interaccion({
        customId: "juegos_sala_bingo",
        guildId: g,
        channelId: "c-bin",
        userId: u,
        reply: jest.fn(async () => {
            throw new Error("Discord caído");
        }),
    });
    await expect(juegos.handleButton(null, bingoI)).resolves.toBeUndefined();
    expect(bingo.activa(g)).toBeNull();
    expect(dinero.efectivo(u)).toBe(1000);
    expect(db.prepare("SELECT estado FROM bingo_partidas WHERE guildId = ? ORDER BY id DESC LIMIT 1").get(g).estado).toBe("cancelada");

    const g2 = nuevoGuild();
    const p = nuevoUsuario("fallo-pk", 5000);
    const pokerI = interaccion({
        customId: "poker_modal_abrir",
        guildId: g2,
        channelId: "c-pk",
        userId: p,
        fields: { getTextInputValue: () => "2000" },
        reply: jest.fn(async () => {
            throw new Error("Discord caído");
        }),
    });
    await expect(pokerCmd.handleModal(null, pokerI)).resolves.toBeUndefined();
    expect(mesas.activa(g2)).toBeNull();
    expect(dinero.efectivo(p)).toBe(5000);
});

test("Bingo y póker publican su mensaje en el canal aunque el panel se haya abierto en privado desde /perfil", async () => {
    const g = nuevoGuild();
    const u = nuevoUsuario("privada", 5000);

    const privadoBingo = `priv-panel-bingo-${++n}`;
    perfilPrivado.marcar(privadoBingo);
    const replyBingo = jest.fn(async () => ({}));
    const clicBingo = interaccion({
        customId: "juegos_sala_bingo",
        guildId: g,
        channelId: "c-priv",
        userId: u,
        message: { id: privadoBingo, flags: MessageFlags.Ephemeral, interaction: { user: { id: u } } },
        reply: replyBingo,
    });
    clicBingo.fetchReply.mockResolvedValueOnce({ id: "msg-publico-bingo" });
    protegerPerfilPrivado(clicBingo);
    await juegos.handleButton(null, clicBingo);
    const bingoPublico = replyBingo.mock.calls[0][0];
    expect(bingoPublico.flags & MessageFlags.Ephemeral).toBe(0);
    expect(bingoPublico.flags & FLAG_V2).toBe(FLAG_V2);
    expect(titulo(bingoPublico)).toMatch(/^🎱 Bingo #/);
    expect(bingo.activa(g)).toMatchObject({ messageId: "msg-publico-bingo" });
    expect(perfilPrivado.esDePerfilPrivado("msg-publico-bingo")).toBe(false);

    const privadoPoker = `priv-panel-poker-${++n}`;
    perfilPrivado.marcar(privadoPoker);
    const replyPoker = jest.fn(async () => ({}));
    const modal = interaccion({
        customId: "poker_modal_abrir",
        guildId: g,
        channelId: "c-priv",
        userId: u,
        message: { id: privadoPoker, flags: MessageFlags.Ephemeral, interaction: { user: { id: u } } },
        fields: { getTextInputValue: () => "2000" },
        reply: replyPoker,
    });
    modal.fetchReply.mockResolvedValueOnce({ id: "msg-publico-poker" });
    protegerPerfilPrivado(modal);
    await pokerCmd.handleModal(null, modal);
    const pokerPublico = replyPoker.mock.calls[0][0];
    expect(pokerPublico.flags & MessageFlags.Ephemeral).toBe(0);
    expect(pokerPublico.flags & FLAG_V2).toBe(FLAG_V2);
    expect(titulo(pokerPublico)).toMatch(/^🃏 Mesa de póker #/);
    expect(pokerPublico.files[0].name).toBe("poker.png");
    expect(mesas.activa(g)).toMatchObject({ messageId: "msg-publico-poker" });
    expect(perfilPrivado.esDePerfilPrivado("msg-publico-poker")).toBe(false);
});

test("una sala restringida a un canal o rol no se abre desde /casino, y sus botones usan la regla de la sala", async () => {
    const g = nuevoGuild();
    const u = nuevoUsuario("acl-bingo", 1000);
    guildSettings.setCommandAcl(g, "bingo", { allowedChannels: ["c-bingo"] });

    const fuera = interaccion({ customId: "juegos_sala_bingo", guildId: g, channelId: "c-otro", userId: u });
    await juegos.handleButton(null, fuera);
    const aviso = fuera.reply.mock.calls[0][0];
    expect(aviso.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(aviso.content).toMatch(/no está permitido en este canal/);
    expect(aviso.content).not.toMatch(/\/bingo/);
    expect(bingo.activa(g)).toBeNull();
    expect(dinero.efectivo(u)).toBe(1000);

    const dentro = interaccion({ customId: "juegos_sala_bingo", guildId: g, channelId: "c-bingo", userId: u });
    await juegos.handleButton(null, dentro);
    expect(bingo.activa(g)).not.toBeNull();

    const gRol = nuevoGuild();
    const p = nuevoUsuario("acl-poker", 5000);
    guildSettings.setCommandAcl(gRol, "poker", { allowedRoles: ["rol-ok"] });
    const sinRol = interaccion({
        customId: "juegos_sala_poker",
        guildId: gRol,
        channelId: "c-pk",
        userId: p,
        member: { roles: { cache: new Map([["rol-otro", {}]]) } },
    });
    await juegos.handleButton(null, sinRol);
    expect(sinRol.showModal).not.toHaveBeenCalled();
    expect(sinRol.reply.mock.calls[0][0].content).toMatch(/requiere uno de los roles permitidos/);
    const conRol = interaccion({
        customId: "juegos_sala_poker",
        guildId: gRol,
        channelId: "c-pk",
        userId: p,
        member: { roles: { cache: new Map([["rol-ok", {}]]) } },
    });
    await juegos.handleButton(null, conRol);
    expect(conRol.showModal).toHaveBeenCalled();

    // También hace falta la regla de casino.
    const gCasino = nuevoGuild();
    const c = nuevoUsuario("acl-casino", 1000);
    guildSettings.setCommandAcl(gCasino, "casino", { allowedChannels: ["c-casino"] });
    const sinCasino = interaccion({ customId: "juegos_sala_bingo", guildId: gCasino, channelId: "c-otro", userId: c });
    await juegos.handleButton(null, sinCasino);
    expect(sinCasino.reply.mock.calls[0][0].content).toMatch(/\/casino/);
    expect(bingo.activa(gCasino)).toBeNull();

    const router = createComponentRouter();
    for (const modulo of [
        require("../src/commands/juegos/bingo"),
        require("../src/commands/juegos/poker"),
        require("../src/commands/juegos/carreras"),
        require("../src/commands/juegos/torneo"),
    ])
        router.register(modulo, "salas");
    const fake = (id) => ({
        customId: id,
        isButton: () => true,
        isStringSelectMenu: () => false,
        isUserSelectMenu: () => false,
        isRoleSelectMenu: () => false,
        isChannelSelectMenu: () => false,
        isModalSubmit: () => false,
    });
    expect(router.match(fake("bingo_entrar_1")).acl).toBe("bingo");
    expect(router.match(fake("poker_sentarse_1")).acl).toBe("poker");
    expect(router.match(fake("carrera_apostar_1_0")).acl).toBe("carreras");
    expect(router.match(fake("torneo_inscribir_1")).acl).toBe("torneo");
    const miembro = { roles: { cache: new Map() } };
    expect(guildSettings.isCommandAllowed({ guildId: g, channelId: "c-otro", member: miembro }, "bingo").ok).toBe(false);
    expect(guildSettings.isCommandAllowed({ guildId: g, channelId: "c-bingo", member: miembro }, "bingo").ok).toBe(true);
});

test("el panel 🔐 ACL guarda y aplica la regla de una sala aunque su comando ya no exista", async () => {
    const g = nuevoGuild();
    const campos = {
        getTextInputValue: () => "bingo",
        getRadioGroup: () => "1",
        getSelectedChannels: () => new Map([["c-solo-bingo", {}]]),
        getSelectedRoles: () => new Map(),
    };
    const i = interaccion({
        customId: "paneladmin_cfg_acl_modal",
        guildId: g,
        memberPermissions: { has: (p) => p === "Administrator" },
        fields: campos,
    });
    await handleSettingsModal(i);
    expect(guildSettings.getCommandAcl(g, "bingo")).toMatchObject({ enabled: true, allowedChannels: ["c-solo-bingo"] });

    const u = nuevoUsuario("acl-panel", 1000);
    const fuera = interaccion({ customId: "juegos_sala_bingo", guildId: g, channelId: "c-otro", userId: u });
    await juegos.handleButton(null, fuera);
    expect(fuera.reply.mock.calls[0][0].content).toMatch(/no está permitido en este canal/);
    expect(bingo.activa(g)).toBeNull();
});

test("📋 Lo mío incluye las estadísticas de póker, y los botones antiguos de jugadas y stats llegan a Lo mío", async () => {
    const g = nuevoGuild();
    const u = nuevoUsuario("lomio", 1000);
    db.prepare(
        "INSERT INTO poker_stats (userId, manos, ganadas, fichas_ganadas) VALUES (?, 4, 3, 250) ON CONFLICT(userId) DO UPDATE SET manos = 4, ganadas = 3, fichas_ganadas = 250",
    ).run(u);
    const stats = buildStatsJuegos(u, "u-lomio");
    expect(texto(stats)).toContain("🃏 Póker");
    expect(texto(stats)).toMatch(/\*\*4\*\* manos jugadas · \*\*3\*\* ganadas \(75 %\) · \*\*250\*\* fichas ganadas/);
    const jugadas = buildMisJugadas(u, "activas");
    expect(ids(jugadas)).toContain(`misapuestas_stats_${u}`);

    const viejoStats = interaccion({ customId: "juegos_stats", guildId: g, userId: u });
    await juegos.handleButton(null, viejoStats);
    const payloadStats = viejoStats.update.mock.calls[0][0];
    expect(titulo(payloadStats)).toBe(`📊 Estadísticas de ${u}`);
    expect(texto(payloadStats)).toContain("🃏 Póker");

    const viejoJugadas = interaccion({ customId: "juegos_jugadas", guildId: g, userId: u });
    await juegos.handleButton(null, viejoJugadas);
    expect(texto(viejoJugadas.update.mock.calls[0][0])).toMatch(/Lo que tienes en juego/);
});
