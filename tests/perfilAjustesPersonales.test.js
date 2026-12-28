// #1072: presentación, cumpleaños y equipos favoritos dentro de ⚙️ Mis ajustes de /perfil. Comprueba los
// formularios, las listas, la privacidad, los botones y modales ya publicados y las claves ACL conservadas.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const guildSettings = require("../src/systems/guildSettings");
const acl = require("../src/systems/guildSettings/acl");
const presentaciones = require("../src/systems/presentaciones");
const cumpleanos = require("../src/systems/cumpleanos");
const favoritos = require("../src/systems/apuestas/favoritos");
const perfil = require("../src/paneles/perfil");
const { buildAjustes } = require("../src/paneles/perfil/ajustes");
const { buildCumpleanos } = require("../src/paneles/perfil/cumple");
const { buildEquipos } = require("../src/paneles/perfil/equipos");
const presentacion = require("../src/perfil/presentacion");
const cumple = require("../src/perfil/cumple");
const equipos = require("../src/perfil/equipos");
const ajustes = require("../src/perfil/ajustes");
const { createComponentRouter } = require("../src/core/componentRouter");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, filas, selects, botones } = require("./helpers/v2");

const G = "g-ajustes-personales";
const OTRO_G = "g-ajustes-otro";
const U = "u";
let n = 0;
const nuevoId = (prefijo) => `${prefijo}-${++n}`;

const miembro = (id, nombre = id) => ({
    id,
    displayName: nombre,
    user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => "https://cdn.example/a.png" },
});
const cache = new Map([miembro(U, "u"), miembro("otro", "otro")].map((m) => [m.id, m]));
const guild = {
    id: G,
    name: "Servidor de pruebas",
    memberCount: 2,
    members: { cache, fetch: jest.fn(async (id) => cache.get(id) || null) },
    roles: { cache: new Map(), create: jest.fn(async () => ({ setPosition: jest.fn() })) },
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
        editReply: jest.fn(async () => {}),
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: nuevoId("res") } })),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
}
const payloadEditado = (i, nombre = i.customId, edicion = true) => comprobar(i.editReply.mock.calls.at(-1)[0], nombre, { edicion });

let partidos = 0;
function partido(extra = {}) {
    const p = {
        match_id: `ap-${++partidos}`,
        home_team: "Betis",
        away_team: "Sevilla",
        start_time: new Date(Date.now() + 2 * 3600_000).toISOString(),
        estado: "abierto",
        deporte: "laliga",
        cuota_home: 2,
        cuota_draw: 3.1,
        cuota_away: 4,
        ...extra,
    };
    db.prepare(
        `INSERT INTO apuestas_partidos (match_id, home_team, away_team, start_time, estado, deporte, cuota_home, cuota_draw, cuota_away)
         VALUES (@match_id, @home_team, @away_team, @start_time, @estado, @deporte, @cuota_home, @cuota_draw, @cuota_away)`,
    ).run(p);
    return p;
}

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

beforeEach(() => {
    db.prepare("DELETE FROM presentaciones").run();
    db.prepare("DELETE FROM cumpleanos").run();
    db.prepare("DELETE FROM cumpleanos_felicitados").run();
    db.prepare("DELETE FROM equipos_favoritos").run();
    db.prepare("DELETE FROM equipos_favoritos_avisos").run();
    db.prepare("DELETE FROM apuestas_partidos").run();
    for (const clave of ["perfil", "avisos", "plex", "presentacion", "cumpleaños", "favoritos"]) {
        guildSettings.setCommandAcl(G, clave, { enabled: true, allowedChannels: [], allowedRoles: [] });
    }
});

test("⚙️ Mis ajustes trae presentación, cumpleaños y equipos en una fila propia y los resume", () => {
    partido({ home_team: "Betis" });
    favoritos.seguir(U, "Betis");
    presentaciones.guardar(U, "Betis y cine de terror");
    cumpleanos.guardar(U, G, 14, 10);
    const p = comprobar(buildAjustes(G, U), "mis ajustes");
    const lista = botones(p).map((b) => b.custom_id);
    expect(lista).toEqual(
        expect.arrayContaining([
            `perfil_ajustes_presentacion_${U}_${U}`,
            `perfil_ajustes_cumple_${U}_${U}`,
            `perfil_ajustes_equipos_${U}_${U}`,
        ]),
    );
    const fila = filas(p).find((f) => f.components.some((c) => c.custom_id === `perfil_ajustes_presentacion_${U}_${U}`));
    expect(fila.components.map((c) => c.custom_id)).toEqual([
        `perfil_ajustes_presentacion_${U}_${U}`,
        `perfil_ajustes_cumple_${U}_${U}`,
        `perfil_ajustes_equipos_${U}_${U}`,
    ]);
    expect(texto(p)).toContain("💬 **Presentación:** Betis y cine de terror");
    expect(texto(p)).toContain("🎂 **Cumpleaños:** 14 de octubre");
    expect(texto(p)).toContain("⭐ **Equipos favoritos:** 1 de 10");

    const vacio = comprobar(buildAjustes(G, "nadie"), "mis ajustes vacío");
    expect(texto(vacio)).toContain("💬 **Presentación:** sin presentación");
    expect(texto(vacio)).toContain("🎂 **Cumpleaños:** sin guardar");
    expect(texto(vacio)).toContain("⭐ **Equipos favoritos:** ninguno");
});

test("✏️ Presentación se abre desde Mis ajustes y por el botón ya publicado, solo para su dueño", async () => {
    presentaciones.guardar(U, "mi frase");
    const desdeAjustes = interaccion(`perfil_ajustes_presentacion_${U}_${U}`);
    await presentacion.handleAjustes(null, desdeAjustes);
    expect(desdeAjustes.showModal).toHaveBeenCalledTimes(1);
    const modal = desdeAjustes.showModal.mock.calls[0][0].toJSON();
    expect(modal.custom_id).toBe(`perfil_ajustes_presentacionmodal_${U}_${U}`);
    expect(modal.components[0].components[0]).toMatchObject({ custom_id: "texto", value: "mi frase", max_length: 150 });

    const publicado = interaccion(`presentacion_editar_${U}`);
    await presentacion.handleButton(null, publicado);
    expect(publicado.showModal).toHaveBeenCalledTimes(1);
    expect(publicado.showModal.mock.calls[0][0].toJSON().custom_id).toBe("presentacion_modal");

    // Dos pulsaciones seguidas abren el formulario dos veces sin tocar nada.
    const otra = interaccion(`perfil_ajustes_presentacion_${U}_${U}`);
    await presentacion.handleAjustes(null, otra);
    expect(otra.showModal).toHaveBeenCalledTimes(1);
    expect(presentaciones.obtener(U)).toBe("mi frase");

    for (const [id, metodo, modulo] of [
        [`perfil_ajustes_presentacion_${U}_${U}`, "handleAjustes", presentacion],
        [`presentacion_editar_${U}`, "handleButton", presentacion],
    ]) {
        const ajena = interaccion(id, { user: { id: "otro", username: "otro" } });
        await modulo[metodo](null, ajena);
        expect(ajena.showModal).not.toHaveBeenCalled();
        expect(ajena.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    }

    // Enviar el formulario dos veces guarda una sola presentación; sigue saliendo en 👤 Perfil.
    for (let i = 0; i < 2; i++) {
        const envio = interaccion("presentacion_modal", { fields: { getTextInputValue: () => "nueva frase" } });
        await presentacion.handleModal(null, envio);
        expect(envio.reply.mock.calls[0][0].content).toMatch(/guardada/);
    }
    expect(presentaciones.obtener(U)).toBe("nueva frase");
    const ficha = comprobar(await perfil.buildPerfil(guild, "otro", U), "perfil con presentación");
    expect(texto(ficha)).toContain("nueva frase");
});

test("la presentación conserva su clave ACL en botones y modal ya publicados y en Mis ajustes", () => {
    const router = createComponentRouter();
    for (const mod of [ajustes, presentacion]) router.register(mod, "perfil");
    for (const [tipo, customId] of [
        ["button", `perfil_ajustes_presentacion_${U}_${U}`],
        ["button", `presentacion_editar_${U}`],
        ["modal", `perfil_ajustes_presentacionmodal_${U}_${U}`],
        ["modal", "presentacion_modal"],
    ]) {
        expect(router.match(idsRouter(customId, tipo))).toMatchObject({ acl: "presentacion" });
    }
    guildSettings.setCommandAcl(G, "presentacion", { enabled: false });
    const aviso = acl.isCommandAllowed(interaccion("x"), "presentacion");
    expect(aviso.ok).toBe(false);
    expect(aviso.message).toContain("El editor de presentación está deshabilitado");
    expect(aviso.message).not.toContain("/presentacion");
});

test("guardar la presentación desde Mis ajustes repinta Mis ajustes con el aviso; desde el perfil público no se sobrescribe", async () => {
    presentaciones.guardar(U, "antes");
    const privado = interaccion(`perfil_ajustes_presentacionmodal_${U}_${U}`, {
        fields: { getTextInputValue: () => "después" },
        message: mensajePrivado(),
    });
    await presentacion.handleModalAjustes(null, privado);
    expect(privado.reply).not.toHaveBeenCalled();
    expect(privado.deferUpdate).toHaveBeenCalledTimes(1);
    const repintado = payloadEditado(privado);
    expect(texto(repintado)).toContain("💬 **Presentación:** después");
    expect(texto(repintado)).toContain("Presentación guardada");
    expect(texto(repintado)).toContain("Toca el desplegable");
    expect(presentaciones.obtener(U)).toBe("después");

    // Otra persona no puede enviar el modal de Mis ajustes ni cambiar la presentación.
    const ajena = interaccion(`perfil_ajustes_presentacionmodal_${U}_${U}`, {
        user: { id: "otro", username: "otro" },
        fields: { getTextInputValue: () => "intrusa" },
    });
    await presentacion.handleModalAjustes(null, ajena);
    expect(presentaciones.obtener(U)).toBe("después");
    expect(ajena.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);

    // El modal ya publicado desde 👤 Perfil (público) contesta en privado sin tocar el mensaje con Mis ajustes.
    const publico = interaccion("presentacion_modal", {
        fields: { getTextInputValue: () => "otra frase" },
        message: mensajePublico(),
    });
    await presentacion.handleModal(null, publico);
    expect(publico.reply.mock.calls[0][0].content).toMatch(/guardada/);
    expect(publico.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
    expect(publico.update).not.toHaveBeenCalled();
    expect(publico.deferUpdate).not.toHaveBeenCalled();
    expect(publico.editReply).not.toHaveBeenCalled();
    expect(presentaciones.obtener(U)).toBe("otra frase");
    expect(texto(comprobar(await perfil.buildPerfil(guild, U, U), "perfil con presentación"))).toContain("otra frase");
});

test("🎂 Cumpleaños: sin fecha guardada, guardar con formulario, validar y ver los próximos cinco", async () => {
    const vacio = comprobar(buildCumpleanos(G, U), "cumpleaños vacío");
    expect(texto(vacio)).toContain("todavía no lo has guardado");
    expect(texto(vacio)).toContain("nadie ha guardado su cumpleaños");
    const borrarVacio = botones(vacio).find((b) => b.custom_id === `perfil_ajustes_cumpleborrar_${U}_${U}`);
    expect(borrarVacio.disabled).toBe(true);

    const abrir = interaccion(`perfil_ajustes_cumple_${U}_${U}`);
    await cumple.handleButton(null, abrir);
    expect(abrir.deferUpdate).toHaveBeenCalledTimes(1);
    expect(texto(payloadEditado(abrir))).toContain("Tu cumpleaños");

    const fecha = interaccion(`perfil_ajustes_cumplefecha_${U}_${U}`);
    await cumple.handleButton(null, fecha);
    expect(fecha.showModal).toHaveBeenCalledTimes(1);
    const modal = fecha.showModal.mock.calls[0][0].toJSON();
    expect(modal.custom_id).toBe(`perfil_ajustes_cumplemodal_${U}_${U}`);
    expect(modal.components.map((r) => r.components[0].custom_id)).toEqual(["dia", "mes"]);

    // 29 de febrero vale (no se guarda el año); dos envíos seguidos no duplican.
    for (let i = 0; i < 2; i++) {
        const envio = interaccion(`perfil_ajustes_cumplemodal_${U}_${U}`, {
            fields: { getTextInputValue: (k) => (k === "dia" ? "29" : "2") },
        });
        await cumple.handleModal(null, envio);
        expect(envio.deferUpdate).toHaveBeenCalledTimes(1);
        const payload = payloadEditado(envio);
        expect(texto(payload)).toContain("29 de febrero");
    }
    expect(db.prepare("SELECT COUNT(*) AS n FROM cumpleanos WHERE userId = ? AND guildId = ?").get(U, G).n).toBe(1);
    expect(cumpleanos.de(U, G)).toEqual({ dia: 29, mes: 2 });
    expect(cumpleanos.de(U, OTRO_G)).toBeNull();

    // Un día o mes que no es número y una fecha imposible se rechazan sin tocar lo guardado.
    for (const [dia, mes, patron] of [
        ["aa", "10", /números/],
        ["14", "x", /números/],
        ["30", "2", /no es una fecha que exista/],
    ]) {
        const envio = interaccion(`perfil_ajustes_cumplemodal_${U}_${U}`, {
            fields: { getTextInputValue: (k) => (k === "dia" ? dia : mes) },
        });
        await cumple.handleModal(null, envio);
        expect(texto(payloadEditado(envio))).toMatch(patron);
    }
    expect(cumpleanos.de(U, G)).toEqual({ dia: 29, mes: 2 });

    // Próximos cinco del servidor (solo de este servidor) y sin pings.
    db.prepare("DELETE FROM cumpleanos").run();
    for (let i = 1; i <= 7; i++) cumpleanos.guardar(`p${i}`, G, i, 12);
    cumpleanos.guardar("ajeno", OTRO_G, 1, 1);
    const lleno = comprobar(buildCumpleanos(G, U), "cumpleaños con próximos");
    expect(texto(lleno).match(/<@p\d+>/g)).toHaveLength(5);
    expect(texto(lleno)).not.toContain("<@ajeno>");
});

test("🎂 Cumpleaños: borrar y protegerse de otra persona; conserva su clave ACL", async () => {
    cumpleanos.guardar(U, G, 14, 10);
    const borrar = interaccion(`perfil_ajustes_cumpleborrar_${U}_${U}`);
    await cumple.handleButton(null, borrar);
    expect(texto(payloadEditado(borrar))).toContain("He borrado tu cumpleaños");
    expect(cumpleanos.de(U, G)).toBeNull();

    const otraVez = interaccion(`perfil_ajustes_cumpleborrar_${U}_${U}`);
    await cumple.handleButton(null, otraVez);
    expect(texto(payloadEditado(otraVez))).toContain("No tenías ningún cumpleaños guardado");

    cumpleanos.guardar(U, G, 14, 10);
    for (const [id, metodo, fields] of [
        [`perfil_ajustes_cumple_${U}_${U}`, "handleButton", undefined],
        [`perfil_ajustes_cumplefecha_${U}_${U}`, "handleButton", undefined],
        [`perfil_ajustes_cumpleborrar_${U}_${U}`, "handleButton", undefined],
        [`perfil_ajustes_cumplemodal_${U}_${U}`, "handleModal", { dia: "1", mes: "1" }],
    ]) {
        const ajena = interaccion(id, {
            user: { id: "otro", username: "otro" },
            fields: { getTextInputValue: (k) => fields?.[k] ?? "" },
            deferUpdate: jest.fn(async () => {}),
        });
        await cumple[metodo](null, ajena);
        expect(ajena.reply.mock.calls[0][0].content).toMatch(/propios ajustes/);
        expect(ajena.deferUpdate).not.toHaveBeenCalled();
        expect(ajena.showModal).not.toHaveBeenCalled();
    }
    expect(cumpleanos.de(U, G)).toEqual({ dia: 14, mes: 10 });

    const router = createComponentRouter();
    for (const mod of [ajustes, cumple]) router.register(mod, "perfil");
    expect(router.match(idsRouter(`perfil_ajustes_cumple_${U}_${U}`, "button"))).toMatchObject({ acl: "cumpleaños" });
    expect(router.match(idsRouter(`perfil_ajustes_cumplemodal_${U}_${U}`, "modal"))).toMatchObject({ acl: "cumpleaños" });
    guildSettings.setCommandAcl(G, "cumpleaños", { enabled: false });
    const aviso = acl.isCommandAllowed(interaccion("x"), "cumpleaños");
    expect(aviso.message).toContain("El panel de cumpleaños está deshabilitado");
    expect(aviso.message).not.toContain("/cumpleaños");
});

test("⭐ Equipos: sin equipos, buscar, elegir de la lista, repetido y sin resultados", async () => {
    partido({ home_team: "Betis", away_team: "Sevilla" });
    const vacio = comprobar(buildEquipos(U), "equipos vacío");
    expect(texto(vacio)).toContain("Todavía no sigues a ningún equipo");
    expect(selects(vacio).some((s) => s.custom_id.startsWith("perfil_ajustes_equipodejar_"))).toBe(false);
    expect(ids(vacio)).toContain(`perfil_ajustes_equiposseguir_${U}_${U}`);

    const abrir = interaccion(`perfil_ajustes_equipos_${U}_${U}`);
    await equipos.handleButton(null, abrir);
    expect(texto(payloadEditado(abrir))).toContain("Todavía no sigues a ningún equipo");

    const seguir = interaccion(`perfil_ajustes_equiposseguir_${U}_${U}`);
    await equipos.handleButton(null, seguir);
    expect(seguir.showModal).toHaveBeenCalledTimes(1);
    expect(seguir.showModal.mock.calls[0][0].toJSON().custom_id).toBe(`perfil_ajustes_equipomodal_${U}_${U}`);

    const buscar = interaccion(`perfil_ajustes_equipomodal_${U}_${U}`, {
        fields: { getTextInputValue: () => "bet" },
    });
    await equipos.handleModal(null, buscar);
    const resultados = payloadEditado(buscar);
    expect(texto(resultados)).toContain("Resultados para «bet»");
    const menu = selects(resultados).find((s) => s.custom_id === `perfil_ajustes_equipoelegir_${U}_${U}`);
    expect(menu.options.map((o) => o.value)).toEqual(["Betis"]);

    // Elegir dos veces el mismo equipo lo deja una sola vez y la segunda avisa.
    const elegir = interaccion(`perfil_ajustes_equipoelegir_${U}_${U}`, { values: ["Betis"] });
    await equipos.handleSelect(null, elegir);
    expect(texto(payloadEditado(elegir))).toMatch(/Sigues a \*\*Betis\*\*/);
    expect(equiposSeguidos()).toEqual(["Betis"]);
    const repetido = interaccion(`perfil_ajustes_equipoelegir_${U}_${U}`, { values: ["Betis"] });
    await equipos.handleSelect(null, repetido);
    expect(texto(payloadEditado(repetido))).toMatch(/Ya sigues a \*\*Betis\*\*/);
    expect(equiposSeguidos()).toEqual(["Betis"]);
    const conEquipo = payloadEditado(repetido);
    expect(texto(conEquipo)).toContain("Betis vs Sevilla");
    expect(texto(conEquipo)).toContain("1 2.00 · X 3.10 · 2 4.00");

    const sinResultados = interaccion(`perfil_ajustes_equipomodal_${U}_${U}`, {
        fields: { getTextInputValue: () => "equipo que no existe" },
    });
    await equipos.handleModal(null, sinResultados);
    expect(texto(payloadEditado(sinResultados))).toContain("No encuentro ningún equipo");

    const enBlanco = interaccion(`perfil_ajustes_equipomodal_${U}_${U}`, { fields: { getTextInputValue: () => "  " } });
    await equipos.handleModal(null, enBlanco);
    expect(texto(payloadEditado(enBlanco))).toContain("Escribe el nombre de un equipo");
});

function equiposSeguidos() {
    return favoritos.seguidos(U).map((e) => e.equipo);
}

test("⭐ Equipos: máximo de 10, búsqueda con más resultados de los que caben y dejar de seguir", async () => {
    for (let i = 0; i < 30; i++) {
        partido({
            home_team: `Equipo ${String(i).padStart(2, "0")}`,
            away_team: `Rival ${String(i).padStart(2, "0")}`,
        });
    }
    const buscar = interaccion(`perfil_ajustes_equipomodal_${U}_${U}`, {
        fields: { getTextInputValue: () => "equipo" },
    });
    await equipos.handleModal(null, buscar);
    const resultados = payloadEditado(buscar);
    const menu = selects(resultados).find((s) => s.custom_id === `perfil_ajustes_equipoelegir_${U}_${U}`);
    expect(menu.options).toHaveLength(25);
    expect(texto(resultados)).toContain("como mucho 25 equipos");

    for (let i = 0; i < 10; i++) favoritos.seguir(U, `Equipo ${String(i).padStart(2, "0")}`);
    const lleno = comprobar(buildEquipos(U), "equipos llenos");
    expect(texto(lleno)).toContain("10/10");
    const dejarMenu = selects(lleno).find((s) => s.custom_id === `perfil_ajustes_equipodejar_${U}_${U}`);
    expect(dejarMenu.options).toHaveLength(10);

    const undecimo = interaccion(`perfil_ajustes_equipoelegir_${U}_${U}`, { values: ["Equipo 10"] });
    await equipos.handleSelect(null, undecimo);
    const aviso = texto(payloadEditado(undecimo));
    expect(aviso).toMatch(/Ya sigues a 10 equipos, el máximo/);
    expect(aviso).toContain("/perfil");
    expect(aviso).not.toContain("/favoritos");
    expect(equiposSeguidos()).toHaveLength(10);

    const dejar = interaccion(`perfil_ajustes_equipodejar_${U}_${U}`, { values: ["Equipo 00"] });
    await equipos.handleSelect(null, dejar);
    expect(texto(payloadEditado(dejar))).toMatch(/Ya no sigues a \*\*Equipo 00\*\*/);
    expect(equiposSeguidos()).toHaveLength(9);
    const otraVez = interaccion(`perfil_ajustes_equipodejar_${U}_${U}`, { values: ["Equipo 00"] });
    await equipos.handleSelect(null, otraVez);
    expect(texto(payloadEditado(otraVez))).toContain("No encuentro ningún equipo");
    expect(equiposSeguidos()).toHaveLength(9);
});

test("⭐ Equipos: otra persona no toca nada, la fuente sin partidos no rompe y conserva su ACL", async () => {
    partido({ home_team: "Betis" });
    favoritos.seguir(U, "Betis");
    for (const [id, metodo, extra] of [
        [`perfil_ajustes_equipos_${U}_${U}`, "handleButton", {}],
        [`perfil_ajustes_equiposseguir_${U}_${U}`, "handleButton", {}],
        [`perfil_ajustes_equipomodal_${U}_${U}`, "handleModal", { fields: { getTextInputValue: () => "Betis" } }],
        [`perfil_ajustes_equipoelegir_${U}_${U}`, "handleSelect", { values: ["Betis"] }],
        [`perfil_ajustes_equipodejar_${U}_${U}`, "handleSelect", { values: ["Betis"] }],
    ]) {
        const ajena = interaccion(id, {
            user: { id: "otro", username: "otro" },
            deferUpdate: jest.fn(async () => {}),
            ...extra,
        });
        await equipos[metodo](null, ajena);
        expect(ajena.reply.mock.calls[0][0].content).toMatch(/propios ajustes/);
        expect(ajena.deferUpdate).not.toHaveBeenCalled();
        expect(ajena.showModal).not.toHaveBeenCalled();
    }
    expect(equiposSeguidos()).toEqual(["Betis"]);

    // Sin partidos en la base (fuente sin responder o vacía): la pantalla y la búsqueda no fallan.
    db.prepare("DELETE FROM apuestas_partidos").run();
    const sinPartidos = comprobar(buildEquipos(U), "equipos sin partidos");
    expect(texto(sinPartidos)).toContain("Ninguno de tus equipos tiene un partido abierto ahora mismo");
    const buscar = interaccion(`perfil_ajustes_equipomodal_${U}_${U}`, {
        fields: { getTextInputValue: () => "betis" },
    });
    await equipos.handleModal(null, buscar);
    expect(texto(payloadEditado(buscar))).toContain("No encuentro ningún equipo");

    const router = createComponentRouter();
    for (const mod of [ajustes, equipos]) router.register(mod, "perfil");
    expect(router.match(idsRouter(`perfil_ajustes_equipos_${U}_${U}`, "button"))).toMatchObject({ acl: "favoritos" });
    expect(router.match(idsRouter(`perfil_ajustes_equipoelegir_${U}_${U}`, "stringSelect"))).toMatchObject({ acl: "favoritos" });
    expect(router.match(idsRouter(`perfil_ajustes_equipomodal_${U}_${U}`, "modal"))).toMatchObject({ acl: "favoritos" });
    guildSettings.setCommandAcl(G, "favoritos", { enabled: false });
    const aviso = acl.isCommandAllowed(interaccion("x"), "favoritos");
    expect(aviso.message).toContain("El panel de equipos favoritos está deshabilitado");
    expect(aviso.message).not.toContain("/favoritos");
});

test("lo guardado antes del cambio se sigue viendo en Mis ajustes y en sus pantallas", () => {
    db.prepare("INSERT INTO presentaciones (userId, texto, actualizado_en) VALUES (?, ?, ?)").run(U, "de antes", Date.now());
    db.prepare("INSERT INTO cumpleanos (userId, guildId, dia, mes) VALUES (?, ?, ?, ?)").run(U, G, 29, 2);
    db.prepare("INSERT INTO equipos_favoritos (userId, equipo_key, equipo, creado_en) VALUES (?, ?, ?, ?)").run(
        U,
        "betis",
        "Betis",
        Date.now(),
    );
    partido({ home_team: "Betis" });
    expect(texto(buildAjustes(G, U))).toContain("de antes");
    expect(texto(buildAjustes(G, U))).toContain("29 de febrero");
    expect(texto(buildAjustes(G, U))).toContain("1 de 10");
    expect(texto(buildCumpleanos(G, U))).toContain("29 de febrero");
    expect(texto(buildEquipos(U))).toContain("Betis");
});
