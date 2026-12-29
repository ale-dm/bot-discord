// 🖼️ /perfil: la tarjeta toma el color y el patrón de su rango de nivel y se puede elegir la de un rango
// anterior en ⚙️ Mis ajustes (#692). BD en memoria, sin Discord ni red.
const { MessageFlags } = require("discord.js");
const db = require("../src/core/db");
const xp = require("../src/systems/xpSystem");
const dinero = require("../src/systems/dinero");
const perfilTarjeta = require("../src/systems/perfilTarjeta");
const guildSettings = require("../src/systems/guildSettings");
const perfil = require("../src/paneles/perfil");
const perfilDibujo = require("../src/paneles/perfilDibujo");
const tarjetaPanel = require("../src/paneles/perfil/tarjeta");
const { buildAjustes } = require("../src/paneles/perfil/ajustes");
const { nombreTarjeta } = require("../src/paneles/perfil/imagenTarjeta");
const { metaDe, limpiarCachesImagen } = require("../src/paneles/perfil/imagenBase");
const perfilCmd = require("../src/commands/progresion/perfil");
const { FLAG_V2 } = require("../src/paneles/v2");
const { texto, ids, botones, selects, filas } = require("./helpers/v2");

const G = "g-tarjeta-rango";
const U = "u";
let n = 0;
const nuevoId = (prefijo) => `${prefijo}-${++n}`;

const miembro = (id, nombre = id) => ({
    id,
    displayName: nombre,
    user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => null },
});

function guildDe(id, miembros = []) {
    const cache = new Map(miembros.map((m) => [m.id, m]));
    return {
        id,
        name: "Servidor de pruebas",
        memberCount: Math.max(miembros.length, 1),
        members: { cache, fetch: jest.fn(async (uid) => cache.get(uid) || null) },
        roles: { cache: new Map(), create: jest.fn(async () => ({ setPosition: jest.fn() })) },
        iconURL: () => "https://cdn.example/icono.png",
    };
}

const GUILD = guildDe(G, [miembro(U, "u"), miembro("otro", "otro")]);

function persona(g, userId, nivel = 27) {
    dinero.asegurarCuenta(userId);
    db.prepare(
        `INSERT OR REPLACE INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos, streak_dias, streak_max)
         VALUES (?, ?, 340, 12500, ?, 0, 0, 0)`,
    ).run(g, userId, nivel);
    xp.ensureGuildDefaults(g);
}

const titulos = (g, lista) => {
    db.prepare("DELETE FROM xp_level_titles WHERE guildId = ?").run(g);
    const ins = db.prepare("INSERT INTO xp_level_titles (guildId, nivel, title, emoji) VALUES (?, ?, ?, ?)");
    for (const [nivel, title, emoji = ""] of lista) ins.run(g, nivel, title, emoji);
};

const mensajePrivado = (userId = U) => ({
    id: nuevoId("privado"),
    flags: FLAG_V2 | MessageFlags.Ephemeral,
    interaction: { user: { id: userId } },
    components: [],
});

function interaccion(customId, extra = {}) {
    return {
        customId,
        guild: GUILD,
        guildId: G,
        channelId: "canal-1",
        user: { id: U, username: "u", tag: "u" },
        member: miembro(U, "u"),
        client: { users: { fetch: jest.fn(async (id) => ({ id, username: id })) } },
        message: mensajePrivado(),
        reply: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        deferUpdate: jest.fn(async () => {}),
        editReply: jest.fn(async () => {}),
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: nuevoId("res") } })),
        followUp: jest.fn(async () => {}),
        ...extra,
    };
}

beforeEach(() => {
    limpiarCachesImagen();
    db.prepare("DELETE FROM perfil_tarjeta WHERE guildId = ?").run(G);
    guildSettings.setCommandAcl(G, "perfil", { enabled: true, allowedChannels: [], allowedRoles: [] });
    titulos(G, [
        [2, "BRONCE", "🥉"],
        [10, "PLATA", "🥈"],
        [15, "ORO", "🥇"],
        [20, "PLATINO", "💠"],
        [30, "DIAMANTE", "💎"],
        [40, "MASTER", "🔷"],
    ]);
    persona(G, U, 27);
});

afterEach(() => {
    jest.restoreAllMocks();
});

describe("tarjeta de /perfil según el rango (#692)", () => {
    test("cada rango tiene su estilo en la tarjeta grande y la elección se guarda sin cambiar el rango real", async () => {
        const g = guildDe(G, [miembro(U, "DuendeElegido"), miembro("otro", "Otra")]);
        const propia = await perfil.buildPerfil(g, U, U, null, { tarjeta: true });
        const metaPropia = metaDe(propia);
        expect(metaPropia.dibujo.rango).toBe("PLATINO");
        expect(metaPropia.dibujo.estilo).toBe("platino");

        perfilTarjeta.guardar(G, U, "oro");
        const conEleccion = await perfil.buildPerfil(g, U, U, null, { tarjeta: true });
        const otraViendo = await perfil.buildPerfil(g, "otro", U, null, { tarjeta: true });
        expect(metaDe(conEleccion).dibujo.estilo).toBe("oro");
        expect(metaDe(conEleccion).dibujo.rango).toBe("PLATINO");
        expect(metaDe(otraViendo).dibujo.estilo).toBe("oro");
        expect(metaDe(otraViendo).dibujo.rango).toBe("PLATINO");
        expect(nombreTarjeta(metaDe(conEleccion).dibujo)).not.toBe(nombreTarjeta(metaPropia.dibujo));
        // Otro servidor o otra persona no comparten la elección.
        expect(perfilTarjeta.leer(G, "otro")).toBeNull();
        expect(perfilTarjeta.leer(`${G}-otro`, U)).toBeNull();
    });

    test("si baja de nivel o el rango deja de estar alcanzado vuelve la automática sin borrar la elección", async () => {
        const g = guildDe(G, [miembro(U, "Duende")]);
        perfilTarjeta.guardar(G, U, "oro");
        persona(G, U, 5); // BRONCE, sin rangos anteriores
        const baja = await perfil.buildPerfil(g, U, U, null, { tarjeta: true });
        expect(metaDe(baja).dibujo.estilo).toBe("bronce");
        expect(metaDe(baja).dibujo.rango).toBe("BRONCE");
        expect(perfilTarjeta.leer(G, U)).toBe("oro");
        expect(texto(buildAjustes(G, U, null, { seccion: "personal" }))).toContain("automática (BRONCE)");

        // Vuelve a subir y la elección guardada vuelve a aplicarse.
        persona(G, U, 27);
        const sube = await perfil.buildPerfil(g, U, U, null, { tarjeta: true });
        expect(metaDe(sube).dibujo.estilo).toBe("oro");

        // El admin quita el título de ORO: la elección guardada deja de estar alcanzada.
        titulos(G, [
            [2, "BRONCE"],
            [20, "PLATINO"],
        ]);
        const cambiado = await perfil.buildPerfil(g, U, U, null, { tarjeta: true });
        expect(metaDe(cambiado).dibujo.estilo).toBe("platino");
        expect(perfilTarjeta.leer(G, U)).toBe("oro");
    });

    test("sin rango, con un título desconocido o sin títulos no falla", async () => {
        const sinFila = "nuevo-sin-xp";
        const antes = db.prepare("SELECT COUNT(*) AS n FROM xp_users WHERE guildId = ? AND userId = ?").get(G, sinFila).n;
        const menu = tarjetaPanel.pantallaMenu({ guildId: G, userId: sinFila });
        expect(texto(menu)).toMatch(/Todavía no has alcanzado ningún rango/);
        expect(selects(menu)).toHaveLength(0);
        expect(db.prepare("SELECT COUNT(*) AS n FROM xp_users WHERE guildId = ? AND userId = ?").get(G, sinFila).n).toBe(antes);

        // Sin títulos configurados en el servidor.
        const GS = `${G}-sin-titulos`;
        xp.ensureGuildDefaults(GS);
        db.prepare("DELETE FROM xp_level_titles WHERE guildId = ?").run(GS);
        persona(GS, U, 5);
        const gs = guildDe(GS, [miembro(U, "Duende")]);
        const p = await perfil.buildPerfil(gs, U, U, null, { tarjeta: true });
        expect(metaDe(p).dibujo.estilo).toBe("sin-rango");
        expect(metaDe(p).dibujo.rango).toBe("SIN RANGO");

        // Título propio que no es de la serie.
        const GC = `${G}-custom`;
        titulos(GC, [[1, "CUERVO"]]);
        persona(GC, U, 5);
        const gc = guildDe(GC, [miembro(U, "Duende")]);
        const pc = await perfil.buildPerfil(gc, U, U, null, { tarjeta: true });
        expect(metaDe(pc).dibujo.estilo).toBe("sin-rango");
        expect(metaDe(pc).dibujo.rango).toBe("CUERVO");
    });

    test("el menú ofrece la automática y los rangos anteriores alcanzados con diseño", async () => {
        titulos(G, [
            [2, "BRONCE", "🥉"],
            [10, "LEYENDA", "✨"],
            [15, "ORO", "🥇"],
            [20, "PLATINO", "💠"],
        ]);
        const p = tarjetaPanel.pantallaMenu({ guildId: G, userId: U });
        const sel = selects(p).find((s) => s.custom_id === `perfil_tarjetasel_${U}_${U}`);
        expect(sel.options.map((o) => o.value)).toEqual(["auto", "bronce", "oro"]);
        expect(sel.options[0].default).toBe(true);
        expect(sel.options[0].label).toContain("Automática (PLATINO)");
    });

    test("al elegir se enseña la vista previa real y solo se guarda al confirmar; cancelar no guarda", async () => {
        const g = guildDe(G, [miembro(U, "DuendeVista")]);
        const espia = jest.spyOn(perfilDibujo, "renderizarTarjeta");
        const i = interaccion(`perfil_tarjetasel_${U}_${U}`, { values: ["oro"], guild: g });
        await perfilCmd.handleSelect(null, i);
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        expect(perfilTarjeta.leer(G, U)).toBeNull();
        expect(espia).toHaveBeenCalled();
        expect(espia.mock.calls[0][0]).toMatchObject({ estilo: "oro", rango: "PLATINO" });
        const previa = i.editReply.mock.calls.at(-1)[0];
        expect(previa.files).toHaveLength(1);
        expect(botones(previa).map((b) => b.custom_id)).toEqual([`perfil_tarjetaok_${U}_${U}_oro`, `perfil_tarjetacance_${U}_${U}`]);
        expect(texto(previa)).toContain("ORO");

        const cancelar = interaccion(`perfil_tarjetacance_${U}_${U}`, { guild: g });
        await perfilCmd.handleButton(null, cancelar);
        expect(cancelar.deferUpdate).toHaveBeenCalledTimes(1);
        expect(perfilTarjeta.leer(G, U)).toBeNull();
        expect(selects(cancelar.editReply.mock.calls.at(-1)[0])[0].custom_id).toBe(`perfil_tarjetasel_${U}_${U}`);

        const confirmar = interaccion(`perfil_tarjetaok_${U}_${U}_oro`, { guild: g });
        await perfilCmd.handleButton(null, confirmar);
        expect(confirmar.deferUpdate).toHaveBeenCalledTimes(1);
        expect(perfilTarjeta.leer(G, U)).toBe("oro");
        expect(texto(confirmar.editReply.mock.calls.at(-1)[0])).toContain("ORO");
        expect(texto(buildAjustes(G, U, null, { seccion: "personal" }))).toContain("ORO (rango anterior)");

        // Pulsar Confirmar dos veces no duplica ni falla.
        const otraVez = interaccion(`perfil_tarjetaok_${U}_${U}_oro`, { guild: g });
        await perfilCmd.handleButton(null, otraVez);
        expect(perfilTarjeta.leer(G, U)).toBe("oro");
        expect(db.prepare("SELECT COUNT(*) AS n FROM perfil_tarjeta WHERE guildId = ? AND userId = ?").get(G, U).n).toBe(1);
    });

    test("elegir Automática y confirmar borra la elección; el botón y la línea salen en Mis ajustes", async () => {
        perfilTarjeta.guardar(G, U, "oro");
        const ajustes = buildAjustes(G, U, null, { seccion: "personal" });
        expect(texto(ajustes)).toContain("ORO (rango anterior)");
        const boton = botones(ajustes).find((b) => b.custom_id === `perfil_tarjeta_${U}_${U}_sec_personal`);
        expect(boton.label).toBe("🖼️ Tarjeta");
        const i = interaccion(`perfil_tarjeta_${U}_${U}`);
        await perfilCmd.handleButton(null, i);
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        const menu = i.editReply.mock.calls.at(-1)[0];
        const sel = selects(menu).find((s) => s.custom_id === `perfil_tarjetasel_${U}_${U}`);
        expect(sel.options.find((o) => o.value === "oro").default).toBe(true);

        const auto = interaccion(`perfil_tarjetasel_${U}_${U}`, { values: ["auto"] });
        await perfilCmd.handleSelect(null, auto);
        expect(texto(auto.editReply.mock.calls.at(-1)[0])).toContain("estilo automático");
        const ok = interaccion(`perfil_tarjetaok_${U}_${U}_auto`);
        await perfilCmd.handleButton(null, ok);
        expect(perfilTarjeta.leer(G, U)).toBeNull();
        expect(texto(buildAjustes(G, U, null, { seccion: "personal" }))).toContain("automática (PLATINO)");
    });

    test("no se puede elegir ni confirmar un rango no alcanzado, tampoco con un menú antiguo", async () => {
        const i = interaccion(`perfil_tarjetasel_${U}_${U}`, { values: ["mamut"] });
        await perfilCmd.handleSelect(null, i);
        expect(i.deferUpdate).not.toHaveBeenCalled();
        expect(i.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
        expect(i.reply.mock.calls[0][0].content).toMatch(/ya no está disponible/);
        expect(perfilTarjeta.leer(G, U)).toBeNull();

        const ok = interaccion(`perfil_tarjetaok_${U}_${U}_mamut`);
        await perfilCmd.handleButton(null, ok);
        expect(ok.deferUpdate).not.toHaveBeenCalled();
        expect(perfilTarjeta.leer(G, U)).toBeNull();

        // Un rango que sí era válido antes, pero ahora el nivel no llega.
        perfilTarjeta.guardar(G, U, "oro");
        persona(G, U, 5);
        const viejo = interaccion(`perfil_tarjetaok_${U}_${U}_oro`);
        await perfilCmd.handleButton(null, viejo);
        expect(viejo.deferUpdate).not.toHaveBeenCalled();
        expect(viejo.reply.mock.calls[0][0].content).toMatch(/ya no está disponible/);
        expect(perfilTarjeta.leer(G, U)).toBe("oro");
    });

    test("otra persona no puede usar el menú, la vista previa, Confirmar ni Cancelar", async () => {
        const otro = (customId, extra = {}) =>
            interaccion(customId, {
                user: { id: "otro", username: "otro", tag: "otro" },
                member: miembro("otro", "otro"),
                ...extra,
            });
        for (const [customId, extra] of [
            [`perfil_tarjetasel_${U}_${U}`, { values: ["oro"] }],
            [`perfil_tarjeta_${U}_${U}`, {}],
            [`perfil_tarjetaok_${U}_${U}_oro`, {}],
            [`perfil_tarjetacance_${U}_${U}`, {}],
        ]) {
            const i = otro(customId, extra);
            if (customId.startsWith("perfil_tarjetasel_")) await perfilCmd.handleSelect(null, i);
            else await perfilCmd.handleButton(null, i);
            expect(i.reply.mock.calls[0][0].flags & MessageFlags.Ephemeral).toBe(MessageFlags.Ephemeral);
            expect(i.reply.mock.calls[0][0].content).toMatch(/Solo quien abrió|propia tarjeta/);
            expect(i.deferUpdate).not.toHaveBeenCalled();
            expect(i.editReply).not.toHaveBeenCalled();
        }
        // Directamente en el panel también comprueba la propiedad.
        const directa = interaccion(`perfil_tarjetaok_${U}_${U}_oro`, { user: { id: "otro" }, member: miembro("otro") });
        await tarjetaPanel.confirmar(directa);
        expect(directa.reply.mock.calls[0][0].content).toMatch(/propia tarjeta/);
        expect(perfilTarjeta.leer(G, U)).toBeNull();
    });

    test("si falla el dibujo o la subida de la vista previa se puede confirmar igualmente sin imagen", async () => {
        const g = guildDe(G, [miembro(U, "DuendeFallo")]);
        const espia = jest.spyOn(perfilDibujo, "renderizarTarjeta").mockRejectedValue(new Error("sin resvg"));
        const i = interaccion(`perfil_tarjetasel_${U}_${U}`, { values: ["oro"], guild: g });
        await perfilCmd.handleSelect(null, i);
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        const previa = i.editReply.mock.calls.at(-1)[0];
        expect(previa.files).toBeUndefined();
        expect(texto(previa)).toContain("No he podido dibujar la vista previa");
        expect(botones(previa).map((b) => b.custom_id)).toContain(`perfil_tarjetaok_${U}_${U}_oro`);
        espia.mockRestore();

        const editReply = jest
            .fn()
            .mockRejectedValueOnce(new Error("400 UNFURLED_MEDIA_ITEM_REFERENCED_ATTACHMENT_NOT_FOUND"))
            .mockImplementationOnce(async () => ({ id: "ok" }));
        const subida = interaccion(`perfil_tarjetasel_${U}_${U}`, { values: ["plata"], guild: g, editReply });
        await perfilCmd.handleSelect(null, subida);
        expect(editReply).toHaveBeenCalledTimes(2);
        const respaldo = editReply.mock.calls[1][0];
        expect(respaldo.files).toBeUndefined();
        expect(texto(respaldo)).toContain("No he podido dibujar la vista previa");
        expect(botones(respaldo).map((b) => b.custom_id)).toContain(`perfil_tarjetaok_${U}_${U}_plata`);
    });

    test("el GIF de la tarjeta lleva el mismo estilo y en el perfil ajeno usa el apodo del servidor", async () => {
        const g = guildDe(G, [miembro(U, "ApodoDelServidor")]);
        perfilTarjeta.guardar(G, U, "oro");
        const p = await perfil.buildPerfil(g, "otro", U, null, { tarjeta: true });
        const meta = metaDe(p);
        expect(meta.dibujo.nombre).toBe("ApodoDelServidor");
        const svg = perfilDibujo.dibujarTarjeta({ ...meta.dibujo, avatar: null });
        expect(svg).toContain('id="rangoFondo"');
        expect(svg).toContain("#c8951f");
        expect(svg).toContain(`M92 92L`);
        const final = perfilDibujo.dibujarTarjeta({ ...meta.dibujo, avatar: null }, { tiempoMs: 1700 });
        const gif = await perfilDibujo.generarGifTarjeta({ ...meta.dibujo, avatar: null }, { bucle: false, ancho: 220 });
        expect(gif.slice(0, 6).toString()).toBe("GIF89a");
        expect(final).toBe(perfilDibujo.dibujarTarjeta({ ...meta.dibujo, avatar: null }));
        // La línea de la tarjeta en el perfil ajeno usa su apodo, sin tocar el nombre real.
        expect(meta.sinImagen).toEqual(expect.any(Function));
    });

    test("la vista previa cuenta solo miembros presentes como la tarjeta real", async () => {
        const g = guildDe(G, [miembro(U, "DuendePresente")]);
        db.prepare("INSERT OR REPLACE INTO xp_users (guildId, userId, xp, xp_total, nivel) VALUES (?, 'fantasma', 0, 999999, 50)").run(G);
        const espia = jest.spyOn(perfilDibujo, "renderizarTarjeta");
        const png = await tarjetaPanel.dibujarPrevia({
            guild: g,
            guildId: G,
            userId: U,
            clave: "oro",
            member: miembro(U, "DuendePresente"),
        });
        expect(Buffer.isBuffer(png)).toBe(true);
        expect(espia.mock.calls.at(-1)[0].puesto).toBe(1);
        expect(perfilDibujo.dibujarTarjeta({ ...espia.mock.calls.at(-1)[0], avatar: null })).toContain("puesto #1");
        const real = await perfil.buildPerfil(g, U, U, null, { tarjeta: true });
        expect(metaDe(real).dibujo.puesto).toBe(1);
    });

    test("la vista previa no crea la fila de XP de alguien que no la tiene", async () => {
        const sin = "sin-fila-xp";
        const g = guildDe(G, [miembro(sin, "Nuevo")]);
        const png = await tarjetaPanel.dibujarPrevia({ guild: g, guildId: G, userId: sin, clave: "auto" });
        expect(Buffer.isBuffer(png)).toBe(true);
        expect(db.prepare("SELECT COUNT(*) AS n FROM xp_users WHERE guildId = ? AND userId = ?").get(G, sin).n).toBe(0);
    });

    test("la cabecera de Mis ajustes y las pantallas usan los límites de V2", () => {
        const p = buildAjustes(G, U);
        expect(p.flags & FLAG_V2).toBe(FLAG_V2);
        expect(filas(p).every((f) => f.components.length <= 5)).toBe(true);
        expect(ids(p).every((id) => id.length <= 100)).toBe(true);
    });
});
