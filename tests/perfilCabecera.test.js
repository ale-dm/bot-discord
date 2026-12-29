// 🖼️ Cabecera pequeña dibujada en todas las pantallas del panel de /perfil sin dibujo propio y pantalla Más
// detalles (#684): inventario de pantallas, un solo punto de dibujo, color de nombre, avatar con caché y límite,
// reutilización del adjunto y «a tu ritmo» solo en el perfil propio. BD en memoria, sin Discord ni red.
const db = require("../src/core/db");
const dinero = require("../src/systems/dinero");
const xp = require("../src/systems/xpSystem");
const guildSettings = require("../src/systems/guildSettings");
const privacidad = require("../src/systems/privacidadEconomia");
const perfil = require("../src/paneles/perfil");
const economia = require("../src/paneles/economia");
const encargosPanel = require("../src/paneles/encargos");
const limitePanel = require("../src/paneles/limitePerdidas");
const negociosPanel = require("../src/paneles/negocios");
const seguroPanel = require("../src/paneles/seguroAntirrobo");
const depositoPanel = require("../src/paneles/deposito");
const invitacionesPanel = require("../src/paneles/invitaciones");
const vitrinaPanel = require("../src/paneles/perfil/vitrina");
const compararPanel = require("../src/paneles/perfil/comparar");
const compararLogrosPanel = require("../src/paneles/perfil/compararLogros");
const rankings = require("../src/paneles/perfil/rankings");
const colorPanel = require("../src/paneles/perfil/color");
const { buildAjustes } = require("../src/paneles/perfil/ajustes");
const { buildPendiente } = require("../src/paneles/perfil/pendiente");
const { buildCumpleanos } = require("../src/paneles/perfil/cumple");
const { buildEquipos, buildResultadosEquipos } = require("../src/paneles/perfil/equipos");
const { pantalla, pantallaAviso } = require("../src/paneles/perfil/pantallaV2");
const avisosPanel = require("../src/paneles/avisos");
const { pantallaPase } = require("../src/paneles/pase");
const perfilCmd = require("../src/commands/progresion/perfil");
const perfilDibujo = require("../src/paneles/perfilDibujo");
const { prepararImagen } = require("../src/paneles/perfil/imagen");
const { metaDe, limpiarCachesImagen, cargarAvatar } = require("../src/paneles/perfil/imagenBase");
const { FLAG_V2 } = require("../src/paneles/v2");
const { texto, ids, botones } = require("./helpers/v2");

const G = "g-perfil-cabecera";
let n = 0;
const nuevoId = (prefijo) => `${prefijo}-${++n}`;
const avatarPng = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=", "base64");

const miembro = (id, nombre = id, roles = []) => ({
    id,
    displayName: nombre,
    user: { id, username: nombre, globalName: nombre, bot: false, displayAvatarURL: () => "https://cdn.example/avatar.png" },
    roles: { cache: new Map(roles.map((r) => [r.id, r])) },
});

function guildDe(id, miembros) {
    const cache = new Map(miembros.map((m) => [m.id, m]));
    return {
        id,
        name: "Servidor de pruebas",
        memberCount: Math.max(miembros.length, 1),
        members: { cache, fetch: jest.fn(async (userId) => cache.get(userId) || null) },
        roles: { cache: new Map() },
        iconURL: () => "https://cdn.example/icono.png",
    };
}

function persona(g, userId, { nivel = 27, xpActual = 340, xpTotal = 12500 } = {}) {
    dinero.asegurarCuenta(userId);
    db.prepare("UPDATE banco SET enMano = 2500, saldo = 4000 WHERE userId = ?").run(userId);
    db.prepare(
        `INSERT INTO xp_users (guildId, userId, xp, xp_total, nivel, voz_segundos, streak_dias, streak_max)
         VALUES (?, ?, ?, ?, ?, 7200, 4, 9)
         ON CONFLICT(guildId, userId) DO UPDATE SET xp = excluded.xp, xp_total = excluded.xp_total, nivel = excluded.nivel,
           voz_segundos = excluded.voz_segundos, streak_dias = excluded.streak_dias, streak_max = excluded.streak_max`,
    ).run(g, userId, xpActual, xpTotal, nivel);
    xp.ensureGuildDefaults(g);
}

const children = (payload) => payload.components[0].toJSON().components || [];
const galeria = (payload) => children(payload).find((c) => c.type === 12);
const galeriaUrl = (payload) => galeria(payload)?.items?.[0]?.media?.url;
const textosDe = (payload) =>
    children(payload)
        .filter((c) => c.type === 10)
        .map((c) => c.content);
const tieneTituloTexto = (payload) => {
    const tiene = (c) => {
        if (!c || typeof c !== "object") return false;
        if (c.type === 10) return String(c.content || "").startsWith("## ");
        return (Array.isArray(c.components) && c.components.some(tiene)) || tiene(c.accessory);
    };
    return children(payload).some(tiene);
};

function interaccion(extra = {}) {
    const idResp = extra.idResp || nuevoId("resp");
    return {
        guildId: G,
        user: { id: "u", username: "u", tag: "u" },
        member: { id: "u", roles: { cache: new Map() } },
        options: { getUser: () => null, getString: () => null, getBoolean: () => false },
        deferReply: jest.fn(async () => ({ interaction: { responseMessageId: idResp } })),
        editReply: jest.fn(async () => ({ id: idResp })),
        reply: jest.fn(async () => ({ resource: { message: { id: idResp } } })),
        deferUpdate: jest.fn(async () => {}),
        update: jest.fn(async () => {}),
        ...extra,
    };
}

beforeEach(() => {
    limpiarCachesImagen();
    guildSettings.setSetting(G, "logros.enabled", true);
    guildSettings.setSetting(G, "pase.activo", true);
});

afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
});

async function pantallasConCabecera(g, u, otro) {
    const contexto = { guildId: G, channelId: "c1", user: { id: u }, member: { id: u, roles: { cache: new Map() } } };
    const lista = [
        ["más detalles", await perfil.buildDetalles(g, u, u)],
        ["más detalles ajeno", await perfil.buildDetalles(g, u, otro)],
        ["logros", perfil.buildLogros(G, u, u)],
        ["logros ajenos", perfil.buildLogros(G, u, otro)],
        ["vitrina", vitrinaPanel.pantalla(G, u, u)],
        ["comparar", await compararPanel.buildComparar(g, u, u, otro)],
        ["elegir comparación", compararPanel.pantallaElegir(u, u)],
        ["comparar logros", await compararLogrosPanel.buildCompararLogros(g, u, u, otro, "a", 0)],
        ["plex", perfil.buildPlex(g, u, u)],
        ["plex ajeno", perfil.buildPlex(g, u, otro)],
        ["recompensas", perfil.buildRecompensas(g, u, u)],
        ["ajustes", buildAjustes(G, u)],
        ["avisos", avisosPanel.buildAvisos(u)],
        ["cumpleaños", buildCumpleanos(G, u)],
        ["equipos", buildEquipos(u)],
        ["buscar equipo", buildResultadosEquipos(u, "real", ["Real Madrid"])],
        ["pendiente", buildPendiente(G, u, { interaccion: contexto, ahora: Date.now() })],
        ["color", colorPanel.pantallaMenu({ guildId: G, userId: u })],
        ["movimientos", economia.buildMovimientos(u, u)],
        ["transferir", economia.buildElegirDestinatario(u)],
        ["encargos", encargosPanel.pantallaEncargos(G, u)],
        ["límite", limitePanel.buildLimite(u)],
        ["negocios", negociosPanel.buildNegocios(u)],
        ["seguro", seguroPanel.buildSeguro(u, G)],
        ["depósito", depositoPanel.buildDeposito(u, G)],
        ["confirmar depósito", depositoPanel.buildConfirmar(u, G)],
        ["invitaciones", invitacionesPanel.pantallaInvitaciones(G, u)],
    ];
    for (const vista of ["resumen", "niveles", "misiones", "top", "topes", "historial"]) {
        lista.push([`pase ${vista}`, pantallaPase(G, u, vista)]);
    }
    for (const tipo of Object.keys(rankings.RANKINGS)) {
        lista.push([`ranking ${tipo}`, await rankings.buildRankings(g, u, u, tipo)]);
    }
    return lista;
}

describe("cabecera pequeña en todas las pantallas del panel (#684)", () => {
    test("todas las pantallas sin dibujo propio llevan una sola cabecera; Economía principal, avisos y vista previa no", async () => {
        const u = nuevoId("u");
        const otro = nuevoId("otro");
        persona(G, u);
        persona(G, otro);
        privacidad.fijar(otro, true);
        const g = guildDe(G, [miembro(u, "Duende"), miembro(otro, "Otra")]);
        const lista = await pantallasConCabecera(g, u, otro);
        const propias = new Set([
            "pase resumen",
            "ranking nivel",
            "ranking voz",
            "ranking riqueza",
            "ranking rachas",
            "ranking patrimonio",
            "logros",
            "logros ajenos",
            "vitrina",
            "comparar",
            "recompensas",
        ]);
        for (const [nombre, payload] of lista) {
            const meta = metaDe(payload);
            if (propias.has(nombre)) {
                expect({ nombre, tipo: meta?.tipo, usuario: meta?.usuarioId }).toEqual({
                    nombre,
                    tipo: "imagen",
                    usuario: undefined,
                });
            } else {
                expect({ nombre, tipo: meta?.tipo, usuario: meta?.usuarioId }).toEqual({
                    nombre,
                    tipo: "cabecera",
                    usuario: expect.any(String),
                });
            }
            expect({ nombre, tituloAntes: tieneTituloTexto(payload) }).toEqual({ nombre, tituloAntes: true });
            const prep = await prepararImagen({ guild: g, user: { id: u }, member: { id: u }, message: null }, payload);
            expect({ nombre, conImagen: prep.conImagen }).toEqual({ nombre, conImagen: true });
            expect({ nombre, galeria: galeriaUrl(prep.payload) }).toEqual({
                nombre,
                galeria: expect.stringMatching(
                    propias.has(nombre)
                        ? /^attachment:\/\/perfil-(podio|pase|logros|recompensas|comparar|vitrina)-[0-9a-f]{12}\.png$/
                        : /^attachment:\/\/perfil-cabecera-[0-9a-f]{12}\.png$/,
                ),
            });
            expect(children(prep.payload)[0].type).toBe(12);
            expect({ nombre, tituloConImagen: textosDe(prep.payload).some((t) => t.startsWith("## ")) }).toEqual({
                nombre,
                tituloConImagen: false,
            });
        }
        const econ = await economia.buildEconomia({ viewerId: u, nombre: "Duende", guildId: G });
        expect(metaDe(econ).tipo).toBe("imagen");
        const economOculta = await economia.buildEconomia({ viewerId: u, targetId: otro, nombre: "Otra", guildId: G });
        expect(metaDe(economOculta)).toBeNull();
        expect(metaDe(pantallaAviso("⚖️ Elige a otra persona distinta para comparar.", { color: 0x1abc9c, efimero: false }))).toBeNull();
        expect(metaDe(colorPanel.construirPrevia(u, u, "Rojo", null))).toBeNull();
        const tarjeta = await perfil.buildPerfil(g, u, u, null, { tarjeta: true });
        expect(metaDe(tarjeta).tipo).toBe("tarjeta");
        expect(metaDe(await perfil.buildPerfil(g, u, u))).toBeNull();
        expect(texto(await perfil.buildLogros(G, u, u))).toContain("Tus logros");
    });

    test("la cabecera se dibuja con el color de nombre elegido y el avatar se descarga una vez con caché acotada", async () => {
        const u = nuevoId("color");
        persona(G, u, { nivel: 50 });
        const rolRojo = { id: "rol-rojo", name: "🎨 Rojo" };
        const g = guildDe(G, [miembro(u, "Ana", [rolRojo])]);
        const espia = jest.spyOn(perfilDibujo, "renderizarCabecera");
        global.fetch = jest.fn(async () => ({ ok: true, arrayBuffer: async () => avatarPng }));
        try {
            const i1 = interaccion({
                customId: `perfil_plex_${u}_${u}`,
                guild: g,
                user: { id: u, username: "Ana" },
                message: { id: "m-color", flags: FLAG_V2, interaction: { user: { id: u } } },
                deferUpdate: jest.fn(async () => {}),
                editReply: jest.fn(async () => ({ id: "m-color" })),
            });
            await perfilCmd.handleButton(null, i1);
            const payload = i1.editReply.mock.calls[0][0];
            expect(payload.files[0].name).toMatch(/^perfil-cabecera-[0-9a-f]{12}\.png$/);
            const llamada = espia.mock.calls[0];
            expect(llamada[0]).toEqual(
                expect.objectContaining({ titulo: expect.stringContaining("Plex"), nombre: "Ana", avatar: avatarPng }),
            );
            expect(llamada[1]).toEqual({ colorNombre: "#e74c3c" });
            const i2 = interaccion({
                customId: `perfil_recompensas_${u}_${u}`,
                guild: g,
                user: { id: u, username: "Ana" },
                message: { id: "m-color", flags: FLAG_V2, interaction: { user: { id: u } } },
                deferUpdate: jest.fn(async () => {}),
                editReply: jest.fn(async () => ({ id: "m-color" })),
            });
            await perfilCmd.handleButton(null, i2);
            expect(global.fetch).toHaveBeenCalledTimes(1);
        } finally {
            global.fetch = async () => {
                throw new Error("fetch no permitido en tests");
            };
        }
    });

    test("la misma cabecera en dos pulsaciones reutiliza el adjunto subido y un cambio de pestaña lo sustituye", async () => {
        const u = nuevoId("reuso");
        persona(G, u);
        const sinAvatar = miembro(u, "Duende");
        sinAvatar.user.displayAvatarURL = () => null;
        const g = guildDe(G, [sinAvatar]);
        const msg = { id: "m-reuso", flags: FLAG_V2, interaction: { user: { id: u } } };
        const i1 = interaccion({
            customId: `perfil_plex_${u}_${u}`,
            guild: g,
            user: { id: u, username: "Duende" },
            message: msg,
            deferUpdate: jest.fn(async () => {}),
            editReply: jest.fn(async () => ({ id: "m-reuso" })),
        });
        await perfilCmd.handleButton(null, i1);
        const primera = i1.editReply.mock.calls[0][0];
        const nombre = primera.files[0].name;
        const espia = jest.spyOn(perfilDibujo, "renderizarCabecera");
        const i2 = interaccion({
            customId: `perfil_plex_${u}_${u}`,
            guild: g,
            user: { id: u, username: "Duende" },
            message: { ...msg, attachments: [{ id: "att-cab", name: nombre }] },
            deferUpdate: jest.fn(async () => {}),
            editReply: jest.fn(async () => ({ id: "m-reuso" })),
        });
        await perfilCmd.handleButton(null, i2);
        const segunda = i2.editReply.mock.calls[0][0];
        expect(espia).not.toHaveBeenCalled();
        expect(segunda.files).toBeUndefined();
        expect(segunda.attachments).toEqual([{ id: "att-cab", filename: nombre }]);
        expect(galeriaUrl(segunda)).toBe(`attachment://${nombre}`);

        const i3 = interaccion({
            customId: `perfil_recompensas_${u}_${u}`,
            guild: g,
            user: { id: u, username: "Duende" },
            message: { ...msg, attachments: [{ id: "att-cab", name: nombre }] },
            deferUpdate: jest.fn(async () => {}),
            editReply: jest.fn(async () => ({ id: "m-reuso" })),
        });
        await perfilCmd.handleButton(null, i3);
        const tercera = i3.editReply.mock.calls[0][0];
        expect(tercera.files[0].name).not.toBe(nombre);
        expect(tercera.attachments).toEqual([]);
        expect(galeriaUrl(tercera)).toBe(`attachment://${tercera.files[0].name}`);
    });

    test("un avatar que no responde en 1,5 s no rompe la cabecera y un fallo no se cachea; el bueno sí", async () => {
        jest.useFakeTimers();
        limpiarCachesImagen();
        let llamadas = 0;
        global.fetch = jest.fn(() => {
            llamadas++;
            if (llamadas === 1) return new Promise(() => {});
            return Promise.resolve({ ok: true, arrayBuffer: async () => avatarPng });
        });
        try {
            const pendiente = cargarAvatar("https://cdn.example/lento.png");
            const espera = expect(pendiente).resolves.toBeNull();
            await jest.advanceTimersByTimeAsync(1600);
            await espera;
            await expect(cargarAvatar("https://cdn.example/lento.png")).resolves.toEqual(avatarPng);
            await expect(cargarAvatar("https://cdn.example/lento.png")).resolves.toEqual(avatarPng);
            expect(global.fetch).toHaveBeenCalledTimes(2);
        } finally {
            global.fetch = async () => {
                throw new Error("fetch no permitido en tests");
            };
        }
    });

    test("un mensaje antiguo en embed pasa a V2 con su cabecera dibujada", async () => {
        const u = nuevoId("embed");
        persona(G, u);
        const g = guildDe(G, [miembro(u, "Duende")]);
        const i = interaccion({
            customId: `perfil_plex_${u}_${u}`,
            guild: g,
            user: { id: u, username: "Duende" },
            message: { id: "m-viejo", content: "texto viejo", embeds: [{ data: { title: "Viejo" } }], interaction: { user: { id: u } } },
            reply: jest.fn(async () => {}),
            update: jest.fn(async () => {}),
        });
        delete i.deferUpdate;
        delete i.editReply;
        await perfilCmd.handleButton(null, i);
        expect(i.reply).not.toHaveBeenCalled();
        expect(i.update).toHaveBeenCalledTimes(1);
        const payload = i.update.mock.calls[0][0];
        expect(payload.flags & FLAG_V2).toBe(FLAG_V2);
        expect(payload.content).toBeNull();
        expect(payload.embeds).toEqual([]);
        expect(payload.attachments).toEqual([]);
        expect(payload.files[0].name).toMatch(/^perfil-cabecera-[0-9a-f]{12}\.png$/);
        expect(galeriaUrl(payload)).toBe(`attachment://${payload.files[0].name}`);
        expect(tieneTituloTexto(payload)).toBe(false);
        expect(texto(payload)).toContain("Plex");
    });

    test("Más detalles reúne lo que la tarjeta no enseña y «a tu ritmo» solo sale en tu perfil", async () => {
        const u = nuevoId("det");
        const otro = nuevoId("det-otro");
        persona(G, u, { nivel: 27, xpActual: 340, xpTotal: 12500 });
        persona(G, otro);
        db.prepare("INSERT INTO xp_diaria (guildId, userId, dia, xp) VALUES (?, ?, '2026-12-27', 100)").run(G, u);
        db.prepare(
            "INSERT INTO achievements_progress (guildId, userId, achievementId, progress, completedAt) VALUES (?, ?, 'primer_mensaje', 1, ?)",
        ).run(G, u, Date.now());
        db.prepare("INSERT INTO xp_level_history (guildId, userId, nivel, createdAt) VALUES (?, ?, 26, ?)").run(
            G,
            u,
            Date.now() - 86400000,
        );
        db.prepare(
            "INSERT INTO historial (userId, fecha, descripcion, cantidad, tipo) VALUES (?, ?, 'Clasificación semanal: El más rico', 500, 'premio')",
        ).run(u, new Date().toISOString());
        const hora = require("../src/core/zonaMadrid").momentoMadrid(Date.now()).hora;
        guildSettings.setManySettings(G, {
            "eventos.xp_activo": 1,
            "eventos.xp_mult": 2,
            "eventos.xp_desde": hora,
            "eventos.xp_hasta": (hora + 1) % 24,
        });
        const g = guildDe(G, [miembro(u, "Duende"), miembro(otro, "Otra")]);
        const propia = await perfil.buildDetalles(g, u, u);
        const ajena = await perfil.buildDetalles(g, u, otro);
        expect(metaDe(propia).tipo).toBe("cabecera");
        expect(metaDe(propia).usuarioId).toBe(u);
        expect(metaDe(ajena).usuarioId).toBe(otro);
        const tPropia = texto(propia);
        expect(tPropia).toContain("### 🗂️ Secciones");
        for (const titulo of ["📈 Progreso", "🎁 Ventajas", "🕒 Hitos y ritmo"]) expect(tPropia).toContain(`### ${titulo}`);
        expect(ids(propia)).toEqual(
            expect.arrayContaining([
                `perfil_detsec_${u}_${u}_progreso`,
                `perfil_detsec_${u}_${u}_ventajas`,
                `perfil_detsec_${u}_${u}_hitos`,
                `perfil_mas_${u}_${u}`,
            ]),
        );
        expect(ids(ajena).some((id) => id.startsWith("perfil_mas_"))).toBe(false);

        const progreso = texto(await perfil.buildDetalles(g, u, u, { seccion: "progreso" }));
        expect(progreso).toContain("### 📈 Progreso\n-# Sección abierta");
        expect(progreso).toContain("### ✨ XP total");
        expect(progreso).toContain("12500");
        expect(progreso).toContain("### 🏅 Logros");
        expect(progreso).toContain("### 🏆 Premios semanales");
        expect(progreso).toContain("### 📈 XP · últimos 30 días");
        expect(progreso).toContain("Total **100** XP");
        const ventajas = texto(await perfil.buildDetalles(g, u, u, { seccion: "ventajas" }));
        expect(ventajas).toContain("### 🎁 Ventajas\n-# Sección abierta");
        expect(ventajas).toContain("### 🎁 Ventajas en el bot");
        const hitos = texto(await perfil.buildDetalles(g, u, u, { seccion: "hitos" }));
        expect(hitos).toContain("### 🕒 Hitos y ritmo\n-# Sección abierta");
        expect(hitos).toContain("### 🕒 Últimos hitos");
        expect(hitos).toContain("LVL 26");
        expect(hitos).toContain("### ⏳ A tu ritmo");
        expect(hitos).toContain("### ✨ Evento de XP");
        expect(hitos).toContain("⚡ **Happy hour**");
        const ajenoHitos = texto(await perfil.buildDetalles(g, u, otro, { seccion: "hitos" }));
        expect(ajenoHitos).not.toContain("A tu ritmo");

        const i = interaccion({
            customId: `perfil_masdetalles_${u}_${u}`,
            guild: g,
            user: { id: u, username: "Duende" },
            message: { id: "m-det", flags: FLAG_V2, interaction: { user: { id: u } } },
            deferUpdate: jest.fn(async () => {}),
            editReply: jest.fn(async () => ({ id: "m-det" })),
        });
        await perfilCmd.handleButton(null, i);
        expect(i.deferUpdate).toHaveBeenCalledTimes(1);
        const abierta = i.editReply.mock.calls[0][0];
        expect(tieneTituloTexto(abierta)).toBe(false);
        expect(texto(abierta)).toContain("🗂️ Secciones");
        expect(galeriaUrl(abierta)).toMatch(/^attachment:\/\/perfil-cabecera-/);
        expect(botones(abierta).map((b) => b.custom_id)).toEqual(expect.arrayContaining([`perfil_ver_${u}_${u}`]));
    });
    test("con imagen no se repite el título, pero no se pierde lo que la cabecera no enseña", async () => {
        const u = nuevoId("titulos");
        persona(G, u);
        const otro = nuevoId("titulos-otro");
        persona(G, otro);
        const g = guildDe(G, [miembro(u, "Duende"), miembro(otro, "Otra")]);
        const interaccionBase = { guild: g, user: { id: u }, member: { id: u }, message: null };
        const casos = [
            {
                nombre: "segunda línea",
                titulo: "## 🏅 Logros\n**Segunda línea que no se pierde**",
                contiene: "Segunda línea que no se pierde",
            },
            {
                nombre: "servidor largo",
                titulo: `## 🏆 Clasificación · ${"Un servidor con un nombre larguísimo ".repeat(3)}`,
                contiene: "Un servidor con un nombre larguísimo Un servidor",
            },
            {
                nombre: "emoji con significado",
                titulo: "## 🔥",
                contiene: "🔥",
            },
            {
                nombre: "texto que la fuente vacía",
                titulo: "## 中文",
                contiene: "中文",
            },
            { nombre: "mención", titulo: "## 📜 Movimientos de <@123456789012345678>", contiene: "de <@123456789012345678>" },
        ];
        for (const caso of casos) {
            const payload = pantalla({ color: 0x5865f2, titulo: caso.titulo, bloques: ["cuerpo"], filas: [], usuarioId: u });
            const prep = await prepararImagen(interaccionBase, payload);
            expect({ caso: caso.nombre, conImagen: prep.conImagen }).toEqual({ caso: caso.nombre, conImagen: true });
            expect({ caso: caso.nombre, titulo: tieneTituloTexto(prep.payload) }).toEqual({ caso: caso.nombre, titulo: false });
            expect({ caso: caso.nombre, texto: textosDe(prep.payload).join("\n") }).toEqual({
                caso: caso.nombre,
                texto: expect.stringContaining(caso.contiene),
            });
        }

        // Sin imagen (falla el dibujo) sí se queda el título de texto.
        const espia = jest.spyOn(perfilDibujo, "renderizarCabecera").mockRejectedValue(new Error("sin resvg"));
        const conTitulo = perfil.buildPlex(g, u, u);
        const fallo = await prepararImagen(interaccionBase, conTitulo);
        expect(fallo.conImagen).toBe(false);
        expect(tieneTituloTexto(fallo.payload)).toBe(true);
        expect(texto(fallo.payload)).toContain("Tu Plex");
        espia.mockRestore();
    });

    test("la cabecera de un perfil ajeno enseña en la segunda línea la persona del perfil, no quien pulsa", async () => {
        const u = nuevoId("yo");
        const otro = nuevoId("ajeno");
        persona(G, u);
        persona(G, otro);
        const g = guildDe(G, [miembro(u, "Duende"), miembro(otro, "Otra")]);
        const espia = jest.spyOn(perfilDibujo, "renderizarCabecera");
        const ctx = { guild: g, user: { id: u }, member: { id: u }, message: null };
        const ajenas = [
            perfil.buildPlex(g, u, otro),
            await perfil.buildDetalles(g, u, otro),
            economia.buildMovimientos(u, otro),
            compararPanel.pantallaElegir(u, otro),
        ];
        limpiarCachesImagen();
        for (const payload of ajenas) {
            await prepararImagen(ctx, payload);
            const llamada = espia.mock.calls.at(-1)[0];
            expect(llamada.nombre).toBe("Otra");
            expect(llamada.titulo).not.toContain("de Otra");
        }
        await prepararImagen(ctx, perfil.buildPlex(g, u, u));
        const propia = espia.mock.calls.at(-1)[0];
        expect(propia.nombre).toBe("Duende");
        expect(propia.titulo).not.toContain("de Duende");
        expect(propia.titulo).toContain("Plex");
    });

    test("si el avatar falla una vez, la siguiente pulsación de la cabecera ya sale con él", async () => {
        const u = nuevoId("avatares");
        persona(G, u);
        const g = guildDe(G, [miembro(u, "Duende")]);
        let llamadas = 0;
        global.fetch = jest.fn(async () => {
            llamadas++;
            if (llamadas === 1) throw new Error("fallo puntual");
            return { ok: true, arrayBuffer: async () => avatarPng };
        });
        try {
            const espia = jest.spyOn(perfilDibujo, "renderizarCabecera");
            const i1 = interaccion({
                customId: `perfil_plex_${u}_${u}`,
                guild: g,
                user: { id: u, username: "Duende" },
                message: { id: "m-av", flags: FLAG_V2, interaction: { user: { id: u } } },
                deferUpdate: jest.fn(async () => {}),
                editReply: jest.fn(async () => ({ id: "m-av" })),
            });
            await perfilCmd.handleButton(null, i1);
            const primera = i1.editReply.mock.calls[0][0];
            expect(espia.mock.calls[0][0].avatar).toBeNull();
            const nombreMalo = primera.files[0].name;
            const i2 = interaccion({
                customId: `perfil_plex_${u}_${u}`,
                guild: g,
                user: { id: u, username: "Duende" },
                message: {
                    id: "m-av",
                    flags: FLAG_V2,
                    interaction: { user: { id: u } },
                    attachments: [{ id: "att-malo", name: nombreMalo }],
                },
                deferUpdate: jest.fn(async () => {}),
                editReply: jest.fn(async () => ({ id: "m-av" })),
            });
            await perfilCmd.handleButton(null, i2);
            const segunda = i2.editReply.mock.calls[0][0];
            expect(espia.mock.calls.at(-1)[0].avatar).toEqual(avatarPng);
            expect(segunda.files[0].name).not.toBe(nombreMalo);
            expect(galeriaUrl(segunda)).toBe(`attachment://${segunda.files[0].name}`);
        } finally {
            global.fetch = async () => {
                throw new Error("fetch no permitido en tests");
            };
        }
    });
    test("si falla la subida de la cabecera sale el título de texto", async () => {
        const u = nuevoId("subida-cab");
        persona(G, u);
        const g = guildDe(G, [miembro(u, "Duende")]);
        const editReply = jest
            .fn()
            .mockRejectedValueOnce(new Error("400 UNFURLED_MEDIA_ITEM_REFERENCED_ATTACHMENT_NOT_FOUND"))
            .mockImplementationOnce(async () => ({ id: "m-ok" }));
        const i = interaccion({
            customId: `perfil_plex_${u}_${u}`,
            guild: g,
            user: { id: u, username: "Duende" },
            message: { id: "m-sub", flags: FLAG_V2, interaction: { user: { id: u } } },
            deferUpdate: jest.fn(async () => {}),
            editReply,
        });
        await perfilCmd.handleButton(null, i);
        expect(editReply).toHaveBeenCalledTimes(2);
        const fallback = editReply.mock.calls[1][0];
        expect(fallback.files).toBeUndefined();
        expect(fallback.attachments).toEqual([]);
        expect(tieneTituloTexto(fallback)).toBe(true);
        expect(texto(fallback)).toContain("Plex");
    });
});
