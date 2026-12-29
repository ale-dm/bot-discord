// #1261: el desplegable Más de /perfil en filas y secciones (Mis ajustes, Avisos por DM, Pendiente, Equipos,
// Cumpleaños, Color y Tarjeta). BD en memoria, sin Discord ni servicios reales.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const guildSettings = require("../src/systems/guildSettings");
const avisosDm = require("../src/systems/avisosDm");
const avisoDomingo = require("../src/systems/clasificacion/avisoDomingo");
const privacidad = require("../src/systems/privacidadEconomia");
const plexTrofeos = require("../src/systems/plexTrofeos");
const xp = require("../src/systems/xpSystem");
const presentaciones = require("../src/systems/presentaciones");
const cumpleanos = require("../src/systems/cumpleanos");
const favoritos = require("../src/systems/apuestas/favoritos");
const { buildAjustes } = require("../src/paneles/perfil/ajustes");
const { buildAvisos } = require("../src/paneles/avisos");
const { buildPendiente } = require("../src/paneles/perfil/pendiente");
const { buildEquipos, buildResultadosEquipos } = require("../src/paneles/perfil/equipos");
const { buildCumpleanos } = require("../src/paneles/perfil/cumple");
const { pantallaMenu, construirPrevia } = require("../src/paneles/perfil/tarjeta");
const perfil = require("../src/paneles/perfil");
const perfilCmd = require("../src/commands/progresion/perfil");
const ajustes = require("../src/perfil/ajustes");
const avisosBotones = require("../src/perfil/avisos");
const equipos = require("../src/perfil/equipos");
const cumple = require("../src/perfil/cumple");
const presentacion = require("../src/perfil/presentacion");
const { FLAG_V2 } = require("../src/paneles/v2");
const { contarLimites } = require("./helpers/limitesV2");
const { texto, ids, filas, selects, botones } = require("./helpers/v2");

const G = "g-perfil-mas";
const U = "u";
let n = 0;
const nuevoId = (prefijo) => `${prefijo}-${++n}`;
const miembro = (id, nombre = id) => ({
    id,
    displayName: nombre,
    user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => null },
});
const cache = new Map([miembro(U, "u"), miembro("otro", "otro")].map((m) => [m.id, m]));
const guild = {
    id: G,
    name: "Servidor de pruebas",
    memberCount: 2,
    members: { cache, fetch: jest.fn(async (id) => cache.get(id) || null) },
    roles: { cache: new Map() },
    iconURL: () => "https://cdn.example/icono.png",
};
const mensajePrivado = (userId = U) => ({
    id: nuevoId("privado"),
    flags: FLAG_V2 | MessageFlags.Ephemeral,
    interaction: { user: { id: userId } },
    components: [],
});

function interaccion(customId, extra = {}) {
    const usuario = extra.user || { id: U, username: "u", tag: "u" };
    return {
        customId,
        guild,
        guildId: G,
        channelId: "canal-1",
        user: usuario,
        member: { id: usuario.id, roles: { cache: new Map() }, permissions: { has: () => false } },
        client: { users: { fetch: jest.fn(async (id) => ({ id, username: id })) } },
        message: mensajePrivado(usuario.id),
        fields: { getTextInputValue: () => "" },
        reply: jest.fn(async () => ({ resource: { message: { id: nuevoId("res") } } })),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => ({ id: nuevoId("res") })),
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: nuevoId("res") } })),
        followUp: jest.fn(async () => {}),
        showModal: jest.fn(async () => {}),
        ...extra,
    };
}

function comprobar(payload, nombre) {
    expect({ nombre, v2: payload.flags & FLAG_V2 }).toEqual({ nombre, v2: FLAG_V2 });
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

function partido(extra = {}) {
    const p = {
        match_id: `pm-${++n}`,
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

beforeEach(() => {
    db.prepare("DELETE FROM preferencias_dm WHERE userId = ?").run(U);
    db.prepare("DELETE FROM presentaciones WHERE userId = ?").run(U);
    db.prepare("DELETE FROM cumpleanos WHERE guildId = ?").run(G);
    db.prepare("DELETE FROM equipos_favoritos WHERE userId = ?").run(U);
    db.prepare("DELETE FROM equipos_favoritos_avisos").run();
    db.prepare("DELETE FROM apuestas_partidos").run();
    db.prepare("DELETE FROM perfil_tarjeta WHERE guildId = ?").run(G);
    dinero.asegurarCuenta(U);
    avisosDm.fijarNoMolestar(U, false);
    avisoDomingo.fijar(G, U, false);
    xp.setAnunciosOff(G, U, false);
    privacidad.fijar(U, false);
    plexTrofeos.setOculto(G, U, false);
    for (const clave of ["perfil", "avisos", "plex", "presentacion", "cumpleaños", "favoritos"]) {
        guildSettings.setCommandAcl(G, clave, { enabled: true, allowedChannels: [], allowedRoles: [] });
    }
});

test("⚙️ Mis ajustes es una portada con dos secciones que se abren y vuelven; los interruptores siguen dentro", async () => {
    const portada = comprobar(buildAjustes(G, U), "mis ajustes portada");
    expect(texto(portada)).toContain("### 🗂️ Secciones");
    expect(texto(portada)).toContain("### 🔔 Avisos y privacidad");
    expect(texto(portada)).toContain("### 🎨 Perfil y lo personal");
    expect(selects(portada).some((s) => s.custom_id === `perfil_ajustesel_${U}_${U}`)).toBe(false);
    expect(ids(portada)).toEqual(expect.arrayContaining([`perfil_ajustes_sec_${U}_${U}_avisos`, `perfil_ajustes_sec_${U}_${U}_personal`]));

    const abrirAvisos = interaccion(`perfil_ajustes_sec_${U}_${U}_avisos`);
    await ajustes.handleButton(null, abrirAvisos);
    const avisos = comprobar(abrirAvisos.editReply.mock.calls.at(-1)[0], "ajustes avisos");
    expect(texto(avisos)).toContain("### 🔔 Avisos y privacidad");
    expect(texto(avisos)).toContain("### 🔔 Avisos por DM");
    expect(texto(avisos)).toContain("### ⭐ Privacidad de reseñas de Plex");
    const sel = selects(avisos).find((s) => s.custom_id === `perfil_ajustesel_${U}_${U}`);
    expect(sel.options.map((o) => o.value)).toEqual(["domingo", "niveles", "economia", "plex"]);
    // El resumen de la portada no repite las etiquetas del desplegable.
    expect(texto(portada)).not.toContain("Aviso del domingo:");
    expect(ids(avisos)).toContain(`perfil_ajustes_${U}_${U}`);

    const personal = interaccion(`perfil_ajustes_sec_${U}_${U}_personal`);
    await ajustes.handleButton(null, personal);
    const p = comprobar(personal.editReply.mock.calls.at(-1)[0], "ajustes personal");
    for (const titulo of ["🎨 Color de nombre", "🖼️ Tarjeta", "✏️ Presentación", "🎂 Cumpleaños", "⭐ Equipos favoritos"])
        expect(texto(p)).toContain(`### ${titulo}`);

    // Pulsar dos veces seguidas la misma sección no falla y deja la misma pantalla.
    const dos = interaccion(`perfil_ajustes_sec_${U}_${U}_avisos`);
    await ajustes.handleButton(null, dos);
    await ajustes.handleButton(null, dos);
    comprobar(dos.editReply.mock.calls.at(-1)[0], "ajustes dos veces");
    // Una sección inventada no existe: sale la portada.
    const mala = interaccion(`perfil_ajustes_sec_${U}_${U}_inventada`);
    await ajustes.handleButton(null, mala);
    expect(texto(mala.editReply.mock.calls.at(-1)[0])).toContain("🗂️ Secciones");
    // Otra persona no puede abrir secciones ni cambios ajenos.
    const ajena = interaccion(`perfil_ajustes_sec_${U}_${U}_avisos`, { user: { id: "otro", username: "otro" } });
    await ajustes.handleButton(null, ajena);
    expect(ajena.reply.mock.calls[0][0].content).toMatch(/propios ajustes/);
    expect(ajena.editReply).not.toHaveBeenCalled();
});

test("desde una sección, el desplegable cambia los ajustes y se queda en su sección; los ids antiguos siguen abriendo la portada", async () => {
    for (const [valor, leer, inicial] of [
        ["domingo", () => avisoDomingo.activo(G, U), false],
        ["niveles", () => !xp.anunciosOff(G, U), true],
        ["economia", () => privacidad.oculta(U), false],
        ["plex", () => plexTrofeos.oculto(G, U), false],
    ]) {
        const i = interaccion(`perfil_ajustesel_${U}_${U}`, { values: [valor] });
        await ajustes.handleSelect(null, i);
        expect({ valor, estado: leer() }).toEqual({ valor, estado: !inicial });
        const p = comprobar(i.editReply.mock.calls.at(-1)[0], `ajuste ${valor}`);
        expect(texto(p)).toContain("### 🔔 Avisos y privacidad");
        expect(selects(p).some((s) => s.custom_id === `perfil_ajustesel_${U}_${U}`)).toBe(true);
        const vuelta = interaccion(`perfil_ajustesel_${U}_${U}`, { values: [valor] });
        await ajustes.handleSelect(null, vuelta);
        expect({ valor, vuelta: leer() }).toEqual({ valor, vuelta: inicial });
    }
    const viejo = interaccion(`perfil_ajustes_${U}_${U}`);
    await ajustes.handleButton(null, viejo);
    expect(texto(viejo.editReply.mock.calls.at(-1)[0])).toContain("Elige qué ajuste quieres cambiar");
});

test("🔔 Avisos por DM: estado de los 31 a la vista, sin detalle en texto y con el detalle en las opciones", async () => {
    const p = comprobar(buildAvisos(U), "avisos");
    const e = avisosDm.estado(U);
    expect(e.tipos).toHaveLength(31);
    expect(texto(p)).toContain("🔔 **31 de 31 encendidos**");
    for (const t of e.tipos) {
        expect(texto(p)).toContain(`🟢 ${t.emoji} **${t.nombre}**`);
        expect(texto(p)).not.toContain(t.detalle);
    }
    const opciones = selects(p).flatMap((s) => s.options || []);
    expect(opciones).toHaveLength(31);
    for (const t of e.tipos) {
        const op = opciones.find((o) => o.value === t.id);
        expect(op.label).toBe(`🟢 ${t.nombre}`);
        expect(op.description).toBe(t.detalle.slice(0, 100));
    }
    expect(botones(p).map((b) => b.custom_id)).toEqual(
        expect.arrayContaining(["avisos_nm", `perfil_ajustes_${U}_${U}`, `perfil_avisosinfo_${U}_${U}`]),
    );
});

test("los 31 avisos se pueden apagar y encender todos y el estado se repinta", async () => {
    const e = avisosDm.estado(U);
    let ultimo = null;
    for (const [indice, t] of e.tipos.entries()) {
        const i = interaccion(indice < 25 ? "avisos_sel" : "avisos_sel_2", { values: [t.id] });
        await avisosBotones.handleSelect(null, i);
        expect(avisosDm.estado(U).tipos.find((x) => x.id === t.id).activo).toBe(false);
        ultimo = i.editReply.mock.calls.at(-1)[0];
    }
    const apagados = comprobar(ultimo, "avisos apagados");
    expect(texto(apagados)).toContain("🔔 **0 de 31 encendidos**");
    for (const t of e.tipos) expect(texto(apagados)).toContain(`⚪ ${t.emoji} **${t.nombre}**`);
    expect(selects(apagados)[0].options.find((o) => o.value === e.tipos[0].id).label).toMatch(/^⚪ /);

    for (const [indice, t] of e.tipos.entries()) {
        const i = interaccion(indice < 25 ? "avisos_sel" : "avisos_sel_2", { values: [t.id] });
        await avisosBotones.handleSelect(null, i);
        expect(avisosDm.estado(U).tipos.find((x) => x.id === t.id).activo).toBe(true);
        ultimo = i.editReply.mock.calls.at(-1)[0];
    }
    const encendidos = comprobar(ultimo, "avisos encendidos");
    expect(texto(encendidos)).toContain("🔔 **31 de 31 encendidos**");
    for (const t of e.tipos) expect(texto(encendidos)).toContain(`🟢 ${t.emoji} **${t.nombre}**`);
});

test("las subpantallas de Mis ajustes vuelven a su sección con _sec_<sección> y conservan los ids antiguos", async () => {
    // Avisos desde su sección: el botón ⚙️, el desplegable y no molestar conservan el origen.
    const abrir = interaccion(`perfil_ajustes_avisos_${U}_${U}_sec_avisos`);
    await ajustes.handleButton(null, abrir);
    const panel = comprobar(abrir.editReply.mock.calls.at(-1)[0], "avisos desde sección");
    expect(ids(panel)).toContain(`perfil_ajustes_${U}_${U}_sec_avisos`);
    expect(selects(panel).map((s) => s.custom_id)).toEqual(["avisos_sel_sec_avisos", "avisos_sel_2_sec_avisos"]);
    expect(ids(panel)).toContain("avisos_nm_sec_avisos");

    const nm = interaccion("avisos_nm_sec_avisos");
    await avisosBotones.handleButton(null, nm);
    expect(avisosDm.noMolestar(U)).toBe(true);
    const trasNm = comprobar(nm.editReply.mock.calls.at(-1)[0], "avisos tras no molestar");
    expect(ids(trasNm)).toContain(`perfil_ajustes_${U}_${U}_sec_avisos`);

    const sel = interaccion("avisos_sel_sec_avisos", { values: ["robo"] });
    await avisosBotones.handleSelect(null, sel);
    expect(avisosDm.activo(U, "robo")).toBe(false);
    const trasSel = comprobar(sel.editReply.mock.calls.at(-1)[0], "avisos tras desplegable");
    expect(ids(trasSel)).toContain(`perfil_ajustes_${U}_${U}_sec_avisos`);

    const volver = interaccion(`perfil_ajustes_${U}_${U}_sec_avisos`);
    await ajustes.handleButton(null, volver);
    expect(texto(volver.editReply.mock.calls.at(-1)[0])).toContain("### 🔔 Avisos y privacidad");

    // Un panel antiguo sin sufijo sigue funcionando y vuelve a la portada.
    const viejo = interaccion(`perfil_ajustes_avisos_${U}_${U}`);
    await ajustes.handleButton(null, viejo);
    const panelViejo = comprobar(viejo.editReply.mock.calls.at(-1)[0], "avisos antiguo");
    expect(ids(panelViejo)).toContain(`perfil_ajustes_${U}_${U}`);
    const volverViejo = interaccion(`perfil_ajustes_${U}_${U}`);
    await ajustes.handleButton(null, volverViejo);
    expect(texto(volverViejo.editReply.mock.calls.at(-1)[0])).toContain("Elige qué ajuste quieres cambiar");
});

test("las subpantallas de lo personal vuelven a su sección: cumpleaños, equipos, presentación y tarjeta", async () => {
    // Cumpleaños
    cumpleanos.guardar(U, G, 14, 10);
    const abrirCumple = interaccion(`perfil_ajustes_cumple_${U}_${U}_sec_personal`);
    await cumple.handleButton(null, abrirCumple);
    const pantallaCumple = comprobar(abrirCumple.editReply.mock.calls.at(-1)[0], "cumple desde sección");
    expect(texto(pantallaCumple)).toContain("14 de octubre");
    expect(ids(pantallaCumple)).toEqual(
        expect.arrayContaining([
            `perfil_ajustes_cumplefecha_${U}_${U}_sec_personal`,
            `perfil_ajustes_cumpleborrar_${U}_${U}_sec_personal`,
            `perfil_ajustes_${U}_${U}_sec_personal`,
            `perfil_cumpleinfo_${U}_${U}`,
        ]),
    );
    const fecha = interaccion(`perfil_ajustes_cumplefecha_${U}_${U}_sec_personal`);
    await cumple.handleButton(null, fecha);
    expect(fecha.showModal.mock.calls[0][0].toJSON().custom_id).toBe(`perfil_ajustes_cumplemodal_${U}_${U}_sec_personal`);
    const envio = interaccion(`perfil_ajustes_cumplemodal_${U}_${U}_sec_personal`, {
        fields: { getTextInputValue: (k) => (k === "dia" ? "1" : "2") },
    });
    await cumple.handleModal(null, envio);
    const trasCumple = comprobar(envio.editReply.mock.calls.at(-1)[0], "cumple guardado");
    expect(texto(trasCumple)).toContain("1 de febrero");
    expect(ids(trasCumple)).toContain(`perfil_ajustes_${U}_${U}_sec_personal`);

    // Equipos
    partido({ home_team: "Betis", away_team: "Sevilla" });
    const abrirEq = interaccion(`perfil_ajustes_equipos_${U}_${U}_sec_personal`);
    await equipos.handleButton(null, abrirEq);
    const pantallaEq = comprobar(abrirEq.editReply.mock.calls.at(-1)[0], "equipos desde sección");
    expect(ids(pantallaEq)).toEqual(
        expect.arrayContaining([
            `perfil_ajustes_equiposseguir_${U}_${U}_sec_personal`,
            `perfil_ajustes_${U}_${U}_sec_personal`,
            `perfil_equiposinfo_${U}_${U}`,
        ]),
    );
    const seguir = interaccion(`perfil_ajustes_equiposseguir_${U}_${U}_sec_personal`);
    await equipos.handleButton(null, seguir);
    expect(seguir.showModal.mock.calls[0][0].toJSON().custom_id).toBe(`perfil_ajustes_equipomodal_${U}_${U}_sec_personal`);
    const buscar = interaccion(`perfil_ajustes_equipomodal_${U}_${U}_sec_personal`, {
        fields: { getTextInputValue: () => "bet" },
    });
    await equipos.handleModal(null, buscar);
    const resultados = comprobar(buscar.editReply.mock.calls.at(-1)[0], "resultados equipos");
    expect(texto(resultados)).toContain("Resultados para «bet»");
    expect(ids(resultados)).toEqual(
        expect.arrayContaining([
            `perfil_ajustes_equipoelegir_${U}_${U}_sec_personal`,
            `perfil_ajustes_equipos_${U}_${U}_sec_personal`,
            `perfil_ajustes_equiposseguir_${U}_${U}_sec_personal`,
        ]),
    );
    const elegir = interaccion(`perfil_ajustes_equipoelegir_${U}_${U}_sec_personal`, { values: ["Betis"] });
    await equipos.handleSelect(null, elegir);
    const conEquipo = comprobar(elegir.editReply.mock.calls.at(-1)[0], "equipos tras elegir");
    expect(texto(conEquipo)).toContain("Betis vs Sevilla");
    expect(ids(conEquipo)).toContain(`perfil_ajustes_${U}_${U}_sec_personal`);

    // Presentación
    const present = interaccion(`perfil_ajustes_presentacion_${U}_${U}_sec_personal`);
    await presentacion.handleAjustes(null, present);
    expect(present.showModal.mock.calls[0][0].toJSON().custom_id).toBe(`perfil_ajustes_presentacionmodal_${U}_${U}_sec_personal`);
    const modalPresent = interaccion(`perfil_ajustes_presentacionmodal_${U}_${U}_sec_personal`, {
        fields: { getTextInputValue: () => "nueva frase" },
    });
    await presentacion.handleModalAjustes(null, modalPresent);
    const repintado = comprobar(modalPresent.editReply.mock.calls.at(-1)[0], "presentación guardada");
    expect(texto(repintado)).toContain("nueva frase");
    expect(texto(repintado)).toContain("### 🎨 Perfil y lo personal");
    expect(texto(repintado)).toContain("### ✏️ Presentación");

    // Tarjeta
    xp.ensureGuildDefaults(G);
    db.prepare(
        `INSERT OR REPLACE INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos, streak_dias, streak_max)
         VALUES (?, ?, 0, 0, 27, 0, 0, 0)`,
    ).run(G, U);
    const abrirTarjeta = interaccion(`perfil_tarjeta_${U}_${U}_sec_personal`);
    await perfilCmd.handleButton(null, abrirTarjeta);
    const menuTarjeta = comprobar(abrirTarjeta.editReply.mock.calls.at(-1)[0], "tarjeta desde sección");
    expect(ids(menuTarjeta)).toEqual(
        expect.arrayContaining([
            `perfil_ajustes_${U}_${U}_sec_personal`,
            `perfil_tarjetainfo_${U}_${U}`,
            `perfil_tarjetasel_${U}_${U}_sec_personal`,
        ]),
    );
    const previa = construirPrevia(U, U, "oro", null, { origen: "personal" });
    expect(ids(previa)).toEqual(
        expect.arrayContaining([`perfil_tarjetaok_${U}_${U}_oro_sec_personal`, `perfil_tarjetacance_${U}_${U}_sec_personal`]),
    );
    const cancelar = interaccion(`perfil_tarjetacance_${U}_${U}_sec_personal`);
    await perfilCmd.handleButton(null, cancelar);
    expect(ids(cancelar.editReply.mock.calls.at(-1)[0])).toContain(`perfil_ajustes_${U}_${U}_sec_personal`);
});

test("ℹ️ privado en Avisos, Equipos, Cumpleaños y Tarjeta explicado de verdad y solo para quien abrió", async () => {
    for (const [accion, fragmento] of [
        ["avisosinfo", "Elige un aviso en el desplegable"],
        ["equiposinfo", "Cuando aparezca un partido de un equipo que sigues"],
        ["cumpleinfo", "Es por servidor"],
        ["tarjetainfo", "Solo puedes usar el de tu rango actual"],
    ]) {
        for (let i = 0; i < 2; i++) {
            const info = interaccion(`perfil_${accion}_${U}_${U}`);
            await perfilCmd.handleButton(null, info);
            expect(info.update).not.toHaveBeenCalled();
            const r = info.reply.mock.calls[0][0];
            expect(r.flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
            expect(r.content).toContain(fragmento);
        }
        const ajena = interaccion(`perfil_${accion}_${U}_${U}`, { user: { id: "otro", username: "otro" } });
        await perfilCmd.handleButton(null, ajena);
        expect(ajena.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
        expect(ajena.reply.mock.calls[0][0].content).not.toContain(fragmento);
    }
});

test("Equipos y Cumpleaños separan sus bloques y la búsqueda conserva su desplegable; Pendiente usa un bloque por cosa", () => {
    partido({ home_team: "Betis", away_team: "Sevilla" });
    favoritos.seguir(U, "Betis");
    const eq = comprobar(buildEquipos(U), "equipos");
    expect(texto(eq)).toContain("### ⭐ Tus equipos");
    expect(texto(eq)).toContain("### 📅 Próximos partidos");
    expect(texto(eq)).toContain("Betis vs Sevilla");
    expect(botones(eq).map((b) => b.label)).toEqual(expect.arrayContaining(["➕ Seguir equipo", "⚙️ Mis ajustes", "ℹ️"]));
    expect(selects(eq).some((s) => s.custom_id === `perfil_ajustes_equipodejar_${U}_${U}`)).toBe(true);
    const resultados = comprobar(buildResultadosEquipos(U, "bet", ["Betis"]), "resultados");
    expect(selects(resultados).some((s) => s.custom_id === `perfil_ajustes_equipoelegir_${U}_${U}`)).toBe(true);

    cumpleanos.guardar(U, G, 14, 10);
    cumpleanos.guardar("otro", G, 1, 1);
    const cum = comprobar(buildCumpleanos(G, U), "cumpleaños");
    expect(texto(cum)).toContain("### 🎂 Tu cumpleaños");
    expect(texto(cum)).toContain("### 🎉 Próximos cumpleaños del servidor");
    expect(botones(cum).map((b) => b.label)).toEqual(
        expect.arrayContaining(["📝 Cambiar mi cumpleaños", "🗑️ Borrar mi cumpleaños", "ℹ️", "⚙️ Mis ajustes"]),
    );

    const contexto = { guildId: G, channelId: "canal-1", user: { id: U }, member: { id: U, roles: { cache: new Map() } } };
    const pend = comprobar(buildPendiente(G, U, { interaccion: contexto, ahora: Date.now() }), "pendiente");
    for (const titulo of ["💼 /trabajar", "📋 Encargos de la semana", "🧩 Misiones del pase", "🔥 Racha"])
        expect(texto(pend)).toContain(`### ${titulo}`);
    expect(texto(pend)).toContain("Solo informa");
    expect(botones(pend).some((b) => /cobrar|reclamar/i.test(`${b.label} ${b.custom_id}`))).toBe(false);
});

test("peor caso: 31 avisos, 10 equipos y 25 resultados con nombres largos, cumpleaños y ajustes caben en los límites", () => {
    // Avisos: los 31 con su nombre y detalle.
    comprobar(buildAvisos(U), "avisos peor caso");

    // Equipos: 10 seguidos y 6 partidos con nombres largos, y 25 resultados de búsqueda.
    const largo = "Equipo con un nombre larguísimo 🐉 ".repeat(4);
    for (let i = 0; i < 10; i++) {
        const nombre = `${largo} ${i}`;
        partido({
            home_team: nombre,
            away_team: `Rival larguísimo ${i}`,
            start_time: new Date(Date.now() + (i + 1) * 3600_000).toISOString(),
        });
        favoritos.seguir(U, nombre);
    }
    const eq = comprobar(buildEquipos(U), "equipos peor caso");
    expect(texto(eq)).toContain("### ⭐ Tus equipos");
    expect(texto(eq)).toContain("### 📅 Próximos partidos");
    const nombres = Array.from({ length: 25 }, (_, i) => `${largo} resultado ${i}`);
    comprobar(buildResultadosEquipos(U, "búsqueda ".repeat(20), nombres), "resultados peor caso");

    // Cumpleaños: cinco próximos con IDs largos y el propio.
    cumpleanos.guardar(U, G, 29, 2);
    for (let i = 0; i < 5; i++) cumpleanos.guardar(`cumple-${"x".repeat(60)}-${i}`, G, i + 1, 1);
    comprobar(buildCumpleanos(G, U), "cumpleaños peor caso");

    // Mis ajustes: presentación larga con markdown, cumpleaños y equipos.
    presentaciones.guardar(U, "*".repeat(150));
    for (const pantalla of [
        buildAjustes(G, U),
        buildAjustes(G, U, "🙈 Tu economía queda oculta en tu perfil, en Economía y en los rankings de dinero.", { seccion: "avisos" }),
        buildAjustes(G, U, null, { seccion: "personal" }),
    ]) {
        comprobar(pantalla, "mis ajustes peor caso");
    }

    // Tarjeta: menú con rangos alcanzados y vista previa sin imagen.
    comprobar(pantallaMenu({ guildId: G, userId: U }), "tarjeta peor caso");
    comprobar(construirPrevia(U, U, "auto", null), "tarjeta previa");
});

test("perfil ajeno y datos ocultos no abren estas pantallas privadas ni cambian nada", async () => {
    const propio = await perfil.buildPerfil(guild, U, U, null, { tarjeta: false });
    expect(ids(propio).some((id) => id.startsWith("perfil_mas_"))).toBe(true);
    const ajeno = await perfil.buildPerfil(guild, U, "otro", null, { tarjeta: false });
    expect(ids(ajeno).some((id) => id.startsWith("perfil_mas_"))).toBe(false);
    // Un botón manipulado de ajustes ajenos se rechaza sin datos.
    const ajena = interaccion(`perfil_ajustes_${"otro"}_${"otro"}`);
    await ajustes.handleButton(null, ajena);
    expect(ajena.reply.mock.calls[0][0].content).toMatch(/propios ajustes/);
    expect(ajena.editReply).not.toHaveBeenCalled();
    const infoAjena = interaccion(`perfil_avisosinfo_${U}_${U}`, { user: { id: "otro", username: "otro" } });
    await perfilCmd.handleButton(null, infoAjena);
    expect(infoAjena.reply.mock.calls[0][0].content).not.toContain("Elige un aviso");
});
